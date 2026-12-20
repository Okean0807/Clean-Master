import { create } from 'zustand';

/** v1.68.0: gemeinsamer UI-Zustand der Dispatcher-Leiste (Live/Mo–So, Filter, Auswahl) für Stadtplan UND Diorama. Nicht persistiert. */
export type LeitSel = { t: 'district'; id: string } | { t: 'slot'; key: string } | { t: 'unit'; id: string } | { t: 'dispatch'; key: string } | null;
interface LeitUi {
  mode: 'live' | number; scrub: number; who: string; sel: LeitSel; legend: boolean;
  setMode: (m: 'live' | number) => void; setScrub: (m: number) => void; setWho: (w: string) => void; setSel: (s: LeitSel) => void; toggleLegend: () => void;
}
export const useLeitUi = create<LeitUi>((set) => ({
  mode: 'live', scrub: 8 * 60, who: 'all', sel: null, legend: false,
  setMode: (mode) => set({ mode }), setScrub: (scrub) => set({ scrub }), setWho: (who) => set({ who }), setSel: (sel) => set({ sel }), toggleLegend: () => set((x) => ({ legend: !x.legend })),
}));
