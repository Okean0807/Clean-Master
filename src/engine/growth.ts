/**
 * v1.12 Firmenwachstum der Stadt-Konkurrenz (Blatt-Modul, rein): Welt-Firmen skalieren bei guter Gesundheit
 * (Personal, Fuhrpark, Ruf, Preise), stoßen an Belastungsgrenzen und erhöhen den Druck in ihrem Stadtteil.
 */
import type { FirmProfile, WorldFirm } from './worldTypes';

export type FirmSize = 'KLEIN' | 'WACHSEND' | 'ETABLIERT' | 'GROSS';
export const SIZE_INFO: Record<FirmSize, { label: string; icon: string; min: number }> = {
  KLEIN: { label: 'Kleinbetrieb', icon: '🏠', min: 0 }, WACHSEND: { label: 'Wachsend', icon: '🌱', min: 6 }, ETABLIERT: { label: 'Etabliert', icon: '🏢', min: 12 }, GROSS: { label: 'Großbetrieb', icon: '🏭', min: 25 },
};
export const sizeOf = (f: Pick<WorldFirm, 'employees'>): FirmSize => (f.employees >= 25 ? 'GROSS' : f.employees >= 12 ? 'ETABLIERT' : f.employees >= 6 ? 'WACHSEND' : 'KLEIN');
export const fleetOf = (f: Pick<WorldFirm, 'employees' | 'fleet'>) => f.fleet ?? Math.max(1, Math.ceil(f.employees / 5));
export const GROW = {
  minHealth: 62, strainMin: 2, strainMax: 5, overstretch: 45,
  cap: { DUMPING: 16, GROSSOBJEKTE: 40, SPEZIAL: 14, UNZUVERLAESSIG: 12 } as Record<FirmProfile, number>,
  chance: { DUMPING: 0.25, GROSSOBJEKTE: 0.35, SPEZIAL: 0.3, UNZUVERLAESSIG: 0.1 } as Record<FirmProfile, number>,
  pressurePerFirm: 0.02, pressureMax: 0.06, bigFrom: 12,
} as const;
/** Wahrscheinlichkeit pro Monat, dass die Firma wächst (Gesundheit, Ruf, Profil; Krise/Insolvenz: nein). */
export function growChance(f: WorldFirm): number {
  if (f.status !== 'AKTIV' || f.health < GROW.minHealth || f.employees >= GROW.cap[f.profile]) return 0;
  return Math.min(0.6, GROW.chance[f.profile] * (0.6 + f.health / 100) * (0.8 + f.reputation / 250));
}
/** Konkurrenzdruck durch große Firmen im selben Stadtteil (Abzug auf die Zuschlagschance, 0…−0,06). */
export function districtPressure(s: { world?: { firms: WorldFirm[] } }, districtId: string): number {
  const n = (s.world?.firms ?? []).filter((f) => f.status !== 'INSOLVENT' && f.districtId === districtId && f.employees >= GROW.bigFrom).length;
  return -Math.min(GROW.pressureMax, n * GROW.pressurePerFirm);
}
/** Eine Wachstumsstufe: Personal, Fuhrpark, Ruf, Preis, Belastung. Mutiert die Firma, gibt Vorher/Nachher-Stufe zurück. */
export function applyGrowth(f: WorldFirm, add: number, strain: number): { from: FirmSize; to: FirmSize } {
  const from = sizeOf(f); f.employees = Math.min(GROW.cap[f.profile], f.employees + add); f.fleet = Math.max(fleetOf({ employees: f.employees, fleet: f.fleet }), Math.ceil(f.employees / 5));
  f.reputation = Math.min(95, f.reputation + 1); f.growth = (f.growth ?? 0) + 1; f.health = Math.max(0, f.health - strain);
  const d = f.profile === 'SPEZIAL' ? 0.01 : f.profile === 'DUMPING' ? -0.005 : f.profile === 'GROSSOBJEKTE' ? 0.005 : 0;
  f.priceMultiplier = Math.round(Math.min(1.3, Math.max(0.75, f.priceMultiplier + d)) * 1000) / 1000;
  return { from, to: sizeOf(f) };
}

// ---------- v1.13: Übernahmen zwischen Welt-Firmen ----------
export const MERGER = { minDay: 30, cooldown: 45, maxPerGame: 3, buyerMinEmp: 8, buyerMinHealth: 60, smallEmp: 5, smallHealth: 50, pCrisis: 0.35, pSmall: 0.12, staffShare: 0.6, fleetShare: 0.5, repShare: 0.25, integrationStrain: 6 } as const;
/** Käufer: gesunde, größere Firma; Ziel: Firma in der Krise (Alternative zur Insolvenz) oder kleine, geschwächte Firma. */
export const canBuy = (f: WorldFirm) => f.status === 'AKTIV' && !f.acquiredBy && f.employees >= MERGER.buyerMinEmp && f.health >= MERGER.buyerMinHealth;
export const canBeTarget = (f: WorldFirm) => !f.acquiredBy && (f.status === 'KRISE' || (f.status === 'AKTIV' && f.employees <= MERGER.smallEmp && f.health < MERGER.smallHealth));
/** Übernahme vollziehen (mutiert): Personal (Anteil), Fuhrpark, Ruf, Preis gemittelt, Integrationsbelastung. Rückgabe: übernommene und freigesetzte MA. */
export function applyMerger(buyer: WorldFirm, target: WorldFirm, day: number): { taken: number; released: number } {
  const taken = Math.max(1, Math.round(target.employees * MERGER.staffShare)); const released = Math.max(0, target.employees - taken);
  const w = target.employees / (buyer.employees + target.employees);
  buyer.employees += taken; buyer.fleet = fleetOf({ employees: buyer.employees, fleet: (buyer.fleet ?? fleetOf(buyer)) + Math.ceil(fleetOf(target) * MERGER.fleetShare) });
  buyer.reputation = Math.round(Math.min(95, buyer.reputation + (target.reputation - buyer.reputation) * MERGER.repShare * (target.reputation > buyer.reputation ? 1 : 0) + 1));
  buyer.priceMultiplier = Math.round((buyer.priceMultiplier * (1 - w) + target.priceMultiplier * w) * 1000) / 1000;
  buyer.health = Math.max(0, buyer.health - MERGER.integrationStrain); buyer.absorbed = (buyer.absorbed ?? 0) + 1; buyer.mergedDay = day; buyer.lastGrowth = day;
  target.status = 'INSOLVENT'; target.acquiredBy = buyer.id; target.endDay = day; target.employees = 0;
  return { taken, released };
}
