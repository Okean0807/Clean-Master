/**
 * v1.14 Hardcore-Szenarien & Objektleiter. Der Modus (`GameData.mode`) legt Start-Modifikatoren, Siegbedingungen
 * und Niederlagen fest; `modeTick` (täglich) wertet aus. Objektleiter (`GameData.boss`): Angestellter einer großen Firma
 * mit Bereichsbudget, KPI-Prüfungen und „Vertrauen des Chefs“. Reine Funktionen auf dem Spielzustand (in-place in der Simulation).
 */
import type { GameData } from '../types/state';
import type { Employee } from '../types/game';
import { generateApplicant, applicantToEmployee } from './applicantGenerator';
import { isPublicTender, makeContract } from './tenderEngine';
import { generateOffer } from './jobGenerator';
import { marketRate } from '../data/catalog';
import { releaseWork } from './world';
import { inspectionViolations, MAX_PENDING_EVENTS } from './events';
import { book } from './ledger';
import { chance, clamp, pick, uid, type Rng } from './rng';
import type { WorldFirm } from './worldTypes';

export type ModeId = 'KALTSTART' | 'HAIFISCH' | 'TARIF' | 'HYGIENE' | 'OBJEKTLEITER';
export type ModeStatus = 'RUN' | 'WON' | 'LOST' | 'FREE';
export interface ModeState {
  id: ModeId; startDay: number; status: ModeStatus; endDay?: number; reason?: string; startRep: number; startCash: number; startStrikes: number;
  peakContracts: number; peakStaff: number; histN: number; acknowledged?: boolean;
}
export interface BossKpi { label: string; delta: number }
export interface BossState {
  company: string; companyId: string; bossName: string; trust: number; budget: number; lastReview: number; reviews: number; bonus: number;
  lastEvent: number; lastOrder: number; promoted?: boolean; kpi: BossKpi[]; note: string;
}
export const MODE_INFO: Record<ModeId, { icon: string; label: string; short: string; mods: string[]; goal: string; lose: string }> = {
  KALTSTART: { icon: '🥶', label: 'Kaltstart', short: 'Ohne Polster: 1.500 € Startkasse, magere Ausstattung.', mods: ['Startkasse max. 1.500 €', 'Kraftstoff ×1,35, Fahrzeugverschleiß ×1,5', 'Frühe Kontrolle (Tag 12), Konkurrenz von Anfang an'], goal: '45 Tage ohne Pleite, Kasse mindestens auf Startniveau, Ruf +3, Umsatz > 0.', lose: 'Kasse < 0 beim Monatsabschluss oder tief im Minus.' },
  HAIFISCH: { icon: '🦈', label: 'Haifischbecken', short: 'Aggressive Großfirmen, Preiskampf, Abwerbung.', mods: ['3 große Konkurrenten ab Tag 1', 'Kunden reagieren stärker auf Preis (−6 % Zuschlagschance bei Aufschlag)', 'Abwerbung ×2,2'], goal: '≥ 3 Verträge halten und einen Großauftrag (Ausschreibung) gewinnen – oder die Firma erfolgreich verkaufen.', lose: '3 Stammverträge verloren oder Kasse < −2.000 €.' },
  TARIF: { icon: '✊', label: 'Tarif & Mitbestimmung', short: 'Gewerkschaft, Überstunden, früher Betriebsrat.', mods: ['Gewerkschaftsdruck 55 %, Streikrisiko ×1,5', 'Unmut im Team wächst doppelt so schnell → früher Betriebsrats-Wunsch', 'Zwei Startkräfte im Team'], goal: '≥ 8 Mitarbeiter, aktiver Betriebsrat, kein Streik und 2 Gewinnmonate in Folge.', lose: '2 Streiks, Massenabgang (−3 Kräfte) oder Kasse < 0 beim Monatsabschluss.' },
  HYGIENE: { icon: '🧪', label: 'Hygiene & Null-Fehler', short: 'Spezialobjekte, strenge Normen, teure Fehler.', mods: ['Bußgelder ×2', 'Anspruchsvolle Objekte (RKI, Eco, Lärm, Höhe)', 'Mehr Beschwerden bei Fehlern'], goal: '3 Spezialverträge mit Zufriedenheit ≥ 70 %, keine Bußgelder ≥ 300 €, Ruf ≥ 55.', lose: 'Ruf < 35 oder Kasse < 0 beim Monatsabschluss.' },
  OBJEKTLEITER: { icon: '🧑‍💼', label: 'Objektleiter', short: 'Du führst einen Bereich in einer großen Firma.', mods: ['Bereichsbudget statt Firmenkasse (kein Verkauf, keine Kredite, keine Steuerwahl)', 'KPI-Prüfung jede Woche → „Vertrauen des Chefs“', 'Aufträge von oben, Audits, Versetzungen, Schulungswünsche'], goal: '60 Tage durchhalten mit Vertrauen ≥ 65 % und Ruf ≥ 60.', lose: 'Vertrauen 0 (Kündigung), Streik oder Massenabgang.' },
};
export interface ModeMods { fuel: number; wear: number; priceSens: number; poach: number; strike: number; fine: number; grievance: number; complaint: number }
const NEUTRAL: ModeMods = { fuel: 1, wear: 1, priceSens: 0, poach: 1, strike: 1, fine: 1, grievance: 1, complaint: 1 };
const MODS: Record<ModeId, ModeMods> = {
  KALTSTART: { ...NEUTRAL, fuel: 1.35, wear: 1.5, fine: 1.2 },
  HAIFISCH: { ...NEUTRAL, priceSens: 0.06, poach: 2.2 },
  TARIF: { ...NEUTRAL, strike: 1.5, grievance: 2, fine: 1.2 },
  HYGIENE: { ...NEUTRAL, fine: 2, complaint: 1.5 },
  OBJEKTLEITER: { ...NEUTRAL },
};
export const modeMods = (s: Pick<GameData, 'mode'>): ModeMods => (s.mode && s.mode.status === 'RUN' ? MODS[s.mode.id] : NEUTRAL);
export const modeActive = (s: Pick<GameData, 'mode'>, id?: ModeId) => !!s.mode && s.mode.status === 'RUN' && (!id || s.mode.id === id);
export const isBoss = (s: Pick<GameData, 'boss'>) => !!s.boss;

// ---------- Start ----------
const BOSS_NAMES = ['Frau Dr. Winkler', 'Herr Brandt', 'Frau Köhler', 'Herr Albrecht'];
const BOSS_COMPANIES = ['Nordstern Gebäudeservice AG', 'Rheinwerk Facility GmbH', 'Hanse-Clean Gruppe', 'Metropol Services SE'];
const staffer = (r: Rng, day: number, type: 'VOLLZEIT' | 'TEILZEIT'): Employee => applicantToEmployee(generateApplicant(r, day), type);
const isSpecial = (o: { requiresRki?: boolean; requiresEco?: boolean; requiresHeightCert?: boolean; maxNoiseDb?: number }) => !!(o.requiresRki || o.requiresEco || o.requiresHeightCert || o.maxNoiseDb);

/** Setzt Modus und Startbedingungen (mutiert). Aufruf direkt nach dem Gründen. */
export function initMode(s: GameData, id: ModeId, r: Rng): void {
  const strikes = s.union?.strikes ?? 0;
  s.mode = { id, startDay: s.day, status: 'RUN', startRep: s.reputation, startCash: s.cash, startStrikes: strikes, peakContracts: 0, peakStaff: 0, histN: s.history?.length ?? 0 };
  const dist = s.setup!.districts;
  const bigFirm = (n: string, p: WorldFirm['profile'], emp: number, rep: number, price: number): WorldFirm => ({ id: `w_${uid('f', r)}`, name: n, profile: p, districtId: pick(r, dist).id, foundedDay: -200, employees: emp, reputation: rep, priceMultiplier: price, health: 85, status: 'AKTIV', fleet: Math.ceil(emp / 5) });
  if (id === 'KALTSTART') {
    s.cash = Math.min(s.cash, 1500); s.mode.startCash = s.cash; s.debt = 0;
    s.chemicals = s.chemicals.map((c) => ({ ...c, litersRemaining: Math.round(c.litersRemaining * 0.5) }));
    s.applicants = s.applicants.slice(0, 3);
    s.inspections.push({ id: uid('insp', r), authority: 'ORDNUNGSAMT', dueDay: s.day + 12, prepared: false, followUp: false });
    s.world.firms.push(bigFirm('Fix-Rein UG', 'DUMPING', 6, 48, 0.88)); s.world.founded += 1;
  } else if (id === 'HAIFISCH') {
    s.world.firms.push(bigFirm('Gigant-Clean GmbH', 'GROSSOBJEKTE', 22, 74, 0.93), bigFirm('Blitz-Dumping KG', 'DUMPING', 14, 52, 0.82), bigFirm('Profi-Rein Gruppe', 'GROSSOBJEKTE', 17, 68, 0.97)); s.world.founded += 3;
    for (const f of s.world.firms) s.world.rel[f.id] = -30;
  } else if (id === 'TARIF') {
    s.union = { ...s.union, pressure: 55, relation: 40 };
    for (let i = 0; i < 2; i++) s.employees.push(staffer(r, s.day, i === 0 ? 'VOLLZEIT' : 'TEILZEIT'));
  } else if (id === 'HYGIENE') {
    s.offers = s.offers.map((o, i) => (i < 3 ? { ...o, requiresRki: i === 0 ? true : o.requiresRki, requiresEco: i === 1 ? true : o.requiresEco, maxNoiseDb: i === 2 ? 60 : o.maxNoiseDb } : o));
  } else if (id === 'OBJEKTLEITER') initBoss(s, r);
  s.mode.peakStaff = s.employees.filter((e) => e.employmentType !== 'INHABER').length;
}

function initBoss(s: GameData, r: Rng): void {
  const company = pick(r, BOSS_COMPANIES); const companyId = `w_boss_${uid('b', r)}`;
  s.boss = { company, companyId, bossName: pick(r, BOSS_NAMES), trust: 55, budget: 900, lastReview: s.day, reviews: 0, bonus: 0, lastEvent: s.day, lastOrder: s.day, kpi: [], note: 'Neu im Bereich – die Zentrale beobachtet dich.' };
  s.world.firms.push({ id: companyId, name: company, profile: 'GROSSOBJEKTE', districtId: s.setup!.hqDistrictId, foundedDay: -900, employees: 28, reputation: 72, priceMultiplier: 1, health: 88, status: 'AKTIV', fleet: 6 });
  s.debt = 0; s.cash = 3000; s.founder.monthlyPersonalDraw = 1800; s.ownedFirms = [];
  if (s.setup) s.setup = { ...s.setup, taxStatus: 'KLEINUNTERNEHMER' };
  for (let i = 0; i < 3; i++) s.employees.push(staffer(r, s.day, i === 2 ? 'TEILZEIT' : 'VOLLZEIT'));
  s.chemicals = s.chemicals.map((c) => ({ ...c, litersRemaining: 40 }));
  s.reputation = 62; s.mode!.startRep = 62; s.mode!.startCash = s.cash;
  // Portfolio: 4–6 Objekte in 1–2 Stadtteilen, verteilt auf das Team
  const hq = s.setup!.hqDistrictId; const near = s.setup!.districts.filter((d) => d.id !== hq).sort((a, c) => (s.setup!.travelMatrix[hq]?.[a.id] ?? 99) - (s.setup!.travelMatrix[hq]?.[c.id] ?? 99))[0]?.id;
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER'); const want = 5; s.contracts = [];
  for (let t = 0; t < 120 && s.contracts.length < want; t++) {
    const o = generateOffer(r, s.setup!.districts);
    if (o.isUrgentNotdienst || o.isSubcontractFromCorp || o.frequencyPerWeek === 0 || o.requiresRki || (o.districtId !== hq && o.districtId !== near)) continue;
    const days = [0, 2, 4, 1, 3].slice(0, Math.max(1, Math.min(3, o.frequencyPerWeek)));
    const emp = crew.find((e) => !s.contracts.some((c) => c.assignedEmployeeId === e.id && c.offer.requiredShift === o.requiredShift && c.scheduledDays.some((d) => days.includes(d))) && s.contracts.filter((c) => c.assignedEmployeeId === e.id).length < 2);
    if (!emp) continue;
    const district = s.setup!.districts.find((d) => d.id === o.districtId);
    s.contracts.push(makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: days, effectiveRate: Math.round(marketRate(o, district) * 100) / 100 }));
  }
}

// ---------- Bereichsbudget ----------
export const bossLimit = (s: Pick<GameData, 'boss'>): number => (s.boss ? Math.round(s.boss.budget * (s.boss.trust < 35 ? 0.75 : s.boss.trust >= 80 ? 1.15 : 1) * (s.boss.promoted ? 1.5 : 1)) : Infinity);
export const bossSpent = (s: Pick<GameData, 'monthSupplies'>): number => s.monthSupplies;
export const bossLeft = (s: Pick<GameData, 'boss' | 'monthSupplies'>): number => (s.boss ? Math.max(0, bossLimit(s) - s.monthSupplies) : Infinity);
export const bossAllows = (s: Pick<GameData, 'boss' | 'monthSupplies'>, cost: number): { ok: boolean; message: string } =>
  !s.boss || s.monthSupplies + cost <= bossLimit(s) ? { ok: true, message: '' } : { ok: false, message: `Bereichsbudget überschritten: ${Math.round(bossLeft(s))} € von ${bossLimit(s)} € frei diesen Monat (Ausgabe ${Math.round(cost)} €).` };

// ---------- Fortschritt & Bedingungen ----------
export interface ModeRow { label: string; now: string; target: string; ratio: number; done: boolean }
export interface ModeEval { rows: ModeRow[]; won: boolean; lost: string | null }
const crewOf = (s: GameData) => s.employees.filter((e) => e.employmentType !== 'INHABER');
const revenueSince = (s: GameData, m: ModeState) => s.history.filter((h) => h.day >= m.startDay).reduce((a, h) => a + h.revenue, 0) + s.monthRevenue;
const row = (label: string, now: number, target: number, fmt: (n: number) => string = (n) => String(Math.round(n))): ModeRow => ({ label, now: fmt(now), target: fmt(target), ratio: clamp(now / target, 0, 1), done: now >= target });
const flag = (label: string, ok: boolean, yes = 'ja', no = 'noch nicht'): ModeRow => ({ label, now: ok ? yes : no, target: yes, ratio: ok ? 1 : 0, done: ok });
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
const pct = (n: number) => `${Math.round(n)} %`;

export function evaluateMode(s: GameData, monthClosed = false): ModeEval | null {
  const m = s.mode; if (!m) return null;
  const days = s.day - m.startDay; const crew = crewOf(s);
  const strikes = (s.union?.strikes ?? 0) - m.startStrikes;
  const streak = (() => { let n = 0; for (let i = s.history.length - 1; i >= 0 && s.history[i].day >= m.startDay && s.history[i].profit > 0; i--) n++; return n; })();
  switch (m.id) {
    case 'KALTSTART': {
      const rows = [row('Tage durchgehalten', days, 45), row('Kasse ≥ Startkasse', Math.max(0, s.cash), Math.max(1, m.startCash), eur), row('Ruf +3', Math.max(0, s.reputation - m.startRep), 3, (n) => n.toFixed(1)), flag('Umsatz erzielt', revenueSince(s, m) > 0)];
      const lost = (monthClosed && s.cash < 0) ? 'Kassenriss beim Monatsabschluss: Pflichtausgaben nicht gedeckt.' : s.cash < -1500 ? 'Zahlungsunfähig: die laufenden Pflichtausgaben sind nicht mehr zu bezahlen.' : null;
      return { rows, won: rows.every((x) => x.done), lost };
    }
    case 'HAIFISCH': {
      const big = s.contracts.some((c) => isPublicTender(c.offer) && !c.offer.isSubcontractFromCorp); const exit = !!s.sold;
      const rows = [row('Verträge gehalten', s.contracts.length, 3), flag('Großauftrag (Ausschreibung) gewonnen – oder Firma verkauft', big || exit), row('Tage im Haifischbecken', days, 30)];
      const lost = m.peakContracts >= 4 && s.contracts.length <= m.peakContracts - 3 ? 'Drei Stammverträge an die Konkurrenz verloren.' : s.cash < -2000 || (monthClosed && s.cash < -500) ? 'Preiskrieg und Bußgelder haben dich ins Minus getrieben.' : null;
      return { rows, won: rows.every((x) => x.done) && !lost, lost };
    }
    case 'TARIF': {
      const rows = [row('Mitarbeiter (ohne dich)', crew.length, 8), flag('Betriebsrat aktiv', s.works?.status === 'AKTIV'), flag('Kein Streik seit Start', strikes === 0, 'ja', 'Streik!'), row('Gewinnmonate in Folge', streak, 2)];
      const lost = strikes >= 2 ? 'Zweiter Streik: Schichten sind geplatzt, Kunden springen ab.' : m.peakStaff >= 5 && crew.length <= m.peakStaff - 3 ? 'Massenabgang: das Team ist auseinandergelaufen.' : monthClosed && s.cash < 0 ? 'Kassenriss beim Monatsabschluss.' : null;
      return { rows, won: rows.every((x) => x.done), lost };
    }
    case 'HYGIENE': {
      const special = s.contracts.filter((c) => isSpecial(c.offer) && c.satisfaction >= 70).length;
      const fines = s.ledger.filter((e) => e.cat === 'EVENTS' && e.amount <= -300 && e.day >= m.startDay).length;
      const rows = [row('Spezialverträge (Zufriedenheit ≥ 70 %)', special, 3), flag('Keine Bußgelder ≥ 300 €', fines === 0, 'ja', `${fines}×`), row('Ruf', s.reputation, 55), row('Tage', days, 30)];
      const lost = s.reputation < 35 ? 'Ruf unter 35 %: Spezialkunden kündigen.' : monthClosed && s.cash < 0 ? 'Kein Geld mehr für Zulassungen und Fehlerbehebung.' : s.cash < -1500 ? 'Fehler und Bußgelder haben die Kasse aufgebraucht.' : null;
      return { rows, won: rows.every((x) => x.done), lost };
    }
    case 'OBJEKTLEITER': {
      const b = s.boss; const trust = b?.trust ?? 0;
      const rows = [row('Tage im Amt', days, 60), row('Vertrauen des Chefs', trust, 65, pct), row('Ruf', s.reputation, 60)];
      const lost = trust <= 0 ? `${b?.bossName ?? 'Die Zentrale'} hat dir gekündigt: kein Vertrauen mehr.` : strikes >= 1 ? 'Streik im Bereich: fristlose Versetzung durch die Zentrale.' : m.peakStaff >= 4 && crew.length <= m.peakStaff - 3 ? 'Massenabgang im Team – die Zentrale zieht dich ab.' : null;
      return { rows, won: rows.every((x) => x.done), lost };
    }
  }
}

type Log = (type: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', text: string) => void;
/** Täglich (am Tageswechsel): Spitzenwerte, Objektleiter-Mechanik, Sieg/Niederlage. */
export function modeTick(s: GameData, r: Rng, log: Log): void {
  const m = s.mode; if (!m) return;
  if (m.status !== 'RUN') return;
  m.peakContracts = Math.max(m.peakContracts, s.contracts.length); m.peakStaff = Math.max(m.peakStaff, crewOf(s).length);
  if (m.id === 'OBJEKTLEITER' && s.boss) bossTick(s, r, log);
  if (m.id === 'HYGIENE' && s.day % 7 === 0) { const need = s.offers.filter((o) => isSpecial(o)).length; if (need < 2) { const o = pick(r, s.offers); if (o) { o.requiresRki = o.requiresRki || chance(r, 0.5); o.requiresEco = o.requiresEco || !o.requiresRki; } } }
  const monthClosed = (s.history?.length ?? 0) > m.histN; if (monthClosed) m.histN = s.history.length;
  const ev = evaluateMode(s, monthClosed); if (!ev) return;
  if (ev.lost) { m.status = 'LOST'; m.endDay = s.day; m.reason = ev.lost; s.gameOver = ev.lost; log('DANGER', `${MODE_INFO[m.id].icon} ${MODE_INFO[m.id].label}: Niederlage – ${ev.lost}`); }
  else if (ev.won) { m.status = 'WON'; m.endDay = s.day; m.reason = MODE_INFO[m.id].goal; s.victory = `${MODE_INFO[m.id].label} geschafft!`; log('SUCCESS', `🏆 ${MODE_INFO[m.id].label}: Sieg! ${MODE_INFO[m.id].goal}`); }
}

// ---------- Objektleiter ----------
function bossTick(s: GameData, r: Rng, log: Log): void {
  const b = s.boss!; const cut = (d: number, label: string, list: BossKpi[]) => { if (d) list.push({ label, delta: Math.round(d * 10) / 10 }); };
  if (s.day - b.lastReview >= 7) {
    b.lastReview = s.day; b.reviews += 1; const kpi: BossKpi[] = [];
    const sat = s.contracts.length ? s.contracts.reduce((a, c) => a + c.satisfaction, 0) / s.contracts.length : 50;
    cut(clamp((sat - 70) / 6, -4, 4), `Kundenzufriedenheit Ø ${Math.round(sat)} %`, kpi);
    const compl = s.events.filter((e) => e.kind === 'COMPLAINT').length; cut(-Math.min(3, compl), `${compl} offene Beschwerde(n)`, kpi);
    const viol = inspectionViolations(s, 'ZOLL_SCHWARZARBEIT').violations.length; cut(-Math.min(4, viol * 2), viol ? `${viol} Verstoß/Verstöße gegen Stundennormen (Minijob/Arbeitszeit)` : '', kpi);
    const over = s.monthSupplies > bossLimit(s); cut(over ? -3 : 0.5, over ? 'Bereichsbudget überschritten' : 'Budget eingehalten', kpi);
    cut(s.reputation >= 70 ? 1 : s.reputation < 50 ? -2 : 0, `Ruf ${Math.round(s.reputation)} %`, kpi);
    cut(s.cash < 0 ? -3 : 0, 'Bereichskasse im Minus', kpi);
    const crew = crewOf(s); const tired = crew.filter((e) => e.exhaustion >= 85).length; cut(-Math.min(2, tired), tired ? `${tired} überlastete Kraft/Kräfte` : '', kpi);
    const total = Math.round(kpi.reduce((a, k) => a + k.delta, 0) * 10) / 10;
    b.trust = clamp(Math.round((b.trust + total) * 10) / 10, 0, 100); b.kpi = kpi.filter((k) => k.label);
    if (total >= 3 && b.trust >= 65) { const prem = 120; b.bonus += prem; b.note = `${b.bossName}: „Starke Woche – Prämie ${prem} € vorgemerkt.“`; if (b.trust >= 85 && s.applicants.length < 4) { s.applicants.push(generateApplicant(r, s.day)); b.note += ' Zusätzlicher Bewerber freigegeben.'; } }
    else if (total <= -3) b.note = `${b.bossName}: „So geht das nicht weiter – Zahlen verbessern.“`;
    else b.note = `${b.bossName}: „Solide, aber da ist noch Luft.“`;
    if (b.trust < 35) b.note += ' Budget gekürzt (−25 %).';
    log(total >= 0 ? 'INFO' : 'WARNING', `🧑‍💼 Wochenprüfung: Vertrauen ${Math.round(b.trust)} % (${total >= 0 ? '+' : ''}${total}).`);
  }
  if (s.day - b.lastOrder >= 14) { b.lastOrder = s.day; const n = releaseWork(s, r, b.company, 1, 0); if (n) log('INFO', `📋 ${b.company}: neuer Auftrag von oben im Aufträge-Tab (🔥).`); }
  if (s.day - b.lastEvent >= 4 && s.day - (s.mode?.startDay ?? 0) >= 3 && s.events.length < MAX_PENDING_EVENTS && chance(r, 0.18)) { b.lastEvent = s.day; bossEvent(s, r, log); }
}

function bossEvent(s: GameData, r: Rng, log: Log): void {
  const b = s.boss!; const crew = crewOf(s); const emp = crew.length ? pick(r, crew) : undefined;
  const kind = pick(r, ['TRANSFER', 'AUDIT', 'TRAINING', 'NORM'] as const);
  const ev = { id: uid('ev', r), kind: 'BOSS' as const, bossEvent: kind, createdDay: s.day, expiresDay: s.day + 4, employeeId: emp?.id };
  const district = s.setup!.districts.find((d) => d.id !== s.setup!.hqDistrictId)?.name ?? 'Nachbarbezirk';
  if (kind === 'TRANSFER') s.events.push({ ...ev, title: 'Versetzung: Crew für fremdes Objekt', text: `${b.bossName}: „Im Bereich ${district} ist eine Crew ausgefallen. Schick jemanden hin – heute noch.“`, options: [{ id: 'GO', label: 'Crew schicken', hint: 'Vertrauen +4, Team erschöpft (+15), Kunde wartet' }, { id: 'ONE', label: 'Eine Kraft schicken', hint: 'Vertrauen +1, Moral −3' }, { id: 'NO', label: 'Ablehnen', hint: 'Vertrauen −5, Team bleibt entlastet' }] });
  else if (kind === 'AUDIT') s.events.push({ ...ev, title: 'Qualitätsaudit beim Kunden', text: `Ein Großkunde der Firma prüft deinen Bereich vor Ort (${district}). ${b.bossName} erwartet ein sauberes Ergebnis.`, options: [{ id: 'PREP', label: 'Vorbereiten (120 €)', hint: 'Bessere Chance auf „bestanden“' }, { id: 'OPEN', label: 'Normal antreten', hint: 'Ergebnis hängt von Zufriedenheit und Ruf ab' }] });
  else if (kind === 'TRAINING') s.events.push({ ...ev, title: `Schulungswunsch: ${emp?.name ?? 'Mitarbeiter'}`, text: `${emp?.name ?? 'Eine Kraft'} möchte einen Weiterbildungskurs besuchen.`, options: [{ id: 'PAY', label: 'Aus Bereichsbudget zahlen (150 €)', hint: 'Moral +8, Treue +5, Vertrauen +1' }, { id: 'BOSS', label: 'Bei der Zentrale beantragen', hint: '60 % Zusage kostenlos, sonst Moral −6' }, { id: 'LATER', label: 'Vertrösten', hint: 'Moral −4' }] });
  else s.events.push({ ...ev, title: 'Streit um Zeitnorm', text: `${emp?.name ?? 'Das Team'} beschwert sich: Die Zentrale hat die Zeitnorm für ein Objekt zu knapp angesetzt.`, options: [{ id: 'ESCALATE', label: 'Gegenüber der Zentrale eskalieren', hint: 'Moral +6, Vertrauen −3' }, { id: 'ABSORB', label: 'Team arbeitet mit Mehraufwand', hint: 'Erschöpfung +8, Vertrauen +1' }, { id: 'MIX', label: 'Mit dem Kunden nachverhandeln', hint: 'Zufriedenheit −2, Moral +3' }] });
  log('INFO', `🧑‍💼 ${b.bossName}: neue Entscheidung (Ereignisse-Tab).`);
}

/** Auflösung der Objektleiter-Ereignisse (wird aus events.resolveEvent gerufen; mutiert `s`, gibt Teilbeschreibungen). */
export function resolveBossEvent(s: GameData, evKind: string, opt: string, emp: Employee | undefined, r: Rng, parts: string[], cash: (d: number) => void, expired: boolean): void {
  const b = s.boss; if (!b) return;
  const trust = (d: number) => { b.trust = clamp(b.trust + d, 0, 100); parts.push(`Vertrauen ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const morale = (d: number, who = emp) => { if (who) who.morale = clamp(who.morale + d, 0, 100); parts.push(`Moral ${d >= 0 ? '+' : '−'}${Math.abs(d)}`); };
  const tired = (d: number, who = emp) => { if (who) who.exhaustion = clamp(who.exhaustion + d, 0, 100); parts.push(`Erschöpfung +${d}`); };
  const o = expired ? (evKind === 'AUDIT' ? 'OPEN' : evKind === 'TRANSFER' ? 'NO' : evKind === 'TRAINING' ? 'LATER' : 'ABSORB') : opt;
  const crew = crewOf(s);
  if (evKind === 'TRANSFER') {
    if (o === 'GO') { trust(4); for (const e of crew) e.exhaustion = clamp(e.exhaustion + 15, 0, 100); parts.push('Team +15 Erschöpfung'); const c = s.contracts[0]; if (c) c.satisfaction = clamp(c.satisfaction - 3, 0, 100); }
    else if (o === 'ONE') { trust(1); morale(-3); } else trust(-5);
  } else if (evKind === 'AUDIT') {
    if (o === 'PREP') cash(-120);
    const sat = s.contracts.length ? s.contracts.reduce((a, c) => a + c.satisfaction, 0) / s.contracts.length : 50;
    const score = sat * 0.6 + s.reputation * 0.4 + (o === 'PREP' ? 10 : 0) + (r() - 0.5) * 16;
    if (score >= 68) { trust(6); s.reputation = clamp(s.reputation + 1, 0, 100); parts.push('Audit bestanden, Ruf +1'); } else { trust(-7); s.reputation = clamp(s.reputation - 1, 0, 100); parts.push('Audit nicht bestanden, Ruf −1'); }
    if (expired) trust(-2);
  } else if (evKind === 'TRAINING') {
    if (o === 'PAY') { cash(-150); b.bonus += 0; if (emp) emp.loyalty = clamp(emp.loyalty + 5, 0, 100); morale(8); trust(1); }
    else if (o === 'BOSS') { if (chance(r, 0.6)) { parts.push('Zentrale bewilligt kostenlos'); morale(8); if (emp) emp.loyalty = clamp(emp.loyalty + 4, 0, 100); } else { parts.push('Zentrale lehnt ab'); morale(-6); } trust(-1); }
    else morale(-4);
  } else {
    if (o === 'ESCALATE') { morale(6); trust(-3); for (const e of crew) e.morale = clamp(e.morale + 3, 0, 100); }
    else if (o === 'MIX') { const c = s.contracts[0]; if (c) c.satisfaction = clamp(c.satisfaction - 2, 0, 100); morale(3); }
    else { tired(8); trust(1); }
  }
}

// ---------- Abschluss ----------
export type FinishChoice = 'FREE' | 'PROMOTION' | 'OWN';
/** Sieg/Niederlage abschließen: weiterspielen (freie Spielweise), Beförderung oder eigene Firma (Objektleiter). Mutiert. */
export function finishMode(s: GameData, choice: FinishChoice): { ok: boolean; message: string } {
  const m = s.mode; if (!m) return { ok: false, message: 'Kein Szenario aktiv.' };
  if (m.status !== 'WON' && m.status !== 'LOST') return { ok: false, message: 'Das Szenario läuft noch.' };
  const won = m.status === 'WON';
  m.acknowledged = true;
  if (choice === 'PROMOTION' && s.boss && won) { s.boss.promoted = true; s.boss.note = 'Bereichsleiter: Budget +50 %, mehr Verantwortung.'; m.status = 'FREE'; return { ok: true, message: 'Befördert zum Bereichsleiter – du spielst im Amt weiter.' }; }
  if (choice === 'OWN' && s.boss && won) {
    const bonus = Math.round(s.boss.bonus); const company = s.boss.company; s.boss = undefined;
    if (bonus > 0) { s.cash += bonus; book(s, 'BONUS', bonus, `Abfindung & Prämien (${company})`); }
    m.status = 'FREE'; s.debt = 0; s.founder.monthlyPersonalDraw = Math.max(1100, s.founder.monthlyPersonalDraw);
    return { ok: true, message: `Eigene Firma eröffnet – ${bonus.toLocaleString('de-DE')} € Prämien als Startkapital.` };
  }
  m.status = 'FREE'; s.gameOver = null;
  return { ok: true, message: 'Du spielst in freier Spielweise weiter (ohne Szenario-Regeln).' };
}
