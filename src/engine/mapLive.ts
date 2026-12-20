import type { ActiveContract, Employee, ShiftType } from '../types/game';
import type { GameData } from '../types/state';
import { absenceOn, candidatesFor, dueOn, isOneOff, planContract, setSubstitute, workerOn, type R } from './dispatch';
import { legMinutes, planTour } from './routing';
import { baseDistricts, nearestBase } from './outposts';
import { assignVehicles } from './fleetOps';
import { gearUnits } from './gear';
import { DAY_END, DAY_START, SLOT_RANGE } from './clock';

/**
 * v1.67.0 Live-Leitstand: reine Berechnung für die Stadtplan-Karte (kein Store-/UI-Import, keine Zufallszahlen).
 * 1) `mapSlots`: dynamische Objekt-Slots – nur real existierende Dinge (Basis, Verträge, offene Anfragen, Notfälle).
 * 2) `dayTimelines`/`unitStateAt`: deterministischer Tagesablauf je Mitarbeiter/Crew (Basis → Fahrt → Arbeit → Rückfahrt → Basis).
 * 3) `dispatchCandidates`/`emergencyAssign`: Notdienst/Vertretung direkt von der Karte besetzen.
 */

export type SlotKind = 'base' | 'job' | 'offers' | 'alarm';
export type AlarmKind = 'NOTDIENST' | 'VERTRETUNG';
export interface MapSlot {
  key: string; kind: SlotKind; districtId: string; title: string;
  contractId?: string; offerId?: string; offerIds?: string[]; count?: number;
  /** Einsatz fällt auf den gewählten Tag. */ hot: boolean; alarm?: AlarmKind; partner?: boolean; serviceType?: ActiveContract['offer']['serviceType']; clientName?: string; seed?: string;
}
const ALARM_RANK: Record<SlotKind, number> = { base: 0, alarm: 1, job: 2, offers: 3 };

/** Notfall-Zustand eines Vertrags am Tag: Notdienst offen/aktiv oder „Vertretung nötig“ (Stammkraft fehlt/abwesend). */
export function alarmOf(s: GameData, c: ActiveContract, day: number): AlarmKind | undefined {
  if (c.subcontractedToPartner) return undefined;
  if (c.offer.isUrgentNotdienst) return 'NOTDIENST';
  if (!dueOn(s, c, day)) return undefined;
  const w = workerOn(s, c, day); if (!w) return 'VERTRETUNG';
  return absenceOn(s, w, day) ? 'VERTRETUNG' : undefined;
}

/** Alle Slots der Karte für `day`; Slots erscheinen/verschwinden mit Verträgen, Anfragen und Notfällen. */
export function mapSlots(s: GameData, day: number): MapSlot[] {
  const out: MapSlot[] = [];
  for (const d of baseDistricts(s)) out.push({ key: `b:${d}`, kind: 'base', districtId: d, title: d === s.hq?.hqDistrictId ? 'Firmensitz' : 'Stützpunkt', hot: false });
  for (const c of s.contracts) {
    const alarm = alarmOf(s, c, day);
    out.push({ key: `c:${c.id}`, kind: alarm ? 'alarm' : 'job', districtId: c.offer.districtId, title: c.offer.clientName || c.offer.title, contractId: c.id, hot: dueOn(s, c, day), alarm, partner: !!c.subcontractedToPartner, serviceType: c.offer.serviceType, clientName: c.offer.clientName, seed: c.id });
  }
  const regular = new Map<string, string[]>();
  for (const o of s.offers) {
    if (o.isUrgentNotdienst) { out.push({ key: `o:${o.id}`, kind: 'alarm', districtId: o.districtId, title: o.clientName || o.title, offerId: o.id, hot: true, alarm: 'NOTDIENST', serviceType: o.serviceType, clientName: o.clientName, seed: o.id }); continue; }
    regular.set(o.districtId, [...(regular.get(o.districtId) ?? []), o.id]);
  }
  for (const [d, ids] of regular) out.push({ key: `q:${d}`, kind: 'offers', districtId: d, title: 'Anfragen', offerIds: ids, count: ids.length, hot: false });
  return out.map((x, i) => ({ x, i })).sort((a, b) => ALARM_RANK[a.x.kind] - ALARM_RANK[b.x.kind] || Number(b.x.hot) - Number(a.x.hot) || a.i - b.i).map((v) => v.x);
}
/** Aufteilung für die Kartenkachel: bis 5 Slots einzeln, darüber 4 + Sammelfeld „+N“. */
export const MAX_VISIBLE = 5;
export function splitSlots<T>(list: T[], expanded = false): { shown: T[]; more: number } {
  if (expanded || list.length <= MAX_VISIBLE) return { shown: list, more: 0 };
  return { shown: list.slice(0, MAX_VISIBLE - 1), more: list.length - (MAX_VISIBLE - 1) };
}

/* ───────── Tagesablauf je Einheit ───────── */
export interface MapUnit { id: string; label: string; short: string; color: string; empIds: string[]; crewId?: string; vehicle: string | null }
export interface Seg { kind: 'travel' | 'work' | 'wait'; t0: number; t1: number; from: string; to: string; contractId?: string }
export interface Stop { contractId: string; districtId: string; start: number; end: number; slot: ShiftType }
export interface Timeline { unit: MapUnit; segs: Seg[]; stops: Stop[]; base: string }
export type UnitStatus = 'idle' | 'driving' | 'working' | 'returning' | 'waiting';
export interface UnitState { status: UnitStatus; from: string; to: string; t: number; progress: number; minutesLeft: number; contractId?: string }

const PALETTE = ['#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777', '#ca8a04', '#4f46e5'];
const SLOTS: ShiftType[] = ['FRUEH', 'TAG', 'SPAET'];
export const initials = (name: string): string => { const p = name.trim().split(/\s+/); return ((p[0]?.[0] ?? '?') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const colorOf = (id: string): string => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return PALETTE[h % PALETTE.length]; };
const workMin = (c: ActiveContract): number => Math.max(20, Math.round(c.estimatedHoursPerVisit * 60));
const bNode = (d: string) => `b:${d}`;

export function dayTimelines(s: GameData, day: number): Timeline[] {
  const groups = new Map<string, { unit: MapUnit; list: ActiveContract[] }>();
  const due = s.contracts.filter((c) => !c.subcontractedToPartner && dueOn(s, c, day));
  const veh = assignVehicles({ ...s, day }, due);
  for (const c of due) {
    const lead = workerOn(s, c, day); if (!lead || absenceOn(s, lead, day)) continue;
    const crew = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId) : undefined; const useCrew = !!crew && !c.subs?.[day];
    const id = useCrew ? `crew:${crew!.id}` : `emp:${lead.id}`;
    let g = groups.get(id);
    if (!g) {
      const label = useCrew ? crew!.name : lead.name;
      g = { unit: { id, label, short: useCrew ? initials(crew!.name).slice(0, 2) : initials(lead.name), color: colorOf(id), empIds: useCrew ? [...new Set([lead.id, ...crew!.memberIds])] : [lead.id], crewId: useCrew ? crew!.id : undefined, vehicle: veh.get(c.id)?.modelName ?? null }, list: [] };
      groups.set(id, g);
    }
    g.list.push(c);
  }
  const out: Timeline[] = [];
  for (const { unit, list } of groups.values()) {
    const manual = list.some((c) => (s.routeOrder ?? []).includes(c.id));
    const segs: Seg[] = []; const stops: Stop[] = []; let cur = DAY_START; let at: string | null = null; let atNode = ''; let first = true; let base = '';
    for (const slot of SLOTS) {
      const inSlot = list.filter((c) => c.offer.requiredShift === slot); if (!inSlot.length) continue;
      const order = planTour(s, inSlot, manual ? 'MANUAL' : 'OPT', s.routeOrder ?? []).order;
      for (const c of order) {
        const d = c.offer.districtId; const depart = Math.max(cur, SLOT_RANGE[slot][0]);
        if (first) { base = nearestBase(s, d); atNode = bNode(base); first = false; }
        if (depart > cur && cur > DAY_START) segs.push({ kind: 'wait', t0: cur, t1: depart, from: atNode, to: atNode });
        const trav = at === d ? 1 : legMinutes(s, at, d); const arrive = depart + trav; const end = arrive + workMin(c);
        segs.push({ kind: 'travel', t0: depart, t1: arrive, from: atNode, to: `c:${c.id}` }, { kind: 'work', t0: arrive, t1: end, from: `c:${c.id}`, to: `c:${c.id}`, contractId: c.id });
        stops.push({ contractId: c.id, districtId: d, start: arrive, end, slot }); cur = end; at = d; atNode = `c:${c.id}`;
      }
    }
    if (at !== null) { const home = nearestBase(s, at); segs.push({ kind: 'travel', t0: cur, t1: cur + Math.max(1, legMinutes(s, at, home)), from: atNode, to: bNode(home) }); }
    out.push({ unit, segs, stops, base });
  }
  return out.sort((a, b) => a.unit.label.localeCompare(b.unit.label));
}

export function unitStateAt(tl: Timeline, minute: number): UnitState {
  const m = Math.max(DAY_START, Math.min(DAY_END, minute)); const segs = tl.segs; const home = bNode(tl.base);
  if (!segs.length || m <= segs[0].t0) return { status: 'idle', from: home, to: home, t: 0, progress: 0, minutesLeft: 0 };
  const last = segs[segs.length - 1];
  if (m >= last.t1) return { status: 'idle', from: last.to, to: last.to, t: 0, progress: 0, minutesLeft: 0 };
  const sg = segs.find((x) => m >= x.t0 && m < x.t1) ?? last; const len = Math.max(1, sg.t1 - sg.t0); const t = (m - sg.t0) / len; const left = Math.max(0, Math.ceil(sg.t1 - m));
  if (sg.kind === 'work') return { status: 'working', from: sg.from, to: sg.to, t, progress: Math.round(t * 100), minutesLeft: left, contractId: sg.contractId };
  if (sg.kind === 'wait') return { status: 'waiting', from: sg.from, to: sg.to, t: 0, progress: 0, minutesLeft: left };
  return { status: sg === last && sg.to.startsWith('b:') ? 'returning' : 'driving', from: sg.from, to: sg.to, t, progress: 0, minutesLeft: left, contractId: sg.to.startsWith('c:') ? sg.to.slice(2) : undefined };
}
/** Stadtteil, in dem sich die Einheit (grob) befindet bzw. auf den sie zufährt. */
export function districtOfNode(s: GameData, node: string): string {
  if (node.startsWith('b:')) return node.slice(2);
  const c = s.contracts.find((x) => x.id === node.slice(2)); return c?.offer.districtId ?? s.hq?.hqDistrictId ?? '';
}

/** Punkt auf einem Polygonzug bei Anteil t ∈ [0..1] (nach Länge). */
export function pointOn(pts: { x: number; y: number }[], t: number): { x: number; y: number } {
  if (!pts.length) return { x: 0, y: 0 }; if (pts.length === 1) return pts[0];
  const lens: number[] = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(l); tot += l; }
  let want = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < lens.length; i++) { if (want <= lens[i] || i === lens.length - 1) { const k = lens[i] ? Math.min(1, want / lens[i]) : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k }; } want -= lens[i]; }
  return pts[pts.length - 1];
}

/* ───────── Notfall-Besetzung ───────── */
export interface DispatchCand {
  emp: Employee; etaMin: number; origin: 'area' | 'unit' | 'base'; fromDistrict: string; fresh: number;
  /** frei = aktuell nicht unterwegs/bei der Arbeit und ohne Slot-Konflikt */ free: boolean; busyWith: string | null; err: string | null;
}
export interface DispatchTarget { contractId?: string; districtId: string; day: number; minute: number }

/** Mitarbeiter nach Fahrzeit zum Einsatzort sortiert (aktuelle Position laut Tagesablauf, sonst Basis). */
export function dispatchCandidates(s: GameData, t: DispatchTarget): DispatchCand[] {
  const tls = dayTimelines(s, t.day); const cands = t.contractId ? candidatesFor(s, t.contractId, t.day) : [];
  return s.employees.map((emp) => {
    const tl = tls.find((x) => x.unit.empIds.includes(emp.id)); const st = tl ? unitStateAt(tl, t.minute) : null;
    let from = nearestBase(s, t.districtId); let origin: DispatchCand['origin'] = 'base'; let busyWith: string | null = null; let free = true;
    if (tl && st) {
      if (st.status === 'working' || st.status === 'driving') { free = false; from = districtOfNode(s, st.to); origin = 'unit'; const cc = s.contracts.find((x) => x.id === (st.contractId ?? '')); busyWith = cc?.offer.title ?? null; }
      else if (st.status === 'waiting' || (st.status === 'idle' && st.from.startsWith('c:'))) { from = districtOfNode(s, st.from); origin = 'unit'; }
      else if (st.status === 'returning') { from = districtOfNode(s, st.to); origin = 'unit'; }
      else from = districtOfNode(s, st.from);
    }
    const ab = absenceOn(s, emp, t.day); const ce = cands.find((x) => x.emp.id === emp.id); const err = ab ? ab.label : ce?.err ?? (emp.exhaustion >= 95 ? 'erschöpft' : null);
    if (ce?.err && !ab && /schon bei/.test(ce.err)) { free = false; busyWith = busyWith ?? ce.err; }
    const etaMin = from === t.districtId ? 0 : legMinutes(s, from, t.districtId);
    return { emp, etaMin, origin: etaMin === 0 && origin !== 'base' ? 'area' as const : origin, fromDistrict: from, fresh: Math.max(0, Math.round(100 - emp.exhaustion)), free, busyWith, err };
  }).sort((a, b) => Number(!!a.err && !/schon bei/.test(a.err)) - Number(!!b.err && !/schon bei/.test(b.err)) || a.etaMin - b.etaMin || Number(b.free) - Number(a.free) || (a.emp.id < b.emp.id ? -1 : 1));
}

/** Firmenweite Ausrüstung für die Notfall-Karte (PSA-Stück im Lager, Chemie-Liter). */
export function emergencyKit(s: GameData): { psa: number; chemL: number } {
  return { psa: gearUnits(s.gear, 'PSA'), chemL: Math.round((s.chemicals ?? []).reduce((a, c) => a + (c.litersRemaining > 0 ? c.litersRemaining : 0), 0)) };
}

/**
 * Person `empId` sofort einsetzen. Ist sie im gleichen Slot schon verplant (`takeOver`), wird ihr bisheriger Einsatz
 * einer freien Ersatzperson übergeben – gibt es keine, passiert nichts.
 */
export function emergencyAssign(s: GameData, contractId: string, day: number, empId: string, takeOver = false): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  const cand = candidatesFor(s, contractId, day).find((x) => x.emp.id === empId); if (!cand) return { ok: false, message: 'Person nicht gefunden.' };
  const unplanned = !c.assignedEmployeeId || !s.employees.some((e) => e.id === c.assignedEmployeeId) || (isOneOff(c) && c.plannedDay === undefined);
  if (cand.err && !(takeOver && /schon bei/.test(cand.err))) return { ok: false, message: cand.err };
  if (cand.err) {
    const other = s.contracts.find((x) => x.id !== c.id && dueOn(s, x, day) && x.offer.requiredShift === c.offer.requiredShift && !x.subcontractedToPartner && workerOn(s, x, day)?.id === empId);
    if (!other) return { ok: false, message: cand.err };
    const repl = candidatesFor(s, other.id, day, [empId]).find((x) => !x.err);
    if (!repl) return { ok: false, message: `Für „${other.offer.title}“ gibt es keine freie Ersatzperson – ${cand.emp.name} bleibt dort.` };
    const r1 = setSubstitute(s, other.id, day, repl.emp.id); if (!r1.ok) return r1;
  }
  if (unplanned) return planContract(s, { contractId, plannedDay: isOneOff(c) ? day : undefined, days: isOneOff(c) ? undefined : c.scheduledDays, employeeIds: [empId] });
  return setSubstitute(s, contractId, day, empId);
}
