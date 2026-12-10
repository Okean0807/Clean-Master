/**
 * Spielstände (v1.5): Autosave + 4 manuelle Slots in localStorage (`clean-master-slots-v1`), Export/Import als JSON-Datei.
 * Alte Spielstände werden beim Laden mit Standardwerten für neue Felder ergänzt (`migrateData`).
 */
import { VEH_CLOTH_COLORS, VEH_GEAR_REFS, type VehGearItem } from '../engine/vehGear';
import { SKILLS, skillsForEmployee, ceilXp, skillPremium } from '../engine/skills';
import { ROLE_LIST } from '../engine/career';
import type { Employee, SkillState } from '../types/game';
import { legacyGoals } from '../engine/goals';
import { initialTax, legacyTax } from '../engine/tax';
import { initialGear, ensureLadders } from '../engine/gear';
import { initialSuppliers } from '../engine/suppliers';
import { initialWorks } from '../engine/betriebsrat';
import { plateOf } from '../engine/fleetOps';
import type { GameData } from '../types/state';
import { initialData, useGameStore } from './useGameStore';
import { useUiStore } from './useUiStore';
import { initialWorld } from '../engine/worldTypes';
import { initialComms } from '../engine/commsCore';
import { initialUnion } from '../engine/union';
import { initialCrew } from '../engine/crew';

export const SLOTS_KEY = 'clean-master-slots-v1';
export const SLOT_COUNT = 4;
export const SAVE_FORMAT = 'clean-master-save';
export const SAVE_VERSION = '1.27';

export interface SaveMeta { company: string; city: string; day: number; cash: number; reputation: number; savedAt: string; version: string }
export interface SaveSlot { meta: SaveMeta; data: GameData }
export interface SlotsFile { auto: SaveSlot | null; slots: (SaveSlot | null)[] }
export type SlotId = 'auto' | 0 | 1 | 2 | 3;

export const dataOf = (state: object): GameData => {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(state)) if (typeof v !== 'function') o[k] = v;
  return o as unknown as GameData;
};
export const metaOf = (d: GameData): SaveMeta => ({ company: d.setup?.companyName ?? '–', city: d.setup?.cityName ?? '–', day: d.day + 1, cash: Math.round(d.cash), reputation: Math.round(d.reputation), savedAt: new Date().toISOString(), version: SAVE_VERSION });

/** Ergänzt fehlende Felder (alte Spielstände) mit Standardwerten. */
export function migrateData(raw: Partial<GameData>): GameData {
  const base = initialData();
  const d = { ...base, ...raw } as GameData;
  d.founder = { ...base.founder, ...(raw.founder ?? {}) };
  for (const k of ['events', 'eventHistory', 'inspections', 'counters', 'ledger', 'shiftResults', 'employees', 'contracts', 'offers', 'invoices', 'zusatz', 'poaching', 'machines', 'chemicals', 'fleet', 'officeStaff', 'applicants', 'log'] as const) if (!Array.isArray(d[k])) (d as unknown as Record<string, unknown>)[k] = [];
  if (!d.customers || typeof d.customers !== 'object') d.customers = {};
  if (!d.market || typeof d.market !== 'object') d.market = {};
  if (typeof d.monthTravelWages !== 'number') d.monthTravelWages = 0;
  if (d.routeMode !== 'MANUAL') d.routeMode = 'AUTO';
  if (!Array.isArray(d.routeOrder)) d.routeOrder = [];
  if (d.packMode !== 'MANUAL') d.packMode = 'AUTO';
  if (!d.loadouts || typeof d.loadouts !== 'object') d.loadouts = {};
  if (typeof d.monthRouteMin !== 'number') d.monthRouteMin = 0;
  if (typeof d.teamClimate !== 'number') d.teamClimate = 60;
  d.world = { ...initialWorld(), ...(raw.world ?? {}) }; if (!Array.isArray(d.world.firms)) d.world.firms = []; if (!d.world.rel || typeof d.world.rel !== 'object') d.world.rel = {};
  d.comms = { ...initialComms(), ...(raw.comms ?? {}) }; if (!Array.isArray(d.comms.inbox)) d.comms.inbox = []; if (!Array.isArray(d.comms.history)) d.comms.history = [];
  if (!Array.isArray(d.training)) d.training = [];
  d.union = { ...initialUnion(), ...(raw.union ?? {}) };
  d.crew = { ...initialCrew(), ...(raw.crew ?? {}) }; if (!d.crew.bonds || typeof d.crew.bonds !== 'object') d.crew.bonds = {}; if (!Array.isArray(d.crew.swaps)) d.crew.swaps = []; if (!Array.isArray(d.crew.noted)) d.crew.noted = [];
  if (d.guidance !== 'EINSTEIGER' && d.guidance !== 'VOLL') d.guidance = 'AUTO';
  for (const e of d.employees) if (!Array.isArray(e.certificates)) e.certificates = ['BASIS'];
  // v1.8: Crews, Hersteller-Markt, Betriebsrat, Historie, Verkauf, Gesicht
  if (!Array.isArray(d.crews)) d.crews = [];
  d.crews = d.crews.filter((c) => c && Array.isArray(c.memberIds)).map((c) => ({ ...c, memberIds: c.memberIds.filter((id) => d.employees.some((e) => e.id === id)), vehicleId: c.vehicleId && d.fleet.some((v) => v.id === c.vehicleId) ? c.vehicleId : null, driverId: c.driverId && d.employees.some((e) => e.id === c.driverId) ? c.driverId : null }));
  d.suppliers = { ...initialSuppliers(), ...(raw.suppliers ?? {}) };
  for (const k of ['firms', 'releases', 'machines', 'news'] as const) if (!Array.isArray(d.suppliers[k])) (d.suppliers as unknown as Record<string, unknown>)[k] = initialSuppliers()[k];
  for (const k of ['priceIdx', 'shortage', 'chemGen'] as const) if (!d.suppliers[k] || typeof d.suppliers[k] !== 'object') (d.suppliers as unknown as Record<string, unknown>)[k] = {};
  if (!d.suppliers.firms.length) d.suppliers.firms = initialSuppliers().firms;
  d.works = { ...initialWorks(), ...(raw.works ?? {}) }; if (!Array.isArray(d.works.members)) d.works.members = []; if (!Array.isArray(d.works.history)) d.works.history = [];
  if (!Array.isArray(d.history)) d.history = [];
  if (!d.sold) d.sold = null;
  if (!d.founderFace) d.founderFace = null;
  if (!Array.isArray(d.renewals)) d.renewals = []; // v1.9
  if (!raw.tax || typeof raw.tax !== 'object') d.tax = legacyTax(d); // v1.11: Steuerjahr aus Historie ableiten
  else d.tax = { ...initialTax(), ...raw.tax };
  if (!raw.goals || typeof raw.goals !== 'object') d.goals = legacyGoals(d.day); // (Basis enthält schon {} → auf raw prüfen) // v1.10 (laufende Spiele ohne Nachzahlung)
  for (const v of d.fleet) { if (!Array.isArray(v.upgrades)) v.upgrades = []; if (!v.plate) v.plate = plateOf(v.id); if (typeof v.boughtDay !== 'number') v.boughtDay = d.day; }
  // v1.15: Inventar-Markt, Pakete (Kits)
  d.gear = { ...initialGear(d.day), ...(raw.gear ?? {}) }; if (!Array.isArray(d.gear.firms) || !d.gear.firms.length) d.gear.firms = initialGear(d.day).firms; if (!Array.isArray(d.gear.products) || !d.gear.products.length) d.gear.products = initialGear(d.day).products;
  ensureLadders(d.gear);
  for (const k of ['stock', 'wear'] as const) if (!d.gear[k] || typeof d.gear[k] !== 'object') d.gear[k] = {};
  for (const k of ['innovations', 'news'] as const) if (!Array.isArray(d.gear[k])) (d.gear as unknown as Record<string, unknown>)[k] = [];
  // v1.16: Rahmenverträge, Rückrufe, gesperrte/mangelhafte Produkte
  const g16 = d.gear!; if (!Array.isArray(g16.contracts)) g16.contracts = []; g16.contracts = g16.contracts.filter((c) => c && typeof c.productId === 'string' && g16.products.some((p) => p.id === c.productId)).map((c) => ({ ...c, packs: Math.max(1, Math.min(20, Number(c.packs) || 1)), every: Math.max(7, Math.min(56, Number(c.every) || 14)), nextDay: Number.isFinite(c.nextDay) ? c.nextDay : d.day + 7, fails: c.fails ?? 0, delivered: c.delivered ?? 0, spent: c.spent ?? 0, paused: !!c.paused })).slice(0, 4);
  if (!Array.isArray(g16.recalls)) g16.recalls = []; g16.recalls = g16.recalls.filter((r) => r && g16.products.some((p) => p.id === r.productId));
  if (!g16.banned || typeof g16.banned !== 'object') g16.banned = {}; for (const k of Object.keys(g16.banned)) if (!g16.products.some((p) => p.id === k)) delete g16.banned[k];
  g16.flagged = Array.isArray(g16.flagged) ? g16.flagged.filter((id) => g16.products.some((p) => p.id === id)) : [];
  // v1.20: Erfahrung/Anlagen/Rollen – deterministisch ergänzt, ungültige Werte bereinigt (keine Nachzahlungen)
  for (const e of d.employees) {
    const sk0 = e.skills as Partial<SkillState> | undefined; const valid = sk0 && sk0.xp && sk0.apt && SKILLS.every((id) => Number.isFinite(sk0.xp![id]) && [0, 1, 2].includes(sk0.apt![id] as number));
    if (!valid) e.skills = skillsForEmployee(e);
    else { const sk = e.skills!; for (const id of SKILLS) sk.xp[id] = Math.max(0, Math.min(ceilXp(sk.apt[id]), sk.xp[id])); sk.seen = Array.isArray(sk.seen) ? sk.seen.filter((id) => SKILLS.includes(id)) : []; if (!Number.isFinite(sk.paid)) sk.paid = skillPremium(sk); }
    if (e.role && !ROLE_LIST.includes(e.role)) e.role = undefined; if (e.employmentType === 'INHABER') { e.role = undefined; e.raiseWish = undefined; }
    if (e.raiseWish && !(Number.isFinite(e.raiseWish.day) && Number.isFinite(e.raiseWish.to))) e.raiseWish = undefined;
    e.contractLog = Array.isArray(e.contractLog) ? e.contractLog.filter((x) => x && Number.isFinite(x.day) && typeof x.text === 'string').slice(-8) : undefined;
    // v1.22: Anleitung/Gespräche/Prämien bereinigen
    if (e.employmentType === 'INHABER' || (e.mentorId && (e.mentorId === e.id || !d.employees.some((x) => x.id === e.mentorId)))) e.mentorId = undefined;
    for (const k of ['lastTalk', 'lastDeepTalk', 'lastBonusDay'] as const) if (e[k] !== undefined && !Number.isFinite(e[k])) e[k] = undefined;
    if (e.monthlyBonus !== undefined && !(Number.isFinite(e.monthlyBonus) && e.monthlyBonus >= 0)) e.monthlyBonus = 0;
  }
  // v1.23: Personalakte, Abwesenheit, Ziele, Benefits bereinigen (keine Nachzahlung)
  const nz = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  for (const e of d.employees) {
    e.discipline = Array.isArray(e.discipline) ? e.discipline.filter((x) => x && nz(x.day) && ['ERMAHNUNG', 'ABMAHNUNG', 'FREISTELLUNG'].includes(x.kind) && typeof x.reason === 'string').map((x) => ({ ...x, valid: x.valid !== false })).slice(-10) : undefined;
    for (const k of ['focusUntil', 'suspendedFrom', 'suspendedUntil', 'leaveFrom', 'leaveUntil', 'lastLeaveDay', 'hoursCap', 'hoursCapMonth', 'licensePending', 'lastFeedback', 'praisedDay', 'leavesDay'] as const) if (e[k] !== undefined && !nz(e[k])) e[k] = undefined;
    if (e.employmentType === 'INHABER') { e.suspendedUntil = e.leaveUntil = e.leavesDay = e.goal = e.pairWith = e.homeOfferId = undefined; }
    if (e.leaveWish && !nz(e.leaveWish.day)) e.leaveWish = undefined;
    if (e.goal && !(nz(e.goal.until) && nz(e.goal.xp0) && nz(e.goal.target) && SKILLS.includes(e.goal.skill))) e.goal = undefined;
    if (e.pairWith && !(nz(e.pairWith.until) && d.employees.some((x) => x.id === e.pairWith!.mentorId) && e.pairWith.mentorId !== e.id)) e.pairWith = undefined;
    if (e.homeOfferId && !d.contracts.some((c) => c.offer.id === e.homeOfferId && c.assignedEmployeeId === e.id)) e.homeOfferId = undefined;
    if (e.perks && typeof e.perks === 'object') { if (e.perks.commuteNext !== undefined && !nz(e.perks.commuteNext)) e.perks.commuteNext = undefined; if (e.perks.voucherMonth !== undefined && !nz(e.perks.voucherMonth)) e.perks.voucherMonth = undefined; e.perks.gear = e.perks.gear === true ? true : undefined; } else e.perks = undefined;
    e.controls = Array.isArray(e.controls) ? e.controls.filter(nz).slice(-6) : undefined;
    if (e.leavesDay === undefined) e.leaveKind = undefined; else if (!['ORDENTLICH', 'PROBEZEIT', 'AUFHEBUNG'].includes(e.leaveKind as string)) e.leaveKind = 'ORDENTLICH';
  }
  if (d.crew && d.crew.apart !== undefined) d.crew.apart = Array.isArray(d.crew.apart) ? d.crew.apart.filter((k) => typeof k === 'string' && k.includes('|')) : undefined;
  for (const e of d.employees) { const m = e.mentorId ? d.employees.find((x) => x.id === e.mentorId) : undefined; if (m && m.mentorId === e.id) e.mentorId = undefined; }
  // v1.17: Betrugsversuche (alte Stände: leer; ungültige Einträge entfernt)
  if (d.fraud && typeof d.fraud === 'object') { const fr = d.fraud; fr.cases = Array.isArray(fr.cases) ? fr.cases.filter((c) => c && typeof c.id === 'string' && Number.isFinite(c.amount) && (c.status === 'OPEN' || c.status === 'DONE')).map((c) => ({ ...c, clues: Array.isArray(c.clues) ? c.clues : [] })) : []; for (const k of ['victims', 'saved', 'lost', 'reported'] as const) if (!Number.isFinite(fr[k])) fr[k] = 0; fr.trained = !!fr.trained; fr.insured = !!fr.insured; if (!fr.insured) fr.nextPremium = undefined; else if (!Number.isFinite(fr.nextPremium)) fr.nextPremium = d.day + 30; for (const k of ['refunded', 'premiums'] as const) if (!Number.isFinite(fr[k])) fr[k] = 0; if (!Number.isFinite(fr.lastCase)) fr.lastCase = -99; } else d.fraud = undefined;
  // v1.26: Dynamik – Kundenleben, Herausforderungen, Chronik, Stil, Frust, Nachbar-Leiter (alle optional; keine Nachzahlung)
  { const L = d.life; if (L && typeof L === 'object') { const n = (v: unknown, def: number) => (Number.isFinite(v) ? (v as number) : def); L.last = L.last && typeof L.last === 'object' ? Object.fromEntries(Object.entries(L.last).filter(([, v]) => Number.isFinite(v))) : {}; L.strikes = L.strikes && typeof L.strikes === 'object' ? Object.fromEntries(Object.entries(L.strikes).filter(([, v]) => Number.isFinite(v))) : {}; L.lastUrgent = n(L.lastUrgent, -99); for (const k of ['urgentDone', 'urgentFail', 'kept', 'lost', 'expanded', 'seq'] as const) L[k] = n(L[k], 0); } else d.life = undefined;
    const C = d.challenge; if (C && typeof C === 'object') { C.history = Array.isArray(C.history) ? C.history.filter((h) => h && ['PRUEFWELLE', 'PERSONALMANGEL', 'MATERIAL'].includes(h.id)).slice(-12) : []; C.lastEnd = Number.isFinite(C.lastEnd) ? C.lastEnd : 0; C.won = Number.isFinite(C.won) ? C.won : 0; C.lost = Number.isFinite(C.lost) ? C.lost : 0; if (C.current && !(['PRUEFWELLE', 'PERSONALMANGEL', 'MATERIAL'].includes(C.current.id) && ['OFFER', 'RUN'].includes(C.current.status) && Number.isFinite(C.current.end) && Number.isFinite(C.current.offerUntil))) C.current = undefined; } else d.challenge = undefined;
    d.chronicle = Array.isArray(d.chronicle) ? d.chronicle.filter((x) => x && Number.isFinite(x.day) && typeof x.text === 'string' && ['GOOD', 'BAD', 'RISK', 'NEUTRAL'].includes(x.tone)).slice(-80) : undefined;
    d.summary = undefined; // wird beim nächsten Vorlauf neu berechnet
    if (d.style && !['MARGE', 'TEAM'].includes(d.style.id)) d.style = undefined;
    d.events = (d.events ?? []).filter((e) => e.kind !== 'LIFE' || ['EXPAND', 'RATE', 'GRUMBLE', 'URGENT'].includes(e.lifeKind as string));
    for (const e of d.employees) { if (e.frustration !== undefined) e.frustration = Number.isFinite(e.frustration) ? Math.min(100, Math.max(0, e.frustration)) : undefined; if (!e.lastUse || typeof e.lastUse !== 'object') e.lastUse = Object.fromEntries(SKILLS.map((id) => [id, d.day])) as Employee['lastUse']; if (e.bloomed !== undefined && !Number.isFinite(e.bloomed)) e.bloomed = undefined; }
    if (d.boss) { d.boss.peers = Array.isArray(d.boss.peers) ? d.boss.peers.filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.rel)).slice(0, 4) : undefined; if (!Number.isFinite(d.boss.aidDay)) d.boss.aidDay = undefined; if (!Number.isFinite(d.boss.lastPeer)) d.boss.lastPeer = undefined; } }
  // v1.18: eigene Raum-Reihenfolge nur als String-Liste behalten
  d.contracts = (d.contracts ?? []).map((c) => (c.roomOrder !== undefined && !(Array.isArray(c.roomOrder) && c.roomOrder.every((n) => typeof n === 'string')) ? { ...c, roomOrder: undefined } : c));
  if (!Array.isArray(d.kits)) d.kits = []; d.kits = d.kits.filter((k) => k && Array.isArray(k.machineIds)).map((k) => ({ ...k, vehicleId: k.vehicleId && d.fleet.some((v) => v.id === k.vehicleId) ? k.vehicleId : null, crewId: k.crewId && (d.crews ?? []).some((c) => c.id === k.crewId) ? k.crewId : null }));
  // v1.21: Fahrzeug-Inventar bereinigen (nur vorhandene Fahrzeuge, gültige Arten/Referenzen, Mengen 1–12), Live-Umplanung zurücksetzen, Konzernstufe
  if (d.vehGear && typeof d.vehGear === 'object') {
    const ids = new Set(d.fleet.map((v) => v.id)); const clean: Record<string, VehGearItem[]> = {};
    for (const [vid, list] of Object.entries(d.vehGear)) { if (!ids.has(vid) || !Array.isArray(list)) continue; const out: VehGearItem[] = []; for (const it of list) { if (!it || !['GEAR', 'CLOTH', 'PSA'].includes(it.kind) || typeof it.ref !== 'string' || !Number.isFinite(it.qty)) continue; if (it.kind === 'GEAR' && !VEH_GEAR_REFS.includes(it.ref as never)) continue; if (it.kind === 'CLOTH' && !VEH_CLOTH_COLORS.includes(it.ref as never)) continue; if (out.some((x) => x.kind === it.kind && x.ref === it.ref)) continue; out.push({ kind: it.kind, ref: it.kind === 'PSA' ? 'set' : it.ref, qty: Math.max(1, Math.min(12, Math.floor(it.qty))) }); } if (out.length) clean[vid] = out; }
    d.vehGear = clean;
  } else d.vehGear = {};
  d.contracts = d.contracts.map((c) => { if (!c.liveOrder && c.liveSwitch === undefined && !c.micro) return c; const { liveOrder: _o, liveSwitch: _w, micro: _m, ...rest } = c; return rest as typeof c; });
  if (d.boss) { const lv = d.boss.level; if (lv !== undefined && ![1, 2, 3, 4, 5].includes(lv)) d.boss.level = 1; if ((d.boss.level ?? 1) >= 5) { d.boss.board = Number.isFinite(d.boss.board) ? Math.max(0, Math.min(100, d.boss.board!)) : 60; d.boss.branches = Number.isFinite(d.boss.branches) ? Math.max(0, Math.floor(d.boss.branches!)) : 0; } }
  d.history = d.history ?? [];
  return d;
}

const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export function readSlots(): SlotsFile {
  const empty: SlotsFile = { auto: null, slots: Array.from({ length: SLOT_COUNT }, () => null) };
  try {
    const raw = storage()?.getItem(SLOTS_KEY);
    if (!raw) return empty;
    const j = JSON.parse(raw) as Partial<SlotsFile>;
    return { auto: j.auto ?? null, slots: Array.from({ length: SLOT_COUNT }, (_, i) => j.slots?.[i] ?? null) };
  } catch { return empty; }
}
function writeFile(f: SlotsFile): { ok: boolean; error?: string } {
  try { storage()?.setItem(SLOTS_KEY, JSON.stringify(f)); return { ok: true }; } catch (e) { return { ok: false, error: `Speicher voll oder gesperrt (${(e as Error).message})` }; }
}
export function saveToSlot(id: SlotId, data: GameData): { ok: boolean; error?: string } {
  if (!data.setup) return { ok: false, error: 'Kein laufendes Spiel zum Speichern.' };
  const f = readSlots();
  const slot: SaveSlot = { meta: metaOf(data), data: JSON.parse(JSON.stringify(data)) };
  if (id === 'auto') f.auto = slot; else f.slots[id] = slot;
  return writeFile(f);
}
export function deleteSlot(id: SlotId) {
  const f = readSlots();
  if (id === 'auto') f.auto = null; else f.slots[id] = null;
  return writeFile(f);
}
export function loadSlot(id: SlotId): { ok: boolean; error?: string } {
  const f = readSlots();
  const slot = id === 'auto' ? f.auto : f.slots[id];
  if (!slot) return { ok: false, error: 'Dieser Slot ist leer.' };
  return loadData(slot.data);
}
export function loadData(raw: Partial<GameData>): { ok: boolean; error?: string } {
  if (!raw || typeof raw !== 'object' || !raw.setup) return { ok: false, error: 'Kein gültiger Spielstand (Firmen-Setup fehlt).' };
  useGameStore.setState(migrateData(raw));
  useUiStore.getState().setScreen('game');
  return { ok: true };
}

export function exportJson(data: GameData): string {
  return JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, meta: metaOf(data), data }, null, 1);
}
export function parseImport(text: string): { ok: true; slot: SaveSlot } | { ok: false; error: string } {
  let j: { format?: string; meta?: SaveMeta; data?: GameData };
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'Datei ist kein gültiges JSON.' }; }
  if (j.format !== SAVE_FORMAT || !j.data) return { ok: false, error: 'Unbekanntes Dateiformat (erwartet: Clean-Master-Spielstand).' };
  if (!j.data.setup) return { ok: false, error: 'Der Spielstand enthält kein Firmen-Setup.' };
  const data = migrateData(j.data);
  return { ok: true, slot: { meta: { ...metaOf(data), ...(j.meta ?? {}) }, data } };
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Autosave: schreibt nach jeder Schicht (entprellt) in den Autosave-Slot. Gibt die Abmelde-Funktion zurück. */
export function startAutosave(): () => void {
  let last = '';
  return useGameStore.subscribe((s) => {
    if (!s.setup) return;
    const key = `${s.day}-${s.shift}`;
    if (key === last) return;
    last = key;
    clearTimeout(timer);
    timer = setTimeout(() => saveToSlot('auto', dataOf(useGameStore.getState())), 600);
  });
}
