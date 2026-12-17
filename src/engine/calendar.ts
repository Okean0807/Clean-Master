/** v1.6 Spielkalender: aggregiert Zahlungen, Abschlüsse, Fristen und Personal-Hinweise aus dem Spielzustand. Rein, ohne Mutation. */
import { absenceOn, subNeeds, teamOn } from './dispatch';
import { oneOffDay } from './planDue';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import type { TabId } from '../store/useUiStore';
import { DAYS_PER_MONTH, SHIFT_LABEL } from './simulation';
import { monthlyCosts } from './insights';
import { isPublicTender, MINIJOB_LIMIT } from './tenderEngine';
import { AUTHORITY_LABEL } from './events';
import { conflicts } from './routing';
import { limitStatus, taxOf, TAX } from './tax';
import { SIZE_INFO, sizeOf } from './growth';
import { stageOf } from './stage';
import { COMPACT_KG, needsKey, holderKey } from './loadout';
import { chemCheck } from './stockCheck';
import { COURSES, trainingOf } from './training';
import { BOND, pairKey } from './crew';

export type CalKind = 'INCOME' | 'MONTH_END' | 'URGENT' | 'TENDER' | 'INSPECTION' | 'STAFF' | 'SHIFTS' | 'TRAINING' | 'MARKET' | 'UNION' | 'COMMS' | 'ABSENCE' | 'SUB' | 'OFFER';
export type CalTone = 'green' | 'red' | 'amber' | 'sky' | 'violet' | 'slate';
export interface CalEvent { id: string; day: number; kind: CalKind; icon: string; label: string; amount?: number; tone: CalTone; tab?: TabId; offerId?: string; contractId?: string }
export const KIND_LABEL: Record<CalKind, string> = { OFFER: 'Offener Auftrag / Angebot', ABSENCE: 'Urlaub / Krank', SUB: 'Vertretung nötig', INCOME: 'Zahlungseingang', MONTH_END: 'Monatsabschluss', URGENT: 'Frist / dringend', TENDER: 'Ausschreibung', INSPECTION: 'Behörde', STAFF: 'Personal', SHIFTS: 'Einsätze', TRAINING: 'Weiterbildung', MARKET: 'Markt', UNION: 'Gewerkschaft', COMMS: 'Nachricht' };

/** Verträge, die an diesem Tag stattfinden (einmalige nur heute; Partner-Einsätze zählen nicht als eigene Fahrt). */
export function visitsOn(s: Pick<GameData, 'contracts' | 'day'>, day: number): ActiveContract[] {
  return s.contracts.filter((c) => !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? day === oneOffDay(c, s.day) : c.scheduledDays.includes(day % 7)));
}
const first = (n: string) => n.split(' ')[0];

/** Alle Kalender-Ereignisse in [from, to] (Tage-Index, einschließlich). */
export function calendarEvents(s: GameData, from: number, to: number): CalEvent[] {
  const out: CalEvent[] = []; const inR = (d: number) => d >= from && d <= to;
  // v1.38: Abwesenheiten (Urlaub/Krank/Freistellung/Kurs) und fehlende Vertretungen direkt im Kalender
  for (const e of s.employees) for (let d = Math.max(from, 0); d <= to; d++) { const ab = absenceOn(s, e, d); if (ab) out.push({ id: `ab_${e.id}_${d}`, day: d, kind: 'ABSENCE', icon: ab.kind === 'KRANK' ? '🤒' : ab.kind === 'ARBEITSUNFALL' ? '🩹' : ab.kind === 'URLAUB' ? '🌴' : ab.kind === 'KURS' ? '🎓' : '⛔', label: `${e.employmentType === 'INHABER' ? 'Ich' : e.name}: ${ab.label}`, tone: 'amber', tab: 'cal' }); }
  for (const n of subNeeds(s, Math.max(from, s.day), Math.max(1, Math.min(60, to - Math.max(from, s.day) + 1)))) if (inR(n.day)) out.push({ id: `sub_${n.contract.id}_${n.day}`, day: n.day, kind: 'SUB', icon: '⚠️', label: `Vertretung nötig: ${n.contract.offer.title} (${n.emp.name}: ${n.why})`, tone: 'red', tab: 'cal' });
  // Zahlungseingänge (offene Rechnungen)
  for (const i of s.invoices) if (inR(i.dueDay)) out.push({ id: `inv_${i.id}`, day: i.dueDay, kind: 'INCOME', icon: i.cat === 'NOTDIENST' ? '🚨' : '💶', label: `Zahlung ${i.clientName}`, amount: i.amountNet + i.vatAmount, tone: 'green', tab: 'books' });
  // Monatsabschluss: Löhne, Miete, Versicherung, Steuern, Privatentnahme
  const est = monthlyCosts(s);
  for (let d = Math.max(from, 1); d <= to; d++) if (d % DAYS_PER_MONTH === 0 && d >= s.day) out.push({ id: `me_${d}`, day: d, kind: 'MONTH_END', icon: '📕', label: 'Monatsabschluss: Löhne, Miete, Steuern, Entnahme', amount: -est, tone: 'red', tab: 'books' });
  // Fristen: Entscheidungen, Gegenangebote, Notdienste, Ausschreibungen
  for (const e of s.events) if (inR(e.expiresDay)) out.push({ id: `ev_${e.id}`, day: e.expiresDay, kind: 'URGENT', icon: '⚖️', label: `Frist: ${e.title}`, tone: e.expiresDay - s.day <= 1 ? 'red' : 'amber', tab: 'events' });
  { // v1.11: Steuerjahr & Kleinunternehmer-Grenze
    const L = limitStatus(s); const ye = (taxOf(s).yearIndex + 1) * TAX.yearDays;
    if (L.ku && inR(ye)) out.push({ id: `ty_${ye}`, day: ye, kind: 'URGENT', icon: '🧾', label: `Steuerjahr endet: Umsatz > ${TAX.limitPrev.toLocaleString('de-DE')} € → Regelbesteuerung`, tone: L.used > TAX.limitPrev ? 'red' : 'amber', tab: 'books' });
    if (L.ku && L.level !== 'OK' && inR(s.day)) out.push({ id: `tl_${s.day}`, day: s.day, kind: 'URGENT', icon: '🧾', label: L.text, tone: L.level === 'UEBER' ? 'red' : 'amber', tab: 'books' });
  }
  if (stageOf(s.day, s.guidance ?? 'AUTO') >= 3) for (const f of s.world?.firms ?? []) if (f.acquiredBy && f.endDay !== undefined && inR(f.endDay)) out.push({ id: `mg_${f.id}`, day: f.endDay, kind: 'MARKET', icon: '🤝', label: `Übernahme: ${f.name}`, tone: 'amber', tab: 'market' });
  if (stageOf(s.day, s.guidance ?? 'AUTO') >= 3) for (const f of s.world?.firms ?? []) if (f.lastGrowth !== undefined && f.status !== 'INSOLVENT' && inR(f.lastGrowth)) out.push({ id: `fg_${f.id}_${f.lastGrowth}`, day: f.lastGrowth, kind: 'MARKET', icon: SIZE_INFO[sizeOf(f)].icon, label: `${f.name} wächst (${f.employees} MA)`, tone: 'slate', tab: 'market' });
  for (const rn of s.renewals ?? []) if (inR(rn.expiresDay)) out.push({ id: `rn_${rn.id}`, day: rn.expiresDay, kind: 'URGENT', icon: '📄', label: `${rn.pub ? 'Neuausschreibung' : 'Verlängerung'} ${rn.clientName}: Frist`, tone: rn.expiresDay - s.day <= 4 ? 'red' : 'amber', tab: 'clients' });
  for (const c of s.contracts) if (c.endDay !== undefined && inR(c.endDay) && !(s.renewals ?? []).some((x) => x.contractId === c.id)) out.push({ id: `ce_${c.id}`, day: c.endDay, kind: 'URGENT', icon: c.ending ? '📄' : '🗓', label: c.ending ? `Vertrag ${c.offer.clientName} läuft aus` : `Vertragsende ${c.offer.clientName}`, tone: c.ending ? 'slate' : 'sky', tab: 'clients' });
  if (s.works?.status === 'WAHL' && s.works.electionDay !== null && s.works.electionDay !== undefined && inR(s.works.electionDay)) out.push({ id: 'br_wahl', day: s.works.electionDay, kind: 'UNION', icon: '🗳', label: 'Betriebsratswahl', tone: 'sky', tab: 'firm' });
  for (const ag of s.works?.agreements ?? []) if (inR(ag.until)) out.push({ id: `br_ag_${ag.id}`, day: ag.until, kind: 'UNION', icon: '📝', label: `Betriebsvereinbarung endet: ${ag.text}`, tone: 'slate', tab: 'firm' });
  for (const c of s.counters ?? []) if (inR(c.expiresDay)) out.push({ id: `ct_${c.id}`, day: c.expiresDay, kind: 'URGENT', icon: '🤝', label: `Gegenangebot ${c.clientName} verfällt`, tone: 'amber', tab: 'offers' });
  for (const o of s.offers) {
    const d = s.day + o.expiresInDays;
    if (!inR(d)) continue;
    if (o.isUrgentNotdienst) out.push({ offerId: o.id, id: `nd_${o.id}`, day: d, kind: 'URGENT', icon: '🚨', label: `Notdienst-Anfrage läuft ab: ${o.clientName}`, tone: 'red', tab: 'offers' });
    else if (isPublicTender(o)) out.push({ offerId: o.id, id: `td_${o.id}`, day: d, kind: 'TENDER', icon: '🏛', label: `Ausschreibung endet: ${o.clientName}`, tone: 'violet', tab: 'offers' });
    else if (o.hotFrom) out.push({ offerId: o.id, id: `hot_${o.id}`, day: d, kind: 'MARKET', icon: '🔥', label: `Heißer Auftrag verfällt: ${o.clientName} (frei von ${o.hotFrom})`, tone: 'amber', tab: 'offers' });
    else out.push({ id: `of_${o.id}`, offerId: o.id, day: d, kind: 'OFFER', icon: '📥', label: `Angebot: ${o.clientName} (Frist)`, tone: o.expiresInDays <= 2 ? 'amber' : 'sky', tab: 'offers' });
  }
  // v1.7 Markt: freie Fachkräfte, Kurse, Nachrichten mit Frist, Streik, Schichttausch
  for (const a of s.applicants) if (a.fromFirm && inR(a.createdDay + 21)) out.push({ id: `sp_${a.id}`, day: a.createdDay + 21, kind: 'MARKET', icon: '🧑‍🔧', label: `Fachkraft aus ${a.fromFirm} nur noch kurz verfügbar: ${first(a.name)}`, tone: 'sky', tab: 'staff' });
  for (const t of s.training ?? []) {
    const c = COURSES[t.courseId]; const e = s.employees.find((x) => x.id === t.empId);
    for (let d = Math.max(from, t.startDay); d <= Math.min(to, t.endDay); d++) out.push({ id: `trn_${t.id}_${d}`, day: d, kind: 'TRAINING', icon: c.icon, label: `Kurs „${c.label}“: ${e ? first(e.name) : '–'} (Tag ${d - t.startDay + 1}/${c.days}, ganztägig)`, tone: 'violet', tab: 'train' });
  }
  for (const m of s.comms?.inbox ?? []) if (m.actions.length && m.expiresDay !== undefined && inR(m.expiresDay)) out.push({ id: `msg_${m.id}`, day: m.expiresDay, kind: m.channel === 'UNION' ? 'UNION' : 'COMMS', icon: m.icon, label: `Frist: ${m.title}`, tone: m.expiresDay - s.day <= 1 ? 'red' : m.channel === 'UNION' ? 'amber' : 'sky', tab: 'comms' });
  if (s.union?.strikeDay != null && inR(s.union.strikeDay)) out.push({ id: 'strike', day: s.union.strikeDay, kind: 'UNION', icon: '🚩', label: 'Warnstreik: das Team bleibt zu Hause', tone: 'red', tab: 'comms' });
  for (const w of s.crew?.swaps ?? []) if (inR(w.day)) { const c = s.contracts.find((x) => x.id === w.contractId); out.push({ id: `swp_${w.id}`, day: w.day, kind: 'STAFF', icon: '🔁', label: `Schichttausch: ${first(s.employees.find((e) => e.id === w.empId)?.name ?? '–')} → ${first(s.employees.find((e) => e.id === w.subId)?.name ?? '–')}${c ? ` (${c.offer.clientName})` : ''}`, tone: 'sky', tab: 'cal' }); }
  if (s.tender && inR(s.day)) out.push({ id: 'tender_now', day: s.day, kind: 'TENDER', icon: '🏛', label: `Ausschreibung läuft (Runde ${s.tender.round}/3)`, tone: 'violet', tab: 'offers' });
  for (const i of s.inspections) if (inR(i.dueDay)) out.push({ id: `in_${i.id}`, day: i.dueDay, kind: 'INSPECTION', icon: '🔍', label: `${i.followUp ? 'Nachkontrolle' : 'Kontrolle'}: ${AUTHORITY_LABEL[i.authority]}${i.prepared ? ' (vorbereitet)' : ''}`, tone: i.prepared ? 'sky' : 'amber', tab: 'events' });
  // Einsätze und Personal-Hinweise (reine Lebensumstände, keine Wertung)
  for (let d = from; d <= to; d++) {
    if (d < s.day) continue;
    const v = visitsOn(s, d);
    if (v.length) out.push({ id: `sh_${d}`, day: d, kind: 'SHIFTS', icon: '🧹', label: `${v.length} Einsatz/Einsätze`, tone: 'slate', tab: 'jobs' });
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
export interface DayVisit { contract: ActiveContract; empName: string; shiftLabel: string; /** v1.49: gesamtes Team (Ausführende/r + Helfer) */ team: { id: string; name: string; role: 'LEAD' | 'HELPER' }[] }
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
  const swapOf = (c: ActiveContract) => (s.crew?.swaps ?? []).find((w) => w.day === day && w.contractId === c.id);
  const visits: DayVisit[] = vs.map((c) => ({ contract: c, empName: s.employees.find((e) => e.id === (swapOf(c)?.subId ?? c.subs?.[day] ?? c.assignedEmployeeId))?.name ?? '– niemand –', shiftLabel: SHIFT_LABEL[c.offer.requiredShift], team: teamOn(s, c, day).map((m) => ({ id: m.emp.id, name: m.emp.name, role: m.role })) }));
  const staff = [...new Set(visits.flatMap((v) => (v.team.length ? v.team.map((m) => m.name) : [v.empName])))];
  const income = events.filter((e) => e.kind === 'INCOME').reduce((a, e) => a + (e.amount ?? 0), 0);
  const billing = vs.reduce((a, c) => a + c.estimatedHoursPerVisit * c.agreedHourlyRateNet, 0);
  const wages = vs.reduce((a, c) => { const e = s.employees.find((x) => x.id === (c.subs?.[day] ?? c.assignedEmployeeId)); return a + (e && e.employmentType !== 'INHABER' ? (c.estimatedHoursPerVisit + 0.3) * e.hourlyGross : 0); }, 0);
  const expense = wages + -events.filter((e) => e.kind === 'MONTH_END').reduce((a, e) => a + (e.amount ?? 0), 0);
  const risks: DayRisk[] = [];
  for (const c of vs) {
    const t = c.offer.title; const emp = s.employees.find((e) => e.id === (c.subs?.[day] ?? c.assignedEmployeeId));
    { const ab = emp ? absenceOn(s, emp, day) : null; if (emp && ab) risks.push({ level: 'HOCH', text: `${t}: ${first(emp.name)} ist ${ab.label.toLowerCase()} – Vertretung nötig`, tab: 'cal' }); else if (c.subs?.[day] && emp) risks.push({ level: 'INFO', text: `${t}: Vertretung ${first(emp.name)} (nur dieser Tag)`, tab: 'cal' }); }
    const cc = chemCheck(s, c, emp);
    if (cc.level === 'LEER') risks.push({ level: 'HOCH', text: `${t}: Chemie reicht nicht (${cc.stock.toFixed(0)} von ${cc.need.toFixed(0)} L ${cc.brandName}/${cc.ph})`, tab: 'buy_chem' });
    else if (cc.level === 'KNAPP') risks.push({ level: 'WARN', text: `${t}: Chemie nur noch für 1–2 Einsätze`, tab: 'buy_chem' });
    if (!emp) risks.push({ level: 'HOCH', text: `${t}: kein Mitarbeiter zugewiesen`, tab: 'staff' });
    if (needsKey(c) && s.packMode === 'MANUAL' && emp && !(s.loadouts[holderKey('emp', emp.id)] ?? []).some((x) => x.kind === 'KEY' && x.ref === c.id)) risks.push({ level: 'HOCH', text: `${t}: Schlüssel nicht eingepackt`, tab: 'pack' });
    if (emp?.revealedTraits.includes('SCHLUESSEL_SCHUSSEL') && needsKey(c)) risks.push({ level: 'WARN', text: `${t}: ${first(emp.name)} vergisst manchmal den Schlüssel`, tab: 'pack' });
    const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
    if (m && s.fleet.length === 0 && m.weightKg > COMPACT_KG) risks.push({ level: 'HOCH', text: `${t}: ${m.name} lässt sich ohne Fahrzeug nicht transportieren`, tab: 'buy_car' });
    if (m?.brokenDown) risks.push({ level: 'WARN', text: `${t}: ${m.name} ist defekt`, tab: 'st_tech' });
    if (emp && emp.exhaustion >= 85) risks.push({ level: 'WARN', text: `${first(emp.name)} ist sehr erschöpft`, tab: 'staff' });
  }
  if (vs.length && s.fleet.length === 0) risks.push({ level: 'INFO', text: 'Kein Fahrzeug: Wegezeiten sind ×1,7 länger', tab: 'buy_car' });
  if (vs.length && s.fleet.some((v) => v.condition < 25)) risks.push({ level: 'WARN', text: 'Fahrzeug stark verschlissen – Pannenrisiko', tab: 'pack' });
  for (const sh of ['FRUEH', 'TAG', 'SPAET'] as const) { const bad = conflicts(vs.filter((c) => c.offer.requiredShift === sh)); bad.forEach((id) => risks.push({ level: 'HOCH', text: `${first(s.employees.find((e) => e.id === id)?.name ?? '–')} ist in der ${SHIFT_LABEL[sh]} doppelt verplant`, tab: 'crew' })); }
  // v1.7: Streik, Kurse, Paare im Team
  if (vs.length && s.union?.strikeDay === day) risks.push({ level: 'HOCH', text: 'Warnstreik: Alle Einsätze mit Angestellten fallen aus', tab: 'comms' });
  for (const c of vs) { const e = s.employees.find((x) => x.id === (swapOf(c)?.subId ?? c.assignedEmployeeId)); const t = e && trainingOf(s, e.id, day); if (e && t) risks.push({ level: 'HOCH', text: `${first(e.name)} ist im Kurs „${COURSES[t.courseId].label}“ – ${c.offer.title} fällt aus`, tab: 'train' }); }
  for (const sh of ['FRUEH', 'TAG', 'SPAET'] as const) {
    const ids = [...new Set(vs.filter((c) => c.offer.requiredShift === sh).map((c) => swapOf(c)?.subId ?? c.assignedEmployeeId).filter(Boolean))];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const b = s.crew?.bonds?.[pairKey(ids[i], ids[j])] ?? 0; const n = (id: string) => first(s.employees.find((e) => e.id === id)?.name ?? '–');
      if (b <= BOND.bad) risks.push({ level: 'WARN', text: `${n(ids[i])} & ${n(ids[j])} (Konflikt) arbeiten beide in der ${SHIFT_LABEL[sh]} – lieber trennen`, tab: 'staff' });
      else if (b >= BOND.good) risks.push({ level: 'INFO', text: `${n(ids[i])} & ${n(ids[j])} sind in der ${SHIFT_LABEL[sh]} ein eingespieltes Duo (ca. 3 % schneller)`, tab: 'staff' });
    }
  }
  const closing = events.find((e) => e.kind === 'MONTH_END');
  if (closing && s.cash + income + billing < -(closing.amount ?? 0)) risks.push({ level: 'HOCH', text: `Zum Monatsabschluss (≈ ${Math.round(-(closing.amount ?? 0))} €) reicht die Kasse voraussichtlich nicht`, tab: 'books' });
  for (const e of s.employees.filter((x) => x.childrenCount > 0 && vs.some((c) => c.assignedEmployeeId === x.id))) risks.push({ level: 'INFO', text: `${first(e.name)}: Kinderbetreuung – seltene Ausfälle möglich (Lebensumstand, keine Wertung)`, tab: 'staff' });
  return { day, past, today: day === s.day, visits, staff, income, expense, billing, risks, events };
}
export const worstRisk = (risks: DayRisk[]): 'INFO' | 'WARN' | 'HOCH' | null => (risks.some((r) => r.level === 'HOCH') ? 'HOCH' : risks.some((r) => r.level === 'WARN') ? 'WARN' : risks.length ? 'INFO' : null);
