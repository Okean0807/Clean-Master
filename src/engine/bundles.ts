/**
 * v1.14 Geräte-Pakete (Bundles) für typische Crews: Geräte + Chemie zum Paketpreis (Rabatt auf die aktuellen Herstellerpreise).
 * Rein: `bundleOrder` prüft Stellplätze, Chemie-Lager, Kasse, Engpässe, Transporter und rechnet Vorsteuer-Netto (nur Regelbesteuerung).
 */
import type { ChemicalBrandId, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { chemClosed, machineClosed, chemPrice10L, chemStock, chemStorageCap, isShort, machineById, machinePrice, machineSlots } from './suppliers';

export interface EquipBundle {
  id: string; icon: string; label: string; crew: string; text: string; discount: number;
  machines: string[]; chems: { brandId: ChemicalBrandId; phGroup: PhGroup; packs: number }[];
}
export const BUNDLES: EquipBundle[] = [
  { id: 'BUERO', icon: '🏢', label: 'Büro-Crew', crew: '1–2 Kräfte, Unterhaltsreinigung', text: 'Wischsystem + Gewerbesauger + Allzweckreiniger – die Grundausstattung für Büros.', discount: 0.12, machines: ['m_vermop', 'm_nummy'], chems: [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', packs: 3 }] },
  { id: 'PRAXIS', icon: '🩺', label: 'Praxis & Hygiene', crew: 'Zertifizierte Kraft (Hygiene)', text: 'Gewerbesauger + Dampfreiniger + Desinfektion für Praxen/RKI.', discount: 0.14, machines: ['m_nummy', 'm_steam'], chems: [{ brandId: 'ECOLAB_MED', phGroup: 'NEUTRAL', packs: 2 }] },
  { id: 'GLAS', icon: '🪟', label: 'Glas & Treppenhaus', crew: '2er-Crew mit Fahrzeug', text: 'Teleskopstange + Wischsystem + Sanitärreiniger für Treppenhäuser und Glas.', discount: 0.12, machines: ['m_osmose', 'm_vermop'], chems: [{ brandId: 'BUZIL_PRO', phGroup: 'SAUER', packs: 2 }] },
  { id: 'BODEN', icon: '🧽', label: 'Boden & Grundreinigung', crew: 'Transporter-Crew', text: 'Scheuersaugmaschine + Sprühextraktor + Fettlöser für Grundreinigungen (braucht Transporter).', discount: 0.15, machines: ['m_nilsfisk', 'm_ungar_extract'], chems: [{ brandId: 'DR_SCHNUR', phGroup: 'ALKALISCH', packs: 3 }] },
];
export interface BundleOrder {
  id: string; listPrice: number; total: number; saved: number; pct: number; machinesCost: number; chemCost: number; netAfterVat: number;
  machineCount: number; liters: number; freeSlots: number; room: number; fitsSlots: boolean; fitsStorage: boolean; affordable: boolean; short: string | null; needsTransporter: boolean; hasTransporter: boolean; ok: boolean; reason: string | null;
}
export function bundleOrder(s: GameData, b: EquipBundle): BundleOrder {
  const m = b.machines.reduce((a, id) => a + machinePrice(s, id), 0);
  const c = b.chems.reduce((a, x) => a + chemPrice10L(s, x.brandId) * x.packs, 0);
  const list = m + c; const k = 1 - b.discount;
  const machinesCost = Math.round(m * k); const chemCost = Math.round(c * k); const total = machinesCost + chemCost;
  const used = s.machines.length; const freeSlots = Math.max(0, machineSlots(s) - used); const liters = b.chems.reduce((a, x) => a + x.packs * 10, 0);
  const room = Math.max(0, chemStorageCap(s) - chemStock(s));
  const shortId = [...b.machines, ...b.chems.map((x) => x.brandId)].find((id) => isShort(s, id)); const shortName = shortId ? (machineById(s, shortId)?.name ?? CHEMICAL_BY_ID[shortId as ChemicalBrandId]?.name ?? shortId) : null;
  const needsTransporter = b.machines.some((id) => !!machineById(s, id)?.requiresTransporter); const hasTransporter = s.fleet.some((v) => v.canCarryHeavyMachines);
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? total * 0.19 / 1.19 : 0;
  const fitsSlots = b.machines.length <= freeSlots; const fitsStorage = liters <= room; const affordable = s.cash >= total;
  const closedId = [...b.machines.filter((id) => machineClosed(s, id)), ...b.chems.filter((x) => chemClosed(s, x.brandId)).map((x) => x.brandId)][0]; const closedName = closedId ? (machineById(s, closedId)?.name ?? CHEMICAL_BY_ID[closedId as ChemicalBrandId]?.name ?? closedId) : null;
  const reason = closedName ? `${closedName}: Anbieter ist insolvent – derzeit nicht bestellbar.` : shortName ? `${shortName} nicht lieferbar (Engpass).` : !fitsSlots ? `Nur ${freeSlots} Stellplätze frei (Paket: ${b.machines.length}).` : !fitsStorage ? `Chemie-Lager: nur ${Math.floor(room)} L frei (Paket: ${liters} L).` : !affordable ? 'Nicht genug Geld.' : null;
  return { id: b.id, listPrice: Math.round(list), total, saved: Math.round(list) - total, pct: b.discount, machinesCost, chemCost, netAfterVat: Math.round(total - vat), machineCount: b.machines.length, liters, freeSlots, room, fitsSlots, fitsStorage, affordable, short: shortName, needsTransporter, hasTransporter, ok: !reason, reason };
}
