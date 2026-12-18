/**
 * v1.22 Mitarbeiter-Seite: Eignung für einen Auftrag, Gespräche, Prämien, Anleitung (Unterstellung).
 * Eignung (`fitFor`) ist rein und nutzt dieselben Quellen wie die Simulation (`skillFx`, Zertifikate, Belegung).
 * Gehalt/Beförderung laufen weiter über `career.ts`; hier: Vorschau, Prämie, Gespräch, Anleitung.
 * Deterministisch (Hash), kein Spiel-RNG.
 */
import type { CertificateType, Employee, JobOffer, SkillId } from '../types/game';
import type { GameData } from '../types/state';
import { book, areaNote } from './ledger';
import { bossAllows } from './hardcore';
import { MINIJOB_LIMIT, validateAssignment, plannedMonthlyPay } from './tenderEngine';
import { bondOf, chemistry, workingNow } from './crew';
import { SKILLS, SKILL_INFO, jobSkills, skillFx, skillLevel, isSpec, revealApt, topSkill, ensureSkills, APT_LABEL } from './skills';
import { raiseCheck, wageGap } from './career';
import { absentOf, ABSENCE_LABEL } from './absence';
import { ECON } from './simulation';
import { siteFx, SITE_INFO } from './dynamics';
import { clamp } from './rng';
import { TRAIT_LABEL } from './applicantGenerator';

const hash01 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const eur2 = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;
const eur0 = (v: number) => `${Math.round(v).toLocaleString('de-DE')} €`;

export const HUB = { talkCooldown: 3, deepCooldown: 14, deepLoyalty: 55, bonusMin: 25, bonusMax: 500, bonusCooldown: 10, mentees: 2, menteesSenior: 3, menteesForeman: 4 };

export type FitLevel = 'GUT' | 'OK' | 'SCHWACH' | 'BLOCKIERT';
export interface Fit { score: number; level: FitLevel; reasons: string[]; warns: string[]; busy: boolean; blocked: boolean; hoursPct: number; qBonus: number }

export interface HubTask { id: string; label: string; offer: JobOffer; contractId?: string }
/** Auswahl „für welche Aufgabe?“: laufende Verträge (nächste zuerst) und offene Angebote. */
export function hubTasks(s: GameData): HubTask[] {
  const ct: HubTask[] = s.contracts.filter((c) => !c.subcontractedToPartner).map((c) => ({ id: `c:${c.id}`, label: c.offer.title, offer: c.offer, contractId: c.id }));
  const of: HubTask[] = s.offers.map((o) => ({ id: `o:${o.id}`, label: `Angebot: ${o.title}`, offer: o }));
  return [...ct, ...of];
}

const needCert = (o: JobOffer): { cert: CertificateType; why: string }[] => [
  ...(o.requiresRki ? [{ cert: 'RKI' as const, why: 'RKI-Zertifikat (Pflicht)' }] : []),
  ...(o.requiresHeightCert ? [{ cert: 'HOEHENARBEIT' as const, why: 'Höhenarbeits-Zertifikat (Pflicht)' }] : []),
];

/** Wie gut passt `emp` zum Auftrag? Gründe/Warnungen in Klartext. */
export function fitFor(s: GameData, emp: Employee, o: JobOffer, ctx: { contractId?: string } = {}): Fit {
  const reasons: string[] = []; const warns: string[] = []; let score = 50; let blocked = false;
  const training = (s.training ?? []).some((t) => t.empId === emp.id && t.endDay >= s.day);
  if (training) { blocked = true; warns.push('Ist gerade in einer Weiterbildung.'); }
  const ab = absentOf(emp, s.day); if (ab) { blocked = true; warns.push(`Ist ${ABSENCE_LABEL[ab]}.`); }
  if (emp.leavesDay !== undefined) warns.push(`Arbeitsverhältnis endet am Tag ${emp.leavesDay + 1}.`);
  if (emp.hoursCap && emp.monthlyHoursWorked > emp.hoursCap * 0.9) { score -= 6; warns.push(`Stundenkontingent fast erreicht (${Math.round(emp.monthlyHoursWorked)}/${emp.hoursCap} h).`); }
  if (emp.homeOfferId && emp.homeOfferId === o.id) { score += 4; reasons.push('🏠 Stammkraft in diesem Objekt'); }
  for (const n of needCert(o)) if (!emp.certificates.includes(n.cert)) { blocked = true; warns.push(`Fehlt: ${n.why}.`); } else { score += 6; reasons.push(`✔ ${n.why}`); }
  for (const [id, w] of jobSkills(o)) {
    const L = skillLevel(emp, id); const sk = emp.skills; const seen = !!sk?.seen.includes(id);
    score += (L - 1.5) * w * 9;
    if (w >= 1) reasons.push(`${SKILL_INFO[id].icon} ${SKILL_INFO[id].label}: Stufe ${L}`);
    if (isSpec(emp, id)) { score += 5 * w; reasons.push(`🏅 Spezialist ${SKILL_INFO[id].spec}`); }
    if (seen && sk && sk.apt[id] === 2 && L < 5) { score += 3 * w; reasons.push(`🎯 hohes Talent in ${SKILL_INFO[id].label.split(' ')[0]}`); }
    if (seen && sk && sk.apt[id] === 0 && L >= 3) warns.push(`Geringe Neigung in ${SKILL_INFO[id].label.split(' ')[0]} – Obergrenze Stufe 3.`);
  }
  // v1.26: Frust/Aufblühen und Objekt-Eigenheiten
  { const main = jobSkills(o)[0]; if (main && main[1] === 1 && emp.skills?.apt[main[0]] === 2 && (emp.frustration ?? 0) >= 15) { score += 5; reasons.push(`🌱 Talent im Profilfeld – ${emp.name.split(' ')[0]} würde aufblühen`); } if ((emp.frustration ?? 0) >= 60) { score -= 4; warns.push('Frustriert (unterfordert) – Qualität −1.'); }
    const site = siteFx(s, { id: ctx.contractId ?? o.id, offer: o, selectedBrand: s.contracts.find((x) => x.id === ctx.contractId)?.selectedBrand ?? 'NEUTRAL_ALLROUND', hasKey: s.contracts.find((x) => x.id === ctx.contractId)?.hasKey ?? true } as unknown as import('../types/game').ActiveContract, emp);
    for (const n of site.notes.slice(0, 2)) { score -= 4; warns.push(n); } for (const t of site.ok) reasons.push(`${SITE_INFO[t].icon} erfüllt: ${SITE_INFO[t].label}`); }
  if (emp.exhaustion >= 70) { score -= 18; warns.push(`Stark erschöpft (${Math.round(emp.exhaustion)} %).`); } else if (emp.exhaustion >= 45) { score -= 7; warns.push(`Müde (${Math.round(emp.exhaustion)} %).`); } else reasons.push(`😊 Ausgeruht (${Math.round(emp.exhaustion)} %)`);
  if (emp.morale < 40) { score -= 5; warns.push('Stimmung am Boden.'); }
  // Belegung: gleiche Schicht an gleichen Tagen bei einem anderen Vertrag
  const mine = ctx.contractId ? s.contracts.find((c) => c.id === ctx.contractId) : undefined;
  const days = mine?.scheduledDays ?? (o.frequencyPerWeek === 0 ? [] : [0, 2, 4].slice(0, Math.max(1, Math.min(3, o.frequencyPerWeek))));
  const clash = s.contracts.some((c) => c.assignedEmployeeId === emp.id && c.id !== ctx.contractId && !c.subcontractedToPartner && c.offer.requiredShift === o.requiredShift && c.scheduledDays.some((d) => days.includes(d)));
  const busy = clash || (mine ? false : workingNow(s, emp.id));
  if (clash) { score -= 15; warns.push('Doppelbelegung: arbeitet zur selben Zeit bei einem anderen Kunden.'); }
  const assignedHere = !!mine && mine.assignedEmployeeId === emp.id;
  if (assignedHere) reasons.push('📌 Bereits für diesen Vertrag eingeteilt');
  if (emp.employmentType === 'MINIJOB' && emp.monthlyEarningsGross + (emp.monthlyBonus ?? 0) > MINIJOB_LIMIT * 0.8) { score -= 6; warns.push(`Minijob-Grenze fast erreicht (${eur0(emp.monthlyEarningsGross)} von ${MINIJOB_LIMIT} €).`); }
  if (o.maxNoiseDb && emp.stats.technikAffinitaet >= 60) { score += 2; reasons.push('🔧 Technik-affin (Lärmauflagen)'); }
  if (o.segment === 'GROSSKONZERN' || o.segment === 'HAUSVERWALTUNG') { if (emp.stats.kundenumgang >= 65) { score += 3; reasons.push('🗣 Gute Kundenkommunikation'); } else if (emp.stats.kundenumgang < 40) { score -= 3; warns.push('Kundenumgang schwach (Großkunde).'); } }
  // Team: Beziehung zu Kolleg:innen derselben Schicht
  const mates = s.employees.filter((x) => x.id !== emp.id && s.contracts.some((c) => c.assignedEmployeeId === x.id && c.offer.requiredShift === o.requiredShift));
  const bad = mates.find((m) => bondOf(s, emp.id, m.id) <= -40 || chemistry(emp.id, m.id) === -1 && bondOf(s, emp.id, m.id) < 0); const good = mates.find((m) => bondOf(s, emp.id, m.id) >= 40);
  if (good) { score += 2; reasons.push(`🤝 Eingespielt mit ${good.name.split(' ')[0]}`); }
  if (bad) { score -= 3; warns.push(`Reibung mit ${bad.name.split(' ')[0]} in derselben Schicht.`); }
  if (emp.mentorId && s.employees.some((x) => x.id === emp.mentorId)) { score += 1; reasons.push('🎓 Hat eine Anleitung'); }
  const fx = skillFx(s, emp, o); const hoursPct = Math.round((fx.hours - 1) * 100); const qBonus = Math.round(fx.q * 10) / 10;
  if (hoursPct <= -1) reasons.push(`⏱ ${hoursPct} % Zeit`); if (qBonus >= 0.5) reasons.push(`⭐ +${qBonus} Qualität`);
  score = Math.round(clamp(score, 0, 100));
  const level: FitLevel = blocked ? 'BLOCKIERT' : score >= 62 ? 'GUT' : score >= 45 ? 'OK' : 'SCHWACH';
  return { score, level, reasons, warns, busy, blocked, hoursPct, qBonus };
}

export interface Ranked { emp: Employee; fit: Fit }
/** Alle Angestellten (ohne Inhaber, optional mit), nach Eignung sortiert. */
export function rankFor(s: GameData, o: JobOffer, ctx: { contractId?: string; includeFounder?: boolean } = {}): Ranked[] {
  return s.employees.filter((e) => ctx.includeFounder || e.employmentType !== 'INHABER').map((emp) => ({ emp, fit: fitFor(s, emp, o, ctx) }))
    .sort((a, b) => (a.fit.blocked ? 1 : 0) - (b.fit.blocked ? 1 : 0) || b.fit.score - a.fit.score);
}
/** Empfehlung: beste Person plus Begründung (Klartext). */
export function recommend(s: GameData, o: JobOffer, ctx: { contractId?: string } = {}): { best: Ranked | null; text: string; alt: Ranked | null } {
  const r = rankFor(s, o, ctx).filter((x) => !x.fit.blocked); const best = r[0] ?? null; const alt = r[1] ?? null;
  if (!best) return { best: null, alt: null, text: 'Niemand im Team erfüllt die Pflichten dieses Auftrags (Zertifikat/Weiterbildung).' };
  const why = best.fit.reasons.filter((x) => !x.startsWith('📌')).slice(0, 3).join(' · ');
  return { best, alt, text: `${best.emp.name} passt am besten (${best.fit.score} %): ${why || 'solide Werte'}.${best.fit.warns.length ? ` Beachte: ${best.fit.warns[0]}` : ''}` };
}

// ---------- Gehalt: Vorschau ----------
export interface RaisePreview { newRate: number; monthlyDelta: number; error: string | null; notes: string[] }
export function raisePreview(s: GameData, e: Employee, amount: number): RaisePreview {
  const err = raiseCheck(s, e, amount); const hours = Math.max(ECON.guaranteedHours[e.employmentType] ?? 0, e.monthlyHoursWorked);
  const notes: string[] = [];
  if (s.union?.wageBonus) notes.push(`Tarifzuschlag der Gewerkschaft: +${eur2(s.union.wageBonus)}/h gilt bereits.`);
  if (s.works?.status === 'AKTIV') notes.push('Betriebsrat aktiv: Kolleg:innen achten auf Gleichbehandlung (Unmut bei großen Alleingängen).');
  if (e.employmentType === 'MINIJOB') notes.push(`Minijob: höchstens ${MINIJOB_LIMIT} €/Monat.`);
  const gap = wageGap(e); if (gap >= 0.1) notes.push(`Fachprämie offen: ${eur2(gap)}/h.`);
  const newRate = Math.round((e.hourlyGross + amount) * 100) / 100; let monthlyDelta = Math.round(amount * hours * (1 + ECON.socialRate + ECON.leaveRate));
  if (e.employmentType === 'MINIJOB') { // v1.62.1: Minijob-Deckel 603 € – Auszahlung steigt nicht über die Grenze, Stunden schrumpfen stattdessen
    const cur = Math.min(MINIJOB_LIMIT, hours * e.hourlyGross), nxt = Math.min(MINIJOB_LIMIT, hours * newRate);
    monthlyDelta = Math.round((nxt - cur) * (1 + ECON.minijobRate));
    notes.push(`Live: ${Math.round(hours)} h × ${eur2(newRate)} = ${eur2(hours * newRate)} (Grenze ${MINIJOB_LIMIT} €).`);
    if (hours * newRate > MINIJOB_LIMIT) notes.push(`Grenze ${MINIJOB_LIMIT} €/Monat erreicht – die Stunden werden anteilig gekürzt (max. ${Math.floor(MINIJOB_LIMIT / newRate)} h), oder auf Teilzeit umstellen.`);
  }
  return { newRate, monthlyDelta, error: err, notes };
}
/** Fairness: große Alleingänge erzeugen bei aktivem Betriebsrat Unmut bei gleichrangigen Kolleg:innen. */
export function raiseSideEffects(s: GameData, id: string, amount: number): void {
  if (s.works?.status !== 'AKTIV' || amount < 1) return;
  for (const o of s.employees) if (o.id !== id && o.employmentType !== 'INHABER') o.grievance = (o.grievance ?? 0) + 0.5;
}

// ---------- Prämie ----------
export const bonusEffect = (e: Employee, day: number, amount: number): { morale: number; loyalty: number } => {
  const recent = e.lastBonusDay !== undefined && day - e.lastBonusDay < HUB.bonusCooldown; const k = recent ? 0.4 : 1;
  return { morale: Math.round(Math.min(8, amount / 25) * k), loyalty: Math.round(Math.min(6, amount / 40) * k) };
};
export function bonusCheck(s: GameData, e: Employee, amount: number): string | null {
  if (e.employmentType === 'INHABER') return 'Der Inhaber zahlt sich keine Prämie (siehe Privatentnahme).';
  if (!(amount >= HUB.bonusMin) || amount > HUB.bonusMax) return `Prämie zwischen ${HUB.bonusMin} und ${HUB.bonusMax} € wählen.`;
  if (s.cash < amount) return 'Kasse reicht nicht.';
  if (e.employmentType === 'MINIJOB' && Math.max(e.monthlyEarningsGross, plannedMonthlyPay(s, e)) + (e.monthlyBonus ?? 0) + amount > MINIJOB_LIMIT) return `Minijob-Grenze (${MINIJOB_LIMIT} €) würde überschritten.`;
  const b = bossAllows(s, amount); if (!b.ok) return b.message;
  return null;
}
/** Einmalige Prämie: Kasse + Journal `HR`; im Objektleiter-Modus zählt sie gegen das Bereichsbudget. */
export function giveBonus(s: GameData, id: string, amount: number): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === id); if (!e) return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  const a = Math.round(amount); const err = bonusCheck(s, e, a); if (err) return { ok: false, message: err };
  const fx = bonusEffect(e, s.day, a);
  s.cash -= a; book(s, 'HR', -a, `Prämie ${e.name}`); areaNote(s, a);
  e.morale = clamp(e.morale + fx.morale, 0, 100); e.loyalty = clamp(e.loyalty + fx.loyalty, 0, 100); e.lastBonusDay = s.day; e.monthlyBonus = (e.monthlyBonus ?? 0) + a;
  e.contractLog = [...(e.contractLog ?? []), { day: s.day, text: `Prämie ${eur0(a)}` }].slice(-8);
  return { ok: true, message: `${e.name}: Prämie ${eur0(a)} gezahlt (Moral +${fx.morale}, Treue +${fx.loyalty}${s.boss ? ', zählt gegen das Bereichsbudget' : ''}).` };
}

// ---------- Gespräche ----------
export type TalkTopic = 'MOOD' | 'ENCOURAGE' | 'SCHEDULE' | 'DEEP';
export const TALK_INFO: Record<TalkTopic, { icon: string; label: string; plain: string }> = {
  MOOD: { icon: '💬', label: 'Wie geht’s?', plain: 'Zuhören: zeigt Stimmung, Belastung und Anliegen.' },
  ENCOURAGE: { icon: '👏', label: 'Anerkennen', plain: 'Lob für gute Arbeit: Moral +, bei Streit mit Kollegen weniger.' },
  SCHEDULE: { icon: '🗓', label: 'Schichten besprechen', plain: 'Entlastung bei Erschöpfung: Ruhetag-Zusage senkt Erschöpfung.' },
  DEEP: { icon: '🧭', label: 'Stärken & Eigenheiten', plain: `Vertrauensgespräch (Treue ≥ ${HUB.deepLoyalty} %): kann eine verborgene Neigung oder Eigenschaft zeigen.` },
};
export function talkCheck(s: GameData, e: Employee, topic: TalkTopic): string | null {
  if (e.employmentType === 'INHABER') return 'Mit dir selbst sprichst du im Kalender.';
  if (topic === 'DEEP') { if (e.loyalty < HUB.deepLoyalty) return `Zu wenig Vertrauen (Treue ${Math.round(e.loyalty)} % < ${HUB.deepLoyalty} %).`; if (e.lastDeepTalk !== undefined && s.day - e.lastDeepTalk < HUB.deepCooldown) return `Vertrauensgespräch erst in ${HUB.deepCooldown - (s.day - e.lastDeepTalk)} Tagen wieder.`; return null; }
  if (e.lastTalk !== undefined && s.day - e.lastTalk < HUB.talkCooldown) return `${e.name.split(' ')[0]} hat gerade erst gesprochen (in ${HUB.talkCooldown - (s.day - e.lastTalk)} T wieder).`;
  return null;
}
/** Stimmungsbild in Klartext. */
export function moodText(e: Employee): string {
  const parts: string[] = [];
  parts.push(e.morale >= 70 ? 'gut gelaunt' : e.morale >= 45 ? 'okay' : 'angespannt');
  if (e.exhaustion >= 60) parts.push('wirkt ausgelaugt'); else if (e.exhaustion >= 40) parts.push('etwas müde');
  if (e.loyalty < 45) parts.push('denkt über einen Wechsel nach'); else if (e.loyalty >= 75) parts.push('fühlt sich der Firma verbunden');
  if (e.raiseWish) parts.push(`wünscht sich ${eur2(e.raiseWish.to)}/h`);
  if ((e.grievance ?? 0) >= 3) parts.push('hat Redebedarf (Unmut)');
  return parts.join(', ');
}
export function talkTo(s: GameData, id: string, topic: TalkTopic): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === id); if (!e) return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  const err = talkCheck(s, e, topic); if (err) return { ok: false, message: err };
  const first = e.name.split(' ')[0];
  if (topic === 'DEEP') {
    e.lastDeepTalk = s.day; e.lastTalk = s.day; const sk = ensureSkills(e);
    const hiddenTraits = e.traits.filter((t) => !e.revealedTraits.includes(t)); const hiddenApt = SKILLS.filter((id2) => !sk.seen.includes(id2));
    const roll = hash01(`${e.id}|deep|${s.day}`);
    if (hiddenApt.length && (roll < 0.6 || !hiddenTraits.length)) { const id2 = hiddenApt[Math.floor(hash01(`${e.id}|apt|${s.day}`) * hiddenApt.length)]; revealApt(e, id2); e.loyalty = clamp(e.loyalty + 1, 0, 100); return { ok: true, message: `${first} erzählt, was ihm/ihr liegt: ${SKILL_INFO[id2].icon} ${SKILL_INFO[id2].label} – ${APT_LABEL[sk.apt[id2]]}.` }; }
    if (hiddenTraits.length) { const t = hiddenTraits[Math.floor(hash01(`${e.id}|trait|${s.day}`) * hiddenTraits.length)]; e.revealedTraits = [...e.revealedTraits, t]; e.loyalty = clamp(e.loyalty + 1, 0, 100); return { ok: true, message: `${first} gibt offen zu: „${TRAIT_LABEL[t]}“ – gut zu wissen.` }; }
    return { ok: true, message: `${first} hat nichts Neues zu erzählen – du kennst die Stärken und Eigenheiten bereits.` };
  }
  e.lastTalk = s.day;
  if (topic === 'MOOD') { e.morale = clamp(e.morale + 1, 0, 100); e.grievance = Math.max(0, (e.grievance ?? 0) - 1); const tp = topSkill(e); return { ok: true, message: `${first} ist ${moodText(e)}.${tp ? ` Am liebsten: ${SKILL_INFO[tp].icon} ${SKILL_INFO[tp].label.split(' ')[0]}.` : ''}` }; }
  if (topic === 'ENCOURAGE') { const g = e.morale >= 85 ? 1 : 3; e.morale = clamp(e.morale + g, 0, 100); e.loyalty = clamp(e.loyalty + 1, 0, 100); return { ok: true, message: `${first} freut sich über die Anerkennung (Moral +${g}, Treue +1).` }; }
  // SCHEDULE
  const rest = e.exhaustion >= 40 ? 8 : 2; e.exhaustion = clamp(e.exhaustion - rest, 0, 100); e.morale = clamp(e.morale + 1, 0, 100);
  return { ok: true, message: `Ihr besprecht die Schichten: ${first} bekommt mehr Luft (Erschöpfung −${rest}).` };
}

// ---------- Anleitung (Unterstellung) ----------
export const maxMentees = (m: Employee): number => (m.role === 'FOREMAN' ? HUB.menteesForeman : m.role === 'SENIOR' ? HUB.menteesSenior : HUB.mentees);
export const menteesOf = (s: Pick<GameData, 'employees'>, mentorId: string): Employee[] => s.employees.filter((e) => e.mentorId === mentorId);
/** Wer darf anleiten? Rolle Senior/Brigadier oder Spezialist (Stufe ≥ 3) – nicht der Inhaber, nicht Minijob. */
export function canMentor(m: Employee): string | null {
  if (m.employmentType === 'INHABER') return 'Der Inhaber leitet ohnehin an.';
  if (m.role === 'SENIOR' || m.role === 'FOREMAN') return null;
  if (SKILLS.some((id) => isSpec(m, id))) return null;
  return 'Nur Senior/Brigadier oder Spezialist (Stufe 3 in einem Bereich).';
}
export function assignCheck(s: GameData, menteeId: string, mentorId: string | null): string | null {
  const e = s.employees.find((x) => x.id === menteeId); if (!e) return 'Mitarbeiter nicht gefunden.';
  if (e.employmentType === 'INHABER') return 'Der Inhaber steht über allen.';
  if (mentorId === null) return null;
  if (mentorId === menteeId) return 'Niemand kann sich selbst unterstellt werden.';
  const m = s.employees.find((x) => x.id === mentorId); if (!m) return 'Anleitende Person nicht gefunden.';
  const err = canMentor(m); if (err) return err;
  if (m.mentorId === menteeId) return 'Gegenseitige Anleitung ist nicht möglich.';
  if (e.mentorId !== mentorId && menteesOf(s, mentorId).length >= maxMentees(m)) return `${m.name.split(' ')[0]} betreut bereits ${maxMentees(m)} Personen.`;
  return null;
}
export function assignMentor(s: GameData, menteeId: string, mentorId: string | null): { ok: boolean; message: string } {
  const err = assignCheck(s, menteeId, mentorId); if (err) return { ok: false, message: err };
  const e = s.employees.find((x) => x.id === menteeId)!;
  if (mentorId === null) { if (!e.mentorId) return { ok: false, message: 'Keine Anleitung zugewiesen.' }; e.mentorId = undefined; return { ok: true, message: `${e.name}: Anleitung beendet.` }; }
  const m = s.employees.find((x) => x.id === mentorId)!; e.mentorId = mentorId;
  const bond = bondOf(s, menteeId, mentorId);
  return { ok: true, message: `${e.name} arbeitet jetzt unter Anleitung von ${m.name}. ${bond <= -40 ? 'Achtung: Die beiden verstehen sich schlecht – kein Bonus, Qualität −1.' : bond >= 40 ? 'Eingespieltes Paar: Qualität +1,5, Zeit −1 %.' : 'Qualität +1 in gemeinsamen Schichten.'}` };
}
export interface Relation { other: Employee; bond: number; label: string }
export const relationsOf = (s: GameData, id: string): Relation[] => s.employees.filter((o) => o.id !== id).map((o) => { const bond = bondOf(s, id, o.id); return { other: o, bond, label: bond >= 40 ? 'eingespielt' : bond <= -40 ? 'Reibung' : chemistry(id, o.id) === -1 ? 'angespannt' : 'neutral' }; })
  .filter((r) => r.bond !== 0 || r.label !== 'neutral').sort((a, b) => Math.abs(b.bond) - Math.abs(a.bond));
/** Räumt verwaiste Anleitungen auf (Kündigung/Entlassung). */
export function cleanMentors(s: Pick<GameData, 'employees'>): void { const ids = new Set(s.employees.map((e) => e.id)); for (const e of s.employees) if (e.mentorId && (!ids.has(e.mentorId) || e.mentorId === e.id)) e.mentorId = undefined; }

/** Vertrag einer anderen Person zuteilen (gleiche Prüfungen wie beim Angebot: Zertifikate, Doppelbelegung, Minijob). */
export function reassignContract(s: GameData, contractId: string, empId: string): { ok: boolean; message: string } {
  const c = s.contracts.find((x) => x.id === contractId); const e = s.employees.find((x) => x.id === empId);
  if (!c || !e) return { ok: false, message: 'Vertrag oder Person nicht gefunden.' };
  if (c.assignedEmployeeId === empId) return { ok: false, message: `${e.name} ist bereits eingeteilt.` };
  if ((s.training ?? []).some((t) => t.empId === empId && t.endDay >= s.day)) return { ok: false, message: `${e.name} ist in einer Weiterbildung.` };
  const s2 = { ...s, contracts: s.contracts.filter((x) => x.id !== contractId) } as GameData;
  const err = validateAssignment(s2, c.offer, { employeeId: empId, machineId: c.assignedMachineId, brandId: c.selectedBrand, pricingPackage: c.pricingPackage, scheduledDays: c.scheduledDays });
  if (err) return { ok: false, message: err };
  const old = s.employees.find((x) => x.id === c.assignedEmployeeId); c.assignedEmployeeId = empId; delete c.crewId;
  return { ok: true, message: `${c.offer.clientName}: ${e.name} übernimmt${old ? ` von ${old.name}` : ''}. Tour und Gepäck in der Planung prüfen.` };
}
/** v1.31: Trockenlauf – warum darf `empId` den Vertrag NICHT übernehmen? (null = ok) */
export function assignError(s: GameData, contractId: string, empId: string): string | null {
  const c = s.contracts.find((x) => x.id === contractId); const e = s.employees.find((x) => x.id === empId);
  if (!c || !e) return 'Vertrag oder Person nicht gefunden.';
  if (c.assignedEmployeeId === empId) return 'Bereits eingeteilt.';
  if ((s.training ?? []).some((t) => t.empId === empId && t.endDay >= s.day)) return 'In Weiterbildung.';
  const s2 = { ...s, contracts: s.contracts.filter((x) => x.id !== contractId) } as GameData;
  return validateAssignment(s2, c.offer, { employeeId: empId, machineId: c.assignedMachineId, brandId: c.selectedBrand, pricingPackage: c.pricingPackage, scheduledDays: c.scheduledDays });
}
/** v1.31: Person vom Vertrag nehmen (Vertrag bleibt, wird als „nicht besetzt“ markiert). */
export function unassignContract(s: GameData, contractId: string): { ok: boolean; message: string } {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  if (!c.assignedEmployeeId) return { ok: false, message: 'Niemand ist zugewiesen.' };
  const old = s.employees.find((x) => x.id === c.assignedEmployeeId); c.assignedEmployeeId = ''; delete c.crewId;
  return { ok: true, message: `${old?.name ?? 'Person'} ist nicht mehr bei „${c.offer.title}“ eingeteilt – bitte neu besetzen, sonst fällt der Einsatz aus.` };
}
export type { SkillId };
