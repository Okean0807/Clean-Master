import type { Renewal } from '../engine/renewals';
import type { CityWorker, LiveFirm, MarketNews } from '../engine/livingTypes';
import type { TaxState } from '../engine/tax';
import type {
  ActiveContract, ActiveTenderSession, ChemicalStock, MachineItem, Applicant, CustomerRecord, DailyLogEntry, Employee, FleetVehicle, FounderLifeState,
  FounderSetup, HeadquartersState, JobOffer, MarketingCampaign, OfficeEmployee, PendingInvoice,
  PoachingAlert, ShiftType, WeatherType, ZusatzauftragOffer,
} from './game';

import type { ShiftResult } from '../engine/roomModel';
import type { MarketState } from '../engine/competitors';
import type { EventHistoryEntry, PendingEvent, ScheduledInspection } from '../engine/events';
import type { CounterOffer } from '../engine/counterOffers';
import type { LedgerEntry } from '../engine/ledger';
import type { RouteMode } from '../engine/routing';
import type { Loadout, PackMode } from '../engine/loadout';
import type { WorldState } from '../engine/worldTypes';
import type { CommsState } from '../engine/commsCore';
import type { TrainingSession } from '../engine/training';
import type { UnionState } from '../engine/union';
import type { CrewState } from '../engine/crew';
import type { FleetCrew } from '../engine/fleetOps';
import type { SupplierState } from '../engine/suppliers';
import type { WorksState } from '../engine/betriebsrat';
import type { HistoryEntry, SaleState } from '../engine/valuation';
import type { FaceSpec } from '../engine/people';
import type { ModeState, BossState } from '../engine/hardcore';
import type { GearState } from '../engine/gear';
import type { OwnedKit } from '../engine/kits';
import type { GuidanceId } from '../store/useSettingsStore';

export interface MonthReport {
  month: number;
  lines: { label: string; amount: number }[];
  profit: number;
  cashAfter: number;
  /** v1.30: Sammelposten – einmalige Buchungen des Monats (HR, Kurse, B2B, Ereignisse …); bereits in `lines`/`profit` enthalten. */
  oneTime?: { label: string; amount: number }[];
  /** v1.30: Überleitung Ergebnis → Kassenänderung (stimmt mit dem Journal überein). */
  recon?: { startCash: number; endCash: number; items: { label: string; amount: number }[] };
}

/** Reiner Spielzustand (ohne Aktionen) – wird von der Simulation als Ganzes transformiert. */
export interface GameData {
  setup: FounderSetup | null;
  hq: HeadquartersState | null;
  day: number; // 0 = Montag der ersten Woche
  shift: ShiftType;
  weather: WeatherType;
  cash: number;
  debt: number;
  reputation: number; // 0-100
  /** v1.35: Abweichung Privatkunden-/Gewerbe-Reputation vom Basiswert (0 = gleich). */
  repPrivOff?: number;
  /** v1.35: Rechtliches (Kundenschutz-Klausel, Scheinselbstständigkeit). */
  legal?: import('../engine/legal').LegalState;
  /** v1.35: Ganz Deutschland – Filialen in weiteren Städten. */
  germany?: import('../engine/branches').GermanyState;
  repBizOff?: number;
  /** v1.68.1: Reputations-Journal (max. 15), Marke der letzten Verbuchung, Startwerte (nur Anzeige – kein Einfluss auf die Berechnung). */
  repLog?: import('../engine/reputation2').RepEntry[]; repMark?: import('../engine/reputation2').RepSnap; repStart?: import('../engine/reputation2').RepStart;
  /** v1.69.0: Objektlager je Vertrag (Chemie/Inventar physisch verschoben, Geräte als Markierung). */
  objectStock?: Record<string, ObjectStock>;
  vatLiability: number;
  monthRevenue: number;
  monthMarketing: number;
  monthSupplies: number; // v1.30: NUR Sachaufwand der GuV (Chemie, Inventar, Reparaturen, Tücher) im laufenden Monat
  /** v1.30: Zähler des Bereichsbudgets (Objektleiter) – unabhängig von der GuV; im freien Spiel ungenutzt (0). */
  areaSpent: number;
  /** v1.30: Kasse nach dem letzten Monatsabschluss (Start der Überleitung). */
  monthStartCash?: number;
  /** v1.30: Einmalbuchungen des laufenden Monats je Journal-Kategorie (Ausgabe negativ). Steuert Sammelposten im Monatsbericht. */
  monthOne?: Record<string, number>;
  /** v1.30: Investitionen des Monats (Käufe positiv, Verkaufserlöse negativ) – nicht Teil des Ergebnisses. */
  monthCapex?: number;
  /** v1.58.1: Sondertilgungen des laufenden Monats (Überleitung) */ monthSonder?: number;
  founder: FounderLifeState;
  employees: Employee[];
  applicants: Applicant[];
  offers: JobOffer[];
  /** v1.47: zuletzt entfernte Anfragen mit Grund (max. 8) und letzte Absage mit Erklärung */
  /** v1.53.1: Firmen-IDs mit unterzeichnetem Subunternehmer-Rahmenvertrag */
  subContracts?: string[];
  /** v1.64: verhandelte Rahmenverträge (Partner-Abzug, Zahlungsziel, Format), Aushilfe-Abklingzeit je Partner, Sperre nach Absage */
  partnerDeals?: Record<string, { cut: number; termDays: number; fmt: 'SUB' | 'AID' | 'BOTH'; day: number }>;
  partnerAid?: Record<string, number>;
  partnerLock?: Record<string, number>;
  offerGone?: { id: string; clientName: string; title: string; day: number; reason: 'EXPIRED' | 'LOST' | 'WON' | 'TENDER' | 'DECLINED'; note: string; offer?: import('./game').JobOffer }[];
  /** v1.52: abgelehntes Angebot (Momentaufnahme) – einmalig erneut anbietbar, solange die Frist läuft */ retryOffer?: { offer: import('./game').JobOffer; prevRate: number; day: number };
  lastReject?: { clientName: string; title: string; day: number; ownRate: number; market: number; rival?: { name: string; rate: number }; winPct: number; reasons: string[]; rangeMin: number; rangeMax: number };
  contracts: ActiveContract[];
  invoices: PendingInvoice[];
  zusatz: ZusatzauftragOffer[];
  poaching: PoachingAlert[];
  customers: Record<string, CustomerRecord>;
  marketing: MarketingCampaign[];
  officeStaff: OfficeEmployee[];
  fleet: FleetVehicle[];
  chemicals: ChemicalStock[];
  machines: MachineItem[]; // Eigene Geräte (Instanz-IDs)
  tender: ActiveTenderSession | null;
  ownedFirms: string[]; // M&A: übernommene Konkurrenten
  market: MarketState; // Konkurrenz-Dynamik: Abweichungen vom Katalog (Preis, Ruf, Aufträge, Stimmung)
  events: PendingEvent[]; // offene Entscheidungen (Beschwerden, Kontrollen, Gespräche)
  eventHistory: EventHistoryEntry[];
  inspections: ScheduledInspection[]; // angekündigte Prüftermine und Nachkontrollen
  counters: CounterOffer[]; // v1.4: offene Gegenangebote von Kunden (Verhandlung nach Schnell-Angebot)
  ledger: LedgerEntry[]; // v1.5: Buchhaltungs-Journal
  monthTravelWages: number; // v1.5: Fahrtlohn des Monats (Wegezeit) – für die Buchhaltung
  routeMode: RouteMode; // v1.5: Routenplanung der Schicht-Tour
  routeOrder: string[]; // manuelle Reihenfolge (Vertrags-IDs, global)
  monthRouteMin: number; // Fahrminuten des Monats (Kraftstoff)
  packMode: PackMode; // v1.5: Rucksack/Fahrzeug automatisch oder manuell packen
  loadouts: Record<string, Loadout>; // 'emp:<id>' / 'veh:<id>' (nur manueller Packmodus)
  teamClimate: number; // 0–100, Betriebsklima
  world: WorldState; // v1.7: neue/untergehende Firmen, Beziehungen zum Spieler
  comms: CommsState; // v1.7: Nachrichten (Team, Firmen, Markt, Gewerkschaft)
  training: TrainingSession[]; // v1.7: gebuchte/laufende Kurse (Weiterbildung)
  union: UnionState; // v1.7: Gewerkschafts-Beziehung, Druck, Tarif, Streik
  crew: CrewState; // v1.7: Bindungen im Team, Schichttausch
  crews: FleetCrew[]; // v1.8: feste Crews (Fahrer + Team) je Fahrzeug
  suppliers: SupplierState; // v1.8: Hersteller-Markt (Chemie/Technik): Preise, Releases, Engpässe, Exklusivverträge
  works: WorksState; // v1.8: Betriebsrat (BetrVG)
  history: HistoryEntry[]; // v1.8: Entwicklung je Monat (Firma-Seite)
  sold: SaleState | null; // v1.8: Firma verkauft (Exit)
  founderFace: FaceSpec | null; // v1.8: angepasstes Gesicht des Gründers
  renewals: Renewal[]; // v1.9: offene Vertragsverlängerungen
  lastEpisodeDay?: number; // v1.11: Abstand zwischen Schicht-Episoden (Balancing)
  tax: TaxState; // v1.11: Jahresumsatz & Kleinunternehmer-Grenze
  /** v1.51: Meilensteine Diversifikation (Id → Tag) */
  portfolio?: { two?: number; three?: number; stable?: number };
  goals: Record<string, number>; // v1.10: erreichte Mini-Ziele (Id → Tag)
  guidance: GuidanceId; // v1.7: Spielhilfe-Stufe (aus den Einstellungen gespiegelt) – steuert, was Nachrichten freigeschaltet ist
  shiftResults: ShiftResult[]; // tatsächliche Raum-Ergebnisse der zuletzt ausgeführten Schicht
  log: DailyLogEntry[];
  lastReport: MonthReport | null;
  gameOver: string | null;
  mode?: ModeState; // v1.14: Hardcore-Szenario / Objektleiter
  incidentLast?: number; incidentLastKind?: string; incidentStats?: Record<string, number>; // v1.39: Zwischenfälle (letzter Tag, Zähler je Art)
  fraud?: import('../engine/fraud').FraudState; // v1.17: Betrugsversuche
  life?: import('../engine/clientLife').LifeState; // v1.26: Kundenleben, Eilaufträge
  challenge?: import('../engine/challenges').ChallengeState; // v1.26: Herausforderungs-Wochen
  chronicle?: import('../engine/retro').ChronicleEntry[]; // v1.26: Chronik für den Rückblick
  summary?: import('../engine/summary').ShiftSummary; // v1.26: Bilanz des letzten Vorlaufs
  style?: import('../engine/style').StyleState; // v1.26: Führungsstil
  career?: import('../engine/hardcore').Career; // v1.16: Karriere-Bilanz
  boss?: BossState; // v1.14: Objektleiter-Zustand (Bereichsbudget, Vertrauen)
  /** v1.55: Spezialisierungen der Firma (bis 3), Profil-Einsätze, Upsell-Verlauf */ spec?: import('../engine/specialization').SpecState;
  /** v1.57: Stützpunkte/Filialen im Stadtgebiet (max. 2) */ outposts?: import('../engine/outposts').Outpost[];
  /** v1.57: Marketing & Marke */ mkt?: import('../engine/marketing').MktState;
  /** v1.58: Jahresabschlüsse (Sammler + Archiv) */ annual?: import('../engine/annualReport').AnnualState;
  /** v1.58: laufendes Szenario (Quest); ohne = Klassik/Endlos */ quest?: import('../data/scenarios').QuestState;
  /** v1.58: Prestige-Boni dieses Laufs */ legacy?: string[];
  /** v1.58: Exit (Verkauf mit Abschlussbilanz) */ exit?: import('../engine/companyExit').ExitState;
  /** v1.56: Arbeitsmarkt (Suchaufträge), Tarif (Differenzlohn, Phantomlohn-Zähler), Ausbildung */ labor?: import('../engine/laborMarket').LaborState;
  /** v1.53: Wartungs-Vorwarnungen (Frist), Tour-Ersparnis des Monats, operative Krisen */ maint?: import('../engine/maintenance').MaintState; /** v1.60: Kleinteile & Zubehör (Bestand, Pad-/Schwamm-Wahl, Lieferungen) */ supx?: import('../engine/suppliesCompat').SupX; /** v1.59: Chemie-Ökosystem (Produktwahl je Vertrag, echte Liter, Lieferungen) */ chemx?: import('../engine/chemCompat').ChemX; /** v1.54 */ bazaar?: import('../engine/marketFx').MarketState; monthTourSaveMin?: number; monthTourSaveEur?: number; crisis?: import('../engine/crises').CrisisState;
  /** v1.52: Mindestbestände & Auto-Nachkauf */ stockRules?: import('../engine/restock').StockRules;
  gear?: GearState; // v1.15: Inventar-Markt (Hersteller, Bestand, Innovationen)
  /** v1.43: Lebendige Welt – Arbeiter-Pool, Firmenzustand je KI-Firma, Marktnachrichten. */
  cityWorkers?: CityWorker[]; liveFirms?: Record<string, LiveFirm>; marketNews?: MarketNews[]; insolvencyLots?: import('../types/game').DealerOffer[]; liveStartups?: number;
  /** v1.45: Stadtteil-Ruf je Stadtteil */ districtReputation?: Record<string, import('../engine/livingMarket').DistrictRep>;
  /** v1.73.0: Stand der Marktsätze/Leistungszahlen (einmalige Umstellung alter Stände, `store/econ173.ts`) */ econ?: number;
  /** v1.45: Jahresindexierung (Mindestlohn, Material, Marktsätze) */ macroEconomy?: import('../engine/livingMarket').MacroEconomy;
  /** v1.44 */ liveSuppliers?: import('../engine/livingTypes').LiveSupplier[];
  liveStaff?: Record<string, import('../engine/livingWorld').StaffSnap>; leaveNotes?: Record<string, { reason: import('../engine/livingTypes').LeaveReason; to?: string }>;
  soldListings?: string[]; // v1.42.1: verkaufte Autohaus-Inserate (`Woche|id`)
  vehGear?: Record<string, import('../engine/vehGear').VehGearItem[]>; // v1.21: Inventar je Fahrzeug (Reservierung aus dem Lager)
  kits?: OwnedKit[]; // v1.15: gekaufte Geräte-Pakete, Fahrzeug/Crew zugeordnet
  victory?: string | null; // Szenario-Ziel erreicht (Spiel läuft weiter)
}

/** v1.69.0: Objektlager („Putzkammer vor Ort“) eines Vertrags. */
export interface ObjectStock { chem: import('./game').ChemicalStock[]; gear: Record<string, number>; machines: string[] }
