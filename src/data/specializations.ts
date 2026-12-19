/**
 * v1.55 Spezialisierungen: 7 Profile für Fachfirmen (Allrounder startet ohne). Reine Daten, keine Imports aus der Engine.
 * Jede bestehende `ServiceType` ist genau einer Spezialisierung zugeordnet (`SPEC_OF`) → alte Verträge/Spielstände bleiben gültig.
 */
import type { ServiceType } from '../types/game';
import type { MarketTag } from './catalogChemie';

/** v1.64: 19 Fachrichtungen (BIV/Innungen) in 6 Kategorien. Die 7 alten Profile (v1.55) bleiben als `FamId` (Familie) erhalten: Quests, Chemie-Katalog, Vorlagen und alte Spielstände. */
export type FamId = 'UNTERHALT' | 'MEDIZIN' | 'GLAS_FASSADE' | 'BAU' | 'BODEN' | 'GASTRO_IND' | 'SPEZIAL';
export type SpecId = 'BUERO' | 'PRIVAT' | 'TREPPENHAUS' | 'GLAS' | 'FASSADE' | 'SOLAR' | 'HAUSMEISTER' | 'BAU' | 'BODEN' | 'TEXTIL' | 'MEDIZIN_RKI' | 'REINRAUM_EDV' | 'INDUSTRIE' | 'GROSSKUECHE' | 'HOTEL' | 'VERKEHR' | 'BRAND' | 'TATORT' | 'EVENT';
export type SpecCat = 'WOHNEN_BUERO' | 'AUSSEN_HOEHE' | 'BAU_BODEN_TEXTIL' | 'MEDIZIN_TECH' | 'INDUSTRIE_HORECA' | 'NOTDIENST_EVENT';
export interface SpecInfo { id: SpecId; cat: SpecCat; fam: FamId; icon: string; label: string; short: string; tags: MarketTag[]; /** Profil-Lieferant im Großmarkt (Rabatt auf passende Artikel) */ supplier: 'CLEAN24' | 'GROSS' | 'PROFITECH' | 'GRUEN' | 'BOERSE'; examples: string }
export const SPEC_CATS: { id: SpecCat; icon: string; label: string }[] = [
  { id: 'WOHNEN_BUERO', icon: '🏢', label: 'Wohnen & Büro' }, { id: 'AUSSEN_HOEHE', icon: '🪜', label: 'Außen & Höhe' }, { id: 'BAU_BODEN_TEXTIL', icon: '🏗', label: 'Bau, Boden & Textil' },
  { id: 'MEDIZIN_TECH', icon: '🩺', label: 'Medizin & High-Tech' }, { id: 'INDUSTRIE_HORECA', icon: '🏭', label: 'Industrie, HoReCa & Verkehr' }, { id: 'NOTDIENST_EVENT', icon: '🚨', label: 'Notdienst & Events' },
];
const S = (id: SpecId, cat: SpecCat, fam: FamId, icon: string, label: string, short: string, tags: MarketTag[], supplier: SpecInfo['supplier'], examples: string): SpecInfo => ({ id, cat, fam, icon, label, short, tags, supplier, examples });
export const SPEC_LIST: SpecInfo[] = [
  S('BUERO', 'WOHNEN_BUERO', 'UNTERHALT', '🏢', 'Büro- & Verwaltungsreinigung', 'Büros, Behörden, Kitas, Schulen, Handel und Fitness – planbare Daueraufträge.', [], 'CLEAN24', 'Büro · Rathaus · Kita/Schule · Fitnessstudio'),
  S('PRIVAT', 'WOHNEN_BUERO', 'UNTERHALT', '🏠', 'Privat- & Haushaltsreinigung', 'Haushalt, Villen, Ferienwohnungen – persönliche Kunden, §-35a-Kunden.', [], 'CLEAN24', 'Villa · Wohnung · Ferienwohnung'),
  S('TREPPENHAUS', 'WOHNEN_BUERO', 'UNTERHALT', '🪜', 'Treppenhaus- & Wohnanlagenreinigung', 'Hausverwaltungen und WEG: Treppenhäuser, Keller, Eingänge – Preis je Partei.', [], 'CLEAN24', 'WEG-Treppenhaus · Wohnanlage'),
  S('GLAS', 'AUSSEN_HOEHE', 'GLAS_FASSADE', '🪟', 'Glas- & Fensterreinigung', 'Schaufenster, Wintergärten, Glasflächen und Rollläden.', ['GLAS'], 'GRUEN', 'Wintergarten · Schaufenster · Rollladen'),
  S('FASSADE', 'AUSSEN_HOEHE', 'GLAS_FASSADE', '🎨', 'Fassaden-, Denkmal- & Graffitireinigung', 'Fassaden über 12 m (Hubbühne), Denkmalpflege, Graffiti-Entfernung und Schutz.', ['GLAS'], 'GRUEN', 'Bürofassade · Graffiti · Denkmal'),
  S('SOLAR', 'AUSSEN_HOEHE', 'GLAS_FASSADE', '☀️', 'Solar- & Photovoltaikreinigung', 'PV-Anlagen und Solarparks – Höhe, Wasser und Fachwissen.', ['SOLAR'], 'GRUEN', 'Solarpark · Dach-PV'),
  S('HAUSMEISTER', 'AUSSEN_HOEHE', 'SPEZIAL', '🧹', 'Hausmeisterservice, Außenanlagen & Winterdienst', 'Pflaster, Dachrinne, Moos, Grünflächen und Winterdienst.', ['WINTER'], 'BOERSE', 'Pflaster · Dachrinne · Winterdienst'),
  S('BAU', 'BAU_BODEN_TEXTIL', 'BAU', '🏗', 'Bau- & Bauschlussreinigung', 'Baugrob-, Baufein- und Bauschlussreinigung sowie Wohnungsübergabe.', ['BAU'], 'GROSS', 'Baugrob · Bauschluss · Auszug/Übergabe'),
  S('BODEN', 'BAU_BODEN_TEXTIL', 'BODEN', '🧽', 'Grundreinigung, Bodenpflege & Beschichtung', 'Grundreinigung, Beschichtung, Naturstein und Parkett.', ['BODEN'], 'GROSS', 'PVC-Beschichtung · Kristallisation'),
  S('TEXTIL', 'BAU_BODEN_TEXTIL', 'BODEN', '🛋', 'Teppich-, Polster- & Gardinenreinigung', 'Sprühextraktion, Polster, Teppich und Textilien.', ['BODEN'], 'GROSS', 'Teppich · Polster · Gardinen'),
  S('MEDIZIN_RKI', 'MEDIZIN_TECH', 'MEDIZIN', '🩺', 'Praxis-, Klinik- & Pflegeheimreinigung (RKI)', 'Praxis, MVZ, Klinik und Pflege – strenge RKI-Hygiene, hohe Preise.', ['RKI'], 'PROFITECH', 'Zahnarzt · MVZ · Pflegeheim'),
  S('REINRAUM_EDV', 'MEDIZIN_TECH', 'MEDIZIN', '🔬', 'Reinraum-, Labor- & EDV-/Serverraumreinigung', 'Partikelarm: Labor, Reinraum und Rechenzentrum.', ['RKI'], 'PROFITECH', 'Labor · Reinraum · Serverraum'),
  S('INDUSTRIE', 'INDUSTRIE_HORECA', 'GASTRO_IND', '🏭', 'Industrie-, Hallen- & Maschinenreinigung', 'Hallen, Autohäuser, Tiefgaragen und Maschinen.', [], 'GROSS', 'Logistikhalle · Autohaus · Tiefgarage'),
  S('GROSSKUECHE', 'INDUSTRIE_HORECA', 'GASTRO_IND', '🍳', 'Großküchen- & Lebensmittelhygiene (HACCP)', 'Großküchen und Lebensmittelbetriebe nach HACCP.', ['HACCP'], 'GROSS', 'Betriebsrestaurant · Klinikküche'),
  S('HOTEL', 'INDUSTRIE_HORECA', 'GASTRO_IND', '🛎', 'Hotel- & Gastgewerbe-Housekeeping', 'Zimmer, Bäder, Wäsche – Hotels und Gastronomie.', ['HACCP'], 'GROSS', 'Hotel · Pension · Gaststätte'),
  S('VERKEHR', 'INDUSTRIE_HORECA', 'SPEZIAL', '🚌', 'Verkehrsmittel- & Fuhrparkreinigung (ÖPNV)', 'Busse, Bahnen und Fuhrparks – nachts, schnell, regelmäßig.', [], 'BOERSE', 'Bus · Tram · Fuhrpark'),
  S('BRAND', 'NOTDIENST_EVENT', 'SPEZIAL', '🔥', 'Brand-, Wasserschaden- & Bautrocknung', 'Brand- und Wasserschäden, Schimmel, Trocknung – Notdienst-Preise.', ['TATORT'], 'BOERSE', 'Wasserschaden · Brand'),
  S('TATORT', 'NOTDIENST_EVENT', 'SPEZIAL', '🚨', 'Tatort-, Messie- & Notdienst-Spezialreinigung', 'Tatort, Messie, Biogefahr und Notfall-Einsätze.', ['TATORT'], 'BOERSE', 'Tatort · Messie · Notdienst'),
  S('EVENT', 'NOTDIENST_EVENT', 'SPEZIAL', '🎪', 'Event- & Messereinigung', 'Messen, Konzerte und Veranstaltungen – kurze Fristen.', [], 'BOERSE', 'Messe · Konzert · Festival'),
];
export const SPEC_ORDER: SpecId[] = SPEC_LIST.map((x) => x.id);
export const SPECS = Object.fromEntries(SPEC_LIST.map((x) => [x.id, x])) as Record<SpecId, SpecInfo>;
/** Alte Profil-ID (v1.55–1.63) → neue Hauptrichtung (Migration). */
export const LEGACY_SPEC: Record<FamId, SpecId> = { UNTERHALT: 'BUERO', MEDIZIN: 'MEDIZIN_RKI', GLAS_FASSADE: 'GLAS', BAU: 'BAU', BODEN: 'BODEN', GASTRO_IND: 'INDUSTRIE', SPEZIAL: 'TATORT' };
export const isFamId = (x: unknown): x is FamId => typeof x === 'string' && x in LEGACY_SPEC;
export const famOfSpec = (id: SpecId): FamId => SPECS[id].fam;
export const SPEC_OF: Record<ServiceType, SpecId> = {
  HAUSHALT: 'PRIVAT', FERIENWOHNUNG: 'PRIVAT', TREPPENHAUS: 'TREPPENHAUS', UNTERHALT: 'BUERO', SUPERMARKT: 'BUERO', FITNESS: 'BUERO', KITA_SCHULE: 'BUERO', BEHOERDE: 'BUERO', AUTOHAUS: 'BUERO',
  PRAXIS_RKI: 'MEDIZIN_RKI', PFLEGEHEIM: 'MEDIZIN_RKI', REINRAUM: 'REINRAUM_EDV', SERVERRAUM: 'REINRAUM_EDV',
  GLAS: 'GLAS', ROLLLADEN: 'GLAS', FASSADE_SOLAR: 'SOLAR', GRAFFITI: 'FASSADE', DACHRINNE: 'HAUSMEISTER',
  BAUEND: 'BAU', WOHNUNGSEND: 'BAU', SONDER_BODEN: 'BODEN', TEPPICH_POLSTER: 'TEXTIL', TIEFGARAGE: 'INDUSTRIE',
  NOTDIENST_BIO: 'TATORT', MESSIE: 'TATORT', BRAND_WASSER: 'BRAND', EVENT_MESSE: 'EVENT', OEPNV: 'VERKEHR', WINTERDIENST: 'HAUSMEISTER',
};
/** Feinzuordnung einzelner Auftragsvorlagen (sonst `SPEC_OF[type]`). */
export const TPL_SPEC: Record<string, SpecId> = { u_kita: 'BUERO', i_kueche: 'GROSSKUECHE', i_hotel: 'HOTEL', i_halle_tender: 'INDUSTRIE', g_fassade: 'FASSADE', g_solar: 'SOLAR', g_graffiti: 'FASSADE', g_pflaster: 'HAUSMEISTER', s_winter: 'HAUSMEISTER', s_wasser: 'BRAND', s_brand: 'BRAND' };
/** v1.64: Plätze wachsen mit der Firma (Köpfe inkl. Inhaber): 1–2 → 2, 3–5 → 3, 6–9 → 4, 10–14 → 5, ab 15 → 6 (Full-Service). */
export const specSlotsFor = (heads: number): number => heads >= 15 ? 6 : heads >= 10 ? 5 : heads >= 6 ? 4 : heads >= 3 ? 3 : 2;
/** Höchstens 6 Profile (Plätze nach Firmengröße, `specSlotsFor`); Stufe 1 bei Wahl, Stufe 2/3 durch erledigte Profil-Einsätze mit Qualität ≥ `GOOD_Q`. */
export const MAX_SPECS = 6; export const GOOD_Q = 75; export const LEVEL_VISITS: [number, number] = [20, 65];
/** v1.58.1: Daueraufträge ohne Profil-Vorlage zählen nur anteilig (Fachleistungen 50 %, gewöhnliche Unterhaltsreinigung 25 %) – Profil-Aufträge (`tpl`) voll. */
export const OFF_PROFILE_W = 0.5; export const BASE_SPEC_W = 0.25; // Fach-Dauerauftrag ohne Vorlage 0,5; gewöhnliche Unterhaltsreinigung (Massengeschäft) 0,25
/** Bonus auf die Zuschlag-Chance (Wahrscheinlichkeit) im Profil: Stufe 1/2/3. */
export const SPEC_BID = [0, 0.04, 0.08, 0.12]; export const SPEC_DISCOUNT = [0, 0.03, 0.05, 0.08]; export const SPEC_SATISFACTION = [0, 1, 2, 3]; export const SPEC_LEAD = [0, 0.12, 0.2, 0.3];
