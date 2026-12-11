import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useClockStore } from '../store/useClockStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { advanceClock, DAY_END, DAY_START } from '../engine/clock';
import { requestAdvance } from './StartGuard';

/** v1.39: Taktgeber der Live-Uhr. Läuft nur im Spiel mit gewählter Geschwindigkeit; Bot/Fuzzer berühren ihn nie. */
export default function ClockDriver() {
  const fired = useRef(-1);
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now(); const dt = Math.min(1000, now - last); last = now; // Hintergrund-Tabs springen nicht über den Tag
      const clk = useClockStore.getState(); const g = useGameStore.getState(); const ui = useUiStore.getState();
      if (clk.mode === 'PAUSE' || ui.screen !== 'game' || !g.setup || g.gameOver || ui.guard) return;
      const r = advanceClock(clk.minute, dt, clk.mode); if (r.minute !== clk.minute) clk.setMinute(r.minute);
      if (r.dayDone && fired.current !== g.day) { fired.current = g.day; requestAdvance(1); }
    }, 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    let day = useGameStore.getState().day; let seen = new Set(useGameStore.getState().events.map((e) => e.id));
    return useGameStore.subscribe((g) => {
      if (g.day !== day) { day = g.day; useClockStore.getState().resetDay(); }
      const fresh = g.events.filter((e) => !seen.has(e.id)); seen = new Set(g.events.map((e) => e.id));
      if (fresh.length && useSettingsStore.getState().autoPause && useClockStore.getState().mode !== 'PAUSE') useClockStore.getState().setMode('PAUSE');
    });
  }, []);
  return null;
}
export { DAY_START, DAY_END };
