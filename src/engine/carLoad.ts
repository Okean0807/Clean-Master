/**
 * v1.61 Beladung: Dachträger, Auto-Ladung (Kuppel Kabine + Dach) und Kleinteile-Sicht für `visitInputs`.
 * Rein; wirkt nur im manuellen Packmodus (Bot/AUTO unverändert).
 */
import type { FleetVehicle } from '../types/game';
import type { GameData } from '../types/state';
import { holderKey, type Capacity, type LoadItem, type Loadout } from './loadout';

export const roofKey = (vehicleId: string) => holderKey('roof', vehicleId);
/** Dachträger je Fahrzeugklasse: Preis und Dach-Slots (1 Slot = 1 lange Leiter/Stange). */
export const ROOF_RACK: Record<FleetVehicle['vehicleClass'], { cost: number; slots: number; kg: number }> = {
  KOMBI: { cost: 280, slots: 1, kg: 50 }, KASTENWAGEN: { cost: 350, slots: 2, kg: 75 }, TRANSPORTER_RAMPE: { cost: 450, slots: 3, kg: 100 },
};
export const hasRoofRack = (v: Pick<FleetVehicle, 'upgrades'>) => (v.upgrades ?? []).includes('DACHTRAEGER');
export const roofCap = (v: Pick<FleetVehicle, 'upgrades' | 'vehicleClass'>): Capacity => (hasRoofRack(v) ? { slots: ROOF_RACK[v.vehicleClass].slots, kg: ROOF_RACK[v.vehicleClass].kg } : { slots: 0, kg: 0 });
/** Lange Teile (Leitern, Teleskop-Stangen) – passen nicht in einen Kombi, gehören aufs Dach. */
export const isLongItem = (it: Pick<LoadItem, 'kind' | 'ref'>) => it.kind === 'GEAR' && (it.ref === 'LADDER' || it.ref === 'GUTTER');

/** Ladung, die für Prüfung/Verbrauch zählt: Laderaum + Dach. Lange Teile im Kombi-Laderaum zählen nicht (passen nicht). */
export function manualCar(s: Pick<GameData, 'loadouts'>, v: Pick<FleetVehicle, 'id' | 'vehicleClass'> | null | undefined): Loadout {
  if (!v) return [];
  const body = (s.loadouts[holderKey('veh', v.id)] ?? []).filter((x) => !(v.vehicleClass === 'KOMBI' && isLongItem(x)));
  return [...body, ...(s.loadouts[roofKey(v.id)] ?? [])];
}
const SUP_KEYS = (l: Loadout | undefined) => (l ?? []).filter((x) => x.kind === 'SUP');
/** Hat der Spieler Kleinteile selbst verladen? Erst dann zählt „mitgenommen“ (sonst unverändert → Bot-neutral). */
export const smallManual = (s: Pick<GameData, 'loadouts'>) => Object.values(s.loadouts ?? {}).some((l) => SUP_KEYS(l).length > 0);
/** Sicht auf den Kleinteile-Bestand: nur Verladenes steht zur Verfügung (verfolgte, nicht verladene Teile = 0). */
export function carryView<T extends Pick<GameData, 'supx'>>(s: T, ...carried: Loadout[]): T {
  const st = s.supx?.stock; if (!st) return s;
  const have: Record<string, number> = {}; for (const l of carried) for (const x of l) if (x.kind === 'SUP') have[x.ref] = (have[x.ref] ?? 0) + x.qty;
  const next: Record<string, number> = {}; for (const [k, v] of Object.entries(st)) next[k] = Math.min(v, have[k] ?? 0);
  return { ...s, supx: { ...s.supx!, stock: next } };
}
/** Verbrauch aus dem Verladenen (Rucksack → Laderaum → Dach). */
export function consumeCarriedSup(s: Pick<GameData, 'loadouts'>, empKey: string, vehKeys: string[], use: { id: string; n: number }[]): void {
  for (const u of use) {
    let left = u.n;
    for (const k of [empKey, ...vehKeys]) { if (!s.loadouts[k]) continue; const l = (s.loadouts[k] = s.loadouts[k].map((x) => ({ ...x }))); const it = l.find((x) => x.kind === 'SUP' && x.ref === u.id); if (!it) continue; const t = Math.min(it.qty, left); it.qty = Math.round((it.qty - t) * 100) / 100; left -= t; if (left <= 1e-9) break; }
  }
  for (const k of Object.keys(s.loadouts)) if (s.loadouts[k].some((x) => x.kind === 'SUP' && x.qty <= 0.0001)) s.loadouts[k] = s.loadouts[k].filter((x) => !(x.kind === 'SUP' && x.qty <= 0.0001));
}
