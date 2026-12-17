import { dueOn } from './dispatch';
import { fmtShort } from './realCalendar';
import { openFraud } from './fraud';
import { chemCheck } from './stockCheck';
import { openRecalls } from './gear';
import { stageOf } from './stage';
/** Spielhilfen für die Oberfläche: Runway und „Nächster Schritt“. Rein, keine Mutation. */
import type { GameData } from '../types/state';
import { ECON, DAYS_PER_MONTH } from './simulation';
import { chemLitersNeeded } from './simulation';
import { HQ_PREMISES } from '../data/catalog';
import type { TabId } from '../store/useUiStore';
import { trainingConflicts } from './training';
import { limitStatus } from './tax';
import { cashForecast, firstCashProblem } from './cashForecast';
import { concentration } from './portfolio';

/** Geschätzte monatliche Fixkosten (aus letztem Monatsabschluss, sonst Schätzung). */
export function monthlyCosts(s: GameData): number {
  if (s.lastReport) {
    const out = s.lastReport.lines.filter((l) => l.amount < 0 && !/Umsatzsteuer|Steuern/.test(l.label)).reduce((a, l) => a - l.amount, 0);
    if (out > 0) return out;
  }
  const wages = s.employees.reduce((a, e) => a + ECON.guaranteedHours[e.employmentType] * e.hourlyGross, 0) * (1 + ECON.socialRate + ECON.leaveRate);
  const rent = s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent : 0;
  return Math.round(wages + rent + ECON.insuranceFixed + ECON.bookkeepingFixed + s.founder.monthlyPersonalDraw);
}

export interface Runway { days: number; costs: number; level: 'OK' | 'WARN' | 'KRITISCH' }
/** Wie viele Tage reicht die Kasse bei laufenden Kosten und ohne neue Einnahmen? (offene Rechnungen zählen mit) */
export function runway(s: GameData): Runway {
  const costs = Math.max(1, monthlyCosts(s));
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const days = Math.max(0, Math.round(((s.cash + pending * 0.8) / costs) * DAYS_PER_MONTH));
  return { days, costs, level: days >= 60 ? 'OK' : days >= 25 ? 'WARN' : 'KRITISCH' };
}

export interface NextAction { id: string; tone: 'red' | 'amber' | 'sky' | 'green'; icon: string; title: string; text: string; tab?: TabId; cta?: string }

/** Priorisierte Handlungsempfehlungen (höchste Dringlichkeit zuerst). */
export function nextActions(s: GameData): NextAction[] {
  const a: NextAction[] = [];
  const urgent = s.events.filter((e) => e.expiresDay - s.day <= 2);
  if (s.events.length) a.push({ id: 'events', tone: urgent.length ? 'red' : 'amber', icon: '⚖️', title: `${s.events.length} offene Entscheidung${s.events.length > 1 ? 'en' : ''}`, text: urgent.length ? 'Mindestens eine Frist endet in ≤ 2 Tagen – sonst greift die schlechteste Reaktion.' : 'Beschwerden, Kontrollen oder Gespräche warten auf dich.', tab: 'events', cta: 'Entscheiden' });
  const churn = s.contracts.filter((c) => c.churn); if (churn.length && stageOf(s.day, s.guidance) >= 2) { const c0 = [...churn].sort((x, y) => x.churn!.expiresDay - y.churn!.expiresDay)[0]; a.push({ id: 'churn', tone: 'red', icon: '💔', title: `Kündigungsgefahr: ${c0.offer.clientName}`, text: `Frist: ${Math.max(0, c0.churn!.expiresDay - s.day)} Tage – Nacharbeit, Geste oder Fokus rettet den Kunden.`, tab: 'clients', cta: 'Kunde retten' }); }
  if (stageOf(s.day, s.guidance) >= 2) { const f = firstCashProblem(cashForecast(s)); if (f) a.push({ id: 'cashgap', tone: f.gap ? 'red' : 'amber', icon: '🔮', title: f.gap ? 'Kassenprognose: Minus droht' : 'Kassenprognose: Kasse wird knapp', text: `Tiefster Stand ${Math.round(f.min)} € an Tag ${f.minDay}${f.main ? ` · größter Posten: ${f.main.label}` : ''}.`, tab: 'books', cta: 'Prognose ansehen' }); const cc = concentration(s); if (cc.level === 'SOLO' || cc.level === 'RISK') a.push({ id: 'conc', tone: 'amber', icon: '🧺', title: cc.level === 'SOLO' ? 'Nur ein Stammkunde' : 'Ein Kunde dominiert den Umsatz', text: cc.text, tab: 'offers', cta: 'Neuen Kunden gewinnen' }); }
  const rcl = openRecalls(s).filter((r) => r.choice !== 'BAN'); if (rcl.length && stageOf(s.day, s.guidance) >= 2) a.push({ id: 'recall', tone: rcl.some((r) => r.expiresDay - s.day <= 2) ? 'red' : 'amber', icon: '📢', title: `${rcl.length} Chargen-Rückruf${rcl.length > 1 ? 'e' : ''} offen`, text: `${rcl[0].batch}: bis Tag ${rcl[0].expiresDay + 1} entscheiden (ersetzen, zurückgeben, sperren …).`, tab: 'gear', cta: 'Zum Inventar' });
  const fr = openFraud(s); if (fr.length && stageOf(s.day, s.guidance) >= 2) a.push({ id: 'fraud', tone: fr.some((c) => c.expiresDay - s.day <= 1) ? 'red' : 'amber', icon: '🕵️', title: `${fr.length} verdächtige Zahlungsforderung${fr.length > 1 ? 'en' : ''}`, text: `${fr[0].title} (${Math.round(fr[0].amount)} €): erst prüfen, dann zahlen. Bis Tag ${fr[0].expiresDay + 1}.`, tab: 'books', cta: 'Prüfen' });
  const rw = s.employees.filter((e) => e.raiseWish); if (rw.length && stageOf(s.day, s.guidance) >= 2) a.push({ id: 'raise', tone: rw.some((e) => s.day - e.raiseWish!.day >= 10) ? 'red' : 'amber', icon: '💶', title: `${rw.length} Gehaltswunsch${rw.length > 1 ? 'wünsche' : ''}`, text: `${rw[0].name} bittet um ${rw[0].raiseWish!.to.toFixed(2)} €/h. Ohne Antwort sinken Treue und Moral.`, tab: 'staff', cta: 'Zum Personal' });
  { const ch = s.challenge?.current; if (ch?.status === 'OFFER') a.push({ id: 'challenge', tone: 'sky', icon: '🎯', title: 'Herausforderung angeboten', text: `${ch.id === 'PRUEFWELLE' ? 'Prüfwelle' : ch.id === 'PERSONALMANGEL' ? 'Kadermangel' : 'Materialsparwoche'} – annehmen bis Tag ${ch.offerUntil + 1} (Start-Seite).`, tab: 'dash', cta: 'Ansehen' }); }
  const cnt = s.counters ?? [];
  if (cnt.length) a.push({ id: 'counter', tone: cnt.some((c) => c.expiresDay - s.day <= 1) ? 'red' : 'amber', icon: '🤝', title: `${cnt.length} Gegenangebot${cnt.length > 1 ? 'e' : ''} offen`, text: `${cnt[0].clientName} will nachverhandeln. Antwortest du nicht, springt der Kunde ab.`, tab: 'offers', cta: 'Verhandeln' });
  const L = limitStatus(s); if (L.ku && L.level !== 'OK') a.push({ id: 'taxlimit', tone: L.level === 'UEBER' ? 'red' : 'amber', icon: '🧾', title: 'Kleinunternehmer-Grenze', text: L.text, tab: 'books', cta: 'Zur Buchhaltung' });
  const rens = s.renewals ?? [];
  if (rens.length) { const soon = [...rens].sort((x, y) => x.expiresDay - y.expiresDay)[0]; a.push({ id: 'renewal', tone: soon.expiresDay - s.day <= 4 ? 'red' : 'amber', icon: '📄', title: soon.pub ? `Neuausschreibung: ${soon.clientName}` : `${rens.length} Vertragsverlängerung${rens.length > 1 ? 'en' : ''} offen`, text: `${soon.clientName}: ${soon.reason} Frist Tag ${soon.expiresDay} – sonst gelten die Kundenkonditionen.`, tab: 'clients', cta: 'Verlängern' }); }
  if (s.poaching.length) a.push({ id: 'poach', tone: 'red', icon: '🎯', title: 'Kunde wird abgeworben', text: `${s.poaching[0].competitorName} wirbt ${s.poaching[0].clientName} ab – Preis anpassen oder gehen lassen.`, tab: 'offers', cta: 'Reagieren' });
  const asks = (s.comms?.inbox ?? []).filter((m) => m.actions.length > 0);
  if (asks.length) {
    const hot = asks.filter((m) => m.expiresDay !== undefined && m.expiresDay - s.day <= 1);
    a.push({ id: 'comms', tone: hot.length ? 'red' : 'sky', icon: '💬', title: `${asks.length} Nachricht${asks.length > 1 ? 'en' : ''} warten auf Antwort`, text: hot.length ? `„${hot[0].title}“ läuft heute/morgen ab – ein Klick genügt.` : `„${asks[0].title}“ – Team, Firmen oder Gewerkschaft fragen an.`, tab: 'comms', cta: 'Nachrichten' });
  }
  if (s.union?.strikeDay !== null && s.union?.strikeDay !== undefined && s.union.strikeDay - s.day <= 1 && s.union.strikeDay >= s.day) a.push({ id: 'strike', tone: 'red', icon: '✊', title: s.union.strikeDay === s.day ? 'Warnstreik heute' : 'Warnstreik morgen', text: 'Das Team streikt einen Tag: Einsätze fallen aus. Kunden vorab beruhigen, Kasse und Termine prüfen.', tab: 'cal', cta: 'Kalender' });
  const soon = (s.training ?? []).filter((t) => t.startDay === s.day + 1 && trainingConflicts(s, t.empId, t.startDay, t.endDay - t.startDay + 1).length);
  if (soon.length) a.push({ id: 'trainclash', tone: 'amber', icon: '🎓', title: 'Kurs startet morgen – Einsätze betroffen', text: `${s.employees.find((e) => e.id === soon[0].empId)?.name ?? 'Jemand'} ist im Kurs. Neu besetzen oder tauschen.`, tab: 'train', cta: 'Weiterbildung' });
  const noEmp = s.contracts.filter((c) => !c.subcontractedToPartner && !c.assignedEmployeeId);
  if (noEmp.length) a.push({ id: 'noemp', tone: 'red', icon: '🧑‍🔧', title: `${noEmp.length} Vertrag/Verträge ohne Mitarbeiter`, text: 'Einsätze fallen aus und Kunden werden unzufrieden. Plane im Kalender („Offen / Einplanen“) oder stelle jemanden ein.', tab: 'cal', cta: 'Zum Kalender' });
  const r = runway(s);
  if (r.level === 'KRITISCH') a.push({ id: 'cash', tone: 'red', icon: '💸', title: `Kasse reicht nur ca. ${r.days} Tage`, text: 'Neue Aufträge annehmen, Privatentnahme senken oder Werbung/Kosten prüfen.', tab: 'offers', cta: 'Zu den Angeboten' });
  const low = s.contracts.filter((c) => !c.subcontractedToPartner && chemCheck(s, c).level !== 'OK');
  if (low.length) a.push({ id: 'chem', tone: 'amber', icon: '🧴', title: 'Chemie wird knapp', text: `Für ${low.length} Vertrag/Verträge reicht der Vorrat nur noch für 1–2 Einsätze (leer = Qualität −30 %).`, tab: 'buy_chem', cta: 'Lager' });
  if (s.machines.some((m) => m.brokenDown || m.condition < 25)) a.push({ id: 'mach', tone: 'amber', icon: '🔧', title: 'Gerät defekt oder verschlissen', text: 'Reparieren, bevor es Qualität und Zeit kostet.', tab: 'st_tech', cta: 'Geräte' });
  if (s.contracts.length === 0) a.push({ id: 'first', tone: 'sky', icon: '📋', title: Object.values(s.customers).some((c) => c.jobsDone > 0) ? 'Nächsten Auftrag annehmen' : s.employees.length > 0 ? 'Hole deinen ersten Auftrag' : 'Starte mit Aufträgen', text: Object.values(s.customers).some((c) => c.jobsDone > 0) ? 'Dein erster Einsatz ist erledigt – nimm weitere Anfragen an.' : 'Wähle in Büro → Angebote eine Anfrage nahe deines Standorts und gib ein Angebot ab.', tab: 'offers', cta: 'Zu den Anfragen' });
  else if (s.offers.length > 0 && s.employees.some((e) => !s.contracts.some((c) => c.assignedEmployeeId === e.id)) ) a.push({ id: 'free', tone: 'sky', icon: '🆓', title: 'Freie Kapazität', text: 'Ein Mitarbeiter hat keinen Vertrag – jede ungenutzte Garantiestunde kostet Lohn.', tab: 'offers', cta: 'Anfragen ansehen' });
  if (s.founder.stressLevel > 70) a.push({ id: 'stress', tone: 'amber', icon: '😮‍💨', title: 'Dein Stress ist hoch', text: 'Eine Auszeit senkt den Stress um 15 %; ab 100 % droht der Burnout.', tab: 'dash', cta: 'Zur Übersicht' });
  if (!a.length) a.push({ id: 'go', tone: 'green', icon: '▶️', title: 'Alles im grünen Bereich', text: (() => { for (let d = s.day; d < s.day + 14; d++) { const c = s.contracts.find((x) => x.assignedEmployeeId && dueOn(s, x, d)); if (c) return `Nächster Einsatz: ${d === s.day ? 'heute' : d === s.day + 1 ? 'morgen' : fmtShort(d)} bei ${c.offer.clientName}. Beobachte Kasse, Reputation und neue Anfragen.`; } return 'Aktuell ist nichts geplant – plane Einsätze im Kalender oder nimm neue Anfragen an.'; })() });
  return a;
}
