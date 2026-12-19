/**
 * v1.7 Team: Bindungen zwischen Mitarbeitern (eingespielte Paare / Konflikte), Schichttausch und Alltags-Nachrichten.
 * Bindung (−100…100) wächst oder fällt mit jeder gemeinsamen Schicht, je nach verdeckter „Chemie“ des Paares.
 * Eingespielte Paare (≥ 40) arbeiten in derselben Schicht schneller und motivierter, Konflikte (≤ −40) langsamer und gereizter.
 */
import { oneOffReady } from './planDue';
import type { ActiveContract, Employee, ShiftType } from '../types/game';
import type { GameData } from '../types/state';
import { postMessage, type Message } from './commsCore';
import { bossAllows } from './hardcore';
import { bookCourse, bestStart, courseAdvice, COURSES, trainingOf } from './training';
import { book, areaNote } from './ledger';
import { chance, clamp, pick, randInt, uid, type Rng } from './rng';
import { spendArea, areaCheck } from './spend';

export interface ShiftSwap { id: string; day: number; shift: ShiftType; empId: string; subId: string; contractId: string }
export interface CrewState { bonds: Record<string, number>; noted: string[]; swaps: ShiftSwap[]; lastChat: number; /** v1.23 getrennte Paare (pairKey) */ apart?: string[] }
export const initialCrew = (): CrewState => ({ bonds: {}, noted: [], swaps: [], lastChat: -9 });
export const BOND = { good: 40, bad: -40, tempoGood: 0.97, tempoBad: 1.04 } as const;
export const MEDIATION_COST = 120;

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const hash01 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
/** Verdeckte Chemie eines Paares: −1 (reibt sich), 0 (neutral), +1 (passt gut). Deterministisch je Paar. */
export const chemistry = (a: string, b: string): -1 | 0 | 1 => { const x = hash01(pairKey(a, b)); return x < 0.2 ? -1 : x > 0.7 ? 1 : 0; };
export const bondOf = (s: Pick<GameData, 'crew'>, a: string, b: string) => s.crew?.bonds?.[pairKey(a, b)] ?? 0;

/** Läuft dieser Vertrag in der aktuellen Schicht des Zustands? */
export function runsNow(s: Pick<GameData, 'day' | 'shift'>, c: ActiveContract): boolean {
  return !c.subcontractedToPartner && c.offer.requiredShift === s.shift && (c.offer.frequencyPerWeek === 0 ? oneOffReady(c, s.day) : c.scheduledDays.includes(s.day % 7));
}
export const workingNow = (s: Pick<GameData, 'contracts' | 'day' | 'shift'>, empId: string) => s.contracts.some((c) => c.assignedEmployeeId === empId && runsNow(s, c));
export const bondedNow = (s: Pick<GameData, 'crew' | 'contracts' | 'day' | 'shift' | 'employees'>, empId: string, test: (b: number) => boolean) =>
  s.employees.some((o) => o.id !== empId && test(bondOf(s, empId, o.id)) && workingNow(s, o.id));
/** Tempo-Faktor der Dauer (<1 = schneller): eingespielter Partner in derselben Schicht → ×0.97, Konflikt-Partner → ×1.04. */
export function crewTempo(s: Pick<GameData, 'crew' | 'contracts' | 'day' | 'shift' | 'employees'>, empId: string): number {
  if (!s.crew || !workingNow(s, empId)) return 1;
  if (bondedNow(s, empId, (b) => b <= BOND.bad)) return BOND.tempoBad;
  return bondedNow(s, empId, (b) => b >= BOND.good) ? BOND.tempoGood : 1;
}

/** Nach einer Schicht: Bindungen und Moral aller Beteiligten anpassen. */
export function updateBonds(s: GameData, workers: string[]) {
  s.crew = s.crew ?? initialCrew();
  const ids = [...new Set(workers)];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const k = pairKey(ids[i], ids[j]); const c = chemistry(ids[i], ids[j]);
    const before = s.crew.bonds[k] ?? 0;
    const after = clamp(before + (c === 1 ? 3 : c === -1 ? -3 : 0.4), -100, 100);
    s.crew.bonds[k] = Math.round(after * 10) / 10;
    for (const id of [ids[i], ids[j]]) {
      const e = s.employees.find((x) => x.id === id); if (!e || e.id === 'founder') continue;
      if (after >= BOND.good) e.morale = clamp(e.morale + 0.8, 0, 100);
      else if (after <= BOND.bad) e.morale = clamp(e.morale - 1.2, 0, 100);
    }
  }
}

const first = (n: string) => n.split(' ')[0];
export const empName = (s: Pick<GameData, 'employees'>, id: string) => s.employees.find((e) => e.id === id)?.name ?? '–';

/** Ersatzkraft für einen Tausch: frei in der Schicht, nicht im Kurs, nicht erschöpft, mit nötigen Zertifikaten. */
export function findSubstitute(s: GameData, c: ActiveContract, day: number, exceptId: string): Employee | undefined {
  const busy = (id: string) => s.contracts.some((x) => x.assignedEmployeeId === id && !x.subcontractedToPartner && x.offer.requiredShift === c.offer.requiredShift && (x.offer.frequencyPerWeek === 0 ? false : x.scheduledDays.includes(day % 7)))
    || (s.crew?.swaps ?? []).some((w) => w.day === day && w.shift === c.offer.requiredShift && (w.subId === id || w.empId === id));
  return [...s.employees].sort((x, y) => Number(x.id === 'founder') - Number(y.id === 'founder')).find((e) => e.id !== exceptId && e.exhaustion < 70 && !busy(e.id) && !trainingOf(s, e.id, day)
    && (!c.offer.requiresRki || e.certificates.includes('RKI')) && (!c.offer.requiresHeightCert || e.certificates.includes('HOEHENARBEIT')));
}
/** Gültiger Tausch für diesen Einsatz in der aktuellen Schicht? Liefert die Ersatzkraft. */
export function activeSwap(s: GameData, c: ActiveContract): Employee | undefined {
  const sid = c.subs?.[s.day]; // v1.38: Tagesvertretung aus dem Kalender (nur dieser Tag)
  if (sid) { const e = s.employees.find((x) => x.id === sid); if (e && !trainingOf(s, e.id, s.day) && e.exhaustion < 95) return e; }
  const w = (s.crew?.swaps ?? []).find((x) => x.day === s.day && x.shift === s.shift && x.contractId === c.id);
  const sub = w && s.employees.find((e) => e.id === w.subId);
  return sub && !trainingOf(s, sub.id, s.day) && sub.exhaustion < 95 ? sub : undefined;
}

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;

function chatter(s: GameData, r: Rng) {
  const crew = s.employees.filter((e) => e.id !== 'founder');
  if (!crew.length) return;
  const res = s.shiftResults ?? [];
  const bad = res.filter((x) => x.quality < 60).sort((a, b) => a.quality - b.quality)[0];
  const great = res.filter((x) => x.quality >= 88)[0];
  const tired = crew.filter((e) => e.exhaustion >= 70)[0];
  const lines: { icon: string; from: string; text: string }[] = [];
  if (bad) lines.push({ icon: '😓', from: bad.employeeName, text: `„Bei ${bad.clientName} lief es heute zäh (${bad.quality} %). Da müssen wir nachbessern.“` });
  if (great) lines.push({ icon: '😄', from: great.employeeName, text: `„${great.clientName} war richtig zufrieden (${great.quality} %) – das macht Spaß!“` });
  if (tired) lines.push({ icon: '😮‍💨', from: tired.name, text: '„Ich bin ziemlich platt. Ein freier Tag würde mir guttun.“' });
  if (s.fleet.some((v) => v.condition < 40)) lines.push({ icon: '🚐', from: pick(r, crew).name, text: '„Unterwegs klappert der Wagen schon wieder – lass ihn mal in die Werkstatt.“' });
  if (s.teamClimate >= 65) lines.push({ icon: '☕', from: pick(r, crew).name, text: '„Heute morgen Kaffee zusammen – die Stimmung im Team ist wirklich gut.“' });
  if (!lines.length) lines.push({ icon: '🚌', from: pick(r, crew).name, text: '„Viel Verkehr auf dem Weg heute, aber wir waren pünktlich.“' });
  // v1.64: keine identische Zeile desselben Mitarbeiters hintereinander, nie dieselbe Zeile zweimal im Posteingang
  const seen = s.comms?.inbox.filter((m) => m.kind === 'CHAT') ?? [];
  const fresh = lines.filter((x) => !seen.some((m) => m.text === x.text && (m.from === x.from || m === seen[seen.length - 1])));
  if (!fresh.length) return;
  const l = pick(r, fresh);
  postMessage(s, r, { channel: 'TEAM', kind: 'CHAT', icon: l.icon, from: l.from, title: 'Kurz notiert', text: l.text, actions: [] });
}

/** Täglich: Paar-Meldungen, Alltagsgespräche, Kursanfragen, Schichttausch-Wünsche. */
export function teamTick(s: GameData, r: Rng, log: Log) {
  s.crew = s.crew ?? initialCrew();
  s.crew.swaps = s.crew.swaps.filter((w) => w.day >= s.day);
  for (const [k, v] of Object.entries(s.crew.bonds)) {
    const [a, b] = k.split('|'); const ea = s.employees.find((e) => e.id === a), eb = s.employees.find((e) => e.id === b);
    if (!ea || !eb) { delete s.crew.bonds[k]; s.crew.noted = s.crew.noted.filter((n) => !n.endsWith(k)); continue; }
    if (v >= BOND.good && !s.crew.noted.includes(`g:${k}`)) {
      const m = postMessage(s, r, { channel: 'TEAM', kind: 'PAIR_GOOD', icon: '🤝', from: `${first(ea.name)} & ${first(eb.name)}`, title: 'Gut eingespieltes Duo', text: `${ea.name} und ${eb.name} verstehen sich blind. In derselben Schicht arbeiten sie ca. 3 % schneller und besser gelaunt.`, empId: a, empId2: b,
        actions: [{ id: 'praise', label: '👏 Lob aussprechen', hint: 'Moral +4, Treue +3 (beide)', tone: 'good' }, { id: 'ok', label: 'Weiter so', hint: 'keine Wirkung', tone: 'neutral' }] });
      if (m) s.crew.noted.push(`g:${k}`);
    }
    if (v <= BOND.bad && !s.crew.noted.includes(`c:${k}`)) {
      const m = postMessage(s, r, { channel: 'TEAM', kind: 'PAIR_CONFLICT', icon: '⚡', from: `${first(ea.name)} & ${first(eb.name)}`, title: 'Spannungen im Team', text: `${ea.name} und ${eb.name} geraten ständig aneinander. Setze sie besser auf verschiedene Schichten oder Objekte – gemeinsam arbeiten sie langsamer und gereizter.`, empId: a, empId2: b,
        actions: [{ id: 'talk', label: '🗣 Aussprache', hint: 'kostenlos · Bindung +20', tone: 'good' }, { id: 'mediate', label: `🕊 Mediation · ${MEDIATION_COST} €`, hint: 'Bindung +40, Moral +2', tone: 'good' }, { id: 'ignore', label: 'Aussitzen', hint: 'Klima −2', tone: 'bad' }] });
      if (m) s.crew.noted.push(`c:${k}`);
    }
    if (v > -10) s.crew.noted = s.crew.noted.filter((n) => n !== `c:${k}`);
    if (v < 20) s.crew.noted = s.crew.noted.filter((n) => n !== `g:${k}`);
  }
  if (s.day - s.crew.lastChat >= 2 && chance(r, 0.4)) { chatter(s, r); s.crew.lastChat = s.day; }
  const crew = s.employees.filter((e) => e.id !== 'founder');
  const open = (k: Message['kind'], id: string) => s.comms.inbox.some((m) => m.kind === k && m.empId === id);
  // Kursanfrage
  if (chance(r, 0.05)) {
    const cand = crew.filter((e) => e.shiftsWorked >= 8 && !open('TRAIN_REQ', e.id) && !trainingOf(s, e.id, s.day) && !(s.training ?? []).some((t) => t.empId === e.id) && courseAdvice(s, e).length);
    if (cand.length) {
      const e = pick(r, cand); const adv = courseAdvice(s, e)[0]; const c = COURSES[adv.courseId];
      postMessage(s, r, { channel: 'TEAM', kind: 'TRAIN_REQ', icon: c.icon, from: e.name, title: `Möchte Kurs „${c.label}“`, text: `„${adv.reason} Ich würde gern den Kurs ${c.label} machen (${c.days} Tag${c.days > 1 ? 'e' : ''}, ${c.cost} €).“`, empId: e.id, data: { course: c.id }, expiresDay: s.day + 6, go: 'train',
        actions: [{ id: 'book', label: `📚 Buchen · ${c.cost} €`, hint: `${c.days} T Kurs · ${c.effects[0]} · Moral +`, tone: 'good' }, { id: 'later', label: 'Später', hint: 'Moral −1', tone: 'bad' }] });
    }
  }
  // Schichttausch (Alltag)
  if (chance(r, 0.07)) {
    const day = s.day + 1 + randInt(r, 0, 1);
    const cands = s.contracts.filter((c) => !c.subcontractedToPartner && c.offer.frequencyPerWeek > 0 && c.scheduledDays.includes(day % 7) && c.assignedEmployeeId && c.assignedEmployeeId !== 'founder'
      && !(s.crew.swaps.some((w) => w.contractId === c.id && w.day === day)) && !open('SWAP_REQ', c.assignedEmployeeId));
    if (cands.length) {
      const c = pick(r, cands); const e = s.employees.find((x) => x.id === c.assignedEmployeeId)!; const sub = findSubstitute(s, c, day, e.id);
      if (sub) {
        const why = e.childrenCount > 0 ? 'Kinderbetreuung' : pick(r, ['Arzttermin', 'Behördengang', 'Umzug des Bruders']);
        postMessage(s, r, { channel: 'TEAM', kind: 'SWAP_REQ', icon: '🔁', from: e.name, title: `Schichttausch: ${c.offer.clientName}`, text: `„Am Tag ${day + 1} (${c.offer.requiredShift === 'FRUEH' ? 'Früh' : c.offer.requiredShift === 'TAG' ? 'Tag' : 'Spät'}schicht) geht es bei mir nicht – ${why}. ${first(sub.name)} könnte einspringen.“`,
          empId: e.id, empId2: sub.id, data: { contract: c.id, day, shift: c.offer.requiredShift }, expiresDay: day - 1 > s.day ? day - 1 : s.day + 1, go: 'cal',
          actions: [{ id: 'approve', label: `✅ ${first(sub.name)} springt ein`, hint: 'Moral +4 (Antragsteller) · Ersatz −0,5', tone: 'good' }, { id: 'deny', label: 'Ablehnen', hint: 'Moral −3', tone: 'bad' }] });
      }
    }
  }
  void log;
}

/** Aktionen auf Team-Nachrichten. Liefert den Effekttext oder null (unbekannt). `s` ist eine Kopie. */
export function resolveTeam(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  const A = m.empId ? s.employees.find((e) => e.id === m.empId) : undefined; const B = m.empId2 ? s.employees.find((e) => e.id === m.empId2) : undefined;
  const bump = (e: Employee | undefined, mo: number, lo = 0) => { if (e) { e.morale = clamp(e.morale + mo, 0, 100); e.loyalty = clamp(e.loyalty + lo, 0, 100); } };
  if (m.kind === 'PAIR_GOOD') {
    if (action === 'praise') { bump(A, 4, 3); bump(B, 4, 3); return { ok: true, message: 'Lob verteilt: Moral +4, Treue +3 für beide.' }; }
    return { ok: true, message: 'Zur Kenntnis genommen.' };
  }
  if (m.kind === 'PAIR_CONFLICT' && A && B) {
    const k = pairKey(A.id, B.id);
    if (action === 'talk') { s.crew.bonds[k] = clamp((s.crew.bonds[k] ?? 0) + 20, -100, 100); return { ok: true, message: 'Aussprache geführt: Bindung +20.' }; }
    if (action === 'mediate') {
      if (s.cash < MEDIATION_COST) return { ok: false, message: 'Nicht genug Geld für die Mediation.' };
      spendArea(s, MEDIATION_COST, 'EVENTS', 'Mediation im Team');
      s.crew.bonds[k] = clamp((s.crew.bonds[k] ?? 0) + 40, -100, 100); bump(A, 2); bump(B, 2); return { ok: true, message: `Mediation (${MEDIATION_COST} €): Bindung +40, Moral +2.` };
    }
    s.teamClimate = clamp(s.teamClimate - 2, 0, 100); return { ok: true, message: 'Ausgesessen: Betriebsklima −2.' };
  }
  if (m.kind === 'TRAIN_REQ' && A) {
    const cid = m.data?.course as keyof typeof COURSES;
    if (action === 'book') {
      const bk = bossAllows(s, COURSES[cid].cost); if (!bk.ok) return { ok: false, message: bk.message }; // v1.29: Bereichsbudget
      const res = bookCourse(s, A.id, cid, bestStart(s, A.id, COURSES[cid].days));
      if (!res.ok) return res;
      Object.assign(s, res.state); areaNote(s, COURSES[cid].cost); bump(A, 3, 2); return res;
    }
    bump(A, -1); return { ok: true, message: 'Vertagt: Moral −1.' };
  }
  if (m.kind === 'SWAP_REQ' && A && B) {
    const contract = String(m.data?.contract); const day = Number(m.data?.day); const shift = m.data?.shift as ShiftType;
    if (action === 'approve') {
      s.crew.swaps.push({ id: uid('swp', r), day, shift, empId: A.id, subId: B.id, contractId: contract });
      bump(A, 4, 2);
      return { ok: true, message: `Tausch genehmigt: ${first(B.name)} übernimmt am Tag ${day + 1}.` };
    }
    bump(A, -3); return { ok: true, message: 'Abgelehnt: Moral −3.' };
  }
  return { ok: false, message: 'Unbekannte Aktion.' };
}
