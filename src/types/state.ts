import type {
  ActiveContract, Applicant, CustomerRecord, DailyLogEntry, Employee, FleetVehicle, FounderLifeState,
  FounderSetup, HeadquartersState, JobOffer, MarketingCampaign, OfficeEmployee, PendingInvoice,
  PoachingAlert, ShiftType, WeatherType, ZusatzauftragOffer,
} from './game';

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
  log: DailyLogEntry[];
  lastReport: MonthReport | null;
  gameOver: string | null;
}
