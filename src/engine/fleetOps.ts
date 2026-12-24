/**
 * v1.8 Fuhrpark: Autohaus (wöchentlich wechselnder Bestand), Ausbaustufen, Verkauf, feste Crews je Fahrzeug,
 * Fahrzeugzuordnung je Einsatz (Crew → Fahrzeug, sonst Reihum), Beladungsplan (Slots + Nutzlast je Fahrzeug).
 * Rein; Mutationen nur auf Kopien (Store ruft die Funktionen mit `cloneData`-Zustand auf).
 */
import { dealerView } from './livingSuppliers';
import type { LiveSupplier } from './livingTypes';
import type { ActiveContract, DealerOffer, FleetVehicle } from '../types/game';
import type { GameData } from '../types/state';
import { CAR_DEALER_OFFERS } from '../data/catalog';
import { mulberry32 } from './rng';
import { vehLoadInfo } from './vehGear';
import { vehicleCap, backpackCap, usage, kgOf, type Capacity } from './loadout';
import { ROOF_RACK } from './carLoad';

/** v1.32: `leaderId` Teamleiter, `sync` Eingespieltheit 0–100, `sig`/`lead` Besetzungs-Signatur für Umbesetzungs-Abzug. */
export interface FleetCrew { id: string; name: string; vehicleId: string | null; driverId: string | null; memberIds: string[]; leaderId?: string | null; sync?: number; sig?: string; lead?: string }
export const MAX_CREW_SIZE = 4;

export type UpgradeId = 'REGALE' | 'LADEBODEN' | 'WARTUNG' | 'SPARPAKET' | 'DACHTRAEGER';
export const UPGRADES: Record<UpgradeId, { label: string; icon: string; cost: number; desc: string }> = {
  REGALE: { label: 'Regalsystem', icon: '🗄', cost: 650, desc: '+8 Slots im Laderaum' },
  LADEBODEN: { label: 'Verstärkter Ladeboden', icon: '🏋', cost: 900, desc: '+150 kg Nutzlast' },
  WARTUNG: { label: 'Wartungsvertrag', icon: '🔧', cost: 480, desc: '−30 % Verschleiß je Fahrminute' },
  SPARPAKET: { label: 'Spritspar-Paket', icon: '⛽', cost: 800, desc: '−12 % Kraftstoff' },
  DACHTRAEGER: { label: 'Dachträger', icon: '🪜', cost: 350, desc: 'Dach-Slots für lange Leitern und Stangen (Kombi 1 · Kastenwagen 2 · Transporter 3)' },
};
/** v1.61: Preis je Fahrzeugklasse (Dachträger 280/350/450 €), sonst Listenpreis. */
export const upgradeCost = (v: Pick<FleetVehicle, 'vehicleClass'>, u: UpgradeId): number => (u === 'DACHTRAEGER' ? ROOF_RACK[v.vehicleClass].cost : UPGRADES[u].cost);
export const hasUpgrade = (v: Pick<FleetVehicle, 'upgrades'>, u: UpgradeId) => (v.upgrades ?? []).includes(u);
export const wearFactor = (v: FleetVehicle) => (hasUpgrade(v, 'WARTUNG') ? 0.7 : 1);
export const fuelFactor = (v: FleetVehicle) => (hasUpgrade(v, 'SPARPAKET') ? 0.88 : 1);

// ---------- Autohaus ----------
const MODELS: { cls: FleetVehicle['vehicleClass']; names: string[]; price: [number, number]; fuel: number; heavy: boolean; dealer: string; tier: DealerOffer['dealerTier'] }[] = [
  { cls: 'KOMBI', names: ['Familien-Kombi', 'Mittelklasse-Kombi', 'Kompakt-Kombi', 'Sport-Kombi'], price: [2400, 6800], fuel: 12, heavy: false, dealer: 'Auto-Basar Südstadt (Gebrauchtwagen)', tier: 'GEBRAUCHT' },
  { cls: 'KASTENWAGEN', names: ['Hochdachkombi Lang', 'Hochdachkombi Kurz', 'Kompakt-Kastenwagen', 'Stadt-Kastenwagen'], price: [7500, 17500], fuel: 10, heavy: false, dealer: 'Nutzfahrzeug-Zentrum Nord', tier: 'NUTZFAHRZEUG' },
  { cls: 'TRANSPORTER_RAMPE', names: ['Großtransporter Lang mit Rampe', 'Großtransporter Hochdach mit Rampe', 'Großtransporter Schwer mit Rampe', 'Großtransporter Standard mit Rampe'], price: [18500, 34500], fuel: 14, heavy: true, dealer: 'FlexLease Gewerbepark & Transporter', tier: 'LEASING_PRO' },
];
export const weekOf = (day: number) => Math.floor(day / 7);
/** Wöchentlich wechselnder Bestand: die drei festen Katalog-Angebote + 5 Inserate (2 Kombi, 2 Kastenwagen, 1 Transporter). Deterministisch je Woche. */
export const soldKey = (day: number, id: string) => `${weekOf(day)}|${id}`;
export function dealerStock(day: number, sold: string[] = [], insolvency: DealerOffer[] = [], suppliers?: LiveSupplier[]): DealerOffer[] {
  const lots = insolvency.filter((o) => (o.insolvency?.expiresDay ?? 0) >= day); // v1.43: Spezialposten aus Firmeninsolvenzen
  return [...lots, ...dealerView(suppliers, dealerStockAll(day).filter((o) => !sold.includes(soldKey(day, o.id))))]; // v1.44: Händlerstatus (Aktion, Schließung)
}
export function dealerStockAll(day: number): DealerOffer[] {
  const wk = weekOf(day); const r = mulberry32(90210 + wk * 7919); const out: DealerOffer[] = [...CAR_DEALER_OFFERS];
  const slots = [0, 0, 1, 1, 2];
  slots.forEach((mi, i) => {
    const m = MODELS[mi]; const name = m.names[Math.floor(r() * m.names.length)];
    const age = 1 + Math.floor(r() * 9); const km = 20000 + age * 22000 + Math.floor(r() * 30000);
    const cond = Math.round(Math.max(48, 98 - age * 5.5 + r() * 8));
    const price = Math.round((m.price[0] + (m.price[1] - m.price[0]) * (cond - 45) / 55 * (0.85 + r() * 0.3)) / 50) * 50;
    out.push({
      id: `lst_${wk}_${i}`, dealerName: m.dealer, dealerTier: m.tier, modelName: `${name} (${age} J., ${km.toLocaleString('de-DE')} km)`, vehicleClass: m.cls,
      canCarryHeavyMachines: m.heavy, buyPrice: Math.max(1500, price), monthlyLease: Math.round(price / 52 + 25), leaseDownPayment: Math.round(price * 0.045),
      dailyFuel: m.fuel + (age > 6 ? 1 : 0), initialCondition: cond, mileageKm: km, description: `Inserat der Woche ${wk + 1}: ${age} Jahre alt, Zustand ${cond} %.`,
    });
  });
  return out;
}

export const resaleValue = (v: FleetVehicle, day: number): number => {
  if (v.acquisitionType === 'LEASE') return 0;
  const age = Math.max(0, day - (v.boughtDay ?? day));
  const base = v.buyPrice * (0.3 + 0.5 * (v.condition / 100)) * Math.max(0.55, 1 - age / 900);
  const ups = (v.upgrades ?? []).reduce((a, u) => a + (UPGRADES[u as UpgradeId]?.cost ?? 0) * 0.4, 0);
  return Math.round(base + ups);
};
export const leaseExitFee = (v: FleetVehicle) => Math.round(v.monthlyLease * 2);
export const plateOf = (id: string) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `XY-${String.fromCharCode(65 + (h % 26))}${String.fromCharCode(65 + ((h >> 5) % 26))} ${100 + (h % 900)}`; };

// ---------- Crews ----------
export const crewList = (s: Pick<GameData, 'crews'>): FleetCrew[] => (Array.isArray(s.crews) ? s.crews : []);
export const crewOfEmployee = (s: Pick<GameData, 'crews'>, empId: string) => crewList(s).find((c) => c.memberIds.includes(empId));
export const crewOfVehicle = (s: Pick<GameData, 'crews'>, vehicleId: string) => crewList(s).find((c) => c.vehicleId === vehicleId);
const canDrive = (s: Pick<GameData, 'employees'>, c: FleetCrew) => c.memberIds.some((id) => s.employees.find((e) => e.id === id)?.hasDrivingLicense);

/** Prüft Crew-Änderungen (Führerschein, Größe, Doppelzuordnung). Gibt Fehlertext oder null. */
export function validateCrewMember(s: GameData, crewId: string, empId: string): string | null {
  const c = crewList(s).find((x) => x.id === crewId); const e = s.employees.find((x) => x.id === empId);
  if (!c || !e) return 'Crew oder Mitarbeiter nicht gefunden.';
  if (c.memberIds.includes(empId)) return null;
  if (c.memberIds.length >= MAX_CREW_SIZE) return `Maximal ${MAX_CREW_SIZE} Personen je Crew.`;
  const other = crewOfEmployee(s, empId); if (other && other.id !== crewId) return `${e.name} gehört schon zu „${other.name}“.`;
  return null;
}
export function setCrewVehicleError(s: GameData, crewId: string, vehicleId: string | null): string | null {
  const c = crewList(s).find((x) => x.id === crewId); if (!c) return 'Crew nicht gefunden.';
  if (vehicleId === null) return null;
  if (!s.fleet.some((v) => v.id === vehicleId)) return 'Fahrzeug nicht gefunden.';
  const o = crewOfVehicle(s, vehicleId); if (o && o.id !== crewId) return `Das Fahrzeug gehört schon zur Crew „${o.name}“.`;
  if (!canDrive(s, c)) return 'Niemand in der Crew hat einen Führerschein.';
  return null;
}

/**
 * Fahrzeug je Einsatz: Crew-Fahrzeug, sonst Reihum über freie (nicht gebundene) Fahrzeuge bzw. alle Fahrzeuge.
 * Ohne Crews entspricht das dem früheren Verhalten (Reihum).
 */
export function assignVehicles(s0: Pick<GameData, 'fleet' | 'crews' | 'employees'> & { day?: number }, stops: ActiveContract[]): Map<string, FleetVehicle | null> {
  const s = { ...s0, fleet: s0.fleet.filter((v) => (v.downUntil ?? 0) <= (s0.day ?? 0)) }; // v1.53: gesperrte Fahrzeuge fallen aus
  const out = new Map<string, FleetVehicle | null>(); if (!s.fleet.length) { for (const c of stops) out.set(c.id, null); return out; }
  const crews = crewList(s); const bound = new Set(crews.filter((c) => c.vehicleId).map((c) => c.vehicleId));
  const free = s.fleet.filter((v) => !bound.has(v.id)); const pool = free.length ? free : s.fleet; let i = 0;
  for (const c of stops) {
    const cr = crews.find((x) => x.memberIds.includes(c.assignedEmployeeId));
    const v = cr?.vehicleId && canDrive(s, cr) ? s.fleet.find((x) => x.id === cr.vehicleId) : undefined;
    if (v) out.set(c.id, v); else { out.set(c.id, pool[i % pool.length]); i++; }
  }
  return out;
}

// ---------- Beladungsplan (Slots + kg je Fahrzeug über alle Stopps der Schicht) ----------
export interface VehicleLoad { vehicle: FleetVehicle; crew: FleetCrew | null; stops: number; usedSlots: number; usedKg: number; cap: Capacity; overloaded: boolean; kgOver: number }
export interface LoadNeeds { contractId: string; machineId: string | null; chemLiters: number; machineKg: number }
/** Grobe Gesamtbeladung: einzigartige Geräte + Chemie aller Stopps (gleiche Logik der Einzelprüfung, nur summiert). */
export function loadPlan(s: Pick<GameData, 'fleet' | 'crews' | 'employees' | 'machines'> & Partial<GameData>, stops: ActiveContract[], needsOf: (c: ActiveContract) => LoadNeeds | null): VehicleLoad[] {
  const map = assignVehicles(s, stops); const per = new Map<string, { v: FleetVehicle; list: LoadNeeds[] }>();
  for (const c of stops) { const v = map.get(c.id); if (!v) continue; const n = needsOf(c); if (!n) continue; const e = per.get(v.id) ?? { v, list: [] }; e.list.push(n); per.set(v.id, e); }
  return [...per.values()].map(({ v, list }) => {
    const inKit = new Set((s.kits ?? []).filter((k) => k.vehicleId === v.id).flatMap((k) => k.machineIds)); // v1.21: Kit-Geräte zählen über das Kit
    const machines = [...new Set(list.map((n) => n.machineId).filter((x): x is string => !!x && !inKit.has(x)))];
    const kg = machines.reduce((a, id) => a + kgOf({ kind: 'MACHINE', ref: id, qty: 1 }, s.machines), 0) + list.reduce((a, n) => a + Math.max(5, n.chemLiters * 1.2) * 1.05, 0) + 5 * list.length;
    const slotsUsed = usage(machines.map((id) => ({ kind: 'MACHINE' as const, ref: id, qty: 1 })), s.machines).slots + list.reduce((a, n) => a + Math.ceil(Math.max(5, n.chemLiters * 1.2) / 5) + 1, 0);
    const cap = vehicleCap(v); const fixed = s.vehGear || s.kits ? vehLoadInfo(s as GameData, v.id) : null; // v1.21: fest zugeordnetes Inventar + Kits belegen Laderaum
    const fk = fixed ? fixed.kg : 0; const fs = fixed ? fixed.slots : 0; const usedS = slotsUsed + fs; const usedK = kg + fk;
    return { vehicle: v, crew: crewOfVehicle(s, v.id) ?? null, stops: list.length, usedSlots: usedS, usedKg: Math.round(usedK), cap, overloaded: usedK > cap.kg || usedS > cap.slots, kgOver: Math.max(0, Math.round(usedK - cap.kg)) };
  });
}
