import { useUndoStore } from './undo';
import { usePlanUi } from './usePlanUi';
import { useStaffUi } from './useStaffUi';
import { useClockStore } from './useClockStore';
import { useUiStore } from './useUiStore';

/** v1.62: setzt alle flüchtigen UI-/Hilfs-Stores zurück (Undo, Planer, Personal-Filter, Uhr, Dialoge, Toasts, Tab) – Teil jeder „Neuen Partie“.
 *  Nicht angefasst: Einstellungen (Sprache/Theme), Spielstand-Slots, Hall of Fame (Legacy). */
export function resetTransientState(): void {
  useUndoStore.setState({ rec: null });
  usePlanUi.setState(usePlanUi.getInitialState(), true);
  useStaffUi.setState(useStaffUi.getInitialState(), true);
  const c = useClockStore.getState(); c.resetDay(); c.setMode('PAUSE');
  useUiStore.setState({ offerDetail: null, dialog: null, feedback: false, legal: null, buyHighlight: null, focusOffer: null, tab: 'dash', guard: null, ignored: { day: -1, ids: [] }, toasts: [] });
}
