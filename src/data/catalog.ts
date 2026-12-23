import type {
  ChemicalBrand, CompetitorFirm, PhGroup, CustomerSegment, District, HqPremiseType, HqUpgradeId, JobOffer, MachineItem,
  PricingPackageId, ScenarioId, ServiceType, ShiftType, SurfaceType,
} from '../types/game';


export const MARKETING_CATALOG: import('../types/game').MarketingCampaign[] = [
  {
    id: 'mkt_newspaper',
    channel: 'NEWSPAPER',
    title: 'Lokalzeitung & Anzeigenblatt (Wochenend-Anzeige)',
    weeklyCost: 85,
    privatReachBonus: 12,
    gewerbeReachBonus: 3,
    extraOffersPerCycle: 1,
    active: false,
  },
  {
    id: 'mkt_online',
    channel: 'ONLINE',
    title: 'Internet & Social Media Ads (Instagram / Facebook / Google)',
    weeklyCost: 140,
    privatReachBonus: 18,
    gewerbeReachBonus: 10,
    extraOffersPerCycle: 2,
    active: false,
  },
  {
    id: 'mkt_radio',
    channel: 'RADIO',
    title: 'Lokalradio-Spot (Morgen- & Feierabendverkehr)',
    weeklyCost: 260,
    privatReachBonus: 15,
    gewerbeReachBonus: 16,
    extraOffersPerCycle: 2,
    active: false,
  },
  {
    id: 'mkt_tv',
    channel: 'TV',
    title: 'Regional-TV Sponsoring & Werbespot',
    weeklyCost: 620,
    privatReachBonus: 25,
    gewerbeReachBonus: 28,
    extraOffersPerCycle: 3,
    active: false,
  },
];

export const OFFICE_STAFF_CANDIDATES: import('../types/game').OfficeEmployee[] = [
  {
    id: 'off_dispo_1',
    name: 'Katrin Sommer (Disponentin)',
    role: 'DISPOSITION',
    monthlySalaryGross: 1450,
    efficiencyBonus: 0.12,
    description: 'Plant Touren & Vertretungen (−12 % Wegezeit, weniger Leerlauf durch Doppelbelegung).',
  },
  {
    id: 'off_buch_1',
    name: 'Thomas Lindner (Bürokraft & Buchhaltung)',
    role: 'BUCHHALTUNG',
    monthlySalaryGross: 1380,
    efficiencyBonus: 0.25,
    description: 'Überwacht Zahlungsziele & Mahnwesen (verkürzt Zahlungseingang bei Gewerbe um 5 Tage).',
  },
  {
    id: 'off_vertrieb_1',
    name: 'Melanie Vogt (Kalkulation & Vertrieb)',
    role: 'VERTRIEB',
    monthlySalaryGross: 1620,
    efficiencyBonus: 0.1,
    description: 'Erstellt professionelle B2B-Angebote (+10% Zuschlag-Chance bei Hausverwaltungen & Mittelstand).',
  },
];

export const CAR_DEALER_OFFERS: import('../types/game').DealerOffer[] = [
  {
    id: 'car_used_kombi',
    dealerName: 'Auto-Basar Südstadt (Gebrauchtwagen)',
    dealerTier: 'GEBRAUCHT',
    modelName: 'Gebrauchter Opel Astra Caravan (165.000 km)',
    vehicleClass: 'KOMBI',
    canCarryHeavyMachines: false,
    buyPrice: 3200,
    monthlyLease: 145,
    leaseDownPayment: 200,
    dailyFuel: 13,
    initialCondition: 74,
    description: 'Günstiger Einstieg für Wohnungen & Treppenhäuser. Keine Rampe für Scheuersaugmaschinen.',
  },
  {
    id: 'car_caddy_pro',
    dealerName: 'Nutzfahrzeug-Zentrum Nord',
    dealerTier: 'NUTZFAHRZEUG',
    modelName: 'VW Caddy Cargo Maxi (Neuwagen)',
    vehicleClass: 'KASTENWAGEN',
    canCarryHeavyMachines: false,
    buyPrice: 14800,
    monthlyLease: 289,
    leaseDownPayment: 650,
    dailyFuel: 10,
    initialCondition: 100,
    description: 'Zuverlässiger Kastenwagen mit Trenngitter, Regal-System & sparsamem Diesel.',
  },
  {
    id: 'car_sprinter_rampe',
    dealerName: 'FlexLease Gewerbepark & Transporter',
    dealerTier: 'LEASING_PRO',
    modelName: 'Mercedes Sprinter 314 CDI mit Auffahrrampe',
    vehicleClass: 'TRANSPORTER_RAMPE',
    canCarryHeavyMachines: true,
    buyPrice: 26500,
    monthlyLease: 465,
    leaseDownPayment: 1100,
    dailyFuel: 14,
    initialCondition: 100,
    description: 'Pflicht für Aufsitz-Scheuersaugmaschinen (Nilsfisk / Hako-Mat) und Großbaustellen.',
  },
];

// ================= Szenarien, Kapital, Standort =================
export const SCENARIOS: Record<ScenarioId, { label: string; description: string; cashOverride?: number; reputation: number }> = {
  FREIES_SPIEL: { label: 'Freies Spiel', description: 'Kein Druck, keine Vorgaben.', reputation: 40 },
  CASHFLOW_KRISE: { label: 'Cashflow-Krise', description: 'Offene Rechnungen, wenig Puffer: Zahlungsziele sind dein Feind.', cashOverride: 3000, reputation: 35 },
  SPARSTART_1500: { label: 'Sparstart 1.500 €', description: 'Du startest mit nur 1.500 € auf dem Konto.', cashOverride: 1500, reputation: 30 },
  KONZERN_AUFSTIEG: { label: 'Konzern-Aufstieg', description: 'Ziel: Rahmenvertrag mit einem Großkonzern (Rep. ≥ 85).', reputation: 45 },
};

export const CAPITAL_TIERS = {
  SPARER: { label: 'Sparer (eigene Ersparnisse)', cash: 12000, debt: 0, monthlyDebtService: 0 },
  MITTELWEG: { label: 'Mittelweg (Ersparnisse + kleiner Kredit)', cash: 20000, debt: 8000, monthlyDebtService: 250 },
  KREDIT: { label: 'Kredit (Gründerdarlehen)', cash: 35000, debt: 25000, monthlyDebtService: 520 },
} as const;

export const HQ_PREMISES: Record<HqPremiseType, { label: string; baseRent: number; maxContracts: number; description: string }> = {
  HOMEOFFICE_GARAGE: { label: 'Homeoffice & Keller/Garage', baseRent: 0, maxContracts: 8, description: 'Keine Miete, aber wenig Platz und kein Image bei Konzernen.' },
  GEWERBE_BOX: { label: 'Gewerbe-Box & Mini-Büro', baseRent: 520, maxContracts: 18, description: 'Solider Mittelweg mit Lagerbox.' },
  LAGERHALLE_BUERO: { label: 'Büro & Lagerhalle mit Rampe', baseRent: 1450, maxContracts: 40, description: 'Platz für Großaufträge und Aufsitzmaschinen.' },
};

export const HQ_UPGRADES: Record<HqUpgradeId, { label: string; cost: number; description: string }> = {
  SCHWERLASTREGALE: { label: 'Lager-Schwerlastregale', cost: 650, description: 'Ordnung spart Zeit: −4 % Rüstzeit pro Einsatz.' },
  GEFAHRSTOFF_DOSIER: { label: 'Gefahrstoffschrank & Dosieranlage', cost: 1400, description: 'Weniger Chemieverbrauch und Unfälle.' },
  GEWERBE_WAESCHEREI: { label: 'Mopp-Waschmaschine', cost: 900, description: 'Saubere Tücher: weniger Keimübertragung, bessere Qualität.' },
  SCHLUESSELTRESOR: { label: 'Elektronischer Schlüssel-Tresor', cost: 480, description: 'Schlüssel gehen nicht verloren.' },
  PAUSENRAUM_KAFFEE: { label: 'Pausenraum & Kaffeemaschine', cost: 550, description: 'Moral +, Fluktuation −.' },
  BESPRECHUNG_PC: { label: 'Besprechungsraum & Büro-PC', cost: 1200, description: 'Schaltet Marketing-Center & Büropersonal frei.' },
};

export const GLOSSARY: Record<string, string> = {
  Monatsabschluss: 'Abrechnung alle 30 Tage: Löhne, Abgaben, Miete, Leasing, Steuern, Privatentnahme.',
  Privatentnahme: 'Dein privates Gehalt als Inhaber – zu wenig erhöht den Stress.',
  Kleinunternehmer: '§ 19 UStG: keine Umsatzsteuer auf Rechnungen, dafür kein Vorsteuerabzug.',
  Regelbesteuerung: '19 % USt. wird auf Rechnungen aufgeschlagen und monatlich abgeführt.',
  Stammkunde: 'Wiederkehrender Kunde mit mehr Zusatzaufträgen – aber auch Ziel der Konkurrenz.',
  Wegezeit: 'Fahrzeit zwischen Firmensitz und Objekt – wird bezahlt, aber nicht abgerechnet.',
  Notdienst: 'Dringender Einsatz zu Express-Tarif.',
  Vorarbeiter: 'Beförderte Fachkraft, die Teams führt.',
};

// ================= Preis-Pakete =================
export const PRICING_PACKAGES: Record<PricingPackageId, { label: string; rateMult: number; termDays: number; fixedPrice: boolean; loyaltyBonus: number; urgentOnly?: boolean; description: string }> = {
  BASIS: { label: 'Basis-Tarif', rateMult: 1, termDays: 30, fixedPrice: false, loyaltyBonus: 0, description: 'Abrechnung nach tatsächlicher Zeit, 30 Tage Zahlungsziel.' },
  SKONTO: { label: 'Schnellzahler-Skonto', rateMult: 0.97, termDays: 10, fixedPrice: false, loyaltyBonus: 1, description: '−3 %, dafür Zahlung in 10 Tagen.' },
  FESTPREIS_KOMPLETT: { label: 'Komplett- & Festpreis-Paket', rateMult: 1.08, termDays: 30, fixedPrice: true, loyaltyBonus: 2, description: '+8 %, aber Abrechnung nach Schätzzeit – langsame Kräfte kosten dich Geld.' },
  RAHMENVERTRAG: { label: 'Rahmenvertrag / Langzeit-Rabatt', rateMult: 0.92, termDays: 45, fixedPrice: false, loyaltyBonus: 4, description: '−8 %, 45 Tage Ziel, aber hohe Kundenbindung.' },
  NOTDIENST_EXPRESS: { label: 'Notdienst- & Express-Tarif', rateMult: 1.6, termDays: 14, fixedPrice: false, loyaltyBonus: 0, urgentOnly: true, description: '+60 % für Notfälle.' },
};

// ================= Leistungen =================
export interface ServiceDef {
  label: string;
  segments: CustomerSegment[];
  baseRate: number; // € netto / Std. Marktpreis
  m2PerHour: number;
  areaRange: [number, number];
  shifts: ShiftType[];
  surfaces: SurfaceType[];
  oneTime: boolean;
  urgent?: boolean;
  rki?: boolean;
}

import { NEW_SERVICES } from './services2';
import { marketFloor, parteiRate, shortVisitFactor, visitFloor } from './laborCost';
export const SERVICES: Record<ServiceType, ServiceDef> = {
  HAUSHALT: { label: 'Haushaltsreinigung', segments: ['PRIVAT'], baseRate: 35, m2PerHour: 45, areaRange: [50, 140], shifts: ['TAG'], surfaces: ['STANDARD_PVC', 'PARKETT', 'SANITAER_FLIESEN'], oneTime: false },
  TREPPENHAUS: { label: 'Treppenhausreinigung', segments: ['HAUSVERWALTUNG'], baseRate: 34.07, m2PerHour: 155, areaRange: [80, 300], shifts: ['FRUEH', 'TAG'], surfaces: ['SANITAER_FLIESEN', 'MARMOR_NATURSTEIN', 'STANDARD_PVC'], oneTime: false },
  UNTERHALT: { label: 'Unterhaltsreinigung Büro', segments: ['KLEINGEWERBE', 'MITTELSTAND', 'GROSSKONZERN'], baseRate: 34, m2PerHour: 160, areaRange: [150, 1500], shifts: ['FRUEH', 'SPAET'], surfaces: ['STANDARD_PVC', 'TEXTIL_POLSTER', 'PARKETT'], oneTime: false },
  GLAS: { label: 'Glas- & Rahmenreinigung', segments: ['KLEINGEWERBE', 'MITTELSTAND', 'HAUSVERWALTUNG'], baseRate: 47, m2PerHour: 60, areaRange: [40, 400], shifts: ['TAG'], surfaces: ['GLAS_METALL'], oneTime: false },
  PRAXIS_RKI: { label: 'Praxisreinigung (RKI-Hygiene)', segments: ['KLEINGEWERBE', 'MITTELSTAND'], baseRate: 43, m2PerHour: 90, areaRange: [80, 350], shifts: ['FRUEH', 'SPAET'], surfaces: ['SANITAER_FLIESEN', 'STANDARD_PVC'], oneTime: false, rki: true },
  BAUEND: { label: 'Bauendreinigung', segments: ['MITTELSTAND', 'GROSSKONZERN', 'HAUSVERWALTUNG'], baseRate: 45, m2PerHour: 35, areaRange: [200, 1200], shifts: ['TAG'], surfaces: ['INDUSTRIEBETON', 'STANDARD_PVC'], oneTime: true },
  WOHNUNGSEND: { label: 'Wohnungsendreinigung', segments: ['PRIVAT', 'HAUSVERWALTUNG'], baseRate: 42, m2PerHour: 30, areaRange: [45, 130], shifts: ['TAG'], surfaces: ['STANDARD_PVC', 'PARKETT', 'SANITAER_FLIESEN'], oneTime: true },
  NOTDIENST_BIO: { label: 'Notdienst: Urin- & Kotentfernung', segments: ['PRIVAT', 'HAUSVERWALTUNG', 'KLEINGEWERBE'], baseRate: 64, // v1.63: Notdienst-Markt ≈ 75–120 €/h (Express ×1,6)
    m2PerHour: 20, areaRange: [10, 60], shifts: ['FRUEH', 'TAG', 'SPAET'], surfaces: ['STANDARD_PVC', 'TEXTIL_POLSTER', 'SANITAER_FLIESEN'], oneTime: true, urgent: true },
  SONDER_BODEN: { label: 'Grundreinigung Sonderböden', segments: ['MITTELSTAND', 'KLEINGEWERBE'], baseRate: 50, m2PerHour: 25, areaRange: [60, 500], shifts: ['SPAET'], surfaces: ['MARMOR_NATURSTEIN', 'PARKETT'], oneTime: true },
  TEPPICH_POLSTER: { label: 'Teppich- & Polsterreinigung', segments: ['PRIVAT', 'KLEINGEWERBE', 'MITTELSTAND'], baseRate: 48, m2PerHour: 30, areaRange: [20, 300], shifts: ['TAG'], surfaces: ['TEXTIL_POLSTER'], oneTime: true },
  FASSADE_SOLAR: { label: 'Fassaden- & Solarreinigung', segments: ['HAUSVERWALTUNG', 'MITTELSTAND', 'GROSSKONZERN'], baseRate: 58, m2PerHour: 40, areaRange: [150, 900], shifts: ['TAG'], surfaces: ['GLAS_METALL', 'INDUSTRIEBETON'], oneTime: true },
  WINTERDIENST: { label: 'Winterdienst (Räumen & Streuen)', segments: ['HAUSVERWALTUNG', 'KLEINGEWERBE', 'MITTELSTAND'], baseRate: 49.5, m2PerHour: 200, areaRange: [100, 800], shifts: ['FRUEH'], surfaces: ['INDUSTRIEBETON', 'STANDARD_PVC'], oneTime: false },
  ...NEW_SERVICES, // v1.41: bewusst hinten (Reihenfolge der alten Leistungen = alter Zufallsstrom)
};

const SEGMENT_PRICE: Record<CustomerSegment, number> = { PRIVAT: 1.05, KLEINGEWERBE: 1.0, HAUSVERWALTUNG: 0.98, MITTELSTAND: 0.98, GROSSKONZERN: 0.95 };

/** v1.73.0: `baseRate` ist direkt der Stundenverrechnungssatz 2026 (netto, neutraler Stadtteil); früher ×1,15. Nie als Balance-Hebel unter die Einsatzkosten senken. */
export const PRICE_LEVEL = 1;
const POLLUTION_H = { LEICHT: 0.8, MITTEL: 1, STARK: 1.4 } as const;
/** Normzeit je Einsatz (h) ohne Person, Gerät und Extras. */
export const normHours = (o: Pick<JobOffer, 'serviceType' | 'areaM2' | 'pollution'>): number => (o.areaM2 / SERVICES[o.serviceType].m2PerHour) * (POLLUTION_H[o.pollution] ?? 1);

/** Kurzeinsatz-Faktor im Marktsatz (1 = keiner); Notdienst hat dafür die Einsatzpauschale. */
export const shortFactorOf = (o: Pick<JobOffer, 'serviceType' | 'areaM2' | 'pollution'>): number => (SERVICES[o.serviceType].urgent ? 1 : shortVisitFactor(normHours(o)));

export function marketRate(offer: Pick<JobOffer, 'serviceType' | 'segment' | 'rateRef' | 'areaM2' | 'pollution'> & Partial<Pick<JobOffer, 'id'>>, district: District | undefined): number {
  const base = (offer.rateRef ?? SERVICES[offer.serviceType].baseRate) * PRICE_LEVEL * SEGMENT_PRICE[offer.segment] * (district?.priceMultiplier ?? 1);
  return Math.round(parteiRate(offer, Math.max(base * shortFactorOf(offer), marketFloor(offer.serviceType), visitFloor(offer.serviceType, normHours(offer), offer.areaM2)), normHours(offer)) * 100) / 100; // v1.73.0: Kostendeckung + Kurzeinsatz-Zuschlag ≤ 2 h
}

export const CLIENT_NAMES: Record<CustomerSegment, string[]> = {
  PRIVAT: ['Fam. Becker', 'Fr. Hoffmann', 'Hr. Yılmaz', 'Fam. Schulz', 'Fr. Nowak', 'Hr. Weber', 'Fr. Petrova', 'Fam. Krüger'],
  KLEINGEWERBE: ['Friseur Haarscharf', 'Bäckerei Korn', 'Zahnarztpraxis Dr. Lenz', 'Hausarztpraxis Dr. Sommer', 'Kanzlei Brandt', 'Fitnessstudio Vital', 'Café Lindenhof'],
  HAUSVERWALTUNG: ['Immo-Verwaltung Nordwest', 'HV Stadtgrund', 'Wohnbau Süd GmbH', 'Hausverwaltung Klar'],
  MITTELSTAND: ['Maschinenbau Kroll', 'Logistik Reimers', 'Autohaus Dreßler', 'Pharmahandel Merz', 'MVZ Gesundheitszentrum Nord'],
  GROSSKONZERN: ['Allgäu Versicherung AG', 'EnerNord SE', 'Metropol Bank AG'],
};
/** v1.37: Kundenart ↔ Leistung – RKI-Praxishygiene nur für medizinische Kunden (nie Maschinenbau/Logistik). */
export const MEDICAL_CLIENT = /praxis|arzt|mvz|gesundheit|pharma|klinik|pflege|physio/i;

export const COMPETITORS: CompetitorFirm[] = [
  { id: 'c1', name: 'Billig-Blitz GmbH', tier: 'DUMPING', specialty: 'Preisdumping', employeesCount: 14, priceMultiplier: 0.88, reputation: 30, buyoutPrice: 18000, monthlyProfit: 900, contractsCount: 20, canActAsSubcontractor: false, subcontractorCutPercent: 0 },
  { id: 'c2', name: 'Saubermann & Söhne', tier: 'FAMILIENBETRIEB', specialty: 'Privat & Treppenhaus', employeesCount: 6, priceMultiplier: 1.02, reputation: 65, buyoutPrice: 42000, monthlyProfit: 2400, contractsCount: 22, canActAsSubcontractor: false, subcontractorCutPercent: 0 },
  { id: 'c3', name: 'ProClean Partner', tier: 'SUB_PARTNER', specialty: 'Subunternehmer', employeesCount: 25, priceMultiplier: 0.9, reputation: 50, buyoutPrice: 60000, monthlyProfit: 3100, contractsCount: 30, canActAsSubcontractor: true, subcontractorCutPercent: 25 },
  { id: 'c4', name: 'Glanzwerk Spezial', tier: 'SPEZIALIST', specialty: 'Glas & Fassade', employeesCount: 9, priceMultiplier: 1.2, reputation: 80, buyoutPrice: 75000, monthlyProfit: 4800, contractsCount: 14, canActAsSubcontractor: false, subcontractorCutPercent: 0 },
  { id: 'c5', name: 'MediHygiene Nord', tier: 'SPEZIALIST', specialty: 'Praxis & RKI', employeesCount: 12, priceMultiplier: 1.25, reputation: 85, buyoutPrice: 95000, monthlyProfit: 6100, contractsCount: 18, canActAsSubcontractor: false, subcontractorCutPercent: 0 },
  { id: 'c6', name: 'Kowalski Reinigung', tier: 'FAMILIENBETRIEB', specialty: 'Büro', employeesCount: 8, priceMultiplier: 0.95, reputation: 58, buyoutPrice: 38000, monthlyProfit: 2100, contractsCount: 16, canActAsSubcontractor: true, subcontractorCutPercent: 22 },
  { id: 'c7', name: 'EuroFacility Group', tier: 'KONZERN', specialty: 'Großkunden', employeesCount: 400, priceMultiplier: 1.1, reputation: 90, buyoutPrice: 900000, monthlyProfit: 60000, contractsCount: 250, canActAsSubcontractor: true, subcontractorCutPercent: 20 },
  { id: 'c8', name: 'Rein & Fein Express', tier: 'DUMPING', specialty: 'Schwarzarbeit-Verdacht', employeesCount: 10, priceMultiplier: 0.85, reputation: 22, buyoutPrice: 12000, monthlyProfit: 500, contractsCount: 12, canActAsSubcontractor: false, subcontractorCutPercent: 0 },
  { id: 'c9', name: 'Allround Dienste Müller', tier: 'SUB_PARTNER', specialty: 'Vertretung & Springer', employeesCount: 18, priceMultiplier: 0.93, reputation: 55, buyoutPrice: 52000, monthlyProfit: 2800, contractsCount: 24, canActAsSubcontractor: true, subcontractorCutPercent: 28 },
];

// ================= Chemie & Maschinen =================
const chem = (c: Omit<ChemicalBrand, 'reputationBonus'> & { reputationBonus?: number }): ChemicalBrand => ({ reputationBonus: 0, ...c });

export const CHEMICAL_CATALOG: ChemicalBrand[] = [
  chem({ id: 'KIEFER', name: 'Kiefer Allzweck', parodyOf: 'Kiehl', specialty: 'Allrounder', pricePer10L: 24, dilutionRatio: 100, phTypical: { SAUER: 3, NEUTRAL: 7, ALKALISCH: 10 }, speedFactor: 1, damageRiskModifier: 1, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'FRISCH', foamLevel: 'NORMAL', description: 'Solide Standardware.' }),
  chem({ id: 'DR_SCHNUR', name: 'Dr. Schnur Power', parodyOf: 'Dr. Schnell', specialty: 'Fettlöser', pricePer10L: 31, dilutionRatio: 80, phTypical: { SAUER: 2.5, NEUTRAL: 7, ALKALISCH: 12 }, speedFactor: 1.12, damageRiskModifier: 1.25, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'STARK_CHEMISCH', foamLevel: 'AKTIVSCHAUM', description: 'Schnell, aber aggressiv auf empfindlichen Böden.' }),
  chem({ id: 'BLITZCLEAN', name: 'BlitzClean Discount', parodyOf: 'Blitz-Blank', specialty: 'Billig', pricePer10L: 12, dilutionRatio: 60, phTypical: { SAUER: 3.5, NEUTRAL: 7, ALKALISCH: 11 }, speedFactor: 0.92, damageRiskModifier: 1.15, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'STARK_CHEMISCH', foamLevel: 'NORMAL', reputationBonus: -1, description: 'Günstig, aber schwache Wirkung.' }),
  chem({ id: 'OEKOFROSCH', name: 'Ökofrosch Natur', parodyOf: 'Frosch', specialty: 'Eco', pricePer10L: 36, dilutionRatio: 100, phTypical: { SAUER: 4, NEUTRAL: 7, ALKALISCH: 9 }, speedFactor: 0.9, damageRiskModifier: 0.7, ecoCertified: true, disinfectionRki: false, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'SCHAUMARM', reputationBonus: 1, description: 'Eco-zertifiziert, materialschonend.' }),
  chem({ id: 'BUZIL_PRO', name: 'Buzzil Pro', parodyOf: 'Buzil', specialty: 'Profi Sanitär', pricePer10L: 38, dilutionRatio: 120, phTypical: { SAUER: 2, NEUTRAL: 7, ALKALISCH: 11 }, speedFactor: 1.1, damageRiskModifier: 1.05, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'FRISCH', foamLevel: 'NORMAL', description: 'Kalklöser für Sanitär.' }),
  chem({ id: 'ECOLAB_MED', name: 'EcoLab Med', parodyOf: 'Ecolab', specialty: 'RKI-Desinfektion', pricePer10L: 72, dilutionRatio: 150, phTypical: { SAUER: 4, NEUTRAL: 7, ALKALISCH: 9 }, speedFactor: 0.95, damageRiskModifier: 0.9, ecoCertified: false, disinfectionRki: true, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'SCHAUMARM', reputationBonus: 2, description: 'RKI-gelistet für Praxen.' }),
  chem({ id: 'DIVERSEY_MAX', name: 'Diversity Max', parodyOf: 'Diversey', specialty: 'Großobjekt', pricePer10L: 45, dilutionRatio: 200, phTypical: { SAUER: 3, NEUTRAL: 7, ALKALISCH: 11 }, speedFactor: 1.15, damageRiskModifier: 1, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'FRISCH', foamLevel: 'NORMAL', reputationBonus: 1, description: 'Hochkonzentrat für Maschinen.' }),
  chem({ id: 'DREITURM_CLASSIC', name: 'Dreiturm Classic', parodyOf: 'Dreiturm', specialty: 'Klassiker', pricePer10L: 20, dilutionRatio: 90, phTypical: { SAUER: 3, NEUTRAL: 7, ALKALISCH: 10 }, speedFactor: 1, damageRiskModifier: 0.95, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'FRISCH', foamLevel: 'NORMAL', description: 'Zuverlässig und günstig.' }),
  chem({ id: 'TANA_GREEN', name: 'Tonia Green', parodyOf: 'Tana', specialty: 'Eco Profi', pricePer10L: 52, dilutionRatio: 130, phTypical: { SAUER: 4, NEUTRAL: 7, ALKALISCH: 9.5 }, speedFactor: 1, damageRiskModifier: 0.75, ecoCertified: true, disinfectionRki: false, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'SCHAUMARM', reputationBonus: 2, description: 'Eco in Profi-Qualität.' }),
  chem({ id: 'CHEMO_FORCE', name: 'ChemoForce X', parodyOf: 'Chemo', specialty: 'Extrem-Löser', pricePer10L: 58, dilutionRatio: 50, phTypical: { SAUER: 1, NEUTRAL: 7, ALKALISCH: 13 }, speedFactor: 1.3, damageRiskModifier: 1.6, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'STARK_CHEMISCH', foamLevel: 'AKTIVSCHAUM', reputationBonus: -1, description: 'Löst alles – auch den Boden.' }),
  chem({ id: 'GRAFFITI_EX', name: 'Buzill Graffiti-Ex & Fassadenschutz', parodyOf: 'Buzil', specialty: 'Graffiti-Entfernung', pricePer10L: 89, dilutionRatio: 20, phTypical: { SAUER: 4, NEUTRAL: 7, ALKALISCH: 11.5 }, speedFactor: 1.2, damageRiskModifier: 1.2, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'STARK_CHEMISCH', foamLevel: 'NORMAL', description: 'Gel-Entferner für Farbe und Marker auf Beton, Putz und Metall, mit Schutzfilm gegen neue Farbe.' }),
  chem({ id: 'OEL_RUSS', name: 'Buzill Industrie-Öl- & Rußlöser', parodyOf: 'Buzil', specialty: 'Öl & Ruß', pricePer10L: 64, dilutionRatio: 40, phTypical: { SAUER: 3, NEUTRAL: 7, ALKALISCH: 12.5 }, speedFactor: 1.25, damageRiskModifier: 1.35, ecoCertified: false, disinfectionRki: false, allergenFree: false, fragranceLevel: 'STARK_CHEMISCH', foamLevel: 'SCHAUMARM', description: 'Alkalischer Löser für Öl, Fett, Bremsstaub und Ruß in Garagen, Werkstätten und nach Bränden.' }),
  chem({ id: 'AQUADES', name: 'Dr. Schnur AquaDes Sauna & Kalk', parodyOf: 'Dr. Schnell', specialty: 'Sauna, Kalk & Desinfektion', pricePer10L: 48, dilutionRatio: 80, phTypical: { SAUER: 2.5, NEUTRAL: 7, ALKALISCH: 10 }, speedFactor: 1.05, damageRiskModifier: 0.95, ecoCertified: false, disinfectionRki: false, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'NORMAL', description: 'Kalklöser mit Flächendesinfektion für Sauna, Duschen, Fliesen und Wellness.' }),
  chem({ id: 'BIO_ENZYM', name: 'ChemoForce Bio-Enzym Geruchskiller', parodyOf: 'Chemo', specialty: 'Geruch & Organik', pricePer10L: 56, dilutionRatio: 60, phTypical: { SAUER: 5, NEUTRAL: 7, ALKALISCH: 9 }, speedFactor: 1.05, damageRiskModifier: 0.8, ecoCertified: false, disinfectionRki: false, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'NORMAL', description: 'Enzyme bauen organische Rückstände und Gerüche ab – für Messie-Wohnungen, Pflege und Notdienst.' }),
  chem({ id: 'ESD_SPEZIAL', name: 'Diversey ESD-Antistatik-Spezial', parodyOf: 'Diversey', specialty: 'ESD / trocken', pricePer10L: 78, dilutionRatio: 10, phTypical: { SAUER: 6, NEUTRAL: 7, ALKALISCH: 8 }, speedFactor: 0.9, damageRiskModifier: 0.6, ecoCertified: false, disinfectionRki: false, allergenFree: true, fragranceLevel: 'NEUTRAL', foamLevel: 'SCHAUMARM', description: 'Alkoholfreies, ableitfähiges Spezialmittel für Serverräume und ESD-Zonen. Wasser und normale Chemie gefährden dort Technik.' }),
];

const mach = (m: Omit<MachineItem, 'condition' | 'tankLiters' | 'weightKg' | 'batteryMinutes'> & Partial<MachineItem>): MachineItem => ({ condition: 100, tankLiters: 0, weightKg: 10, batteryMinutes: 0, ...m });

export const MACHINE_CATALOG: MachineItem[] = [
  mach({ id: 'm_vermop', name: 'Vermop Wischsystem', brand: 'VERMOP', parodyOf: 'Vermop', machineClass: 'MANUAL', category: 'MANUAL_SYSTEM', price: 180, speedFactor: 1, noiseDb: 0, maintenanceCostMonthly: 3, requiresTransporter: false, suitableServices: ['HAUSHALT', 'TREPPENHAUS', 'UNTERHALT', 'PRAXIS_RKI'], description: 'Wagen mit Mopps.' }),
  mach({ id: 'm_kaercher_home', name: 'Kerscher Haushaltssauger', brand: 'KERCHER', parodyOf: 'Kärcher', machineClass: 'CONSUMER', category: 'VACUUM', price: 160, speedFactor: 1.05, noiseDb: 76, maintenanceCostMonthly: 5, requiresTransporter: false, suitableServices: ['HAUSHALT', 'WOHNUNGSEND'], description: 'Für Privat.' }),
  mach({ id: 'm_nummy', name: 'Nummy Gewerbesauger', brand: 'NUMMY', parodyOf: 'Numatic', machineClass: 'COMMERCIAL', category: 'VACUUM', price: 420, speedFactor: 1.15, noiseDb: 70, maintenanceCostMonthly: 8, requiresTransporter: false, suitableServices: ['UNTERHALT', 'PRAXIS_RKI', 'BAUEND', 'TREPPENHAUS'], description: 'Robust und leise.' }),
  mach({ id: 'm_taski_vac', name: 'Taski Rucksacksauger', brand: 'TASKI_PRO', parodyOf: 'Taski', machineClass: 'COMMERCIAL', category: 'VACUUM', price: 600, speedFactor: 1.25, noiseDb: 62, batteryMinutes: 45, maintenanceCostMonthly: 10, requiresTransporter: false, suitableServices: ['UNTERHALT', 'PRAXIS_RKI'], description: 'Leise für Praxen & Büros.' }),
  mach({ id: 'm_nilsfisk', name: 'Nilsfisk Scheuersaugmaschine', brand: 'NILSFISK', parodyOf: 'Nilfisk', machineClass: 'COMMERCIAL', category: 'SCRUBBER', price: 2900, speedFactor: 1.8, noiseDb: 68, batteryMinutes: 90, tankLiters: 25, maintenanceCostMonthly: 35, requiresTransporter: true, suitableServices: ['UNTERHALT', 'SONDER_BODEN', 'BAUEND'], description: 'Hinterherlauf-Scheuersauger.' }),
  mach({ id: 'm_hako', name: 'Hako-Mat Aufsitzer', brand: 'HAKO_MAT', parodyOf: 'Hako', machineClass: 'INDUSTRIAL', category: 'SCRUBBER', price: 14500, speedFactor: 3.2, noiseDb: 74, batteryMinutes: 180, tankLiters: 120, maintenanceCostMonthly: 120, requiresTransporter: true, suitableServices: ['BAUEND', 'SONDER_BODEN', 'WINTERDIENST'], description: 'Für Hallen.' }),
  mach({ id: 'm_ungar_extract', name: 'Ungar Sprühextraktor', brand: 'UNGAR', parodyOf: 'Ungar', machineClass: 'COMMERCIAL', category: 'EXTRACTOR', price: 1400, speedFactor: 1.5, noiseDb: 78, tankLiters: 15, maintenanceCostMonthly: 20, requiresTransporter: false, suitableServices: ['TEPPICH_POLSTER', 'NOTDIENST_BIO'], description: 'Tiefenreinigung Textil.' }),
  mach({ id: 'm_osmose', name: 'Osmose-Teleskopstange', brand: 'UNGAR', parodyOf: 'Unger', machineClass: 'COMMERCIAL', category: 'OSMOSE', price: 950, speedFactor: 1.4, noiseDb: 55, tankLiters: 40, maintenanceCostMonthly: 12, requiresTransporter: false, suitableServices: ['GLAS', 'FASSADE_SOLAR'], description: 'Streifenfrei per Reinwasser.' }),
  mach({ id: 'm_steam', name: 'Kerscher Dampfreiniger', brand: 'KERCHER', parodyOf: 'Kärcher', machineClass: 'COMMERCIAL', category: 'STEAM', price: 780, speedFactor: 1.2, noiseDb: 66, tankLiters: 5, maintenanceCostMonthly: 14, requiresTransporter: false, suitableServices: ['NOTDIENST_BIO', 'PRAXIS_RKI', 'WOHNUNGSEND'], description: 'Hygienisch ohne Chemie.' }),
  mach({ id: 'm_sprutz', name: 'Sprutz-Ex Hochdruckreiniger', brand: 'SPRUTZ_EX', parodyOf: 'Kärcher', machineClass: 'COMMERCIAL', category: 'PRESSURE_WASHER', price: 650, speedFactor: 1.6, noiseDb: 85, maintenanceCostMonthly: 15, requiresTransporter: false, suitableServices: ['FASSADE_SOLAR', 'WINTERDIENST', 'BAUEND'], description: 'Laut, aber stark.' }),
  mach({ id: 'm_sweepmaster', name: 'Hako-Mat Sweepmaster', brand: 'HAKO_MAT', parodyOf: 'Hako', machineClass: 'INDUSTRIAL', category: 'SWEEPER', price: 21900, speedFactor: 3.6, noiseDb: 76, batteryMinutes: 240, weightKg: 640, maintenanceCostMonthly: 150, requiresTransporter: true, minVehicle: 'TRANSPORTER_RAMPE', suitableServices: ['TIEFGARAGE', 'EVENT_MESSE', 'BAUEND', 'WINTERDIENST'], description: 'Aufsitz-Kehrsaugmaschine für Tiefgaragen, Hallen und Messen. Braucht Transporter oder Pritsche.' }),
  mach({ id: 'm_hds_hot', name: 'Kercher Pro HDS Hot', brand: 'KERCHER', parodyOf: 'Kärcher', machineClass: 'INDUSTRIAL', category: 'HOT_PRESSURE', price: 4800, speedFactor: 1.9, noiseDb: 78, weightKg: 85, tankLiters: 30, maintenanceCostMonthly: 55, requiresTransporter: true, minVehicle: 'KASTENWAGEN', suitableServices: ['GRAFFITI', 'DACHRINNE', 'TIEFGARAGE', 'AUTOHAUS', 'FASSADE_SOLAR', 'WINTERDIENST'], description: 'Heißwasser-Hochdruckreiniger mit Flächenreiniger: Graffiti, Pflaster/Moos, Garagen, Werkstätten.' }),
  mach({ id: 'm_aero_wetdry', name: 'Nilsfisk Aero Wet/Dry 50', brand: 'NILSFISK', parodyOf: 'Nilfisk', machineClass: 'COMMERCIAL', category: 'WET_DRY', price: 890, speedFactor: 1.3, noiseDb: 72, weightKg: 22, tankLiters: 50, maintenanceCostMonthly: 14, requiresTransporter: false, suitableServices: ['BRAND_WASSER', 'BAUEND', 'FITNESS', 'MESSIE', 'NOTDIENST_BIO'], description: 'Industrie-Nass-/Trockensauger, 50 L: Wasserschaden, Brandschaden, Bauendreinigung, Sauna.' }),
  mach({ id: 'm_drymaster', name: 'DryMaster Pro', brand: 'DRYMASTER', parodyOf: 'Dryfast', machineClass: 'COMMERCIAL', category: 'DRYER', price: 1650, speedFactor: 1.1, noiseDb: 68, weightKg: 34, maintenanceCostMonthly: 22, requiresTransporter: false, suitableServices: ['BRAND_WASSER'], description: 'Bautrockner-Set für die Erstreinigung nach Wasserschäden.' }),
  mach({ id: 'm_ozonpro', name: 'ChemoForce OzonPro', brand: 'CHEMOFORCE', parodyOf: 'Chemo', machineClass: 'COMMERCIAL', category: 'OZONE', price: 1250, speedFactor: 1.0, noiseDb: 45, weightKg: 9, maintenanceCostMonthly: 12, requiresTransporter: false, suitableServices: ['MESSIE', 'BRAND_WASSER', 'NOTDIENST_BIO'], description: 'Ozongenerator gegen Geruch (Messie, Brand, Notdienst). Nur in leeren Räumen betreiben.' }),
  mach({ id: 'm_cleanroom_h14', name: 'Nilsfisk CleanRoom H14', brand: 'NILSFISK', parodyOf: 'Nilfisk', machineClass: 'COMMERCIAL', category: 'HEPA', price: 2450, speedFactor: 1.15, noiseDb: 58, weightKg: 14, maintenanceCostMonthly: 30, requiresTransporter: false, suitableServices: ['SERVERRAUM', 'REINRAUM', 'PRAXIS_RKI'], description: 'ESD- und Reinraum-Sicherheitssauger mit HEPA H14. Pflicht für Serverraum (ESD) und Reinraum/Labor.' }),
  mach({ id: 'm_whisper', name: 'Taski-Pro Whisper Akku', brand: 'TASKI_PRO', parodyOf: 'Taski', machineClass: 'COMMERCIAL', category: 'VACUUM', price: 740, speedFactor: 1.2, noiseDb: 54, batteryMinutes: 60, weightKg: 4.2, maintenanceCostMonthly: 9, requiresTransporter: false, suitableServices: ['PFLEGEHEIM', 'BEHOERDE', 'FERIENWOHNUNG', 'PRAXIS_RKI', 'UNTERHALT'], description: 'Flüster-Akku-Sauger (54 dB) für Pflegeheim, Behörden und Ferienwohnungen.' }),
  mach({ id: 'm_foamjet', name: 'Dr. Schnur FoamJet', brand: 'SCHNUR_TECH', parodyOf: 'Dr. Schnell', machineClass: 'COMMERCIAL', category: 'FOAM', price: 1180, speedFactor: 1.35, noiseDb: 66, weightKg: 18, tankLiters: 20, maintenanceCostMonthly: 16, requiresTransporter: false, suitableServices: ['FITNESS', 'OEPNV', 'KITA_SCHULE', 'AUTOHAUS'], description: 'Niederdruck-Schaum- und Desinfektionsgerät für Sauna, Busse/Bahnen und Großküchen.' }),
];

export const CHEMICAL_BY_ID = Object.fromEntries(CHEMICAL_CATALOG.map((c) => [c.id, c])) as Record<ChemicalBrand['id'], ChemicalBrand>;

// ================= pH-Verträglichkeit je Oberfläche =================
export type PhCompat = 'BEST' | 'OK' | 'RISK' | 'DAMAGE';
export const PH_COMPAT: Record<SurfaceType, Record<PhGroup, PhCompat>> = {
  STANDARD_PVC: { SAUER: 'OK', NEUTRAL: 'BEST', ALKALISCH: 'OK' },
  MARMOR_NATURSTEIN: { SAUER: 'DAMAGE', NEUTRAL: 'BEST', ALKALISCH: 'RISK' },
  PARKETT: { SAUER: 'RISK', NEUTRAL: 'BEST', ALKALISCH: 'DAMAGE' },
  GLAS_METALL: { SAUER: 'BEST', NEUTRAL: 'OK', ALKALISCH: 'RISK' },
  SANITAER_FLIESEN: { SAUER: 'BEST', NEUTRAL: 'OK', ALKALISCH: 'OK' },
  TEXTIL_POLSTER: { SAUER: 'RISK', NEUTRAL: 'BEST', ALKALISCH: 'OK' },
  INDUSTRIEBETON: { SAUER: 'OK', NEUTRAL: 'OK', ALKALISCH: 'BEST' },
};
export const recommendedPh = (surface: SurfaceType): PhGroup =>
  (Object.keys(PH_COMPAT[surface]) as PhGroup[]).find((p) => PH_COMPAT[surface][p] === 'BEST') ?? 'NEUTRAL';

/** Konzentrat-Verbrauch in Litern pro m² und Einsatz (vor Verdünnungsfaktor). */
/** v1.73.1: Konzentrat 0,06 L/100 m² (Regelreinigung, vorher 0,5 L); Grund-/Sonderreinigung ×3 (höher dosiert, mehrere Gänge). */
export const CHEM_LITERS_PER_M2 = 0.0006;
export const CHEM_SPECIAL_MULT = 3;
export const CHEM_STARTER_LITERS = 30;
