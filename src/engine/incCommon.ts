/** v1.40: gemeinsame Helfer für Krankmeldungen, Unfälle und Zwischenfälle (ohne Zyklen zwischen den Modulen). */
import { plannedId } from './rotationCore';
import type { ActiveContract, Employee, ShiftType } from '../types/game';
import type { GameData } from '../types/state';
import type { EventOption } from './events';
import { iso } from './dynamics';
import { oneOffDay } from './planDue';
import { fmtClock, SLOT_RANGE } from './clock';

export type Log = (t: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', x: string) => void;
export const dueToday = (c: ActiveContract, day: number): boolean => !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? oneOffDay(c, day) === day : c.scheduledDays.includes(day % 7));
export const workerToday = (s: GameData, c: ActiveContract): Employee | undefined => s.employees.find((e) => e.id === plannedId(c, s.day));
export const opt = (id: string, label: string, hint: string): EventOption => ({ id, label, hint });
export function weighted<T extends { w: number }>(items: T[], seed: string): T | null { const tot = items.reduce((a, b) => a + b.w, 0); if (tot <= 0) return null; let x = iso(seed) * tot; for (const it of items) { x -= it.w; if (x < 0) return it; } return items[items.length - 1]; }
/** Uhrzeit des Ereignisses innerhalb des Slots (Hash). */
export const timeIn = (slot: ShiftType, seed: string): number => { const [a, b] = SLOT_RANGE[slot]; return Math.round((a + 15 + iso(seed) * (b - a - 45)) / 5) * 5; };
export const clock = fmtClock;
/** Sachkosten je Krankheits-/Unfalltag: Arbeitsstunden pro Arbeitstag nach Vertragsart. */
export const dailyHours = (e: Employee): number => (e.employmentType === 'TEILZEIT' ? 4 : e.employmentType === 'MINIJOB' ? 2.5 : 8);
