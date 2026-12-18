import { create } from 'zustand';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { GameData } from '../types/state';
import { cloneData } from '../engine/clone';

/** v1.48: Rückgängig für die letzte Einstellung/den letzten Kauf – nur solange seitdem nichts anderes am Spielstand geändert wurde
 *  (jede andere Aktion, jeder Tageswechsel, jede Schicht macht den Schnappschuss ungültig). Journal = Kasse bleibt erhalten, da der komplette Stand zurückgesetzt wird. */
export interface UndoRec { label: string; kind: 'HIRE' | 'BUY' | 'STAFF' | 'OFFER'; day: number; snap: GameData }
export const useUndoStore = create<{ rec: UndoRec | null }>(() => ({ rec: null }));

type Res = { ok: boolean; message: string };
type Fn = (...a: never[]) => Res;
const WRAP: { name: string; kind: UndoRec['kind']; label: (r: Res) => string }[] = [
  { name: 'hireApplicant', kind: 'HIRE', label: (r) => r.message },
  { name: 'buyChemicals', kind: 'BUY', label: (r) => r.message || 'Reinigungsmittel gekauft' },
  { name: 'buyChemDirect', kind: 'BUY', label: (r) => r.message || 'Reinigungsmittel gekauft' },
  { name: 'buyMachine', kind: 'BUY', label: (r) => r.message || 'Gerät gekauft' },
  { name: 'buyBundle', kind: 'BUY', label: (r) => r.message || 'Geräte-Paket gekauft' },
  { name: 'buyGear', kind: 'BUY', label: (r) => r.message || 'Inventar gekauft' },
  { name: 'declineOffer', kind: 'OFFER', label: (r) => r.message },
  { name: 'promoteStaff', kind: 'STAFF', label: (r) => r.message || 'Beförderung' },
  { name: 'setStaffRole', kind: 'STAFF', label: (r) => r.message || 'Position geändert' },
  { name: 'startSearch', kind: 'BUY', label: (r) => r.message || 'Suche gestartet' },
  { name: 'bookZeitarbeit', kind: 'BUY', label: (r) => r.message || 'Zeitarbeit gebucht' },
  { name: 'hireTrainee', kind: 'HIRE', label: (r) => r.message },
  { name: 'openOutpost', kind: 'BUY', label: (r) => r.message || 'Stützpunkt eröffnet' },
  { name: 'launchCampaign', kind: 'BUY', label: (r) => r.message || 'Kampagne gestartet' },
  { name: 'bookCourse', kind: 'BUY', label: (r) => r.message || 'Kurs gebucht' },
  { name: 'serviceVehicle', kind: 'BUY', label: (r) => r.message || 'Wartung' },
  { name: 'repairMachine', kind: 'BUY', label: (r) => r.message || 'Wartung' },
  { name: 'chemShopBuy', kind: 'BUY', label: (r) => r.message || 'Chemie-Einkauf' },
  { name: 'supShopBuy', kind: 'BUY', label: (r) => r.message || 'Kleinteile-Einkauf' },
  { name: 'marketBuy', kind: 'BUY', label: (r) => r.message || 'Großmarkt-Einkauf' },
  { name: 'marketBuyUsed', kind: 'BUY', label: (r) => r.message || 'Gebrauchtgerät gekauft' },
  { name: 'marketRent', kind: 'BUY', label: (r) => r.message || 'Gerät gemietet' },
  { name: 'marketVehicle', kind: 'BUY', label: (r) => r.message || 'Fahrzeug erworben' },
  { name: 'acquireVehicle', kind: 'BUY', label: (r) => r.message || 'Fahrzeug erworben' },
];

/** Umhüllt die Aktionen; `inAction` verhindert, dass die Aktion selbst den Schnappschuss verwirft. */
/** Namen der rückgängig-fähigen Aktionen (Tests). */
export const undoNames = (): string[] => WRAP.map((w) => w.name);
export function installUndo(store: UseBoundStore<StoreApi<GameData & Record<string, unknown>>>): void {
  let inAction = false;
  store.subscribe(() => { if (!inAction && useUndoStore.getState().rec) useUndoStore.setState({ rec: null }); });
  const patch: Record<string, unknown> = {};
  for (const w of WRAP) {
    const orig = store.getState()[w.name] as Fn | undefined; if (typeof orig !== 'function') continue;
    patch[w.name] = (...a: never[]) => {
      const before = cloneData(store.getState() as unknown as GameData); inAction = true;
      let r: Res; try { r = orig(...a); } finally { inAction = false; }
      if (r.ok) useUndoStore.setState({ rec: { label: w.label(r), kind: w.kind, day: before.day, snap: before } });
      return r;
    };
  }
  inAction = true; store.setState(patch); inAction = false;
}

/** Stellt den Stand vor der letzten Aktion wieder her. */
export function undoLast(store: UseBoundStore<StoreApi<GameData & Record<string, unknown>>>): boolean {
  const rec = useUndoStore.getState().rec; if (!rec) return false;
  const cur = store.getState() as unknown as Record<string, unknown>; const snap = rec.snap as unknown as Record<string, unknown>;
  if ((cur.day as number) !== rec.day) { useUndoStore.setState({ rec: null }); return false; }
  const restore: Record<string, unknown> = { ...snap };
  for (const k of Object.keys(cur)) if (typeof cur[k] !== 'function' && !(k in snap)) restore[k] = undefined;
  store.setState(restore);
  useUndoStore.setState({ rec: null });
  return true;
}
