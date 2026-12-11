import { create } from 'zustand';
import { CLOCK_KEY, DAY_START, parseMode, type ClockMode } from '../engine/clock';

/** v1.39: Zustand der Live-Uhr (nicht Teil des Spielstands). Nur die gewählte Geschwindigkeit liegt in localStorage. */
const read = (): { mode: ClockMode; last: ClockMode } => {
  try { const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CLOCK_KEY) : null; if (raw) { const o = JSON.parse(raw) as { mode?: string; last?: string }; const last = parseMode(o.last); return { mode: parseMode(o.mode), last: last === 'PAUSE' ? 15 : last }; } } catch { /* ignorieren */ }
  return { mode: 'PAUSE', last: 15 };
};
const write = (mode: ClockMode, last: ClockMode) => { try { if (typeof localStorage !== 'undefined') localStorage.setItem(CLOCK_KEY, JSON.stringify({ mode, last })); } catch { /* ignorieren */ } };
interface ClockState { mode: ClockMode; last: ClockMode; minute: number; setMode: (m: ClockMode) => void; toggle: () => void; setMinute: (m: number) => void; resetDay: () => void }
export const useClockStore = create<ClockState>((set, get) => ({
  ...read(), minute: DAY_START,
  setMode: (mode) => { const last = mode === 'PAUSE' ? get().last : mode; write(mode, last); set({ mode, last }); },
  toggle: () => { const { mode, last } = get(); const next: ClockMode = mode === 'PAUSE' ? last : 'PAUSE'; write(next, last); set({ mode: next }); },
  setMinute: (minute) => set({ minute }), resetDay: () => set({ minute: DAY_START }),
}));
