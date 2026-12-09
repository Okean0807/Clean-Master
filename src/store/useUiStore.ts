import { create } from 'zustand';

export type TabId = 'dash' | 'jobs' | 'events' | 'staff' | 'store' | 'office' | 'market' | 'books' | 'plan' | 'cal' | 'comms' | 'train' | 'firm' | 'fleet' | 'clients' | 'gear' | 'crew' | 'pack';
/** Reiner UI-Zustand (nicht persistiert): aktiver Tab, damit Hinweise zu einem Bereich springen können. */
export type PlanSub = 'map' | 'week' | 'month' | 'pack';
export type DialogId = 'settings' | 'saves' | 'help' | null;
export type Screen = 'title' | 'game';
export interface StartGuardState { n: number; risks: import('../engine/startGuard').StartRisk[] }
export interface Toast { id: number; text: string; tone: 'green' | 'amber' | 'red' | 'sky' }
let toastId = 0;
export const useUiStore = create<{ screen: Screen; setScreen: (s: Screen) => void; ignored: { day: number; ids: string[] }; guard: StartGuardState | null; setGuard: (g: StartGuardState | null) => void; toasts: Toast[]; flash: (text: string, tone?: Toast['tone']) => void; dismissToast: (id: number) => void; tab: TabId; setTab: (t: TabId) => void; planSub: PlanSub; goPlan: (s: PlanSub) => void; dialog: DialogId; setDialog: (d: DialogId) => void }>((set, get) => ({
  screen: 'title', setScreen: (screen) => { set({ screen, dialog: null }); if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0 }); },
  ignored: { day: -1, ids: [] }, guard: null, setGuard: (guard) => set({ guard }),
  toasts: [], dismissToast: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
  flash: (text, tone = 'green') => { const id = ++toastId; set({ toasts: [...get().toasts.slice(-2), { id, text, tone }] }); if (typeof window !== 'undefined') window.setTimeout(() => get().dismissToast(id), 4500); },
  tab: 'dash', setTab: (tab) => { set({ tab }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  planSub: 'pack', goPlan: (planSub) => { set(planSub === 'pack' ? { tab: 'pack', planSub } : { tab: 'plan', planSub }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  dialog: null, setDialog: (dialog) => set({ dialog }),
}));
