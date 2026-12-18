/** v1.57 Marketing & Marke: Kampagnen-Katalog (rein Daten). Wirkung/Logik in `engine/marketing.ts`. */
export type MktId = 'FLYER' | 'SEO' | 'FOLIE' | 'B2B' | 'EMPF' | 'SIEGEL';
export type MktKind = 'ONCE' | 'MONTHLY' | 'PER_VEHICLE';
export type MktTarget = 'DISTRICT' | 'SPEC' | 'VEHICLE' | 'NONE';
export interface MktDef {
  id: MktId; icon: string; label: string; teaser: string; /** Firmenstufe (1–3), ab der die Kampagne frei wird */ stage: 1 | 2 | 3; kind: MktKind; target: MktTarget;
  /** Kosten je Start (ONCE/PER_VEHICLE) bzw. je Monat (MONTHLY) */ cost: number; /** Laufzeit in Tagen (0 = bis Kündigung/dauerhaft) */ days: number;
  /** erwartete Anfragen je Woche während der Laufzeit */ leadsPerWeek: number; /** Zuschlag-Chance-Bonus der Anfragen (Anteil, z. B. 0,06) */ bid: number; brand: number; need?: string;
}
export const MKT: Record<MktId, MktDef> = {
  FLYER: { id: 'FLYER', icon: '📄', label: 'Flyer & Postwurf', teaser: 'Günstig, 14 Tage, ein Stadtteil – vor allem Privatkunden.', stage: 1, kind: 'ONCE', target: 'DISTRICT', cost: 90, days: 14, leadsPerWeek: 1.4, bid: 0, brand: 1.2 },
  SEO: { id: 'SEO', icon: '🔎', label: 'Lokales SEO & Google-Profil', teaser: 'Monatsabo: stetige warme Anfragen und etwas bessere Zuschlag-Chance.', stage: 2, kind: 'MONTHLY', target: 'NONE', cost: 120, days: 0, leadsPerWeek: 1.1, bid: 0.04, brand: 0.6 },
  FOLIE: { id: 'FOLIE', icon: '🚐', label: 'Fahrzeugbeklebung', teaser: 'Einmalig je Fahrzeug – dauerhaft mehr Markenbekanntheit.', stage: 2, kind: 'PER_VEHICLE', target: 'VEHICLE', cost: 380, days: 0, leadsPerWeek: 0, bid: 0, brand: 4 },
  B2B: { id: 'B2B', icon: '🏢', label: 'Hausverwaltungs-/B2B-Akquise', teaser: 'Gezielt für ein Profil: mehr passende Dauer­aufträge und Ausschreibungen.', stage: 3, kind: 'ONCE', target: 'SPEC', cost: 450, days: 28, leadsPerWeek: 0.9, bid: 0.03, brand: 1.5 },
  EMPF: { id: 'EMPF', icon: '🤝', label: 'Empfehlungsprogramm', teaser: 'Zufriedene Kunden (≥ 80 %) werben: warme Anfragen mit hoher Zuschlag-Chance.', stage: 2, kind: 'MONTHLY', target: 'NONE', cost: 60, days: 0, leadsPerWeek: 0.7, bid: 0.1, brand: 0.8, need: 'Mindestens ein Kunde mit Zufriedenheit ≥ 80 %.' },
  SIEGEL: { id: 'SIEGEL', icon: '🌿', label: 'Öko-/Qualitäts-Siegel & PR', teaser: 'Einmalig: Ruf-Bonus und Punkte in öffentlichen Ausschreibungen.', stage: 3, kind: 'ONCE', target: 'NONE', cost: 900, days: 0, leadsPerWeek: 0, bid: 0.05, brand: 8, need: 'Öko-Chemie im Lager oder Ausbildungsbetrieb.' },
};
export const MKT_ORDER: MktId[] = ['FLYER', 'SEO', 'EMPF', 'FOLIE', 'B2B', 'SIEGEL'];
export const MKT_MAX_ACTIVE = 5;
/** Bekanntheits-Stufen (Anzeige). */
export const BRAND_LEVELS: { min: number; label: string }[] = [{ min: 0, label: 'Unbekannt' }, { min: 15, label: 'Im Viertel bekannt' }, { min: 35, label: 'Stadtbekannt' }, { min: 60, label: 'Starke Marke' }, { min: 85, label: 'Marktführer-Image' }];
export const brandLabel = (b: number): string => [...BRAND_LEVELS].reverse().find((l) => b >= l.min)!.label;
