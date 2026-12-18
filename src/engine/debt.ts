/**
 * v1.58.1 Sondertilgung: Darlehen vorzeitig (teilweise/vollständig) zurückzahlen.
 * Journal = Kasse: Kategorie `DEBT`; die Monatsüberleitung führt den Betrag als eigene Zeile (`monthSonder`).
 * Rein deterministisch, kein Zufall.
 */
import type { GameData } from '../types/state';
import { book } from './ledger';

export const SONDER_STEPS = [1000, 2500] as const;
/** Mehr als die Kasse (oder die Restschuld) kann nie getilgt werden. */
export const sondertilgungMax = (s: Pick<GameData, 'cash' | 'debt'>) => Math.max(0, Math.min(Math.round(s.debt), Math.floor(s.cash)));
export function sondertilgung(s: GameData, amount: number): { ok: boolean; message: string; paid: number } {
  if (s.boss) return { ok: false, message: 'Als Objektleiter gehört das Darlehen nicht dir.', paid: 0 };
  if (s.gameOver) return { ok: false, message: 'Das Spiel ist beendet.', paid: 0 };
  if (!(s.debt > 0)) return { ok: false, message: 'Es gibt kein Darlehen zu tilgen.', paid: 0 };
  const a = Math.round(amount); if (!Number.isFinite(a) || a <= 0) return { ok: false, message: 'Betrag eingeben.', paid: 0 };
  if (a > Math.round(s.debt)) return { ok: false, message: `Mehr als die Restschuld (${Math.round(s.debt).toLocaleString('de-DE')} €) lässt sich nicht tilgen.`, paid: 0 };
  if (a > s.cash) return { ok: false, message: 'Nicht genug Kasse für diese Sondertilgung.', paid: 0 };
  s.cash -= a; s.debt = Math.max(0, s.debt - a); s.monthSonder = (s.monthSonder ?? 0) + a;
  book(s, 'DEBT', -a, 'Sondertilgung');
  return { ok: true, message: s.debt <= 0 ? `Darlehen vollständig getilgt (${a.toLocaleString('de-DE')} €).` : `${a.toLocaleString('de-DE')} € getilgt – Restschuld ${Math.round(s.debt).toLocaleString('de-DE')} €.`, paid: a };
}
