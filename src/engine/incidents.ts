/**
 * v1.39/v1.40: Krankmeldungen, Unfälle und Zwischenfälle (16 Arten + seltene FKS-Kontrolle). Alle Zufälle per Hash (`iso`) –
 * der Spiel-RNG wird nicht verbraucht, Läufe bleiben je Seed reproduzierbar. Tick einmal je Tageswechsel (`nextDay`),
 * Uhrzeit nur als Anzeige/Protokoll. Auflösung über `events.resolveEvent` (Kind `INCIDENT`). Texte über `incText` (DE/EN/RU).
 */
import type { ActiveContract, Employee, ShiftType } from '../types/game';
import { distOf } from './cityBind';
import type { GameData } from '../types/state';
import type { PendingEvent } from './events';
import { iso } from './dynamics';
import { clamp, mulberry32, pureId } from './rng';
import { absentOf } from './absence';
import { courseGuard } from './training';
import { marketRate } from '../data/catalog';
import { makeContract } from './tenderEngine';
import { generateOffer } from './jobGenerator';
import { it } from './incText';
import { clock, dueToday, opt, timeIn, weighted, workerToday, type Log } from './incCommon';
import { sickTick, sickChance, isSick } from './sickness';
import { accidentTick, resolveAccident } from './accidents';
export { sickChance, isSick, sickTick, timeIn };

export type IncidentKind = 'SICK' | 'SICK_EXT' | 'ACCIDENT' | 'KEY' | 'BREAKDOWN' | 'TRAFFIC' | 'NOTDIENST' | 'SUPPLY'
  | 'ALARM' | 'LOCKED' | 'RESCHEDULE' | 'SITECOMPLAINT' | 'DAMAGE' | 'OUTAGE' | 'PARKING' | 'NOSHOW' | 'LANGUAGE' | 'TEAMFIGHT' | 'EXTRA' | 'FKS';
/** Die 16 Zwischenfall-Arten (5 aus v1.39 + 11 neu) und die seltene FKS-Kontrolle als Zusatz. */
export const INCIDENT_KINDS: IncidentKind[] = ['KEY', 'BREAKDOWN', 'TRAFFIC', 'NOTDIENST', 'SUPPLY', 'ALARM', 'LOCKED', 'RESCHEDULE', 'SITECOMPLAINT', 'DAMAGE', 'OUTAGE', 'PARKING', 'NOSHOW', 'LANGUAGE', 'TEAMFIGHT', 'EXTRA'];
export const INCIDENT = { fromDay: 3, cooldown: 2, chance: 0.12, notdienstGap: 5 };
export const INCIDENT_LABEL: Record<IncidentKind, string> = { SICK: 'Krankmeldung (eAU)', SICK_EXT: 'Folgebescheinigung', ACCIDENT: 'Arbeitsunfall', KEY: 'Schlüssel vergessen', BREAKDOWN: 'Panne / Gerätedefekt', TRAFFIC: 'Stau / Verspätung', NOTDIENST: 'Spontaner Notdienst', SUPPLY: 'Material / schwieriges Objekt', ALARM: 'Alarmanlage ausgelöst', LOCKED: 'Leerfahrt / Objekt gesperrt', RESCHEDULE: 'Kurzfristige Terminverschiebung', SITECOMPLAINT: 'Sofort-Reklamation', DAMAGE: 'Sachschaden beim Kunden', OUTAGE: 'Wasser- oder Stromausfall', PARKING: 'Knöllchen / Parkproblem', NOSHOW: 'Unentschuldigtes Fehlen', LANGUAGE: 'Sprachmissverständnis', TEAMFIGHT: 'Teamkonflikt vor Ort', EXTRA: 'Zusatzwunsch vor Ort', FKS: 'Zoll / FKS-Kontrolle' };
/** Vernünftige Standardwahl für Bot/Auto-Policy. */
export const INCIDENT_BOT: Partial<Record<IncidentKind, string>> = { SICK: 'OK', SICK_EXT: 'OK', ACCIDENT: 'ANZEIGE', KEY: 'BOSS', BREAKDOWN: 'SPARE', TRAFFIC: 'WARN', NOTDIENST: 'DECLINE', SUPPLY: 'EXPRESS', ALARM: 'CODE', LOCKED: 'FEE', RESCHEDULE: 'FEE', SITECOMPLAINT: 'DISCOUNT', DAMAGE: 'INSURANCE', OUTAGE: 'RESCHED', PARKING: 'FAR', NOSHOW: 'COVER', LANGUAGE: 'CLARIFY', TEAMFIGHT: 'MEDIATE', EXTRA: 'PAID', FKS: 'DOCS' };

const OBJECTS = ['eine Vase', 'einen Bildschirm', 'eine Tischplatte', 'eine Glastür', 'einen Teppich'];
const EXTRAS = ['Fenster putzen', 'Küche entfetten', 'Lager aufräumen', 'Teppich absaugen'];
const pickOf = <T,>(a: T[], seed: string): T => a[Math.floor(iso(seed) * a.length)];

export function incidentTick(s: GameData, stage: number, log: Log): void {
  sickTick(s, log);
  accidentTick(s, stage, log);
  if (stage < 2 || s.boss || s.day < INCIDENT.fromDay || s.day - (s.incidentLast ?? -99) < INCIDENT.cooldown) return;
  if ((s.events ?? []).filter((e) => e.kind === 'INCIDENT' && e.incident !== 'SICK' && e.incident !== 'SICK_EXT' && e.incident !== 'ACCIDENT').length >= 1 || (s.events ?? []).length >= 6) return;
  if (iso(`inc|${s.day}`) >= INCIDENT.chance) return;
  const due = s.contracts.filter((c) => dueToday(c, s.day) && !!workerToday(s, c) && !absentOf(workerToday(s, c)!, s.day) && !courseGuard(s, workerToday(s, c)!.id, s.day, 0));
  const bad = s.weather === 'REGEN' || s.weather === 'SCHNEE_FROST' || s.weather === 'STURM_GLAETTE';
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER' && !absentOf(e, s.day));
  type Cand = { w: number; kind: IncidentKind; c?: ActiveContract; subject?: string };
  const cands: Cand[] = [];
  for (const c of due) {
    const w = workerToday(s, c)!; const eff = iso(`pick|${c.id}|${s.day}`) + 0.5; // leichte Streuung zwischen Verträgen
    const add = (kind: IncidentKind, weight: number, subject?: string) => { if (weight > 0) cands.push({ kind, c, subject, w: eff * weight }); };
    add('KEY', 1 + (w.traits.includes('SCHLUESSEL_SCHUSSEL') ? 4 : 0) + (w.shiftsWorked < 25 ? 1.5 : 0));
    add('TRAFFIC', 0.8 + (bad ? 2 : 0) + (!w.hasDrivingLicense && !w.hasOwnCar ? 1.5 : 0));
    add('SUPPLY', 0.6 + (c.offer.pollution === 'STARK' ? 1 : 0) + ((s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 99) < 20 ? 2 : 0));
    const mach = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined;
    if (mach && mach.condition < 45) add('BREAKDOWN', 0.5 + (45 - mach.condition) / 15, mach.id);
    add('ALARM', 0.5); add('LOCKED', 0.5); add('RESCHEDULE', 0.6); add('PARKING', 0.6); add('EXTRA', 0.6);
    add('SITECOMPLAINT', 0.5 + (w.stats.sorgfalt < 55 ? 0.6 : 0)); add('DAMAGE', 0.35 + (w.stats.sorgfalt < 55 ? 0.4 : 0)); add('OUTAGE', 0.3);
    if (w.stats.zuverlaessigkeit < 55 && !courseGuard(s, w.id, s.day)) add('NOSHOW', (60 - w.stats.zuverlaessigkeit) / 8);
    add('LANGUAGE', w.languageLevel === 'KAUM_DEUTSCH' ? 3 : w.languageLevel === 'A2_BASIS' ? 1.6 : 0);
    if (staff.length >= 2) add('TEAMFIGHT', 0.4 * (s.teamClimate < 45 ? 2 : 1), staff.find((e) => e.id !== w.id)?.id);
    if (c.offer.areaM2 >= 1200 || c.offer.serviceType === 'BAUEND') add('FKS', 0.2);
  }
  const veh = s.fleet.filter((v) => v.condition < 45); if (veh.length && due.length) { const v = veh[0]; cands.push({ kind: 'BREAKDOWN', c: due[0], subject: v.id, w: 0.5 + (45 - v.condition) / 15 }); }
  if (s.day - ((s.incidentStats ?? {}).NOTDIENST_DAY ?? -99) >= INCIDENT.notdienstGap && s.setup?.districts?.length) cands.push({ kind: 'NOTDIENST', w: 0.8 });
  const pool = cands.filter((x) => x.kind !== s.incidentLastKind); // nie zweimal dieselbe Art hintereinander
  const pick = weighted(pool, `incpick|${s.day}`); if (!pick) return;
  const ev = buildIncident(s, pick.kind, pick.c, pick.subject); if (!ev) return;
  (s.events ??= []).push(ev); s.incidentLast = s.day; s.incidentLastKind = pick.kind; const st = (s.incidentStats ??= {}); st[pick.kind] = (st[pick.kind] ?? 0) + 1; if (pick.kind === 'NOTDIENST') st.NOTDIENST_DAY = s.day;
  if ((pick.kind === 'LOCKED' || pick.kind === 'NOSHOW') && pick.c) pick.c.skipDay = s.day; // der Einsatz kann heute nicht stattfinden (Antwort kann ihn retten)
  log('WARNING', it('inc.log', { time: clock(ev.atMin ?? 0), title: ev.title }));
}

/** Beträge je Vertrag (Anzeige und Auflösung teilen dieselbe Rechnung). */
export function incAmounts(c: ActiveContract | undefined) {
  const rate = c?.agreedHourlyRateNet ?? 20; const hours = c?.estimatedHoursPerVisit ?? 2;
  return { redo: Math.max(10, Math.round(rate)), disc: Math.max(15, Math.round(rate * hours * 0.08)), fee: clamp(Math.round(rate * 1.5), 25, 60), loss: Math.max(10, Math.round(rate * hours * 0.25)), pay: Math.max(10, Math.round(rate * 0.8)), supply: c ? Math.round(rate * hours * 0.12) : 30 };
}

export function buildIncident(s: GameData, kind: IncidentKind, c: ActiveContract | undefined, subject?: string): PendingEvent | null {
  const day = s.day; const w = c ? workerToday(s, c) : undefined; const slot: ShiftType = c?.offer.requiredShift ?? (['FRUEH', 'TAG', 'SPAET'] as ShiftType[])[Math.floor(iso(`ns|${day}`) * 3)];
  const atMin = timeIn(slot, `at|${kind}|${day}`); const time = clock(atMin); const client = c?.offer.clientName ?? '';
  const base = { id: pureId('ev', `inc|${kind}|${day}`, (s.events ?? []).map((x) => x.id)), kind: 'INCIDENT' as const, incident: kind, createdDay: day, expiresDay: day + 1, atMin, contractId: c?.id, employeeId: w?.id, clientName: client, subjectId: subject };
  const name = w?.name.split(' ')[0] ?? ''; const A = incAmounts(c); const v = { time, name, client };
  const mk = (id: string, vars: Record<string, string | number>, opts: [string, string][], extra: Partial<PendingEvent> = {}): PendingEvent => ({ ...base, ...extra, title: it(`${id}.title`, vars), text: it(`${id}.text`, vars), options: opts.map(([o, h]) => opt(o, it(`${id}.o.${o}`, vars), it(h, vars))) });
  if (kind === 'KEY') return mk('key', v, [['BOSS', 'key.h.BOSS'], ['SEND', 'key.h.SEND'], ['CANCEL', 'key.h.CANCEL']]);
  if (kind === 'BREAKDOWN') { const m = !!s.machines.find((x) => x.id === subject); const id = m ? 'bdm' : 'bdv'; return mk(id, v, [['EXPRESS', 'bd.h.EXPRESS'], ['SPARE', 'bd.h.SPARE'], ['MANUAL', 'bd.h.MANUAL']]); }
  if (kind === 'TRAFFIC') return mk(s.weather === 'SONNE' ? 'trf' : 'trfw', v, [['WARN', 'trf.h.WARN'], ['SHIFT', 'trf.h.SHIFT'], ['RISK', 'trf.h.RISK']]);
  if (kind === 'SUPPLY') return mk('sup', { ...v, amt: A.supply }, [['EXPRESS', 'sup.h.EXPRESS'], ['ALLOWANCE', 'sup.h.ALLOWANCE'], ['DISCOUNT', 'sup.h.DISCOUNT']], { amount: A.supply });
  if (kind === 'NOTDIENST') {
    const ds = s.setup!.districts; const r = mulberry32(Math.floor(iso(`nd|${day}`) * 1e9)); const o0 = generateOffer(r, ds);
    const offer = { ...o0, id: `nd_${day}`, isUrgentNotdienst: true, frequencyPerWeek: 0, requiredShift: slot, requiresRki: false, requiresHeightCert: false, requiresEco: false, title: `Spontaner Notdienst – ${o0.clientName}` };
    const d = distOf(s.setup, offer.districtId); const rate = Math.round(marketRate(offer, d) * 1.45 * 100) / 100;
    const sl = slot === 'FRUEH' ? 'Früh' : slot === 'TAG' ? 'Tag' : 'Abend';
    return { ...base, title: it('nd.title', { client: offer.clientName }), text: it('nd.text', { time, client: offer.clientName, slot: sl, rate: rate.toFixed(0) }), amount: rate, offer, options: [opt('PLAN', it('nd.o.PLAN'), it('nd.h.PLAN')), opt('DECLINE', it('nd.o.DECLINE'), it('nd.h.DECLINE'))] };
  }
  if (kind === 'ALARM') return mk('alm', v, [['WAIT', 'alm.h.WAIT'], ['CODE', 'alm.h.CODE'], ['CALL', 'alm.h.CALL']]);
  if (kind === 'LOCKED') return mk('lck', { ...v, fee: A.fee }, [['FEE', 'lck.h.FEE'], ['FREE', 'lck.h.FREE']], { amount: A.fee });
  if (kind === 'RESCHEDULE') return mk('rsc', v, [['ACCEPT', 'rsc.h.ACCEPT'], ['FEE', 'rsc.h.FEE'], ['DECLINE', 'rsc.h.DECLINE']]);
  if (kind === 'SITECOMPLAINT') return mk('scm', { ...v, redo: A.redo, disc: A.disc }, [['REDO', 'scm.h.REDO'], ['DISCOUNT', 'scm.h.DISCOUNT'], ['REJECT', 'scm.h.REJECT']]);
  if (kind === 'DAMAGE') { const amt = 120 + Math.round(iso(`dmg|${day}`) * 300); const fr = Math.min(150, amt); const what = pickOf(OBJECTS, `dmgw|${day}`); return mk('dmg', { ...v, amt, fr, what }, [['INSURANCE', 'dmg.h.INSURANCE'], ['PAY', 'dmg.h.PAY'], ['DENY', 'dmg.h.DENY']], { amount: amt }); }
  if (kind === 'OUTAGE') { const what = iso(`out|${day}`) < 0.5 ? 'das Wasser' : 'der Strom'; return mk('out', { ...v, what, loss: A.loss }, [['WAIT', 'out.h.WAIT'], ['PARTIAL', 'out.h.PARTIAL'], ['RESCHED', 'out.h.RESCHED']]); }
  if (kind === 'PARKING') return mk('prk', v, [['RISK', 'prk.h.RISK'], ['FAR', 'prk.h.FAR'], ['GARAGE', 'prk.h.GARAGE']]);
  if (kind === 'NOSHOW') return mk('nsh', v, [['COVER', 'nsh.h.COVER'], ['TALK', 'nsh.h.TALK'], ['WARN', 'nsh.h.WARN']]);
  if (kind === 'LANGUAGE') return mk('lng', { ...v, redo: A.redo }, [['CLARIFY', 'lng.h.CLARIFY'], ['REDO', 'lng.h.REDO'], ['IGNORE', 'lng.h.IGNORE']]);
  if (kind === 'TEAMFIGHT') { const b = s.employees.find((e) => e.id === subject); return mk('tfg', { ...v, a: name, b: b?.name.split(' ')[0] ?? 'Kollege' }, [['MEDIATE', 'tfg.h.MEDIATE'], ['SEPARATE', 'tfg.h.SEPARATE'], ['IGNORE', 'tfg.h.IGNORE']]); }
  if (kind === 'EXTRA') { const what = pickOf(EXTRAS, `ext|${day}`); return mk('ext', { ...v, what, pay: A.pay }, [['PAID', 'ext.h.PAID'], ['FREE', 'ext.h.FREE'], ['NO', 'ext.h.NO']]); }
  if (kind === 'FKS') return mk('fks', v, [['DOCS', 'fks.h.DOCS'], ['CALL', 'fks.h.CALL']]);
  return null;
}

type Fx = { cash: (d: number) => void; rep: (d: number) => void; sat: (d: number) => void; morale: (d: number, who?: Employee) => void; parts: string[] };
const tire = (e: Employee | undefined, d: number, parts: string[]) => { if (!e) return; e.exhaustion = clamp(e.exhaustion + d, 0, 100); parts.push(it('fx.exh', { d: `${d >= 0 ? '+' : '−'}${Math.abs(d)}` })); };
/** FKS: Verstöße aus dem echten Zustand (Minijob-Grenze). */
export const fksViolations = (s: GameData): number => s.employees.filter((e) => e.employmentType === 'MINIJOB' && (e.monthlyEarningsGross ?? 0) > 603).length;

export function resolveIncident(s: GameData, ev: PendingEvent, optionId: string, expired: boolean, fx: Fx, r: unknown): void {
  void r; const emp = s.employees.find((e) => e.id === ev.employeeId); const c = s.contracts.find((x) => x.id === ev.contractId); const kind = ev.incident;
  if (kind === 'SICK' || kind === 'SICK_EXT') { fx.parts.push(it('fx.ack')); return; }
  if (kind === 'ACCIDENT') { resolveAccident(s, ev, optionId, expired, fx); return; }
  const founder = s.employees.find((e) => e.employmentType === 'INHABER'); const A = incAmounts(c);
  const skip = () => { if (c) c.skipDay = s.day; };
  if (expired) { // keine Reaktion: schlechteste Wahl, der Einsatz lief ohne Lösung
    if (kind === 'KEY') { fx.sat(-8); fx.rep(-0.4); fx.morale(-4); }
    else if (kind === 'BREAKDOWN') { tire(emp, 14, fx.parts); fx.sat(-6); }
    else if (kind === 'TRAFFIC') { fx.sat(-6); fx.rep(-0.3); }
    else if (kind === 'SUPPLY') { fx.sat(-6); }
    else if (kind === 'ALARM') { fx.sat(-5); fx.rep(-0.2); }
    else if (kind === 'LOCKED') { fx.cash(-15); fx.sat(-4); }
    else if (kind === 'RESCHEDULE') { fx.sat(-5); fx.rep(-0.2); }
    else if (kind === 'SITECOMPLAINT') { fx.sat(-8); fx.rep(-0.5); }
    else if (kind === 'DAMAGE') { fx.sat(-12); fx.rep(-1); }
    else if (kind === 'OUTAGE') { tire(emp, 4, fx.parts); fx.sat(-2); }
    else if (kind === 'PARKING') { fx.cash(-35); }
    else if (kind === 'NOSHOW') { fx.sat(-6); fx.rep(-0.3); if (emp) emp.loyalty = clamp(emp.loyalty - 3, 0, 100); }
    else if (kind === 'LANGUAGE') { fx.sat(-8); }
    else if (kind === 'TEAMFIGHT') { s.teamClimate = clamp(s.teamClimate - 4, 0, 100); fx.morale(-5); }
    else if (kind === 'EXTRA') { fx.sat(-2); }
    else if (kind === 'FKS') { const v = fksViolations(s); if (v > 0) fx.cash(-Math.round(450 * v)); fx.rep(-0.3); }
    else fx.parts.push(it('fx.miss'));
    return;
  }
  if (kind === 'KEY') {
    if (optionId === 'BOSS') { tire(founder, 14, fx.parts); s.founder.stressLevel = clamp(s.founder.stressLevel + 2, 0, 100); }
    else if (optionId === 'SEND') { fx.cash(-15); const other = s.employees.find((e) => e.id !== ev.employeeId && e.employmentType !== 'INHABER' && !absentOf(e, s.day)) ?? founder; tire(other, 8, fx.parts); }
    else { fx.cash(-60); fx.sat(-10); fx.rep(-0.5); skip(); fx.parts.push(it('fx.cancelled')); }
  } else if (kind === 'BREAKDOWN') {
    const m = s.machines.find((x) => x.id === ev.subjectId); const v = s.fleet.find((x) => x.id === ev.subjectId);
    if (optionId === 'EXPRESS') { fx.cash(-180); if (m) m.condition = Math.max(m.condition, 85); if (v) v.condition = Math.max(v.condition, 85); fx.parts.push(it('fx.repaired')); }
    else if (optionId === 'SPARE') { fx.cash(-60); tire(emp, 6, fx.parts); }
    else { tire(emp, 14, fx.parts); fx.sat(-4); }
  } else if (kind === 'TRAFFIC') {
    if (optionId === 'WARN') { fx.sat(1); }
    else if (optionId === 'SHIFT') { fx.cash(-10); tire(emp, 5, fx.parts); }
    else if (iso(`late|${ev.id}`) < 0.5) { fx.sat(-10); fx.rep(-0.4); } else fx.parts.push(it('fx.fine'));
  } else if (kind === 'SUPPLY') {
    if (optionId === 'EXPRESS') fx.cash(-45);
    else if (optionId === 'ALLOWANCE') { fx.cash(-35); fx.morale(6); if (emp) emp.loyalty = clamp(emp.loyalty + 2, 0, 100); fx.parts.push(it('fx.loyal')); }
    else { fx.cash(-(ev.amount ?? 30)); fx.sat(3); }
  } else if (kind === 'NOTDIENST') {
    if (optionId === 'PLAN' && ev.offer) {
      const d = (s.setup?.districts ?? []).find((x) => x.id === ev.offer!.districtId); const rate = ev.amount ?? Math.round(marketRate(ev.offer, d) * 1.45 * 100) / 100;
      const con = makeContract(s, ev.offer, { pricingPackage: 'NOTDIENST_EXPRESS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: '', machineId: null, scheduledDays: [], effectiveRate: rate });
      con.assignedEmployeeId = ''; con.plannedDay = s.day; s.contracts.push(con); fx.parts.push(it('fx.nd'));
    }
  } else if (kind === 'ALARM') {
    if (optionId === 'WAIT') { tire(emp, 4, fx.parts); fx.sat(-3); } else if (optionId === 'CODE') { tire(founder, 5, fx.parts); fx.sat(1); } else fx.cash(-45);
  } else if (kind === 'LOCKED') {
    skip(); if (optionId === 'FEE') { fx.cash(ev.amount ?? A.fee); fx.sat(-6); } else { fx.cash(-15); fx.sat(2); }
  } else if (kind === 'RESCHEDULE') {
    if (optionId === 'ACCEPT') { skip(); fx.sat(4); } else if (optionId === 'FEE') { skip(); fx.cash(25); fx.sat(-1); } else { fx.sat(-5); fx.rep(-0.2); }
  } else if (kind === 'SITECOMPLAINT') {
    if (optionId === 'REDO') { fx.cash(-A.redo); tire(emp, 8, fx.parts); fx.sat(4); } else if (optionId === 'DISCOUNT') { fx.cash(-A.disc); fx.sat(2); } else { fx.sat(-8); fx.rep(-0.5); }
  } else if (kind === 'DAMAGE') {
    const amt = ev.amount ?? 200;
    if (optionId === 'INSURANCE') { fx.cash(-Math.min(150, amt)); fx.parts.push(it('fx.ins')); } else if (optionId === 'PAY') { fx.cash(-amt); fx.sat(3); } else { fx.sat(-12); fx.rep(-1); fx.parts.push(it('fx.claim')); }
  } else if (kind === 'OUTAGE') {
    if (optionId === 'WAIT') { tire(emp, 4, fx.parts); fx.sat(-2); } else if (optionId === 'PARTIAL') { fx.cash(-A.loss); fx.sat(-2); } else { skip(); fx.sat(1); }
  } else if (kind === 'PARKING') {
    if (optionId === 'RISK') { if (iso(`knoe|${ev.id}`) < 0.5) fx.cash(-35); else fx.parts.push(it('fx.fine')); } else if (optionId === 'FAR') tire(emp, 4, fx.parts); else fx.cash(-12);
  } else if (kind === 'NOSHOW') {
    if (optionId === 'COVER') { if (c && c.skipDay === s.day) c.skipDay = undefined; tire(founder, 16, fx.parts); }
    else if (optionId === 'TALK') { fx.morale(2); if (emp) emp.loyalty = clamp(emp.loyalty + 2, 0, 100); fx.parts.push(it('fx.talk')); }
    else { if (emp) { (emp.discipline ??= []).push({ day: s.day, kind: 'ABMAHNUNG', reason: 'Unentschuldigtes Fehlen', valid: true }); emp.warningsCount = (emp.warningsCount ?? 0) + 1; emp.loyalty = clamp(emp.loyalty - 3, 0, 100); } fx.morale(-6); fx.parts.push(it('fx.warn')); }
  } else if (kind === 'LANGUAGE') {
    if (optionId === 'CLARIFY') { tire(founder, 4, fx.parts); fx.sat(2); } else if (optionId === 'REDO') { fx.cash(-A.redo); tire(emp, 6, fx.parts); } else { fx.sat(-8); }
  } else if (kind === 'TEAMFIGHT') {
    const b = s.employees.find((e) => e.id === ev.subjectId);
    if (optionId === 'MEDIATE') { tire(founder, 6, fx.parts); s.teamClimate = clamp(s.teamClimate + 2, 0, 100); fx.parts.push(it('fx.climate')); }
    else if (optionId === 'SEPARATE') fx.cash(-20); else { s.teamClimate = clamp(s.teamClimate - 4, 0, 100); fx.morale(-5); if (b) fx.morale(-5, b); }
  } else if (kind === 'EXTRA') {
    if (optionId === 'PAID') { fx.cash(A.pay); tire(emp, 6, fx.parts); if (iso(`delay|${ev.id}`) < 0.3) { fx.sat(-3); fx.parts.push(it('fx.delay')); } }
    else if (optionId === 'FREE') { fx.sat(6); tire(emp, 5, fx.parts); } else fx.sat(-2);
  } else if (kind === 'FKS') {
    const v = fksViolations(s);
    if (optionId === 'CALL') { fx.cash(-60); if (v > 0) { fx.cash(-150 * v); fx.rep(-0.4); } else fx.parts.push(it('fx.clean')); }
    else if (v > 0) { fx.cash(-300 * v); fx.rep(-1); fx.parts.push(it('fx.fks')); } else { fx.rep(0.2); fx.parts.push(it('fx.clean')); }
  }
}
