/**
 * v1.42 Angebots-Kalkulation ohne Namen: Soll-Besetzung (Personen, Qualifikation), Zusatztechnik (Miete) und Schwierigkeitsfaktor.
 * Rein, ohne Import aus simulation.ts (Zyklus-Schutz). Stunden-Berechnung: angebot.ts → planHours.
 */
import type { BidPlan, JobOffer, SurfaceType } from '../types/game';

export const SKILLS = {
  HELFER: { label: 'Helfer / Reinigungskraft', wage: 13.9, speed: 1, win: 0, quality: 0 },
  FACHKRAFT: { label: 'Ausgebildete Fachkraft / Geselle', wage: 18.4, speed: 1.18, win: 0.03, quality: 4 },
} as const;
export const EXTRAS = {
  NONE: { label: 'Keine', rent: 0 },
  ROLLGERUEST: { label: 'Rollgerüst', rent: 45 },
  HEBEBUEHNE: { label: 'Hebebühne / Steiger', rent: 160 },
} as const;
export const DEFAULT_PLAN: BidPlan = { persons: 1, skill: 'HELFER', extra: 'NONE' };
export const SURFACE_LABEL: Record<SurfaceType, string> = {
  STANDARD_PVC: 'Standard-PVC', MARMOR_NATURSTEIN: 'Marmor / Naturstein', PARKETT: 'Parkett', GLAS_METALL: 'Glas / Metall',
  SANITAER_FLIESEN: 'Sanitärfliesen', TEXTIL_POLSTER: 'Textil / Polster', INDUSTRIEBETON: 'Industriebeton',
};
const HEIGHT = new Set(['GLAS', 'FASSADE_SOLAR', 'DACHRINNE', 'TIEFGARAGE', 'ROLLLADEN']);
/** Arbeiten auf Höhe: Zusatztechnik sinnvoll bzw. Pflicht-Schein nötig. */
export const heightRelevant = (o: JobOffer): boolean => !!o.requiresHeightCert || HEIGHT.has(o.serviceType);
export const crewCoord = (n: number): number => (n >= 2 ? Math.max(0.85, 1 - 0.04 * (n - 1)) : 1);
export const extraRent = (plan: BidPlan | undefined): number => (plan ? EXTRAS[plan.extra].rent : 0);
/** Zuschlag-Bonus: Fachkraft (bei Gewerbe voll, privat halb), passende Zusatztechnik bei Höhenarbeiten. */
export function planWin(o: JobOffer, plan: BidPlan | undefined): number {
  if (!plan) return 0;
  return SKILLS[plan.skill].win * (o.segment === 'PRIVAT' ? 0.5 : 1) + (heightRelevant(o) && plan.extra !== 'NONE' ? 0.04 : 0);
}
export function difficultyOf(o: JobOffer): { mult: number; label: string; tone: 'green' | 'slate' | 'amber' | 'red' } {
  if (o.pollution === 'LEICHT') return { mult: 0.8, label: '0,8× Leicht', tone: 'green' };
  if (o.pollution === 'STARK') return { mult: 1.4, label: '1,4× Schwer / Stark verschmutzt', tone: 'red' };
  return { mult: 1, label: '1,0× Standard', tone: 'slate' };
}
export const planText = (p: BidPlan): string => `${p.persons} Pers. · ${SKILLS[p.skill].label}${p.extra !== 'NONE' ? ' · ' + EXTRAS[p.extra].label : ''}`;
