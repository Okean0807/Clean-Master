import { create } from 'zustand';

export type TabId = 'dash' | 'jobs' | 'events' | 'staff' | 'store' | 'office' | 'market';
/** Reiner UI-Zustand (nicht persistiert): aktiver Tab, damit Hinweise zu einem Bereich springen können. */
export const useUiStore = create<{ tab: TabId; setTab: (t: TabId) => void }>((set) => ({ tab: 'dash', setTab: (tab) => { set({ tab }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); } }));
