/**
 * v1.7 Gewerkschaften: Branchen-Tarif, Überstunden-Mahnung, Auskunftsersuchen, Warnstreik, Reaktion auf Stadt-Ereignisse.
 * Zustand `GameData.union`: Beziehung (0–100), Druck (0–100), Tarifstufen, Zuschlag, Streiktag.
 * Alle Wirkungen laufen über Nachrichten (`commsCore`) mit Fristen und Ein-Klick-Aktionen; reine Funktionen auf einer Kopie.
 */
import type { GameData } from '../types/state';
import { book } from './ledger';
import { postMessage, channelOpen, type Message, type MsgAction } from './commsCore';
import { makeSpecialist } from './specialist';
import { MINIJOB_LIMIT } from './tenderEngine';
import { chance, clamp, type Rng } from './rng';
import { modeMods } from './hardcore';
import { spendArea, areaCheck } from './spend';

export interface UnionState {
  relation: number; pressure: number; tariffSteps: number; wageBonus: number; strikeDay: number | null; strikes: number;
  lastTariff: number; lastDocs: number; lastOvertime: number; lastStrikeMsg: number;
}
export const initialUnion = (): UnionState => ({ relation: 50, pressure: 20, tariffSteps: 0, wageBonus: 0, strikeDay: null, strikes: 0, lastTariff: 0, lastDocs: 0, lastOvertime: -99, lastStrikeMsg: -99 });
export const TARIFF_STEP = 0.5;
export const STRIKE_RAISE = 0.4;
export const BONUS_PER_HEAD = 80;
export const MEDIATION_FEE = 200;

const crewOf = (s: Pick<GameData, 'employees'>) => s.employees.filter((e) => e.employmentType !== 'INHABER');
const r2 = (n: number) => Math.round(n * 100) / 100;

export interface RiskPart { label: string; value: number }
/** Streik-Risiko 0–100 mit Zusammensetzung (für die Anzeige). */
export function strikeRisk(s: Pick<GameData, 'union' | 'employees' | 'teamClimate'> & Partial<Pick<GameData, 'works' | 'day' | 'mode'>>): { risk: number; parts: RiskPart[] } {
  const u = s.union ?? initialUnion(); const crew = crewOf(s);
  const overwork = crew.length ? crew.filter((e) => e.exhaustion >= 80).length / crew.length : 0;
  const parts: RiskPart[] = [
    { label: 'Druck in der Branche', value: u.pressure * 0.5 },
    { label: 'Betriebsklima', value: (100 - s.teamClimate) * 0.25 },
    { label: 'Überlastung im Team', value: overwork * 30 },
    { label: 'Beziehung zur Gewerkschaft', value: u.relation < 35 ? 10 : 0 },
    { label: 'Tarifzugeständnisse', value: -u.tariffSteps * 4 },
    ...(s.works?.status === 'AKTIV' && s.works.members.length ? [{ label: 'Betriebsrat vermittelt', value: -12 }] : []),
    ...(s.works?.status === 'AKTIV' && s.day !== undefined && (s.works.meetingUntil ?? -1) > s.day ? [{ label: 'Sitzung des Betriebsrats', value: -6 }] : []),
    ...(s.works?.status === 'AKTIV' && s.day !== undefined && (s.works.agreements ?? []).some((a) => a.until > (s.day as number)) ? [{ label: 'Betriebsvereinbarungen', value: -4 * (s.works.agreements ?? []).filter((a) => a.until > (s.day as number)).length }] : []),
  ];
  const mm = modeMods(s); if (mm.strike !== 1) { const base = parts.reduce((a, p) => a + p.value, 0); parts.push({ label: 'Szenario: harte Tarifrunde', value: Math.max(0, base) * (mm.strike - 1) }); }
  return { risk: Math.round(clamp(parts.reduce((a, p) => a + p.value, 0), 0, 100)), parts };
}
export const monthlyTariffCost = (s: Pick<GameData, 'employees'>, step: number) =>
  Math.round(crewOf(s).reduce((a, e) => a + (e.employmentType === 'VOLLZEIT' ? 160 : e.employmentType === 'MINIJOB' ? 43 : 100) * step * 1.21, 0));
export const isStrikeToday = (s: Pick<GameData, 'union' | 'day'>) => s.union?.strikeDay === s.day;

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const A = (id: string, label: string, hint: string, tone: MsgAction['tone']): MsgAction => ({ id, label, hint, tone });
const hasOpen = (s: GameData, k: Message['kind']) => s.comms.inbox.some((m) => m.kind === k);

/** Täglich: Druck-/Beziehungsentwicklung, Streiktag, neue Gewerkschafts-Anliegen (höchstens eines pro Tag). */
export function unionTick(s: GameData, r: Rng, log: Log) {
  s.union = s.union ?? initialUnion(); const u = s.union; const crew = crewOf(s);
  const over = crew.some((e) => e.exhaustion >= 80);
  u.pressure = clamp(u.pressure + (over ? 1.2 : -0.4) + (s.teamClimate < 40 ? 0.6 : 0), 0, 100);
  u.relation = clamp(u.relation + (50 - u.relation) * 0.01, 0, 100);
  if (u.strikeDay !== null && u.strikeDay < s.day) { u.strikeDay = null; u.pressure = clamp(u.pressure - 30, 0, 100); }
  if (u.strikeDay === s.day) log('DANGER', '✊ Warnstreik heute: das Team bleibt zu Hause.');
  if (!channelOpen(s, 'UNION') || s.day < 12 || !crew.length) return;
  const { risk } = strikeRisk(s);
  const info = (m: Omit<Message, 'id' | 'day' | 'read' | 'channel' | 'from'>) => postMessage(s, r, { channel: 'UNION', from: 'Gewerkschaft', ...m });
  if (risk >= 60 && s.day - u.lastStrikeMsg >= 25 && !hasOpen(s, 'STRIKE') && chance(r, 0.12)) {
    if (info({ kind: 'STRIKE', icon: '🚩', title: 'Warnstreik angekündigt', text: `Die Gewerkschaft droht mit einem Warnstreik (Risiko ${risk} %). Ein kleiner Zuschlag kann ihn abwenden – sonst bleibt das Team einen Tag zu Hause.`, expiresDay: s.day + 2, go: 'comms',
      actions: [A('negotiate', `💶 +${STRIKE_RAISE.toFixed(2).replace('.', ',')} €/h zusagen`, `≈ ${monthlyTariffCost(s, STRIKE_RAISE)} €/Monat · Streik abgewendet`, 'good'), A('mediate', `🕊 Schlichtung · ${MEDIATION_FEE} €`, '65 % abgewendet · sonst Streik', 'neutral'), A('sitout', 'Aussitzen', '1 Streiktag: Einsätze fallen aus', 'bad')] })) u.lastStrikeMsg = s.day;
    return;
  }
  if (s.day >= 25 && s.day - u.lastTariff >= 40 && !hasOpen(s, 'TARIFF') && chance(r, 0.08)) {
    const step = TARIFF_STEP;
    if (info({ kind: 'TARIFF', icon: '📜', title: 'Branchentarif: Lohnanpassung', text: `Die Gewerkschaft schlägt für die Gebäudereinigung ${step.toFixed(2).replace('.', ',')} € mehr pro Stunde vor. Ein Haustarif hält die Beziehung stabil.`, data: { step }, expiresDay: s.day + 7, go: 'comms',
      actions: [A('accept', `✅ Übernehmen +${step.toFixed(2).replace('.', ',')} €/h`, `≈ ${monthlyTariffCost(s, step)} €/Monat · Moral +4 · Streikrisiko −`, 'good'), A('negotiate', '🤝 Haustarif verhandeln', `halber Aufschlag · Erfolg ~${Math.round((0.45 + u.relation / 200) * 100)} %`, 'neutral'), A('decline', 'Ablehnen', 'Streikrisiko + · Moral −2', 'bad')] })) u.lastTariff = s.day;
    return;
  }
  if (over && s.day - u.lastOvertime >= 14 && !hasOpen(s, 'OVERTIME') && chance(r, 0.15)) {
    const n = crew.filter((e) => e.exhaustion >= 80).length;
    if (info({ kind: 'OVERTIME', icon: '⏱', title: 'Überstunden-Mahnung', text: `${n} Mitarbeiter${n > 1 ? '' : ':in'} arbeiten dauerhaft am Limit. Die Gewerkschaft mahnt bessere Arbeitszeiten an.`, expiresDay: s.day + 5, go: 'staff',
      actions: [A('relief', '😴 Entlastung zusagen', 'Erschöpfung −15 (Betroffene) · Druck −6', 'good'), A('bonus', `💶 Zuschlag · ${BONUS_PER_HEAD * n} €`, 'Moral +4 · Druck −8', 'neutral'), A('dismiss', 'Zurückweisen', 'Druck +8 · Beziehung −5', 'bad')] })) u.lastOvertime = s.day;
    return;
  }
  if (s.day >= 20 && s.day - u.lastDocs >= 35 && !hasOpen(s, 'DOCS') && chance(r, 0.05)) {
    if (info({ kind: 'DOCS', icon: '🗂', title: 'Auskunftsersuchen: Dienstpläne', text: 'Die Gewerkschaft möchte Einsicht in Dienstpläne und Stundenabrechnungen. Das Ergebnis hängt vom tatsächlichen Zustand deines Betriebs ab.', expiresDay: s.day + 5, go: 'plan',
      actions: [A('open', '📂 Offenlegen', 'Ergebnis nach Ist-Zustand (Überlastung/Minijob)', 'good'), A('delay', 'Zeit schinden', 'Beziehung −10 · evtl. 150 € Strafe', 'bad')] })) u.lastDocs = s.day;
  }
}

/** Reaktion auf Stadt-Ereignisse: eine Firma ist insolvent → Gewerkschaft bittet um Übernahme der Beschäftigten. */
export function cityMessage(s: GameData, r: Rng, firmName: string) {
  if (hasOpen(s, 'CITY') || s.day < 12) return;
  postMessage(s, r, { channel: 'UNION', kind: 'CITY', icon: '🏚', from: 'Gewerkschaft', title: `${firmName} ist insolvent`, text: `Die Beschäftigten von ${firmName} stehen auf der Straße. Die Gewerkschaft bittet Betriebe der Stadt, Fachkräfte bevorzugt einzuladen.`, expiresDay: s.day + 5, go: 'staff', data: { firm: firmName },
    actions: [A('invite', '🧑‍🔧 Fachkraft einladen', 'Neuer Bewerber · Beziehung +8 · Ruf +0,5', 'good'), A('skip', 'Kein Bedarf', 'keine Wirkung', 'neutral')] });
}

/** Standard-Reaktion bei abgelaufener Frist (immer die schlechteste sinnvolle Option). */
export const unionDefault = (k: Message['kind']): string | null => (k === 'TARIFF' ? 'decline' : k === 'OVERTIME' ? 'dismiss' : k === 'DOCS' ? 'delay' : k === 'STRIKE' ? 'sitout' : k === 'CITY' ? 'skip' : null);
/** Gute Standard-Reaktion für den Wirtschafts-Bot. */
export const unionAuto = (k: Message['kind']): string | null => (k === 'TARIFF' ? 'negotiate' : k === 'OVERTIME' ? 'relief' : k === 'DOCS' ? 'open' : k === 'STRIKE' ? 'mediate' : k === 'CITY' ? 'invite' : null);

export function resolveUnion(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  const u = s.union; const crew = crewOf(s);
  const raise = (step: number) => { for (const e of crew) e.hourlyGross = r2(e.hourlyGross + step); u.wageBonus = r2(u.wageBonus + step); };
  const mood = (d: number) => { for (const e of crew) e.morale = clamp(e.morale + d, 0, 100); };
  if (m.kind === 'TARIFF') {
    const step = Number(m.data?.step ?? TARIFF_STEP);
    if (action === 'accept') { raise(step); u.tariffSteps += 1; mood(4); u.relation = clamp(u.relation + 8, 0, 100); u.pressure = clamp(u.pressure - 15, 0, 100); s.reputation = clamp(s.reputation + 1, 0, 100); return { ok: true, message: `Tarif übernommen: +${step.toFixed(2)} €/h für alle (≈ ${monthlyTariffCost(s, step)} €/Monat), Moral +4.` }; }
    if (action === 'negotiate') {
      if (chance(r, 0.45 + u.relation / 200)) { raise(step / 2); u.tariffSteps += 1; mood(2); u.relation = clamp(u.relation + 3, 0, 100); u.pressure = clamp(u.pressure - 6, 0, 100); return { ok: true, message: `Haustarif vereinbart: +${(step / 2).toFixed(2)} €/h.` }; }
      u.relation = clamp(u.relation - 3, 0, 100); u.pressure = clamp(u.pressure + 8, 0, 100); return { ok: true, message: 'Verhandlung gescheitert: Beziehung −3, Druck +8.' };
    }
    u.relation = clamp(u.relation - 8, 0, 100); u.pressure = clamp(u.pressure + 12, 0, 100); mood(-2); return { ok: true, message: 'Abgelehnt: Beziehung −8, Druck +12, Moral −2.' };
  }
  if (m.kind === 'OVERTIME') {
    const aff = crew.filter((e) => e.exhaustion >= 80);
    if (action === 'relief') { for (const e of aff) e.exhaustion = clamp(e.exhaustion - 15, 0, 100); u.pressure = clamp(u.pressure - 6, 0, 100); return { ok: true, message: `Entlastung zugesagt: Erschöpfung −15 bei ${aff.length} Person(en).` }; }
    if (action === 'bonus') {
      const cost = Math.min(BONUS_PER_HEAD * Math.max(1, aff.length), Math.max(0, s.cash));
      spendArea(s, cost, 'UNION', 'Überstunden-Zuschlag');
      for (const e of aff) e.morale = clamp(e.morale + 4, 0, 100); u.pressure = clamp(u.pressure - 8, 0, 100); u.relation = clamp(u.relation + 3, 0, 100);
      return { ok: true, message: `Zuschlag gezahlt (${Math.round(cost)} €): Moral +4, Druck −8.` };
    }
    u.pressure = clamp(u.pressure + 8, 0, 100); u.relation = clamp(u.relation - 5, 0, 100); return { ok: true, message: 'Zurückgewiesen: Druck +8, Beziehung −5.' };
  }
  if (m.kind === 'DOCS') {
    if (action === 'open') {
      const bad = [...crew.filter((e) => e.exhaustion >= 90).map((e) => `${e.name}: dauerhaft erschöpft`), ...crew.filter((e) => e.employmentType === 'MINIJOB' && e.monthlyEarningsGross > MINIJOB_LIMIT).map((e) => `${e.name}: Minijob-Grenze überschritten`)];
      if (!bad.length) { u.relation = clamp(u.relation + 6, 0, 100); u.pressure = clamp(u.pressure - 4, 0, 100); s.reputation = clamp(s.reputation + 0.5, 0, 100); return { ok: true, message: 'Alles sauber dokumentiert: Beziehung +6, Ruf +0,5.' }; }
      u.relation = clamp(u.relation - 6, 0, 100); u.pressure = clamp(u.pressure + 6, 0, 100); s.reputation = clamp(s.reputation - 1, 0, 100);
      return { ok: true, message: `Mängel entdeckt (${bad.join('; ')}): Beziehung −6, Ruf −1.` };
    }
    u.relation = clamp(u.relation - 10, 0, 100); u.pressure = clamp(u.pressure + 6, 0, 100);
    if (chance(r, 0.3) && s.cash > 150) { spendArea(s, 150, 'EVENTS', 'Ordnungsgeld (Auskunftspflicht)'); return { ok: true, message: 'Verzögert: Beziehung −10 und 150 € Ordnungsgeld.' }; }
    return { ok: true, message: 'Verzögert: Beziehung −10, Druck +6.' };
  }
  if (m.kind === 'STRIKE') {
    const strike = (day: number) => { u.strikeDay = Math.max(s.day + 1, day); u.strikes += 1; };
    if (action === 'negotiate') { raise(STRIKE_RAISE); u.pressure = clamp(u.pressure - 25, 0, 100); u.relation = clamp(u.relation + 4, 0, 100); return { ok: true, message: `Streik abgewendet: +${STRIKE_RAISE.toFixed(2)} €/h (≈ ${monthlyTariffCost(s, STRIKE_RAISE)} €/Monat).` }; }
    if (action === 'mediate') {
      if (s.cash < MEDIATION_FEE) return { ok: false, message: 'Nicht genug Geld für die Schlichtung.' };
      spendArea(s, MEDIATION_FEE, 'UNION', 'Schlichtung (Streik)');
      if (chance(r, 0.65)) { u.pressure = clamp(u.pressure - 15, 0, 100); u.relation = clamp(u.relation + 2, 0, 100); return { ok: true, message: 'Schlichtung erfolgreich: Streik abgewendet.' }; }
      strike(m.expiresDay ?? s.day + 1); return { ok: true, message: `Schlichtung gescheitert: Warnstreik am Tag ${(u.strikeDay ?? 0) + 1}.` };
    }
    strike(m.expiresDay ?? s.day + 1); return { ok: true, message: `Warnstreik am Tag ${(u.strikeDay ?? 0) + 1}: Einsätze fallen aus.` };
  }
  if (m.kind === 'CITY') {
    if (action === 'invite') { s.applicants.push(makeSpecialist(s, r, String(m.data?.firm ?? 'einer Firma'))); u.relation = clamp(u.relation + 8, 0, 100); s.reputation = clamp(s.reputation + 0.5, 0, 100); return { ok: true, message: 'Fachkraft eingeladen: neuer Bewerber im Personal-Tab.' }; }
    return { ok: true, message: 'Zur Kenntnis genommen.' };
  }
  return { ok: false, message: 'Unbekannte Aktion.' };
}
