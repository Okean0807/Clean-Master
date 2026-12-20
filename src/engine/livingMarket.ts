/**
 * v1.45 „Lebendige Welt“ (Etappe 3): Nachfrageseite und Makroökonomie.
 *  - Geschäfts-Neueröffnungen / -Schließungen in den Stadtteilen (Angebote mit Badge „Neueröffnung“, Abschied mit „Übergabereinigung“)
 *  - Stadtteil-Ruf (`districtReputation`, 0–100) und Empfehlungen (warme Aufträge ab 75, Malus unter 35)
 *  - Jahreswechsel 1. Januar: Branchenmindestlohn +4 %, Material/Kraftstoff +2,5 %, Marktsätze +4 % (`macroEconomy`)
 *  - Preisanpassung (`requestPriceAdjust`): +3/+5/+8 % bei Bestandskunden, Zustimmung / Gegenvorschlag / Ablehnung
 * Alle Zufälle: eigener Hash-Strom (`mulberry32(hashStr(...))`) bzw. `iso` – das Spiel-RNG bleibt unberührt. Importiert nichts aus `livingWorld` (kein Zirkelbezug).
 */
import type { ActiveContract, District, DistrictClass, JobOffer, ServiceType } from '../types/game';
import { distOf } from './cityBind';
import { WEEKS_PER_MONTH } from './tenderEngine';
import type { GameData } from '../types/state';
import { COMPETITORS, SERVICES, marketRate } from '../data/catalog';
import { MIN_HOURLY_WAGE } from './applicantGenerator';
import { generateOffer } from './jobGenerator';
import { dateOf, fmtDate } from './realCalendar';
import { iso } from './dynamics';
import { clamp, hashStr, mulberry32, type Rng } from './rng';
import type { NewsKind, NewsLink } from './livingTypes';

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;

export const MARKET = {
  repStart: 50, repWarm: 75, repCold: 35, warmChance: 0.45, warmCooldown: 10, warmBonus: 0.17, coldMalus: 0.15,
  openChance: 0.3, closeChance: 0.07, closePlayerShare: 0.4, handoverBonus: 0.1,
  wagePct: 4.0, matPct: 2.5, ratePct: 4.0, askCooldown: 90, counterDays: 5, steps: [3, 5, 8, 10] as const, minAge: 30,
} as const;
export type PriceStep = 3 | 5 | 8 | 10;
/** v1.51: Begründung der Forderung – wirkt auf die Zustimmungschance. */
export type PriceArg = 'QUALITY' | 'INFLATION' | 'SERVICE';
export const PRICE_ARGS: PriceArg[] = ['QUALITY', 'INFLATION', 'SERVICE'];

export interface DistrictRep { rep: number; good: number; bad: number; n: number; qSum: number; lastRec?: number }
export interface MacroHistory { year: number; day: number; wagePct: number; matPct: number; ratePct: number; mindestlohn: number }
export interface MacroEconomy { year: number; mindestlohn: number; matIndex: number; rateIndex: number; lastIndexDay?: number; history: MacroHistory[] }
export interface PriceAsk { day: number; pct: number; outcome: 'ZUGESTIMMT' | 'GEGENVORSCHLAG' | 'ABGELEHNT' | 'ANGENOMMEN' | 'VERFALLEN'; oldRate: number; newRate: number }
export interface PriceCounter { pct: number; newRate: number; day: number; expiresDay: number }

export const districtOf = (s: Pick<GameData, 'setup'>, id: string): District | undefined => distOf(s.setup, id);

// ---------- Makro ----------
export function ensureMacro(s: GameData): MacroEconomy {
  if (!s.macroEconomy) s.macroEconomy = { year: dateOf(s.day).y, mindestlohn: MIN_HOURLY_WAGE, matIndex: 1, rateIndex: 1, history: [] };
  return s.macroEconomy;
}
export const minWageOf = (s: Pick<GameData, 'macroEconomy'>): number => s.macroEconomy?.mindestlohn ?? MIN_HOURLY_WAGE;
export const rateIdx = (s: Pick<GameData, 'macroEconomy'>): number => s.macroEconomy?.rateIndex ?? 1;
export const matIdx = (s: Pick<GameData, 'macroEconomy'>): number => s.macroEconomy?.matIndex ?? 1;
export const wageIdx = (s: Pick<GameData, 'macroEconomy'>): number => minWageOf(s) / MIN_HOURLY_WAGE;
const r2 = (x: number) => Math.round(x * 100) / 100;

function pushNews(s: GameData, r: Rng, kind: NewsKind, icon: string, title: string, text: string, vars: Record<string, string | number>, links?: NewsLink[]) {
  const id = `mn_${Math.floor(r() * 1e9).toString(36)}`;
  s.marketNews = [{ id, day: s.day, kind, icon, title, text, vars, links }, ...(s.marketNews ?? [])].slice(0, 40);
}
const stream = (s: Pick<GameData, 'day' | 'setup'>, tag: string): Rng => mulberry32(hashStr(`market|${s.setup?.companyName ?? ''}|${tag}|${s.day}`));

/** 1. Januar: Branchenmindestlohn, Materialpreise, Marktsätze; Löhne unter dem Mindestlohn werden angehoben. Bestandsverträge bleiben unverändert. */
export function macroTick(s: GameData, log: Log): boolean {
  if (!s.setup) return false;
  const m = ensureMacro(s); const y = dateOf(s.day).y; let fired = false;
  while (m.year < y) {
    m.year += 1; fired = true;
    m.mindestlohn = r2(m.mindestlohn * (1 + MARKET.wagePct / 100)); m.matIndex = Math.round(m.matIndex * (1 + MARKET.matPct / 100) * 10000) / 10000; m.rateIndex = Math.round(m.rateIndex * (1 + MARKET.ratePct / 100) * 10000) / 10000;
    m.lastIndexDay = s.day; m.history.push({ year: m.year, day: s.day, wagePct: MARKET.wagePct, matPct: MARKET.matPct, ratePct: MARKET.ratePct, mindestlohn: m.mindestlohn });
  }
  if (!fired) return false;
  const raised = applyWageFloor(s);
  pushNews(s, stream(s, 'macro'), 'TARIFF', '📈', 'Tariferhöhung ab 01.01.: Branchenmindestlohn {wage} €', 'Der Branchenmindestlohn steigt um {pct} % auf {wage} €/h, Material und Kraftstoff um {mat} %, Marktsätze neuer Aufträge um {rate} %. {n} Löhne wurden angehoben. Bestandsverträge laufen zu alten Preisen – jetzt Preisanpassung mit Bestandskunden verhandeln.',
    { wage: m.mindestlohn.toFixed(2).replace('.', ','), pct: MARKET.wagePct.toFixed(1).replace('.', ','), mat: MARKET.matPct.toFixed(1).replace('.', ','), rate: MARKET.ratePct.toFixed(1).replace('.', ','), n: raised }, [{ label: 'Kunden', tab: 'jobs' }]);
  log('WARNING', `📈 Tariferhöhung ab 01.01.: Löhne steigen (Mindestlohn ${m.mindestlohn.toFixed(2)} €/h) – jetzt Preisanpassung mit Bestandskunden verhandeln.`);
  return true;
}
/** Löhne unterhalb des Mindestlohns werden auf ihn angehoben (wie gesetzlich vorgeschrieben). */
export function applyWageFloor(s: GameData): number {
  const f = minWageOf(s); let n = 0;
  for (const e of s.employees) if (e.employmentType !== 'INHABER' && e.hourlyGross < f) { e.hourlyGross = f; n++; }
  for (const a of s.applicants) if (a.desiredHourlyGross < f) a.desiredHourlyGross = f;
  return n;
}

// ---------- Stadtteil-Ruf ----------
export function ensureDistrictRep(s: GameData): Record<string, DistrictRep> {
  const dr = (s.districtReputation ??= {});
  for (const d of s.setup?.districts ?? []) dr[d.id] ??= { rep: MARKET.repStart, good: 0, bad: 0, n: 0, qSum: 0 };
  return dr;
}
export const districtRepOf = (s: Pick<GameData, 'districtReputation'>, id: string): number => s.districtReputation?.[id]?.rep ?? MARKET.repStart;
/** Nach jedem Einsatz: Qualität sammeln (Wochenauswertung). */
export function districtVisit(s: GameData, districtId: string, quality: number) {
  const e = (ensureDistrictRep(s)[districtId] ??= { rep: MARKET.repStart, good: 0, bad: 0, n: 0, qSum: 0 });
  e.n += 1; e.qSum += quality; if (quality >= 85) e.good += 1;
}
/** Beschwerde / Verstoß im Stadtteil. */
export function districtBad(s: GameData, districtId: string, count = 1) {
  const e = (ensureDistrictRep(s)[districtId] ??= { rep: MARKET.repStart, good: 0, bad: 0, n: 0, qSum: 0 }); e.bad += count;
}
export const repLevel = (rep: number): 'WARM' | 'NEUTRAL' | 'KALT' => (rep >= MARKET.repWarm ? 'WARM' : rep < MARKET.repCold ? 'KALT' : 'NEUTRAL');
/** Zuschlag-Chance: Empfehlung +17 Pkt., schlechter Stadtteil-Ruf −15 Pkt. */
export function districtBidAdj(s: GameData, offer: Pick<JobOffer, 'districtId' | 'recommendedFrom' | 'handover'>): number {
  let a = 0;
  if (offer.recommendedFrom) a += MARKET.warmBonus;
  if (offer.handover) a += MARKET.handoverBonus;
  if (districtRepOf(s, offer.districtId) < MARKET.repCold) a -= MARKET.coldMalus;
  return a;
}
function weeklyReputation(s: GameData, r: Rng) {
  const dr = ensureDistrictRep(s);
  for (const d of s.setup!.districts) {
    const e = dr[d.id]; let delta = 0;
    if (e.bad > 0) delta = -Math.min(8, 4 + 2 * (e.bad - 1));
    else if (e.n > 0 && e.qSum / e.n >= 85) delta = 1 + (e.n >= 4 ? 1 : 0) + (e.n >= 8 ? 1 : 0);
    e.rep = Math.round(clamp(e.rep + delta, 0, 100) * 10) / 10; e.good = 0; e.bad = 0; e.n = 0; e.qSum = 0;
    // Empfehlung: warmer Auftrag aus dem Stadtteil
    if (e.rep >= MARKET.repWarm && s.offers.filter((o) => !o.tpl && !o.mktSrc).length < 24 && s.day - (e.lastRec ?? -99) >= MARKET.warmCooldown && r() < MARKET.warmChance) {
      const o = regularOffer(r, d); if (!o) continue; e.lastRec = s.day;
      s.offers.push({ ...o, recommendedFrom: d.id, expiresInDays: 9 });
      pushNews(s, r, 'RECOMMENDATION', '🗣️', 'Empfehlung aus {district}', 'Zufriedene Kunden in {district} haben dich weiterempfohlen: „{client}“ fragt direkt bei dir an (bessere Zuschlag-Chance).', { district: d.name, client: o.clientName }, [{ label: 'Angebote', tab: 'offers' }]);
    }
  }
}
function regularOffer(r: Rng, d: District, tries = 12): JobOffer | undefined {
  for (let i = 0; i < tries; i++) {
    const o = generateOffer(r, [d]);
    if (!o.isUrgentNotdienst && o.frequencyPerWeek > 0 && !o.isSubcontractFromCorp) return o;
  }
  return undefined;
}

// ---------- Neueröffnung / Schließung ----------
const OPEN_TYPES: Record<DistrictClass, ServiceType[]> = {
  LUXUS: ['PRAXIS_RKI', 'GLAS', 'UNTERHALT'], GEHOBEN: ['PRAXIS_RKI', 'UNTERHALT', 'GLAS'], BUERGERLICH: ['UNTERHALT', 'GLAS', 'TREPPENHAUS'], ARBEITER: ['UNTERHALT', 'BAUEND', 'TREPPENHAUS'], BRENNPUNKT: ['BAUEND', 'UNTERHALT', 'TREPPENHAUS'],
};
function openingOffer(r: Rng, d: District): JobOffer | undefined {
  const prefs = OPEN_TYPES[d.incomeClass] ?? OPEN_TYPES.BUERGERLICH; const first = r() < 0.45;
  for (let i = 0; i < 60; i++) {
    const o = generateOffer(r, [d]);
    if (o.isUrgentNotdienst || o.isSubcontractFromCorp || o.segment === 'PRIVAT') continue;
    if (first ? o.serviceType !== 'BAUEND' : (!prefs.includes(o.serviceType) || o.frequencyPerWeek === 0)) continue;
    return o;
  }
  return undefined;
}
function weeklyOpenings(s: GameData, r: Rng) {
  if (s.offers.filter((o) => !o.tpl && !o.mktSrc).length >= 24 || s.day < 10 || r() >= MARKET.openChance) return;
  const d = s.setup!.districts[Math.floor(r() * s.setup!.districts.length)]; const o = openingOffer(r, d); if (!o) return;
  s.offers.push({ ...o, opening: true, expiresInDays: 11 });
  pushNews(s, r, 'NEW_BIZ', '🏪', 'Neueröffnung in {district}', '{client} eröffnet in {district} und sucht eine Reinigungsfirma ({type}).', { district: d.name, client: o.clientName, type: SERVICES[o.serviceType].label }, [{ label: 'Angebote', tab: 'offers' }]);
}
/** Übergabereinigung: einmaliger Abschlussauftrag des schließenden Kunden (14 Tage Zahlungsziel, besseres Verhandlungsklima). */
export function handoverOffer(c: ActiveContract, id: string): JobOffer {
  const def = SERVICES.BAUEND; const o = c.offer;
  return {
    ...o, id, title: `Übergabereinigung – ${o.clientName}`, serviceType: 'BAUEND', areaM2: clamp(o.areaM2, def.areaRange[0], def.areaRange[1]), surface: def.surfaces[0], pollution: 'MITTEL', requiredShift: def.shifts[0],
    frequencyPerWeek: 0, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, maxNoiseDb: undefined, isSubcontractFromCorp: undefined,
    paymentTermDays: 14, expiresInDays: 8, handover: true, opening: undefined, recommendedFrom: undefined, hotFrom: undefined, origin: undefined, options: undefined, plan: undefined, protocol: undefined,
  } as JobOffer;
}
/** Schließung eines Spieler-Kunden (ohne Ruf-Strafe). Gibt den Kundennamen zurück. */
export function closeClientContract(s: GameData, c: ActiveContract, r: Rng): string {
  s.contracts = s.contracts.filter((x) => x.id !== c.id);
  s.renewals = (s.renewals ?? []).filter((x) => x.contractId !== c.id);
  s.poaching = s.poaching.filter((p) => p.contractId !== c.id);
  const hid = `ho_${c.id}_${s.day}`; s.offers.push(handoverOffer(c, hid));
  const d = districtOf(s, c.offer.districtId);
  pushNews(s, r, 'BIZ_CLOSED', '🚪', 'Geschäftsschließung: {client}', '{client} in {district} gibt den Betrieb auf. Der Vertrag endet ohne Strafe; zum Abschied bittet der Kunde um eine Übergabereinigung (Zahlung in 14 Tagen).', { client: c.offer.clientName, district: d?.name ?? '' }, [{ label: 'Angebote', tab: 'offers' }]);
  return c.offer.clientName;
}
function weeklyClosings(s: GameData, r: Rng, log: Log) {
  if (s.day < 21 || r() >= MARKET.closeChance) return;
  const cands = s.contracts.filter((c) => c.offer.segment !== 'PRIVAT' && c.offer.frequencyPerWeek > 0 && !c.offer.isSubcontractFromCorp && !c.ending);
  if (r() < MARKET.closePlayerShare && s.contracts.length >= 2 && cands.length) {
    const c = cands[Math.floor(r() * cands.length)]; const name = closeClientContract(s, c, r);
    log('WARNING', `🚪 ${name} schließt den Betrieb – Vertrag endet ohne Strafe, eine Übergabereinigung wird angeboten.`);
    return;
  }
  const rivals = COMPETITORS.filter((f) => !s.ownedFirms.includes(f.id) && !s.market?.[f.id]?.acquiredBy); if (!rivals.length) return;
  const f = rivals[Math.floor(r() * rivals.length)]; const d = s.setup!.districts[Math.floor(r() * s.setup!.districts.length)];
  const l = s.market?.[f.id]; if (l) l.contractsCount = Math.max(1, l.contractsCount - 1);
  pushNews(s, r, 'BIZ_CLOSED', '🚪', 'Geschäftsschließung in {district}', 'Ein Kunde von {firm} in {district} hat den Betrieb aufgegeben – der Konkurrent verliert einen Vertrag.', { district: d.name, firm: f.name });
}

/** Wöchentlicher Tick (aus `livingWeekly`): Stadtteil-Ruf & Empfehlungen, Neueröffnungen, Schließungen. */
export function marketWeekly(s: GameData, log: Log) {
  if (!s.setup) return;
  ensureMacro(s); weeklyReputation(s, stream(s, 'rep')); weeklyOpenings(s, stream(s, 'open')); weeklyClosings(s, stream(s, 'close'), log);
}

// ---------- Preisanpassung ----------
const STATUS_ADJ = { NEUKUNDE: -0.05, STAMMKUNDE: 0.03, VIP_PARTNER: 0.08 } as const;
const CLASS_ADJ: Record<DistrictClass, number> = { LUXUS: 0.05, GEHOBEN: 0.03, BUERGERLICH: 0, ARBEITER: -0.03, BRENNPUNKT: -0.06 };
export function canAskPrice(s: GameData, c: ActiveContract): { ok: boolean; reason?: string } {
  if (c.offer.frequencyPerWeek <= 0) return { ok: false, reason: 'Nur für regelmäßige Verträge.' };
  if (c.ending) return { ok: false, reason: 'Der Vertrag läuft aus.' };
  if (c.priceCounter) return { ok: false, reason: 'Gegenvorschlag wartet auf deine Antwort.' };
  if (c.weeksActive * 7 < MARKET.minAge) return { ok: false, reason: `Der Vertrag ist noch zu jung – erst in ${MARKET.minAge - c.weeksActive * 7} Tagen möglich (Mindestlaufzeit ${MARKET.minAge} Tage).` };
  const fresh = (s.macroEconomy?.lastIndexDay ?? -999) > (c.lastPriceAsk ?? -999);
  if (!fresh && c.lastPriceAsk !== undefined && s.day - c.lastPriceAsk < MARKET.askCooldown) return { ok: false, reason: `Erst wieder in ${MARKET.askCooldown - (s.day - c.lastPriceAsk)} Tagen (oder nach der Indexierung am 1. Januar).` };
  return { ok: true };
}
/** Wahrscheinlichkeit der vollen Zustimmung. */
/** v1.51: Argument + Marktabstand + Firmenruf in die Zustimmungschance. */
export function argAdj(s: GameData, c: ActiveContract, arg?: PriceArg): number {
  const d = districtOf(s, c.offer.districtId); const mkt = marketRate(c.offer, d) * rateIdx(s); const gap = mkt > 0 ? c.agreedHourlyRateNet / mkt : 1;
  let a = (gap < 0.92 ? 0.1 : gap > 1.08 ? -0.12 : 0) + (s.reputation - 50) / 500;
  if (arg === 'QUALITY') a += c.satisfaction >= 75 ? 0.1 : c.satisfaction < 55 ? -0.12 : 0;
  else if (arg === 'INFLATION') a += (s.macroEconomy?.lastIndexDay ?? -999) > -999 && s.day - (s.macroEconomy?.lastIndexDay ?? -999) <= 180 ? 0.1 : 0.02;
  else if (arg === 'SERVICE') a += (c.offer.options ?? []).length > 0 ? 0.07 : -0.04;
  return a;
}
export function priceOdds(s: GameData, c: ActiveContract, pct: number, arg?: PriceArg): number {
  const fresh = (s.macroEconomy?.lastIndexDay ?? -999) > (c.lastPriceAsk ?? -999) && s.day - (s.macroEconomy?.lastIndexDay ?? -999) <= 120;
  const d = districtOf(s, c.offer.districtId);
  let p = 0.8 - 0.055 * (pct - 3) + (c.clientLoyalty - 60) / 200 + STATUS_ADJ[c.customerStatus] + (d ? CLASS_ADJ[d.incomeClass] : 0) + (c.satisfaction - 70) / 300 + (fresh ? 0.15 : 0) - (c.offer.segment === 'GROSSKONZERN' ? 0.08 : 0) + argAdj(s, c, arg);
  if (pct >= 8 && c.clientLoyalty < 40) p -= 0.15;
  return Math.round(clamp(p, 0.05, 0.95) * 100) / 100;
}
export function pricePreview(s: GameData, c: ActiveContract, pct: number, arg?: PriceArg) {
  const e = s.employees.find((x) => x.id === c.assignedEmployeeId); const hours = c.estimatedHoursPerVisit * Math.max(1, c.scheduledDays.length) * WEEKS_PER_MONTH;
  const newRate = r2(c.agreedHourlyRateNet * (1 + pct / 100)); const cost = (e && e.employmentType !== 'INHABER' ? e.hourlyGross : minWageOf(s)) * 1.21 + 1.5;
  const odds = priceOdds(s, c, pct, arg); const counter = Math.round((1 - odds) * 0.6 * 100) / 100;
  return { newRate, extraMonth: Math.round((newRate - c.agreedHourlyRateNet) * hours), revMonth: Math.round(newRate * hours), margin: Math.round((1 - cost / newRate) * 1000) / 10, oldMargin: Math.round((1 - cost / c.agreedHourlyRateNet) * 1000) / 10, odds, counter };
}
export interface PriceResult { ok: boolean; message: string; outcome?: PriceAsk['outcome']; newRate?: number }
export function requestPriceAdjust(s: GameData, contractId: string, pct: number, arg?: PriceArg): PriceResult {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  if (!(pct > 0 && pct <= 15)) return { ok: false, message: 'Ungültiger Prozentsatz.' };
  const can = canAskPrice(s, c); if (!can.ok) return { ok: false, message: can.reason ?? 'Preisanpassung nicht möglich.' };
  const old = c.agreedHourlyRateNet; const odds = priceOdds(s, c, pct, arg); const u = iso(`pa|${c.id}|${s.day}|${pct}`);
  c.lastPriceAsk = s.day; const hist = (c.priceHistory ??= []);
  if (u < odds) { c.agreedHourlyRateNet = r2(old * (1 + pct / 100)); c.satisfaction = Math.round(clamp(c.satisfaction - 2, 0, 100)); hist.push({ day: s.day, pct, outcome: 'ZUGESTIMMT', oldRate: old, newRate: c.agreedHourlyRateNet }); return { ok: true, outcome: 'ZUGESTIMMT', newRate: c.agreedHourlyRateNet, message: `${c.offer.clientName} stimmt zu: Satz ${old.toFixed(2)} → ${c.agreedHourlyRateNet.toFixed(2)} €/h (+${pct} %).` }; }
  if (u < odds + (1 - odds) * 0.6) {
    const half = Math.round(pct * 5) / 10; const nr = r2(old * (1 + half / 100)); c.priceCounter = { pct: half, newRate: nr, day: s.day, expiresDay: s.day + MARKET.counterDays };
    hist.push({ day: s.day, pct, outcome: 'GEGENVORSCHLAG', oldRate: old, newRate: nr });
    return { ok: true, outcome: 'GEGENVORSCHLAG', newRate: nr, message: `${c.offer.clientName} macht einen Gegenvorschlag: +${half} % (${nr.toFixed(2)} €/h).` };
  }
  c.clientLoyalty = clamp(c.clientLoyalty - 8, 0, 100); c.satisfaction = Math.round(clamp(c.satisfaction - 6, 0, 100));
  hist.push({ day: s.day, pct, outcome: 'ABGELEHNT', oldRate: old, newRate: old });
  if (c.clientLoyalty < 25) { c.ending = true; c.endDay = s.day + 14; return { ok: true, outcome: 'ABGELEHNT', newRate: old, message: `${c.offer.clientName} lehnt ab und kündigt den Vertrag zum ${fmtDate(c.endDay)} (Loyalität zu niedrig).` }; }
  return { ok: true, outcome: 'ABGELEHNT', newRate: old, message: `${c.offer.clientName} lehnt die Preisanpassung ab (Loyalität −8, Zufriedenheit −6).` };
}
export function answerPriceCounter(s: GameData, contractId: string, accept: boolean): PriceResult {
  const c = s.contracts.find((x) => x.id === contractId); if (!c?.priceCounter) return { ok: false, message: 'Kein Gegenvorschlag offen.' };
  const pc = c.priceCounter; c.priceCounter = undefined; const hist = (c.priceHistory ??= []); const old = c.agreedHourlyRateNet;
  if (!accept) { hist.push({ day: s.day, pct: 0, outcome: 'ABGELEHNT', oldRate: old, newRate: old }); return { ok: true, outcome: 'ABGELEHNT', newRate: old, message: 'Gegenvorschlag abgelehnt – der Satz bleibt unverändert.' }; }
  c.agreedHourlyRateNet = pc.newRate; hist.push({ day: s.day, pct: pc.pct, outcome: 'ANGENOMMEN', oldRate: old, newRate: pc.newRate });
  return { ok: true, outcome: 'ANGENOMMEN', newRate: pc.newRate, message: `Gegenvorschlag angenommen: Satz ${old.toFixed(2)} → ${pc.newRate.toFixed(2)} €/h (+${pc.pct} %).` };
}
/** Täglich: unbeantwortete Gegenvorschläge verfallen. */
export function priceTick(s: GameData) {
  for (const c of s.contracts) if (c.priceCounter && c.priceCounter.expiresDay <= s.day) { (c.priceHistory ??= []).push({ day: s.day, pct: 0, outcome: 'VERFALLEN', oldRate: c.agreedHourlyRateNet, newRate: c.agreedHourlyRateNet }); c.priceCounter = undefined; }
}
