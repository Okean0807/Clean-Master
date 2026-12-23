/**
 * v1.73.0: Lohnkosten-Basis der Kalkulation (rein): Entgeltgruppe je Leistung, Lohn inkl. AG-Abgaben,
 * Untergrenzen für Marktsatz und Konkurrenz, Kurzeinsatz-Zuschlag. Einzige Quelle für `marketRate` und alle Rivalen-Preise.
 */
import type { JobOffer, ServiceType } from '../types/game';
import { lgRate } from './tarifRtv';

/** Lohngruppe (RTV 2026), mit der eine Leistung üblicherweise ausgeführt wird. */
export const SERVICE_LG: Record<ServiceType, number> = {
  HAUSHALT: 1, TREPPENHAUS: 1, UNTERHALT: 1, GLAS: 6, PRAXIS_RKI: 2, BAUEND: 4, WOHNUNGSEND: 4, NOTDIENST_BIO: 3, SONDER_BODEN: 4, TEPPICH_POLSTER: 4, FASSADE_SOLAR: 7, WINTERDIENST: 1,
  TIEFGARAGE: 4, ROLLLADEN: 6, FERIENWOHNUNG: 1, MESSIE: 3, SUPERMARKT: 1, FITNESS: 1, AUTOHAUS: 4, KITA_SCHULE: 1, PFLEGEHEIM: 2, BEHOERDE: 1, GRAFFITI: 6, BRAND_WASSER: 3, SERVERRAUM: 3, REINRAUM: 3, EVENT_MESSE: 1, OEPNV: 1, DACHRINNE: 4,
};
/** v1.73.1: Arbeitgeberanteil SV 21 % + Umlagen 4 % (= `ECON.socialRate + ECON.leaveRate`, Test 4bl). Urlaub/Krankheit/Feiertage laufen als Monatsrücklage (`ECON.absenceRate`). */
export const AG_LOAD = 0.25;
/** Lohn inkl. AG-Abgaben je Stunde (LG 1: 18,75 €). */
export const loadedWage = (lg: number): number => lgRate(lg) * (1 + AG_LOAD);
/** Kein Konkurrent bietet unter Lohn inkl. AG-Abgaben × 1,35 (LG 1: 25,32 €/h) – darunter zahlt jeder Einsatz drauf. */
export const RIVAL_FLOOR = 1.35;
/** Preisdrücker liegen höchstens 15 % unter dem Marktsatz. */
export const RIVAL_MIN_MULT = 0.85;
/** Marktsatz nie unter Lohn inkl. AG-Abgaben × 1,55 (LG 1: 29,06 €/h), auch in günstigen Stadtteilen. */
export const MARKET_FLOOR = 1.55;
export const rivalFloor = (type: ServiceType): number => Math.ceil(loadedWage(SERVICE_LG[type]) * RIVAL_FLOOR * 100) / 100;
export const marketFloor = (type: ServiceType): number => loadedWage(SERVICE_LG[type]) * MARKET_FLOOR;
/** Kostendeckung je Einsatz auch bei 30 min Anfahrt: Lohn für Arbeit + 0,1 h Rüst + 0,5 h Weg, 3 € Kraftstoff, ab LG 2 +3 € Fachmaterial, Chemie nach Fläche – umgelegt auf die Arbeitsstunden. */
export const visitFloor = (type: ServiceType, hours: number, areaM2: number): number => {
  if (!Number.isFinite(hours) || hours <= 0) return 0;
  const h = Math.max(0.1, hours); return loadedWage(SERVICE_LG[type]) * (1 + 0.6 / h) + (3 + (SERVICE_LG[type] > 1 ? 3 : 0) + areaM2 * 0.006) / h;
};
/** Preis eines Konkurrenten: Marktsatz × Preisfaktor, begrenzt durch Preisdrücker- und Lohnkosten-Untergrenze. */
export const rivalRate = (type: ServiceType, market: number, mult: number): number => Math.max(rivalFloor(type), market * Math.max(RIVAL_MIN_MULT, mult));

/** Kurzeinsatz (≤ 2 h): Rüst- und Wegezeit verteilen sich auf wenige Stunden, der Markt zahlt dafür einen höheren Stundensatz (Mindesteinsatz). */
export const SHORT_VISIT = { belowH: 2, extraH: 0.7 } as const;
export const shortVisitFactor = (hours: number): number => {
  if (!Number.isFinite(hours) || hours <= 0 || hours >= SHORT_VISIT.belowH) return 1;
  const h = Math.max(0.1, hours); return (h + SHORT_VISIT.extraH * (1 - h / SHORT_VISIT.belowH)) / h;
};

// ---------- v1.73.1: Treppenhaus – Preis je Partei und Monat ----------
/** Einsätze je Monat bei 1×/Woche. */
export const VISITS_PER_WEEKDAY = 4.33;
/** Marktrahmen Treppenhaus je Partei und Monat bei 1×/Woche (Stadtteil, Hausgröße); 14-tägig anteilig. */
export const PARTEI_REF = { low: 10, high: 18 } as const;
/** Parteien eines Treppenhauses (rein, ohne Zufall): Fläche/16 m² ± 1 nach Hash der Anfrage-ID, mindestens 6. */
export function parteienOf(offer: Pick<JobOffer, 'serviceType' | 'areaM2'> & Partial<Pick<JobOffer, 'id'>>): number {
  if (offer.serviceType !== 'TREPPENHAUS') return 0;
  const id = offer.id ?? ''; let h = id ? 0 : 1; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return Math.max(6, Math.min(60, Math.round(offer.areaM2 / 16) + (h % 3) - 1));
}
/** Marktsatz (€/h) so begrenzen, dass der Preis je Partei im Marktrahmen bleibt. */
export function parteiRate(offer: Pick<JobOffer, 'serviceType' | 'areaM2'> & Partial<Pick<JobOffer, 'id'>>, rate: number, hours: number): number {
  const n = parteienOf(offer); if (!n || !(hours > 0)) return rate;
  const h = Math.max(0.1, Math.round(hours * 10) / 10); const at = (perParty: number) => (perParty * n) / VISITS_PER_WEEKDAY / h;
  return Math.min(at(PARTEI_REF.high), Math.max(at(PARTEI_REF.low), rate));
}
