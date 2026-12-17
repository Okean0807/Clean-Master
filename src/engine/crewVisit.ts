/**
 * v1.34: Mehrpersonen-Einsatz einer Crew. Wird einem Vertrag eine Crew zugewiesen (`ActiveContract.crewId`), arbeiten **alle verfügbaren
 * Mitglieder** (Ausführende/r + Kollegen) gemeinsam: Dauer = Einzeldauer ÷ (Koordination × Σ Produktivität); jede Person bekommt ihre
 * eigenen Arbeitsstunden, Fahrtlohn, Lohn, Erschöpfung und XP. Nicht verfügbar (Urlaub, Kurs, doppelt verplant, ≥ 95 % erschöpft) oder
 * über der Minijob-Grenze (603 €) ⇒ bleibt draußen. Rein/deterministisch – `runVisit` und der Tages-Trockenlauf teilen diese Funktion.
 */
import type { ActiveContract, Employee } from '../types/game';
import type { GameData } from '../types/state';
import { crewList, type FleetCrew } from './fleetOps';
import { absentOf } from './absence';
import { trainingOf } from './training';
import { MINIJOB_LIMIT } from './tenderEngine';

export const CREW_VISIT = { overhead: 0.04, leaderBonus: 0.03, syncBonus: 0.0003, minCoord: 0.8, maxCoord: 1.05 };

export interface CrewPlan {
  crew: FleetCrew; lead: Employee; members: Employee[];
  /** Produktivität je Person relativ zur ausführenden Person (1 = gleich schnell) */
  prod: number[]; coord: number; sumP: number;
  /** Dauer-Faktor gegenüber dem Einzeleinsatz (< 1 = schneller) */
  factor: number;
  excluded: { emp: Employee; why: string }[];
  hasLeader: boolean;
}

export function unavailableWhy(s: Pick<GameData, 'day'>, e: Employee, busy: ReadonlySet<string>): string | null {
  const ab = absentOf(e, s.day); if (ab) return ab === 'URLAUB' ? 'im Urlaub' : ab === 'BERUFSSCHULE' ? 'in der Berufsschule' : 'freigestellt';
  if (trainingOf(s as GameData, e.id, s.day)) return 'im Kurs';
  if (busy.has(e.id)) return 'bereits eingeteilt';
  if (e.exhaustion >= 95) return 'erschöpft';
  return null;
}
export function coordOf(n: number, hasLeader: boolean, sync: number): number {
  if (n <= 1) return 1;
  const k = CREW_VISIT; return Math.round(Math.min(k.maxCoord, Math.max(k.minCoord, 1 - k.overhead * (n - 1) + (hasLeader ? k.leaderBonus : 0) + k.syncBonus * sync * (n - 1))) * 1000) / 1000;
}

/**
 * `hoursOf(e)` = Einzeldauer der Person e (gleiche Formel in Simulation und Vorschau), `travelH` Fahrzeit (h), `setupH` Rüstzeit (h).
 * Liefert `null`, wenn dem Vertrag keine (gültige) Crew zugewiesen ist.
 */
export function crewPlan(s: GameData, c: ActiveContract, lead: Employee, busy: ReadonlySet<string>, hoursOf: (e: Employee) => number, travelH: number, setupH: number): CrewPlan | null {
  if (!c.crewId || c.subcontractedToPartner) return null;
  const crew = crewList(s).find((x) => x.id === c.crewId); if (!crew) return null;
  const hl = Math.max(0.1, hoursOf(lead)); const excluded: CrewPlan['excluded'] = [];
  let cand: Employee[] = [lead];
  for (const id of crew.memberIds) {
    if (id === lead.id) continue; const e = s.employees.find((x) => x.id === id); if (!e) continue;
    const why = unavailableWhy(s, e, busy); if (why) { excluded.push({ emp: e, why }); continue; } cand.push(e);
  }
  const leaderId = crew.leaderId ?? s.employees.find((e) => crew.memberIds.includes(e.id) && (e.role === 'FOREMAN' || e.role === 'MANAGER'))?.id;
  const calc = (list: Employee[]) => {
    const prod = list.map((e) => (e.id === lead.id ? 1 : Math.min(1.6, Math.max(0.5, hl / Math.max(0.1, hoursOf(e))))));
    const hasLeader = !!leaderId && list.some((e) => e.id === leaderId);
    const coord = coordOf(list.length, hasLeader, crew.sync ?? 0); const sumP = prod.reduce((a, b) => a + b, 0);
    return { prod, hasLeader, coord, sumP, factor: Math.round(1 / (coord * sumP) * 1000) / 1000 };
  };
  let m = calc(cand);
  for (let it = 0; it < 4; it++) { // Minijob-Grenze je Person (hart): wer das Limit sprengen würde, bleibt draußen
    const wall = hl * m.factor; const drop = cand.filter((e) => e.id !== lead.id && e.employmentType === 'MINIJOB' && e.monthlyEarningsGross + (e.monthlyBonus ?? 0) + (wall + travelH + setupH) * e.hourlyGross > MINIJOB_LIMIT);
    if (!drop.length) break; for (const e of drop) excluded.push({ emp: e, why: `Minijob-Grenze (${MINIJOB_LIMIT} €)` }); cand = cand.filter((e) => !drop.includes(e)); m = calc(cand);
  }
  return { crew, lead, members: cand, prod: m.prod, coord: m.coord, sumP: m.sumP, factor: m.factor, excluded, hasLeader: m.hasLeader };
}

/** Bezahlte Stunden je Person: Arbeitszeit (Wanduhr) + Fahrzeit + Rüstzeit. */
export const paidHoursOf = (worked: number, travelH: number, setupH: number) => worked + travelH + setupH;
