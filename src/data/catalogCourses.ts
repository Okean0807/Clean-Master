/**
 * v1.56 Kurskatalog: 22 Kurse in 6 Kategorien mit Preis, Dauer (Tage), Auffrischung (Tage, 0 = unbefristet) und Spielwirkung.
 * Die sechs Alt-Kurse (CHEMIE, HYGIENE, HOEHE, MASCHINEN, KUNDEN, PSA) behalten ID und Zertifikat – bereits erworbene Zertifikate bleiben gültig.
 */
import type { CertificateType, EmployeeStats } from '../types/game';

export type CourseId = 'CHEMIE' | 'HYGIENE' | 'HOEHE' | 'MASCHINEN' | 'KUNDEN' | 'PSA'
  | 'ERSTE_HILFE' | 'HACCP' | 'LEITER' | 'FARBEN4' | 'ERGO' | 'DESINFEKTOR' | 'REINRAUM' | 'BODEN' | 'GLAS_PROFI' | 'IPAF' | 'GRAFFITI' | 'FUEHRER_BE' | 'VORARBEITER' | 'OBJEKTLEITER' | 'ADA' | 'MEISTER';
export type CourseCat = 'PFLICHT' | 'BASIS' | 'MEDIZIN' | 'TECHNIK' | 'HOEHE_GLAS' | 'SPEZIAL' | 'KARRIERE';
export const COURSE_CATS: readonly { id: CourseCat; icon: string; label: string }[] = [
  { id: 'PFLICHT', icon: '⚖️', label: 'Pflicht & Basis' }, { id: 'MEDIZIN', icon: '🩺', label: 'Medizin & Hygiene' },
  { id: 'TECHNIK', icon: '🔌', label: 'Technik & Böden' }, { id: 'HOEHE_GLAS', icon: '🪟', label: 'Höhe & Glas' }, { id: 'SPEZIAL', icon: '🚒', label: 'Spezialnischen' }, { id: 'KARRIERE', icon: '🎓', label: 'Karriere & Führung' },
];
export interface CourseDef {
  id: CourseId; cat: CourseCat; icon: string; label: string; cert: CertificateType; days: number; cost: number; teaser: string; effects: string[]; boosts: Partial<EmployeeStats>;
  /** Auffrischung nach … Tagen (360 = 1 Jahr); 0 = unbefristet */ refresh: number;
  /** Mindest-Firmenstufe in Einsteiger-/Schrittweise-Modus (1–3) */ stage: 1 | 2 | 3;
  /** Karriere: Voraussetzung (Zertifikat) */ needs?: CertificateType;
}
const Y = 360;
export const COURSE_DEFS: readonly CourseDef[] = [
  { id: 'CHEMIE', cat: 'PFLICHT', icon: '🧪', label: 'Arbeitssicherheit & Gefahrstoffe (TRGS 510)', cert: 'CHEMIE', days: 1, cost: 120, teaser: 'Gefahrstoffe sicher lagern und einsetzen – Pflicht nach BG BAU.', effects: ['Schadensrisiko durch falschen pH −40 %', 'Chemie-Kompetenz +6', 'Stärkt Gebote bei Öko-/Starkverschmutzung'], boosts: { chemieKompetenz: 6 }, refresh: Y, stage: 1 },
  { id: 'ERSTE_HILFE', cat: 'PFLICHT', icon: '🩹', label: 'Erste-Hilfe-Kurs', cert: 'ERSTE_HILFE', days: 1, cost: 60, teaser: 'Ersthelfer im Betrieb (alle 2 Jahre).', effects: ['Unfallfolgen im Einsatz milder', 'Belastbarkeit +2'], boosts: { belastbarkeit: 2 }, refresh: 2 * Y, stage: 1 },
  { id: 'HACCP', cat: 'PFLICHT', icon: '🍽', label: 'IfSG & HACCP', cert: 'HACCP', days: 1, cost: 90, teaser: 'Belehrung nach Infektionsschutzgesetz – Zugang zu Gastro und Großküche.', effects: ['Öffnet HACCP-Aufträge (Gastro/Hotel)', 'Sorgfalt +2'], boosts: { sorgfalt: 2 }, refresh: 2 * Y, stage: 1 },
  { id: 'LEITER', cat: 'PFLICHT', icon: '🪜', label: 'DGUV Leiternprüfung', cert: 'LEITER', days: 1, cost: 240, teaser: 'Befähigte Person für Leitern und Tritte (alle 3 Jahre).', effects: ['Leitersturz-Risiko −50 %', 'Zulässig für Leiterarbeit'], boosts: {}, refresh: 3 * Y, stage: 1 },
  { id: 'FARBEN4', cat: 'PFLICHT', icon: '🎨', label: '4-Farben-System & Materialkunde', cert: 'FARBEN4', days: 1, cost: 180, teaser: 'Farbcodierte Tücher, Oberflächenkunde.', effects: ['Oberflächenschäden −70 %', 'Qualität +4 %'], boosts: { sorgfalt: 4 }, refresh: 0, stage: 1 },
  { id: 'ERGO', cat: 'PFLICHT', icon: '🧘', label: 'Ergonomie & Effizienz', cert: 'ERGONOMIE', days: 1, cost: 220, teaser: 'Rückenschonend und schneller arbeiten.', effects: ['Tempo +8 %', 'Erschöpfung −15 %'], boosts: { tempo: 6, belastbarkeit: 4 }, refresh: 0, stage: 1 },
  { id: 'HYGIENE', cat: 'MEDIZIN', icon: '🧼', label: 'RKI-Hygiene', cert: 'RKI', days: 3, cost: 380, teaser: 'Praxen, Pflege, Gesundheitsamt.', effects: ['Öffnet RKI-Aufträge (Praxis)', 'Kreuzkontamination −40 %', 'Sorgfalt +3'], boosts: { sorgfalt: 3 }, refresh: 2 * Y, stage: 1 },
  { id: 'DESINFEKTOR', cat: 'MEDIZIN', icon: '🧫', label: 'Staatl. gepr. Desinfektor', cert: 'DESINFEKTOR', days: 10, cost: 1850, teaser: 'Klinik, OP, Tatort – höchste Hygienestufe.', effects: ['Öffnet Klinik-/OP-/Tatort-Spitzenaufträge', 'Sorgfalt +4, Chemie +4'], boosts: { sorgfalt: 4, chemieKompetenz: 4 }, refresh: 3 * Y, stage: 2, needs: 'RKI' },
  { id: 'REINRAUM', cat: 'MEDIZIN', icon: '🔬', label: 'Reinraum ISO 14644', cert: 'REINRAUM', days: 3, cost: 780, teaser: 'Partikelarm reinigen – Labor und Halbleiter.', effects: ['Öffnet Reinraum-Aufträge', 'Sorgfalt +3'], boosts: { sorgfalt: 3 }, refresh: 0, stage: 2, needs: 'RKI' },
  { id: 'MASCHINEN', cat: 'TECHNIK', icon: '🔌', label: 'Maschinenführer', cert: 'MASCHINEN', days: 2, cost: 320, teaser: 'Scheuersauger sicher und leise bedienen.', effects: ['Maschinen-Tempo +15 %', 'Geräte-Verschleiß −30 %', 'Weniger Schaden durch Scheuermaschinen'], boosts: { technikAffinitaet: 6 }, refresh: 0, stage: 1 },
  { id: 'BODEN', cat: 'TECHNIK', icon: '🧱', label: 'Bodenbeschichtung, Naturstein & Teppich', cert: 'BODEN', days: 3, cost: 540, teaser: 'Beschichten, kristallisieren, extrahieren.', effects: ['Öffnet Boden-Spezialaufträge', 'Qualität bei Bodenarbeiten +4'], boosts: { sorgfalt: 2, technikAffinitaet: 3 }, refresh: 0, stage: 2 },
  { id: 'GLAS_PROFI', cat: 'HOEHE_GLAS', icon: '🪟', label: 'Glas- & Rahmenreinigung Profi', cert: 'GLAS_PROFI', days: 2, cost: 450, teaser: 'Streifenfrei, Rahmen, Schaufenster.', effects: ['Glasreinigung: Qualität +4', 'Stärkt Gebote bei Glas'], boosts: { sorgfalt: 3 }, refresh: 0, stage: 1 },
  { id: 'IPAF', cat: 'HOEHE_GLAS', icon: '🏗', label: 'IPAF Hubarbeitsbühne', cert: 'IPAF', days: 2, cost: 420, teaser: 'Berechtigung für Hubarbeitsbühnen (alle 5 Jahre).', effects: ['Zulassung für Hubbühnen-Einsätze (Miete)', 'Stärkt Gebote bei Fassade'], boosts: {}, refresh: 5 * Y, stage: 2 },
  { id: 'HOEHE', cat: 'HOEHE_GLAS', icon: '🧗', label: 'PSAgA Höhenarbeit', cert: 'HOEHENARBEIT', days: 3, cost: 360, teaser: 'Fassade, Solar, große Fensterfronten.', effects: ['Öffnet Fassaden-/Solar-Aufträge', 'Glasreinigung: Qualität +4', 'Stärkt Gebote bei Höhenarbeit'], boosts: {}, refresh: Y, stage: 2 },
  { id: 'PSA', cat: 'SPEZIAL', icon: '🚒', label: 'Brand-, Wasser- & Schimmelsanierung', cert: 'PSA_BIO', days: 2, cost: 690, teaser: 'Schäden beseitigen, Biogefahren sicher handhaben.', effects: ['Notdienst ohne −10 Qualitätsabzug', 'Öffnet bessere Notdienst-Einsätze'], boosts: {}, refresh: 0, stage: 2 },
  { id: 'GRAFFITI', cat: 'SPEZIAL', icon: '🎨', label: 'Graffiti & Fassadenschutz', cert: 'GRAFFITI', days: 2, cost: 480, teaser: 'Farbe entfernen, Fassaden schützen.', effects: ['Öffnet Graffiti-Aufträge', 'Qualität Fassade +3'], boosts: { chemieKompetenz: 3 }, refresh: 0, stage: 2 },
  { id: 'FUEHRER_BE', cat: 'SPEZIAL', icon: '🚐', label: 'Führerschein BE', cert: 'FUEHRERSCHEIN_BE', days: 5, cost: 650, teaser: 'Transporter mit Anhänger fahren.', effects: ['Fahrer für Transporter + Anhänger', 'Zuverlässigkeit +2'], boosts: { zuverlaessigkeit: 2 }, refresh: 0, stage: 2 },
  { id: 'VORARBEITER', cat: 'KARRIERE', icon: '🧑‍🏭', label: 'Vorarbeiter-Lehrgang', cert: 'VORARBEITER', days: 5, cost: 620, teaser: 'Kolonne anleiten.', effects: ['Rolle Vorarbeiter/in möglich (LG 4)', 'Kundenumgang +3'], boosts: { kundenumgang: 3, zuverlaessigkeit: 2 }, refresh: 0, stage: 2 },
  { id: 'OBJEKTLEITER', cat: 'KARRIERE', icon: '🏢', label: 'Geprüfter Objektleiter', cert: 'OBJEKTLEITER', days: 10, cost: 1450, teaser: 'Objekte leiten, Teams führen.', effects: ['Objektleiter-Rolle möglich', 'Organisation +6'], boosts: { zuverlaessigkeit: 4, kundenumgang: 4 }, refresh: 0, stage: 3, needs: 'VORARBEITER' },
  { id: 'ADA', cat: 'KARRIERE', icon: '🧑‍🏫', label: 'Ausbilderschein (AdA / AEVO)', cert: 'ADA', days: 5, cost: 950, teaser: 'Berechtigt zur Ausbildung von Azubis (LG 8).', effects: ['Öffnet die Ausbildung (Azubi, Umschüler)', 'Tarif LG 8'], boosts: { kundenumgang: 3 }, refresh: 0, stage: 2 },
  { id: 'MEISTER', cat: 'KARRIERE', icon: '🎖', label: 'Meisterkurs HWK', cert: 'MEISTER', days: 20, cost: 4800, teaser: 'Gebäudereinigermeister – modular, höchstes Prestige.', effects: ['Bonus bei öffentlichen Ausschreibungen', 'Ausbildungsberechtigung', 'LG 9'], boosts: { zuverlaessigkeit: 4, kundenumgang: 4, sorgfalt: 3 }, refresh: 0, stage: 3, needs: 'ADA' },
  { id: 'KUNDEN', cat: 'KARRIERE', icon: '🗣', label: 'Deutsch im Beruf (B1/B2) & Kundenservice', cert: 'KUNDEN', days: 3, cost: 340, teaser: 'Gespräch auf Augenhöhe, sicher im Deutsch.', effects: ['Kundenzufriedenheit +5 Punkte (Dauerbonus)', 'Beschwerde-Chance −40 %', 'Stärkt Gebote bei Hausverwaltung/Konzern'], boosts: { kundenumgang: 8 }, refresh: 0, stage: 1 },
];
export const COURSE_DEF_BY_ID = Object.fromEntries(COURSE_DEFS.map((c) => [c.id, c])) as Record<CourseId, CourseDef>;
