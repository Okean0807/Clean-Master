/**
 * v1.56 Arbeitsmarkt: Suchkanäle (BA, Portale, Mitarbeiter werben, Headhunting), Zeitarbeit für morgen, Fachkräftemangel,
 * RTV-Zuschläge und Phantomlohn-Prüfung. Alles Hash-gesteuert (`iso`), Spiel-RNG und Wirtschafts-Bot bleiben unberührt:
 * Der Bot nutzt keine Suchaufträge, keine Zeitarbeit und keine Vorlagen-Aufträge (nur dort gelten LG-Differenz/Zuschläge).
 */
import type { Applicant, CertificateType, Employee, JobOffer } from '../types/game';
import { distOf } from './cityBind';
import type { GameData } from '../types/state';
import { TPL_BY_ID } from '../data/catalogServices';
import { FULLTIME, OVERTIME_HOURS, SURCHARGE, lgOf, lgRate } from '../data/tarifRtv';
import { applicantToEmployee, generateApplicant } from './applicantGenerator';
import { iso } from './dynamics';
import { hashStr, mulberry32 } from './rng';
import { seasonOf } from './season';
import { serviceStageOf } from './serviceReq';
import { SLOT_RANGE } from './clock';
import { spendArea, areaCheck } from './spend';
import { postMessage, type Message } from './commsCore';
import { plannedId } from './rotationCore';
import { minWageOf } from './livingMarket';

export type SearchChannel = 'BA' | 'PORTAL' | 'MA_WERBEN' | 'HEADHUNTER';
export interface Search { id: string; channel: SearchChannel; tier: number; startDay: number; readyDay: number; cost: number; track?: 'AZUBI' | 'UMSCHUELER' | 'EQ' }
export interface LaborState { searches: Search[]; diffPay: boolean; phantom: Record<string, number[]>; seq: number; warned?: Record<string, number> }
export const emptyLabor = (): LaborState => ({ searches: [], diffPay: false, phantom: {}, seq: 0 });
export const laborOf = (s: { labor?: LaborState }): LaborState => s.labor ?? emptyLabor();
const edit = (s: GameData): LaborState => (s.labor = { ...laborOf(s), searches: [...laborOf(s).searches], phantom: { ...laborOf(s).phantom } });

export interface ChannelInfo { id: SearchChannel; icon: string; label: string; short: string; stage: 1 | 2 | 3; wait: [number, number]; tiers: { label: string; cost: number; n: [number, number] }[] }
/** v1.62.5: EINE Quelle für die Suchdauer (Text und tatsächlicher Zeitpunkt der Kandidaten). */
const WAIT = { BA: [5, 10], PORTAL: [2, 5], MA_WERBEN: [3, 6], HEADHUNTER: [7, 14] } as const satisfies Record<string, [number, number]>;
export const waitText = (id: keyof typeof WAIT): string => `${WAIT[id][0]}–${WAIT[id][1]}`;
export const CHANNELS: Record<SearchChannel, ChannelInfo> = {
  BA: { id: 'BA', icon: '🏛', label: 'Bundesagentur für Arbeit (Jobbörse)', short: `kostenlos · ${waitText('BA')} Tage · Quereinsteiger/Minijob · Chance auf Eingliederungszuschuss (30–40 % Lohn, 6 Mon.)`, stage: 1, wait: [...WAIT.BA], tiers: [{ label: 'Stelle melden', cost: 0, n: [2, 3] }] },
  PORTAL: { id: 'PORTAL', icon: '💻', label: 'Online-Jobportale (Indeed / StepStone)', short: `80–350 € · ${waitText('PORTAL')} Tage · breites Feld, Teilzeit/Vollzeit/Fahrer`, stage: 1, wait: [...WAIT.PORTAL], tiers: [{ label: 'Basis-Anzeige', cost: 80, n: [1, 2] }, { label: 'Premium', cost: 180, n: [2, 3] }, { label: 'Top-Reichweite', cost: 350, n: [3, 4] }] },
  MA_WERBEN: { id: 'MA_WERBEN', icon: '🤝', label: 'Mitarbeiter werben Mitarbeiter', short: 'Prämie 200–500 € erst nach 3 Monaten · hohe Treue · Team-Moral ≥ 70 %', stage: 1, wait: [...WAIT.MA_WERBEN], tiers: [{ label: '200 € Prämie', cost: 200, n: [1, 1] }, { label: '350 € Prämie', cost: 350, n: [1, 2] }, { label: '500 € Prämie', cost: 500, n: [2, 2] }] },
  HEADHUNTER: { id: 'HEADHUNTER', icon: '🎯', label: 'Fachkräfte-Recruiting / Headhunting', short: `900–2.500 € · ${waitText('HEADHUNTER')} Tage · fertige Gesellen, Desinfektoren, Objektleiter`, stage: 3, wait: [...WAIT.HEADHUNTER], tiers: [{ label: 'Geselle (LG 6–7)', cost: 900, n: [1, 2] }, { label: 'Desinfektor (LG 3)', cost: 1700, n: [1, 2] }, { label: 'Objektleiter (LG 8)', cost: 2500, n: [1, 1] }] },
};
export const ZEIT = { stage: 2 as const, rateMin: 28, rateMax: 42, minHours: 4 };
export const CHANNEL_LIST = Object.values(CHANNELS);

/** Fachkräftemangel: Sommer, Frühling und teure Stadtteile → Kandidaten fordern mehr (bis +15 % über Tarif). */
export function shortage(s: Pick<GameData, 'day' | 'setup' | 'hq'>): number {
  const se = seasonOf(s.day); let x = se === 'SOMMER' ? 0.07 : se === 'FRUEHLING' ? 0.03 : 0;
  const d = distOf(s.setup, s.hq?.hqDistrictId)?.incomeClass; if (d === 'LUXUS') x += 0.08; else if (d === 'GEHOBEN') x += 0.04;
  return Math.min(0.15, Math.round(x * 100) / 100);
}
export const channelLocked = (s: Pick<GameData, 'guidance' | 'day' | 'reputation' | 'employees' | 'crews'>, stage: 1 | 2 | 3): string | null =>
  s.guidance === 'VOLL' || stage <= serviceStageOf(s) ? null : `Dieser Kanal wird mit wachsender Firma frei (Stufe ${stage}) – oder wähle „Alles sofort“.`;
const staffOnly = (s: GameData) => s.employees.filter((e) => e.employmentType !== 'INHABER' && e.form !== 'ZEITARBEIT');
export const teamMorale = (s: GameData): number => { const st = staffOnly(s); return st.length ? st.reduce((a, e) => a + e.morale, 0) / st.length : 0; };

export function startSearch(s: GameData, channel: SearchChannel, tier: number, track?: Search['track']): { ok: boolean; message: string } {
  const ch = CHANNELS[channel]; const t = ch?.tiers[tier]; if (!ch || !t) return { ok: false, message: 'Unbekannter Kanal.' };
  const lock = channelLocked(s, track ? 1 : ch.stage); if (lock) return { ok: false, message: lock };
  const L = laborOf(s);
  if (L.searches.some((x) => x.channel === channel && x.track === track)) return { ok: false, message: 'Auf diesem Kanal läuft schon eine Suche.' };
  if (channel === 'MA_WERBEN') { if (!staffOnly(s).length) return { ok: false, message: 'Ohne Team gibt es niemanden, der werben kann.' }; if (teamMorale(s) < 70) return { ok: false, message: `Team-Moral ${Math.round(teamMorale(s))} % – Mitarbeiter empfehlen die Firma erst ab 70 %.` }; }
  const upfront = channel === 'MA_WERBEN' ? 0 : t.cost;
  if (upfront > 0) { const er = areaCheck(s, upfront); if (er) return { ok: false, message: er }; }
  const E = edit(s); const id = `srch_${s.day}_${E.seq++}`;
  const wait = ch.wait[0] + Math.floor(iso(`wait|${id}`) * (ch.wait[1] - ch.wait[0] + 1));
  E.searches.push({ id, channel, tier, startDay: s.day, readyDay: s.day + wait, cost: t.cost, track });
  if (upfront > 0) spendArea(s, upfront, 'HR', `${ch.label}: ${t.label}`);
  const msg = `${ch.icon} Suche gestartet (${t.label}) – Kandidaten in ca. ${wait} Tagen.`;
  s.log = [{ day: s.day, type: 'INFO' as const, text: msg }, ...s.log].slice(0, 120); // v1.62.6: Start im Protokoll nachvollziehbar
  return { ok: true, message: msg };
}

const TIER_CERTS: CertificateType[][] = [['GLAS_PROFI', 'MASCHINEN'], ['RKI', 'DESINFEKTOR'], ['VORARBEITER', 'OBJEKTLEITER', 'ADA']];
/** Kandidaten eines fertigen Suchauftrags (Hash-RNG, deterministisch je Suche). */
export function searchApplicants(s: GameData, q: Search): Applicant[] {
  const r = mulberry32(hashStr(q.id)); const ch = CHANNELS[q.channel]; const t = ch.tiers[q.tier];
  const n = t.n[0] + Math.floor(r() * (t.n[1] - t.n[0] + 1)); const sh = shortage(s); const out: Applicant[] = [];
  for (let i = 0; i < n; i++) {
    const a = generateApplicant(r, s.day, q.channel === 'BA' ? 'ARBEITSAGENTUR' : q.channel === 'MA_WERBEN' ? 'EMPFEHLUNG' : q.channel === 'HEADHUNTER' ? 'HEADHUNTER' : 'PORTAL');
    a.id = `app_${q.id}_${i}`; a.createdDay = s.day;
    if (q.track) {
      a.track = q.track; a.age = 16 + Math.floor(r() * 9); a.desiredType = 'VOLLZEIT'; a.desiredHourlyGross = 0; a.certificates = ['BASIS'];
      a.backgroundStory = q.track === 'UMSCHUELER' ? 'Umschulung über die Arbeitsagentur – bringt Berufserfahrung aus einer anderen Branche mit.' : q.track === 'EQ' ? 'Möchte die Branche in 2–4 Wochen kennenlernen (Einstiegsqualifizierung).' : 'Schulabgänger/in, möchte Gebäudereiniger/in lernen.';
      if (q.track === 'UMSCHUELER') a.age = 24 + Math.floor(r() * 18);
      a.resumeSummary = `${a.age} J., ${q.track === 'AZUBI' ? 'Ausbildungsplatz gesucht' : q.track === 'EQ' ? 'Praktikum / EQ' : 'Umschüler/in'}.`; out.push(a); continue;
    }
    if (q.channel === 'BA') { a.desiredType = r() < 0.55 ? 'MINIJOB' : 'TEILZEIT'; a.desiredHourlyGross = Math.max(a.desiredHourlyGross, minWageOf(s)); if (r() < 0.45) { a.subsidyPct = r() < 0.5 ? 0.3 : 0.4; a.backgroundStory = 'Zuletzt arbeitslos gemeldet – Eingliederungszuschuss möglich.'; } }
    if (q.channel === 'PORTAL') { a.desiredHourlyGross = Math.round(a.desiredHourlyGross * (1 + sh) * 100) / 100; }
    if (q.channel === 'MA_WERBEN') { a.desiredHourlyGross = Math.round(a.desiredHourlyGross * 100) / 100; a.backgroundStory = 'Wurde von einem Kollegen empfohlen.'; a.referral = t.cost; }
    if (q.channel === 'HEADHUNTER') {
      a.desiredType = 'VOLLZEIT'; a.certificates = ['BASIS', ...TIER_CERTS[q.tier]]; a.lg = [6, 3, 8][q.tier]; a.tierLabel = t.label;
      for (const k of Object.keys(a.hiddenStats) as (keyof typeof a.hiddenStats)[]) a.hiddenStats[k] = Math.min(95, a.hiddenStats[k] + 12);
      a.desiredHourlyGross = Math.round(lgRate(a.lg) * (1 + sh) * 100) / 100; a.backgroundStory = `Fachkraft über Headhunter vermittelt (${t.label}).`;
      a.resumeSummary = `${a.age} J., ${a.certificates.length} Zertifikate, LG ${a.lg}.`;
    }
    out.push(a);
  }
  return out;
}
/** Beim Einstellen: Zuschuss, Empfehlungsprämie, vorgegebene Lohngruppe übernehmen. */
export function onHire(s: GameData, a: Applicant, emp: Employee): void {
  if (a.subsidyPct) emp.subsidy = { until: s.day + 180, pct: a.subsidyPct };
  if (a.referral) { emp.referral = { due: s.day + 90, amount: a.referral }; emp.loyalty = Math.min(100, emp.loyalty + 12); }
  if (a.lg) emp.lg = a.lg;
}

/** Zeitarbeit: Entleih für morgen. Stundensatz 28–42 € (Mangel & Nachfrage), Mindestabnahme 4 h; Abrechnung nach dem Einsatz. */
export const zeitRate = (s: GameData, seed = ''): number => { const sh = shortage(s); const base = ZEIT.rateMin + (ZEIT.rateMax - ZEIT.rateMin) * Math.min(1, (sh / 0.15) * 0.6 + iso(`zr|${s.day}|${seed}`) * 0.4); return Math.round(base * 100) / 100; };
export const tomorrowContracts = (s: GameData) => s.contracts.filter((c) => !c.subcontractedToPartner && c.offer.frequencyPerWeek > 0 && c.scheduledDays.includes((s.day + 1) % 7) && !c.subs?.[s.day + 1]);
export function bookZeitarbeit(s: GameData, contractId: string): { ok: boolean; message: string } {
  const lock = channelLocked(s, ZEIT.stage); if (lock) return { ok: false, message: lock };
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  const day = s.day + 1;
  if (c.subcontractedToPartner || c.offer.frequencyPerWeek === 0 || !c.scheduledDays.includes(day % 7)) return { ok: false, message: 'Morgen steht bei diesem Vertrag kein Einsatz an.' };
  if (c.subs?.[day]) return { ok: false, message: 'Für morgen ist schon eine Vertretung eingeplant.' };
  const rate = zeitRate(s, c.id); const min = rate * ZEIT.minHours; const er = areaCheck(s, min); if (er) return { ok: false, message: er };
  const r = mulberry32(hashStr(`zeit|${c.id}|${day}`)); const base = generateApplicant(r, s.day, 'KLEINANZEIGEN'); base.id = `app_zeit_${c.id}_${day}`;
  const e = applicantToEmployee(base, 'TEILZEIT'); e.id = `zeit_${c.id}_${day}`; e.name = `${e.name.split(' ')[0]} (Zeitarbeit)`; e.form = 'ZEITARBEIT'; e.tempDay = day; e.hourlyGross = rate; e.certificates = ['BASIS']; e.hasDrivingLicense = true;
  for (const k of Object.keys(e.stats) as (keyof typeof e.stats)[]) e.stats[k] = Math.max(48, Math.min(62, e.stats[k]));
  e.traits = []; e.revealedTraits = []; e.morale = 70; e.loyalty = 40;
  s.employees = [...s.employees, e]; c.subs = { ...(c.subs ?? {}), [day]: e.id };
  return { ok: true, message: `🧑‍🔧 Zeitarbeitskraft für morgen gebucht (${rate.toFixed(2).replace('.', ',')} €/h, mind. ${ZEIT.minHours} h) – ${c.offer.title}.` };
}
/** Nach dem Einsatztag: Leihkraft abrechnen und entfernen (keine Monatsabrechnung, keine Garantiestunden). */
export function tempTick(s: GameData, log: (t: 'INFO' | 'WARNING', x: string) => void): void {
  const gone = s.employees.filter((e) => e.form === 'ZEITARBEIT' && (e.tempDay ?? 0) < s.day); if (!gone.length) return;
  for (const e of gone) {
    const pay = Math.round(Math.max(e.monthlyEarningsGross, e.hourlyGross * ZEIT.minHours) * 100) / 100;
    spendArea(s, pay, 'HR', `Zeitarbeit: ${e.name}`);
    for (const c of s.contracts) { if (c.subs) { const subs = { ...c.subs }; for (const k of Object.keys(subs)) if (subs[Number(k)] === e.id) delete subs[Number(k)]; c.subs = subs; } if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = ''; }
    s.employees = s.employees.filter((x) => x.id !== e.id);
    log('INFO', `🧑‍🔧 Zeitarbeit abgerechnet: ${e.name} – ${pay.toFixed(2).replace('.', ',')} €.`);
  }
}

/** Täglich: fertige Suchen → Kandidaten, Leihkräfte, Empfehlungsprämien, Phantomlohn-Prüfung. */
export function laborDaily(s: GameData, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void): void {
  const L0 = s.labor; if (L0) {
    const due = L0.searches.filter((q) => q.readyDay <= s.day);
    if (due.length) {
      const E = edit(s); E.searches = E.searches.filter((q) => q.readyDay > s.day);
      for (const q of due) { const apps = searchApplicants(s, q); s.applicants = [...s.applicants, ...apps].slice(-24); log('SUCCESS', `${CHANNELS[q.channel].icon} ${q.track ? 'Ausbildung' : CHANNELS[q.channel].label}: ${apps.length} Kandidat(en) – siehe Bewerbungen.`); }
    }
  }
  tempTick(s, log);
  for (const e of s.employees) if (e.referral && s.day >= e.referral.due) { spendArea(s, e.referral.amount, 'HR', `Empfehlungsprämie (${e.name})`); log('INFO', `🎁 Empfehlungsprämie ${e.referral.amount} € ausgezahlt (3 Monate Betriebszugehörigkeit: ${e.name}).`); delete e.referral; }
  phantomReview(s, log);
}

// ---------- RTV-Zuschläge & Phantomlohn ----------
export interface VisitPay { euro: number; night: number; sunday: number; overtime: number; hazard: number; diff: number; phantom: boolean; gap: number }
const hazardOf = (o: Pick<JobOffer, 'tpl'>): number => {
  const t = o.tpl ? TPL_BY_ID[o.tpl] : undefined; if (!t) return 0;
  if (t.must.some((r) => r.k === 'G' && r.ids.includes('HEAVYPSA'))) return SURCHARGE.hazardMax;
  if (t.height || t.must.some((r) => r.k === 'L' || (r.k === 'G' && r.ids.includes('GUTTER')))) return 0.15;
  if (t.must.some((r) => r.k === 'C' && r.tag === 'RKI') || t.tags.includes('RKI')) return SURCHARGE.hazardMin;
  return 0;
};
export const offerLg = (o: Pick<JobOffer, 'tpl'>): number | undefined => (o.tpl ? TPL_BY_ID[o.tpl]?.tarifLg : undefined);
const nightMinutes = (o: Pick<JobOffer, 'requiredShift' | 'tpl'>, paidH: number): number => {
  const t = o.tpl ? TPL_BY_ID[o.tpl] : undefined; if (t?.fmt === 'NOTDIENST') return paidH * 60 * 0.5;
  const [a] = SLOT_RANGE[o.requiredShift]; const end = a + paidH * 60; return Math.max(0, Math.min(end, 29 * 60) - Math.max(a, 22 * 60));
};
/** Zusatzvergütung einer Person für einen Vorlagen-Einsatz: Zuschläge nach RTV + ggf. Differenzlohn. Ohne `tpl` immer 0 (Bot-/Altbestand neutral). */
export function visitPay(s: Pick<GameData, 'labor'>, o: Pick<JobOffer, 'tpl' | 'requiredShift'>, m: Employee, workedH: number, paidH: number, day: number): VisitPay {
  const z: VisitPay = { euro: 0, night: 0, sunday: 0, overtime: 0, hazard: 0, diff: 0, phantom: false, gap: 0 };
  if (!o.tpl || m.employmentType === 'INHABER' || m.form === 'ZEITARBEIT') return z;
  const h = m.hourlyGross; const base = Math.max(h, 0);
  z.night = Math.round((nightMinutes(o, paidH) / 60) * base * SURCHARGE.night * 100) / 100;
  z.sunday = day % 7 === 6 ? Math.round(paidH * base * SURCHARGE.sunday * 100) / 100 : 0;
  z.overtime = Math.round(Math.max(0, workedH - OVERTIME_HOURS) * base * SURCHARGE.overtime * 100) / 100;
  z.hazard = Math.round(paidH * base * hazardOf(o) * 100) / 100;
  const need = offerLg(o) ?? 1; const have = lgOf(m);
  if (need > have) { z.gap = Math.max(0, Math.round((lgRate(need) - h) * 100) / 100); if (z.gap > 0) { if (laborOf(s).diffPay) z.diff = Math.round(paidH * z.gap * 100) / 100; else z.phantom = true; } }
  z.euro = Math.round((z.night + z.sunday + z.overtime + z.hazard + z.diff) * 100) / 100; return z;
}
/** Vorschau für den Einsatz-Planer (gleiche Formel, ohne Buchung). */
export const planPay = (s: GameData, o: JobOffer, m: Employee | undefined, workedH: number, paidH: number, day: number): VisitPay | null => (m && o.tpl ? visitPay(s, o, m, workedH, paidH, day) : null);

export function notePhantom(s: GameData, empId: string): void { const E = edit(s); E.phantom[empId] = [...(E.phantom[empId] ?? []).filter((d) => s.day - d < 30), s.day]; }
export const PHANTOM_AT = 3;
const diffOwed = (s: GameData, empId: string): number => { const e = s.employees.find((x) => x.id === empId); return e ? Math.round((laborOf(s).phantom[empId] ?? []).length * 4 * Math.max(0.5, lgRate(Math.min(9, lgOf(e) + 1)) - e.hourlyGross) * 100) / 100 : 0; };
function phantomReview(s: GameData, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void): void {
  const L = laborOf(s); if (!Object.keys(L.phantom).length) return;
  for (const [id, days] of Object.entries(L.phantom)) {
    const e = s.employees.find((x) => x.id === id); const recent = days.filter((d) => s.day - d < 30);
    if (!e || recent.length < PHANTOM_AT || (s.comms?.inbox ?? []).some((m) => m.kind === 'PHANTOM' && m.empId === id) || s.day - (L.warned?.[id] ?? -99) < 14) continue;
    const owed = diffOwed(s, id); const E = edit(s); E.warned = { ...(E.warned ?? {}), [id]: s.day };
    const m = postMessage(s, mulberry32(hashStr(`ph|${id}|${s.day}`)), {
      channel: 'TEAM', kind: 'PHANTOM', icon: '⚖️', from: 'Zoll / FKS-Hinweis', title: `Phantomlohn-Risiko: ${e.name.split(' ')[0]}`, empId: id, expiresDay: s.day + 7,
      text: `${e.name} (LG ${lgOf(e)}) arbeitet wiederholt an Aufträgen mit höherer Lohngruppe – ohne Differenzlohn. Das kann bei einer Prüfung durch den Zoll (FKS) als Phantomlohn/Unterschreitung des Tarifs gelten. Offene Differenz ca. ${owed.toFixed(2).replace('.', ',')} €. Bei Fristablauf (7 Tage): Nachzahlung der Differenz plus 10 % Bußgeld, Moral −5.`,
      actions: [{ id: 'pay', label: '💶 Differenzlohn ab jetzt zahlen', hint: 'Nachzahlung der Differenz, Zuschlag automatisch bei jedem Einsatz', tone: 'good' }, { id: 'promote', label: '⬆ LG erhöhen', hint: 'Lohngruppe +1, Stundenlohn auf Tarif, Nachzahlung', tone: 'good' }, { id: 'later', label: '⏳ Später', hint: 'Fristablauf: Differenz + 10 % Bußgeld', tone: 'bad' }],
    });
    if (!m) log('WARNING', `⚖ Phantomlohn-Risiko bei ${e.name} (LG ${lgOf(e)}): Differenzlohn im Einsatz-Planer prüfen (Mitarbeiter-Ebene „Tarif“).`);
  }
}
export function raiseLg(s: GameData, empId: string, to?: number): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === empId); if (!e || e.employmentType === 'INHABER') return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  const cur = lgOf(e); const lg = Math.min(9, to ?? cur + 1); if (lg <= cur) return { ok: false, message: `${e.name} hat schon LG ${cur}.` };
  e.lg = lg; const rate = lgRate(lg); if (e.hourlyGross < rate) e.hourlyGross = rate; e.loyalty = Math.min(100, e.loyalty + 6); e.morale = Math.min(100, e.morale + 4);
  e.contractLog = [...(e.contractLog ?? []), { day: s.day, text: `Lohngruppe LG ${lg} (${rate.toFixed(2)} €/h)` }];
  const E = edit(s); delete E.phantom[empId];
  return { ok: true, message: `${e.name}: jetzt LG ${lg} (${rate.toFixed(2).replace('.', ',')} €/h).` };
}
export function resolvePhantom(s: GameData, m: Message, action: string): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === m.empId); if (!e) return { ok: true, message: 'Die Person ist nicht mehr im Team.' };
  const owed = diffOwed(s, e.id);
  if (action === 'pay') { if (owed > 0) spendArea(s, owed, 'HR', `Differenzlohn-Nachzahlung ${e.name}`); const E = edit(s); E.diffPay = true; delete E.phantom[e.id]; return { ok: true, message: `Differenzlohn ab jetzt automatisch; ${owed.toFixed(2)} € nachgezahlt.` }; }
  if (action === 'promote') { if (owed > 0) spendArea(s, owed, 'HR', `Differenzlohn-Nachzahlung ${e.name}`); return raiseLg(s, e.id); }
  const fine = Math.round(owed * 1.1 * 100) / 100; if (fine > 0) spendArea(s, fine, 'HR', `Phantomlohn: Nachzahlung + 10 % Bußgeld (${e.name})`); e.morale = Math.max(0, e.morale - 5);
  const E = edit(s); delete E.phantom[e.id]; return { ok: true, message: `Frist verstrichen: Nachzahlung + 10 % Bußgeld (${fine.toFixed(2)} €), Moral −5.` };
}
export const phantomDefault = 'later';

/** Lohn nach Beschäftigungsform für den Monatsabschluss: Garantie-Stunden, Netto/Brutto, Arbeitgeberanteil. */
export function guaranteedHours(e: Employee, base: number): number {
  if (e.form === 'WERKSTUDENT') return 40; if (e.form === 'ZEITARBEIT') return 0; if (e.form === 'AZUBI' || e.form === 'PRAKTIKANT' || e.form === 'UMSCHUELER') return 0; return base;
}
export const fullTimeMonthly = FULLTIME.monthly;
export const plannedTomorrow = (s: GameData, cid: string): string | undefined => { const c = s.contracts.find((x) => x.id === cid); return c ? plannedId(c, s.day + 1) : undefined; };
