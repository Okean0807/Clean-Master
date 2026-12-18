/**
 * v1.58 Jahresabschluss: alle 12 Monatsabschlüsse (360 Tage) entsteht automatisch ein strukturierter Jahresbericht.
 * Rein analytisch: sammelt nur Monatszeilen/Einsatzzähler, bucht nichts, ändert keine Balance (Bot-neutral).
 */
import type { GameData, MonthReport } from '../types/state';
import { SPEC_ORDER, SPECS, type SpecId } from '../data/specializations';
import { specLevel } from './specialization';
import { outpostsOf } from './outposts';
import { brandOf } from './marketing';
import { azubis } from './ausbildung';
import { repPrivate, starsOf } from './reputation2';

export type CostKey = 'PERSONAL' | 'MATERIAL' | 'TECHNIK' | 'MIETE' | 'MARKETING' | 'SONST';
export const COST_KEYS: CostKey[] = ['PERSONAL', 'MATERIAL', 'TECHNIK', 'MIETE', 'MARKETING', 'SONST'];
export const COST_LABEL: Record<CostKey, string> = { PERSONAL: 'Personal', MATERIAL: 'Chemie & Material', TECHNIK: 'Technik, Fahrzeuge & Wartung', MIETE: 'Miete & Filialen', MARKETING: 'Marketing', SONST: 'Sonstiges' };
export const YEAR_MONTHS = 12;
export type Rating = 'S' | 'A' | 'B' | 'C' | 'D';
export interface AnnualAcc { startDay: number; startCash: number; months: number; revenue: number; profit: number; costs: Record<CostKey, number>; visits: number; qSum: number; cashLow: number; cashHigh: number }
export interface Tip { key: string; v?: string }
export interface AnnualReport {
  year: number; day: number; revenue: number; profit: number; marginPct: number; costs: Record<CostKey, number>; cashStart: number; cashEnd: number; cashLow: number; cashHigh: number;
  visits: number; avgQuality: number; contracts: number; satisfaction: number; stars: number; specs: { id: SpecId; level: number }[]; staff: number; trainees: number; graduates: number; outposts: number; brand: number;
  score: number; rating: Rating; strong: Tip[]; potential: Tip[];
}
export interface AnnualState { acc: AnnualAcc; reports: AnnualReport[]; seen?: number }
export const ANNUAL_KEEP = 10;
const zeroCosts = (): Record<CostKey, number> => ({ PERSONAL: 0, MATERIAL: 0, TECHNIK: 0, MIETE: 0, MARKETING: 0, SONST: 0 });
export const newAcc = (s: Pick<GameData, 'day' | 'cash'>): AnnualAcc => ({ startDay: s.day, startCash: Math.round(s.cash), months: 0, revenue: 0, profit: 0, costs: zeroCosts(), visits: 0, qSum: 0, cashLow: s.cash, cashHigh: s.cash });
export const annualOf = (s: Pick<GameData, 'annual' | 'day' | 'cash'>): AnnualState => s.annual ?? { acc: newAcc(s), reports: [] };
const costKey = (label: string): CostKey | null => {
  if (/^Löhne|^Leerlauf|^Sozialabgaben|^Büropersonal|^Betriebsrat/.test(label)) return 'PERSONAL';
  if (/^Chemie/.test(label)) return 'MATERIAL';
  if (/Wartung|^Leasing|^Kraftstoff/.test(label)) return 'TECHNIK';
  if (/^Miete/.test(label)) return 'MIETE';
  if (/^Werbung/.test(label)) return 'MARKETING';
  if (/^Versicherung|^Verwaltung|^Kreditzinsen/.test(label)) return 'SONST';
  return null;
};
/** Einsatz-Zähler (aus `afterVisit`). */
export function annualVisit(s: GameData, quality: number): void { const a = annualOf(s); s.annual = { ...a, acc: { ...a.acc, visits: a.acc.visits + 1, qSum: a.acc.qSum + quality } }; }
/** Tagesbeobachtung der Kasse (Tief/Hoch). */
export function annualDay(s: GameData): void { const a = s.annual; if (!a) return; if (s.cash < a.acc.cashLow) a.acc.cashLow = s.cash; if (s.cash > a.acc.cashHigh) a.acc.cashHigh = s.cash; }

export function rate(r: Pick<AnnualReport, 'profit' | 'marginPct' | 'avgQuality' | 'contracts' | 'stars' | 'visits'>): { score: number; rating: Rating } {
  const p = r.profit < 0 ? 0 : r.marginPct < 3 ? 1 : r.marginPct < 8 ? 2 : r.marginPct < 13 ? 3 : 4;
  const q = r.visits < 5 ? 0 : r.avgQuality >= 88 ? 3 : r.avgQuality >= 78 ? 2 : r.avgQuality >= 65 ? 1 : 0;
  const c = r.contracts >= 8 ? 1.5 : r.contracts >= 4 ? 1 : r.contracts >= 2 ? 0.5 : 0;
  const k = r.stars >= 4.2 ? 1.5 : r.stars >= 3.6 ? 1 : r.stars >= 3 ? 0.5 : 0;
  const score = Math.round((p + q + c + k) * 10) / 10;
  return { score, rating: score >= 8.5 ? 'S' : score >= 7 ? 'A' : score >= 5 ? 'B' : score >= 3 ? 'C' : 'D' };
}
/** Konkrete Hinweise aus echten Zahlen (Schlüssel = deutsche Satzvorlage mit `{v}`). */
export function verdict(r: AnnualReport): { strong: Tip[]; potential: Tip[] } {
  const strong: Tip[] = [], potential: Tip[] = []; const pct = (x: number) => `${Math.round(x)} %`;
  if (r.profit > 0 && r.marginPct >= 8) strong.push({ key: 'Starke Marge: {v} Jahresüberschuss je Umsatz.', v: pct(r.marginPct) }); else if (r.profit <= 0) potential.push({ key: 'Das Jahr schließt mit Verlust – Preise, Personalkosten und Leerlauf prüfen.' }); else potential.push({ key: 'Marge nur {v} – Angebotspreise oder Fahrzeiten optimieren.', v: pct(r.marginPct) });
  if (r.visits >= 5) { if (r.avgQuality >= 85) strong.push({ key: 'Hohe Qualität: Ø {v} über alle Einsätze.', v: pct(r.avgQuality) }); else if (r.avgQuality < 72) potential.push({ key: 'Qualität nur Ø {v} – Ausstattung, Zeitbudget und Qualifikation prüfen.', v: pct(r.avgQuality) }); }
  if (r.stars >= 4) strong.push({ key: 'Sehr guter Ruf: {v} ★ im Privatbereich.', v: String(r.stars).replace('.', ',') }); else if (r.stars < 3.4) potential.push({ key: 'Ruf nur {v} ★ – Beschwerden vermeiden und Stammkunden pflegen.', v: String(r.stars).replace('.', ',') });
  const pers = r.revenue > 0 ? (r.costs.PERSONAL / r.revenue) * 100 : 0; if (pers > 62) potential.push({ key: 'Personalkosten bei {v} vom Umsatz – Auslastung und Tourenplanung verbessern.', v: pct(pers) }); else if (r.revenue > 0 && pers < 50 && r.profit > 0) strong.push({ key: 'Personalkosten im Griff: {v} vom Umsatz.', v: pct(pers) });
  if (r.contracts < 4) potential.push({ key: 'Nur {v} aktive Verträge – mehr Aufträge für stabile Einnahmen gewinnen.', v: String(r.contracts) }); else if (r.contracts >= 8) strong.push({ key: 'Breiter Vertragsbestand: {v} aktive Verträge.', v: String(r.contracts) });
  if (!r.specs.length) potential.push({ key: 'Noch keine Spezialisierung – eine Nische erhöht Preise und Zuschlagschance.' }); else if (r.specs.some((x) => x.level >= 2)) strong.push({ key: 'Spezialisierung auf Stufe 2+ ausgebaut.' });
  if (r.trainees + r.graduates > 0) strong.push({ key: 'Nachwuchs gesichert: {v} Auszubildende/Ausgelernte.', v: String(r.trainees + r.graduates) }); else if (r.staff >= 4) potential.push({ key: 'Kein Nachwuchs im Team – Ausbildung sichert Fachkräfte und Ruf.' });
  if (r.cashLow < 500 && r.cashLow < r.cashStart) potential.push({ key: 'Kasse fiel zeitweise auf {v} € – Rücklagen aufbauen.', v: String(Math.round(r.cashLow)) });
  if (r.brand >= 40) strong.push({ key: 'Markenbekanntheit {v} – Anfragen kommen von selbst.', v: pct(r.brand) }); else if (r.outposts === 0 && r.contracts >= 8) potential.push({ key: 'Viele Verträge, aber kein Stützpunkt – kürzere Wege sparen Zeit.' });
  return { strong: strong.slice(0, 4), potential: potential.slice(0, 4) };
}
export function buildReport(s: GameData, acc: AnnualAcc, year: number): AnnualReport {
  const stars = starsOf(repPrivate(s)); const specs = SPEC_ORDER.filter((id) => specLevel(s, id) > 0).map((id) => ({ id, level: specLevel(s, id) }));
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER' && e.form !== 'AZUBI'); const marginPct = acc.revenue > 0 ? Math.round((acc.profit / acc.revenue) * 1000) / 10 : 0;
  const base = {
    year, day: s.day, revenue: Math.round(acc.revenue), profit: Math.round(acc.profit), marginPct, costs: Object.fromEntries(COST_KEYS.map((k) => [k, Math.round(acc.costs[k])])) as Record<CostKey, number>,
    cashStart: acc.startCash, cashEnd: Math.round(s.cash), cashLow: Math.round(acc.cashLow), cashHigh: Math.round(acc.cashHigh), visits: acc.visits, avgQuality: acc.visits ? Math.round(acc.qSum / acc.visits) : 0,
    contracts: s.contracts.length, satisfaction: s.contracts.length ? Math.round(s.contracts.reduce((a, c) => a + c.satisfaction, 0) / s.contracts.length) : 0, stars, specs, staff: staff.length,
    trainees: azubis(s).length, graduates: s.employees.filter((e) => e.azubi && e.form !== 'AZUBI').length, outposts: outpostsOf(s).length, brand: Math.round(brandOf(s)),
  };
  const rt = rate(base); const full: AnnualReport = { ...base, ...rt, strong: [], potential: [] }; const v = verdict(full); return { ...full, strong: v.strong, potential: v.potential };
}
/** Monatsabschluss → Jahres-Sammler; nach 12 Monaten Bericht archivieren (höchstens `ANNUAL_KEEP`). */
export function annualMonth(s: GameData, report: MonthReport, revenueBefore: number): void {
  const a = annualOf(s); const acc: AnnualAcc = { ...a.acc, costs: { ...a.acc.costs } };
  for (const l of report.lines) { if (/^Umsatz \(eingegangen/.test(l.label)) { acc.revenue += l.amount; continue; } const k = costKey(l.label); if (k && l.amount < 0) acc.costs[k] += -l.amount; }
  void revenueBefore; acc.profit += report.profit; acc.months += 1; acc.cashLow = Math.min(acc.cashLow, s.cash); acc.cashHigh = Math.max(acc.cashHigh, s.cash);
  if (acc.months >= 3 && report.month % YEAR_MONTHS === 0) {
    const year = Math.round(report.month / YEAR_MONTHS); const rep = buildReport(s, acc, year);
    s.annual = { acc: newAcc(s), reports: [...a.reports, rep].slice(-ANNUAL_KEEP), seen: a.seen };
  } else s.annual = { ...a, acc };
}
export const SPEC_LABEL = (id: SpecId): string => SPECS[id].label;
