/**
 * v1.61 Beladung: ehrliches Verladen (Lager → Rucksack / Laderaum / Dach), Dachträger, Auto-Beladung je Fahrzeug,
 * Mitarbeiter und Crew, Status für den Einsatz-Planer. Rein auf `GameData` (Store ruft mit `cloneData`-Kopie).
 * Wirkung nur im manuellen Packmodus; die Automatik (und der Bot) bleibt unverändert.
 */
import type { ActiveContract, Employee, FleetVehicle } from '../types/game';
import type { GameData } from '../types/state';
import { GEAR_LOAD, COMPACT_KG, backpackCap, vehicleCap, fits, holderKey, usage, checkGear, autoPack, itemsFor, type Capacity, type GearCheck, type LoadItem, type LoadKind, type Loadout } from './loadout';
import { roofCap, roofKey, isLongItem, hasRoofRack, manualCar, ROOF_RACK } from './carLoad';
import { stockOf } from './vehGear';
import { supStock, isTracked } from './suppliesCompat';
import { SUP_BY_ID } from '../data/suppliesCatalog';
import { SUP_TASKS } from './suppliesAdvisor';
import { taskForOffer } from './chemAdvisor';
import { buildNeeds } from './simulation';
import { assignVehicles, crewList, type FleetCrew } from './fleetOps';
import { CHEMICAL_BY_ID } from '../data/catalog';

export type HolderKind = 'emp' | 'veh' | 'roof';
export const parseHolder = (k: string): { kind: HolderKind; id: string } | null => { const i = k.indexOf(':'); const kind = k.slice(0, i); return i > 0 && (kind === 'emp' || kind === 'veh' || kind === 'roof') ? { kind, id: k.slice(i + 1) } : null; };
export interface Res { ok: boolean; message: string }
const fail = (message: string): Res => ({ ok: false, message });
const r2 = (n: number) => Math.round(n * 100) / 100;

export const ROOF_ITEMS = ['LADDER', 'GUTTER'] as const;
/** Zu sperrig für den Rucksack: Wagen, „CAR“-Inventar, schwere Geräte. */
export function isBulky(s: Pick<GameData, 'machines'>, it: Pick<LoadItem, 'kind' | 'ref'>): boolean {
  if (it.kind === 'CART') return true;
  if (it.kind === 'GEAR') return GEAR_LOAD[it.ref]?.where === 'CAR';
  if (it.kind === 'MACHINE') { const m = s.machines.find((x) => x.id === it.ref); return !!m && (m.weightKg > COMPACT_KG || m.requiresTransporter); }
  return false;
}

export function holderCap(s: GameData, key: string): Capacity | null {
  const h = parseHolder(key); if (!h) return null;
  if (h.kind === 'emp') { const e = s.employees.find((x) => x.id === h.id); return e ? backpackCap(e) : null; }
  const v = s.fleet.find((x) => x.id === h.id); if (!v) return null;
  return h.kind === 'veh' ? vehicleCap(v) : roofCap(v);
}
export function holderName(s: GameData, key: string): string {
  const h = parseHolder(key); if (!h) return key;
  if (h.kind === 'emp') return s.employees.find((x) => x.id === h.id)?.name ?? '?';
  const v = s.fleet.find((x) => x.id === h.id); return v ? (h.kind === 'roof' ? `${v.modelName} (Dach)` : v.modelName) : '?';
}

/** Altes Verhalten: ohne jeden Inventar-Bestand (Gear-System nie benutzt) gilt Zubehör als unbegrenzt vorhanden. */
export const gearUntracked = (s: Pick<GameData, 'gear'>, kind: LoadKind): boolean => (kind === 'CLOTH' || kind === 'PSA' || kind === 'GEAR' || kind === 'CART') && (!s.gear || !Object.keys(s.gear.stock).length);
/** Menge im Lager (Gesamtbestand dieser Art). */
export function totalOf(s: GameData, kind: LoadKind, ref: string): number {
  if (gearUntracked(s, kind)) return 99;
  switch (kind) {
    case 'CHEM': { const [b, ph] = ref.split('|'); return s.chemicals.find((x) => x.brandId === b && x.phGroup === ph)?.litersRemaining ?? 0; }
    case 'CLOTH': return stockOf(s, { kind: 'CLOTH', ref });
    case 'PSA': return stockOf(s, { kind: 'PSA', ref: 'set' });
    case 'GEAR': return stockOf(s, { kind: 'GEAR', ref });
    case 'CART': return stockOf(s, { kind: 'GEAR', ref: 'CART' });
    case 'SUP': return supStock(s, ref);
    case 'MACHINE': return s.machines.some((m) => m.id === ref && !m.brokenDown) ? 1 : 0;
    case 'KEY': return s.contracts.some((c) => c.id === ref) ? 1 : 0;
    default: return 1; // TOOL: Kleinwerkzeug hat jeder
  }
}
export const loadedTotal = (s: Pick<GameData, 'loadouts'>, kind: LoadKind, ref: string, except?: string): number => Object.entries(s.loadouts ?? {}).reduce((a, [k, l]) => (k === except ? a : a + l.filter((x) => x.kind === kind && x.ref === ref).reduce((b, x) => b + x.qty, 0)), 0);
/** Noch frei im Lager (Lagerbestand minus bereits irgendwo verladen). */
export const freeOf = (s: GameData, kind: LoadKind, ref: string): number => (kind === 'TOOL' ? 1 : Math.max(0, r2(totalOf(s, kind, ref) - loadedTotal(s, kind, ref))));
/** Wo liegt es gerade? (Statuszeile im Lager) */
export function whereIs(s: GameData, kind: LoadKind, ref: string): { key: string; label: string; qty: number }[] {
  const out: { key: string; label: string; qty: number }[] = [];
  for (const [k, l] of Object.entries(s.loadouts ?? {})) { const q = l.filter((x) => x.kind === kind && x.ref === ref).reduce((a, x) => a + x.qty, 0); if (q > 0) out.push({ key: k, label: holderName(s, k), qty: q }); }
  return out;
}

export function labelOf(s: Pick<GameData, 'machines' | 'contracts'>, kind: LoadKind, ref: string): { label: string; icon: string } {
  switch (kind) {
    case 'CHEM': { const [b, ph] = ref.split('|'); return { label: `${CHEMICAL_BY_ID[b as keyof typeof CHEMICAL_BY_ID]?.name ?? b} (${ph})`, icon: '🧴' }; }
    case 'CLOTH': return { label: `Tücher ${({ ROT: 'Rot', GELB: 'Gelb', BLAU: 'Blau', GRUEN: 'Grün' } as Record<string, string>)[ref] ?? ref}`, icon: { ROT: '🟥', GELB: '🟨', BLAU: '🟦', GRUEN: '🟩' }[ref] ?? '🧽' };
    case 'PSA': return { label: 'PSA-Set', icon: '🦺' };
    case 'TOOL': return { label: 'Kleinwerkzeug', icon: '🧰' };
    case 'KEY': return { label: `Schlüssel: ${s.contracts.find((c) => c.id === ref)?.offer.title ?? ref}`, icon: '🔑' };
    case 'MACHINE': return { label: s.machines.find((m) => m.id === ref)?.name ?? 'Gerät', icon: '⚙️' };
    case 'GEAR': return { label: GEAR_LOAD[ref]?.label ?? ref, icon: GEAR_LOAD[ref]?.icon ?? '🧹' };
    case 'SUP': return { label: SUP_BY_ID[ref]?.name ?? ref, icon: '🧩' };
    default: return { label: 'Reinigungswagen', icon: '🛒' };
  }
}

/** Prüft „Menge `item.qty` zu `key` hinzufügen“ (rein). */
export function checkLoad(s: GameData, key: string, item: LoadItem): Res {
  const h = parseHolder(key); const cap = holderCap(s, key); if (!h || !cap) return fail('Unbekannter Träger.');
  if (!Number.isFinite(item.qty) || item.qty <= 0) return fail('Menge muss größer 0 sein.');
  const v = h.kind === 'emp' ? undefined : s.fleet.find((x) => x.id === h.id);
  if (h.kind === 'emp' && isBulky(s, item)) return fail('Zu sperrig für den Rucksack – in das Fahrzeug oder aufs Dach laden.');
  if (h.kind === 'roof') {
    if (!isLongItem(item)) return fail('Aufs Dach gehören nur lange Leitern und Stangen.');
    if (!v || !hasRoofRack(v)) return fail('Kein Dachträger – erst einbauen.');
  }
  if (h.kind === 'veh' && v) {
    if (isLongItem(item) && v.vehicleClass === 'KOMBI') return fail(`Lange Leitern passen nicht in ${v.modelName} – Dachträger einbauen und aufs Dach laden.`);
    if (item.kind === 'MACHINE' && s.machines.find((m) => m.id === item.ref)?.requiresTransporter && !v.canCarryHeavyMachines) return fail(`${labelOf(s, 'MACHINE', item.ref).label} braucht einen Transporter mit Rampe.`);
    if ((item.kind === 'CART' || (item.kind === 'GEAR' && item.ref === 'CART')) && v.vehicleClass === 'KOMBI') return fail('Reinigungswagen brauchen einen Kastenwagen oder Transporter.');
  }
  const free = freeOf(s, item.kind, item.ref);
  if (item.qty > free + 1e-9) { const w = whereIs(s, item.kind, item.ref).filter((x) => x.key !== key); return fail(free <= 0 && w.length ? `${labelOf(s, item.kind, item.ref).label}: bereits verladen bei ${w.map((x) => x.label).join(', ')}.` : `Lager: nur ${free} ${labelOf(s, item.kind, item.ref).label} verfügbar.`); }
  const cur = s.loadouts[key] ?? [];
  if (h.kind === 'roof') {
    const used = cur.reduce((a, x) => a + x.qty, 0); if (used + item.qty > cap.slots + 1e-9) return fail(`Dach voll (${used}/${cap.slots} Slots).`);
    const kg = usage(cur, s.machines).kg + usage([item], s.machines).kg; if (kg > cap.kg + 1e-9) return fail(`Dachlast überschritten (max. ${cap.kg} kg).`);
    return { ok: true, message: '' };
  }
  const uniq = item.kind === 'MACHINE' || item.kind === 'KEY' || item.kind === 'PSA' || item.kind === 'TOOL';
  if (uniq && cur.some((x) => x.kind === item.kind && x.ref === item.ref)) return fail('Schon eingeladen.');
  const ex = cur.find((x) => x.kind === item.kind && x.ref === item.ref); const merged = ex ? cur.map((x) => (x === ex ? { ...x, qty: x.qty + item.qty } : x)) : [...cur, item];
  const base = ex ? cur.filter((x) => x !== ex) : cur; const addIt = ex ? { ...ex, qty: ex.qty + item.qty } : item; void merged;
  if (!fits(base, addIt, cap, s.machines)) { const u = usage(cur, s.machines); return fail(`Kein Platz (${u.slots}/${cap.slots} Slots · ${Math.round(u.kg)}/${cap.kg} kg).`); }
  return { ok: true, message: '' };
}
export function loadItem(d: GameData, key: string, item: LoadItem): Res {
  const c = checkLoad(d, key, item); if (!c.ok) return c;
  const cur = (d.loadouts[key] ?? []).map((x) => ({ ...x })); const ex = cur.find((x) => x.kind === item.kind && x.ref === item.ref);
  const q = item.kind === 'CHEM' || item.kind === 'SUP' ? r2(item.qty) : Math.round(item.qty);
  if (ex) ex.qty = r2(ex.qty + q); else cur.push({ ...item, qty: q });
  d.loadouts = { ...d.loadouts, [key]: cur }; const l = labelOf(d, item.kind, item.ref);
  return { ok: true, message: `${l.icon} ${q}× ${l.label} → ${holderName(d, key)}.` };
}
export function unloadItem(d: GameData, key: string, kind: LoadKind, ref: string, qty?: number): Res {
  const cur = (d.loadouts[key] ?? []).map((x) => ({ ...x })); const ex = cur.find((x) => x.kind === kind && x.ref === ref); if (!ex) return fail('Nicht verladen.');
  const q = qty == null || qty >= ex.qty - 1e-9 ? ex.qty : qty; ex.qty = r2(ex.qty - q); const next = cur.filter((x) => x.qty > 1e-9);
  d.loadouts = { ...d.loadouts, [key]: next }; const l = labelOf(d, kind, ref);
  return { ok: true, message: `${l.icon} ${r2(q)}× ${l.label} ← ${holderName(d, key)} (zurück ins Lager).` };
}
export function moveItem(d: GameData, from: string, kind: LoadKind, ref: string, qty: number, to: string): Res {
  const before = d.loadouts; const u = unloadItem(d, from, kind, ref, qty); if (!u.ok) return u;
  const r = loadItem(d, to, { kind, ref, qty }); if (!r.ok) { d.loadouts = before; return r; }
  return { ok: true, message: r.message };
}
export function clearHolder(d: GameData, key: string): Res { if (!(d.loadouts[key] ?? []).length) return fail('Schon leer.'); d.loadouts = { ...d.loadouts, [key]: [] }; return { ok: true, message: `${holderName(d, key)}: alles zurück ins Lager.` }; }

// ───────── Auto-Beladung ─────────
export interface AutoReport { loaded: number; missing: { label: string; reason: string }[] }
type Dest = 'emp' | 'veh' | 'roof';
function destOf(s: GameData, it: LoadItem, hasVeh: boolean): Dest {
  if (isLongItem(it)) return 'roof';
  if (it.kind === 'CHEM') return hasVeh ? 'veh' : 'emp';
  if (it.kind === 'MACHINE' || it.kind === 'CART' || it.kind === 'GEAR') return isBulky(s, it) ? 'veh' : 'emp';
  return 'emp';
}
const supItemsFor = (s: GameData, c: ActiveContract): LoadItem[] => (SUP_TASKS[taskForOffer(c.offer).id]?.items ?? []).filter((id) => isTracked(s, id) && supStock(s, id) > 0.04).map((id) => ({ kind: 'SUP' as const, ref: id, qty: 2 }));
function contractsOf(d: GameData, empIds: string[]): ActiveContract[] {
  const SH = ['FRUEH', 'TAG', 'SPAET', 'NACHT']; const set = new Set(empIds);
  return d.contracts.filter((c) => set.has(c.assignedEmployeeId) && !c.subcontractedToPartner).sort((a, b) => SH.indexOf(a.offer.requiredShift) - SH.indexOf(b.offer.requiredShift));
}
/** Automatisch aus dem Lager beladen: `only` = nur Fahrzeug/Dach, nur Rucksäcke oder alles. `replace` leert die Ziel-Träger vorher. */
export function autoLoad(d: GameData, scope: { vehicleId?: string | null; empIds: string[] }, only: 'all' | 'veh' | 'emp' = 'all', replace = true): AutoReport {
  const rep: AutoReport = { loaded: 0, missing: [] }; const veh = scope.vehicleId ? d.fleet.find((v) => v.id === scope.vehicleId) ?? null : null;
  if (replace) {
    const nl = { ...d.loadouts };
    if (only !== 'veh') for (const id of scope.empIds) nl[holderKey('emp', id)] = [];
    if (only !== 'emp' && veh) { nl[holderKey('veh', veh.id)] = []; nl[roofKey(veh.id)] = []; }
    d.loadouts = nl;
  }
  const empKeyOf = (id: string) => holderKey('emp', id);
  const put = (dest: Dest, e: Employee, it: LoadItem, label: string) => {
    if (dest === 'emp' && only === 'veh') return; if (dest !== 'emp' && only === 'emp') return;
    const key = dest === 'emp' ? empKeyOf(e.id) : dest === 'veh' ? (veh ? holderKey('veh', veh.id) : '') : (veh ? roofKey(veh.id) : '');
    if (!key) { rep.missing.push({ label, reason: 'Kein Fahrzeug' }); return; }
    const have = (d.loadouts[key] ?? []).find((x) => x.kind === it.kind && x.ref === it.ref); const stackable = it.kind === 'CHEM' || it.kind === 'CLOTH' || it.kind === 'SUP';
    if (have && (!stackable || have.qty >= it.qty - 1e-9)) return;
    const want = stackable ? r2(it.qty - (have?.qty ?? 0)) : it.qty; const free = freeOf(d, it.kind, it.ref);
    let q = Math.min(want, stackable ? free : Math.min(free, want)); if (it.kind === 'CHEM') q = Math.floor(q); // ganze Liter
    if (q <= 0) { const w = whereIs(d, it.kind, it.ref); rep.missing.push({ label, reason: w.length ? `schon bei ${w[0].label}` : 'nicht im Lager' }); return; }
    let r = loadItem(d, key, { ...it, qty: q });
    if (!r.ok && dest === 'emp' && veh && only !== 'emp' && !isLongItem(it)) r = loadItem(d, holderKey('veh', veh.id), { ...it, qty: q }); // Rucksack voll → Laderaum
    if (!r.ok && dest === 'roof' && veh && veh.vehicleClass !== 'KOMBI' && only !== 'emp') r = loadItem(d, holderKey('veh', veh.id), { ...it, qty: q }); // kein Dach-Slot → Laderaum
    if (r.ok) { rep.loaded++; if (q < want - 1e-9) rep.missing.push({ label, reason: `nur ${q} von ${want}` }); } else rep.missing.push({ label, reason: r.message });
  };
  const emps = new Map(d.employees.map((e) => [e.id, e] as const));
  for (const c of contractsOf(d, scope.empIds)) {
    const e = emps.get(c.assignedEmployeeId); if (!e) continue;
    const machineId = c.assignedMachineId && d.machines.some((m) => m.id === c.assignedMachineId && !m.brokenDown) ? c.assignedMachineId : null;
    const needs = buildNeeds(d, c, e, machineId);
    for (const { item } of itemsFor(needs, d.machines)) put(destOf(d, item, !!veh), e, item, labelOf(d, item.kind, item.ref).label);
    for (const it of supItemsFor(d, c)) put('emp', e, it, labelOf(d, 'SUP', it.ref).label);
  }
  return rep;
}
export const crewScope = (s: GameData, crew: FleetCrew) => ({ vehicleId: crew.vehicleId, empIds: crew.memberIds });
export const autoLoadMsg = (r: AutoReport): string => (r.missing.length ? `Verladen: ${r.loaded} Position(en) – offen: ${r.missing.slice(0, 4).map((m) => `${m.label} (${m.reason})`).join('; ')}${r.missing.length > 4 ? ` … +${r.missing.length - 4}` : ''}` : `Verladen: ${r.loaded} Position(en) – alles komplett.`);
export function autoLoadVehicle(d: GameData, vehicleId: string): Res & { report?: AutoReport } {
  const v = d.fleet.find((x) => x.id === vehicleId); if (!v) return fail('Fahrzeug nicht gefunden.');
  const cr = crewList(d).find((c) => c.vehicleId === vehicleId); const order = d.contracts.filter((c) => !c.subcontractedToPartner); const vm = assignVehicles(d, order);
  const emps = [...new Set([...(cr?.memberIds ?? []), ...order.filter((c) => vm.get(c.id)?.id === vehicleId).map((c) => c.assignedEmployeeId)])].filter((id) => d.employees.some((e) => e.id === id));
  const report = autoLoad(d, { vehicleId, empIds: emps }, 'veh'); return { ok: true, message: autoLoadMsg(report), report };
}
export function autoLoadEmployee(d: GameData, empId: string): Res & { report?: AutoReport } {
  if (!d.employees.some((e) => e.id === empId)) return fail('Mitarbeiter nicht gefunden.');
  const cr = crewList(d).find((c) => c.memberIds.includes(empId)); const report = autoLoad(d, { vehicleId: cr?.vehicleId ?? null, empIds: [empId] }, 'emp'); return { ok: true, message: autoLoadMsg(report), report };
}
export function autoLoadCrew(d: GameData, crewId: string): Res & { report?: AutoReport } {
  const cr = crewList(d).find((c) => c.id === crewId); if (!cr) return fail('Crew nicht gefunden.');
  const report = autoLoad(d, crewScope(d, cr), 'all'); return { ok: true, message: autoLoadMsg(report), report };
}

// ───────── Status ─────────
/** Übersetzt zusammengesetzte Beladungs-Meldungen (Listen mit deutschen Teilen) Stück für Stück. */
export function trLoad(tr: (s: string) => string, msg: string): string {
  const m1 = /^Verladen: (\d+) Position\(en\) – offen: (.*)$/.exec(msg);
  if (m1) { const more = / … \+(\d+)$/.exec(m1[2]); const body = more ? m1[2].slice(0, more.index) : m1[2]; return `${tr('Verladen: {n} Position(en) – offen:').replace('{n}', m1[1])} ${body.split('; ').map((x) => { const q = /^(.*) \((.*)\)$/.exec(x); return q ? `${tr(q[1])} (${tr(q[2])})` : tr(x); }).join('; ')}${more ? ` … +${more[1]}` : ''}`; }
  const m3 = /^(.+?) ([\d.,]+)× (.+) ([→←]) (.+?)(?: \(zurück ins Lager\))?\.$/.exec(msg);
  if (m3) return `${m3[1]} ${m3[2]}× ${tr(m3[3])} ${m3[4]} ${m3[5].replace(' (Dach)', ` (${tr('Dach')})`)}${msg.endsWith('(zurück ins Lager).') ? ` (${tr('zurück ins Lager')})` : ''}.`;
  const m2 = /^(Tücher fehlen|Inventar nicht eingeladen) \((.*)\)$/.exec(msg);
  if (m2) return `${tr(m2[1])} (${m2[2].split(', ').map((x) => tr(x)).join(', ')})`;
  return tr(msg);
}
export interface LoadStatus {
  contractId: string; mode: 'AUTO' | 'MANUAL'; emp: Employee | null; vehicle: FleetVehicle | null; needsLadder: boolean; ladderWhere: 'ROOF' | 'BODY' | 'NONE' | null;
  roof: { used: number; cap: number; rack: boolean }; body: { slots: number; capSlots: number; kg: number; capKg: number } | null;
  check: GearCheck | null; issues: string[]; ok: boolean;
}
/** Beladungs-Status für einen Auftrag (Planer): gleiche Quelle wie `visitInputs`. */
export function loadStatus(s: GameData, contractId: string): LoadStatus | null {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return null;
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId) ?? null; const veh = assignVehicles(s, [c]).get(c.id) ?? null; const manual = s.packMode === 'MANUAL';
  const base: LoadStatus = { contractId, mode: manual ? 'MANUAL' : 'AUTO', emp, vehicle: veh, needsLadder: false, ladderWhere: null, roof: { used: 0, cap: 0, rack: false }, body: null, check: null, issues: [], ok: true };
  if (!emp) return base;
  const machineId = c.assignedMachineId && s.machines.some((m) => m.id === c.assignedMachineId && !m.brokenDown) ? c.assignedMachineId : null; const needs = buildNeeds(s, c, emp, machineId);
  const needsLadder = (needs.gear ?? []).includes('LADDER'); let body: Loadout; let car: Loadout;
  if (manual) { body = s.loadouts[holderKey('emp', emp.id)] ?? []; car = manualCar(s, veh); } else { const pk = autoPack([needs], backpackCap(emp), veh ? vehicleCap(veh) : null, s.machines); body = pk.body; car = pk.car; }
  const rl = veh ? s.loadouts[roofKey(veh.id)] ?? [] : []; const vl = veh ? s.loadouts[holderKey('veh', veh.id)] ?? [] : [];
  const where: LoadStatus['ladderWhere'] = !needsLadder ? null : rl.some((x) => x.ref === 'LADDER') ? 'ROOF' : vl.some((x) => x.ref === 'LADDER') && veh?.vehicleClass !== 'KOMBI' ? 'BODY' : 'NONE';
  const check = checkGear(needs, body, car); const issues = [...check.issues];
  if (manual && needsLadder && where === 'NONE' && veh) issues.push(veh.vehicleClass === 'KOMBI' && !hasRoofRack(veh) ? `Leiter für Glas/Höhe: ${veh.modelName} hat keinen Dachträger` : 'Leiter für Glas/Höhe nicht verladen');
  if (manual && needsLadder && !veh) issues.push('Leiter für Glas/Höhe braucht ein Fahrzeug');
  const u = veh ? usage(vl, s.machines) : null; const cap = veh ? vehicleCap(veh) : null; const rc = veh ? roofCap(veh) : { slots: 0 };
  return { ...base, needsLadder, ladderWhere: where, roof: { used: rl.reduce((a, x) => a + x.qty, 0), cap: rc.slots, rack: !!veh && hasRoofRack(veh) }, body: u && cap ? { slots: u.slots, capSlots: cap.slots, kg: Math.round(u.kg), capKg: cap.kg } : null, check, issues, ok: issues.length === 0 };
}
export { ROOF_RACK };
