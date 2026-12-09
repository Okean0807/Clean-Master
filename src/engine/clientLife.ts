/**
 * v1.26 Leben der Verträge: Kundenstimmung erzeugt Entscheidungen.
 *  - Zufriedene Kunden (Zufriedenheit ≥ 82, Treue ≥ 60) bieten Erweiterung (mehr Zonen/Leistungen) oder Preisverhandlung gegen Laufzeit an.
 *  - Unzufriedene Kunden (< 45) beschweren sich nachdrücklich – bei Ignoranz (2 Mahnungen) kündigen sie.
 *  - Seltene Eilaufträge („Feuerwehr“): hohe Bezahlung, harte Frist – Crew umplanen (Risiko für den Plan), selbst einspringen oder ablehnen.
 * Zufall ausschließlich aus Hashes (`iso`), das Spiel-RNG/Balancing bleibt unberührt. Entscheidungen laufen als `PendingEvent` (Kind `LIFE`).
 */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import type { PendingEvent } from './events';
import { iso } from './dynamics';
import { noteChronicle } from './retro';
import { absentOf } from './absence';
import { trainingOf } from './training';

export type LifeKind = 'EXPAND' | 'RATE' | 'GRUMBLE' | 'URGENT';
export interface LifeState { last: Record<string, number>; strikes: Record<string, number>; lastUrgent: number; urgentDone: number; urgentFail: number; kept: number; lost: number; expanded: number; seq: number }
export const initialLife = (): LifeState => ({ last: {}, strikes: {}, lastUrgent: -99, urgentDone: 0, urgentFail: 0, kept: 0, lost: 0, expanded: 0, seq: 0 });
export const lifeOf = (s: Pick<GameData, 'life'>): LifeState => s.life ?? initialLife();
export const LIFE = { good: 82, loyal: 60, bad: 45, coolGood: 25, coolBad: 12, pGood: 0.07, pBad: 0.12, urgentFrom: 10, urgentCool: 9, pUrgent: 0.06, urgentTtl: 2, grumbleTtl: 7, maxOpen: 5, payDays: 5 };
export const LIFE_ICON: Record<LifeKind, string> = { EXPAND: '📈', RATE: '🤝', GRUMBLE: '😠', URGENT: '🔥' };
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const URGENT_CLIENTS = ['Hotel Seeblick', 'Praxis Dr. Brandt', 'Bäckerei Hoffmann', 'Eventhalle Nord', 'Bürokomplex Quadrat', 'Autohaus Kern', 'Kita Regenbogen'];
const URGENT_CAUSE = ['Wasserschaden im Erdgeschoss', 'Messe-Nachreinigung über Nacht', 'Brandgeruch nach Küchenbrand', 'Rohrbruch: Wasser in den Fluren', 'Großevent – Räume müssen bis morgen früh sauber sein', 'Gesundheitsamt kündigt Begehung an'];
const hoursOf = (c: ActiveContract) => Math.max(1, c.estimatedHoursPerVisit);

export const openLife = (s: Pick<GameData, 'events'>, kind?: LifeKind) => (s.events ?? []).filter((e) => e.kind === 'LIFE' && (!kind || e.lifeKind === kind));
const nid = (s: GameData, L: LifeState) => `lf_${s.day}_${++L.seq}`;

/** Täglich: Kundenstimmung → Entscheidungen, Eilaufträge. `stage` steuert die Einsteiger-Staffelung (Erweiterung/Eilauftrag ab Stufe 2). */
export function clientLifeTick(s: GameData, stage: number, log: Log): void {
  if (s.gameOver) return;
  const L = (s.life ??= initialLife());
  const room = () => s.events.length < LIFE.maxOpen;
  for (const c of s.contracts) {
    if (c.subcontractedToPartner || c.weeksActive < 2 || !room()) continue;
    if (s.events.some((e) => e.kind === 'LIFE' && e.contractId === c.id)) continue;
    const roll = iso(`${c.id}:${s.day}:life`); const since = s.day - (L.last[c.id] ?? -99);
    if (stage >= 2 && c.satisfaction >= LIFE.good && c.clientLoyalty >= LIFE.loyal && since >= LIFE.coolGood && roll < LIFE.pGood) {
      L.last[c.id] = s.day; const kind: LifeKind = iso(`${c.id}:${s.day}:k`) < 0.5 ? 'EXPAND' : 'RATE'; const name = c.offer.clientName;
      const more = Math.round(hoursOf(c) * 0.2 * 10) / 10;
      if (kind === 'EXPAND') s.events.push({ id: nid(s, L), kind: 'LIFE', lifeKind: 'EXPAND', title: `Erweiterung: ${name}`, clientName: name, contractId: c.id, createdDay: s.day, expiresDay: s.day + 5,
        text: `${name} ist sehr zufrieden und möchte zusätzliche Zonen/Leistungen buchen (+20 % Fläche, ca. +${more} h je Einsatz).`,
        options: [{ id: 'ACCEPT', label: 'Gerne – Erweiterung zum selben Satz', hint: `+20 % Umsatz je Einsatz, aber mehr Arbeit (Kapazität prüfen), Treue +6` }, { id: 'COUNTER', label: 'Erweiterung nur mit +6 % Stundensatz', hint: 'Gute Chance bei zufriedenen Kunden; sonst nur kleine Erweiterung ohne Aufschlag' }, { id: 'DECLINE', label: 'Danke, im Moment nicht', hint: 'Kein Risiko, Zufriedenheit −1' }] });
      else s.events.push({ id: nid(s, L), kind: 'LIFE', lifeKind: 'RATE', title: `Preisverhandlung: ${name}`, clientName: name, contractId: c.id, createdDay: s.day, expiresDay: s.day + 5,
        text: `${name} möchte den Vertrag verlängern, bittet aber um einen besseren Satz (−5 %) im Gegenzug für 60 Tage mehr Laufzeit.`,
        options: [{ id: 'COUNTER', label: 'Gegenvorschlag: −2,5 %', hint: 'Meist akzeptiert, Laufzeit +45 Tage; sonst bleibt der Kunde bei seinem Wunsch (Treue −4)' }, { id: 'ACCEPT', label: '−5 % akzeptieren', hint: 'Sichert Treue (+10) und 60 Tage Laufzeit, kostet Marge' }, { id: 'DECLINE', label: 'Satz halten', hint: 'Marge bleibt, Treue −3' }] });
      log('INFO', `${LIFE_ICON[kind]} ${name}: ${kind === 'EXPAND' ? 'Erweiterungswunsch' : 'Preisverhandlung'} – Entscheidung im Ereignisse-Tab.`);
    } else if (c.satisfaction < LIFE.bad && since >= LIFE.coolBad && roll < LIFE.pBad) {
      L.last[c.id] = s.day; const name = c.offer.clientName; const n = (L.strikes[c.id] ?? 0);
      s.events.push({ id: nid(s, L), kind: 'LIFE', lifeKind: 'GRUMBLE', title: `Kunde droht: ${name}`, clientName: name, contractId: c.id, createdDay: s.day, expiresDay: s.day + LIFE.grumbleTtl, severity: n >= 1 ? 'WIEDERHOLT' : 'LEICHT',
        text: `${name} ist zunehmend unzufrieden (Zufriedenheit ${Math.round(c.satisfaction)} %) und nörgelt an „${c.offer.title}“.${n >= 1 ? ' Das ist bereits die zweite Mahnung – ein weiteres Ignorieren kostet den Vertrag.' : ''}`,
        options: [{ id: 'FIX', label: 'Nachbessern & Entschuldigung', hint: `ca. −${eur(hoursOf(c) * c.agreedHourlyRateNet * 0.4)}, Zufriedenheit +14, Treue +6` }, { id: 'TALK', label: 'Gespräch vor Ort', hint: 'Kostenlos, 50 % Erfolg – sonst Zufriedenheit −3' }, { id: 'IGNORE', label: 'Ignorieren', hint: 'Kostenlos, aber: Zufriedenheit −6, bei der zweiten Mahnung kündigt der Kunde' }] });
      log('WARNING', `${LIFE_ICON.GRUMBLE} ${name} droht mit Kündigung – Entscheidung im Ereignisse-Tab.`);
    }
  }
  // Eilauftrag („Feuerwehr“)
  if (stage >= 2 && s.day >= LIFE.urgentFrom && s.day - L.lastUrgent >= LIFE.urgentCool && s.employees.length && room() && !openLife(s, 'URGENT').length && iso(`urgent:${s.day}`) < LIFE.pUrgent) {
    L.lastUrgent = s.day; const client = URGENT_CLIENTS[Math.floor(iso(`urgent:${s.day}:c`) * URGENT_CLIENTS.length)]; const cause = URGENT_CAUSE[Math.floor(iso(`urgent:${s.day}:w`) * URGENT_CAUSE.length)];
    const hours = 3 + Math.floor(iso(`urgent:${s.day}:h`) * 5); const pay = Math.round(hours * 55 * (1.7 + iso(`urgent:${s.day}:p`) * 0.6));
    s.events.push({ id: nid(s, L), kind: 'LIFE', lifeKind: 'URGENT', title: `🔥 Eilauftrag: ${client}`, clientName: client, createdDay: s.day, expiresDay: s.day + LIFE.urgentTtl, amount: pay, hours,
      text: `${client}: ${cause}. ${hours} Stunden Arbeit, innerhalb von ${LIFE.urgentTtl} Tagen. Bezahlung ${eur(pay)} netto (deutlich über dem Normalpreis) – Zahlung nach ${LIFE.payDays} Tagen.`,
      options: [{ id: 'TEAM', label: 'Beste freie Kraft abziehen', hint: `+${eur(pay)} · die Kraft ist ${hours} h gebunden (+25 Erschöpfung), bis zu 2 ihrer Objekte werden verspätet bedient (Zufriedenheit −5)` }, { id: 'FOUNDER', label: 'Selbst einspringen', hint: `+${eur(pay)} · Plan der Crew bleibt, du bist danach erschöpft (+30)` }, { id: 'DECLINE', label: 'Ablehnen', hint: 'Kein Risiko für den Schichtplan, der Auftrag geht an die Konkurrenz' }] });
    log('WARNING', `🔥 Eilauftrag von ${client}: ${eur(pay)} – schnell entscheiden (Ereignisse-Tab).`);
  }
}

type Helpers = { cash: (d: number) => void; rep: (d: number) => void; parts: string[] };
/** Auflösung (wird aus events.resolveEvent gerufen; `s` ist die Kopie, `c` der Vertrag oder undefined). */
export function resolveLife(s: GameData, ev: PendingEvent, c: ActiveContract | undefined, optionId: string, expired: boolean, h: Helpers): void {
  const L = (s.life ??= initialLife()); const kind = ev.lifeKind; const name = ev.clientName ?? '';
  const sat = (d: number) => { if (c) { c.satisfaction = clamp(c.satisfaction + d, 0, 100); } h.parts.push(`Zufriedenheit ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const loy = (d: number) => { if (c) c.clientLoyalty = clamp(c.clientLoyalty + d, 0, 100); h.parts.push(`Treue ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const roll = (k: string) => iso(`${ev.id}:${k}`);
  if (kind === 'URGENT') {
    const o = expired ? 'DECLINE' : optionId; const pay = ev.amount ?? 0; const hours = ev.hours ?? 4;
    if (o === 'DECLINE') { L.urgentFail += 1; h.parts.push('Auftrag abgelehnt'); noteChronicle(s, 'NEUTRAL', `Eilauftrag ${name} abgelehnt (${eur(pay)} liegen gelassen).`, 0); return; }
    let who = o === 'FOUNDER' ? s.employees.find((e) => e.id === 'founder') : s.employees.filter((e) => e.id !== 'founder' && !absentOf(e, s.day) && !trainingOf(s, e.id, s.day)).sort((a, b) => a.exhaustion - b.exhaustion)[0];
    if (!who) who = s.employees.find((e) => e.id === 'founder'); if (!who) return;
    const before = who.exhaustion; const isFounder = who.id === 'founder';
    who.exhaustion = clamp(who.exhaustion + (isFounder ? 30 : 25), 0, 100); if (!isFounder) { who.morale = clamp(who.morale - 2, 0, 100); }
    const wage = isFounder ? 0 : Math.round(hours * who.hourlyGross); if (wage) h.cash(-wage);
    const ok = roll('q') < 0.92 - before / 160; const net = ok ? pay : Math.round(pay * 0.6);
    const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.round(net * 0.19 * 100) / 100 : 0;
    s.invoices.push({ id: `inv_${ev.id}`, clientName: name, amountNet: net, vatAmount: vat, dueDay: s.day + LIFE.payDays, segment: 'KLEINGEWERBE', cat: 'NOTDIENST' });
    h.parts.push(`Rechnung ${eur(net)} in ${LIFE.payDays} Tagen${ok ? '' : ' (Nacharbeit, 40 % Abzug)'}`); if (!ok) h.rep(-0.5);
    let delayed = 0;
    if (!isFounder) for (const k of s.contracts.filter((x) => x.assignedEmployeeId === who!.id && !x.subcontractedToPartner).slice(0, 2)) { k.satisfaction = clamp(k.satisfaction - 5, 0, 100); k.clientLoyalty = clamp(k.clientLoyalty - 3, 0, 100); delayed += 1; }
    if (delayed) h.parts.push(`${delayed} Objekt(e) verspätet bedient`);
    L.urgentDone += 1; noteChronicle(s, delayed || !ok ? 'RISK' : 'GOOD', `Eilauftrag ${name} (${eur(net)}) ${isFounder ? 'selbst' : `mit ${who.name}`} erledigt${delayed ? `, ${delayed} Plan-Objekt(e) litten` : ''}.`, net - wage);
    return;
  }
  if (!c) return;
  if (kind === 'EXPAND') {
    const o = expired ? 'DECLINE' : optionId; const grow = (k: number) => { c.offer.areaM2 = Math.round(c.offer.areaM2 * k); c.estimatedHoursPerVisit = Math.round(c.estimatedHoursPerVisit * k * 10) / 10; };
    if (o === 'ACCEPT') { grow(1.2); loy(6); L.expanded += 1; h.parts.push('Vertrag +20 % Fläche'); noteChronicle(s, 'GOOD', `${name}: Vertrag um 20 % erweitert.`, 0); }
    else if (o === 'COUNTER') { if (roll('c') < clamp(0.45 + (c.satisfaction - 80) / 60, 0.3, 0.85)) { grow(1.2); c.agreedHourlyRateNet = Math.round(c.agreedHourlyRateNet * 1.06 * 100) / 100; loy(2); L.expanded += 1; h.parts.push('Kunde akzeptiert +6 % Satz'); noteChronicle(s, 'GOOD', `${name}: Erweiterung mit +6 % Satz durchgesetzt.`, 0); } else { grow(1.1); sat(-2); h.parts.push('Kunde bleibt beim Preis: nur +10 % Fläche'); } }
    else sat(-1);
  } else if (kind === 'RATE') {
    const o = expired ? 'DECLINE' : optionId; const ext = (d: number) => { c.endDay = (c.endDay ?? s.day) + d; c.ending = false; h.parts.push(`Laufzeit +${d} Tage`); };
    if (o === 'ACCEPT') { c.agreedHourlyRateNet = Math.round(c.agreedHourlyRateNet * 0.95 * 100) / 100; loy(10); ext(60); h.parts.push('Satz −5 %'); L.kept += 1; }
    else if (o === 'COUNTER') { if (roll('c') < clamp(0.6 + (c.clientLoyalty - 60) / 100, 0.35, 0.9)) { c.agreedHourlyRateNet = Math.round(c.agreedHourlyRateNet * 0.975 * 100) / 100; loy(6); ext(45); h.parts.push('Satz −2,5 %'); L.kept += 1; } else { loy(-4); sat(-2); h.parts.push('Kunde besteht auf seinem Wunsch'); } }
    else loy(-3);
  } else if (kind === 'GRUMBLE') {
    const o = expired ? 'IGNORE' : optionId;
    if (o === 'FIX') { h.cash(-Math.round(hoursOf(c) * c.agreedHourlyRateNet * 0.4)); sat(14); loy(6); L.strikes[c.id] = 0; L.kept += 1; }
    else if (o === 'TALK') { if (roll('t') < clamp(0.5 + (s.reputation - 50) / 200, 0.3, 0.75)) { sat(8); loy(4); L.strikes[c.id] = Math.max(0, (L.strikes[c.id] ?? 0) - 1); h.parts.push('Kunde beruhigt sich'); } else { sat(-3); loy(-4); h.parts.push('Gespräch bringt nichts'); } }
    else {
      L.strikes[c.id] = (L.strikes[c.id] ?? 0) + 1; sat(-6); loy(-8);
      if (L.strikes[c.id] >= 2 || c.clientLoyalty <= 15) { s.contracts = s.contracts.filter((x) => x.id !== c.id); L.lost += 1; h.rep(-1.5); h.parts.push(`${name} kündigt den Vertrag`); noteChronicle(s, 'BAD', `${name} hat gekündigt, nachdem Beschwerden ignoriert wurden.`, 0); }
    }
  }
}
