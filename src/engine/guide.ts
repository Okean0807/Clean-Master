/** v1.6 Einsteiger-Führung: Stufen (Progressive Disclosure), Bereitschaft, Ampeln, „Was jetzt?“. Rein, ohne Mutation. */
import { chemCheck } from './stockCheck';
import type { ActiveContract, Employee } from '../types/game';
import type { GameData } from '../types/state';
import type { TabId, PageId, AdminSub, PlanSub } from '../store/useUiStore';
const LEGACY: Record<string, { tab: PageId; admin?: AdminSub }> = { store: { tab: 'st_chem' }, gear: { tab: 'st_gear' }, fleet: { tab: 'st_fleet' }, office: { tab: 'admin', admin: 'hq' }, firm: { tab: 'admin', admin: 'firm' }, market: { tab: 'admin', admin: 'market' } };
export const resolveTab = (t: string): { tab: PageId; admin?: AdminSub } => LEGACY[t] ?? { tab: (t as PageId) };

import { buildNeeds } from './simulation';
import { openItems, getNextScheduledJob } from './dispatch';
import { fmtShort } from './realCalendar';
import { clientShares, regularClientCount } from './portfolio';
import { vehBaseCar, hasVehGear } from './vehGear';
import { groupTours } from './routing';
import { assignVehicles } from './fleetOps';
import { manualCar } from './carLoad';
import { vehicleCap, autoPack, backpackCap, checkGear, holderKey, missingItems, type GearCheck, type LoadItem, type Loadout, type VisitNeeds } from './loadout';
import { nextActions, runway, type NextAction } from './insights';

export { stageOf, type Stage } from './stage';
import { stageOf, type Stage } from './stage';
export const TAB_STAGE: Record<PageId, Stage> = { dash: 1, cal: 1, events: 1, offers: 1, comms: 2, books: 2, admin: 2, clients: 2, jobs: 2, teams: 2, ausb: 2, buy_chem: 2, buy_gear: 2, buy_tech: 2, buy_car: 2, buy_market: 2, st_chem: 2, st_gear: 2, st_tech: 2, st_fleet: 2, pack: 2, crew: 2, staff: 2, train: 2, plan: 2, menu: 1 };
export const STAGE_TEXT: Record<Stage, string> = { 1: 'Basis: Auftrag annehmen, Schicht starten.', 2: 'Team, Lager und Büro sind freigeschaltet.', 3: 'Alles freigeschaltet: Logistik, Tender, Analyse.' };
export const tabVisible = (t0: TabId, stage: Stage, hasEvents = false, extra: TabId[] = []) => { const t = resolveTab(t0).tab; return TAB_STAGE[t] <= stage || (t === 'events' && hasEvents) || extra.includes(t); };
export const planSubsFor = (stage: Stage): PlanSub[] => (stage >= 3 ? ['map', 'week', 'month'] : []);

export interface StopGear { contract: ActiveContract; emp: Employee | undefined; needs: VisitNeeds | null; check: GearCheck | null; missing: LoadItem[]; body: Loadout; car: Loadout; vehicleId: string | null }
/** Gepäck-Zustand aller Stopps der nächsten Schicht (gleiche Logik wie in `runVisit`). */
export function shiftGear(s: GameData): StopGear[] {
  const order = groupTours(s).flatMap((g) => g.tour.order); const vm = assignVehicles(s, order);
  return order.map((c) => {
    const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
    if (!emp) return { contract: c, emp, needs: null, check: null, missing: [], body: [], car: [], vehicleId: null };
    const veh = vm.get(c.id) ?? null;
    const machineId = c.assignedMachineId && s.machines.find((m) => m.id === c.assignedMachineId && !m.brokenDown) ? c.assignedMachineId : null;
    const needs = buildNeeds(s, c, emp, machineId);
    let body: Loadout, car: Loadout;
    if (s.packMode === 'MANUAL') { body = s.loadouts[holderKey('emp', emp.id)] ?? []; car = manualCar(s, veh); }
    else { const pk = autoPack([needs], backpackCap(emp), veh ? vehicleCap(veh) : null, s.machines, [], vehBaseCar(s, veh?.id)); body = pk.body; car = pk.car; }
    return { contract: c, emp, needs, check: checkGear(needs, body, car), missing: missingItems(needs, body, car, s.machines), body, car, vehicleId: veh?.id ?? null };
  });
}

export interface Readiness { level: 'OK' | 'WARN' | 'KRITISCH'; issues: { text: string; sev: 'WARN' | 'KRITISCH' }[]; stops: number }
/** Bereitschaft für die nächste Schicht: Personal, Chemie, Geräte, Gepäck, Fahrzeug. */
export function readiness(s: GameData): Readiness {
  const issues: Readiness['issues'] = [];
  const gears = shiftGear(s);
  for (const g of gears) {
    const t = g.contract.offer.title;
    if (!g.emp) { issues.push({ text: `${t}: kein Mitarbeiter`, sev: 'KRITISCH' }); continue; }
    if (g.emp.exhaustion >= 95) issues.push({ text: `${g.emp.name} ist erschöpft (${t})`, sev: 'KRITISCH' });
    else if (g.emp.exhaustion >= 80) issues.push({ text: `${g.emp.name} ist sehr müde (${t})`, sev: 'WARN' });
    if (g.needs) { const cc = chemCheck(s, g.contract, g.emp); if (cc.level === 'LEER') issues.push({ text: `${t}: Chemie im Lager leer`, sev: 'KRITISCH' }); else if (cc.level === 'KNAPP') issues.push({ text: `${t}: Chemie wird knapp`, sev: 'WARN' }); }
    if (g.contract.assignedMachineId && s.machines.find((m) => m.id === g.contract.assignedMachineId)?.brokenDown) issues.push({ text: `${t}: Gerät defekt`, sev: 'WARN' });
    for (const x of g.check?.issues ?? []) issues.push({ text: `${t}: ${x}`, sev: /Schlüssel|PSA/.test(x) ? 'KRITISCH' : 'WARN' });
  }
  if (gears.length && s.fleet.some((v) => v.condition < 25)) issues.push({ text: 'Fahrzeug stark verschlissen (Pannenrisiko)', sev: 'WARN' });
  const level = issues.some((i) => i.sev === 'KRITISCH') ? 'KRITISCH' : issues.length ? 'WARN' : 'OK';
  return { level, issues, stops: gears.length };
}

export type Mood = 'FIT' | 'GLUECKLICH' | 'MUEDE' | 'UEBERLASTET' | 'FRUSTRIERT';
/** Stimmung für den Avatar aus Erschöpfung und Moral. */
export function moodOf(e: Pick<Employee, 'exhaustion' | 'morale'>): Mood {
  if (e.exhaustion >= 85) return 'UEBERLASTET';
  if (e.morale < 30) return 'FRUSTRIERT';
  if (e.exhaustion >= 60) return 'MUEDE';
  return e.morale >= 70 && e.exhaustion < 40 ? 'GLUECKLICH' : 'FIT';
}

export type Light = 'green' | 'amber' | 'red';
export interface TrafficLight { tone: Light; value: string; detail: string; tab: TabId; sub?: PlanSub; contractId?: string }
const toneOf = (l: 'OK' | 'WARN' | 'KRITISCH'): Light => (l === 'OK' ? 'green' : l === 'WARN' ? 'amber' : 'red');
/** Drei Ampeln für die Startseite: Geld, Kunden, Bereitschaft. */
export function trafficLights(s: GameData): { money: TrafficLight; clients: TrafficLight; ready: TrafficLight } {
  const rw = runway(s);
  const own = s.contracts.filter((c) => !c.subcontractedToPartner || true);
  const worst = [...own].sort((a, b) => a.satisfaction - b.satisfaction)[0];
  const trouble = s.events.some((e) => e.kind === 'COMPLAINT') || s.poaching.length > 0;
  const ct: Light = worst && worst.satisfaction < 45 ? 'red' : trouble || (worst && worst.satisfaction < 65) ? 'amber' : 'green';
  const rd = readiness(s);
  return {
    money: { tone: toneOf(rw.level), value: `${rw.days} Tage`, detail: rw.level === 'OK' ? 'Kasse reicht komfortabel' : rw.level === 'WARN' ? 'Kasse wird knapp' : 'Kasse reicht kaum noch', tab: 'books' },
    clients: { tone: ct, value: worst ? `${Math.round(worst.satisfaction)} %` : '–', detail: clientsDetail(s, worst, ct), tab: 'jobs', contractId: worst?.id },
    ready: { tone: toneOf(rd.level), value: rd.stops ? (rd.level === 'OK' ? 'bereit' : `${rd.issues.length} Hinweis(e)`) : 'frei', detail: rd.stops ? (rd.issues[0]?.text ?? 'Rucksack & Fahrzeug passen') : (() => { const n = nextVisitOf(s); return n ? (n.day === s.day ? `In diesem Zeitfenster nichts fällig – nächster Einsatz: heute später bei ${n.title}` : `Heute nichts mehr – nächster Einsatz: ${n.label} bei ${n.title}`) : 'Keine Einsätze in der nächsten Schicht'; })(), tab: 'plan', sub: 'pack' },
  };
}

/** v1.62.6: Kunden-Lampe nennt die echte Anzahl (aktive Verträge + Einzelkunden); „keine Kunden“ nur bei 0. */
function clientsDetail(s: GameData, worst: ActiveContract | undefined, ct: Light): string {
  const names = new Set(clientShares(s).map((r) => r.name)); for (const [n, c] of Object.entries(s.customers)) if (c && c.jobsDone > 0) names.add(n);
  const n = names.size; if (n === 0) return 'Noch keine Kunden';
  const base = `${n} Kunden · ${regularClientCount(s)} Stammkunden`;
  return worst && ct !== 'green' ? `${base} – Schwächster: ${worst.offer.clientName}` : `${base} – zufrieden`;
}
/** v1.50: nächster geplanter Einsatz aus dem echten Kalender (heute/morgen/Datum). */
export function nextVisitOf(s: GameData, horizon = 14, from = s.day): { day: number; label: string; title: string } | null {
  const n = getNextScheduledJob(s, from, horizon); if (!n) return null; const d = n.day;
  return { day: d, label: d === s.day ? 'heute' : d === s.day + 1 ? `morgen, ${fmtShort(d)}` : fmtShort(d), title: n.contract.offer.clientName };
  return null;
}
export interface GuideStep { id: 'order' | 'staff' | 'ready' | 'start'; label: string; done: boolean }
export interface GuideNext { steps: GuideStep[]; current: GuideStep['id']; title: string; text: string; cta: string; tab?: TabId; sub?: PlanSub; start?: boolean; urgent?: NextAction }
/** „Was jetzt?“: führt durch den Schichtzyklus Auftrag → Mitarbeiter → Bereitschaft → Start. Dringendes hat Vorrang. */
export function guideNext(s: GameData): GuideNext {
  const hasC = s.contracts.length > 0;
  const open = openItems(s); // v1.50: gleiche Quelle wie der Kalender („Offen / Einplanen“)
  const unassigned = open.filter((o) => o.reasons.includes('Niemand zugewiesen'));
  const staffed = hasC && unassigned.length === 0;
  const rd = readiness(s);
  const nextVisit = nextVisitOf(s); // v1.62.5: eine Quelle (getNextScheduledJob, nur kommende Slots)
  const ready = hasC && rd.level !== 'KRITISCH';
  const steps: GuideStep[] = [
    { id: 'order', label: 'Auftrag wählen', done: hasC },
    { id: 'staff', label: 'Mitarbeiter zuweisen', done: staffed },
    { id: 'ready', label: 'Bereitschaft prüfen', done: ready && staffed },
    { id: 'start', label: 'Schicht starten', done: false },
  ];
  const urgent = nextActions(s).find((a) => a.tone === 'red' && a.id !== 'first' && a.id !== 'noemp');
  const served = Object.values(s.customers).some((c) => c.jobsDone > 0); // v1.48: erster Auftrag erledigt (Einzelauftrag endet ohne Vertrag)
  if (!hasC && served) {
    const done = steps.map((x) => ({ ...x, done: x.id !== 'start' }));
    return { steps: done, current: 'order', urgent, title: 'Erster Auftrag erledigt – hol dir den nächsten', text: 'Dein erster Einsatz ist abgerechnet. Nimm jetzt weitere Anfragen an, damit die Kasse wächst und dein Team ausgelastet bleibt.', cta: 'Zu den Anfragen', tab: 'offers' };
  }
  const cur = steps.find((x) => !x.done)!.id;
  const base = { steps, current: cur, urgent };
  if (cur === 'order') return { ...base, title: 'Wähle deinen ersten Auftrag', text: 'Öffne Büro → Angebote, nimm eine Anfrage in deiner Nähe und gib ein Angebot ab. Danach planst du Mitarbeiter und Termine im Kalender.', cta: 'Zu den Anfragen', tab: 'offers' };
  if (cur === 'staff') return { ...base, title: 'Weise einen Mitarbeiter zu', text: `${unassigned[0]?.contract.offer.clientName ?? 'Ein Vertrag'} hat noch niemanden. Plane im Kalender („Offen / Einplanen“) – oder stelle jemanden ein.`, cta: 'Zum Kalender', tab: 'cal' };
  if (cur === 'ready') return { ...base, title: 'Prüfe die Bereitschaft', text: rd.issues[0]?.text ? `${rd.issues[0].text} – kläre das vor dem Start.` : 'Prüfe Rucksack, Chemie und Fahrzeug für die nächste Schicht.', cta: 'Bereitschaft öffnen', tab: 'plan', sub: 'pack' };
  return { ...base, title: rd.stops ? 'Starte die Schicht' : nextVisit?.day === s.day ? 'Heute später steht ein Einsatz an' : 'Heute ist nichts geplant', text: rd.stops ? `${rd.stops} Einsatz/Einsätze stehen an, alles ist bereit.` : nextVisit ? `${nextVisit.day === s.day ? 'In diesem Zeitfenster ist nichts fällig' : 'Heute ist nichts fällig'}. Nächster Einsatz: ${nextVisit.day === s.day ? 'heute später' : nextVisit.label} (${nextVisit.title}).` : 'Aktuell ist nichts geplant – plane Einsätze im Kalender oder nimm neue Anfragen an.', cta: rd.stops ? '▶ Schicht starten' : '▶ Nächster Tag', start: true };
}
