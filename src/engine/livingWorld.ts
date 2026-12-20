/**
 * v1.43 „Lebendige Welt“ (Etappe 1): ein geschlossener Stadt-Pool aus Arbeitern (`cityWorkers`), KI-Firmen mit echter Kasse,
 * Insolvenz-Kaskade (Aufträge → Angebote, Personal → Bewerbungen, Autos → Autohändler), Firmengründungen und Marktnachrichten.
 * Alle Zufälle kommen aus einem **eigenen, deterministischen Strom** (Hash aus Tag + Firmenname) – das Spiel-RNG bleibt unberührt.
 * Reine Funktionen auf `GameData` (mutieren die übergebene Kopie wie `worldTick`).
 */
import { churnTick } from './retention';
import { distOf } from './cityBind';
import type { Applicant, CompetitorFirm, DealerOffer, Employee, EmployeeStats } from '../types/game';
import type { GameData } from '../types/state';
import { APPLICANT_FIRST } from '../data/names';
import { COMPETITORS } from '../data/catalog';
import { MIN_HOURLY_WAGE, NEGATIVE_POOL, POSITIVE_POOL } from './applicantGenerator';
import { dealerStockAll } from './fleetOps';
import { generateOffer } from './jobGenerator';
import { supplierWeekly } from './livingSuppliers';
import { macroTick, marketWeekly, priceTick, wageIdx } from './livingMarket';
import { PROFILE, initialWorld, type FirmProfile, type WorldFirm } from './worldTypes';
import { clamp, hashStr, mulberry32, type Rng } from './rng';
import { REASON_LABEL, type CityWorker, type LeaveReason, type LiveFirm, type NewsKind, type NewsLink, type WorkEntry, type WorkerQual } from './livingTypes';

export const LIVE = {
  poolSize: 52, namedCap: 5, hoursPerWeek: 26, billRate: 28, wageLoad: 1.28, overheadPerHead: 52, cashPerHead: 1600,
  quitSatisfaction: 35, retireAge: 65, minFirms: 7, maxFirms: 12, freeLow: 7, snipeMin: 2, snipeMax: 4, strongAvg: 58,
  negWeeksBankrupt: 13, foremanFoundP: 0.025, newsKeep: 40, maxListed: 2,
} as const;
const LAST = ['Müller', 'Kaya', 'Ivanova', 'Nowak', 'Hassan', 'Schmidt', 'Popescu', 'Demir', 'Fischer', 'Kovač', 'Wagner', 'Yıldız', 'Becker', 'Hoffmann', 'Petrov', 'Schulz', 'Weber', 'Aydin', 'Lehmann', 'Wolf'];
const LEAVE_REASONS: LeaveReason[] = ['OVERWORK', 'LOW_PAY', 'BAD_CLIMATE'];
const FIRM_SUFFIX = ['Gebäudeservice', 'Reinigung', 'Clean', 'Facility', 'Dienste'];
export const QUAL_LABEL: Record<WorkerQual, string> = { QUEREINSTEIGER: 'Quereinsteiger', GESELLE: 'Geselle', VORARBEITER: 'Vorarbeiter' };

const avg4 = (st: EmployeeStats) => (st.tempo + st.sorgfalt + st.belastbarkeit + st.zuverlaessigkeit) / 4;
const stream = (s: Pick<GameData, 'day' | 'setup'>, tag: string): Rng => mulberry32(hashStr(`living|${s.setup?.companyName ?? ''}|${tag}|${s.day}`));
const rint = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const rpick = <T,>(r: Rng, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
const pid = (prefix: string, r: Rng) => `${prefix}_${Math.floor(r() * 1e9).toString(36)}`;

// ---------- Hilfen: Firmen ----------
export interface FirmRef { id: string; name: string; kind: 'CATALOG' | 'WORLD'; employees: number; priceMultiplier: number; reputation: number; districtId?: string; tier?: CompetitorFirm['tier']; profile?: FirmProfile; contracts: number }
export function activeFirms(s: GameData): FirmRef[] {
  const m = s.market ?? {};
  const cat = COMPETITORS.filter((f) => !s.ownedFirms.includes(f.id) && !m[f.id]?.acquiredBy).map((f): FirmRef => {
    const l = m[f.id]; return { id: f.id, name: f.name, kind: 'CATALOG', employees: l?.employeesCount ?? f.employeesCount, priceMultiplier: l?.priceMultiplier ?? f.priceMultiplier, reputation: l?.reputation ?? f.reputation, tier: f.tier, contracts: l?.contractsCount ?? f.contractsCount };
  });
  const wld = (s.world?.firms ?? []).filter((f) => f.status !== 'INSOLVENT' && !f.acquiredBy).map((f): FirmRef => ({ id: f.id, name: f.name, kind: 'WORLD', employees: f.employees, priceMultiplier: f.priceMultiplier, reputation: f.reputation, districtId: f.districtId, profile: f.profile, contracts: Math.round(f.employees * 1.6) }));
  return [...cat, ...wld];
}
export const firmCount = (s: GameData) => activeFirms(s).length;
export const isDumper = (f: FirmRef) => f.tier === 'DUMPING' || f.profile === 'DUMPING' || f.profile === 'UNZUVERLAESSIG';
const marketWage = (f: FirmRef) => 13.8 + 2.2 * f.priceMultiplier;
const catLive = (s: GameData, id: string) => { const b = COMPETITORS.find((x) => x.id === id)!; return (s.market[id] ??= { priceMultiplier: b.priceMultiplier, reputation: b.reputation, contractsCount: b.contractsCount, monthlyProfit: b.monthlyProfit, buyoutPrice: b.buyoutPrice, employeesCount: b.employeesCount, mood: 'NORMAL', grudge: 0 }); };
const setHeads = (s: GameData, f: FirmRef, delta: number) => {
  if (f.kind === 'WORLD') { const w = s.world.firms.find((x) => x.id === f.id); if (w) w.employees = Math.max(1, w.employees + delta); }
  else { const l = catLive(s, f.id); l.employeesCount = Math.max(2, l.employeesCount + delta); }
  f.employees = Math.max(1, f.employees + delta);
};
const addNews = (s: GameData, r: Rng, kind: NewsKind, icon: string, title: string, text: string, vars: Record<string, string | number>, firmId?: string, links?: NewsLink[]) => {
  s.marketNews = [{ id: pid('mn', r), day: s.day, kind, icon, title, text, vars, firmId, links }, ...(s.marketNews ?? [])].slice(0, LIVE.newsKeep);
};

// ---------- Arbeiter erzeugen ----------
function makeWorker(r: Rng, id: string, day: number, o: { qual?: WorkerQual; age?: number; young?: boolean } = {}): CityWorker {
  const qual: WorkerQual = o.qual ?? (r() < 0.45 ? 'QUEREINSTEIGER' : r() < 0.72 ? 'GESELLE' : 'VORARBEITER');
  const base = qual === 'QUEREINSTEIGER' ? 43 : qual === 'GESELLE' ? 54 : 65;
  const st = (b: number) => clamp(Math.round(b + (r() - 0.5) * 30), 12, 96);
  const stats: EmployeeStats = { tempo: st(base), sorgfalt: st(base), belastbarkeit: st(base), zuverlaessigkeit: st(base), chemieKompetenz: st(base - 5), kundenumgang: st(base), technikAffinitaet: st(base - 5), stressresistenz: st(base) };
  const [first, gender] = rpick(r, APPLICANT_FIRST);
  const age = o.age ?? (o.young ? rint(r, 18, 24) : qual === 'VORARBEITER' ? rint(r, 34, 64) : rint(r, 20, 62));
  const exp = o.young ? rint(r, 0, 6) : Math.max(0, Math.round((age - 19) * (qual === 'VORARBEITER' ? 7 : qual === 'GESELLE' ? 5 : 3) * (0.6 + r() * 0.6)));
  const pos = [...POSITIVE_POOL].sort(() => r() - 0.5).slice(0, r() < 0.4 ? 3 : 2);
  const neg = [...NEGATIVE_POOL].sort(() => r() - 0.5).slice(0, r() < 0.55 ? 1 : r() < 0.2 ? 2 : 0);
  const certs: CityWorker['certs'] = ['BASIS']; if (qual !== 'QUEREINSTEIGER' && r() < 0.4) certs.push('RKI'); if (qual === 'VORARBEITER' && r() < 0.4) certs.push('HOEHENARBEIT'); if (qual !== 'QUEREINSTEIGER' && r() < 0.3) certs.push('GRUNDREINIGUNG');
  const wage = Math.round((MIN_HOURLY_WAGE + (avg4(stats) - 40) * 0.07 + (qual === 'VORARBEITER' ? 0.8 : qual === 'GESELLE' ? 0.3 : 0) + r() * 1.2) * 100) / 100;
  return { id, name: `${first} ${rpick(r, LAST)}`, gender, age, qual, stats, traits: [...pos, ...neg], license: r() < 0.65, certs, employerId: null, wage, experienceMonths: exp, satisfaction: rint(r, 55, 85), workHistory: [], since: day, ageDay: day };
}
const histOpen = (w: CityWorker, firmName: string, day: number) => { w.workHistory.push({ firmName, months: 0, reasonLeft: 'ACTIVE' }); w.since = day; w.employerId = w.employerId; };
const stintMonths = (w: CityWorker, day: number) => Math.max(0, Math.round((day - w.since) / 30));
function closeStint(w: CityWorker, day: number, reason: LeaveReason) {
  const last = w.workHistory[w.workHistory.length - 1];
  if (last && last.reasonLeft === 'ACTIVE') { last.months = Math.max(last.months, stintMonths(w, day)); last.reasonLeft = reason; }
  w.employerId = null; w.freeSince = w.since = day; w.listedDay = undefined;
}
/** Letzte abgeschlossene Station (für die Bewerber-Karte). */
export function lastStation(h?: ReadonlyArray<WorkEntry | { firmName: string; months: number; reasonLeft: string }>): { firmName: string; months: number; reasonLeft: string } | undefined {
  if (!h) return undefined;
  for (let i = h.length - 1; i >= 0; i--) if (h[i].reasonLeft !== 'ACTIVE') return h[i];
  return undefined;
}

// ---------- Initialisierung / Migration ----------
function newLiveFirm(s: GameData, f: FirmRef): LiveFirm {
  const dump = isDumper(f);
  return { cash: Math.round(f.employees * LIVE.cashPerHead * (dump ? 1.0 : 1.2)), quality: clamp(Math.round(f.reputation * 0.9 + 8), 15, 92), climate: dump ? 52 : 66, workerIds: [], negWeeks: 0, overload: dump ? 1.05 : 0.85, util: 0.8, trend: 'STABIL', lastDelta: 0 };
}
/** Legt Pool und Firmenzustand an bzw. ergänzt sie (idempotent). Alte Spielstände starten mit einem neuen Pool. */
export function ensureLiving(s: GameData) {
  if (!s.setup && !s.day) return;
  s.world = s.world ?? initialWorld();
  const names = [...COMPETITORS.map((c) => c.name), ...s.world.firms.map((f) => f.name)];
  if (!Array.isArray(s.cityWorkers) || !s.cityWorkers.length) {
    const r = stream({ day: 0, setup: s.setup }, 'pool'); s.cityWorkers = [];
    for (let i = 0; i < LIVE.poolSize; i++) {
      const w = makeWorker(r, `cw_${i + 1}`, s.day); const prev = rint(r, 0, 2);
      for (let k = 0; k < prev; k++) w.workHistory.push({ firmName: `${rpick(r, ['Blitz', 'Klar', 'Rein', 'Sauber', 'Glanz', 'Nord'])}-${rpick(r, FIRM_SUFFIX)}`, months: rint(r, 4, 30), reasonLeft: rpick(r, ['OVERWORK', 'LOW_PAY', 'BAD_CLIMATE', 'INSOLVENCY', 'DISMISSED'] as LeaveReason[]) });
      s.cityWorkers.push(w);
    }
    void names;
  }
  s.liveFirms = s.liveFirms && typeof s.liveFirms === 'object' ? s.liveFirms : {};
  if (!Array.isArray(s.marketNews)) s.marketNews = []; if (!Array.isArray(s.insolvencyLots)) s.insolvencyLots = [];
  const ws = s.cityWorkers;
  for (const f of activeFirms(s)) {
    const lf = (s.liveFirms[f.id] ??= newLiveFirm(s, f));
    lf.workerIds = lf.workerIds.filter((id) => ws.some((w) => w.id === id && w.employerId === f.id));
    const want = Math.min(f.employees, f.tier === 'KONZERN' ? LIVE.namedCap + 1 : LIVE.namedCap);
    const free = ws.filter((w) => w.employerId === null && !w.retired && w.listedDay === undefined).sort((a, b) => a.id.localeCompare(b.id));
    while (lf.workerIds.length < want && free.length > 3) {
      const w = free.shift()!; w.employerId = f.id; w.wage = Math.round(marketWage(f) * 100) / 100 + (w.qual === 'VORARBEITER' ? 0.8 : 0); histOpen(w, f.name, s.day - rint(stream(s, `h${w.id}`), 30, 400)); lf.workerIds.push(w.id);
    }
  }
}

// ---------- Mitarbeiter des Spielers ↔ Pool ----------
export interface StaffSnap { id: string; name: string; gender?: 'm' | 'f'; age: number; stats: EmployeeStats; wage: number; traits: Employee['traits']; certs: Employee['certificates']; license: boolean; shifts: number; cityWorkerId?: string; history?: WorkEntry[]; since: number }
/** Person als Bewerbung (aus dem freien Pool). */
export function workerToApplicant(w: CityWorker, day: number): Applicant {
  const h = hashStr(w.id); const lastS = lastStation(w.workHistory);
  const kids = h % 5 === 0 ? 1 + (h % 3) : 0; const fam = kids > 0 || h % 3 === 0;
  const story = lastS?.reasonLeft === 'INSOLVENCY' ? `Freigestellt nach Insolvenz von ${lastS.firmName}.` : lastS ? `Zuletzt bei ${lastS.firmName} (${lastS.months} Mon.).` : 'Berufseinsteiger – sucht die erste feste Stelle.';
  const avg = avg4(w.stats);
  return {
    id: `app_${w.id}`, name: w.name, gender: w.gender, age: w.age, backgroundStory: story, languageLevel: (['C2_MUTTERSPRACHE', 'B2_GUT', 'B2_GUT', 'A2_BASIS'] as const)[h % 4],
    desiredType: (['VOLLZEIT', 'VOLLZEIT', 'TEILZEIT', 'MINIJOB'] as const)[(h >> 3) % 4], desiredHourlyGross: Math.round(w.wage * 100) / 100, hasDrivingLicense: w.license, hasOwnCar: w.license && h % 2 === 0,
    hasFamily: fam, childrenCount: kids, familyNote: kids > 0 ? `${kids} Kind(er) – wünscht feste Betreuungszeiten (lieber Früh-/Tagschicht), selten Ausfälle bei kranken Kindern.` : fam ? 'Verheiratet, keine Kinder.' : 'Ungebunden – keine Schichtwünsche aus der Familie.',
    certificates: [...w.certs], resumeSummary: `${w.age} J., ${QUAL_LABEL[w.qual]}, ${Math.floor(w.experienceMonths / 12)} J. ${w.experienceMonths % 12} Mon. Erfahrung, ${w.certs.length} Zertifikat(e).`,
    coverLetterHint: avg > 62 ? 'Sorgfältig formuliertes Anschreiben.' : avg < 45 ? 'Anschreiben mit Fehlern.' : 'Standard-Anschreiben.',
    jobHopsLastYear: Math.min(4, w.workHistory.filter((x) => x.months < 12 && x.reasonLeft !== 'ACTIVE').length), hiddenStats: { ...w.stats }, hiddenTraits: [...w.traits], visibleTraits: w.traits.filter((t) => !NEGATIVE_POOL.includes(t)), channel: 'KLEINANZEIGEN', createdDay: day,
    fromFirm: lastS?.reasonLeft === 'INSOLVENCY' ? lastS.firmName : undefined, cityWorkerId: w.id, history: w.workHistory.map((x) => ({ ...x })), qualLabel: QUAL_LABEL[w.qual],
  };
}
/** Einstellung eines Pool-Bewerbers: Pool-Eintrag gehört jetzt dem Spieler (rein, gibt neuen Pool zurück). */
export function hireFromCity(workers: CityWorker[] | undefined, a: Applicant, emp: Employee, firmName: string, day: number): { workers: CityWorker[]; emp: Employee } {
  if (!a.cityWorkerId || !workers) return { workers: workers ?? [], emp };
  const out = workers.map((w) => ({ ...w, workHistory: w.workHistory.map((x) => ({ ...x })) }));
  const w = out.find((x) => x.id === a.cityWorkerId); if (!w) return { workers: out, emp };
  w.employerId = 'PLAYER'; w.empId = emp.id; w.listedDay = undefined; w.freeSince = undefined; histOpen(w, firmName, day);
  return { workers: out, emp: { ...emp, cityWorkerId: w.id, history: w.workHistory.filter((x) => x.reasonLeft !== 'ACTIVE').map((x) => ({ ...x })) } };
}
export const snapOf = (e: Employee, day: number): StaffSnap => ({ id: e.id, name: e.name, gender: e.gender, age: e.age, stats: { ...e.stats }, wage: e.hourlyGross, traits: [...e.traits], certs: [...e.certificates], license: e.hasDrivingLicense, shifts: e.shiftsWorked, cityWorkerId: e.cityWorkerId, history: e.history?.map((x) => ({ ...x, reasonLeft: x.reasonLeft as LeaveReason })), since: day });
/** Ein ausgeschiedener Mitarbeiter geht in den Stadt-Pool (und kann später bei Konkurrenten auftauchen). */
export function releaseToCity(s: GameData, snap: StaffSnap, reason: LeaveReason, toFirm?: FirmRef) {
  s.cityWorkers = s.cityWorkers ?? [];
  const firmName = s.setup?.companyName ?? 'Eigene Firma';
  let w = snap.cityWorkerId ? s.cityWorkers.find((x) => x.id === snap.cityWorkerId) : undefined;
  if (!w) {
    const id = `cw_e_${snap.id.replace(/^emp_/, '')}`; w = s.cityWorkers.find((x) => x.id === id);
    if (!w) {
      const q: WorkerQual = snap.shifts > 120 ? 'VORARBEITER' : snap.shifts > 30 ? 'GESELLE' : 'QUEREINSTEIGER';
      w = { id, name: snap.name, gender: snap.gender ?? (hashStr(snap.name) % 2 ? 'm' : 'f'), age: snap.age, qual: q, stats: { ...snap.stats }, traits: [...snap.traits], license: snap.license, certs: [...snap.certs], employerId: 'PLAYER', wage: snap.wage, experienceMonths: 0, satisfaction: 40, workHistory: [...(snap.history ?? []).map((x) => ({ ...x })), { firmName, months: 0, reasonLeft: 'ACTIVE' }], since: snap.since };
      s.cityWorkers.push(w);
    }
  }
  w.stats = { ...snap.stats }; w.wage = snap.wage; w.experienceMonths += Math.round(snap.shifts / 5); w.age = snap.age; w.empId = undefined;
  if (!w.workHistory.length || w.workHistory[w.workHistory.length - 1].reasonLeft !== 'ACTIVE') w.workHistory.push({ firmName, months: 0, reasonLeft: 'ACTIVE' });
  w.workHistory[w.workHistory.length - 1].months = Math.max(1, Math.round(snap.shifts / 20));
  closeStint(w, s.day, reason); w.satisfaction = 45;
  if (toFirm) { w.employerId = toFirm.id; w.freeSince = undefined; histOpen(w, toFirm.name, s.day); const lf = s.liveFirms?.[toFirm.id]; if (lf && !lf.workerIds.includes(w.id)) lf.workerIds.push(w.id); setHeads(s, toFirm, 1); }
}
/** Ablaufgrund für ausgeschiedene Mitarbeiter (gesetzt von Kündigungs-/Abwerbe-Stellen; sonst `DISMISSED`). */
export function noteLeave(s: GameData, empId: string, reason: LeaveReason, toFirmId?: string) {
  (s.leaveNotes ??= {})[empId] = { reason, to: toFirmId };
}
function reconcileStaff(s: GameData) {
  const known = s.liveStaff ?? {}; const now = new Set(s.employees.map((e) => e.id)); const all = activeFirms(s);
  for (const [id, snap] of Object.entries(known)) {
    if (now.has(id)) continue;
    const note = s.leaveNotes?.[id]; const to = note?.to ? all.find((f) => f.id === note.to) : undefined;
    releaseToCity(s, snap, note?.reason ?? 'DISMISSED', to);
    delete known[id]; if (s.leaveNotes) delete s.leaveNotes[id];
  }
  for (const e of s.employees) if (e.employmentType !== 'INHABER' && !known[e.id]) known[e.id] = snapOf(e, s.day);
  else if (known[e.id]) { known[e.id].stats = { ...e.stats }; known[e.id].wage = e.hourlyGross; known[e.id].shifts = e.shiftsWorked; known[e.id].age = e.age; }
  s.liveStaff = known;
}
const strong = (w: CityWorker) => avg4(w.stats) >= LIVE.strongAvg || w.qual === 'VORARBEITER';

// ---------- Täglich: Pool ↔ Bewerbungen, Konkurrenz schnappt starke Kräfte ----------
export function livingDaily(s: GameData, hooks: LivingHooks, log: Log) {
  if (!s.setup || s.day < 1) return;
  ensureLiving(s); reconcileStaff(s);
  macroTick(s, log); priceTick(s); churnTick(s, log); // v1.45: 1. Januar (Mindestlohn/Indexierung), verfallene Preis-Gegenvorschläge
  const ws = s.cityWorkers!; const all = activeFirms(s);
  // Starke Bewerber verschwinden nach 2–4 Tagen, wenn eine Firma einstellen kann
  const hiringFirms = all.filter((f) => { const lf = s.liveFirms![f.id]; return lf && lf.cash > f.employees * 1500 && lf.trend !== 'ANGESCHLAGEN' && f.employees < 40; });
  for (const w of ws) {
    if (w.employerId !== null || w.listedDay === undefined) continue;
    const dur = LIVE.snipeMin + (hashStr(w.id + w.listedDay) % (LIVE.snipeMax - LIVE.snipeMin + 1));
    if (s.day - w.listedDay >= dur && strong(w) && hiringFirms.length) {
      const f = hiringFirms[hashStr(`${w.id}|${s.day}`) % hiringFirms.length];
      s.applicants = s.applicants.filter((a) => a.cityWorkerId !== w.id);
      w.employerId = f.id; w.wage = Math.round(marketWage(f) * 100) / 100 + (w.qual === 'VORARBEITER' ? 0.8 : 0); w.listedDay = undefined; w.freeSince = undefined; histOpen(w, f.name, s.day);
      s.liveFirms![f.id].workerIds.push(w.id); s.liveFirms![f.id].hiredRecently = s.day; setHeads(s, f, 1);
      if (w.qual === 'VORARBEITER') addNews(s, stream(s, `hire${w.id}`), 'HIRE', '🧑‍🔧', '{firm} stellt {name} ein', 'Der erfahrene {qual} ({years} J.) wurde von {firm} eingestellt, bevor du dich gemeldet hast.', { firm: f.name, name: w.name, qual: QUAL_LABEL[w.qual], years: Math.floor(w.experienceMonths / 12) }, f.id);
    }
  }
  // Freie Arbeiter werden zu Bewerbungen (Tafel max. LIVE.maxListed gleichzeitig aus dem Pool)
  const listed = s.applicants.filter((a) => a.cityWorkerId);
  s.applicants = s.applicants.filter((a) => !a.cityWorkerId || ws.some((w) => w.id === a.cityWorkerId && w.employerId === null && !w.retired));
  for (const w of ws) if (w.listedDay !== undefined && !s.applicants.some((a) => a.cityWorkerId === w.id)) w.listedDay = undefined; // Bewerbung abgelaufen/abgesagt → wieder anonym frei
  let n = s.applicants.filter((a) => a.cityWorkerId).length;
  const fresh = (w: CityWorker) => !!w.note?.startsWith('Freigestellt') && s.day - (w.freeSince ?? -99) <= 10; // nach Insolvenz: dringend auf dem Markt
  const cand = ws.filter((w) => w.employerId === null && !w.retired && w.listedDay === undefined && (w.freeSince ?? 0) <= s.day).sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || (a.freeSince ?? 0) - (b.freeSince ?? 0) || a.id.localeCompare(b.id));
  for (const w of cand) { if (n >= (fresh(w) ? LIVE.maxListed + 2 : LIVE.maxListed)) continue; w.listedDay = s.day; s.applicants.push(workerToApplicant(w, s.day)); n++; }
  void listed;
  if (s.day % 7 === 0) livingWeekly(s, hooks, log);
}
export interface LivingHooks { releaseWork: (s: GameData, r: Rng, firmName: string, hot: number, specialists: number, origin?: 'INSOLVENCY' | 'UNHAPPY') => number }
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;

// ---------- Insolvenz-Kaskade ----------
/** Nach dem Ende einer Firma: Personal → freier Pool, 1–2 Autos → Autohändler, Marktnachricht. (Aufträge: `releaseWork` des Aufrufers.) */
export function insolvencyAftermath(s: GameData, r: Rng, firm: { id: string; name: string }, offersMade: number, extra: { contracts?: boolean } = {}) {
  ensureLiving(s);
  const ws = s.cityWorkers!; const lf = s.liveFirms?.[firm.id]; let freed = 0;
  for (const w of ws) if (w.employerId === firm.id) {
    closeStint(w, s.day, 'INSOLVENCY'); w.satisfaction = 40; w.note = `Freigestellt nach Insolvenz von ${firm.name}`; freed++;
    if (w.experienceMonths > 0 && w.qual === 'QUEREINSTEIGER' && w.experienceMonths > 36) w.qual = 'GESELLE';
  }
  if (lf) { lf.workerIds = []; lf.trend = 'INSOLVENZ'; }
  // Autos: 1–2 Gebrauchtwagen mit echtem Kilometerstand, −20…−30 %
  const base = dealerStockAll(s.day).filter((o) => o.id.startsWith('lst_')); const cars: DealerOffer[] = [];
  const nCars = rint(r, 1, 2);
  for (let i = 0; i < nCars && base.length; i++) {
    const t = base[Math.floor(r() * base.length)]; const disc = rint(r, 20, 30); const km = (t.mileageKm ?? 80000) + rint(r, 12000, 38000);
    const price = Math.max(1200, Math.round((t.buyPrice * (1 - disc / 100)) / 50) * 50);
    cars.push({ ...t, id: `ins_${s.day}_${firm.id}_${i}`, dealerName: `Insolvenzverwertung ${firm.name}`, modelName: t.modelName.replace(/\(.*\)/, `(${km.toLocaleString('de-DE')} km)`), buyPrice: price, monthlyLease: Math.round(price / 52 + 25), leaseDownPayment: Math.round(price * 0.045), mileageKm: km, initialCondition: Math.max(40, t.initialCondition - rint(r, 2, 10)),
      description: `Insolvenz-Angebot: Firmenwagen von ${firm.name}, ${km.toLocaleString('de-DE')} km, −${disc} % unter Händlerpreis. Nur kurz verfügbar.`, insolvency: { firm: firm.name, discountPct: disc, expiresDay: s.day + 28 } });
  }
  s.insolvencyLots = [...(s.insolvencyLots ?? []).filter((o) => (o.insolvency?.expiresDay ?? 0) >= s.day), ...cars].slice(-6);
  addNews(s, r, 'INSOLVENCY', '🏚', '{firm} ist insolvent', '{offers} Objekt(e) neu ausgeschrieben („Nachfolge nach Insolvenz“), {freed} Mitarbeiter freigestellt, {cars} Firmenwagen im Autohaus (−20…−30 %).', { firm: firm.name, offers: offersMade, freed, cars: cars.length }, firm.id,
    [{ label: 'Angebote', tab: 'offers' }, { label: 'Personal', tab: 'staff' }, { label: 'Autos', tab: 'buy_car' }]);
  void extra;
  return { freed, cars: cars.length };
}

// ---------- Wöchentlicher Lebenszyklus ----------
export function livingWeekly(s: GameData, hooks: LivingHooks, log: Log) {
  ensureLiving(s);
  const r = stream(s, 'week'); const ws = s.cityWorkers!; const lfs = s.liveFirms!;
  const demand = s.offers.filter((o) => !o.tpl && !o.mktSrc).length; const wIdx = wageIdx(s); const rIdx = s.macroEconomy?.rateIndex ?? 1; // v1.45: Löhne/Preise folgen der Jahresindexierung
  // 1) Arbeiter: Erfahrung, Alter, Ruhestand
  for (const w of ws) {
    if (w.retired) continue;
    if (w.employerId !== null && w.employerId !== 'PLAYER') {
      w.experienceMonths += 7 / 30;
      if (r() < 0.07) { const k = (['tempo', 'sorgfalt', 'belastbarkeit', 'zuverlaessigkeit'] as const)[Math.floor(r() * 4)]; w.stats[k] = Math.min(w.qual === 'VORARBEITER' ? 96 : w.qual === 'GESELLE' ? 88 : 78, w.stats[k] + 1); }
      if (w.qual === 'QUEREINSTEIGER' && w.experienceMonths > 30 && avg4(w.stats) > 52) w.qual = 'GESELLE';
      if (w.qual === 'GESELLE' && w.experienceMonths > 84 && avg4(w.stats) > 62) w.qual = 'VORARBEITER';
      const last = w.workHistory[w.workHistory.length - 1]; if (last?.reasonLeft === 'ACTIVE') last.months = Math.max(last.months, stintMonths(w, s.day));
    }
    if (s.day - (w.ageDay ?? 0) >= 360) { w.age += 1; w.ageDay = s.day; }
    if (w.age >= LIVE.retireAge && w.employerId !== 'PLAYER' && r() < 0.5) {
      const f = w.employerId ? activeFirms(s).find((x) => x.id === w.employerId) : undefined;
      if (w.employerId) { closeStint(w, s.day, 'RETIRED'); if (f) { const lf = lfs[f.id]; if (lf) lf.workerIds = lf.workerIds.filter((x) => x !== w.id); setHeads(s, f, -1); } } else if (w.workHistory.length) { const l = w.workHistory[w.workHistory.length - 1]; if (l.reasonLeft === 'ACTIVE') l.reasonLeft = 'RETIRED'; }
      w.employerId = null; w.retired = true; w.retiredDay = s.day; s.applicants = s.applicants.filter((a) => a.cityWorkerId !== w.id);
      addNews(s, r, 'RETIRE', '🎂', '{name} geht in den Ruhestand', '{name} ({age}, {qual}) hat {years} Jahre Erfahrung mitgenommen.', { name: w.name, age: w.age, qual: QUAL_LABEL[w.qual], years: Math.floor(w.experienceMonths / 12) });
    }
  }
  // 2) Firmen: Kasse, Qualität, Klima, Personal
  const all = activeFirms(s);
  for (const f of all) {
    const lf = (lfs[f.id] ??= newLiveFirm(s, f)); const dump = isDumper(f);
    const target = clamp(0.82 + (1 - f.priceMultiplier) * 1.5 + (demand > 20 ? 0.04 : 0) + (r() - 0.5) * 0.14, 0.62, 1.4);
    lf.overload += (target - lf.overload) * 0.25;
    const stress = lf.overload - 1.0;
    lf.quality = clamp(lf.quality + (stress > 0.08 ? -0.9 * (1 + stress) : 0.45) + (f.reputation - lf.quality) * 0.01, 8, 96);
    lf.climate = clamp(lf.climate + (stress > 0.08 ? -1.0 * (1 + stress) : 0.5), 8, 95);
    lf.util = clamp(0.62 + lf.quality / 300 + (f.reputation - 50) / 400 + Math.max(0, stress) * 0.4 + (demand > 18 ? 0.03 : 0) - (demand < 6 ? 0.04 : 0), 0.5, 0.97);
    const wage = marketWage(f) * wIdx; const costFac = dump ? 0.9 : 1;
    const rev = f.employees * LIVE.hoursPerWeek * LIVE.billRate * rIdx * f.priceMultiplier * lf.util;
    const cost = f.employees * (LIVE.hoursPerWeek * wage * LIVE.wageLoad + LIVE.overheadPerHead * costFac);
    lf.lastDelta = Math.round(rev - cost); lf.cash += lf.lastDelta;
    lf.negWeeks = lf.cash < 0 ? lf.negWeeks + 1 : 0;
    // Zufriedenheit der namentlich bekannten Mitarbeiter, Kündigungen
    for (const id of [...lf.workerIds]) {
      const w = ws.find((x) => x.id === id); if (!w) continue;
      const paid = wage + (w.qual === 'VORARBEITER' ? 0.8 : 0); const wageGap = paid - (15 + (avg4(w.stats) - 50) * 0.05 + (w.qual === 'VORARBEITER' ? 0.8 : 0));
      const tgt = clamp(62 + (lf.climate - 60) * 0.7 + wageGap * 5 - Math.max(0, stress) * 40 + (lf.cash < 0 ? -8 : 0), 5, 98);
      w.satisfaction = Math.round((w.satisfaction + (tgt - w.satisfaction) * 0.2) * 10) / 10;
      const foreman = w.qual === 'VORARBEITER' && w.experienceMonths >= 36;
      if (foreman && w.satisfaction < 45 && s.day >= 40 && firmCount(s) < LIVE.maxFirms && r() < LIVE.foremanFoundP * 6) { foundByForeman(s, r, w, f, hooks); continue; }
      if (w.satisfaction < LIVE.quitSatisfaction && r() < 0.3) {
        const reason: LeaveReason = stress > 0.12 ? 'OVERWORK' : wageGap < -0.4 ? 'LOW_PAY' : lf.climate < 50 ? 'BAD_CLIMATE' : rpick(r, LEAVE_REASONS);
        closeStint(w, s.day, reason); lf.workerIds = lf.workerIds.filter((x) => x !== id); setHeads(s, f, -1);
        if (w.qual === 'VORARBEITER') addNews(s, r, 'FOREMAN_LEFT', '🧑‍🔧', 'Bewährter Vorarbeiter verlässt {firm}', '{name} ({years} J. Erfahrung) hat gekündigt – Grund: {reason}. Jetzt auf dem Arbeitsmarkt.', { firm: f.name, name: w.name, years: Math.floor(w.experienceMonths / 12), reason: REASON_LABEL[reason] }, f.id, [{ label: 'Personal', tab: 'staff' }]);
      }
    }
    // Demping-Folgen: unzufriedene Kunden wandern zum Spieler-Markt
    if (lf.quality < 40 && r() < (40 - lf.quality) / 70 && s.offers.filter((o) => !o.tpl && !o.mktSrc).length < 22 && s.day - (lf.lastLost ?? -99) >= 7) {
      lf.lastLost = s.day; lf.lostClients = (lf.lostClients ?? 0) + 1;
      const made = hooks.releaseWork(s, r, f.name, 1, 0, 'UNHAPPY');
      if (made) addNews(s, r, 'CLIENTS_LOST', '📉', '{firm} verliert einen Kunden', 'Wegen Überlastung und schwacher Qualität ({q} %) kündigt ein Kunde – das Objekt steht als „Unzufrieden mit Voranbieter“ im Angebote-Tab.', { firm: f.name, q: Math.round(lf.quality) }, f.id, [{ label: 'Angebote', tab: 'offers' }]);
      if (f.kind === 'CATALOG') { const l = catLive(s, f.id); l.contractsCount = Math.max(1, l.contractsCount - 1); }
    }
    // Wachstum: einstellen, wenn Geld da ist
    const canGrow = lf.cash > f.employees * 2200 && lf.quality > 45 && lf.util > 0.8 && f.employees < (f.kind === 'WORLD' ? 24 : Math.round((COMPETITORS.find((c) => c.id === f.id)?.employeesCount ?? 8) * 1.5));
    const wantHire = canGrow && (lf.overload > 0.95 || r() < 0.12) && r() < 0.5;
    if (wantHire) {
      const free = ws.filter((w) => w.employerId === null && !w.retired).sort((a, b) => avg4(b.stats) - avg4(a.stats));
      const w = free.find((x) => (s.applicants.every((a) => a.cityWorkerId !== x.id) || x.listedDay === undefined)) ?? undefined;
      if (w && free.length > 2) { s.applicants = s.applicants.filter((a) => a.cityWorkerId !== w.id); w.employerId = f.id; w.wage = Math.round(wage * 100) / 100; w.listedDay = undefined; w.freeSince = undefined; histOpen(w, f.name, s.day); lf.workerIds.push(w.id); lf.hiredRecently = s.day; setHeads(s, f, 1); }
    }
    lf.trend = lf.cash < 0 || lf.negWeeks > 0 || lf.quality < 30 ? 'ANGESCHLAGEN' : (lf.hiredRecently !== undefined && s.day - lf.hiredRecently <= 30) || lf.lastDelta > 120 * f.employees / 6 ? 'WACHSEND' : 'STABIL';
  }
  // 3) Insolvenzen (Kasse drei Monate im Minus)
  for (const f of activeFirms(s)) {
    const lf = lfs[f.id]; if (!lf || s.day < 60) continue;
    if (lf.negWeeks < LIVE.negWeeksBankrupt && lf.cash > -f.employees * 4000) continue;
    if (f.kind === 'WORLD') { const w = s.world.firms.find((x) => x.id === f.id); if (w) { w.health = 0; lf.trend = 'INSOLVENZ'; } continue; } // Standard-Pfad in `worldTick` (inkl. Kaskade)
    if (f.tier !== 'DUMPING' || s.day < 120 || firmCount(s) <= 6) continue; // Katalog: nur Preisdrücker
    const l = catLive(s, f.id); l.acquiredBy = 'INSOLVENZ'; l.employeesCount = 0;
    const made = hooks.releaseWork(s, r, f.name, rint(r, 2, 4), 0, 'INSOLVENCY');
    insolvencyAftermath(s, r, f, made);
    log('WARNING', `🏚 ${f.name} ist zahlungsunfähig – Aufträge, Personal und Fahrzeuge kommen auf den Markt.`);
  }
  // 4) Neue Firmen
  const total = firmCount(s);
  const highDemand = demand >= 20 && all.length < LIVE.maxFirms;
  if (s.day >= 28 && total < LIVE.maxFirms && (total < LIVE.minFirms || (highDemand && r() < 0.06)) && r() < (total < LIVE.minFirms ? 0.7 : 1)) startupFirm(s, r, undefined, hooks);
  // 5) Nachwuchs: neue Kräfte, wenn der Markt leergefegt ist
  const freeN = ws.filter((w) => w.employerId === null && !w.retired).length; const alive = ws.filter((w) => !w.retired).length;
  if (freeN < LIVE.freeLow && alive < LIVE.poolSize + 8) {
    const k = rint(r, 1, 2);
    for (let i = 0; i < k; i++) {
      const nxt = ws.reduce((m, w) => Math.max(m, Number(w.id.replace(/^cw_(?:n_)?/, '').replace(/\D/g, '')) || 0), 0) + 1;
      const young = r() < 0.55; const w = makeWorker(r, `cw_n_${nxt}_${s.day}`, s.day, young ? { young: true, qual: r() < 0.5 ? 'GESELLE' : 'QUEREINSTEIGER' } : { qual: 'QUEREINSTEIGER' });
      w.freeSince = s.day; w.workHistory = young && w.qual === 'GESELLE' ? [{ firmName: 'Ausbildungsbetrieb (Azubi)', months: 36, reasonLeft: 'DISMISSED' }] : []; ws.push(w);
    }
  }
  s.cityWorkers = ws.filter((w) => !w.retired || s.day - (w.retiredDay ?? 0) < 60);
  // 5b) v1.45: Stadtteil-Ruf, Empfehlungen, Neueröffnungen, Schließungen
  marketWeekly(s, log);
  // 6) v1.44: Lieferanten – Käufe aller aktiven Firmen, Rabattaktion → Ausverkauf → Insolvenz, Neueröffnung
  const sr = stream(s, 'suppliers');
  supplierWeekly(s, sr, activeFirms(s).map((f) => ({ id: f.id, employees: f.employees, kind: f.kind, tier: f.tier, profile: f.profile, cash: lfs[f.id]?.cash ?? 0 })),
    (kind, icon, title, text, vars, links) => addNews(s, sr, kind, icon, title, text, vars, undefined, links));
}
function foundByForeman(s: GameData, r: Rng, w: CityWorker, from: FirmRef, hooks: LivingHooks) {
  const lf = s.liveFirms![from.id]; closeStint(w, s.day, 'FOUNDED_FIRM'); lf.workerIds = lf.workerIds.filter((x) => x !== w.id); setHeads(s, from, -1);
  startupFirm(s, r, w, hooks);
}
/** Neue Firma: von einem Vorarbeiter gegründet oder von einem lokalen Unternehmer; Personal kommt aus dem freien Pool. */
export function startupFirm(s: GameData, r: Rng, founder: CityWorker | undefined, _hooks?: LivingHooks): WorldFirm | undefined {
  if (!s.setup) return undefined; ensureLiving(s); const ws = s.cityWorkers!;
  let f0 = founder;
  if (!f0) { f0 = ws.filter((w) => w.employerId === null && !w.retired && w.qual !== 'QUEREINSTEIGER').sort((a, b) => avg4(b.stats) - avg4(a.stats))[0]; }
  if (!f0) return undefined;
  const sorg = f0.stats.sorgfalt > 66; const profile: FirmProfile = founder ? (sorg ? 'SPEZIAL' : r() < 0.5 ? 'DUMPING' : 'GROSSOBJEKTE') : (r() < 0.45 ? 'DUMPING' : r() < 0.5 ? 'UNZUVERLAESSIG' : 'SPEZIAL');
  const p = PROFILE[profile]; const crew = ws.filter((w) => w.employerId === null && !w.retired && w.id !== f0!.id).sort((a, b) => avg4(b.stats) - avg4(a.stats)).slice(0, rint(r, 1, 2));
  const wf: WorldFirm = { id: `w_${pid('f', r)}`, name: `${f0.name.split(' ').slice(-1)[0]} ${rpick(r, FIRM_SUFFIX)}`, profile, districtId: s.setup.districts[Math.floor(r() * s.setup.districts.length)].id, foundedDay: s.day, employees: 1 + crew.length + rint(r, 0, 1),
    reputation: clamp(Math.round(p.rep + (r() - 0.5) * 10), 15, 85), priceMultiplier: Math.round((p.price + (r() - 0.5) * 0.06) * 100) / 100, health: rint(r, 72, 90), status: 'AKTIV' };
  s.world.firms.push(wf); s.world.founded += 1; s.liveStartups = (s.liveStartups ?? 0) + 1;
  closeStint(f0, s.day, f0.employerId === null && f0.workHistory.length && f0.workHistory[f0.workHistory.length - 1].reasonLeft !== 'ACTIVE' ? f0.workHistory[f0.workHistory.length - 1].reasonLeft : 'FOUNDED_FIRM');
  const fr = activeFirms(s).find((x) => x.id === wf.id)!; const lf = (s.liveFirms![wf.id] = newLiveFirm(s, fr)); lf.cash = 9000 + rint(r, 0, 6000); lf.founderId = f0.id; lf.founderName = f0.name;
  for (const w of [f0, ...crew]) { w.employerId = wf.id; w.wage = Math.round(marketWage(fr) * 100) / 100; w.listedDay = undefined; w.freeSince = undefined; histOpen(w, wf.name, s.day); lf.workerIds.push(w.id); s.applicants = s.applicants.filter((a) => a.cityWorkerId !== w.id); }
  const d = distOf(s.setup, wf.districtId)?.name ?? 'der Stadt';
  addNews(s, r, 'STARTUP', '🚀', 'Neu am Markt: {firm}', founder ? '{name}, bisher {qual} mit {years} J. Erfahrung, hat sich selbstständig gemacht ({district}, {n} MA).' : '{name} gründet {firm} in {district} ({n} MA) – Profil {profile}.', { firm: wf.name, name: f0.name, qual: QUAL_LABEL[f0.qual], years: Math.floor(f0.experienceMonths / 12), district: d, n: wf.employees, profile: PROFILE[profile].label }, wf.id, [{ label: 'Konkurrenz', tab: 'admin' }]);
  return wf;
}

/** Preisdruck der lebenden Konkurrenz: je gesunder Preisdrücker −1,2 Pkt. Zuschlagschance (max. −4,8), angeschlagene zählen halb; 0 ohne Pool-Zustand. */
export function livingPressure(s: Pick<GameData, 'liveFirms' | 'market' | 'ownedFirms' | 'world'>): number {
  const lfs = s.liveFirms; if (!lfs) return 0; let p = 0;
  for (const f of activeFirms(s as GameData)) { if (!isDumper(f)) continue; const t = lfs[f.id]?.trend; p += t === 'INSOLVENZ' ? 0 : t === 'ANGESCHLAGEN' ? 0.006 : 0.012; }
  return -Math.min(0.048, p);
}
/** Anzeige: Firmenstatus (Trend, Personal aus dem Pool, Gründer). */
export function liveInfo(s: Pick<GameData, 'liveFirms' | 'cityWorkers'>, id: string) {
  const lf = s.liveFirms?.[id]; if (!lf) return undefined;
  const staff = (s.cityWorkers ?? []).filter((w) => w.employerId === id);
  return { lf, staff };
}
export { stream as livingStream };
void generateOffer;
