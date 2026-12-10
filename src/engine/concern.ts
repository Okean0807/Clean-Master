/**
 * v1.21 Karrierestufe 5 „Konzern · Vorstand“ (Objektleiter-Laufbahn nach dem Regionalleiter-Endspiel).
 * Neue Mechanik: Niederlassungen übernommener Firmen integrieren (BRANCH), Vorstands-Kennzahlen gegen Betriebsrat/Gewerkschaft
 * abwägen (BOARD, `board`-Zufriedenheit vs. Betriebsfrieden), Schlüssel-Fachkräfte (RPG-Spezialisierung) vor Abwerbung halten (POACH).
 * Reine Hilfsfunktionen; Zustand in `BossState.board/branches/kept` (optional).
 */
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { specsOf } from './skills';
import { releaseWork } from './world';
import { chance, clamp, pick, uid, type Rng } from './rng';

export const CONCERN = { profitMin: 1500, board: 70, peace: 55, specs: 3, branches: 2, cashMin: 4000, boardStart: 60 };
export type ConcernKind = 'BRANCH' | 'BOARD' | 'POACH';
export const CONCERN_KINDS: ConcernKind[] = ['BRANCH', 'BOARD', 'POACH'];

const crewOf = (s: GameData): Employee[] => s.employees.filter((e) => e.employmentType !== 'INHABER');
/** Schlüssel-Fachkräfte: Teammitglieder mit mindestens einer Spezialisierung (Stufe ≥ 3). */
export const keySpecialists = (s: GameData): Employee[] => crewOf(s).filter((e) => specsOf(e).length > 0);
/** Betriebsfrieden 0–100: Ø Moral der Crew (60 %) + Betriebsklima (40 %). */
export const peaceOf = (s: GameData): number => { const c = crewOf(s); const m = c.length ? c.reduce((a, e) => a + e.morale, 0) / c.length : 50; return Math.round(m * 0.6 + (s.teamClimate ?? 50) * 0.4); };
export const lastProfit = (s: GameData): number => s.history?.[s.history.length - 1]?.profit ?? 0;

/** Zeilen für die Siegbedingungen von Stufe 5 (Vorstands-Kennzahlen). */
export function concernRows(s: GameData): { label: string; have: number; need: number; done: boolean; flag?: boolean }[] {
  const b = s.boss; const prof = lastProfit(s); const spec = keySpecialists(s).length; const peace = peaceOf(s);
  return [
    { label: 'Vorstands-Zufriedenheit (%)', have: Math.round(b?.board ?? CONCERN.boardStart), need: CONCERN.board, done: (b?.board ?? CONCERN.boardStart) >= CONCERN.board },
    { label: 'Betriebsfrieden (%)', have: peace, need: CONCERN.peace, done: peace >= CONCERN.peace },
    { label: 'Monatsergebnis ≥ 1.500 €', have: Math.round(prof), need: CONCERN.profitMin, done: prof >= CONCERN.profitMin },
    { label: 'Niederlassungen integriert', have: b?.branches ?? 0, need: CONCERN.branches, done: (b?.branches ?? 0) >= CONCERN.branches },
    { label: 'Schlüssel-Fachkräfte (Spezialisierung)', have: spec, need: CONCERN.specs, done: spec >= CONCERN.specs },
  ];
}
/** Wöchentliche KPI-Beiträge (Vorstands-Zufriedenheit aus Ergebnis, Budget und Betriebsfrieden). */
export function concernWeekly(s: GameData, push: (d: number, label: string) => void): void {
  const b = s.boss!; b.board = b.board ?? CONCERN.boardStart;
  const prof = lastProfit(s); const peace = peaceOf(s);
  const d = (prof >= CONCERN.profitMin ? 3 : prof > 0 ? 1 : -3) + (peace < 40 ? -2 : peace >= 65 ? 1 : 0) + ((s.areaSpent ?? 0) > (b.budget || 1e9) * 2 ? -1 : 0);
  b.board = clamp(b.board + d, 0, 100);
  push(prof >= CONCERN.profitMin ? 1 : prof > 0 ? 0 : -1, `Vorstand: Ergebnis ${Math.round(prof)} €, Zufriedenheit ${Math.round(b.board)} %`);
}
/** Neues Konzern-Ereignis (Level 5). Gibt false zurück, wenn keine passende Lage besteht. */
export function concernEvent(s: GameData, r: Rng, kind: ConcernKind, log: (t: 'INFO', x: string) => void): boolean {
  const b = s.boss!; const base = { id: uid('ev', r), kind: 'BOSS' as const, bossEvent: kind, createdDay: s.day, expiresDay: s.day + 5 };
  const names = (s.setup?.districts ?? []).map((d) => d.name); const dist = names.length ? pick(r, names) : 'Nachbarbezirk';
  if (kind === 'BRANCH') {
    s.events.push({ ...base, title: `Niederlassung integrieren: ${dist}`, text: `${b.bossName}: „Der Konzern hat eine Niederlassung in ${dist} übernommen. Du sollst sie in deine Region eingliedern – Kunden, Team, Systeme.“`, options: [
      { id: 'FULL', label: 'Vollständig integrieren (400 €)', hint: 'Vertrauen +3, Vorstand +4, 2 neue Aufträge, Team +8 Erschöpfung' },
      { id: 'SLOW', label: 'Schrittweise (150 €)', hint: '50 % Erfolg: gleiche Wirkung, sonst nur Vertrauen +1' },
      { id: 'LATER', label: 'Später', hint: 'Vertrauen −3, Vorstand −3' }] });
  } else if (kind === 'BOARD') {
    s.events.push({ ...base, title: 'Vorstand gegen Betriebsrat', text: `Der Vorstand verlangt −6 % Personalkosten. Betriebsrat und Gewerkschaft fordern dagegen eine Tarifanhebung. ${b.bossName} erwartet deine Linie.`, options: [
      { id: 'CUT', label: 'Kosten senken (Vorstand zufrieden)', hint: 'Vorstand +10, Vertrauen +2, Team: Moral −8, Treue −4, Klima −5' },
      { id: 'TARIF', label: 'Tarifanhebung zusagen (300 €)', hint: 'Vorstand −6, Vertrauen −1, Team: Moral +6, Treue +4, Klima +4' },
      { id: 'MIX', label: 'Kompromiss (150 €)', hint: 'Vorstand +3, Vertrauen +1, Team: Moral +2' }] });
  } else {
    const keys = keySpecialists(s); if (!keys.length) return false; const e = pick(r, keys);
    s.events.push({ ...base, employeeId: e.id, title: `Abwerbung: ${e.name}`, text: `Ein Wettbewerber wirbt ${e.name} (Spezialisierung) ab. Gehst du auf ein Gegenangebot ein?`, options: [
      { id: 'COUNTER', label: 'Gegenangebot (400 € Prämie)', hint: 'Treue +12, bleibt sicher' },
      { id: 'TALK', label: 'Gespräch führen', hint: '55 % bleibt (Treue +4), sonst Kündigung' },
      { id: 'LET', label: 'Ziehen lassen', hint: 'Fachkraft geht, Vertrauen −3, Klima −3' }] });
  }
  log('INFO', `🏢 ${b.bossName}: neue Konzern-Entscheidung (Ereignisse-Tab).`); return true;
}
/** Auflösung (mutiert `s`); Teilbeschreibungen in `parts`. */
export function resolveConcernEvent(s: GameData, kind: ConcernKind, opt: string, emp: Employee | undefined, r: Rng, parts: string[], cash: (d: number) => void, expired: boolean): void {
  const b = s.boss; if (!b) return; b.board = b.board ?? CONCERN.boardStart;
  const board = (d: number) => { b.board = clamp(b.board! + d, 0, 100); parts.push(`Vorstand ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const trust = (d: number) => { b.trust = clamp(b.trust + d, 0, 100); parts.push(`Vertrauen ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const crew = crewOf(s); const team = (m: number, l: number) => { for (const e of crew) { e.morale = clamp(e.morale + m, 0, 100); e.loyalty = clamp(e.loyalty + l, 0, 100); } parts.push(`Team Moral ${m >= 0 ? '+' : '−'}${Math.abs(m)}`); };
  const climate = (d: number) => { s.teamClimate = clamp(s.teamClimate + d, 0, 100); };
  if (kind === 'BRANCH') {
    const o = expired ? 'LATER' : opt;
    if (o === 'LATER') { trust(-3); board(-3); return; }
    cash(o === 'FULL' ? -400 : -150);
    if (o === 'SLOW' && !chance(r, 0.5)) { trust(1); parts.push('Integration schleppt'); return; }
    b.branches = (b.branches ?? 0) + 1; trust(3); board(4); for (const e of crew) e.exhaustion = clamp(e.exhaustion + 8, 0, 100);
    const n = releaseWork(s, r, b.company, 2, 0); parts.push(`Niederlassung integriert (${b.branches}), ${n} neue Aufträge`);
  } else if (kind === 'BOARD') {
    const o = expired ? 'NONE' : opt;
    if (o === 'CUT') { board(10); trust(2); team(-8, -4); climate(-5); }
    else if (o === 'TARIF') { cash(-300); board(-6); trust(-1); team(6, 4); climate(4); }
    else if (o === 'MIX') { cash(-150); board(3); trust(1); team(2, 0); }
    else { board(-8); team(-4, -2); parts.push('keine Entscheidung'); }
  } else {
    const o = expired ? 'LET' : opt; const who = emp && s.employees.some((e) => e.id === emp.id) ? emp : undefined; if (!who) return;
    const leave = () => { s.employees = s.employees.filter((e) => e.id !== who.id); for (const c of s.contracts) if (c.assignedEmployeeId === who.id) c.assignedEmployeeId = ''; climate(-3); trust(-3); parts.push(`${who.name} wechselt zum Wettbewerber`); };
    if (o === 'COUNTER') { cash(-400); who.loyalty = clamp(who.loyalty + 12, 0, 100); b.kept = (b.kept ?? 0) + 1; parts.push(`${who.name} bleibt`); }
    else if (o === 'TALK') { if (chance(r, 0.55)) { who.loyalty = clamp(who.loyalty + 4, 0, 100); b.kept = (b.kept ?? 0) + 1; parts.push(`${who.name} bleibt`); } else leave(); }
    else leave();
  }
}
