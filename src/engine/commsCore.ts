/**
 * v1.7 Kommunikation – Kern: Nachrichtentypen, Eingang (`GameData.comms`), Stufen-Filter.
 * Nachrichten sind entweder Hinweise (ohne Aktionen) oder Anfragen mit Ein-Klick-Aktionen und Frist.
 * Alles rein bzw. auf einer Kopie des Zustands; keine Abhängigkeit zur Simulation.
 */
import type { GameData } from '../types/state';
import type { TabId } from '../store/useUiStore';
import { stageOf } from './stage';
import { uid, type Rng } from './rng';

export type Channel = 'TEAM' | 'B2B' | 'MARKT' | 'UNION';
export type MsgKind =
  | 'CHAT' | 'PAIR_GOOD' | 'PAIR_CONFLICT' | 'TRAIN_REQ' | 'SWAP_REQ' | 'EMP_POACH'
  | 'SUB_REQ' | 'JOINT_BUY' | 'MACHINE_RENT' | 'PEER' | 'NEWS'
  | 'TARIFF' | 'OVERTIME' | 'DOCS' | 'STRIKE' | 'CITY'
  | 'PHANTOM' | 'BR_INIT' | 'BR_OVERTIME' | 'BR_DEMAND' | 'RIVAL_PARTNER' | 'SUP_DEAL';
export interface MsgAction { id: string; label: string; hint?: string; tone?: 'good' | 'bad' | 'neutral' }
export interface Message {
  id: string; day: number; channel: Channel; kind: MsgKind; icon: string; from: string; title: string; text: string;
  actions: MsgAction[]; expiresDay?: number; go?: TabId; empId?: string; empId2?: string; firmId?: string;
  data?: Record<string, number | string>; read: boolean;
  /** v1.64: Uhrzeit der Meldung (aus Schicht + Hash, deterministisch); fehlt in alten Spielständen → nur „Tag N“ */ hm?: string;
}
export interface CommsHistoryEntry { day: number; title: string; choice: string; effect: string }
export interface CommsState { inbox: Message[]; history: CommsHistoryEntry[] }
export const initialComms = (): CommsState => ({ inbox: [], history: [] });

export const CHANNEL_LABEL: Record<Channel, { icon: string; label: string }> = {
  TEAM: { icon: '👥', label: 'Team' }, B2B: { icon: '🤝', label: 'Firmen' }, MARKT: { icon: '🏙', label: 'Markt' }, UNION: { icon: '✊', label: 'Gewerkschaft' },
};
export const MAX_OPEN_ASKS = 5;
export const MAX_INFO = 10;
export type Post = (m: Omit<Message, 'id' | 'day' | 'read'>) => Message | null;

export const isAsk = (m: Message) => m.actions.length > 0;
export const openAsks = (s: Pick<GameData, 'comms'>) => (s.comms?.inbox ?? []).filter(isAsk);

/** Welche Kanäle sind in der aktuellen Einsteiger-Stufe freigeschaltet? Stufe 1: nichts; Stufe 2: Team & Markt (nur Hinweise, keine Anfragen); Stufe 3: alles. */
export function channelOpen(s: Pick<GameData, 'day' | 'guidance'>, ch: Channel, withActions = true): boolean {
  const st = stageOf(s.day, s.guidance ?? 'AUTO');
  if (st === 1) return false;
  if (st === 2) return (ch === 'TEAM' || ch === 'MARKT') && !withActions;
  return true;
}

/** Legt eine Nachricht im Eingang ab. Gibt null zurück, wenn der Kanal gesperrt oder der Eingang voll ist. */
export function postMessage(s: GameData, r: Rng, m: Omit<Message, 'id' | 'day' | 'read'>): Message | null {
  if (!channelOpen(s, m.channel, m.actions.length > 0)) return null;
  s.comms = s.comms ?? initialComms();
  const asks = s.comms.inbox.filter(isAsk);
  if (m.actions.length && asks.length >= MAX_OPEN_ASKS) return null;
  const id = uid('msg', r); const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const [h0, hn] = s.shift === 'FRUEH' ? [6, 5] : s.shift === 'SPAET' ? [17, 4] : [11, 6]; // v1.64: Uhrzeit ohne Spiel-RNG
  const msg: Message = { ...m, id, day: s.day, read: false, hm: `${String(h0 + (h % hn)).padStart(2, '0')}:${String(Math.floor(h / 7) % 60).padStart(2, '0')}` };
  s.comms.inbox.push(msg);
  const infos = s.comms.inbox.filter((x) => !isAsk(x));
  if (infos.length > MAX_INFO) { const drop = new Set(infos.slice(0, infos.length - MAX_INFO).map((x) => x.id)); s.comms.inbox = s.comms.inbox.filter((x) => !drop.has(x.id)); }
  return msg;
}
export function addCommsHistory(s: GameData, m: Message, choice: string, effect: string) {
  s.comms.history = [{ day: s.day, title: m.title, choice, effect }, ...s.comms.history].slice(0, 40);
}
/** Hinweise ohne Aktion verschwinden nach 6 Tagen. */
export function pruneInfos(s: GameData) {
  s.comms.inbox = s.comms.inbox.filter((m) => isAsk(m) || s.day - m.day <= 6);
}
