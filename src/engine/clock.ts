/**
 * v1.39: Live-Uhr (Zeitsteuerung). Reine Funktionen – der Takt selbst läuft in `components/ClockDriver.tsx`;
 * Bot/Fuzzer rufen nie die Uhr auf (sie bleiben im Tages-Schritt, ohne echte Wartezeit).
 * Arbeitsfenster 05:00–22:00 (17 Spielstunden), Slots Früh 05–09, Tag 09–17, Abend 17–22.
 */
import type { ShiftType } from '../types/game';

export const DAY_START = 5 * 60;   // 05:00
export const DAY_END = 22 * 60;    // 22:00
export type ClockMode = 'PAUSE' | 5 | 10 | 15 | 60 | 120; // Sekunden echte Zeit je Spielstunde
export const CLOCK_MODES: ClockMode[] = ['PAUSE', 5, 10, 15, 60, 120];
export const CLOCK_LABEL: Record<string, string> = { PAUSE: 'Pause', '5': '5 Sek.', '10': '10 Sek.', '15': '15 Sek.', '60': '1 Min.', '120': '2 Min.' };
export const CLOCK_SHORT: Record<string, string> = { PAUSE: '⏸', '5': '5s', '10': '10s', '15': '15s', '60': '1m', '120': '2m' };
export const CLOCK_KEY = 'clean-master-clock-v1';

export const SLOT_RANGE: Record<ShiftType, [number, number]> = { FRUEH: [5 * 60, 9 * 60], TAG: [9 * 60, 17 * 60], SPAET: [17 * 60, 22 * 60] };
export const slotAt = (minute: number): ShiftType => (minute < 9 * 60 ? 'FRUEH' : minute < 17 * 60 ? 'TAG' : 'SPAET');
export const fmtClock = (minute: number): string => { const m = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minute))); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Echte Millisekunden je Spielminute (null = Pause). */
export const msPerGameMinute = (mode: ClockMode): number | null => (mode === 'PAUSE' ? null : (mode * 1000) / 60);
/** Rückt die Uhr um `dtMs` echte Millisekunden vor. `dayDone` = 22:00 erreicht (Tag abschließen). */
export function advanceClock(minute: number, dtMs: number, mode: ClockMode): { minute: number; dayDone: boolean } {
  const per = msPerGameMinute(mode); const start = Math.max(DAY_START, Math.min(DAY_END, minute));
  if (per === null || !(dtMs > 0)) return { minute: start, dayDone: start >= DAY_END };
  const m = Math.min(DAY_END, start + dtMs / per); return { minute: m, dayDone: m >= DAY_END };
}
export function parseMode(raw: string | null | undefined): ClockMode { if (raw === 'PAUSE') return 'PAUSE'; const n = Number(raw); return ([5, 10, 15, 60, 120] as number[]).includes(n) ? (n as ClockMode) : 'PAUSE'; }
/** Spielstunden, die bei diesem Modus pro echter Minute vergehen. */
export const hoursPerRealMinute = (mode: ClockMode): number => (mode === 'PAUSE' ? 0 : 60 / mode);
