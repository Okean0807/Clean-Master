// v1.38: Einzelauftrag mit geplantem Tag. Ohne `plannedDay` gilt das alte Verhalten (nächster passender Slot / heute).
import type { ActiveContract } from '../types/game';
/** Einzelauftrag darf an `day` ausgeführt werden (geplanter Tag erreicht). */
export const oneOffReady = (c: Pick<ActiveContract, 'plannedDay'>, day: number): boolean => c.plannedDay === undefined || day >= c.plannedDay;
/** Kalendertag, an dem ein Einzelauftrag angezeigt wird (überfällig ⇒ heute). */
export const oneOffDay = (c: Pick<ActiveContract, 'plannedDay'>, today: number): number => (c.plannedDay === undefined || c.plannedDay < today ? today : c.plannedDay);
