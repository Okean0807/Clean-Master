/**
 * v1.8 Angebots-Checkliste: Leistungsoptionen mit Wirkung auf Zeit, Chemie, Preis (Zuschlag) und Kundenbindung.
 * Blatt-Modul ohne Imports aus der Engine (wird von Simulation und Angebots-Rechner genutzt).
 */
import type { JobOffer } from '../types/game';

export type ServiceOptionId = 'DESINFEKTION' | 'FENSTER' | 'BODEN' | 'HYGIENE' | 'ECO' | 'NACHT' | 'NOTDIENST_BEREIT';
export interface ServiceOptionDef {
  id: ServiceOptionId; label: string; icon: string; desc: string;
  hoursPct: number; chemPct: number; pricePct: number; loyalty: number; noiseCapDb?: number;
  /** Wie gut passt die Option zum Kunden? 0–1 (Zuschlag-Chance steigt bei passenden Optionen). */
  fit: (o: JobOffer) => number;
}
export const SERVICE_OPTIONS: Record<ServiceOptionId, ServiceOptionDef> = {
  DESINFEKTION: { id: 'DESINFEKTION', label: 'Desinfektion', icon: '✚', desc: 'Kontaktflächen & Sanitär desinfiziert (RKI-Mittel empfohlen)', hoursPct: 0.1, chemPct: 0.25, pricePct: 0.09, loyalty: 1, fit: (o) => (o.requiresRki || o.serviceType === 'NOTDIENST_BIO' ? 1 : o.segment === 'KLEINGEWERBE' ? 0.6 : 0.3) },
  FENSTER: { id: 'FENSTER', label: 'Fenster & Glas', icon: '🪟', desc: 'Fenster, Glastüren, Rahmen', hoursPct: 0.22, chemPct: 0.08, pricePct: 0.06, loyalty: 1, fit: (o) => (o.serviceType === 'GLAS' ? 0 : o.segment === 'MITTELSTAND' || o.segment === 'KLEINGEWERBE' ? 0.7 : 0.4) },
  BODEN: { id: 'BODEN', label: 'Bodenpflege', icon: '🧽', desc: 'Intensivpflege / Politur der Böden', hoursPct: 0.18, chemPct: 0.15, pricePct: 0.07, loyalty: 2, fit: (o) => (o.surface === 'PARKETT' || o.surface === 'MARMOR_NATURSTEIN' ? 0.9 : 0.4) },
  HYGIENE: { id: 'HYGIENE', label: 'Hygiene-Material inkl.', icon: '🧻', desc: 'Seife, Papier, Müllbeutel werden von dir gestellt', hoursPct: 0, chemPct: 0.3, pricePct: 0.05, loyalty: 3, fit: (o) => (o.segment === 'PRIVAT' ? 0.2 : 0.7) },
  ECO: { id: 'ECO', label: 'Eco-Chemie', icon: '🌿', desc: 'Zertifizierte Öko-Mittel (Öko-Marke wählen!)', hoursPct: 0.04, chemPct: 0.1, pricePct: 0.06, loyalty: 3, fit: (o) => (o.requiresEco ? 1 : o.segment === 'GROSSKONZERN' ? 0.8 : 0.4) },
  NACHT: { id: 'NACHT', label: 'Nacht-/Leise-Tarif', icon: '🌙', desc: 'Arbeit in Ruhezeiten: Geräte max. 62 dB', hoursPct: 0, chemPct: 0, pricePct: 0.15, loyalty: 2, noiseCapDb: 62, fit: (o) => (o.maxNoiseDb !== undefined ? 1 : o.requiredShift === 'TAG' ? 0.2 : 0.7) },
  NOTDIENST_BEREIT: { id: 'NOTDIENST_BEREIT', label: 'Rufbereitschaft', icon: '🚨', desc: 'Erreichbar für Notfälle (Wasserschaden, Verschmutzung)', hoursPct: 0, chemPct: 0, pricePct: 0.08, loyalty: 6, fit: (o) => (o.segment === 'HAUSVERWALTUNG' || o.segment === 'GROSSKONZERN' ? 0.9 : o.segment === 'MITTELSTAND' ? 0.7 : 0.2) },
};
export const OPTION_IDS = Object.keys(SERVICE_OPTIONS) as ServiceOptionId[];
const defs = (o?: readonly string[]) => (o ?? []).map((id) => SERVICE_OPTIONS[id as ServiceOptionId]).filter(Boolean);
export const optionHoursFactor = (o?: readonly string[]) => 1 + defs(o).reduce((a, d) => a + d.hoursPct, 0);
export const optionChemFactor = (o?: readonly string[]) => 1 + defs(o).reduce((a, d) => a + d.chemPct, 0);
export const optionPriceFactor = (o?: readonly string[]) => 1 + defs(o).reduce((a, d) => a + d.pricePct, 0);
export const optionLoyalty = (o?: readonly string[]) => defs(o).reduce((a, d) => a + d.loyalty, 0);
export const optionNoiseCap = (o?: readonly string[]) => { const c = defs(o).map((d) => d.noiseCapDb).filter((x): x is number => x !== undefined); return c.length ? Math.min(...c) : undefined; };
/** Kopie des Angebots mit gewählten Optionen (inkl. Lärmgrenze des Nacht-Tarifs). */
export function withOptions(offer: JobOffer, options: readonly string[] = []): JobOffer {
  const valid = options.filter((x) => x in SERVICE_OPTIONS); if (!valid.length && !offer.options) return offer;
  const cap = optionNoiseCap(valid);
  return { ...offer, options: valid, maxNoiseDb: cap === undefined ? offer.maxNoiseDb : Math.min(offer.maxNoiseDb ?? 999, cap) };
}
