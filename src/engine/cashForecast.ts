import { outpostRent } from './outposts';
import { WEEKS_PER_MONTH } from './tenderEngine';
/** v1.51: Kassenprognose 30/60/90 Tage (rein, ohne Mutation). Eingänge: offene Rechnungen nach Fälligkeit + künftige Einsätze regelmäßiger Verträge
 *  (Zahlungsziel eingerechnet). Ausgaben: Monatsabschlüsse (Personal, Sozialabgaben, Miete, Fixkosten, Steuern/USt, Kredit, Entnahme …). */
import type { GameData } from '../types/state';
import { ECON, DAYS_PER_MONTH } from './simulation';
import { expectedInvoiceNet, invoiceTermDays } from './payTerms';
import { officeBonus } from './simulation';
import { HQ_PREMISES, CAPITAL_TIERS } from '../data/catalog';
import { dueOn } from './dispatch';
import { legalMonthly } from './foundation';

export const HORIZONS = [30, 60, 90] as const;
export type Horizon = (typeof HORIZONS)[number];
export interface CashLine { key: string; label: string; amount: number }
export interface CashHorizon {
  days: Horizon; inflow: number; outflow: number; balance: number; min: number; minDay: number;
  lines: CashLine[]; main: CashLine | null; gap: boolean; low: boolean;
  /** v1.62.5: Tage (Index) der Monatsabschlüsse im Horizont – erklärt Sprünge zwischen 30/60/90 Tagen */ closings: number[];
}

/** Erwartete monatliche Ausgaben nach Posten (aus dem aktuellen Betrieb, nicht aus dem letzten Bericht). */
export function monthlyOutflow(s: GameData): CashLine[] {
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const planned = (id: string) => s.contracts.filter((c) => c.assignedEmployeeId === id && !c.subcontractedToPartner).reduce((a, c) => a + c.estimatedHoursPerVisit * Math.max(1, c.scheduledDays.length || 1) * WEEKS_PER_MONTH, 0);
  let wages = 0, social = 0;
  for (const e of staff) {
    const hrs = Math.max(ECON.guaranteedHours[e.employmentType], planned(e.id));
    const g = e.employmentType === 'MINIJOB' ? Math.min(603, hrs * e.hourlyGross) : hrs * e.hourlyGross;
    wages += g; social += g * (e.employmentType === 'MINIJOB' ? ECON.minijobRate : ECON.socialRate + ECON.leaveRate);
  }
  const office = s.officeStaff.reduce((a, o) => a + o.monthlySalaryGross * 1.21, 0);
  const premise = s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent * (s.setup.districts.find((d) => d.id === s.hq!.hqDistrictId)?.priceMultiplier ?? 1) + outpostRent(s) : 0; // v1.57
  const lease = s.fleet.filter((v) => v.acquisitionType === 'LEASE').reduce((a, v) => a + v.monthlyLease, 0);
  const fixed = ECON.insuranceFixed + (s.officeStaff.some((o) => o.role === 'BUCHHALTUNG') ? 0 : ECON.bookkeepingFixed) + legalMonthly(s) + wages * ECON.bgRate + s.fleet.reduce((a, v) => a + 25, 0) + s.machines.reduce((a, m) => a + m.maintenanceCostMonthly, 0);
  const tier = s.setup ? CAPITAL_TIERS[s.setup.capitalTier] : CAPITAL_TIERS.SPARER;
  const loan = Math.min(s.debt, tier.monthlyDebtService) + s.debt * 0.004;
  const lr = s.lastReport; const pick = (re: RegExp) => lr ? lr.lines.filter((l) => l.amount < 0 && re.test(l.label)).reduce((a, l) => a - l.amount, 0) : 0;
  const variable = lr ? pick(/Kraftstoff|Chemie|Werbung|Verwaltung/) : Math.round(s.contracts.length * 40);
  const rows: CashLine[] = [
    { key: 'WAGES', label: 'Löhne & Sozialabgaben', amount: wages + social }, { key: 'OFFICE', label: 'Büropersonal', amount: office }, { key: 'RENT', label: 'Miete', amount: premise },
    { key: 'FIXED', label: 'Versicherung, Steuerberater, Fixkosten', amount: fixed + lease }, { key: 'LOAN', label: 'Kreditrate & Zinsen', amount: loan },
    { key: 'DRAW', label: 'Privatentnahme', amount: s.founder.monthlyPersonalDraw }, { key: 'VAR', label: 'Kraftstoff, Chemie, Werbung', amount: variable },
  ];
  return rows.filter((r) => r.amount > 0.5).map((r) => ({ ...r, amount: Math.round(r.amount) }));
}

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
