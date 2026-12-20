/**
 * v1.7 Kommunikation: Auflösung von Nachrichten (Team, Firmen, Gewerkschaft), Fristen und tägliche/wöchentliche Takte.
 * Unbeantwortete Anfragen laufen ab und lösen die Standard-Reaktion aus (meist die schlechteste Option).
 */
import { marketingDaily } from './marketing';
import { annualDay } from './annualReport';
import { questDaily } from './questEngine';
import { outpostWeekly } from './outposts';
import { umlandWeekly } from './umland';
import type { GameData } from '../types/state';
import { addCommsHistory, initialComms, pruneInfos, isAsk, type Message } from './commsCore';
import { cloneData } from './clone';
import { resolveTeam, teamTick } from './crew';
import { resolveUnion, unionAuto, unionDefault, unionTick } from './union';
import { b2bTick, resolveB2b, resolvePoach, weeklyPoach, worldTick } from './world';
import { finishCourses, certTick } from './training';
import { laborDaily } from './laborMarket';
import { ausbildungDaily } from './ausbildung';
import { resolvePhantom } from './laborMarket';
import { resolveWorks, worksAuto, worksDefault, worksTick } from './betriebsrat';
import { resolveRival, rivalAuto, rivalDefault, rivalWeekly } from './rivalry';
import { resolveSupplier, suppliersWeekly } from './suppliers';
import type { Rng } from './rng';

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
export type MessageResult = { state: GameData; ok: boolean; message: string };

function dispatch(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  if (m.kind.startsWith('BR_')) return resolveWorks(s, m, action, r);
  if (m.kind === 'RIVAL_PARTNER') return resolveRival(s, m, action, r);
  if (m.kind === 'SUP_DEAL') return resolveSupplier(s, m, action);
  if (m.channel === 'UNION') return resolveUnion(s, m, action, r);
  if (m.kind === 'EMP_POACH') return resolvePoach(s, m, action, r);
  if (m.kind === 'PHANTOM') return resolvePhantom(s, m, action);
  if (m.kind === 'SUB_REQ' || m.kind === 'JOINT_BUY' || m.kind === 'MACHINE_RENT') return resolveB2b(s, m, action);
  return resolveTeam(s, m, action, r);
}

/** Wählt eine Aktion einer Nachricht. Rein (Kopie); bei Fehler bleibt der Zustand unverändert. */
export function resolveMessage(data: GameData, id: string, actionId: string, r: Rng): MessageResult {
  const s = cloneData(data); s.comms = s.comms ?? initialComms();
  const m = s.comms.inbox.find((x) => x.id === id);
  if (!m) return { state: data, ok: false, message: 'Nachricht nicht mehr vorhanden.' };
  const a = m.actions.find((x) => x.id === actionId);
  if (!a) return { state: data, ok: false, message: 'Aktion nicht verfügbar.' };
  const res = dispatch(s, m, actionId, r);
  if (!res.ok) return { state: data, ok: false, message: res.message };
  s.comms.inbox = s.comms.inbox.filter((x) => x.id !== id);
  addCommsHistory(s, m, a.label, res.message);
  return { state: s, ok: true, message: res.message };
}
/** Markiert Nachrichten als gelesen (Hinweise ohne Aktion werden entfernt, sobald sie gelesen sind und älter als ein Tag). */
export function markRead(data: GameData): GameData {
  if (!(data.comms?.inbox ?? []).some((m) => !m.read)) return data;
  const s = cloneData(data); for (const m of s.comms.inbox) m.read = true; return s;
}

/** Standard-Reaktion nach Fristablauf. */
export function defaultAction(m: Message): string | null {
  if (m.kind.startsWith('BR_')) return worksDefault(m.kind);
  if (m.kind === 'RIVAL_PARTNER') return rivalDefault;
  if (m.kind === 'SUP_DEAL') return 'decline';
  if (m.kind === 'PHANTOM') return 'later';
  if (m.channel === 'UNION') return unionDefault(m.kind);
  return ({ TRAIN_REQ: 'later', SWAP_REQ: 'deny', PAIR_GOOD: 'ok', PAIR_CONFLICT: 'ignore', EMP_POACH: 'release', SUB_REQ: 'decline', JOINT_BUY: 'skip', MACHINE_RENT: 'decline' } as Partial<Record<Message['kind'], string>>)[m.kind] ?? null;
}
/** Gute Aktion für den Wirtschafts-Bot / „Alle klug beantworten“. */
export function autoAction(m: Message): string | null {
  if (m.kind.startsWith('BR_')) return worksAuto(m.kind);
  if (m.kind === 'RIVAL_PARTNER') return rivalAuto;
  if (m.kind === 'SUP_DEAL') return 'decline';
  if (m.kind === 'PHANTOM') return 'pay';
  if (m.channel === 'UNION') return unionAuto(m.kind);
  return ({ TRAIN_REQ: 'later', SWAP_REQ: 'approve', PAIR_GOOD: 'praise', PAIR_CONFLICT: 'talk', EMP_POACH: 'talk', SUB_REQ: 'help', JOINT_BUY: 'join', MACHINE_RENT: 'rent' } as Partial<Record<Message['kind'], string>>)[m.kind] ?? null;
}

export function expireMessages(s: GameData, r: Rng, log: Log) {
  s.comms = s.comms ?? initialComms();
  for (const m of [...s.comms.inbox]) {
    if (!isAsk(m) || m.expiresDay === undefined || m.expiresDay > s.day) continue;
    const act = defaultAction(m); const label = m.actions.find((x) => x.id === act)?.label ?? 'abgelaufen';
    const res = act ? dispatch(s, m, act, r) : { ok: true, message: 'abgelaufen' };
    s.comms.inbox = s.comms.inbox.filter((x) => x.id !== m.id);
    addCommsHistory(s, m, `(Frist) ${label}`, res.message);
    log('WARNING', `💬 ${m.title}: keine Antwort – ${res.message}`);
  }
}

/** Täglicher Takt (nach dem Tageswechsel). */
export function commsDaily(s: GameData, r: Rng, log: Log) {
  s.comms = s.comms ?? initialComms();
  finishCourses(s, r, log);
  certTick(s, log); laborDaily(s, log); ausbildungDaily(s, log); marketingDaily(s, log); if (s.day % 7 === 0) { outpostWeekly(s); umlandWeekly(s); } annualDay(s); questDaily(s); // v1.56/v1.57
  worldTick(s, r, log);
  teamTick(s, r, log);
  unionTick(s, r, log);
  worksTick(s, r, log); // v1.8: Betriebsrat
  expireMessages(s, r, log);
  pruneInfos(s);
}
/** Wöchentlicher Takt (montags). */
export function commsWeekly(s: GameData, r: Rng) {
  weeklyPoach(s, r);
  b2bTick(s, r);
  rivalWeekly(s, r); // v1.8: Rivalen werben Partner ab
  suppliersWeekly(s, r); // v1.8: Hersteller-Markt
}
