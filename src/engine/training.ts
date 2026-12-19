/**
 * v1.7 Weiterbildung: Kurse und Zertifikate. Ein Kurs bindet den Mitarbeiter ganztägig (alle Schichten) für mehrere Tage,
 * kostet Kursgebühr + bezahlte Stunden und verleiht beim Abschluss ein Zertifikat. Zertifikate wirken in `runVisit`
 * (Raum-Modell, Tempo, Kundenzufriedenheit), öffnen Aufträge (RKI, Höhenarbeit) und stärken Ausschreibungs-Gebote.
 * Alles rein: `bookCourse`/`cancelCourse` arbeiten auf einer Kopie.
 */
import { fmtShort } from './realCalendar';
import type { CertificateType, Employee, EmployeeStats, JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import { book } from './ledger';
import { cloneData } from './clone';
import { postMessage } from './commsCore';
import { MINIJOB_LIMIT, plannedMonthlyPay } from './tenderEngine';
import { clamp, pureId, uid, type Rng } from './rng';
import { serviceStageOf } from './serviceReq';
import { gainXp, revealApt, COURSE_SKILL, COURSE_XP } from './skills';
import { COURSE_DEF_BY_ID, type CourseDef, type CourseId } from '../data/catalogCourses';

export type { CourseId } from '../data/catalogCourses';
export type Course = CourseDef;
export const COURSES: Record<CourseId, Course> = COURSE_DEF_BY_ID;
export const COURSE_LIST = Object.values(COURSES);
export const COURSE_BY_CERT = Object.fromEntries(COURSE_LIST.map((c) => [c.cert, c])) as Partial<Record<CertificateType, Course>>;
export const CERT_LABEL: Record<CertificateType, { icon: string; label: string }> = {
  BASIS: { icon: '📘', label: 'Basis' }, GRUNDREINIGUNG: { icon: '🧽', label: 'Grundreinigung' },
  RKI: { icon: '🧼', label: 'Hygiene (RKI)' }, HOEHENARBEIT: { icon: '🪟', label: 'Höhenarbeit' }, PSA_BIO: { icon: '🦺', label: 'Notdienst/PSA' },
  CHEMIE: { icon: '🧪', label: 'Chemie & pH' }, MASCHINEN: { icon: '🔌', label: 'Maschinen' }, KUNDEN: { icon: '🗣', label: 'Kundenservice' },
  ERSTE_HILFE: { icon: '🩹', label: 'Erste Hilfe' }, HACCP: { icon: '🍽', label: 'HACCP/IfSG' }, LEITER: { icon: '🪜', label: 'Leiterprüfung' }, FARBEN4: { icon: '🎨', label: '4-Farben' }, ERGONOMIE: { icon: '🧘', label: 'Ergonomie' },
  DESINFEKTOR: { icon: '🧫', label: 'Desinfektor' }, REINRAUM: { icon: '🔬', label: 'Reinraum' }, BODEN: { icon: '🧱', label: 'Boden & Teppich' }, GLAS_PROFI: { icon: '🪟', label: 'Glas Profi' }, IPAF: { icon: '🏗', label: 'IPAF' },
  GRAFFITI: { icon: '🎨', label: 'Graffiti' }, FUEHRERSCHEIN_BE: { icon: '🚐', label: 'Führerschein BE' }, VORARBEITER: { icon: '🧑‍🏭', label: 'Vorarbeiter' }, OBJEKTLEITER: { icon: '🏢', label: 'Objektleiter' }, ADA: { icon: '🧑‍🏫', label: 'AdA-Schein' }, MEISTER: { icon: '🎖', label: 'Meister' },
};
export const TRAIN_HOURS_PER_DAY = 6;
export const TRAIN_HORIZON = 14; // so weit im Voraus buchbar (Tage)

export interface TrainingSession { id: string; empId: string; courseId: CourseId; startDay: number; endDay: number; cost: number; /** v1.62.3: Tag der Zahlung (Buchung) – für die Tagesbilanz am Starttag */ paidDay?: number }

/** v1.56: Auffrischung 14 Tage vor Ablauf; Restlaufzeit (Infinity = unbefristet). */
export const REFRESH_WARN = 14;
export const certDaysLeft = (e: Pick<Employee, 'certExp'>, c: CertificateType, day: number): number => { const x = e.certExp?.[c]; return x === undefined ? Infinity : x - day; };
/** Einsteiger-/Schrittweise-Schutz: Kurse höherer Stufen erst mit wachsender Firma („Alles sofort“ öffnet alles). */
export function courseLocked(s: Pick<GameData, 'guidance' | 'day' | 'reputation' | 'employees' | 'crews'>, c: Course): string | null {
  if (s.guidance === 'VOLL' || c.stage <= serviceStageOf(s)) return null;
  return `Dieser Kurs wird mit wachsender Firma frei (Stufe ${c.stage}) – oder wähle „Alles sofort“.`;
}
export const hasCert = (e: Pick<Employee, 'certificates'> | undefined, c: CertificateType) => !!e && e.certificates.includes(c);
/** v1.62.5: Kurs läuft oder endete in den letzten `grace` Tagen (Schutz vor falschen Ausfall-/Prüfereignissen). */
export const courseGuard = (s: Pick<GameData, 'training'>, empId: string, day: number, grace = 2): boolean => (s.training ?? []).some((t) => t.empId === empId && day >= t.startDay && day <= t.endDay + grace);
export const trainingOf = (s: Pick<GameData, 'training'>, empId: string, day: number): TrainingSession | undefined =>
  (s.training ?? []).find((t) => t.empId === empId && day >= t.startDay && day <= t.endDay);

/** Zertifikate, die für einen Auftrag relevant sind (Pflicht oder Vorteil). */
export function relevantCerts(o: JobOffer): CertificateType[] {
  const out: CertificateType[] = [];
  if (o.requiresRki) out.push('RKI');
  if (o.requiresHeightCert || o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR') out.push('HOEHENARBEIT');
  if (o.isUrgentNotdienst) out.push('PSA_BIO');
  if (o.requiresEco || o.pollution === 'STARK') out.push('CHEMIE');
  if (o.maxNoiseDb) out.push('MASCHINEN');
  if (o.segment === 'GROSSKONZERN' || o.segment === 'HAUSVERWALTUNG') out.push('KUNDEN');
  return [...new Set(out)];
}
/** Wie viele relevante Zertifikate bringt der Mitarbeiter für diesen Auftrag mit? (Gebots-Bonus in Ausschreibungen) */
export const certMatch = (e: Pick<Employee, 'certificates'> | undefined, o: JobOffer): number => relevantCerts(o).filter((c) => hasCert(e, c)).length;

const weekdayOf = (d: number) => d % 7;
/** Einsätze dieses Mitarbeiters, die in den Kurstagen anstehen würden (Titel + Tag). */
export function trainingConflicts(s: Pick<GameData, 'contracts'> & { crews?: GameData['crews'] }, empId: string, startDay: number, days: number): { day: number; title: string }[] {
  const out: { day: number; title: string }[] = [];
  for (const c of s.contracts) {
    if (c.subcontractedToPartner || c.offer.frequencyPerWeek === 0) continue;
    // v1.62.1: auch als Crew-Mitglied/Helfer eingeplant (Contract.crewId → FleetCrew.memberIds)
    const crew = c.crewId && Array.isArray(s.crews) ? s.crews.find((x) => x.id === c.crewId) : undefined;
    if (c.assignedEmployeeId !== empId && !(crew && crew.memberIds.includes(empId))) continue;
    for (let d = startDay; d < startDay + days; d++) if (c.scheduledDays.includes(weekdayOf(d))) out.push({ day: d, title: c.offer.title });
  }
  return out;
}
/** Günstigster Starttag in den nächsten 7 Tagen (wenigste Einsatz-Kollisionen, sonst der früheste). */
export function bestStart(s: Pick<GameData, 'contracts' | 'day' | 'training'>, empId: string, days: number): number {
  let best = s.day + 1, bestN = Infinity;
  for (let d = s.day + 1; d <= s.day + 7; d++) {
    if (overlaps(s, empId, d, days)) continue;
    const n = trainingConflicts(s, empId, d, days).length;
    if (n < bestN) { best = d; bestN = n; }
  }
  return best;
}
const overlaps = (s: Pick<GameData, 'training'>, empId: string, start: number, days: number) => (s.training ?? []).some((t) => t.empId === empId && start <= t.endDay && start + days - 1 >= t.startDay);

export function validateCourse(s: GameData, empId: string, courseId: CourseId, startDay: number): string | null {
  const e = s.employees.find((x) => x.id === empId); const c = COURSES[courseId];
  if (!e || !c) return 'Mitarbeiter oder Kurs unbekannt.';
  { const lock = courseLocked(s, c); if (lock) return lock; }
  if (c.needs && !hasCert(e, c.needs)) return `${e.name} braucht zuerst das Zertifikat „${CERT_LABEL[c.needs].label}“.`;
  if (hasCert(e, c.cert) && !(c.refresh > 0 && certDaysLeft(e, c.cert, s.day) <= REFRESH_WARN)) return `${e.name} hat dieses Zertifikat bereits.`;
  if ((s.training ?? []).some((t) => t.empId === empId && t.courseId === courseId)) return 'Dieser Kurs ist für die Person schon gebucht.';
  if (startDay < s.day + 1) return `Kurse starten frühestens morgen (Tag ${s.day + 2}).`;
  if (startDay > s.day + TRAIN_HORIZON) return `Nur bis ${TRAIN_HORIZON} Tage im Voraus buchbar.`;
  if (overlaps(s, empId, startDay, c.days)) return 'Zu diesem Zeitraum läuft schon ein Kurs.';
  if (s.cash < c.cost) return 'Nicht genug Geld für die Kursgebühr.';
  if (e.employmentType === 'MINIJOB' && Math.max(e.monthlyEarningsGross, plannedMonthlyPay(s, e)) + (e.monthlyBonus ?? 0) + c.days * TRAIN_HOURS_PER_DAY * e.hourlyGross > MINIJOB_LIMIT) return `Minijob-Grenze (${MINIJOB_LIMIT} €) würde durch die bezahlten Kursstunden überschritten.`;
  return null;
}

/** v1.50: einzige Quelle für Kurs-Datumsanzeige (Spieltag-Index + 1 = „Tag n“, dazu das echte Datum). */
export const courseDayLabel = (day: number): string => `Tag ${day + 1} (${fmtShort(day)})`;
export const courseSpanLabel = (start: number, days: number): string => days > 1 ? `Tag ${start + 1}–${start + days} (${fmtShort(start)} – ${fmtShort(start + days - 1)})` : courseDayLabel(start);

export function bookCourse(data: GameData, empId: string, courseId: CourseId, startDay: number): { state: GameData; ok: boolean; message: string } {
  const err = validateCourse(data, empId, courseId, startDay);
  if (err) return { state: data, ok: false, message: err };
  const s = cloneData(data);
  const e = s.employees.find((x) => x.id === empId)!; const c = COURSES[courseId];
  s.cash -= c.cost; book(s, 'TRAINING', -c.cost, `Kurs ${c.label} (Start Tag ${startDay + 1})`);
  s.training = [...(s.training ?? []), { id: pureId('trn', `${empId}|${courseId}|${startDay}`, (s.training ?? []).map((x) => x.id)), empId, courseId, startDay, endDay: startDay + c.days - 1, cost: c.cost, paidDay: s.day }];
  const clash = trainingConflicts(s, empId, startDay, c.days).length;
  return { state: s, ok: true, message: `${c.icon} ${e.name}: „${c.label}“ gebucht: ${courseSpanLabel(startDay, c.days)} (${c.cost} €).${clash ? ` ⚠ ${clash} Einsatz/Einsätze fallen in die Kurszeit – neu besetzen!` : ''}` };
}
export function cancelCourse(data: GameData, id: string): { state: GameData; ok: boolean; message: string } {
  const t = (data.training ?? []).find((x) => x.id === id);
  if (!t) return { state: data, ok: false, message: 'Kurs nicht gefunden.' };
  if (t.startDay <= data.day) return { state: data, ok: false, message: 'Der Kurs hat bereits begonnen.' };
  const s = cloneData(data);
  const back = Math.round(t.cost * 0.5);
  s.cash += back; book(s, 'TRAINING', back, 'Kurs-Storno (50 % Erstattung)');
  s.training = s.training.filter((x) => x.id !== id);
  return { state: s, ok: true, message: `Kurs storniert, ${back} € erstattet.` };
}

/** Täglich (nach Tageswechsel): abgelaufene Kurse schließen → Zertifikat, Statuswerte, bezahlte Stunden. */
export function finishCourses(s: GameData, r: Rng, log: (t: 'INFO' | 'SUCCESS', x: string) => void) {
  const done = (s.training ?? []).filter((t) => t.endDay < s.day);
  if (!done.length) return;
  for (const t of done) {
    const e = s.employees.find((x) => x.id === t.empId); const c = COURSES[t.courseId];
    if (!e) continue;
    if (!e.certificates.includes(c.cert)) e.certificates.push(c.cert);
    if (c.refresh > 0) e.certExp = { ...(e.certExp ?? {}), [c.cert]: s.day + c.refresh }; // v1.56: Auffrischung
    if (c.cost >= 380) e.paidCourseDay = s.day; // v1.56: teurer Kurs → Abwerbe-Risiko bei Niedriglohn
    for (const [k, v] of Object.entries(c.boosts) as [keyof EmployeeStats, number][]) e.stats[k] = clamp(e.stats[k] + v, 0, 100);
    e.morale = clamp(e.morale + 6, 0, 100); e.loyalty = clamp(e.loyalty + 3, 0, 100);
    const sid = COURSE_SKILL[t.courseId]; if (sid) { revealApt(e, sid); gainXp(s, e, sid, COURSE_XP, log as never); } // v1.20: Kurs = Erfahrung + Anlage erkannt
    const hours = c.days * TRAIN_HOURS_PER_DAY;
    if (e.employmentType !== 'INHABER') { e.monthlyHoursWorked += hours; e.monthlyEarningsGross += hours * e.hourlyGross; }
    log('SUCCESS', `🎓 ${e.name} hat „${c.label}“ bestanden (${CERT_LABEL[c.cert].label}).`);
    postMessage(s, r, { channel: 'TEAM', kind: 'CHAT', icon: '🎓', from: e.name, title: 'Kurs bestanden', text: `„Prüfung geschafft – ${c.label}! Ich fühle mich viel sicherer.“`, actions: [] });
  }
  s.training = s.training.filter((t) => !done.includes(t));
}

export interface CourseAdvice { courseId: CourseId; reason: string }
/** Empfehlungen für einen Mitarbeiter (aus seinen Verträgen und den offenen Anfragen). */
export function courseAdvice(s: Pick<GameData, 'contracts' | 'offers'>, e: Employee): CourseAdvice[] {
  const out: CourseAdvice[] = []; const add = (id: CourseId, reason: string) => { if (!hasCert(e, COURSES[id].cert) && !out.some((x) => x.courseId === id)) out.push({ courseId: id, reason }); };
  const mine = s.contracts.filter((c) => c.assignedEmployeeId === e.id);
  if (s.offers.some((o) => o.requiresRki)) add('HYGIENE', 'Offene RKI-Anfragen warten.');
  if (s.offers.some((o) => o.requiresHeightCert || o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR')) add('HOEHE', 'Glas-/Fassadenanfragen sind offen.');
  if (mine.some((c) => c.assignedMachineId || c.offer.maxNoiseDb)) add('MASCHINEN', 'Arbeitet mit Maschinen / Lärmgrenze.');
  if (mine.some((c) => c.satisfaction < 70) || e.stats.kundenumgang < 50) add('KUNDEN', 'Kunden sind nur mäßig zufrieden.');
  if (e.stats.chemieKompetenz < 55 || mine.some((c) => c.offer.requiresEco)) add('CHEMIE', 'Chemie-Wissen ausbaufähig.');
  if (s.offers.some((o) => o.isUrgentNotdienst)) add('PSA', 'Notdienst-Anfragen sind offen.');
  return out;
}

/** v1.56: Zertifikats-Ablauf. 14 Tage vorher Hinweis mit Auffrischungs-Möglichkeit, bei Ablauf verfällt das Zertifikat (kein stilles Sperren). */
export function certTick(s: GameData, log: (t: 'INFO' | 'WARNING', x: string) => void): void {
  for (const e of s.employees) {
    if (!e.certExp) continue;
    for (const [cert, exp] of Object.entries(e.certExp) as [CertificateType, number][]) {
      const left = exp - s.day; const lab = CERT_LABEL[cert]?.label ?? cert;
      if (left <= 0) { e.certificates = e.certificates.filter((x) => x !== cert); delete e.certExp[cert]; log('WARNING', `⚠ ${e.name}: Zertifikat „${lab}“ ist abgelaufen – Auffrischungskurs buchen.`); }
      else if (left === REFRESH_WARN || left === 3) log('INFO', `🔔 ${e.name}: Zertifikat „${lab}“ läuft in ${left} Tagen ab – jetzt auffrischen (Weiterbildung).`);
    }
    if (Object.keys(e.certExp).length === 0) delete e.certExp;
  }
}
/** Zertifikate, die bald ablaufen (für Karte/Badge). */
export const expiringCerts = (e: Pick<Employee, 'certExp'>, day: number, horizon = REFRESH_WARN): { cert: CertificateType; left: number }[] =>
  Object.entries(e.certExp ?? {}).map(([cert, exp]) => ({ cert: cert as CertificateType, left: (exp as number) - day })).filter((x) => x.left <= horizon).sort((a, b) => a.left - b.left);
