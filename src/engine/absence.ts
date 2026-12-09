/** v1.23: Abwesenheit (Freistellung, Urlaub/Freizeitausgleich). Kurs-Abwesenheit bleibt in training.ts. */
import type { Employee } from '../types/game';
export type Absence = 'FREISTELLUNG' | 'URLAUB';
export function absentOf(e: Pick<Employee, 'suspendedFrom' | 'suspendedUntil' | 'leaveFrom' | 'leaveUntil'>, day: number): Absence | null {
  if (e.suspendedUntil !== undefined && day >= (e.suspendedFrom ?? 0) && day <= e.suspendedUntil) return 'FREISTELLUNG';
  if (e.leaveUntil !== undefined && day >= (e.leaveFrom ?? 0) && day <= e.leaveUntil) return 'URLAUB';
  return null;
}
export const ABSENCE_LABEL: Record<Absence, string> = { FREISTELLUNG: 'freigestellt', URLAUB: 'im Urlaub/Freizeitausgleich' };
