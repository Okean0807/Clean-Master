import type { ActiveContract } from '../types/game';

/** v1.52: Wochentags-Rotation – Wochentag (0 = Mo) → Mitarbeiter-ID. Ohne Eintrag gilt die Stammkraft. Kein Import → überall nutzbar. */
export const rotationId = (c: Pick<ActiveContract, 'rotation'>, day: number): string | undefined => c.rotation?.[((day % 7) + 7) % 7] || undefined;
/** Geplante Person an `day`: Tagesvertretung vor Rotation vor Stammkraft. */
export const plannedId = (c: Pick<ActiveContract, 'rotation' | 'subs' | 'assignedEmployeeId'>, day: number): string => c.subs?.[day] || rotationId(c, day) || c.assignedEmployeeId;
