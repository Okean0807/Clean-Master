/**
 * v1.38: Einsatzplan & Disposition (Büro → Kalender). Reine Funktionen auf `GameData`; die Daten bleiben beim Vertrag (`scheduledDays`,
 * `plannedDay`, `offer.requiredShift`, `assignedEmployeeId`, `crewId`, `assignedMachineId`, `subs`) – der Kalender ist nur die Bedienoberfläche.
 */
import { chemCheck } from './stockCheck';
import { SKILLS, crewCoord } from './bidPlan';
import type { ActiveContract, Employee, ShiftType } from '../types/game';
import type { GameData } from '../types/state';
import { absentOf, ABSENCE_LABEL, type Absence } from './absence';
import { trainingOf } from './training';
import { fitFor } from './staffHub';
import { validateAssignment } from './tenderEngine';
import { crewList, assignVehicles, type FleetCrew } from './fleetOps';
import { fillVehGear, vehStatus, setVehGear } from './vehGear';
import { reqLines, hasReq, machineIsBase, type ReqLine } from './serviceReq';
import { isSpecialCat } from './gear';
import { GEAR_LOAD } from './loadout';
import { buildNeeds, estimateHours } from './simulation';
import { oneOffDay } from './planDue';
import { plannedId } from './rotationCore';
import { quickChemBuy, type QuickBuy } from './restock';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { coordOf } from './crewVisit';
import { checkProduct, selOf, type CompatIssue } from './chemCompat';

export type R = { ok: boolean; message: string };
const bad = (message: string): R => ({ ok: false, message }); const good = (message: string): R => ({ ok: true, message });
export const SLOT_ORDER: ShiftType[] = ['FRUEH', 'TAG', 'SPAET'];
export const SLOT_LABEL: Record<ShiftType, string> = { FRUEH: 'Früh', TAG: 'Tag', SPAET: 'Abend' };
export const SLOT_ICON: Record<ShiftType, string> = { FRUEH: '🌅', TAG: '☀️', SPAET: '🌙' };
export const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const MAX_FOUNDER_LEAVE = 14;
export const ONEOFF_HORIZON = 21; // Einzelauftrag: höchstens so viele Tage im Voraus (Notdienst: 1)

export type AbsKind = Absence | 'KURS';
export function absenceOn(s: GameData, e: Employee, day: number): { kind: AbsKind; label: string } | null {
  const a = absentOf(e, day); if (a) return { kind: a, label: a === 'URLAUB' ? 'Urlaub' : a === 'KRANK' ? 'Krank (eAU)' : a === 'ARBEITSUNFALL' ? 'Arbeitsunfall' : a === 'BERUFSSCHULE' ? 'Berufsschule' : 'Freigestellt' };
  if (trainingOf(s, e.id, day)) return { kind: 'KURS', label: 'Weiterbildung' };
  return null;
}
export const isOneOff = (c: ActiveContract) => c.offer.frequencyPerWeek === 0;
/** Findet der Einsatz an `day` statt? (Einzelaufträge am geplanten Tag bzw. heute) */
/** v1.62.3: EINE Quelle für „nächster Einsatz“ (Was jetzt?, Tour, Kalender, Bereitschaft). `from` = erster Suchtag (Index), nur besetzte Verträge. */
export function getNextScheduledJob(s: GameData, from: number = s.day, horizon = 14): { day: number; contract: ActiveContract } | null {
  const cur = SLOT_ORDER.indexOf(s.shift); // v1.62.5: heute zählen nur noch nicht vorbeigegangene Slots (gleiche Quelle für Heute/Kalender/Bereitschaft)
  for (let d = from; d < from + horizon; d++) { const c = s.contracts.find((x) => x.assignedEmployeeId && dueOn(s, x, d) && (d !== s.day || SLOT_ORDER.indexOf(x.offer.requiredShift) >= cur)); if (c) return { day: d, contract: c }; }
  return null;
}
export const dueOn = (s: GameData, c: ActiveContract, day: number): boolean => !c.subcontractedToPartner && (isOneOff(c) ? day === oneOffDay(c, s.day) : c.scheduledDays.includes(day % 7));
/** Wer arbeitet an `day` tatsächlich: Tagesvertretung vor Stammkraft. */
/** v1.49: Gesamtes Einsatzteam (Ausführende/r zuerst, dann Crew-Mitglieder als Helfer). Ohne Crew nur die ausführende Person. */
export function teamOn(s: GameData, c: ActiveContract, day: number): { emp: Employee; role: 'LEAD' | 'HELPER' }[] {
  const lead = workerOn(s, c, day); const out: { emp: Employee; role: 'LEAD' | 'HELPER' }[] = lead ? [{ emp: lead, role: 'LEAD' }] : [];
  const crew = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId) : undefined;
  if (crew && !c.subs?.[day]) for (const id of crew.memberIds) { const e = s.employees.find((x) => x.id === id); if (e && e.id !== lead?.id) out.push({ emp: e, role: 'HELPER' }); }
  return out;
}
export const workerOn = (s: GameData, c: ActiveContract, day: number): Employee | undefined => s.employees.find((e) => e.id === plannedId(c, day));

export interface OpenItem { contract: ActiveContract; reasons: string[]; urgent: boolean }
/** Angenommene, aber nicht (vollständig) eingeplante Aufträge. */
export function openItems(s: GameData): OpenItem[] {
  const out: OpenItem[] = [];
  for (const c of s.contracts) {
    if (c.subcontractedToPartner) continue; const reasons: string[] = [];
    if (!c.assignedEmployeeId || !s.employees.some((e) => e.id === c.assignedEmployeeId)) reasons.push('Niemand zugewiesen');
    if (isOneOff(c)) { if (c.plannedDay === undefined) reasons.push('Termin offen'); }
    else if (c.scheduledDays.length !== c.offer.frequencyPerWeek) reasons.push(`Tage ${c.scheduledDays.length}/${c.offer.frequencyPerWeek}`);
    if (reasons.length) out.push({ contract: c, reasons, urgent: c.offer.isUrgentNotdienst || !c.assignedEmployeeId });
  }
  return out.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

export interface SubNeed { contract: ActiveContract; day: number; emp: Employee; why: string }
/** Geplante Einsätze in [from, from+horizon), bei denen die eingeteilte Person fehlt und keine Vertretung gesetzt ist. */
export function subNeeds(s: GameData, from = s.day, horizon = 14): SubNeed[] {
  const out: SubNeed[] = [];
  for (let d = from; d < from + horizon; d++) for (const c of s.contracts) {
    if (!dueOn(s, c, d) || !c.assignedEmployeeId) continue;
    const w = workerOn(s, c, d); if (!w) continue; const a = absenceOn(s, w, d);
    if (a) out.push({ contract: c, day: d, emp: w, why: a.label });
  }
  return out;
}
export const subNeedOf = (s: GameData, contractId: string, day: number) => subNeeds(s, day, 1).find((x) => x.contract.id === contractId);

export interface Cand { emp: Employee; score: number; load: number; err: string | null; absent: string | null; isFounder: boolean }
/** Mögliche Vertretung/Besetzung an `day`, sortiert nach Eignung und Auslastung. */
export function candidatesFor(s: GameData, contractId: string, day: number, exclude: string[] = []): Cand[] {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return [];
  return s.employees.filter((e) => !exclude.includes(e.id)).map((emp) => {
    const a = absenceOn(s, emp, day); const others = s.contracts.filter((x) => x.id !== c.id && dueOn(s, x, day) && teamOn(s, x, day).some((m) => m.emp.id === emp.id));
    const clash = others.find((x) => x.offer.requiredShift === c.offer.requiredShift);
    let err: string | null = a ? `${emp.name}: ${a.kind === 'KURS' ? `Im Kurs am Tag ${day + 1}` : a.label}` : clash ? `${emp.name} ist in diesem Slot schon bei „${clash.offer.title}“ eingeteilt.` : null;
    if (!err && emp.exhaustion >= 95) err = `${emp.name} ist erschöpft.`;
    if (!err && c.offer.requiresRki && !emp.certificates.includes('RKI')) err = `${emp.name}: kein RKI-Zertifikat.`;
    if (!err && c.offer.requiresHeightCert && !emp.certificates.includes('HOEHENARBEIT')) err = `${emp.name}: kein Höhenschein.`;
    return { emp, score: fitFor(s, emp, c.offer, { contractId }).score, load: others.length, err, absent: a ? (a.kind === 'KURS' ? `Im Kurs am Tag ${day + 1}` : a.label) : null, isFounder: emp.employmentType === 'INHABER' };
  }).sort((a, b) => Number(!!a.err) - Number(!!b.err) || b.score - a.score + (a.load - b.load) * 4 || (a.emp.id < b.emp.id ? -1 : 1));
}

/** Tagesvertretung setzen (`empId` = null löscht sie). Der Wochenplan des Vertrags bleibt unverändert. */
export function setSubstitute(s: GameData, contractId: string, day: number, empId: string | null): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  if (!Number.isInteger(day) || day < s.day) return bad('Vertretung nur für heute oder später.');
  if (!dueOn(s, c, day)) return bad('An diesem Tag ist kein Einsatz geplant.');
  if (empId === null) { if (c.subs) { delete c.subs[day]; if (!Object.keys(c.subs).length) delete c.subs; } return good('Vertretung entfernt – die Stammkraft ist wieder eingeteilt.'); }
  const cand = candidatesFor(s, contractId, day).find((x) => x.emp.id === empId); if (!cand) return bad('Person nicht gefunden.');
  if (cand.err) return bad(cand.err);
  c.subs = { ...(c.subs ?? {}), [day]: empId };
  for (const k of Object.keys(c.subs)) if (Number(k) < s.day) delete c.subs[Number(k)];
  return good(`${cand.emp.name} vertritt am Tag ${day + 1} bei „${c.offer.title}“ (nur dieser Tag, Inventar und Route bleiben).`);
}

export interface PlanInput { contractId: string; slot?: ShiftType; days?: number[]; plannedDay?: number; employeeIds: string[] }
/** Einsatzplan speichern: Slot, Wochentage bzw. Termin, ein oder mehrere Personen (erste = ausführende Person). */
export function planContract(s: GameData, p: PlanInput): R {
  const c = s.contracts.find((x) => x.id === p.contractId); if (!c) return bad('Vertrag nicht gefunden.');
  if (c.subcontractedToPartner) return bad('Der Auftrag läuft über eine Partner-Firma.');
  const ids = [...new Set(p.employeeIds)]; if (!ids.length) return bad('Wähle mindestens eine Person.');
  if (ids.length > 4) return bad('Höchstens 4 Personen je Einsatz.');
  const emps = ids.map((id) => s.employees.find((e) => e.id === id)); if (emps.some((e) => !e)) return bad('Person nicht gefunden.');
  const slot = p.slot ?? c.offer.requiredShift; if (!SLOT_ORDER.includes(slot)) return bad('Ungültiger Slot.');
  const one = isOneOff(c); let days = c.scheduledDays; let plannedDay = c.plannedDay;
  if (one) {
    const d = p.plannedDay ?? c.plannedDay ?? s.day; if (!Number.isInteger(d) || d < s.day) return bad('Termin muss heute oder später liegen.');
    const lim = c.offer.isUrgentNotdienst ? s.day + 1 : s.day + ONEOFF_HORIZON;
    if (d > lim) return bad(c.offer.isUrgentNotdienst ? 'Notdienst: spätestens morgen.' : `Frist: höchstens ${ONEOFF_HORIZON} Tage im Voraus.`);
    plannedDay = d;
  } else {
    days = [...new Set(p.days ?? c.scheduledDays)].sort((a, b) => a - b);
    if (days.some((x) => !Number.isInteger(x) || x < 0 || x > 6)) return bad('Ungültiger Wochentag.');
    if (days.length !== c.offer.frequencyPerWeek) return bad(`Der Vertrag verlangt ${c.offer.frequencyPerWeek} Einsatztage pro Woche (gewählt: ${days.length}).`);
  }
  const lead = emps[0]!;
  // Prüfung der ausführenden Person (Zertifikate, Doppelbelegung im neuen Slot/auf neuen Tagen, Minijob)
  const s2 = { ...s, contracts: s.contracts.filter((x) => x.id !== c.id) } as GameData;
  const err = validateAssignment(s2, { ...c.offer, requiredShift: slot }, { employeeId: lead.id, machineId: c.assignedMachineId, brandId: c.selectedBrand, pricingPackage: c.pricingPackage, scheduledDays: one ? [] : days });
  if (err) return bad(err);
  const checkDays = one ? [plannedDay!] : Array.from({ length: 14 }, (_, i) => s.day + i).filter((d) => days.includes(d % 7));
  const warn: string[] = [];
  for (const e of emps as Employee[]) {
    const hit = checkDays.find((d) => absenceOn(s, e, d));
    if (hit !== undefined) { const a = absenceOn(s, e, hit)!; if (one) return bad(`${e.name}: ${a.kind === 'KURS' ? 'In einem Kurs' : a.label} am Tag ${hit + 1} – bitte anderen Tag oder andere Person wählen.`); warn.push(`${e.name}: ${a.label} am Tag ${hit + 1} (Vertretung nötig)`); }
    if (e.id !== lead.id) {
      const clash = s2.contracts.find((x) => !x.subcontractedToPartner && x.assignedEmployeeId === e.id && x.offer.requiredShift === slot && (one ? false : x.scheduledDays.some((d) => days.includes(d))));
      if (clash) return bad(`${e.name} ist in diesem Slot schon bei „${clash.offer.title}“ eingeteilt.`);
      if (e.exhaustion >= 95) return bad(`${e.name} ist erschöpft.`);
    }
  }
  // Crew: ab 2 Personen eine Einsatz-Crew (Eingespieltheit/Mehrpersonen-Einsatz laufen über die bestehende Crew-Logik)
  const planId = `plan_${c.id}`; s.crews ??= [];
  if (ids.length >= 2) {
    const old = crewList(s).find((x) => x.id === planId);
    for (const e of ids) { const other = crewList(s).find((x) => x.id !== planId && x.memberIds.includes(e)); if (other) return bad(`${s.employees.find((x) => x.id === e)!.name} gehört schon zur Crew „${other.name}“ – dort ganze Crew zuweisen.`); }
    const crew: FleetCrew = { ...(old ?? { id: planId, name: `Einsatz · ${c.offer.clientName}`, vehicleId: null, driverId: lead.id, memberIds: [] }), memberIds: ids, leaderId: lead.id, driverId: lead.id, sig: undefined };
    s.crews = old ? s.crews.map((x) => (x.id === planId ? crew : x)) : [...s.crews, crew]; c.crewId = planId;
  } else {
    if (c.crewId === planId || crewList(s).some((x) => x.id === planId)) s.crews = s.crews.filter((x) => x.id !== planId);
    delete c.crewId;
  }
  c.assignedEmployeeId = lead.id; c.offer = { ...c.offer, requiredShift: slot };
  if (one) c.plannedDay = plannedDay; else c.scheduledDays = days;
  const est = estimateHours(c.offer, lead, c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined);
  const hrs = ids.length >= 2 ? est / Math.max(1, ids.length * coordOf(ids.length, true, 0)) : est;
  return good(`${c.offer.title}: ${one ? `Tag ${plannedDay! + 1}` : days.map((d) => WD[d]).join(' ')} · ${SLOT_LABEL[slot]} · ${emps.map((e) => e!.name.split(' ')[0]).join(' + ')} (ca. ${hrs.toFixed(1)} h).${warn.length ? ` ⚠ ${warn.join('; ')}` : ''}`);
}
/** v1.42: im Angebot zugesagte Dauer (Personenstunden / vor Ort) – Vergleichswert für die Disposition. */
export function promisedFor(s: GameData, c: ActiveContract): { persons: number; personHours: number; onSite: number } | null {
  const pl = c.plan; if (!pl) return null;
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
  const personHours = pl.promisedHours ?? Math.round((estimateHours(c.offer, undefined, m) / SKILLS[pl.skill].speed) * 10) / 10;
  const onSite = pl.onSiteHours ?? personHours / (pl.persons * crewCoord(pl.persons));
  return { persons: pl.persons, personHours, onSite };
}
/** Geschätzte Einsatzdauer mit n Personen (Anzeige im Planer). */
export function estimateFor(s: GameData, c: ActiveContract, lead: Employee | undefined, n: number): number {
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined; const h = estimateHours(c.offer, lead, m);
  return n >= 2 ? h / Math.max(1, n * coordOf(n, true, 0)) : h;
}

export interface Equip { machines: { id: string; name: string; ok: boolean; why?: string }[]; machineId: string | null; chem: { name: string; need: number; stock: number; /** v1.52: Direktkauf-Vorschlag, wenn der Bestand nicht reicht */ buy?: QuickBuy }; rki?: { have: boolean }; vehicle: { id: string; name: string } | null; vehGearShort: string[]; warnings: string[]; /** v1.59: Verträglichkeit des gewählten Produkts */ chemIssues?: CompatIssue[]; chemSel?: string; /** v1.41: Pflicht-/Empfohlen-Ausstattung der Auftragsart */ reqs: ReqLine[] }
/** Ausstattung & Fahrzeug für einen Vertrag (nur Lesen). */
export function equipmentFor(s: GameData, c: ActiveContract): Equip {
  const lead = s.employees.find((e) => e.id === c.assignedEmployeeId) ?? s.employees[0];
  const warnings: string[] = []; const ph = c.selectedPh; const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const used = new Set(s.contracts.filter((x) => x.id !== c.id && x.assignedMachineId && x.offer.requiredShift === c.offer.requiredShift && x.scheduledDays.some((d) => c.scheduledDays.includes(d))).map((x) => x.assignedMachineId!));
  const machines = s.machines.map((m) => { const suit = m.suitableServices.includes(c.offer.serviceType); const why = m.brokenDown ? 'defekt' : !suit ? 'ungeeignet' : used.has(m.id) ? 'belegt' : undefined; return { id: m.id, name: m.name, ok: !why, why }; });
  const cc = chemCheck(s, c, lead); const need = cc.need, stock = cc.stock; // v1.49: gleiche Regel wie Kalender/Bereitschaft/Simulation
  if (cc.level === 'LEER') warnings.push(stock <= 0 ? `Kein ${brand?.name ?? 'Reinigungsmittel'} (${ph}) im Lager` : `${brand?.name ?? 'Chemie'}: nur ${stock.toFixed(1)} l, benötigt ${need.toFixed(1)} l`);
  let rki: Equip['rki']; if (c.offer.requiresRki) { const have = s.chemicals.some((x) => x.litersRemaining > 0 && CHEMICAL_BY_ID[x.brandId]?.disinfectionRki); rki = { have }; if (!have) warnings.push('Kein RKI-Desinfektionsmittel im Lager'); else if (!brand?.disinfectionRki) warnings.push('Gewähltes Mittel ist nicht RKI-gelistet – RKI-Mittel wählen'); }
  if (c.offer.serviceType !== 'HAUSHALT' && !c.assignedMachineId && machines.some((m) => m.ok)) warnings.push('Kein Gerät zugewiesen – Handarbeit dauert länger');
  else if (!c.assignedMachineId && !machines.length) warnings.push('Keine Geräte im Lager');
  if (c.assignedMachineId) { const m = s.machines.find((x) => x.id === c.assignedMachineId); if (!m) warnings.push('Zugewiesenes Gerät fehlt im Lager'); else if (m.brokenDown) warnings.push(`${m.name} ist defekt`); }
  const veh = s.fleet.length ? assignVehicles(s, [c]).get(c.id) ?? null : null;
  const short = veh ? vehStatus(s, veh.id).filter((x) => !x.ok).map((x) => `${x.item.ref} ×${x.short}`) : [];
  if (!s.fleet.length) warnings.push('Kein Fahrzeug – Anfahrt zu Fuß/ÖPNV');
  if (short.length) warnings.push(`Fahrzeug-Inventar fehlt im Lager: ${short.join(', ')}`);
  const reqs = reqLines(s, c.offer.serviceType);
  for (const l of reqs) if (l.kind === 'MUST' && !l.have) warnings.unshift(`Pflicht fehlt: ${l.name}`);
  const csel = selOf(s, c.id); const chemIssues = csel ? checkProduct(csel.p, c.offer, { shop: csel.shop, machine: c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined, entsch: s.chemx?.entsch }) : [];
  for (const i of chemIssues) if (i.level !== 'INFO') warnings.unshift(`🧪 ${i.text}`);
  return { chemIssues, chemSel: s.chemx?.sel?.[c.id], reqs, machines, machineId: c.assignedMachineId, chem: { name: brand?.name ?? c.selectedBrand, need, stock, buy: cc.level !== 'OK' && brand ? quickChemBuy(s, c.selectedBrand, c.selectedPh, need, stock) : undefined }, rki, vehicle: veh ? { id: veh.id, name: veh.modelName } : null, vehGearShort: short, warnings };
}
export function setContractMachine(s: GameData, contractId: string, machineId: string | null): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  if (machineId) { const m = s.machines.find((x) => x.id === machineId); if (!m) return bad('Gerät nicht gefunden.'); if (m.brokenDown) return bad(`${m.name} ist defekt.`); if (!m.suitableServices.includes(c.offer.serviceType)) return bad(`${m.name} passt nicht zu dieser Leistung.`);
    const other = s.contracts.find((x) => x.id !== c.id && x.assignedMachineId === machineId && x.offer.requiredShift === c.offer.requiredShift && x.scheduledDays.some((d) => c.scheduledDays.includes(d))); if (other) return bad(`${m.name} ist im selben Slot bei „${other.offer.title}“ eingeplant.`); }
  c.assignedMachineId = machineId; return good(machineId ? 'Gerät zugewiesen.' : 'Gerät entfernt.');
}
/** Empfohlenes Set aus dem Lager: freies passendes Gerät, Fahrzeug (bei Crew) und Fahrzeug-Inventar. */
export function assignRecommended(s: GameData, contractId: string): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  const parts: string[] = [];
  const cur = c.assignedMachineId && s.machines.find((m) => m.id === c.assignedMachineId && !m.brokenDown);
  const wantM = new Set(reqLines(s, c.offer.serviceType).filter((l) => l.req.k === 'M').flatMap((l) => l.req.ids));
  const isWant = (id: string) => { const m = s.machines.find((x) => x.id === id); return !!m && [...wantM].some((w) => machineIsBase(m, w)); };
  if (!cur) { const ok = equipmentFor(s, c).machines.filter((m) => m.ok).map((m) => s.machines.find((x) => x.id === m.id)!).sort((a, b) => Number(isWant(b.id)) - Number(isWant(a.id)) || b.speedFactor - a.speedFactor);
    if (ok[0]) { c.assignedMachineId = ok[0].id; parts.push(`Gerät: ${ok[0].name}`); } }
  // v1.41: Pflicht-/Empfohlen-Chemie (z. B. Bio-Enzym, ESD-Spezial) aus dem Lager wählen
  for (const l of reqLines(s, c.offer.serviceType).filter((q) => q.req.k === 'C' && q.kind === 'MUST')) { const id = l.req.ids.find((i) => s.chemicals.some((x) => x.brandId === i && x.litersRemaining > 0.5)); const st = id && s.chemicals.find((x) => x.brandId === id && x.litersRemaining > 0.5); if (st && c.selectedBrand !== st.brandId) { c.selectedBrand = st.brandId; c.selectedPh = st.phGroup; parts.push(`Chemie: ${CHEMICAL_BY_ID[st.brandId]?.name ?? st.brandId}`); break; } }
  const crew = crewList(s).find((x) => x.id === c.crewId);
  if (crew && !crew.vehicleId && s.fleet.length) { const free = s.fleet.find((v) => !crewList(s).some((x) => x.vehicleId === v.id)); if (free && crew.memberIds.some((id) => s.employees.find((e) => e.id === id)?.hasDrivingLicense)) { crew.vehicleId = free.id; parts.push(`Fahrzeug: ${free.modelName}`); } }
  const veh = s.fleet.length ? assignVehicles(s, [c]).get(c.id) ?? null : null;
  if (veh) { const r = fillVehGear(s, veh.id); if (r.ok) parts.push(`Inventar: ${r.added} Positionen`);
    // v1.41: Spezial-Inventar/PSA der Auftragsart (Pflicht + Empfohlen) auf das Fahrzeug
    const sp: string[] = []; for (const l of reqLines(s, c.offer.serviceType).filter((q) => q.req.k === 'G' && q.have)) { const cat = l.req.ids.find((i) => hasReq(s, { k: 'G', ids: [i] })); if (!cat || !isSpecialCat(cat)) continue; if ((s.vehGear?.[veh.id] ?? []).some((x) => x.ref === cat)) continue; const rr = setVehGear(s, veh.id, 'GEAR', cat, 1); if (rr.ok) sp.push(GEAR_LOAD[cat]?.label ?? cat); }
    if (sp.length) parts.push(`Spezial-Inventar: ${sp.join(', ')}`); }
  const w = equipmentFor(s, c).warnings;
  return good(`${parts.length ? parts.join(' · ') : 'Nichts Neues zuzuweisen'}${w.length ? ` – ⚠ ${w[0]}${w.length > 1 ? ` (+${w.length - 1})` : ''}` : ' – alles bereit.'}`);
}

/** Eigener Urlaub des Gründers (Auszeit): ab morgen, 1–14 Tage; Team arbeitet weiter, er selbst fällt als Einsatzkraft aus. */
export function founderLeave(s: GameData, from: number, days: number): R {
  const f = s.employees.find((e) => e.employmentType === 'INHABER'); if (!f) return bad('Kein Gründer gefunden.');
  if (!Number.isInteger(days) || days < 1 || days > MAX_FOUNDER_LEAVE) return bad(`Urlaub 1–${MAX_FOUNDER_LEAVE} Tage.`);
  if (!Number.isInteger(from) || from < s.day + 1) return bad('Urlaub frühestens ab morgen.');
  f.leaveFrom = from; f.leaveUntil = from + days - 1; f.lastLeaveDay = s.day;
  const hit = subNeeds(s, from, days).filter((x) => x.emp.id === f.id);
  return good(`Urlaub Tag ${from + 1}–${from + days}: ${hit.length ? `⚠ ${hit.length} Einsatz/Einsätze brauchen Vertretung.` : 'keine Einsätze betroffen.'} Erholung: Erschöpfung sinkt täglich zusätzlich.`);
}
export function cancelFounderLeave(s: GameData): R {
  const f = s.employees.find((e) => e.employmentType === 'INHABER'); if (!f || f.leaveUntil === undefined) return bad('Kein Urlaub eingetragen.');
  if (f.leaveFrom !== undefined && f.leaveFrom <= s.day) return bad('Der Urlaub läuft bereits.');
  f.leaveFrom = undefined; f.leaveUntil = undefined; return good('Urlaub storniert.');
}

