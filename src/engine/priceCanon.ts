/** v1.53.1: Angebotspreis – eine kanonische Summe (Endpreis netto), drei Darstellungen. */
export type PriceMode = 'HOURLY' | 'PER_SQM' | 'FLAT';
export interface PriceBasis { areaM2: number; billedHours: number }

const r2 = (x: number): number => Math.round(x * 100) / 100;

/** Anzeigewert eines Modus aus dem Endpreis netto (Endpreis/Std., Endpreis/m², Endpreis). */
export function displayOf(mode: PriceMode, endNet: number, b: PriceBasis): number {
  return mode === 'FLAT' ? r2(endNet) : mode === 'PER_SQM' ? r2(endNet / Math.max(1, b.areaM2)) : r2(endNet / Math.max(0.1, b.billedHours));
}
/** Endpreis netto aus einem eingegebenen Modus-Wert. */
export function endNetOf(mode: PriceMode, val: number, b: PriceBasis): number {
  return mode === 'FLAT' ? val : mode === 'PER_SQM' ? val * b.areaM2 : val * b.billedHours;
}
/** Wurde der Wert seit der letzten Umschaltung nicht verändert, gilt die exakte Summe `exact` (keine Rundungsdrift). */
export function resolveEndNet(mode: PriceMode, val: number, exact: number | null, b: PriceBasis): number {
  return exact != null && Math.abs(displayOf(mode, exact, b) - val) < 1e-9 ? exact : endNetOf(mode, val, b);
}
/** Basis-Stundensatz (vor Paket-/Umfangsfaktoren), der im Marktbezug genau `endNet` ergibt (Umsatz ist linear im Satz). */
export const baseRateFor = (endNet: number, market: number, marketRevenue: number): number => marketRevenue > 0 ? Math.round((market * endNet / marketRevenue) * 1000) / 1000 : market;
