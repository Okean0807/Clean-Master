/**
 * v1.40: Krankmeldungen als eAU – der Arbeitgeber sieht NIE eine Diagnose, nur „arbeitsunfähig bis …“.
 * Typen: KURZ (1–3 T), STANDARD (4–10 T, ~35 % mit Folgebescheinigung +5–14 T), LANG (21–50 T, selten).
 * Entgeltfortzahlung 42 Tage (Journal SICK_PAY), U1-Erstattung 80 % bei ≤ 30 Beschäftigten (U1_REFUND), danach Krankengeld
 * der Kasse (Firma zahlt nichts, der Slot braucht trotzdem Ersatz). Kind krank: Kinderkrankengeld, keine Lohnfortzahlung.
 * Alle Zufälle per Hash (`iso`) – Spiel-RNG unberührt.
 */
import { coldSickFactor } from './season';
import { plannedId } from './rotationCore';
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { iso } from './dynamics';
import { seasonOf } from './season';
import { absentOf } from './absence';
import { book } from './ledger';
import { pureId } from './rng';
import { fmtDate } from './realCalendar';
import { it } from './incText';
import { clock, dailyHours, dueToday, type Log } from './incCommon';

export type SickType = 'KURZ' | 'STANDARD' | 'LANG';
export const SICK = { sickBase: 0.005, sickCap: 0.08, maxSickShare: 0.4, kindBase: 0.006, kurz: [1, 3], std: [4, 10], lang: [21, 50], folgeChance: 0.35, folge: [5, 14], efzDays: 42, u1Rate: 0.8, u1MaxStaff: 30 } as const;

export interface SickParts { p: number; exh: number; rel: number; season: number; climate: number; morale: number }
/** Tageswahrscheinlichkeit einer Krankmeldung (reine Funktion, für UI-Hinweise und Tests). */
export function sickChance(s: GameData, e: Employee): SickParts {
  const exh = 1 + Math.max(0, e.exhaustion - 50) / 25;
  const rel = e.stats.zuverlaessigkeit < 60 ? 1 + (60 - e.stats.zuverlaessigkeit) / 100 : 1;
  const season = ({ HERBST: 1.3, WINTER: 1.7, FRUEHLING: 1, SOMMER: 0.8 } as const)[seasonOf(s.day)] * coldSickFactor(s.day); // v1.53: Kältewelle
  const climate = s.teamClimate < 45 ? 1.3 : 1; const morale = e.morale < 40 ? 1.2 : 1;
  return { p: Math.min(SICK.sickCap, SICK.sickBase * exh * rel * season * climate * morale), exh, rel, season, climate, morale };
}
export const isSick = (e: Employee, day: number): boolean => e.sickFrom !== undefined && e.sickUntil !== undefined && day >= e.sickFrom && day <= e.sickUntil;

/** Art, Dauer und geplante Folgebescheinigung – deterministisch aus Ermüdung, Saison, Moral, Alter. */
export function sickPlan(s: GameData, e: Employee, day = s.day): { type: SickType; dur: number; ext: number } {
  const season = seasonOf(day);
  const risk = Math.min(0.5, Math.max(0, (e.exhaustion - 50) / 100)) + (season === 'WINTER' || season === 'HERBST' ? 0.08 : 0) + (e.age >= 50 ? 0.1 : 0) + (e.morale < 40 ? 0.08 : 0) + (s.teamClimate < 45 ? 0.05 : 0);
  const r = iso(`stype|${e.id}|${day}`); const pLang = 0.02 + risk * 0.08; const pStd = 0.35 + risk * 0.6;
  const type: SickType = r < pLang ? 'LANG' : r < pLang + pStd ? 'STANDARD' : 'KURZ';
  const [a, b] = type === 'KURZ' ? SICK.kurz : type === 'STANDARD' ? SICK.std : SICK.lang;
  const dur = a + Math.floor(iso(`sd|${e.id}|${day}`) * (b - a + 1));
  const ext = type === 'STANDARD' && iso(`sx|${e.id}|${day}`) < SICK.folgeChance ? SICK.folge[0] + Math.floor(iso(`sxd|${e.id}|${day}`) * (SICK.folge[1] - SICK.folge[0] + 1)) : 0;
  return { type, dur, ext };
}

const staffCount = (s: GameData) => s.employees.filter((e) => e.employmentType !== 'INHABER').length;
/** Entgeltfortzahlung eines Tages (+ U1-Erstattung). Nur Werktage, nicht im Objektleiter-Modus. Gibt den Bruttobetrag zurück. */
export function payAbsenceDay(s: GameData, e: Employee, why: string): number {
  if (s.boss || s.day % 7 >= 5) return 0;
  const h = dailyHours(e); const gross = Math.round(h * e.hourlyGross * 100) / 100; if (gross <= 0) return 0;
  s.cash -= gross; book(s, 'SICK_PAY', -gross, why); e.monthlySickHours = (e.monthlySickHours ?? 0) + h;
  if (staffCount(s) <= SICK.u1MaxStaff) { const back = Math.round(gross * SICK.u1Rate * 100) / 100; s.cash += back; book(s, 'U1_REFUND', back, 'U1-Erstattung (Krankenkasse)'); }
  return gross;
}
/** Krankengeld statt Lohnfortzahlung ab dem 43. Tag. */
export const onKrankengeld = (e: Employee, day: number): boolean => e.sickType === 'LANG' && e.sickCase !== undefined && day - e.sickCase >= SICK.efzDays;

export function sickTick(s: GameData, log: Log): void {
  if (s.day < 2) return;
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  for (const e of staff) if (e.sickUntil !== undefined && e.sickUntil < s.day) { e.sickFrom = undefined; e.sickUntil = undefined; e.sickKind = undefined; e.sickType = undefined; e.sickCase = undefined; e.sickExt = undefined; e.sickFolge = undefined; }
  const affectedOf = (e: Employee, from: number, to: number) => s.contracts.filter((c) => { for (let d = from; d <= to; d++) if (dueToday(c, d) && plannedId(c, d) === e.id) return true; return false; });
  const who = (list: ReturnType<typeof affectedOf>) => list.map((c) => c.offer.clientName).slice(0, 3).join(', ');
  const push = (e: Employee, id: string, title: string, text: string, at: number, exp: number) => (s.events ??= []).push({ id: pureId('ev', `${id}|${e.id}|${s.day}`, s.events.map((x) => x.id)), kind: 'INCIDENT', incident: id.startsWith('folge') ? 'SICK_EXT' : 'SICK', atMin: at, title, text, createdDay: s.day, expiresDay: exp, employeeId: e.id, options: [{ id: 'OK', label: it('sick.ok'), hint: it('sick.ok.h') }] });
  // Folgebescheinigung am letzten Tag der laufenden eAU
  for (const e of staff) {
    if (!isSick(e, s.day) || !e.sickExt || e.sickUntil !== s.day || e.sickFolge) continue;
    const n = e.sickExt; e.sickUntil = s.day + n; e.sickFolge = 1; e.sickExt = undefined;
    const at = Math.round((6 * 60 + iso(`fl|${e.id}|${s.day}`) * 120) / 5) * 5; const aff = affectedOf(e, s.day + 1, e.sickUntil);
    log(aff.length ? 'DANGER' : 'WARNING', it('folge.log', { name: e.name, until: fmtDate(e.sickUntil), n }));
    if (aff.length) push(e, 'folge', it('folge.title', { name: e.name }), it('folge.text', { time: clock(at), name: e.name, until: fmtDate(e.sickUntil), n, who: who(aff) }), at, s.day + 2);
  }
  // Langzeit: ab Tag 43 Krankengeld
  for (const e of staff) if (isSick(e, s.day) && e.sickType === 'LANG' && e.sickCase !== undefined && s.day - e.sickCase === SICK.efzDays) log('WARNING', it('krg.log', { name: e.name }));
  // laufende Fälle: Entgeltfortzahlung
  for (const e of staff) if (isSick(e, s.day) && e.sickKind !== 'KIND' && !onKrankengeld(e, s.day)) payAbsenceDay(s, e, 'Entgeltfortzahlung (Krankheit)');
  // neue Fälle
  let sick = staff.filter((e) => isSick(e, s.day) || absentOf(e, s.day) === 'ARBEITSUNFALL').length;
  for (const e of staff) {
    if (sick >= Math.max(1, Math.floor(staff.length * SICK.maxSickShare))) break;
    if (isSick(e, s.day) || absentOf(e, s.day)) continue;
    const parts = sickChance(s, e); const roll = iso(`sick|${e.id}|${s.day}`);
    let kind: 'KRANK' | 'KIND' | null = roll < parts.p ? 'KRANK' : null;
    if (!kind && e.hasFamily && e.childrenCount > 0 && iso(`kind|${e.id}|${s.day}`) < SICK.kindBase * Math.min(2, e.childrenCount)) kind = 'KIND';
    if (!kind) continue;
    const plan = kind === 'KIND' ? { type: 'KURZ' as SickType, dur: 1, ext: 0 } : sickPlan(s, e);
    e.sickFrom = s.day; e.sickUntil = s.day + plan.dur - 1; e.sickKind = kind; e.sickType = plan.type; e.sickCase = s.day; e.sickExt = plan.ext || undefined; e.sickFolge = 0; sick += 1;
    const at = Math.round((5 * 60 + 30 + iso(`st|${e.id}|${s.day}`) * 60) / 5) * 5; const when = clock(at);
    const aff = affectedOf(e, s.day, e.sickUntil); const n = plan.dur; const until = fmtDate(e.sickUntil);
    if (kind === 'KIND') log(aff.length ? 'DANGER' : 'INFO', aff.length ? it('kind.log.need', { time: when, name: e.name, m: aff.length }) : it('kind.log', { time: when, name: e.name }));
    else log(aff.length ? 'DANGER' : 'INFO', aff.length ? it('sick.log.need', { time: when, name: e.name, until, n, m: aff.length }) : it('sick.log', { time: when, name: e.name, until, n }));
    if (aff.length) {
      if (kind === 'KIND') push(e, 'sick', it('kind.title', { name: e.name }), it('kind.text', { time: when, name: e.name, until, who: who(aff) }), at, s.day + 2);
      else push(e, 'sick', it(plan.type === 'LANG' ? 'sick.title.long' : 'sick.title', { name: e.name }), it(plan.type === 'LANG' ? 'sick.text.long' : 'sick.text', { time: when, name: e.name, until, n, who: who(aff) }), at, s.day + 2);
    }
  }
}
