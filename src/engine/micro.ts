/**
 * v1.28 Mikro-Eingriff mitten im Raum: für einen noch offenen Raum der laufenden Schicht wählt der Spieler
 * TEMPO (schneller, aber ungenauer und anstrengender), SORGFALT (langsamer, weniger Fehler/Kreuzkontamination)
 * oder FOKUS (kritischen Punkt gezielt nacharbeiten). Höchstens `MICRO.maxPerShift` Eingriffe je Schicht (über alle Einsätze),
 * einer je Raum. Simulation und Visualizer nutzen dieselben Funktionen (Prognose = Ergebnis); gilt nur für diese Schicht.
 */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { roomTemplates, type RoomEval } from './roomModel';

export type MicroMode = 'TEMPO' | 'CARE' | 'FOCUS';
export interface MicroAct { room: string; mode: MicroMode }
export const MICRO = {
  maxPerShift: 3,
  mode: {
    TEMPO: { label: 'Tempo', icon: '⚡', time: 0.8, q: -5, dmg: 0.04, cross: 1.3, fatigue: 1.08, hint: 'Raum ~20 % schneller, Qualität −5, höheres Fehlerrisiko, mehr Erschöpfung' },
    CARE: { label: 'Sorgfalt', icon: '🧽', time: 1.25, q: 5, dmg: 0, cross: 0.6, fatigue: 0.97, hint: 'Raum ~25 % langsamer, Qualität +5, weniger Schaden/Kreuzkontamination' },
    FOCUS: { label: 'Fokus', icon: '🔦', time: 1.1, q: 8, dmg: 0, cross: 0.5, fatigue: 1.03, hint: 'Kritischen Punkt gezielt nacharbeiten: Qualität +8, Raum ~10 % länger' },
  } as Record<MicroMode, { label: string; icon: string; time: number; q: number; dmg: number; cross: number; fatigue: number; hint: string }>,
};
export const microOf = (c: Pick<ActiveContract, 'micro'>): MicroAct[] => c.micro ?? [];
export const microUsedInShift = (s: Pick<GameData, 'contracts'>): number => s.contracts.reduce((a, c) => a + microOf(c).length, 0);

/** Wendet die Eingriffe auf die Raumbewertung an (mutiert `evals`). */
export function applyMicro(evals: RoomEval[], c: Pick<ActiveContract, 'micro'>): void {
  for (const m of microOf(c)) { const e = evals.find((x) => x.name === m.room); if (!e) continue; const f = MICRO.mode[m.mode]; e.qAdj += f.q; e.damageChance = Math.min(0.95, f.dmg ? e.damageChance + f.dmg : m.mode === 'CARE' ? e.damageChance * 0.5 : e.damageChance); e.crossChance = Math.min(0.95, e.crossChance * f.cross); }
}
/** Zeitänderung (h) durch die Eingriffe, bezogen auf die Grundzeit des Einsatzes. */
export function microHours(c: Pick<ActiveContract, 'micro' | 'offer'>, baseHours: number): number {
  const tpl = roomTemplates(c.offer); const tot = tpl.reduce((a, t) => a + t.share, 0) || 1; let d = 0;
  for (const m of microOf(c)) { const t = tpl.find((x) => x.name === m.room); if (t) d += baseHours * (t.share / tot) * (MICRO.mode[m.mode].time - 1); }
  return d;
}
export const microFatigue = (c: Pick<ActiveContract, 'micro'>): number => microOf(c).reduce((a, m) => a * MICRO.mode[m.mode].fatigue, 1);

export interface MicroCheck { ok: boolean; reason?: string }
/** `done` = bereits abgeschlossene Räume (aus dem Wiedergabestand); nur offene Räume sind wählbar. */
export function checkMicro(s: Pick<GameData, 'contracts'>, c: ActiveContract, room: string, done: number): MicroCheck {
  const names = roomTemplates(c.offer).map((t) => t.name); const idx = names.indexOf(room);
  if (idx < 0) return { ok: false, reason: 'Raum unbekannt.' };
  if (idx < Math.max(0, Math.floor(done))) return { ok: false, reason: 'Dieser Raum ist schon fertig.' };
  if (microOf(c).some((m) => m.room === room)) return { ok: true }; // Austausch/Zurücknehmen kostet nichts
  if (microUsedInShift(s) >= MICRO.maxPerShift) return { ok: false, reason: `Höchstens ${MICRO.maxPerShift} Mikro-Eingriffe je Schicht.` };
  return { ok: true };
}
/** Setzt/ersetzt/entfernt (`mode=null`) den Eingriff (mutiert `c`). */
export function applyMicroAct(s: Pick<GameData, 'contracts'>, c: ActiveContract, room: string, mode: MicroMode | null, done: number): { ok: boolean; message: string } {
  const chk = checkMicro(s, c, room, done); if (!chk.ok) return { ok: false, message: chk.reason ?? 'Nicht möglich.' };
  const rest = microOf(c).filter((m) => m.room !== room);
  if (mode) { rest.push({ room, mode }); c.micro = rest; return { ok: true, message: `${MICRO.mode[mode].icon} ${room}: ${MICRO.mode[mode].label} – ${MICRO.mode[mode].hint}.` }; }
  if (rest.length) c.micro = rest; else delete c.micro; return { ok: true, message: `Eingriff in ${room} zurückgenommen.` };
}
