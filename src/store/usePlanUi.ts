import { useUiStore } from './useUiStore';
import { create } from 'zustand';
import type { ShiftType } from '../types/game';
/** v1.38: UI-Zustand des Einsatz-Planers (nicht persistiert). */
export interface PlannerTarget { contractId: string; day?: number; slot?: ShiftType }
export const usePlanUi = create<{ planner: PlannerTarget | null; openPlanner: (t: PlannerTarget) => void; closePlanner: () => void; hint: { contractId: string; title: string } | null; setHint: (h: { contractId: string; title: string } | null) => void; slotPick: { day: number; slot: ShiftType } | null; setSlotPick: (v: { day: number; slot: ShiftType } | null) => void; subFor: { contractId: string; day: number } | null; setSubFor: (v: { contractId: string; day: number } | null) => void; leaveOpen: boolean; setLeaveOpen: (v: boolean) => void }>((set) => ({
  planner: null, openPlanner: (planner) => { useUiStore.getState().closeOffer(); set({ planner }); } /* v1.50: kein Detailfenster unter dem Planer */, closePlanner: () => set({ planner: null }),
  hint: null, setHint: (hint) => set({ hint }), slotPick: null, setSlotPick: (slotPick) => set({ slotPick }), subFor: null, setSubFor: (subFor) => set({ subFor }), leaveOpen: false, setLeaveOpen: (leaveOpen) => set({ leaveOpen }),
}));
