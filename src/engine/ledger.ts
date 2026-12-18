/**
 * Buchhaltung (v1.5): Journal aller Geldflüsse. Jede Kassenbewegung wird mit Kategorie gebucht (`book`/`pushLedger`);
 * Invariante (Test): Summe des Journals = Kassenänderung seit Spielstart (ohne Startkapital).
 */
import type { ShiftType } from '../types/game';
import type { GameData } from '../types/state';

export type LedgerCat =
  // Einnahmen
  | 'REV_INVOICE' | 'REV_SOFORT' | 'REV_NOTDIENST' | 'REV_ZUSATZ' | 'REV_B2B' | 'VAT_IN' | 'HOLDINGS' | 'ASSET_SALE' | 'FIRM_SALE' | 'BONUS' | 'GEAR_REFUND' | 'FRAUD_REFUND' | 'BRANCH_REV' | 'U1_REFUND'
  // Ausgaben
  | 'WAGES' | 'SOCIAL' | 'IDLE' | 'TRAVEL' | 'CHEMICALS' | 'MACHINES' | 'GEAR' | 'FRAUD' | 'RENT' | 'MODULES' | 'LEASING' | 'FUEL' | 'VEHICLES'
  | 'MARKETING' | 'OVERHEAD' | 'ACCOUNTANT' | 'INSURANCE' | 'OFFICE_STAFF' | 'DRAW' | 'TAX' | 'VAT_PAY' | 'DEBT' | 'INTEREST'
  | 'TRAINING' | 'WORKS' | 'B2B_COST' | 'UNION' | 'EVENTS' | 'KULANZ' | 'CONCESSIONS' | 'ACQUISITIONS' | 'PRIVATE' | 'HR' | 'BRANCH_COST' | 'SICK_PAY' | 'OPENING';

export const LEDGER_CATS: Record<LedgerCat, { label: string; income: boolean; icon: string }> = {
  REV_INVOICE: { label: 'Bezahlte Rechnungen', income: true, icon: '🧾' },
  REV_SOFORT: { label: 'Sofortzahler (bar/kurzes Ziel)', income: true, icon: '💵' },
  REV_NOTDIENST: { label: 'Notdienst-Zuschläge', income: true, icon: '🚨' },
  REV_ZUSATZ: { label: 'Zusatzaufträge', income: true, icon: '➕' },
  BRANCH_REV: { label: 'Filialen: Umsatz', income: true, icon: '🏙' },
  BRANCH_COST: { label: 'Filialen: Kosten', income: false, icon: '🏙' },
  REV_B2B: { label: 'Firmen-Kooperation (Aushilfe/Vermietung)', income: true, icon: '🤝' },
  VAT_IN: { label: 'Umsatzsteuer vereinnahmt', income: true, icon: '🏛' },
  HOLDINGS: { label: 'Beteiligungsgewinne', income: true, icon: '🤝' },
  ASSET_SALE: { label: 'Verkauf (Geräte, Fahrzeuge)', income: true, icon: '♻️' },
  FIRM_SALE: { label: 'Firmenverkauf (Kaufpreis)', income: true, icon: '🏁' },
  BONUS: { label: 'Ziel-Prämien & Starthilfe', income: true, icon: '🎯' },
  WAGES: { label: 'Löhne (Einsatzstunden)', income: false, icon: '👷' },
  SOCIAL: { label: 'Sozialabgaben & Urlaub', income: false, icon: '🩺' },
  IDLE: { label: 'Leerlauf (Garantiestunden)', income: false, icon: '⏳' },
  TRAVEL: { label: 'Wegezeit (Fahrtlohn)', income: false, icon: '🚗' },
  CHEMICALS: { label: 'Chemie-Einkauf', income: false, icon: '🧴' },
  GEAR: { label: 'Inventar-Einkauf', income: false, icon: '🧽' },
  FRAUD_REFUND: { label: 'Versicherungs-Erstattung', income: true, icon: '🛡️' },
  FRAUD: { label: 'Betrug & Schulung', income: false, icon: '🕵️' },
  GEAR_REFUND: { label: 'Inventar-Erstattung', income: true, icon: '↩️' },
  MACHINES: { label: 'Geräte (Kauf/Reparatur/Wartung)', income: false, icon: '🔌' },
  RENT: { label: 'Miete', income: false, icon: '🏠' },
  MODULES: { label: 'Standort-Module', income: false, icon: '🧰' },
  LEASING: { label: 'Leasing', income: false, icon: '📄' },
  FUEL: { label: 'Kraftstoff', income: false, icon: '⛽' },
  VEHICLES: { label: 'Fahrzeuge (Kauf/Wartung)', income: false, icon: '🚐' },
  MARKETING: { label: 'Werbung (Büro-PC)', income: false, icon: '📣' },
  ACCOUNTANT: { label: 'Steuerberater', income: false, icon: '🧮' },
  OVERHEAD: { label: 'Verwaltung & Nebenkosten', income: false, icon: '🗂' },
  INSURANCE: { label: 'Versicherung & BG', income: false, icon: '🛡' },
  OFFICE_STAFF: { label: 'Büropersonal', income: false, icon: '🖥' },
  DRAW: { label: 'Privatentnahme', income: false, icon: '🏡' },
  TAX: { label: 'Steuern (ESt/GewSt)', income: false, icon: '💶' },
  VAT_PAY: { label: 'Umsatzsteuer-Zahllast', income: false, icon: '🏛' },
  DEBT: { label: 'Kredittilgung', income: false, icon: '🏦' },
  INTEREST: { label: 'Kreditzinsen', income: false, icon: '📉' },
  HR: { label: 'Personalverwaltung (Verträge)', income: false, icon: '📝' },
  TRAINING: { label: 'Weiterbildung (Kurse)', income: false, icon: '🎓' },
  B2B_COST: { label: 'Firmen-Kooperation (Einkauf/Aushilfe)', income: false, icon: '🤝' },
  UNION: { label: 'Gewerkschaft & Tarif (Zuschläge)', income: false, icon: '✊' },
  WORKS: { label: 'Betriebsrat (Wahl, Freistellung, Vereinbarungen)', income: false, icon: '🗳' },
  EVENTS: { label: 'Bußgelder & Ereignisse', income: false, icon: '⚖️' },
  KULANZ: { label: 'Kulanz & Nacharbeit (Kunden)', income: false, icon: '🤝' },
  CONCESSIONS: { label: 'Zugeständnisse an Kunden', income: false, icon: '🎁' },
  ACQUISITIONS: { label: 'Firmenübernahmen', income: false, icon: '🏢' },
  PRIVATE: { label: 'Privater Notfall', income: false, icon: '🚑' },
  SICK_PAY: { label: 'Entgeltfortzahlung (Krankheit/Unfall)', income: false, icon: '🩺' },
  U1_REFUND: { label: 'U1-Erstattung (Krankenkasse)', income: true, icon: '🏥' },
  OPENING: { label: 'Eröffnungsbilanz (Gründung)', income: true, icon: '🏁' },
};

export interface LedgerEntry { tick: number; day: number; shift: ShiftType; m: number; cat: LedgerCat; label: string; amount: number }

export const LEDGER_MAX = 1500;
const SHIFT_IDX: Record<ShiftType, number> = { FRUEH: 0, TAG: 1, SPAET: 2 };
export const tickOf = (day: number, shift: ShiftType) => day * 3 + SHIFT_IDX[shift];
/** Monatsindex: Tag 30 (Abschluss) gehört noch zum alten Monat. */
export const monthIndex = (day: number) => Math.floor(Math.max(0, day - 1) / 30);

export function pushLedger(ledger: LedgerEntry[] | undefined, day: number, shift: ShiftType, cat: LedgerCat, amount: number, label?: string): LedgerEntry[] {
  const list = ledger ?? [];
  const a = Math.round(amount * 100) / 100;
  if (a === 0) return list;
  const lb = label ?? LEDGER_CATS[cat].label;
  const tick = tickOf(day, shift);
  const last = list[list.length - 1];
  const out = last && last.tick === tick && last.cat === cat && last.label === lb ? [...list.slice(0, -1), { ...last, amount: Math.round((last.amount + a) * 100) / 100 }] : [...list, { tick, day, shift, m: monthIndex(day), cat, label: lb, amount: a }];
  return out.length > LEDGER_MAX ? out.slice(out.length - LEDGER_MAX) : out;
}
/** Bucht in einen veränderbaren Zustand (Engine). amount: + Einnahme, − Ausgabe. */
export function book(s: Pick<GameData, 'day' | 'shift' | 'ledger'> & Partial<Pick<GameData, 'monthOne'>>, cat: LedgerCat, amount: number, label?: string) {
  s.ledger = pushLedger(s.ledger, s.day, s.shift, cat, amount, label);
  if (ONE_TIME_CATS.has(cat) && amount !== 0) { const m = (s.monthOne ??= {}); m[cat] = Math.round(((m[cat] ?? 0) + amount) * 100) / 100; } // v1.30: Einmalbuchungen für den Monatsbericht
}

/** v1.30: Einmalige Buchungen, die sofort Kasse bewegen und im Monatsbericht als Sammelposten (Ergebnis) erscheinen. */
export const ONE_TIME_CATS: ReadonlySet<LedgerCat> = new Set<LedgerCat>(['HR', 'TRAINING', 'B2B_COST', 'WORKS', 'UNION', 'EVENTS', 'KULANZ', 'FRAUD', 'FRAUD_REFUND', 'CONCESSIONS', 'BONUS', 'BRANCH_REV', 'BRANCH_COST', 'SICK_PAY', 'U1_REFUND']);
export const ONE_TIME_ORDER: LedgerCat[] = ['SICK_PAY', 'U1_REFUND', 'BRANCH_REV', 'BRANCH_COST', 'HR', 'TRAINING', 'B2B_COST', 'WORKS', 'UNION', 'EVENTS', 'KULANZ', 'CONCESSIONS', 'FRAUD', 'FRAUD_REFUND'];
export const ONE_TIME_LABEL: Partial<Record<LedgerCat, string>> = { HR: 'Personal (Gebühren, Prämien, Verträge)', TRAINING: 'Weiterbildung (Kurse)', B2B_COST: 'Firmen-Kooperation (Aushilfe, Boni)', WORKS: 'Betriebsrat (Wahl, Vereinbarungen)', UNION: 'Gewerkschaft & Tarif (Zuschläge)', EVENTS: 'Bußgelder & Ereignisse', KULANZ: 'Kulanz & Nacharbeit (Beschwerden, Kundenrettung)', CONCESSIONS: 'Zugeständnisse an Kunden', FRAUD: 'Betrug & Schulung', FRAUD_REFUND: 'Betrugsversicherung (Erstattung)', SICK_PAY: 'Entgeltfortzahlung (Krankheit/Unfall)', U1_REFUND: 'U1-Erstattung (Krankenkasse)', BRANCH_REV: 'Filialen: Umsatz (Ganz Deutschland)', BRANCH_COST: 'Filialen: Miete, Leitung, Personal' };
/** v1.30: Bereichsbudget-Zähler (Objektleiter); im freien Spiel wirkungslos. */
export function areaNote(s: { boss?: unknown; areaSpent?: number }, cost: number) { if (s.boss) s.areaSpent = Math.max(0, (s.areaSpent ?? 0) + cost); }
/** v1.30: Sachaufwand der GuV (Chemie, Inventar, Reparaturen) + Bereichsbudget. */
export function supplyNote(s: { boss?: unknown; areaSpent?: number; monthSupplies: number }, cost: number) { s.monthSupplies = Math.max(0, s.monthSupplies + cost); areaNote(s, cost); }
/** v1.30: Investition (Kauf +, Verkaufserlös −) – nicht Teil des Monatsergebnisses. */
export function capexNote(s: { monthCapex?: number }, amount: number) { s.monthCapex = Math.round(((s.monthCapex ?? 0) + amount) * 100) / 100; }

export type LedgerPeriod = 'SHIFT' | 'DAY' | 'WEEK' | 'MONTH' | 'LAST_MONTH' | 'ALL';
export const PERIOD_LABEL: Record<LedgerPeriod, string> = { SHIFT: 'Letzte Schicht', DAY: 'Tag', WEEK: 'Woche', MONTH: 'Laufender Monat', LAST_MONTH: 'Letzter Monatsabschluss', ALL: 'Alles' };

export function filterLedger(s: Pick<GameData, 'day' | 'shift' | 'ledger'>, p: LedgerPeriod): LedgerEntry[] {
  const cur = tickOf(s.day, s.shift);
  const l = s.ledger ?? [];
  if (p === 'ALL') return l;
  if (p === 'SHIFT') return l.filter((e) => e.tick >= cur - 1);
  if (p === 'DAY') return l.filter((e) => e.tick >= cur - 3);
  if (p === 'WEEK') return l.filter((e) => e.tick >= cur - 21);
  const mi = monthIndex(s.day);
  return l.filter((e) => e.m === (p === 'MONTH' ? mi : mi - 1));
}

export interface LedgerSummary { income: number; expense: number; net: number; byCat: { cat: LedgerCat; amount: number }[] }
export function summarizeLedger(entries: LedgerEntry[]): LedgerSummary {
  const m = new Map<LedgerCat, number>();
  for (const e of entries) m.set(e.cat, (m.get(e.cat) ?? 0) + e.amount);
  const byCat = [...m.entries()].map(([cat, amount]) => ({ cat, amount: Math.round(amount * 100) / 100 }));
  const income = byCat.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0);
  const expense = byCat.filter((x) => x.amount < 0).reduce((a, x) => a + x.amount, 0);
  return { income, expense, net: income + expense, byCat: byCat.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)) };
}
