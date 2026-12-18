/**
 * Ereignis-System: Kundenbeschwerden, Behördenkontrollen und Personal-Dialoge als eigene Entitäten
 * (`GameData.events`). Jedes Ereignis bietet Handlungsoptionen mit Folgen für Kasse, Ruf und Teamklima.
 * Unbeantwortete Ereignisse laufen ab und lösen die schlechteste Standard-Reaktion aus.
 * Alles rein: `resolveEvent` und `expireEvents` arbeiten auf einer Kopie.
 */
import { districtBad } from './livingMarket';
import { nudgeRep, nudgeSeg } from './reputation2';
import { addTaxRevenue } from './tax';
import { gainXp } from './skills';
import { HYGIENE_FINE, protocolOf, sensitivity } from './protocol';
import type { ActiveContract, DailyLogEntry } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { MINIJOB_LIMIT } from './tenderEngine';
import { resolveBossEvent, modeMods } from './hardcore';
import { book } from './ledger';
import { chance, clamp, pick, uid, type Rng } from './rng';
import { resolveLife } from './clientLife';
import { challengeNote } from './challenges';
import { noteChronicle } from './retro';
import { resolvePeerEvent, PEER_KINDS } from './peers';
import { spendArea, areaCheck } from './spend';
import { resolveCareerAsk } from './careerAsk';
import { resolveCrisis, CRISIS_BOT } from './crises';
import { resolveIncident, INCIDENT_BOT } from './incidents';

export type EventKind = 'COMPLAINT' | 'INSPECTION' | 'DIALOGUE' | 'EPISODE' | 'BOSS' | 'LIFE' | 'INCIDENT' | 'CAREER' | 'CRISIS';
export type EpisodeId = 'CLIENT_WISH' | 'CHEM_DOUBT' | 'TEMPO';
export type Authority = 'ZOLL_SCHWARZARBEIT' | 'ORDNUNGSAMT' | 'GESUNDHEITSAMT_RKI';
export type DialogueTrigger = 'EKEL_ANGST' | 'UEBERLASTUNG' | 'TEAM_KONFLIKT' | 'FAMILIE_NOTFALL';

export interface EventOption { id: string; label: string; hint: string }
export interface PendingEvent {
  id: string;
  kind: EventKind;
  title: string;
  text: string;
  createdDay: number;
  expiresDay: number;
  options: EventOption[];
  contractId?: string;
  employeeId?: string;
  clientName?: string;
  authority?: Authority;
  trigger?: DialogueTrigger;
  /** v1.10: Episode während der Schicht (Kundenwunsch, Chemie-Zweifel, Tempo vs. Sorgfalt). */
  episode?: EpisodeId;
  /** v1.14: Objektleiter-Ereignis. */
  bossEvent?: 'TRANSFER' | 'AUDIT' | 'TRAINING' | 'NORM' | 'BRANCH' | 'BOARD' | 'POACH' | 'PEER_HELP' | 'PEER_ENVY';
  /** v1.26: Vertragsleben (Erweiterung, Preisverhandlung, Mahnung, Eilauftrag) */ lifeKind?: import('./clientLife').LifeKind; hours?: number; peerId?: string;
  /** v1.39: Zwischenfall (Krankmeldung, Schlüssel, Panne, Stau, Notdienst, Material) */ incident?: import('./incidents').IncidentKind; accKind?: string; accDays?: number; atMin?: number; subjectId?: string; offer?: import('../types/game').JobOffer;
  /** v1.53: operative Krise */ crisis?: import('./crises').CrisisKind;
  /** v1.52: Karriere-Anfrage (Lohn, Teilzeit, Entlastung) */ careerAsk?: 'RAISE' | 'PROMOTE' | 'RELIEF';
  severity?: 'LEICHT' | 'WIEDERHOLT' | 'KRITISCH';
  /** Behörde: erwartetes Bußgeld bei Verstoß; Beschwerde: Wert der Nachbesserung. */
  amount?: number;
  violations?: string[];
  /** Behörde: NOTICE = Vorwarnung (Zustand jetzt prüfen/beheben), ACTIVE = Prüfer sind da. */
  phase?: 'NOTICE' | 'ACTIVE';
  followUp?: boolean;
  inspectionId?: string;
  risk?: 'NIEDRIG' | 'MITTEL' | 'HOCH';
}
export interface ScheduledInspection { id: string; authority: Authority; dueDay: number; prepared: boolean; followUp: boolean }
export interface EventHistoryEntry { day: number; title: string; choice: string; effect: string }

export const AUTHORITY_LABEL: Record<Authority, string> = { ZOLL_SCHWARZARBEIT: 'Zoll (Schwarzarbeit)', ORDNUNGSAMT: 'Ordnungsamt', GESUNDHEITSAMT_RKI: 'Gesundheitsamt / RKI' };
export const MAX_PENDING_EVENTS = 5;

type Logger = (type: DailyLogEntry['type'], text: string) => void;
const eurS = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

// ---------- Behörden: Verstöße aus dem echten Spielzustand ----------
export function inspectionViolations(s: GameData, a: Authority): { violations: string[]; fine: number } {
  const v: string[] = [];
  let fine = 0;
  if (a === 'ZOLL_SCHWARZARBEIT') {
    for (const e of s.employees) {
      if (e.employmentType === 'MINIJOB' && e.monthlyEarningsGross + (e.monthlyBonus ?? 0) > MINIJOB_LIMIT) { v.push(`${e.name}: Minijob-Grenze überschritten (${eurS(e.monthlyEarningsGross + (e.monthlyBonus ?? 0))})`); fine += 900; }
      if (e.exhaustion >= 90) { v.push(`${e.name}: Arbeitszeitverstoß (dauerhaft erschöpft)`); fine += 400; }
    }
  } else if (a === 'ORDNUNGSAMT') {
    for (const c of s.contracts) {
      const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
      if (m && m.noiseDb > 78 && c.offer.requiredShift !== 'TAG') { v.push(`Lärm: ${m.name} (${m.noiseDb} dB) in ${c.offer.requiredShift === 'FRUEH' ? 'Früh' : 'Spät'}schicht bei ${c.offer.clientName}`); fine += 350; }
    }
    if (s.machines.some((m) => m.requiresTransporter) && !s.fleet.some((f) => f.vehicleClass === 'TRANSPORTER_RAMPE')) { v.push('Geräte ohne Transporter mit Rampe transportiert (Ladungssicherung)'); fine += 250; }
  } else {
    for (const c of s.contracts) {
      if (c.offer.requiresRki && !c.subcontractedToPartner && !CHEMICAL_BY_ID[c.selectedBrand]?.disinfectionRki) { v.push(`${c.offer.clientName}: kein RKI-gelistetes Desinfektionsmittel`); fine += 800; }
    }
    for (const c of s.contracts) {
      if (protocolOf(c.offer) === 'SCHNELL' && sensitivity(c.offer) >= 1 && (c.hygieneMiss ?? 0) > 0) { v.push(`${c.offer.clientName}: verkürztes Hygieneprotokoll (Tuch-/Zonenwechsel)`); fine += HYGIENE_FINE; }
    }
    const liters = s.chemicals.reduce((a, x) => a + x.litersRemaining, 0);
    if (liters > 120 && !s.hq?.installedUpgrades.includes('GEFAHRSTOFF_DOSIER')) { v.push(`Gefahrstofflager (${Math.round(liters)} L) ohne Dosier-/Lagersystem`); fine += 450; }
  }
  return { violations: v, fine: Math.round(fine * modeMods(s).fine) }; // v1.14: Hardcore-Bußgeld-Faktor
}

// ---------- Erzeugung ----------
const hasPending = (s: GameData, f: (e: PendingEvent) => boolean) => (s.events ?? []).some(f);

export function createComplaint(s: GameData, c: ActiveContract, quality: number, r: Rng, log: Logger, cause?: string): void {
  if ((s.events ?? []).length >= MAX_PENDING_EVENTS || hasPending(s, (e) => e.kind === 'COMPLAINT' && e.contractId === c.id)) return;
  districtBad(s, c.offer.districtId); // v1.45: Beschwerde senkt den Stadtteil-Ruf
  const rec = s.customers[c.offer.clientName];
  const severity = quality < 30 ? 'KRITISCH' : rec && rec.jobsDone >= 3 && rec.avgQuality < 65 ? 'WIEDERHOLT' : 'LEICHT';
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
  const redo = Math.round(c.estimatedHoursPerVisit * c.agreedHourlyRateNet * 0.5 * modeMods(s).complaint);
  challengeNote(s, 'COMPLAINT'); // v1.26
  const reason = cause ?? (quality < 30 ? 'grobe Mängel und sichtbare Schäden' : 'unsaubere Arbeit und Beanstandungen');
  s.events.push({
    id: uid('ev', r), kind: 'COMPLAINT', title: `Beschwerde: ${c.offer.clientName}`, severity, contractId: c.id, employeeId: emp?.id, clientName: c.offer.clientName, amount: redo,
    text: `${c.offer.clientName} beschwert sich über „${c.offer.title}“ – ${reason} (Qualität ${quality} %).${severity === 'WIEDERHOLT' ? ' Es ist nicht die erste Beschwerde.' : ''}`,
    createdDay: s.day, expiresDay: s.day + 5,
    options: [
      { id: 'REDO', label: 'Entschuldigen & kostenlos nachreinigen', hint: `ca. −${eurS(redo)} Kasse, Zufriedenheit & Treue steigen deutlich` },
      { id: 'DISCOUNT', label: '20 % Preisnachlass anbieten', hint: 'Letzte Rechnung −20 %, Zufriedenheit leicht +' },
      { id: 'REJECT', label: 'Beschwerde zurückweisen', hint: 'Kostenlos, aber riskant: Ruf & Treue können stark fallen' },
      { id: 'BLAME', label: 'Mitarbeiter abmahnen', hint: 'Kunde beruhigt sich etwas, Moral & Teamklima sinken' },
    ],
  });
  log('WARNING', `📣 Beschwerde von ${c.offer.clientName} – Entscheidung nötig (Ereignisse-Tab).`);
}

export const inspectionRisk = (fine: number): 'NIEDRIG' | 'MITTEL' | 'HOCH' => (fine <= 0 ? 'NIEDRIG' : fine < 1000 ? 'MITTEL' : 'HOCH');
export const PREPARE_COST = 150;
const INTRO: Record<Authority, string> = { ZOLL_SCHWARZARBEIT: 'prüft Lohnunterlagen und Beschäftigungsverhältnisse', ORDNUNGSAMT: 'kontrolliert Lärm, Gewerbeauflagen und Transport', GESUNDHEITSAMT_RKI: 'prüft Desinfektionsmittel und Gefahrstofflagerung' };

/** Wöchentlicher Wurf: kündigt eine Kontrolle an (Vorwarnung 3 Tage). Der Zustand zum Prüftermin entscheidet über das Bußgeld. */
export function maybeInspection(s: GameData, r: Rng, log: Logger): void {
  if (s.day < 14 || (s.events ?? []).length >= MAX_PENDING_EVENTS || hasPending(s, (e) => e.kind === 'INSPECTION' && e.phase === 'NOTICE') || (s.inspections ?? []).some((x) => !x.followUp)) return;
  if (!chance(r, 0.12)) return;
  const a = pick(r, ['ZOLL_SCHWARZARBEIT', 'ORDNUNGSAMT', 'GESUNDHEITSAMT_RKI'] as const);
  const insp: ScheduledInspection = { id: uid('insp', r), authority: a, dueDay: s.day + 3, prepared: false, followUp: false };
  s.inspections.push(insp);
  const { violations, fine } = inspectionViolations(s, a);
  const risk = inspectionRisk(fine);
  s.events.push({
    id: uid('ev', r), kind: 'INSPECTION', phase: 'NOTICE', title: `Ankündigung: ${AUTHORITY_LABEL[a]}`, authority: a, amount: fine, violations, risk, inspectionId: insp.id,
    text: `${AUTHORITY_LABEL[a]} ${INTRO[a]} und kommt in 3 Tagen (Tag ${insp.dueDay + 1}). Risiko nach aktuellem Stand: ${risk}. Behebe Mängel bis dahin – geprüft wird der Zustand am Prüftermin.`,
    createdDay: s.day, expiresDay: s.day + 2,
    options: [
      { id: 'PREPARE', label: `Unterlagen ordnen & vorbereiten (${PREPARE_COST} €)`, hint: 'Bußgeld bei Verstößen −40 %' },
      { id: 'WAIT', label: 'Abwarten', hint: 'Kostenlos – Zeit, Mängel selbst zu beheben' },
    ],
  });
  log('WARNING', `🏛 ${AUTHORITY_LABEL[a]} kündigt Kontrolle für Tag ${insp.dueDay + 1} an (Risiko ${risk}).`);
}

/** Löst fällige Prüftermine aus (Erst- und Nachkontrollen) – unabhängig vom Ereignis-Limit. */
export function runDueInspections(s: GameData, r: Rng, log: Logger): void {
  const due = (s.inspections ?? []).filter((x) => x.dueDay <= s.day);
  if (!due.length) return;
  s.inspections = s.inspections.filter((x) => x.dueDay > s.day);
  for (const x of due) {
    const { violations, fine } = inspectionViolations(s, x.authority);
    const amount = Math.round(fine * (x.prepared ? 0.6 : 1) * (x.followUp ? 1.5 : 1));
    s.events.push({
      id: uid('ev', r), kind: 'INSPECTION', phase: 'ACTIVE', followUp: x.followUp, title: `${x.followUp ? 'Nachkontrolle' : 'Kontrolle'}: ${AUTHORITY_LABEL[x.authority]}`, authority: x.authority, amount, violations, risk: inspectionRisk(amount),
      text: `${x.followUp ? 'Die Behörde prüft, ob die Auflagen erfüllt sind – bei erneuten Verstößen drohen höhere Bußgelder (×1,5).' : `${AUTHORITY_LABEL[x.authority]} ${INTRO[x.authority]}.`}${x.prepared ? ' Du hast dich vorbereitet (Bußgeld −40 %).' : ''} Die Prüfer stehen vor der Tür.`,
      createdDay: s.day, expiresDay: s.day + 1,
      options: [
        { id: 'COOPERATE', label: 'Offen kooperieren, Unterlagen vorlegen', hint: 'Verstöße kosten das volle Bußgeld; ohne Verstoß +Ruf' },
        { id: 'LAWYER', label: 'Steuerberater/Anwalt hinzuziehen (250 €)', hint: 'Bußgeld halbiert, Ruf bleibt stabil' },
        { id: 'STALL', label: 'Zeit schinden / ausweichen', hint: 'Verstöße: doppeltes Bußgeld & Rufschaden; ohne Verstoß nur Misstrauen' },
      ],
    });
    if (violations.length) nudgeRep(s, 'BIZ', -Math.min(2, 0.7 * violations.length)); // v1.35: Behörden-Verstöße kosten Gewerbe-Zuverlässigkeit
    log('DANGER', `🏛 ${x.followUp ? 'Nachkontrolle' : 'Kontrolle'} durch ${AUTHORITY_LABEL[x.authority]} – Entscheidung nötig!`);
  }
}

const DIALOGUE_TEXT: Record<DialogueTrigger, (n: string, ctx: string) => string> = {
  EKEL_ANGST: (n, ctx) => `${n}: „Chef, die Sanitär-Bereiche bei ${ctx} machen mich fertig – mir wird jedes Mal schlecht.“`,
  UEBERLASTUNG: (n) => `${n}: „Ich schaffe die vielen Schichten nicht mehr. Ich bin am Limit.“`,
  TEAM_KONFLIKT: (n) => `${n}: „So wie die Aufgaben verteilt werden, ist das unfair – im Team knirscht es gewaltig.“`,
  FAMILIE_NOTFALL: (n) => `${n}: „Mein Kind ist krank und die Betreuung fällt aus. Kann ich morgen früher los?“`,
};
const DIALOGUE_OPTIONS: Record<DialogueTrigger, EventOption[]> = {
  EKEL_ANGST: [
    { id: 'TRAIN', label: 'Hygiene-Schulung bezahlen (120 €)', hint: 'Moral & Treue +, Kasse −120 €' },
    { id: 'SWAP', label: 'Einsatz mit Kollegen tauschen', hint: 'Moral +, Teamklima leicht −' },
    { id: 'PUSH', label: '„Stell dich nicht an.“', hint: 'Kostenlos, aber Moral, Treue & Klima sinken' },
  ],
  UEBERLASTUNG: [
    { id: 'REST', label: 'Freien Tag gewähren', hint: 'Erschöpfung stark −, Moral +' },
    { id: 'BONUS', label: 'Prämie zahlen (100 €)', hint: 'Moral +10, Erschöpfung leicht −' },
    { id: 'PUSH', label: 'Durchhalten verlangen', hint: 'Moral & Treue sinken, Klima −' },
  ],
  TEAM_KONFLIKT: [
    { id: 'MEDIATE', label: 'Teamgespräch führen', hint: 'Klima +10, dein Stress +2' },
    { id: 'TEAMEVENT', label: 'Teamessen spendieren (150 €)', hint: 'Klima +14, Moral aller +4' },
    { id: 'IGNORE', label: 'Ignorieren', hint: 'Klima −8' },
  ],
  FAMILIE_NOTFALL: [
    { id: 'GRANT', label: 'Freigeben mit Lohnfortzahlung (80 €)', hint: 'Treue +10, Moral +5' },
    { id: 'FLEX', label: 'Flexible Schichten anbieten', hint: 'Treue +5, Erschöpfung +10' },
    { id: 'REFUSE', label: 'Ablehnen', hint: 'Treue −15, Moral −10, Klima −5' },
  ],
};

export function maybeDialogue(s: GameData, r: Rng, log: Logger): void {
  if (s.day < 7 || (s.events ?? []).length >= MAX_PENDING_EVENTS || !chance(r, 0.1)) return;
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER' && !hasPending(s, (x) => x.kind === 'DIALOGUE' && x.employeeId === e.id));
  if (!crew.length) return;
  const emp = pick(r, crew);
  const options: DialogueTrigger[] = [];
  const sanitary = s.contracts.find((c) => c.assignedEmployeeId === emp.id && ['PRAXIS_RKI', 'NOTDIENST_BIO', 'WOHNUNGSEND'].includes(c.offer.serviceType));
  if (sanitary && (emp.traits.includes('GERUCHSEMPFINDLICH') || emp.traits.includes('NOERGELER'))) options.push('EKEL_ANGST');
  if (emp.exhaustion > 65) options.push('UEBERLASTUNG');
  if (crew.length >= 2 && s.teamClimate < 55) options.push('TEAM_KONFLIKT');
  if (emp.childrenCount > 0) options.push('FAMILIE_NOTFALL');
  if (!options.length) return;
  const trigger = pick(r, options);
  s.events.push({ id: uid('ev', r), kind: 'DIALOGUE', title: `Gespräch mit ${emp.name}`, trigger, employeeId: emp.id, text: DIALOGUE_TEXT[trigger](emp.name, sanitary?.offer.clientName ?? 'Kunde'), createdDay: s.day, expiresDay: s.day + 4, options: DIALOGUE_OPTIONS[trigger] });
  log('INFO', `💬 ${emp.name} möchte mit dir sprechen.`);
}


// ---------- v1.10: Episoden während der Schicht ----------
export const EPISODE_CHANCE = 0.07;
export const EPISODE_COOLDOWN = 3; // Tage zwischen zwei Episoden
/** Kurze Situationen am Einsatzort mit Entscheidung. Nur eine offene Episode gleichzeitig; Eigenschaften und Zertifikate verändern, was passiert. */
export function maybeEpisode(s: GameData, r: Rng, c: ActiveContract, empId: string, log: Logger): void {
  if (s.day < 1 || s.day - (s.lastEpisodeDay ?? -99) < EPISODE_COOLDOWN || (s.events ?? []).length >= MAX_PENDING_EVENTS || hasPending(s, (e) => e.kind === 'EPISODE') || !chance(r, EPISODE_CHANCE)) return;
  const emp = s.employees.find((e) => e.id === empId); if (!emp) return;
  const name = emp.name.split(' ')[0]; const client = c.offer.clientName;
  const kinds: EpisodeId[] = ['CLIENT_WISH', 'TEMPO'];
  if (!emp.certificates.includes('CHEMIE') || emp.traits.includes('TECHNIK_MUFFEL')) kinds.push('CHEM_DOUBT');
  const episode = pick(r, kinds); s.lastEpisodeDay = s.day;
  const base = { id: uid('ev', r), kind: 'EPISODE' as const, episode, createdDay: s.day, expiresDay: s.day + 2, contractId: c.id, employeeId: emp.id, clientName: client };
  if (episode === 'CLIENT_WISH') s.events.push({ ...base, title: `${client}: „Geht noch schnell…?“`, text: `Vor Ort bittet jemand bei ${client}: „Könnten Sie noch kurz die Fenster im Flur mitmachen?“ ${name} schaut dich fragend an.`, options: [{ id: 'PAID', label: 'Gern – gegen Aufpreis', hint: '+45 €, Kunde zufrieden' }, { id: 'FREE', label: 'Machen wir kostenlos', hint: 'Kunde begeistert, Team etwas müder' }, { id: 'NO', label: 'Freundlich ablehnen', hint: 'keine Folgen, kleine Enttäuschung' }] });
  else if (episode === 'CHEM_DOUBT') s.events.push({ ...base, title: `${name} ist unsicher bei der Chemie`, text: `${name} fragt: „Reicht der Reiniger hier – oder soll ich lieber was Milderes nehmen? Ich will nichts kaputt machen.“`, options: [{ id: 'SAFE', label: 'Lieber das Milde nehmen', hint: '−5 €, sicher, Team gestärkt' }, { id: 'HELP', label: 'Ich komme kurz vorbei', hint: 'Moral +4, kostet dich Nerven' }, { id: 'FAST', label: 'Nimm, was da ist', hint: 'schnell – aber Schaden möglich' }] });
  else s.events.push({ ...base, title: `${client}: Zeitplan wird knapp`, text: `Es läuft zäh bei ${client}. ${name}: „Ich kann Gas geben – oder ich mache es gründlich und werde später fertig.“`, options: [{ id: 'CAREFUL', label: 'Gründlich bleiben', hint: 'Qualität ↑, Kunde freut sich' }, { id: 'RUSH', label: 'Tempo machen', hint: '+30 € Pünktlichkeit, Risiko für Patzer' }] });
  log('INFO', `💬 Unterwegs bei ${client}: ${name} braucht eine Entscheidung.`);
}

// ---------- Auflösung ----------
function addHistory(s: GameData, e: PendingEvent, choice: string, effect: string) {
  s.eventHistory = [{ day: s.day, title: e.title, choice, effect }, ...(s.eventHistory ?? [])].slice(0, 30);
}

export function resolveEvent(data: GameData, eventId: string, optionId: string, r: Rng, expired = false): { state: GameData; ok: boolean; message: string } {
  const ev = (data.events ?? []).find((e) => e.id === eventId);
  if (!ev) return { state: data, ok: false, message: 'Ereignis nicht mehr vorhanden.' };
  const s = JSON.parse(JSON.stringify(data)) as GameData;
  s.events = s.events.filter((e) => e.id !== eventId);
  const emp = s.employees.find((e) => e.id === ev.employeeId);
  const c = s.contracts.find((x) => x.id === ev.contractId);
  const parts: string[] = [];
  const kcat = ev.kind === 'COMPLAINT' ? 'KULANZ' : 'EVENTS'; const cash = (d: number) => { if (d < 0) spendArea(s, -d, kcat, ev.title); else { s.cash += d; book(s, kcat, d, ev.title); } parts.push(`${d >= 0 ? '+' : '−'}${eurS(Math.abs(d))}`); };
  const rep = (d: number) => { s.reputation = clamp(s.reputation + d, 0, 100); if (c) nudgeSeg(s, c.offer.segment, d * 0.6); parts.push(`Ruf ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const climate = (d: number) => { s.teamClimate = clamp(s.teamClimate + d, 0, 100); parts.push(`Klima ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const morale = (d: number, who = emp) => { if (who) who.morale = clamp(who.morale + d, 0, 100); parts.push(`Moral ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const loyalty = (d: number) => { if (emp) emp.loyalty = clamp(emp.loyalty + d, 0, 100); parts.push(`Treue ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const sat = (d: number) => { if (c) { c.satisfaction = clamp(c.satisfaction + d, 0, 100); c.clientLoyalty = clamp(c.clientLoyalty + d / 2, 0, 100); } parts.push(`Kundenzufriedenheit ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const choice = ev.options.find((o) => o.id === optionId)?.label ?? 'Keine Reaktion';

  if (ev.kind === 'COMPLAINT') {
    const redo = ev.amount ?? 0;
    if (expired || optionId === 'IGNORE') { rep(-1.5); sat(-8); }
    else if (optionId === 'REDO') { cash(-redo); sat(14); }
    else if (optionId === 'DISCOUNT') {
      const inv = [...s.invoices].reverse().find((i) => i.clientName === ev.clientName);
      if (inv) { const cut = Math.round(inv.amountNet * 0.2 * 100) / 100; inv.amountNet -= cut; inv.vatAmount = Math.round(inv.vatAmount * 0.8 * 100) / 100; parts.push(`Rechnung −${eurS(cut)}`); }
      sat(8);
    } else if (optionId === 'REJECT') {
      const lucky = chance(r, ev.severity === 'LEICHT' ? 0.55 : ev.severity === 'WIEDERHOLT' ? 0.3 : 0.12);
      if (lucky) { sat(-2); parts.push('Kunde lenkt ein'); } else { rep(-2); sat(-12); }
    } else if (optionId === 'BLAME') {
      sat(6); if (emp) { emp.warningsCount += 1; morale(-10); loyalty(-4); } climate(-5);
    }
  } else if (ev.kind === 'INSPECTION' && ev.phase === 'NOTICE') {
    const insp = s.inspections.find((x) => x.id === ev.inspectionId);
    if (!expired && optionId === 'PREPARE' && insp) { cash(-PREPARE_COST); insp.prepared = true; parts.push('Kontrolle vorbereitet'); }
  } else if (ev.kind === 'INSPECTION') {
    const fine = ev.amount ?? 0;
    const clean = (ev.violations ?? []).length === 0;
    if (expired) optionId = 'STALL';
    if (optionId === 'COOPERATE') { if (clean) { rep(0.8); parts.push('keine Beanstandung'); } else { cash(-fine); rep(-0.5); } }
    else if (optionId === 'LAWYER') { cash(-250); if (!clean) cash(Math.round(-fine / 2)); }
    else { if (clean) { rep(-0.5); parts.push('Misstrauen der Behörde'); } else { cash(-fine * 2); rep(-3); } }
    if (!clean && !ev.followUp) { s.inspections.push({ id: uid('insp', r), authority: ev.authority!, dueDay: s.day + 14, prepared: false, followUp: true }); parts.push('Nachkontrolle in 14 Tagen'); }
    if (!clean && ev.followUp) { rep(-2); parts.push('wiederholter Verstoß'); }
    if (clean && ev.followUp) { rep(1); parts.push('Auflagen erfüllt'); }
    if (!clean && ev.authority === 'ZOLL_SCHWARZARBEIT') s.founder.stressLevel = clamp(s.founder.stressLevel + 6, 0, 100);
  } else if (ev.kind === 'INCIDENT') {
    resolveIncident(s, ev, optionId, expired, { cash, rep, sat, morale, parts }, r); // v1.39
  } else if (ev.kind === 'CRISIS') {
    resolveCrisis(s, ev, optionId, expired, { cash, rep, sat, morale, parts }); // v1.53
  } else if (ev.kind === 'CAREER') {
    resolveCareerAsk(s, ev, optionId, expired, { cash, parts }); // v1.52
  } else if (ev.kind === 'LIFE') {
    resolveLife(s, ev, c, optionId, expired, { cash, rep, parts }); // v1.26
  } else if (ev.kind === 'BOSS' && PEER_KINDS.includes(ev.bossEvent as string)) {
    resolvePeerEvent(s, ev, optionId, expired, { cash, parts }); // v1.26: Nachbar-Leiter
  } else if (ev.kind === 'BOSS') {
    resolveBossEvent(s, ev.bossEvent ?? 'NORM', optionId, emp, r, parts, cash, expired);
  } else if (ev.kind === 'EPISODE') {
    if (emp && !expired) { const good = ev.episode === 'CLIENT_WISH' ? optionId !== 'NO' : ev.episode === 'CHEM_DOUBT' ? optionId !== 'FAST' : optionId === 'CAREFUL'; if (good) gainXp(s, emp, ev.episode === 'CHEM_DOUBT' ? 'DEEP' : ev.episode === 'CLIENT_WISH' ? 'COMM' : 'HYGIENE', 10); } // v1.20: gelöste Episoden = Erfahrung
    const earn = (d: number) => { s.cash += d; s.monthRevenue += d; addTaxRevenue(s, d); book(s, 'REV_ZUSATZ', d, ev.title); parts.push(`+${eurS(d)}`); };
    const tired = (d: number) => { if (emp) emp.exhaustion = clamp(emp.exhaustion + d, 0, 100); parts.push(`${d >= 0 ? 'müder' : 'erholter'} (${d >= 0 ? '+' : '−'}${Math.abs(d)})`); };
    const opt = expired ? (ev.episode === 'CLIENT_WISH' ? 'NO' : ev.episode === 'CHEM_DOUBT' ? 'FAST' : 'RUSH') : optionId;
    if (ev.episode === 'CLIENT_WISH') { if (opt === 'PAID') { earn(45); sat(3); } else if (opt === 'FREE') { sat(10); rep(0.3); tired(6); } else { sat(-1); } }
    else if (ev.episode === 'CHEM_DOUBT') {
      if (opt === 'SAFE') { cash(-5); morale(3); }
      else if (opt === 'HELP') { morale(4); loyalty(2); s.founder.stressLevel = clamp(s.founder.stressLevel + 1, 0, 100); }
      else { const bad = chance(r, emp?.certificates.includes('CHEMIE') ? 0.2 : 0.45); if (bad) { cash(-150); rep(-0.6); sat(-8); parts.push('Oberfläche beschädigt'); } else { parts.push('ist gutgegangen'); } }
    } else {
      if (opt === 'CAREFUL') { rep(0.3); sat(4); tired(3); }
      else { earn(30); const slip = chance(r, 0.35 + (emp && emp.exhaustion > 70 ? 0.15 : 0)); if (slip) { rep(-0.4); sat(-6); tired(8); parts.push('kleiner Patzer'); } }
    }
  } else {
    const t = ev.trigger!;
    const rest = () => { if (emp) emp.exhaustion = clamp(emp.exhaustion - 40, 0, 100); parts.push('Erschöpfung −40'); };
    if (expired) { morale(-8); loyalty(-6); }
    else if (t === 'EKEL_ANGST') {
      if (optionId === 'TRAIN') { cash(-120); morale(8); loyalty(5); } else if (optionId === 'SWAP') { morale(4); climate(-2); } else { morale(-10); loyalty(-8); climate(-4); }
    } else if (t === 'UEBERLASTUNG') {
      if (optionId === 'REST') { rest(); morale(6); } else if (optionId === 'BONUS') { cash(-100); morale(10); if (emp) emp.exhaustion = clamp(emp.exhaustion - 10, 0, 100); } else { morale(-12); loyalty(-8); climate(-3); }
    } else if (t === 'TEAM_KONFLIKT') {
      if (optionId === 'MEDIATE') { climate(10); s.founder.stressLevel = clamp(s.founder.stressLevel + 2, 0, 100); }
      else if (optionId === 'TEAMEVENT') { cash(-150); climate(14); for (const e of s.employees) e.morale = clamp(e.morale + 4, 0, 100); parts.push('Moral aller +4'); }
      else climate(-8);
    } else {
      if (optionId === 'GRANT') { cash(-80); loyalty(10); morale(5); } else if (optionId === 'FLEX') { loyalty(5); if (emp) emp.exhaustion = clamp(emp.exhaustion + 10, 0, 100); } else { loyalty(-15); morale(-10); climate(-5); }
    }
  }
  const effect = parts.join(', ') || 'keine Folgen';
  if (!(ev.kind === 'INSPECTION' && ev.phase === 'NOTICE')) { const bad = parts.some((p) => /^−|Ruf −|Zufriedenheit −|Moral −/.test(p)); const good = !bad && parts.some((p) => /^\+|Ruf \+|Zufriedenheit \+|Moral \+/.test(p)); noteChronicle(s, expired ? 'BAD' : bad ? 'RISK' : good ? 'GOOD' : 'NEUTRAL', `${ev.title}: ${expired ? 'nicht reagiert' : choice}`, 0); }
  addHistory(s, ev, expired ? 'Keine Reaktion (abgelaufen)' : choice, effect);
  s.log = [{ day: s.day, type: (expired ? 'DANGER' : 'INFO') as DailyLogEntry['type'], text: `${ev.title}: ${expired ? 'nicht rechtzeitig reagiert' : choice} → ${effect}.` }, ...s.log].slice(0, 120);
  return { state: s, ok: true, message: effect };
}

/** Abgelaufene Ereignisse lösen die Standard-Reaktion aus (in-place auf dem Zustand der Simulation). */
export function expireEvents(s: GameData, r: Rng): void {
  for (const e of [...(s.events ?? [])]) {
    if (s.day >= e.expiresDay) Object.assign(s, resolveEvent(s, e.id, 'IGNORE', r, true).state);
  }
}

/** Bot-/Auto-Strategie: wählt für jede Ereignisart eine vernünftige Option. */
export function autoPolicy(e: PendingEvent): string {
  if (e.kind === 'COMPLAINT') return e.severity === 'LEICHT' ? 'DISCOUNT' : 'REDO';
  if (e.kind === 'EPISODE') return e.options[0].id;
  if (e.kind === 'CRISIS') return e.crisis ? CRISIS_BOT[e.crisis] : e.options[0].id; // v1.53
  if (e.kind === 'CAREER') return 'HAGGLE'; // v1.52: Bot verhandelt (Einmalprämie statt dauerhafter Kosten)
  if (e.kind === 'INCIDENT') return (e.incident && INCIDENT_BOT[e.incident]) || e.options[0].id; // v1.39/v1.40
  if (e.kind === 'LIFE') return e.lifeKind === 'URGENT' ? 'DECLINE' : e.lifeKind === 'GRUMBLE' ? 'FIX' : e.lifeKind === 'RATE' ? 'COUNTER' : 'ACCEPT';
  if (e.kind === 'INSPECTION') return e.phase === 'NOTICE' ? (e.risk === 'NIEDRIG' ? 'WAIT' : 'PREPARE') : 'COOPERATE';
  return e.options[0].id;
}
