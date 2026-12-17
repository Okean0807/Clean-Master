/**
 * v1.53 Lösbare operative Krisen (nie in den ersten 14 Tagen): Autopanne, Krankheitswelle, Mindestlohn-/Tarifshift-Vorwarnung, unangekündigte Hygieneprüfung.
 * Jede Krise ist ein `PendingEvent` (Kind CRISIS) mit Frist, 3 Auswegen und ehrlichen Folgen; Ablauf = schlechteste Option (nur dort, wo es im Text steht).
 * Zufall nur per Hash (`iso`), Spiel-RNG bleibt unberührt. Geld über Journal (`spendArea`/EVENTS), Journal = Kasse.
 */
import type { GameData } from '../types/state';
import type { PendingEvent } from './events';
import { inspectionViolations } from './events';
import { iso } from './dynamics';
import { pureId } from './rng';
import { dateOf, dayOfDate, fmtShort } from './realCalendar';
import { isSick } from './sickness';
import { absentOf } from './absence';
import { candidatesFor, setSubstitute } from './dispatch';
import { canAskPrice, requestPriceAdjust } from './livingMarket';
import { MAINT, vehicleDown } from './maintenance';
import { dueContracts } from './routing';

export type CrisisKind = 'CAR' | 'SICKWAVE' | 'WAGE' | 'AUDIT';
export interface CrisisState { last: number; lastKind?: CrisisKind; seen: Record<string, number> }
export const CRISIS = { minDay: 15, cooldown: 18, chance: 0.035, frist: { CAR: 2, SICKWAVE: 2, WAGE: 12, AUDIT: 3 } as Record<CrisisKind, number>, expressCost: 220, rentCost: 120, overtimeFatigue: 12, subCost: 55, prepareCost: 150, docsCost: 40, auditBonus: 0.8, auditFinePct: 0.5, wageWarnDays: 14 };
const eur0 = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
type Log = (t: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void;

/** Tage bis zum nächsten 1. Januar (Mindestlohn-/Tarifindexierung). */
export function daysToIndex(day: number): { days: number; year: number } { const y = dateOf(day).y + 1; return { days: dayOfDate(y, 0, 1) - day, year: y }; }
/** Ist das Haus für eine Hygieneprüfung bereit (Lager, Zertifikate, keine Verstöße)? */
export function auditReady(s: GameData): { ready: boolean; issues: string[] } {
  const v = inspectionViolations(s, 'GESUNDHEITSAMT_RKI').violations; const issues = [...v];
  if (!s.employees.some((e) => e.certificates.some((c) => c === 'RKI' || c === 'CHEMIE'))) issues.push('Kein Hygiene-/RKI-/Chemie-Zertifikat im Team');
  if (s.chemicals.reduce((a, c) => a + c.litersRemaining, 0) < 5) issues.push('Reinigungsmittel-Lager nahezu leer');
  return { ready: issues.length === 0, issues };
}

const opt = (id: string, label: string, hint: string) => ({ id, label, hint });
function mk(s: GameData, kind: CrisisKind, extra: Partial<PendingEvent> & { title: string; text: string; options: PendingEvent['options'] }): PendingEvent {
  return { id: pureId('ev', `crisis|${kind}|${s.day}`, (s.events ?? []).map((x) => x.id)), kind: 'CRISIS', crisis: kind, createdDay: s.day, expiresDay: s.day + CRISIS.frist[kind], ...extra };
}

export function crisisTick(s: GameData, stage: number, log: Log): void {
  const st = s.crisis ?? (s.crisis = { last: -99, seen: {} });
  if (s.day < CRISIS.minDay || stage < 2 || s.boss) return;
  if ((s.events ?? []).some((e) => e.kind === 'CRISIS')) return;
  // Mindestlohn-Vorwarnung: feste Frist vor dem Stichtag, einmal je Jahr
  const idx = daysToIndex(s.day);
  if (idx.days <= CRISIS.wageWarnDays && idx.days >= 3 && !st.seen[`WAGE${idx.year}`] && s.employees.some((e) => e.employmentType !== 'INHABER')) {
    st.seen[`WAGE${idx.year}`] = s.day; st.last = s.day; st.lastKind = 'WAGE';
    const ev = mk(s, 'WAGE', { title: `Tarif-/Mindestlohn steigt zum 01.01.${idx.year}`, text: `Zum Stichtag steigen Mindestlohn und Materialpreise (+4 %). Bestandsverträge bleiben zu alten Preisen – deine Marge sinkt, wenn du jetzt nichts tust. Frist: ${idx.days - 2} Tage bis zur Umstellung.`, options: [
      opt('PRICE', 'Preisanpassung starten (+5 %)', 'Fragt bei bis zu 3 passenden Bestandskunden an · Ausgang offen, Chancen siehe Vertrag'),
      opt('TOURS', 'Touren optimieren', 'Setzt „Tour optimieren“ aktiv: spart Fahrtlohn und Kraftstoff'),
      opt('WAIT', 'Abwarten', 'Keine Kosten, keine Wirkung – Marge sinkt ab Stichtag')] });
    ev.expiresDay = s.day + Math.max(1, idx.days - 2); s.events = [...(s.events ?? []), ev];
    log('WARNING', `📈 Vorwarnung: Mindestlohn-/Tarifshift in ${idx.days} Tagen – Preisanpassung oder Touren optimieren.`); return;
  }
  if (s.day - st.last < CRISIS.cooldown) return;
  if (iso(`crisis|${s.day}`) >= CRISIS.chance) return;
  const pool: CrisisKind[] = [];
  const upVeh = s.fleet.filter((v) => !vehicleDown(v, s.day));
  if (upVeh.length && dueContracts(s, s.day, s.shift).length + s.contracts.length > 0) pool.push('CAR');
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER' && !isSick(e, s.day) && !absentOf(e, s.day));
  if (crew.length >= 3) pool.push('SICKWAVE');
  if (s.contracts.length >= 2) pool.push('AUDIT');
  const choices = pool.filter((k) => k !== st.lastKind); const list = choices.length ? choices : pool; if (!list.length) return;
  const kind = list[Math.floor(iso(`crisisk|${s.day}`) * list.length) % list.length];
  st.last = s.day; st.lastKind = kind;
  if (kind === 'CAR') {
    const v = [...upVeh].sort((a, b) => a.condition - b.condition)[0]; v.downUntil = s.day + MAINT.downDays;
    s.events = [...(s.events ?? []), mk(s, 'CAR', { subjectId: v.id, title: `Autopanne: ${v.modelName}`, text: `${v.modelName} (${v.plate ?? 'ohne Kennzeichen'}) steht in der Werkstatt-Schlange, ${MAINT.downDays} Tage Ausfall. Heute noch Einsätze – Frist ${CRISIS.frist.CAR} Tage, bis dahin laufen Touren ohne Fahrzeug.`, options: [
      opt('EXPRESS', `Eilreparatur · ${eur0(CRISIS.expressCost)}`, 'Fahrzeug sofort wieder einsatzbereit, Zustand 90 %'),
      opt('RENT', `Mietwagen · ${eur0(CRISIS.rentCost)}`, `Ersatz für ${MAINT.downDays} Tage, keine Zeitstrafe; danach Fahrzeug repariert`),
      opt('TRANSIT', 'ÖPNV / Nachbarstadtteile umlegen', `Kostenlos, aber +15 Min. je Stopp ${MAINT.downDays} Tage lang; Kunden warten (Zufriedenheit −3)`)] })];
    log('DANGER', `🚐 Autopanne: ${v.modelName} fällt ${MAINT.downDays} Tage aus.`);
  } else if (kind === 'SICKWAVE') {
    const n = Math.min(2, Math.max(1, Math.round(crew.length * 0.3))); const dur = 3 + Math.floor(iso(`crisisd|${s.day}`) * 3);
    const hit = [...crew].sort((a, b) => iso(`cs|${a.id}|${s.day}`) - iso(`cs|${b.id}|${s.day}`)).slice(0, n);
    for (const e of hit) { e.sickFrom = s.day; e.sickUntil = s.day + dur - 1; e.sickKind = 'KRANK'; e.sickType = 'STANDARD'; e.sickCase = s.day; e.sickFolge = 0; }
    s.events = [...(s.events ?? []), mk(s, 'SICKWAVE', { title: `Krankheitswelle: ${n} Ausfälle`, text: `${hit.map((e) => e.name).join(', ')} sind ${dur} Tage krank (eAU liegt vor). Entscheide, wie die Einsätze aufgefangen werden – Frist ${CRISIS.frist.SICKWAVE} Tage.`, options: [
      opt('PRIORITY', 'Schlüsselkunden priorisieren, andere benachrichtigen', 'Einsätze der Kranken fallen heute aus; Zufriedenheit −6 dort, kostenlos'),
      opt('OVERTIME', 'Vertretung mit Überstunden', `Kollegen springen ein: Erschöpfung +${CRISIS.overtimeFatigue}, Moral −3`),
      opt('SUB', `Subunternehmer einsetzen · ${eur0(CRISIS.subCost)} je Einsatz`, 'Einsätze laufen ohne Mehrbelastung, Kosten pro Einsatz')], subjectId: hit.map((e) => e.id).join(',') })];
    log('DANGER', `🤒 Krankheitswelle: ${hit.map((e) => e.name).join(', ')} fallen ${dur} Tage aus.`);
  } else {
    s.events = [...(s.events ?? []), mk(s, 'AUDIT', { title: 'Unangekündigte Hygiene-/Standardprüfung', text: `Das Gesundheitsamt hat sich für in ${CRISIS.frist.AUDIT} Tagen angemeldet (Stichprobe in Lager, Zertifikaten, Protokollen). Bist du bereit, gibt es sogar einen Ruf-Bonus statt Strafe. Jetzt: ${auditReady(s).ready ? 'bereit ✔' : 'Mängel – ' + auditReady(s).issues.slice(0, 2).join('; ')}.`, options: [
      opt('PREPARE', `Vorbereiten · ${eur0(CRISIS.prepareCost)}`, 'Lager & Unterlagen ordnen: halbiert ein mögliches Bußgeld; Bonus nur, wenn nichts beanstandet wird'),
      opt('DOCS', `Nur Unterlagen ordnen · ${eur0(CRISIS.docsCost)}`, 'Protokolle & Zertifikate bereitlegen: Bußgeld −25 %, Bonus nur bei bestandenem Zustand'),
      opt('TRUST', 'Auf Zustand vertrauen', 'Keine Kosten – Ergebnis hängt allein vom aktuellen Zustand ab')] })];
    log('WARNING', `🔎 Unangekündigte Hygieneprüfung in ${CRISIS.frist.AUDIT} Tagen angekündigt.`);
  }
}

/** Auswertung; `cash/rep/sat/morale/parts` kommen aus resolveEvent. */
export function resolveCrisis(s: GameData, ev: PendingEvent, optionId: string, expired: boolean, h: { cash: (d: number) => void; rep: (d: number) => void; sat: (d: number) => void; morale: (d: number, who?: undefined) => void; parts: string[] }): void {
  const { cash, rep, parts } = h;
  if (ev.crisis === 'CAR') {
    const v = s.fleet.find((x) => x.id === ev.subjectId); const o = expired ? 'TRANSIT' : optionId;
    if (o === 'EXPRESS') { cash(-CRISIS.expressCost); if (v) { v.downUntil = undefined; v.condition = Math.max(v.condition, MAINT.restore); } parts.push('Fahrzeug einsatzbereit'); }
    else if (o === 'RENT') { cash(-CRISIS.rentCost); if (v) { v.downUntil = undefined; v.condition = Math.max(v.condition, 70); } parts.push(`Mietwagen für ${MAINT.downDays} Tage`); }
    else { for (const c of s.contracts) if (c.offer.requiredShift && iso(`ct|${c.id}|${s.day}`) < 0.5) { c.satisfaction = Math.max(0, c.satisfaction - 3); } parts.push('ÖPNV-Umplanung, Kunden warten'); if (expired) rep(-0.3); }
  } else if (ev.crisis === 'SICKWAVE') {
    const ids = (ev.subjectId ?? '').split(',').filter(Boolean); const o = expired ? 'PRIORITY' : optionId; let done = 0, skipped = 0;
    for (const id of ids) {
      const e = s.employees.find((x) => x.id === id); if (!e) continue;
      for (const c of s.contracts.filter((x) => x.assignedEmployeeId === id)) {
        const days = [s.day, s.day + 1].filter((d) => (e.sickUntil ?? -1) >= d);
        for (const d of days) {
          if (o === 'PRIORITY') { c.skipDay = d === s.day ? d : c.skipDay; skipped++; c.satisfaction = Math.max(0, c.satisfaction - 6); continue; }
          const cand = candidatesFor(s, c.id, d, [id]).find((x) => !x.err && !x.absent);
          if (cand && setSubstitute(s, c.id, d, cand.emp.id).ok) { done++; if (o === 'OVERTIME') { cand.emp.exhaustion = Math.min(100, cand.emp.exhaustion + CRISIS.overtimeFatigue); cand.emp.morale = Math.max(0, cand.emp.morale - 3); } else cash(-CRISIS.subCost); }
          else if (d === s.day) { c.skipDay = d; skipped++; }
        }
      }
    }
    parts.push(o === 'PRIORITY' ? `${skipped} Einsatz/Einsätze abgesagt, Kunden informiert` : `${done} Vertretung(en), ${skipped} nicht abdeckbar`); if (expired) rep(-0.3);
  } else if (ev.crisis === 'WAGE') {
    if (optionId === 'PRICE' && !expired) { let n = 0; for (const c of s.contracts) { if (n >= 3) break; if (canAskPrice(s, c).ok) { const r = requestPriceAdjust(s, c.id, 5); if (r.ok) n++; } } parts.push(`${n} Preisanpassung(en) angefragt`); }
    else if (optionId === 'TOURS' && !expired) { s.routeMode = 'OPT'; parts.push('Tour-Optimierung aktiv'); }
    else parts.push('keine Maßnahme – Marge sinkt ab Stichtag');
  } else if (ev.crisis === 'AUDIT') {
    if (optionId === 'PREPARE' && !expired) cash(-CRISIS.prepareCost); else if (optionId === 'DOCS' && !expired) cash(-CRISIS.docsCost);
    const a = auditReady(s); const v = inspectionViolations(s, 'GESUNDHEITSAMT_RKI');
    if (a.ready) { rep(CRISIS.auditBonus); parts.push('Prüfung bestanden: Lob der Behörde'); }
    else { const fine = Math.round((v.fine || 250) * (optionId === 'PREPARE' && !expired ? CRISIS.auditFinePct : optionId === 'DOCS' && !expired ? 0.75 : 1)); cash(-fine); rep(-0.6); parts.push(`Beanstandung: ${a.issues[0] ?? 'Mängel'}`); }
  }
}
export const CRISIS_BOT: Record<CrisisKind, string> = { CAR: 'TRANSIT', SICKWAVE: 'OVERTIME', WAGE: 'TOURS', AUDIT: 'TRUST' };
export const crisisDate = (day: number): string => fmtShort(day);
