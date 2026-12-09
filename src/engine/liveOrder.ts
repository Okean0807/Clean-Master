/**
 * v1.21 Live-Eingriff in die Raum-Reihenfolge während der Schicht (erweitert v1.18 `roomOrder`).
 * Der Spieler ordnet die **noch nicht gereinigten** Räume um (Zeitmangel, Kundenwunsch, Episode, Kreuzkontaminations-Risiko).
 * - Wirkt nur für diesen Einsatz (`liveOrder`), das Stammverhalten (`roomOrder`) bleibt.
 * - Jeder Wechsel kostet `LIVE.switchHours` (Umdisponieren); Simulation und Visualizer rechnen identisch (Prognose = Ergebnis).
 * - Ohne Eingriff ist alles wie zuvor.
 */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { LIVE, effOrder, liveHours, orderRooms, roomTemplates } from './roomModel';
import { buildShiftPreview } from './shiftVisualizer';
import type { LiveShiftPreview } from '../types/game';

export { LIVE, effOrder, liveHours };
export const currentOrder = (c: ActiveContract): string[] => orderRooms(roomTemplates(c.offer), effOrder(c)).map((t) => t.name);

export interface LiveCheck { ok: boolean; reason?: string; order?: string[]; changed: boolean }
/** Prüft: `done` Räume sind fertig und bleiben; `remaining` muss eine Umordnung der übrigen sein. */
export function checkReorder(c: ActiveContract, done: number, remaining: string[]): LiveCheck {
  const cur = currentOrder(c); const d = Math.max(0, Math.min(cur.length, Math.floor(done)));
  const rest = cur.slice(d);
  if (remaining.length !== rest.length || new Set(remaining).size !== rest.length || !remaining.every((n) => rest.includes(n))) return { ok: false, reason: 'Ungültige Umordnung der offenen Räume.', changed: false };
  const changed = remaining.some((n, i) => n !== rest[i]);
  if (!changed) return { ok: true, order: cur, changed: false };
  if ((c.liveSwitch ?? 0) >= LIVE.maxSwitches) return { ok: false, reason: `Höchstens ${LIVE.maxSwitches} Umplanungen je Einsatz.`, changed: true };
  return { ok: true, order: [...cur.slice(0, d), ...remaining], changed: true };
}
/** Wendet den Eingriff an (mutiert `c`). */
export function applyReorder(c: ActiveContract, done: number, remaining: string[]): { ok: boolean; message: string } {
  const r = checkReorder(c, done, remaining); if (!r.ok) return { ok: false, message: r.reason ?? 'Nicht möglich.' };
  if (!r.changed) return { ok: true, message: 'Reihenfolge unverändert.' };
  c.liveOrder = r.order; c.liveSwitch = (c.liveSwitch ?? 0) + 1;
  return { ok: true, message: `Umgeplant: ${r.order!.slice(Math.max(0, Math.floor(done))).join(' → ')} (+${LIVE.switchHours * 60} min Umdisponieren).` };
}
export function resetLive(c: ActiveContract): void { delete c.liveOrder; delete c.liveSwitch; }

/** Vorschau mit Wunsch-Reihenfolge, ohne den Zustand zu ändern. */
export function previewReorder(s: GameData, c: ActiveContract, done: number, remaining: string[]): { before: LiveShiftPreview; after: LiveShiftPreview | null; check: LiveCheck } {
  const before = buildShiftPreview(s, c); const check = checkReorder(c, done, remaining);
  if (!check.ok || !check.changed) return { before, after: check.ok ? before : null, check };
  return { before, after: buildShiftPreview(s, { ...c, liveOrder: check.order, liveSwitch: (c.liveSwitch ?? 0) + 1 }), check };
}
export interface LiveAdvice { kind: 'TIME' | 'CROSS' | 'WISH'; text: string }
/** Hinweise, wann sich Umplanen lohnt. */
export function liveAdvice(s: GameData, c: ActiveContract): LiveAdvice[] {
  const p = buildShiftPreview(s, c); const out: LiveAdvice[] = [];
  if ((p.missedMinutes ?? 0) > 0) out.push({ kind: 'TIME', text: `Zeitmangel (${p.missedMinutes} min): Pflichträume nach vorn, Verzichtbares ans Ende.` });
  const risky = p.rooms.filter((r) => (r.riskPct ?? 0) >= 20 && r.status !== 'SKIPPED_TIME_OUT');
  if (risky.length) out.push({ kind: 'CROSS', text: `Kreuzkontaminations-/Schadensrisiko in ${risky.map((r) => r.name).join(', ')} – sauber vor schmutzig reinigen.` });
  const wish = s.events.some((e) => e.kind === 'EPISODE' && e.contractId === c.id);
  if (wish) out.push({ kind: 'WISH', text: 'Offener Kundenwunsch: den gewünschten Raum vorziehen.' });
  return out;
}
