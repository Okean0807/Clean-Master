/**
 * v1.26 Lebendige Dynamik:
 *  - RPG: Frust durch ungenutztes Talent (hohe Anlage, lange nicht im Fach eingesetzt) und schnelles „Aufblühen“, sobald die Person
 *    eine Aufgabe im Talentfeld bekommt (Logik in skills.ts `profileHit`); Synergie/Reibung zwischen Schicht-Partnern und Mentor.
 *  - Objekt-Charakter: Kunden haben feste Eigenheiten (Zutrittsregime, strenge Zeiten, Geruchsempfindlichkeit, Detailanspruch),
 *    deterministisch aus dem Kundennamen – beeinflussen Eignung, Zufriedenheit und Beschwerderisiko.
 * Alles ohne Spiel-RNG (Hash), Prognose und Simulation teilen die Quellen.
 */
import { clientKey } from '../data/brandNames';
import type { ActiveContract, Employee, JobOffer, SkillId } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { SKILLS, SKILL_INFO, ensureSkills, realization, skillLevel } from './skills';
import { bondedNow, pairKey } from './crew';
import { styleMods } from './style';

export const iso = (seed: string): number => { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;

// ---------- RPG: Frust, Synergie ----------
export const FRUST = { idleDays: 14, weekly: 6, decay: 4, noteAt: 40, hardAt: 60, minShifts: 10 };
/** Talente (hohe Anlage), die ungenutzt brachliegen: lange nicht im Fach eingesetzt, kaum entfaltet. */
export function idleTalents(s: Pick<GameData, 'day'>, e: Employee): SkillId[] {
  if (!e.skills || e.employmentType === 'INHABER' || e.shiftsWorked < FRUST.minShifts) return [];
  const sk = e.skills;
  return SKILLS.filter((id) => sk.apt[id] === 2 && s.day - (e.lastUse?.[id] ?? 0) >= FRUST.idleDays && realization(sk, id) < 0.6);
}
export const frustLevel = (e: Pick<Employee, 'frustration'>): 'RUHIG' | 'UNTERFORDERT' | 'FRUSTRIERT' => ((e.frustration ?? 0) >= FRUST.hardAt ? 'FRUSTRIERT' : (e.frustration ?? 0) >= FRUST.noteAt ? 'UNTERFORDERT' : 'RUHIG');
/** Qualitäts-Zusatz aus Dynamik: Reibung/Synergie der Schicht-Partner, Frust, Führungsstil. Gemeinsame Quelle für Simulation und Visualizer. */
export function dynQ(s: Partial<Pick<GameData, 'crew' | 'contracts' | 'day' | 'shift' | 'employees' | 'style'>>, emp: Employee): number {
  let q = styleMods(s).q;
  if ((emp.frustration ?? 0) >= FRUST.hardAt) q -= 1;
  if (s.crew && s.contracts && s.employees && s.shift !== undefined && s.day !== undefined) {
    const sx = s as Pick<GameData, 'crew' | 'contracts' | 'day' | 'shift' | 'employees'>;
    if (bondedNow(sx, emp.id, (b) => b <= -40)) q -= 1; else if (bondedNow(sx, emp.id, (b) => b >= 40)) q += 0.6;
  }
  return q;
}
/** Wöchentlich (ohne Zufall): Frust aufbauen/abbauen, Reibung im Team, Mentor-Beziehung, Stilwirkung. */
export function dynamicsWeekly(s: GameData, log: Log): void {
  const sm = styleMods(s);
  for (const e of s.employees) {
    if (e.employmentType === 'INHABER') continue;
    ensureSkills(e);
    const idle = idleTalents(s, e); const before = e.frustration ?? 0; let f = before;
    f += idle.length ? FRUST.weekly : -FRUST.decay;
    const guide = e.mentorId ? s.employees.find((x) => x.id === e.mentorId) : undefined;
    if (guide) { const b = s.crew?.bonds?.[pairKey(e.id, guide.id)] ?? 0; f += b >= 40 ? -3 : b <= -40 ? 3 : 0; }
    e.frustration = clamp(Math.round(f * 10) / 10, 0, 100);
    if (e.frustration >= FRUST.noteAt && before < FRUST.noteAt && idle.length) log('WARNING', `😶 ${e.name} wirkt unterfordert – das Talent bei ${SKILL_INFO[idle[0]].label} liegt brach. Ein passender Auftrag würde helfen (Mitarbeiter-Seite).`);
    if (e.frustration >= FRUST.noteAt) { e.morale = clamp(e.morale - 1, 0, 100); e.grievance = clamp((e.grievance ?? 0) + 0.5, 0, 20); }
    if (e.frustration >= 70) e.loyalty = clamp(e.loyalty - 1, 0, 100);
    if (sm.morale) { e.morale = clamp(e.morale + sm.morale, 0, 100); e.loyalty = clamp(e.loyalty + sm.loyalty, 0, 100); }
  }
  for (const [k, v] of Object.entries(s.crew?.bonds ?? {})) {
    const [a, b] = k.split('|').map((id) => s.employees.find((e) => e.id === id)); if (!a || !b) continue;
    if (v >= 40) for (const x of [a, b]) { x.frustration = clamp((x.frustration ?? 0) - 2, 0, 100); x.grievance = clamp((x.grievance ?? 0) - 0.3, 0, 20); }
    else if (v <= -40) for (const x of [a, b]) { x.frustration = clamp((x.frustration ?? 0) + 2, 0, 100); x.morale = clamp(x.morale - 0.5, 0, 100); }
  }
}

// ---------- Objekt-Charakter ----------
export type SiteTrait = 'ZUGANG' | 'ZEITFENSTER' | 'GERUCH' | 'DETAIL';
export const SITE_INFO: Record<SiteTrait, { icon: string; label: string; plain: string; need: string }> = {
  ZUGANG: { icon: '🔐', label: 'Zutrittsregime', plain: 'Schlüsselübergabe/Pförtner – nur zuverlässige Leute kommen rein.', need: 'Zuverlässigkeit ≥ 55, kein „Schlüssel-Schussel“, Schlüssel dabei' },
  ZEITFENSTER: { icon: '⏱', label: 'Strenge Reinigungszeiten', plain: 'Der Betrieb läuft früh weiter – Verspätung wird sofort bemerkt.', need: 'Ausgeruht (Erschöpfung ≤ 65), kein Morgenmuffel in der Frühschicht' },
  GERUCH: { icon: '👃', label: 'Geruchsempfindlich', plain: 'Starker Chemiegeruch führt zu Beschwerden.', need: 'Neutrale oder frische Chemie (kein starker Chemie-Geruch)' },
  DETAIL: { icon: '🔍', label: 'Detail-Auge', plain: 'Achtet auf Ecken, Sanitär und Glasränder.', need: 'Hygiene-/Glas-Stufe ≥ 2 oder Sorgfalt ≥ 70' },
};
const SEG_GROSS = ['MITTELSTAND', 'GROSSKONZERN', 'HAUSVERWALTUNG'];
/** Feste Eigenheiten eines Kunden (0–2): deterministisch aus dem Kundennamen und der Leistungsart. */
export function siteTraits(o: Pick<JobOffer, 'clientName' | 'segment' | 'serviceType'>): SiteTrait[] {
  const h = (k: string) => iso(`${clientKey(o.clientName)}:${k}`);
  const cand: [SiteTrait, number][] = [];
  const gewerbe = o.segment !== 'PRIVAT';
  const pZ = o.segment === 'GROSSKONZERN' ? 0.5 : gewerbe ? 0.3 : 0.08;
  const pT = SEG_GROSS.includes(o.segment) ? 0.32 : o.segment === 'KLEINGEWERBE' ? 0.2 : 0.05;
  const pG = o.segment === 'PRIVAT' ? 0.38 : o.serviceType === 'PRAXIS_RKI' ? 0.45 : 0.16;
  const pD = ['PRAXIS_RKI', 'GLAS', 'FASSADE_SOLAR', 'HAUSHALT'].includes(o.serviceType) ? 0.42 : 0.24;
  if (h('Z') < pZ) cand.push(['ZUGANG', h('Z') / pZ]); if (h('T') < pT) cand.push(['ZEITFENSTER', h('T') / pT]);
  if (h('G') < pG) cand.push(['GERUCH', h('G') / pG]); if (h('D') < pD) cand.push(['DETAIL', h('D') / pD]);
  return cand.sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]);
}
export interface SiteFx { sat: number; complaint: number; notes: string[]; ok: SiteTrait[] }
/** Wirkung der Objekt-Eigenheiten auf einen Einsatz (reine Funktion). */
export function siteFx(s: Pick<GameData, 'employees'>, c: ActiveContract, emp: Employee | undefined, shift?: string): SiteFx {
  const out: SiteFx = { sat: 0, complaint: 1, notes: [], ok: [] }; if (!emp) return out;
  for (const t of siteTraits(c.offer)) {
    let bad = '';
    if (t === 'ZUGANG') { if (emp.stats.zuverlaessigkeit < 55 || emp.traits.includes('SCHLUESSEL_SCHUSSEL') || !c.hasKey) { out.sat += 1.5; out.complaint *= 1.5; bad = 'Zutrittsregime nicht sicher erfüllt'; } }
    else if (t === 'ZEITFENSTER') { if (emp.exhaustion > 65 || (emp.traits.includes('MORGENMUFFEL') && (shift ?? c.offer.requiredShift) === 'FRUEH')) { out.sat += 1.5; out.complaint *= 1.4; bad = 'Reinigungszeit zu knapp / Person nicht fit'; } }
    else if (t === 'GERUCH') { const b = CHEMICAL_BY_ID[c.selectedBrand]; if (b?.fragranceLevel === 'STARK_CHEMISCH') { out.sat += 2; out.complaint *= 1.6; bad = 'starker Chemiegeruch'; } else if (b?.fragranceLevel === 'FRISCH' && !b.allergenFree) { out.sat += 0.8; out.complaint *= 1.2; bad = 'Duftstoffe stören'; } }
    else if (t === 'DETAIL') { const lv = Math.max(skillLevel(emp, 'HYGIENE'), c.offer.serviceType === 'GLAS' || c.offer.serviceType === 'FASSADE_SOLAR' ? skillLevel(emp, 'GLASS') : 0); if (!(lv >= 2 || emp.stats.sorgfalt >= 70 || emp.traits.includes('PERFEKTIONIST'))) { out.sat += 1.5; out.complaint *= 1.4; bad = 'Details (Ecken, Sanitär, Ränder) werden übersehen'; } }
    if (bad) out.notes.push(`${SITE_INFO[t].icon} ${SITE_INFO[t].label}: ${bad}`); else out.ok.push(t);
  }
  out.sat = Math.round(out.sat * 10) / 10; return out;
}
/** Zufall ohne Spiel-RNG: Wurf aus Vertrag/Tag/Schicht. */
export const siteRoll = (c: ActiveContract, day: number, shift: string): number => iso(`${c.id}:${day}:${shift}:site`);
