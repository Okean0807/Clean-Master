/**
 * v1.40: Arbeits- und Wegeunfälle (BG BAU). Fünf Auslöser, Wahrscheinlichkeit aus dem echten Zustand
 * (Wetter, Erschöpfung, PSA/Leiter/Geräte). Meldepflicht: ≤ 3 Tage Ausfall → Verbandbuch (ohne Strafe),
 * > 3 Tage → Unfallanzeige an die BG BAU binnen 3 Tagen (sonst Bußgeld). Mängel bei PSA/Ausstattung
 * führen bei der BG-Prüfung zu Bußgeld und Moralverlust. Zufälle per Hash, Spiel-RNG unberührt.
 */
import type { ActiveContract, Employee } from '../types/game';
import type { GameData } from '../types/state';
import type { PendingEvent } from './events';
import { iso } from './dynamics';
import { absentOf } from './absence';
import { pureId, clamp } from './rng';
import { fmtDate } from './realCalendar';
import { gearUnits } from './gear';
import { it } from './incText';
import { clock, dueToday, opt, timeIn, weighted, workerToday, type Log } from './incCommon';
import { payAbsenceDay } from './sickness';

export type AccKind = 'RUTSCH' | 'LEITER' | 'CHEMIE' | 'RUECKEN' | 'WEG';
export const ACC = { base: 0.0035, shortMax: 3, anzeigeDays: 3, maxDays: { RUTSCH: 14, LEITER: 28, CHEMIE: 14, RUECKEN: 21, WEG: 20 } as Record<AccKind, number>, fromDay: 4 };
export const ACC_LABEL: Record<AccKind, string> = { RUTSCH: 'Rutschunfall', LEITER: 'Leitersturz', CHEMIE: 'Chemie-Verätzung', RUECKEN: 'Rücken-/Hebeverletzung', WEG: 'Wegeunfall' };
const ACC_WHAT: Record<AccKind, string> = { RUTSCH: 'rutscht auf nassem Boden aus', LEITER: 'stürzt von der Leiter', CHEMIE: 'bekommt aggressive Chemie auf die Haut', RUECKEN: 'verhebt sich am schweren Gerät', WEG: 'verunglückt auf dem Weg zum Objekt' };
const bad = (s: GameData) => s.weather === 'REGEN' || s.weather === 'SCHNEE_FROST' || s.weather === 'STURM_GLAETTE';

/** Ausstattungs-/Sicherheitsmangel, der bei der BG-Prüfung auffällt (null = alles in Ordnung). */
export function accidentDefect(s: GameData, kind: AccKind, w: Employee | undefined, c: ActiveContract | undefined): string | null {
  if (kind === 'CHEMIE' && gearUnits(s.gear, 'PSA') <= 0 && gearUnits(s.gear, 'HEAVYPSA') <= 0) return 'keine PSA im Lager';
  if (kind === 'LEITER' && gearUnits(s.gear, 'LADDER') <= 0 && gearUnits(s.gear, 'GUTTER') <= 0) return 'Leiter fehlt oder verschlissen';
  if (kind === 'RUECKEN') { const m = c?.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined; if (m && m.condition < 50) return 'Gerät in schlechtem Zustand'; }
  if (kind === 'RUTSCH' && w && w.exhaustion >= 70) return 'Überlastung und Hektik';
  if (kind === 'WEG' && s.fleet.some((v) => v.condition < 35)) return 'Fahrzeug in schlechtem Zustand';
  return null;
}
export function accidentWeights(s: GameData, c: ActiveContract, w: Employee): { kind: AccKind; w: number }[] {
  const exh = w.exhaustion > 65 ? 1.6 : 1; const st = c.offer.serviceType; const glass = st === 'GLAS' || st === 'DACHRINNE';
  // v1.41: PSAgA (Dachrinnen-Set) senkt das Sturzrisiko, Schwerlast-PSA bei Messie/Brand-/Wasserschaden die übrigen Risiken
  const psaga = gearUnits(s.gear, 'GUTTER') > 0 ? 0.4 : 1; const heavy = (st === 'MESSIE' || st === 'BRAND_WASSER') && gearUnits(s.gear, 'HEAVYPSA') > 0 ? 0.55 : 1;
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
  return [
    { kind: 'RUTSCH', w: heavy * 1 * (bad(s) ? 1.5 : 1) * exh * (c.offer.pollution === 'STARK' ? 1.3 : 1) },
    { kind: 'LEITER', w: (c.plan && c.plan.extra !== 'NONE' ? 0.5 : 1) * (glass ? 1.2 * (gearUnits(s.gear, 'LADDER') <= 0 && psaga === 1 ? 2 : 1) : 0.1) * psaga },
    { kind: 'CHEMIE', w: heavy * 0.8 * (gearUnits(s.gear, 'PSA') <= 0 && heavy === 1 ? 2.5 : 1) * (w.stats.chemieKompetenz < 50 ? 1.6 : 1) },
    { kind: 'RUECKEN', w: heavy * 0.8 * (m && m.weightKg > 20 ? 1.6 : 1) * (w.exhaustion > 60 ? 1.8 : 1) },
    { kind: 'WEG', w: 0.7 * (bad(s) ? 1.8 : 1) },
  ];
}
/** Ausfalltage: 45 % kurz (1–3), sonst 4–Obergrenze der Unfallart. */
export function accidentDays(kind: AccKind, id: string, day: number): number {
  if (iso(`accs|${id}|${day}`) < 0.45) return 1 + Math.floor(iso(`accd|${id}|${day}`) * ACC.shortMax);
  const max = ACC.maxDays[kind]; return 4 + Math.floor(iso(`accl|${id}|${day}`) * (max - 3));
}

export function accidentTick(s: GameData, stage: number, log: Log): void {
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  for (const e of staff) if (e.accUntil !== undefined && e.accUntil < s.day) { e.accFrom = undefined; e.accUntil = undefined; e.accKind = undefined; e.accReport = undefined; }
  for (const e of staff) if (absentOf(e, s.day) === 'ARBEITSUNFALL') payAbsenceDay(s, e, 'Entgeltfortzahlung (Krankheit/Unfall)');
  if (stage < 2 || s.boss || s.day < ACC.fromDay) return;
  if ((s.events ?? []).some((x) => x.incident === 'ACCIDENT') || (s.events ?? []).length >= 6) return;
  for (const c of s.contracts) {
    if (!dueToday(c, s.day)) continue; const w = workerToday(s, c); if (!w || w.employmentType === 'INHABER' || absentOf(w, s.day)) continue;
    const p = ACC.base * (1 + Math.max(0, w.exhaustion - 50) / 60) * (bad(s) ? 1.25 : 1);
    if (iso(`acc|${w.id}|${s.day}`) >= p) continue;
    const pick = weighted(accidentWeights(s, c, w), `accpick|${w.id}|${s.day}`); if (!pick) continue;
    const days = accidentDays(pick.kind, w.id, s.day); const ev = buildAccident(s, pick.kind, c, w, days);
    w.accFrom = s.day; w.accUntil = s.day + days - 1; w.accKind = pick.kind; w.accReport = 'OPEN';
    (s.events ??= []).push(ev); log('DANGER', it('acc.log', { time: clock(ev.atMin ?? 0), name: w.name, kind: ACC_LABEL[pick.kind], n: days }));
    return; // höchstens ein Unfall pro Tag
  }
}

export function buildAccident(s: GameData, kind: AccKind, c: ActiveContract, w: Employee, days: number): PendingEvent {
  const slot = c.offer.requiredShift; const atMin = timeIn(slot, `acc|${w.id}|${s.day}`); const long = days > ACC.shortMax; const until = fmtDate(s.day + days - 1);
  const name = w.name.split(' ')[0];
  const title = kind === 'WEG' ? it('acc.title.weg', { name: w.name }) : it('acc.title', { name: w.name, kind: ACC_LABEL[kind] });
  const text = it(long ? 'acc.text.long' : 'acc.text.short', { time: clock(atMin), name, what: ACC_WHAT[kind], client: c.offer.clientName, n: days, until });
  return { id: pureId('ev', `acc|${w.id}|${s.day}`, (s.events ?? []).map((x) => x.id)), kind: 'INCIDENT', incident: 'ACCIDENT', accKind: kind, accDays: days, atMin, title, text, createdDay: s.day, expiresDay: s.day + (long ? ACC.anzeigeDays : 1), contractId: c.id, employeeId: w.id, clientName: c.offer.clientName,
    options: long ? [opt('ANZEIGE', it('acc.o.anzeige'), it('acc.o.anzeige.h'))] : [opt('VERBANDBUCH', it('acc.o.vb'), it('acc.o.vb.h'))] };
}

type Fx = { cash: (d: number) => void; rep: (d: number) => void; sat: (d: number) => void; morale: (d: number, who?: Employee) => void; parts: string[] };
export function resolveAccident(s: GameData, ev: PendingEvent, optionId: string, expired: boolean, fx: Fx): void {
  const w = s.employees.find((e) => e.id === ev.employeeId); const c = s.contracts.find((x) => x.id === ev.contractId); const kind = (ev.accKind ?? 'RUTSCH') as AccKind; const days = ev.accDays ?? 1;
  const defect = accidentDefect(s, kind, w, c);
  if (days <= ACC.shortMax) {
    if (expired) { fx.morale(-2, w); fx.parts.push(it('acc.r.vb.no')); } else { if (w) w.accReport = 'VERBANDBUCH'; fx.parts.push(it('acc.r.vb')); }
    return;
  }
  if (expired || optionId !== 'ANZEIGE') {
    fx.cash(-(250 + days * 8)); fx.rep(-0.3); fx.morale(-4, w); if (w) w.accReport = 'LATE'; fx.parts.push(it('acc.r.late')); return;
  }
  if (w) w.accReport = 'BG';
  if (!defect) { fx.morale(2, w); fx.parts.push(it('acc.r.bg')); return; }
  fx.cash(-(150 + days * 10)); fx.rep(-0.4); for (const e of s.employees) if (e.employmentType !== 'INHABER') e.morale = clamp(e.morale - 3, 0, 100);
  fx.parts.push(it('acc.r.mangel', { m: defect })); fx.parts.push(it('acc.r.team'));
}
