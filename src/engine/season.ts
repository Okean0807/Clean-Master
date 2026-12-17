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
export const nextSeason = (se: SeasonId): SeasonId => ORDER[(ORDER.indexOf(se) + 1) % 4];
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

// ---------- v1.53 Jahreszeiten-Rhythmus: Nachfrage, Urlaubszeit, Kältewelle ----------
const h01 = (seed: string): number => { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
/** Vorweihnachtszeit: ca. Mitte November bis 23. Dezember (Büros/Gewerbe, Glanz vor den Feiertagen). */
export const preChristmas = (day: number): boolean => { const p = (Math.max(1, day) - 1 + 4) % YEAR_DAYS; return p >= 315 && p < 353; };
/** Kältewelle: Winter/Spätherbst, zusammenhängende 8-Tage-Fenster per Hash (kein Spiel-RNG). */
export const coldWave = (day: number): boolean => { const se = seasonOf(day); if (se !== 'WINTER' && se !== 'HERBST') return false; return h01(`cold|${Math.floor(day / 8)}`) < (se === 'WINTER' ? 0.3 : 0.15); };
/** Krankheits-Faktor der Kältewelle (wirkt zusätzlich zum Saisonfaktor in `sickChance`). */
export const coldSickFactor = (day: number): number => (coldWave(day) ? 1.15 : 1);
export interface SeasonDemand { extra: ServiceType[]; p: number; note: string; officeDip: boolean }
/** Nachfrage-Verschiebung der Woche: zusätzliche Anfragen (Wahrscheinlichkeit p je Woche) und leichter Büro-Rückgang im Sommer. */
export function seasonDemand(day: number): SeasonDemand {
  const se = seasonOf(day);
  if (se === 'FRUEHLING') return { extra: ['GLAS', 'SONDER_BODEN', 'WOHNUNGSEND'], p: 0.4, note: 'Frühjahrsputz: mehr Anfragen für Grundreinigung und Glas.', officeDip: false };
  if (se === 'SOMMER') return { extra: ['HAUSHALT', 'WOHNUNGSEND', 'TEPPICH_POLSTER'], p: 0.5, note: 'Ferienzeit: Privat- und Kurzzeitaufträge steigen, Büros fragen weniger an, mehr Urlaubswünsche im Team.', officeDip: true };
  if (preChristmas(day)) return { extra: ['UNTERHALT', 'GLAS'], p: 0.55, note: 'Vorweihnachten: Büros und Gewerbe wollen glänzende Räume.', officeDip: false };
  if (se === 'WINTER' || se === 'HERBST') return { extra: ['TREPPENHAUS'], p: 0.3, note: 'Winterschmutz: Eingänge/Treppenhäuser brauchen mehr Pflege.', officeDip: false };
  return { extra: [], p: 0, note: '', officeDip: false };
}
export interface RhythmLine { icon: string; text: string }
/** Kompakte Liste aktiver Saison-Effekte für die Anzeige auf „Heute“. */
export function seasonRhythm(s: Pick<GameData, 'day'>): { season: SeasonId; daysLeft: number; lines: RhythmLine[] } {
  const se = seasonOf(s.day); const d = seasonDemand(s.day); const lines: RhythmLine[] = [];
  const fx = rawFx({ day: s.day }, 'TREPPENHAUS'); if (fx.hours !== 1) lines.push({ icon: '🧹', text: `Eingänge: ${fx.hours > 1 ? '+' : ''}${Math.round((fx.hours - 1) * 60)} % Zeit, ${fx.chem > 1 ? '+' : ''}${Math.round((fx.chem - 1) * 60)} % Chemie (${fx.why})` });
  if (se === 'FRUEHLING') lines.push({ icon: '🪟', text: 'Glas: +4 % Zeit (Pollen) – Anfragen für Grundreinigung & Fenster ↑' });
  if (d.note) lines.push({ icon: se === 'SOMMER' ? '🏖' : preChristmas(s.day) ? '🎄' : '📈', text: d.note });
  if (se === 'SOMMER') lines.push({ icon: '🌡', text: 'Hitze: Team ermüdet ~4 % schneller' });
  if (coldWave(s.day)) lines.push({ icon: '🥶', text: 'Kältewelle: Krankheitsrisiko im Team +15 %' });
  return { season: se, daysLeft: seasonDaysLeft(s.day), lines };
}
