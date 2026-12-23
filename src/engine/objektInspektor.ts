import type { ActiveContract, Employee, FleetVehicle } from '../types/game';
import type { GameData } from '../types/state';
import { dispatchCandidates, type DispatchCand } from './mapLive';
import { candidatesFor, dueOn, isOneOff, workerOn } from './dispatch';
import { fixedNetOf } from './priceCanon';
import { legMinutes } from './routing';
import { nearestBase } from './outposts';
import { assignVehicles } from './fleetOps';
import { visitInputs, ECON } from './simulation';
import { reqLines, machineIsBase, type ReqLine } from './serviceReq';
import { productOf } from './gear';
import { needsKey, needsPsa, carried, type LoadItem } from './loadout';
import { holderKey } from './loadout';
import { objStockOf } from './objektlager';

/** v1.69.0 Objekt-Inspektor: reine Datenaufbereitung für das Dossier eines Objekts (kein Store-/UI-Import, kein Zufall). */
export const baseTravelMin = (s: GameData, c: ActiveContract): number => legMinutes(s, nearestBase(s, c.offer.districtId), c.offer.districtId);

export type KeyState = { kind: 'NONE' } | { kind: 'EMP'; name: string } | { kind: 'SAFE' };
/** Schlüssel: nicht nötig / liegt im Rucksack einer Person (manuelle Beladung) / im Basis-Tresor. */
export function keyState(s: GameData, c: ActiveContract): KeyState {
  if (!needsKey(c)) return { kind: 'NONE' };
  for (const e of s.employees) if (carried('KEY', c.id, s.loadouts?.[holderKey('emp', e.id)] ?? []) > 0) return { kind: 'EMP', name: e.name };
  return { kind: 'SAFE' };
}

/** Grobe Prognose je Einsatz (≈): Erlös netto, Lohn inkl. Arbeitgeberanteil, Marge. */
export function visitForecast(s: GameData, c: ActiveContract): { revenueNet: number; labor: number; margin: number; marginPct: number; hours: number; weekly: number } {
  const hours = c.estimatedHoursPerVisit; const fixed = fixedNetOf(c) ?? null;
  const revenueNet = Math.round((fixed ?? hours * c.agreedHourlyRateNet) * 100) / 100;
  const worker = s.employees.find((e) => e.id === c.assignedEmployeeId); const persons = c.plan?.persons ?? 1;
  const labor = worker && worker.employmentType !== 'INHABER' ? Math.round(hours * persons * worker.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate) * 100) / 100 : 0;
  const margin = Math.round((revenueNet - labor) * 100) / 100;
  return { revenueNet, labor, margin, marginPct: revenueNet > 0 ? Math.round((margin / revenueNet) * 100) : 0, hours, weekly: c.offer.frequencyPerWeek };
}

export interface SwapRow {
  emp: Employee; etaMin: number; origin: DispatchCand['origin']; fresh: number; busy: boolean; busyWith: string | null; err: string | null;
  rkiNeeded: boolean; hasRki: boolean; heightNeeded: boolean; hasHeight: boolean; isCurrent: boolean; clash: boolean;
}
/** Alle Personen (inkl. Gründer) für diesen Einsatz, sortiert nach Eignung (ohne Sperre) und Fahrzeit. */
export function swapRows(s: GameData, contractId: string, day: number, minute: number): SwapRow[] {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return [];
  const cur = dueOn(s, c, day) ? workerOn(s, c, day)?.id : c.assignedEmployeeId;
  const cands = dispatchCandidates(s, { contractId, districtId: c.offer.districtId, day, minute }); const cc = candidatesFor(s, contractId, day);
  return cands.map((d) => { const e = d.emp; const clash = /schon bei/.test(d.err ?? '') || (d.busyWith !== null && !d.free);
    return { emp: e, etaMin: d.etaMin, origin: d.origin, fresh: d.fresh, busy: !d.free, busyWith: d.busyWith, err: d.err && !/schon bei/.test(d.err) ? d.err : null,
      rkiNeeded: !!c.offer.requiresRki, hasRki: e.certificates.includes('RKI'), heightNeeded: !!c.offer.requiresHeightCert, hasHeight: e.certificates.includes('HOEHENARBEIT'), isCurrent: e.id === cur, clash }; })
    .sort((a, b) => Number(!!a.err) - Number(!!b.err) || Number(b.isCurrent) - Number(a.isCurrent) || a.etaMin - b.etaMin || (cc.find((x) => x.emp.id === b.emp.id)?.score ?? 0) - (cc.find((x) => x.emp.id === a.emp.id)?.score ?? 0) || (a.emp.id < b.emp.id ? -1 : 1));
}

export type Where = 'SITE' | 'CAR' | 'BACK' | 'STORE' | 'MISSING';
export interface CoverLine { label: string; icon: string; kind: 'MUST' | 'REC'; where: Where; buy?: ReqLine['buy']; buyId?: string }
export interface Carry { vehicle: FleetVehicle | null; body: LoadItem[]; car: LoadItem[]; emp: Employee | null; manual: boolean }
/** Was für diesen Einsatz tatsächlich in Rucksack und Fahrzeug liegt (so wie runVisit packt). */
export function carryOf(s: GameData, c: ActiveContract, day: number): Carry {
  const veh = assignVehicles({ ...s, day }, [c]).get(c.id) ?? null; const emp = workerOn(s, c, day) ?? s.employees.find((e) => e.id === c.assignedEmployeeId) ?? null;
  if (!emp) return { vehicle: veh, body: [], car: [], emp: null, manual: false };
  try { const v = visitInputs(s, c, emp, { busy: new Set<string>(), veh }); return { vehicle: veh, body: v.body, car: v.car, emp, manual: v.manual }; } catch { return { vehicle: veh, body: [], car: [], emp, manual: false }; }
}
const gearCatOfKey = (s: GameData, key: string): string | undefined => productOf(s, key.split('|')[0])?.cat;
/** Pflicht/Empfohlen + Chemie/PSA mit Status: am Objekt, im Auto, im Rucksack, im Hauptlager oder fehlt. */
export function coverage(s: GameData, c: ActiveContract, carry: Carry): CoverLine[] {
  const o = objStockOf(s, c.id); const load = [...carry.body.map((x) => ({ x, w: 'BACK' as const })), ...carry.car.map((x) => ({ x, w: 'CAR' as const }))];
  const loaded = (kind: string, test: (ref: string) => boolean): Where | null => { const hit = load.find((l) => l.x.kind === kind && l.x.qty > 0 && test(l.x.ref)); return hit ? hit.w : null; };
  const out: CoverLine[] = [];
  for (const l of reqLines(s, c.offer.serviceType)) {
    let where: Where = l.have ? 'STORE' : 'MISSING'; const ids = l.req.ids;
    if (l.req.k === 'M') { if (o?.machines.some((id) => { const m = s.machines.find((x) => x.id === id); return !!m && ids.some((b) => machineIsBase(m, b)); })) where = 'SITE';
      else { const w = loaded('MACHINE', (ref) => { const m = s.machines.find((x) => x.id === ref); return !!m && ids.some((b) => machineIsBase(m, b)); }); if (w) where = w; } }
    else if (l.req.k === 'C') { if (o?.chem.some((x) => ids.includes(x.brandId) && x.litersRemaining > 0.5)) where = 'SITE'; else { const w = loaded('CHEM', (ref) => ids.includes(ref.split('|')[0])); if (w) where = w; } }
    else { if (Object.keys(o?.gear ?? {}).some((k) => ids.includes(gearCatOfKey(s, k) ?? ''))) where = 'SITE'; else { const w = loaded('GEAR', (ref) => ids.includes(ref)) ?? loaded('PSA', () => ids.includes('PSA')) ?? loaded('CLOTH', () => ids.includes('CLOTH')); if (w) where = w; } }
    out.push({ label: l.name, icon: l.icon, kind: l.kind, where, buy: l.buy, buyId: l.buyId });
  }
  const chemRef = `${c.selectedBrand}|${c.selectedPh}`; const chemSite = o?.chem.some((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh && x.litersRemaining > 0.5);
  const cw = chemSite ? 'SITE' : loaded('CHEM', (r) => r === chemRef) ?? (s.chemicals.some((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh && x.litersRemaining > 0.5) ? 'STORE' : 'MISSING');
  out.push({ label: `${c.selectedBrand} · pH ${c.selectedPh}${c.offer.requiresRki ? ' · RKI' : ''}${c.offer.requiresEco ? ' · Öko' : ''}`, icon: '🧴', kind: 'MUST', where: cw as Where, buy: 'chem', buyId: c.selectedBrand });
  if (needsPsa(c)) { const pw = loaded('PSA', () => true) ?? ((s.gear?.stock && Object.keys(s.gear.stock).some((k) => gearCatOfKey(s, k) === 'PSA' && (s.gear!.stock[k] ?? 0) > 0)) ? 'STORE' : 'MISSING'); out.push({ label: 'PSA', icon: '🦺', kind: 'MUST', where: pw as Where, buy: 'gear', buyId: 'PSA' }); }
  return out;
}
export const isOneOffContract = isOneOff;
