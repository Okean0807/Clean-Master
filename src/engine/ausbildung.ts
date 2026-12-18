/**
 * v1.56 Ausbildungsmarkt: Azubi (3 Lehrjahre), Umschüler, Einstiegsqualifizierung (EQ), Berufsschule, Gesellenprüfung, Status „Anerkannter Ausbildungsbetrieb“.
 * Voraussetzung: Inhaber-Meister oder Mitarbeiter mit AdA-Schein. Alles Hash-gesteuert; ohne Azubi ist nichts davon aktiv (Bot neutral).
 */
import type { Applicant, Employee } from '../types/game';
import type { GameData } from '../types/state';
import { AZUBI_YEARS, HWK_EXAM_FEE, YEAR_DAYS, lgRate, schoolDaysFor } from '../data/tarifRtv';
import { applicantToEmployee } from './applicantGenerator';
import { iso } from './dynamics';
import { qualOf } from './qualification';
import { serviceStageOf } from './serviceReq';
import { spendArea } from './spend';
import { minWageOf } from './livingMarket';
import { clamp } from './rng';

export const AUSB_STAGE = 2;
export const EQ_PAY = 262; export const UMS_PAYS = [0, 200, 400];
export const isTrainee = (e: Pick<Employee, 'form'>): boolean => e.form === 'AZUBI' || e.form === 'UMSCHUELER' || e.form === 'PRAKTIKANT';
export const azubis = (s: Pick<GameData, 'employees'>): Employee[] => s.employees.filter((e) => e.form === 'AZUBI');
export const traineesOf = (s: Pick<GameData, 'employees'>): Employee[] => s.employees.filter(isTrainee);

/** Wer darf ausbilden? Inhaber-Meister oder Person mit AdA-/Meister-Zertifikat. */
export function trainerOf(s: Pick<GameData, 'employees' | 'setup'> & { legacy?: string[] }): Employee | undefined {
  const t = s.employees.find((e) => !isTrainee(e) && e.form !== 'ZEITARBEIT' && e.id !== 'founder' && (e.certificates.includes('ADA') || e.certificates.includes('MEISTER')));
  if (t) return t;
  return qualOf(s.setup) === 'MEISTER' || s.legacy?.includes('MEISTERBRIEF') ? s.employees.find((e) => e.id === 'founder') : undefined;
}
export const maxTrainees = (s: Pick<GameData, 'employees' | 'setup'>): number => (trainerOf(s) ? 3 : 0);
export function ausbildungLocked(s: Pick<GameData, 'guidance' | 'day' | 'reputation' | 'employees' | 'crews'>): string | null {
  return s.guidance === 'VOLL' || AUSB_STAGE <= serviceStageOf(s) ? null : `Die Ausbildung wird mit wachsender Firma frei (Stufe ${AUSB_STAGE}) – oder wähle „Alles sofort“.`;
}
export function canTrain(s: GameData): { ok: boolean; why?: string } {
  const lock = ausbildungLocked(s); if (lock) return { ok: false, why: lock };
  if (!trainerOf(s)) return { ok: false, why: 'Ausbildung braucht einen Ausbilder: Inhaber mit Meistertitel oder eine Person mit AdA-Schein (Weiterbildung → Karriere).' };
  if (traineesOf(s).length >= maxTrainees(s)) return { ok: false, why: `Höchstens ${maxTrainees(s)} Auszubildende gleichzeitig.` };
  return { ok: true };
}
export const azubiYear = (e: Pick<Employee, 'azubi'>, day: number): 1 | 2 | 3 => (e.azubi ? (Math.min(3, Math.floor((day - e.azubi.start) / YEAR_DAYS) + 1) as 1 | 2 | 3) : 1);
export const azubiPayOf = (e: Pick<Employee, 'azubi' | 'form'>, day: number): number => (e.form === 'AZUBI' ? AZUBI_YEARS[azubiYear(e, day) - 1].pay : e.azubi?.pay ?? 0);
export function azubiSpeed(e: Pick<Employee, 'azubi' | 'form'>, day: number): number {
  if (e.form === 'AZUBI') return AZUBI_YEARS[azubiYear(e, day) - 1].speed; if (e.form === 'UMSCHUELER') return 0.85; if (e.form === 'PRAKTIKANT') return 0.5; return 1;
}
export const isAusbildungsbetrieb = (s: Pick<GameData, 'employees'>): boolean => azubis(s).length > 0;
/** Bonus auf die Zuschlag-Chance (öffentliche Ausschreibungen stärker). */
export const ausbildungBid = (s: Pick<GameData, 'employees'>, publicTender: boolean): number => (isAusbildungsbetrieb(s) ? (publicTender ? 0.03 : 0.01) : 0);

export function hireTrainee(s: GameData, a: Applicant): { ok: boolean; message: string } {
  const track = a.track; if (!track) return { ok: false, message: 'Das ist keine Ausbildungs-Bewerbung.' };
  const can = canTrain(s); if (!can.ok) return { ok: false, message: can.why ?? '' };
  const pay = track === 'AZUBI' ? AZUBI_YEARS[0].pay : track === 'EQ' ? EQ_PAY : UMS_PAYS[Math.floor(iso(`ums|${a.id}`) * 3)];
  const e = applicantToEmployee(a, 'TEILZEIT'); const trainer = trainerOf(s);
  e.form = track === 'AZUBI' ? 'AZUBI' : track === 'EQ' ? 'PRAKTIKANT' : 'UMSCHUELER'; e.hourlyGross = Math.max(8, Math.round((pay / 100) * 100) / 100);
  e.azubi = { start: s.day, kind: track, school: track === 'EQ' ? [] : schoolDaysFor(1), pay, trainerId: trainer?.id,
    praxisEnd: track === 'EQ' ? s.day + 14 + Math.floor(iso(`eq|${a.id}`) * 15) : track === 'UMSCHUELER' ? s.day + 180 + Math.floor(iso(`ums2|${a.id}`) * 181) : undefined };
  e.loyalty = 70; e.morale = 75; s.employees = [...s.employees, e]; s.applicants = s.applicants.filter((x) => x.id !== a.id);
  return { ok: true, message: `${e.name} startet als ${track === 'AZUBI' ? 'Azubi (1. Lehrjahr)' : track === 'EQ' ? 'Praktikant/in (EQ)' : 'Umschüler/in'}.` };
}
/** EQ-Praktikum → Ausbildungsvertrag (senkt das Abbruchrisiko). */
export function eqToAzubi(s: GameData, empId: string): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === empId); if (!e || e.form !== 'PRAKTIKANT' || !e.azubi) return { ok: false, message: 'Kein Praktikant gefunden.' };
  const tr = azubis(s).length + s.employees.filter((x) => x.form === 'UMSCHUELER').length; if (tr >= maxTrainees(s)) return { ok: false, message: `Höchstens ${maxTrainees(s)} Auszubildende.` };
  e.form = 'AZUBI'; e.azubi = { ...e.azubi, kind: 'AZUBI', eq: true, start: s.day, school: schoolDaysFor(1), pay: AZUBI_YEARS[0].pay, praxisEnd: undefined }; e.loyalty = Math.min(100, e.loyalty + 8);
  return { ok: true, message: `${e.name} wird nach dem Praktikum Azubi (geringeres Abbruchrisiko).` };
}
export function graduate(s: GameData, e: Employee, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void): void {
  const exp = e.stats.sorgfalt + e.stats.tempo >= 140; const lg = exp ? 7 : 6;
  spendArea(s, HWK_EXAM_FEE, 'TRAINING', `Gesellenprüfung Teil 2 (HWK): ${e.name}`);
  e.form = undefined; e.azubi = undefined; e.employmentType = 'VOLLZEIT'; e.geselle = true; e.lg = lg; e.noPoach = true;
  e.hourlyGross = Math.max(lgRate(lg), minWageOf(s)); e.loyalty = clamp(e.loyalty + 20, 0, 100); e.morale = clamp(e.morale + 10, 0, 100);
  for (const k of ['tempo', 'sorgfalt', 'belastbarkeit'] as const) e.stats[k] = clamp(e.stats[k] + 8, 0, 100);
  if (!e.certificates.includes('GRUNDREINIGUNG')) e.certificates = [...e.certificates, 'GRUNDREINIGUNG'];
  log('SUCCESS', `🎓 ${e.name} hat die Gesellenprüfung bestanden – jetzt Geselle (LG ${lg}, ${e.hourlyGross.toFixed(2).replace('.', ',')} €/h). Prüfungsgebühr ${HWK_EXAM_FEE} €.`);
}
/** Täglich: Lehrjahre, Berufsschultage, Prüfungen, Abbruch, EQ-Ende. */
export function ausbildungDaily(s: GameData, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void): void {
  for (const e of [...s.employees]) {
    const a = e.azubi; if (!a || !isTrainee(e)) continue;
    if (e.form === 'AZUBI') {
      const yr = azubiYear(e, s.day); a.school = schoolDaysFor(yr); a.pay = AZUBI_YEARS[yr - 1].pay;
      if (!a.t1 && s.day - a.start >= 2 * YEAR_DAYS && s.day >= (a.t1Next ?? 0)) {
        const p = 0.6 + (e.stats.sorgfalt + e.stats.tempo) / 400;
        if (iso(`t1|${e.id}|${a.t1Next ?? 0}`) < p) { a.t1 = true; e.morale = clamp(e.morale + 6, 0, 100); log('SUCCESS', `📝 ${e.name}: Gesellenprüfung Teil 1 bestanden.`); } else { a.t1Next = s.day + 30; e.morale = clamp(e.morale - 8, 0, 100); log('WARNING', `📝 ${e.name}: Teil 1 nicht bestanden – Wiederholung in 30 Tagen.`); }
      }
      if (s.day - a.start >= 3 * YEAR_DAYS) { graduate(s, e, log); continue; }
    }
    if (e.form === 'UMSCHUELER' && a.praxisEnd !== undefined && s.day >= a.praxisEnd) { graduate(s, e, log); continue; }
    if (e.form === 'PRAKTIKANT' && a.praxisEnd !== undefined) {
      if (s.day === a.praxisEnd) log('INFO', `🧑‍🎓 ${e.name}: Praktikum (EQ) beendet – jetzt als Azubi übernehmen (Ausbildung → Praktikum).`);
      if (s.day >= a.praxisEnd + 7) { s.employees = s.employees.filter((x) => x.id !== e.id); for (const c of s.contracts) if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = ''; log('INFO', `🧑‍🎓 ${e.name} hat das Praktikum beendet und verabschiedet sich.`); continue; }
    }
    if (s.day % 30 === 0 && s.day > a.start) {
      const risk = (a.eq ? 0.01 : 0.03) * (e.morale < 50 ? 3 : 1);
      if (e.form !== 'PRAKTIKANT' && iso(`abbruch|${e.id}|${s.day}`) < risk) { s.employees = s.employees.filter((x) => x.id !== e.id); for (const c of s.contracts) if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = ''; log('WARNING', `📉 ${e.name} bricht die Ausbildung ab (Ausbildungsabbruch).`); }
    }
  }
  if (s.day % 7 === 0 && s.day > 0 && isAusbildungsbetrieb(s)) s.reputation = clamp(s.reputation + 0.1, 0, 100);
}
