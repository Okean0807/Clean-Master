import { create } from 'zustand';
import { useUiStore } from './useUiStore';
/** v1.22: UI-Zustand der Mitarbeiter-Seite (nicht persistiert): gewählte Aufgabe, Filter. */
export type StaffFilter = 'ALL' | 'FIT' | 'FREE' | 'TIRED' | 'WISH';
export const useStaffUi = create<{ task: string | null; setTask: (t: string | null) => void; filter: StaffFilter; setFilter: (f: StaffFilter) => void; open: string | null; setOpen: (id: string | null) => void }>((set) => ({
  task: null, setTask: (task) => set({ task }), filter: 'ALL', setFilter: (filter) => set({ filter }), open: null, setOpen: (open) => set({ open }),
}));
/** Schnellsprung: Mitarbeiter-Seite, optional mit vorgewählter Aufgabe („Wer passt hierher?“). */
export const goStaff = (taskId?: string | null) => { if (taskId !== undefined) useStaffUi.getState().setTask(taskId); useUiStore.getState().setTab('crew'); };
