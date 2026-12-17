/** v1.54 Großmarkt – 5 Lieferanten mit eigenen Regeln. (Die Hersteller-Preisindizes liegen weiter in engine/suppliers.ts.) */
import type { Tier } from './catalogChemie';
export type MarketCat = 'CHEM' | 'TOOL' | 'PSA' | 'HYG' | 'MACHINE';
export type MSupplierId = 'CLEAN24' | 'GROSS' | 'PROFITECH' | 'GRUEN' | 'BOERSE';
export interface MSupplier {
  id: MSupplierId; name: string; icon: string; tagline: string; cats: MarketCat[]; tiers: Tier[]; priceMult: number;
  /** Versandkosten unter dem Warenwert */ ship?: { below: number; fee: number }; prepay: boolean; outage?: number; staffel?: boolean; credit?: boolean; rebate?: number; deposit?: boolean; freeMaint?: boolean; used?: boolean; rental?: boolean;
  newMachines?: boolean;
}
export const SUPPLIERS: MSupplier[] = [
  { id: 'CLEAN24', name: 'CleanDiscount24', icon: '🪙', tagline: 'Billig, Vorkasse, Versand unter 150 € – manchmal nicht lieferbar', cats: ['CHEM', 'TOOL', 'PSA', 'HYG'], tiers: ['BUDGET', 'STANDARD'], priceMult: 0.92, ship: { below: 150, fee: 9.9 }, prepay: true, outage: 0.06 },
  { id: 'GROSS', name: 'Reinigungsgroßhandel Nord', icon: '🏭', tagline: 'Staffelpreise (−8/−15/−22 %), Kauf auf Rechnung bei gutem Ruf', cats: ['CHEM', 'TOOL', 'PSA', 'HYG', 'MACHINE'], tiers: ['BUDGET', 'STANDARD', 'PROFI'], priceMult: 1, staffel: true, credit: true, prepay: false, newMachines: true },
  { id: 'PROFITECH', name: 'ProfiTech Markenpartner', icon: '💼', tagline: 'Nur Profi & Premium, Wartung im 1. Jahr frei, Jahresrückvergütung 4 %', cats: ['CHEM', 'TOOL', 'PSA', 'HYG', 'MACHINE'], tiers: ['PROFI', 'OEKO'], priceMult: 1.08, prepay: false, rebate: 0.04, freeMaint: true, newMachines: true },
  { id: 'GRUEN', name: 'GrünGlanz Öko-Kontor', icon: '🌿', tagline: 'Zertifizierte Öko-Ware, Pfand auf Kanister (−10 %)', cats: ['CHEM', 'TOOL', 'HYG'], tiers: ['OEKO'], priceMult: 1.05, prepay: false, deposit: true },
  { id: 'BOERSE', name: 'Maschinen-Börse & Mietpark', icon: '♻️', tagline: 'Wöchentlich 3–5 Gebrauchtgeräte (−30…−60 %) und Tagesmiete', cats: ['MACHINE'], tiers: ['BUDGET', 'STANDARD', 'PROFI', 'OEKO'], priceMult: 1, prepay: true, used: true, rental: true },
];
export const SUPPLIER_BY_ID: Record<MSupplierId, MSupplier> = Object.fromEntries(SUPPLIERS.map((x) => [x.id, x])) as Record<MSupplierId, MSupplier>;
export const STAFFEL = [{ from: 30, pct: 0.22 }, { from: 15, pct: 0.15 }, { from: 5, pct: 0.08 }] as const;
export const DEPOSIT_PCT = 0.1;
export const CREDIT = { minStars: 3.5, days: [14, 30] as [number, number] };
