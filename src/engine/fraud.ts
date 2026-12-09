/**
 * v1.17 Betrugsversuche gegen die Firma (Phishing-Rechnung, falsche Behörde, Lieferantenwechsel mit neuer IBAN,
 * erfundene Schadensforderung). Jeder Fall kann Betrug ODER echt sein – Hinweise sind nur Indizien.
 * Reine Engine, eigener Zufallsstrom (Spiel-RNG/Balancing unberührt), jeder Geldfluss über das Journal.
 */
import type { GameData } from '../types/state';
import { mulberry32, clamp } from './rng';
import { book } from './ledger';

export type FraudKind = 'PHISHING' | 'AUTHORITY' | 'SUPPLIER' | 'DAMAGE';
export type FraudChoice = 'PAY' | 'CHECK' | 'REPORT' | 'IGNORE';
export interface FraudCase {
  id: string; kind: FraudKind; day: number; expiresDay: number; title: string; text: string; amount: number;
  clues: string[]; /** verborgen bis zum Abschluss */ fraud: boolean; status: 'OPEN' | 'DONE';
  checked?: boolean; verdict?: 'BETRUG' | 'ECHT'; choice?: FraudChoice; result?: string;
}
export interface FraudState { cases: FraudCase[]; victims: number; saved: number; lost: number; trained: boolean; lastCase: number; reported: number }

export const FRAUD = { fromDay: 12, chance: 0.045, cooldown: 6, maxOpen: 2, days: 5, checkFee: 15, trainCost: 90, accuracy: 0.85, accuracyPro: 0.96, lateFee: 0.15, wrongReportFee: 0.1 };
export const initialFraud = (): FraudState => ({ cases: [], victims: 0, saved: 0, lost: 0, trained: false, lastCase: -99, reported: 0 });
export const fraudOf = (s: Pick<GameData, 'fraud'>): FraudState => s.fraud ?? initialFraud();
export const openFraud = (s: Pick<GameData, 'fraud'>): FraudCase[] => (s.fraud?.cases ?? []).filter((c) => c.status === 'OPEN');
export const KIND_INFO: Record<FraudKind, { icon: string; label: string }> = {
  PHISHING: { icon: '📧', label: 'Rechnung per E-Mail' }, AUTHORITY: { icon: '🏛', label: 'Zahlungsaufforderung „Behörde“' },
  SUPPLIER: { icon: '🚚', label: 'Lieferant: neue Bankverbindung' }, DAMAGE: { icon: '🧾', label: 'Schadensforderung eines Kunden' },
};
const CLUES: Record<FraudKind, string[]> = {
  PHISHING: ['Absender-Adresse weicht leicht vom bekannten Lieferanten ab', 'Rechnungsnummer passt zu keiner Bestellung', 'Zahlung „sofort“ per Überweisung verlangt', 'Anrede unpersönlich'],
  AUTHORITY: ['Zahlung auf ein Privatkonto', 'Drohung mit Pfändung binnen 24 Stunden', 'Kein Aktenzeichen, keine Rechtsbehelfsbelehrung', 'Behörden-Logo unscharf'],
  SUPPLIER: ['Bankverbindung hat sich per E-Mail „geändert“', 'Bitte um Vorkasse statt Rechnung', 'Telefonnummer des Lieferanten unbekannt', 'Druck: Preis nur heute'],
  DAMAGE: ['Keine Fotos vom angeblichen Schaden', 'Schaden wird erst Wochen nach dem Einsatz gemeldet', 'Forderung rund um einen glatten Betrag', 'Kunde verweigert die Besichtigung'],
};
const TITLES: Record<FraudKind, [string, string]> = {
  PHISHING: ['Offene Rechnung: Reinigungsbedarf', 'Rechnung eines Lieferanten liegt vor. Wirklich bestellt?'],
  AUTHORITY: ['Zahlungsaufforderung vom „Ordnungsamt“', 'Eine Behörde fordert ein Bußgeld ein.'],
  SUPPLIER: ['Lieferant meldet neue Bankverbindung', 'Dein Lieferant bittet, künftig auf ein anderes Konto zu zahlen.'],
  DAMAGE: ['Kunde fordert Schadenersatz', 'Ein Kunde behauptet, deine Crew habe etwas beschädigt.'],
};
const KINDS: FraudKind[] = ['PHISHING', 'AUTHORITY', 'SUPPLIER', 'DAMAGE'];
const hash = (a: string): number => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a.charCodeAt(i), 16777619); return h >>> 0; };

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void;
const hasBookkeeper = (s: Pick<GameData, 'officeStaff'>) => (s.officeStaff ?? []).some((o) => o.role === 'BUCHHALTUNG');
/** Trefferquote einer Prüfung: Buchhaltungskraft oder Schulung verbessern sie. */
export const checkAccuracy = (s: Pick<GameData, 'fraud' | 'officeStaff'>): number => (hasBookkeeper(s) || fraudOf(s).trained ? FRAUD.accuracyPro : FRAUD.accuracy);
export const checkFee = (s: Pick<GameData, 'fraud' | 'officeStaff'>): number => (hasBookkeeper(s) || fraudOf(s).trained ? 0 : FRAUD.checkFee);

/** Ehrliche Folgen je Antwort (für UI-Hinweise und Tests). */
export function fraudOptions(s: GameData, c: FraudCase): { id: FraudChoice; label: string; hint: string }[] {
  const a = Math.round(c.amount); const fee = checkFee(s);
  return [
    { id: 'PAY', label: `Bezahlen (${a} €)`, hint: 'Sicher, wenn echt – bei Betrug ist das Geld weg und du landest auf Betrüger-Listen.' },
    { id: 'CHECK', label: c.checked ? 'Geprüft' : `Prüfen (${fee ? `${fee} €` : 'kostenlos'})`, hint: `Rückruf bei bekannter Nummer, Bestellung abgleichen. Trefferquote ${Math.round(checkAccuracy(s) * 100)} %.` },
    { id: 'REPORT', label: 'Anzeigen / zurückweisen', hint: 'Bei Betrug: Ruf +0,5, nichts verloren. Bei echter Forderung: +10 % Mahnkosten, Ruf −1.' },
    { id: 'IGNORE', label: 'Nicht reagieren', hint: 'Bei Betrug ohne Folgen. Bei echter Forderung: +15 % Mahngebühr, Ruf −1.' },
  ];
}

function expense(s: GameData, amount: number, fraud: boolean, label: string) { s.cash -= amount; book(s, fraud ? 'FRAUD' : 'EVENTS', -amount, label); }

/** Beantwortet einen Fall. `forced` = Frist abgelaufen (wie IGNORE). */
export function answerFraud(s: GameData, id: string, choice: FraudChoice, log: Log = () => undefined): { ok: boolean; message: string } {
  const f = (s.fraud ??= initialFraud()); const c = f.cases.find((x) => x.id === id);
  if (!c || c.status !== 'OPEN') return { ok: false, message: 'Fall nicht (mehr) offen.' };
  const a = Math.round(c.amount); const name = KIND_INFO[c.kind].label;
  if (choice === 'CHECK') {
    if (c.checked) return { ok: false, message: 'Schon geprüft.' };
    const fee = checkFee(s); if (s.cash < fee) return { ok: false, message: `Kasse reicht nicht (${fee} €).` };
    if (fee) expense(s, fee, false, `Prüfung: ${name}`);
    const right = (hash(c.id) % 1000) / 1000 < checkAccuracy(s); c.checked = true;
    c.verdict = right ? (c.fraud ? 'BETRUG' : 'ECHT') : (c.fraud ? 'ECHT' : 'BETRUG');
    return { ok: true, message: `Prüfergebnis: ${c.verdict === 'BETRUG' ? 'sieht nach Betrug aus' : 'scheint echt zu sein'} (Trefferquote ${Math.round(checkAccuracy(s) * 100)} %).` };
  }
  let msg = '';
  const done = (text: string) => { c.status = 'DONE'; c.choice = choice; c.result = text; msg = text; };
  if (choice === 'PAY') {
    if (s.cash < a) return { ok: false, message: `Kasse reicht nicht (${a} €).` };
    if (c.fraud) { expense(s, a, true, `Betrug: ${name}`); f.lost += a; f.victims += 1; done(`Reingefallen: ${a} € an Betrüger überwiesen. Rückholung unwahrscheinlich.`); log('WARNING', `🕵️ ${msg}`); }
    else { expense(s, a, false, `Zahlung: ${name} (echt)`); done(`Echte Forderung beglichen (${a} €).`); }
  } else if (choice === 'REPORT') {
    if (c.fraud) { s.reputation = clamp(s.reputation + 0.5, 0, 100); f.saved += a; f.reported += 1; done(`Betrug abgewehrt und angezeigt – ${a} € gespart, Ruf +0,5.`); log('SUCCESS', `🕵️ ${msg}`); }
    else { const fee = Math.round(a * FRAUD.wrongReportFee); expense(s, a + fee, false, `Zahlung nach Zurückweisung: ${name}`); s.reputation = clamp(s.reputation - 1, 0, 100); done(`Die Forderung war echt: ${a} € + ${fee} € Mahnkosten, Ruf −1.`); log('WARNING', `🕵️ ${msg}`); }
  } else {
    if (c.fraud) { f.saved += a; done(`Nicht reagiert – es war Betrug, nichts verloren.`); log('INFO', `🕵️ ${msg}`); }
    else { const fee = Math.round(a * FRAUD.lateFee); expense(s, a + fee, false, `Zahlung mit Mahngebühr: ${name}`); s.reputation = clamp(s.reputation - 1, 0, 100); done(`Die Forderung war echt: ${a} € + ${fee} € Mahngebühr, Ruf −1.`); log('WARNING', `🕵️ ${msg}`); }
  }
  return { ok: true, message: msg };
}

export function trainFraud(s: GameData): { ok: boolean; message: string } {
  const f = (s.fraud ??= initialFraud()); if (f.trained) return { ok: false, message: 'Schulung schon absolviert.' };
  if (s.cash < FRAUD.trainCost) return { ok: false, message: `Kasse reicht nicht (${FRAUD.trainCost} €).` };
  s.cash -= FRAUD.trainCost; book(s, 'FRAUD', -FRAUD.trainCost, 'Schulung: Betrugserkennung'); f.trained = true;
  return { ok: true, message: `Betrugs-Schulung abgeschlossen: Prüfungen kostenlos, Trefferquote ${Math.round(FRAUD.accuracyPro * 100)} %, 20 % weniger Versuche.` };
}

/** Täglich (nach Tageswechsel): Fristablauf + neue Fälle. Eigener Zufallsstrom, nicht im Objektleiter-Modus. */
export function fraudTick(s: GameData, stage: number, log: Log): void {
  const f = (s.fraud ??= initialFraud());
  for (const c of f.cases) if (c.status === 'OPEN' && s.day >= c.expiresDay) answerFraud(s, c.id, 'IGNORE', log);
  f.cases = f.cases.filter((c) => c.status === 'OPEN' || s.day - c.day <= 60).slice(-14);
  if (stage < 2 || s.boss || s.day < FRAUD.fromDay || openFraud(s).length >= FRAUD.maxOpen || s.day - f.lastCase < FRAUD.cooldown) return;
  const r = mulberry32(hash(`fraud${s.day}`)); for (let i = 0; i < 4; i++) r(); // Aufwärmen: erste Ziehungen sind sonst korreliert
  const p = FRAUD.chance * (1 + Math.min(1, f.victims * 0.15)) * (f.trained ? 0.8 : 1);
  if (r() >= p) return;
  const kind = KINDS[Math.floor(r() * KINDS.length)]; const fraud = r() < 0.68;
  const pool = [...CLUES[kind]]; const want = fraud ? (r() < 0.15 ? 1 : 2 + (r() < 0.4 ? 1 : 0)) : (r() < 0.3 ? 1 : 0); const clues: string[] = [];
  for (let i = 0; i < want && pool.length; i++) clues.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  const amount = Math.round((kind === 'AUTHORITY' ? 120 + r() * 230 : kind === 'DAMAGE' ? 150 + r() * 450 : 180 + r() * 720) / 10) * 10;
  f.cases.push({ id: `fr_${s.day}_${kind}`, kind, day: s.day, expiresDay: s.day + FRAUD.days, title: TITLES[kind][0], text: TITLES[kind][1], amount, clues, fraud, status: 'OPEN' });
  f.lastCase = s.day; log('WARNING', `🕵️ ${TITLES[kind][0]} (${amount} €) – Buchhaltung öffnen und entscheiden.`);
}
