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

export interface MonthReport {
  month: number;
  lines: { label: string; amount: number }[];
  profit: number;
  cashAfter: number;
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
  vatLiability: number;
  monthRevenue: number;
  monthMarketing: number;
  monthSupplies: number; // Chemie-Einkäufe & Reparaturen im laufenden Monat
  founder: FounderLifeState;
  employees: Employee[];
  applicants: Applicant[];
  offers: JobOffer[];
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
  shiftResults: ShiftResult[]; // tatsächliche Raum-Ergebnisse der zuletzt ausgeführten Schicht
  log: DailyLogEntry[];
  lastReport: MonthReport | null;
  gameOver: string | null;
  victory?: string | null; // Szenario-Ziel erreicht (Spiel läuft weiter)
}
