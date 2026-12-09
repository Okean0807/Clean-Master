/**
 * v1.8 Firmenwert & Verkauf (Exit) + Entwicklungs-Historie.
 * Wert = Ertragswert (Gewinn × Multiplikator aus Ruf/Marge) + Substanz (Kasse − Schulden, Geräte, Fahrzeuge, Lager) + Vertragsbestand + Team + Marke − Abschläge.
 * Verkauf: 3 Bieter mit unterschiedlichen Faktoren; Kaufpreis − Darlehen − Steuer wird gebucht (Ledger-Invariante bleibt), Spiel endet mit „Verkauft“.
 */
import type { GameData, MonthReport } from '../types/state';
import { book } from './ledger';
import { cloneData } from './clone';
import { resaleValue } from './fleetOps';
import { strikeRisk } from './union';
import { clamp } from './rng';
import { startingCash } from './scenarios';

export interface HistoryEntry { month: number; day: number; revenue: number; profit: number; cash: number; reputation: number; staff: number; contracts: number; fleet: number; value: number }
export interface SaleState { day: number; price: number; buyer: string; net: number; text: string }
export interface ValuePart { label: string; value: number; hint: string }
export interface Valuation { parts: ValuePart[]; total: number; multiple: number; avgProfit: number; avgRevenue: number; marginPct: number }

export const VALUE = { minDays: 60, taxRate: 0.15, machineFactor: 0.45, chemPerLiter: 2.4, perStaff: 700, contractMonths: 5, brandPerPoint: 140 } as const;
export const histOf = (s: Pick<GameData, 'history'>): HistoryEntry[] => (Array.isArray(s.history) ? s.history : []);

/** Monatsabschluss → Historie (höchstens 60 Einträge). `revenue` = Umsatz des Monats (vor dem Zurücksetzen). */
export function pushHistory(s: GameData, report: MonthReport, revenue: number) {
  s.history = histOf(s); const v = valueFirm(s, report).total;
  s.history.push({ month: report.month, day: s.day, revenue: Math.round(revenue), profit: report.profit, cash: report.cashAfter, reputation: Math.round(s.reputation), staff: s.employees.filter((e) => e.employmentType !== 'INHABER').length, contracts: s.contracts.length, fleet: s.fleet.length, value: Math.round(v) });
  if (s.history.length > 60) s.history = s.history.slice(-60);
}

export function valueFirm(s: GameData, pending?: MonthReport): Valuation {
  const h = histOf(s).slice(-3); const rep = pending ?? s.lastReport;
  const profits = [...h.map((x) => x.profit), ...(pending ? [pending.profit] : [])].slice(-3); const revs = h.map((x) => x.revenue);
  const avgProfit = profits.length ? profits.reduce((a, b) => a + b, 0) / profits.length : rep?.profit ?? 0;
  const avgRevenue = revs.length ? revs.reduce((a, b) => a + b, 0) / revs.length : Math.max(0, s.monthRevenue);
  const marginPct = avgRevenue > 0 ? (avgProfit / avgRevenue) * 100 : 0;
  const multiple = Math.round((1.6 + (s.reputation / 100) * 1.8 + (marginPct > 8 ? 0.4 : marginPct < 0 ? -0.5 : 0)) * 100) / 100;
  const earnings = Math.max(0, avgProfit + s.founder.monthlyPersonalDraw * 0.4) * 12 * multiple * 0.5;
  const machines = s.machines.reduce((a, m) => a + m.price * VALUE.machineFactor * (m.condition / 100), 0);
  const fleet = s.fleet.reduce((a, v) => a + resaleValue(v, s.day), 0);
  const chem = s.chemicals.reduce((a, c) => a + c.litersRemaining * VALUE.chemPerLiter, 0);
  const substance = s.cash - s.debt + machines + fleet + chem;
  const contractVal = s.contracts.reduce((a, c) => a + (c.estimatedHoursPerVisit * c.agreedHourlyRateNet * Math.max(1, c.offer.frequencyPerWeek) * 4.3 * 0.12) * VALUE.contractMonths * (0.4 + (c.clientLoyalty / 100) * 0.6) * (c.satisfaction >= 60 ? 1 : 0.6), 0);
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const team = staff.reduce((a, e) => a + VALUE.perStaff * (0.6 + (e.stats.sorgfalt + e.stats.zuverlaessigkeit) / 250) + (e.certificates.length - 1) * 120, 0);
  const brand = Math.max(0, s.reputation - 50) * VALUE.brandPerPoint;
  const risk = strikeRisk(s).risk; const malus = (risk > 60 ? 0.06 : 0) + (s.events.length > 2 ? 0.04 : 0);
  const gross = earnings + substance + contractVal + team + brand;
  const parts: ValuePart[] = [
    { label: 'Ertragswert', value: Math.round(earnings), hint: `Ø Gewinn ${Math.round(avgProfit)} €/Monat × Multiplikator ${multiple}` },
    { label: 'Substanz (Kasse − Schulden, Lager)', value: Math.round(s.cash - s.debt + chem), hint: 'Liquidität und Chemie-Vorrat' },
    { label: 'Geräte', value: Math.round(machines), hint: `${s.machines.length} Gerät(e) nach Zustand` },
    { label: 'Fuhrpark', value: Math.round(fleet), hint: 'Zeitwert gekaufter Fahrzeuge (Leasing = 0)' },
    { label: 'Vertragsbestand', value: Math.round(contractVal), hint: `${s.contracts.length} Verträge, gewichtet nach Treue/Zufriedenheit` },
    { label: 'Team & Know-how', value: Math.round(team), hint: `${staff.length} Mitarbeitende, Zertifikate` },
    { label: 'Marke & Ruf', value: Math.round(brand), hint: `Ruf ${Math.round(s.reputation)} %` },
  ];
  if (malus) parts.push({ label: 'Abschlag (Risiken)', value: -Math.round(gross * malus), hint: 'Streikrisiko/offene Ereignisse' });
  return { parts, total: Math.max(0, Math.round(gross * (1 - malus))), multiple, avgProfit: Math.round(avgProfit), avgRevenue: Math.round(avgRevenue), marginPct: Math.round(marginPct * 10) / 10 };
}

export interface Buyer { id: string; name: string; icon: string; factor: number; pitch: string; price: number; net: number; tax: number; debt: number; ok: boolean; reason: string }
const BUYERS = [
  { id: 'konzern', name: 'Alpina Facility Group', icon: '🏢', base: 1.12, pitch: 'Konzern: zahlt gut für Verträge und Reputation.', needs: (s: GameData) => s.reputation >= 55 || s.contracts.length >= 6, why: 'Braucht Ruf ≥ 55 % oder ≥ 6 Verträge.' },
  { id: 'nachbar', name: 'Glanz & Co. (Nachbarfirma)', icon: '🧹', base: 0.96, pitch: 'Lokaler Wettbewerber: nimmt alles, aber zahlt weniger.', needs: () => true, why: '' },
  { id: 'investor', name: 'Nordkap Beteiligungen', icon: '💼', base: 1.2, pitch: 'Finanzinvestor: kauft nur gewinnbringende Firmen.', needs: (s: GameData) => (histOf(s).slice(-3).reduce((a, h) => a + h.profit, 0) > 0), why: 'Nur bei positivem Gewinn der letzten 3 Monate.' },
];
export const SALE_MIN_DAY = VALUE.minDays;
/** Angebote der Interessenten (schwanken leicht je Woche). Verkauf frühestens ab Tag 60. */
export function saleOffers(s: GameData): Buyer[] {
  const v = valueFirm(s).total; const wk = Math.floor(s.day / 7);
  return BUYERS.map((b) => {
    const wobble = 1 + (((wk * 37 + b.id.length * 11) % 13) - 6) / 100;
    const price = Math.round(v * b.base * wobble / 50) * 50;
    const gain = Math.max(0, price - (s.setup ? startingCash(s.setup) : 0)); const tax = Math.round(gain * VALUE.taxRate); const debt = s.debt;
    const early = s.day < SALE_MIN_DAY; const ok = !early && b.needs(s);
    return { id: b.id, name: b.name, icon: b.icon, factor: b.base, pitch: b.pitch, price, net: price - tax - debt, tax, debt, ok, reason: early ? `Verkauf erst ab Tag ${SALE_MIN_DAY} (Firma muss sich zeigen).` : ok ? '' : b.why };
  });
}

export function sellFirm(data: GameData, buyerId: string): { state: GameData; ok: boolean; message: string } {
  if (data.sold) return { state: data, ok: false, message: 'Die Firma ist bereits verkauft.' };
  const o = saleOffers(data).find((x) => x.id === buyerId); if (!o) return { state: data, ok: false, message: 'Unbekannter Käufer.' };
  if (!o.ok) return { state: data, ok: false, message: o.reason };
  const s = cloneData(data);
  s.cash += o.price; book(s, 'FIRM_SALE', o.price, `Verkauf an ${o.name}`);
  if (o.debt > 0) { s.cash -= o.debt; book(s, 'DEBT', -o.debt, 'Ablösung Darlehen bei Verkauf'); s.debt = 0; }
  if (o.tax > 0) { s.cash -= o.tax; book(s, 'TAX', -o.tax, 'Steuer auf Veräußerungsgewinn'); }
  const text = `Verkauft an ${o.name} für ${o.price.toLocaleString('de-DE')} € – nach Darlehen und Steuer bleiben ${o.net.toLocaleString('de-DE')} €.`;
  s.sold = { day: s.day, price: o.price, buyer: o.name, net: o.net, text };
  s.gameOver = `🏁 ${text} Dein Lebenswerk hat einen neuen Besitzer.`;
  s.log = [{ day: s.day, type: 'SUCCESS' as const, text: `🏁 ${text}` }, ...s.log].slice(0, 120);
  return { state: s, ok: true, message: text };
}
export const _clamp = clamp;
