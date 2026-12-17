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
import { gainXp, revealApt, COURSE_SKILL, COURSE_XP } from './skills';

export type CourseId = 'CHEMIE' | 'HYGIENE' | 'HOEHE' | 'MASCHINEN' | 'KUNDEN' | 'PSA';
export interface Course {
  id: CourseId; icon: string; label: string; cert: CertificateType; days: number; cost: number; teaser: string;
  effects: string[]; boosts: Partial<EmployeeStats>;
}
export const COURSES: Record<CourseId, Course> = {
  CHEMIE: { id: 'CHEMIE', icon: '🧪', label: 'Chemie & pH-Wert', cert: 'CHEMIE', days: 2, cost: 240, teaser: 'Richtige Mittel für jede Oberfläche.', effects: ['Schadensrisiko durch falschen pH −40 %', 'Chemie-Kompetenz +6', 'Stärkt Gebote bei Öko-/Starkverschmutzung'], boosts: { chemieKompetenz: 6 } },
  HYGIENE: { id: 'HYGIENE', icon: '🧼', label: 'Hygiene & Desinfektion (RKI)', cert: 'RKI', days: 3, cost: 380, teaser: 'Praxen, Pflege, Gesundheitsamt.', effects: ['Öffnet RKI-Aufträge (Praxis)', 'Kreuzkontamination −40 %', 'Sorgfalt +3'], boosts: { sorgfalt: 3 } },
  HOEHE: { id: 'HOEHE', icon: '🪟', label: 'Höhenarbeit & Glas', cert: 'HOEHENARBEIT', days: 3, cost: 420, teaser: 'Fassade, Solar, große Fensterfronten.', effects: ['Öffnet Fassaden-/Solar-Aufträge', 'Glasreinigung: Qualität +4', 'Stärkt Gebote bei Höhenarbeit'], boosts: {} },
  MASCHINEN: { id: 'MASCHINEN', icon: '🔌', label: 'Maschinen & Lärm', cert: 'MASCHINEN', days: 2, cost: 260, teaser: 'Scheuersauger sicher und leise bedienen.', effects: ['Maschinen-Tempo +5 %', 'Geräte-Verschleiß −30 %', 'Weniger Schaden durch Scheuermaschinen'], boosts: { technikAffinitaet: 6 } },
  KUNDEN: { id: 'KUNDEN', icon: '🗣', label: 'Kundenservice', cert: 'KUNDEN', days: 1, cost: 160, teaser: 'Gespräch auf Augenhöhe.', effects: ['Kundenzufriedenheit +5 Punkte (Dauerbonus)', 'Beschwerde-Chance −40 %', 'Stärkt Gebote bei Hausverwaltung/Konzern/Ausschreibung'], boosts: { kundenumgang: 6 } },
  PSA: { id: 'PSA', icon: '🦺', label: 'Notdienst & Schutzausrüstung', cert: 'PSA_BIO', days: 2, cost: 300, teaser: 'Biogefahren sicher beseitigen.', effects: ['Notdienst ohne −10 Qualitätsabzug', 'Öffnet bessere Notdienst-Einsätze'], boosts: {} },
};
export const COURSE_LIST = Object.values(COURSES);
export const COURSE_BY_CERT = Object.fromEntries(COURSE_LIST.map((c) => [c.cert, c])) as Partial<Record<CertificateType, Course>>;
export const CERT_LABEL: Record<CertificateType, { icon: string; label: string }> = {
  BASIS: { icon: '📘', label: 'Basis' }, GRUNDREINIGUNG: { icon: '🧽', label: 'Grundreinigung' },
  RKI: { icon: '🧼', label: 'Hygiene (RKI)' }, HOEHENARBEIT: { icon: '🪟', label: 'Höhenarbeit' }, PSA_BIO: { icon: '🦺', label: 'Notdienst/PSA' },
  CHEMIE: { icon: '🧪', label: 'Chemie & pH' }, MASCHINEN: { icon: '🔌', label: 'Maschinen' }, KUNDEN: { icon: '🗣', label: 'Kundenservice' },
};
export const TRAIN_HOURS_PER_DAY = 6;
export const TRAIN_HORIZON = 14; // so weit im Voraus buchbar (Tage)

export interface TrainingSession { id: string; empId: string; courseId: CourseId; startDay: number; endDay: number; cost: number }

export const hasCert = (e: Pick<Employee, 'certificates'> | undefined, c: CertificateType) => !!e && e.certificates.includes(c);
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
export function trainingConflicts(s: Pick<GameData, 'contracts'>, empId: string, startDay: number, days: number): { day: number; title: string }[] {
  const out: { day: number; title: string }[] = [];
  for (const c of s.contracts) {
    if (c.assignedEmployeeId !== empId || c.subcontractedToPartner || c.offer.frequencyPerWeek === 0) continue;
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
  if (hasCert(e, c.cert)) return `${e.name} hat dieses Zertifikat bereits.`;
  if ((s.training ?? []).some((t) => t.empId === empId && t.courseId === courseId)) return 'Dieser Kurs ist für die Person schon gebucht.';
  if (startDay < s.day + 1) return 'Kurse starten frühestens morgen.';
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
  s.cash -= c.cost; book(s, 'TRAINING', -c.cost, `Kurs ${c.label}`);
  s.training = [...(s.training ?? []), { id: pureId('trn', `${empId}|${courseId}|${startDay}`, (s.training ?? []).map((x) => x.id)), empId, courseId, startDay, endDay: startDay + c.days - 1, cost: c.cost }];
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
