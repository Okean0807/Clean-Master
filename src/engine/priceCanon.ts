/** v1.53.1: Angebotspreis – eine kanonische Summe (Endpreis netto), drei Darstellungen. */
import type { ActiveContract } from '../types/game';
const r2 = (x: number): number => Math.round(x * 100) / 100;
export type PriceMode = 'HOURLY' | 'PER_SQM' | 'FLAT' | 'PER_PARTY';
export interface PriceBasis { areaM2: number; billedHours: number; /** v1.73.1: Treppenhaus – Parteien und Einsätze je Monat */ parteien?: number; visits?: number }
/** v1.73.1: Einsatzpreis = Parteien × €/Partei/Monat ÷ Einsätze je Monat. */
const partyF = (b: PriceBasis): number => Math.max(1, b.parteien ?? 1) / Math.max(0.1, b.visits ?? 1);
/** v1.73.1: vereinbarter Festbetrag je Einsatz; folgt späteren Preisänderungen des Vertragssatzes (Verlängerung, Anpassung, Index). */
export function fixedNetOf(c: Pick<ActiveContract, 'plan' | 'agreedHourlyRateNet'>): number | undefined {
  const p = c.plan; if (!p?.fixedNet || !p.pricingMode || p.pricingMode === 'HOURLY') return undefined;
  return p.fixedRate && p.fixedRate > 0 && Number.isFinite(c.agreedHourlyRateNet) ? r2(p.fixedNet * (c.agreedHourlyRateNet / p.fixedRate)) : p.fixedNet;
}


/** Anzeigewert eines Modus aus dem Endpreis netto (Endpreis/Std., Endpreis/m², Endpreis). */
export function displayOf(mode: PriceMode, endNet: number, b: PriceBasis): number {
  return mode === 'FLAT' ? r2(endNet) : mode === 'PER_PARTY' ? r2(endNet / partyF(b)) : mode === 'PER_SQM' ? r2(endNet / Math.max(1, b.areaM2)) : r2(endNet / Math.max(0.1, b.billedHours));
}
/** Endpreis netto aus einem eingegebenen Modus-Wert. */
export function endNetOf(mode: PriceMode, val: number, b: PriceBasis): number {
  return mode === 'FLAT' ? val : mode === 'PER_PARTY' ? val * partyF(b) : mode === 'PER_SQM' ? val * b.areaM2 : val * b.billedHours;
}
/** Wurde der Wert seit der letzten Umschaltung nicht verändert, gilt die exakte Summe `exact` (keine Rundungsdrift). */
export function resolveEndNet(mode: PriceMode, val: number, exact: number | null, b: PriceBasis): number {
  return exact != null && Math.abs(displayOf(mode, exact, b) - val) < 1e-9 ? exact : endNetOf(mode, val, b);
}
/** Basis-Stundensatz (vor Paket-/Umfangsfaktoren), der im Marktbezug genau `endNet` ergibt (Umsatz ist linear im Satz). */
export const baseRateFor = (endNet: number, market: number, marketRevenue: number): number => marketRevenue > 0 ? Math.round((market * endNet / marketRevenue) * 1000) / 1000 : market;

/** v1.62.5: Paketwechsel im Angebot – eigene Abweichung vom Markt (Verhältnis) bleibt erhalten; null = keine Abweichung (Standardpreis neu). */
export const keepDeviation = (prevEnd: number, prevMarket: number, newMarket: number): number | null =>
  prevMarket > 0 && newMarket > 0 && Math.abs(prevEnd - prevMarket) > 0.5 ? Math.round((prevEnd / prevMarket) * newMarket * 100) / 100 : null;
