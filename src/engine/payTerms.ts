// v1.62.2: EINE Quelle für das tatsächliche Zahlungsziel einer Rechnung (Simulation, Prognose, Angebots-Anzeige).
import { PRICING_PACKAGES } from '../data/catalog';
import type { ActiveContract, CustomerSegment, PricingPackageId } from '../types/game';

/** Tage bis zur Zahlung: Tarif-Ziel, bei Gewerbe minus Buchhaltungs-Bonus (0..1 × 20), mindestens 3. */
export function invoiceTermDays(segment: CustomerSegment, pkg: PricingPackageId, bookkeepBonus: number): number {
  let term = PRICING_PACKAGES[pkg].termDays;
  if (segment !== 'PRIVAT') term -= Math.round(bookkeepBonus * 20);
  return Math.max(3, term);
}


/** v1.62.2: erwarteter Rechnungsbetrag (netto) EINES Einsatzes – gleiche Bausteine wie `bookInvoice`: Stundensatz × Plan-Stunden × (1 − Partneranteil) + weiterberechnete Nebenkosten. */
export function expectedInvoiceNet(c: ActiveContract): number {
  const pa = c.plan?.passAmt; const extra = pa ? pa.travel + pa.fuel + pa.chem + (pa.call ?? 0) : 0;
  const base = c.estimatedHoursPerVisit * c.agreedHourlyRateNet * (1 - (c.partnerCutPercent ?? 0) / 100);
  return Math.round((base + extra) * 100) / 100;
}
