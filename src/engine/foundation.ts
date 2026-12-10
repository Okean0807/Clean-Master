// v1.37: Rechtsform, Sprache und Ausbildung des Gründers → echte Startwerte (Vertrauen Privat/Gewerbe, Kasse, Buchhaltung, Ausschreibungen).
import type { FounderSetup } from '../types/game';
import type { GameData } from '../types/state';
import { QUALS, qualOf } from './qualification';

export type LegalForm = 'EU_KU' | 'EU_REGEL' | 'UG' | 'GMBH';
export interface LegalInfo { id: LegalForm; icon: string; label: string; tax: FounderSetup['taxStatus']; startCost: number; monthlyExtra: number; trustBiz: number; tenderBonus: number; summary: string; pros: string[]; cons: string[] }
export const LEGAL: Record<LegalForm, LegalInfo> = {
  EU_KU: { id: 'EU_KU', icon: '🧾', label: 'Einzelunternehmen · Kleinunternehmer (§ 19 UStG)', tax: 'KLEINUNTERNEHMER', startCost: 0, monthlyExtra: 0, trustBiz: -3, tenderBonus: 0,
    summary: 'Einfachster Start ohne Umsatzsteuer – bis 25.000 € Vorjahresumsatz.',
    pros: ['Keine USt. auf Rechnungen (Privatkunden zahlen weniger)', 'Wenig Verwaltung, keine Gründungskosten'], cons: ['Gewerbekunden misstrauen: −3 Vertrauen Gewerbe', 'Keine Vorsteuer auf Einkäufe', 'Haftung mit Privatvermögen'] },
  EU_REGEL: { id: 'EU_REGEL', icon: '📒', label: 'Einzelunternehmen · Regelbesteuerung (19 %)', tax: 'REGELBESTEUERUNG', startCost: 0, monthlyExtra: 0, trustBiz: 0, tenderBonus: 0,
    summary: 'Wie Gewerbekunden es kennen: USt. wird durchgereicht, Vorsteuer wird erstattet.',
    pros: ['Vorsteuer auf Chemie, Geräte, Kraftstoff', 'Gewerbekunden: normales Vertrauen', 'Keine Gründungskosten'], cons: ['Privatrechnungen 19 % teurer', 'Monatliche USt.-Abrechnung', 'Haftung mit Privatvermögen'] },
  UG: { id: 'UG', icon: '🏛', label: 'UG (haftungsbeschränkt)', tax: 'REGELBESTEUERUNG', startCost: 650, monthlyExtra: 45, trustBiz: 2, tenderBonus: 0.01,
    summary: 'Haftungsbeschränkt mit kleinem Kapital – wirkt auf Gewerbekunden seriöser.',
    pros: ['Gewerbe +2 Vertrauen, kleiner Vorteil bei Ausschreibungen', 'Private Haftung begrenzt'], cons: ['Gründungskosten 650 € (Notar, Handelsregister)', 'Jahresabschluss: +45 €/Monat Buchhaltung', 'Immer Regelbesteuerung (19 %)'] },
  GMBH: { id: 'GMBH', icon: '🏢', label: 'GmbH', tax: 'REGELBESTEUERUNG', startCost: 1500, monthlyExtra: 80, trustBiz: 5, tenderBonus: 0.02,
    summary: 'Die Rechtsform, die Konzerne und Behörden erwarten.',
    pros: ['Gewerbe +5 Vertrauen, +2 % Zuschlagschance bei Ausschreibungen', 'Private Haftung begrenzt'], cons: ['Gründungskosten 1.500 €', 'Bilanz & Jahresabschluss: +80 €/Monat', 'Immer Regelbesteuerung (19 %)'] },
};
export const legalOf = (setup: { legalForm?: LegalForm; taxStatus?: FounderSetup['taxStatus'] } | null | undefined): LegalForm => setup?.legalForm ?? (setup?.taxStatus === 'REGELBESTEUERUNG' ? 'EU_REGEL' : 'EU_KU');
/** Steuerstatus der Rechtsform (UG/GmbH immer Regelbesteuerung). */
export const taxOfLegal = (f: LegalForm): FounderSetup['taxStatus'] => LEGAL[f].tax;

export type GermanLevel = FounderSetup['germanLevel'];
export const LANG_FX: Record<GermanLevel, { label: string; hint: string; trustPriv: number; trustBiz: number; social: number }> = {
  NATIVE: { label: 'Muttersprache (Deutsch)', hint: 'Beste Verhandlungen: Vertrauen +2, Kundenumgang +8', trustPriv: 2, trustBiz: 2, social: 8 },
  B2_C1: { label: 'Deutsch B2/C1', hint: 'Sicher im Kundengespräch: Kundenumgang +5', trustPriv: 0, trustBiz: 0, social: 5 },
  A2_B1: { label: 'Deutsch A2/B1', hint: 'Kundenumgang −15, Vertrauen −2', trustPriv: -2, trustBiz: -2, social: -15 },
};

/** Start-Vertrauen aus Ausbildung + Sprache + Rechtsform (Offsets zum Basis-Ruf; Gewerbe/Privat getrennt). */
export function trustOffsets(setup: Pick<FounderSetup, 'germanLevel'> & { qualification?: FounderSetup['qualification']; hasAusbildung?: boolean; legalForm?: LegalForm; taxStatus?: FounderSetup['taxStatus'] }): { priv: number; biz: number } {
  const q = qualOf(setup); const Q = QUALS[q]; const l = LANG_FX[setup.germanLevel ?? 'B2_C1']; const lf = LEGAL[legalOf(setup)];
  return { priv: Q.trustPriv + l.trustPriv, biz: Q.trustBiz + l.trustBiz + lf.trustBiz };
}
/** Zuschlagschance-Bonus (Ausschreibung/Angebot) für Gewerbe-Segmente aus Meisterbrief und Rechtsform. */
export function foundationBidBonus(s: Pick<GameData, 'setup'>, segment: string): number {
  if (!s.setup || segment === 'PRIVAT') return 0;
  return QUALS[qualOf(s.setup)].bidBonus + LEGAL[legalOf(s.setup)].tenderBonus;
}
export const legalMonthly = (s: Pick<GameData, 'setup'>): number => (s.setup ? LEGAL[legalOf(s.setup)].monthlyExtra : 0);
