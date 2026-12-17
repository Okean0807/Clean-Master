/**
 * v1.32 Teams/Kolonnen: Hierarchie (Teamleiter / Fachkraft / Neuling), Eingespieltheit (0–100 %) und Charakter-Chemie.
 * Alles deterministisch (Hash, kein Spiel-RNG). Die Wirkung läuft über `teamFx` → `skills.skillFx` und damit
 * für Simulation UND Visualizer (Prognose = Ergebnis). Ohne Crew oder mit Crew < 2 Personen neutral (Balance unverändert).
 */
import { qualOf } from './qualification';
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { crewList, crewOfEmployee, MAX_CREW_SIZE, type FleetCrew } from './fleetOps';
import { absentOf } from './absence';
import { iso } from './dynamics';

export type Rank = 'LEADER' | 'SKILLED' | 'HELPER';
export const RANK_INFO: Record<Rank, { icon: string; label: string; tip: string }> = {
  LEADER: { icon: '⭐', label: 'Teamleiter', tip: 'Teamleiter/Vorarbeiter (max. 1 je Team): senkt Beschwerdechance und Kontroll-Durchfaller, dämpft Anfängerfehler und koordiniert das Team. Ohne Leiter leidet ab 3 Personen die Abstimmung.' },
  SKILLED: { icon: '🔧', label: 'Fachkraft', tip: 'Fachkraft/Senior: sichere Arbeit, kann Neulinge anleiten. Neulinge im Team mit Fachkraft oder Leiter lernen schneller und machen weniger pH-/Tuch-Fehler.' },
  HELPER: { icon: '🧽', label: 'Reinigungskraft', tip: 'Reinigungskraft/Neuling: lernt im Team mit Leiter oder Fachkraft schneller (XP +20 %) und macht weniger Fehler.' },
};
export const SYNC = { gainMin: 3, gainMax: 5, addKeep: 0.65, removeKeep: 0.8, leaderKeep: 0.85, noergelDrop: 2, maxHours: 0.06, maxFatigue: 0.08, maxQ: 2.5, maxCross: 0.15 };

export const syncOf = (c: Pick<FleetCrew, 'sync'> | undefined): number => Math.max(0, Math.min(100, Math.round(c?.sync ?? 0)));
const members = (s: Pick<GameData, 'employees'>, c: FleetCrew): Employee[] => c.memberIds.map((id) => s.employees.find((e) => e.id === id)).filter((e): e is Employee => !!e);
const isSkilled = (e: Employee) => e.role === 'SENIOR' || e.role === 'QUALITY' || e.shiftsWorked >= 60;

/** Teamleiter: gewählter `leaderId`, sonst ein Vorarbeiter (FOREMAN) in der Crew. */
export function leaderOf(s: Pick<GameData, 'employees'>, c: FleetCrew): Employee | undefined {
  const ms = members(s, c);
  return ms.find((e) => e.id === c.leaderId) ?? ms.find((e) => e.role === 'FOREMAN' || e.role === 'MANAGER');
}
export function rankOf(s: Pick<GameData, 'employees'>, c: FleetCrew, e: Employee): Rank {
  if (leaderOf(s, c)?.id === e.id) return 'LEADER';
  return isSkilled(e) ? 'SKILLED' : 'HELPER';
}
export interface Hierarchy { leader?: Employee; skilled: Employee[]; helpers: Employee[]; needsLeader: boolean }
export function hierarchy(s: Pick<GameData, 'employees'>, c: FleetCrew): Hierarchy {
  const leader = leaderOf(s, c); const rest = members(s, c).filter((e) => e.id !== leader?.id);
  return { leader, skilled: rest.filter(isSkilled), helpers: rest.filter((e) => !isSkilled(e)), needsLeader: c.memberIds.length >= 3 && !leader };
}

export type Chem = { good: boolean; text: string };
/** Charakter-Chemie der Crew: Einzelgänger/Nörgler/Mentor-Paare/Bindungen. Rein. */
export function chemistry(s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crew'>>, c: FleetCrew): { notes: Chem[]; growthMult: number; growthAdd: number; noergler: Employee[]; loners: Employee[]; pairs: number } {
  const ms = members(s, c); const big = ms.length >= 3; const hasLead = !!leaderOf(s, c);
  const loners = big ? ms.filter((e) => e.traits.includes('EINZELGAENGER')) : [];
  const noergler = ms.filter((e) => e.traits.includes('NOERGELER'));
  let pairs = 0; let bondAdd = 0;
  for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
    const a = ms[i], b = ms[j]; if (a.mentorId === b.id || b.mentorId === a.id) pairs++;
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`; if ((s.crew?.bonds?.[k] ?? 0) >= 40) bondAdd += 0.5;
  }
  const notes: Chem[] = [];
  if (loners.length) notes.push({ good: false, text: `${loners.map((e) => e.name).join(', ')}: Einzelgänger – im großen Team langsamere Abstimmung und sinkende Stimmung.` });
  if (noergler.length) notes.push({ good: false, text: `${noergler.map((e) => e.name).join(', ')}: Nörgler – drückt Stimmung und Eingespieltheit${hasLead ? ' (Teamleiter fängt 60 % auf)' : ''}.` });
  const ld = leaderOf(s, c); if (ld?.traits.includes('ORGANISATIONSTALENT') && ms.length >= 2) notes.push({ good: true, text: `${ld.name} (Organisationstalent): Wegezeit der Crew −15 %, Chemie −3 %.` });
  if (pairs) notes.push({ good: true, text: `${pairs} Anleitungs-Paar${pairs > 1 ? 'e' : ''}: Team wächst schneller zusammen.` });
  if (bondAdd) notes.push({ good: true, text: 'Gute Bindungen im Team beschleunigen die Eingespieltheit.' });
  return { notes, growthMult: loners.length ? 0.5 : 1, growthAdd: Math.min(2, pairs + bondAdd), noergler, loners, pairs };
}

const sigOf = (c: FleetCrew) => [...c.memberIds].sort().join('|');
/** Täglich in `nextDay`: Eingespieltheit wächst bei gemeinsamer Arbeit, fällt bei Umbesetzung; Nörgler/Einzelgänger wirken auf Stimmung. */
export function teamTick(s: GameData, log?: (t: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', x: string) => void): void {
  if (!Array.isArray(s.crews) || !s.crews.length) return;
  s.crews = s.crews.map((c0) => {
    const c: FleetCrew = { ...c0 }; const sig = sigOf(c); const lead = leaderOf(s, c)?.id ?? '';
    let sync = syncOf(c);
    if (c.sig !== undefined && c.sig !== sig) {
      const prev = new Set(c.sig ? c.sig.split('|') : []); const added = c.memberIds.filter((id) => !prev.has(id)).length;
      sync = Math.round(sync * (added > 0 ? SYNC.addKeep : SYNC.removeKeep));
      if (log && sync > 0) log('INFO', `🤝 ${c.name}: Neubesetzung – Eingespieltheit sinkt auf ${sync} %.`);
    } else if (c.lead !== undefined && c.lead !== lead && c.memberIds.length >= 2) sync = Math.round(sync * SYNC.leaderKeep);
    c.sig = sig; c.lead = lead;
    const ms = members(s, c).filter((e) => !absentOf(e, s.day));
    if (ms.length >= 2) {
      const working = s.contracts.some((k) => !!k.assignedEmployeeId && c.memberIds.includes(k.assignedEmployeeId)) || s.contracts.some((k) => k.crewId === c.id);
      const ch = chemistry(s, c); const hasLead = !!leaderOf(s, c);
      if (working) {
        const gain = (SYNC.gainMin + Math.floor(iso(`${c.id}|${s.day}|sync`) * (SYNC.gainMax - SYNC.gainMin + 1)) + ch.growthAdd) * ch.growthMult;
        sync += gain;
      }
      if (ch.noergler.length) {
        sync -= SYNC.noergelDrop * ch.noergler.length * (hasLead ? 0.4 : 1);
        for (const e of ms) if (!e.traits.includes('NOERGELER')) e.morale = Math.max(0, e.morale - 0.5 * (hasLead ? 0.4 : 1));
      }
      for (const e of ch.loners) e.morale = Math.max(0, e.morale - 0.4);
    }
    c.sync = Math.max(0, Math.min(100, Math.round(sync)));
    return c;
  });
}

export interface TeamFx { hours: number; q: number; cross: number; chem: number; fatigue: number; complaint: number; torch: number }
const NEUTRAL_T: TeamFx = { hours: 1, q: 0, cross: 1, chem: 1, fatigue: 1, complaint: 1, torch: 0 };
/** Wirkung der Crew-Zugehörigkeit auf einen Einsatz der Person `emp`. Neutral ohne Crew mit ≥ 2 Personen (Einzelgänger-Bonus allein). */
export function teamFx(s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crews' | 'crew'>>, emp: Employee): TeamFx {
  const c = Array.isArray(s.crews) ? crewOfEmployee({ crews: s.crews }, emp.id) : undefined;
  const lone = emp.traits.includes('EINZELGAENGER');
  if (!c || c.memberIds.length < 2) return lone ? { ...NEUTRAL_T, q: 1 } : NEUTRAL_T; // Einzelgänger: Bonus bei Solo-Arbeit
  const f: TeamFx = { ...NEUTRAL_T }; const k = syncOf(c) / 100; const h = hierarchy(s, c); const rank = rankOf(s, c, emp);
  f.hours = 1 - SYNC.maxHours * k; f.fatigue = 1 - SYNC.maxFatigue * k; f.q = SYNC.maxQ * k; f.cross = 1 - SYNC.maxCross * k;
  if (h.leader) {
    f.complaint = 0.9; f.torch = 4;
    if (rank !== 'LEADER') { f.q += 0.6; f.cross *= 0.95; }
    if (h.leader.role === 'FOREMAN' || h.leader.role === 'MANAGER') { f.hours *= 0.98; f.q += 0.8; } // v1.52: Vorarbeiter/Objektleiter führen das Team
    if (h.leader.traits.includes('ORGANISATIONSTALENT')) f.chem *= 0.97; // Wegezeit −15 % separat über `travelCut` (Touren)
  } else if (h.needsLeader) { f.hours *= 1.04; f.q -= 1.5; }
  if (rank === 'HELPER' && emp.shiftsWorked < 25 && (h.leader || h.skilled.length)) { f.q += 1; f.cross *= 0.9; } // Anfängerfehler gedämpft
  if (lone && c.memberIds.length >= 3) { f.fatigue *= 1.05; f.q -= 0.5; }
  if (emp.traits.includes('NOERGELER')) f.q -= 0.3;
  return f;
}
/** XP-Faktor für Neulinge im Team mit Leiter/Fachkraft. */
export function teamXpMult(s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crews' | 'setup'>>, emp: Employee): number {
  const meister = emp.shiftsWorked < 25 && emp.id !== 'founder' && s.setup && qualOf(s.setup) === 'MEISTER' ? 1.25 : 1; // v1.37: Meisterbetrieb – schnellere Einarbeitung
  return meister * teamXpMult0(s, emp);
}
function teamXpMult0(s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crews'>>, emp: Employee): number {
  const c = Array.isArray(s.crews) ? crewOfEmployee({ crews: s.crews }, emp.id) : undefined; if (!c || c.memberIds.length < 2) return 1;
  const h = hierarchy(s, c); const base = rankOf(s, c, emp) === 'HELPER' && (h.leader || h.skilled.length) ? 1.2 : 1;
  return base > 1 && (h.leader?.role === 'FOREMAN' || h.leader?.role === 'MANAGER') ? base * 1.15 : base; // v1.52: Vorarbeiter bringt Neulinge schneller voran
}

/** Zusammenfassung für UI: Kennzahlen der Crew. */
export interface TeamStats { size: number; sync: number; tempo: number; care: number; rki: boolean; height: boolean; exhaustion: number; hierarchy: Hierarchy; notes: Chem[]; hoursPct: number; qBonus: number }
export function teamStats(s: GameData, c: FleetCrew): TeamStats {
  const ms = members(s, c); const n = Math.max(1, ms.length); const avg = (f: (e: Employee) => number) => Math.round(ms.reduce((a, e) => a + f(e), 0) / n);
  const sync = syncOf(c); const h = hierarchy(s, c);
  return { size: ms.length, sync, tempo: avg((e) => e.stats.tempo), care: avg((e) => e.stats.sorgfalt), rki: ms.some((e) => e.certificates.includes('RKI')), height: ms.some((e) => e.certificates.includes('HOEHENARBEIT')),
    exhaustion: avg((e) => e.exhaustion), hierarchy: h, notes: chemistry(s, c).notes, hoursPct: Math.round(SYNC.maxHours * sync / 100 * 1000) / 10, qBonus: Math.round(SYNC.maxQ * sync) / 100 };
}
export { MAX_CREW_SIZE };
export const crewTeams = (s: Pick<GameData, 'crews'>): FleetCrew[] => crewList(s);

/** v1.33: Organisationstalent als Teamleiter plant die Wege der Crew besser: Fahrzeit der Mitglieder −15 % (Touren, Fahrtlohn, Kraftstoff, Prognose). */
export const TRAVEL_CUT = 0.85;
export function travelCut(s: Partial<Pick<GameData, 'employees' | 'crews'>>, empId: string): number {
  if (!s.employees || !Array.isArray(s.crews)) return 1;
  const c = crewOfEmployee({ crews: s.crews }, empId); if (!c || c.memberIds.length < 2) return 1;
  return leaderOf({ employees: s.employees }, c)?.traits.includes('ORGANISATIONSTALENT') ? TRAVEL_CUT : 1;
}
