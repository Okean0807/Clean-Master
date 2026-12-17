/**
 * v1.54 Großmarkt – Zustand + schlanke Wirkungs-Hooks (importiert nur Daten/Typen → keine Zirkelbezüge zu gear/suppliers/simulation).
 * Ohne Käufe im Großmarkt (`market` fehlt/leer) ist alles neutral → Wirtschafts-Bot und Balance bleiben unverändert.
 */
import type { Tier } from '../data/catalogChemie';
import { TIER_INFO } from '../data/catalogChemie';
import type { GameData } from '../types/state';

export interface UsedMachine { id: string; type: string; tier: Tier; name: string; price: number; cond: number; week: number }
export interface Rental { id: string; kind: 'MACHINE' | 'LIFT'; name: string; from: number; until: number; perDay: number; machineId?: string }
export interface CreditLine { id: string; amount: number; due: number; label: string; cat: 'CHEMICALS' | 'GEAR' | 'MACHINES'; capex: boolean; supplier: string }
export interface MarketState {
  /** Marke (Basis-Chemie) → Preisstufe der zuletzt gekauften Charge */ tierOf: Record<string, Tier>;
  /** Artikel-ID → Einheiten (Werkzeug/PSA/Hygiene/Sack/Set) */ stock: Record<string, number>;
  week: number; offers: { id: string; pct: number }[]; used: UsedMachine[]; rentals: Rental[]; credit: CreditLine[];
  /** Jahresumsatz je Lieferant (Rückvergütung) */ spent: Record<string, number>; rebateDay: number;
  /** Hygiene-Service je Vertrag */ hygiene: Record<string, boolean>; hygRev: number; hygCount: number; hygWarnDay: number;
  /** Gerät → Tag bis zu dem ProfiTech die Wartung übernimmt */ maintFree: Record<string, number>; liftUntil: number; canisters: number; saved: number; log: string[];
}
export const emptyMarket = (): MarketState => ({ tierOf: {}, stock: {}, week: -1, offers: [], used: [], rentals: [], credit: [], spent: {}, rebateDay: 0, hygiene: {}, hygRev: 0, hygCount: 0, hygWarnDay: 0, maintFree: {}, liftUntil: 0, canisters: 0, saved: 0, log: [] });
export const marketOf = (s: Pick<GameData, 'bazaar'>): MarketState => s.bazaar ?? emptyMarket();
/** Verbrauchsfaktor der Chemie je Preisstufe der Charge (Budget ×1,35 … Öko ×0,7); ohne Großmarkt-Einkauf 1. */
export const tierUse = (s: { bazaar?: MarketState } | undefined, brandId: string): number => { const t = s?.bazaar?.tierOf[brandId]; return t ? TIER_INFO[t].use : 1; };
/** v1.55: Zeit-/Beschwerdefaktor der Preisstufe (TIER_INFO) für die genutzte Marke; ohne Großmarkt-Einkauf 1. */
export const tierFx = (s: { bazaar?: MarketState } | undefined, brandId: string): { hours: number; complaint: number } => { const t = s?.bazaar?.tierOf[brandId]; return t ? { hours: TIER_INFO[t].hours, complaint: TIER_INFO[t].complaint } : { hours: 1, complaint: 1 }; };
/** Qualitätsbonus/-malus aus der Stufe der Chemie, die gerade im Lager liegt (Ø, −2 … +2). */
export function marketQBonus(s: { bazaar?: MarketState; chemicals?: { brandId: string; litersRemaining: number }[] }): number {
  const m = s.bazaar; if (!m || !s.chemicals) return 0;
  const q: number[] = []; for (const c of s.chemicals) { const t = m.tierOf[c.brandId]; if (t && c.litersRemaining > 0.5) q.push(TIER_INFO[t].q); }
  return q.length ? Math.round((q.reduce((a, b) => a + b, 0) / q.length) * 100) / 100 : 0;
}
/** Ergo-Stiel im Bestand → etwas weniger Ermüdung (×0,97). */
export const marketFatigue = (s: { bazaar?: MarketState }): number => { const st = s.bazaar?.stock; return st && Object.entries(st).some(([k, n]) => n > 0 && k.startsWith('tool_ergo_')) ? 0.97 : 1; };
