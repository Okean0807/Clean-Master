import type { Applicant } from '../types/game';
import type { GameData } from '../types/state';
import { applicantToEmployee } from './applicantGenerator';
import { ECON } from './simulation';
import { minWageOf } from './livingMarket';
import { MINIJOB_LIMIT } from './tenderEngine';

export interface HirePreview { hourly: number; hours: number; gross: number; social: number; monthly: number; minijob: boolean; overLimit: boolean; cash: number; cashAfterMonth: number; lines: string[] }
type HireType = 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT';

/** v1.48: Kostenvorschau vor der Einstellung (rein, ohne Mutation). Gleiche Lohnformel wie `hireApplicant`/Monatsabschluss. */
export function hirePreview(s: GameData, a: Applicant, type: HireType): HirePreview {
  const emp = applicantToEmployee(a, type);
  let hourly = Math.max(emp.hourlyGross, minWageOf(s));
  if (s.union?.wageBonus) hourly = Math.round((hourly + s.union.wageBonus) * 100) / 100;
  const minijob = type === 'MINIJOB';
  const hours = minijob ? Math.min(40, Math.floor(MINIJOB_LIMIT / hourly)) : ECON.guaranteedHours[type];
  const gross = Math.round(hours * hourly);
  const rate = minijob ? ECON.minijobRate : ECON.socialRate + ECON.leaveRate;
  const social = Math.round(gross * rate);
  const monthly = gross + social;
  const lines = minijob
    ? [`Lohn ${hourly.toFixed(2).replace('.', ',')} €/h · keine Garantiestunden – Kosten entstehen nur bei Einsätzen.`, `Verdienstgrenze ${MINIJOB_LIMIT} €/Monat (≈ ${hours} h). Bei Überschreitung droht Prüfung.`, `Pauschalabgaben ${Math.round(rate * 100)} % auf den tatsächlichen Lohn.`]
    : [`Lohn ${hourly.toFixed(2).replace('.', ',')} €/h × ${hours} garantierte Stunden = ${gross} € brutto/Monat.`, `Sozialabgaben & Urlaub ${Math.round(rate * 100)} % = ${social} €.`];
  return { hourly, hours, gross, social, monthly, minijob, overLimit: false, cash: Math.round(s.cash), cashAfterMonth: Math.round(s.cash - (minijob ? 0 : monthly)), lines };
}
