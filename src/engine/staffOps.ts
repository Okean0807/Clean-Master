/**
 * v1.23 Personal-Zentrale: Förderung, Disziplin & Trennung, Vertrag/Zeit/Benefits, Team & Feedback.
 * Jede Aktion: rein auf `GameData` (mutiert die übergebene Kopie), ehrliche Folgen, Journal `HR` (Journal = Kasse),
 * im Objektleiter-Modus zählt Geld gegen das Bereichsbudget. Kein Spiel-RNG (Hash). Betriebsrat/Minijob werden beachtet.
 */
import { seasonOf } from './season';
import { WEEKS_PER_MONTH } from './tenderEngine';
import type { ActiveContract, CertificateType, Employee, HearingOpinion, SkillId } from '../types/game';
import type { GameData } from '../types/state';
import { book, areaNote } from './ledger';
import { bossAllows } from './hardcore';
import { MINIJOB_LIMIT } from './tenderEngine';
import { ECON, normalVisitHours } from './simulation';
import { clamp } from './rng';
import { SKILLS, SKILL_INFO, ceilXp, ensureSkills, levelOf } from './skills';
import { COURSES, bestStart, bookCourse, hasCert, trainingOf, type CourseId } from './training';
import { absentOf } from './absence';
import { bondOf, chemistry, pairKey, MEDIATION_COST } from './crew';
import { worksOnFire, validMembers } from './betriebsrat';
import { canMentor, reassignContract, relationsOf } from './staffHub';
import { TRAIT_LABEL, NEGATIVE_TRAITS } from './applicantGenerator';

type R = { ok: boolean; message: string };
const bad = (message: string): R => ({ ok: false, message });
const good = (message: string): R => ({ ok: true, message });
const hash01 = (x: string) => { let h = 2166136261; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const eur0 = (v: number) => `${Math.round(v).toLocaleString('de-DE')} €`;
const emp = (s: GameData, id: string) => s.employees.find((e) => e.id === id);
const first = (e: Employee) => e.name.split(' ')[0];
const logTo = (e: Employee, day: number, text: string) => { e.contractLog = [...(e.contractLog ?? []), { day, text }].slice(-8); };
const crewOf = (s: GameData) => s.employees.filter((e) => e.employmentType !== 'INHABER');
const worksActive = (s: GameData) => s.works?.status === 'AKTIV';

export const OPS = {
  fee: 60, licenseCost: 350, licenseDays: 10, commute: 40, commuteEvery: 30, voucherMax: 50, gearCost: 45, praiseCooldown: 30,
  pairMax: 14, goalMin: 1.2, feedbackCooldown: 7, controlCooldown: 5, controlWindow: 30, probationShifts: 30, leaveWishWait: 7,
  absMax: 7, leaveMax: 10, compMax: 3, abmahnWindow: 180,
};

// ---------- Geld: Kasse + Journal, Objektleiter-Budget ----------
export function spendCheck(s: GameData, amount: number): string | null {
  if (s.cash < amount) return `Kasse reicht nicht (${eur0(amount)}).`;
  const b = bossAllows(s, amount); return b.ok ? null : b.message;
}
function spend(s: GameData, amount: number, label: string): void { if (amount <= 0) return; s.cash -= amount; book(s, 'HR', -amount, label); areaNote(s, amount); }
const climate = (s: GameData, d: number) => { s.teamClimate = clamp(s.teamClimate + d, 0, 100); };
const othersMorale = (s: GameData, id: string, d: number) => { for (const o of crewOf(s)) if (o.id !== id) o.morale = clamp(o.morale + d, 0, 100); };

// ---------- Abwesenheit & Wirkung auf Einsätze ----------
export const absenceOf = (s: Pick<GameData, 'day'>, e: Employee) => absentOf(e, s.day);
export const affectedContracts = (s: GameData, id: string, from: number, to: number): ActiveContract[] =>
  s.contracts.filter((c) => c.assignedEmployeeId === id && !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? false : [...Array(Math.max(0, to - from + 1)).keys()].some((i) => c.scheduledDays.includes((from + i) % 7))));

// =====================================================================
// 1) Weiterbildung & Förderung
// =====================================================================
/** Kurs direkt aus der Karte buchen (frühester günstiger Start). */
/** Einzige Buchungsfunktion für Kurse (Mitarbeiter-Center und Weiterbildungs-Tab): Bereichsbudget + Journal einheitlich. */
export function bookCourseChecked(s: GameData, id: string, courseId: CourseId, start: number): R {
  const c = COURSES[courseId]; if (!c) return bad('Kurs unbekannt.');
  const b = bossAllows(s, c.cost); if (!b.ok) return bad(b.message);
  const r = bookCourse(s, id, courseId, start); if (!r.ok) return bad(r.message);
  Object.assign(s, r.state); areaNote(s, c.cost); return good(r.message);
}
export function courseFor(s: GameData, id: string, courseId: CourseId): R {
  const e = emp(s, id); const c = COURSES[courseId]; if (!e || !c) return bad('Person oder Kurs unbekannt.');
  if (e.employmentType === 'INHABER') return bad('Kurse für dich selbst buchst du im Weiterbildungs-Tab.');
  return bookCourseChecked(s, id, courseId, bestStart(s, id, c.days));
}
/** Hospitation: Person arbeitet mit Mentor – XP ×1,5, Qualität +1,5, Dauer ×1,04 (Erklärzeit). */
export function pairCheck(s: GameData, id: string, mentorId: string): string | null {
  const e = emp(s, id), m = emp(s, mentorId); if (!e || !m) return 'Person nicht gefunden.';
  if (e.employmentType === 'INHABER') return 'Der Inhaber braucht keine Hospitation.';
  if (id === mentorId) return 'Nicht mit sich selbst.';
  const err = canMentor(m); if (err) return err;
  if (e.pairWith && s.day <= e.pairWith.until) return 'Läuft bereits eine Hospitation.';
  if (absentOf(m, s.day) || trainingOf(s, mentorId, s.day) || absentOf(e, s.day)) return 'Mentor oder Person ist abwesend.';
  const a = s.contracts.filter((c) => c.assignedEmployeeId === id), b = s.contracts.filter((c) => c.assignedEmployeeId === mentorId);
  if (!a.some((x) => b.some((y) => y.offer.requiredShift === x.offer.requiredShift))) return `${first(e)} und ${first(m)} haben keine gemeinsame Schicht – Hospitation wäre wirkungslos.`;
  if (bondOf(s, id, mentorId) <= -40) return 'Die beiden verstehen sich schlecht – erst Konflikt klären.';
  return null;
}
export function startPair(s: GameData, id: string, mentorId: string, days = 7): R {
  const err = pairCheck(s, id, mentorId); if (err) return bad(err);
  const e = emp(s, id)!, m = emp(s, mentorId)!; const d = clamp(Math.round(days), 3, OPS.pairMax);
  e.pairWith = { mentorId, until: s.day + d }; logTo(e, s.day, `Hospitation bei ${m.name} (${d} Tage)`);
  return good(`${e.name} arbeitet ${d} Tage mit ${m.name}: XP ×1,5, Qualität +1,5 – dafür Einsätze ca. 4 % länger.`);
}
/** Entwicklungsziel: +25 % XP im Bereich, Bilanz nach Ablauf. */
export function goalCheck(s: GameData, id: string, skill: SkillId, days: number): string | null {
  const e = emp(s, id); if (!e) return 'Person nicht gefunden.'; if (e.employmentType === 'INHABER') return 'Für dich selbst: Du entwickelst dich über die Arbeit.';
  if (e.goal && s.day <= e.goal.until) return 'Ein Entwicklungsziel läuft bereits.';
  if (![14, 28].includes(days)) return 'Zeitraum 14 oder 28 Tage.';
  const sk = ensureSkills(e); if ((sk.xp[skill] ?? 0) >= ceilXp(sk.apt[skill]) - 0.5) return `${SKILL_INFO[skill].label}: Obergrenze der Anlage erreicht.`;
  return null;
}
export function setGoal(s: GameData, id: string, skill: SkillId, days: number): R {
  const err = goalCheck(s, id, skill, days); if (err) return bad(err); const e = emp(s, id)!; const sk = ensureSkills(e);
  const target = Math.round(days * OPS.goalMin); e.goal = { skill, start: s.day, until: s.day + days, xp0: sk.xp[skill] ?? 0, target };
  logTo(e, s.day, `Entwicklungsziel ${SKILL_INFO[skill].label} (${days} T)`); e.morale = clamp(e.morale + 1, 0, 100);
  return good(`Ziel: ${SKILL_INFO[skill].icon} ${SKILL_INFO[skill].label} – +${target} XP in ${days} Tagen (+25 % Lernen). Bilanz nach Ablauf: Erfolg → Moral/Treue ↑, sonst leichte Enttäuschung.`);
}
/** Führerschein-Zuschuss: Kosten sofort, Schein nach ~10 Tagen. */
export function licenseCheck(s: GameData, id: string): string | null {
  const e = emp(s, id); if (!e) return 'Person nicht gefunden.'; if (e.employmentType === 'INHABER') return 'Du hast bereits einen Führerschein.';
  if (e.hasDrivingLicense) return 'Hat bereits einen Führerschein.'; if (e.licensePending !== undefined) return 'Der Führerschein ist schon in Arbeit.';
  if (e.shiftsWorked < 20) return 'Erst ab 20 Schichten (Bindung an die Firma).';
  return spendCheck(s, OPS.licenseCost);
}
export function grantLicense(s: GameData, id: string): R {
  const err = licenseCheck(s, id); if (err) return bad(err); const e = emp(s, id)!;
  spend(s, OPS.licenseCost, `Führerschein-Zuschuss ${e.name}`); e.licensePending = s.day + OPS.licenseDays; e.loyalty = clamp(e.loyalty + 8, 0, 100); e.morale = clamp(e.morale + 4, 0, 100); logTo(e, s.day, `Führerschein-Zuschuss ${eur0(OPS.licenseCost)}`);
  return good(`${first(e)} bekommt ${eur0(OPS.licenseCost)} zum Führerschein (fertig in ca. ${OPS.licenseDays} Tagen, Treue +8) – danach fahrbereit im Fuhrpark.`);
}

// =====================================================================
// 2) Disziplin & Trennung
// =====================================================================
export type AbmahnReason = 'BESCHWERDE' | 'PROTOKOLL' | 'STUNDEN' | 'SONSTIGES';
export const REASON_LABEL: Record<AbmahnReason, string> = { BESCHWERDE: 'Kundenbeschwerde / unzufriedener Kunde', PROTOKOLL: 'Verstoß gegen Tuch-/Zonen-/Chemie-Protokoll', STUNDEN: 'Falsche Stundenmeldung (Zeitbetrug)', SONSTIGES: 'Sonstiges (ohne Beleg)' };
/** Belegt der echte Zustand den Vorwurf? (Unbelegte Abmahnungen sind unwirksam und kosten Vertrauen.) */
export function evidence(s: GameData, e: Employee, reason: AbmahnReason): { valid: boolean; proof: string } {
  const mine = s.contracts.filter((c) => c.assignedEmployeeId === e.id);
  if (reason === 'BESCHWERDE') { const c = mine.find((x) => x.satisfaction < 60); return c ? { valid: true, proof: `${c.offer.clientName}: Zufriedenheit ${Math.round(c.satisfaction)} %` } : { valid: false, proof: `Kein Kunde von ${e.name} ist derzeit unzufrieden.` }; }
  if (reason === 'PROTOKOLL') { const r = (s.shiftResults ?? []).find((x) => mine.some((c) => c.id === x.contractId) && x.rooms.some((q) => q.crossContaminated)); return r ? { valid: true, proof: `${r.clientName}: Kreuzkontamination in der letzten Schicht` } : { valid: false, proof: 'Kein Protokollverstoß in der letzten Schicht belegt.' }; }
  if (reason === 'STUNDEN') { const f = (s.fraud?.cases ?? []).find((c) => c.kind === 'TIMESHEET' && c.employeeId === e.id && c.status === 'DONE' && c.fraud && s.day - c.day <= 90); return f ? { valid: true, proof: `Zeitbetrug am Tag ${f.day + 1} bestätigt` } : { valid: false, proof: 'Kein bestätigter Zeitbetrug.' }; }
  return { valid: false, proof: 'Ohne Beleg.' };
}
export const abmahnungen = (s: GameData, e: Employee) => (e.discipline ?? []).filter((d) => d.kind === 'ABMAHNUNG' && d.valid && s.day - d.day <= OPS.abmahnWindow).length;
/** Ermahnung (mündlich) oder Abmahnung (schriftlich, Personalakte). */
export function discipline(s: GameData, id: string, kind: 'ERMAHNUNG' | 'ABMAHNUNG', reason: AbmahnReason): R {
  const e = emp(s, id); if (!e) return bad('Person nicht gefunden.'); if (e.employmentType === 'INHABER') return bad('Nicht für den Inhaber.');
  const ev = kind === 'ABMAHNUNG' ? evidence(s, e, reason) : { valid: true, proof: '' }; const rel = e.loyalty >= 70;
  e.discipline = [...(e.discipline ?? []), { day: s.day, kind, reason: REASON_LABEL[reason], valid: ev.valid }].slice(-10);
  if (kind === 'ERMAHNUNG') {
    e.morale = clamp(e.morale - 2, 0, 100); e.loyalty = clamp(e.loyalty - (rel ? 1 : 3), 0, 100); e.grievance = (e.grievance ?? 0) + 0.5; e.focusUntil = s.day + 14; logTo(e, s.day, `Ermahnung: ${REASON_LABEL[reason]}`);
    return good(`${first(e)} nimmt die Ermahnung ${rel ? 'sachlich auf (gute Basis)' : 'angespannt auf'}. 14 Tage mehr Fokus (Qualität +0,8). Moral −2, Treue −${rel ? 1 : 3}.`);
  }
  if (!ev.valid) {
    e.morale = clamp(e.morale - 14, 0, 100); e.loyalty = clamp(e.loyalty - 14, 0, 100); e.grievance = (e.grievance ?? 0) + 3; if (worksActive(s)) for (const o of crewOf(s)) if (o.id !== id) o.grievance = (o.grievance ?? 0) + 1.5; climate(s, -3);
    logTo(e, s.day, `Abmahnung ohne Beleg (unwirksam): ${REASON_LABEL[reason]}`);
    return good(`Abmahnung ohne Beleg: formal unwirksam, ${first(e)} ist verärgert (Moral −14, Treue −14${worksActive(s) ? ', Betriebsrat/Kolleg:innen reagieren' : ''}). ${ev.proof}`);
  }
  e.warningsCount += 1; e.morale = clamp(e.morale - 8, 0, 100); e.loyalty = clamp(e.loyalty - 6, 0, 100); e.grievance = (e.grievance ?? 0) + 1.5; e.focusUntil = s.day + 30; if (worksActive(s)) for (const o of crewOf(s)) if (o.id !== id) o.grievance = (o.grievance ?? 0) + 0.5;
  logTo(e, s.day, `Abmahnung: ${REASON_LABEL[reason]}`);
  return good(`Abmahnung in der Personalakte (Beleg: ${ev.proof}). 30 Tage Fokus (Qualität +0,8). Moral −8, Treue −6. Abmahnungen: ${abmahnungen(s, e)} – ab 2 ist eine fristlose Kündigung gedeckt – aber nur binnen ${FRISTLOS_DAYS} Tagen ab Kenntnis (§ 626 Abs. 2 BGB).`);
}
/** Freistellung ab morgen (bezahlt, Lohn läuft über Garantiestunden). Betriebsratsmitglieder sind geschützt. */
export function suspend(s: GameData, id: string, days: number, reason: string): R {
  const e = emp(s, id); if (!e) return bad('Person nicht gefunden.'); if (e.employmentType === 'INHABER') return bad('Nicht für den Inhaber.');
  if (!(days >= 1 && days <= OPS.absMax)) return bad(`Freistellung 1–${OPS.absMax} Tage.`);
  if (!reason.trim()) return bad('Grund angeben (Prüfung, Konflikt, Untersuchung).');
  if (e.suspendedUntil !== undefined && e.suspendedUntil >= s.day) return bad('Bereits freigestellt.');
  const w = worksOnFire(s, id); if (w.error && validMembers(s).includes(id)) return bad(w.error.replace('Kündigungsschutz', 'Schutz bei Freistellung'));
  e.suspendedFrom = s.day + 1; e.suspendedUntil = s.day + days; e.morale = clamp(e.morale - 3, 0, 100); e.loyalty = clamp(e.loyalty - 2, 0, 100); e.discipline = [...(e.discipline ?? []), { day: s.day, kind: 'FREISTELLUNG' as const, reason, valid: true }].slice(-10); logTo(e, s.day, `Freistellung ${days} T: ${reason}`);
  const n = affectedContracts(s, id, s.day + 1, s.day + days).length;
  return good(`${e.name} ist ab morgen ${days} Tage freigestellt (Lohn läuft weiter). ${n ? `⚠ ${n} Vertrag/Verträge fallen aus – neu besetzen!` : 'Keine Einsätze betroffen.'}`);
}

export type TerminationKind = 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS' | 'AUFHEBUNG';
export interface TermOption { /** v1.34: inhaltliche Stellungnahme des Betriebsrats (nach Ablauf der Anhörungsfrist) */ opinion?: HearingOpinion; kind: TerminationKind; label: string; allowed: boolean; reason: string; days: number; cost: number; notes: string[]; /** v1.30: Rechtsstand (Frist/Anhörung) im Klartext */ status?: string; /** nächster Schritt: Anhörung einleiten / abwarten / Kündigung aussprechen */ step?: 'HEARING_START' | 'HEARING_WAIT' | 'GO' }
/** § 626 Abs. 2 BGB: Die fristlose Kündigung ist nur binnen 2 Wochen ab Kenntnis des Kündigungsgrundes wirksam. */
export const FRISTLOS_DAYS = 14;
/** § 102 BetrVG: Anhörung des Betriebsrats vor jeder Kündigung – Stellungnahme bis 1 Woche (ordentlich) bzw. 3 Tage (außerordentlich). */
export const HEARING_DAYS: Record<'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS', number> = { ORDENTLICH: 7, PROBEZEIT: 7, FRISTLOS: 3 };
export interface FristlosState { grounds: boolean; inTime: boolean; known?: number; deadline?: number; left?: number; source?: string }
/** Kündigungsgrund + Zwei-Wochen-Frist: Kenntnis = jüngster belegter Anlass (Abmahnung bei ≥ 2 wirksamen, bestätigter Zeitbetrug). */
export function fristlosState(s: GameData, e: Employee): FristlosState {
  const cands: { day: number; source: string }[] = [];
  const warns = (e.discipline ?? []).filter((d) => d.kind === 'ABMAHNUNG' && d.valid && s.day - d.day <= OPS.abmahnWindow).sort((a, b) => a.day - b.day);
  if (warns.length >= 2) cands.push({ day: warns[warns.length - 1].day, source: `${warns.length}. Abmahnung` });
  const f = (s.fraud?.cases ?? []).filter((c) => c.kind === 'TIMESHEET' && c.employeeId === e.id && c.status === 'DONE' && c.fraud && s.day - c.day <= 90).sort((a, b) => (a.resolvedDay ?? a.day) - (b.resolvedDay ?? b.day)).pop();
  if (f) cands.push({ day: f.resolvedDay ?? f.day, source: 'bestätigter Zeitbetrug' });
  if (!cands.length) return { grounds: false, inTime: false };
  const best = cands.sort((a, b) => b.day - a.day)[0]; const deadline = best.day + FRISTLOS_DAYS;
  return { grounds: true, inTime: s.day <= deadline, known: best.day, deadline, left: deadline - s.day, source: best.source };
}
/**
 * v1.34: Inhaltliche Stellungnahme des Betriebsrats am Ende der Anhörungsfrist. Rein/deterministisch aus dem echten Zustand (kein Zufall):
 * fehlende Abmahnung, lange Betriebszugehörigkeit, hohe Loyalität, Unterhaltspflichten, Betreuungsaufgaben sprechen **gegen** die Kündigung;
 * belegte Abmahnungen, bestätigter Zeitbetrug, fehlende Einsatzmöglichkeit und ein gutes Verhältnis zum Betriebsrat dafür. Fristlos: Grund (§ 626 BGB) entscheidet.
 */
export const OPINION = { bedenken: 2, widerspruch: 4 };
export function hearingOpinion(s: GameData, e: Employee, kind: 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS'): HearingOpinion {
  const reasons: { text: string; weight: number }[] = []; const add = (text: string, weight: number) => reasons.push({ text, weight });
  const warns = abmahnungen(s, e); const fr = fristlosState(s, e);
  if (kind === 'FRISTLOS') { if (fr.grounds && fr.inTime) add(`Wichtiger Grund belegt (${fr.source}) – Zwei-Wochen-Frist läuft noch`, -3); else if (fr.grounds) add('Wichtiger Grund, aber Zwei-Wochen-Frist (§ 626 BGB) verstrichen', 3); else add('Kein belegter wichtiger Grund für eine fristlose Kündigung', 3); }
  else if (warns === 0) add('Keine wirksame Abmahnung – eine Kündigung aus Verhalten wäre kaum haltbar', kind === 'PROBEZEIT' ? 1 : 2);
  else add(`${warns} wirksame Abmahnung${warns > 1 ? 'en' : ''} in der Akte`, -Math.min(2, warns));
  const pos: { text: string; weight: number }[] = [];
  if (e.shiftsWorked >= 720) pos.push({ text: 'Sehr lange Betriebszugehörigkeit (über 720 Schichten)', weight: 2 }); else if (e.shiftsWorked >= 360) pos.push({ text: 'Lange Betriebszugehörigkeit (über 360 Schichten)', weight: 1 });
  if (e.loyalty >= 70) pos.push({ text: 'Hohe Loyalität / gutes Arbeitsverhältnis', weight: 1 });
  if (e.childrenCount > 0) pos.push({ text: `Unterhaltspflichten (${e.childrenCount} Kind${e.childrenCount > 1 ? 'er' : ''}) – soziale Auswahl`, weight: 1 });
  if (s.employees.some((o) => o.mentorId === e.id)) pos.push({ text: 'Betreut Kolleg:innen (Anleitung)', weight: 1 });
  const k = kind === 'PROBEZEIT' ? 0.5 : kind === 'FRISTLOS' ? 0.5 : 1; // in der Probezeit/bei wichtigem Grund zählt die Sozialauswahl weniger
  for (const p of pos) add(p.text, Math.round(p.weight * k * 2) / 2);
  if (kind === 'PROBEZEIT') add('Probezeit: der Betriebsrat hält sich meist zurück', -1);
  if (!s.contracts.some((c) => c.assignedEmployeeId === e.id)) add('Keine Einsatzmöglichkeit mehr – kein Arbeitsplatz im Betrieb', -1);
  if (s.works?.supported) add('Gutes Verhältnis zum Betriebsrat (von dir unterstützt)', -1);
  if ((s.works?.obstructed ?? 0) > 0) add('Der Betriebsrat fühlt sich von dir behindert', 1);
  const score = Math.round(reasons.reduce((a, r) => a + r.weight, 0) * 2) / 2;
  const stance: HearingOpinion['stance'] = score >= OPINION.widerspruch ? 'WIDERSPRUCH' : score >= OPINION.bedenken ? 'BEDENKEN' : 'ZUSTIMMUNG';
  return { stance, score, day: s.day, reasons: reasons.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)) };
}
export const STANCE_LABEL: Record<HearingOpinion['stance'], { label: string; icon: string }> = { ZUSTIMMUNG: { label: 'Keine Bedenken (Zustimmung)', icon: '✅' }, BEDENKEN: { label: 'Bedenken', icon: '⚠️' }, WIDERSPRUCH: { label: 'Widerspruch', icon: '⛔' } };
export type HearingChoice = 'PROCEED' | 'WITHDRAW' | 'SEVERANCE' | 'WARN';
/** Folgen einer Kündigung trotz Bedenken/Widerspruch (Vergleich/Abfindung, Ruf, Klima). */
export function proceedCost(e: Employee, op: HearingOpinion | undefined): number { return !op || op.stance === 'ZUSTIMMUNG' ? 0 : Math.round(monthlyPay(e) * (op.stance === 'WIDERSPRUCH' ? 1.5 : 0.5)); }
/** Stand der Betriebsrat-Anhörung zur gewünschten Kündigungsart (nur bei aktivem Betriebsrat). */
export function hearingStep(s: GameData, e: Employee, kind: 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS'): { step: 'GO' | 'HEARING_START' | 'HEARING_WAIT'; readyDay?: number; opinion?: HearingOpinion } {
  if (!worksActive(s)) return { step: 'GO' };
  const h = e.hearing; if (!h || h.kind !== kind) return { step: 'HEARING_START' };
  const readyDay = h.day + HEARING_DAYS[kind];
  return s.day >= readyDay ? { step: 'GO', readyDay, opinion: h.opinion ?? hearingOpinion(s, e, kind) } : { step: 'HEARING_WAIT', readyDay };
}
const monthlyPay = (e: Employee) => Math.round(e.hourlyGross * Math.max(ECON.guaranteedHours[e.employmentType] ?? 0, e.monthlyHoursWorked, 40));
/** v1.29: nach der Probezeit gilt mindestens die gesetzliche Frist von 4 Wochen (§ 622 BGB); Probezeit-Kündigung separat (7 Tage). */
export const noticeDays = (e: Employee): number => (e.shiftsWorked < 360 ? 28 : 56);
export const severance = (e: Employee): number => Math.round(e.hourlyGross * 40 * Math.min(4, 0.5 + e.shiftsWorked / 240));
export function terminationOptions(s: GameData, e: Employee): TermOption[] {
  const member = validMembers(s).includes(e.id); const w = worksOnFire(s, e.id); const fr = fristlosState(s, e); const grounds = fr.grounds && fr.inTime;
  const br = worksActive(s);
  const stepOf = (k: 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS') => hearingStep(s, e, k);
  const hearingNote = (k: 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS'): { notes: string[]; step?: TermOption['step']; line: string; opinion?: HearingOpinion } => {
    if (!br) return { notes: [], line: '' };
    const h = stepOf(k); const wait = HEARING_DAYS[k];
    if (h.step === 'GO') { const op = h.opinion; const L = op ? STANCE_LABEL[op.stance] : null; return { notes: [op && op.stance !== 'ZUSTIMMUNG' ? `Betriebsrat: ${L!.label} – du entscheidest, wie es weitergeht (Kündigung trotzdem ≈ ${eur0(proceedCost(e, op))} Vergleich).` : 'Betriebsrat angehört (§ 102 BetrVG), keine Bedenken – Kündigung kann ausgesprochen werden.'], step: 'GO', line: op ? `Stellungnahme: ${L!.icon} ${L!.label}.` : 'Anhörung abgeschlossen.', opinion: op }; }
    if (h.step === 'HEARING_WAIT') return { notes: [`Betriebsrat-Anhörung läuft bis Tag ${(h.readyDay ?? 0) + 1} (§ 102 BetrVG).`], step: 'HEARING_WAIT', line: `Anhörung läuft bis Tag ${(h.readyDay ?? 0) + 1}.` };
    return { notes: [`Vor der Kündigung muss der Betriebsrat angehört werden (§ 102 BetrVG, ${wait} Tage Frist für die Stellungnahme). Ohne Anhörung wäre die Kündigung unwirksam.`], step: 'HEARING_START', line: `Anhörung nötig (${wait} Tage).` };
  };
  const out: TermOption[] = [];
  const hO = hearingNote('ORDENTLICH');
  out.push({ kind: 'ORDENTLICH', label: 'Ordentliche Kündigung', allowed: !w.error, reason: w.error ?? '', days: noticeDays(e), cost: w.cost, notes: [`Frist ${noticeDays(e)} Tage (Stand: ${e.shiftsWorked} Schichten).`, ...(w.cost ? [`Abfindung nach Betriebsrat-Anhörung ${eur0(w.cost)}.`] : []), ...hO.notes, 'Team-Stimmung −2.'], step: hO.step, status: hO.line || undefined, opinion: hO.opinion });
  const prob = e.shiftsWorked < OPS.probationShifts; const hP = hearingNote('PROBEZEIT');
  out.push({ kind: 'PROBEZEIT', label: 'Probezeit-Kündigung', allowed: prob && !member, reason: !prob ? `Probezeit vorbei (≥ ${OPS.probationShifts} Schichten).` : member ? 'Betriebsratsmitglied geschützt.' : '', days: 7, cost: 0, notes: ['Frist 7 Tage, keine Abfindung.', ...hP.notes], step: hP.step, status: hP.line || undefined, opinion: hP.opinion });
  const hF = hearingNote('FRISTLOS');
  const frNotes: string[] = [];
  let frStatus = '';
  if (fr.grounds && fr.inTime) { frStatus = `Kenntnis am Tag ${(fr.known ?? 0) + 1} (${fr.source}) – Kündigung noch bis Tag ${(fr.deadline ?? 0) + 1} möglich (${Math.max(0, fr.left ?? 0)} T, § 626 Abs. 2 BGB).`; frNotes.push('Wichtiger Grund belegt.', frStatus, 'Sofort, keine Kosten.'); }
  else if (fr.grounds) { frStatus = `Frist verstrichen: Kenntnis am Tag ${(fr.known ?? 0) + 1} (${fr.source}), Zwei-Wochen-Frist endete am Tag ${(fr.deadline ?? 0) + 1} (§ 626 Abs. 2 BGB).`; frNotes.push(`⚠ ${frStatus}`, `Ohne wirksamen Grund droht eine Kündigungsschutzklage – nur per Vergleich: ${eur0(monthlyPay(e) * 3)}, Ruf −1, Team −6.`); }
  else { frStatus = 'Kein belegter wichtiger Grund (≥ 2 Abmahnungen oder bestätigter Zeitbetrug).'; frNotes.push(`⚠ ${frStatus}`, `Kündigungsschutzklage droht – nur per Vergleich: ${eur0(monthlyPay(e) * 3)}, Ruf −1, Team −6.`); }
  if (br && hF.step === 'HEARING_START' && fr.grounds && fr.inTime && (fr.left ?? 0) < HEARING_DAYS.FRISTLOS) frNotes.push(`⚠ Anhörung braucht ${HEARING_DAYS.FRISTLOS} Tage, die Frist endet früher – die fristlose Kündigung würde zu spät kommen.`);
  out.push({ kind: 'FRISTLOS', label: 'Fristlose Kündigung', allowed: !member, reason: member ? 'Betriebsratsmitglied: nur mit Zustimmung des Betriebsrats.' : '', days: 0, cost: grounds ? 0 : monthlyPay(e) * 3, notes: [...frNotes, ...hF.notes], step: hF.step, status: [frStatus, hF.line].filter(Boolean).join(' '), opinion: hF.opinion });
  const ab = severance(e);
  out.push({ kind: 'AUFHEBUNG', label: 'Aufhebungsvertrag', allowed: true, reason: '', days: 7, cost: ab, notes: [`Abfindung ${eur0(ab)}, Ende in 7 Tagen.`, 'Kein Streit, Ruf unberührt, keine Anhörung nötig.'], step: 'GO' });
  return out;
}
/** Person endgültig entfernen (Verträge/Crews/Anleitung/Kurse bereinigen). */
export function removeEmployee(s: GameData, id: string): void {
  s.employees = s.employees.filter((e) => e.id !== id).map((e) => (e.mentorId === id ? { ...e, mentorId: undefined } : e.pairWith?.mentorId === id ? { ...e, pairWith: undefined } : e));
  for (const c of s.contracts) if (c.assignedEmployeeId === id) c.assignedEmployeeId = '';
  s.crews = (s.crews ?? []).map((c) => ({ ...c, memberIds: c.memberIds.filter((x) => x !== id), driverId: c.driverId === id ? null : c.driverId }));
  s.training = (s.training ?? []).filter((t) => t.empId !== id);
}
export function terminate(s: GameData, id: string, kind: TerminationKind, choice?: HearingChoice): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Nicht möglich.'); if (e.leavesDay !== undefined) return bad('Das Arbeitsverhältnis ist bereits beendet/gekündigt.');
  const o = terminationOptions(s, e).find((x) => x.kind === kind); if (!o) return bad('Unbekannte Art.'); if (!o.allowed) return bad(o.reason);
  if (kind !== 'AUFHEBUNG' && worksActive(s)) { // v1.30: § 102 BetrVG – erst anhören, dann kündigen
    const hs = hearingStep(s, e, kind);
    if (hs.step === 'HEARING_START') {
      const fr0 = fristlosState(s, e);
      e.hearing = { day: s.day, kind }; logTo(e, s.day, `Betriebsrat-Anhörung (${o.label}) eingeleitet`);
      const until = s.day + HEARING_DAYS[kind];
      const late = kind === 'FRISTLOS' && fr0.grounds && fr0.inTime && until > (fr0.deadline ?? Infinity);
      return good(`Betriebsrat angehört (§ 102 BetrVG): Stellungnahme bis Tag ${until + 1}. Danach kannst du ${o.label.toLowerCase()} aussprechen.${late ? ` ⚠ Die Zwei-Wochen-Frist (§ 626 BGB) endet am Tag ${(fr0.deadline ?? 0) + 1} – dann wäre der Grund verfristet.` : ''}`);
    }
    if (hs.step === 'HEARING_WAIT') return bad(`Betriebsrat-Anhörung läuft noch bis Tag ${(hs.readyDay ?? 0) + 1} (§ 102 BetrVG).`);
    const op = hs.opinion;
    if (op && op.stance !== 'ZUSTIMMUNG') { // v1.34: Bedenken/Widerspruch – der Spieler entscheidet
      const L = STANCE_LABEL[op.stance];
      if (!choice) return bad(`Der Betriebsrat hat ${op.stance === 'WIDERSPRUCH' ? 'Widerspruch eingelegt' : 'Bedenken geäußert'} (${op.reasons.filter((r) => r.weight > 0).slice(0, 2).map((r) => r.text).join('; ')}). Entscheide: Kündigung zurücknehmen, trotzdem kündigen, Aufhebungsvertrag anbieten oder erst abmahnen.`);
      if (choice === 'WITHDRAW') { e.hearing = undefined; e.loyalty = clamp(e.loyalty + 4, 0, 100); e.morale = clamp(e.morale + 3, 0, 100); climate(s, 1); logTo(e, s.day, 'Kündigung nach Betriebsrat-Stellungnahme zurückgenommen'); return good(`Kündigung von ${first(e)} zurückgenommen – Betriebsrat (${L.label}) und Team atmen auf. Treue +4, Moral +3, Klima +1.`); }
      if (choice === 'SEVERANCE') { e.hearing = undefined; return terminate(s, id, 'AUFHEBUNG'); }
      if (choice === 'WARN') { if (abmahnungen(s, e) > 0) return bad('Es liegt schon eine wirksame Abmahnung vor – wähle eine andere Entscheidung.'); e.hearing = undefined; const r = discipline(s, id, 'ERMAHNUNG', 'SONSTIGES'); return r.ok ? good(`Statt zu kündigen: Ermahnung für ${first(e)} (Betriebsrat: ${L.label}). ${r.message}`) : r; }
      if (choice === 'PROCEED') {
        const extra = proceedCost(e, op); const err = extra > 0 ? spendCheck(s, o.cost + extra) : null; if (err) return bad(err);
        e.hearing = { ...(e.hearing ?? { day: s.day, kind: kind as 'ORDENTLICH' | 'PROBEZEIT' | 'FRISTLOS' }), opinion: { stance: 'ZUSTIMMUNG', score: 0, day: s.day, reasons: [{ text: 'Spieler kündigt trotz Stellungnahme', weight: 0 }] } };
        if (extra > 0) spend(s, extra, `Vergleich nach ${op.stance === 'WIDERSPRUCH' ? 'Widerspruch' : 'Bedenken'} des Betriebsrats (${e.name})`);
        climate(s, op.stance === 'WIDERSPRUCH' ? -3 : -1); if (op.stance === 'WIDERSPRUCH') s.reputation = clamp(s.reputation - 0.5, 0, 100);
        s.works = s.works ? { ...s.works, supported: false, history: [...s.works.history, { day: s.day, text: `Kündigung ${e.name} trotz ${L.label} des Betriebsrats` }].slice(-30) } : s.works;
        logTo(e, s.day, `Kündigung trotz ${L.label} des Betriebsrats (Vergleich ${eur0(extra)})`);
        const base = terminate(s, id, kind); return base.ok ? good(`${base.message} Trotz ${L.label}: Vergleich ${eur0(extra)}${op.stance === 'WIDERSPRUCH' ? ', Ruf −0,5, Klima −3' : ', Klima −1'}; das Verhältnis zum Betriebsrat leidet.`) : base;
      }
    }
  }
  if (o.cost > 0) { const err = spendCheck(s, o.cost); if (err) return bad(err); }
  const frS = fristlosState(s, e); const grounds = frS.grounds && frS.inTime; e.hearing = undefined; const n = s.contracts.filter((c) => c.assignedEmployeeId === id).length;
  if (o.cost > 0) spend(s, o.cost, `${o.label} ${e.name}${kind === 'AUFHEBUNG' ? ' – Abfindung' : kind === 'FRISTLOS' ? ' – Vergleich' : ''}`);
  if (kind === 'FRISTLOS') {
    if (!grounds) { s.reputation = clamp(s.reputation - 1, 0, 100); climate(s, -6); othersMorale(s, id, -3); } else { climate(s, -1); }
    const name = e.name; removeEmployee(s, id);
    return good(`${name}: fristlos beendet${grounds ? '' : `, Vergleich ${eur0(o.cost)} (Ruf −1, Team −6${frS.grounds ? ', Frist § 626 BGB verstrichen' : ''})`}. ${n ? `⚠ ${n} Vertrag/Verträge neu besetzen.` : ''}`);
  }
  e.leavesDay = s.day + o.days; e.leaveKind = kind === 'ORDENTLICH' ? 'ORDENTLICH' : kind === 'PROBEZEIT' ? 'PROBEZEIT' : 'AUFHEBUNG'; e.loyalty = clamp(e.loyalty - 10, 0, 100); e.morale = clamp(e.morale - 6, 0, 100);
  climate(s, kind === 'AUFHEBUNG' ? -1 : -2); othersMorale(s, id, kind === 'AUFHEBUNG' ? -0.5 : -1.5); logTo(e, s.day, `${o.label}: Ende Tag ${e.leavesDay + 1}`);
  return good(`${e.name}: ${o.label} – Ende am Tag ${e.leavesDay + 1}${o.cost ? `, Abfindung ${eur0(o.cost)}` : ''}. ${n ? `⚠ ${n} Vertrag/Verträge bis dahin neu besetzen.` : ''}`);
}

// =====================================================================
// 3) Vertrag, Zeit & Benefits
// =====================================================================
export type EmpType = 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT';
export const EMP_LABEL: Record<string, string> = { MINIJOB: 'Minijob', TEILZEIT: 'Teilzeit', VOLLZEIT: 'Vollzeit', VORARBEITER: 'Vorarbeiter' };
const projectedMonthly = (s: GameData, e: Employee, rate: number) => s.contracts.filter((c) => c.assignedEmployeeId === e.id).reduce((a, c) => a + (c.offer.frequencyPerWeek === 0 ? 0.3 : c.offer.frequencyPerWeek * WEEKS_PER_MONTH) * c.estimatedHoursPerVisit * rate, 0);
export function employmentPreview(s: GameData, e: Employee, to: EmpType): { error: string | null; guaranteedFrom: number; guaranteedTo: number; fixedDelta: number; notes: string[] } {
  const gF = ECON.guaranteedHours[e.employmentType] ?? 0, gT = ECON.guaranteedHours[to]; const notes: string[] = [];
  let error: string | null = null;
  if (e.employmentType === 'INHABER' || e.employmentType === 'VORARBEITER') error = 'Vorarbeiter/Inhaber: Vertragsart ist Teil der Position.';
  else if (e.employmentType === to) error = 'Bereits in dieser Vertragsart.';
  else if (to === 'MINIJOB') { const m = projectedMonthly(s, e, e.hourlyGross); if (m > MINIJOB_LIMIT || e.monthlyEarningsGross + (e.monthlyBonus ?? 0) > MINIJOB_LIMIT * 0.8) error = `Minijob-Grenze (${MINIJOB_LIMIT} €): geplante Einsätze ≈ ${eur0(m)}/Monat.`; if (e.role) error = error ?? 'Mit Position nicht als Minijob.'; }
  const fixedDelta = Math.round((gT - gF) * e.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate));
  notes.push(`Garantierte Stunden ${gF} → ${gT} h/Monat (≈ ${fixedDelta >= 0 ? '+' : '−'}${eur0(Math.abs(fixedDelta))}/Monat Fixkosten).`);
  if (to === 'MINIJOB') notes.push(`Minijob: Verdienst höchstens ${MINIJOB_LIMIT} €/Monat.`);
  if (e.employmentType === 'MINIJOB') notes.push('Sozialversicherung wird fällig (Arbeitgeberanteil).');
  return { error, guaranteedFrom: gF, guaranteedTo: gT, fixedDelta, notes };
}
export function changeEmployment(s: GameData, id: string, to: EmpType): R {
  const e = emp(s, id); if (!e) return bad('Person nicht gefunden.'); const p = employmentPreview(s, e, to); if (p.error) return bad(p.error);
  const err = spendCheck(s, OPS.fee); if (err) return bad(err); const up = ['MINIJOB', 'TEILZEIT', 'VOLLZEIT'].indexOf(to) > ['MINIJOB', 'TEILZEIT', 'VOLLZEIT'].indexOf(e.employmentType); const from = e.employmentType;
  e.employmentType = to; spend(s, OPS.fee, `Vertragsänderung ${e.name}: ${EMP_LABEL[from]} → ${EMP_LABEL[to]}`); e.loyalty = clamp(e.loyalty + (up ? 4 : -4), 0, 100); e.morale = clamp(e.morale + (up ? 4 : -5), 0, 100); if (to === 'MINIJOB') e.hoursCap = undefined;
  logTo(e, s.day, `Vertrag ${EMP_LABEL[from]} → ${EMP_LABEL[to]}`);
  return good(`${e.name}: jetzt ${EMP_LABEL[to]} (${OPS.fee} € Vertragsänderung). ${p.notes[0]}`);
}
export function setHoursCap(s: GameData, id: string, cap: number | null): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.');
  if (cap === null) { e.hoursCap = undefined; return good(`${first(e)}: Stundenkontingent aufgehoben.`); }
  const max = e.employmentType === 'MINIJOB' ? Math.floor(MINIJOB_LIMIT / Math.max(1, e.hourlyGross)) : 200;
  if (!(cap >= 20 && cap <= max)) return bad(`Kontingent 20–${max} h/Monat.`);
  e.hoursCap = Math.round(cap); return good(`${first(e)}: höchstens ${e.hoursCap} h/Monat geplant – Überschreitung wird als Überlastung gewertet (Unmut), die Planung warnt.`);
}
export function leaveCheck(s: GameData, e: Employee, kind: 'URLAUB' | 'AUSGLEICH', days: number): string | null {
  if (e.employmentType === 'INHABER') return 'Für dich: Auszeit im Privatleben.';
  if (absentOf(e, s.day + 1)) return 'Bereits abwesend.';
  if (kind === 'URLAUB' && !(days >= 1 && days <= OPS.leaveMax)) return `Urlaub 1–${OPS.leaveMax} Tage.`;
  if (kind === 'AUSGLEICH') { if (!(days >= 1 && days <= OPS.compMax)) return `Freizeitausgleich 1–${OPS.compMax} Tage.`; const over = e.monthlyHoursWorked - (ECON.guaranteedHours[e.employmentType] ?? 0); if (over < days * 6) return `Zu wenig Mehrstunden (${Math.max(0, Math.round(over))} h, nötig ${days * 6} h).`; }
  return null;
}
export function grantLeave(s: GameData, id: string, kind: 'URLAUB' | 'AUSGLEICH', days: number): R {
  const e = emp(s, id); if (!e) return bad('Person nicht gefunden.'); const err = leaveCheck(s, e, kind, days); if (err) return bad(err);
  e.leaveFrom = s.day + 1; e.leaveUntil = s.day + days; e.lastLeaveDay = s.day; e.leaveWish = undefined;
  const rest = Math.min(40, days * (kind === 'URLAUB' ? 6 : 8)); e.exhaustion = clamp(e.exhaustion - rest, 0, 100); e.morale = clamp(e.morale + (kind === 'URLAUB' ? 3 : 2), 0, 100); e.loyalty = clamp(e.loyalty + 1, 0, 100); logTo(e, s.day, `${kind === 'URLAUB' ? 'Urlaub' : 'Freizeitausgleich'} ${days} T`);
  const n = affectedContracts(s, id, s.day + 1, s.day + days).length;
  return good(`${e.name}: ${days} Tage ${kind === 'URLAUB' ? 'Urlaub' : 'Freizeitausgleich'} ab morgen (Erschöpfung −${rest}, Moral ↑). ${n ? `⚠ ${n} Vertrag/Verträge fallen aus – neu besetzen!` : 'Keine Einsätze betroffen.'}`);
}
export function answerLeaveWish(s: GameData, id: string, approve: boolean): R {
  const e = emp(s, id); if (!e?.leaveWish) return bad('Kein Urlaubswunsch offen.');
  if (approve) return grantLeave(s, id, 'URLAUB', 3);
  e.leaveWish = undefined; e.lastLeaveDay = s.day; e.morale = clamp(e.morale - 3, 0, 100); e.loyalty = clamp(e.loyalty - 2, 0, 100); return good(`${first(e)} hat Verständnis, ist aber enttäuscht (Moral −3, Treue −2).`);
}
/** Stammobjekt: feste Zuteilung, Vertrautheit (+0,8 Qualität im Objekt). */
export function setHome(s: GameData, id: string, contractId: string | null): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.');
  if (contractId === null) { e.homeOfferId = undefined; return good(`${first(e)}: kein Stammobjekt mehr.`); }
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  if (c.assignedEmployeeId !== id) { const r = reassignContract(s, contractId, id); if (!r.ok) return r; }
  for (const o of s.employees) if (o.homeOfferId === c.offer.id && o.id !== id) o.homeOfferId = undefined;
  e.homeOfferId = c.offer.id; e.loyalty = clamp(e.loyalty + 3, 0, 100); logTo(e, s.day, `Stammobjekt ${c.offer.clientName}`);
  return good(`${e.name} ist Stammkraft bei ${c.offer.clientName}: Qualität +0,8 dort, Treue +3.`);
}
export const homeContract = (s: GameData, e: Employee) => (e.homeOfferId ? s.contracts.find((c) => c.offer.id === e.homeOfferId) : undefined);
export function setCommute(s: GameData, id: string, on: boolean): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.'); e.perks = { ...(e.perks ?? {}) };
  if (!on) { e.perks.commuteNext = undefined; return good(`${first(e)}: Fahrtkostenzuschuss beendet.`); }
  if (e.perks.commuteNext !== undefined) return bad('Läuft bereits.'); const err = spendCheck(s, OPS.commute); if (err) return bad(err);
  spend(s, OPS.commute, `Fahrtkostenzuschuss ${e.name}`); e.perks.commuteNext = s.day + OPS.commuteEvery; e.loyalty = clamp(e.loyalty + 3, 0, 100); e.morale = clamp(e.morale + 2, 0, 100);
  return good(`${first(e)} erhält ${eur0(OPS.commute)} Fahrtkostenzuschuss alle ${OPS.commuteEvery} Tage (Treue +3, später monatlich +1/+1).`);
}
/** Sachbezug (Gutschein) bis 50 €/Monat steuer-/abgabenfrei (Freigrenze § 8 EStG); mehr = Prämie. */
export function giveVoucher(s: GameData, id: string, amount: number): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.');
  if (amount > OPS.voucherMax) return bad(`Über ${OPS.voucherMax} € ist der Sachbezug nicht mehr abgabenfrei – zahle es als Prämie.`); if (!(amount >= 10)) return bad('Mindestens 10 €.');
  const month = Math.floor(s.day / 30); if (e.perks?.voucherMonth === month) return bad('In diesem Monat schon ein Gutschein ausgegeben (Freigrenze).');
  const err = spendCheck(s, amount); if (err) return bad(err);
  spend(s, amount, `Sachbezug-Gutschein ${e.name}`); e.perks = { ...(e.perks ?? {}), voucherMonth: month }; e.morale = clamp(e.morale + 4, 0, 100); e.loyalty = clamp(e.loyalty + 2, 0, 100);
  return good(`${first(e)} bekommt einen ${eur0(amount)}-Gutschein (abgabenfrei, zählt nicht gegen die Minijob-Grenze). Moral +4, Treue +2.`);
}
export function giveWorkwear(s: GameData, id: string): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.'); if (e.perks?.gear) return bad('Hat bereits Arbeitskleidung.');
  const err = spendCheck(s, OPS.gearCost); if (err) return bad(err); spend(s, OPS.gearCost, `Arbeitskleidung ${e.name}`); e.perks = { ...(e.perks ?? {}), gear: true }; e.morale = clamp(e.morale + 3, 0, 100); e.loyalty = clamp(e.loyalty + 2, 0, 100);
  return good(`${first(e)} trägt jetzt eigene Arbeitskleidung (${eur0(OPS.gearCost)}): Ermüdung −3 %, Moral +3.`);
}
export function praise(s: GameData, id: string): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Person nicht gefunden.');
  if (e.praisedDay !== undefined && s.day - e.praisedDay < OPS.praiseCooldown) return bad(`Auszeichnung erst in ${OPS.praiseCooldown - (s.day - e.praisedDay)} Tagen wieder.`);
  e.praisedDay = s.day; e.morale = clamp(e.morale + 6, 0, 100); e.loyalty = clamp(e.loyalty + 3, 0, 100); const n = crewOf(s).length; if (n > 3) othersMorale(s, id, -0.5);
  return good(`${first(e)} wird vor dem Team ausgezeichnet (Moral +6, Treue +3${n > 3 ? '; leichter Neid im Team' : ''}).`);
}

// =====================================================================
// 4) Team, Konflikte & Feedback
// =====================================================================
export interface Conflict { other: Employee; bond: number; shared: boolean }
const sharesShift = (s: GameData, a: string, b: string) => s.contracts.some((x) => x.assignedEmployeeId === a && s.contracts.some((y) => y.assignedEmployeeId === b && y.offer.requiredShift === x.offer.requiredShift));
export function conflictsOf(s: GameData, id: string): Conflict[] {
  return relationsOf(s, id).filter((r) => r.bond <= -20 || (chemistry(id, r.other.id) === -1 && r.bond < 0)).map((r) => ({ other: r.other, bond: r.bond, shared: sharesShift(s, id, r.other.id) }));
}
export const isApart = (s: GameData, a: string, b: string) => !!s.crew?.apart?.includes(pairKey(a, b));
export function mediate(s: GameData, aId: string, bId: string): R {
  const a = emp(s, aId), b = emp(s, bId); if (!a || !b || aId === bId) return bad('Zwei Personen wählen.'); const bond = bondOf(s, aId, bId);
  if (bond > -20) return bad('Kein offener Konflikt (Bindung nicht negativ genug).'); const err = spendCheck(s, MEDIATION_COST); if (err) return bad(err);
  spend(s, MEDIATION_COST, `Mediation ${a.name} / ${b.name}`); s.crew = { ...(s.crew ?? { bonds: {}, noted: [], swaps: [], lastChat: -9 }) }; s.crew.bonds = { ...s.crew.bonds, [pairKey(aId, bId)]: Math.min(60, bond + 30) };
  a.morale = clamp(a.morale + 2, 0, 100); b.morale = clamp(b.morale + 2, 0, 100);
  return good(`Mediation ${a.name.split(' ')[0]} / ${b.name.split(' ')[0]} (${eur0(MEDIATION_COST)}): Bindung ${Math.round(bond)} → ${Math.round(Math.min(60, bond + 30))}, Moral +2.`);
}
export function separate(s: GameData, aId: string, bId: string): R {
  const a = emp(s, aId), b = emp(s, bId); if (!a || !b || aId === bId) return bad('Zwei Personen wählen.'); if (isApart(s, aId, bId)) return bad('Bereits getrennt.');
  if (sharesShift(s, aId, bId)) return bad(`${first(a)} und ${first(b)} arbeiten noch in derselben Schicht – erst die Planung ändern (Vertrag neu einteilen).`);
  s.crew = { ...(s.crew ?? { bonds: {}, noted: [], swaps: [], lastChat: -9 }) }; s.crew.apart = [...(s.crew.apart ?? []), pairKey(aId, bId)];
  return good(`${first(a)} und ${first(b)} arbeiten getrennt: der Konflikt beruhigt sich wöchentlich (Bindung bis −20). Bleibt nur, solange ihre Schichten verschieden sind.`);
}

export interface ObjectIssue { id: string; text: string; fix: string }
/** Echte Probleme eines Objekts aus dem Zustand (Quelle des Feedbacks). */
export function objectIssues(s: GameData, c: ActiveContract): ObjectIssue[] {
  const out: ObjectIssue[] = []; const e = emp(s, c.assignedEmployeeId);
  if (c.offer.frequencyPerWeek > 0 && !c.hasKey) out.push({ id: 'key', text: 'Die Schlüsselübergabe fehlt – wir warten oder kommen nicht rein.', fix: 'Schlüssel beim Kunden abholen / im Vertrag klären.' });
  if (e) { const normal = normalVisitHours(s, c, e); if (c.estimatedHoursPerVisit < normal * 0.92) out.push({ id: 'time', text: `Die Zeit ist zu knapp (geplant ${c.estimatedHoursPerVisit.toFixed(1)} h, realistisch ${normal.toFixed(1)} h).`, fix: 'Stunden im Vertrag erhöhen oder Raumreihenfolge/Protokoll anpassen.' }); }
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined; if (m && (m as { condition?: number }).condition !== undefined && (m as { condition: number }).condition < 50) out.push({ id: 'machine', text: `Das Gerät „${m.name}“ ist ziemlich verschlissen.`, fix: 'Gerät warten/reparieren oder ersetzen.' });
  if (c.satisfaction < 60) out.push({ id: 'client', text: `Der Kunde ist unzufrieden (${Math.round(c.satisfaction)} %).`, fix: 'Qualität/Beschwerden prüfen, Stammkraft zuteilen.' });
  if (c.offer.maxNoiseDb && !c.assignedMachineId) out.push({ id: 'noise', text: `Lärmgrenze ${c.offer.maxNoiseDb} dB – ohne passendes Gerät mühsam.`, fix: 'Leises Gerät zuweisen.' });
  return out;
}
export function askFeedback(s: GameData, id: string, contractId: string): R & { issues?: ObjectIssue[] } {
  const e = emp(s, id); const c = s.contracts.find((x) => x.id === contractId); if (!e || !c || e.employmentType === 'INHABER') return bad('Person oder Objekt nicht gefunden.');
  if (e.lastFeedback !== undefined && s.day - e.lastFeedback < OPS.feedbackCooldown) return bad(`${first(e)} hat gerade erst berichtet (in ${OPS.feedbackCooldown - (s.day - e.lastFeedback)} T wieder).`);
  e.lastFeedback = s.day; e.morale = clamp(e.morale + 1, 0, 100); const all = objectIssues(s, c);
  const open = e.loyalty >= 40 ? all : all.slice(0, 1); // wenig Vertrauen: nur das Offensichtliche
  if (!all.length) return { ...good(`${first(e)}: „Bei ${c.offer.clientName} läuft es rund – nichts Auffälliges.“`), issues: [] };
  if (!open.length) return { ...good(`${first(e)} winkt ab.`), issues: [] };
  return { ...good(`${first(e)} zu ${c.offer.clientName}: ${open.map((i) => `„${i.text}“`).join(' ')}${e.loyalty < 40 && all.length > 1 ? ' (mehr erzählt er/sie dir erst mit mehr Vertrauen)' : ''}`), issues: open };
}
/** Stichprobe: prüft Arbeit/Meldungen; deckt ggf. Negativ-Eigenschaft oder Zeitbetrug auf. Häufige Kontrollen kosten Vertrauen. */
export function spotCheck(s: GameData, id: string): R {
  const e = emp(s, id); if (!e || e.employmentType === 'INHABER') return bad('Nicht für den Inhaber.');
  const recent = (e.controls ?? []).filter((d) => s.day - d < OPS.controlWindow);
  if (recent.length && s.day - recent[recent.length - 1] < OPS.controlCooldown) return bad(`Letzte Kontrolle vor ${s.day - recent[recent.length - 1]} Tagen – frühestens in ${OPS.controlCooldown - (s.day - recent[recent.length - 1])} T.`);
  e.controls = [...recent, s.day]; const many = e.controls.length >= 3; const findings: string[] = [];
  const f = (s.fraud?.cases ?? []).find((c) => c.kind === 'TIMESHEET' && c.employeeId === e.id && c.status === 'OPEN');
  if (f) { f.checked = true; const hit = hash01(`${f.id}|spot`) < 0.9; findings.push(hit ? (f.fraud ? 'Die Stundenmeldung hält der Prüfung nicht stand – Verdacht erhärtet (Fall als geprüft markiert).' : 'Die Stundenmeldung stimmt – Verdacht entkräftet (Fall als geprüft markiert).') : 'Die Stichprobe war unklar (Fall als geprüft markiert).'); }
  const lastBad = (s.shiftResults ?? []).find((x) => s.contracts.some((c) => c.id === x.contractId && c.assignedEmployeeId === e.id) && x.rooms.some((q) => q.crossContaminated)); if (lastBad) findings.push(`Auffällig: Kreuzkontamination bei ${lastBad.clientName} (Protokoll!).`);
  const hidden = e.traits.filter((t) => NEGATIVE_TRAITS.has(t) && !e.revealedTraits.includes(t)); if (hidden.length && hash01(`${e.id}|ctl|${s.day}`) < 0.5) { const t = hidden[0]; e.revealedTraits = [...e.revealedTraits, t]; findings.push(`Dabei fällt auf: „${TRAIT_LABEL[t]}“.`); }
  if (!findings.length) findings.push('Alles sauber – keine Beanstandung.');
  e.loyalty = clamp(e.loyalty - (many ? 5 : 2), 0, 100); if (many) { e.morale = clamp(e.morale - 4, 0, 100); e.grievance = (e.grievance ?? 0) + 1; }
  return good(`${findings.join(' ')} ${many ? '⚠ Dritte Kontrolle in 30 Tagen: Misstrauen (Treue −5, Moral −4).' : `Treue −2 (${e.controls.length}. Kontrolle in 30 Tagen).`}`);
}

// =====================================================================
// Tick (täglich, ohne Zufall)
// =====================================================================
export function staffOpsTick(s: GameData): void {
  const month = Math.floor(s.day / 30); const log = (type: 'INFO' | 'SUCCESS' | 'WARNING', text: string) => { s.log = [{ day: s.day, type, text }, ...(s.log ?? [])].slice(0, 200) as typeof s.log; };
  for (const e of [...s.employees]) {
    if (e.employmentType === 'INHABER') continue;
    if (e.goal && s.day > e.goal.until) { const sk = e.skills; const gain = sk ? (sk.xp[e.goal.skill] ?? 0) - e.goal.xp0 : 0; const okGoal = gain >= e.goal.target;
      e.morale = clamp(e.morale + (okGoal ? 5 : -3), 0, 100); e.loyalty = clamp(e.loyalty + (okGoal ? 4 : -2), 0, 100); logTo(e, s.day, `Ziel ${SKILL_INFO[e.goal.skill].label}: ${okGoal ? 'erreicht' : 'verfehlt'} (+${Math.round(gain)} XP)`);
      log(okGoal ? 'SUCCESS' : 'INFO', `🎯 ${e.name}: Entwicklungsziel ${okGoal ? 'erreicht' : 'verfehlt'} (+${Math.round(gain)} von ${e.goal.target} XP, ${SKILL_INFO[e.goal.skill].label}).`); e.goal = undefined; }
    if (e.pairWith && s.day > e.pairWith.until) e.pairWith = undefined;
    if (e.licensePending !== undefined && s.day >= e.licensePending) { e.hasDrivingLicense = true; e.licensePending = undefined; log('SUCCESS', `🚗 ${e.name} hat den Führerschein bestanden.`); }
    if (e.perks?.commuteNext !== undefined && s.day >= e.perks.commuteNext) {
      if (spendCheck(s, OPS.commute)) { e.perks.commuteNext = undefined; e.loyalty = clamp(e.loyalty - 2, 0, 100); log('WARNING', `🚌 Fahrtkostenzuschuss für ${e.name} entfällt (Kasse/Budget) – Treue −2.`); }
      else { spend(s, OPS.commute, `Fahrtkostenzuschuss ${e.name}`); e.perks.commuteNext = s.day + OPS.commuteEvery; e.loyalty = clamp(e.loyalty + 1, 0, 100); e.morale = clamp(e.morale + 1, 0, 100); }
    }
    const summerLeave = seasonOf(s.day) === 'SOMMER' && e.exhaustion >= 40 && hash01(`${e.id}|lws|${s.day}`) < 0.06; // v1.53: Ferienzeit = mehr Urlaubswünsche
    if (!e.leaveWish && (e.exhaustion >= 70 || summerLeave) && s.day - (e.lastLeaveDay ?? -99) >= 30 && !absentOf(e, s.day) && (summerLeave || hash01(`${e.id}|lw|${s.day}`) < 0.12)) { e.leaveWish = { day: s.day }; log('INFO', `🏖 ${e.name} bittet um Urlaub (${summerLeave ? 'Ferienzeit' : 'erschöpft'}). Mitarbeiter-Seite → Urlaubswunsch.`); }
    if (e.leaveWish && s.day - e.leaveWish.day >= OPS.leaveWishWait) { e.leaveWish = undefined; e.lastLeaveDay = s.day; e.morale = clamp(e.morale - 4, 0, 100); e.loyalty = clamp(e.loyalty - 3, 0, 100); log('WARNING', `🏖 ${e.name}: Urlaubswunsch blieb unbeantwortet – Moral −4, Treue −3.`); }
    if (e.hoursCap && e.monthlyHoursWorked > e.hoursCap && e.hoursCapMonth !== month) { e.hoursCapMonth = month; e.grievance = (e.grievance ?? 0) + 1; e.morale = clamp(e.morale - 2, 0, 100); log('WARNING', `⏱ ${e.name} überschreitet das Stundenkontingent (${Math.round(e.monthlyHoursWorked)} von ${e.hoursCap} h).`); }
    if (e.homeOfferId && !s.contracts.some((c) => c.offer.id === e.homeOfferId && c.assignedEmployeeId === e.id)) e.homeOfferId = undefined;
    if (e.hearing && !e.hearing.opinion && s.day >= e.hearing.day + HEARING_DAYS[e.hearing.kind]) { // v1.34: Stellungnahme einfrieren
      const op = hearingOpinion(s, e, e.hearing.kind); e.hearing = { ...e.hearing, opinion: op }; logTo(e, s.day, `Betriebsrat: ${STANCE_LABEL[op.stance].label}`);
      log(op.stance === 'ZUSTIMMUNG' ? 'INFO' : 'WARNING', `⚖️ Betriebsrat zur Kündigung von ${e.name}: ${STANCE_LABEL[op.stance].icon} ${STANCE_LABEL[op.stance].label}.${op.stance === 'ZUSTIMMUNG' ? '' : ' Mitarbeiter-Seite → Beendigung: du entscheidest.'}`); }
    if (e.leavesDay !== undefined && s.day >= e.leavesDay) { const name = e.name; const n = s.contracts.filter((c) => c.assignedEmployeeId === e.id).length; removeEmployee(s, e.id); log('WARNING', `👋 ${name} ist ausgeschieden.${n ? ` ${n} Vertrag/Verträge neu besetzen!` : ''}`); }
  }
  if (s.day % 7 === 0 && s.crew?.apart?.length) { const bonds = { ...s.crew.bonds }; for (const k of s.crew.apart) { const [a, b] = k.split('|'); if (sharesShift(s, a, b)) continue; if ((bonds[k] ?? 0) < -20) bonds[k] = Math.min(-20, (bonds[k] ?? 0) + 3); } s.crew = { ...s.crew, bonds }; }
}
export const courseOptions = (s: GameData, e: Employee): { id: CourseId; label: string; cost: number; days: number; cert: CertificateType; err: string | null }[] =>
  (Object.keys(COURSES) as CourseId[]).filter((id) => !hasCert(e, COURSES[id].cert)).map((id) => ({ id, label: COURSES[id].label, cost: COURSES[id].cost, days: COURSES[id].days, cert: COURSES[id].cert, err: s.cash < COURSES[id].cost ? 'Kasse reicht nicht' : (s.training ?? []).some((t) => t.empId === e.id && t.courseId === id) ? 'schon gebucht' : null }));
export { SKILLS, levelOf };

const TABLE = { course: courseFor, pair: startPair, goal: setGoal, license: grantLicense, discipline, suspend, terminate, employment: changeEmployment, hoursCap: setHoursCap, leave: grantLeave, leaveWish: answerLeaveWish, home: setHome, commute: setCommute, voucher: giveVoucher, workwear: giveWorkwear, praise, mediate, separate, feedback: askFeedback, check: spotCheck } as const;
export type StaffOpName = keyof typeof TABLE;
/** v1.29: Argumente je Operation exakt typisiert (ohne den Spielstand) – falsche Reihenfolge ist ein Compile-Fehler. */
export type StaffOpArgs<K extends StaffOpName> = (typeof TABLE)[K] extends (s: GameData, ...a: infer A) => unknown ? A : never;
/** Einheitlicher Einstieg für den Store: Operation per Name ausführen (mutiert die übergebene Kopie). */
export function runStaffOp<K extends StaffOpName>(s: GameData, op: K, ...args: StaffOpArgs<K>): R {
  const f = TABLE[op] as unknown as ((s: GameData, ...a: unknown[]) => R) | undefined; if (!f) return bad('Unbekannte Aktion.');
  // Laufzeitschutz (z. B. Aufruf aus Alt-Code/Konsole): keine NaN/Infinity als Zahl
  if ((args as unknown[]).some((x) => typeof x === 'number' && !Number.isFinite(x))) return bad('Ungültige Zahl.');
  return f(s, ...(args as unknown[]));
}
