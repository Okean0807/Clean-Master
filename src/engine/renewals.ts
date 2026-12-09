/**
 * v1.9: Vertragsverlängerung mit Gegenangebot.
 * Verträge haben ein Ende (`endDay`). 7 Tage vorher stellt der Kunde Konditionen; der Spieler kann annehmen,
 * ein Gegenangebot (Preis, Laufzeit, Optionen) machen oder auslaufen lassen. Unbeantwortet gelten die Kundenkonditionen.
 */
import type { ActiveContract, JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import { PRICING_PACKAGES, marketRate } from '../data/catalog';
import { quote, rivalRates, type Quote } from './angebot';
import { SERVICE_OPTIONS, optionPriceFactor, withOptions, type ServiceOptionId } from './serviceOptions';
import { stageOf } from './stage';
import { hashStr } from './people';
import { clamp, chance, uid, type Rng } from './rng';
import { PUBLIC, isPublicContract, publicParts, publicCheck, type PublicCounterExtras } from './tenderRenewal';

export const RENEW = { termDays: 90, leadDays: 7, minTerm: 30, maxTerm: 180, maxOpen: 5, loyaltyGain: 4, minRate: 0.8 } as const;
export interface Renewal {
  id: string; contractId: string; clientName: string; title: string; createdDay: number; expiresDay: number;
  baseRate: number; oldBase: number; termDays: number; options: string[]; reason: string; rivalRate: number | null;
  /** v1.11: öffentliche Neuausschreibung (Konkurrenz bietet mit). */
  pub?: boolean;
}
export interface RenewalCounter extends PublicCounterExtras { baseRate: number; termDays: number; options: string[] }
export const renewalsOf = (s: Pick<GameData, 'renewals'>): Renewal[] => (Array.isArray(s.renewals) ? s.renewals : []);
export const renewalOf = (s: Pick<GameData, 'renewals'>, contractId: string) => renewalsOf(s).find((x) => x.contractId === contractId);
export const optionsOf = (c: Pick<ActiveContract, 'offer'>): ServiceOptionId[] => (c.offer.options ?? []).filter((x) => x in SERVICE_OPTIONS) as ServiceOptionId[];
/** Stundensatz ohne Paket- und Optionsaufschlag (Basis, auf die der Rechner aufsetzt). */
export const baseRateOf = (c: ActiveContract): number => c.offer.isSubcontractFromCorp ? c.agreedHourlyRateNet : Math.round((c.agreedHourlyRateNet / (PRICING_PACKAGES[c.pricingPackage].rateMult * optionPriceFactor(c.offer.options))) * 100) / 100;
export const daysLeft = (s: Pick<GameData, 'day'>, c: Pick<ActiveContract, 'endDay'>) => (c.endDay ?? Infinity) - s.day;

/** Kundenkonditionen: Rivalen-Druck, Zufriedenheit und Marktlage bestimmen Preisforderung. */
export function clientTerms(s: GameData, c: ActiveContract): { baseRate: number; reason: string; rivalRate: number | null } {
  const base = baseRateOf(c);
  const rivals = rivalRates(s, c.offer, 0); const best = rivals.length ? rivals[0].rate : null;
  const district = s.setup?.districts.find((d) => d.id === c.offer.districtId); const market = marketRate(c.offer, district);
  if (best !== null && best < base * 0.97 && c.satisfaction < 85) return { baseRate: Math.max(base * RENEW.minRate, Math.round(Math.max(best * 1.03, base * 0.88) * 100) / 100), reason: `Ein Konkurrent bietet ${best.toFixed(2)} €/h – der Kunde möchte nachverhandeln.`, rivalRate: best };
  if (c.satisfaction < 50) return { baseRate: Math.round(base * 0.94 * 100) / 100, reason: 'Der Kunde ist unzufrieden und verlangt einen Nachlass.', rivalRate: best };
  if (market > base * 1.06 && c.satisfaction >= 70) return { baseRate: Math.round(base * 1.02 * 100) / 100, reason: 'Zufrieden – Verlängerung mit leichter Preisanpassung.', rivalRate: best };
  return { baseRate: base, reason: c.satisfaction >= 70 ? 'Zufrieden – Verlängerung zu gleichen Konditionen.' : 'Verlängerung zu gleichen Konditionen.', rivalRate: best };
}

/** Rechnung (Marge je Einsatz) für Kundenkonditionen oder Gegenangebot. */
export function renewalQuote(s: GameData, c: ActiveContract, cnt: RenewalCounter): Quote {
  const offer: JobOffer = withOptions({ ...c.offer, options: undefined } as JobOffer, cnt.options);
  const withProto = { ...offer, protocol: c.offer.protocol };
  return quote(s, withProto, { empId: c.assignedEmployeeId, partnerId: c.partnerId, machineId: c.assignedMachineId, brandId: c.selectedBrand, ph: c.selectedPh, rate: cnt.baseRate, pkg: c.pricingPackage, options: cnt.options as ServiceOptionId[] });
}

/** Wahrscheinlichkeit, dass der Kunde das Gegenangebot akzeptiert (mit Einflussfaktoren). */
export function renewalOdds(s: GameData, c: ActiveContract, ren: Renewal, cnt: RenewalCounter): { p: number; parts: { label: string; value: number }[] } {
  const parts: { label: string; value: number }[] = [];
  const ratio = cnt.baseRate / Math.max(0.01, ren.baseRate);
  const price = ratio >= 1 ? -(ratio - 1) * 3.2 : (1 - ratio) * 2.5;
  parts.push({ label: 'Preis vs. Kundenwunsch', value: Math.round(price * 100) });
  const rel = (c.satisfaction - 60) / 200 + (c.clientLoyalty - 50) / 250 + (s.reputation - 50) / 400; parts.push({ label: 'Zufriedenheit/Treue/Ruf', value: Math.round(rel * 100) });
  const have = new Set(optionsOf(c)); const added = (cnt.options as ServiceOptionId[]).filter((o) => !have.has(o)); const dropped = [...have].filter((o) => !cnt.options.includes(o));
  const fit = added.reduce((a, o) => a + SERVICE_OPTIONS[o].fit(c.offer) * 0.07, 0) - dropped.reduce((a, o) => a + SERVICE_OPTIONS[o].fit(c.offer) * 0.05, 0);
  if (added.length || dropped.length) parts.push({ label: 'Leistungsumfang', value: Math.round(fit * 100) });
  const term = ((cnt.termDays - RENEW.termDays) / RENEW.termDays) * 0.06; if (cnt.termDays !== RENEW.termDays) parts.push({ label: 'Laufzeit', value: Math.round(term * 100) });
  const eff = cnt.baseRate * PRICING_PACKAGES[c.pricingPackage].rateMult;
  const riv = !ren.pub && ren.rivalRate !== null && ren.rivalRate * PRICING_PACKAGES[c.pricingPackage].rateMult < eff ? -Math.min(0.2, (eff / (ren.rivalRate * PRICING_PACKAGES[c.pricingPackage].rateMult) - 1) * 2) : 0; if (riv) parts.push({ label: 'Konkurrenzangebot', value: Math.round(riv * 100) });
  let pubSum = 0;
  if (ren.pub) for (const x of publicParts(s, c, { ...cnt, options: cnt.options })) { parts.push({ label: x.label, value: Math.round(x.value * 100) }); pubSum += x.value; }
  const p = clamp((ren.pub ? PUBLIC.baseP : 0.9) + price + rel + fit + term + riv + pubSum, 0.03, 0.97);
  return { p, parts };
}

const addLog = (s: GameData, type: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', text: string) => { s.log = [{ day: s.day, type, text }, ...s.log].slice(0, 120); };
const clampTerm = (d: number, pub = false) => Math.round(clamp(d, RENEW.minTerm, pub ? PUBLIC.termMax : RENEW.maxTerm));

function apply(s: GameData, c: ActiveContract, ren: Renewal, cnt: RenewalCounter) {
  const q = renewalQuote(s, c, cnt);
  c.offer = { ...q.offer, protocol: c.offer.protocol };
  c.agreedHourlyRateNet = q.effRate; c.estimatedHoursPerVisit = q.hours;
  c.endDay = Math.max(c.endDay ?? s.day, s.day) + clampTerm(cnt.termDays, !!ren.pub);
  if (ren.pub) { c.indexPct = cnt.indexPct ?? PUBLIC.indexExpect; c.indexNextDay = s.day + PUBLIC.indexPeriod; }
  c.clientLoyalty = clamp(c.clientLoyalty + RENEW.loyaltyGain, 0, 100); c.satisfaction = Math.round(clamp(c.satisfaction + 2, 0, 100));
  s.renewals = renewalsOf(s).filter((x) => x.id !== ren.id);
}

export type RenewalAction = 'ACCEPT' | 'COUNTER' | 'DECLINE';
/** Antwort des Spielers. Reine Funktion auf einem Klon wird vom Store aufgerufen (mutiert `s`). */
export function answerRenewal(s: GameData, renId: string, action: RenewalAction, cnt: RenewalCounter | undefined, r: Rng): { ok: boolean; message: string } {
  const ren = renewalsOf(s).find((x) => x.id === renId); const c = ren && s.contracts.find((x) => x.id === ren.contractId);
  if (!ren || !c) return { ok: false, message: 'Verlängerung nicht gefunden.' };
  if (action === 'DECLINE') { c.ending = true; s.renewals = renewalsOf(s).filter((x) => x.id !== ren.id); addLog(s, 'INFO', `📄 ${c.offer.clientName}: Vertrag läuft planmäßig am Tag ${c.endDay} aus – keine Verlängerung.`); return { ok: true, message: `Vertrag endet am Tag ${c.endDay} ohne Strafe.` }; }
  if (action === 'ACCEPT') { apply(s, c, ren, { baseRate: ren.baseRate, termDays: ren.termDays, options: ren.options }); addLog(s, 'SUCCESS', `📄 ${c.offer.clientName}: Verlängert zu Kundenkonditionen (${c.agreedHourlyRateNet.toFixed(2)} €/h, bis Tag ${c.endDay}).`); return { ok: true, message: `Verlängert bis Tag ${c.endDay}.` }; }
  const k = cnt ?? { baseRate: ren.baseRate, termDays: ren.termDays, options: ren.options };
  if (ren.pub && (k.indexPct ?? 0) > PUBLIC.indexMax) return { ok: false, message: `Indexierung über ${PUBLIC.indexMax} % ist vergaberechtlich unzulässig.` };
  if (k.baseRate < ren.oldBase * RENEW.minRate * 0.9 || k.baseRate > ren.oldBase * 1.6) return { ok: false, message: 'Unrealistischer Stundensatz.' };
  const { p } = renewalOdds(s, c, ren, k);
  if (chance(r, p)) { apply(s, c, ren, k); addLog(s, 'SUCCESS', `🤝 ${c.offer.clientName}: Gegenangebot angenommen (${c.agreedHourlyRateNet.toFixed(2)} €/h, bis Tag ${c.endDay}).`); return { ok: true, message: `Gegenangebot angenommen! Vertrag läuft bis Tag ${c.endDay}.` }; }
  c.ending = true; s.renewals = renewalsOf(s).filter((x) => x.id !== ren.id);
  addLog(s, 'WARNING', `🤝 ${c.offer.clientName}: Gegenangebot abgelehnt – Vertrag endet am Tag ${c.endDay}.`);
  return { ok: false, message: `Der Kunde lehnt ab (Chance war ${Math.round(p * 100)} %). Der Vertrag endet am Tag ${c.endDay}.` };
}

/** Täglich: Ende setzen, Verlängerungsanfragen stellen, Ablauf behandeln. */
export function renewalTick(s: GameData, r: Rng) {
  s.renewals = renewalsOf(s);
  const early = stageOf(s.day, s.guidance ?? 'AUTO') < 2;
  for (const c of [...s.contracts]) {
    if (c.endDay === undefined) { c.endDay = s.day + RENEW.termDays + (hashStr(c.id) % 30); continue; }
    const left = c.endDay - s.day;
    if (c.ending) { if (left <= 0) { s.contracts = s.contracts.filter((x) => x.id !== c.id); s.routeOrder = (s.routeOrder ?? []).filter((id) => id !== c.id); addLog(s, 'INFO', `📄 Vertrag mit ${c.offer.clientName} (${c.offer.title}) ist ausgelaufen.`); } continue; }
    const open = s.renewals.find((x) => x.contractId === c.id);
    if (left <= 0) { // Ablauf ohne Antwort: Kundenkonditionen gelten
      const ren = open ?? mk(s, c); apply(s, c, ren, { baseRate: ren.baseRate, termDays: ren.termDays, options: ren.options });
      addLog(s, 'INFO', `📄 ${c.offer.clientName}: stillschweigend zu Kundenkonditionen verlängert (bis Tag ${c.endDay}).`); continue;
    }
    if (c.indexPct && c.indexNextDay !== undefined && s.day >= c.indexNextDay) { // v1.11: Preisgleitklausel
      c.agreedHourlyRateNet = Math.round(c.agreedHourlyRateNet * (1 + c.indexPct / 400) * 100) / 100; c.indexNextDay += PUBLIC.indexPeriod;
      addLog(s, 'INFO', `📈 ${c.offer.clientName}: Preisgleitklausel +${(c.indexPct / 4).toFixed(2)} % → ${c.agreedHourlyRateNet.toFixed(2)} €/h.`);
    }
    if (left <= (isPublicContract(c) ? PUBLIC.leadDays : RENEW.leadDays) && !open) {
      if (early || c.offer.isSubcontractFromCorp) { c.endDay += RENEW.termDays; continue; }
      if (s.renewals.length >= RENEW.maxOpen) continue;
      const ren = mk(s, c); s.renewals.push(ren);
      addLog(s, 'INFO', `📄 ${c.offer.clientName}: Verlängerung bis Tag ${ren.expiresDay} entscheiden – ${ren.reason}`);
    }
  }
  void r;
}
function mk(s: GameData, c: ActiveContract): Renewal {
  const t = clientTerms(s, c);
  if (isPublicContract(c)) { // v1.11: Neuausschreibung – Konkurrenz bietet mit
    const rv = publicCheck(s, c).rivals; const best = rv[0]?.rate ?? null; const base = baseRateOf(c);
    return { id: uid('ren'), contractId: c.id, clientName: c.offer.clientName, title: c.offer.title, createdDay: s.day, expiresDay: c.endDay ?? s.day, baseRate: Math.round((best !== null ? Math.min(base, best * 1.02) : base) * 100) / 100, oldBase: base, termDays: 180, options: optionsOf(c), reason: best !== null ? `Neuausschreibung: ${rv[0].name} bietet ${best.toFixed(2)} €/h. Die Vergabestelle erwartet Nachweise, Tariftreue und höchstens ~${PUBLIC.indexExpect} % Indexierung.` : 'Neuausschreibung der Vergabestelle.', rivalRate: best, pub: true };
  }
  return { id: uid('ren'), contractId: c.id, clientName: c.offer.clientName, title: c.offer.title, createdDay: s.day, expiresDay: c.endDay ?? s.day, baseRate: t.baseRate, oldBase: baseRateOf(c), termDays: RENEW.termDays, options: optionsOf(c), reason: t.reason, rivalRate: t.rivalRate };
}
export const botRenewal = (s: GameData, c: ActiveContract, ren: Renewal): RenewalAction => (renewalQuote(s, c, { baseRate: ren.baseRate, termDays: ren.termDays, options: ren.options }).margin > 0 ? 'ACCEPT' : 'DECLINE');
