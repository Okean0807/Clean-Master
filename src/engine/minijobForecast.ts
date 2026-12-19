import type { ActiveContract, Employee } from '../types/game';
import { WEEKS_PER_MONTH } from './tenderEngine';
import type { GameData } from '../types/state';
import { MINIJOB_LIMIT, plannedMonthlyPay } from './tenderEngine';
import { estimateFor, isOneOff } from './dispatch';

export type MinijobLevel = 'OK' | 'WARN' | 'OVER';
export interface MinijobForecast {
  n: number; limit: number; earned: number; others: number; thisVisit: number; visits: number; thisMonth: number; projected: number; left: number; pct: number; level: MinijobLevel; text: string;
}
const r2 = (n: number) => Math.round(n * 100) / 100;

/** v1.50: Minijob-Prognose für die Planung (rein). Bisher verdient (Monat, inkl. Prämien) bzw. bereits fest geplante Einsätze anderer Verträge
 *  + dieser Vertrag × Einsätze/Monat gegen die 603-€-Grenze. Dieselbe Quelle wie die Prüfung in `validateAssignment` (`plannedMonthlyPay`). */
export function minijobForecast(s: GameData, emp: Employee, c: ActiveContract, persons: number, daysCount?: number): MinijobForecast | null {
  if (emp.employmentType !== 'MINIJOB') return null;
  const others0 = plannedMonthlyPay({ ...s, contracts: s.contracts.filter((x) => x.id !== c.id) } as GameData, emp);
  const earned = r2(emp.monthlyEarningsGross + (emp.monthlyBonus ?? 0));
  const hrs = estimateFor(s, c, emp, Math.max(1, persons));
  const thisVisit = r2(hrs * emp.hourlyGross);
  const visits = isOneOff(c) ? 1 : Math.max(0, (daysCount ?? c.scheduledDays.length) * WEEKS_PER_MONTH);
  const thisMonth = r2(thisVisit * visits);
  const base = Math.max(earned, others0 + (emp.monthlyBonus ?? 0));
  const projected = r2(base + thisMonth);
  const left = r2(MINIJOB_LIMIT - projected);
  const pct = projected / MINIJOB_LIMIT;
  const level: MinijobLevel = projected > MINIJOB_LIMIT ? 'OVER' : pct >= 0.85 ? 'WARN' : 'OK';
  const n = Math.round(Math.abs(left));
  const text = level === 'OVER'
    ? 'Über der Grenze: {n} € zu viel. Der Minijob würde seinen Status verlieren (Sozialversicherung, Prüfrisiko, Nachzahlung). Besser Teilzeit anbieten oder einen anderen Einsatz wählen.'
    : level === 'WARN' ? 'Knapp: nur noch {n} € Spielraum. Jede Mehrstunde bringt die Grenze in Gefahr.' : 'Im grünen Bereich: noch {n} € Spielraum.';
  return { n, limit: MINIJOB_LIMIT, earned, others: r2(others0), thisVisit, visits: r2(visits), thisMonth, projected, left, pct, level, text };
}
