import type { ActiveContract, ClothColor, Employee, FleetVehicle, MachineItem } from '../types/game';
import { SUP_BY_ID } from '../data/suppliesCatalog';

/** v1.5 Rucksack & Fahrzeug-Beladung (RPG-Slots). Rein: Kapazitäten, Auto-Packen, Prüfung pro Einsatz. */
export type LoadKind = 'CHEM' | 'CLOTH' | 'PSA' | 'KEY' | 'TOOL' | 'MACHINE' | 'CART' | 'GEAR' | 'SUP';
/** v1.16: Inventar (Mopp, Eimer, Besen, Abzieher, Wagen) im Rucksack-Modell: Slots/Gewicht je Kategorie; sperriges kommt ins Fahrzeug. */
export const GEAR_LOAD: Record<string, { label: string; icon: string; slots: number; kg: number; where: 'BODY' | 'CAR' }> = {
  MOP: { label: 'Mopp-System', icon: '🧹', slots: 1, kg: 1.2, where: 'BODY' }, BUCKET: { label: 'Doppeleimer', icon: '🪣', slots: 2, kg: 3, where: 'BODY' },
  BROOM: { label: 'Besen-Set', icon: '🪥', slots: 1, kg: 1.5, where: 'BODY' }, SQUEEGEE: { label: 'Abzieher', icon: '🪟', slots: 1, kg: 0.8, where: 'BODY' }, CART: { label: 'Reinigungswagen', icon: '🛒', slots: 6, kg: 15, where: 'CAR' }, LADDER: { label: 'Leiter', icon: '🪜', slots: 4, kg: 8, where: 'CAR' },
  ROLLO: { label: 'Rollladen-Set', icon: '🪟', slots: 2, kg: 2.5, where: 'BODY' }, GUTTER: { label: 'Dachrinnen-Set + PSAgA', icon: '🧗', slots: 3, kg: 7, where: 'CAR' },
  ESD: { label: 'ESD-Antistatik-Kit', icon: '⚡', slots: 1, kg: 2, where: 'BODY' }, CLEANROOM: { label: 'Reinraum-Einweg-System', icon: '🧪', slots: 1, kg: 1.5, where: 'BODY' },
  HEAVYPSA: { label: 'Schwerlast-PSA-Kit', icon: '🦺', slots: 2, kg: 5, where: 'BODY' }, OILKIT: { label: 'Ölbinder- & Schaber-Set', icon: '🛢️', slots: 2, kg: 6, where: 'CAR' },
  HOUSEKEEP: { label: 'Housekeeping-Caddy', icon: '🧺', slots: 3, kg: 6, where: 'CAR' }, EVENTSET: { label: 'Event-Großflächen-Set', icon: '🎪', slots: 4, kg: 7, where: 'CAR' },
};
export interface LoadItem { kind: LoadKind; ref: string; qty: number }
export type Loadout = LoadItem[];
export type PackMode = 'AUTO' | 'MANUAL';
export interface Capacity { slots: number; kg: number }

export const KIND_LABEL: Record<LoadKind, { label: string; icon: string }> = {
  CHEM: { label: 'Chemie-Kanister', icon: '🧴' }, CLOTH: { label: 'Tücher', icon: '🧽' }, PSA: { label: 'PSA-Set', icon: '🦺' },
  KEY: { label: 'Schlüssel', icon: '🔑' }, TOOL: { label: 'Kleinwerkzeug', icon: '🧰' }, MACHINE: { label: 'Gerät', icon: '⚙️' }, CART: { label: 'Reinigungswagen', icon: '🛒' }, GEAR: { label: 'Inventar', icon: '🧹' }, SUP: { label: 'Kleinteile', icon: '🧩' },
};
export const CLOTH_ICON: Record<ClothColor, string> = { ROT: '🟥', GELB: '🟨', BLAU: '🟦', GRUEN: '🟩' };
export const CLASS_LABEL: Record<FleetVehicle['vehicleClass'], string> = { KOMBI: 'Kombi', KASTENWAGEN: 'Kastenwagen (Caddy)', TRANSPORTER_RAMPE: 'Transporter mit Rampe' };
/** Maße der Laderäume (Slots ≈ 20 l Volumen) und Nutzlast. */
export const VEHICLE_CAP: Record<FleetVehicle['vehicleClass'], Capacity> = { KOMBI: { slots: 24, kg: 350 }, KASTENWAGEN: { slots: 40, kg: 650 }, TRANSPORTER_RAMPE: { slots: 70, kg: 1100 } };
export const backpackCap = (e: Pick<Employee, 'employmentType'>): Capacity => ({ slots: e.employmentType === 'INHABER' ? 12 : 10, kg: e.employmentType === 'INHABER' ? 16 : 14 });
export const COMPACT_KG = 8; // so leicht, dass das Gerät in den Rucksack/die Hand passt

export const holderKey = (kind: 'emp' | 'veh' | 'roof', id: string) => `${kind}:${id}`;
const machineOf = (ms: MachineItem[], ref: string) => ms.find((m) => m.id === ref);
export const slotsOf = (it: LoadItem, ms: MachineItem[]): number => {
  switch (it.kind) {
    case 'CHEM': return Math.ceil(it.qty / 5);
    case 'CLOTH': return Math.ceil(it.qty / 8);
    case 'KEY': return Math.ceil(it.qty / 4);
    case 'MACHINE': return Math.max(2, Math.ceil((machineOf(ms, it.ref)?.weightKg ?? 10) / 6));
    case 'CART': return 6;
    case 'GEAR': return (GEAR_LOAD[it.ref]?.slots ?? 1) * Math.max(1, Math.round(it.qty));
    case 'SUP': return Math.max(1, Math.ceil(it.qty * (SUP_BY_ID[it.ref]?.vol ?? 0.1) * 2));
    default: return 1;
  }
};
export const kgOf = (it: LoadItem, ms: MachineItem[]): number => {
  switch (it.kind) {
    case 'CHEM': return it.qty * 1.05;
    case 'CLOTH': return it.qty * 0.15;
    case 'PSA': return 1.2;
    case 'KEY': return 0.1 * it.qty;
    case 'TOOL': return 3;
    case 'GEAR': return (GEAR_LOAD[it.ref]?.kg ?? 1) * Math.max(1, Math.round(it.qty));
    case 'SUP': return Math.max(0.05, Math.round(it.qty * (SUP_BY_ID[it.ref]?.vol ?? 0.1) * 0.6 * 100) / 100);
    case 'MACHINE': return (machineOf(ms, it.ref)?.weightKg ?? 10) + (machineOf(ms, it.ref)?.tankLiters ?? 0);
    default: return 12;
  }
};
export const usage = (l: Loadout, ms: MachineItem[]) => l.reduce((a, it) => ({ slots: a.slots + slotsOf(it, ms), kg: a.kg + kgOf(it, ms) }), { slots: 0, kg: 0 });
export const fits = (l: Loadout, add: LoadItem, cap: Capacity, ms: MachineItem[]) => { const u = usage(l, ms); return u.slots + slotsOf(add, ms) <= cap.slots && u.kg + kgOf(add, ms) <= cap.kg + 1e-9; };

export const chemRef = (brand: string, ph: string) => `${brand}|${ph}`;
export const needsKey = (c: ActiveContract) => c.offer.segment !== 'PRIVAT' || c.offer.requiredShift !== 'TAG';
export const needsPsa = (c: ActiveContract) => c.offer.requiresRki || c.offer.serviceType === 'NOTDIENST_BIO' || c.offer.requiresHeightCert === true;

export interface VisitNeeds { contractId: string; chemRef: string; chemLiters: number; colors: ClothColor[]; key: boolean; psa: boolean; machineId: string | null; /** v1.9: Tücher je Farbe (Strikt = 2). */ clothQty?: number; /** v1.16: Inventar-Kategorien, die für diesen Einsatz im Lager vorhanden sind. */ gear?: string[] }

function add(l: Loadout, it: LoadItem) { const ex = l.find((x) => x.kind === it.kind && x.ref === it.ref); if (ex) ex.qty += it.qty; else l.push({ ...it }); }

/** Reihenfolge der Dringlichkeit: Schlüssel/PSA (Einsatz scheitert), Chemie, Tücher, Gerät, Werkzeug. */
export function itemsFor(n: VisitNeeds, ms: MachineItem[]): { item: LoadItem; where: 'BODY' | 'CAR' }[] {
  const out: { item: LoadItem; where: 'BODY' | 'CAR' }[] = [];
  if (n.key) out.push({ item: { kind: 'KEY', ref: n.contractId, qty: 1 }, where: 'BODY' });
  if (n.psa) out.push({ item: { kind: 'PSA', ref: 'set', qty: 1 }, where: 'BODY' });
  out.push({ item: { kind: 'CHEM', ref: n.chemRef, qty: Math.max(5, Math.ceil(n.chemLiters * 1.2 / 5) * 5) }, where: 'BODY' });
  for (const c of n.colors) out.push({ item: { kind: 'CLOTH', ref: c, qty: 2 }, where: 'BODY' });
  if (n.machineId) { const m = machineOf(ms, n.machineId); out.push({ item: { kind: 'MACHINE', ref: n.machineId, qty: 1 }, where: m && m.weightKg <= COMPACT_KG && !m.requiresTransporter ? 'BODY' : 'CAR' }); }
  out.push({ item: { kind: 'TOOL', ref: 'kit', qty: 1 }, where: 'BODY' });
  for (const cat of n.gear ?? []) out.push({ item: { kind: 'GEAR', ref: cat, qty: 1 }, where: GEAR_LOAD[cat]?.where ?? 'BODY' });
  return out;
}

export interface PackResult { body: Loadout; car: Loadout; unpacked: LoadItem[] }
/**
 * Auto-Packen für eine Liste von Einsätzen (in Reihenfolge der Dringlichkeit): Rucksack zuerst,
 * große Sachen und Überlauf ins Fahrzeug (sofern vorhanden). Was nicht passt, bleibt in `unpacked`.
 */
export function autoPack(needs: VisitNeeds[], bodyCap: Capacity, carCap: Capacity | null, ms: MachineItem[], baseBody: Loadout = [], baseCar: Loadout = []): PackResult {
  const body = baseBody.map((x) => ({ ...x })); const car = baseCar.map((x) => ({ ...x })); const unpacked: LoadItem[] = [];
  for (const n of needs) for (const { item, where } of itemsFor(n, ms)) {
    const have = [...body, ...car].find((x) => x.kind === item.kind && x.ref === item.ref);
    if (have && item.kind !== 'CHEM' && item.kind !== 'CLOTH') continue; // Schlüssel/PSA/Werkzeug/Gerät nur einmal
    if (have && have.qty >= item.qty && (item.kind === 'CHEM' || item.kind === 'CLOTH')) continue;
    if (where === 'BODY' && fits(body, item, bodyCap, ms)) add(body, item);
    else if (carCap && fits(car, item, carCap, ms)) add(car, item);
    else unpacked.push(item);
  }
  return { body, car, unpacked };
}

export interface GearCheck {
  keyMissing: boolean; psaMissing: boolean; toolMissing: boolean; machineMissing: boolean;
  clothsMissing: ClothColor[]; gearMissing: string[]; chemShare: number; // 0–1 verfügbarer Anteil der nötigen Chemie
  issues: string[];
}
export const carried = (kind: LoadKind, ref: string, ...ls: Loadout[]) => ls.reduce((a, l) => a + l.filter((x) => x.kind === kind && x.ref === ref).reduce((b, x) => b + x.qty, 0), 0);

/** Prüft, ob alles für diesen Einsatz in Rucksack und Fahrzeug liegt. */
export function checkGear(n: VisitNeeds, body: Loadout, car: Loadout): GearCheck {
  const g: GearCheck = { keyMissing: false, psaMissing: false, toolMissing: false, machineMissing: false, clothsMissing: [], gearMissing: [], chemShare: 1, issues: [] };
  if (n.key && carried('KEY', n.contractId, body) < 1) { g.keyMissing = true; g.issues.push('Schlüssel vergessen'); }
  if (n.psa && carried('PSA', 'set', body, car) < 1) { g.psaMissing = true; g.issues.push('PSA fehlt'); }
  if (carried('TOOL', 'kit', body, car) < 1) { g.toolMissing = true; g.issues.push('Kleinwerkzeug fehlt'); }
  if (n.machineId && carried('MACHINE', n.machineId, body, car) < 1) { g.machineMissing = true; g.issues.push('Gerät nicht eingeladen'); }
  for (const c of n.colors) if (carried('CLOTH', c, body, car) < (n.clothQty ?? 1)) g.clothsMissing.push(c);
  if (g.clothsMissing.length) g.issues.push(`Tücher fehlen (${g.clothsMissing.join(', ')})`);
  for (const cat of n.gear ?? []) if (carried('GEAR', cat, body, car) < 1) g.gearMissing.push(cat);
  if (g.gearMissing.length) g.issues.push(`Inventar nicht eingeladen (${g.gearMissing.map((c) => GEAR_LOAD[c]?.label ?? c).join(', ')})`);
  if (n.chemLiters > 0) { g.chemShare = Math.min(1, carried('CHEM', n.chemRef, body, car) / n.chemLiters); if (g.chemShare < 1) g.issues.push(g.chemShare <= 0 ? 'Chemie nicht eingeladen' : `Chemie reicht nur zu ${Math.round(g.chemShare * 100)} %`); }
  return g;
}

/** Verbrauch nach dem Einsatz (nur im manuellen Packmodus): Chemie, 1 Tuch je Farbe. */
export function consume(l: Loadout, n: VisitNeeds, used: { chem: number }): Loadout {
  const out = l.map((x) => ({ ...x }));
  const take = (kind: LoadKind, ref: string, q: number) => { const it = out.find((x) => x.kind === kind && x.ref === ref); if (it) it.qty = Math.max(0, Math.round((it.qty - q) * 100) / 100); };
  take('CHEM', n.chemRef, used.chem); n.colors.forEach((c) => take('CLOTH', c, n.clothQty ?? 1));
  return out.filter((x) => x.qty > 0);
}

/** Fehlende Teile für einen Einsatz (mit der Menge, die einzupacken ist) – Grundlage für „Doch noch einpacken“. */
export function missingItems(n: VisitNeeds, body: Loadout, car: Loadout, ms: MachineItem[]): LoadItem[] {
  const out: LoadItem[] = [];
  for (const { item } of itemsFor(n, ms)) {
    const need = item.kind === 'CHEM' ? n.chemLiters : item.kind === 'CLOTH' ? (n.clothQty ?? 1) : 1;
    if (carried(item.kind, item.ref, body, car) < need - 1e-9) out.push(item);
  }
  return out;
}

/** v1.8: Laderaum inkl. Ausbaustufen (Regale +8 Slots, Verstärkter Ladeboden +150 kg). */
export const vehicleCap = (v: Pick<FleetVehicle, 'vehicleClass' | 'upgrades'>): Capacity => {
  const b = VEHICLE_CAP[v.vehicleClass]; const u = v.upgrades ?? [];
  return { slots: b.slots + (u.includes('REGALE') ? 8 : 0), kg: b.kg + (u.includes('LADEBODEN') ? 150 : 0) };
};
