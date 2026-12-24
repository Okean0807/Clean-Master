/**
 * v1.41: 17 neue Auftragsarten mit Pflicht-/Empfohlen-Ausstattung, Freischaltung, strikter Kundenzuordnung.
 * Reine Daten (ohne Import aus catalog.ts, damit keine Zyklen entstehen). `catalog.ts` mischt `NEW_SERVICES` in `SERVICES`.
 */
import type { CustomerSegment, ServiceType, ShiftType, SurfaceType } from '../types/game';

export type NewService = 'TIEFGARAGE' | 'ROLLLADEN' | 'FERIENWOHNUNG' | 'MESSIE' | 'SUPERMARKT' | 'FITNESS' | 'AUTOHAUS' | 'KITA_SCHULE' | 'PFLEGEHEIM' | 'BEHOERDE' | 'GRAFFITI' | 'BRAND_WASSER' | 'SERVERRAUM' | 'REINRAUM' | 'EVENT_MESSE' | 'OEPNV' | 'DACHRINNE';
export const NEW_SERVICE_IDS: NewService[] = ['TIEFGARAGE', 'ROLLLADEN', 'FERIENWOHNUNG', 'MESSIE', 'SUPERMARKT', 'FITNESS', 'AUTOHAUS', 'KITA_SCHULE', 'PFLEGEHEIM', 'BEHOERDE', 'GRAFFITI', 'BRAND_WASSER', 'SERVERRAUM', 'REINRAUM', 'EVENT_MESSE', 'OEPNV', 'DACHRINNE'];
export const isNewService = (t: string): t is NewService => (NEW_SERVICE_IDS as string[]).includes(t);

interface Def { label: string; segments: CustomerSegment[]; /** v1.73.0: Stundenverrechnungssatz 2026, €/h netto */ baseRate: number; m2PerHour: number; areaRange: [number, number]; shifts: ShiftType[]; surfaces: SurfaceType[]; oneTime: boolean; urgent?: boolean; rki?: boolean }
export const NEW_SERVICES: Record<NewService, Def> = {
  TIEFGARAGE: { label: 'Tiefgaragen- & Parkhausreinigung', segments: ['HAUSVERWALTUNG', 'MITTELSTAND'], baseRate: 44, m2PerHour: 260, areaRange: [600, 4000], shifts: ['FRUEH', 'TAG'], surfaces: ['INDUSTRIEBETON'], oneTime: true },
  ROLLLADEN: { label: 'Rollladen-, Jalousien- & Wintergartenreinigung', segments: ['PRIVAT', 'KLEINGEWERBE'], baseRate: 46, m2PerHour: 28, areaRange: [20, 120], shifts: ['TAG'], surfaces: ['GLAS_METALL'], oneTime: true },
  FERIENWOHNUNG: { label: 'Kurzzeit- & Ferienwohnung-Wechselreinigung', segments: ['PRIVAT', 'KLEINGEWERBE'], baseRate: 37.5, m2PerHour: 55, areaRange: [35, 90], shifts: ['TAG'], surfaces: ['STANDARD_PVC', 'PARKETT', 'SANITAER_FLIESEN'], oneTime: false },
  MESSIE: { label: 'Messie- & Entrümpelungsreinigung', segments: ['PRIVAT', 'HAUSVERWALTUNG'], baseRate: 78, m2PerHour: 14, areaRange: [30, 120], shifts: ['TAG'], surfaces: ['STANDARD_PVC', 'TEXTIL_POLSTER', 'SANITAER_FLIESEN'], oneTime: true },
  SUPERMARKT: { label: 'Supermarkt- & Ladenreinigung (inkl. Schaufenster)', segments: ['MITTELSTAND', 'GROSSKONZERN'], baseRate: 38.5, m2PerHour: 180, areaRange: [300, 1800], shifts: ['FRUEH'], surfaces: ['SANITAER_FLIESEN', 'STANDARD_PVC'], oneTime: false },
  FITNESS: { label: 'Fitnessstudio-, Wellness- & Saunareinigung', segments: ['KLEINGEWERBE', 'MITTELSTAND'], baseRate: 40, m2PerHour: 110, areaRange: [250, 1200], shifts: ['FRUEH', 'SPAET'], surfaces: ['SANITAER_FLIESEN', 'STANDARD_PVC'], oneTime: false },
  AUTOHAUS: { label: 'Autohaus-Showroom & Kfz-Werkstatt', segments: ['MITTELSTAND'], baseRate: 42, m2PerHour: 130, areaRange: [300, 1500], shifts: ['FRUEH', 'SPAET'], surfaces: ['INDUSTRIEBETON', 'GLAS_METALL', 'SANITAER_FLIESEN'], oneTime: false },
  KITA_SCHULE: { label: 'Kita- & Schulreinigung', segments: ['HAUSVERWALTUNG', 'MITTELSTAND'], baseRate: 34, m2PerHour: 150, areaRange: [250, 1600], shifts: ['SPAET'], surfaces: ['STANDARD_PVC', 'SANITAER_FLIESEN'], oneTime: false },
  PFLEGEHEIM: { label: 'Pflegeheim & Seniorenresidenz', segments: ['MITTELSTAND', 'GROSSKONZERN'], baseRate: 42.5, m2PerHour: 95, areaRange: [300, 1400], shifts: ['FRUEH', 'SPAET'], surfaces: ['SANITAER_FLIESEN', 'STANDARD_PVC'], oneTime: false, rki: true },
  BEHOERDE: { label: 'Behörden- & Rathausreinigung', segments: ['GROSSKONZERN'], baseRate: 35, m2PerHour: 170, areaRange: [600, 2400], shifts: ['FRUEH', 'SPAET'], surfaces: ['STANDARD_PVC', 'MARMOR_NATURSTEIN', 'PARKETT'], oneTime: false },
  GRAFFITI: { label: 'Graffiti-Entfernung & Fassadenschutz', segments: ['HAUSVERWALTUNG', 'GROSSKONZERN'], baseRate: 62, m2PerHour: 24, areaRange: [40, 400], shifts: ['TAG'], surfaces: ['INDUSTRIEBETON', 'GLAS_METALL'], oneTime: true, urgent: false },
  BRAND_WASSER: { label: 'Brand- & Wasserschaden-Erstreinigung', segments: ['HAUSVERWALTUNG', 'GROSSKONZERN'], baseRate: 76, m2PerHour: 22, areaRange: [40, 400], shifts: ['FRUEH', 'TAG', 'SPAET'], surfaces: ['STANDARD_PVC', 'INDUSTRIEBETON', 'TEXTIL_POLSTER'], oneTime: true },
  SERVERRAUM: { label: 'Serverraum- & Rechenzentrum-Reinigung (ESD)', segments: ['MITTELSTAND', 'GROSSKONZERN'], baseRate: 52, m2PerHour: 50, areaRange: [60, 600], shifts: ['FRUEH', 'SPAET'], surfaces: ['STANDARD_PVC'], oneTime: false },
  REINRAUM: { label: 'Reinraum- & Laborreinigung', segments: ['MITTELSTAND', 'GROSSKONZERN'], baseRate: 62, m2PerHour: 36, areaRange: [50, 500], shifts: ['FRUEH', 'SPAET'], surfaces: ['SANITAER_FLIESEN', 'STANDARD_PVC'], oneTime: false, rki: true },
  EVENT_MESSE: { label: 'Event-, Messe- & Veranstaltungsreinigung', segments: ['MITTELSTAND', 'GROSSKONZERN'], baseRate: 40, m2PerHour: 220, areaRange: [1500, 6000], shifts: ['SPAET'], surfaces: ['INDUSTRIEBETON', 'STANDARD_PVC'], oneTime: true },
  OEPNV: { label: 'ÖPNV- & Fuhrparkreinigung (Busse/Züge)', segments: ['GROSSKONZERN'], baseRate: 39.5, m2PerHour: 80, areaRange: [200, 1200], shifts: ['FRUEH', 'SPAET'], surfaces: ['STANDARD_PVC', 'TEXTIL_POLSTER'], oneTime: false },
  DACHRINNE: { label: 'Dachrinnen-, Pflaster- & Moosentfernung', segments: ['PRIVAT', 'HAUSVERWALTUNG'], baseRate: 52, m2PerHour: 45, areaRange: [60, 500], shifts: ['TAG'], surfaces: ['INDUSTRIEBETON', 'GLAS_METALL'], oneTime: true },
};

/** Ausstattung: `k` M = Gerät (`m_…`), G = Inventar-Kategorie (GearCat), C = Chemiemarke; `ids` = mindestens eins davon. */
export interface Req { k: 'M' | 'G' | 'C'; ids: string[] }
export interface ServiceReq { must: Req[]; rec: Req[] }
const M = (...ids: string[]): Req => ({ k: 'M', ids }); const G = (...ids: string[]): Req => ({ k: 'G', ids }); const C = (...ids: string[]): Req => ({ k: 'C', ids });
export const SERVICE_REQ: Record<NewService, ServiceReq> = {
  TIEFGARAGE: { must: [M('m_sweepmaster', 'm_hds_hot')], rec: [C('OEL_RUSS'), G('OILKIT'), M('m_hds_hot')] },
  ROLLLADEN: { must: [], rec: [G('ROLLO'), M('m_osmose'), G('LADDER')] },
  FERIENWOHNUNG: { must: [], rec: [G('HOUSEKEEP'), M('m_whisper')] },
  MESSIE: { must: [G('HEAVYPSA'), C('BIO_ENZYM')], rec: [M('m_ozonpro'), M('m_aero_wetdry')] },
  SUPERMARKT: { must: [], rec: [G('SQUEEGEE'), M('m_nilsfisk', 'm_hako')] },
  FITNESS: { must: [], rec: [C('AQUADES'), M('m_foamjet')] },
  AUTOHAUS: { must: [], rec: [C('OEL_RUSS'), G('OILKIT'), G('SQUEEGEE')] },
  KITA_SCHULE: { must: [C('OEKOFROSCH', 'TANA_GREEN')], rec: [M('m_foamjet')] },
  PFLEGEHEIM: { must: [C('ECOLAB_MED')], rec: [M('m_whisper'), C('BIO_ENZYM'), G('PSA')] },
  BEHOERDE: { must: [C('OEKOFROSCH', 'TANA_GREEN')], rec: [M('m_whisper')] },
  GRAFFITI: { must: [M('m_hds_hot'), C('GRAFFITI_EX')], rec: [G('LADDER')] },
  BRAND_WASSER: { must: [G('HEAVYPSA'), M('m_aero_wetdry')], rec: [M('m_drymaster'), M('m_ozonpro'), C('OEL_RUSS')] },
  SERVERRAUM: { must: [M('m_cleanroom_h14'), G('ESD'), C('ESD_SPEZIAL')], rec: [] },
  REINRAUM: { must: [M('m_cleanroom_h14'), G('CLEANROOM'), C('ECOLAB_MED')], rec: [G('PSA')] },
  EVENT_MESSE: { must: [], rec: [G('EVENTSET'), M('m_sweepmaster')] },
  OEPNV: { must: [], rec: [M('m_foamjet'), G('EVENTSET')] },
  DACHRINNE: { must: [G('GUTTER')], rec: [M('m_hds_hot')] },
};

/** Freischaltung nach Firmenstufe: 1 = ab Tag 1, 2 = mittlere Phase (Tag ≥ 20 oder Ruf ≥ 55), 3 = spät (Tag ≥ 60, Ruf ≥ 65, Team ≥ 4). */
export const SERVICE_STAGE: Record<NewService, 1 | 2 | 3> = {
  FERIENWOHNUNG: 1, ROLLLADEN: 1, DACHRINNE: 1, SUPERMARKT: 1,
  TIEFGARAGE: 2, KITA_SCHULE: 2, FITNESS: 2, AUTOHAUS: 2, GRAFFITI: 2, MESSIE: 2, PFLEGEHEIM: 2,
  BEHOERDE: 3, EVENT_MESSE: 3, OEPNV: 3, BRAND_WASSER: 3, SERVERRAUM: 3, REINRAUM: 3,
};
/** Jahreszeiten (HERBST/WINTER/FRUEHLING/SOMMER), in denen die Nachfrage hoch ist; sonst nur selten. */
export const SERVICE_SEASONS: Partial<Record<NewService, string[]>> = { TIEFGARAGE: ['FRUEHLING', 'HERBST'], ROLLLADEN: ['FRUEHLING', 'SOMMER'], DACHRINNE: ['FRUEHLING', 'HERBST'], GRAFFITI: ['FRUEHLING', 'SOMMER', 'HERBST'] };
/** Zusatzvorgaben je Auftragsart (Lärmgrenze, Zahlungsziel, Eco/Höhe, Wochenende, Kurzbeschreibung). */
export interface ServiceMeta { noiseDb?: number; payDays?: number; eco?: boolean; height?: boolean; weekend?: boolean; freq?: [number, number]; note: string; group: 'REGULAR' | 'ONEOFF' | 'SPECIAL' | 'PUBLIC' }
export const SERVICE_META: Record<NewService, ServiceMeta> = {
  TIEFGARAGE: { freq: [0, 0], note: 'Einmalig oder quartalsweise; Kehrsaug- und Heißwasser-Technik, Öl- und Rußlöser.', group: 'SPECIAL' },
  ROLLLADEN: { note: 'Rollläden, Jalousien und Wintergarten; Frühling/Sommer.', group: 'ONEOFF' },
  FERIENWOHNUNG: { payDays: 3, weekend: true, freq: [2, 4], note: 'Wechselreinigung zwischen Gästen, oft Sa/So, schnelle Zahlung.', group: 'REGULAR' },
  MESSIE: { note: 'Einmalig, hohe Marge. Schwerlast-PSA und Bio-Enzym sind Pflicht.', group: 'SPECIAL' },
  SUPERMARKT: { freq: [3, 6], note: 'Vor Ladenöffnung (früh), inkl. Schaufenster.', group: 'REGULAR' },
  FITNESS: { freq: [3, 6], note: 'Sanitär, Sauna, Kalk; früh oder abends.', group: 'REGULAR' },
  AUTOHAUS: { freq: [1, 3], note: 'Showroom (Glas/Glanz) plus Werkstatt (Öl, Ruß).', group: 'REGULAR' },
  KITA_SCHULE: { eco: true, freq: [3, 5], note: 'Nur abends, Öko-/Ecolabel-Chemie ist Pflicht.', group: 'REGULAR' },
  PFLEGEHEIM: { noiseDb: 62, freq: [4, 6], note: 'RKI-Hygiene, leise Technik (≤ 62 dB).', group: 'REGULAR' },
  BEHOERDE: { eco: true, payDays: 55, noiseDb: 68, freq: [3, 5], note: 'Öffentliche Ausschreibung, Zutrittsregime, Öko-Standard, Zahlungsziel 45–60 Tage.', group: 'PUBLIC' },
  GRAFFITI: { note: 'Eilig, einmalig: Heißwasser-Hochdruck plus Graffiti-Entferner.', group: 'SPECIAL' },
  BRAND_WASSER: { note: 'Versicherungsfall: Schwerlast-PSA und Nass-/Trockensauger sind Pflicht.', group: 'SPECIAL' },
  SERVERRAUM: { noiseDb: 60, freq: [1, 2], note: 'ESD-sicher und trocken: CleanRoom-Sauger, ESD-Kit und ESD-Spezialmittel sind Pflicht.', group: 'SPECIAL' },
  REINRAUM: { noiseDb: 60, freq: [2, 5], note: 'Strenge Hygiene (RKI), CleanRoom-Sauger und Reinraum-Einweg-System sind Pflicht.', group: 'SPECIAL' },
  EVENT_MESSE: { weekend: true, note: 'Einmalig, Team-Einsatz (3–6 Personen), abends/Wochenende.', group: 'ONEOFF' },
  OEPNV: { eco: false, payDays: 45, freq: [3, 6], note: 'Busse und Züge, früh/abends, Schaum- und Desinfektionstechnik.', group: 'PUBLIC' },
  DACHRINNE: { height: true, note: 'Dachrinnen, Pflaster, Moos; Frühling/Herbst, Höhenarbeit mit PSAgA.', group: 'ONEOFF' },
};

/** Strikte Kundenzuordnung: nur diese Kunden fragen die jeweilige Leistung an. */
export interface ClientDef { n: string; seg: CustomerSegment }
const c = (n: string, seg: CustomerSegment): ClientDef => ({ n, seg });
export const SERVICE_CLIENTS: Record<NewService, ClientDef[]> = {
  TIEFGARAGE: [c('WEG Tiefgarage Wohnpark Süd', 'HAUSVERWALTUNG'), c('HV Stadtgrund – Parkhaus', 'HAUSVERWALTUNG'), c('Parkhaus Citycenter', 'MITTELSTAND'), c('Parkhaus Am Markt GmbH', 'MITTELSTAND')],
  ROLLLADEN: [c('Fam. Lindner (Wintergarten)', 'PRIVAT'), c('Fr. Albrecht', 'PRIVAT'), c('Hr. Demir (Rollläden)', 'PRIVAT'), c('Café Sonnenhof (Wintergarten)', 'KLEINGEWERBE')],
  FERIENWOHNUNG: [c('Ferienwohnung Seeblick (Hr. Kraus)', 'PRIVAT'), c('Apartments Altstadt (Fr. Bauer)', 'PRIVAT'), c('Kurzzeitvermietung Fr. Jung', 'PRIVAT'), c('Boardinghouse Linde', 'KLEINGEWERBE')],
  MESSIE: [c('Fr. Winkler (Messie-Wohnung)', 'PRIVAT'), c('Hr. Pohl (Entrümpelung)', 'PRIVAT'), c('Wohnbau Süd GmbH – Räumungsfall', 'HAUSVERWALTUNG'), c('Fam. Ostermann (Nachlass)', 'PRIVAT')],
  SUPERMARKT: [c('Frischemarkt Brandt', 'MITTELSTAND'), c('NordKauf Supermarkt', 'GROSSKONZERN'), c('Drogeriemarkt Rosenberg', 'MITTELSTAND'), c('Elektro-Fachmarkt Voss', 'MITTELSTAND')],
  FITNESS: [c('FitLife Fitnessclub', 'KLEINGEWERBE'), c('Wellness-Oase Therme Süd', 'MITTELSTAND'), c('Saunawelt Bergblick', 'MITTELSTAND'), c('Studio FitBox 24', 'KLEINGEWERBE')],
  AUTOHAUS: [c('Autohaus Brandt & Söhne', 'MITTELSTAND'), c('Kfz-Werkstatt Meier & Söhne', 'MITTELSTAND'), c('Autohaus Nordstern', 'MITTELSTAND'), c('Reifen-Service Kühn', 'MITTELSTAND')],
  KITA_SCHULE: [c('Kita Sonnenschein', 'HAUSVERWALTUNG'), c('Grundschule am Park', 'HAUSVERWALTUNG'), c('Kita Kunterbunt (freier Träger)', 'MITTELSTAND'), c('Gesamtschule Nord', 'HAUSVERWALTUNG')],
  PFLEGEHEIM: [c('Seniorenresidenz Abendsonne', 'MITTELSTAND'), c('Pflegeheim St. Josef', 'MITTELSTAND'), c('Pflegezentrum Lindenhof', 'MITTELSTAND'), c('Marienhof-Seniorenstift', 'GROSSKONZERN')],
  BEHOERDE: [c('Rathaus Mitte', 'GROSSKONZERN'), c('Bezirksamt Nord', 'GROSSKONZERN'), c('Landratsamt Kreisverwaltung', 'GROSSKONZERN'), c('Stadtwerke Verwaltung', 'GROSSKONZERN')],
  GRAFFITI: [c('Wohnbau Süd GmbH – Fassade', 'HAUSVERWALTUNG'), c('HV Klar – Unterführung', 'HAUSVERWALTUNG'), c('Amt für Stadtbild', 'GROSSKONZERN'), c('Verkehrsbetriebe – Haltestelle', 'GROSSKONZERN')],
  BRAND_WASSER: [c('Allgäu Versicherung AG (Schadenfall)', 'GROSSKONZERN'), c('HV Stadtgrund – Wasserschaden', 'HAUSVERWALTUNG'), c('Wohnbau Süd – Brandschaden', 'HAUSVERWALTUNG'), c('Immo-Verwaltung Nordwest – Leitungsschaden', 'HAUSVERWALTUNG')],
  SERVERRAUM: [c('Rechenzentrum DataNord', 'GROSSKONZERN'), c('IT-Haus Kroll – Serverraum', 'MITTELSTAND'), c('Metropol Bank – Rechenzentrum', 'GROSSKONZERN'), c('EnerNord Leitstand (Serverraum)', 'GROSSKONZERN')],
  REINRAUM: [c('Pharma-Labor BioNord', 'MITTELSTAND'), c('Reinraum Medtec GmbH', 'MITTELSTAND'), c('Labor Dr. Hartwig Analytik', 'MITTELSTAND'), c('Pharma Weserland Produktion', 'GROSSKONZERN')],
  EVENT_MESSE: [c('Messehalle Nord', 'GROSSKONZERN'), c('Eventhalle Arena 7', 'MITTELSTAND'), c('Stadthalle Kongresszentrum', 'MITTELSTAND'), c('Festival Open Air GmbH', 'MITTELSTAND')],
  OEPNV: [c('Verkehrsbetriebe Metropol (Busse)', 'GROSSKONZERN'), c('Regionalbahn Nord (Züge)', 'GROSSKONZERN'), c('Stadtwerke Fuhrpark', 'GROSSKONZERN'), c('Taxizentrale Fuhrpark', 'GROSSKONZERN')],
  DACHRINNE: [c('Fam. Brandt (Haus)', 'PRIVAT'), c('Fr. Kowalczyk', 'PRIVAT'), c('WEG Rosenweg', 'HAUSVERWALTUNG'), c('HV Klar – Dachrinnen', 'HAUSVERWALTUNG')],
};
export const SERVICE_NAME_OWNER = new Map<string, NewService>(NEW_SERVICE_IDS.flatMap((s) => SERVICE_CLIENTS[s].map((x) => [x.n, s] as [string, NewService])));

/** Kundentyp für Gebäude-Sprites im Stadtplan (nach Kunde, nicht nach Leistung). */
export type ClientKind = 'WOHNEN' | 'BUERO' | 'KLINIK' | 'LADEN' | 'INDUSTRIE';
export function clientKind(name: string, serviceType?: ServiceType | string): ClientKind {
  const n = name.toLowerCase();
  if (/praxis|arzt|mvz|gesundheit|pflege|senioren|stift|labor|pharma|reinraum|medtec|klinik/.test(n)) return 'KLINIK';
  if (/markt|drogerie|fachmarkt|café|cafe|fitness|studio|wellness|sauna|therme|autohaus|reifen|friseur|bäckerei|backerei/.test(n)) return 'LADEN';
  if (/tiefgarage|parkhaus|halle|messe|festival|werkstatt|logistik|maschinenbau|rechenzentrum|serverraum|verkehr|bahn|fuhrpark|stadtwerke|taxi|unterführung|haltestelle|leitstand/.test(n)) return 'INDUSTRIE';
  if (/^(fam|fr|hr)\.|weg |wohnbau|immo|hv |hausverwaltung|ferien|apartment|kurzzeit|boarding|wohnpark|kita|schule/.test(n)) return 'WOHNEN';
  if (/rathaus|amt|bezirk|landrat|kanzlei|versicherung|bank|ag\b|se\b|büro|it-haus/.test(n)) return 'BUERO';
  if (serviceType === 'PRAXIS_RKI' || serviceType === 'NOTDIENST_BIO') return 'KLINIK';
  if (serviceType === 'HAUSHALT' || serviceType === 'TREPPENHAUS' || serviceType === 'WOHNUNGSEND') return 'WOHNEN';
  if (serviceType === 'BAUEND' || serviceType === 'WINTERDIENST') return 'INDUSTRIE';
  return 'BUERO';
}

/** v1.41: Geräte und Chemie, die für die neuen Auftragsarten dazugekommen sind (Filter „Spezial“ im Einkauf). */
export const SPECIAL_MACHINE_IDS: readonly string[] = ['m_sweepmaster', 'm_hds_hot', 'm_aero_wetdry', 'm_drymaster', 'm_ozonpro', 'm_cleanroom_h14', 'm_whisper', 'm_foamjet'];
export const SPECIAL_CHEM_IDS: readonly string[] = ['GRAFFITI_EX', 'OEL_RUSS', 'AQUADES', 'BIO_ENZYM', 'ESD_SPEZIAL'];
