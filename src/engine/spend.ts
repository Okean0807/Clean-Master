import type { GameData } from '../types/state';
import { book, areaNote, type LedgerCat } from './ledger';
import { bossAllows } from './hardcore';

/**
 * v1.29: EINE Stelle für Ausgaben, die den Bereichsbudget-Zähler (`areaSpent`, v1.30 getrennt von der GuV-Position `monthSupplies`) im Objektleiter-Modus berühren.
 * `areaCheck` – für freiwillige Käufe (Kasse + Bereichsbudget); `spendArea` – bucht (Kasse, Journal, Budget-Zähler).
 * Pflichtkosten (Bußgelder, Ereignisse, Wochenwerbung) werden nur verbucht (sie dürfen den Budgetrahmen reißen → KPI-Abzug in der Wochenprüfung).
 */
export const areaCheck = (s: Pick<GameData, 'cash' | 'boss' | 'areaSpent'>, cost: number): string | null => {
  if (cost <= 0) return null;
  if (s.cash < cost) return 'Nicht genug Geld.';
  const b = bossAllows(s, cost); return b.ok ? null : b.message;
};
/** `pnl`: außerhalb des Objektleiter-Modus zusätzlich als Sachaufwand („Chemie & Reparaturen“) in der Monats-GuV führen. */
export function spendArea(s: GameData, cost: number, cat: LedgerCat, label?: string, pnl = false): void {
  if (!(cost > 0)) return;
  s.cash -= cost; areaNote(s, cost); if (pnl) s.monthSupplies += cost; book(s, cat, -cost, label);
}
/** Gesperrt für Objektleiter: Vermögen/Verträge der Zentrale. */
export const BOSS_LOCK = 'Als Objektleiter gehört das der Zentrale – die Entscheidung liegt dort.';
