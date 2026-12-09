/**
 * v1.11: Kleinunternehmer (§ 19 UStG) und Regelbesteuerung. Blatt-Modul (keine Engine-Imports).
 * Grenzen (seit 2025): Vorjahr ≤ 25.000 € und laufendes Jahr ≤ 100.000 € (netto). Ein Spieljahr = 360 Tage.
 * Überschreitet der Umsatz die 100.000 € im laufenden Jahr, gilt sofort Regelbesteuerung; liegt der Umsatz des Vorjahres über 25.000 €,
 * wechselt der Betrieb zum Jahreswechsel. Rückwechsel nur mit Vorjahr ≤ 25.000 € (und frühestens 1 Jahr nach dem letzten Wechsel).
 */
import type { GameData } from '../types/state';

export const TAX = { yearDays: 360, limitPrev: 25000, limitCur: 100000, warnAt: 0.8, vat: 0.19, minHoldDays: 360 } as const;
export interface TaxState { yearIndex: number; revenueYear: number; lastYear: number | null; switchedDay: number | null; forcedNote: string | null; warnLevel: 0 | 1 | 2 }
export const initialTax = (): TaxState => ({ yearIndex: 0, revenueYear: 0, lastYear: null, switchedDay: null, forcedNote: null, warnLevel: 0 });
export const taxOf = (s: Pick<GameData, 'tax'>): TaxState => s.tax ?? initialTax();
export const isKU = (s: Pick<GameData, 'setup'>) => s.setup?.taxStatus === 'KLEINUNTERNEHMER';
export const yearOf = (day: number) => Math.floor(day / TAX.yearDays);

export type LimitLevel = 'OK' | 'WARN' | 'UEBER';
export interface LimitStatus { ku: boolean; used: number; pctCur: number; remainingCur: number; lastYear: number | null; level: LimitLevel; daysToYearEnd: number; text: string; projected: number }
export function limitStatus(s: Pick<GameData, 'tax' | 'day' | 'setup'>): LimitStatus {
  const t = taxOf(s); const used = Math.round(t.revenueYear); const dayInYear = s.day - t.yearIndex * TAX.yearDays + 1;
  const pctCur = used / TAX.limitCur; const projected = Math.round(used / Math.max(30, dayInYear) * TAX.yearDays);
  const ku = isKU(s); const level: LimitLevel = !ku ? 'OK' : pctCur >= 1 ? 'UEBER' : pctCur >= TAX.warnAt || projected >= TAX.limitCur ? 'WARN' : 'OK';
  const text = !ku ? 'Regelbesteuerung: USt wird ausgewiesen, Vorsteuer wird erstattet.'
    : pctCur >= 1 ? 'Grenze überschritten – Regelbesteuerung gilt.'
    : level === 'WARN' ? `Achtung: ${Math.round(pctCur * 100)} % der 100.000-€-Grenze erreicht${projected >= TAX.limitCur ? ` (Hochrechnung ${projected.toLocaleString('de-DE')} €)` : ''}.`
    : `${Math.round(pctCur * 100)} % der Jahresgrenze genutzt.`;
  return { ku, used, pctCur, remainingCur: Math.max(0, TAX.limitCur - used), lastYear: t.lastYear, level, daysToYearEnd: (t.yearIndex + 1) * TAX.yearDays - s.day, text, projected };
}

/** Beim Zahlungseingang: Jahresumsatz (netto) mitzählen. */
export function addTaxRevenue(s: GameData, net: number) { s.tax = taxOf(s); s.tax.revenueYear += net; }

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
/** Täglich: Jahreswechsel, Grenzprüfung, Warnungen. */
export function taxTick(s: GameData, log: Log) {
  const t = s.tax = taxOf(s);
  if (yearOf(s.day) > t.yearIndex) { // Jahreswechsel
    t.lastYear = Math.round(t.revenueYear); t.revenueYear = 0; t.yearIndex = yearOf(s.day); t.warnLevel = 0;
    if (isKU(s) && t.lastYear > TAX.limitPrev) forceRegel(s, `Vorjahresumsatz ${t.lastYear.toLocaleString('de-DE')} € > ${TAX.limitPrev.toLocaleString('de-DE')} €`, log);
    else if (isKU(s)) log('INFO', `🧾 Neues Steuerjahr: Vorjahresumsatz ${t.lastYear.toLocaleString('de-DE')} € – du bleibst Kleinunternehmer.`);
  }
  if (!isKU(s)) return;
  const L = limitStatus(s);
  if (L.pctCur >= 1) forceRegel(s, `Jahresumsatz ${L.used.toLocaleString('de-DE')} € > ${TAX.limitCur.toLocaleString('de-DE')} €`, log);
  else if (L.pctCur >= 0.95 && t.warnLevel < 2) { t.warnLevel = 2; log('DANGER', `🧾 Kleinunternehmer-Grenze fast erreicht (${Math.round(L.pctCur * 100)} %) – danach gilt sofort Regelbesteuerung.`); }
  else if (L.pctCur >= TAX.warnAt && t.warnLevel < 1) { t.warnLevel = 1; log('WARNING', `🧾 ${Math.round(L.pctCur * 100)} % der Kleinunternehmer-Grenze (100.000 €) – plane den Wechsel zur Regelbesteuerung.`); }
}
function forceRegel(s: GameData, why: string, log: Log) {
  if (!s.setup) return; s.setup.taxStatus = 'REGELBESTEUERUNG'; const t = taxOf(s); t.switchedDay = s.day; t.forcedNote = `Wechsel zur Regelbesteuerung (${why}).`;
  log('WARNING', `🧾 ${t.forcedNote} Ab jetzt: USt auf Rechnungen, dafür Vorsteuerabzug.`);
}

export function canReturnToKU(s: GameData): { ok: boolean; reason: string } {
  const t = taxOf(s);
  if (isKU(s)) return { ok: false, reason: 'Du bist bereits Kleinunternehmer.' };
  if ((t.lastYear ?? 0) > TAX.limitPrev) return { ok: false, reason: `Vorjahresumsatz über ${TAX.limitPrev.toLocaleString('de-DE')} €.` };
  if (t.revenueYear > TAX.limitPrev) return { ok: false, reason: 'Der Umsatz des laufenden Jahres liegt bereits über 25.000 €.' };
  if (t.switchedDay !== null && s.day - t.switchedDay < TAX.minHoldDays) return { ok: false, reason: `Frühestens ${TAX.minHoldDays} Tage nach dem letzten Wechsel (noch ${TAX.minHoldDays - (s.day - t.switchedDay)} T).` };
  return { ok: true, reason: '' };
}
/** Statuswechsel durch den Spieler. Mutiert `s` (Aufruf auf Klon). */
export function switchTax(s: GameData, to: 'KLEINUNTERNEHMER' | 'REGELBESTEUERUNG'): { ok: boolean; message: string } {
  if (!s.setup) return { ok: false, message: 'Kein Spiel aktiv.' };
  if (s.setup.taxStatus === to) return { ok: false, message: 'Dieser Status gilt bereits.' };
  if (to === 'KLEINUNTERNEHMER') { const c = canReturnToKU(s); if (!c.ok) return { ok: false, message: c.reason }; }
  s.setup.taxStatus = to; const t = taxOf(s); s.tax = t; t.switchedDay = s.day; t.forcedNote = null; t.warnLevel = 0;
  return { ok: true, message: to === 'REGELBESTEUERUNG' ? 'Jetzt Regelbesteuerung: neue Rechnungen weisen 19 % USt aus, Vorsteuer wird erstattet. Bereits gestellte Rechnungen bleiben unverändert.' : 'Jetzt Kleinunternehmer: keine USt auf neuen Rechnungen, aber kein Vorsteuerabzug.' };
}
/** Vorsteuer aus Einkäufen (Preise gelten als Brutto): nur bei Regelbesteuerung. */
export const inputVatOf = (s: Pick<GameData, 'setup'>, grossPurchases: number) => (isKU(s) ? 0 : Math.round(Math.max(0, grossPurchases) * TAX.vat / (1 + TAX.vat) * 100) / 100);

/** Kundenwirkung auf die Zuschlagschance: Privatkunden mögen Preise ohne USt, B2B bevorzugt ausgewiesene USt. */
export function taxFit(s: Pick<GameData, 'setup'>, segment: string): number {
  const ku = isKU(s);
  if (segment === 'PRIVAT') return ku ? 0.03 : -0.03;
  if (segment === 'KLEINGEWERBE') return 0;
  return ku ? -0.03 : 0.01;
}

/** Alte Spielstände: Steuerjahr und Umsatz aus der Monatshistorie ableiten; Status ggf. korrigieren (Grenzen eingehalten). */
export function legacyTax(d: Pick<GameData, 'day' | 'history' | 'setup'>): TaxState {
  const t = initialTax(); t.yearIndex = yearOf(d.day ?? 0); const hist = Array.isArray(d.history) ? d.history : [];
  const sum = (y: number) => hist.filter((h) => yearOf(h.day) === y).reduce((a, h) => a + h.revenue, 0);
  t.revenueYear = sum(t.yearIndex); if (t.yearIndex > 0) t.lastYear = sum(t.yearIndex - 1);
  if (d.setup && d.setup.taxStatus === 'KLEINUNTERNEHMER' && (t.revenueYear > TAX.limitCur || (t.lastYear ?? 0) > TAX.limitPrev)) {
    d.setup.taxStatus = 'REGELBESTEUERUNG'; t.switchedDay = d.day; t.forcedNote = 'Wechsel zur Regelbesteuerung (Umsatzgrenze überschritten, beim Laden angepasst).';
  }
  return t;
}
