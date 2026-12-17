/**
 * v1.26 Saison & Wetter: Jahreszeit (360-Tage-Jahr, Spielstart 05.01. = Winter) beeinflusst Nachfrage-Last pro Leistungsart:
 * Laub/Schlamm am Eingang, Schnee- und Salzränder im Winter, Pollenfilm im Frühling, Hitze im Sommer.
 * Reine, deterministische Faktoren (kein Zufall) – `visitHours`/`runVisit` und der Visualizer teilen dieselbe Quelle.
 */
import type { ServiceType, WeatherType } from '../types/game';
import type { GameData } from '../types/state';

export type SeasonId = 'HERBST' | 'WINTER' | 'FRUEHLING' | 'SOMMER';
export const YEAR_DAYS = 360;
const ORDER: SeasonId[] = ['WINTER', 'FRUEHLING', 'SOMMER', 'HERBST'];
/** v1.48: Spieltag 1 = 05.01. → Winter (meteorologisch: Dez–Feb); Versatz 35 Tage ab 1. Dezember. */
const SEASON_OFFSET = 35;
const pos = (day: number): number => (Math.max(1, day) - 1 + SEASON_OFFSET) % YEAR_DAYS;
export const seasonOf = (day: number): SeasonId => ORDER[Math.floor(pos(day) / (YEAR_DAYS / 4))];
/** Tage bis zum nächsten Saisonwechsel. */
export const seasonDaysLeft = (day: number): number => { const len = YEAR_DAYS / 4; return len - (pos(day) % len); };
export const SEASON_INFO: Record<SeasonId, { icon: string; label: string; driver: string; tip: string }> = {
  HERBST: { icon: '🍂', label: 'Herbst', driver: 'Laub & Schlamm', tip: 'Eingangsbereiche und Treppenhäuser sind schmutziger. Fußmatten und Zeit einplanen.' },
  WINTER: { icon: '❄️', label: 'Winter', driver: 'Schnee, Matsch & Streusalz', tip: 'Eingänge/Treppen brauchen mehr Zeit und Chemie (Salzränder), Glas ist träge. Winterdienst zieht an.' },
  FRUEHLING: { icon: '🌼', label: 'Frühling', driver: 'Pollen & Staub', tip: 'Glas und Fassaden bekommen einen Pollenfilm – mehr Zeit für Fenster, etwas mehr Chemie.' },
  SOMMER: { icon: '☀️', label: 'Sommer', driver: 'Hitze', tip: 'Trockene Eingänge, aber das Team ermüdet schneller. Pausen und Erschöpfung im Blick behalten.' },
};
export interface SeasonFx { hours: number; chem: number; fatigue: number; why: string }
const NEUTRAL: SeasonFx = { hours: 1, chem: 1, fatigue: 1, why: '' };
const ENTRY: ServiceType[] = ['TREPPENHAUS', 'UNTERHALT'];
const WINDOWS: ServiceType[] = ['GLAS', 'FASSADE_SOLAR'];
/** Last-Faktoren für einen Einsatz (Tageszeit der Wetterlage spielt nur über `weather` hinein). */
const SEASON_SCALE = 0.6; // Balancing: Saison spürbar, aber nicht die Marge drücken
const soften = (f: SeasonFx): SeasonFx => ({ ...f, hours: 1 + (f.hours - 1) * SEASON_SCALE, chem: 1 + (f.chem - 1) * SEASON_SCALE, fatigue: 1 + (f.fatigue - 1) * SEASON_SCALE });
export function seasonFx(s: Pick<GameData, 'day'> & Partial<Pick<GameData, 'weather' | 'challenge'>>, st: ServiceType): SeasonFx {
  const f = soften(rawFx(s, st));
  if (s.challenge?.current?.status === 'RUN' && s.challenge.current.id === 'SPITZE') return { ...f, hours: f.hours * 1.06, chem: f.chem * 1.2, fatigue: f.fatigue * 1.04, why: 'Saison-Spitze' }; // v1.28 Challenge
  return f;
}
function rawFx(s: Pick<GameData, 'day'> & Partial<Pick<GameData, 'weather'>>, st: ServiceType): SeasonFx {
  const se = seasonOf(s.day ?? 1); const w: WeatherType | undefined = s.weather;
  const wet = w === 'REGEN' || w === 'SCHNEE_FROST' || w === 'STURM_GLAETTE';
  if (se === 'HERBST') return ENTRY.includes(st) ? { hours: wet ? 1.06 : 1.04, chem: 1.02, fatigue: 1, why: 'Laub & Schlamm am Eingang' } : st === 'HAUSHALT' ? { ...NEUTRAL, hours: 1.01 } : NEUTRAL;
  if (se === 'WINTER') {
    if (ENTRY.includes(st)) return { hours: wet ? 1.1 : 1.08, chem: 1.1, fatigue: 1.02, why: 'Schnee, Matsch & Salzränder' };
    if (WINDOWS.includes(st)) return { hours: 1.05, chem: 1.03, fatigue: 1.03, why: 'Frost und Kondenswasser' };
    if (st === 'WINTERDIENST') return { hours: 1.08, chem: 1, fatigue: 1.04, why: 'Schneefall' };
    return NEUTRAL;
  }
  if (se === 'FRUEHLING') return WINDOWS.includes(st) ? { hours: 1.07, chem: 1.05, fatigue: 1, why: 'Pollenfilm auf Glas' } : st === 'HAUSHALT' ? { hours: 1.02, chem: 1.02, fatigue: 1, why: 'Pollenstaub' } : NEUTRAL;
  return ENTRY.includes(st) ? { hours: 0.97, chem: 0.95, fatigue: 1.06, why: 'trockene Eingänge, aber Hitze' } : { ...NEUTRAL, fatigue: 1.06, why: 'Hitze' };
}
/** Kurzliste für die Anzeige: wie wirkt die Saison auf die eigenen Verträge? */
export function seasonImpact(s: Pick<GameData, 'day' | 'contracts' | 'weather'>): { title: string; pct: number; why: string }[] {
  const out: { title: string; pct: number; why: string }[] = [];
  for (const c of s.contracts) { const f = seasonFx(s, c.offer.serviceType); const pct = Math.round((f.hours - 1) * 100); if (pct !== 0 || f.chem !== 1) out.push({ title: c.offer.title, pct, why: f.why }); }
  return out.sort((a, b) => b.pct - a.pct);
}
