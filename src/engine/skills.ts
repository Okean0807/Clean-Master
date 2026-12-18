/**
 * v1.20 RPG: Erfahrung (XP) je Tätigkeitsbereich, Anlagen (Potenzial) und Spezialisierungen für Gründer und alle Mitarbeitenden.
 * Reine, deterministische Logik (kein Spiel-RNG): Anlagen und Startwerte entstehen aus einem Hash der ID, XP aus echter Arbeit.
 * Ohne `emp.skills` (alte Testdaten) sind alle Wirkungen neutral.
 */
import type { Aptitude, Applicant, CertificateType, Employee, EmployeeStats, EmployeeTrait, JobOffer, ServiceType, SkillId, SkillState, StaffRole } from '../types/game';
import type { GameData } from '../types/state';
import { teamFx, teamXpMult } from './teams';

export const SKILLS: SkillId[] = ['HYGIENE', 'OFFICE', 'GLASS', 'DEEP', 'LOGISTICS', 'COMM'];
export const SKILL_INFO: Record<SkillId, { icon: string; label: string; spec: string; plain: string; effects: string[] }> = {
  HYGIENE: { icon: '🧼', label: 'Sanitär & Hygiene', spec: 'Hygiene-Spezialist/in', plain: 'WC, Küche, Praxis, Tuch- und pH-Disziplin.', effects: ['Kreuzkontamination bis −40 %', 'Praxis/RKI-Einsätze schneller und sauberer'] },
  OFFICE: { icon: '🏢', label: 'Büro & Gewerbe', spec: 'Büro-Profi', plain: 'Tempo und Sorgfalt im laufenden Betrieb des Kunden.', effects: ['Unterhalts-/Treppenhausreinigung bis −5 % Zeit', 'Mehr Qualität bei Präsenz des Kundenpersonals'] },
  GLASS: { icon: '🪟', label: 'Glas, Fassade & Höhe', spec: 'Glas-Meister/in', plain: 'Abzieher, Teleskop, Höhenarbeit, Wetter und Sicherheit.', effects: ['Glas-/Fassadenaufträge bis −5 % Zeit', 'Stärkeres Gebot bei Höhenarbeit'] },
  DEEP: { icon: '🧪', label: 'Grundreinigung & Spezialchemie', spec: 'Spezialchemie-Techniker/in', plain: 'Schwierige Beläge, Flecken, sparsamer Mitteleinsatz.', effects: ['Chemieverbrauch bis −12 %', 'Grund-/Spezialreinigung bis −5 % Zeit'] },
  LOGISTICS: { icon: '🚐', label: 'Logistik, Technik & Nachschub', spec: 'Logistik-Techniker/in', plain: 'Geräte, Packen von Rucksack und Fahrzeug, Pünktlichkeit.', effects: ['Winterdienst/Maschinen schneller', 'Weniger Verschleiß-Pannen (Gebot & Tempo)'] },
  COMM: { icon: '🗣', label: 'Kommunikation & Koordination', spec: 'Koordinator/in & Mentor/in', plain: 'Verhandlung, Beschwerden, Anleitung von Neulingen.', effects: ['Neulinge im Team machen weniger Fehler', 'Kundenzufriedenheit und Gebote (Gründer)'] },
};
export const LEVEL_XP = [0, 30, 90, 200, 380, 650];
export const CEIL_LEVEL: Record<Aptitude, number> = { 0: 3, 1: 4, 2: 5 };
export const APT_RATE: Record<Aptitude, number> = { 0: 0.8, 1: 1, 2: 1.3 };
export const APT_LABEL: Record<Aptitude, string> = { 0: 'geringe Neigung', 1: 'solide Neigung', 2: 'hohes Talent' };
export const SPEC_LEVEL = 3;
export const REVEAL_AT = 0.25; // ab diesem Anteil der Entfaltung zeigt sich die Anlage

export const levelOf = (xp: number): number => { let l = 0; for (let i = 1; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i; return l; };
export const ceilXp = (a: Aptitude): number => LEVEL_XP[CEIL_LEVEL[a]];
const rnd = (seed: string): number => { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const skillLevel = (e: Pick<Employee, 'skills'> | undefined, id: SkillId): number => (e?.skills ? levelOf(e.skills.xp[id] ?? 0) : 0);
/** Entfaltung des Potenzials (0–1): Anteil der erreichbaren Obergrenze. */
export const realization = (sk: SkillState, id: SkillId): number => clamp((sk.xp[id] ?? 0) / ceilXp(sk.apt[id] ?? 1), 0, 1);
export const isSpec = (e: Pick<Employee, 'skills'> | undefined, id: SkillId): boolean => skillLevel(e, id) >= SPEC_LEVEL;
export const specsOf = (e: Pick<Employee, 'skills'> | undefined): SkillId[] => SKILLS.filter((id) => isSpec(e, id));
export const topSkill = (e: Pick<Employee, 'skills'>): SkillId | null => { if (!e.skills) return null; const b = [...SKILLS].sort((a, c) => e.skills!.xp[c] - e.skills!.xp[a])[0]; return e.skills.xp[b] > 0 ? b : null; };
/** Fachprämie (€/h), die aus Erfahrung folgt – Grundlage von Gehaltswunsch und -erhöhung. */
const LEVEL_PREM = [0, 0.05, 0.12, 0.3, 0.5, 0.75];
export const skillPremium = (sk: Pick<SkillState, 'xp'> | undefined): number => (sk ? Math.round(Math.min(2, SKILLS.reduce((a, id) => a + LEVEL_PREM[levelOf(sk.xp[id] ?? 0)], 0)) * 100) / 100 : 0);

const STAT_OF: Record<SkillId, (st: EmployeeStats) => number> = {
  HYGIENE: (s) => s.sorgfalt, OFFICE: (s) => (s.tempo + s.zuverlaessigkeit) / 2, GLASS: (s) => (s.belastbarkeit + s.stressresistenz) / 2,
  DEEP: (s) => s.chemieKompetenz, LOGISTICS: (s) => (s.technikAffinitaet + s.zuverlaessigkeit) / 2, COMM: (s) => s.kundenumgang,
};
const TRAIT_OF: Partial<Record<EmployeeTrait, SkillId[]>> = { PERFEKTIONIST: ['HYGIENE'], CHEMIE_PROFI: ['DEEP'], MASCHINEN_FLUESSTERER: ['LOGISTICS'], ORGANISATIONSTALENT: ['LOGISTICS', 'COMM'], KUNDENLIEBLING: ['COMM'], ANPACKER: ['OFFICE', 'GLASS'], STAHL_MAGEN: ['HYGIENE'], SPRINGER_MENTALITAET: ['OFFICE'] };
const CERT_XP: Partial<Record<CertificateType, [SkillId, number][]>> = { RKI: [['HYGIENE', 25]], PSA_BIO: [['HYGIENE', 10]], HOEHENARBEIT: [['GLASS', 30]], CHEMIE: [['DEEP', 25]], GRUNDREINIGUNG: [['DEEP', 15]], KUNDEN: [['COMM', 20]], MASCHINEN: [['LOGISTICS', 20]] };
const STORY_XP: [RegExp, [SkillId, number][]][] = [
  [/Großküche/, [['HYGIENE', 20]]], [/Hotel/, [['HYGIENE', 10], ['OFFICE', 10]]], [/Einzelhandel/, [['COMM', 20]]], [/Hausmeister/, [['LOGISTICS', 25]]],
  [/Gebäudereinigung/, [['DEEP', 12], ['OFFICE', 10], ['HYGIENE', 8]]],
];

export interface SkillSeed { seed: string; stats: EmployeeStats; traits: EmployeeTrait[]; age: number; certs: CertificateType[]; story?: string; bonus?: Partial<Record<SkillId, number>>; founder?: boolean }
/** Deterministische Anlagen + Start-Erfahrung (Alter, Zertifikate, Lebenslauf). Gleiche Eingabe ⇒ gleiches Ergebnis (Bewerber = später eingestellte Person). */
export function initSkills(p: SkillSeed): SkillState {
  const apt = {} as Record<SkillId, Aptitude>; const xp = {} as Record<SkillId, number>;
  const years = clamp(p.age - 19, 0, 25);
  for (const id of SKILLS) {
    const traitBoost = p.traits.some((t) => TRAIT_OF[t]?.includes(id)) ? 0.2 : 0;
    const score = (STAT_OF[id](p.stats) / 100) * 0.45 + rnd(`${p.seed}:apt:${id}`) * 0.45 + traitBoost;
    apt[id] = score >= 0.66 ? 2 : score < 0.38 ? 0 : 1;
  }
  for (const id of SKILLS) xp[id] = Math.round(Math.min(40, years * 1.6) * (0.4 + 0.3 * apt[id]) * (0.6 + 0.8 * rnd(`${p.seed}:xp:${id}`)));
  for (const c of p.certs) for (const [id, v] of CERT_XP[c] ?? []) xp[id] += v;
  for (const [re, list] of STORY_XP) if (p.story && re.test(p.story)) for (const [id, v] of list) xp[id] += v;
  for (const [id, v] of Object.entries(p.bonus ?? {}) as [SkillId, number][]) xp[id] += v;
  const seen: SkillId[] = [];
  for (const id of SKILLS) { xp[id] = Math.min(xp[id], ceilXp(apt[id])); const real = xp[id] / ceilXp(apt[id]); if (real >= REVEAL_AT || (p.founder ? apt[id] >= 1 : apt[id] === 2 && rnd(`${p.seed}:hint:${id}`) < 0.5)) seen.push(id); }
  return { xp, apt, seen, paid: skillPremium({ xp }) };
}
export const skillsOfApplicant = (a: Applicant): SkillState => initSkills({ seed: a.id, stats: a.hiddenStats, traits: a.hiddenTraits, age: a.age, certs: a.certificates, story: a.backgroundStory });
/** Zustand für bestehende Personen (Migration/Testdaten): aus ID, Werten, Eigenschaften, Zertifikaten und bisherigen Schichten. */
export function skillsForEmployee(e: Employee): SkillState {
  const founder = e.id === 'founder';
  const sk = initSkills({ seed: e.id, stats: e.stats, traits: e.traits, age: e.age, certs: e.certificates, story: e.backgroundStory, founder });
  const share = Math.min(120, e.shiftsWorked * 3);
  for (const id of SKILLS) { sk.xp[id] = Math.min(ceilXp(sk.apt[id]), sk.xp[id] + Math.round(share * (0.4 + 0.3 * sk.apt[id]) / 2)); if (sk.xp[id] / ceilXp(sk.apt[id]) >= REVEAL_AT && !sk.seen.includes(id)) sk.seen.push(id); }
  sk.paid = skillPremium(sk);
  return sk;
}
export const ensureSkills = (e: Employee): SkillState => (e.skills ??= skillsForEmployee(e));

type Note = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const noteTo = (s: Pick<GameData, 'log' | 'day'>): Note => (type, text) => { s.log = [{ day: s.day, type, text }, ...s.log].slice(0, 200); };
/** XP gutschreiben: Lerntempo je Anlage, Obergrenze je Anlage, Enthüllung der Anlage, Stufenaufstieg/Spezialisierung. */
/** v1.23: Entwicklungsziel (+25 % im Zielbereich) und Hospitation (+50 %). */
export const xpMult = (e: Pick<Employee, 'goal' | 'pairWith'>, id: SkillId, day: number): number => (e.goal && day <= e.goal.until && e.goal.skill === id ? 1.25 : 1) * (e.pairWith && day <= e.pairWith.until ? 1.5 : 1);
export function gainXp(s: Pick<GameData, 'log' | 'day'>, e: Employee, id: SkillId, amount: number, note: Note = noteTo(s)): number {
  if (amount <= 0) return 0;
  amount *= xpMult(e, id, s.day);
  const sk = ensureSkills(e); const cap = ceilXp(sk.apt[id]); const before = sk.xp[id] ?? 0;
  const next = Math.min(cap, before + amount * APT_RATE[sk.apt[id]]); sk.xp[id] = Math.round(next * 10) / 10;
  const lv0 = levelOf(before), lv1 = levelOf(sk.xp[id]); const who = e.id === 'founder' ? 'Du' : e.name;
  if (!sk.seen.includes(id) && sk.xp[id] / cap >= REVEAL_AT) { sk.seen.push(id); note('INFO', `🎯 ${who}: Anlage entdeckt – ${APT_LABEL[sk.apt[id]]} bei ${SKILL_INFO[id].label}.`); }
  if (lv1 > lv0) note(lv1 >= SPEC_LEVEL && lv0 < SPEC_LEVEL ? 'SUCCESS' : 'INFO', lv1 >= SPEC_LEVEL && lv0 < SPEC_LEVEL ? `🏅 ${who} ${e.id === 'founder' ? 'bist' : 'ist'} jetzt ${SKILL_INFO[id].spec} (${SKILL_INFO[id].label}, Stufe ${lv1}).` : `⭐ ${who}: ${SKILL_INFO[id].label} Stufe ${lv1}.`);
  return sk.xp[id] - before;
}
export const revealApt = (e: Employee, id: SkillId) => { const sk = ensureSkills(e); if (!sk.seen.includes(id)) sk.seen.push(id); };

/** Gewichtete Bereiche eines Auftrags (Hauptbereich 1, Nebenbereiche 0,5). */
const MAIN: Record<ServiceType, SkillId> = { HAUSHALT: 'OFFICE', TREPPENHAUS: 'OFFICE', UNTERHALT: 'OFFICE', GLAS: 'GLASS', PRAXIS_RKI: 'HYGIENE', BAUEND: 'DEEP', WOHNUNGSEND: 'DEEP', NOTDIENST_BIO: 'HYGIENE', SONDER_BODEN: 'DEEP', TEPPICH_POLSTER: 'DEEP', FASSADE_SOLAR: 'GLASS', WINTERDIENST: 'LOGISTICS', TIEFGARAGE: 'LOGISTICS', ROLLLADEN: 'GLASS', FERIENWOHNUNG: 'OFFICE', MESSIE: 'DEEP', SUPERMARKT: 'OFFICE', FITNESS: 'HYGIENE', AUTOHAUS: 'DEEP', KITA_SCHULE: 'HYGIENE', PFLEGEHEIM: 'HYGIENE', BEHOERDE: 'OFFICE', GRAFFITI: 'DEEP', BRAND_WASSER: 'DEEP', SERVERRAUM: 'HYGIENE', REINRAUM: 'HYGIENE', EVENT_MESSE: 'LOGISTICS', OEPNV: 'HYGIENE', DACHRINNE: 'GLASS' };
/** v1.62.3: Profil-Kategorie (Hauptfertigkeit) eines Auftrags – auch für die Anzeige der Helfer-Erfahrung. */
export const mainSkillOf = (o: Pick<JobOffer, 'serviceType'>): SkillId => MAIN[o.serviceType];
export function jobSkills(o: JobOffer): [SkillId, number][] {
  const w = new Map<SkillId, number>([[MAIN[o.serviceType], 1]]); const add = (id: SkillId, v: number) => w.set(id, Math.max(w.get(id) ?? 0, v));
  if (o.requiresRki) add('HYGIENE', 0.5); if (o.requiresHeightCert) add('GLASS', 0.5); if (o.pollution === 'STARK' || o.requiresEco) add('DEEP', 0.5); if (o.maxNoiseDb) add('LOGISTICS', 0.5);
  if (o.segment === 'GROSSKONZERN' || o.segment === 'HAUSVERWALTUNG') add('COMM', 0.5);
  return [...w.entries()];
}

export interface SkillFx { hours: number; q: number; cross: number; chem: number; fatigue: number }
const NEUTRAL: SkillFx = { hours: 1, q: 0, cross: 1, chem: 1, fatigue: 1 };
const H_RED = [0, 0.005, 0.012, 0.03, 0.045, 0.06]; const Q_ADD = [0, 0.4, 1, 2, 3, 4];
const CROSS_M = [1, 1, 1, 0.8, 0.7, 0.6]; const CHEM_M = [1, 1, 1, 0.95, 0.92, 0.88];
export const hasRole = (s: Pick<GameData, 'employees'>, role: StaffRole): boolean => s.employees.some((e) => e.role === role);
/** Wirkung von Erfahrung, Mentoren und Rollen auf einen Einsatz. Gemeinsame Quelle für Simulation und Visualizer. */
export function skillFx(s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crew' | 'day' | 'crews'>>, emp: Employee, o: JobOffer): SkillFx {
  const day = s.day ?? 0; const extra = (emp.focusUntil !== undefined && day <= emp.focusUntil) || (!!emp.pairWith && day <= emp.pairWith.until) || (!!emp.homeOfferId && emp.homeOfferId === o.id) || !!emp.perks?.gear;
  const guide = emp.mentorId ? (s.employees ?? []).find((x) => x.id === emp.mentorId && x.id !== emp.id) : undefined;
  const mentor = emp.shiftsWorked < 25 && (s.employees ?? []).some((x) => x.id !== emp.id && (x.role === 'SENIOR' || (x.role === undefined && x.employmentType !== 'INHABER' && isSpec(x, 'COMM'))));
  const tf = teamFx(s, emp); const teamed = (tf.hours !== 1 || tf.q !== 0 || tf.cross !== 1 || tf.chem !== 1 || tf.fatigue !== 1);
  if (!emp.skills && !mentor && !guide && !extra && !teamed) return NEUTRAL;
  let red = 0, q = 0;
  for (const [id, w] of jobSkills(o)) { const L = skillLevel(emp, id); red += H_RED[L] * w; q += Q_ADD[L] * w; }
  const fx: SkillFx = { hours: 1 - Math.min(0.08, red), q: Math.min(4.5, q), cross: CROSS_M[skillLevel(emp, 'HYGIENE')], chem: CHEM_M[skillLevel(emp, 'DEEP')], fatigue: emp.id === 'founder' && hasRole(s, 'FOREMAN') ? 0.9 : 1 };
  if (mentor) { fx.q += 1.5; fx.cross *= 0.85; }
  if (guide) { // v1.22: gewählte Anleitung – Beziehung entscheidet
    const k = guide.id < emp.id ? `${guide.id}|${emp.id}` : `${emp.id}|${guide.id}`; const bond = s.crew?.bonds?.[k] ?? 0;
    if (bond <= -40) fx.q -= 1; else { fx.q += 1 + (bond >= 40 ? 0.5 : 0); if (bond >= 40) fx.hours *= 0.99; }
  }
  // v1.23: Ermahnung/Abmahnung (Fokus), Hospitation, Stammobjekt, Arbeitskleidung
  if (emp.focusUntil !== undefined && day <= emp.focusUntil) fx.q += 0.8;
  if (emp.pairWith && day <= emp.pairWith.until) { fx.q += 1.5; fx.hours *= 1.04; }
  if (emp.homeOfferId && emp.homeOfferId === o.id) fx.q += 0.8;
  if (emp.perks?.gear) fx.fatigue *= 0.97;
  fx.hours *= tf.hours; fx.q += tf.q; fx.cross *= tf.cross; fx.chem *= tf.chem; fx.fatigue *= tf.fatigue; // v1.32: Crew (Hierarchie, Eingespieltheit, Chemie)
  return fx;
}
/** Zusatz für Ausschreibungs-Qualität: Spezialisierung auf den Auftrag. */
export const skillTender = (emp: Employee | undefined, o: JobOffer): number => (emp?.skills ? Math.min(6, jobSkills(o).reduce((a, [id, w]) => a + (skillLevel(emp, id) >= SPEC_LEVEL ? skillLevel(emp, id) * 0.8 * w : 0), 0)) : 0);
/** Verhandlung (Gründer): Kommunikation erhöht die Zuschlagschance minimal. */
export const founderBidBonus = (s: Pick<GameData, 'employees'>): number => { const f = (s.employees ?? []).find((e) => e.id === 'founder'); return f?.skills ? Math.min(0.04, skillLevel(f, 'COMM') * 0.01) : 0; };
/** Beschwerde-Faktor: Qualitäts-Rolle und Kommunikations-Spezialisten senken die Chance. */
export const complaintFactor = (s: Pick<GameData, 'employees'> & Partial<Pick<GameData, 'crews'>>, emp?: Employee): number => (hasRole(s, 'QUALITY') ? 0.85 : 1) * (hasRole(s, 'MANAGER') ? 0.92 : 1) * (emp?.role === 'MANAGER' ? 0.88 : 1) * (emp && isSpec(emp, 'COMM') ? 0.9 : 1) * (emp ? teamFx(s, emp).complaint : 1);

/** XP für einen abgeschlossenen Einsatz. Keine Zufallsziehung. */
export function awardVisitXp(s: GameData, emp: Employee, o: JobOffer, quality: number, ctx: { machine: boolean; gearOk: boolean; satisfaction: number }): void {
  const f = (quality < 40 ? 0.4 : quality < 60 ? 0.7 : quality < 80 ? 1 : 1.2) * teamXpMult(s, emp);
  for (const [id, w] of jobSkills(o)) { gainXp(s, emp, id, 7 * f * w); if (w >= 0.5) { emp.lastUse = { ...emp.lastUse, [id]: s.day }; if (w === 1) profileHit(s, emp, id); } }
  if (ctx.gearOk) gainXp(s, emp, 'LOGISTICS', ctx.machine ? 2 : 1);
  gainXp(s, emp, 'COMM', ctx.satisfaction >= 80 ? 2 : 1);
}
/** v1.26: Talent im Profilfeld gefordert → schneller lernen, Anlage früh erkennbar, Frust sinkt („blüht auf“). */
export function profileHit(s: GameData, emp: Employee, id: SkillId): void {
  const sk = ensureSkills(emp); if (sk.apt[id] !== 2 || (emp.frustration ?? 0) < 15) return;
  gainXp(s, emp, id, 3); emp.frustration = Math.max(0, (emp.frustration ?? 0) - 12); emp.bloomed = (emp.bloomed ?? 0) + 1;
  const early = !sk.seen.includes(id) && sk.xp[id] / ceilXp(sk.apt[id]) >= 0.1; if (early) sk.seen.push(id);
  noteTo(s)('SUCCESS', `🌱 ${emp.name} blüht auf: ${SKILL_INFO[id].label} liegt ${emp.id === 'founder' ? 'dir' : 'der Person'} sichtbar${early ? ' – Anlage erkannt' : ''}.`);
}
export const COURSE_SKILL: Record<string, SkillId> = { CHEMIE: 'DEEP', HYGIENE: 'HYGIENE', HOEHE: 'GLASS', MASCHINEN: 'LOGISTICS', KUNDEN: 'COMM', PSA: 'HYGIENE', DESINFEKTOR: 'HYGIENE', REINRAUM: 'HYGIENE', BODEN: 'DEEP', GLAS_PROFI: 'GLASS', IPAF: 'GLASS', GRAFFITI: 'DEEP', FUEHRER_BE: 'LOGISTICS', FARBEN4: 'OFFICE', ERGO: 'LOGISTICS', HACCP: 'HYGIENE' };
export const COURSE_XP = 60;

/** Wöchentlich: Führungserfahrung des Gründers, Mentoren-Praxis. */
export function skillsWeekly(s: GameData): void {
  const f = s.employees.find((e) => e.id === 'founder'); const crew = s.employees.filter((e) => e.employmentType !== 'INHABER').length;
  if (f && crew) { gainXp(s, f, 'COMM', Math.min(3, crew) * 1.5); if (s.contracts.length >= 3) gainXp(s, f, 'LOGISTICS', 2); }
  for (const m of s.employees) if (m.role === 'SENIOR') gainXp(s, m, 'COMM', 2);
  for (const e of s.employees) { // v1.22: Anleitung – Lernen von der Bezugsperson
    const g = e.mentorId ? s.employees.find((x) => x.id === e.mentorId) : undefined; if (!g || g.id === e.id) continue;
    const top = topSkill(g); if (top) gainXp(s, e, top, 3); gainXp(s, g, 'COMM', 1);
  }
}
