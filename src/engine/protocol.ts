/**
 * v1.9: Reinigungsprotokoll – Tuch-/Zonenwechsel als Spieler-Entscheidung.
 * Reine Daten und Funktionen (kein Import aus roomModel, damit keine Zyklen entstehen).
 */
import type { JobOffer } from '../types/game';

export type ProtocolId = 'STRIKT' | 'STANDARD' | 'SCHNELL';
export interface ProtocolDef { id: ProtocolId; label: string; icon: string; short: string; desc: string; minPerChange: number; timeFactor: number; clothQty: number; extraCost: number; crossMult: number }
export const PROTOCOLS: Record<ProtocolId, ProtocolDef> = {
  STRIKT: { id: 'STRIKT', label: 'Strikt', icon: '🛡', short: 'Tuch- & Inventarwechsel je Zone', desc: 'Nach jeder Zone werden Tücher und Inventar gewechselt: keine Kreuzkontamination, aber ca. 4 min mehr je Wechsel, doppelter Tuchverbrauch und Wäschekosten.', minPerChange: 4, timeFactor: 1, clothQty: 2, extraCost: 2.5, crossMult: 0 },
  STANDARD: { id: 'STANDARD', label: 'Standard', icon: '🧽', short: 'Übliches Vorgehen', desc: 'Wie bisher: Tuchwechsel hängt von Sorgfalt, Erschöpfung und Eigenschaften der Person ab.', minPerChange: 0, timeFactor: 1, clothQty: 1, extraCost: 0, crossMult: 1 },
  SCHNELL: { id: 'SCHNELL', label: 'Ökonomisch', icon: '⚡', short: 'Schneller, weniger Material', desc: 'Weniger Wechsel: ca. 6 % schneller, weniger Tücher – aber höheres Kreuzkontaminations-, Beschwerde- und Prüfrisiko (vor allem in Praxis/Klinik, Küche, Büro).', minPerChange: 0, timeFactor: 0.94, clothQty: 1, extraCost: 0, crossMult: 1.6 },
};
export const PROTOCOL_IDS = Object.keys(PROTOCOLS) as ProtocolId[];
export const protocolOf = (o: Pick<JobOffer, 'protocol'>): ProtocolId => o.protocol && o.protocol in PROTOCOLS ? o.protocol : 'STANDARD';
/** Empfindlichkeit des Sektors: 1 = Praxis/Klinik/Bio, 0,5 = Büro/Gastro-Küche, sonst 0,25. */
export const sensitivity = (o: Pick<JobOffer, 'serviceType' | 'requiresRki'>): number =>
  o.requiresRki || o.serviceType === 'PRAXIS_RKI' || o.serviceType === 'NOTDIENST_BIO' ? 1 : o.serviceType === 'UNTERHALT' ? 0.5 : 0.25;
export const SENS_LABEL = (v: number) => (v >= 1 ? 'sehr empfindlich (Praxis/Klinik)' : v >= 0.5 ? 'empfindlich (Büro/Küche)' : 'unkritisch');
/** Dauer mit Protokoll: Strikt + Minuten je Farbwechsel, Ökonomisch × 0,94. */
export function protocolHours(hours: number, o: Pick<JobOffer, 'protocol'>, colorCount: number): number {
  const d = PROTOCOLS[protocolOf(o)];
  return Math.round((hours * d.timeFactor + (d.minPerChange * Math.max(0, colorCount - 1)) / 60) * 10) / 10;
}
export const CLOTH_REBUY = 6; // € je fehlender Tuchfarbe (Reservetücher)
export const CLOTH_WASH_H = 0.17; // ≈ 10 min je Farbe (auswaschen/trocknen)
/** Hygiene-Vorfall-Chance im Schnellmodus je Einsatz (vor Eigenschaften/Zertifikaten). */
export const QUICK_INCIDENT = 0.05;
export const HYGIENE_FINE = 500;
