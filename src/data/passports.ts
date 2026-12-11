/**
 * Produkt-Pässe (v1.5): Steckbriefe für Chemie und Geräte – Zusammensetzung/pH, Verdünnung, Einsatzgebiete, Gefahren;
 * bei Geräten Zweck, Leistung (m²/h), Lautstärke, Energie, Verschleiß. Reine Daten + Ableitungen aus dem Katalog.
 */
import type { ChemicalBrand, ChemicalBrandId, MachineItem, PhGroup, ServiceType, SurfaceType } from '../types/game';
import { PH_COMPAT, SERVICES } from './catalog';

export const SURFACE_LABEL: Record<SurfaceType, string> = {
  STANDARD_PVC: 'PVC / Linoleum', MARMOR_NATURSTEIN: 'Marmor / Naturstein', PARKETT: 'Parkett / Holz', GLAS_METALL: 'Glas / Metall',
  SANITAER_FLIESEN: 'Sanitär / Fliesen', TEXTIL_POLSTER: 'Teppich / Polster', INDUSTRIEBETON: 'Industriebeton',
};
export const PH_LABEL: Record<PhGroup, string> = { SAUER: 'sauer', NEUTRAL: 'neutral', ALKALISCH: 'alkalisch' };
const ALL_SURFACES = Object.keys(SURFACE_LABEL) as SurfaceType[];

export interface ChemPassport {
  composition: string; // Wirkstoffe in Klartext
  tasks: string[]; // Aufgaben
  sectors: string[]; // Sphären/Objekte, in denen es glänzt
  danger: string; // wo es riskant ist
}
export const CHEM_PASSPORT: Record<ChemicalBrandId, ChemPassport> = {
  KIEFER: { composition: 'Milde Tenside, Alkohol, Duftstoff (Citrus)', tasks: ['Unterhaltsreinigung', 'Flächen wischen', 'leichte Verschmutzung'], sectors: ['Büro', 'Treppenhaus', 'Privathaushalt'], danger: 'Zu schwach für Fett & Kalk; nicht für Praxis-Hygiene (kein RKI).' },
  DR_SCHNUR: { composition: 'Starke Tenside, Alkalien, Lösungsmittel (Fettlöser)', tasks: ['Fett & Ruß lösen', 'Küchenböden', 'Grundreinigung stark verschmutzter Böden'], sectors: ['Gastro-/Großküchen', 'Werkstätten', 'Bauend'], danger: 'Aggressiv: greift Parkett, Marmor und Kunststoffbeschichtungen an; starker Geruch.' },
  BLITZCLEAN: { composition: 'Billig-Tenside, hoher Wasseranteil, starker Duft', tasks: ['Einfache Wischpflege', 'Budget-Aufträge'], sectors: ['Preisgetriebene Privatkunden', 'einfache Treppenhäuser'], danger: 'Schwache Wirkung, Rückstände (Schmierfilm), unangenehmer Geruch; kein Eco.' },
  OEKOFROSCH: { composition: 'Pflanzliche Tenside, Citronensäure, ohne Duft-/Farbstoffe', tasks: ['Materialschonende Pflege', 'Allergiker-Objekte', 'Eco-Ausschreibungen'], sectors: ['Kita/Schule', 'Eco-Konzerne', 'Arztpraxis-Wartebereich', 'Privat (Allergiker)'], danger: 'Langsamer (×0,9); keine Desinfektion – für RKI-Bereiche nicht zugelassen.' },
  BUZIL_PRO: { composition: 'Organische Säuren (Zitronen-/Amidosulfonsäure), Tenside', tasks: ['Kalk & Urinstein lösen', 'Sanitär-Grundreinigung', 'Armaturen entkalken'], sectors: ['Sanitär in Büros', 'Hotels', 'Schwimmbäder', 'Wohnungsend'], danger: 'Sauer: ätzt Marmor/Naturstein und Zementfugen, schädigt Parkett.' },
  ECOLAB_MED: { composition: 'Quartäre Ammoniumverbindungen, Alkohol, RKI-gelistete Wirkstoffe', tasks: ['Flächen-Desinfektion', 'Praxis-/Pflege-Hygiene', 'Notdienst Bio'], sectors: ['Arztpraxis', 'Pflegeheim', 'Zahnarzt', 'Notdienst Bio'], danger: 'Teuer (72 €/10 L); längere Einwirkzeit; nicht auf empfindlichem Naturstein/Textil.' },
  DIVERSEY_MAX: { composition: 'Hochkonzentrat: Tenside + Builder, 1:200 dosiert', tasks: ['Scheuersaugmaschinen', 'Großflächen', 'Bauendreinigung'], sectors: ['Hallen', 'Logistik', 'Großobjekte >500 m²'], danger: 'Nur mit Maschinen wirtschaftlich; Überdosierung hinterlässt Film.' },
  DREITURM_CLASSIC: { composition: 'Seifenbasis, milde Tenside, frischer Duft', tasks: ['Alltagsreinigung', 'Unterhaltsreinigung', 'Treppenhaus'], sectors: ['Wohnanlagen', 'Treppenhäuser', 'kleine Büros'], danger: 'Mäßige Fettlösekraft; kein Eco, keine Desinfektion.' },
  TANA_GREEN: { composition: 'Zertifizierte Eco-Tenside, Milchsäure, ohne Konservierer', tasks: ['Profi-Eco-Reinigung', 'Eco-Anforderungen großer Kunden', 'schonende Pflege'], sectors: ['Konzernbüros', 'Öffentliche Gebäude', 'Kitas', 'Hotels'], danger: 'Hoher Preis; bei starkem Schmutz mehrere Durchgänge nötig.' },
  CHEMO_FORCE: { composition: 'Starke Säure/Lauge (je nach Variante), Lösungsmittel', tasks: ['Extremverschmutzung', 'Baureste & Zementschleier', 'Notfall-Grundreinigung'], sectors: ['Bauendreinigung', 'Industriehallen', 'Werkstätten'], danger: 'Löst alles – auch den Boden: Marmor, Parkett, Textil, Dichtungen. Schutzausrüstung nötig, Geruchsempfindliche leiden.' },
  GRAFFITI_EX: { composition: 'Gel-Lösemittel, Tenside, Schutzfilm-Siloxan', tasks: ['Graffiti & Marker entfernen', 'Fassadenschutz auftragen'], sectors: ['Beton/Putz', 'Unterführungen', 'Haltestellen', 'Metall'], danger: 'Greift Lacke und weichen Putz an; nur mit Handschuhen/Brille, auf Naturstein vorher testen.' },
  OEL_RUSS: { composition: 'Starke Lauge, Emulgatoren, Lösungsmittel', tasks: ['Öl & Fett binden', 'Bremsstaub & Ruß lösen'], sectors: ['Tiefgarage', 'Kfz-Werkstatt', 'Brandschaden'], danger: 'Aggressiv: schädigt Aluminium, Parkett, Textil; Handschuhe und Lüften sind Pflicht.' },
  AQUADES: { composition: 'Organische Säuren, Quartäre Desinfektion, schaumarme Tenside', tasks: ['Kalk lösen', 'Flächen desinfizieren'], sectors: ['Fitness', 'Wellness', 'Sauna', 'Duschen'], danger: 'Sauer: nicht auf Marmor/Naturstein; Einwirkzeit beachten.' },
  BIO_ENZYM: { composition: 'Enzyme (Protease, Lipase), milde Tenside', tasks: ['Organik & Geruch abbauen', 'Messie-Räume', 'Notdienst'], sectors: ['Messie-Wohnung', 'Pflegeheim', 'Notdienst'], danger: 'Braucht Einwirkzeit (Enzyme arbeiten langsam); nicht mit starker Desinfektion mischen.' },
  ESD_SPEZIAL: { composition: 'Alkoholfreie, ableitfähige Antistatik-Formulierung', tasks: ['ESD-sichere Reinigung', 'Serverräume & Technikflächen'], sectors: ['Serverraum', 'Rechenzentrum', 'Elektronik-Fertigung'], danger: 'Nur als fast trockenes Wischen; Wasser und normale Chemie können Server beschädigen.' },
};

export interface PhVariant { group: PhGroup; ph: number; ideal: SurfaceType[]; ok: SurfaceType[]; avoid: SurfaceType[] }
/** pH-Varianten (sauer/neutral/alkalisch) mit Verträglichkeit je Oberfläche – abgeleitet aus `PH_COMPAT`. */
export function phVariants(b: ChemicalBrand): PhVariant[] {
  return (['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((g) => ({
    group: g, ph: b.phTypical[g],
    ideal: ALL_SURFACES.filter((s) => PH_COMPAT[s][g] === 'BEST'),
    ok: ALL_SURFACES.filter((s) => PH_COMPAT[s][g] === 'OK'),
    avoid: ALL_SURFACES.filter((s) => PH_COMPAT[s][g] === 'RISK' || PH_COMPAT[s][g] === 'DAMAGE'),
  }));
}
export const dilutionText = (b: ChemicalBrand) => `1 : ${b.dilutionRatio} (${(1000 / b.dilutionRatio).toFixed(1)} ml Konzentrat je Liter Gebrauchslösung)`;
export const FOAM_LABEL = { SCHAUMARM: 'schaumarm (maschinentauglich)', NORMAL: 'normaler Schaum', AKTIVSCHAUM: 'Aktivschaum (nicht für Maschinen)' } as const;
export const FRAGRANCE_LABEL = { NEUTRAL: 'duftneutral', FRISCH: 'frisch', STARK_CHEMISCH: 'stark chemisch' } as const;

export interface MachinePassport {
  purpose: string;
  powerW: number; // Leistung
  m2PerHour: number; // Flächenleistung bei Eignung
  power: string; // Energie/Autonomie
  sectors: string[];
  notFor: string;
}
export const MACHINE_PASSPORT: Record<string, MachinePassport> = {
  m_vermop: { purpose: 'Wischsystem mit Wagen und Mopps für Bodenpflege per Hand', powerW: 0, m2PerHour: 70, power: 'Manuell – unbegrenzt einsetzbar', sectors: ['Privat', 'Treppenhaus', 'Praxis', 'kleine Büros'], notFor: 'Große Hallen (zu langsam).' },
  m_kaercher_home: { purpose: 'Haushaltsstaubsauger für Teppich und Hartboden', powerW: 1400, m2PerHour: 55, power: 'Netz (Kabel)', sectors: ['Privathaushalt', 'Wohnungsend'], notFor: 'Dauerbetrieb im Gewerbe – Haushaltsmotor verschleißt schnell.' },
  m_nummy: { purpose: 'Robuster Gewerbesauger für Büros und Treppenhäuser', powerW: 1200, m2PerHour: 110, power: 'Netz (Kabel)', sectors: ['Büro', 'Treppenhaus', 'Praxis', 'Bauend'], notFor: 'Nasse Verschmutzung ohne Nasssauger-Funktion.' },
  m_taski_vac: { purpose: 'Leiser Rucksacksauger für Praxen und Büros', powerW: 700, m2PerHour: 140, power: 'Akku (45 min)', sectors: ['Arztpraxis', 'Büro', 'Hotel'], notFor: 'Große Flächen am Stück (Akku nach 45 min leer).' },
  m_nilsfisk: { purpose: 'Scheuersaugmaschine: schrubbt und saugt in einem Gang', powerW: 600, m2PerHour: 1100, power: 'Akku (90 min), Tank 25 L', sectors: ['Büro/Verwaltung groß', 'Sonderböden', 'Bauend'], notFor: 'Parkett und Naturstein (Schaden/Schleifspuren); braucht Transporter.' },
  m_hako: { purpose: 'Aufsitz-Scheuersaugmaschine für Hallenböden', powerW: 2500, m2PerHour: 3000, power: 'Akku (180 min), Tank 120 L', sectors: ['Logistikhallen', 'Bauend', 'Industrie', 'Winterdienst (mit Zubehör)'], notFor: 'Enge Räume, Praxen; braucht Transporter mit Rampe.' },
  m_ungar_extract: { purpose: 'Sprühextraktor: Tiefenreinigung von Teppich und Polstern', powerW: 1200, m2PerHour: 40, power: 'Netz (Kabel), Tank 15 L', sectors: ['Hotel', 'Büro (Teppich)', 'Privat', 'Notdienst Bio'], notFor: 'Hartböden; Textil kann lange feucht bleiben.' },
  m_osmose: { purpose: 'Osmose-Teleskopstange: streifenfreie Glasreinigung mit Reinwasser, ohne Chemie', powerW: 150, m2PerHour: 90, power: 'Pumpe/Netz, Tank 40 L', sectors: ['Glasfronten', 'Solar/Fassade', 'Büro-Fenster'], notFor: 'Innenräume mit Böden; Fett/Lack ohne Vorreinigung.' },
  m_steam: { purpose: 'Dampfreiniger: hygienische Reinigung ohne Chemie', powerW: 1800, m2PerHour: 45, power: 'Netz (Kabel)', sectors: ['Sanitär', 'Praxis', 'Notdienst Bio', 'Wohnungsend'], notFor: 'Parkett, empfindliche Dichtungen; langsam auf großer Fläche.' },
  m_sprutz: { purpose: 'Hochdruckreiniger für Fassade, Hof und Winterdienst', powerW: 2600, m2PerHour: 200, power: 'Netz/Verbrennungsmotor', sectors: ['Fassade', 'Solar', 'Hofflächen', 'Winterdienst'], notFor: 'Innenräume, Parkett, Naturstein (Schaden); Lärmgrenzen beachten.' },
  m_sweepmaster: { purpose: 'Aufsitz-Kehrsaugmaschine für Tiefgaragen, Hallen und Messen', powerW: 3000, m2PerHour: 4500, power: 'Akku (240 min)', sectors: ['Tiefgarage', 'Messe/Event', 'Logistikhalle'], notFor: 'Enge Räume; Transport nur mit Transporter oder Pritsche.' },
  m_hds_hot: { purpose: 'Heißwasser-Hochdruckreiniger mit Flächenreiniger', powerW: 3200, m2PerHour: 120, power: 'Netz/Heizöl, Tank 30 L', sectors: ['Graffiti', 'Pflaster/Moos', 'Tiefgarage', 'Kfz-Werkstatt'], notFor: 'Innenräume mit Parkett, empfindlichem Putz; 78 dB.' },
  m_aero_wetdry: { purpose: 'Industrie-Nass-/Trockensauger, 50 L', powerW: 1400, m2PerHour: 90, power: 'Netz (Kabel)', sectors: ['Wasserschaden', 'Brandschaden', 'Bauend', 'Sauna'], notFor: 'ESD-/Reinräume (kein HEPA).' },
  m_drymaster: { purpose: 'Bautrockner-Set zur Entfeuchtung nach Wasserschäden', powerW: 650, m2PerHour: 40, power: 'Netz (Kabel)', sectors: ['Wasserschaden-Erstreinigung'], notFor: 'Reguläre Unterhaltsreinigung.' },
  m_ozonpro: { purpose: 'Ozongenerator zur Geruchsneutralisation', powerW: 80, m2PerHour: 60, power: 'Netz (Kabel)', sectors: ['Messie', 'Brandschaden', 'Notdienst'], notFor: 'Belegte Räume (Ozon ist gesundheitsschädlich).' },
  m_cleanroom_h14: { purpose: 'ESD- und Reinraum-Sicherheitssauger, HEPA H14', powerW: 900, m2PerHour: 160, power: 'Netz (Kabel)', sectors: ['Serverraum', 'Reinraum/Labor', 'Praxis'], notFor: 'Nasse Verschmutzung und Grobschmutz.' },
  m_whisper: { purpose: 'Flüster-Akku-Sauger, 54 dB', powerW: 450, m2PerHour: 130, power: 'Akku (60 min)', sectors: ['Pflegeheim', 'Behörden', 'Ferienwohnung'], notFor: 'Große Flächen am Stück (Akku 60 min).' },
  m_foamjet: { purpose: 'Niederdruck-Schaum- und Desinfektionsgerät', powerW: 700, m2PerHour: 160, power: 'Netz (Kabel), Tank 20 L', sectors: ['Fitness/Sauna', 'ÖPNV', 'Großküchen'], notFor: 'Textilien und Elektronik.' },
};
/** Fallback, falls ein Gerät keinen Eintrag hat. */
export function machinePassport(m: Pick<MachineItem, 'id' | 'description' | 'suitableServices' | 'speedFactor' | 'batteryMinutes'>): MachinePassport {
  return MACHINE_PASSPORT[m.id] ?? { purpose: m.description, powerW: 0, m2PerHour: Math.round(60 * m.speedFactor), power: m.batteryMinutes ? `Akku (${m.batteryMinutes} min)` : 'Netz', sectors: m.suitableServices.map((s) => SERVICES[s].label), notFor: '–' };
}
