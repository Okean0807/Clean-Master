/**
 * v1.52 Karriere-Anfragen: Erfahrene oder dauerhaft überlastete Mitarbeitende (Spät-/Notdienst-Einsätze, niedriger Lohn) melden sich mit Frist
 * und bitten um mehr Lohn, den Wechsel Minijob → Teilzeit oder um weniger Belastung. Antworten: zusagen, verhandeln (Einmalprämie) oder ablehnen.
 * Zufall nur per Hash (`iso`), Spiel-RNG bleibt unberührt. Alle Geldflüsse laufen über das Journal (Kategorie HR/EVENTS).
 */
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import type { PendingEvent } from './events';
import { iso } from './dynamics';
import { ECON } from './simulation';
import { giveRaise } from './career';
import { changeEmployment } from './staffOps';
import { MINIJOB_LIMIT } from './tenderEngine';
import { minWageOf } from './livingMarket';
import { absentOf } from './absence';
import { plannedId } from './rotationCore';
import { pureId } from './rng';

export type CareerAskKind = 'RAISE' | 'PROMOTE' | 'RELIEF';
export const CASK = { cooldown: 60, wait: 10, minDay: 20, minShifts: 40, chance: 0.12, raise: 0.8, bonus: { RAISE: 150, PROMOTE: 120, RELIEF: 100 } as Record<CareerAskKind, number>, haggleOdds: 0.6, maxOpen: 1 };
const eur0 = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Wie stark wird die Person belastet? (Spät-/Notdienst-Einsätze, Erschöpfung, Moral, Lohn) */
export function askProfile(s: GameData, e: Employee): { score: number; reasons: string[]; kind: CareerAskKind | null } {
  const reasons: string[] = []; let score = 0;
  const mine = s.contracts.filter((c) => !c.subcontractedToPartner && c.scheduledDays.some((d) => plannedId(c, d) === e.id) || c.assignedEmployeeId === e.id);
  const night = mine.filter((c) => c.offer.requiredShift === 'SPAET' || c.offer.serviceType === 'NOTDIENST_BIO' || (c.offer.frequencyPerWeek === 0 && c.offer.title.toLowerCase().includes('notdienst'))).length;
  const low = e.hourlyGross < minWageOf(s) * 1.1;
  if (e.shiftsWorked >= CASK.minShifts) { score++; reasons.push('viel Erfahrung'); }
  if (low) { score++; reasons.push('niedriger Stundenlohn'); }
  if (e.exhaustion >= 60) { score++; reasons.push('dauerhaft erschöpft'); }
  if (night >= 1) { score++; reasons.push('Spät-/Notdienst-Einsätze'); }
  if (e.morale < 55) { score++; reasons.push('gedrückte Stimmung'); }
  const nearCap = e.employmentType === 'MINIJOB' && e.monthlyEarningsGross + (e.monthlyBonus ?? 0) >= MINIJOB_LIMIT * 0.8;
  const kind: CareerAskKind | null = nearCap ? 'PROMOTE' : e.exhaustion >= 60 ? 'RELIEF' : e.employmentType !== 'MINIJOB' && (low || e.shiftsWorked >= CASK.minShifts) ? 'RAISE' : null;
  return { score, reasons, kind };
}
const monthlyRaiseCost = (e: Employee) => Math.round(CASK.raise * Math.max(ECON.guaranteedHours[e.employmentType] ?? 0, e.monthlyHoursWorked || 60) * (1 + ECON.socialRate + ECON.leaveRate));

export function careerAskTick(s: GameData, log: (t: 'INFO' | 'WARNING', x: string) => void): void {
  if (s.day < CASK.minDay || (s.events ?? []).length >= 5 || (s.events ?? []).filter((x) => x.kind === 'CAREER').length >= CASK.maxOpen) return;
  for (const e of s.employees) {
    if (e.employmentType === 'INHABER' || e.raiseWish || absentOf(e, s.day) || s.day - (e.careerAskDay ?? -999) < CASK.cooldown) continue;
    const p = askProfile(s, e); if (!p.kind || p.score < 3 || (e.exhaustion < 60 && !(e.hourlyGross < minWageOf(s) * 1.1))) continue;
    if (iso(`cask|${e.id}|${s.day}`) >= CASK.chance) continue;
    const first = e.name.split(' ')[0]; const kind = p.kind; e.careerAskDay = s.day;
    const bonus = CASK.bonus[kind]; const why = p.reasons.join(', ');
    const base = { id: pureId('ev', `cask|${e.id}|${s.day}`, (s.events ?? []).map((x) => x.id)), kind: 'CAREER' as const, careerAsk: kind, employeeId: e.id, createdDay: s.day, expiresDay: s.day + CASK.wait };
    const ev: PendingEvent = kind === 'RAISE' ? { ...base, title: `${first} bittet um mehr Lohn`, text: `„Ich bin jetzt ${e.shiftsWorked} Einsätze dabei (${why}). Können wir über meinen Stundenlohn sprechen?“ Frist: ${CASK.wait} Tage.`, options: [
      { id: 'ACCEPT', label: `Zusagen: +${CASK.raise.toFixed(2).replace('.', ',')} €/h`, hint: `≈ +${eur0(monthlyRaiseCost(e))}/Monat dauerhaft · Treue +8, Moral +4 · Gebühr 20 €` },
      { id: 'HAGGLE', label: `Verhandeln: Einmalprämie ${bonus} €`, hint: `${bonus} € einmalig · ca. 60 % Verständnis (Treue +4), sonst bleibt Unmut (Treue −2)` },
      { id: 'DECLINE', label: 'Ablehnen', hint: 'Moral −8, Treue −6, Kündigungsrisiko wächst' }] }
      : kind === 'PROMOTE' ? { ...base, title: `${first} will von Minijob auf Teilzeit`, text: `„Ich stoße ständig an die ${MINIJOB_LIMIT}-€-Grenze (${why}). Könnte ich auf Teilzeit wechseln?“ Frist: ${CASK.wait} Tage.`, options: [
      { id: 'ACCEPT', label: 'Auf Teilzeit umstellen', hint: `Grenze entfällt · 56 garantierte Std./Monat (≈ ${eur0(56 * e.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate))}/Monat Fixkosten) · Treue +4, Moral +4 · 20 €` },
      { id: 'HAGGLE', label: `Verhandeln: Einmalprämie ${bonus} €`, hint: `${bonus} € einmalig · ca. 60 % Verständnis, sonst bleibt Unmut` },
      { id: 'DECLINE', label: 'Ablehnen', hint: 'Moral −8, Treue −6, Kündigungsrisiko wächst' }] }
      : { ...base, title: `${first} fühlt sich überlastet`, text: `„Die letzten Wochen waren zu viel (${why}). Bitte weniger Stunden oder mehr Erholung.“ Frist: ${CASK.wait} Tage.`, options: [
      { id: 'ACCEPT', label: 'Entlasten: Stundenlimit −20 %', hint: 'Plan-Limit sinkt, Erschöpfung −10 · Moral +4, Treue +4 · weniger Einsatzstunden' },
      { id: 'HAGGLE', label: `Auszeit + Prämie ${bonus} €`, hint: `${bonus} € einmalig, Erschöpfung −6 · ca. 60 % Verständnis` },
      { id: 'DECLINE', label: 'Ablehnen', hint: 'Moral −8, Treue −6, Kündigungsrisiko wächst' }] };
    s.events = [...(s.events ?? []), ev]; log('INFO', `🙋 ${first}: ${ev.title} – antworte innerhalb von ${CASK.wait} Tagen (Ereignisse).`); return;
  }
}

/** Wirkung einer Antwort (aufgerufen aus `resolveEvent`). `expired` = Frist verstrichen. */
export function resolveCareerAsk(s: GameData, ev: PendingEvent, optionId: string, expired: boolean, ctx: { cash: (d: number) => void; parts: string[] }): void {
  const e = s.employees.find((x) => x.id === ev.employeeId); if (!e) return; const kind = ev.careerAsk ?? 'RAISE';
  const loyalty = (d: number) => { e.loyalty = clamp(e.loyalty + d, 0, 100); ctx.parts.push(`Treue ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const morale = (d: number) => { e.morale = clamp(e.morale + d, 0, 100); ctx.parts.push(`Moral ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  e.careerAskDay = s.day;
  if (expired || optionId === 'DECLINE' || optionId === 'IGNORE') {
    const hard = expired; morale(hard ? -10 : -8); loyalty(hard ? -8 : -6); e.grievance = (e.grievance ?? 0) + 3; ctx.parts.push(hard ? 'Frist verstrichen – Kündigungsrisiko steigt' : 'Kündigungsrisiko steigt'); return;
  }
  if (optionId === 'ACCEPT') {
    if (kind === 'RAISE') { const r = giveRaise(s, e.id, CASK.raise); ctx.parts.push(r.ok ? `+${CASK.raise.toFixed(2).replace('.', ',')} €/h (jetzt ${e.hourlyGross.toFixed(2).replace('.', ',')} €/h)` : r.message); if (!r.ok) { loyalty(-2); } }
    else if (kind === 'PROMOTE') { const r = changeEmployment(s, e.id, 'TEILZEIT'); ctx.parts.push(r.ok ? 'jetzt Teilzeit' : r.message); if (r.ok) { loyalty(4); morale(4); } }
    else { const base = Math.max(60, Math.round(e.monthlyHoursWorked || 80)); e.hoursCap = Math.max(20, Math.round(base * 0.8)); e.exhaustion = clamp(e.exhaustion - 10, 0, 100); loyalty(4); morale(4); ctx.parts.push(`Stundenlimit ${e.hoursCap} h/Monat`); }
    return;
  }
  // HAGGLE: Prämie fließt immer; ob sie reicht, entscheidet ein Hash-Wurf (Treue erhöht die Chance)
  ctx.cash(-CASK.bonus[kind]); if (kind === 'RELIEF') e.exhaustion = clamp(e.exhaustion - 6, 0, 100);
  const ok = iso(`caskh|${e.id}|${s.day}|${kind}`) < CASK.haggleOdds + (e.loyalty >= 60 ? 0.1 : 0);
  if (ok) { loyalty(4); morale(3); ctx.parts.push('zufrieden'); } else { loyalty(-2); morale(-2); ctx.parts.push('Prämie reicht nicht – Unmut bleibt'); }
}
