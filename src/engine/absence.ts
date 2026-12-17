/** v1.23: Abwesenheit (Freistellung, Urlaub/Freizeitausgleich). v1.38: Krankmeldung (`sickFrom/sickUntil`, kein Zufallsgenerator). Kurs-Abwesenheit bleibt in training.ts. */
import type { Employee } from '../types/game';
export type Absence = 'FREISTELLUNG' | 'URLAUB' | 'KRANK' | 'ARBEITSUNFALL' | 'BERUFSSCHULE';
export function absentOf(e: Pick<Employee, 'suspendedFrom' | 'suspendedUntil' | 'leaveFrom' | 'leaveUntil'> & Partial<Pick<Employee, 'sickFrom' | 'sickUntil' | 'accFrom' | 'accUntil' | 'form' | 'azubi'>>, day: number): Absence | null {
  if (e.suspendedUntil !== undefined && day >= (e.suspendedFrom ?? 0) && day <= e.suspendedUntil) return 'FREISTELLUNG';
  if (e.accUntil !== undefined && day >= (e.accFrom ?? 0) && day <= e.accUntil) return 'ARBEITSUNFALL';
  if (e.sickUntil !== undefined && day >= (e.sickFrom ?? 0) && day <= e.sickUntil) return 'KRANK';
  if (e.leaveUntil !== undefined && day >= (e.leaveFrom ?? 0) && day <= e.leaveUntil) return 'URLAUB';
  if (e.azubi && (e.form === 'AZUBI' || e.form === 'UMSCHUELER') && e.azubi.school.includes(((day % 7) + 7) % 7)) return 'BERUFSSCHULE'; // v1.56: Berufsschultage
  return null;
}
export const ABSENCE_LABEL: Record<Absence, string> = { FREISTELLUNG: 'freigestellt', URLAUB: 'im Urlaub/Freizeitausgleich', KRANK: 'krank', ARBEITSUNFALL: 'verunfallt (Arbeitsunfall)', BERUFSSCHULE: 'in der Berufsschule' };
