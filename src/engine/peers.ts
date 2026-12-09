/**
 * v1.26 Objektleiter: Beziehungen zu benachbarten Bereichsleitern. Hilfsbereitschaft (Personal leihen, Aushilfe anfragen)
 * baut Vertrauen auf, Neid und Konkurrenz um die Zentralen-Gunst belasten es. Deterministisch (Hash), Folgen über Ereignisse (Kind BOSS).
 */
import type { GameData } from '../types/state';
import { iso } from './dynamics';
import { absentOf } from './absence';
import type { PendingEvent } from './events';

export interface Peer { id: string; name: string; area: string; rel: number; asked: number; helped: number }
export const PEER_KINDS: string[] = ['PEER_HELP', 'PEER_ENVY'];
export const PEER = { every: 9, p: 0.2, aidCool: 14, aidMinRel: 10, rivalAt: -25, allyAt: 40, maxOpen: 5 };
const POOL: [string, string][] = [['Marek Brandt', 'Nordring'], ['Selin Aydin', 'Hafenviertel'], ['Tobias Kunze', 'Altstadt'], ['Lena Vogt', 'Gewerbepark'], ['Ingo Falk', 'Südstadt'], ['Nadine Roth', 'Messeviertel']];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
export const peerStance = (rel: number): 'VERBUENDET' | 'RIVALE' | 'NEUTRAL' => (rel >= PEER.allyAt ? 'VERBUENDET' : rel <= PEER.rivalAt ? 'RIVALE' : 'NEUTRAL');
export function ensurePeers(s: GameData): Peer[] {
  const b = s.boss; if (!b) return [];
  if (!b.peers?.length) {
    const seed = b.companyId ?? b.company; const idx = POOL.map((_, i) => i).sort((a, c) => iso(`${seed}:peer:${a}`) - iso(`${seed}:peer:${c}`)).slice(0, 2);
    b.peers = idx.map((i) => ({ id: `peer${i}`, name: POOL[i][0], area: POOL[i][1], rel: 8 + Math.round(iso(`${seed}:rel:${i}`) * 12), asked: 0, helped: 0 }));
  }
  return b.peers;
}
export const peersAvgRel = (s: Pick<GameData, 'boss'>): number => { const p = s.boss?.peers ?? []; return p.length ? p.reduce((a, x) => a + x.rel, 0) / p.length : 0; };
/** KPI-Beitrag der Wochenprüfung: Verhältnis zu den Nachbar-Leitern (Zentrale sieht Zusammenarbeit). */
export const peersKpi = (s: GameData): { delta: number; label: string } => { const a = peersAvgRel(s); return a >= PEER.allyAt ? { delta: 1, label: 'Gute Zusammenarbeit mit den Nachbar-Leitern' } : a <= PEER.rivalAt ? { delta: -1.5, label: 'Spannungen mit den Nachbar-Leitern' } : { delta: 0, label: '' }; };
/** Wöchentlich: gute Zahlen wecken Neid, schwache wecken Mitgefühl. */
export function peersWeekly(s: GameData): void {
  const b = s.boss; if (!b) return;
  for (const p of ensurePeers(s)) p.rel = clamp(Math.round((p.rel + (b.trust >= 75 ? -1.5 : b.trust < 40 ? 1 : 0) + (p.rel > 50 ? -1 : p.rel < -40 ? 1 : 0)) * 10) / 10, -100, 100);
}
const crewOf = (s: GameData) => s.employees.filter((e) => e.employmentType !== 'INHABER');
/** Täglich: Hilfsgesuche und Eifersucht der Nachbarn. */
export function peerEventTick(s: GameData, log: Log): void {
  const b = s.boss; if (!b || s.events.length >= PEER.maxOpen) return;
  if (s.day - (b.lastPeer ?? -99) < PEER.every || iso(`peer:${s.day}`) >= PEER.p) return;
  const peers = ensurePeers(s); const p = peers[Math.floor(iso(`peer:${s.day}:who`) * peers.length)]; if (!p) return;
  const envy = b.trust >= 65 && p.rel < 20 && iso(`peer:${s.day}:k`) < 0.55; b.lastPeer = s.day;
  const base = { id: `pe_${s.day}`, kind: 'BOSS' as const, createdDay: s.day, expiresDay: s.day + 4, peerId: p.id };
  if (envy) s.events.push({ ...base, bossEvent: 'PEER_ENVY', title: `Stichelei von ${p.name}`, text: `${p.name} (Bereich ${p.area}) erzählt in der Zentrale, dein Erfolg sei „nur Glück“ und dein Bereich bekomme die besten Objekte.`, options: [{ id: 'CONFRONT', label: 'Offen ansprechen', hint: `Vertrauen ± (50:50), Verhältnis zu ${p.name} −5` }, { id: 'SHARE', label: 'Erfolg gemeinsam verbuchen', hint: `Verhältnis +12, Vertrauen −1` }, { id: 'IGNORE', label: 'Nicht reagieren', hint: 'Verhältnis −3' }] });
  else { const c = crewOf(s).filter((e) => !absentOf(e, s.day)); if (!c.length) return; s.events.push({ ...base, bossEvent: 'PEER_HELP', title: `Hilfegesuch von ${p.name}`, text: `${p.name} (Bereich ${p.area}) hat Ausfälle und bittet dich um Unterstützung für ein paar Tage.`, options: [{ id: 'LEND', label: 'Eine Kraft 3 Tage ausleihen', hint: `Vertrauen +2, Verhältnis +15 (Gegenleistung möglich) – die Kraft fehlt dir 3 Tage`, }, { id: 'TIPS', label: 'Nur Tipps & Material-Liste teilen', hint: 'Kostenlos, Verhältnis +5' }, { id: 'DECLINE', label: 'Absagen', hint: 'Verhältnis −8' }] }); }
  log('INFO', `🧑‍💼 ${p.name}: neue Nachricht (Ereignisse-Tab).`);
}
export function resolvePeerEvent(s: GameData, ev: PendingEvent, opt: string, expired: boolean, h: { cash: (d: number) => void; parts: string[] }): void {
  const b = s.boss; if (!b) return; const p = ensurePeers(s).find((x) => x.id === ev.peerId); const o = expired ? (ev.bossEvent === 'PEER_HELP' ? 'DECLINE' : 'IGNORE') : opt;
  const rel = (d: number) => { if (p) p.rel = clamp(p.rel + d, -100, 100); h.parts.push(`Verhältnis ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const trust = (d: number) => { b.trust = clamp(b.trust + d, 0, 100); h.parts.push(`Vertrauen ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  if (ev.bossEvent === 'PEER_HELP') {
    if (o === 'LEND') { const e = crewOf(s).filter((x) => !absentOf(x, s.day)).sort((a, c) => a.exhaustion - c.exhaustion)[0]; if (e) { e.leaveFrom = s.day; e.leaveUntil = s.day + 2; h.parts.push(`${e.name} hilft 3 Tage im Nachbarbereich`); } rel(15); trust(2); if (p) p.helped += 1; }
    else if (o === 'TIPS') rel(5); else rel(-8);
  } else if (o === 'CONFRONT') { rel(-5); trust(iso(`${ev.id}:c`) < 0.5 ? 2 : -2); }
  else if (o === 'SHARE') { rel(12); trust(-1); } else rel(-3);
}
/** Aktion: Nachbarn um Aushilfe bitten (entlastet das Team, kostet Verhältnis). */
export function askPeerAid(s: GameData, peerId: string): { ok: boolean; message: string } {
  const b = s.boss; if (!b) return { ok: false, message: 'Nur im Objektleiter-Modus.' }; const p = ensurePeers(s).find((x) => x.id === peerId); if (!p) return { ok: false, message: 'Unbekannte/r Kolleg/in.' };
  if (s.day - (b.aidDay ?? -99) < PEER.aidCool) return { ok: false, message: `Du hast erst kürzlich um Hilfe gebeten – in ${PEER.aidCool - (s.day - (b.aidDay ?? -99))} Tagen wieder.` };
  const crew = crewOf(s); if (!crew.some((e) => e.exhaustion >= 55) && crew.length >= 2) return { ok: false, message: 'Dein Team ist nicht überlastet – die Gefälligkeit wäre verschenkt.' };
  if (p.rel <= PEER.rivalAt) { p.rel = clamp(p.rel - 2, -100, 100); return { ok: false, message: `${p.name} lehnt ab – ihr seid Rivalen. Erst das Verhältnis verbessern.` }; }
  if (p.rel < PEER.aidMinRel) return { ok: false, message: `${p.name} kennt dich noch zu wenig (Verhältnis ${Math.round(p.rel)}, nötig ${PEER.aidMinRel}). Hilf erst selbst aus.` };
  for (const e of crew) { e.exhaustion = clamp(e.exhaustion - 20, 0, 100); e.morale = clamp(e.morale + 3, 0, 100); }
  p.rel = clamp(p.rel - 8, -100, 100); p.asked += 1; b.aidDay = s.day;
  return { ok: true, message: `${p.name} schickt eine Aushilfe: Erschöpfung −20, Moral +3 für alle. Verhältnis −8 (du schuldest einen Gefallen).` };
}
