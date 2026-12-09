import { create } from 'zustand';

export type TabId = 'dash' | 'jobs' | 'events' | 'staff' | 'store' | 'office' | 'market' | 'books' | 'plan' | 'cal' | 'comms' | 'train' | 'firm' | 'fleet' | 'clients';
/** Reiner UI-Zustand (nicht persistiert): aktiver Tab, damit Hinweise zu einem Bereich springen können. */
export type PlanSub = 'map' | 'week' | 'month' | 'pack';
export type DialogId = 'settings' | 'saves' | null;
export const useUiStore = create<{ tab: TabId; setTab: (t: TabId) => void; planSub: PlanSub; goPlan: (s: PlanSub) => void; dialog: DialogId; setDialog: (d: DialogId) => void }>((set) => ({
  tab: 'dash', setTab: (tab) => { set({ tab }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  planSub: 'pack', goPlan: (planSub) => { set({ tab: 'plan', planSub }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  dialog: null, setDialog: (dialog) => set({ dialog }),
}));
