/**
 * v1.39: Krankmeldungen und Zwischenfälle. Alle Zufälle per Hash (`iso`) – der Spiel-RNG wird nicht verbraucht,
 * Läufe bleiben je Seed reproduzierbar. Tick einmal je Tageswechsel (`nextDay`), Uhrzeit nur als Anzeige/Protokoll.
 * Auflösung läuft über `events.resolveEvent` (Kind `INCIDENT`).
 */
import type { ActiveContract, Employee, ShiftType } from '../types/game';
import type { GameData } from '../types/state';
import type { PendingEvent, EventOption } from './events';
import { iso } from './dynamics';
import { seasonOf } from './season';
import { clamp } from './rng';
import { oneOffDay } from './planDue';
import { absentOf } from './absence';
import { fmtClock, SLOT_RANGE } from './clock';
import { marketRate } from '../data/catalog';
import { makeContract } from './tenderEngine';
import { generateOffer } from './jobGenerator';
import { mulberry32 } from './rng';
import { book } from './ledger';
import { pureId } from './rng';

export type IncidentKind = 'SICK' | 'KEY' | 'BREAKDOWN' | 'TRAFFIC' | 'NOTDIENST' | 'SUPPLY';
type Log = (t: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', x: string) => void;
export const INCIDENT = { fromDay: 3, cooldown: 2, chance: 0.1, sickBase: 0.01, sickCap: 0.12, maxSickShare: 0.4, kindBase: 0.006, notdienstGap: 5 };
export const INCIDENT_LABEL: Record<IncidentKind, string> = { SICK: 'Krankmeldung', KEY: 'Schlüssel vergessen', BREAKDOWN: 'Panne / Gerätedefekt', TRAFFIC: 'Stau / Verspätung', NOTDIENST: 'Spontaner Notdienst', SUPPLY: 'Material / schwieriges Objekt' };

const dueToday = (c: ActiveContract, day: number): boolean => !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? oneOffDay(c, day) === day : c.scheduledDays.includes(day % 7));
const workerToday = (s: GameData, c: ActiveContract): Employee | undefined => s.employees.find((e) => e.id === (c.subs?.[s.day] || c.assignedEmployeeId));
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
/** Uhrzeit des Ereignisses innerhalb des Slots (Hash). */
export const timeIn = (slot: ShiftType, seed: string): number => { const [a, b] = SLOT_RANGE[slot]; return Math.round((a + 15 + iso(seed) * (b - a - 45)) / 5) * 5; };

// ---------- Krankmeldungen ----------
export interface SickParts { p: number; exh: number; rel: number; season: number; climate: number; morale: number }
/** Tageswahrscheinlichkeit einer Krankmeldung (reine Funktion, für UI-Hinweise und Tests). */
export function sickChance(s: GameData, e: Employee): SickParts {
  const exh = 1 + Math.max(0, e.exhaustion - 50) / 25;
  const rel = e.stats.zuverlaessigkeit < 60 ? 1 + (60 - e.stats.zuverlaessigkeit) / 100 : 1;
  const season = ({ HERBST: 1.3, WINTER: 1.7, FRUEHLING: 1, SOMMER: 0.8 } as const)[seasonOf(s.day)];
  const climate = s.teamClimate < 45 ? 1.3 : 1; const morale = e.morale < 40 ? 1.2 : 1;
  return { p: Math.min(INCIDENT.sickCap, INCIDENT.sickBase * exh * rel * season * climate * morale), exh, rel, season, climate, morale };
}
const SICK_DAYS = [1, 1, 1, 2, 2, 2, 3, 3, 4, 5]; // Verteilung 1–5 Tage (Hash-Index)
export const isSick = (e: Employee, day: number): boolean => e.sickFrom !== undefined && e.sickUntil !== undefined && day >= e.sickFrom && day <= e.sickUntil;

export function sickTick(s: GameData, log: Log): void {
  if (s.day < 2) return;
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  for (const e of staff) if (e.sickUntil !== undefined && e.sickUntil < s.day) { e.sickFrom = undefined; e.sickUntil = undefined; e.sickKind = undefined; }
  const sickNow = staff.filter((e) => isSick(e, s.day)).length;
  let sick = sickNow;
  for (const e of staff) {
    if (sick >= Math.max(1, Math.floor(staff.length * INCIDENT.maxSickShare))) break;
    if (isSick(e, s.day) || absentOf(e, s.day)) continue;
    const parts = sickChance(s, e); const roll = iso(`sick|${e.id}|${s.day}`);
    let kind: 'KRANK' | 'KIND' | null = roll < parts.p ? 'KRANK' : null;
    if (!kind && e.hasFamily && e.childrenCount > 0 && iso(`kind|${e.id}|${s.day}`) < INCIDENT.kindBase * Math.min(2, e.childrenCount)) kind = 'KIND';
    if (!kind) continue;
    const dur = kind === 'KIND' ? 1 : SICK_DAYS[Math.floor(iso(`sd|${e.id}|${s.day}`) * SICK_DAYS.length)];
    e.sickFrom = s.day; e.sickUntil = s.day + dur - 1; e.sickKind = kind; sick += 1;
    const at = Math.round((5 * 60 + 30 + iso(`st|${e.id}|${s.day}`) * 60) / 5) * 5; const when = fmtClock(at);
    const affected = s.contracts.filter((c) => { for (let d = s.day; d <= e.sickUntil!; d++) if (dueToday(c, d) && (c.subs?.[d] || c.assignedEmployeeId) === e.id) return true; return false; });
    const why = kind === 'KIND' ? 'Kind krank – Betreuung nötig' : 'krank gemeldet';
    log(affected.length ? 'DANGER' : 'INFO', `🤒 ${when} · ${e.name} ${why} (${dur} Tag${dur > 1 ? 'e' : ''}).${affected.length ? ` ${affected.length} Einsatz/Einsätze brauchen eine Vertretung.` : ''}`);
    if (affected.length) (s.events ??= []).push({ id: pureId('ev', `sick|${e.id}|${s.day}`, s.events.map((x) => x.id)), kind: 'INCIDENT', incident: 'SICK', atMin: at, title: `🤒 ${e.name}: ${kind === 'KIND' ? 'Kind krank' : 'Krankmeldung'}`, text: `${when} Uhr: ${e.name} ${why} – ${dur} Tag${dur > 1 ? 'e' : ''} (bis ${s.day + dur}). ${affected.map((c) => c.offer.clientName).slice(0, 3).join(', ')} brauchen eine Vertretung. Im Kalender siehst du die betroffenen Slots (⚠️ Vertretung nötig).`, createdDay: s.day, expiresDay: s.day + 2, employeeId: e.id, options: [{ id: 'OK', label: 'Verstanden – Vertretung suchen', hint: 'Kalender: „Vertretung zuweisen“' }] });
  }
}

// ---------- Zwischenfälle ----------
const opt = (id: string, label: string, hint: string): EventOption => ({ id, label, hint });
function weighted<T extends { w: number }>(items: T[], seed: string): T | null { const tot = items.reduce((a, b) => a + b.w, 0); if (tot <= 0) return null; let x = iso(seed) * tot; for (const it of items) { x -= it.w; if (x < 0) return it; } return items[items.length - 1]; }

export function incidentTick(s: GameData, stage: number, log: Log): void {
  sickTick(s, log);
  if (stage < 2 || s.boss || s.day < INCIDENT.fromDay || s.day - (s.incidentLast ?? -99) < INCIDENT.cooldown) return;
  if ((s.events ?? []).filter((e) => e.kind === 'INCIDENT' && e.incident !== 'SICK').length >= 1 || (s.events ?? []).length >= 6) return;
  if (iso(`inc|${s.day}`) >= INCIDENT.chance) return;
  const due = s.contracts.filter((c) => dueToday(c, s.day) && !!workerToday(s, c) && !absentOf(workerToday(s, c)!, s.day));
  const bad = s.weather === 'REGEN' || s.weather === 'SCHNEE_FROST' || s.weather === 'STURM_GLAETTE';
  type Cand = { w: number; kind: IncidentKind; c?: ActiveContract; subject?: string };
  const cands: Cand[] = [];
  for (const c of due) {
    const w = workerToday(s, c)!; const eff = iso(`pick|${c.id}|${s.day}`) + 0.5; // leichte Streuung zwischen Verträgen
    cands.push({ kind: 'KEY', c, w: eff * (1 + (w.traits.includes('SCHLUESSEL_SCHUSSEL') ? 4 : 0) + (w.shiftsWorked < 25 ? 1.5 : 0)) });
    cands.push({ kind: 'TRAFFIC', c, w: eff * (0.8 + (bad ? 2 : 0) + (!w.hasDrivingLicense && !w.hasOwnCar ? 1.5 : 0)) });
    cands.push({ kind: 'SUPPLY', c, w: eff * (0.6 + (c.offer.pollution === 'STARK' ? 1 : 0) + ((s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 99) < 20 ? 2 : 0)) });
    const mach = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined;
    if (mach && mach.condition < 45) cands.push({ kind: 'BREAKDOWN', c, subject: mach.id, w: eff * (0.5 + (45 - mach.condition) / 15) });
  }
  const veh = s.fleet.filter((v) => v.condition < 45); if (veh.length && due.length) { const v = veh[0]; cands.push({ kind: 'BREAKDOWN', c: due[0], subject: v.id, w: 0.5 + (45 - v.condition) / 15 }); }
  if (s.day - ((s.incidentStats ?? {}).NOTDIENST_DAY ?? -99) >= INCIDENT.notdienstGap && s.setup?.districts?.length) cands.push({ kind: 'NOTDIENST', w: 0.8 });
  const pick = weighted(cands, `incpick|${s.day}`); if (!pick) return;
  const ev = buildIncident(s, pick.kind, pick.c, pick.subject); if (!ev) return;
  (s.events ??= []).push(ev); s.incidentLast = s.day; const st = (s.incidentStats ??= {}); st[pick.kind] = (st[pick.kind] ?? 0) + 1; if (pick.kind === 'NOTDIENST') st.NOTDIENST_DAY = s.day;
  log('WARNING', `⏱ ${fmtClock(ev.atMin ?? 0)} · ${ev.title}`);
}

export function buildIncident(s: GameData, kind: IncidentKind, c: ActiveContract | undefined, subject?: string): PendingEvent | null {
  const day = s.day; const w = c ? workerToday(s, c) : undefined; const slot: ShiftType = c?.offer.requiredShift ?? (['FRUEH', 'TAG', 'SPAET'] as ShiftType[])[Math.floor(iso(`ns|${day}`) * 3)];
  const atMin = timeIn(slot, `at|${kind}|${day}`); const when = fmtClock(atMin); const client = c?.offer.clientName ?? '';
  const base = { id: pureId('ev', `inc|${kind}|${day}`, (s.events ?? []).map((x) => x.id)), kind: 'INCIDENT' as const, incident: kind, createdDay: day, expiresDay: day + 1, atMin, contractId: c?.id, employeeId: w?.id, clientName: client, subjectId: subject };
  const name = w?.name.split(' ')[0] ?? '';
  if (kind === 'KEY') return { ...base, title: `🔑 Schlüssel vergessen – ${client}`, text: `${when} Uhr: ${name} steht vor ${client} – der Schlüssel liegt noch im Büro. Der Kunde wartet.`, options: [opt('BOSS', 'Ich bringe den Ersatzschlüssel', 'Gründer +14 Erschöpfung, Kunde bleibt zufrieden'), opt('SEND', 'Kollegen schicken', '−15 € Fahrt, jemand anderes +8 Erschöpfung'), opt('CANCEL', 'Einsatz heute absagen', '−60 € Entschädigung, Kunde −10, Ruf −0,5')] };
  if (kind === 'BREAKDOWN') { const mach = s.machines.find((m) => m.id === subject); const what = mach ? 'Das Gerät' : 'Das Fahrzeug'; return { ...base, title: `🛠 ${mach ? 'Gerätedefekt' : 'Fahrzeugpanne'} – ${client}`, text: `${when} Uhr: ${what} fällt aus (Zustand schlecht) – ${name} steckt bei ${client} fest.`, options: [opt('EXPRESS', 'Express-Service', '−180 €, Zustand wieder gut, Schicht gerettet'), opt('SPARE', mach ? 'Ersatzgerät leihen' : 'Leihwagen nehmen', '−60 €, etwas Zeit verloren (+6 Erschöpfung)'), opt('MANUAL', mach ? 'Per Hand weiterarbeiten' : 'Mit Bahn/Bus weiter', '+14 Erschöpfung, Kunde −4')] }; }
  if (kind === 'TRAFFIC') return { ...base, title: `🚦 Stau / Verspätung – ${client}`, text: `${when} Uhr: ${name} steckt im Stau${s.weather === 'SONNE' ? '' : ' (schlechtes Wetter)'} – ca. 30–60 Minuten Verspätung bei ${client}.`, options: [opt('WARN', 'Kunden vorwarnen', 'kostenlos, Kunde zeigt Verständnis'), opt('SHIFT', 'Arbeit umverteilen', '−10 €, +5 Erschöpfung'), opt('RISK', 'Einfach durchziehen', 'Risiko für Beschwerde (Kunde −10, Ruf −0,4)')] };
  if (kind === 'SUPPLY') { const amt = c ? Math.round(c.agreedHourlyRateNet * c.estimatedHoursPerVisit * 0.12) : 30; return { ...base, title: `🧴 Schwieriges Objekt – ${client}`, text: `${when} Uhr: Bei ${client} ist die Verschmutzung ungewöhnlich stark, das Konzentrat reicht nicht. ${name} fragt nach Lösungen.`, amount: amt, options: [opt('EXPRESS', 'Express-Lieferung bestellen', '−45 €, Qualität gesichert'), opt('ALLOWANCE', 'Erschwerniszulage zahlen', '−35 €, Moral +6, Treue +2'), opt('DISCOUNT', 'Kunden Preisnachlass geben', `−${amt} €, Kunde +3`)] }; }
  if (kind === 'NOTDIENST') {
    const ds = s.setup!.districts; const r = mulberry32(Math.floor(iso(`nd|${day}`) * 1e9)); const o0 = generateOffer(r, ds);
    const offer = { ...o0, id: `nd_${day}`, isUrgentNotdienst: true, frequencyPerWeek: 0, requiredShift: slot, requiresRki: false, requiresHeightCert: false, requiresEco: false, title: `Spontaner Notdienst – ${o0.clientName}` };
    const d = s.setup!.districts.find((x) => x.id === offer.districtId); const rate = Math.round(marketRate(offer, d) * 1.45 * 100) / 100;
    return { ...base, title: `🚨 Spontaner Notdienst – ${offer.clientName}`, text: `${when} Uhr: ${offer.clientName} braucht heute noch Hilfe (${slot === 'FRUEH' ? 'Früh' : slot === 'TAG' ? 'Tag' : 'Abend'}) – ca. ${rate.toFixed(0)} €/h netto, Eilzuschlag inklusive.`, amount: rate, offer, options: [opt('PLAN', 'Annehmen & im Kalender planen', 'Auftrag wird angelegt, Planer öffnet sich'), opt('DECLINE', 'Ablehnen', 'keine Folgen')] };
  }
  return null;
}

type Fx = { cash: (d: number) => void; rep: (d: number) => void; sat: (d: number) => void; morale: (d: number, who?: Employee) => void; parts: string[] };
const tire = (e: Employee | undefined, d: number, parts: string[]) => { if (!e) return; e.exhaustion = clamp(e.exhaustion + d, 0, 100); parts.push(`Erschöpfung ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
export function resolveIncident(s: GameData, ev: PendingEvent, optionId: string, expired: boolean, fx: Fx, r: unknown): void {
  void r; const emp = s.employees.find((e) => e.id === ev.employeeId); const c = s.contracts.find((x) => x.id === ev.contractId); const kind = ev.incident;
  if (kind === 'SICK') { fx.parts.push('zur Kenntnis genommen'); return; }
  if (expired) { // keine Reaktion: schlechteste Wahl, der Einsatz lief ohne Lösung
    if (kind === 'KEY') { fx.sat(-8); fx.rep(-0.4); fx.morale(-4); }
    else if (kind === 'BREAKDOWN') { tire(emp, 14, fx.parts); fx.sat(-6); }
    else if (kind === 'TRAFFIC') { fx.sat(-6); fx.rep(-0.3); }
    else if (kind === 'SUPPLY') { fx.sat(-6); }
    else fx.parts.push('Chance verpasst');
    return;
  }
  const founder = s.employees.find((e) => e.employmentType === 'INHABER');
  if (kind === 'KEY') {
    if (optionId === 'BOSS') { tire(founder, 14, fx.parts); s.founder.stressLevel = clamp(s.founder.stressLevel + 2, 0, 100); }
    else if (optionId === 'SEND') { fx.cash(-15); const other = s.employees.find((e) => e.id !== ev.employeeId && e.employmentType !== 'INHABER' && !absentOf(e, s.day)) ?? founder; tire(other, 8, fx.parts); }
    else { fx.cash(-60); fx.sat(-10); fx.rep(-0.5); if (c) c.skipDay = s.day; fx.parts.push('Einsatz heute abgesagt'); }
  } else if (kind === 'BREAKDOWN') {
    const m = s.machines.find((x) => x.id === ev.subjectId); const v = s.fleet.find((x) => x.id === ev.subjectId);
    if (optionId === 'EXPRESS') { fx.cash(-180); if (m) m.condition = Math.max(m.condition, 85); if (v) v.condition = Math.max(v.condition, 85); fx.parts.push('repariert'); }
    else if (optionId === 'SPARE') { fx.cash(-60); tire(emp, 6, fx.parts); }
    else { tire(emp, 14, fx.parts); fx.sat(-4); }
  } else if (kind === 'TRAFFIC') {
    if (optionId === 'WARN') { fx.sat(1); }
    else if (optionId === 'SHIFT') { fx.cash(-10); tire(emp, 5, fx.parts); }
    else if (iso(`late|${ev.id}`) < 0.5) { fx.sat(-10); fx.rep(-0.4); } else fx.parts.push('ist gutgegangen');
  } else if (kind === 'SUPPLY') {
    if (optionId === 'EXPRESS') fx.cash(-45);
    else if (optionId === 'ALLOWANCE') { fx.cash(-35); fx.morale(6); if (emp) emp.loyalty = clamp(emp.loyalty + 2, 0, 100); fx.parts.push('Treue +2'); }
    else { fx.cash(-(ev.amount ?? 30)); fx.sat(3); }
  } else if (kind === 'NOTDIENST') {
    if (optionId === 'PLAN' && ev.offer) {
      const d = (s.setup?.districts ?? []).find((x) => x.id === ev.offer!.districtId); const rate = ev.amount ?? Math.round(marketRate(ev.offer, d) * 1.45 * 100) / 100;
      const con = makeContract(s, ev.offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: '', machineId: null, scheduledDays: [], effectiveRate: rate });
      con.assignedEmployeeId = ''; con.plannedDay = s.day; s.contracts.push(con); fx.parts.push(`Auftrag angelegt – bitte einplanen`);
    }
  }
  void book;
}
