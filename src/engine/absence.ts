/** v1.23: Abwesenheit (Freistellung, Urlaub/Freizeitausgleich). v1.38: Krankmeldung (`sickFrom/sickUntil`, kein Zufallsgenerator). Kurs-Abwesenheit bleibt in training.ts. */
import type { Employee } from '../types/game';
export type Absence = 'FREISTELLUNG' | 'URLAUB' | 'KRANK';
export function absentOf(e: Pick<Employee, 'suspendedFrom' | 'suspendedUntil' | 'leaveFrom' | 'leaveUntil'> & Partial<Pick<Employee, 'sickFrom' | 'sickUntil'>>, day: number): Absence | null {
  if (e.suspendedUntil !== undefined && day >= (e.suspendedFrom ?? 0) && day <= e.suspendedUntil) return 'FREISTELLUNG';
  if (e.sickUntil !== undefined && day >= (e.sickFrom ?? 0) && day <= e.sickUntil) return 'KRANK';
  if (e.leaveUntil !== undefined && day >= (e.leaveFrom ?? 0) && day <= e.leaveUntil) return 'URLAUB';
  return null;
}
export const ABSENCE_LABEL: Record<Absence, string> = { FREISTELLUNG: 'freigestellt', URLAUB: 'im Urlaub/Freizeitausgleich', KRANK: 'krank' };
