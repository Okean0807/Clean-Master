import { outpostRent } from './outposts';
import { WEEKS_PER_MONTH } from './tenderEngine';
/** v1.51: Kassenprognose 30/60/90 Tage (rein, ohne Mutation). Eingänge: offene Rechnungen nach Fälligkeit + künftige Einsätze regelmäßiger Verträge
 *  (Zahlungsziel eingerechnet). Ausgaben: Monatsabschlüsse (Personal, Sozialabgaben, Miete, Fixkosten, Steuern/USt, Kredit, Entnahme …). */
import type { GameData } from '../types/state';
import { ECON, DAYS_PER_MONTH, absenceReserve, staticCosts, staffIndirect } from './simulation';
import { expectedInvoiceNet, invoiceTermDays } from './payTerms';
import { officeBonus } from './simulation';
import { dueOn } from './dispatch';

export const HORIZONS = [30, 60, 90] as const;
export type Horizon = (typeof HORIZONS)[number];
export interface CashLine { key: string; label: string; amount: number }
export interface CashHorizon {
  days: Horizon; inflow: number; outflow: number; balance: number; min: number; minDay: number;
  lines: CashLine[]; main: CashLine | null; gap: boolean; low: boolean;
  /** v1.62.5: Tage (Index) der Monatsabschlüsse im Horizont – erklärt Sprünge zwischen 30/60/90 Tagen */ closings: number[];
}

export type CostGroup = 'PERSONAL' | 'FIX' | 'VAR' | 'CREDIT' | 'PRIVATE' | 'TAX';
export interface CostRow extends CashLine { group: CostGroup; note?: string }
export const COST_GROUP_LABEL: Record<CostGroup, string> = { PERSONAL: 'Personal', FIX: 'Fixkosten', VAR: 'Variable Kosten (Schätzung)', CREDIT: 'Kredit', PRIVATE: 'Privat (Inhaber)', TAX: 'Steuern (Schätzung)' };

/** v1.63: Erwartete monatliche Kosten, postenweise – EINE Quelle für Fixkosten-Karte, Kassenprognose und (über `staticCosts`) den Monatsabschluss. */
export function monthlyCosts(s: GameData): CostRow[] {
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const planned = (id: string) => s.contracts.filter((c) => c.assignedEmployeeId === id && !c.subcontractedToPartner).reduce((a, c) => a + c.estimatedHoursPerVisit * Math.max(1, c.scheduledDays.length || 1) * WEEKS_PER_MONTH, 0);
  let wages = 0, social = 0;
  for (const e of staff) {
    const hrs = Math.max(ECON.guaranteedHours[e.employmentType], planned(e.id));
    const g = e.employmentType === 'MINIJOB' ? Math.min(603, hrs * e.hourlyGross) : hrs * e.hourlyGross;
    wages += g; social += g * (e.employmentType === 'MINIJOB' ? ECON.minijobRate : ECON.socialRate + ECON.leaveRate);
  }
  const sc = staticCosts(s, wages);
  const lr = s.lastReport; const pick = (re: RegExp) => lr ? lr.lines.filter((l) => l.amount < 0 && re.test(l.label)).reduce((a, l) => a - l.amount, 0) : 0;
  const fmt = (v: number) => Math.round(v).toLocaleString('de-DE');
  const first = ECON.firstMonthDraw; const draw = s.founder.monthlyPersonalDraw;
  const rows: CostRow[] = [
    { key: 'WAGES', group: 'PERSONAL', label: 'Löhne', amount: wages }, { key: 'SOCIAL', group: 'PERSONAL', label: 'Sozialabgaben & Urlaub (AG-Anteile)', amount: social },
    { key: 'ABSENCE', group: 'PERSONAL', label: 'Rücklage Ausfallzeiten', amount: absenceReserve(s, wages), note: `${Math.round(ECON.absenceRate * 1000) / 10} % der Lohnsumme` },
    { key: 'OFFICE', group: 'PERSONAL', label: 'Büropersonal', amount: sc.office },
    { key: 'RENT', group: 'FIX', label: 'Miete', amount: sc.premise, note: s.hq ? (outpostRent(s) ? 'Grundmiete × Stadtteil + Stützpunkte' : 'Grundmiete × Stadtteil') : undefined },
    { key: 'INSURANCE', group: 'FIX', label: 'Betriebshaftpflicht & Versicherungen', amount: sc.insurance },
    { key: 'ACCOUNTANT', group: 'FIX', label: 'Steuerberater / Lohnbuchhaltung', amount: sc.bookkeeping },
    { key: 'LEGAL', group: 'FIX', label: 'Rechtsform, IHK/HWK & Beiträge', amount: sc.legal },
    { key: 'BG', group: 'FIX', label: 'BG BAU (Berufsgenossenschaft)', amount: sc.bg, note: `${Math.round(ECON.bgRate * 1000) / 10} % der Lohnsumme` },
    { key: 'LEASE', group: 'FIX', label: 'Fahrzeug-Leasing', amount: sc.lease }, { key: 'VEHICLES', group: 'FIX', label: 'Fahrzeug-Wartung & Kfz-Steuer', amount: sc.vehicles },
    { key: 'MACHINES', group: 'FIX', label: 'Geräte-Wartung', amount: sc.machines }, { key: 'WORKS', group: 'FIX', label: 'Betriebsrat (Freistellung, Sachkosten)', amount: sc.works },
    { key: 'FUEL', group: 'VAR', label: 'Kraftstoff', amount: pick(/^Kraftstoff/) || (lr ? 0 : s.contracts.length * 12) },
    { key: 'SUPPLIES', group: 'VAR', label: 'Chemie & Reparaturen', amount: pick(/^Chemie/) || (lr ? 0 : s.contracts.length * 28) },
    { key: 'MARKETING', group: 'VAR', label: 'Werbung & Abos', amount: pick(/^Werbung/) }, { key: 'OVERHEAD', group: 'VAR', label: 'Verwaltung & Nebenkosten', amount: Math.max(pick(/^Verwaltung & Nebenkosten/), staffIndirect(s)), note: `${Math.round(ECON.overheadRate * 100)} % vom Umsatz (über ${fmt(ECON.overheadStep.from)} €: +${Math.round(ECON.overheadStep.rate * 100)} %)${staffIndirect(s) ? ` + ${fmt(staffIndirect(s))} € indirekte Personalkosten` : ''}` },
    { key: 'REPAY', group: 'CREDIT', label: 'Kredit: Tilgung', amount: sc.repay, note: `Restschuld ${fmt(s.debt)} €` }, { key: 'INTEREST', group: 'CREDIT', label: 'Kredit: Zinsen', amount: sc.interest, note: '0,4 % der Restschuld / Monat' },
    { key: 'DRAW', group: 'PRIVATE', label: 'Privatentnahme', amount: draw, note: `1. Monat ${Math.round(first * 100)} %: ${fmt(draw * first)} € → ab 2. Monat: ${fmt(draw)} €` },
    { key: 'TAX', group: 'TAX', label: 'Einkommen-/Gewerbesteuer (Schätzung)', amount: pick(/^Steuern \(ESt/) },
  ];
  return rows.filter((r) => r.amount > 0.5).map((r) => ({ ...r, amount: Math.round(r.amount) }));
}
/** Kompatibel zur Kassenprognose: dieselben Posten, ohne Gruppen-Metadaten. */
export const monthlyOutflow = (s: GameData): CashLine[] => monthlyCosts(s).map(({ key, label, amount }) => ({ key, label, amount }));

export function cashForecast(s: GameData): CashHorizon[] {
  const reg = s.setup?.taxStatus === 'REGELBESTEUERUNG'; const out = monthlyOutflow(s); const monthly = out.reduce((a, r) => a + r.amount, 0);
  const inflowOn = new Map<number, number>(); const add = (d: number, v: number) => inflowOn.set(d, (inflowOn.get(d) ?? 0) + v);
  for (const i of s.invoices) add(Math.max(s.day + 1, i.dueDay), i.amountNet + i.vatAmount);
  const last = s.day + 90;
  for (const c of s.contracts) {
    if (c.subcontractedToPartner) continue;
    const term = invoiceTermDays(c.offer.segment, c.pricingPackage, officeBonus(s, 'BUCHHALTUNG')); const per = expectedInvoiceNet(c) * (reg ? 1.19 : 1);
    const end = c.ending && c.endDay ? Math.min(last, c.endDay) : last;
    for (let v = s.day; v <= end; v++) if (dueOn(s, c, v)) { const pay = v + term; if (pay > s.day && pay <= last) add(pay, per); }
  }
  const res: CashHorizon[] = []; const vatShare = reg ? 0.19 / 1.19 : 0;
  for (const h of HORIZONS) {
    const closings: number[] = []; let bal = s.cash, inflow = 0, outflow = 0, min = s.cash, minDay = 0; const lines = new Map<string, CashLine>();
    for (let t = s.day + 1; t <= s.day + h; t++) {
      const inc = inflowOn.get(t) ?? 0; bal += inc; inflow += inc;
      if (t % DAYS_PER_MONTH === 0) {
        closings.push(t); const drawF = Math.round(t / DAYS_PER_MONTH) <= 1 ? ECON.firstMonthDraw : 1; // Anlaufmonat: nur halbe Entnahme (wie monthlyClosing)
        let o = monthly; for (const r of out) { const amt = r.key === 'DRAW' ? Math.round(r.amount * drawF) : r.amount; if (r.key === 'DRAW') o -= r.amount - amt; const l = lines.get(r.key) ?? { ...r, amount: 0 }; l.amount += amt; lines.set(r.key, l); }
        if (vatShare) { const monthInc = [...Array(DAYS_PER_MONTH).keys()].reduce((a, k) => a + (inflowOn.get(t - k) ?? 0), 0); const vat = monthInc * vatShare; o += vat; const l = lines.get('VAT') ?? { key: 'VAT', label: 'Umsatzsteuer-Zahllast', amount: 0 }; l.amount += vat; lines.set('VAT', l); }
        bal -= o; outflow += o;
      }
      if (bal < min) { min = bal; minDay = t - s.day; }
    }
    const ls = [...lines.values()].map((l) => ({ ...l, amount: Math.round(l.amount) })).sort((a, b) => b.amount - a.amount);
    res.push({ days: h, inflow: Math.round(inflow), outflow: Math.round(outflow), balance: Math.round(bal), min: Math.round(min), minDay, lines: ls, main: ls[0] ?? null, closings, gap: min < 0, low: min < Math.max(500, monthly * 0.25) });
  }
  return res;
}
/** Erster Horizont mit Kassenlücke bzw. kritischem Minimum (für Warnungen/„Was jetzt?“). */
export const firstCashProblem = (f: CashHorizon[]): CashHorizon | null => f.find((x) => x.gap) ?? f.find((x) => x.low) ?? null;
