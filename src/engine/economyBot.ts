/** Wirtschafts-Bot: spielt eine "vernünftige, nicht optimale" Strategie, um die Ökonomie über mehrere Seeds zu messen. */
import { maintWarned, serviceVehicleEngine, serviceMachineEngine } from './maintenance';
import { distOf } from './cityBind';
import { rescueContract } from './retention';
import { rateIdx, canAskPrice, requestPriceAdjust, answerPriceCounter } from './livingMarket';
import { firmCount } from './livingWorld';
import { supplierSummary } from './livingSuppliers';
import { initMode, type ModeId } from './hardcore';
import { initialTax } from './tax';
import { initialSuppliers } from './suppliers';
import { initialWorks } from './betriebsrat';
import type { Applicant, ChemicalBrandId, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { CAPITAL_TIERS, CHEM_STARTER_LITERS, CHEMICAL_BY_ID, HQ_PREMISES, marketRate, recommendedPh } from '../data/catalog';
import { generateCity } from './cityGenerator';
import { defaultScheduleDays, generateOffer } from './jobGenerator';
import { mustMissing } from './serviceReq';
import { applicantToEmployee, founderAsEmployee, generateApplicant } from './applicantGenerator';
import { advanceShift, chemLitersNeeded, ECON, estimateHours } from './simulation';
import { monthlyCosts, runway } from './insights';
import { book, supplyNote } from './ledger';
import { buyGear, initialGear, stockKey, CLOTH_COLORS, type GearCat } from './gear';
import { isPublicTender, makeContract, quickBidWinProbability } from './tenderEngine';
import { autoPolicy, resolveEvent } from './events';
import { subNeeds, candidatesFor, setSubstitute } from './dispatch';
import { mulberry32, type Rng } from './rng';
import { terminate, terminationOptions } from './staffOps';
import { initialWorld } from './worldTypes';
import { autoAction, resolveMessage } from './comms';
import { acceptChallenge, skipChallenge } from './challenges';
import { resolveCounter } from './counterOffers';
import { initialComms } from './commsCore';
import { initialUnion } from './union';
import { initialCrew } from './crew';

export interface EconomyResult {
  /** v1.33: Inventar-Bilanz des Bots (Ausgaben, Leitern, Mopps, Tücher im Lager am Ende) */
  gear?: { spent: number; ladders: number; mops: number; cloths: number };
  /** v1.43: Lebendige Welt am Ende des Laufs */
  sup?: ReturnType<typeof supplierSummary> & { newsKinds: Record<string, number>; detail: { id: string; tier: string; status: string; ratio: number }[] };
  living?: { firms: number; maxFirms: number; minFirms: number; insolvencies: number; startups: number; free: number; pool: number; news: number; lots: number };
  /** v1.30: größte Abweichung der Monats-Überleitung (Rundung & Sonstiges), € */
  reconMax?: number;
  seed: number;
  days: number;
  gameOver: string | null;
  gameOverDay: number | null;
  modeStatus?: string; modeDay?: number; modeReason?: string; trust?: number;
  finalCash: number;
  minCash: number;
  daysBelow1000: number;
  revenue: number; // netto eingegangen
  profit: number; // Summe Monatsergebnisse (nach Steuern, vor Privatentnahme-Abzug in der Kasse)
  lastMonthProfit: number;
  reputation: number;
  contracts: number;
  employees: number;
  lines: Record<string, number>; // Summe je Kostenart über alle Monate
  months: { revenue: number; profit: number }[];
}

export function newEconomyState(seed: number): { s: GameData; r: Rng } {
  const r = mulberry32(seed);
  const city = generateCity(r);
  const tier = CAPITAL_TIERS.MITTELWEG;
  const premise = 'GEWERBE_BOX' as const;
  const s: GameData = {
    setup: { scenarioId: 'FREIES_SPIEL', companyName: 'Bot GmbH', founderName: 'Bot', hasAusbildung: true, hasExperience: false, capitalTier: 'MITTELWEG', germanLevel: 'B2_C1', taxStatus: 'REGELBESTEUERUNG', hqDistrictId: 'd0', hqPremiseType: premise, ...city },
    hq: { hqDistrictId: 'd0', premiseType: premise, installedUpgrades: [] },
    day: 0, shift: 'FRUEH', weather: 'SONNE', cash: tier.cash - HQ_PREMISES[premise].baseRent * 2, debt: tier.debt, reputation: 40,
    vatLiability: 0, monthRevenue: 0, monthMarketing: 0, monthSupplies: 0, areaSpent: 0,
    founder: { monthlyPersonalDraw: 1800, stressLevel: 20, familyHappiness: 70 },
    employees: [founderAsEmployee('Bot', true, false, true)],
    applicants: Array.from({ length: 5 }, () => generateApplicant(r, 0)),
    offers: Array.from({ length: 6 }, () => generateOffer(r, city.districts)), contracts: [], invoices: [], zusatz: [], poaching: [], customers: {},
    chemicals: (['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((p) => ({ brandId: 'KIEFER' as ChemicalBrandId, phGroup: p, litersRemaining: CHEM_STARTER_LITERS })),
    machines: [], tender: null, ownedFirms: [], market: {}, events: [], eventHistory: [], inspections: [], counters: [], ledger: [], monthTravelWages: 0, routeMode: 'AUTO', routeOrder: [], monthRouteMin: 0, packMode: 'AUTO', loadouts: {}, teamClimate: 60, shiftResults: [], world: initialWorld(), comms: initialComms(), training: [], union: initialUnion(), crew: initialCrew(), crews: [], suppliers: initialSuppliers(), works: initialWorks(), history: [], sold: null, founderFace: null, renewals: [], tax: initialTax(), goals: {}, guidance: 'AUTO', marketing: [], officeStaff: [],
    fleet: [{ id: 'privat', dealerName: 'Privat', modelName: 'Privat-PKW (Kombi)', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, acquisitionType: 'BUY', buyPrice: 0, monthlyLease: 0, dailyFuel: 12, condition: 60 }],
    log: [], lastReport: null, gameOver: null,
  };
  s.monthStartCash = s.cash;
  return { s, r };
}

const avgStat = (a: Applicant) => Object.values(a.hiddenStats).reduce((x, y) => x + y, 0) / 8;

/** Eine "Tagesentscheidung" des Bots (vor der Frühschicht). */
function botDecisions(s: GameData, r: Rng, state: { missedForCapacity: number; lastHireDay?: number; lastBreak?: number; lastMonth?: number; trough?: number; profits?: number[]; lastCut?: number }) {
  const premiseMax = HQ_PREMISES[s.hq!.premiseType].maxContracts;
  // v1.58.1: Liquiditäts-Disziplin wie ein vorsichtiger Spieler – Privatentnahme auf das Minimum, solange die Kasse dünn ist (Hysterese), sonst Standard.
  if (!s.boss) {
    const lp = s.lastReport ? s.lastReport.profit : 0;
    // v1.58.2: Tiefpunkt nach dem letzten Monatsabschluss merken – vor dem Abschluss ist die Kasse durch eingegangene Rechnungen hoch, danach folgen Löhne/USt/Tilgung/Entnahme auf einmal.
    if (s.lastReport && s.lastReport.month !== state.lastMonth) { state.lastMonth = s.lastReport.month; state.trough = s.cash; state.profits = [...(state.profits ?? []), s.lastReport.profit].slice(-3); }
    const ref = Math.min(s.cash, state.trough ?? s.cash);
    const want = ref < -1500 ? 0 : ref < 800 ? 500 : s.cash > 6500 && ref > 1500 ? 1800 : ref < 3000 ? 1100 : Math.max(900, Math.min(1800, Math.round((lp + 900) / 100) * 100));
    s.founder.monthlyPersonalDraw = want;
  }
  // v1.58.2: Gesundschrumpfen wie ein vorsichtiger Spieler – nach zwei Verlustmonaten in Folge bei dünner Kasse die schwächste Auslastung ordentlich kündigen (Fristen/Anhörung über die Engine), höchstens alle 60 Tage, nie die letzte Kraft.
  if (!s.boss) {
    const crewE = s.employees.filter((e) => e.employmentType !== 'INHABER' && e.leavesDay === undefined);
    const pf = state.profits ?? [];
    if (crewE.length >= 2 && pf.length >= 2 && pf[pf.length - 1] < 0 && pf[pf.length - 2] < 0 && Math.min(s.cash, state.trough ?? s.cash) < 1500 && s.day - (state.lastCut ?? -99) >= 60) {
      const load = (id: string) => s.contracts.filter((c) => c.assignedEmployeeId === id).length;
      const weakest = [...crewE].sort((a, b) => load(a.id) - load(b.id) || a.morale - b.morale)[0];
      const o = terminationOptions(s, weakest).find((x) => x.kind === 'PROBEZEIT' && x.allowed) ?? terminationOptions(s, weakest).find((x) => x.kind === 'ORDENTLICH' && x.allowed);
      if (o && terminate(s, weakest.id, o.kind).ok) state.lastCut = s.day;
    }
  }
  // v1.58.1: Auszeit bei hohem Stress (wie der Hinweis im Spiel empfiehlt): −15 % Stress, +5 Familie, höchstens alle 10 Tage (Ausfalltag nicht modelliert)
  if (!s.boss && s.founder.stressLevel > 70 && s.day - (state.lastBreak ?? -99) >= 10) { s.founder.stressLevel = Math.max(0, s.founder.stressLevel - 15); s.founder.familyHappiness = Math.min(100, s.founder.familyHappiness + 5); state.lastBreak = s.day; }
  // Ereignisse: Standard-Strategie des Bots (Beschwerde → Entgegenkommen, Kontrolle → kooperieren)
  for (const e of [...s.events]) Object.assign(s, resolveEvent(s, e.id, autoPolicy(e), r).state);
  // v1.39: Vertretung für heute/morgen (wie ein Spieler im Kalender): beste verfügbare Person ohne Regelverstoß
  for (const n of subNeeds(s, s.day, 2)) { const cand = candidatesFor(s, n.contract.id, n.day, [n.emp.id]).find((c) => !c.err && !c.absent); if (cand) setSubstitute(s, n.contract.id, n.day, cand.emp.id); }
  // v1.53: Wartung bei Vorwarnung (wie ein vorsichtiger Spieler), sonst drohen Ausfälle
  for (const v of s.fleet) if (maintWarned(s, v.id) && s.cash > 1500) serviceVehicleEngine(s, v.id);
  for (const m of s.machines) if (maintWarned(s, m.id) && s.cash > 2500) serviceMachineEngine(s, m.id);
  // v1.45: nach der Indexierung am 1. Januar moderate Preisanpassung (+4 %) bei Bestandskunden, gegen die höhere Mindestlohn-Basis; Gegenvorschläge annehmen
  for (const c of s.contracts) { if (c.churn && c.churn.tries < 2 && s.cash > 1500) rescueContract(s, c.id, 'REDO'); }
  for (const c of s.contracts) { if (c.priceCounter) answerPriceCounter(s, c.id, true); else if (s.macroEconomy?.lastIndexDay !== undefined && s.day - s.macroEconomy.lastIndexDay <= 14 && canAskPrice(s, c).ok) requestPriceAdjust(s, c.id, 4); }
  // v1.29: Herausforderungen nach Regel (nur mit Puffer: Kasse, Team); Gegenangebote über die Engine (Kompromiss)
  { const cur = s.challenge?.current;
    if (cur?.status === 'OFFER') {
      const crewN = s.employees.filter((e) => e.employmentType !== 'INHABER').length;
      const okRule = !(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BOT_NO_CH && s.cash > 3000 && (cur.id === 'MATERIAL' || cur.id === 'PRUEFWELLE' || crewN >= 3);
      if (okRule) acceptChallenge(s, (c) => chemLitersNeeded(s, c.offer, c.selectedBrand)); else skipChallenge(s);
    }
    if (!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BOT_NO_CO) for (const co of [...(s.counters ?? [])]) { const res = resolveCounter(s, co.id, 'COMPROMISE', r); if (!('error' in res)) Object.assign(s, res.state); } }
  // v1.7: Nachrichten (Team, Firmen, Gewerkschaft) – der Bot wählt jeweils die gute Standard-Aktion
  for (const m of [...(s.comms?.inbox ?? [])]) { const act = autoAction(m); if (m.actions.length && act) Object.assign(s, resolveMessage(s, m.id, act, r).state); }
  // Chemie nachkaufen (bedarfsorientiert, nie Notkauf nötig)
  for (const c of s.contracts) {
    const need = chemLitersNeeded(s, c.offer, c.selectedBrand);
    const st = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh);
    const have = st?.litersRemaining ?? 0;
    if (have < need * 4) {
      const packs = Math.max(1, Math.ceil((need * 8 - have) / 10));
      const cost = CHEMICAL_BY_ID[c.selectedBrand].pricePer10L * packs;
      if (s.cash > cost + 300) {
        s.cash -= cost; supplyNote(s, cost); book(s, 'CHEMICALS', -cost);
        if (st) st.litersRemaining += packs * 10; else s.chemicals.push({ brandId: c.selectedBrand, phGroup: c.selectedPh, litersRemaining: packs * 10 });
      }
    }
  }
  botGear(s);
  // Abwerbung: immer Preis anpassen
  for (const p of [...s.poaching]) {
    const c = s.contracts.find((x) => x.id === p.contractId);
    if (c) { c.agreedHourlyRateNet = Math.round(c.agreedHourlyRateNet * (1 - p.discountOfferedPercent / 100) * 100) / 100; c.clientLoyalty = Math.min(100, c.clientLoyalty + 25); }
    s.poaching = s.poaching.filter((x) => x.id !== p.id);
  }
  // Zusatzaufträge annehmen
  for (const z of [...s.zusatz]) {
    const c = s.contracts.find((x) => x.id === z.contractId);
    const e = s.employees.find((x) => x.id === c?.assignedEmployeeId);
    if (!c || !e) continue;
    const vat = s.setup!.taxStatus === 'REGELBESTEUERUNG' ? z.payoutNet * 0.19 : 0;
    s.invoices.push({ id: `zi${z.id}`, clientName: z.clientName, amountNet: z.payoutNet, vatAmount: vat, dueDay: s.day + 14, segment: c.offer.segment });
    e.monthlyEarningsGross += z.hoursNeeded * e.hourlyGross; e.monthlyHoursWorked += z.hoursNeeded;
    s.zusatz = s.zusatz.filter((x) => x.id !== z.id);
  }
  // Angebote
  for (const o of [...s.offers].sort((a, b) => b.areaM2 - a.areaM2)) {
    if (s.contracts.length >= premiseMax) break;
    if (s.lastReport && s.lastReport.profit < -300 && s.cash < 6000 && s.contracts.length >= 6) break; // v1.28: kein weiteres Wachstum im Verlust bei dünner Kasse
    if (o.isUrgentNotdienst || o.requiresHeightCert || isPublicTender(o)) continue;
    if (o.seasonal || o.tpl) continue; // v1.53: der Bot nutzt Saison-Anfragen nicht (Balance unberührt)
    if (mustMissing(s, o.serviceType).length) continue; // v1.41: ohne Pflichtausstattung kein Angebot (wie ein vorsichtiger Spieler)
    const days = o.frequencyPerWeek === 0 ? [] : defaultScheduleDays(o.frequencyPerWeek);
    const freeAll = s.employees.filter((e) => !s.contracts.some((c) => c.assignedEmployeeId === e.id && c.offer.requiredShift === o.requiredShift && c.scheduledDays.some((d) => days.includes(d))) && (!o.requiresRki || e.certificates.includes('RKI')));
    // v1.58.1: Wochenstunden je Person begrenzen (wie ein vorsichtiger Disponent): Inhaber/Vollzeit 45, Teilzeit 25, Minijob 11 h – sonst Lohn-Spitze vor dem Zahlungsziel
    const WK_CAP: Record<string, number> = { INHABER: 45, VOLLZEIT: 45, VORARBEITER: 45, TEILZEIT: 25, MINIJOB: 11 };
    const weekH = (id: string) => s.contracts.filter((c) => c.assignedEmployeeId === id).reduce((a, c) => a + c.estimatedHoursPerVisit * c.scheduledDays.length, 0);
    const newH = estimateHours(o, undefined) * days.length;
    const free = freeAll.filter((e) => weekH(e.id) + newH <= (WK_CAP[e.employmentType] ?? 25));
    if (free.length === 0) { state.missedForCapacity++; continue; }
    const emp = [...free].sort((a, b) => b.stats.sorgfalt - a.stats.sorgfalt)[0];
    const brandId: ChemicalBrandId = o.requiresRki ? 'ECOLAB_MED' : o.requiresEco ? 'OEKOFROSCH' : 'KIEFER';
    const ph = recommendedPh(o.surface);
    const market = marketRate(o, distOf(s.setup, o.districtId)) * rateIdx(s);
    const rate = Math.round(market * 0.97 * 100) / 100;
    s.offers = s.offers.filter((x) => x.id !== o.id);
    if (r() > quickBidWinProbability(s, o, rate)) continue;
    s.contracts.push(makeContract(s, o, { pricingPackage: 'BASIS', brandId, phGroup: ph, employeeId: emp.id, machineId: null, scheduledDays: days, effectiveRate: rate }));
  }
  // Einstellen, wenn Kapazität fehlt und Geld da ist (Teilzeit, bester Bewerber nach Sorgfalt/Preis)
  const monthFrac = Math.max(1, (s.day % 30) + 1) / 30;
  const crew = s.employees;
  const projectedHours = crew.reduce((a, e) => a + e.monthlyHoursWorked, 0) / monthFrac / crew.length;
  if (state.missedForCapacity >= 2 && s.applicants.length && s.day - (state.lastHireDay ?? -99) >= 27 && botShouldHire(s, state.missedForCapacity)) { // v1.58.1: höchstens eine Einstellung je 30 Tage – erst die Wirkung abwarten (Garantiestunden, Zahlungsziele)
    state.lastHireDay = s.day;
    const best = [...s.applicants].sort((a, b) => avgStat(b) / b.desiredHourlyGross - avgStat(a) / a.desiredHourlyGross)[0];
    const hired = applicantToEmployee(best, 'TEILZEIT');
    hired.id = `emp_bot${s.employees.length}_${s.day}_${Math.floor(r() * 1e6)}`;
    s.employees.push(hired);
    s.applicants = s.applicants.filter((a) => a.id !== best.id);
    state.missedForCapacity = 0;
  }
}


/**
 * v1.33: Bot kauft Basis-Inventar (günstigstes Produkt je Kategorie, Tücher je Farbe) und Leitern, sobald das Geschäft wächst
 * (≥ 4 Verträge, Puffer in der Kasse). Menge wächst mit der Zahl der Objekte (je 6 Verträge ein weiterer Satz). Journal = Kasse über `book`.
 */
export function botGear(s: GameData): void {
  if (s.contracts.length < 4 || s.day % 7 !== 0) return;
  if (s.cash < 6000) return;
  s.gear ??= initialGear(s.day);
  const g = s.gear; const sets = 1 + Math.floor(s.contracts.length / 6);
  const cheapest = (cat: GearCat) => g.products.filter((p) => p.cat === cat && !g.banned?.[p.id]).sort((a, b) => a.price / a.pack - b.price / b.pack)[0];
  const stockOf = (id: string, color?: (typeof CLOTH_COLORS)[number]) => g.stock[stockKey(id, color)] ?? 0;
  const ledger = (cat: 'GEAR', amount: number, label: string) => book(s, cat, amount, label);
  const needs: GearCat[] = ['MOP', 'BUCKET', 'BROOM'];
  if (s.contracts.some((c) => c.offer.serviceType === 'GLAS' || c.offer.serviceType === 'FASSADE_SOLAR')) needs.push('LADDER', 'SQUEEGEE');
  for (const cat of needs) { const p = cheapest(cat); if (p && stockOf(p.id) < sets && s.cash > 4000) buyGear(s, p.id, 1, undefined, ledger); }
  const cl = cheapest('CLOTH');
  if (cl) for (const col of CLOTH_COLORS) if (stockOf(cl.id, col) < 4 * sets && s.cash > 4000) buyGear(s, cl.id, 1, col, ledger);
}

/** v1.12: Einstellung nur bei echter Auslastung, tragbarer Lohnsumme und ausreichender Liquidität (kein Vorrats-Personal). */
export function botShouldHire(s: GameData, missed: number): boolean {
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER'); if (s.employees.length >= 7) return false;
  const monthFrac = Math.max(1, (s.day % 30) + 1) / 30;
  const hours = s.employees.reduce((a, e) => a + e.monthlyHoursWorked, 0) / monthFrac;
  const capacity = crew.reduce((a, e) => a + Math.max(ECON.guaranteedHours[e.employmentType] ?? 0, e.employmentType === 'MINIJOB' ? 40 : 80), 0) + 120; // Inhaber ≈ 120 h
  const util = hours / Math.max(1, capacity);
  const underused = crew.filter((e) => e.employmentType !== 'MINIJOB' && e.monthlyHoursWorked / monthFrac < (ECON.guaranteedHours[e.employmentType] || 60) * 0.6).length;
  const costs = monthlyCosts(s); const rw = runway(s);
  const lastProfit = s.lastReport?.profit ?? 0;
  const perHead = costs / Math.max(1, s.employees.length);
  const revPerHead = (s.contracts.reduce((a, c) => a + c.agreedHourlyRateNet * c.estimatedHoursPerVisit * c.scheduledDays.length * 4.3, 0)) / Math.max(1, s.employees.length);
  return missed >= 2 && util >= 0.5 && underused <= 2 && rw.level !== 'KRITISCH' && s.cash > Math.max(5500, costs * 1.5) && (!!s.lastReport && lastProfit > (crew.length === 0 ? -500 : 0)) && (crew.length === 0 || revPerHead > perHead * 0.9); // v1.28: vorsichtiger – nur bei positivem Vormonat
}

/** v1.28: Der Bot ist je Seed reproduzierbar – auch Stellen mit `Math.random`-Vorgabe (uid, Standard-Rng) ziehen aus dem Seed-Strom. */
export function runEconomy(seed: number, days = 180, mode?: ModeId): EconomyResult {
  const prev = Math.random; const { r: seeded } = newEconomyState(seed ^ 0x5bd1e995); Math.random = seeded; // v1.30: uid() ohne Zeitstempel – kein Date.now-Stub mehr nötig
  try { return runEconomyInner(seed, days, mode); } finally { Math.random = prev; }
}
function runEconomyInner(seed: number, days: number, mode?: ModeId): EconomyResult {
  let { s, r } = newEconomyState(seed);
  if (mode) initMode(s, mode, r); // v1.14: Hardcore-Szenario / Objektleiter
  const res: EconomyResult = { seed, days, gameOver: null, gameOverDay: null, finalCash: 0, minCash: s.cash, daysBelow1000: 0, revenue: 0, profit: 0, lastMonthProfit: 0, reputation: 0, contracts: 0, employees: 0, lines: {}, months: [] };
  const state = { missedForCapacity: 0 };
  let lvMax = 0, lvMin = 99;
  let lastReportMonth = 0;
  for (let i = 0; i < days * 3; i++) {
    if (i % 3 === 0) { s = { ...s }; botDecisions(s, r, state); }
    s = advanceShift(s, r);
    if (s.lastReport && s.lastReport.month !== lastReportMonth) {
      lastReportMonth = s.lastReport.month;
      { const rs = s.lastReport.recon?.items.find((x) => x.label.startsWith('Rundung'))?.amount ?? 0; res.reconMax = Math.max(res.reconMax ?? 0, Math.abs(rs)); } // v1.30: Überleitung Ergebnis → Kasse
      res.profit += s.lastReport.profit; res.lastMonthProfit = s.lastReport.profit;
      res.months.push({ revenue: s.lastReport.lines.find((l) => l.label.startsWith('Umsatz'))?.amount ?? 0, profit: s.lastReport.profit });
      for (const l of s.lastReport.lines) { res.lines[l.label] = (res.lines[l.label] ?? 0) + l.amount; if (l.label.startsWith('Umsatz')) res.revenue += l.amount; }
    }
    if (i % 3 === 2) { const n = firmCount(s); if (s.day > 30) { lvMax = Math.max(lvMax, n); lvMin = Math.min(lvMin, n); } }
    if (i % 3 === 2) { res.minCash = Math.min(res.minCash, s.cash); if (s.cash < 1000) res.daysBelow1000++; }
    if (s.mode && s.mode.status !== 'RUN' && res.modeStatus === undefined) { res.modeStatus = s.mode.status; res.modeDay = s.day; res.modeReason = s.mode.reason; if (s.mode.status === 'LOST') break; }
    if (s.gameOver) { res.gameOver = s.gameOver; res.gameOverDay = s.day; break; }
  }
  if (s.mode && res.modeStatus === undefined) res.modeStatus = 'RUN';
  { const g = s.gear; if (g) { const cnt = (cat: GearCat) => g.products.filter((p) => p.cat === cat).reduce((a, p) => a + (g.stock[p.id] ?? 0), 0); res.gear = { spent: Math.round(g.spent), ladders: cnt('LADDER'), mops: cnt('MOP'), cloths: Object.entries(g.stock).filter(([k]) => k.includes(':')).reduce((a, [, v]) => a + v, 0) }; } }
  { const nk: Record<string, number> = {}; for (const n of s.marketNews ?? []) if (n.kind.startsWith('SUP_')) nk[n.kind] = (nk[n.kind] ?? 0) + 1; res.sup = { ...supplierSummary(s), newsKinds: nk, detail: (s.liveSuppliers ?? []).map((x) => ({ id: x.id, tier: x.tier, status: x.status, ratio: Math.round((x.weeklySales / x.breakeven) * 100) / 100 })) }; }
  { const ws = s.cityWorkers ?? []; res.living = { firms: firmCount(s), maxFirms: lvMax, minFirms: lvMin === 99 ? 0 : lvMin, insolvencies: (s.marketNews ?? []).filter((n) => n.kind === 'INSOLVENCY').length, startups: s.liveStartups ?? 0, free: ws.filter((w) => w.employerId === null && !w.retired).length, pool: ws.filter((w) => !w.retired).length, news: (s.marketNews ?? []).length, lots: (s.insolvencyLots ?? []).length }; }
  res.trust = s.boss ? Math.round(s.boss.trust) : undefined;
  res.finalCash = Math.round(s.cash); res.reputation = Math.round(s.reputation * 10) / 10; res.contracts = s.contracts.length; res.employees = s.employees.length;
  return res;
}

export const median = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : 0; };

export function summarize(rs: EconomyResult[]) {
  const n = rs.length;
  // Marge aus den letzten 3 Monaten (eingeschwungen: Zahlungsziele/Anlaufphase verzerren die ersten Monate)
  const tail = rs.flatMap((x) => x.months.slice(-3));
  const rev = tail.reduce((a, x) => a + x.revenue, 0);
  const profit = tail.reduce((a, x) => a + x.profit, 0);
  return {
    n, medianFinalCash: median(rs.map((x) => x.finalCash)), meanFinalCash: rs.reduce((a, x) => a + x.finalCash, 0) / n,
    minOfMin: Math.min(...rs.map((x) => x.minCash)),
    shareBelow1000: rs.filter((x) => x.minCash < 1000).length / n,
    shareBankrupt: rs.filter((x) => x.gameOver).length / n,
    margin: rev ? profit / rev : 0, medianRevenueMonth: median(rs.map((x) => x.revenue / (x.days / 30))), medianProfitMonth: median(rs.map((x) => x.profit / (x.days / 30))),
    medianRep: median(rs.map((x) => x.reputation)),
    // v1.58.1: Median je Seed über den eingeschwungenen Betrieb (ab Monat 2, ohne Anlaufverlust) – ergänzt `medianProfitMonth` (Gesamtlauf inkl. Anlaufmonat)
    medianProfitSteady: median(rs.map((x) => { const m = x.months.slice(1); return m.length ? m.reduce((a, y) => a + y.profit, 0) / m.length : 0; })),
  };
}
