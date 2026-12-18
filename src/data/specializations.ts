/**
 * v1.55 Spezialisierungen: 7 Profile für Fachfirmen (Allrounder startet ohne). Reine Daten, keine Imports aus der Engine.
 * Jede bestehende `ServiceType` ist genau einer Spezialisierung zugeordnet (`SPEC_OF`) → alte Verträge/Spielstände bleiben gültig.
 */
import type { ServiceType } from '../types/game';
import type { MarketTag } from './catalogChemie';

export type SpecId = 'UNTERHALT' | 'MEDIZIN' | 'GLAS_FASSADE' | 'BAU' | 'BODEN' | 'GASTRO_IND' | 'SPEZIAL';
export interface SpecInfo { id: SpecId; icon: string; label: string; short: string; tags: MarketTag[]; /** Profil-Lieferant im Großmarkt (Rabatt auf passende Artikel) */ supplier: 'CLEAN24' | 'GROSS' | 'PROFITECH' | 'GRUEN' | 'BOERSE'; examples: string }
export const SPEC_ORDER: SpecId[] = ['UNTERHALT', 'MEDIZIN', 'GLAS_FASSADE', 'BAU', 'BODEN', 'GASTRO_IND', 'SPEZIAL'];
export const SPECS: Record<SpecId, SpecInfo> = {
  UNTERHALT: { id: 'UNTERHALT', icon: '🏢', label: 'Unterhaltsreinigung', short: 'Wohnen, Treppenhäuser, Büros, Schulen, Handel, Fitness – planbare Daueraufträge.', tags: [], supplier: 'CLEAN24', examples: 'Villa · WEG-Treppenhaus · Büro · Kita/Schule · Rathaus' },
  MEDIZIN: { id: 'MEDIZIN', icon: '🩺', label: 'Medizin, RKI & Reinraum', short: 'Praxis, MVZ, Pflege, Labor und Reinraum – strenge Hygiene, hohe Preise.', tags: ['RKI'], supplier: 'PROFITECH', examples: 'Zahnarzt · MVZ · Pflegeheim · Labor/Reinraum' },
  GLAS_FASSADE: { id: 'GLAS_FASSADE', icon: '🪟', label: 'Glas, Fassade & Solar', short: 'Schaufenster, Wintergarten, Fassaden über 12 m, Photovoltaik, Graffiti.', tags: ['GLAS', 'SOLAR'], supplier: 'GRUEN', examples: 'Wintergarten · Fassade (Hubbühne) · PV-Anlage · Graffiti' },
  BAU: { id: 'BAU', icon: '🏗', label: 'Bau- & Bauschlussreinigung', short: 'Baugrob-, Baufein- und Bauschlussreinigung sowie Wohnungsübergabe.', tags: ['BAU'], supplier: 'GROSS', examples: 'Baugrob · Bauschluss · Auszug/Übergabe' },
  BODEN: { id: 'BODEN', icon: '🧽', label: 'Boden- & Teppichpflege', short: 'Grundreinigung, Beschichtung, Naturstein/Parkett, Teppich & Polster.', tags: ['BODEN'], supplier: 'GROSS', examples: 'PVC-Beschichtung · Kristallisation · Sprühextraktion' },
  GASTRO_IND: { id: 'GASTRO_IND', icon: '🍳', label: 'Gastro, Hotel & Industrie', short: 'Großküchen (HACCP), Hotel-Housekeeping, Hallen, Tiefgaragen.', tags: ['HACCP'], supplier: 'GROSS', examples: 'Großküche · Hotel · Logistikhalle · Tiefgarage' },
  SPEZIAL: { id: 'SPEZIAL', icon: '🚨', label: 'Spezial- & Notdienst', short: 'Wasser-/Brandschaden, Messie, Tatort, Event, Winterdienst, ÖPNV.', tags: ['TATORT', 'WINTER'], supplier: 'BOERSE', examples: 'Wasserschaden · Messie · Tatort · Event · Winterdienst' },
};
export const SPEC_OF: Record<ServiceType, SpecId> = {
  HAUSHALT: 'UNTERHALT', TREPPENHAUS: 'UNTERHALT', UNTERHALT: 'UNTERHALT', SUPERMARKT: 'UNTERHALT', FITNESS: 'UNTERHALT', KITA_SCHULE: 'UNTERHALT', BEHOERDE: 'UNTERHALT', FERIENWOHNUNG: 'UNTERHALT', AUTOHAUS: 'UNTERHALT',
  PRAXIS_RKI: 'MEDIZIN', PFLEGEHEIM: 'MEDIZIN', REINRAUM: 'MEDIZIN', SERVERRAUM: 'MEDIZIN',
  GLAS: 'GLAS_FASSADE', FASSADE_SOLAR: 'GLAS_FASSADE', ROLLLADEN: 'GLAS_FASSADE', GRAFFITI: 'GLAS_FASSADE', DACHRINNE: 'GLAS_FASSADE',
  BAUEND: 'BAU', WOHNUNGSEND: 'BAU',
  SONDER_BODEN: 'BODEN', TEPPICH_POLSTER: 'BODEN',
  TIEFGARAGE: 'GASTRO_IND',
  NOTDIENST_BIO: 'SPEZIAL', WINTERDIENST: 'SPEZIAL', MESSIE: 'SPEZIAL', BRAND_WASSER: 'SPEZIAL', EVENT_MESSE: 'SPEZIAL', OEPNV: 'SPEZIAL',
};
/** Höchstens 3 Profile; Stufe 1 bei Wahl, Stufe 2/3 durch erledigte Profil-Einsätze mit Qualität ≥ `GOOD_Q`. */
export const MAX_SPECS = 3; export const GOOD_Q = 75; export const LEVEL_VISITS: [number, number] = [20, 65];
/** v1.58.1: Daueraufträge ohne Profil-Vorlage zählen nur anteilig (Fachleistungen 50 %, gewöhnliche Unterhaltsreinigung 25 %) – Profil-Aufträge (`tpl`) voll. */
export const OFF_PROFILE_W = 0.5; export const BASE_SPEC_W = 0.25; // Fach-Dauerauftrag ohne Vorlage 0,5; gewöhnliche Unterhaltsreinigung (Massengeschäft) 0,25
/** Bonus auf die Zuschlag-Chance (Wahrscheinlichkeit) im Profil: Stufe 1/2/3. */
export const SPEC_BID = [0, 0.04, 0.08, 0.12]; export const SPEC_DISCOUNT = [0, 0.03, 0.05, 0.08]; export const SPEC_SATISFACTION = [0, 1, 2, 3]; export const SPEC_LEAD = [0, 0.12, 0.2, 0.3];
