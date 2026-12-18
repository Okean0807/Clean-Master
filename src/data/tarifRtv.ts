/**
 * v1.56 Tarifsystem Gebäudereinigung (RTV 2026, vereinfacht): Lohngruppen LG 1–9, Zuschläge, Beschäftigungsformen.
 * Rein: keine Imports außer Typen. LG 5 ist im Spiel abgeleitet (Spezialkraft zwischen LG 4 und LG 6).
 */
import type { Employee, EmpForm, EmploymentType } from '../types/game';

export interface LgInfo { lg: number; rate: number; label: string; who: string }
export const LG_TABLE: readonly LgInfo[] = [
  { lg: 1, rate: 15.0, label: 'LG 1', who: 'Unterhalts-/Haushaltsreinigung, Winterdienst' },
  { lg: 2, rate: 15.46, label: 'LG 2', who: 'Klinik, RKI, OP, Reinraum' },
  { lg: 3, rate: 15.95, label: 'LG 3', who: 'Spezialdesinfektion, Messie/Tatort' },
  { lg: 4, rate: 16.66, label: 'LG 4', who: 'Bau-/Bauschluss, Maschinen, Vorarbeiter/in' },
  { lg: 5, rate: 17.5, label: 'LG 5', who: 'Spezialkraft (im Spiel abgeleitet)' },
  { lg: 6, rate: 18.4, label: 'LG 6', who: 'Glas/Fassade, junge Gesellen' },
  { lg: 7, rate: 19.39, label: 'LG 7', who: 'Erfahrene Fachkraft nach Ausbildung' },
  { lg: 8, rate: 20.42, label: 'LG 8', who: 'Geselle mit AdA-Schein (Ausbilder/in)' },
  { lg: 9, rate: 21.64, label: 'LG 9', who: 'Fachvorarbeiter/in Glas/Außen' },
];
export const lgRate = (lg: number): number => LG_TABLE[Math.max(1, Math.min(9, Math.round(lg))) - 1].rate;
export const clampLg = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= 1 && x <= 9 ? Math.round(x) : undefined);

/** RTV-Zuschläge auf den Stundenlohn. */
export const SURCHARGE = { night: 0.3, sunday: 0.8, overtime: 0.25, hazardMin: 0.1, hazardMax: 0.25 } as const;
export const OVERTIME_HOURS = 8;
/** Wochenarbeitszeit Vollzeit nach RTV: 39 h/Woche ≙ 169 h/Monat. */
export const FULLTIME = { weekly: 39, monthly: 169 } as const;
/** v1.57: realistisch – Arbeitgeber zahlt den vollen Satz; der Vorteil liegt beim Arbeitnehmer (höheres Netto → Moral/Bindung, weniger Fluktuation). */
export const MIDIJOB = { min: 603, max: 2000, morale: 2 } as const;
export const WERKSTUDENT = { weeklyMax: 20, socialRate: 0.06, guaranteed: 40 } as const;

export const FORM_LABEL: Record<EmpForm, string> = { WERKSTUDENT: 'Werkstudent', AZUBI: 'Azubi', UMSCHUELER: 'Umschüler', PRAKTIKANT: 'Praktikant (EQ)', ZEITARBEIT: 'Zeitarbeit' };
export const TYPE_LABEL: Record<EmploymentType, string> = { INHABER: 'Inhaber', MINIJOB: 'Minijob', TEILZEIT: 'Teilzeit', VOLLZEIT: 'Vollzeit', VORARBEITER: 'Vorarbeiter' };

/** Azubi-Jahre: Vergütung/Monat, Tempo, Prüfungsabschnitt. */
export const AZUBI_YEARS = [
  { year: 1, pay: 1000, speed: 0.6, note: '1. Lehrjahr' },
  { year: 2, pay: 1150, speed: 0.8, note: '2. Lehrjahr · Gesellenprüfung Teil 1' },
  { year: 3, pay: 1300, speed: 0.95, note: '3. Lehrjahr · Gesellenprüfung Teil 2' },
] as const;
export const YEAR_DAYS = 360;
export const HWK_EXAM_FEE = 250;
export const SCHOOL_DAYS = [1, 3]; // Di + Do (Wochentag = day % 7, Mo = 0); im 1. Jahr beide, danach einer

/** Lohngruppe einer Person: mindestens der gesetzte Wert (`lg`, z. B. durch Beförderung), sonst aus Qualifikation abgeleitet. */
export function lgOf(e: Pick<Employee, 'certificates' | 'employmentType' | 'lg' | 'geselle' | 'shiftsWorked' | 'role' | 'form'>): number {
  if (e.employmentType === 'INHABER') return 9;
  if (e.form === 'AZUBI' || e.form === 'PRAKTIKANT') return 1;
  const c = e.certificates; let d = 1;
  if (c.includes('RKI')) d = 2;
  if (c.includes('DESINFEKTOR')) d = 3;
  if (c.includes('MASCHINEN') || c.includes('VORARBEITER') || e.employmentType === 'VORARBEITER' || e.role === 'FOREMAN') d = Math.max(d, 4);
  if (c.includes('HOEHENARBEIT') || c.includes('GLAS_PROFI') || e.geselle) d = Math.max(d, e.geselle && (e.shiftsWorked ?? 0) >= 200 ? 7 : 6);
  if (c.includes('ADA') && (e.geselle || c.includes('MEISTER') || c.includes('GLAS_PROFI'))) d = Math.max(d, 8);
  if (c.includes('MEISTER') || (c.includes('GLAS_PROFI') && c.includes('VORARBEITER') && c.includes('HOEHENARBEIT'))) d = 9;
  return Math.min(9, Math.max(e.lg ?? 1, d));
}
/** Berufsschul-Wochentage (Wochentag = day % 7). */
export const schoolDaysFor = (year: number): number[] => (year <= 1 ? SCHOOL_DAYS : [SCHOOL_DAYS[0]]);
