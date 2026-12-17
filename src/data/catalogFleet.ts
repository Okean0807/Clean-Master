/** v1.54 Großmarkt – 7 Fahrzeugklassen (Kauf neu/gebraucht oder Leasing). Sie werden auf die 3 Kern-Fahrzeugklassen (Laderaum-Slots/Nutzlast) abgebildet. */
import type { FleetVehicle } from '../types/game';
export interface MarketVehicle {
  id: string; name: string; icon: string; vehicleClass: FleetVehicle['vehicleClass']; heavy: boolean; newPrice: number; usedPrice: number; lease: number; leaseDown: number; fuelPerDay: number;
  eco?: boolean; city?: boolean; osmose?: boolean; note: string;
}
export const MARKET_VEHICLES: MarketVehicle[] = [
  { id: 'v_privat', name: 'Privat-PKW (eigener)', icon: '🚗', vehicleClass: 'KOMBI', heavy: false, newPrice: 0, usedPrice: 0, lease: 0, leaseDown: 0, fuelPerDay: 7, note: 'Dein eigenes Auto – kostenlos, aber kleiner Laderaum, kein Gerätetransport.' },
  { id: 'v_klein', name: 'Kleinwagen (Citycar)', icon: '🚙', vehicleClass: 'KOMBI', heavy: false, newPrice: 15900, usedPrice: 6900, lease: 189, leaseDown: 600, fuelPerDay: 5, city: true, note: 'Spart in der Innenstadt Parkplatzsuche (−4 % Wegezeit), wenig Laderaum.' },
  { id: 'v_hochdach', name: 'Hochdachkombi', icon: '🚐', vehicleClass: 'KASTENWAGEN', heavy: false, newPrice: 24500, usedPrice: 13900, lease: 329, leaseDown: 900, fuelPerDay: 8, note: 'Solider Allrounder für kleine Crews.' },
  { id: 'v_l2h2', name: 'Kastenwagen L2H2', icon: '🚚', vehicleClass: 'KASTENWAGEN', heavy: true, newPrice: 29900, usedPrice: 18500, lease: 459, leaseDown: 1200, fuelPerDay: 11, note: 'Viel Laderaum, trägt schwere Geräte.' },
  { id: 'v_etrans', name: 'E-Transporter', icon: '⚡', vehicleClass: 'KASTENWAGEN', heavy: true, newPrice: 42900, usedPrice: 31000, lease: 599, leaseDown: 1800, fuelPerDay: 4, eco: true, note: 'Sehr niedrige Betriebskosten, Öko-Bonus bei Ausschreibungen und Gewerbekunden.' },
  { id: 'v_pritsche', name: 'Pritsche / Doppelkabine', icon: '🛻', vehicleClass: 'TRANSPORTER_RAMPE', heavy: true, newPrice: 31900, usedPrice: 21000, lease: 499, leaseDown: 1500, fuelPerDay: 13, note: 'Leitern, Gerüst, Winterdienst-Technik.' },
  { id: 'v_osmose', name: 'Spezial-Van Osmose', icon: '🧊', vehicleClass: 'TRANSPORTER_RAMPE', heavy: true, newPrice: 54000, usedPrice: 38500, lease: 790, leaseDown: 2500, fuelPerDay: 14, osmose: true, note: 'Fester DI-Tank und Pumpe – Glas & Fassade mit Reinwasser.' },
];
export const VEHICLE_BY_ID: Record<string, MarketVehicle> = Object.fromEntries(MARKET_VEHICLES.map((v) => [v.id, v]));
