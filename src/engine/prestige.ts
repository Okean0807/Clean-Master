/**
 * v1.58 Prestige / Ruhmeshalle: Meta-Fortschritt in eigenem localStorage-Schlüssel `cm_legacy_v1` (nicht im Spielstand).
 * Aus Exit oder gewonnenem Szenario entstehen Punkte; im Gründungsassistenten (Schalter „Mit Gründer-Erfahrung starten“) wählt man 1–2 Boni.
 * Standard: aus. Ohne Auswahl ändert sich am Spiel nichts (Bot-neutral). Rein bis auf die Speicherfunktionen.
 */
import type { GameData } from '../types/state';
import { emptyMkt } from './marketing';

export type BonusId = 'NETZWERK' | 'MEISTERBRIEF' | 'BANKVERTRAUEN' | 'EINKAUF';
export const BONUS_IDS: BonusId[] = ['NETZWERK', 'MEISTERBRIEF', 'BANKVERTRAUEN', 'EINKAUF'];
export const BONUS: Record<BonusId, { icon: string; label: string; text: string }> = {
  NETZWERK: { icon: '🤝', label: 'Netzwerk', text: '+0,4 ★ Privat-Ruf und 15 % Markenbekanntheit zum Start.' },
  MEISTERBRIEF: { icon: '🎓', label: 'Meisterbrief', text: 'Inhaber darf von Beginn an ausbilden (AdA/Meister).' },
  BANKVERTRAUEN: { icon: '🏦', label: 'Bankvertrauen', text: '−20 % Kaution für Büro und Stützpunkte.' },
  EINKAUF: { icon: '🧾', label: 'Einkaufs-Kontakte', text: 'Kauf auf Rechnung im Großhandel sofort offen, 120 Tage lang −5 % Einkaufsrabatt.' },
};
export interface LegacyRun { company: string; city: string; specs: string[]; days: number; value: number; grade: string; kind: 'EXIT' | 'SZENARIO' | 'ENDE'; label: string; won: boolean; points: number; at: number }
export interface Legacy { enabled: boolean; points: number; runs: LegacyRun[]; prefer?: boolean }
export const LEGACY_KEY = 'cm_legacy_v1';
export const LEGACY_MAX_RUNS = 30;
const store = () => (typeof localStorage !== 'undefined' ? localStorage : null);
const num = (v: unknown, lo: number, hi: number, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const txt = (v: unknown, n: number): string => (typeof v === 'string' ? v.replace(/[<>"'`\u0000-\u001f]/g, '').trim().slice(0, n) : '');
export const emptyLegacy = (): Legacy => ({ enabled: true, points: 0, runs: [] });
/** Strenge Bereinigung (unbekannte/defekte Daten werden verworfen). */
export function cleanLegacy(raw: unknown): Legacy {
  const o = raw as Partial<Legacy> | null; if (!o || typeof o !== 'object') return emptyLegacy();
  const runs = (Array.isArray(o.runs) ? o.runs : []).filter((r): r is LegacyRun => !!r && typeof r === 'object' && typeof (r as LegacyRun).company === 'string').slice(-LEGACY_MAX_RUNS).map((r) => ({
    company: txt(r.company, 40) || 'Unbekannt', city: txt(r.city, 30), specs: Array.isArray(r.specs) ? r.specs.map((x) => txt(x, 30)).filter(Boolean).slice(0, 3) : [], days: Math.round(num(r.days, 0, 99999)),
    value: Math.round(num(r.value, 0, 1e9)), grade: /^[SABCD]$/.test(String(r.grade)) ? String(r.grade) : 'C', kind: (['EXIT', 'SZENARIO', 'ENDE'] as const).includes(r.kind) ? r.kind : 'ENDE', label: txt(r.label, 50),
    won: r.won === true, points: Math.round(num(r.points, 0, 20)), at: num(r.at, 0, 4e12),
  }));
  return { enabled: o.enabled !== false, points: runs.reduce((a, r) => a + r.points, 0), runs, prefer: o.prefer === true ? true : undefined };
}
export function readLegacy(): Legacy { try { const raw = store()?.getItem(LEGACY_KEY); return raw ? cleanLegacy(JSON.parse(raw)) : emptyLegacy(); } catch { return emptyLegacy(); } }
const write = (l: Legacy) => { try { store()?.setItem(LEGACY_KEY, JSON.stringify(cleanLegacy(l))); } catch { /* Speicher voll: ignorieren */ } };
export function addLegacyRun(run: Omit<LegacyRun, 'at'>): Legacy { const l = readLegacy(); const next = cleanLegacy({ ...l, runs: [...l.runs, { ...run, at: Date.now() }] }); write(next); return next; }
export function setLegacyEnabled(on: boolean): Legacy { const l = { ...readLegacy(), enabled: on, prefer: on ? readLegacy().prefer : undefined }; write(l); return cleanLegacy(l); }
export function setLegacyPrefer(on: boolean): void { write({ ...readLegacy(), prefer: on || undefined }); }
export function resetLegacy(): Legacy { const l = { ...emptyLegacy(), enabled: readLegacy().enabled }; write(l); return l; }
/** Wählbare Boni gleichzeitig: 1, ab 3 Punkten 2. */
export const legacySlots = (points: number): number => (points >= 3 ? 2 : 1);
export const prestigeReady = (l: Legacy): boolean => l.enabled && l.runs.length > 0;
/** Punkte: Exit nach Unternehmenswert (1–5), Szenario-Sieg laut Definition, Niederlage 0. */
export const exitPoints = (value: number): number => Math.max(1, Math.min(5, Math.round(value / 60000)));
/** Gewählte Boni sauber filtern (nur bekannte, höchstens `slots`). */
export const pickBonuses = (ids: unknown, slots: number): BonusId[] => (Array.isArray(ids) ? [...new Set(ids.filter((x): x is BonusId => BONUS_IDS.includes(x as BonusId)))].slice(0, slots) : []);
/** Start-Effekte auf frischen Spielstand (nach `startGame`). Wirkung später: `trainerOf` (Meisterbrief), Großmarkt (Einkauf), `outpostCosts` + `startingCash` (Bankvertrauen). */
export function applyBonuses(d: GameData, ids: BonusId[]): void {
  if (!ids.length) { delete d.legacy; return; }
  d.legacy = [...ids];
  if (ids.includes('NETZWERK')) { d.repPrivOff = (d.repPrivOff ?? 0) + 10; d.mkt = { ...emptyMkt(), ...(d.mkt ?? {}), brand: Math.max(d.mkt?.brand ?? 0, 15) }; } // 1 ★ = 25 Rufpunkte → +0,4 ★ = +10
}
export const hasBonus = (s: { legacy?: string[] }, id: BonusId): boolean => !!s.legacy?.includes(id);
