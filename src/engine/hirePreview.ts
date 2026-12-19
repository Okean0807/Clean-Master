import type { Applicant } from '../types/game';
import type { GameData } from '../types/state';
import { applicantToEmployee } from './applicantGenerator';
import { ECON } from './simulation';
import { minWageOf } from './livingMarket';
import { MINIJOB_LIMIT } from './tenderEngine';

export type HireType = 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT';

export interface HireMismatch { level: 'NONE' | 'MILD' | 'STRONG'; desired: HireType; chosen: HireType; morale: number; loyalty: number; text: string }
export interface HirePreview { mismatch: HireMismatch; hourly: number; hours: number; gross: number; social: number; monthly: number; minijob: boolean; overLimit: boolean; cash: number; cashAfterMonth: number; lines: string[] }

/** v1.50: Wunsch-Beschäftigung des Bewerbers vs. Angebot. Wirkt real auf Start-Moral/Treue (`hireApplicant`). */
export function hireMismatch(a: Applicant, type: HireType): HireMismatch {
  const desired: HireType = (a.desiredType as string) === 'VORARBEITER' ? 'VOLLZEIT' : (a.desiredType as HireType);
  const T: Record<string, [number, number, string]> = {
    'VOLLZEIT>MINIJOB': [-15, -10, 'wollte Vollzeit und bekommt nur einen Minijob – das reicht ihm finanziell nicht, die Zusage kommt widerwillig.'],
    'VOLLZEIT>TEILZEIT': [-8, -5, 'wollte Vollzeit; weniger Stunden als gewünscht, die Zusage kommt zögerlich.'],
    'TEILZEIT>MINIJOB': [-8, -5, 'wollte Teilzeit; der Minijob bringt weniger Geld als geplant.'],
    'TEILZEIT>VOLLZEIT': [-3, 0, 'wollte Teilzeit; Vollzeit ist mehr Belastung als gewünscht.'],
    'MINIJOB>TEILZEIT': [-4, 0, 'wollte nur einen Minijob; feste Stunden sind ungewohnt.'],
    'MINIJOB>VOLLZEIT': [-8, -3, 'wollte nur einen Minijob; Vollzeit ist deutlich mehr, als er sich vorgestellt hat.'],
  };
  const hit = T[`${desired}>${type}`];
  if (desired === type || !hit) return { level: 'NONE', desired, chosen: type, morale: 0, loyalty: 0, text: 'Entspricht dem Wunsch des Bewerbers.' };
  return { level: hit[0] <= -8 ? 'STRONG' : 'MILD', desired, chosen: type, morale: hit[0], loyalty: hit[1], text: hit[2] };
}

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
  const de2 = (n: number) => n.toFixed(2).replace('.', ',');
  const raised = hourly > emp.hourlyGross + 0.004 ? [`Stundenlohn von ${de2(emp.hourlyGross)} €/h auf ${de2(hourly)} €/h angehoben (Mindestlohn/Tarif).`] : [];
  const lines = minijob
    ? [`Lohn ${de2(hourly)} €/h × ${hours} h (Verdienstgrenze ${MINIJOB_LIMIT} €/Monat) = höchstens ${gross} € brutto/Monat – keine Garantiestunden, Kosten nur bei Einsätzen.`, `Pauschalabgaben ${Math.round(rate * 100)} % auf den tatsächlichen Lohn = höchstens ${social} €.`]
    : [`Lohn ${de2(hourly)} €/h × ${hours} garantierte Stunden = ${gross} € brutto/Monat.`, `Sozialabgaben & Urlaub ${Math.round(rate * 100)} % = ${social} €.`];
  return { mismatch: hireMismatch(a, type), hourly, hours, gross, social, monthly, minijob, overLimit: false, cash: Math.round(s.cash), cashAfterMonth: Math.round(s.cash - (minijob ? 0 : monthly)), lines: [...lines, ...raised] };
}
