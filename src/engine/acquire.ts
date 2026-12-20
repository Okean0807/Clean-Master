/**
 * v1.14 Übernahmen durch den Spieler: geschwächte Welt-Firmen (Krise oder klein & angeschlagen) kaufen.
 * Voraussetzungen: Kasse inkl. Reserve, Ruf, Betriebsgröße. Ertrag: Teil des Personals, Geräte, Verträge. Buchung über das Journal (`ACQUISITIONS`).
 * Rein: arbeitet auf einer Kopie.
 */
import type { Employee } from '../types/game';
import { distOf } from './cityBind';
import type { GameData } from '../types/state';
import { MACHINE_CATALOG, marketRate } from '../data/catalog';
import { generateOffer } from './jobGenerator';
import { applicantToEmployee } from './applicantGenerator';
import { makeSpecialist } from './specialist';
import { makeContract } from './tenderEngine';
import { cloneData } from './clone';
import { book, capexNote } from './ledger';
import { machineSlots } from './suppliers';
import { activeWorldFirms, adjustRel, relOf } from './world';
import { clamp, uid, type Rng } from './rng';

export const ACQ = { minDay: 30, minRep: 55, minEmployees: 3, minContracts: 2, reserve: 2500, perEmployee: 1900, maxStaff: 3, maxEmployees: 12, repGain: 1 } as const;
export interface AcquireInfo { firmId: string; name: string; ok: boolean; price: number; staff: number; machines: number; contracts: number; reasons: string[] }
const slim = (f: { status: string; employees: number; health: number; acquiredBy?: string }) => !f.acquiredBy && (f.status === 'KRISE' || (f.status === 'AKTIV' && f.employees <= 5 && f.health < 50));
export const acquirable = (s: GameData) => activeWorldFirms(s).filter(slim);

export function acquireInfo(s: GameData, firmId: string): AcquireInfo | null {
  const f = activeWorldFirms(s).find((x) => x.id === firmId); if (!f || !slim(f)) return null;
  const price = Math.round(Math.max(1500, f.employees * ACQ.perEmployee * (0.3 + f.health / 140) * (0.85 + f.reputation / 300)) / 50) * 50;
  const staff = Math.min(ACQ.maxStaff, Math.max(1, Math.round(f.employees * 0.5))); const machines = f.employees >= 5 ? 2 : 1; const contracts = f.employees >= 5 ? 2 : 1;
  const reasons: string[] = [];
  if (s.boss) reasons.push('Als Objektleiter darfst du keine Firmen kaufen.');
  if (s.day < ACQ.minDay) reasons.push(`Erst ab Tag ${ACQ.minDay}.`);
  if (s.reputation < ACQ.minRep) reasons.push(`Ruf ${ACQ.minRep} nötig (aktuell ${Math.round(s.reputation)}).`);
  if (s.employees.length < ACQ.minEmployees) reasons.push(`Mindestens ${ACQ.minEmployees} Personen im Betrieb.`);
  if (s.contracts.length < ACQ.minContracts) reasons.push(`Mindestens ${ACQ.minContracts} laufende Verträge.`);
  if (s.cash < price + ACQ.reserve) reasons.push(`Kasse: ${price + ACQ.reserve} € nötig (Preis + ${ACQ.reserve} € Reserve).`);
  if (s.employees.length + staff > ACQ.maxEmployees) reasons.push('Zu viele Mitarbeiter (max. 12).');
  return { firmId, name: f.name, ok: !reasons.length, price, staff, machines, contracts, reasons };
}

export function acquireWorldFirm(data: GameData, firmId: string, r: Rng): { state: GameData; ok: boolean; message: string } {
  const info = acquireInfo(data, firmId); if (!info) return { state: data, ok: false, message: 'Diese Firma steht nicht zum Verkauf.' };
  if (!info.ok) return { state: data, ok: false, message: info.reasons[0] };
  const s = cloneData(data); const f = s.world.firms.find((x) => x.id === firmId)!;
  s.cash -= info.price; capexNote(s, info.price); book(s, 'ACQUISITIONS', -info.price, `Übernahme ${f.name}`);
  const hired: Employee[] = [];
  for (let i = 0; i < info.staff; i++) { const a = makeSpecialist(s, r, f.name); const e = applicantToEmployee(a, 'VOLLZEIT'); if (s.union?.wageBonus) e.hourlyGross = Math.round((e.hourlyGross + s.union.wageBonus) * 100) / 100; s.employees.push(e); hired.push(e); }
  let m = 0; const free = Math.max(0, machineSlots(s) - s.machines.length);
  for (const id of ['m_vermop', 'm_nummy'].slice(0, Math.min(info.machines, free))) { const c = MACHINE_CATALOG.find((x) => x.id === id); if (c) { s.machines.push({ ...c, id: uid('mach', r), condition: 70, brokenDown: false }); m++; } }
  let k = 0;
  for (let i = 0; i < info.contracts && hired[i]; i++) {
    let o = generateOffer(r, s.setup!.districts);
    for (let t = 0; t < 6 && (o.isUrgentNotdienst || o.isSubcontractFromCorp || o.frequencyPerWeek === 0 || o.requiresRki); t++) o = generateOffer(r, s.setup!.districts);
    if (o.isUrgentNotdienst || o.isSubcontractFromCorp || o.frequencyPerWeek === 0 || o.requiresRki) continue;
    const district = distOf(s.setup, o.districtId);
    const days = [0, 2, 4, 1, 3].slice(0, Math.max(1, Math.min(5, o.frequencyPerWeek)));
    const ct = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: hired[i].id, machineId: null, scheduledDays: days, effectiveRate: Math.round(marketRate(o, district) * 0.98 * 100) / 100 });
    s.contracts.push(ct); k++;
  }
  s.ownedFirms = s.ownedFirms ?? [];
  f.status = 'INSOLVENT'; f.acquiredBy = 'PLAYER'; f.endDay = s.day; f.employees = 0;
  adjustRel(s, f.id, 5); s.reputation = clamp(s.reputation + ACQ.repGain, 0, 100);
  const text = `${f.name} übernommen (${info.price.toLocaleString('de-DE')} €): ${hired.length} Fachkräfte, ${m} Gerät(e), ${k} Vertrag/Verträge.`;
  s.log = [{ day: s.day, type: 'SUCCESS' as const, text }, ...s.log].slice(0, 120);
  return { state: s, ok: true, message: text };
}
void relOf;
