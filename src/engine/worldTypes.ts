/** v1.7 Lebendiger Markt – Typen und reine Helfer (ohne Abhängigkeit zu anderen Engine-Modulen). */
import type { CompetitorFirm } from '../types/game';

export type FirmProfile = 'DUMPING' | 'GROSSOBJEKTE' | 'SPEZIAL' | 'UNZUVERLAESSIG';
export type FirmStatus = 'AKTIV' | 'KRISE' | 'INSOLVENT';
export type Stance = 'KONKURRENT' | 'NEUTRAL' | 'PARTNER';
export interface WorldFirm {
  id: string; // 'w_…'
  name: string;
  profile: FirmProfile;
  districtId: string;
  foundedDay: number;
  employees: number;
  reputation: number;
  priceMultiplier: number;
  health: number; // 0–100; < 35 Krise, < 8 Insolvenz
  status: FirmStatus;
  endDay?: number;
  /** v1.12: Wachstum (optional, ältere Stände ohne Felder). */
  fleet?: number; growth?: number; lastGrowth?: number; lastShrink?: number;
  /** v1.13: Übernahme – Käufer-ID (Ziel bleibt als INSOLVENT+acquiredBy 45 Tage gelistet), Anzahl übernommener Firmen, Tag. */
  acquiredBy?: string; absorbed?: number; mergedDay?: number;
}
export interface WorldState {
  firms: WorldFirm[];
  /** Beziehung zum Spieler je Firma (−100…100). Fehlt der Eintrag, gilt der Standard des Profils/der Stufe. */
  rel: Record<string, number>;
  founded: number; // bisher gegründete Firmen (Obergrenze)
  lastAid: number; // Tag der letzten Aushilfe-Anfrage (Abklingzeit)
  /** v1.8: Tag des letzten Partner-Abwerbeversuchs eines Rivalen (Abklingzeit). */
  lastRival?: number;
  /** v1.13: Zahl der Übernahmen im Spiel und Tag der letzten (Abklingzeit). */
  mergers?: number; lastMerger?: number;
}
export const initialWorld = (): WorldState => ({ firms: [], rel: {}, founded: 0, lastAid: -99 });

export const PROFILE: Record<FirmProfile, { icon: string; label: string; text: string; tier: CompetitorFirm['tier']; price: number; rep: number; rel: number }> = {
  DUMPING: { icon: '💸', label: 'Dumping', text: 'Unterbietet mit Niedrigpreisen – oft zulasten der Qualität.', tier: 'DUMPING', price: 0.84, rep: 38, rel: -25 },
  GROSSOBJEKTE: { icon: '🏢', label: 'Großobjekte', text: 'Bewirbt sich um große Ausschreibungen.', tier: 'KONZERN', price: 1.0, rep: 62, rel: -10 },
  SPEZIAL: { icon: '🔬', label: 'Spezialarbeiten', text: 'Glas, Grundreinigung, Hygiene – teuer, aber gut.', tier: 'SPEZIALIST', price: 1.15, rep: 72, rel: 5 },
  UNZUVERLAESSIG: { icon: '🎲', label: 'Unzuverlässig', text: 'Günstig, aber chaotisch – wackelt häufig.', tier: 'DUMPING', price: 0.9, rep: 30, rel: -5 },
};
export const STANCE_LABEL: Record<Stance, { icon: string; label: string; tone: 'red' | 'slate' | 'green' }> = {
  KONKURRENT: { icon: '⚔️', label: 'Konkurrent', tone: 'red' },
  NEUTRAL: { icon: '🤷', label: 'Neutral', tone: 'slate' },
  PARTNER: { icon: '🤝', label: 'Partner', tone: 'green' },
};
export const stanceOf = (rel: number): Stance => (rel <= -25 ? 'KONKURRENT' : rel >= 35 ? 'PARTNER' : 'NEUTRAL');
export const TIER_REL: Record<CompetitorFirm['tier'], number> = { DUMPING: -20, SUB_PARTNER: 25, FAMILIENBETRIEB: 5, SPEZIALIST: 0, KONZERN: -10 };

/** Marktkonforme Sicht auf eine Welt-Firma – damit Ausschreibungen sie als Bieter behandeln können. */
export function worldAsCompetitor(f: WorldFirm): CompetitorFirm {
  const p = PROFILE[f.profile];
  return {
    id: f.id, name: f.name, tier: p.tier, specialty: p.text, employeesCount: f.employees, priceMultiplier: f.priceMultiplier,
    reputation: f.reputation, buyoutPrice: 0, monthlyProfit: 0, contractsCount: Math.max(1, Math.round(f.employees * 1.5)), canActAsSubcontractor: false, subcontractorCutPercent: 0,
  };
}
