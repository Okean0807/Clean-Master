/**
 * v1.8 Betriebsrat (BetrVG): Ab 5 ständig beschäftigten Wahlberechtigten (§1), davon mind. 3 wählbar (§8: ≥ 18 Jahre, 6 Monate Betriebszugehörigkeit –
 * im Spiel als Schichten abgebildet) entsteht die Initiative. Der Spieler entscheidet (unterstützen · neutral · behindern → §119 BetrVG, Straftat),
 * es folgt eine Wahl nach 14 Tagen. Aktiver Rat: Kosten (§37 Freistellung, §40 Sachkosten), mehr Stabilität (Loyalität, weniger Kündigungen,
 * geringeres Streikrisiko), Mitbestimmung bei Überstunden/Dienstplan (§87) und Kündigungen (§102/§15 KSchG). Alles über Nachrichten (UNION-Kanal).
 */
import type { GameData } from '../types/state';
import { book } from './ledger';
import { postMessage, channelOpen, type Message, type MsgAction } from './commsCore';
import { stageOf } from './stage';
import { chance, clamp, type Rng } from './rng';
import { hashStr } from './people';

export interface WorksState {
  status: 'KEINER' | 'INITIATIVE' | 'WAHL' | 'AKTIV'; electionDay: number | null; members: string[]; startedDay: number | null;
  lastCheck: number; lastDemand: number; lastOvertime: number; obstructed: number; supported: boolean; spent: number; history: { day: number; text: string }[];
}
export const initialWorks = (): WorksState => ({ status: 'KEINER', electionDay: null, members: [], startedDay: null, lastCheck: 0, lastDemand: 0, lastOvertime: -99, obstructed: 0, supported: false, spent: 0, history: [] });
export const WORKS = { voterMin: 5, eligibleMin: 3, minVoterShifts: 6, minTenureShifts: 36, minAge: 18, electionDays: 14, electionCost: 250, sachkosten: 40, hoursPerMember: 6, fine: 1200, quitFactor: 0.5, strikeBonus: -12, loyaltyDrift: 0.15, firingFactor: 40 } as const;
const worksOf = (s: Pick<GameData, 'works'>): WorksState => s.works ?? initialWorks();
const crewOf = (s: Pick<GameData, 'employees'>) => s.employees.filter((e) => e.employmentType !== 'INHABER');

export interface Eligibility { voters: number; eligible: number; ok: boolean; reasons: string[] }
/** Gesetzliche Schwellen: ≥ 5 Wahlberechtigte (inkl. Büropersonal), davon ≥ 3 wählbar. */
export function eligibility(s: Pick<GameData, 'employees' | 'officeStaff'>): Eligibility {
  const crew = crewOf(s);
  const voters = crew.filter((e) => e.age >= WORKS.minAge && e.shiftsWorked >= WORKS.minVoterShifts).length + (s.officeStaff?.length ?? 0);
  const eligible = crew.filter((e) => e.age >= WORKS.minAge && e.shiftsWorked >= WORKS.minTenureShifts).length;
  const reasons: string[] = [];
  if (voters < WORKS.voterMin) reasons.push(`${voters}/${WORKS.voterMin} Wahlberechtigte (§1 BetrVG)`);
  if (eligible < WORKS.eligibleMin) reasons.push(`${eligible}/${WORKS.eligibleMin} Wählbare (§8: ≥ 18 J. und lange genug im Betrieb)`);
  return { voters, eligible, ok: !reasons.length, reasons };
}
export const worksActive = (s: Pick<GameData, 'works' | 'employees'>) => worksOf(s).status === 'AKTIV' && validMembers(s).length > 0;
export const validMembers = (s: Pick<GameData, 'works' | 'employees'>) => worksOf(s).members.filter((id) => s.employees.some((e) => e.id === id));
export const worksMonthlyCost = (s: Pick<GameData, 'works' | 'employees'>): number => {
  if (worksOf(s).status !== 'AKTIV') return 0;
  const m = validMembers(s).map((id) => s.employees.find((e) => e.id === id)!);
  return Math.round(m.reduce((a, e) => a + WORKS.hoursPerMember * 4.3 * e.hourlyGross * 1.21, 0) + WORKS.sachkosten);
};
/** Kündigung: Betriebsratsmitglieder sind geschützt (§15 KSchG); sonst Anhörung (§102) mit Abfindung. */
export function worksOnFire(s: Pick<GameData, 'works' | 'employees'>, empId: string): { error?: string; cost: number; note: string } {
  const e = s.employees.find((x) => x.id === empId);
  if (!e || worksOf(s).status !== 'AKTIV') return { cost: 0, note: '' };
  if (validMembers(s).includes(empId)) return { error: 'Betriebsratsmitglieder haben besonderen Kündigungsschutz (§15 KSchG).', cost: 0, note: '' };
  const cost = Math.round(e.hourlyGross * WORKS.firingFactor);
  return { cost, note: `Anhörung des Betriebsrats (§102 BetrVG): Abfindung ${cost} €.` };
}

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const A = (id: string, label: string, hint: string, tone: MsgAction['tone']): MsgAction => ({ id, label, hint, tone });
const note = (s: GameData, text: string) => { const w = worksOf(s); w.history = [{ day: s.day, text }, ...w.history].slice(0, 12); };
const pay = (s: GameData, amount: number, label: string) => { s.cash -= amount; worksOf(s).spent += amount; book(s, 'WORKS', -amount, label); };

export function worksTick(s: GameData, r: Rng, log: Log) {
  const w = s.works = worksOf(s);
  if (w.status === 'WAHL' && w.electionDay !== null && s.day >= w.electionDay) return holdElection(s, r, log);
  if (w.status === 'AKTIV') {
    w.members = validMembers(s);
    if (!w.members.length) { w.status = 'WAHL'; w.electionDay = s.day + WORKS.electionDays; note(s, 'Nachwahl nötig (Mitglied ausgeschieden).'); log('INFO', '🗳 Betriebsrat: Nachwahl in 14 Tagen (kein Mitglied mehr im Betrieb).'); return; }
    for (const e of crewOf(s)) e.loyalty = clamp(e.loyalty + WORKS.loyaltyDrift, 0, 100);
    if (!channelOpen(s, 'UNION') || stageOf(s.day, s.guidance ?? 'AUTO') < 3) return;
    const has = (k: Message['kind']) => s.comms.inbox.some((m) => m.kind === k);
    const chair = s.employees.find((e) => e.id === w.members[0])!;
    if (s.day % 7 === 3 && s.day - w.lastOvertime >= 14 && !has('BR_OVERTIME') && crewOf(s).some((e) => e.exhaustion >= 85)) {
      const m = postMessage(s, r, { channel: 'UNION', kind: 'BR_OVERTIME', icon: '🗳', from: `Betriebsrat (${chair.name})`, title: 'Überstunden: Zustimmung nötig (§87 BetrVG)', text: 'Mehrere Beschäftigte sind seit Tagen am Limit. Der Betriebsrat verlangt, dass du die Mehrarbeit regelst.', actions: [A('allow', 'Zuschlag zahlen', '−90 €, Team −2 Moral', 'neutral'), A('rest', 'Erholung gewähren', 'Erschöpfung −12, Moral +2', 'good')], expiresDay: s.day + 3, go: 'staff' });
      if (m) w.lastOvertime = s.day;
    } else if (s.day - w.lastDemand >= 30 && !has('BR_DEMAND')) {
      const m = postMessage(s, r, { channel: 'UNION', kind: 'BR_DEMAND', icon: '🗳', from: `Betriebsrat (${chair.name})`, title: 'Forderung des Betriebsrats', text: 'Der Betriebsrat wünscht einen Pausenraum-Zuschuss und verlässlichere Dienstpläne.', actions: [A('grant', 'Zustimmen', '−300 €, Moral +8, Treue +6', 'good'), A('bargain', 'Kompromiss', '−120 €, Moral +3, Treue +2', 'neutral'), A('refuse', 'Ablehnen', 'Moral −4, Gewerkschaft ärgert sich', 'bad')], expiresDay: s.day + 6, go: 'firm' });
      if (m) w.lastDemand = s.day;
    }
    return;
  }
  if (w.status !== 'KEINER' || s.day < 20 || stageOf(s.day, s.guidance ?? 'AUTO') < 3 || s.day - w.lastCheck < 10) return;
  w.lastCheck = s.day;
  const el = eligibility(s); if (!el.ok || !channelOpen(s, 'UNION')) return;
  const p = 0.3 + (50 - (s.teamClimate ?? 50)) / 250 + ((s.union?.relation ?? 50) - 50) / 300;
  if (!chance(r, clamp(p, 0.12, 0.6))) return;
  const m = postMessage(s, r, { channel: 'UNION', kind: 'BR_INIT', icon: '🗳', from: 'Beschäftigte & Gewerkschaft', title: 'Initiative: Betriebsrat gründen', text: `${el.voters} Beschäftigte sind wahlberechtigt. Sie möchten einen Betriebsrat wählen (BetrVG). Die Wahlkosten trägt der Betrieb (${WORKS.electionCost} €).`,
    actions: [A('support', 'Unterstützen', `−${WORKS.electionCost} €, Gewerkschaft +8, Moral +4`, 'good'), A('neutral', 'Neutral bleiben', `−${WORKS.electionCost} €, Wahl läuft`, 'neutral'), A('obstruct', 'Behindern', '⚠ Straftat (§119): hohes Risiko, Strafe & Streikrisiko', 'bad')], expiresDay: s.day + 5, go: 'firm' });
  if (m) w.status = 'INITIATIVE';
}

function holdElection(s: GameData, r: Rng, log: Log) {
  const w = worksOf(s); const pool = crewOf(s).filter((e) => e.age >= WORKS.minAge && e.shiftsWorked >= WORKS.minTenureShifts);
  if (!pool.length) { w.status = 'KEINER'; w.electionDay = null; note(s, 'Wahl abgesagt: keine wählbaren Beschäftigten.'); log('INFO', '🗳 Betriebsratswahl entfällt: keine wählbaren Beschäftigten.'); return; }
  const score = (e: typeof pool[number]) => e.loyalty * 0.4 + e.morale * 0.3 + (e.traits.includes('NOERGELER') || e.traits.includes('QUATSCHTASSE') ? 18 : 0) + (e.traits.includes('KUNDENLIEBLING') ? 10 : 0) + (hashStr(e.id + s.day) % 20) + r() * 8;
  const n = crewOf(s).length > 20 ? 3 : 1; const members = [...pool].sort((a, b) => score(b) - score(a)).slice(0, n);
  w.members = members.map((e) => e.id); w.status = 'AKTIV'; w.startedDay = s.day; w.electionDay = null; w.lastDemand = s.day; w.lastOvertime = s.day;
  s.teamClimate = clamp((s.teamClimate ?? 50) + 4, 0, 100); if (s.union) s.union.relation = clamp(s.union.relation + 4, 0, 100);
  note(s, `Betriebsrat gewählt: ${members.map((e) => e.name).join(', ')}.`);
  log('SUCCESS', `🗳 Betriebsrat gewählt: ${members.map((e) => e.name).join(', ')}. Kosten ca. ${worksMonthlyCost(s)} €/Monat, dafür stabileres Team.`);
}

export function resolveWorks(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  const w = s.works = worksOf(s); const crew = crewOf(s);
  switch (m.kind) {
    case 'BR_INIT': {
      if (!eligibility(s).ok) { w.status = 'KEINER'; return { ok: true, message: 'Die Initiative ist eingeschlafen (zu wenige Beschäftigte).' }; }
      if (action === 'obstruct') {
        w.obstructed += 1;
        if (chance(r, 0.55)) {
          pay(s, WORKS.fine, 'Strafe: Behinderung der Betriebsratswahl (§119 BetrVG)'); s.reputation = clamp(s.reputation - 2, 0, 100);
          if (s.union) { s.union.pressure = clamp(s.union.pressure + 25, 0, 100); s.union.relation = clamp(s.union.relation - 15, 0, 100); }
          for (const e of crew) e.morale = clamp(e.morale - 8, 0, 100);
          w.status = 'WAHL'; w.electionDay = s.day + WORKS.electionDays; note(s, 'Behinderung aufgeflogen – Strafe, Wahl wird erzwungen.');
          return { ok: true, message: `Behinderung aufgeflogen: Strafe ${WORKS.fine} €, Ruf −2, Streikrisiko ↑. Die Wahl findet trotzdem statt.` };
        }
        w.status = 'KEINER'; w.lastCheck = s.day + 30; for (const e of crew) e.morale = clamp(e.morale - 3, 0, 100);
        note(s, 'Initiative gebremst (Behinderung blieb unentdeckt).');
        return { ok: true, message: 'Die Initiative verläuft im Sande – diesmal ohne Folgen. Die Stimmung leidet.' };
      }
      pay(s, WORKS.electionCost, 'Wahlkosten Betriebsrat (§20 BetrVG)'); w.status = 'WAHL'; w.electionDay = s.day + WORKS.electionDays; w.supported = action === 'support';
      if (action === 'support') { if (s.union) s.union.relation = clamp(s.union.relation + 8, 0, 100); for (const e of crew) e.morale = clamp(e.morale + 4, 0, 100); }
      note(s, `Wahl angesetzt für Tag ${w.electionDay + 1}.`);
      return { ok: true, message: `Wahl am Tag ${w.electionDay + 1} (Wahlkosten ${WORKS.electionCost} €).` };
    }
    case 'BR_OVERTIME': {
      if (action === 'allow') { pay(s, 90, 'Überstunden-Zuschlag (Betriebsrat)'); for (const e of crew) e.morale = clamp(e.morale - 2, 0, 100); return { ok: true, message: 'Mehrarbeit gegen Zuschlag genehmigt (−90 €, Moral −2).' }; }
      for (const e of crew) { e.exhaustion = clamp(e.exhaustion - 12, 0, 100); e.morale = clamp(e.morale + 2, 0, 100); } return { ok: true, message: 'Erholung gewährt: Erschöpfung −12, Moral +2.' };
    }
    case 'BR_DEMAND': {
      if (action === 'grant') { pay(s, 300, 'Betriebsvereinbarung (Pausenraum/Dienstplan)'); for (const e of crew) { e.morale = clamp(e.morale + 8, 0, 100); e.loyalty = clamp(e.loyalty + 6, 0, 100); } s.teamClimate = clamp(s.teamClimate + 4, 0, 100); return { ok: true, message: 'Betriebsvereinbarung: −300 €, Moral +8, Treue +6.' }; }
      if (action === 'bargain') { pay(s, 120, 'Betriebsvereinbarung (Kompromiss)'); for (const e of crew) { e.morale = clamp(e.morale + 3, 0, 100); e.loyalty = clamp(e.loyalty + 2, 0, 100); } return { ok: true, message: 'Kompromiss: −120 €, Moral +3, Treue +2.' }; }
      for (const e of crew) e.morale = clamp(e.morale - 4, 0, 100); if (s.union) { s.union.relation = clamp(s.union.relation - 6, 0, 100); s.union.pressure = clamp(s.union.pressure + 8, 0, 100); }
      return { ok: true, message: 'Abgelehnt: Moral −4, Gewerkschaft verärgert.' };
    }
  }
  return { ok: false, message: 'Unbekannte Nachricht.' };
}
export const worksDefault = (k: Message['kind']) => ({ BR_INIT: 'neutral', BR_OVERTIME: 'rest', BR_DEMAND: 'refuse' } as Partial<Record<Message['kind'], string>>)[k] ?? null;
export const worksAuto = (k: Message['kind']) => ({ BR_INIT: 'neutral', BR_OVERTIME: 'rest', BR_DEMAND: 'bargain' } as Partial<Record<Message['kind'], string>>)[k] ?? null;
