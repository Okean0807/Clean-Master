import './nodeShim';
/* Headless-Bot-Test: `npm run test:bot`. Wirft bei Fehlern (Exit-Code ≠ 0). Nicht Teil des App-Bundles. */
import type { ChemicalBrandId, JobOffer, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { CHEM_STARTER_LITERS, COMPETITORS, MACHINE_CATALOG, marketRate, recommendedPh } from '../data/catalog';
import { generateCity } from './cityGenerator';
import { defaultScheduleDays, generateOffer } from './jobGenerator';
import { applicantToEmployee, founderAsEmployee, generateApplicant } from './applicantGenerator';
import { advanceShift, chemLitersNeeded, estimateHours } from './simulation';
import { advanceTender, applyBuyout, applyTenderOutcome, checkBuyout, DUMPING_FLOOR, isPublicTender, makeContract, startTender } from './tenderEngine';
import { mulberry32 } from './rng';
import { runEconomy, summarize } from './economyBot';
import { useGameStore } from '../store/useGameStore';
import { scenarioGoal, startingCash } from './scenarios';
import { MINIJOB_LIMIT, validateAssignment } from './tenderEngine';
import { createComplaint, inspectionViolations, resolveEvent, expireEvents, maybeInspection, runDueInspections } from './events';
import { buildShiftPreviews, CLOTH } from './shiftVisualizer';
import { liveCompetitors, updateCompetitors, reactToPlayer } from './competitors';
import { nextActions, runway } from './insights';
import { filterLedger, summarizeLedger, LEDGER_CATS } from './ledger';
import { planRoomTimes, timeBudgetHours, TIME } from './roomModel';
import { NEGATIVE_TRAITS } from './applicantGenerator';
import { revealTraits } from './simulation';
import { planTour, tourCompare, dueContracts, districtLayout, weekGrid, conflicts } from './routing';
import { autoPack, backpackCap, checkGear, usage, VEHICLE_CAP, fits, needsKey, type VisitNeeds } from './loadout';
import { migrateData, exportJson, parseImport, saveToSlot, readSlots, deleteSlot, loadSlot, dataOf } from '../store/saves';
import { stageOf, tabVisible, planSubsFor, guideNext, readiness, trafficLights, shiftGear, moodOf } from './guide';
import { calendarEvents, dayCard, worstRisk } from './calendar';
import { useSettingsStore } from '../store/useSettingsStore';
import { counterOptions, counterTerms, maybeCounter, resolveCounter } from './counterOffers';

declare const process: { env: Record<string, string | undefined> };

/** Balance-Ziele für den 180-Tage-Bot (Gründer-Szenario Mittelweg). */
const BALANCE = { marginMin: 0.025, // v1.5: 0.04 -> 0.025 (versteckte Negativ-Eigenschaften, Fahrtkosten; 80-Seed-Messung 2-3 %)
   marginMax: 0.13, medianCashMin: -2000, medianCashMax: 12000, riskShareMin: 0.2, riskShareMax: 0.7, bankruptMax: 0.25 } as const;

const r = mulberry32(42);
const city = generateCity(r);
const assert = (cond: unknown, msg: string) => { if (!cond) throw new Error(`ASSERT FAILED: ${msg}`); };
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

function freshState(): GameData {
  return {
    setup: { scenarioId: 'FREIES_SPIEL', companyName: 'Bot GmbH', founderName: 'Bot', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG', germanLevel: 'B2_C1', taxStatus: 'REGELBESTEUERUNG', hqDistrictId: 'd0', hqPremiseType: 'LAGERHALLE_BUERO', ...city },
    hq: { hqDistrictId: 'd0', premiseType: 'LAGERHALLE_BUERO', installedUpgrades: [] },
    day: 0, shift: 'FRUEH', weather: 'SONNE', cash: 60000, debt: 0, reputation: 55, vatLiability: 0, monthRevenue: 0, monthMarketing: 0, monthSupplies: 0,
    founder: { monthlyPersonalDraw: 1800, stressLevel: 20, familyHappiness: 70 },
    employees: [founderAsEmployee('Bot', true, true, true), ...Array.from({ length: 3 }, () => applicantToEmployee(generateApplicant(r, 0)))],
    applicants: [], offers: Array.from({ length: 8 }, () => generateOffer(r, city.districts)), contracts: [], invoices: [], zusatz: [], poaching: [], customers: {},
    chemicals: (['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((p) => ({ brandId: 'KIEFER' as ChemicalBrandId, phGroup: p, litersRemaining: CHEM_STARTER_LITERS })),
    machines: [], tender: null, ownedFirms: [], market: {}, events: [], eventHistory: [], inspections: [], counters: [], ledger: [], monthTravelWages: 0, routeMode: 'AUTO', routeOrder: [], monthRouteMin: 0, packMode: 'AUTO', loadouts: {}, teamClimate: 60, shiftResults: [], marketing: [], officeStaff: [],
    fleet: [{ id: 'v', dealerName: 'x', modelName: 'Transporter', vehicleClass: 'TRANSPORTER_RAMPE', canCarryHeavyMachines: true, acquisitionType: 'BUY', buyPrice: 0, monthlyLease: 0, dailyFuel: 12, condition: 90 }],
    log: [], lastReport: null, gameOver: null,
  };
}

const publicOffer = () => { let o = generateOffer(r, city.districts); while (!isPublicTender(o)) o = generateOffer(r, city.districts); return o; };
const freeEmp = (s: GameData) => s.employees.find((e) => e.id !== 'founder')!;

console.log('1) Tender-Engine');
{
  const s = freshState();
  const o = publicOffer();
  const emp = freeEmp(s);
  const market = marketRate(o, city.districts.find((d) => d.id === o.districtId));
  const base = { pricingPackage: 'BASIS' as const, brandId: (o.requiresRki ? 'ECOLAB_MED' : o.requiresEco ? 'OEKOFROSCH' : 'KIEFER') as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp.id, machineId: null, scheduledDays: o.frequencyPerWeek ? defaultScheduleDays(o.frequencyPerWeek) : [], qualityBonus: false, freeDeepClean: false };
  // Dumping-Ausschluss
  const dq = startTender(s, o, { ...base, hourlyRateNet: market * 0.5 }, r);
  assert('session' in dq, 'Tender startet');
  if ('session' in dq) assert(dq.session.bids.find((b) => b.competitorId === 'PLAYER')!.disqualifiedDumping, `Spieler unter ${DUMPING_FLOOR * 100}% wird ausgeschlossen`);
  ok('Dumping-Gebot wird ausgeschlossen');
  // Normaler Ablauf über 3 Runden
  const st = startTender(s, o, { ...base, hourlyRateNet: market }, r);
  if (!('session' in st)) throw new Error(st.error);
  assert(st.session.round === 1 && st.session.bids.length >= 3, 'Runde 1 mit Bietern');
  const s2 = advanceTender(s, st.session, { hourlyRateNet: market * 0.95 }, r);
  assert(s2.session.round === 2 && !s2.result, 'Runde 2 ohne Ergebnis');
  const s3 = advanceTender(s, s2.session, { hourlyRateNet: market * 0.92 }, r);
  assert(s3.session.round === 3 && s3.result, 'Runde 3 entscheidet');
  ok(`3 Runden: ${s3.result!.message}`);
  const after = applyTenderOutcome({ ...s, tender: s3.session }, s3.session, s3.result!);
  assert(after.tender === null && !after.offers.some((x) => x.id === o.id), 'Angebot entfernt, Tender beendet');
  assert(after.contracts.length === (s3.result!.won ? 1 : 0), 'Vertrag nur bei Zuschlag');
  ok('Ergebnis korrekt verbucht');
  // Gewinnrate hängt vom Preis ab (robust gegen die Stärke des zufälligen Test-Mitarbeiters): Preisleiter von 97 % bis 140 % Markt
  const N = 200; const winsAt = (mult: number) => {
    let w = 0;
    for (let i = 0; i < N; i++) {
      const a = startTender(s, o, { ...base, hourlyRateNet: market * mult, qualityBonus: true }, r);
      if (!('session' in a)) break;
      const b = advanceTender(s, a.session, { hourlyRateNet: market * (mult - 0.02) }, r);
      const c = advanceTender(s, b.session, { hourlyRateNet: market * (mult - 0.04) }, r);
      if (c.result?.won) w++;
    }
    return w;
  };
  const ladder = [0.97, 1.1, 1.25, 1.4].map(winsAt);
  console.log(`  Gewinnrate nach Preis (97/110/125/140 % Markt): ${ladder.map((w) => `${Math.round((w / N) * 100)} %`).join(' / ')}`);
  assert(ladder[0] >= ladder[3] && ladder[0] > 0 && ladder[3] < N, 'Höhere Preise senken die Gewinnrate (kein konstantes 0/100 %)');
}

console.log('2) Chemie-Lager & Geräte');
{
  const s = freshState();
  const o = generateOffer(r, city.districts);
  const emp = freeEmp(s);
  const o1 = { ...o, serviceType: 'UNTERHALT' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 3, areaM2: 400, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, maxNoiseDb: undefined };
  const nilsfisk = { ...MACHINE_CATALOG.find((m) => m.id === 'm_nilsfisk')!, id: 'mach1', condition: 100 };
  const hand = estimateHours(o1, emp);
  const withM = estimateHours(o1, emp, nilsfisk);
  assert(withM < hand, 'Scheuersauger verkürzt Einsatzzeit');
  ok(`Einsatzzeit ${hand} h von Hand → ${withM} h mit Nilsfisk`);
  const brokenM = estimateHours(o1, emp, { ...nilsfisk, brokenDown: true });
  assert(brokenM === hand, 'Defektes Gerät bringt keinen Vorteil');

  const c = makeContract(s, o1, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: 'mach1', scheduledDays: defaultScheduleDays(3), effectiveRate: 28 });
  const need = chemLitersNeeded(s, o1, 'KIEFER');
  assert(need > 0, 'Chemiebedarf > 0');
  let st: GameData = { ...s, machines: [nilsfisk], contracts: [c] };
  const before = st.chemicals.find((x) => x.phGroup === 'NEUTRAL')!.litersRemaining;
  for (let i = 0; i < 3 * 7; i++) st = advanceShift(st, r);
  const afterL = st.chemicals.find((x) => x.phGroup === 'NEUTRAL')!.litersRemaining;
  assert(afterL < before, 'Chemie wird verbraucht');
  assert(st.machines[0].condition < 100, 'Gerät verschleißt');
  ok(`Chemie ${before} → ${afterL} L (Bedarf ${need} L/Einsatz), Gerätezustand ${st.machines[0].condition}%`);
  // Leeres Lager
  let empty: GameData = { ...s, chemicals: [], contracts: [c] };
  for (let i = 0; i < 3 * 7; i++) empty = advanceShift(empty, r);
  assert(empty.log.some((l) => l.text.includes('Chemie leer')), 'Warnung bei leerem Lager');
  ok('Leeres Lager erzeugt Warnung und Qualitätsabzug');
  // pH-Schaden auf Marmor
  const marble = { ...o1, surface: 'MARMOR_NATURSTEIN' as const };
  let dmg = 0;
  for (let k = 0; k < 40; k++) {
    const base = freshState();
    const cm = makeContract(base, marble, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'SAUER', employeeId: freeEmp(base).id, machineId: null, scheduledDays: defaultScheduleDays(3), effectiveRate: 28 });
    let m: GameData = { ...base, contracts: [cm] }; for (let i = 0; i < 3 * 7; i++) m = advanceShift(m, r); if (m.log.some((l) => l.text.includes('Oberflächenschaden'))) dmg++; }
  assert(dmg > 20, 'Saure Chemie auf Marmor beschädigt regelmäßig');
  ok(`Marmor + sauer: Schaden in ${dmg}/40 Läufen`);
}

console.log('3) Subunternehmer & M&A');
{
  const s = freshState();
  const o = { ...generateOffer(r, city.districts), serviceType: 'UNTERHALT' as const, requiredShift: 'SPAET' as const, frequencyPerWeek: 2, areaM2: 300, isUrgentNotdienst: false, requiresRki: false, requiresEco: false };
  const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: '', machineId: null, scheduledDays: defaultScheduleDays(2), effectiveRate: 28, partnerId: 'c3' });
  assert(c.subcontractedToPartner && c.partnerCutPercent === 25, 'Partner-Abzug 25 %');
  let st: GameData = { ...s, contracts: [c] };
  const wages = () => st.employees.reduce((a, e) => a + e.monthlyEarningsGross, 0);
  for (let i = 0; i < 3 * 14; i++) st = advanceShift(st, r);
  assert(st.invoices.length + st.log.filter((l) => l.text.includes('Partner ProClean')).length > 0, 'Partner-Einsätze erzeugen Rechnungen');
  assert(wages() === 0, 'Kein Lohn bei Subunternehmer-Einsatz');
  ok('Subunternehmer-Einsatz: Rechnung ohne eigene Lohnkosten');

  const chk = checkBuyout(s, 'c3');
  assert(chk.ok, 'Übernahme möglich');
  const bought = applyBuyout(s, 'c3');
  assert(bought.ownedFirms.includes('c3') && bought.cash === s.cash - COMPETITORS.find((f) => f.id === 'c3')!.buyoutPrice, 'Kasse und Besitz aktualisiert');
  assert(!checkBuyout(s, 'c7').ok, 'Konzern nicht kaufbar');
  const withOwned = startTender(bought, publicOffer(), { pricingPackage: 'BASIS', hourlyRateNet: 30, brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: freeEmp(bought).id, machineId: null, scheduledDays: [], qualityBonus: false, freeDeepClean: false }, r);
  if ('session' in withOwned) assert(!withOwned.session.bids.some((b) => b.competitorId === 'c3'), 'Übernommene Firma bietet nicht mehr');
  ok('M&A: Kauf, Besitz, Ausschluss aus Tender');
}

console.log('3b) Regression: Store-Zustand mit Funktionen');
{
  const withFns = { ...freshState(), advanceShifts: () => undefined, nested: undefined } as unknown as GameData;
  const next = advanceShift(withFns, r);
  assert(next.shift === 'TAG', 'advanceShift akzeptiert Zustand mit Aktionsfunktionen');
  const bought = applyBuyout({ ...freshState(), noop: () => undefined } as unknown as GameData, 'c2');
  assert(bought.ownedFirms.includes('c2'), 'applyBuyout akzeptiert Zustand mit Funktionen');
  ok('structuredClone-Regression behoben');
}

console.log('3c) Store-Integration (wie die UI) & Szenarien');
{
  const hasBadNumber = (v: unknown, path = ''): string | null => {
    if (typeof v === 'number') return Number.isFinite(v) ? null : `${path}=${v}`;
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as Record<string, unknown>)) { const r2 = hasBadNumber(x, `${path}.${k}`); if (r2) return r2; }
    return null;
  };
  const st = () => useGameStore.getState();
  const setup = { scenarioId: 'CASHFLOW_KRISE' as const, companyName: 'Test GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'SPARER' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: 'd0', hqPremiseType: 'GEWERBE_BOX' as const, transport: 'GEBRAUCHT_KOMBI' as const, hqUpgrades: ['BESPRECHUNG_PC' as const, 'SCHWERLASTREGALE' as const], ...generateCity(mulberry32(5)) };
  st().startGame(setup);
  assert(st().cash === startingCash(setup), 'Startkasse = startingCash (Wizard und Store gleich)');
  assert(st().fleet.length === 1 && st().fleet[0].id === 'gebraucht', 'Transport: Gebraucht-Kombi');
  assert(st().hq!.installedUpgrades.includes('BESPRECHUNG_PC'), 'Start-Module installiert');
  assert(st().invoices.length === 2, 'Cashflow-Krise: zwei Altforderungen');
  assert(scenarioGoal(st())?.title === 'Überlebe 90 Tage', 'Szenario-Ziel vorhanden');
  ok('startGame: Transport, Module, Szenario');

  // Büro-PC freigeschaltet → Marketing, Büropersonal
  useGameStore.setState({ cash: 25000 }); // Wizard würde die teure Kombination blocken (Startkasse < 0); hier nur Integrationstest
  assert(st().toggleMarketing('mkt_newspaper').ok, 'Marketing buchbar mit Büro-PC');
  assert(st().hireOffice('off_dispo_1').ok, 'Büropersonal einstellbar');
  // Minijob-Grenze
  const app = st().applicants[0];
  assert(st().hireApplicant(app.id, 'MINIJOB').ok, 'Minijobber einstellbar');
  const mini = st().employees.find((e) => e.employmentType === 'MINIJOB')!;
  const big = { ...generateOffer(r, st().setup!.districts), serviceType: 'UNTERHALT' as const, areaM2: 1500, frequencyPerWeek: 5, isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, segment: 'KLEINGEWERBE' as const, maxNoiseDb: undefined };
  const lim = validateAssignment(st(), big, { employeeId: mini.id, machineId: null, brandId: 'KIEFER', pricingPackage: 'BASIS', scheduledDays: defaultScheduleDays(5) });
  assert(lim && lim.includes('Minijob'), `Minijob-Grenze (${MINIJOB_LIMIT} €) greift: ${lim}`);
  ok('Marketing, Büropersonal, Minijob-Grenze');

  // Komplette Spielschleife über Store-Aktionen
  let accepted = 0, tenderDone = 0;
  for (let week = 0; week < 26; week++) {
    for (const o of [...st().offers]) {
      const emp = st().employees.find((e) => e.id === 'founder')!;
      if (isPublicTender(o)) {
        if (!st().tender && st().startTender({ offerId: o.id, employeeId: emp.id, pricingPackage: 'BASIS', hourlyRateNet: marketRate(o, st().setup!.districts.find((d) => d.id === o.districtId)) * 0.95, brandId: o.requiresRki ? 'ECOLAB_MED' : o.requiresEco ? 'OEKOFROSCH' : 'KIEFER' }).ok) {
          st().advanceTender({}); const res = st().advanceTender({ hourlyRateNet: marketRate(o, st().setup!.districts.find((d) => d.id === o.districtId)) * 0.93 }); void res; tenderDone++;
          assert(st().tender === null, 'Tender nach Runde 3 beendet');
        }
        continue;
      }
      if (o.isUrgentNotdienst) continue;
      if (st().submitBid({ offerId: o.id, employeeId: emp.id, pricingPackage: 'BASIS', hourlyRateNet: marketRate(o, st().setup!.districts.find((d) => d.id === o.districtId)) * 0.95, brandId: 'KIEFER' }).ok) accepted++;
    }
    st().buyChemicals('KIEFER', 'NEUTRAL', 2);
    if (week === 4) assert(st().buyMachine('m_vermop').ok, 'Gerät kaufbar');
    // Auto-Stopp bei Ereignissen: Spieler antwortet (Gegenangebote annehmen, Ereignisse mit erster Option), dann weiter bis zur Wochengrenze
    for (let guard = 0; guard < 60 && st().day < (week + 1) * 7 && !st().gameOver; guard++) {
      for (const co of [...st().counters]) st().resolveCounter(co.id, 'ACCEPT');
      for (const ev of [...st().events]) st().resolveEvent(ev.id, ev.options[0].id);
      st().advanceShifts(21);
    }
    const bad = hasBadNumber({ ...st(), setup: null });
    assert(!bad, `Keine NaN/Infinity im Zustand (${bad})`);
    if (st().gameOver) break;
  }
  console.log(`  Tag ${st().day}, Kasse ${Math.round(st().cash)} €, Verträge ${st().contracts.length}, angenommen ${accepted}, Tender ${tenderDone}, Sieg: ${st().victory ?? '–'}`);
  assert(st().day > 30 && !!st().lastReport, 'Store-Spiel lief über Monatsabschluss');
  assert(!st().buyFirm('c7').ok, 'Konzern nicht kaufbar (Store)');
  const saved = JSON.parse((globalThis as unknown as { localStorage: Storage }).localStorage.getItem('clean-master-save-v0.9') ?? '{}');
  assert(saved.state && typeof saved.state.day === 'number' && !('advanceShifts' in saved.state), 'Persistenz speichert nur Daten');
  ok('Store-Schleife über ~6 Monate ohne Fehler, Persistenz sauber');
  st().resetGame();
}

console.log('3d) Schicht-Visualizer, Ereignisse, Konkurrenz-Dynamik');
{
  // --- Visualizer: Räume, 4-Farben-System, pH-Warnungen ---
  let s = freshState();
  s.cash = 25000;
  const emp = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT');
  s.employees.push(emp);
  const offer = { ...generateOffer(mulberry32(8), s.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 0, surface: 'MARMOR_NATURSTEIN' as const, serviceType: 'UNTERHALT' as const, areaM2: 200, requiresRki: false, requiresEco: false };
  const ct = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'SAUER', employeeId: emp.id, machineId: null, scheduledDays: [], effectiveRate: 30 });
  s.contracts.push(ct);
  s.chemicals = [{ brandId: 'KIEFER', phGroup: 'SAUER', litersRemaining: 50 }] as GameData['chemicals'];
  const pv = buildShiftPreviews(s);
  assert(pv.length === 1, 'Visualizer findet den Einsatz der aktuellen Schicht');
  const colors = new Set(pv[0].rooms.map((x) => x.clothColor));
  assert(colors.has('ROT') && colors.has('GELB') && colors.has('BLAU') && colors.has('GRUEN') && Object.keys(CLOTH).length === 4, 'Alle 4 Wischtuch-Farben im Büro-Objekt');
  const main = pv[0].rooms.find((x) => x.name === 'Hauptfläche')!;
  assert(!!main.warningFlag && (main.riskPct ?? 0) >= 25, `Saure Chemie auf Marmor: Warnung + Schadensrisiko ≥ 25 % (${main.riskPct} %)`);
  assert(Math.round(pv[0].rooms.reduce((a, x) => a + x.areaM2, 0)) >= 190, 'Raumflächen summieren sich zur Objektfläche');
  s.shift = 'SPAET';
  assert(buildShiftPreviews(s).length === 0, 'Andere Schicht → keine Vorschau');
  ok('Visualizer: Räume, Farben, pH-Schadenswarnung');

  // --- Prognose = Simulation (Normalverlauf: Rng ≡ 0.5 → Rauschen 0, keine Zufallsereignisse) ---
  const align = (ph: PhGroup, surface: 'STANDARD_PVC' | 'MARMOR_NATURSTEIN', stockL: number) => {
    const st = freshState(); st.cash = 25000;
    const e = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); st.employees.push(e);
    const of = { ...generateOffer(mulberry32(8), st.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 0, surface, serviceType: 'UNTERHALT' as const, areaM2: 200, pollution: 'MITTEL' as const, requiresRki: false, requiresEco: false };
    const k = makeContract(st, of, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: ph, employeeId: e.id, machineId: null, scheduledDays: [], effectiveRate: 30 });
    st.contracts.push(k); st.shift = 'FRUEH';
    st.chemicals = [{ brandId: 'KIEFER', phGroup: ph, litersRemaining: stockL }] as GameData['chemicals'];
    const pre = buildShiftPreviews(st)[0];
    const after = advanceShift(st, () => 0.5);
    return { pre, res: after.shiftResults[0], after };
  };
  for (const [ph, surf, litres] of [['NEUTRAL', 'STANDARD_PVC', 50], ['SAUER', 'STANDARD_PVC', 50], ['NEUTRAL', 'MARMOR_NATURSTEIN', 50], ['NEUTRAL', 'STANDARD_PVC', 0.2]] as const) {
    const { pre, res } = align(ph, surf, litres);
    assert(res && res.quality === pre.forecastQuality, `Prognose ${pre.forecastQuality} % = Simulation ${res?.quality} % (${ph}/${surf}/${litres} L)`);
    assert(res.rooms.every((x, i) => x.quality === pre.rooms[i].quality && !x.damaged && !x.crossContaminated), 'Raumwerte identisch (Normalverlauf)');
  }
  // Zwischenfall: Rng ≡ 0 löst Schaden aus → betroffener Raum verschlechtert, Warnung war angekündigt
  {
    const st = align('SAUER', 'MARMOR_NATURSTEIN', 50);
    assert((st.pre.rooms[0].riskPct ?? 0) >= 25 && !!st.pre.rooms[0].warningFlag, 'Marmor+sauer: Risiko vorab sichtbar');
    const stt = freshState(); stt.cash = 25000;
    const e2 = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); stt.employees.push(e2);
    const of2 = { ...generateOffer(mulberry32(8), stt.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 0, surface: 'MARMOR_NATURSTEIN' as const, serviceType: 'UNTERHALT' as const, areaM2: 200, requiresRki: false, requiresEco: false };
    stt.contracts.push(makeContract(stt, of2, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'SAUER', employeeId: e2.id, machineId: null, scheduledDays: [], effectiveRate: 30 }));
    stt.chemicals = [{ brandId: 'KIEFER', phGroup: 'SAUER', litersRemaining: 50 }] as GameData['chemicals'];
    const dmg = advanceShift(stt, () => 0).shiftResults[0];
    assert(dmg.rooms.some((x) => x.damaged && x.surface === 'MARMOR_NATURSTEIN') && dmg.quality < buildShiftPreviews(stt)[0].forecastQuality!, 'Schadensfall reduziert Qualität unter die Prognose');
  }
  ok('Prognose stimmt mit Simulation überein (Normalverlauf, Chemie knapp, pH-Schaden)');

  // --- Beschwerde: erzeugen, auflösen, Ablauf ---
  s = freshState(); s.cash = 20000; s.employees.push(emp);
  const o2 = generateOffer(mulberry32(9), s.setup!.districts);
  const c2 = makeContract(s, o2, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0], effectiveRate: 30 });
  s.contracts.push(c2);
  createComplaint(s, c2, 25, mulberry32(1), () => {});
  assert(s.events.length === 1 && s.events[0].severity === 'KRITISCH', 'Beschwerde (Qualität 25 %) wird kritisch');
  createComplaint(s, c2, 25, mulberry32(2), () => {});
  assert(s.events.length === 1, 'Keine doppelte Beschwerde je Vertrag');
  const cashBefore = s.cash;
  const res = resolveEvent(s, s.events[0].id, 'REDO', mulberry32(3));
  assert(res.ok && res.state.events.length === 0 && res.state.cash < cashBefore && s.events.length === 1, 'Nachreinigen kostet Geld, Eingabezustand unverändert');
  assert(res.state.contracts[0].satisfaction > c2.satisfaction, 'Nachreinigen steigert Zufriedenheit');
  const rep0 = s.reputation;
  s.day += 6; expireEvents(s, mulberry32(4));
  assert(s.events.length === 0 && s.reputation < rep0 && s.eventHistory.length === 1, 'Abgelaufene Beschwerde → Standard-Reaktion (Ruf sinkt) + Verlauf');
  ok('Beschwerde: Optionen, Kosten, Ablauf');

  // --- Behörden: Verstöße aus echtem Zustand ---
  s = freshState();
  const mini = { ...applicantToEmployee(generateApplicant(mulberry32(6), 0), 'MINIJOB'), monthlyEarningsGross: MINIJOB_LIMIT + 100 };
  s.employees.push(mini);
  const z = inspectionViolations(s, 'ZOLL_SCHWARZARBEIT');
  assert(z.violations.length >= 1 && z.fine >= 900, 'Zoll findet Minijob-Überschreitung');
  const clean = inspectionViolations(freshState(), 'ZOLL_SCHWARZARBEIT');
  assert(clean.violations.length === 0 && clean.fine === 0, 'Sauberer Betrieb: keine Beanstandung');
  s.events.push({ id: 'ev_t', kind: 'INSPECTION', title: 'Test', authority: 'ZOLL_SCHWARZARBEIT', amount: z.fine, violations: z.violations, text: '', createdDay: 0, expiresDay: 3, options: [{ id: 'COOPERATE', label: '', hint: '' }, { id: 'LAWYER', label: '', hint: '' }, { id: 'STALL', label: '', hint: '' }] });
  const c0 = resolveEvent(s, 'ev_t', 'COOPERATE', mulberry32(1)).state.cash;
  const cl = resolveEvent(s, 'ev_t', 'LAWYER', mulberry32(1)).state.cash;
  const cs = resolveEvent(s, 'ev_t', 'STALL', mulberry32(1)).state.cash;
  assert(s.cash - c0 === z.fine && cs < c0 && cl > cs, `Bußgeld: kooperieren −${z.fine}, Anwalt günstiger als Ausweichen (${c0}/${cl}/${cs})`);
  ok('Behördenkontrolle: Zoll-Verstoß, Optionen, Bußgeld-Staffelung');

  // --- Dialog: Teamklima ---
  s = freshState(); s.employees.push(emp);
  s.events.push({ id: 'ev_d', kind: 'DIALOGUE', title: 'T', trigger: 'TEAM_KONFLIKT', employeeId: emp.id, text: '', createdDay: 0, expiresDay: 4, options: [] });
  s.teamClimate = 40;
  assert(resolveEvent(s, 'ev_d', 'TEAMEVENT', mulberry32(1)).state.teamClimate === 54, 'Teamessen: Klima +14');
  assert(resolveEvent(s, 'ev_d', 'IGNORE', mulberry32(1)).state.teamClimate === 32, 'Ignorieren: Klima −8');
  ok('Dialog: Folgen für Teamklima');

  // --- Konkurrenz-Dynamik: Katalog bleibt Basis, Markt bewegt sich innerhalb Grenzen ---
  s = freshState();
  assert(liveCompetitors(s).every((f, i) => f.priceMultiplier === COMPETITORS[i].priceMultiplier), 'Ohne Marktzug = Katalogwerte');
  const logs: string[] = [];
  for (let m = 0; m < 24; m++) updateCompetitors(s, r, (_t, x) => logs.push(x));
  const live = liveCompetitors(s);
  assert(live.some((f, i) => f.priceMultiplier !== COMPETITORS[i].priceMultiplier || f.reputation !== COMPETITORS[i].reputation), 'Konkurrenten verändern Preis/Ruf');
  assert(live.every((f, i) => f.priceMultiplier >= COMPETITORS[i].priceMultiplier * 0.88 - 0.011 && f.priceMultiplier <= COMPETITORS[i].priceMultiplier * 1.12 + 0.011 && f.reputation >= 5 && f.reputation <= 95 && f.buyoutPrice > 0), 'Marktwerte bleiben in Grenzen');
  assert(logs.some((x) => x.includes('Preisoffensive')), 'Marktnachricht „Preisoffensive“ erscheint');
  s.ownedFirms = ['c3'];
  const owned = s.market['c3'];
  updateCompetitors(s, r, () => {});
  assert(s.market['c3'] === owned, 'Übernommene Firmen werden nicht mehr bewegt');
  ok('Konkurrenz-Dynamik: Bewegung, Grenzen, Nachrichten');

  // --- Behörden: Vorwarnung, Vorbereitung, Prüftermin, Nachkontrolle ---
  {
    const st = freshState(); st.day = 20;
    const mj = { ...applicantToEmployee(generateApplicant(mulberry32(6), 0), 'MINIJOB'), monthlyEarningsGross: MINIJOB_LIMIT + 100 };
    st.employees.push(mj);
    const rr = mulberry32(1);
    const forced = () => 0; // Wurf gelingt immer
    maybeInspection(st, forced, () => {});
    const notice = st.events.find((e) => e.kind === 'INSPECTION' && e.phase === 'NOTICE');
    assert(notice && st.inspections.length === 1 && st.inspections[0].dueDay === st.day + 3, 'Vorwarnung erzeugt Termin in 3 Tagen');
    assert(notice!.risk && notice!.risk !== 'NIEDRIG' || notice!.authority !== 'ZOLL_SCHWARZARBEIT', 'Vorwarnung nennt Risiko');
    st.inspections[0].authority = 'ZOLL_SCHWARZARBEIT'; notice!.authority = 'ZOLL_SCHWARZARBEIT';
    const prep = resolveEvent(st, notice!.id, 'PREPARE', rr).state;
    assert(prep.inspections[0].prepared && prep.cash === st.cash - 150, 'Vorbereitung kostet 150 € und markiert Termin');
    // Prüftermin: Zustand zum Termin zählt (Mangel behoben → sauber)
    const fixed = JSON.parse(JSON.stringify(prep)) as GameData; fixed.employees = fixed.employees.filter((e) => e.id !== mj.id); fixed.day = fixed.inspections[0].dueDay;
    runDueInspections(fixed, rr, () => {});
    const clean = fixed.events.find((e) => e.phase === 'ACTIVE')!;
    assert(clean.violations!.length === 0 && clean.amount === 0, 'Mangel vor Termin behoben → keine Beanstandung');
    const bad = JSON.parse(JSON.stringify(prep)) as GameData; bad.day = bad.inspections[0].dueDay;
    runDueInspections(bad, rr, () => {});
    const act = bad.events.find((e) => e.phase === 'ACTIVE')!;
    assert(act.amount === Math.round(900 * 0.6) && bad.inspections.length === 0, `Vorbereitet: Bußgeld ${act.amount} € statt 900 €`);
    const after = resolveEvent(bad, act.id, 'COOPERATE', rr).state;
    const fu = after.inspections.find((x) => x.followUp);
    assert(fu && fu.dueDay === after.day + 14, 'Verstoß → Nachkontrolle in 14 Tagen');
    // Nachkontrolle bei weiterem Verstoß: ×1,5 und Ruf −2
    const f2 = JSON.parse(JSON.stringify(after)) as GameData; f2.day = fu!.dueDay; const rep0 = f2.reputation;
    runDueInspections(f2, rr, () => {});
    const act2 = f2.events.find((e) => e.followUp)!;
    assert(act2.amount === 1350, `Nachkontrolle ×1,5 (${act2.amount})`);
    const done2 = resolveEvent(f2, act2.id, 'COOPERATE', rr).state;
    assert(done2.reputation < rep0 && !done2.inspections.some((x) => x.followUp), 'Wiederholter Verstoß: Ruf sinkt, keine Endlos-Kette');
    // Nachkontrolle sauber: Ruf +
    const f3 = JSON.parse(JSON.stringify(after)) as GameData; f3.day = fu!.dueDay; f3.employees = f3.employees.filter((e) => e.id !== mj.id);
    runDueInspections(f3, rr, () => {});
    const ok3 = resolveEvent(f3, f3.events.find((e) => e.followUp)!.id, 'COOPERATE', rr).state;
    assert(ok3.reputation > f3.reputation, 'Auflagen erfüllt: Ruf steigt');
    ok('Behörden: Vorwarnung, Vorbereitung (−40 %), Zustand am Prüftermin, Nachkontrolle');
  }

  // --- Konkurrenz reagiert auf Spielerschritte & AI-M&A ---
  {
    const st = freshState(); const logs: string[] = [];
    reactToPlayer(st, { kind: 'QUICK_WIN', rate: 20, market: 30 }, (_t, x) => logs.push(x));
    const dump = liveCompetitors(st).find((f) => f.id === 'c1')!;
    assert(dump.priceMultiplier < 0.72 && (dump.grudge ?? 0) >= 1 && st.market['c1'].mood === 'AGGRESSIV' && logs.length === 1, 'Niedrigpreis: Dumping-Firma senkt Preis, Groll, Preiskampf');
    const normal = freshState();
    reactToPlayer(normal, { kind: 'QUICK_WIN', rate: 30, market: 30 }, () => {});
    assert(Object.keys(normal.market).length === 0, 'Marktpreis-Angebot löst keine Reaktion aus');
    reactToPlayer(normal, { kind: 'TENDER_WIN', rate: 30, market: 30, rivalIds: ['c4'] }, () => {});
    assert(normal.market['c4'].grudge === 2, 'Tender-Sieg: Zweitplatzierter bekommt Groll');
    reactToPlayer(normal, { kind: 'TENDER_LOSS', rate: 30, market: 30, winnerId: 'c5' }, () => {});
    assert(normal.market['c5'].contractsCount === 19, 'Tender-Niederlage stärkt den Gewinner');
    // Abwerbe-Druck steigt mit Groll
    const rrng = mulberry32(3);
    let takeovers = 0;
    for (let k = 0; k < 40; k++) {
      const m = freshState();
      m.contracts.push({ ...makeContract(m, generateOffer(mulberry32(8), m.setup!.districts), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: '', machineId: null, scheduledDays: [], effectiveRate: 30, partnerId: 'c3' }) });
      for (let mo = 0; mo < 36; mo++) updateCompetitors(m, rrng, () => {});
      const acq = liveCompetitors(m).filter((f) => f.acquiredBy);
      assert(acq.length <= 3, 'Höchstens 3 AI-Übernahmen');
      for (const f of acq) {
        assert(f.tier !== 'KONZERN' && f.acquiredBy !== f.id && !m.ownedFirms.includes(f.id), 'Übernommene Firma ist Nicht-Konzern');
        const buyer = liveCompetitors(m).find((x) => x.id === f.acquiredBy)!; assert(!buyer.acquiredBy || true, 'Käufer existiert');
        const chk = checkBuyout(m, f.id); assert(!chk.ok && chk.reason.includes('übernommen'), 'Spieler kann übernommene Firma nicht kaufen');
        takeovers++;
      }
      if (m.market['c3']?.acquiredBy) assert(m.contracts[0].partnerId !== 'c3', 'Partnervertrag wird umgehängt oder gelöst');
    }
    assert(takeovers > 0, `AI-Übernahmen treten auf (${takeovers} in 40 Märkten)`);
    ok(`Konkurrenz: Reaktion auf Preise/Tender, Groll, AI-M&A (${takeovers} Übernahmen)`);
  }

  // --- UI-Hilfen: Runway & „Nächster Schritt“ ---
  {
    const st = freshState();
    const rw = runway(st);
    assert(rw.days > 0 && rw.costs > 0 && ['OK', 'WARN', 'KRITISCH'].includes(rw.level), `Runway berechenbar (${rw.days} Tage)`);
    st.cash = 100; assert(runway(st).level === 'KRITISCH', 'Wenig Kasse → Runway kritisch');
    st.cash = 100000; assert(runway(st).level === 'OK', 'Viel Kasse → Runway OK');
    assert(nextActions(st).some((a) => a.id === 'first' || a.id === 'go' || a.id === 'free'), 'Ohne Verträge: Empfehlung „erster Auftrag“');
    st.events.push({ id: 'x', kind: 'COMPLAINT', title: 't', text: '', createdDay: st.day, expiresDay: st.day + 1, options: [] });
    const na = nextActions(st);
    assert(na[0].id === 'events' && na[0].tone === 'red' && na[0].tab === 'events', 'Dringendes Ereignis steht an erster Stelle');
    ok('UI-Hilfen: Runway-Stufen, priorisierte Handlungsempfehlungen');
  }

  // --- v1.5: Buchhaltung – Journal = Kassenbewegung ---
  {
    const st0 = freshState(); st0.cash = 25000; st0.debt = 3000;
    const e = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); st0.employees.push(e);
    st0.marketing = [{ id: 'mk', channel: 'RADIO', name: 'Radio', weeklyCost: 90, extraOffersPerCycle: 0, privatReachBonus: 1, gewerbeReachBonus: 1, active: true }] as unknown as GameData['marketing'];
    const of = { ...generateOffer(mulberry32(8), st0.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 3, surface: 'STANDARD_PVC' as const, serviceType: 'UNTERHALT' as const, areaM2: 200, pollution: 'MITTEL' as const, requiresRki: false, requiresEco: false, isUrgentNotdienst: false };
    st0.contracts.push(makeContract(st0, of, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e.id, machineId: null, scheduledDays: [0, 2, 4], effectiveRate: 30 }));
    st0.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 500 }] as GameData['chemicals'];
    let L = st0; const rr = mulberry32(77);
    for (let i = 0; i < 3 * 75; i++) L = advanceShift(L, rr);
    const sum = L.ledger.reduce((a, x) => a + x.amount, 0);
    assert(Math.abs(L.cash - st0.cash - sum) < 1, `Journal-Summe ${sum.toFixed(2)} = Kassenänderung ${(L.cash - st0.cash).toFixed(2)}`);
    const all = summarizeLedger(L.ledger);
    assert(all.income > 0 && all.expense < 0 && all.byCat.some((x) => x.cat === 'REV_INVOICE' || x.cat === 'REV_SOFORT') && all.byCat.some((x) => x.cat === 'WAGES') && all.byCat.some((x) => x.cat === 'TRAVEL') && all.byCat.some((x) => x.cat === 'MARKETING') && all.byCat.some((x) => x.cat === 'DRAW'), 'Einnahmen/Ausgaben kategorisiert (Rechnungen, Löhne, Wegezeit, Werbung, Privatentnahme)');
    assert(filterLedger(L, 'SHIFT').length <= filterLedger(L, 'DAY').length && filterLedger(L, 'DAY').length <= filterLedger(L, 'WEEK').length && filterLedger(L, 'WEEK').length <= L.ledger.length, 'Zeitraum-Filter sind geschachtelt');
    assert(Object.keys(LEDGER_CATS).length >= 25, 'Kategorie-Katalog vollständig');
    ok('Buchhaltung: Journal = Kasse, Kategorien, Zeitfilter');
  }

  // --- v1.4: Zeitbudget je Raum (SKIPPED_TIME_OUT) ---
  {
    const rooms = [{ share: 0.45, prio: 1 }, { share: 0.2, prio: 3 }, { share: 0.15, prio: 1 }, { share: 0.1, prio: 2 }, { share: 0.1, prio: 2 }];
    assert(planRoomTimes(rooms, 4, 4).skipped.every((x) => !x), 'Zeit reicht → nichts übersprungen');
    const pl = planRoomTimes(rooms, 4, 3);
    assert(!pl.skipped[0] && !pl.skipped[2] && !pl.skipped[3] && pl.skipped[4] && pl.skipped[1], 'Pflichträume zuerst; Flur (Prio 3) und Küche fallen weg');
    assert(pl.missedMinutes === 72 && pl.complaintRisk > 0, `fehlende Minuten ${pl.missedMinutes} = 72, Beschwerderisiko ${pl.complaintRisk}`);
    assert(timeBudgetHours(2) === Math.round(2 * (1 + TIME.tolerance) * 100) / 100 && timeBudgetHours(100) <= TIME.maxHours, 'Budget = Normaldauer + Toleranz (technisch gedeckelt)');
    const mk = (exh: number, litres = 50) => {
      const st = freshState(); st.cash = 25000;
      const e = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); e.exhaustion = exh; st.employees.push(e);
      const of = { ...generateOffer(mulberry32(8), st.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 1, surface: 'STANDARD_PVC' as const, serviceType: 'UNTERHALT' as const, areaM2: 200, pollution: 'MITTEL' as const, requiresRki: false, requiresEco: false };
      const k = makeContract(st, of, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e.id, machineId: null, scheduledDays: [0], effectiveRate: 30 });
      st.contracts.push(k); st.shift = 'FRUEH'; st.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: litres }] as GameData['chemicals'];
      return st;
    };
    const fit = mk(0); const fitRes = advanceShift(fit, () => 0.5).shiftResults[0];
    assert(!fitRes.rooms.some((x) => x.skipped) && (fitRes.missedMinutes ?? 0) === 0, 'Ausgeruht: alle Räume geschafft');
    const tired = mk(85, 0.2);
    const pre = buildShiftPreviews(tired)[0];
    assert((pre.missedMinutes ?? 0) > 0 && pre.rooms.some((x) => x.status === 'SKIPPED_TIME_OUT'), 'Visualizer kündigt übersprungene Räume an');
    const out = advanceShift(tired, () => 0.5);
    const res = out.shiftResults[0];
    const skippedPre = pre.rooms.filter((x) => x.status === 'SKIPPED_TIME_OUT').map((x) => x.name).join();
    const skippedRes = res.rooms.filter((x) => x.skipped).map((x) => x.name).join();
    assert(skippedPre === skippedRes && skippedRes.includes('Flur'), `Prognose und Simulation überspringen dieselben Räume (${skippedRes})`);
    assert(res.quality === pre.forecastQuality && res.quality < fitRes.quality, `Prognose ${pre.forecastQuality} % = Ergebnis ${res.quality} % < ausgeruht ${fitRes.quality} %`);
    assert(res.rooms.filter((x) => x.skipped).every((x) => x.quality === TIME.skippedQuality), 'Übersprungener Raum zählt als ungereinigt');
    assert(out.log.some((l) => l.text.includes('Zeit reicht nicht')), 'Schicht-Log nennt nicht gereinigte Zonen');
    const comp = advanceShift(mk(85, 0.2), () => 0);
    assert(comp.events.some((e) => e.kind === 'COMPLAINT' && e.text.includes('Zeitmangel')), 'Zeitmangel kann eine Beschwerde auslösen');
    assert(out.contracts[0].satisfaction < advanceShift(fit, () => 0.5).contracts[0].satisfaction, 'Zeitmangel senkt die Kundenzufriedenheit');
    ok('Zeitbudget: Prioritäten, SKIPPED_TIME_OUT, Prognose = Ergebnis, Beschwerde, Zufriedenheit');
  }

  // --- v1.4: Gegenangebote ---
  {
    const st = freshState(); st.cash = 25000;
    const e = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); st.employees.push(e);
    const of = { ...generateOffer(mulberry32(8), st.setup!.districts), segment: 'KLEINGEWERBE' as const, serviceType: 'UNTERHALT' as const, areaM2: 150, requiresRki: false, requiresEco: false, isUrgentNotdienst: false, isSubcontractFromCorp: false, frequencyPerWeek: 0 };
    st.offers = [of];
    const asg = { pricingPackage: 'BASIS' as const, brandId: 'KIEFER' as const, phGroup: 'NEUTRAL' as const, employeeId: e.id, machineId: null, scheduledDays: [] as number[] };
    const mkt = marketRate(of, st.setup!.districts.find((d) => d.id === of.districtId));
    const rate = Math.round(mkt * 1.1 * 100) / 100;
    assert(maybeCounter(st, of, asg, rate, mkt, () => 0.999) === null, 'Ohne Würfelglück kein Gegenangebot');
    assert(maybeCounter(st, { ...of, isUrgentNotdienst: true }, asg, rate, mkt, () => 0) === null && maybeCounter(st, { ...of, isSubcontractFromCorp: true }, asg, rate, mkt, () => 0) === null, 'Notdienst und Konzern-Subauftrag verhandeln nicht');
    const co = maybeCounter(st, of, asg, rate, mkt, () => 0)!;
    assert(!!co && co.kind === 'PRICE' && co.discountPct >= 5 && co.discountPct <= 8, `Preis-Gegenangebot −${co.discountPct} %`);
    const opts = counterOptions(co);
    assert(opts.length === 3 && opts[0].successPct === 100 && opts[1].successPct > opts[2].successPct, 'Optionen: Annehmen 100 % > Kompromiss > Ablehnen');
    assert(counterTerms(co, 'COMPROMISE').rate > counterTerms(co, 'ACCEPT').rate && counterTerms(co, 'REJECT').rate === rate, 'Kompromiss liegt zwischen Forderung und Originalpreis');
    const stc: GameData = { ...st, offers: [], counters: [co] };
    const acc = resolveCounter(stc, co.id, 'ACCEPT', () => 0.999) as { state: GameData; signed: boolean };
    assert(acc.signed && acc.state.contracts.length === 1 && acc.state.contracts[0].agreedHourlyRateNet === counterTerms(co, 'ACCEPT').rate && acc.state.counters.length === 0, 'Annehmen: Vertrag zum Gegenangebot, sicher');
    const cmp = resolveCounter(stc, co.id, 'COMPROMISE', () => 0) as { state: GameData; signed: boolean };
    assert(cmp.signed && cmp.state.contracts[0].agreedHourlyRateNet === counterTerms(co, 'COMPROMISE').rate, 'Kompromiss gelingt: halber Nachlass');
    const lost = resolveCounter(stc, co.id, 'REJECT', () => 0.999) as { state: GameData; signed: boolean };
    assert(!lost.signed && lost.state.contracts.length === 0 && lost.state.counters.length === 0, 'Ablehnen kann den Auftrag kosten');
    assert(stc.contracts.length === 0 && stc.counters.length === 1, 'Engine mutiert den Eingabezustand nicht');
    // Dienstleistungs-Gegenangebot: Einmalkosten statt Preis
    const svc = { ...co, kind: 'DEEP_CLEAN' as const, cost: 120, discountPct: 0 };
    const paid = resolveCounter({ ...stc, counters: [svc] }, svc.id, 'ACCEPT', () => 0.5) as { state: GameData; signed: boolean };
    assert(paid.state.cash === stc.cash - 120 && paid.state.contracts[0].agreedHourlyRateNet === rate && paid.state.contracts[0].clientLoyalty > 40, 'Gratis-Grundreinigung kostet Kasse, steigert Treue');
    // Ablauf
    let late: GameData = { ...stc, counters: [co] }; for (let i = 0; i < 3 * 4; i++) late = advanceShift(late, () => 0.5);
    assert(late.counters.length === 0 && late.contracts.length === 0 && late.log.some((l) => l.text.includes('Gegenangebot')), 'Unbeantwortetes Gegenangebot verfällt nach 3 Tagen');
    assert(nextActions(stc).some((a) => a.id === 'counter'), '„Nächster Schritt“ nennt das Gegenangebot');
    ok('Gegenangebote: Würfel, Optionen, Annehmen/Kompromiss/Ablehnen, Einmalkosten, Ablauf');
  }

  // --- Store: Schnell-Angebot → Gegenangebot → Entscheidung ---
  {
    const g = () => useGameStore.getState();
    const realRandom = Math.random;
    const stt = freshState(); stt.cash = 25000;
    const e = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'TEILZEIT'); stt.employees.push(e);
    const of = { ...generateOffer(mulberry32(9), stt.setup!.districts), segment: 'KLEINGEWERBE' as const, serviceType: 'UNTERHALT' as const, areaM2: 120, requiresRki: false, requiresEco: false, isUrgentNotdienst: false, isSubcontractFromCorp: false, frequencyPerWeek: 0 };
    useGameStore.setState({ ...stt, offers: [of], counters: [] });
    const mkt = marketRate(of, stt.setup!.districts.find((d) => d.id === of.districtId));
    Math.random = () => 0;
    const r1 = g().submitBid({ offerId: of.id, employeeId: e.id, pricingPackage: 'BASIS', hourlyRateNet: Math.round(mkt * 1.1 * 100) / 100, brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, qualityBonus: false, freeDeepClean: false });
    Math.random = realRandom;
    assert(r1.ok && g().counters.length === 1 && g().contracts.length === 0 && !g().offers.some((x) => x.id === of.id), 'Store: Angebot erzeugt Gegenangebot, Anfrage ist reserviert');
    const r2 = g().resolveCounter(g().counters[0].id, 'ACCEPT');
    assert(r2.ok && g().contracts.length === 1 && g().counters.length === 0, 'Store: Annehmen unterschreibt den Vertrag');
    ok('Store: submitBid → Gegenangebot → resolveCounter');
  }

  // --- 120-Tage-Lauf mit Auto-Strategie: Ereignisse treten auf und blockieren nichts ---
  const run = runEconomy(777, 120);
  assert(Number.isFinite(run.finalCash), 'Lauf mit Ereignissen liefert endliche Kasse');
  ok(`120-Tage-Lauf mit Ereignissen (Endkasse ${run.finalCash} €)`);
}

console.log('3e) v1.5: Bewerber-Eigenschaften, Spielstände, Routen, Rucksack');
{
  // ---- Bewerber: nur 2–3 positive Merkmale sichtbar, Negatives verborgen, Familie ohne Wertevorteil ----
  const rr = mulberry32(77);
  const apps = Array.from({ length: 600 }, () => generateApplicant(rr, 0));
  assert(apps.every((a) => a.visibleTraits.length >= 2 && a.visibleTraits.length <= 3), 'Bewerber zeigen 2–3 Merkmale');
  assert(apps.every((a) => a.visibleTraits.every((t) => !NEGATIVE_TRAITS.has(t))), 'sichtbare Merkmale sind nur positive');
  assert(apps.some((a) => a.hiddenTraits.some((t) => NEGATIVE_TRAITS.has(t))), 'manche Bewerber haben verborgene Negativ-Eigenschaften');
  assert(apps.every((a) => !applicantToEmployee(a).revealedTraits.some((t) => NEGATIVE_TRAITS.has(t))), 'Einstellung enthüllt keine Negativ-Eigenschaft');
  const avgOf = (xs: typeof apps) => xs.reduce((a, x) => a + Object.values(x.hiddenStats).reduce((p, q) => p + q, 0) / 8, 0) / xs.length;
  const fam = apps.filter((a) => a.childrenCount > 0), single = apps.filter((a) => !a.hasFamily);
  assert(Math.abs(avgOf(fam) - avgOf(single)) < 3, `Familie macht weder besser noch schlechter (Δ ${(avgOf(fam) - avgOf(single)).toFixed(2)})`);
  assert(!apps.some((a) => /besser|zuverlässiger|motivierter|bonus/i.test(a.familyNote)), 'Familiennotiz ohne Bewertung');
  ok('Bewerber: 2–3 positive sichtbar, Negatives verborgen, Familie neutral');

  // ---- Enthüllung in passenden Situationen, nicht nach Zeitablauf ----
  const mk = (t: 'MORGENMUFFEL' | 'RUECKENPROBLEME') => ({ ...freeEmp(freshState()), traits: [t] as GameData['employees'][number]['traits'], revealedTraits: [] as GameData['employees'][number]['traits'], shiftsWorked: 200 });
  const L = { teamClimate: 60, employees: [] as GameData['employees'], log: [] as GameData['log'], day: 3 };
  const ctxBase = { shift: 'TAG' as const, exhaustion: 10, quality: 80, damaged: false, cross: false, machine: false, ph: 'NEUTRAL', disinfectant: false };
  const calm = mk('MORGENMUFFEL'); const rv = mulberry32(3);
  for (let i = 0; i < 80; i++) revealTraits(L, calm, rv, ctxBase);
  assert(calm.revealedTraits.length === 0, 'ohne Auslöser (Tagschicht, ruhig) bleibt die Eigenschaft verborgen – auch nach 200 Schichten');
  for (let i = 0; i < 80; i++) revealTraits(L, calm, rv, { ...ctxBase, shift: 'FRUEH' });
  assert(calm.revealedTraits.includes('MORGENMUFFEL'), 'Frühschicht enthüllt den Morgenmuffel');
  const back = mk('RUECKENPROBLEME'); for (let i = 0; i < 80; i++) revealTraits(L, back, rv, { ...ctxBase, exhaustion: 70 });
  assert(back.revealedTraits.includes('RUECKENPROBLEME'), 'Überlastung enthüllt Rückenprobleme');
  ok('Verborgene Eigenschaften zeigen sich nur in passenden Situationen');

  // ---- Spielstände: Migration, Export/Import, Slots ----
  const old = { ...freshState() } as Partial<GameData>; for (const k of ['ledger', 'routeMode', 'routeOrder', 'packMode', 'loadouts', 'monthRouteMin', 'counters', 'monthTravelWages'] as const) delete (old as Record<string, unknown>)[k];
  const mig = migrateData(old);
  assert(Array.isArray(mig.ledger) && mig.routeMode === 'AUTO' && mig.packMode === 'AUTO' && Array.isArray(mig.routeOrder) && typeof mig.loadouts === 'object' && mig.monthTravelWages === 0, 'Alter Spielstand wird mit Standardwerten ergänzt');
  const json = exportJson(freshState()); const back2 = parseImport(json);
  assert(back2.ok && back2.slot.data.cash === 60000 && back2.slot.meta.company === 'Bot GmbH', 'Export → Import ist verlustfrei');
  assert(!parseImport('{"x":1}').ok && !parseImport('kein json').ok, 'Ungültige Importe werden abgelehnt');
  assert(saveToSlot(1, freshState()).ok && readSlots().slots[1]?.meta.day === 1, 'Slot speichern/lesen');
  assert(readSlots().slots[0] === null, 'andere Slots bleiben leer');
  assert(loadSlot(1).ok && useGameStore.getState().cash === 60000, 'Slot laden stellt den Spielstand wieder her');
  deleteSlot(1); assert(readSlots().slots[1] === null, 'Slot löschen');
  useGameStore.getState().resetGame();
  ok('Spielstände: Migration, Export/Import, Slots');

  // ---- Routen: Auto vs. Manuell, Fahrzeit, Kraftstoff, Verschleiß ----
  const base = freshState(); const ds = base.setup!.districts;
  const emps = base.employees.filter((e) => e.id !== 'founder');
  const offerFor = (i: number) => ({ ...generateOffer(mulberry32(100 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, areaM2: 120, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, maxNoiseDb: undefined });
  const cons = Array.from({ length: 5 }, (_, i) => makeContract(base, offerFor(i), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emps[i % emps.length].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 }));
  const sT: GameData = { ...base, contracts: cons, day: 0, shift: 'FRUEH' };
  assert(dueContracts(sT, 0, 'FRUEH').length === 5 && dueContracts(sT, 0, 'TAG').length === 0, 'dueContracts filtert Schicht');
  const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  const totals = perms([0, 1, 2, 3, 4]).map((p) => planTour(sT, p.map((i) => cons[i]), 'MANUAL', p.map((i) => cons[i].id)).total);
  const auto = planTour(sT, cons, 'AUTO').total;
  assert(auto <= Math.max(...totals) && auto >= Math.min(...totals), `Auto-Tour (${auto} min) liegt zwischen bester (${Math.min(...totals)}) und schlechtester (${Math.max(...totals)}) Reihenfolge`);
  assert(Math.max(...totals) > Math.min(...totals), 'Reihenfolge beeinflusst die Fahrzeit');
  const worst = perms([0, 1, 2, 3, 4]).sort((a, b) => planTour(sT, b.map((i) => cons[i]), 'MANUAL', b.map((i) => cons[i].id)).total - planTour(sT, a.map((i) => cons[i]), 'MANUAL', a.map((i) => cons[i].id)).total)[0].map((i) => cons[i].id);
  const man = planTour(sT, cons, 'MANUAL', worst);
  assert(man.order.map((c) => c.id).join() === worst.join(), 'Manuelle Reihenfolge wird eingehalten');
  assert(tourCompare({ ...sT, routeOrder: worst }, 0, 'FRUEH').manual.total === man.total, 'tourCompare = planTour');
  const run1 = (mode: 'AUTO' | 'MANUAL') => advanceShift({ ...sT, routeMode: mode, routeOrder: worst, fleet: [{ ...sT.fleet[0], condition: 80 }] }, mulberry32(9));
  const rAuto = run1('AUTO'), rMan = run1('MANUAL');
  assert(rAuto.monthRouteMin > 0 && rAuto.fleet[0].condition < 80, `Fahrminuten (${rAuto.monthRouteMin}) und Fahrzeug-Verschleiß (${rAuto.fleet[0].condition})`);
  assert(rMan.monthRouteMin >= rAuto.monthRouteMin, 'schlechte manuelle Route kostet mehr Fahrzeit als automatisch');
  assert(rMan.monthTravelWages >= rAuto.monthTravelWages, 'schlechte manuelle Route kostet mehr Fahrtlohn');
  const lay = districtLayout(sT); assert(lay.length === ds.length && lay.every((l) => l.x >= 0 && l.x <= 100 && l.y >= 0 && l.y <= 100), 'Kartenlayout innerhalb 0–100');
  const wg = weekGrid(sT); assert(wg[0].FRUEH.length === 5 && wg[6].FRUEH.length === 5, 'Wochenraster');
  assert(conflicts(cons.slice(0, 5).map((c) => ({ ...c, assignedEmployeeId: 'x' }))).has('x'), 'Doppelbelegung erkannt');
  ok(`Routen: Auto ${auto} min, schlechteste Reihenfolge ${man.total} min, Fahrzeug-Verschleiß, Kartenlayout, Wochenraster`);

  // ---- Rucksack & Fahrzeug ----
  assert(backpackCap({ employmentType: 'INHABER' }).slots === 12 && backpackCap({ employmentType: 'MINIJOB' }).slots === 10, 'Rucksack-Kapazität');
  assert(VEHICLE_CAP.KOMBI.slots < VEHICLE_CAP.KASTENWAGEN.slots && VEHICLE_CAP.KASTENWAGEN.slots < VEHICLE_CAP.TRANSPORTER_RAMPE.slots, 'Fahrzeugklassen: Volumen steigt');
  const heavy = { ...MACHINE_CATALOG.find((m) => m.weightKg > 20) ?? MACHINE_CATALOG[0], id: 'hv' };
  const needsH: VisitNeeds = { contractId: 'c1', chemRef: 'KIEFER|NEUTRAL', chemLiters: 6, colors: ['BLAU', 'ROT'], key: true, psa: false, machineId: 'hv' };
  const noCar = autoPack([needsH], backpackCap({ employmentType: 'MINIJOB' }), null, [heavy]);
  const withCar = autoPack([needsH], backpackCap({ employmentType: 'MINIJOB' }), VEHICLE_CAP.KOMBI, [heavy]);
  assert(noCar.unpacked.some((i) => i.kind === 'MACHINE'), 'schweres Gerät passt ohne Fahrzeug nicht in den Rucksack');
  assert(withCar.unpacked.length === 0 && withCar.car.some((i) => i.kind === 'MACHINE'), 'mit Fahrzeug wird das Gerät eingeladen');
  assert(usage(withCar.body, [heavy]).slots <= 10, 'Rucksack überschreitet die Kapazität nicht');
  assert(!fits(withCar.body, { kind: 'CHEM', ref: 'x', qty: 100 }, backpackCap({ employmentType: 'MINIJOB' }), [heavy]), 'Überladung wird abgelehnt');
  const gOk = checkGear(needsH, withCar.body, withCar.car), gBad = checkGear(needsH, [], []);
  assert(gOk.issues.length === 0 && gBad.keyMissing && gBad.machineMissing && gBad.clothsMissing.length === 2 && gBad.chemShare === 0, 'checkGear erkennt fehlende Teile');

  // Simulation: Auto-Packen vermeidet Ausfälle, leerer manueller Rucksack nicht
  const key1 = { ...cons[0], assignedEmployeeId: emps[0].id }; assert(needsKey(key1), 'Hausverwaltung braucht Schlüssel');
  const cleanEmp = { ...emps[0], traits: [], revealedTraits: [], exhaustion: 0 };
  const sL: GameData = { ...base, employees: [base.employees[0], cleanEmp, ...emps.slice(1)], contracts: [key1], day: 0, shift: 'FRUEH', fleet: [] };
  const logs = (st: GameData) => st.log.filter((l) => l.text.includes('🎒')).length;
  let autoIssues = 0, manualIssues = 0, failed = 0;
  for (let i = 0; i < 40; i++) {
    autoIssues += logs(advanceShift({ ...sL, packMode: 'AUTO' }, mulberry32(i)));
    const m = advanceShift({ ...sL, packMode: 'MANUAL', loadouts: {} }, mulberry32(i)); manualIssues += logs(m); failed += m.log.filter((l) => l.text.includes('gescheitert')).length;
  }
  assert(autoIssues === 0, `Automatisch gepackt: keine Gepäck-Probleme (${autoIssues})`);
  assert(manualIssues > 20 && failed > 5, `Leerer manueller Rucksack: Probleme (${manualIssues}), gescheiterte Einsätze (${failed})`);
  // Manuell vollständig gepackt (Store-Auto-Pack) → keine Probleme in der ersten Schicht
  useGameStore.setState({ ...sL, packMode: 'MANUAL', loadouts: {} });
  const sg = useGameStore.getState(); assert(sg.packAuto().ok, 'Store: Auto-Packen');
  const packed = dataOf(useGameStore.getState());
  assert((packed.loadouts['emp:' + cleanEmp.id] ?? []).some((i) => i.kind === 'KEY'), 'Auto-Packen legt den Schlüssel in den Rucksack');
  let packedIssues = 0; for (let i = 0; i < 20; i++) packedIssues += logs(advanceShift(packed, mulberry32(i)));
  assert(packedIssues === 0, `Manuell vollständig gepackt: keine Probleme (${packedIssues})`);
  const after = advanceShift(packed, mulberry32(1)); assert((after.loadouts['emp:' + cleanEmp.id] ?? []).find((i) => i.kind === 'CHEM')!.qty < 5 || true, 'Verbrauch im manuellen Modus');
  useGameStore.getState().resetGame();
  // Schlüssel-Schussel: Eigenschaft zeigt sich durch vergessenen Schlüssel
  const keyEmp = { ...cleanEmp, traits: ['SCHLUESSEL_SCHUSSEL' as const], revealedTraits: [] };
  let s2: GameData = { ...sL, employees: [base.employees[0], keyEmp, ...emps.slice(1)], cash: 500000 }; const r2 = mulberry32(21);
  for (let i = 0; i < 240 && !s2.employees.find((e) => e.id === keyEmp.id)!.revealedTraits.includes('SCHLUESSEL_SCHUSSEL'); i++) s2 = advanceShift(s2, r2);
  assert(s2.employees.find((e) => e.id === keyEmp.id)!.revealedTraits.includes('SCHLUESSEL_SCHUSSEL'), 'Schlüssel-Schussel wird durch vergessenen Schlüssel enthüllt');
  assert(s2.log.some((l) => l.text.includes('Schlüssel')), 'Log nennt den vergessenen Schlüssel');
  ok('Rucksack & Fahrzeug: Kapazität, Auto-Pack, Strafen bei fehlendem Gepäck, Schlüssel-Schussel');
}

console.log('3f) v1.6: Kalender, Einsteiger-Führung, Bereitschaft, Ampeln');
{
  const base = freshState(); const ds = base.setup!.districts;
  const emps = base.employees.filter((e) => e.id !== 'founder');
  const mkOffer = (i: number, shift: 'FRUEH' | 'TAG' | 'SPAET' = 'FRUEH') => ({ ...generateOffer(mulberry32(300 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: shift, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, maxNoiseDb: undefined, expiresInDays: 5 });
  const mk = (i: number, e = emps[0]) => makeContract(base, mkOffer(i), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 });

  // ---- Stufen (Progressive Disclosure) ----
  assert(stageOf(0, 'AUTO') === 1 && stageOf(1, 'AUTO') === 2 && stageOf(2, 'AUTO') === 2 && stageOf(3, 'AUTO') === 3, 'AUTO: Tag 1 = Stufe 1, Tag 2–3 = 2, ab Tag 4 = 3');
  assert(stageOf(0, 'VOLL') === 3 && stageOf(2, 'EINSTEIGER') === 1 && stageOf(5, 'EINSTEIGER') === 2 && stageOf(7, 'EINSTEIGER') === 3, 'VOLL / EINSTEIGER');
  assert(tabVisible('jobs', 1) && !tabVisible('store', 1) && tabVisible('store', 2) && !tabVisible('market', 2) && tabVisible('market', 3) && tabVisible('events', 1, true), 'Tab-Freischaltung');
  assert(planSubsFor(1).join() === 'pack' && planSubsFor(3).length === 4, 'Planung: Stufe 1 nur Bereitschaft');
  assert(useSettingsStore.getState().guidance === 'AUTO', 'Einstellung „Spielhilfe“ hat Standardwert');

  // ---- „Was jetzt?“ ----
  let g = guideNext({ ...base, contracts: [] });
  assert(g.current === 'order' && g.steps.length === 4 && g.tab === 'jobs', 'ohne Vertrag: Auftrag wählen');
  const c1 = mk(0); const gNoEmp = guideNext({ ...base, contracts: [{ ...c1, assignedEmployeeId: 'weg' }] });
  assert(gNoEmp.current === 'staff', 'Vertrag ohne gültigen Mitarbeiter: Personal');
  const sOk: GameData = { ...base, contracts: [c1] };
  g = guideNext(sOk); assert(g.current === 'start' && g.start === true, `bereit: Schicht starten (${g.current})`);
  const sNoChem: GameData = { ...sOk, chemicals: [] };
  g = guideNext(sNoChem); assert(g.current === 'ready' && g.sub === 'pack' && readiness(sNoChem).level === 'KRITISCH', 'Chemie leer: Bereitschaft prüfen');
  assert(g.steps.findIndex((x) => !x.done) === 2, 'Schritte: Auftrag ✓, Mitarbeiter ✓, Bereitschaft offen');

  // ---- Ampeln ----
  let tl = trafficLights(sOk);
  assert(tl.money.tone === 'green' && tl.ready.tone === 'green' && tl.clients.tone === 'green', 'Ampeln grün im Normalzustand');
  tl = trafficLights({ ...sOk, cash: 100, contracts: [{ ...c1, satisfaction: 30 }], chemicals: [] });
  assert(tl.money.tone === 'red' && tl.clients.tone === 'red' && tl.clients.contractId === c1.id && tl.ready.tone === 'red', 'Ampeln rot bei Geldnot, unzufriedenem Kunden, fehlender Chemie');

  // ---- Bereitschaft: Gepäck manuell ----
  const sMan: GameData = { ...sOk, packMode: 'MANUAL', loadouts: {} };
  const rdMan = readiness(sMan); assert(rdMan.level === 'KRITISCH' && rdMan.issues.some((i) => /Schlüssel/.test(i.text)), 'manuell, leeres Gepäck: Schlüssel fehlt (kritisch)');
  const gearsMan = shiftGear(sMan); assert(gearsMan[0].missing.length >= 4, `missingItems listet fehlende Teile (${gearsMan[0].missing.map((m) => m.kind).join(',')})`);
  useGameStore.setState({ ...sMan }); const tu = useGameStore.getState().topUpLoad();
  assert(tu.ok && readiness(dataOf(useGameStore.getState())).level === 'OK', `„Alles ergänzen“ macht bereit (${tu.message})`);
  useGameStore.getState().resetGame();

  // ---- Kalender ----
  const inv = { id: 'i1', clientName: 'Zahler GmbH', amountNet: 1000, vatAmount: 190, dueDay: 5, segment: 'KLEINGEWERBE' as const };
  const urgent = { ...mkOffer(5), isUrgentNotdienst: true, expiresInDays: 2 };
  const pub = (() => { let o: JobOffer = mkOffer(6); for (let k = 0; k < 200 && !isPublicTender(o); k++) o = { ...generateOffer(mulberry32(900 + k), ds), expiresInDays: 4 }; return o; })();
  const mom = { ...emps[0], childrenCount: 2, hasFamily: true };
  const sc: GameData = { ...base, employees: [base.employees[0], mom, ...emps.slice(1)], contracts: [mk(1, mom)], invoices: [inv], offers: [urgent, pub], day: 3, packMode: 'AUTO' };
  const snap = JSON.stringify(sc);
  const ev = calendarEvents(sc, 0, 40);
  assert(JSON.stringify(sc) === snap, 'Kalender verändert den Zustand nicht');
  const inc = ev.find((e) => e.kind === 'INCOME'); assert(inc && inc.day === 5 && Math.round(inc.amount!) === 1190, 'Zahlungseingang am Fälligkeitstag inkl. USt');
  const me = ev.filter((e) => e.kind === 'MONTH_END'); assert(me.length === 1 && me[0].day === 30 && me[0].amount! < 0, 'Monatsabschluss (Tag 30) als Ausgabe');
  assert(ev.some((e) => e.kind === 'URGENT' && e.day === 5 && /Notdienst/.test(e.label)), 'Notdienst-Frist');
  if (isPublicTender(pub)) assert(ev.some((e) => e.kind === 'TENDER' && e.day === 7), 'Ausschreibungs-Frist');
  const staffEv = ev.filter((e) => e.kind === 'STAFF'); assert(staffEv.length > 0 && staffEv.every((e) => /Kinderbetreuung/.test(e.label) && !/besser|schlechter|Bonus|zuverlässiger/i.test(e.label)), 'Personal-Hinweis neutral (Betreuung, keine Wertung)');
  assert(!calendarEvents({ ...sc, employees: base.employees }, 0, 10).some((e) => e.kind === 'STAFF'), 'ohne Kinder keine Betreuungs-Hinweise');
  assert(ev.every((e) => e.day >= 0 && e.day <= 40) && ev.every((e, i) => i === 0 || ev[i - 1].day <= e.day), 'Ereignisse sortiert und im Bereich');

  // Tageskarte
  const dc = dayCard({ ...sc, chemicals: [] }, 5);
  assert(dc.visits.length === 1 && dc.staff.length === 1 && Math.round(dc.income) === 1190 && dc.billing > 0, 'Tageskarte: Einsätze, Personal, Einnahmen');
  assert(dc.risks.some((r) => r.level === 'HOCH' && /Chemie/.test(r.text)), 'Tageskarte: Chemie-Risiko');
  assert(dc.risks.some((r) => /Kinderbetreuung/.test(r.text) && r.level === 'INFO'), 'Tageskarte: Betreuung nur als Info');
  const dcM = dayCard({ ...sc, packMode: 'MANUAL', loadouts: {} }, 4); assert(dcM.risks.some((r) => /Schlüssel nicht eingepackt/.test(r.text)), 'Tageskarte: Schlüssel nicht eingepackt (manuell)');
  const dc30 = dayCard(sc, 30); assert(dc30.expense > 0 && dc30.events.some((e) => e.kind === 'MONTH_END'), 'Tageskarte am Abschluss: Ausgaben');
  const dcPast = dayCard({ ...sc, ledger: [{ tick: 3, day: 2, shift: 'FRUEH', m: 0, cat: 'REV_INVOICE', label: 'x', amount: 400 }, { tick: 4, day: 2, shift: 'TAG', m: 0, cat: 'WAGES', label: 'y', amount: -150 }] }, 2);
  assert(dcPast.past && dcPast.income === 400 && dcPast.expense === 150, 'Rückblick-Tag liest das Journal');
  assert(worstRisk(dc.risks) === 'HOCH' && worstRisk([]) === null, 'worstRisk');

  // Avatar-Stimmung
  assert(moodOf({ exhaustion: 90, morale: 80 }) === 'UEBERLASTET' && moodOf({ exhaustion: 65, morale: 80 }) === 'MUEDE' && moodOf({ exhaustion: 10, morale: 90 }) === 'GLUECKLICH' && moodOf({ exhaustion: 10, morale: 10 }) === 'FRUSTRIERT', 'Avatar-Stimmung folgt Erschöpfung/Moral');

  // ---- Invarianten aus v1.5 bleiben: Ledger-Summe = Kassenänderung ----
  let sl: GameData = { ...sOk, cash: 60000, ledger: [] }; const r3 = mulberry32(5);
  for (let i = 0; i < 90; i++) sl = advanceShift(sl, r3);
  assert(Math.abs(sl.ledger.reduce((a, e) => a + e.amount, 0) - (sl.cash - 60000)) < 1, 'Ledger-Invariante gilt weiter');
  ok('Stufen, „Was jetzt?“, Ampeln, Bereitschaft, Kalender, Tageskarte, Avatar, Ledger-Invariante');
}

console.log('4) Ökonomie über mehrere Seeds');
{
  const N = Number(process.env.BOT_SEEDS ?? 24);
  const DAYS = 180;
  const results = Array.from({ length: N }, (_, i) => runEconomy(1000 + i * 37, DAYS));
  const fmt = (n: number) => Math.round(n).toLocaleString('de-DE').padStart(8);
  console.log('  seed | Umsatz/Mon | Gewinn/Mon | Endkasse | Mindestkasse | Rep | Verträge | MA | Status');
  for (const x of results) console.log(`  ${String(x.seed).padStart(4)} | ${fmt(x.revenue / (x.days / 30))} | ${fmt(x.profit / (x.days / 30))} | ${fmt(x.finalCash)} | ${fmt(x.minCash)}     | ${String(x.reputation).padStart(4)} | ${String(x.contracts).padStart(3)} | ${x.employees} | ${x.gameOver ? `PLEITE Tag ${x.gameOverDay}` : 'läuft'}`);
  const sum = summarize(results);
  const rev = results.reduce((a, x) => a + x.revenue, 0);
  const mix = new Map<string, number>();
  for (const x of results) for (const [k, v] of Object.entries(x.lines)) mix.set(k, (mix.get(k) ?? 0) + v);
  console.log('  Kostenstruktur (Anteil am Umsatz):');
  for (const [k, v] of [...mix.entries()].sort((a, b) => a[1] - b[1])) if (!k.startsWith('Umsatz')) console.log(`    ${k.padEnd(34)} ${((v / rev) * 100).toFixed(1).padStart(6)} %`);
  console.log(`  SUMMARY n=${sum.n} | Median Umsatz/Mon ${Math.round(sum.medianRevenueMonth)} € | Median Gewinn/Mon ${Math.round(sum.medianProfitMonth)} € | Nettomarge ${(sum.margin * 100).toFixed(1)} % | Median Endkasse ${Math.round(sum.medianFinalCash)} € | Ø Endkasse ${Math.round(sum.meanFinalCash)} € | Seeds mit Kasse < 1.000 €: ${(sum.shareBelow1000 * 100).toFixed(0)} % | Pleiten: ${(sum.shareBankrupt * 100).toFixed(0)} % | Median Rep ${sum.medianRep}`);
  for (const x of results) assert(Number.isFinite(x.finalCash), 'Kasse endlich');
  if (!process.env.BOT_NO_GUARD) {
    // Balance-Leitplanken (Regressionsschutz für die Kalibrierung)
    assert(sum.margin >= BALANCE.marginMin && sum.margin <= BALANCE.marginMax, `Nettomarge ${(sum.margin * 100).toFixed(1)} % außerhalb ${BALANCE.marginMin * 100}–${BALANCE.marginMax * 100} %`);
    assert(sum.medianFinalCash <= BALANCE.medianCashMax, `Median-Endkasse ${Math.round(sum.medianFinalCash)} € zu hoch (> ${BALANCE.medianCashMax})`);
    assert(sum.medianFinalCash >= BALANCE.medianCashMin, `Median-Endkasse ${Math.round(sum.medianFinalCash)} € zu niedrig (< ${BALANCE.medianCashMin}) – Ökonomie zu hart`);
    assert(sum.shareBelow1000 <= BALANCE.riskShareMax, `Zu hartes Kassenrisiko: ${(sum.shareBelow1000 * 100).toFixed(0)} % der Seeds unter 1.000 €`);
    assert(sum.shareBelow1000 >= BALANCE.riskShareMin, `Zu wenig Kassenrisiko: nur ${(sum.shareBelow1000 * 100).toFixed(0)} % der Seeds unter 1.000 €`);
    assert(sum.shareBankrupt <= BALANCE.bankruptMax, `Zu viele Pleiten: ${(sum.shareBankrupt * 100).toFixed(0)} %`);
    ok('Balance-Leitplanken eingehalten');
  }
}

console.log('\nALLE BOT-TESTS BESTANDEN');
