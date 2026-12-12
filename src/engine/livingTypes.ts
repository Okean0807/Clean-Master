/** v1.43 „Lebendige Welt“ – Datenmodell: Stadt-Arbeiter, Firmenzustand, Marktnachrichten (reine Typen, keine Importe aus der Engine). */
import type { CertificateType, EmployeeStats, EmployeeTrait } from '../types/game';

export type LeaveReason = 'ACTIVE' | 'OVERWORK' | 'LOW_PAY' | 'BAD_CLIMATE' | 'INSOLVENCY' | 'FOUNDED_FIRM' | 'RETIRED' | 'DISMISSED' | 'POACHED';
export interface WorkEntry { firmName: string; months: number; reasonLeft: LeaveReason }
export type WorkerQual = 'QUEREINSTEIGER' | 'GESELLE' | 'VORARBEITER';
export type FirmTrend = 'WACHSEND' | 'STABIL' | 'ANGESCHLAGEN' | 'INSOLVENZ';

export interface CityWorker {
  id: string; name: string; gender: 'm' | 'f'; age: number; qual: WorkerQual;
  /** Tempo, Sorgfalt, Belastbarkeit, Zuverlässigkeit (+ Nebenwerte) 10–98. */
  stats: EmployeeStats;
  traits: EmployeeTrait[]; license: boolean; certs: CertificateType[];
  /** 'PLAYER' | Firmen-ID | null (frei am Arbeitsmarkt). */
  employerId: string | null;
  wage: number; experienceMonths: number; satisfaction: number;
  workHistory: WorkEntry[];
  /** Tag der aktuellen Anstellung / Freistellung. */
  since: number; freeSince?: number; listedDay?: number; retired?: boolean; retiredDay?: number; empId?: string; ageDay?: number;
  note?: string;
}

/** Zustand einer KI-Firma (Katalog `c*` oder Welt `w_*`) – ergänzt die statischen Werte aus `CompetitorFirm`/`WorldFirm`. */
export interface LiveFirm {
  cash: number; quality: number; climate: number; workerIds: string[];
  negWeeks: number; overload: number; util: number; trend: FirmTrend;
  founderId?: string; founderName?: string; lastDelta: number; hiredRecently?: number; lostClients?: number; lastLost?: number;
}

export type NewsKind = 'INSOLVENCY' | 'STARTUP' | 'FOREMAN_LEFT' | 'CLIENTS_LOST' | 'HIRE' | 'RETIRE' | 'RECOVERY' | 'SUP_DISCOUNT' | 'SUP_LIQUIDATION' | 'SUP_INSOLVENT' | 'SUP_NEW' | 'SUP_SAVED' | 'NEW_BIZ' | 'BIZ_CLOSED' | 'RECOMMENDATION' | 'TARIFF';
export interface NewsLink { label: string; tab: string }
export interface MarketNews { id: string; day: number; kind: NewsKind; icon: string; title: string; text: string; vars?: Record<string, string | number>; firmId?: string; links?: NewsLink[] }

export const REASON_LABEL: Record<LeaveReason, string> = {
  ACTIVE: 'aktuell', OVERWORK: 'Überlastung', LOW_PAY: 'zu niedriger Lohn', BAD_CLIMATE: 'schlechtes Betriebsklima', INSOLVENCY: 'Insolvenz',
  FOUNDED_FIRM: 'Firmengründung', RETIRED: 'Ruhestand', DISMISSED: 'Kündigung', POACHED: 'Abwerbung',
};
export const TREND_LABEL: Record<FirmTrend, { label: string; icon: string; tone: 'green' | 'slate' | 'amber' | 'red' }> = {
  WACHSEND: { label: 'Wachsend', icon: '📈', tone: 'green' }, STABIL: { label: 'Stabil', icon: '➖', tone: 'slate' },
  ANGESCHLAGEN: { label: 'Angeschlagen', icon: '⚠️', tone: 'amber' }, INSOLVENZ: { label: 'Insolvenz', icon: '🏚', tone: 'red' },
};

// ---------- v1.44: lebende Lieferanten ----------
export type SupCategory = 'CHEMICAL' | 'MACHINE' | 'DEALER';
export type SupTier = 'BUDGET' | 'STANDARD' | 'PREMIUM' | 'SPECIAL';
export type SupStatus = 'BOOMING' | 'STABLE' | 'DISCOUNT' | 'LIQUIDATION' | 'INSOLVENT';
export interface LiveSupplier {
  id: string; name: string; category: SupCategory; tier: SupTier; status: SupStatus;
  /** Ø Umsatz der letzten Wochen (€/Woche), Käufe des Spielers und aller Firmen. */
  weeklySales: number; /** laufende Woche (Spieler-Käufe sofort, Firmen beim Wochentakt) */ weekAcc: number;
  priceFactor: number; weeksLowDemand: number; liquidationWeeksLeft: number; isReplacement: boolean;
  /** Produkte: Chemie-Marken-IDs, Geräte-Marken oder Händler-Stufen (GEBRAUCHT/NUTZFAHRZEUG/LEASING_PRO). */
  serves: string[]; breakeven: number; discountPct: number; promoWeeksLeft: number; reopenIn: number; closedDay?: number; replacedName?: string; gen: number;
}
