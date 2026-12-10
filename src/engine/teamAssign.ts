/** v1.32: Zuweisung einer ganzen Crew an einen Vertrag. Ausführende/r = bestgeeignetes Mitglied (Teamleiter bevorzugt bei ähnlicher Eignung);
 *  seit v1.34 arbeiten **alle verfügbaren Mitglieder** mit (`crewVisit.crewPlan`): kürzere Dauer, jede Person bekommt Stunden, Fahrtlohn, Lohn, Erschöpfung und XP. */
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { crewList, type FleetCrew } from './fleetOps';
import { absentOf } from './absence';
import { assignError, fitFor } from './staffHub';
import { leaderOf, rankOf, type Rank } from './teams';

export interface CrewMemberCheck { emp: Employee; rank: Rank; fit: number; err: string | null; current: boolean }
/** Prüfung je Mitglied (Eignung, Minijob-Grenze, Doppelbelegung, Abwesenheit). `err` null = kann einspringen. */
export function crewCheck(s: GameData, c: FleetCrew, contractId: string): CrewMemberCheck[] {
  const k = s.contracts.find((x) => x.id === contractId); if (!k) return [];
  return c.memberIds.map((id) => s.employees.find((e) => e.id === id)).filter((e): e is Employee => !!e).map((emp) => {
    const current = k.assignedEmployeeId === emp.id; const abs = absentOf(emp, s.day);
    const err = abs ? `${emp.name} ist ${abs === 'URLAUB' ? 'im Urlaub' : 'freigestellt'}.` : current ? null : assignError(s, contractId, emp.id);
    return { emp, rank: rankOf(s, c, emp), fit: fitFor(s, emp, k.offer, { contractId }).score, err, current };
  });
}
export function assignCrew(s: GameData, contractId: string, crewId: string): { ok: boolean; message: string } {
  const c = crewList(s).find((x) => x.id === crewId); const k = s.contracts.find((x) => x.id === contractId);
  if (!c || !k) return { ok: false, message: 'Crew oder Vertrag nicht gefunden.' };
  if (k.subcontractedToPartner) return { ok: false, message: 'Der Vertrag läuft über eine Partner-Firma.' };
  if (c.memberIds.length < 1) return { ok: false, message: `„${c.name}“ hat noch keine Mitglieder.` };
  const chk = crewCheck(s, c, contractId).filter((m) => !m.err); if (!chk.length) return { ok: false, message: `Niemand aus „${c.name}“ kann den Auftrag übernehmen (Minijob-Grenze, Urlaub, Weiterbildung oder Doppelbelegung).` };
  const best = Math.max(...chk.map((m) => m.fit)); const lead = leaderOf(s, c);
  const pick = chk.find((m) => m.emp.id === lead?.id && m.fit >= best - 10) ?? chk.slice().sort((a, b) => b.fit - a.fit || (a.emp.id < b.emp.id ? -1 : 1))[0];
  if (!pick.current) { const sc = s.employees.find((e) => e.id === pick.emp.id); if (sc) k.assignedEmployeeId = sc.id; }
  k.crewId = c.id;
  return { ok: true, message: `${k.offer.clientName}: Crew „${c.name}“ übernimmt – ausführend ${pick.emp.name}. Eingespieltheit ${Math.round(c.sync ?? 0)} %.` };
}
