/** v1.6 Spielkalender: aggregiert Zahlungen, Abschlüsse, Fristen und Personal-Hinweise aus dem Spielzustand. Rein, ohne Mutation. */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import type { TabId } from '../store/useUiStore';
import { DAYS_PER_MONTH, SHIFT_LABEL } from './simulation';
import { monthlyCosts } from './insights';
import { isPublicTender, MINIJOB_LIMIT } from './tenderEngine';
import { AUTHORITY_LABEL } from './events';
import { conflicts } from './routing';
import { COMPACT_KG, needsKey, holderKey } from './loadout';
import { chemLitersNeeded } from './simulation';

export type CalKind = 'INCOME' | 'MONTH_END' | 'URGENT' | 'TENDER' | 'INSPECTION' | 'STAFF' | 'SHIFTS';
export type CalTone = 'green' | 'red' | 'amber' | 'sky' | 'violet' | 'slate';
export interface CalEvent { id: string; day: number; kind: CalKind; icon: string; label: string; amount?: number; tone: CalTone; tab?: TabId }
export const KIND_LABEL: Record<CalKind, string> = { INCOME: 'Zahlungseingang', MONTH_END: 'Monatsabschluss', URGENT: 'Frist / dringend', TENDER: 'Ausschreibung', INSPECTION: 'Behörde', STAFF: 'Personal', SHIFTS: 'Einsätze' };

/** Verträge, die an diesem Tag stattfinden (einmalige nur heute; Partner-Einsätze zählen nicht als eigene Fahrt). */
export function visitsOn(s: Pick<GameData, 'contracts' | 'day'>, day: number): ActiveContract[] {
  return s.contracts.filter((c) => !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? day === s.day : c.scheduledDays.includes(day % 7)));
}
const first = (n: string) => n.split(' ')[0];

/** Alle Kalender-Ereignisse in [from, to] (Tage-Index, einschließlich). */
export function calendarEvents(s: GameData, from: number, to: number): CalEvent[] {
  const out: CalEvent[] = []; const inR = (d: number) => d >= from && d <= to;
  // Zahlungseingänge (offene Rechnungen)
  for (const i of s.invoices) if (inR(i.dueDay)) out.push({ id: `inv_${i.id}`, day: i.dueDay, kind: 'INCOME', icon: i.cat === 'NOTDIENST' ? '🚨' : '💶', label: `Zahlung ${i.clientName}`, amount: i.amountNet + i.vatAmount, tone: 'green', tab: 'books' });
  // Monatsabschluss: Löhne, Miete, Versicherung, Steuern, Privatentnahme
  const est = monthlyCosts(s);
  for (let d = Math.max(from, 1); d <= to; d++) if (d % DAYS_PER_MONTH === 0 && d >= s.day) out.push({ id: `me_${d}`, day: d, kind: 'MONTH_END', icon: '📕', label: 'Monatsabschluss: Löhne, Miete, Steuern, Entnahme', amount: -est, tone: 'red', tab: 'books' });
  // Fristen: Entscheidungen, Gegenangebote, Notdienste, Ausschreibungen
  for (const e of s.events) if (inR(e.expiresDay)) out.push({ id: `ev_${e.id}`, day: e.expiresDay, kind: 'URGENT', icon: '⚖️', label: `Frist: ${e.title}`, tone: e.expiresDay - s.day <= 1 ? 'red' : 'amber', tab: 'events' });
  for (const c of s.counters ?? []) if (inR(c.expiresDay)) out.push({ id: `ct_${c.id}`, day: c.expiresDay, kind: 'URGENT', icon: '🤝', label: `Gegenangebot ${c.clientName} verfällt`, tone: 'amber', tab: 'jobs' });
  for (const o of s.offers) {
    const d = s.day + o.expiresInDays;
    if (!inR(d)) continue;
    if (o.isUrgentNotdienst) out.push({ id: `nd_${o.id}`, day: d, kind: 'URGENT', icon: '🚨', label: `Notdienst-Anfrage läuft ab: ${o.clientName}`, tone: 'red', tab: 'jobs' });
    else if (isPublicTender(o)) out.push({ id: `td_${o.id}`, day: d, kind: 'TENDER', icon: '🏛', label: `Ausschreibung endet: ${o.clientName}`, tone: 'violet', tab: 'jobs' });
  }
  if (s.tender && inR(s.day)) out.push({ id: 'tender_now', day: s.day, kind: 'TENDER', icon: '🏛', label: `Ausschreibung läuft (Runde ${s.tender.round}/3)`, tone: 'violet', tab: 'jobs' });
  for (const i of s.inspections) if (inR(i.dueDay)) out.push({ id: `in_${i.id}`, day: i.dueDay, kind: 'INSPECTION', icon: '🔍', label: `${i.followUp ? 'Nachkontrolle' : 'Kontrolle'}: ${AUTHORITY_LABEL[i.authority]}${i.prepared ? ' (vorbereitet)' : ''}`, tone: i.prepared ? 'sky' : 'amber', tab: 'events' });
  // Einsätze und Personal-Hinweise (reine Lebensumstände, keine Wertung)
  for (let d = from; d <= to; d++) {
    if (d < s.day) continue;
    const v = visitsOn(s, d);
    if (v.length) out.push({ id: `sh_${d}`, day: d, kind: 'SHIFTS', icon: '🧹', label: `${v.length} Einsatz/Einsätze`, tone: 'slate', tab: 'plan' });
    for (const e of s.employees) {
      const mine = v.filter((c) => c.assignedEmployeeId === e.id);
      if (!mine.length || e.childrenCount <= 0) continue;
      const late = mine.some((c) => c.offer.requiredShift === 'SPAET');
      out.push({ id: `kid_${e.id}_${d}`, day: d, kind: 'STAFF', icon: '👪', label: `${first(e.name)}: Kinderbetreuung – kleines Ausfallrisiko${late ? ', Spätschicht eher unerwünscht' : ''}`, tone: 'slate', tab: 'staff' });
    }
  }
  for (const e of s.employees) if (e.employmentType === 'MINIJOB' && e.monthlyEarningsGross > MINIJOB_LIMIT * 0.85 && inR(s.day)) out.push({ id: `mj_${e.id}`, day: s.day, kind: 'STAFF', icon: '⏱', label: `${first(e.name)}: Minijob-Grenze fast erreicht`, tone: 'amber', tab: 'staff' });
  return out.sort((a, b) => a.day - b.day);
}

export interface DayRisk { level: 'INFO' | 'WARN' | 'HOCH'; text: string; tab?: TabId }
export interface DayVisit { contract: ActiveContract; empName: string; shiftLabel: string }
export interface DayCard {
  day: number; past: boolean; today: boolean; visits: DayVisit[]; staff: string[];
  income: number; expense: number; billing: number; risks: DayRisk[]; events: CalEvent[];
}
/** „Karte des Tages“: Einsätze, Personal, erwartete Einnahmen/Ausgaben und Risiken. Vergangene Tage zeigen die Buchungen aus dem Journal. */
export function dayCard(s: GameData, day: number): DayCard {
  const past = day < s.day;
  const events = calendarEvents(s, day, day);
  if (past) {
    const l = (s.ledger ?? []).filter((e) => e.day === day);
    return { day, past, today: false, visits: [], staff: [], income: l.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0), expense: -l.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0), billing: 0, risks: [], events };
  }
  const vs = visitsOn(s, day);
  const visits: DayVisit[] = vs.map((c) => ({ contract: c, empName: s.employees.find((e) => e.id === c.assignedEmployeeId)?.name ?? '– niemand –', shiftLabel: SHIFT_LABEL[c.offer.requiredShift] }));
  const staff = [...new Set(visits.map((v) => v.empName))];
  const income = events.filter((e) => e.kind === 'INCOME').reduce((a, e) => a + (e.amount ?? 0), 0);
  const billing = vs.reduce((a, c) => a + c.estimatedHoursPerVisit * c.agreedHourlyRateNet, 0);
  const wages = vs.reduce((a, c) => { const e = s.employees.find((x) => x.id === c.assignedEmployeeId); return a + (e && e.employmentType !== 'INHABER' ? (c.estimatedHoursPerVisit + 0.3) * e.hourlyGross : 0); }, 0);
  const expense = wages + -events.filter((e) => e.kind === 'MONTH_END').reduce((a, e) => a + (e.amount ?? 0), 0);
  const risks: DayRisk[] = [];
  for (const c of vs) {
    const t = c.offer.title; const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
    const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 0; const need = chemLitersNeeded(s, c.offer, c.selectedBrand);
    if (stock < need) risks.push({ level: 'HOCH', text: `${t}: Chemie reicht nicht (${stock.toFixed(0)} von ${need.toFixed(0)} L)`, tab: 'store' });
    else if (stock < need * 2) risks.push({ level: 'WARN', text: `${t}: Chemie nur noch für 1–2 Einsätze`, tab: 'store' });
    if (!emp) risks.push({ level: 'HOCH', text: `${t}: kein Mitarbeiter zugewiesen`, tab: 'staff' });
    if (needsKey(c) && s.packMode === 'MANUAL' && emp && !(s.loadouts[holderKey('emp', emp.id)] ?? []).some((x) => x.kind === 'KEY' && x.ref === c.id)) risks.push({ level: 'HOCH', text: `${t}: Schlüssel nicht eingepackt`, tab: 'plan' });
    if (emp?.revealedTraits.includes('SCHLUESSEL_SCHUSSEL') && needsKey(c)) risks.push({ level: 'WARN', text: `${t}: ${first(emp.name)} vergisst manchmal den Schlüssel`, tab: 'plan' });
    const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
    if (m && s.fleet.length === 0 && m.weightKg > COMPACT_KG) risks.push({ level: 'HOCH', text: `${t}: ${m.name} lässt sich ohne Fahrzeug nicht transportieren`, tab: 'office' });
    if (m?.brokenDown) risks.push({ level: 'WARN', text: `${t}: ${m.name} ist defekt`, tab: 'store' });
    if (emp && emp.exhaustion >= 85) risks.push({ level: 'WARN', text: `${first(emp.name)} ist sehr erschöpft`, tab: 'staff' });
  }
  if (vs.length && s.fleet.length === 0) risks.push({ level: 'INFO', text: 'Kein Fahrzeug: Wegezeiten sind ×1,7 länger', tab: 'office' });
  if (vs.length && s.fleet.some((v) => v.condition < 25)) risks.push({ level: 'WARN', text: 'Fahrzeug stark verschlissen – Pannenrisiko', tab: 'plan' });
  for (const sh of ['FRUEH', 'TAG', 'SPAET'] as const) { const bad = conflicts(vs.filter((c) => c.offer.requiredShift === sh)); bad.forEach((id) => risks.push({ level: 'HOCH', text: `${first(s.employees.find((e) => e.id === id)?.name ?? '–')} ist in der ${SHIFT_LABEL[sh]} doppelt verplant`, tab: 'plan' })); }
  const closing = events.find((e) => e.kind === 'MONTH_END');
  if (closing && s.cash + income + billing < -(closing.amount ?? 0)) risks.push({ level: 'HOCH', text: `Zum Monatsabschluss (≈ ${Math.round(-(closing.amount ?? 0))} €) reicht die Kasse voraussichtlich nicht`, tab: 'books' });
  for (const e of s.employees.filter((x) => x.childrenCount > 0 && vs.some((c) => c.assignedEmployeeId === x.id))) risks.push({ level: 'INFO', text: `${first(e.name)}: Kinderbetreuung – seltene Ausfälle möglich (Lebensumstand, keine Wertung)`, tab: 'staff' });
  return { day, past, today: day === s.day, visits, staff, income, expense, billing, risks, events };
}
export const worstRisk = (risks: DayRisk[]): 'INFO' | 'WARN' | 'HOCH' | null => (risks.some((r) => r.level === 'HOCH') ? 'HOCH' : risks.some((r) => r.level === 'WARN') ? 'WARN' : risks.length ? 'INFO' : null);
