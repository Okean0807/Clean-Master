import { create } from 'zustand';

export type TabId = 'dash' | 'jobs' | 'events' | 'staff' | 'store' | 'office' | 'market' | 'books' | 'plan';
/** Reiner UI-Zustand (nicht persistiert): aktiver Tab, damit Hinweise zu einem Bereich springen können. */
export type DialogId = 'settings' | 'saves' | null;
export const useUiStore = create<{ tab: TabId; setTab: (t: TabId) => void; dialog: DialogId; setDialog: (d: DialogId) => void }>((set) => ({
  tab: 'dash', setTab: (tab) => { set({ tab }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  dialog: null, setDialog: (dialog) => set({ dialog }),
}));
