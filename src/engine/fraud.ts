/**
 * Betrugsversuche gegen die Firma (v1.17) + Mitarbeiter-/Kundenbetrug und Betrugsversicherung (v1.19).
 * Arten: PHISHING, AUTHORITY, SUPPLIER, DAMAGE (Zahlungsforderungen an dich), TIMESHEET (Mehrstunden-Meldung eines
 * Mitarbeiters), DEADBEAT (Kunde bittet um Stundung einer offenen Rechnung).
 * Jeder Fall kann Betrug ODER echt sein – Hinweise sind nur Indizien. Reine Engine, eigener Zufallsstrom
 * (Spiel-RNG/Balancing unberührt), jeder Geldfluss über das Journal.
 */
import { addTaxRevenue } from './tax';
import type { GameData } from '../types/state';
import { mulberry32, clamp } from './rng';
import { book } from './ledger';
import { spendArea, BOSS_LOCK } from './spend';

export type FraudKind = 'PHISHING' | 'AUTHORITY' | 'SUPPLIER' | 'DAMAGE' | 'TIMESHEET' | 'DEADBEAT';
export type FraudChoice = 'PAY' | 'CHECK' | 'REPORT' | 'IGNORE';
export interface FraudCase {
  id: string; kind: FraudKind; day: number; expiresDay: number; title: string; text: string; amount: number;
  clues: string[]; /** verborgen bis zum Abschluss */ fraud: boolean; status: 'OPEN' | 'DONE';
  checked?: boolean; verdict?: 'BETRUG' | 'ECHT'; choice?: FraudChoice; result?: string;
  /** v1.19: betroffener Mitarbeiter (TIMESHEET) bzw. offene Rechnung (DEADBEAT) */ employeeId?: string; invoiceId?: string; clientName?: string; hours?: number;
  /** v1.19: Erstattung durch die Betrugsversicherung (€) */ refund?: number;
  /** v1.30: Tag, an dem der Fall entschieden (Kenntnis) wurde */ resolvedDay?: number;
}
export interface FraudState {
  cases: FraudCase[]; victims: number; saved: number; lost: number; trained: boolean; lastCase: number; reported: number;
  /** v1.19 Betrugsversicherung */ insured?: boolean; nextPremium?: number; refunded?: number; premiums?: number;
}

export const FRAUD = {
  fromDay: 12, chance: 0.045, cooldown: 6, maxOpen: 2, days: 5, checkFee: 15, trainCost: 90, accuracy: 0.85, accuracyPro: 0.96, lateFee: 0.15, wrongReportFee: 0.1,
  premium: 18, premiumEvery: 30, cover: 0.7, deductible: 50, stayDays: 14, inkassoFee: 0.12, inkassoRecover: 0.4,
};
export const initialFraud = (): FraudState => ({ cases: [], victims: 0, saved: 0, lost: 0, trained: false, lastCase: -99, reported: 0 });
export const fraudOf = (s: Pick<GameData, 'fraud'>): FraudState => s.fraud ?? initialFraud();
export const openFraud = (s: Pick<GameData, 'fraud'>): FraudCase[] => (s.fraud?.cases ?? []).filter((c) => c.status === 'OPEN');
export const KIND_INFO: Record<FraudKind, { icon: string; label: string; insurable: boolean }> = {
  PHISHING: { icon: '📧', label: 'Rechnung per E-Mail', insurable: true }, AUTHORITY: { icon: '🏛', label: 'Zahlungsaufforderung „Behörde“', insurable: true },
  SUPPLIER: { icon: '🚚', label: 'Lieferant: neue Bankverbindung', insurable: true }, DAMAGE: { icon: '🧾', label: 'Schadensforderung eines Kunden', insurable: true },
  TIMESHEET: { icon: '⏱', label: 'Mehrstunden-Meldung', insurable: false }, DEADBEAT: { icon: '💸', label: 'Kunde bittet um Stundung', insurable: true },
};
const CLUES: Record<FraudKind, string[]> = {
  PHISHING: ['Absender-Adresse weicht leicht vom bekannten Lieferanten ab', 'Rechnungsnummer passt zu keiner Bestellung', 'Zahlung „sofort“ per Überweisung verlangt', 'Anrede unpersönlich'],
  AUTHORITY: ['Zahlung auf ein Privatkonto', 'Drohung mit Pfändung binnen 24 Stunden', 'Kein Aktenzeichen, keine Rechtsbehelfsbelehrung', 'Behörden-Logo unscharf'],
  SUPPLIER: ['Bankverbindung hat sich per E-Mail „geändert“', 'Bitte um Vorkasse statt Rechnung', 'Telefonnummer des Lieferanten unbekannt', 'Druck: Preis nur heute'],
  DAMAGE: ['Keine Fotos vom angeblichen Schaden', 'Schaden wird erst Wochen nach dem Einsatz gemeldet', 'Forderung rund um einen glatten Betrag', 'Kunde verweigert die Besichtigung'],
  TIMESHEET: ['Stunden liegen an Tagen ohne eingeteilten Einsatz', 'Keine Unterschrift des Kunden auf dem Leistungsnachweis', 'Gleiche Mehrstunden schon mehrfach gemeldet', 'Fahrtenbuch passt nicht zu den gemeldeten Zeiten'],
  DEADBEAT: ['Neue Firma, Handelsregister-Eintrag erst wenige Wochen alt', 'Kontakt nur noch per Messenger erreichbar', 'Wechselnde Begründungen für den Zahlungsverzug', 'Frühere Rechnungen wurden schon spät oder gar nicht bezahlt'],
};
const TITLES: Record<FraudKind, [string, string]> = {
  PHISHING: ['Offene Rechnung: Reinigungsbedarf', 'Rechnung eines Lieferanten liegt vor. Wirklich bestellt?'],
  AUTHORITY: ['Zahlungsaufforderung vom „Ordnungsamt“', 'Eine Behörde fordert ein Bußgeld ein.'],
  SUPPLIER: ['Lieferant meldet neue Bankverbindung', 'Dein Lieferant bittet, künftig auf ein anderes Konto zu zahlen.'],
  DAMAGE: ['Kunde fordert Schadenersatz', 'Ein Kunde behauptet, deine Crew habe etwas beschädigt.'],
  TIMESHEET: ['Mehrstunden-Meldung', 'Ein Mitarbeiter meldet Mehrstunden, die du nicht eingeplant hattest.'],
  DEADBEAT: ['Kunde bittet um Stundung', 'Ein Kunde kündigt an, eine offene Rechnung nicht fristgerecht zu zahlen.'],
};
const KINDS: FraudKind[] = ['PHISHING', 'AUTHORITY', 'SUPPLIER', 'DAMAGE', 'TIMESHEET', 'DEADBEAT'];
const hash = (a: string): number => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a.charCodeAt(i), 16777619); return h >>> 0; };

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void;
const hasBookkeeper = (s: Pick<GameData, 'officeStaff'>) => (s.officeStaff ?? []).some((o) => o.role === 'BUCHHALTUNG');
/** Trefferquote einer Prüfung: Buchhaltungskraft oder Schulung verbessern sie. */
export const checkAccuracy = (s: Pick<GameData, 'fraud' | 'officeStaff'>): number => (hasBookkeeper(s) || fraudOf(s).trained ? FRAUD.accuracyPro : FRAUD.accuracy);
export const checkFee = (s: Pick<GameData, 'fraud' | 'officeStaff'>): number => (hasBookkeeper(s) || fraudOf(s).trained ? 0 : FRAUD.checkFee);

/** Ehrliche Folgen je Antwort (für UI-Hinweise und Tests). */
export function fraudOptions(s: GameData, c: FraudCase): { id: FraudChoice; label: string; hint: string }[] {
  const a = Math.round(c.amount); const fee = checkFee(s); const chk = { id: 'CHECK' as const, label: c.checked ? 'Geprüft' : `Prüfen (${fee ? `${fee} €` : 'kostenlos'})`, hint: `${c.kind === 'TIMESHEET' ? 'Zeiterfassung und Fahrtenbuch abgleichen' : c.kind === 'DEADBEAT' ? 'Bonitätsauskunft einholen' : 'Rückruf bei bekannter Nummer, Bestellung abgleichen'}. Trefferquote ${Math.round(checkAccuracy(s) * 100)} %.` };
  const ins = fraudOf(s).insured && KIND_INFO[c.kind].insurable ? ` Versichert: ${Math.round(FRAUD.cover * 100)} % zurück – nur nach Prüfung.` : '';
  if (c.kind === 'TIMESHEET') return [
    { id: 'PAY', label: `Stunden vergüten (${a} €)`, hint: 'Sicher, wenn echt – bei Betrug zahlst du für Zeit, die nicht gearbeitet wurde, und Nachahmung wird wahrscheinlicher.' }, chk,
    { id: 'REPORT', label: 'Klärungsgespräch / Abmahnung', hint: 'Bei Betrug: nichts gezahlt, Moral −6, Treue −4. Bei echter Mehrarbeit: Stunden trotzdem bezahlt, Moral −12, Treue −8.' },
    { id: 'IGNORE', label: 'Nicht vergüten', hint: `Bei Betrug ohne Folgen (Moral −3). Bei echter Mehrarbeit: +${Math.round(FRAUD.lateFee * 100)} % Nachzahlung, Moral −10, Treue −6.` },
  ];
  if (c.kind === 'DEADBEAT') return [
    { id: 'PAY', label: `Stundung gewähren (${FRAUD.stayDays} Tage)`, hint: `Sicher, wenn echt (Zahlung ${FRAUD.stayDays} Tage später). Bei Betrug ist die Rechnung (${a} €) verloren.${ins}` }, chk,
    { id: 'REPORT', label: 'Sofort Mahnverfahren / Inkasso', hint: `Bei Betrug: ${Math.round(FRAUD.inkassoRecover * 100)} % kommen sofort zurück, Gebühr ${Math.round(FRAUD.inkassoFee * 100)} %. Bei echter Not: Kunde verärgert (Zufriedenheit −10, Ruf −1).` },
    { id: 'IGNORE', label: 'Nicht reagieren', hint: `Bei Betrug: Rechnung (${a} €) verloren. Bei echtem Engpass: Kunde zahlt wie vereinbart.${ins}` },
  ];
  return [
    { id: 'PAY', label: `Bezahlen (${a} €)`, hint: `Sicher, wenn echt – bei Betrug ist das Geld weg und du landest auf Betrüger-Listen.${ins}` }, chk,
    { id: 'REPORT', label: 'Anzeigen / zurückweisen', hint: 'Bei Betrug: Ruf +0,5, nichts verloren. Bei echter Forderung: +10 % Mahnkosten, Ruf −1.' },
    { id: 'IGNORE', label: 'Nicht reagieren', hint: 'Bei Betrug ohne Folgen. Bei echter Forderung: +15 % Mahngebühr, Ruf −1.' },
  ];
}

function expense(s: GameData, amount: number, fraud: boolean, label: string) { spendArea(s, amount, fraud ? 'FRAUD' : 'EVENTS', label); }
/** Versicherungsleistung bei Betrugsschaden: nur versichert, nur nach Prüfung, nicht für Mitarbeiter-Fälle; Selbstbeteiligung. */
function insure(s: GameData, c: FraudCase, loss: number): number {
  const f = s.fraud!; if (!f.insured || !c.checked || !KIND_INFO[c.kind].insurable) return 0;
  const refund = Math.max(0, Math.round((loss - FRAUD.deductible) * FRAUD.cover)); if (!refund) return 0;
  s.cash += refund; book(s, 'FRAUD_REFUND', refund, `Betrugsversicherung: ${KIND_INFO[c.kind].label}`); f.refunded = (f.refunded ?? 0) + refund; c.refund = refund; return refund;
}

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
  const done = (text: string) => { c.status = 'DONE'; c.resolvedDay = s.day; c.choice = choice; c.result = text; msg = text; };
  const emp = c.employeeId ? s.employees.find((e) => e.id === c.employeeId) : undefined;
  const inv = c.invoiceId ? s.invoices.find((i) => i.id === c.invoiceId) : undefined;
  const bump = (e: typeof emp, m: number, l: number) => { if (e) { e.morale = clamp(e.morale + m, 0, 100); e.loyalty = clamp(e.loyalty + l, 0, 100); } };
  if (c.kind === 'TIMESHEET') {
    if (choice === 'PAY') {
      if (s.cash < a) return { ok: false, message: `Kasse reicht nicht (${a} €).` };
      if (c.fraud) { expense(s, a, true, `Betrug: ${name} (${emp?.name ?? 'Mitarbeiter'})`); f.lost += a; f.victims += 1; done(`Gezahlt: ${a} € für nicht gearbeitete Stunden. Das spricht sich im Team herum.`); log('WARNING', `🕵️ ${msg}`); }
      else { expense(s, a, false, `Mehrarbeit vergütet (${emp?.name ?? 'Mitarbeiter'})`); bump(emp, 3, 2); done(`Echte Mehrarbeit vergütet (${a} €), Moral +3.`); }
    } else if (choice === 'REPORT') {
      if (c.fraud) { bump(emp, -6, -4); f.saved += a; f.reported += 1; done(`Klärungsgespräch: ${a} € gespart, ${emp?.name ?? 'der Mitarbeiter'} ist verwarnt (Moral −6, Treue −4).`); log('SUCCESS', `🕵️ ${msg}`); }
      else { expense(s, a, false, `Mehrarbeit nach Streit vergütet (${emp?.name ?? 'Mitarbeiter'})`); bump(emp, -12, -8); done(`Die Mehrarbeit war echt: ${a} € gezahlt, Vertrauen beschädigt (Moral −12, Treue −8).`); log('WARNING', `🕵️ ${msg}`); }
    } else if (c.fraud) { bump(emp, -3, 0); f.saved += a; done('Nicht vergütet – es war Betrug, nichts verloren (Moral −3).'); log('INFO', `🕵️ ${msg}`); }
    else { const fee = Math.round(a * FRAUD.lateFee); expense(s, a + fee, false, `Mehrarbeit mit Nachzahlung (${emp?.name ?? 'Mitarbeiter'})`); bump(emp, -10, -6); done(`Die Mehrarbeit war echt: ${a} € + ${fee} € Nachzahlung, Moral −10, Treue −6.`); log('WARNING', `🕵️ ${msg}`); }
    return { ok: true, message: msg };
  }
  if (c.kind === 'DEADBEAT') {
    const lose = () => { if (inv) s.invoices = s.invoices.filter((i) => i.id !== inv.id); f.lost += a; f.victims += 1; const r = insure(s, c, a); return r ? ` Versicherung erstattet ${r} €.` : ''; };
    if (!inv) { done('Die Rechnung wurde inzwischen beglichen – Fall erledigt.'); return { ok: true, message: msg }; }
    if (choice === 'PAY') {
      if (c.fraud) { const x = lose(); done(`Stundung gewährt – der Kunde war zahlungsunwillig: Rechnung (${a} €) verloren.${x}`); log('WARNING', `🕵️ ${msg}`); }
      else { inv.dueDay += FRAUD.stayDays; done(`Stundung gewährt: ${a} € kommen ${FRAUD.stayDays} Tage später.`); }
    } else if (choice === 'REPORT') {
      if (c.fraud) { const back = Math.round(a * FRAUD.inkassoRecover); const fee = Math.round(a * FRAUD.inkassoFee); s.invoices = s.invoices.filter((i) => i.id !== inv.id); s.cash += back - fee; s.monthRevenue += back; addTaxRevenue(s, back); book(s, 'REV_INVOICE', back, `Inkasso: ${c.clientName ?? 'Kunde'} (40 %)`); book(s, 'FRAUD', -fee, `Inkassogebühr: ${c.clientName ?? 'Kunde'}`); f.saved += Math.max(0, back - fee); f.reported += 1; f.lost += a - back; done(`Inkasso: ${back} € zurück, Gebühr ${fee} €, Rest (${a - back} €) verloren.`); log('INFO', `🕵️ ${msg}`); }
      else { const k = s.contracts.find((x) => x.offer.clientName === c.clientName); if (k) k.satisfaction = clamp(k.satisfaction - 10, 0, 100); s.reputation = clamp(s.reputation - 1, 0, 100); done('Der Kunde hatte einen echten Engpass und ist verärgert (Zufriedenheit −10, Ruf −1). Die Rechnung läuft normal weiter.'); log('WARNING', `🕵️ ${msg}`); }
    } else if (c.fraud) { const x = lose(); done(`Nicht reagiert – der Kunde zahlt nicht: Rechnung (${a} €) verloren.${x}`); log('WARNING', `🕵️ ${msg}`); }
    else done('Nicht reagiert – der Kunde zahlt wie vereinbart.');
    return { ok: true, message: msg };
  }
  if (choice === 'PAY') {
    if (s.cash < a) return { ok: false, message: `Kasse reicht nicht (${a} €).` };
    if (c.fraud) { expense(s, a, true, `Betrug: ${name}`); f.lost += a; f.victims += 1; const r = insure(s, c, a); done(`Reingefallen: ${a} € an Betrüger überwiesen.${r ? ` Versicherung erstattet ${r} €.` : ' Rückholung unwahrscheinlich.'}`); log('WARNING', `🕵️ ${msg}`); }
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
  if (s.boss) return { ok: false, message: BOSS_LOCK };
  const f = (s.fraud ??= initialFraud()); if (f.trained) return { ok: false, message: 'Schulung schon absolviert.' };
  if (s.cash < FRAUD.trainCost) return { ok: false, message: `Kasse reicht nicht (${FRAUD.trainCost} €).` };
  spendArea(s, FRAUD.trainCost, 'FRAUD', 'Schulung: Betrugserkennung'); f.trained = true;
  return { ok: true, message: `Betrugs-Schulung abgeschlossen: Prüfungen kostenlos, Trefferquote ${Math.round(FRAUD.accuracyPro * 100)} %, 20 % weniger Versuche.` };
}

/** v1.19 Betrugsversicherung: Beitrag alle 30 Tage, jederzeit kündbar; Leistung nur nach Prüfung des Falls. */
export function buyInsurance(s: GameData): { ok: boolean; message: string } {
  if (s.boss) return { ok: false, message: BOSS_LOCK };
  const f = (s.fraud ??= initialFraud()); if (f.insured) return { ok: false, message: 'Schon versichert.' };
  if (s.cash < FRAUD.premium) return { ok: false, message: `Kasse reicht nicht (${FRAUD.premium} €).` };
  spendArea(s, FRAUD.premium, 'FRAUD', 'Betrugsversicherung: Beitrag'); f.insured = true; f.nextPremium = s.day + FRAUD.premiumEvery; f.premiums = (f.premiums ?? 0) + FRAUD.premium;
  return { ok: true, message: `Betrugsversicherung abgeschlossen (${FRAUD.premium} €/30 Tage): ${Math.round(FRAUD.cover * 100)} % Erstattung ab ${FRAUD.deductible} € Selbstbeteiligung – nur für geprüfte Fälle, nicht für Mitarbeiter.` };
}
export function cancelInsurance(s: GameData): { ok: boolean; message: string } {
  const f = s.fraud; if (!f?.insured) return { ok: false, message: 'Keine Versicherung aktiv.' };
  f.insured = false; f.nextPremium = undefined; return { ok: true, message: 'Betrugsversicherung gekündigt.' };
}

/** Täglich (nach Tageswechsel): Beitrag, Fristablauf + neue Fälle. Eigener Zufallsstrom, nicht im Objektleiter-Modus. */
export function fraudTick(s: GameData, stage: number, log: Log): void {
  const f = (s.fraud ??= initialFraud());
  if (f.insured && f.nextPremium !== undefined && s.day >= f.nextPremium) {
    if (s.cash >= FRAUD.premium) { spendArea(s, FRAUD.premium, 'FRAUD', 'Betrugsversicherung: Beitrag'); f.premiums = (f.premiums ?? 0) + FRAUD.premium; f.nextPremium = s.day + FRAUD.premiumEvery; }
    else { f.insured = false; f.nextPremium = undefined; log('WARNING', '🕵️ Betrugsversicherung erloschen: Beitrag nicht gezahlt.'); }
  }
  for (const c of f.cases) if (c.status === 'OPEN' && s.day >= c.expiresDay) answerFraud(s, c.id, 'IGNORE', log);
  f.cases = f.cases.filter((c) => c.status === 'OPEN' || s.day - c.day <= 60).slice(-14);
  if (stage < 2 || s.boss || s.day < FRAUD.fromDay || openFraud(s).length >= FRAUD.maxOpen || s.day - f.lastCase < FRAUD.cooldown) return;
  const r = mulberry32(hash(`fraud${s.day}`)); for (let i = 0; i < 4; i++) r(); // Aufwärmen: erste Ziehungen sind sonst korreliert
  const p = FRAUD.chance * (1 + Math.min(1, f.victims * 0.15)) * (f.trained ? 0.8 : 1);
  if (r() >= p) return;
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const openInv = (s.invoices ?? []).filter((i) => i.dueDay >= s.day + 2 && i.amountNet >= 100 && !f.cases.some((c) => c.status === 'OPEN' && c.invoiceId === i.id));
  const kinds = KINDS.filter((k) => (k === 'TIMESHEET' ? crew.length > 0 : k === 'DEADBEAT' ? openInv.length > 0 : true));
  const kind = kinds[Math.floor(r() * kinds.length)]; const fraud = r() < (kind === 'TIMESHEET' ? 0.55 : 0.68);
  const pool = [...CLUES[kind]]; const want = fraud ? (r() < 0.15 ? 1 : 2 + (r() < 0.4 ? 1 : 0)) : (r() < 0.3 ? 1 : 0); const clues: string[] = [];
  for (let i = 0; i < want && pool.length; i++) clues.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  let amount = Math.round((kind === 'AUTHORITY' ? 120 + r() * 230 : kind === 'DAMAGE' ? 150 + r() * 450 : 180 + r() * 720) / 10) * 10;
  let extra: Partial<FraudCase> = {}; let text = TITLES[kind][1]; let title = TITLES[kind][0];
  if (kind === 'TIMESHEET') { const e = crew[Math.floor(r() * crew.length)]; const hours = 6 + Math.floor(r() * 9); amount = Math.round(hours * e.hourlyGross); extra = { employeeId: e.id, hours }; title = `Mehrstunden: ${e.name}`; text = `${e.name} meldet ${hours} Mehrstunden (${amount} €), die nicht eingeplant waren.`; }
  else if (kind === 'DEADBEAT') { const inv = openInv[Math.floor(r() * openInv.length)]; amount = Math.round(inv.amountNet); extra = { invoiceId: inv.id, clientName: inv.clientName }; title = `Stundung: ${inv.clientName}`; text = `${inv.clientName} bittet, die offene Rechnung (${amount} €) erst später zu zahlen.`; }
  f.cases.push({ id: `fr_${s.day}_${kind}`, kind, day: s.day, expiresDay: s.day + FRAUD.days, title, text, amount, clues, fraud, status: 'OPEN', ...extra });
  f.lastCase = s.day; log('WARNING', `🕵️ ${title} (${amount} €) – Buchhaltung öffnen und entscheiden.`);
}
