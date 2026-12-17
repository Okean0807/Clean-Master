/**
 * v1.52 Karriere-Leiter: Minijob → Teilzeit → Vollzeit → Vorarbeiter → Objektleiter.
 * Jede Stufe ändert Vertrag/Lohn UND Funktion (Stunden, Minijob-Grenze, Teamführung, Beschwerdechance, Verwaltungsaufwand).
 * Rein: `promotePreview` rechnet nur; `promote` führt über die vorhandenen Engine-Funktionen (Journal = Kasse) aus.
 */
import type { Employee, StaffRole } from '../types/game';
import type { GameData } from '../types/state';
import { ECON } from './simulation';
import { changeEmployment, employmentPreview, type EmpType } from './staffOps';
import { changeRole, roleReqs, ROLE_INFO, CAREER } from './career';
import { MINIJOB_LIMIT } from './tenderEngine';

export type LadderStep = 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT' | 'FOREMAN' | 'MANAGER';
export const LADDER: LadderStep[] = ['MINIJOB', 'TEILZEIT', 'VOLLZEIT', 'FOREMAN', 'MANAGER'];
export const STEP_LABEL: Record<LadderStep, string> = { MINIJOB: 'Minijob', TEILZEIT: 'Teilzeit', VOLLZEIT: 'Vollzeit', FOREMAN: 'Vorarbeiter/in', MANAGER: 'Objektleiter/in' };
export const STEP_PLAIN: Record<LadderStep, string> = {
  MINIJOB: `Verdienst höchstens ${MINIJOB_LIMIT} €/Monat, keine garantierten Stunden.`,
  TEILZEIT: '56 garantierte Stunden/Monat, kein Verdienst-Deckel.',
  VOLLZEIT: '128 garantierte Stunden/Monat, kein Verdienst-Deckel, mehr Einsatzstunden.',
  FOREMAN: 'Führt Teams: −2 % Zeit, Qualität +0,8, Neulinge lernen 15 % schneller.',
  MANAGER: 'Beschwerden −8 % (−12 % bei eigenen Einsätzen), Lohnabrechnung −40 % je Kopf ab dem 4. Mitarbeiter.',
};

/** Aktuelle Stufe (Inhaber: keine). */
export function stepOf(e: Employee): LadderStep | null {
  if (e.employmentType === 'INHABER') return null;
  if (e.role === 'MANAGER') return 'MANAGER';
  if (e.role === 'FOREMAN') return 'FOREMAN';
  const t = e.employmentType === 'VORARBEITER' ? 'VOLLZEIT' : e.employmentType;
  return t as LadderStep;
}
export interface Promotion {
  from: LadderStep; to: LadderStep; kind: 'EMPLOYMENT' | 'ROLE'; fee: number;
  /** €/Monat Mehrkosten inkl. Lohnnebenkosten (Schätzung bei garantierten Stunden) */ monthlyDelta: number; wageDelta: number;
  reqs: string[]; error: string | null; notes: string[];
}
const load = ECON.socialRate + ECON.leaveRate;
/** Nächste Stufe mit Voraussetzungen und neuen laufenden Kosten (null = oberste Stufe/Inhaber). */
export function promotePreview(s: GameData, e: Employee): Promotion | null {
  const from = stepOf(e); if (!from) return null; const i = LADDER.indexOf(from); if (i >= LADDER.length - 1) return null; const to = LADDER[i + 1];
  if (to === 'TEILZEIT' || to === 'VOLLZEIT') {
    const p = employmentPreview(s, e, to as EmpType);
    return { from, to, kind: 'EMPLOYMENT', fee: 20, monthlyDelta: p.fixedDelta, wageDelta: 0, reqs: p.error ? [p.error] : [], error: p.error, notes: [...p.notes, to === 'VOLLZEIT' ? `Minijob-Grenze (${MINIJOB_LIMIT} €) entfällt.` : 'Minijob-Grenze entfällt.'] };
  }
  const role = (to === 'FOREMAN' ? 'FOREMAN' : 'MANAGER') as StaffRole; const reqs = roleReqs(e, role, s);
  const wageDelta = ROLE_INFO[role].premium - (e.role ? ROLE_INFO[e.role].premium : 0);
  const hours = Math.max(ECON.guaranteedHours.VOLLZEIT, e.monthlyHoursWorked || 0);
  const monthlyDelta = Math.round(wageDelta * hours * (1 + load));
  return { from, to, kind: 'ROLE', fee: CAREER.roleFee, monthlyDelta, wageDelta, reqs, error: reqs[0] ?? null, notes: ROLE_INFO[role].effects };
}
/** Befördert eine Stufe weiter (Vertrag bzw. Position). */
export function promote(s: GameData, id: string): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === id); if (!e) return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  const p = promotePreview(s, e); if (!p) return { ok: false, message: 'Oberste Stufe erreicht.' }; if (p.error) return { ok: false, message: p.error };
  if (p.kind === 'EMPLOYMENT') return changeEmployment(s, id, p.to as EmpType);
  return changeRole(s, id, p.to === 'FOREMAN' ? 'FOREMAN' : 'MANAGER');
}
