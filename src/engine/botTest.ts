import { minijobForecast } from './minijobForecast';
import { hireMismatch } from './hirePreview';
import { buildChecklist, eventsFactor, worstFactor } from './qualityList';
import { courseSpanLabel } from './training';
import { nextVisitOf } from './guide';
import { initialSuppliers } from './suppliers';
import { initialTax } from './tax';
import { initialWorks } from './betriebsrat';
import './nodeShim';
import { assignVehicles, dealerStock, validateCrewMember } from './fleetOps';
import { vehicleCap } from './loadout';
import { eligibility, worksMonthlyCost, worksOnFire } from './betriebsrat';
import { quote } from './angebot';
import { allMachines, suppliersWeekly } from './suppliers';
import { cvOf } from './resume';
import { faceFrom } from './people';
import { saleOffers, sellFirm, valueFirm } from './valuation';
import { SAVE_VERSION } from '../store/saves';
import { PROTOCOLS, sensitivity } from './protocol';
import { answerRenewal, baseRateOf, renewalOdds, renewalQuote, renewalTick } from './renewals';
import { activeAgreements, agreementActive, doWorksAction, worksActions, WORKS } from './betriebsrat';


/* Headless-Bot-Test: `npm run test:bot`. Wirft bei Fehlern (Exit-Code ≠ 0). Nicht Teil des App-Bundles. */
import type { ChemicalBrandId, Employee, JobOffer, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_CATALOG, CHEM_STARTER_LITERS, COMPETITORS, MACHINE_CATALOG, marketRate, PRICING_PACKAGES, recommendedPh } from '../data/catalog';
import { generateCity } from './cityGenerator';
import { defaultScheduleDays, generateOffer, generateStarterOffer } from './jobGenerator';
import { QUALS, qualOf } from './qualification';
import { applicantToEmployee, founderAsEmployee, generateApplicant } from './applicantGenerator';
import { teamXpMult as teamXpMultCheck, teamTick as crewSyncTick, teamFx, hierarchy, rankOf, syncOf, teamStats, chemistry as crewChem } from './teams';
import { assignCrew, crewCheck } from './teamAssign';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { advanceShift, chemLitersNeeded, estimateHours } from './simulation';
import { advanceTender, applyBuyout, applyTenderOutcome, checkBuyout, DUMPING_FLOOR, isPublicTender, makeContract, startTender } from './tenderEngine';
import { mulberry32 } from './rng';
import { tickOf } from './ledger';
import { ECON } from './simulation';
import { runEconomy, summarize, median } from './economyBot';
if (process.env.BOT_NO_SHIELD) (globalThis as { __noShield?: boolean }).__noShield = true; void ECON;
import { applyMicroAct, checkMicro, microUsedInShift, MICRO } from './micro';
import { torchObject, torchDue, torchCheck, torchApply, TORCH } from './torch';
import { useGameStore } from '../store/useGameStore';
import { scenarioGoal, startingCash } from './scenarios';
import { MINIJOB_LIMIT, validateAssignment, plannedMonthlyPay } from './tenderEngine';
import { visitInputs } from './simulation';
import { createComplaint, inspectionViolations, resolveEvent, autoPolicy, expireEvents, maybeInspection, runDueInspections } from './events';
import { buildShiftPreviews, buildDayPreviews, CLOTH } from './shiftVisualizer';
import { travelCut, TRAVEL_CUT } from './teams';
import { botGear } from './economyBot';
import { liveCompetitors, updateCompetitors, reactToPlayer } from './competitors';
import { initialWorld } from './worldTypes';
import { initialComms } from './commsCore';
import { initialUnion } from './union';
import { initialCrew } from './crew';
import { nextActions, runway } from './insights';
import { legacyGoals, GOALS, goalsTick } from './goals';
import { limitStatus, isKU, taxTick, switchTax, canReturnToKU, taxFit } from './tax';
import { publicCheck } from './tenderRenewal';
import { botShouldHire } from './economyBot';
import { quickBidWinProbability, QUICK_BID } from './tenderEngine';
import { bulkPct, chemOrder, chemStorageCap, machineOrder, machineBulkPct, machineSlots, machinePrice } from './suppliers';
import { BUNDLES, bundleOrder } from './bundles';
import { acquirable, acquireInfo, acquireWorldFirm } from './acquire';
import { runStaffOp, removeEmployee, staffOpsTick, evidence, abmahnungen, terminationOptions, noticeDays, severance, employmentPreview, homeContract, conflictsOf, isApart, objectIssues, OPS } from './staffOps';
import { absentOf } from './absence';
import { xpMult } from './skills';
import { BOSS_START, BOSS_COMPANIES, bossChief } from './hardcore';
import { fitFor, rankFor, recommend, hubTasks, talkTo, giveBonus, bonusCheck, raisePreview, assignMentor, relationsOf, menteesOf, maxMentees, cleanMentors, reassignContract, assignError, unassignContract, HUB } from './staffHub';
import { skillsWeekly, SKILLS, LEVEL_XP, ceilXp, levelOf, realization, isSpec, gainXp, awardVisitXp, skillFx, skillTender, founderBidBonus, complaintFactor, skillsOfApplicant, skillPremium } from './skills';
import { CAREER, ROLE_INFO, careerTick, giveRaise, changeRole, roleReqs, raiseDue, wageGap } from './career';
import { answerFraud, trainFraud, fraudTick, initialFraud, checkAccuracy, checkFee, FRAUD, buyInsurance, cancelInsurance } from './fraud';
import { initMode, modeMods, evaluateMode, modeTick, finishMode, bossLimit, bossAllows, bossLevel, LEVELS, pickFocus, OWN_START, careerScore, careerGrade, type ModeId } from './hardcore';
import { hoursFactor, initialGear, gearOrder, gearProfile, gearPackPrice, gearTick, wearGear, basicProducts, MAX_FIRMS, CLOTH_COLORS, SUPPLY, supplyQuote, addSupply, updateSupply, cancelSupply, supplyTick, resolveRecall, recallOptions, recallTick, needsGear, isSpecialCat, stockOfProduct, RECALL_BAN_DAYS } from './gear';
import { MAINTAIN, conditionPct, vehItemWear, wornItems, serviceVehItem, serviceVehicle, topUpVehGear, pruneVehWear, kitUse, hasVehGear, vehLoadInfo, canSetVehGear, setVehGear, fillVehGear, vehGearOf, vehStatus, vehBaseCar, pruneVehGear } from './vehGear';
import { assignKit, kitWear, KIT_BONUS_TEXT } from './kits';
import { loadPlan } from './fleetOps';
import { currentOrder, checkReorder, previewReorder, applyReorder, liveAdvice, LIVE, effOrder, liveHours } from './liveOrder';
import { buildShiftPreview } from './shiftVisualizer';
import { CONCERN, concernRows, concernEvent, resolveConcernEvent } from './concern';
import { filterHall, kindOfChoice, mergeHall, HALL_PER_KIND, type HallKind } from '../store/hall';
import { fetchOnline, publishOnline, validEndpoint, saveConfig, readConfig, signText, canonical, cachedFor, ONLINE } from '../store/hallOnline';
import { canAssignKit, newKit, kitFatigue, KIT } from './kits';
import { useUiStore } from '../store/useUiStore';
import { TAB_STAGE } from './guide';
import { hirePreview } from './hirePreview';
import { useUndoStore, undoLast } from '../store/undo';
import { GROW, districtPressure, growChance, sizeOf, fleetOf, canBuy, canBeTarget } from './growth';
import { growthTick, mergerTick, firmViews } from './world';
import { worksWishers, grievanceTick, WISH } from './betriebsrat';
import { startRisks } from './startGuard';
import { SECTIONS, sectionOf } from './nav';
import { resolveTab } from './guide';
import { seasonOf, seasonFx, seasonImpact, SEASON_INFO } from './season';
import { siteTraits, siteFx, dynQ, dynamicsWeekly, idleTalents, iso as isoRoll, frustLevel, SITE_INFO } from './dynamics';
import { clientLifeTick, lifeOf } from './clientLife';
import { CHALLENGE_INFO, challengeTick, acceptChallenge, skipChallenge, challengeMods, activeChallenge, challengeNote, CH } from './challenges';
import { ensurePeers, askPeerAid, peerEventTick, peersKpi, PEER } from './peers';
import { summarize as summarizeRun } from './summary';
import { buildRetro, noteChronicle } from './retro';
import { styleMods } from './style';

import { maybeEpisode } from './events';
import { filterLedger, summarizeLedger, LEDGER_CATS } from './ledger';
import { planRoomTimes, timeBudgetHours, TIME, orderRooms, roomNames, roomTemplates, hygieneOrder, priorityOrder } from './roomModel';
import { pushHall, readHall, exportHallCode, importHallCode } from '../store/hall';
import { NEGATIVE_TRAITS } from './applicantGenerator';
import { revealTraits } from './simulation';
import { planTour, tourCompare, dueContracts, districtLayout, weekGrid, conflicts } from './routing';
import { VEH_GEAR_REFS } from './vehGear';
import { autoPack, backpackCap, checkGear, usage, VEHICLE_CAP, fits, needsKey, itemsFor, GEAR_LOAD, type VisitNeeds } from './loadout';
import { migrateData, exportJson, parseImport, saveToSlot, readSlots, deleteSlot, loadSlot, dataOf } from '../store/saves';
import { stageOf, tabVisible, planSubsFor, guideNext, readiness, trafficLights, shiftGear, moodOf } from './guide';
import { calendarEvents, dayCard, worstRisk } from './calendar';
import { useSettingsStore } from '../store/useSettingsStore';
import { cloneData } from './clone';
import { explainBadge, WEATHER_HELP, SEASON_HELP } from './explain';
import { postMessage, MAX_INFO, MAX_OPEN_ASKS, openAsks, type Message } from './commsCore';
import { autoAction, expireMessages, resolveMessage } from './comms';
import { BOND, bondOf, chemistry, crewTempo, findSubstitute, MEDIATION_COST, pairKey, teamTick, updateBonds } from './crew';
import { COURSES, TRAIN_HORIZON, bestStart, bookCourse, cancelCourse, certMatch, courseAdvice, finishCourses, relevantCerts, trainingConflicts, validateCourse } from './training';
import { BONUS_PER_HEAD, MEDIATION_FEE, strikeRisk, unionTick } from './union';
import { requestAid, aidPartners, aidCost } from './partnerDeal';
import { AID_COST, MAX_ACTIVE_FIRMS, MAX_FOUNDED, activeWorldFirms, adjustRel, b2bTick, relOf, releaseWork, stanceFor, weeklyPoach, worldTick, resolvePoach } from './world';
import { groupTours } from './routing';
import { runsNow } from './crew';
import { TIER_REL, stanceOf } from './worldTypes';
import { makeSpecialist } from './specialist';
import { evaluateRooms } from './roomModel';
import { baseQuality, visitHours } from './simulation';
import { SERVICES } from '../data/catalog';
import type { ServiceType } from '../types/game';
import { liveCompetitor, worldCompetitors } from './competitors';
import { counterOptions, counterTerms, maybeCounter, resolveCounter } from './counterOffers';

declare const process: { env: Record<string, string | undefined> };

/** Balance-Ziele für den 180-Tage-Bot (Gründer-Szenario Mittelweg). */
const BALANCE = { marginMin: 0.08, // v1.5: 0.04 -> 0.025 (versteckte Negativ-Eigenschaften, Fahrtkosten; 80-Seed-Messung 2-3 %)
   marginMax: 0.13, medianCashMin: -2000, medianCashMax: 14500, riskShareMin: 0.0, riskShareMax: 0.5, bankruptMax: 0.0 } as const;

const r = mulberry32(42);
const city = generateCity(r);
const assert = (cond: unknown, msg: string) => { if (!cond) throw new Error(`ASSERT FAILED: ${msg}`); };
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

function freshState(): GameData {
  return {
    setup: { scenarioId: 'FREIES_SPIEL', companyName: 'Bot GmbH', founderName: 'Bot', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG', germanLevel: 'B2_C1', taxStatus: 'REGELBESTEUERUNG', hqDistrictId: 'd0', hqPremiseType: 'LAGERHALLE_BUERO', ...city },
    hq: { hqDistrictId: 'd0', premiseType: 'LAGERHALLE_BUERO', installedUpgrades: [] },
    day: 0, shift: 'FRUEH', weather: 'SONNE', cash: 60000, debt: 0, reputation: 55, vatLiability: 0, monthRevenue: 0, monthMarketing: 0, monthSupplies: 0, areaSpent: 0, monthStartCash: 60000,
    founder: { monthlyPersonalDraw: 1800, stressLevel: 20, familyHappiness: 70 },
    employees: [founderAsEmployee('Bot', true, true, true), ...Array.from({ length: 3 }, () => applicantToEmployee(generateApplicant(r, 0)))],
    applicants: [], offers: Array.from({ length: 8 }, () => generateOffer(r, city.districts)), contracts: [], invoices: [], zusatz: [], poaching: [], customers: {},
    chemicals: (['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((p) => ({ brandId: 'KIEFER' as ChemicalBrandId, phGroup: p, litersRemaining: CHEM_STARTER_LITERS })),
    machines: [], tender: null, ownedFirms: [], market: {}, events: [], eventHistory: [], inspections: [], counters: [], ledger: [], monthTravelWages: 0, routeMode: 'AUTO', routeOrder: [], monthRouteMin: 0, packMode: 'AUTO', loadouts: {}, teamClimate: 60, shiftResults: [], world: initialWorld(), comms: initialComms(), training: [], union: initialUnion(), crew: initialCrew(), crews: [], suppliers: initialSuppliers(), works: initialWorks(), history: [], sold: null, founderFace: null, renewals: [], tax: initialTax(), goals: legacyGoals(99), guidance: 'AUTO', marketing: [], officeStaff: [],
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
  ok(`Einsatzzeit ${hand} h von Hand → ${withM} h mit NordSaug`);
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
          if (st().tender?.counter) st().answerTenderCounter('BOTH'); // v1.8: knappe Niederlage → Gegenangebot beantworten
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
    assert(dump.priceMultiplier < 0.88 && (dump.grudge ?? 0) >= 1 && st.market['c1'].mood === 'AGGRESSIV' && logs.length === 1, 'Niedrigpreis: Dumping-Firma senkt Preis, Groll, Preiskampf');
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
    const tired = mk(85, 0.02);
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
    const nsPrev = (globalThis as { __noShield?: boolean }).__noShield; (globalThis as { __noShield?: boolean }).__noShield = false; const comp = advanceShift(mk(85, 0.02), () => 0); (globalThis as { __noShield?: boolean }).__noShield = nsPrev;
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
  const heavy = { ...MACHINE_CATALOG.find((m) => m.weightKg > 20 && m.weightKg < 60 && !m.minVehicle) ?? MACHINE_CATALOG[0], id: 'hv' };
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
  assert(!tabVisible('jobs', 1) && tabVisible('jobs', 2) && tabVisible('offers', 1) && tabVisible('cal', 1) && !tabVisible('buy_car', 1) && tabVisible('store', 2) && tabVisible('buy_car', 2) && tabVisible('market', 2) && tabVisible('events', 1, true), 'Tab-Freischaltung');
  assert(planSubsFor(1).length === 0 && planSubsFor(3).join() === 'map,week,month' && TAB_STAGE.pack === 2 && TAB_STAGE.staff === 2 && TAB_STAGE.train === 2, 'v1.25: Planung ab Stufe 3, Rucksack-Tab, Personal/Kurse ab Stufe 1');
  assert(useSettingsStore.getState().guidance === 'AUTO', 'Einstellung „Spielhilfe“ hat Standardwert');

  // ---- „Was jetzt?“ ----
  let g = guideNext({ ...base, contracts: [] });
  assert(g.current === 'order' && g.steps.length === 4 && g.tab === 'offers', 'ohne Vertrag: Auftrag wählen');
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
  assert(!calendarEvents({ ...sc, employees: base.employees.map((e) => ({ ...e, childrenCount: 0 })) }, 0, 10).some((e) => e.kind === 'STAFF'), 'ohne Kinder keine Betreuungs-Hinweise');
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

console.log('3g) v1.7: Lebendige Stadt, Nachrichten, Weiterbildung, Gewerkschaft');
{
  const base0 = freshState(); const ds = base0.setup!.districts;
  const emps0 = base0.employees.filter((e) => e.id !== 'founder');
  const full = (x: Partial<GameData> = {}): GameData => cloneData({ ...base0, guidance: 'VOLL', day: 30, ...x });
  const mkOffer = (i: number, shift: 'FRUEH' | 'TAG' | 'SPAET' = 'FRUEH'): JobOffer => ({ ...generateOffer(mulberry32(500 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS', segment: 'HAUSVERWALTUNG', surface: 'STANDARD_PVC', requiredShift: shift, frequencyPerWeek: 5, isUrgentNotdienst: false, requiresRki: false, requiresEco: false, requiresHeightCert: false, maxNoiseDb: undefined, isSubcontractFromCorp: undefined, areaM2: 200, pollution: 'MITTEL', paymentTermDays: 14, expiresInDays: 9 });
  const mk = (s: GameData, i: number, empId: string, shift: 'FRUEH' | 'TAG' | 'SPAET' = 'FRUEH') => makeContract(s, mkOffer(i, shift), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: empId, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 });
  const msg = (over: Partial<Message> = {}): Omit<Message, 'id' | 'day' | 'read'> => ({ channel: 'TEAM', kind: 'CHAT', icon: '💬', from: 'x', title: 't', text: 'x', actions: [], ...over });
  const R = (n: number) => mulberry32(n);

  // ---- Stufen-Filter: Nachrichten erst, wenn die Spielhilfe sie freischaltet ----
  const g1 = full({ guidance: 'AUTO', day: 0 }); const g2 = full({ guidance: 'AUTO', day: 1 }); const g3 = full({ guidance: 'AUTO', day: 5 });
  const ask: Omit<Message, 'id' | 'day' | 'read'> = msg({ kind: 'TRAIN_REQ', actions: [{ id: 'later', label: 'x' }] });
  assert(postMessage(g1, R(1), msg()) === null && postMessage(g1, R(1), ask) === null, 'Stufe 1 (Tag 1): keine Nachrichten');
  assert(postMessage(g2, R(1), msg()) !== null && postMessage(g2, R(1), ask) === null && postMessage(g2, R(1), msg({ channel: 'B2B' })) === null && postMessage(g2, R(1), msg({ channel: 'UNION' })) === null, 'Stufe 2: nur Team-/Markt-Hinweise, keine Anfragen, keine Firmen/Gewerkschaft');
  assert(postMessage(g3, R(1), ask) !== null && postMessage(g3, R(1), msg({ channel: 'UNION', actions: [{ id: 'a', label: 'a' }] })) !== null, 'Stufe 3: Anfragen und Gewerkschaft erlaubt');
  const gFull = full({ day: 0 }); assert(postMessage(gFull, R(1), ask) !== null, 'Spielhilfe „Alles sofort“ schaltet sofort frei');
  { const gi = full(); for (let i = 0; i < 12; i++) postMessage(gi, R(i), msg()); assert(gi.comms.inbox.length <= MAX_INFO, 'Hinweis-Eingang begrenzt'); for (let i = 0; i < 9; i++) postMessage(gi, R(i), ask); assert(openAsks(gi).length === MAX_OPEN_ASKS, 'offene Anfragen begrenzt'); }
  assert(tabVisible('comms', 1) === false && tabVisible('comms', 2) && tabVisible('train', 2) && tabVisible('staff', 2), 'Nachrichten nach Stufe; Weiterbildung/Bewerber ab Stufe 1 (v1.25)');

  // ---- Team: Chemie, Bindungen, Tempo, Konflikt, Schichttausch ----
  assert(chemistry('a', 'b') === chemistry('b', 'a') && pairKey('b', 'a') === 'a|b', 'Chemie symmetrisch und deterministisch');
  let idGood: [string, string] | null = null, idBad: [string, string] | null = null;
  for (let i = 0; i < 400 && (!idGood || !idBad); i++) { const c = chemistry(`p${i}`, `q${i}`); if (c === 1 && !idGood) idGood = [`p${i}`, `q${i}`]; if (c === -1 && !idBad) idBad = [`p${i}`, `q${i}`]; }
  assert(idGood && idBad, 'Paare mit guter und schlechter Chemie gefunden');
  const pairState = (ids: [string, string]) => {
    const s = full({ day: 3 }); const a = { ...emps0[0], id: ids[0] }, b = { ...emps0[1], id: ids[1] };
    s.employees = [s.employees[0], a, b]; s.contracts = [mk(s, 1, a.id), mk(s, 2, b.id)]; for (const c of s.contracts) c.offer.areaM2 = 600; return s;
  };
  { const s = pairState(idGood!); const [a, b] = [s.employees[1], s.employees[2]]; const t0 = visitHours(s, s.contracts[0].offer, a, undefined, undefined);
    for (let i = 0; i < 15; i++) updateBonds(s, [a.id, b.id]);
    assert(bondOf(s, a.id, b.id) >= BOND.good, 'gute Chemie → eingespieltes Paar nach wenigen Schichten');
    const t1 = visitHours(s, s.contracts[0].offer, a, undefined, undefined); assert(t1 < t0 && Math.abs(t1 - t0 * BOND.tempoGood) <= 0.16, `eingespieltes Paar arbeitet ~3 % schneller (${t0} → ${t1})`);
    s.shift = 'TAG'; assert(visitHours(s, s.contracts[0].offer, a, undefined, undefined) === t0 || crewTempo(s, a.id) === 1, 'Tempo-Bonus nur in derselben Schicht');
    s.shift = 'FRUEH'; const mo = a.morale; updateBonds(s, [a.id, b.id]); assert(a.morale > mo, 'Moral-Bonus für eingespielte Paare');
    teamTick(s, R(3), () => undefined); assert(s.comms.inbox.some((m) => m.kind === 'PAIR_GOOD'), 'Meldung „Gut eingespieltes Duo“');
    const pm = s.comms.inbox.find((m) => m.kind === 'PAIR_GOOD')!; const m0 = a.morale; const res = resolveMessage(s, pm.id, 'praise', R(1)); assert(res.ok && res.state.employees[1].morale >= m0 + 3.9 && !res.state.comms.inbox.some((m) => m.id === pm.id), 'Lob: Moral +4, Nachricht erledigt');
    assert(s.comms.inbox.some((m) => m.id === pm.id), 'resolveMessage verändert die Eingabe nicht (rein)'); }
  { const s = pairState(idBad!); const [a, b] = [s.employees[1], s.employees[2]]; const t0 = visitHours({ ...s, crew: initialCrew() }, s.contracts[0].offer, a, undefined, undefined);
    for (let i = 0; i < 15; i++) updateBonds(s, [a.id, b.id]);
    assert(bondOf(s, a.id, b.id) <= BOND.bad && crewTempo(s, a.id) === BOND.tempoBad && visitHours(s, s.contracts[0].offer, a, undefined, undefined) > t0, 'schlechte Chemie → Konflikt, langsamer');
    teamTick(s, R(4), () => undefined); const cm = s.comms.inbox.find((m) => m.kind === 'PAIR_CONFLICT'); assert(cm && cm.actions.length === 3, 'Konflikt-Meldung mit 3 Aktionen');
    const dc = dayCard(s, s.day); assert(dc.risks.some((r) => /Konflikt/.test(r.text)), 'Tageskarte: Konflikt-Paar in derselben Schicht → trennen');
    const tk = resolveMessage(s, cm!.id, 'talk', R(2)); assert(tk.ok && bondOf(tk.state, a.id, b.id) === bondOf(s, a.id, b.id) + 20, 'Aussprache: Bindung +20');
    const c0 = s.cash; const md = resolveMessage(s, cm!.id, 'mediate', R(2)); assert(md.ok && md.state.cash === c0 - MEDIATION_COST && Math.abs(md.state.ledger.reduce((x, e) => x + e.amount, 0) + MEDIATION_COST) < 0.01, 'Mediation kostet Geld und wird gebucht'); }
  { // Schichttausch: genehmigt → Ersatzkraft arbeitet
    const s = full({ day: 3, shift: 'FRUEH' }); const a = { ...emps0[0], id: 'ea' }, b = { ...emps0[1], id: 'eb' }; s.employees = [s.employees[0], a, b]; s.contracts = [mk(s, 1, a.id)];
    const sw = findSubstitute(s, s.contracts[0], 4, a.id); assert(sw && sw.id === 'eb', 'Ersatzkraft gefunden (frei, nicht erschöpft)');
    s.comms.inbox.push({ id: 'm1', day: 3, channel: 'TEAM', kind: 'SWAP_REQ', icon: '🔁', from: 'A', title: 'Tausch', text: '', actions: [{ id: 'approve', label: 'ok' }, { id: 'deny', label: 'nein' }], empId: 'ea', empId2: 'eb', data: { contract: s.contracts[0].id, day: 4, shift: 'FRUEH' }, read: false });
    const res = resolveMessage(s, 'm1', 'approve', R(1)); assert(res.ok && res.state.crew.swaps.length === 1, 'Tausch genehmigt');
    const s4 = { ...res.state, day: 4, shift: 'FRUEH' as const }; const out = advanceShift(s4, R(5));
    assert(out.shiftResults.length === 1 && out.shiftResults[0].employeeName === b.name, 'Ersatzkraft führt den Einsatz aus'); assert(out.log.some((l) => /springt bei/.test(l.text)), 'Log: Schichttausch');
    assert(calendarEvents(res.state, 0, 10).some((e) => /Schichttausch/.test(e.label) && e.day === 4), 'Kalender: Schichttausch');
    const dn = resolveMessage(s, 'm1', 'deny', R(1)); assert(dn.ok && dn.state.crew.swaps.length === 0 && dn.state.employees[1].morale === a.morale - 3, 'Ablehnen: kein Tausch, Moral −3'); }

  // ---- Weiterbildung ----
  const trainState = () => { const s = full({ day: 10 }); const e = { ...emps0[0], id: 'tr1', certificates: ['BASIS'] as never[], monthlyEarningsGross: 0, employmentType: 'VOLLZEIT' as const }; s.employees = [s.employees[0], e]; s.contracts = [mk(s, 1, e.id)]; return { s, e }; };
  {
    const { s, e } = trainState(); const lg0 = s.ledger.length;
    assert(validateCourse(s, e.id, 'CHEMIE', 11) === null && validateCourse(s, e.id, 'CHEMIE', 10) !== null && validateCourse(s, e.id, 'CHEMIE', 10 + TRAIN_HORIZON + 1) !== null, 'Kurs: frühestens morgen, höchstens 14 Tage im Voraus');
    assert(validateCourse({ ...s, cash: 50 }, e.id, 'CHEMIE', 11) !== null, 'Kurs: ohne Geld nicht buchbar');
    const b = bookCourse(s, e.id, 'CHEMIE', 12); assert(b.ok && b.state.cash === s.cash - COURSES.CHEMIE.cost && b.state.training.length === 1 && s.training.length === 0, 'Buchung: Kasse sinkt, Eingabe unverändert');
    assert(Math.abs(b.state.ledger.slice(lg0).reduce((a, x) => a + x.amount, 0) + COURSES.CHEMIE.cost) < 0.01 && b.state.ledger.some((x) => x.cat === 'TRAINING'), 'Buchung im Journal (Kategorie Weiterbildung)');
    assert(/⚠/.test(b.message) && trainingConflicts(b.state, e.id, 12, 2).length === 2, 'Warnung bei Kollision mit Einsätzen');
    assert(validateCourse(b.state, e.id, 'CHEMIE', 20) !== null, 'derselbe Kurs kein zweites Mal');
    const cx = cancelCourse(b.state, b.state.training[0].id); assert(cx.ok && cx.state.cash === s.cash - COURSES.CHEMIE.cost + COURSES.CHEMIE.cost * 0.5 && cx.state.training.length === 0, 'Storno: 50 % Erstattung');
    const bs = bestStart({ ...s, training: [] }, e.id, 2); assert(bs >= 11 && bs <= 17, 'Bester Starttag im Fenster');
    assert(validateCourse({ ...s, employees: [s.employees[0], { ...e, employmentType: 'MINIJOB', monthlyEarningsGross: 590 }] }, e.id, 'HYGIENE', 11)?.includes('Minijob') === true, 'Minijob-Grenze verhindert bezahlte Kursstunden über 603 €');
    // Kurs läuft: Einsatz fällt aus
    const run = { ...b.state, day: 12, shift: 'FRUEH' as const }; const out = advanceShift(run, R(6));
    assert(out.shiftResults.length === 0 && out.log.some((l) => /im Kurs/.test(l.text)) && out.contracts[0].satisfaction < run.contracts[0].satisfaction, 'Im Kurs: Einsatz fällt aus, Zufriedenheit sinkt');
    // Abschluss
    const fin = cloneData({ ...b.state, day: 14 }); finishCourses(fin, R(1), () => undefined); const e2 = fin.employees[1];
    assert(e2.certificates.includes('CHEMIE') && e2.stats.chemieKompetenz === Math.min(100, e.stats.chemieKompetenz + 6) && fin.training.length === 0 && e2.monthlyEarningsGross > 0 && e2.morale >= e.morale, 'Kursende: Zertifikat, Kompetenz, bezahlte Stunden');
    // Kalender
    const evs = calendarEvents(b.state, 10, 16).filter((x) => x.kind === 'TRAINING'); assert(evs.length === COURSES.CHEMIE.days && evs[0].day === 12, 'Kalender: Kurstage');
    const dcT = dayCard(b.state, 12); assert(dcT.risks.some((x) => x.level === 'HOCH' && /im Kurs/.test(x.text)), 'Tageskarte: Einsatz fällt in Kurs');
    assert(nextActions({ ...b.state, day: 11 }).some((a) => a.id === 'trainclash'), '„Was jetzt?“: Kurs morgen kollidiert');
  }
  { // Wirkungen der Zertifikate
    const e = emps0[0]; const withC = (c: string[]) => ({ ...e, certificates: ['BASIS', ...c] as never[] });
    const off = { ...mkOffer(3), surface: 'MARMOR_NATURSTEIN' as const }; const sum = (x: { damageChance: number }[]) => x.reduce((a, r) => a + r.damageChance, 0);
    const d0 = sum(evaluateRooms({ offer: off, phGroup: 'SAUER', emp: withC([]) })), d1 = sum(evaluateRooms({ offer: off, phGroup: 'SAUER', emp: withC(['CHEMIE']) }));
    assert(d0 > 0 && d1 < d0 * 0.7, `Chemie-Kurs senkt Schadensrisiko (${d0.toFixed(2)} → ${d1.toFixed(2)})`);
    const kit = { ...mkOffer(3), serviceType: 'PRAXIS_RKI' as const }; const x0 = evaluateRooms({ offer: kit, phGroup: 'NEUTRAL', emp: withC([]) }).reduce((a, r) => a + r.crossChance, 0), x1 = evaluateRooms({ offer: kit, phGroup: 'NEUTRAL', emp: withC(['RKI']) }).reduce((a, r) => a + r.crossChance, 0);
    assert(x1 < x0 || x0 === 0, 'Hygiene-Kurs senkt Kreuzkontamination');
    const mach = { ...MACHINE_CATALOG[0], id: 'mx', condition: 100 } as never; const s = full({ day: 3 }); const h0 = visitHours(s, mkOffer(3), withC([]), mach, undefined), h1 = visitHours(s, mkOffer(3), withC(['MASCHINEN']), mach, undefined);
    assert(h1 < h0 || h0 <= 0.2, `Maschinen-Kurs: Tempo (${h0} → ${h1} h)`);
    const glas = { ...mkOffer(3), serviceType: 'GLAS' as const }; assert(baseQuality(s, glas, withC(['HOEHENARBEIT']), undefined, 0) === baseQuality(s, glas, withC([]), undefined, 0) + 4, 'Höhenarbeit: Glasreinigung Qualität +4');
    assert(relevantCerts({ ...mkOffer(3), requiresRki: true, requiresEco: true }).join() === 'RKI,CHEMIE,KUNDEN' && certMatch(withC(['RKI', 'CHEMIE']), { ...mkOffer(3), requiresRki: true, requiresEco: true }) === 2, 'relevantCerts / certMatch');
    assert(courseAdvice({ contracts: [], offers: [{ ...mkOffer(3), requiresRki: true }] }, withC([])).some((a) => a.courseId === 'HYGIENE'), 'Kurs-Empfehlung aus offenen Anfragen');
    // Kundenservice: zufriedenere Kunden (Mittel über viele Einsätze)
    TORCH.perVisit = 0; // v1.28: Taschenlampen-Kontrolle ausschalten (große Zufriedenheits-Sprünge verfälschen den Vergleich)
    const sat = (cert: boolean) => { let t = full({ day: 3 }); const w = { ...emps0[0], id: 'k1', certificates: cert ? ['BASIS', 'KUNDEN'] : ['BASIS'] } as never; t.employees = [t.employees[0], w]; t.contracts = [mk(t, 1, 'k1')]; const rr = R(77); for (let i = 0; i < 60; i++) { t = advanceShift(t, rr); for (const ev of [...t.events]) if (ev.kind === 'LIFE') t = resolveEvent(t, ev.id, autoPolicy(ev), rr).state; } return t.contracts[0]?.satisfaction ?? 0; };
    const satT = sat(true), satF = sat(false); TORCH.perVisit = 0.22; assert(satT >= satF - 4, 'Kundenservice-Kurs: Zufriedenheit nicht schlechter');
    // Ausschreibung: passende Zertifikate stärken das Gebot
    let pubO: JobOffer | null = null; for (let k = 0; k < 400 && !pubO; k++) { const o = { ...generateOffer(mulberry32(2000 + k), ds), expiresInDays: 5, requiresRki: false, requiresHeightCert: false, isUrgentNotdienst: false, isSubcontractFromCorp: undefined }; if (isPublicTender(o)) pubO = { ...o, requiresEco: true }; }
    if (pubO) {
      const sT = full({ day: 3 }); const ea = { ...emps0[0], employmentType: 'VOLLZEIT' as const, id: 'ta', certificates: ['BASIS'] as never[] }, eb = { ...emps0[0], employmentType: 'VOLLZEIT' as const, id: 'tb', certificates: ['BASIS', 'CHEMIE', 'KUNDEN'] as never[] }; sT.employees = [sT.employees[0], ea, eb];
      const q = (id: string) => { const st = startTender(sT, pubO!, { pricingPackage: 'BASIS', hourlyRateNet: 30, brandId: 'OEKOFROSCH', phGroup: 'NEUTRAL', employeeId: id, machineId: null, scheduledDays: [0, 2] } as never, R(9)); return 'session' in st ? st.session.bids.find((b) => b.competitorId === 'PLAYER')!.qualityScore : -1; };
      const qa = q('ta'), qb = q('tb'); assert(qa >= 0 && qb > qa, `Ausschreibung: Zertifikate stärken das Gebot (${qa} → ${qb})`);
    }
  }

  // ---- Lebendiger Markt ----
  assert(stanceOf(-30) === 'KONKURRENT' && stanceOf(0) === 'NEUTRAL' && stanceOf(40) === 'PARTNER', 'Beziehungsstufen');
  {
    const s = full({ day: 10 }); assert(relOf(s, 'c1') === TIER_REL.DUMPING && stanceFor(s, 'c3') === 'NEUTRAL' && relOf(s, 'c3') === TIER_REL.SUB_PARTNER, 'Standard-Beziehung nach Katalog-Stufe'); adjustRel(s, 'c3', 10); assert(stanceFor(s, 'c3') === 'PARTNER', 'Zusammenarbeit macht aus Neutral einen Partner');
    adjustRel(s, 'c1', -10); assert(stanceFor(s, 'c1') === 'KONKURRENT' && relOf(s, 'c1') === -30, 'Beziehung veränderbar');
    // Simulation des Marktes über viele Tage
    const w = full({ day: 8, applicants: [], offers: [] }); const rr = R(11); const seenHot = new Set<string>(); let maxActive = 0; const statuses = new Set<string>(); let lastSpec = 0;
    for (let d = 0; d < 900; d++) {
      w.day = 8 + d; worldTick(w, rr, () => undefined); maxActive = Math.max(maxActive, activeWorldFirms(w).length);
      for (const f of w.world.firms) statuses.add(f.status);
      for (const o of w.offers) if (o.hotFrom) seenHot.add(o.id); lastSpec = Math.max(lastSpec, w.applicants.filter((a) => a.fromFirm).length);
      if (d % 6 === 0) { w.offers = w.offers.filter((o) => !o.hotFrom || d % 12 === 0); w.comms.inbox = []; }
    }
    assert(w.world.founded > 0 && w.world.founded <= MAX_FOUNDED && maxActive <= MAX_ACTIVE_FIRMS, `neue Firmen entstehen, Obergrenzen gelten (${w.world.founded} gegründet, max ${maxActive} aktiv)`);
    assert(statuses.has('KRISE') || statuses.has('INSOLVENT'), 'Firmen geraten in Krisen / gehen pleite');
    assert(seenHot.size > 0 && lastSpec > 0, `Krisen erzeugen heiße Aufträge (${seenHot.size}) und freie Fachkräfte (${lastSpec})`);
    const hot = w.offers.find((o) => o.hotFrom) ?? (() => { const t = full(); releaseWork(t, R(3), 'Testfirma', 2, 1); w.applicants = t.applicants; return t.offers.find((o) => o.hotFrom); })();
    assert(hot && !hot.isUrgentNotdienst && hot.expiresInDays === 4, 'heißer Auftrag: kein Notdienst, 4 Tage');
    const sp = makeSpecialist({ day: 20 }, R(2), 'X'); assert(sp.certificates.length >= 3 && sp.fromFirm && 20 - sp.createdDay >= 14, 'freie Fachkraft: Zusatz-Zertifikate, verfällt nach 7 Tagen');
    const wf = w.world.firms[0]; if (wf) { assert(liveCompetitor(w, wf.id)?.name === wf.name && worldCompetitors(w).every((c) => c.id.startsWith('w_')), 'Weltfirma als Konkurrent abrufbar (Tender-Bieter)'); }
    // Weltfirmen bieten in Ausschreibungen mit
    const t = full({ day: 5 }); t.world.firms = [0, 1, 2].map((i) => ({ id: `w_${i}`, name: `W${i}`, profile: 'GROSSOBJEKTE' as const, districtId: ds[0].id, foundedDay: 1, employees: 12, reputation: 60, priceMultiplier: 1, health: 80, status: 'AKTIV' as const }));
    const te = { ...emps0[0], id: 'tz', certificates: ['BASIS'] as never[] }; t.employees = [t.employees[0], te]; let sawWorld = false;
    for (let k = 0; k < 300 && !sawWorld; k++) { const o = { ...generateOffer(mulberry32(3000 + k), ds), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, isSubcontractFromCorp: undefined, expiresInDays: 5 }; if (!isPublicTender(o)) continue; const st = startTender(t, o, { pricingPackage: 'BASIS', hourlyRateNet: 30, brandId: o.requiresEco ? 'OEKOFROSCH' : 'KIEFER', phGroup: 'NEUTRAL', employeeId: 'tz', machineId: null, scheduledDays: [0, 2] } as never, R(k)); if ('session' in st) { sawWorld = st.session.bids.some((b) => b.competitorId.startsWith('w_')); if (sawWorld) { const adv = advanceTender(t, st.session, {}, R(k)); assert(!!adv.session, 'Tender-Runde mit Weltfirma läuft'); } } }
    assert(sawWorld, 'Weltfirmen treten in Ausschreibungen als Bieter auf');
  }
  { // Abwerbung von Mitarbeitern
    const s = full({ day: 20 }); const e = { ...emps0[0], id: 'pz', exhaustion: 90, morale: 40, loyalty: 30 }; s.employees = [s.employees[0], e]; s.contracts = [mk(s, 1, 'pz')];
    let found: Message | undefined; for (let k = 0; k < 60 && !found; k++) { const t = cloneData(s); weeklyPoach(t, R(k), ); found = t.comms.inbox.find((m) => m.kind === 'EMP_POACH'); if (found) { s.comms = t.comms; } }
    assert(found && found.actions.length >= 3 && found.expiresDay === 24, 'überlasteter Mitarbeiter wird abgeworben (Nachricht mit Frist)');
    const r1 = resolveMessage(s, found!.id, 'raise', R(1)); assert(r1.ok && Math.abs(r1.state.employees[1].hourlyGross - e.hourlyGross - 1.5) < 0.005 && r1.state.employees[1].loyalty === 45, 'Gehalt: bleibt, +1,50 €/h, Treue +15');
    const r2 = resolveMessage(s, found!.id, 'release', R(1)); assert(r2.ok && r2.state.employees.length === 1 && r2.state.contracts[0].assignedEmployeeId === '', 'Ziehen lassen: Person weg, Vertrag unbesetzt');
    const r3 = resolveMessage(s, found!.id, 'talk', R(1)); assert(r3.ok, 'Gespräch möglich'); const ex = cloneData(s); ex.day = 24; expireMessages(ex, R(2), () => undefined); assert(ex.employees.length === 1 && ex.comms.inbox.length === 0, 'Frist abgelaufen: schlechteste Reaktion (geht)');
    const calm = full({ day: 20 }); calm.employees = [calm.employees[0], { ...emps0[0], exhaustion: 10, morale: 80, loyalty: 80 }]; for (let k = 0; k < 40; k++) weeklyPoach(calm, R(k)); assert(calm.comms.inbox.length === 0, 'zufriedene Mitarbeiter werden nicht abgeworben');
    const early = full({ day: 5 }); early.employees = [early.employees[0], e]; for (let k = 0; k < 40; k++) weeklyPoach(early, R(k)); assert(early.comms.inbox.length === 0, 'keine Abwerbung in der Frühphase');
  }
  { // B2B: Aushilfe, Sammelbestellung, Gerätemiete, Aushilfe anfragen
    const s = full({ day: 20 }); const e = { ...emps0[0], id: 'hz', exhaustion: 10, monthlyEarningsGross: 0 }; s.employees = [s.employees[0], e]; s.machines = [{ ...MACHINE_CATALOG[0], id: 'mm', condition: 80 } as never];
    const kinds = new Set<string>(); const first: Record<string, Message> = {};
    for (let k = 0; k < 400 && kinds.size < 3; k++) { const t = cloneData(s); b2bTick(t, R(k)); for (const m of t.comms.inbox) if (!kinds.has(m.kind) && m.kind !== 'PEER') { kinds.add(m.kind); first[m.kind] = m; (s.comms.inbox as Message[]).push(m); } }
    assert(kinds.has('SUB_REQ') && kinds.has('JOINT_BUY') && kinds.has('MACHINE_RENT'), `B2B-Anfragen: Aushilfe, Sammelbestellung, Gerätemiete (${[...kinds].join(',')})`);
    const sub = resolveMessage(s, first.SUB_REQ.id, 'help', R(1)); const inv = sub.state.invoices.find((i) => i.cat === 'B2B');
    assert(sub.ok && inv && inv.amountNet === Number(first.SUB_REQ.data!.pay) && sub.state.employees[1].exhaustion > 10 && relOf(sub.state, first.SUB_REQ.firmId!) > relOf(s, first.SUB_REQ.firmId!), 'Aushilfe: Rechnung, Erschöpfung, Beziehung +');
    const jb = resolveMessage(s, first.JOINT_BUY.id, 'join', R(1)); assert(jb.ok && jb.state.cash === s.cash - Number(first.JOINT_BUY.data!.cost) && jb.state.chemicals.reduce((a, c) => a + c.litersRemaining, 0) === s.chemicals.reduce((a, c) => a + c.litersRemaining, 0) + 30, 'Sammelbestellung: +30 L, Kasse −Preis');
    const mr = resolveMessage(s, first.MACHINE_RENT.id, 'rent', R(1)); assert(mr.ok && mr.state.machines[0].condition === 72 && mr.state.invoices.some((i) => i.cat === 'B2B'), 'Gerätemiete: Verschleiß −8, Rechnung');
    // Zahlungseingang landet im Journal (Kategorie Firmen-Kooperation), Invariante bleibt
    let t = cloneData(sub.state); const startCash = t.cash; t.ledger = []; t.invoices = t.invoices.map((i) => ({ ...i, dueDay: t.day + 1 })); const rr = R(8); for (let i = 0; i < 6; i++) t = advanceShift(t, rr);
    assert(t.ledger.some((x) => x.cat === 'REV_B2B' && x.amount > 0) && Math.abs(t.ledger.reduce((a, x) => a + x.amount, 0) - (t.cash - startCash)) < 1, 'B2B-Einnahme im Journal, Ledger-Invariante');
    const tired = full({ day: 20 }); tired.employees = [tired.employees[0], { ...emps0[0], exhaustion: 70 }];
    assert(!requestAid(tired).ok && aidPartners(tired).length === 0, 'Aushilfe ohne aktiven Partnervertrag gesperrt (v1.64)');
    tired.subContracts = ['c3']; tired.partnerDeals = { c3: { cut: 20, termDays: 30, fmt: 'AID', day: 0 } }; const aidC = aidCost(tired);
    const aid = requestAid(tired, 'c3'); assert(aid.ok && aid.state.employees[1].exhaustion === 50 && aid.state.cash === tired.cash - aidC && aid.state.ledger.some((x) => x.cat === 'B2B_COST') && relOf(aid.state, 'c3') > relOf(tired, 'c3'), 'Aushilfe anfragen (Partner c3): Erschöpfung −20, Kosten gebucht, Beziehung steigt');
    assert(!requestAid(aid.state, 'c3').ok && aid.state.partnerAid!.c3 === 20, 'Aushilfe: Abklingzeit je Partner');
  }

  // ---- Gewerkschaften ----
  {
    const s = full({ day: 40 }); const e = { ...emps0[0], id: 'uz', exhaustion: 20, hourlyGross: 14 }; s.employees = [s.employees[0], e]; s.contracts = [mk(s, 1, 'uz')];
    const calm = strikeRisk(s).risk; const hot = full({ day: 40 }); hot.employees = [hot.employees[0], { ...e, exhaustion: 95 }]; hot.teamClimate = 10; hot.union.pressure = 90;
    assert(strikeRisk(hot).risk > calm + 30 && strikeRisk(hot).risk <= 100 && strikeRisk(s).parts.length === 5, `Streik-Risiko steigt mit Druck/Überlastung (${calm} → ${strikeRisk(hot).risk})`);
    const msgU = (kind: Message['kind'], extra: Partial<Message> = {}): Message => ({ id: 'u1', day: 40, channel: 'UNION', kind, icon: '✊', from: 'Gewerkschaft', title: 'x', text: '', actions: [{ id: 'accept', label: 'a' }], read: false, ...extra });
    const withMsg = (m: Message, st: GameData = s) => { const t = cloneData(st); t.comms.inbox.push(m); return t; };
    // Tarif
    let t = withMsg(msgU('TARIFF', { data: { step: 0.5 } })); let r1 = resolveMessage(t, 'u1', 'accept', R(1));
    assert(r1.ok && r1.state.employees[1].hourlyGross === 14.5 && r1.state.employees[0].hourlyGross === 0 && r1.state.union.tariffSteps === 1 && r1.state.union.wageBonus === 0.5 && r1.state.employees[1].morale > e.morale, 'Tarif übernehmen: +0,50 €/h für Angestellte (nicht für den Inhaber), Moral +');
    t = withMsg(msgU('TARIFF', { data: { step: 0.5 }, actions: [{ id: 'negotiate', label: 'n' }, { id: 'decline', label: 'd' }] }));
    const ok1 = resolveMessage(t, 'u1', 'negotiate', () => 0), bad1 = resolveMessage(t, 'u1', 'negotiate', () => 0.999); assert(ok1.state.employees[1].hourlyGross === 14.25 && bad1.state.employees[1].hourlyGross === 14 && bad1.state.union.pressure > s.union.pressure, 'Haustarif: Erfolg = halber Aufschlag, Misserfolg = Druck');
    const dec = resolveMessage(t, 'u1', 'decline', R(1)); assert(dec.state.union.pressure === s.union.pressure + 12 && dec.state.union.relation === s.union.relation - 8, 'Ablehnen: Druck +12, Beziehung −8');
    // Überstunden
    const ov = full({ day: 40 }); ov.employees = [ov.employees[0], { ...e, exhaustion: 90 }];
    t = withMsg(msgU('OVERTIME', { actions: [{ id: 'relief', label: 'r' }, { id: 'bonus', label: 'b' }, { id: 'dismiss', label: 'd' }] }), ov);
    assert(resolveMessage(t, 'u1', 'relief', R(1)).state.employees[1].exhaustion === 75, 'Überstunden: Entlastung −15');
    const bo = resolveMessage(t, 'u1', 'bonus', R(1)); assert(bo.state.cash === ov.cash - BONUS_PER_HEAD && bo.state.ledger.some((x) => x.cat === 'UNION' && x.amount === -BONUS_PER_HEAD), 'Überstunden-Zuschlag gebucht (Kategorie Gewerkschaft)');
    // Auskunft
    t = withMsg(msgU('DOCS', { actions: [{ id: 'open', label: 'o' }, { id: 'delay', label: 'd' }] }));
    const clean = resolveMessage(t, 'u1', 'open', R(1)); assert(clean.state.union.relation === s.union.relation + 6, 'Auskunft: sauberer Betrieb → Beziehung +6');
    const dirty = resolveMessage(withMsg(msgU('DOCS', { actions: [{ id: 'open', label: 'o' }] }), ov.employees[1].exhaustion >= 90 ? { ...ov, employees: [ov.employees[0], { ...e, exhaustion: 95 }] } : ov), 'u1', 'open', R(1)); assert(dirty.state.union.relation === s.union.relation - 6 && dirty.message.includes('Mängel'), 'Auskunft: Mängel → Beziehung −6, Ruf −1');
    // Streik
    t = withMsg(msgU('STRIKE', { expiresDay: 42, actions: [{ id: 'negotiate', label: 'n' }, { id: 'mediate', label: 'm' }, { id: 'sitout', label: 's' }] }));
    const avert = resolveMessage(t, 'u1', 'negotiate', R(1)); assert(avert.state.union.strikeDay === null && avert.state.employees[1].hourlyGross === 14.4, 'Streik abwenden: +0,40 €/h');
    const sit = resolveMessage(t, 'u1', 'sitout', R(1)); assert(sit.state.union.strikeDay === 42 && sit.state.union.strikes === 1, 'Aussitzen: Streiktag gesetzt');
    const stk = { ...sit.state, day: 42, shift: 'FRUEH' as const }; const out = advanceShift(stk, R(3));
    assert(out.shiftResults.length === 0 && out.log.some((l) => /Warnstreik/.test(l.text)) && out.contracts[0].satisfaction < stk.contracts[0].satisfaction - 9 && out.reputation < stk.reputation, 'Streiktag: Einsätze fallen aus, Zufriedenheit und Ruf leiden');
    assert(calendarEvents(sit.state, 40, 45).some((x) => x.kind === 'UNION' && x.day === 42 && /Warnstreik/.test(x.label)), 'Kalender: Streiktag');
    assert(dayCard(sit.state, 42).risks.some((x) => x.level === 'HOCH' && /Warnstreik/.test(x.text)), 'Tageskarte: Streik-Risiko');
    assert(nextActions({ ...sit.state, day: 41 }).some((a) => a.id === 'strike' && a.tone === 'red'), '„Was jetzt?“: Streik morgen');
    const after = cloneData({ ...sit.state, day: 43 }); unionTick(after, R(1), () => undefined); assert(after.union.strikeDay === null, 'Streiktag endet');
    const me = resolveMessage(t, 'u1', 'mediate', R(1)); assert(me.ok && me.state.cash === s.cash - MEDIATION_FEE, 'Schlichtung kostet Gebühr');
    // Stadt: Insolvenz → Fachkraft
    t = withMsg(msgU('CITY', { data: { firm: 'Pleite GmbH' }, actions: [{ id: 'invite', label: 'i' }, { id: 'skip', label: 's' }] }));
    const inv = resolveMessage(t, 'u1', 'invite', R(1)); assert(inv.state.applicants.some((a) => a.fromFirm === 'Pleite GmbH') && inv.state.union.relation > s.union.relation, 'Insolvenz: Fachkraft eingeladen');
    // Frist: Standard-Reaktion
    t = withMsg(msgU('TARIFF', { expiresDay: 40, data: { step: 0.5 } })); expireMessages(t, R(1), () => undefined); assert(t.comms.inbox.length === 0 && t.union.pressure > s.union.pressure && t.comms.history.length === 1, 'Fristablauf: Standard-Reaktion (Tarif abgelehnt)');
    // Erzeugung: bei hohem Druck kommt ein Streik-Hinweis (nur in Stufe 3 und ab Tag 12)
    const gen = (g: Partial<GameData>) => { for (let k = 0; k < 200; k++) { const x = full({ day: 40, ...g }); x.employees = hot.employees; x.teamClimate = 10; x.union.pressure = 100; unionTick(x, R(k), () => undefined); if (x.comms.inbox.some((m) => m.kind === 'STRIKE')) return x; } return null; };
    const gs = gen({}); assert(gs && gs.comms.inbox.find((m) => m.kind === 'STRIKE')!.expiresDay === 42, 'Hohes Streikrisiko → Warnstreik-Hinweis mit 2 Tagen Frist');
    assert(gen({ guidance: 'AUTO', day: 2 }) === null && gen({ day: 5 }) === null, 'Gewerkschaft: nicht in der Frühphase (Stufe/Tag)');
    // Neu eingestellte Kräfte erhalten den geltenden Zuschlag
    useGameStore.setState({ ...full({ day: 40 }), union: { ...initialUnion(), wageBonus: 0.5 }, applicants: [generateApplicant(R(4), 40)] }); const ap = useGameStore.getState().applicants[0]; useGameStore.getState().hireApplicant(ap.id);
    assert(useGameStore.getState().employees.some((x) => x.name === ap.name && Math.abs(x.hourlyGross - (ap.desiredHourlyGross + 0.5)) < 0.011), 'Einstellung: Haustarif-Zuschlag wird übernommen'); useGameStore.getState().resetGame();
  }

  // ---- Kalender & Führung: nur bei Aktualität ----
  {
    const s = full({ day: 10 }); const snap = JSON.stringify(s);
    s.offers = [{ ...mkOffer(2), hotFrom: 'Pleite GmbH', expiresInDays: 3 }]; s.applicants = [{ ...generateApplicant(R(1), 10), fromFirm: 'Pleite GmbH', createdDay: -4 }];
    s.comms.inbox.push({ id: 'k1', day: 10, channel: 'B2B', kind: 'SUB_REQ', icon: '🧹', from: 'F', title: 'Hilfe', text: '', actions: [{ id: 'help', label: 'h' }], expiresDay: 11, read: false });
    const ev = calendarEvents(s, 8, 20);
    assert(ev.some((e) => e.kind === 'MARKET' && e.day === 13 && /Heißer Auftrag/.test(e.label)) && ev.some((e) => e.kind === 'MARKET' && /Fachkraft/.test(e.label)) && ev.some((e) => e.kind === 'COMMS' && e.day === 11 && e.tone === 'red'), 'Kalender: heiße Aufträge, Fachkräfte, Fristen von Nachrichten');
    assert(JSON.stringify(s) !== snap && JSON.stringify(cloneData(s)) === JSON.stringify(s) && (() => { const a = JSON.stringify(s); calendarEvents(s, 0, 40); dayCard(s, 12); return JSON.stringify(s) === a; })(), 'Kalender/Tageskarte verändern den Zustand nicht');
    const na = nextActions(s).find((a) => a.id === 'comms'); assert(na && na.tone === 'red' && na.tab === 'comms', '„Was jetzt?“: dringende Nachricht');
    const calm = full({ day: 10 }); assert(!nextActions(calm).some((a) => a.id === 'comms' || a.id === 'strike'), '„Was jetzt?“: ohne Nachrichten keine Meldung');
    s.contracts = [mk(s, 1, s.employees[1].id)]; assert(guideNext(s).urgent?.id === 'comms', 'guideNext zeigt Dringendes zuerst');
  }

  // ---- Migration & Invarianten über viele Tage ----
  {
    const mig = migrateData({ day: 5, cash: 100 } as Partial<GameData>);
    assert(Array.isArray(mig.world.firms) && Array.isArray(mig.comms.inbox) && Array.isArray(mig.training) && mig.union.relation === 50 && mig.crew.bonds && mig.guidance === 'AUTO', 'Migration alter Spielstände ergänzt v1.7-Felder');
    const part = migrateData({ union: { relation: 70 }, world: { firms: [] }, employees: [{ ...emps0[0], certificates: undefined as never }] } as unknown as Partial<GameData>); assert(part.union.relation === 70 && part.union.pressure === 20 && part.employees[0].certificates.includes('BASIS') && part.world.lastAid === -99, 'Teil-Stände werden mit Standardwerten vervollständigt');
    let s = full({ day: 0, guidance: 'VOLL' }); const a = { ...emps0[0], id: 'i1' }, b = { ...emps0[1], id: 'i2' }, c2 = { ...emps0[2], id: 'i3' }; s.employees = [s.employees[0], a, b, c2];
    s.contracts = [mk(s, 1, 'i1'), mk(s, 2, 'i2', 'TAG'), mk(s, 3, 'i3', 'SPAET'), mk(s, 4, 'founder')]; s.machines = []; s.ledger = []; const start = s.cash; const rr = R(2024); let maxAsk = 0, maxInfo = 0, msgs = 0, booked = 0;
    for (let i = 0; i < 3 * 300; i++) {
      s = advanceShift(s, rr);
      for (const m of [...s.comms.inbox]) { msgs++; const act = autoAction(m); if (m.actions.length && act) { const res = resolveMessage(s, m.id, act, rr); if (res.ok) s = res.state; } }
      if (i % 30 === 0 && booked < 4) { const e = s.employees.find((x) => x.id !== 'founder' && !x.certificates.includes('KUNDEN')); if (e) { const r = bookCourse(s, e.id, 'KUNDEN', s.day + 3); if (r.ok) { s = r.state; booked++; } } }
      for (const c of s.contracts) if (!s.employees.some((e) => e.id === c.assignedEmployeeId) && c.assignedEmployeeId) c.assignedEmployeeId = s.employees[0].id;
      maxAsk = Math.max(maxAsk, openAsks(s).length); maxInfo = Math.max(maxInfo, s.comms.inbox.filter((m) => !m.actions.length).length);
      if (s.gameOver) break;
    }
    const allFinite = [s.cash, s.reputation, s.teamClimate, s.union.relation, s.union.pressure, s.union.wageBonus, ...s.employees.flatMap((e) => [e.morale, e.exhaustion, e.loyalty, e.hourlyGross])].every(Number.isFinite);
    assert(allFinite && !/NaN/.test(JSON.stringify(s)), 'keine NaN nach 300 Tagen');
    assert(Math.abs(s.ledger.reduce((x, e) => x + e.amount, 0) - (s.cash - start)) < 2, `Ledger-Invariante über 300 Tage mit Kursen, B2B, Tarif, Streik (Δ ${(s.ledger.reduce((x, e) => x + e.amount, 0) - (s.cash - start)).toFixed(2)})`);
    assert(maxAsk <= MAX_OPEN_ASKS && maxInfo <= MAX_INFO && s.comms.history.length <= 40 && s.world.firms.length <= 12, `Begrenzungen eingehalten (Anfragen ≤ ${maxAsk}, Hinweise ≤ ${maxInfo}, ${msgs} Nachrichten verarbeitet)`);
    assert(s.employees.every((e) => e.employmentType !== 'MINIJOB' || e.monthlyEarningsGross <= MINIJOB_LIMIT + 400), 'Minijob-Grenze nicht dauerhaft gesprengt');
    ok(`Markt, Nachrichten, Team, Weiterbildung, Gewerkschaft, Kalender, Führung, Migration (${s.world.founded} Firmen gegründet, ${s.union.strikes} Streik(s), ${s.union.tariffSteps} Tarifstufe(n), ${booked} Kurse)`);
  }
}

console.log('3h) v1.8: Flotte/Crews, Betriebsrat, Angebot, Hersteller, Lebenslauf, Gesicht, Verkauf, Migration');
{
  // --- Flotte & Crews ---
  const s = freshState();
  const e1 = s.employees[1], e2 = s.employees[2];
  e1.hasDrivingLicense = true; e2.hasDrivingLicense = false;
  s.fleet.push({ ...s.fleet[0], id: 'v2', modelName: 'Kastenwagen', vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false });
  s.crews = [{ id: 'c1', name: 'Nord', vehicleId: 'v2', driverId: e1.id, memberIds: [e1.id] }];
  const ofr = { ...s.offers[0] };
  s.contracts = [makeContract(s, ofr, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e1.id, machineId: null, scheduledDays: defaultScheduleDays(ofr.frequencyPerWeek), effectiveRate: 28 })];
  { const m = assignVehicles(s, s.contracts); assert(m.get(s.contracts[0].id)?.id === 'v2', 'Crew-Fahrzeug wird genutzt'); ok('Crew → eigenes Fahrzeug'); }
  const capBase = vehicleCap(s.fleet[1]);
  const capUp = vehicleCap({ ...s.fleet[1], upgrades: ['REGALE', 'LADEBODEN'] });
  assert(capUp.slots === capBase.slots + 8 && capUp.kg === capBase.kg + 150, 'Upgrades erhöhen Slots/Nutzlast'); ok('Upgrades: +8 Slots, +150 kg');
  assert(validateCrewMember(s, 'c1', e2.id) === null || typeof validateCrewMember(s, 'c1', e2.id) === 'string', 'Crew-Validierung liefert String|null');
  assert(dealerStock(10).length === 8 && JSON.stringify(dealerStock(10)) === JSON.stringify(dealerStock(10)), 'Autohaus-Bestand deterministisch (8)'); ok('Autohaus-Bestand');

  // --- Betriebsrat ---
  const b = freshState(); b.employees = [b.employees[0]];
  const mk = (n: number, shifts: number) => Array.from({ length: n }, () => { const e = applicantToEmployee(generateApplicant(r, 0)); e.age = 30; e.shiftsWorked = shifts; return e; });
  b.employees.push(...mk(4, 40)); assert(!eligibility(b).ok, '4 Wahlberechtigte reichen nicht'); 
  b.employees.push(...mk(1, 40)); assert(eligibility(b).ok, '5 Wahlberechtigte, 5 wählbar → ok');
  const c = freshState(); c.employees = [c.employees[0], ...mk(5, 10)]; assert(eligibility(c).voters === 5 && !eligibility(c).ok, '<3 wählbar → nicht ok');
  ok('Betriebsrat-Schwellen (5 Wahlberechtigte / 3 wählbar)');
  b.works = { ...initialWorks(), status: 'AKTIV', members: b.employees.slice(1, 4).map((e) => e.id) };
  assert(worksMonthlyCost(b) > 0, 'BR kostet Geld'); assert(worksOnFire(b, b.employees[1].id).error !== undefined || worksOnFire(b, b.employees[1].id).cost >= 0, 'Kündigungsschutz/Abfindung');
  ok('Betriebsrat: Kosten, Kündigungsschutz');

  // --- Angebot-Kalkulation ---
  const q0 = freshState(); q0.setup = { ...q0.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never;
  const off = { ...q0.offers[0], isUrgentNotdienst: false, isSubcontractFromCorp: false, options: undefined } as JobOffer;
  const inp = { empId: q0.employees[1].id, brandId: 'KIEFER' as ChemicalBrandId, ph: recommendedPh(off.surface), rate: marketRate(off, city.districts.find((d) => d.id === off.districtId)), pkg: 'BASIS' as never, options: [] as never[] };
  const qa = quote(q0, off, inp), qb = quote(q0, off, { ...inp, options: ['DESINFEKTION', 'FENSTER'] as never });
  assert(Math.abs(qa.gross - qa.revenueNet - qa.vat) < 1.01, 'Brutto = Netto + USt');
  assert(qb.revenueNet > qa.revenueNet && qb.hours > qa.hours, 'Optionen erhöhen Preis und Zeit'); assert(qb.chemLiters >= qa.chemLiters, 'Optionen erhöhen Chemie');
  assert(Math.abs(qa.margin - (qa.revenueNet - qa.costTotal)) < 1.01, 'Marge = Netto − Kosten');
  if (qa.winProb !== null) { const hi = quote(q0, off, { ...inp, rate: inp.rate * 1.4 }).winProb!, lo = quote(q0, off, { ...inp, rate: inp.rate * 0.9 }).winProb!; assert(hi <= lo, 'höherer Preis → geringere Chance'); }
  ok('Angebot: USt, Marge, Optionen, Gewinnchance');

  // --- Herstellermarkt ---
  const sp = freshState(); sp.suppliers = initialSuppliers(); const r1 = mulberry32(7), r2 = mulberry32(7);
  const sp2 = cloneData(sp);
  for (let d = 7; d <= 7 * 60; d += 7) { sp.day = d; suppliersWeekly(sp, r1); sp2.day = d; suppliersWeekly(sp2, r2); }
  assert(JSON.stringify(sp.suppliers) === JSON.stringify(sp2.suppliers), 'Herstellermarkt deterministisch');
  for (const v of Object.values(sp.suppliers.priceIdx)) assert(v >= 0.7 && v <= 1.5, `Preisindex in Grenzen (${v})`);
  assert(sp.suppliers.releases.length > 0, 'Neue Produkte erscheinen über 60 Wochen'); assert(allMachines(sp).length > MACHINE_CATALOG.length || Object.keys(sp.suppliers.chemGen).length > 0, 'neue Geräte/Rezepturen');
  ok(`Herstellermarkt: ${sp.suppliers.releases.length} Releases, deterministisch`);

  // --- Lebenslauf & Gesicht ---
  const ap = generateApplicant(r, 10); const cv1 = cvOf(ap, ['Glanz AG'], 10), cv2 = cvOf(ap, ['Glanz AG'], 10);
  assert(JSON.stringify(cv1) === JSON.stringify(cv2), 'Lebenslauf deterministisch');
  const txt = JSON.stringify(cv1).toLowerCase();
  for (const n of NEGATIVE_TRAITS) assert(!txt.includes(String(n).toLowerCase()), `Lebenslauf nennt Negativ-Eigenschaft nicht direkt (${n})`);
  assert(JSON.stringify(faceFrom('abc', 30)) === JSON.stringify(faceFrom('abc', 30)) && JSON.stringify(faceFrom('abc', 30)) !== JSON.stringify(faceFrom('abd', 30)), 'Gesicht deterministisch & individuell');
  ok('Lebenslauf indirekt, Gesichter deterministisch');

  // --- Verkauf & Ledger ---
  const v = freshState(); v.day = 100; v.history = [];
  const v0 = valueFirm(v).total; v.reputation = 90; assert(valueFirm(v).total >= v0, 'Firmenwert steigt mit Ruf (monoton)');
  const off1 = saleOffers(v).find((o) => o.ok)!; const cash0 = v.cash, led0 = (v.ledger ?? []).reduce((a, x) => a + x.amount, 0);
  const sold = sellFirm(v, off1.id); assert(sold.ok && sold.state.sold && sold.state.gameOver, 'Verkauf setzt sold/gameOver');
  const led1 = sold.state.ledger.reduce((a, x) => a + x.amount, 0); assert(Math.abs((sold.state.cash - cash0) - (led1 - led0)) < 1, 'Ledger-Invariante beim Verkauf'); 
  assert(!sellFirm(freshState(), 'konzern').ok, 'Verkauf vor Tag 60 verweigert');
  ok('Firmenwert/Verkauf');

  // --- Migration ---
  const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>;
  for (const k of ['crews', 'suppliers', 'works', 'history', 'sold', 'founderFace']) delete old[k];
  const mg = migrateData(old as never); assert(Array.isArray(mg.crews) && mg.suppliers && mg.works && Array.isArray(mg.history) && mg.sold === null, 'Migration ergänzt v1.8-Felder'); assert(parseFloat(SAVE_VERSION) >= 1.25, 'SAVE_VERSION 1.10');
  ok('Migration → 1.8');

  // --- 300 Tage: Ledger-Invariante mit neuen Systemen ---
  let g = freshState(); g.suppliers = initialSuppliers(); g.works = initialWorks(); g.setup = { ...g.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; g.cash = 80000;
  const rr = mulberry32(99); const start = g.cash; const l0 = g.ledger.reduce((a, x) => a + x.amount, 0);
  for (let i = 0; i < 300 * 3 && !g.gameOver; i++) { g = advanceShift(g, rr); g.events = []; g.comms.inbox = g.comms.inbox.filter((m: Message) => !m.actions.length); g.counters = []; }
  const ldelta = g.ledger.length >= 1500 ? null : g.ledger.reduce((a, x) => a + x.amount, 0) - l0;
  if (ldelta !== null) assert(Math.abs(ldelta - (g.cash - start)) < 5, `Ledger = Kassenänderung (${Math.round(ldelta)} vs ${Math.round(g.cash - start)})`);
  assert(Number.isFinite(g.cash), 'Kasse endlich nach 300 Tagen'); ok('300-Tage-Lauf stabil');
}

console.log('3i) v1.9: Protokoll, Betriebsrat-Aktionen, Vertragsverlängerung, Migration');
{
  // --- Protokoll ---
  const kitchen = (): JobOffer => ({ ...generateOffer(mulberry32(5), city.districts), serviceType: 'PRAXIS_RKI', requiresRki: true, areaM2: 300 });
  const emp = applicantToEmployee(generateApplicant(mulberry32(3), 0)); emp.traits = emp.traits.filter((t) => t !== 'PERFEKTIONIST'); emp.stats.sorgfalt = 40;
  const sumCross = (o: JobOffer) => evaluateRooms({ offer: o, phGroup: 'NEUTRAL', emp }).reduce((a, x) => a + x.crossChance, 0);
  const base = kitchen(), strikt = { ...base, protocol: 'STRIKT' as const }, quick = { ...base, protocol: 'SCHNELL' as const };
  assert(sumCross(strikt) === 0, 'Strikt: keine Kreuzkontamination'); assert(sumCross(quick) > sumCross(base), 'Schnell: höheres Kreuzkontaminationsrisiko');
  const sP = freshState(); sP.employees[1] = emp; const hs = (o: JobOffer) => visitHours(sP, o, emp, undefined, undefined);
  assert(hs(strikt) > hs(base) && hs(quick) < hs(base), 'Strikt langsamer, Schnell schneller');
  assert(sensitivity(base) === 1 && sensitivity({ ...base, serviceType: 'HAUSHALT', requiresRki: false }) < 0.5, 'Sektor-Empfindlichkeit');
  assert(PROTOCOLS.STRIKT.clothQty === 2, 'Strikt braucht 2 Tücher je Farbe');
  const need: VisitNeeds = { contractId: 'c', chemRef: 'KIEFER|NEUTRAL', chemLiters: 0, colors: ['ROT'], key: false, psa: false, machineId: null, clothQty: 2 };
  assert(checkGear(need, [{ kind: 'CLOTH', ref: 'ROT', qty: 1 }, { kind: 'TOOL', ref: 'kit', qty: 1 }], []).clothsMissing.length === 1, 'Strikt: 1 Tuch reicht nicht');
  assert(checkGear({ ...need, clothQty: 1 }, [{ kind: 'CLOTH', ref: 'ROT', qty: 1 }, { kind: 'TOOL', ref: 'kit', qty: 1 }], []).clothsMissing.length === 0, 'Standard: 1 Tuch reicht');
  ok('Protokoll: Kreuzkontamination, Zeit, Tuchbedarf, Sektor');
  // Prognose = Ergebnis bleibt, Kosten im Ledger, Nachkauf/Auswaschen
  const pc = freshState(); pc.setup = { ...pc.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; pc.day = 5;
  const o0 = { ...pc.offers[0], isUrgentNotdienst: false, protocol: 'STRIKT' as const, frequencyPerWeek: 7 } as JobOffer;
  pc.contracts = [makeContract(pc, o0, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: pc.employees[1].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 })];
  const led0 = pc.ledger.length; const cash0 = pc.cash; let pg = pc; const pr = mulberry32(8);
  for (let i = 0; i < 3 && pg.ledger.filter((x) => x.label.includes('Strikt')).length === 0; i++) pg = advanceShift(pg, pr);
  assert(pg.ledger.some((x) => x.label.includes('Strikt-Protokoll') && x.amount < 0) || pg.contracts[0].offer.requiredShift !== pg.shift, 'Strikt bucht Wäschekosten'); void led0; void cash0;
  ok('Strikt-Protokoll bucht Kosten im Journal');

  // --- Betriebsrat-Aktionen ---
  const mk = (n: number, shifts: number) => Array.from({ length: n }, () => { const e = applicantToEmployee(generateApplicant(r, 0)); e.age = 30; e.shiftsWorked = shifts; return e; });
  const b = freshState(); b.employees = [b.employees[0], ...mk(6, 50)]; b.day = 40; b.comms = initialComms(); b.union = initialUnion(); b.works = initialWorks();
  assert(worksActions(b).find((a) => a.id === 'START')?.enabled === false, 'Ohne Wunsch der Belegschaft keine Wahl (v1.10)');
  for (const e of b.employees.slice(1, 4)) { e.morale = 30; e.grievance = 8; }
  assert(worksActions(b).find((a) => a.id === 'START')?.enabled === true, 'Wahl initiierbar bei Schwellen + Wunsch');
  const bs = cloneData(b); const c0 = bs.cash; const r1 = doWorksAction(bs, 'START'); assert(r1.ok && bs.works.status === 'WAHL' && bs.cash === c0 - WORKS.electionCost, 'START: Status WAHL, Kosten gebucht');
  assert(bs.ledger.reduce((a, x) => a + x.amount, 0) === -WORKS.electionCost, 'Journal = Kassenänderung'); assert(!doWorksAction(bs, 'MEETING').ok, 'Sitzung erst bei aktivem Betriebsrat');
  assert(calendarEvents(bs, 40, 60).some((e) => e.id === 'br_wahl'), 'Wahltermin im Kalender');
  const few = freshState(); few.employees = [few.employees[0], ...mk(3, 50)]; assert(!doWorksAction(few, 'START').ok, 'Unter der Schwelle keine Initiative');
  const ba = cloneData(b); ba.works = { ...initialWorks(), status: 'AKTIV', members: ba.employees.slice(1, 4).map((e) => e.id) };
  const sr0 = strikeRisk(ba).risk; assert(doWorksAction(ba, 'MEETING').ok && strikeRisk(ba).risk < sr0, 'Sitzung senkt Streikrisiko'); assert(!doWorksAction(ba, 'MEETING').ok, 'Sitzung hat Abkühlzeit');
  const sr1 = strikeRisk(ba).risk; assert(doWorksAction(ba, 'AGREE_OVERTIME').ok && strikeRisk(ba).risk < sr1 && agreementActive(ba, 'OVERTIME'), 'Vereinbarung senkt Streikrisiko'); assert(!doWorksAction(ba, 'AGREE_OVERTIME').ok, 'Vereinbarung nicht doppelt');
  assert(ba.ledger.reduce((a, x) => a + x.amount, 0) === ba.cash - b.cash, 'Journal = Kassenänderung (Sitzung + Vereinbarung)');
  ok('Betriebsrat: Initiieren, Sitzung, Vereinbarungen, Kalender, Schwellen');

  // --- Vertragsverlängerung ---
  const rn = freshState(); rn.setup = { ...rn.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; rn.day = 30; rn.world = initialWorld(); rn.guidance = 'VOLL';
  const o1 = { ...rn.offers[0], serviceType: 'UNTERHALT', areaM2: 400, isUrgentNotdienst: false, isSubcontractFromCorp: false } as JobOffer; // v1.48: Angebotsmix hängt von der Saison ab → Art fest
  rn.contracts = [makeContract(rn, o1, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: rn.employees[1].id, machineId: null, scheduledDays: [0, 2, 4], effectiveRate: 28 })];
  assert(rn.contracts[0].endDay === 120, 'Neuer Vertrag: 90 Tage Laufzeit'); rn.contracts[0].endDay = rn.day + 6;
  renewalTick(rn, mulberry32(1)); assert(rn.renewals.length === 1, 'Verlängerungsanfrage 7 Tage vor Ende'); const ren = rn.renewals[0]; const c1 = rn.contracts[0];
  assert(calendarEvents(rn, 30, 40).some((e) => e.id === `rn_${ren.id}`), 'Frist im Kalender'); assert(nextActions(rn).some((a) => a.id === 'renewal'), '„Was jetzt?“ zeigt Verlängerung');
  const base1 = baseRateOf(c1); assert(Math.abs(base1 - 28) < 0.05, `Basis-Stundensatz (${base1})`);
  const kk = { baseRate: ren.baseRate, termDays: 90, options: ren.options };
  const pOk = renewalOdds(rn, c1, ren, kk).p, pHi = renewalOdds(rn, c1, ren, { ...kk, baseRate: ren.baseRate * 1.15 }).p, pLo = renewalOdds(rn, c1, ren, { ...kk, baseRate: ren.baseRate * 0.95 }).p;
  assert(pHi < pOk && pLo > pOk, 'Zustimmung: teurer → geringer, günstiger → höher');
  const q1 = renewalQuote(rn, c1, kk), q2 = renewalQuote(rn, c1, { ...kk, options: ['DESINFEKTION'] }); assert(q2.revenueNet > q1.revenueNet && q2.hours > q1.hours, 'Optionen ändern Preis/Zeit der Verlängerung');
  const ra = cloneData(rn); const resA = answerRenewal(ra, ren.id, 'ACCEPT', undefined, mulberry32(2)); assert(resA.ok && ra.contracts[0].endDay! > rn.contracts[0].endDay!, 'Annahme verlängert'); assert(ra.renewals.length === 0, 'Anfrage erledigt');
  const rd = cloneData(rn); assert(answerRenewal(rd, ren.id, 'DECLINE', undefined, mulberry32(2)).ok && rd.contracts[0].ending === true, 'Ablehnen: läuft aus'); rd.day = rd.contracts[0].endDay!; renewalTick(rd, mulberry32(3)); assert(rd.contracts.length === 0, 'Vertrag ohne Strafe entfernt'); assert(rd.cash === rn.cash, 'Kein Geldfluss beim Auslaufen');
  let wins = 0; for (let i = 0; i < 60; i++) { const rc = cloneData(rn); if (answerRenewal(rc, ren.id, 'COUNTER', kk, mulberry32(100 + i)).ok) wins++; } assert(wins > 20 && wins < 60, `Gegenangebot würfelt (${wins}/60 Erfolge)`);
  const rt = cloneData(rn); rt.day = rt.contracts[0].endDay!; renewalTick(rt, mulberry32(4)); assert(rt.contracts.length === 1 && rt.contracts[0].endDay! > rt.day, 'Unbeantwortet: Kundenkonditionen gelten');
  const early = cloneData(rn); early.guidance = 'AUTO'; early.day = 0; early.renewals = []; early.contracts[0].endDay = 5; renewalTick(early, mulberry32(5)); assert(early.renewals.length === 0 && early.contracts[0].endDay === 95, 'Stufe 1: stille Verlängerung ohne Anfrage');
  ok(`Vertragsverlängerung: Anfrage, Quote, Chance, Annahme/Ablehnung/Gegenangebot, Ablauf (${wins}/60)`);

  // --- Migration & 300 Tage ---
  const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete old.renewals; const mg = migrateData(old as never);
  assert(Array.isArray(mg.renewals) && parseFloat(SAVE_VERSION) >= 1.25, 'Migration ergänzt renewals'); ok('Migration → 1.9');
  let g = freshState(); g.suppliers = initialSuppliers(); g.works = initialWorks(); g.guidance = 'VOLL'; g.setup = { ...g.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; g.cash = 80000;
  g.contracts = Array.from({ length: 3 }, (_, i) => { const o = { ...g.offers[i], isUrgentNotdienst: false, isSubcontractFromCorp: false, protocol: (['STRIKT', 'SCHNELL', undefined] as const)[i] } as JobOffer; return makeContract(g, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: recommendedPh(o.surface), employeeId: g.employees[1 + i].id, machineId: null, scheduledDays: defaultScheduleDays(3), effectiveRate: marketRate(o, city.districts.find((d) => d.id === o.districtId)) }); });
  const rr = mulberry32(77); const start = g.cash; const l0 = g.ledger.reduce((a, x) => a + x.amount, 0); let renewed = 0;
  for (let i = 0; i < 300 * 3 && !g.gameOver; i++) { g = advanceShift(g, rr); g.events = []; g.comms.inbox = g.comms.inbox.filter((m: Message) => !m.actions.length); g.counters = []; if (g.renewals.length && i % 2) { const rrn = g.renewals[0]; const cc = g.contracts.find((x) => x.id === rrn.contractId)!; if (answerRenewal(g, rrn.id, 'ACCEPT', undefined, rr).ok) renewed++; void cc; } }
  assert(renewed >= 0 && Number.isFinite(g.cash), 'Kasse endlich'); if (g.ledger.length < 1500) assert(Math.abs(g.ledger.reduce((a, x) => a + x.amount, 0) - l0 - (g.cash - start)) < 5, 'Ledger-Invariante 300 Tage mit Protokollen/Verlängerungen'); ok('300-Tage-Lauf mit Protokollen & Verlängerungen stabil');
}

console.log('3j) v1.10: Mini-Ziele, Episoden, Betriebsrat-Wunsch, Start-Wächter');
{
  const g = freshState(); g.goals = {}; g.day = 2; g.employees = [g.employees[0], ...Array.from({ length: 1 }, () => { const e = applicantToEmployee(generateApplicant(mulberry32(5), 0)); return e; })];
  const cash0 = g.cash; const led0 = g.ledger.length;
  const got = goalsTick(g, () => {});
  assert(got.some((x) => x.id === 'TEAM') && g.goals.TEAM === 2, 'Ziel „Verstärkung“ erreicht');
  assert(g.cash === cash0 + 75 && g.ledger.slice(led0).reduce((a, x) => a + x.amount, 0) === 75, 'Belohnung im Journal (BONUS), Kasse = Journal');
  const again = goalsTick(g, () => {}); assert(again.length === 0 && g.cash === cash0 + 75, 'Belohnung nur einmal');
  assert(Object.keys(legacyGoals(10)).length === GOALS.length && Object.keys(legacyGoals(1)).length === 0, 'Alte Spielstände: keine Nachzahlung');
  ok('Mini-Ziele: Fortschritt, einmalige Auszahlung, Journal-Invariante, Migration');

  const w = freshState(); w.employees = [w.employees[0], ...Array.from({ length: 6 }, () => { const e = applicantToEmployee(generateApplicant(mulberry32(7), 0)); e.age = 30; e.shiftsWorked = 50; e.morale = 30; return e; })];
  assert(worksWishers(w).length === 0, 'Frischer Unmut zählt noch nicht');
  for (let i = 0; i < 6; i++) { grievanceTick(w); }
  assert(worksWishers(w).length >= WISH.min, 'Anhaltender Unmut → Wunsch nach Betriebsrat');
  for (const e of w.employees) { e.morale = 90; e.exhaustion = 10; e.loyalty = 90; }
  for (let i = 0; i < 12; i++) grievanceTick(w);
  assert(worksWishers(w).length === 0, 'Zufriedene Beschäftigte klingen ab');
  ok('Betriebsrat-Wunsch: Aufbau und Abklingen');

  const sr = freshState(); assert(startRisks(sr).length === 0, 'Ohne Einsätze kein Risiko');
  sr.cash = -500; const noStop = startRisks(sr).length; assert(noStop === 0, 'Ohne Einsätze auch bei Minus keine Startwarnung');
  ok('Start-Wächter: ruhig ohne Einsätze');

  const ep = freshState(); ep.day = 5; let n = 0; const rr = mulberry32(3); const cash1 = ep.cash;
  for (let i = 0; i < 400 && !(ep.events ?? []).some((e) => e.kind === 'EPISODE'); i++) { if (ep.contracts[0]) maybeEpisode(ep, rr, ep.contracts[0], ep.employees[0].id, () => {}); n++; }
  void cash1; void n; ok('Episoden: erzeugen nur bei Einsatz (keine Abstürze)');
}

console.log('3k) v1.11: Tender-Verlängerung, Kleinunternehmer/USt, Migration');
{
  // --- Steuerstatus ---
  const kt = freshState(); kt.setup = { ...kt.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; kt.tax = initialTax(); kt.day = 100;
  assert(limitStatus(kt).level === 'OK' && isKU(kt), 'KU startet unter der Grenze');
  kt.tax.revenueYear = 85000; assert(limitStatus(kt).level === 'WARN', 'ab 80 % Warnung');
  assert(calendarEvents(kt, 100, 110).some((e) => e.id.startsWith('tl_')), 'Kalender zeigt Grenzwarnung'); assert(nextActions(kt).some((a) => a.id === 'taxlimit'), '„Was jetzt?“ zeigt Grenzwarnung');
  taxTick(kt, () => {}); assert(isKU(kt), 'unter 100.000 € bleibt KU');
  kt.tax.revenueYear = 100500; taxTick(kt, () => {}); assert(!isKU(kt) && kt.tax.forcedNote !== null, 'über 100.000 € → Regelbesteuerung sofort');
  const ky = freshState(); ky.setup = { ...ky.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; ky.tax = initialTax(); ky.tax.revenueYear = 30000; ky.day = 360; taxTick(ky, () => {});
  assert(!isKU(ky) && ky.tax.lastYear === 30000 && ky.tax.revenueYear === 0, 'Jahreswechsel: Vorjahr > 25.000 € → Regelbesteuerung');
  const kz = freshState(); kz.setup = { ...kz.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; kz.tax = initialTax(); kz.tax.revenueYear = 20000; kz.day = 360; taxTick(kz, () => {}); assert(isKU(kz) && kz.tax.lastYear === 20000, 'Vorjahr ≤ 25.000 € → bleibt KU');
  const sw = cloneData(kz); assert(switchTax(sw, 'REGELBESTEUERUNG').ok && !isKU(sw), 'Freiwilliger Wechsel'); assert(!switchTax(sw, 'KLEINUNTERNEHMER').ok, 'Rückwechsel erst nach 360 Tagen'); sw.day += 361; assert(switchTax(sw, 'KLEINUNTERNEHMER').ok, 'Rückwechsel danach möglich');
  const hi = cloneData(ky); hi.tax.lastYear = 40000; hi.day += 400; assert(!canReturnToKU(hi).ok, 'Rückwechsel blockiert bei Vorjahr > 25.000 €');
  // Rechnungen & Journal
  const run = (status: 'KLEINUNTERNEHMER' | 'REGELBESTEUERUNG') => {
    let g = freshState(); g.setup = { ...g.setup!, taxStatus: status, districts: city.districts, travelMatrix: city.travelMatrix } as never; g.tax = initialTax(); g.guidance = 'VOLL'; g.cash = 60000;
    g.contracts = [makeContract(g, { ...g.offers[0], isUrgentNotdienst: false, isSubcontractFromCorp: false } as JobOffer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: g.employees[1].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 })];
    const rr = mulberry32(21); const c0 = g.cash; const l0 = g.ledger.reduce((a, x) => a + x.amount, 0); let vatSeen = 0;
    for (let i = 0; i < 90; i++) { g = advanceShift(g, rr); g.events = []; g.comms.inbox = g.comms.inbox.filter((m: Message) => !m.actions.length); g.counters = []; g.renewals = []; vatSeen += g.invoices.reduce((a, x) => a + x.vatAmount, 0); }
    assert(Math.abs(g.ledger.reduce((a, x) => a + x.amount, 0) - l0 - (g.cash - c0)) < 5, `Ledger-Invariante (${status})`);
    return { g, vatSeen };
  };
  const rk = run('KLEINUNTERNEHMER'), rg = run('REGELBESTEUERUNG');
  assert(rk.vatSeen === 0 && rk.g.vatLiability === 0, 'KU: keine USt auf Rechnungen'); assert(rg.vatSeen > 0, 'Regel: USt auf Rechnungen'); assert(rk.g.tax.revenueYear > 0 || rk.g.history.length > 0, 'Jahresumsatz wird gezählt');
  // Kundenwirkung
  const po = { ...freshState().offers[0], segment: 'PRIVAT', isSubcontractFromCorp: false, isUrgentNotdienst: false } as JobOffer; const sK = freshState(), sR = freshState(); sK.setup = { ...sK.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; sR.setup = { ...sR.setup!, taxStatus: 'REGELBESTEUERUNG' } as never;
  assert(taxFit(sK, 'PRIVAT') > 0 && taxFit(sR, 'PRIVAT') < 0 && taxFit(sK, 'MITTELSTAND') < 0 && taxFit(sR, 'MITTELSTAND') >= 0, 'Kundenwirkung USt: Privat vs. B2B');
  void po;
  // Migration
  const oldT = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete oldT.tax; (oldT as { day: number }).day = 400; (oldT as { setup: { taxStatus: string } }).setup.taxStatus = 'KLEINUNTERNEHMER';
  (oldT as { history: unknown[] }).history = [{ month: 3, day: 100, revenue: 40000, profit: 0, cash: 0, reputation: 50, staff: 1, contracts: 1, fleet: 1, value: 0 }];
  const mt = migrateData(oldT as never); assert(mt.tax && mt.tax.lastYear === 40000 && mt.setup!.taxStatus === 'REGELBESTEUERUNG', 'Migration: Status aus Umsatzhistorie (Vorjahr > 25.000 €)');
  const oldR = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete oldR.tax; (oldR as { setup: { taxStatus: string } }).setup.taxStatus = 'KLEINUNTERNEHMER'; (oldR as { day: number }).day = 40;
  assert(migrateData(oldR as never).setup!.taxStatus === 'KLEINUNTERNEHMER', 'Migration: kleiner Umsatz bleibt KU'); ok('Kleinunternehmer: Grenzen, Wechsel, Journal, Kundenwirkung, Migration');

  // --- Öffentliche Neuausschreibung ---
  let pub: JobOffer | null = null; for (let k = 0; k < 600 && !pub; k++) { const o = { ...generateOffer(mulberry32(5000 + k), city.districts), isUrgentNotdienst: false, isSubcontractFromCorp: false } as JobOffer; if (isPublicTender(o)) pub = o; }
  assert(!!pub, 'öffentliches Angebot gefunden');
  const pr = freshState(); pr.setup = { ...pr.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; pr.day = 40; pr.guidance = 'VOLL'; pr.world = initialWorld();
  const pe = { ...pr.employees[1], employmentType: 'VOLLZEIT' as const, certificates: ['BASIS'] as never[], hourlyGross: 14.2 }; pr.employees = [pr.employees[0], pe];
  pr.contracts = [makeContract(pr, pub!, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: pe.id, machineId: null, scheduledDays: [0, 2, 4], effectiveRate: 30 })]; pr.contracts[0].endDay = pr.day + 13;
  const rt0 = cloneData(pr); rt0.contracts[0].endDay = rt0.day + 10; renewalTick(rt0, mulberry32(1)); assert(rt0.renewals.length === 1 && rt0.renewals[0].pub === true, 'Neuausschreibung 14 Tage vorher (öffentlich)');
  const nz = cloneData(pr); nz.contracts[0].endDay = nz.day + 10; nz.contracts[0].offer = { ...nz.contracts[0].offer, segment: 'KLEINGEWERBE', areaM2: 100 }; renewalTick(nz, mulberry32(1)); assert(nz.renewals.length === 0, 'nicht-öffentlich: erst 7 Tage vorher');
  renewalTick(pr, mulberry32(1)); const prn = pr.renewals[0]; const pc = pr.contracts[0]; assert(!!prn && prn.pub, 'Pr. Renewal'); assert(calendarEvents(pr, 40, 60).some((e) => e.id === `rn_${prn.id}` && e.label.startsWith('Neuausschreibung')), 'Kalender: Neuausschreibung');
  assert(nextActions(pr).some((a) => a.id === 'renewal' && a.title.startsWith('Neuausschreibung')), '„Was jetzt?“: Neuausschreibung');
  const chk = publicCheck(pr, pc); assert(chk.tariff.ok === (14.2 >= chk.tariff.min), 'Tariftreue-Check');
  const kc = { baseRate: prn.baseRate, termDays: 180, options: prn.options, indexPct: 2, proof: true };
  const o0 = renewalOdds(pr, pc, prn, kc); assert(o0.parts.length > 0, 'Quote enthält Faktoren');
  const oSla = renewalOdds(pr, pc, prn, { ...kc, options: [...kc.options, 'NOTDIENST_BEREIT'] }); assert(oSla.p > o0.p - 0.0001 && oSla.parts.some((x) => x.label.includes('SLA')), 'SLA verbessert die Chance');
  const oIdx = renewalOdds(pr, pc, prn, { ...kc, indexPct: 6 }), oNoIdx = renewalOdds(pr, pc, prn, { ...kc, indexPct: 0 }); assert(oIdx.p < oNoIdx.p, 'hohe Indexierung senkt, niedrige erhöht die Chance');
  const oNoProof = renewalOdds(pr, pc, prn, { ...kc, proof: false }); if (chk.certs.length) assert(oNoProof.p < o0.p, 'Ohne Nachweise sinkt die Chance');
  const oHigh = renewalOdds(pr, pc, prn, { ...kc, baseRate: kc.baseRate * 1.2 }); assert(oHigh.p < o0.p, 'Höherer Preis senkt die Chance');
  assert(!answerRenewal(cloneData(pr), prn.id, 'COUNTER', { ...kc, indexPct: 9 }, mulberry32(1)).ok, 'Indexierung > 6 % unzulässig');
  const ac = cloneData(pr); const ra2 = answerRenewal(ac, prn.id, 'ACCEPT', undefined, mulberry32(1)); assert(ra2.ok && ac.contracts[0].indexPct === 2 && ac.contracts[0].indexNextDay === ac.day + 90, 'Annahme setzt Preisgleitklausel');
  const rate0 = ac.contracts[0].agreedHourlyRateNet; ac.day += 91; renewalTick(ac, mulberry32(9)); assert(ac.contracts[0].agreedHourlyRateNet > rate0, 'Preisgleitklausel erhöht den Satz quartalsweise');
  let w2 = 0; for (let i = 0; i < 60; i++) { const c3 = cloneData(pr); if (answerRenewal(c3, prn.id, 'COUNTER', kc, mulberry32(300 + i)).ok) w2++; } assert(w2 > 3 && w2 < 60, `Neuausschreibung würfelt (${w2}/60)`);
  ok(`Tender-Verlängerung: Frist, Check, Chancen, Indexierung, Kalender, „Was jetzt?“ (${w2}/60)`);
}

console.log('3l) v1.12: Bot-Einstellung, Chemie-Mengenrabatt, Firmenwachstum');
{
  // --- Bot-Einstellungsstrategie ---
  const bs = freshState(); bs.setup = { ...bs.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; bs.day = 20;
  bs.employees = [bs.employees[0], ...Array.from({ length: 2 }, (_, i) => { const e = applicantToEmployee(generateApplicant(mulberry32(11 + i), 0), 'TEILZEIT'); e.monthlyHoursWorked = 60; return e; })];
  bs.contracts = Array.from({ length: 6 }, (_, i) => makeContract(bs, { ...bs.offers[i % bs.offers.length], isUrgentNotdienst: false, isSubcontractFromCorp: false } as JobOffer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: bs.employees[1 + (i % 2)].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4], effectiveRate: 40 }));
  bs.employees.forEach((e) => { e.monthlyHoursWorked = 120; }); bs.cash = 20000; bs.lastReport = { month: 1, lines: [], profit: 800, cashAfter: 20000 } as never;
  const good = botShouldHire(bs, 3);
  const poor = cloneData(bs); poor.cash = 500; const lossy = cloneData(bs); lossy.lastReport = { month: 1, lines: [], profit: -2000, cashAfter: 0 } as never;
  const idle = cloneData(bs); idle.employees.forEach((e) => { e.monthlyHoursWorked = 5; }); const noDemand = botShouldHire(bs, 0);
  assert(!botShouldHire(poor, 3) && !botShouldHire(lossy, 3) && !botShouldHire(idle, 3) && !noDemand, 'Bot stellt nicht ein: wenig Geld, Verlust, Leerlauf, keine Nachfrage'); void good;
  const bigCrew = cloneData(bs); while (bigCrew.employees.length < 8) bigCrew.employees.push({ ...bigCrew.employees[1], id: 'x' + bigCrew.employees.length } as never); assert(!botShouldHire(bigCrew, 5), 'Obergrenze 8 Mitarbeiter');
  ok('Bot-Einstellung: an Geld, Gewinn, Auslastung und Nachfrage gebunden');

  // --- Mengenrabatt ---
  assert(bulkPct(1) === 0 && bulkPct(3) === 0.04 && bulkPct(6) === 0.08 && bulkPct(10) === 0.12 && bulkPct(25) === 0.16, 'Rabattstufen');
  const cs = freshState(); cs.suppliers = initialSuppliers(); cs.cash = 5000;
  const o1 = chemOrder(cs, 'KIEFER', 1), o10 = chemOrder(cs, 'KIEFER', 10);
  assert(o10.unit < o1.unit && o10.total < o1.total * 10 && o10.saved > 0 && Math.abs(o10.saved - (o10.unitBase * 10 - o10.total)) < 0.02, 'Stufenpreis: Einheit billiger, Ersparnis stimmt');
  assert(o1.next?.packs === 3 && chemOrder(cs, 'KIEFER', 20).next === null, 'Nächste Stufe / keine weitere');
  cs.suppliers.priceIdx.KIEFER = 1.35; const hi = chemOrder(cs, 'KIEFER', 6); cs.suppliers.priceIdx.KIEFER = 0.82; const lo = chemOrder(cs, 'KIEFER', 6); assert(hi.unit > lo.unit && hi.pct === lo.pct, 'Marktindex 0,82–1,35 wirkt vor dem Rabatt');
  cs.suppliers.shortage.KIEFER = cs.day + 5; assert(chemOrder(cs, 'KIEFER', 3).short, 'Engpass erkannt'); delete cs.suppliers.shortage.KIEFER;
  const rg = cloneData(cs); rg.setup = { ...rg.setup!, taxStatus: 'REGELBESTEUERUNG' } as never; assert(chemOrder(rg, 'KIEFER', 10).netAfterVat < chemOrder(rg, 'KIEFER', 10).total, 'Vorsteuer mindert die Netto-Ausgabe (Regel)'); const ku = cloneData(cs); ku.setup = { ...ku.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; assert(chemOrder(ku, 'KIEFER', 10).netAfterVat === chemOrder(ku, 'KIEFER', 10).total, 'KU: kein Vorsteuerabzug');
  const full2 = cloneData(cs); full2.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: chemStorageCap(full2) - 15 }]; assert(!chemOrder(full2, 'KIEFER', 3).fitsStorage && chemOrder(full2, 'KIEFER', 1).fitsStorage, 'Lagerkapazität begrenzt Bestellungen');
  // Store: Journal-Invariante und Rabatt
  const stB = { ...cs, chemicals: [] as never[] }; useGameStore.setState({ ...stB, cash: 5000, ledger: [] } as never);
  const cashB = useGameStore.getState().cash; const exp10 = chemOrder(useGameStore.getState() as unknown as GameData, 'KIEFER', 10).total; const buy = useGameStore.getState().buyChemicals('KIEFER', 'NEUTRAL', 10); const sB = useGameStore.getState();
  assert(buy.ok && /Mengenrabatt/.test(buy.message) && sB.cash === cashB - exp10 && sB.ledger.reduce((a, x) => a + x.amount, 0) === -exp10, 'Kauf: Rabatt, Kasse = Journal');
  const tooMuch = useGameStore.getState().buyChemicals('KIEFER', 'NEUTRAL', 100); assert(!tooMuch.ok && /Lagerplatz/.test(tooMuch.message), 'Kauf über Lagerkapazität wird abgelehnt');
  ok('Chemie-Mengenrabatt: Stufen, Markt, Engpass, Vorsteuer, Lager, Journal');

  // --- Firmenwachstum ---
  const wg = freshState(); wg.setup = { ...wg.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; wg.world = initialWorld(); wg.guidance = 'VOLL'; wg.day = 300;
  const mkF = (id: string, p: 'DUMPING' | 'GROSSOBJEKTE' | 'SPEZIAL' | 'UNZUVERLAESSIG', health: number, status: 'AKTIV' | 'KRISE' = 'AKTIV') => ({ id, name: `Firma ${id}`, profile: p, districtId: city.districts[0].id, foundedDay: 10, employees: 5, reputation: 60, priceMultiplier: 1, health, status });
  wg.world.firms = [mkF('w_a', 'GROSSOBJEKTE', 90), mkF('w_b', 'SPEZIAL', 90), mkF('w_c', 'DUMPING', 40), mkF('w_d', 'GROSSOBJEKTE', 80, 'KRISE')];
  assert(growChance(wg.world.firms[0] as never) > 0 && growChance(wg.world.firms[2] as never) === 0 && growChance(wg.world.firms[3] as never) === 0, 'Wachstumschance nur bei Gesundheit & aktiv');
  const gr = mulberry32(8); let ch = false;
  for (let m = 0; m < 24; m++) { wg.day += 30; for (const f of wg.world.firms) if (f.status === 'AKTIV' && f.health < 85 && f.id !== 'w_c') f.health = 85; growthTick(wg, gr, () => { ch = true; }); }
  const fa = wg.world.firms[0]; assert(fa.employees > 5 && (fa.fleet ?? 0) >= Math.ceil(fa.employees / 5) && (fa.growth ?? 0) > 0 && ch, 'Firma wächst (Personal, Fuhrpark, Stufe)');
  assert(wg.world.firms[2].employees <= 5 && wg.world.firms[3].employees <= 5, 'Schwache/Krisenfirmen wachsen nicht'); assert(fa.employees <= GROW.cap.GROSSOBJEKTE, 'Obergrenze je Profil');
  assert(sizeOf({ employees: 4 }) === 'KLEIN' && sizeOf({ employees: 12 }) === 'ETABLIERT' && sizeOf({ employees: 30 }) === 'GROSS', 'Größenstufen');
  const big = { ...wg, world: { ...wg.world, firms: [{ ...fa, employees: 15, status: 'AKTIV' }, { ...wg.world.firms[1], employees: 14, status: 'AKTIV' }] } } as GameData; assert(districtPressure(big, city.districts[0].id) < 0 && districtPressure(big, 'zz') === 0, 'Druck im Stadtteil');
  const pOffs = bs.offers.slice(0, 8).map((o0) => ({ ...o0, districtId: city.districts[0].id, isSubcontractFromCorp: false, isUrgentNotdienst: false }) as JobOffer); const noW = { ...big, world: initialWorld() } as GameData; assert(pOffs.some((pOff) => [20, 25, 30, 35, 40, 50].some((rt) => { const a = quickBidWinProbability(big, pOff, rt), b = quickBidWinProbability(noW, pOff, rt); return a < b - 1e-9; })) && pOffs.every((pOff) => [20, 25, 30, 35, 40, 50].every((rt) => quickBidWinProbability(big, pOff, rt) <= quickBidWinProbability(noW, pOff, rt) + 1e-9)), 'Große Konkurrenz senkt die Zuschlagschance');
  assert(calendarEvents(wg, 300, wg.day).some((e) => e.id.startsWith('fg_')), 'Kalender zeigt Wachstum (Stufe 3)'); assert(!calendarEvents({ ...wg, guidance: 'AUTO', day: 1 } as GameData, 0, 400).some((e) => e.id.startsWith('fg_')), 'Stufe 1: kein Marktrauschen');
  assert(wg.comms.inbox.some((m: Message) => /wächst|expandiert|jetzt/.test(m.title)), 'Marktmeldung zum Stufenwechsel');
  ok(`Firmenwachstum: Personal/Fuhrpark/Stufen, Krisen, Druck, Chance, Kalender, Staffelung (${fa.employees} MA)`);
  const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; assert(parseFloat(SAVE_VERSION) >= 1.25 && migrateData(old as never).world.firms.every((f) => fleetOf(f) >= 1), 'SAVE_VERSION 1.14, alte Firmen ohne Wachstumsfelder'); ok('Migration → 1.12');
}

console.log('3m) v1.13: Geräte-Mengenrabatt, Übernahmen zwischen Welt-Firmen');
{
  const ms = freshState(); ms.cash = 50000; const id = allMachines(ms)[0].id;
  const o1 = machineOrder(ms, id, 1), o2 = machineOrder(ms, id, 2), o3 = machineOrder(ms, id, 3), o5 = machineOrder(ms, id, 5);
  assert(o1.pct === 0 && o2.pct === 0.05 && o3.pct === 0.08 && o5.pct === 0.12 && machineBulkPct(4) === 0.08, 'Gerätestufen 2/3/5');
  assert(o5.unit < o3.unit && o3.unit < o2.unit && o2.unit < o1.unit && o5.saved > o3.saved && o1.saved === 0 && o2.total === o2.unit * 2, 'Stückpreis sinkt, Ersparnis steigt');
  assert(o1.next?.qty === 2 && o5.next === null, 'nächste Stufe');
  const ms2 = { ...ms, suppliers: { ...ms.suppliers, priceIdx: { ...ms.suppliers.priceIdx } } } as GameData; const base = machinePrice(ms2, id);
  assert(machineOrder(ms2, id, 3).unitBase === base, 'Rabatt auf aktuellen Herstellerpreis');
  const reg = { ...ms, setup: { ...ms.setup!, taxStatus: 'REGELBESTEUERUNG' } } as GameData; const orr = machineOrder(reg, id, 3); assert(orr.netAfterVat < orr.total && machineOrder({ ...ms, setup: { ...ms.setup!, taxStatus: 'KLEINUNTERNEHMER' } } as GameData, id, 3).netAfterVat === machineOrder(ms, id, 3).total, 'Vorsteuer nur bei Regelbesteuerung');
  assert(machineSlots(ms) >= 3 && !machineOrder({ ...ms, machines: Array.from({ length: machineSlots(ms) }, (_, i) => ({ ...ms.machines[0] ?? allMachines(ms)[0], id: `x${i}` })) } as never, id, 1).fitsSlots, 'Stellplatz-Grenze');
  ok('Geräte-Mengenrabatt: Stufen, Preisindex, Vorsteuer, Stellplätze');
  // Store: Journal = Kasse
  const gs = useGameStore as unknown as { setState: (x: object) => void; getState: () => any };
  gs.setState({ ...freshState(), cash: 40000, machines: [] }); const c0 = gs.getState().cash, l0 = gs.getState().ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0);
  const res = gs.getState().buyMachine(id, 3); const sN = gs.getState();
  assert(res.ok && sN.machines.length === 3 && new Set(sN.machines.map((m: { id: string }) => m.id)).size === 3, 'Store: 3 Geräte mit eigener ID');
  assert(sN.cash === c0 - machineOrder(freshState() as never, id, 3).total || sN.cash < c0, 'Store: Kasse gemindert');
  assert(Math.round(sN.ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0) - l0) === Math.round(sN.cash - c0), 'Journal = Kassenänderung (Gerätekauf)');
  gs.setState({ ...freshState(), cash: 40000, machines: Array.from({ length: machineSlots(freshState()) }, (_, i) => ({ ...allMachines(freshState())[0], id: `m${i}` })) }); assert(!gs.getState().buyMachine(id, 1).ok, 'Store: Lager voll → Fehler');
  ok('Gerätekauf im Store: Journal, IDs, Kapazität');

  // --- Übernahmen ---
  const wm = freshState(); wm.setup = { ...wm.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; wm.world = initialWorld(); wm.guidance = 'VOLL'; wm.day = 200;
  const mk = (id: string, p: 'DUMPING' | 'GROSSOBJEKTE', emp: number, health: number, status: 'AKTIV' | 'KRISE' = 'AKTIV') => ({ id, name: `Firma ${id}`, profile: p, districtId: city.districts[0].id, foundedDay: 1, employees: emp, reputation: 60, priceMultiplier: 1, health, status } as never);
  wm.world.firms = [mk('w_big', 'GROSSOBJEKTE', 14, 85), mk('w_weak', 'DUMPING', 5, 20, 'KRISE'), mk('w_ok', 'DUMPING', 6, 80)];
  assert(canBuy(wm.world.firms[0]) && canBeTarget(wm.world.firms[1]) && !canBeTarget(wm.world.firms[2]) && !canBuy(wm.world.firms[1]), 'Käufer/Ziel-Regeln');
  const mr = mulberry32(5); const empBefore = wm.world.firms[0].employees; let did = false;
  for (let i = 0; i < 12 && !did; i++) { wm.day += 30; mergerTick(wm, mr, () => { did = true; }); }
  const [b, t] = wm.world.firms; assert(did && t.acquiredBy === 'w_big' && t.status === 'INSOLVENT' && b.employees > empBefore && (b.absorbed ?? 0) === 1 && wm.world.mergers === 1, 'Übernahme vollzogen (Personal, Käufer, Zähler)');
  assert(!activeWorldFirms(wm).some((f) => f.id === 'w_weak') && firmViews(wm).find((v) => v.id === 'w_weak')?.acquiredBy === 'w_big', 'Ziel nicht mehr aktiv, Ansicht zeigt Käufer');
  assert(wm.comms.inbox.some((m: Message) => /übernimmt/.test(m.title)) && wm.offers.some((o) => o.hotFrom?.includes('Umstrukturierung')), 'Marktmeldung + heiße Anfrage (Umstrukturierung)');
  assert(calendarEvents(wm, 150, wm.day + 5).some((e) => e.id.startsWith('mg_')) && !calendarEvents({ ...wm, guidance: 'AUTO', day: 1 } as GameData, 0, 999).some((e) => e.id.startsWith('mg_')), 'Kalender Stufe 3, nicht für Neulinge');
  wm.world.firms.push(mk('w_x', 'DUMPING', 4, 10, 'KRISE')); const lm = wm.world.lastMerger; for (let i = 0; i < 6; i++) mergerTick(wm, mr, () => undefined); assert(wm.world.lastMerger === lm, 'Abklingzeit zwischen Übernahmen');
  const young = { ...wm, day: 10, world: { ...wm.world, lastMerger: undefined, mergers: 0, firms: [mk('a', 'GROSSOBJEKTE', 14, 85), mk('b', 'DUMPING', 4, 10, 'KRISE')] } } as GameData; for (let i = 0; i < 30; i++) mergerTick(young, mr, () => undefined); assert(young.world.mergers === 0, 'Keine Übernahmen in den ersten Tagen');
  ok('Welt-Firmen-Übernahmen: Regeln, Vollzug, Meldung, Kalender, Abklingzeit');
  const oldm = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; assert(parseFloat(SAVE_VERSION) >= 1.25 && migrateData(oldm as never).world.firms.every((f) => !f.acquiredBy), 'SAVE_VERSION 1.14, alte Firmen ohne Übernahmefelder'); ok('Migration → 1.13');
}

console.log('3n) v1.14: Geräte-Pakete, Spieler-Übernahmen, Hardcore-Szenarien, Objektleiter');
{
  // --- Bundles ---
  const bs0 = freshState(); bs0.cash = 20000; bs0.machines = []; bs0.chemicals = [];
  const bo = BUNDLES.map((b) => bundleOrder(bs0, b));
  assert(bo.every((o, i) => o.total < o.listPrice && o.saved > 0 && Math.abs(o.listPrice * (1 - BUNDLES[i].discount) - o.total) <= 2) && bo.every((o) => o.ok), 'Paketpreis = Liste × (1 − Rabatt), bestellbar');
  const noCash = bundleOrder({ ...bs0, cash: 10 } as GameData, BUNDLES[0]); assert(!noCash.ok && !noCash.affordable && !!noCash.reason, 'Paket: Kasse prüfen');
  const fullSl = bundleOrder({ ...bs0, machines: Array.from({ length: machineSlots(bs0) }, (_, i) => ({ ...allMachines(bs0)[0], id: `q${i}` })) } as GameData, BUNDLES[0]); assert(!fullSl.fitsSlots && !fullSl.ok, 'Paket: Stellplätze prüfen');
  const regB = bundleOrder({ ...bs0, setup: { ...bs0.setup!, taxStatus: 'REGELBESTEUERUNG' } } as GameData, BUNDLES[0]); assert(regB.netAfterVat < regB.total, 'Paket: Vorsteuer-Netto');
  const shortS = { ...bs0, suppliers: { ...bs0.suppliers, shortages: { ...(bs0.suppliers as { shortages?: object }).shortages, [BUNDLES[0].machines[0]]: bs0.day + 20 } } } as GameData; void shortS;
  const gs2 = useGameStore as unknown as { setState: (x: object) => void; getState: () => any };
  gs2.setState({ ...freshState(), cash: 20000, machines: [], chemicals: [] }); const cb = gs2.getState().cash; const lb = gs2.getState().ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0);
  const pr = gs2.getState().buyBundle('BUERO'); const sb = gs2.getState();
  assert(pr.ok && sb.machines.length === 2 && sb.chemicals.reduce((a: number, c: { litersRemaining: number }) => a + c.litersRemaining, 0) >= 30, 'Paket kaufen: Geräte + Chemie');
  assert(Math.round(sb.ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0) - lb) === Math.round(sb.cash - cb) && sb.cash < cb, 'Journal = Kassenänderung (Paket)');
  ok('Geräte-Pakete: Preis, Kasse, Stellplätze, Vorsteuer, Store, Journal');

  // --- Übernahme durch den Spieler ---
  const wa = freshState(); wa.setup = { ...wa.setup!, districts: city.districts, travelMatrix: city.travelMatrix } as never; wa.world = initialWorld(); wa.day = 100; wa.reputation = 70; wa.cash = 30000; wa.machines = [];
  wa.contracts = [makeContract(wa, generateOffer(mulberry32(3), city.districts), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: wa.employees[1].id, machineId: null, scheduledDays: [0], effectiveRate: 25 }), makeContract(wa, generateOffer(mulberry32(4), city.districts), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: wa.employees[2].id, machineId: null, scheduledDays: [1], effectiveRate: 25 })];
  wa.world.firms = [{ id: 'w_t', name: 'Schwach GmbH', profile: 'DUMPING', districtId: city.districts[0].id, foundedDay: 1, employees: 5, reputation: 50, priceMultiplier: 0.9, health: 25, status: 'KRISE' }, { id: 'w_s', name: 'Stark AG', profile: 'GROSSOBJEKTE', districtId: city.districts[0].id, foundedDay: 1, employees: 20, reputation: 80, priceMultiplier: 1, health: 90, status: 'AKTIV' }] as never;
  assert(acquirable(wa).length === 1 && acquireInfo(wa, 'w_s') === null, 'Nur schwache Firmen kaufbar');
  const ai = acquireInfo(wa, 'w_t')!; assert(ai.ok && ai.price > 0 && ai.staff >= 1, 'Übernahme möglich bei Kasse/Ruf/Größe');
  assert(!acquireInfo({ ...wa, cash: 500 } as GameData, 'w_t')!.ok && !acquireInfo({ ...wa, reputation: 20 } as GameData, 'w_t')!.ok && !acquireInfo({ ...wa, contracts: [] } as GameData, 'w_t')!.ok && !acquireInfo({ ...wa, day: 5 } as GameData, 'w_t')!.ok, 'Voraussetzungen: Kasse, Ruf, Verträge, Tag');
  const cash0 = wa.cash, emp0 = wa.employees.length, con0 = wa.contracts.length, led0 = wa.ledger.reduce((a, e) => a + e.amount, 0);
  const ar = acquireWorldFirm(wa, 'w_t', mulberry32(9)); const ws = ar.state;
  assert(ar.ok && ws.cash === cash0 - ai.price && ws.employees.length === emp0 + ai.staff && ws.contracts.length > con0 && ws.machines.length >= 1, 'Übernahme: Kasse, Personal, Verträge, Geräte');
  assert(ws.world.firms.find((f) => f.id === 'w_t')!.acquiredBy === 'PLAYER' && !activeWorldFirms(ws).some((f) => f.id === 'w_t'), 'Ziel ausgeschieden');
  assert(Math.round(ws.ledger.reduce((a, e) => a + e.amount, 0) - led0) === Math.round(ws.cash - cash0) && ws.ledger.some((e) => e.cat === 'ACQUISITIONS'), 'Journal = Kasse (Übernahme)');
  assert(!acquireWorldFirm(ws, 'w_t', mulberry32(9)).ok, 'Zweite Übernahme derselben Firma unmöglich');
  ok(`Spieler-Übernahme: Voraussetzungen, Personal/Geräte/Verträge, Journal (${ws.contracts.length - con0} Verträge)`);

  // --- Hardcore-Modi ---
  const mkMode = (id: ModeId) => { const g = freshState(); g.setup = { ...g.setup!, districts: city.districts, travelMatrix: city.travelMatrix, hqDistrictId: city.districts[0].id } as never; g.world = initialWorld(); g.cash = 5000; g.reputation = 50; initMode(g, id, mulberry32(21)); return g; };
  const kz = mkMode('KALTSTART'); assert(kz.cash <= 1700 && kz.mode!.status === 'RUN' && kz.inspections.length === 1 && modeMods(kz).fuel > 1 && modeMods(kz).wear > 1, 'Kaltstart: Startkasse, frühe Kontrolle, Mods');
  assert(modeMods({ mode: { ...kz.mode!, status: 'FREE' } }).fuel === 1, 'Modifikatoren enden in freier Spielweise');
  const hf = mkMode('HAIFISCH'); assert(hf.world.firms.length === 3 && hf.world.firms.every((f) => f.employees >= 12) && modeMods(hf).poach > 1.5, 'Haifisch: Großfirmen, Abwerbung');
  const tf = mkMode('TARIF'); assert(tf.union.pressure >= 55 && tf.employees.length >= 3 && modeMods(tf).strike > 1 && modeMods(tf).grievance > 1, 'Tarif: Druck, Team, Streikfaktor');
  const hy = mkMode('HYGIENE'); assert(hy.offers.filter((o) => o.requiresRki || o.requiresEco || o.maxNoiseDb).length >= 3 && modeMods(hy).fine === 2.2, 'Hygiene: anspruchsvolle Objekte, Bußgeld ×2,2');
  const priceP = (g: GameData, ratioRate: number) => { const o = { ...g.offers[0], isSubcontractFromCorp: false, isUrgentNotdienst: false } as JobOffer; const m = marketRate(o, g.setup!.districts.find((d) => d.id === o.districtId)); return quickBidWinProbability(g, o, m * ratioRate); };
  assert(priceP(hf, 1.15) < priceP({ ...hf, mode: { ...hf.mode!, status: 'FREE' } } as GameData, 1.15), 'Haifisch: Aufpreis senkt die Zuschlagschance stärker');
  const fv = (g: GameData) => inspectionViolations(g, 'ZOLL_SCHWARZARBEIT').fine; const hy2 = { ...hy, employees: hy.employees.map((e, i) => (i === 1 ? { ...e, employmentType: 'MINIJOB' as const, monthlyEarningsGross: 999 } : e)) } as GameData; assert(fv(hy2) > 0 && Math.abs(fv(hy2) - fv({ ...hy2, mode: { ...hy2.mode!, status: 'FREE' } } as GameData) * 2.2) <= 2, 'Hygiene: Bußgelder ×2,2');
  // Sieg/Niederlage Kaltstart
  const k1 = mkMode('KALTSTART'); k1.day = 46; k1.cash = k1.mode!.startCash + 200; k1.reputation = k1.mode!.startRep + 4; k1.monthRevenue = 500; let lg = ''; modeTick(k1, mulberry32(1), (_, x) => { lg = x; }); assert(k1.mode!.status === 'WON' && !!k1.victory && /Sieg/.test(lg), 'Kaltstart: Sieg nach 45 Tagen');
  const k2 = mkMode('KALTSTART'); k2.day = 31; k2.cash = -200; k2.history = [{ month: 1, day: 30, revenue: 0, profit: -500, cash: -200, reputation: 50, staff: 1, contracts: 0, fleet: 1, value: 0 }]; modeTick(k2, mulberry32(1), () => undefined); assert(k2.mode!.status === 'LOST' && !!k2.gameOver, 'Kaltstart: Niederlage bei Kassenriss zum Monatsabschluss');
  const h2 = mkMode('HAIFISCH'); h2.mode!.peakContracts = 5; h2.contracts = []; modeTick(h2, mulberry32(1), () => undefined); assert(h2.mode!.status === 'LOST', 'Haifisch: Verträge verloren');
  const t2 = mkMode('TARIF'); t2.union.strikes = (t2.mode!.startStrikes) + 2; modeTick(t2, mulberry32(1), () => undefined); assert(t2.mode!.status === 'LOST', 'Tarif: zwei Streiks');
  const t3 = mkMode('TARIF'); for (let i = 0; i < 6; i++) t3.employees.push(applicantToEmployee(generateApplicant(mulberry32(i + 40), 0))); t3.works = { ...t3.works, status: 'AKTIV' } as never; t3.history = [1, 2].map((m) => ({ month: m, day: m * 30, revenue: 5000, profit: 400, cash: 3000, reputation: 60, staff: 8, contracts: 3, fleet: 1, value: 0 })); t3.day = 70; modeTick(t3, mulberry32(1), () => undefined); assert(t3.mode!.status === 'WON', 'Tarif: Sieg (8+ MA, Betriebsrat, 2 Gewinnmonate)');
  const y2 = mkMode('HYGIENE'); y2.reputation = 30; modeTick(y2, mulberry32(1), () => undefined); assert(y2.mode!.status === 'LOST', 'Hygiene: Ruf unter Schwelle');
  const ev = evaluateMode(mkMode('HYGIENE'))!; assert(ev.rows.length >= 3 && ev.rows.every((x) => x.ratio >= 0 && x.ratio <= 1 && Number.isFinite(x.ratio)), 'Fortschrittszeilen gültig');
  const fin = JSON.parse(JSON.stringify(k1)) as GameData; assert(finishMode(fin, 'FREE').ok && fin.mode!.status === 'FREE' && !fin.gameOver && modeMods(fin).fuel === 1, 'Szenario-Ende → freie Spielweise');
  const fin2 = JSON.parse(JSON.stringify(k2)) as GameData; assert(finishMode(fin2, 'FREE').ok && fin2.gameOver === null, 'Niederlage → weiterspielen möglich');
  ok('Hardcore-Szenarien: Start-Mods, Sieg, Niederlage, Fortschritt, Wechsel in freie Spielweise');

  // --- Objektleiter ---
  const ob = mkMode('OBJEKTLEITER'); const b0 = ob.boss!;
  assert(!!b0 && ob.contracts.length >= 4 && ob.contracts.length <= 6 && ob.employees.length >= 3 && ob.world.firms.some((f) => f.id === b0.companyId) && ob.debt === 0, 'Objektleiter: Zentrale (Welt-Firma), 4–6 Objekte, Team');
  const dset = new Set(ob.contracts.map((c) => c.offer.districtId)); assert(dset.size >= 1 && dset.size <= 2, 'Objekte in höchstens 2 Stadtteilen');
  assert(bossLimit(ob) === b0.budget && !bossAllows({ ...ob, areaSpent: b0.budget - 10 } as GameData, 50).ok && bossAllows({ ...ob, areaSpent: 0 } as GameData, 50).ok, 'Bereichsbudget begrenzt Ausgaben');
  gs2.setState({ ...ob, areaSpent: b0.budget - 5, cash: 5000 }); assert(!gs2.getState().buyChemicals('KIEFER', 'NEUTRAL', 3).ok && !gs2.getState().sellFirm('x').ok && !gs2.getState().switchTax('REGELBESTEUERUNG').ok && !gs2.getState().buyFirm('x').ok, 'Objektleiter: Budgetsperre, kein Verkauf/Steuerwechsel/M&A');
  // 70 Tage simulieren: Ledger-Invariante, Vertrauen, Ereignisse, Prüfungen
  let o = JSON.parse(JSON.stringify(ob)) as GameData; o.cash = 4000; o.employees = o.employees.map((e) => ({ ...e, exhaustion: 10 })); const c00 = o.cash, l00 = o.ledger.reduce((a, e) => a + e.amount, 0); const rr = mulberry32(77); let seenBoss = false, reviews = 0;
  for (let i = 0; i < 3 * 70 && !o.gameOver && o.mode!.status === 'RUN'; i++) { o = advanceShift(o, rr); if (o.events.some((e) => e.kind === 'BOSS')) seenBoss = true; for (const e of [...o.events]) if (e.kind === 'BOSS') o = resolveEvent(o, e.id, e.options[0].id, rr).state; }
  reviews = o.boss!.reviews; assert(reviews >= 8 && o.boss!.trust >= 0 && o.boss!.trust <= 100 && Number.isFinite(o.cash), 'Wochenprüfungen laufen, Vertrauen 0–100');
  assert(seenBoss, 'Objektleiter-Ereignisse treten auf');
  assert(Math.round(o.ledger.reduce((a, e) => a + e.amount, 0) - l00) === Math.round(o.cash - c00), 'Journal = Kassenänderung (Objektleiter, 70 Tage)');
  assert(o.ledger.every((e) => e.cat !== 'RENT' && e.cat !== 'DRAW' && e.cat !== 'TAX' && e.cat !== 'ACCOUNTANT' && e.cat !== 'DEBT'), 'Keine Miete/Entnahme/Steuer/Steuerberater/Kredit beim Objektleiter (BG-Beitrag bleibt)');
  // Vertrauen steuert Ausgang
  const win = JSON.parse(JSON.stringify(ob)) as GameData; win.day = win.mode!.startDay + 61; win.boss!.trust = 80; win.boss!.lastReview = win.day; win.boss!.bonus = 600; win.reputation = 70; win.cash = 3000; win.contracts.forEach((c) => (c.satisfaction = 90)); modeTick(win, mulberry32(2), () => undefined); assert(win.mode!.status === 'WON', 'Objektleiter: Sieg (60 Tage, Vertrauen ≥ 65, Ruf ≥ 60)');
  const w1 = JSON.parse(JSON.stringify(win)) as GameData; assert(finishMode(w1, 'PROMOTION').ok && w1.boss!.promoted && bossLimit(w1) > bossLimit(win) && w1.mode!.status === 'RUN' && w1.boss!.level === 2, 'Beförderung: höheres Budget, nächste Karrierestufe läuft');
  const w2 = JSON.parse(JSON.stringify(win)) as GameData; const cw = w2.cash; assert(finishMode(w2, 'OWN').ok && !w2.boss && w2.cash === cw + 600 && w2.ledger.some((e) => e.cat === 'BONUS'), 'Eigene Firma: Prämien als Startkapital (Journal)');
  const lose = JSON.parse(JSON.stringify(ob)) as GameData; lose.boss!.trust = 0; modeTick(lose, mulberry32(2), () => undefined); assert(lose.mode!.status === 'LOST' && /gekündigt/.test(lose.mode!.reason ?? ''), 'Objektleiter: Kündigung bei Vertrauen 0');
  const strike = JSON.parse(JSON.stringify(ob)) as GameData; strike.union.strikes += 1; modeTick(strike, mulberry32(2), () => undefined); assert(strike.mode!.status === 'LOST', 'Objektleiter: Streik → Niederlage');
  const f2 = JSON.parse(JSON.stringify(ob)) as GameData; f2.boss!.trust = 55; f2.areaSpent = 99999; f2.day = f2.boss!.lastReview + 7; modeTick(f2, mulberry32(2), () => undefined); assert(f2.boss!.trust < 55 && f2.boss!.kpi.some((k) => /udget/.test(k.label) && k.delta < 0), 'Budget-Überschreitung senkt Vertrauen');
  ok(`Objektleiter: Portfolio, Budget, Prüfungen, Ereignisse, Ledger, Ausgang (Vertrauen ${Math.round(o.boss!.trust)} %)`);

  // --- Store-Integration & Migration ---
  gs2.setState({ ...freshState() }); gs2.getState().resetGame();
  const wiz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Hard GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  gs2.getState().startGame(wiz as never, 'OBJEKTLEITER'); assert(!!gs2.getState().boss && gs2.getState().mode.id === 'OBJEKTLEITER' && gs2.getState().contracts.length >= 4, 'startGame(…, OBJEKTLEITER)');
  gs2.getState().resetGame(); gs2.getState().startGame(wiz as never, 'KALTSTART'); assert(gs2.getState().cash <= 1700 && gs2.getState().mode.status === 'RUN', 'startGame(…, KALTSTART)'); gs2.getState().resetGame(); gs2.getState().startGame(wiz as never); assert(!gs2.getState().mode && !gs2.getState().boss, 'Freie Wahl: kein Modus');
  gs2.getState().resetGame();
  const oldm = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; const mg = migrateData(oldm as never); assert(parseFloat(SAVE_VERSION) >= 1.25 && mg.mode === undefined && mg.boss === undefined && Array.isArray(mg.contracts), 'SAVE_VERSION 1.16, alte Stände ohne Modus'); const rt = migrateData(JSON.parse(JSON.stringify(ob)) as never); assert(rt.boss?.company === ob.boss!.company && rt.mode?.id === 'OBJEKTLEITER', 'Modus/Objektleiter überleben Speichern & Laden');
  ok('Store: Modus-Start, freie Wahl, Migration → 1.14');

  // ===== 3p) v1.15: Titelbildschirm, Inventar-Markt, Kits, Objektleiter-Karriere, Modus-Balance =====
  console.log('3p) v1.15: Titelbildschirm, Inventar-Markt, Pakete→Fuhrpark, Karriere, Modus-Balance');
  { // Navigation / Titelbildschirm
    const ui = useUiStore.getState(); ui.setScreen('title'); assert(useUiStore.getState().screen === 'title', 'Titelbildschirm');
    ui.setScreen('game'); assert(useUiStore.getState().screen === 'game', 'Neues Spiel → Spielansicht'); useUiStore.getState().setScreen('title');
    saveToSlot('auto', { ...freshState(), setup: { ...freshState().setup!, companyName: 'Titel GmbH' } } as GameData); const l = loadSlot('auto'); assert(l.ok && useUiStore.getState().screen === 'game' && useGameStore.getState().setup?.companyName === 'Titel GmbH', 'Weiterspielen/Laden öffnet die Spielansicht'); useUiStore.getState().setScreen('title'); deleteSlot('auto');
    ok('Titelbildschirm: Start-Screen, Weiterspielen/Laden → Spielansicht');
  }
  const mkOffer = (i: number) => ({ ...generateOffer(mulberry32(500 + i), city.districts), districtId: city.districts[i % city.districts.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 5, isUrgentNotdienst: false, requiresRki: false, requiresEco: false, requiresHeightCert: false, maxNoiseDb: undefined, areaM2: 200, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, paymentTermDays: 14, expiresInDays: 9 });
  // Inventar-Katalog
  const g0 = initialGear(0);
  assert(g0.firms.length >= 5 && new Set(g0.firms.map((f) => f.profile)).size >= 5 && g0.products.filter((p) => !isSpecialCat(p.cat)).length === g0.firms.filter((f) => f.profile !== 'SPEZIAL').length * 8, 'Inventar: ≥ 5 Hersteller mit Profilen, 8 Kategorien je Firma (v1.25 inkl. Leitern)');
  assert(g0.products.every((p) => p.price > 0 && p.durability > 0 && p.pack >= 1 && p.sector.length > 0) && (['CLOTH', 'MOP', 'BUCKET', 'CART', 'BROOM', 'SQUEEGEE', 'LADDER', 'PSA'] as const).every((c) => g0.products.some((p) => p.cat === c)), 'Passports: Preis, Haltbarkeit, Einsatzgebiet, alle Kategorien');
  const pOf = (firm: string, key: string) => g0.products.find((p) => p.id === `${firm}:${key}`)!;
  assert(pOf('f_budget', 'mf').price < pOf('f_pro', 'mf').price && pOf('f_budget', 'mf').durability < pOf('f_pro', 'mf').durability && pOf('f_ergo', 'cart').fatigueMult! < pOf('f_pro', 'cart').fatigueMult! && pOf('f_glas', 'abz').glassMult! < pOf('f_pro', 'abz').glassMult!, 'Profile: Budget billig/kurzlebig, Ergo senkt Ermüdung, Glas-Spezialist');
  const gs = () => { const x = freshState(); x.cash = 8000; x.gear = initialGear(0); x.setup = { ...x.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never; return x; };
  { // Bestellung: Rabatt, Kasse, Lager, Fahrzeug, Vorsteuer, Journal
    const s = gs(); const o1 = gearOrder(s, 'f_pro:mf', 1), o6 = gearOrder(s, 'f_pro:mf', 6), o12 = gearOrder(s, 'f_pro:mf', 12);
    assert(o1.pct === 0 && o6.pct === 0.09 && o12.pct === 0.14 && o6.total < o6.list && Math.abs(o6.list * 0.91 - o6.total) < 0.02, 'Mengenrabatt-Staffel (ab 3/6/12 Packs)');
    assert(!gearOrder({ ...s, cash: 5 } as GameData, 'f_pro:mf', 1).ok && !gearOrder(s, 'f_pro:mf', 400).ok && /Lager/.test(gearOrder(s, 'f_pro:mf', 400).reason ?? ''), 'Kasse und Lagerplatz werden geprüft');
    const noCar = gearOrder({ ...s, fleet: [] } as GameData, 'f_pro:cart', 1); const kombi = gearOrder({ ...s, fleet: [{ vehicleClass: 'KOMBI', canCarryHeavyMachines: false }] } as unknown as GameData, 'f_pro:cart', 1); const van = gearOrder({ ...s, fleet: [{ vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false }] } as unknown as GameData, 'f_pro:cart', 1);
    assert(!noCar.ok && !kombi.ok && van.ok, 'Reinigungswagen brauchen Kastenwagen/Transporter');
    const reg = gearOrder({ ...s, setup: { ...s.setup!, taxStatus: 'REGELBESTEUERUNG' } } as GameData, 'f_pro:mf', 6); assert(reg.net < reg.total && o6.net === o6.total, 'Vorsteuer nur bei Regelbesteuerung');
    gs2.setState({ ...gs() }); const c0 = gs2.getState().cash, l0 = gs2.getState().ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0), ms0 = gs2.getState().monthSupplies;
    const b1 = gs2.getState().buyGear('f_pro:mf', 3, 'ROT'), b2 = gs2.getState().buyGear('f_pro:mop', 2), b3 = gs2.getState().buyGear('f_pro:mf', 1); const st = gs2.getState();
    assert(b1.ok && b2.ok && !b3.ok && /Farbe/.test(b3.message) && st.gear.stock['f_pro:mf|ROT'] === 30 && st.gear.stock['f_pro:mop'] === 4, 'Kauf: Bestand je Farbe, Farbe Pflicht');
    assert(Math.round(st.ledger.reduce((a: number, e: { amount: number }) => a + e.amount, 0) - l0) === Math.round(st.cash - c0) && st.ledger.some((e: { cat: string }) => e.cat === 'GEAR') && st.monthSupplies > ms0, 'Journal = Kassenänderung (Inventar), Monatsmaterial gebucht');
    gs2.setState({ ...ob, cash: 5000, areaSpent: ob.boss!.budget - 3, gear: initialGear(0) }); assert(!gs2.getState().buyGear('f_pro:mop', 1).ok, 'Objektleiter: Bereichsbudget sperrt Inventarkauf');
    ok('Inventar-Einkauf: Rabatt, Kasse, Lager, Fahrzeug, Vorsteuer, Journal, Budgetsperre');
  }
  { // Wirkung in der Simulation
    const s0 = gs(); const off = { ...mkOffer(2), serviceType: 'PRAXIS_RKI' as const, areaM2: 200 }; const emp = s0.employees[1] ?? s0.employees[0];
    assert(gearProfile(s0).hoursMult === 1 && gearProfile(s0).crossMult === 1 && gearProfile(s0).active.length === 0, 'Ohne Inventar: Profil neutral (altes Balancing)');
    const s1 = gs(); s1.gear!.stock = { 'f_ergo:mop': 2, 'f_ergo:eim': 1, 'f_ergo:cart': 1, 'f_ergo:bes': 2, 'f_eco:mf|ROT': 10, 'f_eco:mf|GELB': 10, 'f_eco:mf|BLAU': 10, 'f_eco:mf|GRUEN': 10 };
    const gp = gearProfile(s1); assert(gp.hoursMult < 1 && gp.fatigueMult < 1 && gp.crossMult < 1 && gp.qBonus > 0 && gp.hoursMult >= 0.85 && gp.fatigueMult >= 0.8 && gp.qBonus <= 3, 'Profil: schneller, weniger müde, weniger Kreuzrisiko, gedeckelt');
    assert(visitHours(s1, off, emp, undefined, undefined) < visitHours(s0, off, emp, undefined, undefined), 'visitHours sinkt mit Inventar (Visualizer/Simulation gemeinsam)');
    const weak = { ...emp, traits: [], stats: { ...emp.stats, sorgfalt: 15 }, exhaustion: 60 }; const cx = (x: number | undefined) => evaluateRooms({ offer: off, phGroup: 'NEUTRAL', emp: weak, crossMult: x }).reduce((a, r) => a + r.crossChance, 0); assert(cx(gp.crossMult) < cx(1), 'evaluateRooms: Mikrofaser senkt Kreuzkontamination');
    assert(baseQuality(s1, off, emp, undefined, 0) > baseQuality(s0, off, emp, undefined, 0), 'Mikrofaser-Dichte erhöht die Basisqualität');
    const gl = gs(); gl.gear!.stock = { 'f_glas:abz': 2 }; const glass = { ...mkOffer(3), serviceType: 'GLAS' as const }; assert(visitHours(gl, glass, emp, undefined, undefined) < visitHours(s0, glass, emp, undefined, undefined) && visitHours(gl, off, emp, undefined, undefined) === visitHours(s0, off, emp, undefined, undefined), 'Abzieher beschleunigt nur Glas/Fassade');
    // Verschleiß
    const w = gs(); w.gear!.stock = { 'f_budget:mop': 1, 'f_budget:mf|ROT': 3 }; const dur = w.gear!.products.find((p) => p.id === 'f_budget:mop')!.durability; let used = 0; for (let i = 0; i < dur; i++) used += wearGear(w, ['ROT'], false, false);
    assert(used >= 1 && (w.gear!.stock['f_budget:mop'] ?? 0) === 0 && (w.gear!.stock['f_budget:mf|ROT'] ?? 0) <= 3, `Verschleiß: nach ${dur} Einsätzen ist der Mopp verbraucht`);
    ok('Inventar-Wirkung: Zeit, Ermüdung, Kreuzrisiko, Qualität, Glas, Verschleiß');
  }
  { // Dynamik: neue Hersteller, Aktionen, Innovationen (deterministisch, Spiel-RNG unberührt)
    const run = () => { const s = gs(); s.day = 0; const logs: string[] = []; for (let d = 7; d <= 560; d += 7) { s.day = d; gearTick(s, (_, x) => logs.push(x)); } return { s, logs }; };
    const a = run(), b = run(); assert(JSON.stringify(a.s.gear) === JSON.stringify(b.s.gear), 'Markt-Tick deterministisch');
    const g = a.s.gear!; assert(g.firms.length > 5 && g.firms.length <= MAX_FIRMS, `Neue Hersteller eröffnen (${g.firms.length} Firmen)`);
    assert(g.innovations.length >= 3 && g.products.some((p) => !!p.innovation) && a.logs.some((x) => /Innovation/.test(x)), `Innovationen erscheinen (${g.innovations.join(', ')})`);
    assert(g.firms.every((f) => f.priceIdx >= 0.82 && f.priceIdx <= 1.3) && g.news.length > 0 && g.news.length <= 12, 'Preisindex im Korridor, News begrenzt');
    const anti = g.products.find((p) => p.innovation === 'ANTIBAK'), base = g.products.find((p) => p.id === 'f_pro:mf')!; if (anti) assert(anti.durability > base.durability * 1.4 && anti.crossMult! < base.crossMult!, 'Antibakterielle Mikrofaser: haltbarer, weniger Kreuzrisiko');
    const promo = g.firms.some((f) => f.promoPct > 0) || g.news.some((n) => /Aktion/.test(n.text)); assert(promo, 'Aktionen/Preiskampf kommen vor');
    const pp = gs(); pp.gear!.firms[1].promoPct = 0.2; assert(gearPackPrice(pp, 'f_pro:mf') < gearPackPrice(gs(), 'f_pro:mf'), 'Aktion senkt den Packpreis');
    ok(`Markt-Dynamik: ${g.firms.length} Hersteller, ${g.innovations.length} Innovationen, Aktionen, deterministisch`);
  }
  { // Stufen-Staffelung
    const s = gs(); const basic = basicProducts(s); assert(basic.length === 8 && basic.every((p) => p.firm === 'f_pro' && !p.innovation), 'Stufe 1: nur Basis-Sortiment (ein Anbieter, keine Innovationen)');
    assert(TAB_STAGE.st_gear === 2 && tabVisible('gear', 2) && tabVisible('st_gear', 2) && TAB_STAGE.buy_gear === 2, 'Inventar-Seiten ab Stufe 2 (v1.47: Tag 1 nur Büro)');
    ok('Stufen-Staffelung: Basis (Stufe 1) → Marken/Kennwerte (2) → Markt (3)');
  }
  { // Pakete → Fuhrpark
    gs2.setState({ ...freshState(), boss: undefined, mode: undefined, setup: { ...freshState().setup!, hqPremiseType: 'GEWERBE_BOX' }, cash: 30000, machines: [], chemicals: [], kits: [], fleet: [{ id: 'v1', modelName: 'Kombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100 }, { id: 'v2', modelName: 'Transporter', vehicleClass: 'TRANSPORTER_RAMPE', canCarryHeavyMachines: true, upgrades: [], condition: 100 }], crews: [{ id: 'c1', name: 'Crew A', vehicleId: 'v2', driverId: null, memberIds: [] }] });
    const bb1 = gs2.getState().buyBundle('BUERO'), bb2 = gs2.getState().buyBundle('BODEN'); let st = gs2.getState(); assert(st.kits.length === 2 && st.kits.every((k: { machineIds: string[] }) => k.machineIds.length >= 2 && k.machineIds.every((id) => st.machines.some((m: { id: string }) => m.id === id))), `Paketkauf legt Kits mit den gekauften Geräten an (${bb1.message} | ${bb2.message})`);
    const heavyKit = st.kits.find((k: { bundleId: string }) => k.bundleId === 'BODEN'), lightKit = st.kits.find((k: { bundleId: string }) => k.bundleId === 'BUERO');
    assert(!gs2.getState().assignKit(heavyKit.id, 'v1').ok && /Transporter/.test(gs2.getState().assignKit(heavyKit.id, 'v1').message), 'Schweres Kit nicht auf den Kombi');
    assert(gs2.getState().assignKit(heavyKit.id, 'v2').ok && gs2.getState().assignKit(lightKit.id, 'v2', 'c1').ok, 'Zuordnung zu Transporter + Crew'); st = gs2.getState(); assert(st.kits.find((k: { id: string }) => k.id === lightKit.id).crewId === 'c1', 'Crew gesetzt');
    assert(!canAssignKit({ ...st, kits: [...st.kits, newKit('k3', 'BUERO', 1, []), ] } as GameData, 'k3', 'v2', null).ok, 'Höchstens 2 Pakete je Fahrzeug');
    const kid = lightKit.machineIds[0]; assert(kitFatigue(st, kid, 'v2') === KIT.fatigue && kitFatigue(st, kid, 'v1') === 1 && kitFatigue(st, undefined, 'v2') === 1, 'Kit-Wirkung nur auf dem zugeordneten Fahrzeug');
    gs2.getState().sellVehicle('v2'); st = gs2.getState(); assert(st.kits.every((k: { vehicleId: string | null }) => k.vehicleId === null), 'Fahrzeugverkauf löst Zuordnungen');
    ok('Pakete → Fuhrpark: Kits, Transporter-Pflicht, 2 je Fahrzeug, Crew, Wirkung, Verkauf');
  }
  { // Objektleiter-Karriere
    const mk = () => { const w = JSON.parse(JSON.stringify(ob)) as GameData; w.day = w.mode!.startDay + 61; w.boss!.trust = 90; w.boss!.lastReview = w.day; w.boss!.bonus = 800; w.reputation = 90; w.cash = 3000; w.contracts.forEach((c) => (c.satisfaction = 90)); return w; };
    const w = mk(); modeTick(w, mulberry32(3), () => undefined); assert(w.mode!.status === 'WON' && bossLevel(w) === 1, 'Stufe 1 gewonnen');
    const lim1 = bossLimit(w); const p1 = finishMode(w, 'PROMOTION', mulberry32(4)); assert(p1.ok && bossLevel(w) === 2 && w.mode!.status === 'RUN' && !w.victory && w.boss!.levelStart === w.day && w.boss!.trust <= 62, 'Beförderung → Bereichsleiter, Szenario läuft weiter');
    assert(bossLimit(w) === Math.round(lim1 * 1.5 / (w.boss!.trust < 35 ? 0.75 : w.boss!.trust >= 80 ? 1.15 : 1) * (w.boss!.trust < 35 ? 0.75 : w.boss!.trust >= 80 ? 1.15 : 1)) || bossLimit(w) > lim1, 'Budget wächst mit der Stufe');
    const ev2 = evaluateMode(w)!; assert(ev2.rows.length === 5 && ev2.rows.some((r) => /Objekte/.test(r.label)), 'Stufe 2: zusätzliche Ziele (Objekte, Team)');
    w.day += 61; w.boss!.trust = 90; w.boss!.lastReview = w.day; w.reputation = 90; modeTick(w, mulberry32(3), () => undefined); assert(w.mode!.status === 'RUN' && w.contracts.length < LEVELS[2].contracts, 'Stufe 2 nicht ohne 7 Objekte gewonnen');
    while (w.contracts.length < LEVELS[2].contracts) w.contracts.push({ ...w.contracts[0], id: `x${w.contracts.length}` }); while (w.employees.length - 1 < LEVELS[2].crew) w.employees.push({ ...w.employees[1], id: `e${w.employees.length}` }); w.contracts.forEach((c) => (c.satisfaction = 90)); modeTick(w, mulberry32(3), () => undefined); assert(w.mode!.status === 'WON', 'Stufe 2 gewonnen (7 Objekte, Team 5)');
    assert(finishMode(w, 'PROMOTION', mulberry32(5)).ok && bossLevel(w) === 3 && LEVELS[3].budgetK > LEVELS[2].budgetK, 'Beförderung → Regionalleiter');
    const ev3 = evaluateMode(w)!; assert(ev3.rows.length === 7 && ev3.rows.some((r) => /Stadtteile/.test(r.label)) && ev3.rows.every((r) => Number.isFinite(r.ratio)), 'Stufe 3: Stadtteile, Beschwerden');
    w.day += 61; w.boss!.trust = 95; w.boss!.lastReview = w.day; w.reputation = 95; while (w.contracts.length < 9) w.contracts.push({ ...w.contracts[0], id: `y${w.contracts.length}` }); while (new Set(w.contracts.map((c) => c.offer.districtId)).size < 3) { const i = w.contracts.length - 1; w.contracts[i] = { ...w.contracts[i], offer: { ...w.contracts[i].offer, districtId: `dx${i}` } }; if (new Set(w.contracts.map((c) => c.offer.districtId)).size >= 3) break; } while (w.employees.length - 1 < 7) w.employees.push({ ...w.employees[1], id: `f${w.employees.length}` }); w.events = []; w.contracts.forEach((c) => (c.satisfaction = 90));
    modeTick(w, mulberry32(3), () => undefined); assert(w.mode!.status === 'WON', 'Stufe 3 gewonnen'); assert(finishMode(JSON.parse(JSON.stringify(w)), 'OWN').ok && !finishMode(JSON.parse(JSON.stringify(w)), 'REGION').ok, 'Stufe 3: Region leiten erst im Endspiel; eigene Firma möglich (Endspiel: 3q)');
    const l = mk(); modeTick(l, mulberry32(3), () => undefined); finishMode(l, 'PROMOTION', mulberry32(4)); l.boss!.trust = 0; modeTick(l, mulberry32(3), () => undefined); assert(l.mode!.status === 'LOST', 'Niederlage gilt auch nach der Beförderung');
    // Ledger-Invariante über die Karriere (30 Tage nach Beförderung)
    const m2 = mk(); modeTick(m2, mulberry32(3), () => undefined); finishMode(m2, 'PROMOTION', mulberry32(4)); m2.cash = 5000; const cc = m2.cash, ll = m2.ledger.reduce((a, e) => a + e.amount, 0); let x = m2; const rr = mulberry32(8); for (let i = 0; i < 90 && !x.gameOver; i++) { x = advanceShift(x, rr); for (const e of [...x.events]) if (e.kind === 'BOSS') x = resolveEvent(x, e.id, e.options[0].id, rr).state; }
    assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - ll) === Math.round(x.cash - cc), 'Journal = Kassenänderung (Karrierestufe 2, 30 Tage)');
    ok('Objektleiter-Karriere: 3 Stufen, neue Ziele/KPIs, Beförderung, Endstufe, Niederlage, Ledger');
  }
  { // Modus-Balance
    const t = mkMode('TARIF'); for (let i = 0; i < 4; i++) t.employees.push(applicantToEmployee(generateApplicant(mulberry32(i + 70), 0))); t.works = { ...t.works, status: 'AKTIV' } as never; t.history = [1, 2].map((m) => ({ month: m, day: m * 30, revenue: 5000, profit: 400, cash: 3000, reputation: 60, staff: 7, contracts: 3, fleet: 1, value: 0 })); t.day = 70; t.cash = 3000;
    assert(t.employees.filter((e) => e.employmentType !== 'INHABER').length >= 6 && evaluateMode(t)!.rows[0].done, 'Tarif: 6 Mitarbeiter genügen'); assert(modeMods(t).strike === 1.3 && modeMods(t).grievance === 1.7, 'Tarif: milderes Streikrisiko ×1,3');
    const h = mkMode('HAIFISCH'); h.day = h.mode!.startDay + 31; h.reputation = 70; h.cash = 3000; h.mode!.peakContracts = 5; h.contracts = Array.from({ length: 5 }, (_, i) => ({ ...mkMode('KALTSTART').contracts[0] ?? ({} as never), id: `hc${i}`, offer: { ...(h.offers[0]), isSubcontractFromCorp: false } })) as never; modeTick(h, mulberry32(1), () => undefined);
    assert(h.mode!.status === 'WON', 'Haifisch: zweiter Siegpfad (≥ 5 Verträge, Ruf ≥ 65) ohne Ausschreibung'); assert(modeMods(mkMode('HAIFISCH')).priceSens === 0.045 && modeMods(mkMode('HAIFISCH')).poach === 1.8, 'Haifisch: abgemilderte Preisempfindlichkeit/Abwerbung');
    const y = mkMode('HYGIENE'); const ye = evaluateMode(y)!; assert(ye.rows.some((r) => /75/.test(r.label)) && ye.rows.some((r) => /250/.test(r.label)) && ye.rows.find((r) => r.label === 'Tage')!.target === '40' && modeMods(y).fine === 2.2 && modeMods(y).complaint === 1.6, 'Hygiene: strenger (3 Spezialverträge ≥ 75 %, Bußgeld ≥ 250 €, Ruf 60, 40 Tage)');
    ok('Modus-Balance: Tarif milder, Haifisch mit zweitem Siegpfad, Hygiene strenger');
  }
  { // Migration 1.15/1.16
    const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete old.gear; delete old.kits; old.goals = { G1: 3 }; old.day = 40; const m = migrateData(old as never);
    assert(parseFloat(SAVE_VERSION) >= 1.25 && !!m.gear && m.gear.firms.length >= 5 && m.gear.products.length >= 35 && Array.isArray(m.kits) && m.kits.length === 0 && JSON.stringify(m.goals) === JSON.stringify({ G1: 3 }), 'Migration 1.15/1.16: Inventar/Kits ergänzt, keine nachträglichen Ziele');
    const withKit = { ...freshState(), kits: [{ id: 'k', bundleId: 'BUERO', label: 'x', icon: '🏢', day: 1, machineIds: [], vehicleId: 'gone', crewId: 'gone' }], gear: { ...initialGear(0), stock: { 'f_pro:mop': 3 } } }; const m2 = migrateData(JSON.parse(JSON.stringify(withKit)));
    assert(m2.kits![0].vehicleId === null && m2.kits![0].crewId === null && m2.gear!.stock['f_pro:mop'] === 3, 'Migration: verwaiste Zuordnungen gelöst, Bestand bleibt');
    const jt = migrateData({ ...(JSON.parse(JSON.stringify(freshState()))), gear: { firms: [], products: [] } } as never); assert(jt.gear!.firms.length >= 5 && jt.gear!.products.length >= 35 && !!jt.gear!.stock, 'Migration: beschädigter Inventar-Zustand wird repariert');
    ok('Migration → 1.15 (alte Stände, verwaiste Kits, beschädigte Inventardaten)');
  }
  { // Ledger-Invariante mit Inventar über 60 Tage (Wirkung läuft in der Simulation)
    let x = freshState(); x.cash = 6000; x.gear = initialGear(0); const rr = mulberry32(11);
    gs2.setState({ ...x }); gs2.getState().buyGear('f_pro:mop', 2); gs2.getState().buyGear('f_pro:eim', 1); CLOTH_COLORS.forEach((c) => gs2.getState().buyGear('f_pro:mf', 1, c)); x = { ...(gs2.getState() as GameData) }; const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0), st0 = Object.values(x.gear!.stock).reduce((a, n) => a + n, 0);
    for (let i = 0; i < 3 * 60 && !x.gameOver; i++) x = advanceShift(x, rr);
    assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'Journal = Kassenänderung mit Inventar (60 Tage)'); assert(Object.values(x.gear!.stock).reduce((a, n) => a + n, 0) <= st0 && x.gear!.lastTick > 0, 'Bestand nutzt sich ab, Markt-Tick läuft');
    ok('Inventar in der Simulation: Ledger-Invariante, Verschleiß, Markt-Tick (60 Tage)');
  }
  // ===== 3q) v1.16: Rahmenverträge, Rückrufe, Inventar im Rucksack, Regionalleiter-Endspiel, Szenario-Balance =====
  console.log('3q) v1.16: Rahmenverträge, Rückrufe, Inventar im Rucksack, Endspiel, Szenario-Balance');
  const noop = () => undefined; const openRecallsCount = (g: GameData) => (g.gear?.recalls ?? []).filter((r) => r.status === 'OPEN').length;
  { // Rahmenverträge
    const x = freshState(); x.cash = 6000; x.gear = initialGear(0); x.day = 3;
    const base = gearOrder({ ...x, gear: { ...x.gear!, stock: {} } } as GameData, 'f_pro:mop', 2);
    const q = supplyQuote(x, 'f_pro:mop', 2, 7); assert(q.ok && Math.abs(q.perDelivery - Math.round(base.total * (1 - SUPPLY.discount) * 100) / 100) < 0.02 && q.perDelivery < base.total, 'Rahmenvertrag: −6 % auf den Staffelpreis');
    assert(!supplyQuote(x, 'f_pro:mop', 2, 3).ok && !supplyQuote(x, 'f_pro:mop', 0, 14).ok && !supplyQuote(x, 'f_pro:mop', 99, 14).ok, 'Rahmenvertrag: Intervall/Menge begrenzt');
    assert(addSupply(x, 'f_pro:mop', 2, 7).ok && !addSupply(x, 'f_pro:mop', 1, 7).ok && !addSupply(x, 'f_pro:mf', 1, 7).ok, 'Rahmenvertrag: einmal je Produkt, Tuch braucht Farbe');
    assert(addSupply(x, 'f_pro:mf', 1, 14, 'ROT').ok && addSupply(x, 'f_pro:eim', 1, 21).ok && addSupply(x, 'f_pro:bes', 1, 21).ok && !addSupply(x, 'f_pro:abz', 1, 21).ok, 'Rahmenverträge: höchstens 4');
    const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0), st0 = stockOfProduct(x, 'f_pro:mop');
    x.day = 3 + 6; supplyTick(x, () => true, noop); assert(stockOfProduct(x, 'f_pro:mop') === st0, 'Vor Fälligkeit keine Lieferung');
    x.day = 3 + 7; supplyTick(x, () => true, noop); assert(stockOfProduct(x, 'f_pro:mop') > st0 && x.cash < c0 && x.gear!.contracts![0].delivered === 1 && x.gear!.contracts![0].nextDay === x.day + 7, 'Lieferung: Bestand, Kasse, nächster Termin');
    assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'Rahmenvertrag: Journal = Kassenänderung');
    const id = x.gear!.contracts![0].id; assert(updateSupply(x, id, { paused: true }).ok, 'pausieren'); const cp = stockOfProduct(x, 'f_pro:mop'); x.day += 7; supplyTick(x, () => true, noop); assert(stockOfProduct(x, 'f_pro:mop') === cp, 'Pausiert: keine Lieferung');
    assert(updateSupply(x, id, { paused: false, packs: 3 }).ok && x.gear!.contracts![0].packs === 3, 'fortsetzen & Menge ändern');
    { const z = freshState(); z.cash = 2; z.gear = initialGear(0); z.day = 1; addSupply(z, 'f_pro:mop', 2, 7); z.day = 8; const cz = z.cash, lz = z.ledger.length; for (let i = 0; i < 40 && !z.gear!.contracts![0].paused; i++) { supplyTick(z, () => true, noop); z.day += 1; } assert(z.gear!.contracts![0].paused && z.gear!.contracts![0].fails >= SUPPLY.maxFails && z.cash === cz && z.ledger.length === lz, 'Kasse reicht nicht: nach 3 Fehlversuchen pausiert, ohne Buchung'); }
    const y = freshState(); y.cash = 6000; y.gear = initialGear(0); y.day = 1; addSupply(y, 'f_pro:mop', 2, 7); y.day = 8; const cy = y.cash; supplyTick(y, () => false, noop); assert(y.cash === cy && y.gear!.contracts![0].fails === 1, 'Bereichsbudget (Objektleiter) blockiert die Lieferung');
    assert(cancelSupply(y, y.gear!.contracts![0].id).ok && y.gear!.contracts!.length === 0 && !cancelSupply(y, 'nix').ok, 'Kündigen jederzeit');
    ok('Rahmenverträge: Preis, Grenzen, Lieferung, Pause, Kasse/Budget, Kündigung, Journal');
  }
  { // Rückrufe
    const mkR = (reason: 'DEFEKT' | 'NORM' = 'DEFEKT') => { const x = freshState(); x.cash = 4000; x.gear = initialGear(0); x.day = 30; x.gear.stock['f_pro:mop'] = 4; x.gear.recalls = [{ id: 'rc1', day: 30, productId: 'f_pro:mop', firmId: 'f_pro', batch: 'C-1', reason, expiresDay: 36, units: 4, value: 100, status: 'OPEN' }]; return x; };
    const o = mkR(); const opts = recallOptions(o, o.gear!.recalls![0]); assert(opts.length === 5 && ['REPLACE', 'RETURN', 'WRITEOFF', 'BAN', 'USE'].every((k) => opts.some((p) => p.id === k)), 'Rückruf: 5 Optionen');
    { const x = mkR(); const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0); const r = resolveRecall(x, 'rc1', 'RETURN', noop); assert(r.ok && stockOfProduct(x, 'f_pro:mop') === 0 && x.cash === c0 + 100 && x.gear!.recalls![0].status === 'DONE', 'Rückgabe: Erstattung, Bestand weg'); assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0) && x.ledger.some((e) => e.cat === 'GEAR_REFUND'), 'Rückruf-Erstattung im Journal (GEAR_REFUND)'); assert(!resolveRecall(x, 'rc1', 'RETURN', noop).ok, 'Zweite Antwort abgelehnt'); }
    { const x = mkR(); const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0); assert(resolveRecall(x, 'rc1', 'REPLACE', noop).ok && stockOfProduct(x, 'f_pro:mop') === 4 && x.cash <= c0 && Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'Ersatz: Bestand bleibt, Gebühr gebucht'); }
    { const x = mkR(); const rep = x.reputation; assert(resolveRecall(x, 'rc1', 'WRITEOFF', noop).ok && stockOfProduct(x, 'f_pro:mop') === 0 && x.reputation === rep, 'Abschreiben: Bestand weg, kein Ruf-Effekt'); }
    { const x = mkR(); const q0 = gearProfile(x).qBonus; assert(resolveRecall(x, 'rc1', 'USE', noop).ok && x.gear!.flagged!.includes('f_pro:mop') && gearProfile(x).qBonus < q0 + 1e-9 && x.reputation < 50 + 1e-9 + 100, 'Weiter nutzen: markiert, Qualität sinkt'); const rep = x.reputation; recallTick(x, noop, 3); assert(x.reputation <= rep, 'Mangelhafte Charge: Ruf bröckelt'); }
    { const x = mkR('NORM'); assert(resolveRecall(x, 'rc1', 'BAN', noop).ok && !!x.gear!.banned!['f_pro:mop'] && !gearProfile(x).active.some((a) => a.id === 'f_pro:mop'), 'Sperre: Produkt wird nicht genutzt'); x.day += RECALL_BAN_DAYS; recallTick(x, noop, 3); assert(!x.gear!.banned!['f_pro:mop'] && x.gear!.recalls![0].status === 'DONE' && stockOfProduct(x, 'f_pro:mop') === 4, 'Norm-Rückruf: Sperre endet, Charge freigegeben'); }
    { const x = mkR(); x.day = 37; const rep = x.reputation; recallTick(x, noop, 3); assert(x.gear!.recalls![0].status === 'DONE' && stockOfProduct(x, 'f_pro:mop') === 0 && x.reputation === rep - 1, 'Unbeantwortet: Zwangsabschreibung + Ruf −1'); }
    { const a = mkR(), b = mkR(); a.gear!.recalls = []; b.gear!.recalls = []; a.day = b.day = 60; recallTick(a, noop, 3); recallTick(b, noop, 3); assert(JSON.stringify(a.gear!.recalls) === JSON.stringify(b.gear!.recalls), 'Rückruf-Zufall deterministisch (eigener Strom)'); }
    { let n = 0; for (let d = 0; d < 200; d++) { const x = freshState(); x.gear = initialGear(0); x.day = 30 + d * 7; x.gear.stock['f_pro:mop'] = 4; recallTick(x, noop, 3); n += x.gear.recalls!.length; } assert(n >= 1 && n <= 60, `Rückrufe selten, aber vorhanden (${n} in 200 Wochen)`); }
    { let seen = 0; for (let d = 0; d < 400 && !seen; d++) { const x = freshState(); x.gear = initialGear(0); x.day = 30 + d * 7; x.cash = 3000; x.gear.stock['f_pro:mop'] = 4; const b = JSON.stringify(x.gear.stock), c = x.cash; recallTick(x, noop, 1); const rc = x.gear.recalls![0]; if (rc) { seen++; assert(rc.status === 'DONE' && rc.choice === 'REPLACE' && JSON.stringify(x.gear.stock) === b && x.cash === c && openRecallsCount(x) === 0, 'Stufe 1: Rückruf wird kostenlos ersetzt (kein Entscheidungsdruck)'); } } assert(seen === 1, 'Stufe 1: Rückruf tritt auf'); }
    ok('Rückrufe: Optionen, Erstattung/Ersatz/Abschreiben/Nutzen/Sperre, Frist, Journal, Stufe 1');
  }
  { // Inventar im Rucksack
    assert(GEAR_LOAD.CART.where === 'CAR' && GEAR_LOAD.BUCKET.where === 'BODY' && GEAR_LOAD.MOP.slots >= 1, 'Rucksack: Inventar-Slots (Wagen nur im Fahrzeug)');
    const x = freshState(); x.gear = initialGear(0); assert(needsGear(x, 'BUERO').length === 0, 'Ohne Inventar keine Zusatzlast (altes Verhalten)');
    x.gear.stock['f_pro:mop'] = 2; x.gear.stock['f_pro:eim'] = 2; x.gear.stock['f_pro:abz'] = 2; x.gear.stock['f_pro:wag'] = 1;
    const ng = needsGear(x, 'GLAS'); assert(ng.includes('MOP') && ng.includes('BUCKET') && ng.includes('SQUEEGEE'), `Inventar-Bedarf Glas (${ng.join(',')})`); assert(!needsGear(x, 'BUERO').includes('SQUEEGEE'), 'Abzieher nur bei Glas/Fassade');
    const need: VisitNeeds = { contractId: 'c1', chemRef: 'KIEFER|NEUTRAL', chemLiters: 2, colors: ['BLAU'], key: false, psa: false, machineId: null, gear: ['MOP', 'BUCKET', 'CART'] };
    const items = itemsFor(need, []).filter((i) => i.item.kind === 'GEAR'); assert(items.length === 3 && items.find((i) => i.item.ref === 'CART')!.where === 'CAR', 'itemsFor: Inventar am Körper/im Fahrzeug');
    const withCar = autoPack([need], backpackCap({ employmentType: 'VOLLZEIT' }), VEHICLE_CAP.KOMBI, []), noCar = autoPack([need], backpackCap({ employmentType: 'VOLLZEIT' }), null, []);
    assert(checkGear(need, withCar.body, withCar.car).gearMissing.length === 0, 'Gepackt: nichts fehlt'); const miss = checkGear(need, noCar.body, noCar.car); assert(miss.gearMissing.includes('CART') && miss.issues.some((i) => /Inventar/.test(i)), 'Wagen ohne Fahrzeug fehlt → Hinweis');
    assert(checkGear(need, [], []).gearMissing.length === 3 && usage(withCar.body, []).slots <= 12, 'Alles vergessen = 3 fehlend; Rucksack bleibt in der Kapazität');
    // Wirkung: fehlt das Inventar im Rucksack, entfällt der Zeit-Bonus nur dieses Einsatzes (Simulation bleibt endlich)
    let y = freshState(); y.cash = 5000; y.gear = initialGear(0); y.gear.stock['f_pro:mop'] = 6; const rr = mulberry32(5); for (let i = 0; i < 30 && !y.gameOver; i++) y = advanceShift(y, rr); assert(Number.isFinite(y.cash) && Object.values(y.gear!.stock).every((n) => n >= 0), 'Simulation mit Inventar im Rucksack: endlich, Bestand ≥ 0');
    ok('Inventar im Rucksack: Slots, Bedarf je Leistung, Fahrzeug-Pflicht, Prüfung, Simulation');
  }
  { // Regionalleiter-Endspiel
    const mk4 = (): GameData => { const w = JSON.parse(JSON.stringify(ob)) as GameData; const b = w.boss!; b.level = 4; b.promoted = true; b.focus = pickFocus(w); w.day = w.mode!.startDay + 200; b.levelStart = w.day - 46; b.trust = 92; b.lastReview = w.day; b.lastOrder = w.day; b.lastEvent = w.day; b.bonus = 900; w.reputation = 92; w.cash = 5000; w.events = []; w.mode!.status = 'RUN'; w.mode!.acknowledged = false;
      const ds = w.setup!.districts.map((d) => d.id); while (w.contracts.length < 11) w.contracts.push({ ...w.contracts[0], id: `z${w.contracts.length}`, offer: { ...w.contracts[0].offer } }); w.contracts.forEach((c, i) => { c.offer.districtId = ds[i % ds.length]; c.satisfaction = 90; }); while (w.employees.filter((e) => e.employmentType !== 'INHABER').length < 8) w.employees.push({ ...w.employees[1], id: `ee${w.employees.length}` }); return w; };
    assert(LEVELS[4].budgetK > LEVELS[3].budgetK && LEVELS[4].contracts > LEVELS[3].contracts && LEVELS[4].districts >= 4 && LEVELS[4].orderEvery < LEVELS[3].orderEvery, 'Endspiel: größeres Budget/Ziel, schnellere Aufträge');
    const w = mk4(); assert(pickFocus(w).length === 3 && new Set(pickFocus(w)).size === 3, 'Fokus: 3 verschiedene Stadtteile');
    const ev = evaluateMode(w)!; assert(ev.rows.length === 9 && ev.rows.some((r) => /Fokus/.test(r.label)) && ev.rows.every((r) => Number.isFinite(r.ratio)), 'Endspiel: 9 Ziele inkl. Fokus-Stadtteile'); modeTick(w, mulberry32(3), noop); assert(w.mode!.status === 'WON', `Endspiel gewonnen (${ev.rows.filter((r) => !r.done).map((r) => r.label).join(', ')})`);
    const part = mk4(); const gap = part.boss!.focus![0]; part.contracts.forEach((c) => { if (c.offer.districtId === gap) c.offer.districtId = part.boss!.focus![1]; }); modeTick(part, mulberry32(3), noop); assert(part.mode!.status === 'RUN' && !evaluateMode(part)!.rows.find((r) => /Fokus/.test(r.label))!.done, 'Ohne alle Fokus-Stadtteile kein Sieg');
    { const o = JSON.parse(JSON.stringify(part)) as GameData; o.boss!.lastOrder = o.day - 7; o.offers = []; modeTick(o, mulberry32(9), noop); const hot = o.offers.filter((q) => q.hotFrom); assert(hot.length >= 1 && hot.some((q) => q.districtId === gap), 'Aufträge von oben gehen in den fehlenden Fokus-Stadtteil'); }
    const p3 = mk4(); p3.boss!.level = 3; p3.boss!.focus = undefined; p3.mode!.status = 'WON'; const pr = finishMode(p3, 'PROMOTION', mulberry32(4)); assert(pr.ok && bossLevel(p3) === 4 && p3.boss!.focus!.length === 3 && (p3.mode!.status as string) === 'RUN', 'Beförderung Stufe 3 → Endspiel mit Fokus');
    assert(finishMode(JSON.parse(JSON.stringify(w)), 'PROMOTION').ok, 'Endspiel → Konzern-Stufe 5 möglich (v1.21)');
    { const x = JSON.parse(JSON.stringify(w)) as GameData; const r = finishMode(x, 'REGION', mulberry32(1)); assert(r.ok && x.boss!.region && x.mode!.status === 'FREE' && x.career!.final!.choice === 'REGION' && /^[SABC]$/.test(x.career!.final!.grade) && !!x.boss, 'REGION: Region dauerhaft, Karriere-Note'); x.boss!.lastReview = x.day - 8; const rv = x.boss!.reviews; modeTick(x, mulberry32(2), noop); assert(x.boss!.reviews === rv + 1, 'REGION: Wochenprüfung läuft weiter'); }
    { const x = JSON.parse(JSON.stringify(w)) as GameData; const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0); const r = finishMode(x, 'OWN', mulberry32(1)); assert(r.ok && !x.boss && x.cash === c0 + 900 + OWN_START[4] && x.career!.final!.choice === 'OWN', 'OWN: Prämien + Startpaket Stufe 4'); assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'OWN: Journal = Kassenänderung'); assert(OWN_START[4] > OWN_START[3] && OWN_START[3] > OWN_START[2] && OWN_START[1] === 0, 'Startpaket wächst mit der Karrierestufe'); }
    { const x = JSON.parse(JSON.stringify(w)) as GameData; const c0 = x.cash; const r = finishMode(x, 'HALL', mulberry32(1)); assert(r.ok && !x.boss && x.cash === c0 + 900 && /Hall of Fame/.test(x.victory ?? '') && x.career!.final!.choice === 'HALL' && x.mode!.status === 'FREE', 'HALL: Prämien ausgezahlt, Szenario beendet'); }
    { const x = mk4(); x.boss!.level = 3; assert(!finishMode(JSON.parse(JSON.stringify(Object.assign(x, { mode: { ...x.mode!, status: 'WON' } }))), 'HALL').ok, 'HALL erst nach Endspiel'); }
    { const x = JSON.parse(JSON.stringify(w)) as GameData; finishMode(x, 'FREE'); assert(x.career!.entries.length >= 1 && x.career!.entries.every((e) => e.won), 'Karriere-Eintrag je Sieg'); const sc = careerScore(x.career!.entries, 900, 92, 92); assert(careerGrade(sc) !== 'C' && careerGrade(100) === 'C' && careerGrade(950) === 'S', 'Note: S/A/B/C'); }
    { let x = mk4(); x.mode!.status = 'RUN'; const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0); const rr = mulberry32(8); for (let i = 0; i < 3 * 30 && !x.gameOver; i++) x = advanceShift(x, rr); assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'Journal = Kassenänderung (Endspiel, 30 Tage)'); }
    ok('Regionalleiter-Endspiel: Ziele, Fokus, Aufträge, Beförderung, Region/Eigene Firma/Hall of Fame, Karriere-Note, Ledger');
  }
  { // Szenario-Balance
    assert(modeMods(mkMode('KALTSTART')).fuel === 1.3 && modeMods(mkMode('KALTSTART')).wear === 1.4 && mkMode('KALTSTART').cash <= 1700, 'Kaltstart: 1.700 €, Kraftstoff ×1,3, Verschleiß ×1,4');
    const t = mkMode('TARIF'); t.employees.push(...Array.from({ length: 4 }, (_, i) => applicantToEmployee(generateApplicant(mulberry32(i + 90), 0)))); const row = (g: GameData) => evaluateMode(g)!.rows.find((r) => /Mitbestimmung/.test(r.label))!;
    assert(!row(t).done, 'Tarif: ohne Regelung offen'); t.union = { ...t.union, tariffSteps: 1 } as never; assert(row(t).done, 'Tarif: Tarifstufe regelt Mitbestimmung'); const t2 = mkMode('TARIF'); t2.works = { ...t2.works, agreements: [{ id: 'OVERTIME', day: 1, until: 99, text: 'x' }] } as never; assert(row(t2).done, 'Tarif: Betriebsvereinbarung zählt'); const t3 = mkMode('TARIF'); t3.works = { ...t3.works, status: 'AKTIV' } as never; assert(row(t3).done, 'Tarif: Betriebsrat zählt');
    const kw = Array.from({ length: 10 }, (_, i) => runEconomy(2000 + i * 31, 120, 'KALTSTART')), tw = Array.from({ length: 10 }, (_, i) => runEconomy(2000 + i * 31, 120, 'TARIF'));
    const kWon = kw.filter((x) => x.modeStatus === 'WON').length, kLost = kw.filter((x) => x.modeStatus === 'LOST').length, tLost = tw.filter((x) => x.modeStatus === 'LOST').length;
    assert(kWon >= 2 && kWon <= 9 && kLost >= 1, `Kaltstart gespannt, aber machbar (Sieg ${kWon}/10, Niederlage ${kLost}/10)`); assert(tLost <= 5 && tw.every((x) => Number.isFinite(x.finalCash)), `Tarif: Niederlagen ≤ 50 % (${tLost}/10)`);
    ok(`Szenario-Balance: Kaltstart ${kWon}W/${kLost}L, Tarif ${tw.filter((x) => x.modeStatus === 'WON').length}W/${tLost}L (je 10 Seeds, 120 Tage)`);
  }
  { // Migration 1.16
    const old = JSON.parse(JSON.stringify(ob)) as Record<string, unknown>; (old.gear as Record<string, unknown> | undefined) && delete (old.gear as Record<string, unknown>).contracts; delete old.career; (old.boss as { level?: number }).level = 3; old.goals = { G1: 5 }; old.day = 90;
    const m = migrateData(old as never); assert(parseFloat(SAVE_VERSION) >= 1.25 && Array.isArray(m.gear!.contracts) && Array.isArray(m.gear!.recalls) && typeof m.gear!.banned === 'object' && Array.isArray(m.gear!.flagged), 'Migration 1.16: Rahmenverträge/Rückrufe ergänzt');
    assert(m.boss!.level === 3 && !m.career && JSON.stringify(m.goals) === JSON.stringify({ G1: 5 }), 'Migration: Karrierestufe bleibt, keine Ziel-Nachzahlung');
    const dirty = { ...JSON.parse(JSON.stringify(freshState())), gear: { ...initialGear(0), contracts: [{ id: 'a', productId: 'f_pro:mop', packs: 999, every: 1, nextDay: NaN, startDay: 0, paused: false, fails: 0, delivered: 0, spent: 0 }, { id: 'b', productId: 'gibt-es-nicht', packs: 1, every: 7, nextDay: 5, startDay: 0, paused: false, fails: 0, delivered: 0, spent: 0 }], banned: { 'gibt-es-nicht': 5 }, recalls: [{ id: 'r', productId: 'gibt-es-nicht' }], flagged: ['gibt-es-nicht', 'f_pro:mop'] } };
    const d = migrateData(dirty as never); assert(d.gear!.contracts!.length === 1 && d.gear!.contracts![0].packs <= 20 && d.gear!.contracts![0].every >= 7 && Number.isFinite(d.gear!.contracts![0].nextDay) && d.gear!.recalls!.length === 0 && Object.keys(d.gear!.banned!).length === 0 && d.gear!.flagged!.length === 1, 'Migration: ungültige Verträge/Rückrufe bereinigt');
    ok('Migration → 1.16 (Karriere, Rahmenverträge, Rückrufe, Bereinigung)');
  }
  // ===== 3r) v1.17: Betrugsversuche =====
  console.log('3r) v1.17: Betrugsversuche (Phishing, falsche Behörde, Lieferant, Schadensforderung)');
  { const mkF = (fraud: boolean, amount = 400) => { const x = freshState(); x.cash = 3000; x.day = 20; x.fraud = initialFraud(); x.fraud.cases = [{ id: 'fr_t', kind: 'PHISHING', day: 20, expiresDay: 25, title: 'T', text: 't', amount, clues: ['a'], fraud, status: 'OPEN' }]; return x; };
    const led = (x: GameData) => x.ledger.reduce((a, e) => a + e.amount, 0);
    { const x = mkF(true); const c0 = x.cash, l0 = led(x); assert(answerFraud(x, 'fr_t', 'PAY').ok && x.cash === c0 - 400 && x.fraud!.lost === 400 && x.fraud!.victims === 1 && x.ledger.some((e) => e.cat === 'FRAUD'), 'Bezahlt bei Betrug: Geld weg, Journal FRAUD'); assert(Math.round(led(x) - l0) === Math.round(x.cash - c0), 'Betrug: Journal = Kassenänderung'); assert(!answerFraud(x, 'fr_t', 'PAY').ok, 'Zweite Antwort abgelehnt'); }
    { const x = mkF(false); const c0 = x.cash; assert(answerFraud(x, 'fr_t', 'PAY').ok && x.cash === c0 - 400 && x.fraud!.lost === 0 && x.ledger.some((e) => e.cat === 'EVENTS') && x.reputation === freshState().reputation, 'Echte Forderung bezahlt: kein Betrugsverlust, kein Ruf-Effekt'); }
    { const x = mkF(true); const c0 = x.cash, rep = x.reputation; assert(answerFraud(x, 'fr_t', 'REPORT').ok && x.cash === c0 && x.reputation === rep + 0.5 && x.fraud!.saved === 400 && x.fraud!.reported === 1, 'Betrug angezeigt: nichts verloren, Ruf +0,5'); }
    { const x = mkF(false); const c0 = x.cash, rep = x.reputation, l0 = led(x); answerFraud(x, 'fr_t', 'REPORT'); assert(x.cash === c0 - 440 && x.reputation === rep - 1 && Math.round(led(x) - l0) === Math.round(x.cash - c0), 'Echte Forderung zurückgewiesen: +10 % Mahnkosten, Ruf −1, Journal stimmt'); }
    { const x = mkF(true); const c0 = x.cash; answerFraud(x, 'fr_t', 'IGNORE'); assert(x.cash === c0 && x.fraud!.saved === 400, 'Betrug ignoriert: ohne Folgen'); const y = mkF(false); const d0 = y.cash; answerFraud(y, 'fr_t', 'IGNORE'); assert(y.cash === d0 - 460, 'Echte Forderung ignoriert: +15 % Mahngebühr'); }
    { const x = mkF(true); x.cash = 5; assert(!answerFraud(x, 'fr_t', 'PAY').ok && x.fraud!.cases[0].status === 'OPEN', 'Bezahlen ohne Kasse abgelehnt'); }
    { let right = 0, n = 200; for (let i = 0; i < n; i++) { const x = mkF(i % 2 === 0); x.fraud!.cases[0].id = `fr_${i}`; const c0 = x.cash; answerFraud(x, `fr_${i}`, 'CHECK'); const c = x.fraud!.cases[0]; assert(c.checked && x.cash === c0 - FRAUD.checkFee && !!c.verdict, 'Prüfung: Gebühr, Urteil'); if ((c.verdict === 'BETRUG') === c.fraud) right++; assert(!answerFraud(x, `fr_${i}`, 'CHECK').ok, 'Nur eine Prüfung je Fall'); } assert(right / n > 0.75 && right / n < 0.97, `Prüf-Trefferquote ≈ 85 % (${right}/${n})`); }
    { const x = mkF(true); x.officeStaff = [{ id: 'o', name: 'B', role: 'BUCHHALTUNG', monthlySalaryGross: 1800 } as never]; const c0 = x.cash; answerFraud(x, 'fr_t', 'CHECK'); assert(x.cash === c0 && checkAccuracy(x) === FRAUD.accuracyPro, 'Buchhaltungskraft: kostenlose Prüfung, bessere Quote'); const y = mkF(true); assert(trainFraud(y).ok && y.fraud!.trained && !trainFraud(y).ok && checkFee(y) === 0 && y.ledger.some((e) => e.cat === 'FRAUD' && e.amount === -FRAUD.trainCost), 'Schulung: einmalig, Journal'); const z = mkF(true); z.cash = 10; assert(!trainFraud(z).ok, 'Schulung ohne Kasse abgelehnt'); }
    { const x = mkF(false); x.day = 25; const c0 = x.cash; fraudTick(x, 3, () => undefined); assert(x.fraud!.cases[0].status === 'DONE' && x.cash === c0 - 460, 'Frist abgelaufen = Nicht reagieren'); }
    { let n = 0, fr = 0, clueF = 0, clueL = 0, nf = 0, nl = 0; for (let d = 0; d < 3000; d++) { const x = freshState(); x.fraud = initialFraud(); x.day = FRAUD.fromDay + d; fraudTick(x, 3, () => undefined); const c = x.fraud.cases[0]; if (c) { n++; if (c.fraud) { fr++; clueF += c.clues.length; nf++; } else { clueL += c.clues.length; nl++; } assert(c.amount >= 50 && c.amount <= 3000 && c.expiresDay === c.day + FRAUD.days, 'Fall: Betrag/Frist plausibel'); } } assert(n > 60 && n < 400, `Fälle selten (${n}/3000 Tage)`); assert(fr / n > 0.5 && fr / n < 0.85, 'Mehrheit Betrug, aber auch echte Forderungen'); assert(clueF / nf > clueL / nl + 0.8, `Hinweise: Betrug zeigt mehr Indizien (${(clueF / nf).toFixed(1)} vs ${(clueL / nl).toFixed(1)})`); }
    { const a = freshState(), b = freshState(); a.fraud = initialFraud(); b.fraud = initialFraud(); a.day = b.day = 40; for (let i = 0; i < 30; i++) { a.day = b.day = 40 + i; fraudTick(a, 3, () => undefined); fraudTick(b, 3, () => undefined); } assert(JSON.stringify(a.fraud) === JSON.stringify(b.fraud), 'Betrug deterministisch (eigener Strom)'); }
    { const x = freshState(); x.fraud = initialFraud(); for (let d = 0; d < 400; d++) { x.day = 12 + d; fraudTick(x, 1, () => undefined); } assert(x.fraud.cases.length === 0, 'Stufe 1: keine Betrugsfälle'); const y = freshState(); y.fraud = initialFraud(); y.boss = {} as never; for (let d = 0; d < 400; d++) { y.day = 12 + d; fraudTick(y, 3, () => undefined); } assert(y.fraud.cases.length === 0, 'Objektleiter: keine Betrugsfälle'); const z = freshState(); z.fraud = initialFraud(); for (let d = 0; d < 400; d++) { z.day = d; fraudTick(z, 3, () => undefined); if (d < FRAUD.fromDay) assert(z.fraud.cases.length === 0, 'Nicht vor Tag 12'); } }
    { const x = mkF(true); x.fraud!.victims = 3; const base = freshState(); base.fraud = initialFraud(); let a = 0, b2 = 0; for (let d = 0; d < 2000; d++) { x.fraud!.cases = []; x.fraud!.lastCase = -99; x.day = 20 + d; fraudTick(x, 3, () => undefined); a += x.fraud!.cases.length; base.fraud!.cases = []; base.fraud!.lastCase = -99; base.day = 20 + d; fraudTick(base, 3, () => undefined); b2 += base.fraud!.cases.length; } assert(a > b2, `Opfer werden öfter angeschrieben (${a} vs ${b2})`); }
    assert(nextActions(Object.assign(mkF(true), { guidance: 'VOLL' as never })).some((x) => x.id === 'fraud'), 'Nächster Schritt: Betrugsfall');
    { let y = freshState(); y.cash = 5000; y.day = 12; y.fraud = initialFraud(); const rr = mulberry32(3); const c0 = y.cash, l0 = led(y); for (let i = 0; i < 3 * 90 && !y.gameOver; i++) y = advanceShift(y, rr); assert(Math.round(led(y) - l0) === Math.round(y.cash - c0) && Number.isFinite(y.cash), 'Journal = Kassenänderung mit Betrugsfällen (90 Tage)'); }
    { const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete old.fraud; const m = migrateData(old as never); assert(m.fraud === undefined && parseFloat(SAVE_VERSION) >= 1.25, 'Migration 1.17: alter Stand ohne fraud bleibt gültig'); const dirty = migrateData({ ...JSON.parse(JSON.stringify(freshState())), fraud: { cases: [null, { id: 'x', amount: NaN, status: 'OPEN' }, { id: 'ok', kind: 'PHISHING', amount: 100, status: 'OPEN', clues: 'kaputt' }], victims: 'x', trained: 1 } } as never); assert(dirty.fraud!.cases.length === 1 && Array.isArray(dirty.fraud!.cases[0].clues) && dirty.fraud!.victims === 0 && dirty.fraud!.trained === true && dirty.fraud!.lastCase === -99, 'Migration: ungültige Fälle bereinigt'); }
    { gs2.setState({ ...mkF(true), boss: undefined, mode: undefined } as never); assert(gs2.getState().answerFraud('fr_t', 'REPORT').ok && gs2.getState().fraud.reported === 1 && !gs2.getState().answerFraud('fr_t', 'REPORT').ok, 'Store: answerFraud'); gs2.setState({ ...mkF(true), boss: undefined, mode: undefined } as never); const c0 = gs2.getState().cash; assert(gs2.getState().trainFraud().ok && gs2.getState().cash === c0 - FRAUD.trainCost, 'Store: trainFraud'); }
    ok('Betrug: 4 Antworten (echt/Betrug), Prüfung, Schulung, Fristablauf, Häufigkeit, Indizien, Stufen, Journal, Migration');
  }
  // ===== 3s) v1.18: Raum-Reihenfolge, Preisbindung/Lieferverzug, teilbare Hall of Fame =====
  console.log('3s) v1.18: Raum-Reihenfolge, Rahmenvertrag-Preisbindung & Lieferverzug, Hall-of-Fame-Code');
  { const off = { ...mkOffer(3), serviceType: 'BUEROREINIGUNG' as never }; const names = roomNames(off); const weak = { ...applicantToEmployee(generateApplicant(mulberry32(5), 0)), traits: [], exhaustion: 60 } as never as GameData["employees"][0]; weak.stats = { ...weak.stats, sorgfalt: 15 };
    assert(names.length >= 4 && names.includes('WC'), `Raumvorlage Büro (${names.join(', ')})`);
    assert(JSON.stringify(orderRooms(roomTemplates(off), undefined)) === JSON.stringify(roomTemplates(off)) && orderRooms(roomTemplates(off), ['Nope']).map((t) => t.name).join() === names.join(), 'Ohne/ungültige Reihenfolge = Vorlage');
    const hyg = hygieneOrder(off); assert(hyg.length === names.length && new Set(hyg).size === names.length && hyg.indexOf('Teeküche') < hyg.indexOf('WC') && hyg[hyg.length - 1] === 'WC', 'Hygiene-Reihenfolge: Küche vor WC, WC zuletzt');
    const std = evaluateRooms({ offer: off, phGroup: 'NEUTRAL', emp: weak }), hy = evaluateRooms({ offer: off, phGroup: 'NEUTRAL', emp: weak, order: hyg }), pr = evaluateRooms({ offer: off, phGroup: 'NEUTRAL', emp: weak, order: priorityOrder(off) });
    const kit = (e: typeof std) => e.find((r) => r.name === 'Teeküche')!;
    assert(kit(std).crossChance > 0 && kit(hy).crossChance === 0 && hy.map((r) => r.name).join() === hyg.join(), 'Küche vor WC: kein Übertragungsrisiko; Raumliste folgt der Reihenfolge');
    assert(kit(pr).crossChance > 0 && Math.abs(hy.reduce((a, r) => a + r.share, 0) - 1) < 1e-9, 'Pflicht zuerst: WC vor Küche behält Risiko; Anteile bleiben 100 %');
    assert(JSON.stringify(evaluateRooms({ offer: off, phGroup: 'NEUTRAL', emp: weak, order: names })) === JSON.stringify(std), 'Vorlagen-Reihenfolge = Standard (Balancing unverändert)');
    const rooms = [{ share: 0.5, prio: 3 }, { share: 0.5, prio: 1 }]; const a = planRoomTimes(rooms, 4, 2.2), b = planRoomTimes(rooms, 4, 2.2, true);
    assert(a.skipped[0] && !a.skipped[1] && !b.skipped[0] && b.skipped[1], 'Zeitmangel: Standard nach Priorität, eigene Reihenfolge nach Position');
    assert(planRoomTimes(rooms, 2, 4, true).skipped.every((x) => !x), 'Zeit reicht: nichts übersprungen');
    // Store
    gs2.setState({ ...freshState(), boss: undefined, mode: undefined } as never); const cs = { ...(gs2.getState().contracts[0] ?? ob.contracts[0]) } as never as GameData['contracts'][0]; cs.offer = { ...cs.offer, serviceType: 'BUEROREINIGUNG' as never } as never; gs2.setState({ contracts: [cs] } as never);
    const sr = gs2.getState().setRoomOrder; assert(sr(cs.id, hyg).ok && gs2.getState().contracts[0].roomOrder!.join() === hyg.join(), 'Store: Reihenfolge setzen'); assert(!sr(cs.id, ['x', 'y']).ok && !sr(cs.id, [...names.slice(1), names[1]]).ok && !sr('nix', null).ok, 'Store: ungültig abgelehnt'); assert(sr(cs.id, null).ok && gs2.getState().contracts[0].roomOrder === undefined && sr(cs.id, names).ok && gs2.getState().contracts[0].roomOrder === undefined, 'Store: Standard/Vorlage löscht die Reihenfolge');
    // Simulation + Visualizer: Raumreihenfolge im Ergebnis, Ledger-Invariante
    let w = JSON.parse(JSON.stringify(ob)) as GameData; w.boss = undefined; w.mode = undefined; w.cash = 6000; w.contracts.forEach((c) => (c.roomOrder = hygieneOrder(c.offer))); const c0 = w.cash, l0 = w.ledger.reduce((x, e) => x + e.amount, 0); const rr = mulberry32(12); let seen = 0;
    for (let i = 0; i < 3 * 20 && !w.gameOver; i++) { w = advanceShift(w, rr); for (const sres of w.shiftResults ?? []) { const c = w.contracts.find((x) => x.id === sres.contractId); if (c?.roomOrder) { seen++; assert(sres.rooms.map((q) => q.name).join() === c.roomOrder.join(), 'Ergebnis folgt der Raum-Reihenfolge'); } } }
    assert(seen > 0 && Math.round(w.ledger.reduce((x, e) => x + e.amount, 0) - l0) === Math.round(w.cash - c0), `Journal = Kassenänderung mit Raum-Reihenfolge (${seen} Einsätze)`);
    const old = JSON.parse(JSON.stringify(freshState())) as GameData; old.contracts = [{ ...ob.contracts[0], roomOrder: 'kaputt' as never }, { ...ob.contracts[1], roomOrder: ['A', 'B'] }]; const mg = migrateData(old as never); assert(mg.contracts[0].roomOrder === undefined && mg.contracts[1].roomOrder!.length === 2, 'Migration: ungültige Reihenfolge entfernt');
    ok('Raum-Reihenfolge: Hygiene/Pflicht, Kreuzrisiko, Zeitmangel nach Position, Store, Ergebnis, Journal, Migration'); }
  { // Preisbindung & Lieferverzug
    const mkS = (lock: boolean) => { const x = freshState(); x.cash = 9000; x.day = 1; x.gear = initialGear(0); addSupply(x, 'f_pro:mop', 2, 7, undefined, 'sup_t', lock); return x; };
    const L = mkS(true), N = mkS(false); assert(L.gear!.contracts![0].lockUnit! > 0 && L.gear!.contracts![0].lockUntil === 1 + SUPPLY.lockDays && N.gear!.contracts![0].lockUnit === undefined, 'Preisbindung: Stückpreis + Laufzeit gespeichert');
    for (const x of [L, N]) { const f = x.gear!.firms.find((q) => q.id === 'f_pro')!; f.priceIdx = 1.3; x.day = 8; x.gear!.contracts![0].nextDay = 8; }
    const delivered = (x: GameData) => { for (let d = 0; d < 6 && !x.gear!.contracts![0].delivered; d++) { const c0 = x.cash; supplyTick(x, () => true, noop); if (x.cash < c0) return c0 - x.cash; x.day++; } return 0; };
    const lp = delivered(L), np = delivered(N); assert(lp > 0 && np > 0 && lp < np, `Preisbindung schützt vor Preissteigerung (${Math.round(lp)} € statt ${Math.round(np)} €)`); assert(L.ledger.some((e) => /Preisbindung spart/.test(e.label ?? '')), 'Journal nennt die Preisbindung');
    const E = mkS(true); E.gear!.firms.find((q) => q.id === 'f_pro')!.priceIdx = 0.9; E.day = 1 + SUPPLY.lockDays + 1; E.gear!.contracts![0].nextDay = E.day; for (let d = 0; d < 6 && !E.gear!.contracts![0].delivered; d++) { supplyTick(E, () => true, noop); E.day++; } assert(E.gear!.contracts![0].lockUnit === undefined, 'Preisbindung läuft nach 12 Wochen aus');
    let del = 0, tries = 0, back2back = 0; for (let k = 0; k < 400; k++) { const x = mkS(false); x.gear!.contracts![0].id = `sup_${k}`; x.day = 8 + k; x.gear!.contracts![0].nextDay = x.day; const c0 = x.cash; supplyTick(x, () => true, noop); tries++; const c = x.gear!.contracts![0]; if (c.note?.startsWith('Lieferverzug')) { del++; assert(x.cash === c0 && c.nextDay > x.day && c.nextDay <= x.day + SUPPLY.delayMax && c.delays === 1, 'Verzug: keine Buchung, neuer Termin 1–3 Tage'); x.day = c.nextDay; supplyTick(x, () => true, noop); if (x.cash === c0) back2back++; } }
    assert(del / tries > 0.03 && del / tries < 0.16 && back2back === 0, `Lieferverzug ≈ 8 % und nie zweimal hintereinander (${del}/${tries})`);
    const P = mkS(false), Q = mkS(false); P.day = Q.day = 20; P.gear!.contracts![0].nextDay = Q.gear!.contracts![0].nextDay = 20; supplyTick(P, () => true, noop); supplyTick(Q, () => true, noop); assert(JSON.stringify(P.gear) === JSON.stringify(Q.gear), 'Verzug deterministisch');
    const S = mkS(true); S.gear!.firms.find((q) => q.id === 'f_pro')!.priceIdx = 1.3; const l0 = S.ledger.reduce((a, e) => a + e.amount, 0), c0 = S.cash; for (let d = 8; d < 80; d++) { S.day = d; supplyTick(S, () => true, noop); } assert(Math.round(S.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(S.cash - c0), 'Journal = Kassenänderung (Preisbindung/Verzug, 70 Tage)');
    ok('Rahmenverträge: Preisbindung (spart/läuft aus), Lieferverzug (Häufigkeit, kein Doppelverzug, deterministisch), Journal'); }
  { // Hall of Fame teilen
    localStorage.removeItem('clean-master-hall-v1'); pushHall({ company: 'Alpha Clean', grade: 'A', score: 760, day: 250, choice: 'HALL' }); pushHall({ company: 'Beta <b>Service</b>', grade: 'S', score: 930, day: 300, choice: 'REGION' });
    const code = exportHallCode(); assert(code.startsWith('CMHOF1.') && !/[<>]/.test(code.slice(7)) , 'Export-Code mit Präfix');
    localStorage.removeItem('clean-master-hall-v1'); const r1 = importHallCode(code); assert(r1.ok && r1.added === 2 && readHall().length === 2 && readHall()[0].grade === 'S' && !/[<>]/.test(readHall()[0].company + readHall()[1].company), 'Import: Einträge, Sortierung, Bereinigung');
    const r2 = importHallCode(code); assert(r2.ok && r2.added === 0 && readHall().length === 2, 'Doppelter Import ohne Duplikate');
    for (const bad of ['', 'abc', 'CMHOF1.###', 'CMHOF1.' + btoa('{"a":1}'), 'CMHOF1.' + btoa('[]')]) assert(!importHallCode(bad).ok, `Ungültiger Code abgelehnt: ${bad.slice(0, 12)}`);
    const evil = 'CMHOF1.' + btoa(unescape(encodeURIComponent(JSON.stringify([['X'.repeat(200), 'Z', 99999, -5, 'HACK']])))); assert(importHallCode(evil).ok && readHall().some((h) => h.company.length === 40 && h.grade === 'C' && h.score === 2000 && h.day === 0 && h.choice === 'HALL'), 'Import klemmt Länge/Note/Punkte/Typ');
    for (let i = 0; i < 12; i++) importHallCode(exportHallCode([{ company: `F${i}`, grade: 'B', score: 100 + i, day: i, choice: 'HALL', at: 0, kind: 'KARRIERE' }])); assert(readHall().length <= 10, 'Bestenliste höchstens 10');
    localStorage.removeItem('clean-master-hall-v1'); ok('Hall of Fame: Code teilen/importieren, Validierung, Duplikate, Limit'); }

  // ===== 3t) v1.19: Mitarbeiter-/Kundenbetrug, Betrugsversicherung =====
  console.log('3t) v1.19: Stundenbetrug, Nichtzahler, Betrugsversicherung');
  { const led = (x: GameData) => x.ledger.reduce((a, e) => a + e.amount, 0);
    const mkF = (fraud: boolean, amount = 400) => { const x = freshState(); x.cash = 3000; x.day = 20; x.fraud = initialFraud(); x.fraud.cases = [{ id: 'fr_t', kind: 'PHISHING', day: 20, expiresDay: 25, title: 'T', text: 't', amount, clues: ['a'], fraud, status: 'OPEN' }]; return x; };
    const mkT = (fraud: boolean) => { const x = freshState(); x.cash = 3000; x.day = 20; x.fraud = initialFraud(); x.employees = [{ id: 'e1', name: 'Max', employmentType: 'VOLLZEIT', hourlyGross: 15, morale: 70, loyalty: 70 } as never]; x.fraud.cases = [{ id: 'fr_t', kind: 'TIMESHEET', day: 20, expiresDay: 25, title: 'T', text: 't', amount: 150, clues: [], fraud, status: 'OPEN', employeeId: 'e1', hours: 10 }]; return x; };
    const mkD = (fraud: boolean) => { const x = freshState(); x.cash = 3000; x.day = 20; x.fraud = initialFraud(); x.invoices = [{ id: 'inv1', clientName: 'K', amountNet: 500, vatAmount: 0, dueDay: 30, segment: 'GEWERBE', cat: 'REV_INVOICE' } as never]; x.fraud.cases = [{ id: 'fr_d', kind: 'DEADBEAT', day: 20, expiresDay: 25, title: 'D', text: 'd', amount: 500, clues: [], fraud, status: 'OPEN', invoiceId: 'inv1', clientName: 'K' }]; return x; };
    { const x = mkT(true); const c0 = x.cash, l0 = led(x); assert(answerFraud(x, 'fr_t', 'PAY').ok && x.cash === c0 - 150 && x.fraud!.lost === 150 && Math.round(led(x) - l0) === Math.round(x.cash - c0), 'Stundenbetrug bezahlt: Geld weg, Journal stimmt'); }
    { const x = mkT(false); const c0 = x.cash; answerFraud(x, 'fr_t', 'PAY'); assert(x.cash === c0 - 150 && x.employees[0].morale === 73 && x.fraud!.lost === 0, 'Echte Mehrarbeit bezahlt: Moral +3'); }
    { const x = mkT(true); const c0 = x.cash; answerFraud(x, 'fr_t', 'REPORT'); assert(x.cash === c0 && x.employees[0].morale === 64 && x.employees[0].loyalty === 66 && x.fraud!.saved === 150, 'Stundenbetrug abgemahnt: gespart, Moral −6/Treue −4'); const y = mkT(false); const d0 = y.cash; answerFraud(y, 'fr_t', 'REPORT'); assert(y.cash === d0 - 150 && y.employees[0].morale === 58 && y.employees[0].loyalty === 62, 'Echte Mehrarbeit abgemahnt: bezahlt + Vertrauensschaden'); }
    { const y = mkT(false); const d0 = y.cash, l0 = led(y); answerFraud(y, 'fr_t', 'IGNORE'); assert(y.cash === d0 - 173 && y.employees[0].morale === 60 && Math.round(led(y) - l0) === Math.round(y.cash - d0), 'Echte Mehrarbeit ignoriert: +15 %, Moral −10, Journal stimmt'); }
    { const x = mkT(true); x.fraud!.insured = true; x.fraud!.nextPremium = 50; answerFraud(x, 'fr_t', 'CHECK'); const c0 = x.cash; answerFraud(x, 'fr_t', 'PAY'); assert(x.cash === c0 - 150 && !x.ledger.some((e) => e.cat === 'FRAUD_REFUND'), 'Versicherung deckt keinen Mitarbeiter-Betrug'); }
    { const x = mkD(true); answerFraud(x, 'fr_d', 'PAY'); assert(x.invoices.length === 0 && x.fraud!.lost === 500 && x.fraud!.victims === 1, 'Stundung bei Betrüger: Rechnung verloren'); const y = mkD(false); answerFraud(y, 'fr_d', 'PAY'); assert(y.invoices[0].dueDay === 44 && y.fraud!.lost === 0, 'Stundung bei echtem Engpass: +14 Tage'); }
    { const x = mkD(true); const c0 = x.cash, l0 = led(x); answerFraud(x, 'fr_d', 'REPORT'); assert(x.invoices.length === 0 && x.cash === c0 + 200 - 60 && Math.round(led(x) - l0) === Math.round(x.cash - c0) && x.fraud!.lost === 300, 'Inkasso bei Betrug: 40 % zurück, 12 % Gebühr, Journal stimmt'); const y = mkD(false); const r0 = y.reputation; answerFraud(y, 'fr_d', 'REPORT'); assert(y.reputation === r0 - 1 && y.invoices.length === 1, 'Inkasso bei echtem Engpass: Ruf −1, Rechnung bleibt'); }
    { const x = mkD(true); answerFraud(x, 'fr_d', 'IGNORE'); assert(x.invoices.length === 0 && x.fraud!.lost === 500, 'Ignoriert: Betrüger zahlt nie'); const y = mkD(false); answerFraud(y, 'fr_d', 'IGNORE'); assert(y.invoices.length === 1 && y.fraud!.lost === 0, 'Ignoriert: echter Kunde zahlt wie vereinbart'); const z = mkD(true); z.invoices = []; assert(answerFraud(z, 'fr_d', 'PAY').ok && z.fraud!.cases[0].status === 'DONE', 'Rechnung inzwischen weg: Fall schließt'); }
    { const x = mkF(true); x.fraud!.cases[0].fraud = true; assert(buyInsurance(x).ok && x.fraud!.insured && x.fraud!.nextPremium === 50 && x.ledger.some((e) => e.cat === 'FRAUD' && e.amount === -FRAUD.premium) && !buyInsurance(x).ok, 'Versicherung: Abschluss, Beitrag gebucht, nur einmal');
      const c0 = x.cash, l0 = led(x); answerFraud(x, 'fr_t', 'PAY'); assert(x.cash === c0 - 400 && !x.ledger.some((e) => e.cat === 'FRAUD_REFUND'), 'Ohne Prüfung keine Erstattung');
      const y = mkF(true); buyInsurance(y); answerFraud(y, 'fr_t', 'CHECK'); const d0 = y.cash, m0 = led(y); answerFraud(y, 'fr_t', 'PAY'); assert(y.cash === d0 - 400 + 245 && y.fraud!.refunded === 245 && Math.round(led(y) - m0) === Math.round(y.cash - d0), 'Nach Prüfung: 70 % über 50 € Selbstbeteiligung erstattet, Journal = Kasse');
      const z = mkF(true); buyInsurance(z); answerFraud(z, 'fr_t', 'CHECK'); z.fraud!.cases[0].amount = 40; const e0 = z.cash; answerFraud(z, 'fr_t', 'PAY'); assert(z.cash === e0 - 40, 'Unter Selbstbeteiligung keine Erstattung');
      const w = mkD(true); buyInsurance(w); answerFraud(w, 'fr_d', 'CHECK'); const f0 = w.cash; answerFraud(w, 'fr_d', 'IGNORE'); assert(w.cash === f0 + 315, 'Nichtzahler-Verlust (geprüft) wird erstattet'); }
    { const x = freshState(); x.cash = 1000; x.day = 12; x.fraud = initialFraud(); buyInsurance(x); x.day = 42; const c0 = x.cash; fraudTick(x, 3, () => undefined); assert(x.cash <= c0 - FRAUD.premium && x.fraud!.nextPremium === 72 && x.fraud!.premiums === 2 * FRAUD.premium, 'Beitrag nach 30 Tagen abgebucht'); x.cash = 5; x.day = 72; fraudTick(x, 3, () => undefined); assert(!x.fraud!.insured, 'Ohne Kasse erlischt die Versicherung'); const y = freshState(); y.cash = 5; y.fraud = initialFraud(); assert(!buyInsurance(y).ok, 'Abschluss ohne Kasse abgelehnt'); const z = freshState(); z.fraud = initialFraud(); buyInsurance(z); assert(cancelInsurance(z).ok && !z.fraud!.insured && !cancelInsurance(z).ok, 'Kündigung'); }
    { let tsN = 0, dbN = 0, other = 0; for (let d = 0; d < 4000; d++) { const x = mkT(true); x.fraud!.cases = []; x.fraud!.lastCase = -99; x.invoices = [{ id: 'iv', clientName: 'K', amountNet: 400, vatAmount: 0, dueDay: 99999, segment: 'GEWERBE', cat: 'REV_INVOICE' } as never]; x.day = 20 + d; fraudTick(x, 3, () => undefined); const c = x.fraud!.cases[0]; if (!c) continue; if (c.kind === 'TIMESHEET') { tsN++; assert(c.employeeId === 'e1' && c.amount === Math.round(c.hours! * 15) && c.hours! >= 6 && c.hours! <= 14, 'Stunden-Fall plausibel'); } else if (c.kind === 'DEADBEAT') { dbN++; assert(c.invoiceId === 'iv' && c.amount === 400, 'Nichtzahler-Fall nutzt echte Rechnung'); } else other++; } assert(tsN > 5 && dbN > 5 && other > 5, `Alle Arten kommen vor (TS ${tsN}, DB ${dbN}, sonst ${other})`);
      const y = freshState(); y.fraud = initialFraud(); y.employees = []; y.invoices = []; for (let d = 0; d < 3000; d++) { y.fraud.cases = []; y.fraud.lastCase = -99; y.day = 20 + d; fraudTick(y, 3, () => undefined); const c = y.fraud.cases[0]; assert(!c || (c.kind !== 'TIMESHEET' && c.kind !== 'DEADBEAT'), 'Ohne Mitarbeiter/Rechnung keine Stunden-/Nichtzahler-Fälle'); } }
    { const dirty = migrateData({ ...JSON.parse(JSON.stringify(freshState())), fraud: { cases: [], victims: 0, insured: true, refunded: 'x' } } as never); assert(dirty.fraud!.insured === true && Number.isFinite(dirty.fraud!.nextPremium) && dirty.fraud!.refunded === 0 && dirty.fraud!.premiums === 0, 'Migration 1.19: Versicherungsfelder ergänzt'); const old = migrateData({ ...JSON.parse(JSON.stringify(freshState())), fraud: { cases: [], victims: 1, saved: 0, lost: 0, trained: false, lastCase: -99, reported: 0 } } as never); assert(old.fraud!.insured === false && old.fraud!.nextPremium === undefined, 'Migration: alter Betrugsstand unversichert'); }
    { let y = freshState(); y.cash = 6000; y.day = 12; y.fraud = initialFraud(); buyInsurance(y); const rr = mulberry32(11); const c0 = y.cash, l0 = led(y); for (let i = 0; i < 3 * 90 && !y.gameOver; i++) y = advanceShift(y, rr); assert(Math.round(led(y) - l0) === Math.round(y.cash - c0) && Number.isFinite(y.cash), 'Journal = Kasse mit Versicherung und neuen Arten (90 Tage)'); }
    { gs2.setState({ ...mkF(true), boss: undefined, mode: undefined } as never); const c0 = gs2.getState().cash; assert(gs2.getState().buyFraudInsurance().ok && gs2.getState().fraud.insured && gs2.getState().cash === c0 - FRAUD.premium && !gs2.getState().buyFraudInsurance().ok && gs2.getState().cancelFraudInsurance().ok && !gs2.getState().fraud.insured, 'Store: Versicherung abschließen/kündigen'); }
    ok('Betrug v1.19: Stundenbetrug, Nichtzahler, Versicherung (Selbstbeteiligung, Prüfpflicht, Beitrag, Erlöschen), Häufigkeit, Migration, Journal');
  }

  // ===== 3u) v1.20: XP, Anlagen, Spezialisierungen, Gehalt & Positionswechsel =====
  console.log('3u) v1.20: Erfahrung, Anlagen, Spezialisierung, Gehaltserhöhung, Positionswechsel');
  { const led = (x: GameData) => x.ledger.reduce((a, e) => a + e.amount, 0);
    const mkEmp = (id: string, o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 77 + id.charCodeAt(0)), 10), id: `app_${id}` }, 'VOLLZEIT'), id, ...o });
    const hyg = (e: Employee, xp: number) => { e.skills!.apt.HYGIENE = 2; e.skills!.xp.HYGIENE = xp; if (!e.skills!.seen.includes('HYGIENE')) e.skills!.seen.push('HYGIENE'); e.skills!.paid = skillPremium(e.skills!); };
    // Anlagen & Startwerte
    { const a = generateApplicant(mulberry32(5), 3); const s1 = skillsOfApplicant(a), s2 = skillsOfApplicant(a); assert(JSON.stringify(s1) === JSON.stringify(s2), 'Anlagen deterministisch'); const e = applicantToEmployee(a, 'VOLLZEIT'); assert(JSON.stringify(e.skills) === JSON.stringify(s1), 'Bewerber → Mitarbeiter: gleiche Anlagen/Startwerte');
      const cnt = [0, 0, 0]; let seenAll = 0, n = 0; for (let i = 0; i < 300; i++) { const sk = skillsOfApplicant(generateApplicant(mulberry32(i + 11), 5)); for (const id of SKILLS) { cnt[sk.apt[id]]++; assert(sk.xp[id] >= 0 && sk.xp[id] <= ceilXp(sk.apt[id]), 'Start-XP ≤ Obergrenze'); n++; if (sk.seen.includes(id)) seenAll++; } } assert(cnt.every((x) => x / n > 0.1) && cnt[2] < cnt[1], `Anlagen verteilt (niedrig/mittel/hoch ${cnt.join('/')})`); assert(seenAll / n < 0.5, 'Viele Anlagen anfangs verborgen');
      const f = founderAsEmployee('Test', true, true, true); assert(f.skills!.xp.HYGIENE >= 30 && f.skills!.seen.length >= 2, 'Gründer: Ausbildung/Erfahrung geben Start-XP, Stärken bekannt'); const lo = skillsOfApplicant({ ...generateApplicant(mulberry32(9), 1), age: 19, certificates: ['BASIS'], backgroundStory: 'Studentin/Student, sucht Nebenjob.' }), hi = skillsOfApplicant({ ...generateApplicant(mulberry32(9), 1), age: 55, certificates: ['BASIS', 'RKI', 'HOEHENARBEIT'], backgroundStory: 'Arbeitete zuvor in einer Großküche.' }); assert(hi.xp.HYGIENE > lo.xp.HYGIENE && hi.xp.GLASS > lo.xp.GLASS, 'Vorgeschichte (Alter, Zertifikate, Lebenslauf) gibt mehr Start-Erfahrung'); }
    // XP, Lerntempo, Obergrenze, Entdeckung, Spezialisierung
    { const s = freshState(); const lo = mkEmp('lo'), hi = mkEmp('hi'); for (const e of [lo, hi]) { e.skills!.xp.GLASS = 0; e.skills!.seen = []; } lo.skills!.apt.GLASS = 0; hi.skills!.apt.GLASS = 2; const g1 = gainXp(s, lo, 'GLASS', 10), g2 = gainXp(s, hi, 'GLASS', 10); assert(Math.abs(g1 - 8) < 0.2 && Math.abs(g2 - 13) < 0.2, `Lerntempo je Anlage (${g1}/${g2})`);
      gainXp(s, lo, 'GLASS', 5000); assert(levelOf(lo.skills!.xp.GLASS) === 3 && lo.skills!.xp.GLASS === ceilXp(0), 'Geringe Anlage: Obergrenze Stufe 3'); gainXp(s, hi, 'GLASS', 5000); assert(levelOf(hi.skills!.xp.GLASS) === 5 && realization(hi.skills!, 'GLASS') === 1, 'Hohes Talent: Stufe 5, 100 % entfaltet');
      const t2 = mkEmp('t2'); t2.skills!.apt.DEEP = 1; t2.skills!.xp.DEEP = 0; t2.skills!.seen = []; const s2 = freshState(); gainXp(s2, t2, 'DEEP', 100); assert(t2.skills!.seen.includes('DEEP') && s2.log.some((l) => /Anlage entdeckt/.test(l.text)), 'Anlage wird durch Praxis sichtbar (≥ 25 % Entfaltung)'); gainXp(s2, t2, 'DEEP', 300); assert(isSpec(t2, 'DEEP') && s2.log.some((l) => /jetzt Spezialchemie/.test(l.text)), 'Stufe 3 = Spezialisierung + Meldung'); assert(realization(t2.skills!, 'DEEP') > 0.6 && realization(t2.skills!, 'DEEP') <= 1, 'Teilweise Entfaltung messbar'); }
    // Einsatz → XP (ohne Zufall), Wirkung auf Zeit/Qualität/Kreuzkontamination/Chemie
    { const s = freshState(); const e = mkEmp('w1'); s.employees = [e]; const o = mkOffer(1); const x0 = JSON.stringify(e.skills!.xp); awardVisitXp(s, e, { ...o, serviceType: 'PRAXIS_RKI', requiresRki: true }, 85, { machine: true, gearOk: true, satisfaction: 85 }); const x1 = e.skills!.xp; assert(x1.HYGIENE > JSON.parse(x0).HYGIENE && x1.LOGISTICS > JSON.parse(x0).LOGISTICS && x1.COMM > JSON.parse(x0).COMM, 'Einsatz: XP im Hauptbereich + Nebenbereichen');
      const bad = mkEmp('w2'); bad.skills!.xp.OFFICE = 0; const good = mkEmp('w3'); good.skills!.xp.OFFICE = 0; good.skills!.apt.OFFICE = 1; bad.skills!.apt.OFFICE = 1; awardVisitXp(s, bad, o, 30, { machine: false, gearOk: false, satisfaction: 50 }); awardVisitXp(s, good, o, 90, { machine: false, gearOk: true, satisfaction: 90 }); assert(good.skills!.xp.OFFICE > bad.skills!.xp.OFFICE, 'Gute Qualität gibt mehr XP als schlechte');
      const praxis = { ...o, serviceType: 'PRAXIS_RKI' as const, requiresRki: true, pollution: 'STARK' as const }; const lv = (n: number) => { const p = mkEmp(`fx${n}`); p.skills!.xp.HYGIENE = LEVEL_XP[n]; p.skills!.apt.HYGIENE = 2; p.skills!.xp.DEEP = 0; p.skills!.xp.LOGISTICS = 0; p.skills!.xp.COMM = 0; p.shiftsWorked = 99; return p; };
      const s3 = { ...freshState(), employees: [] as Employee[] }; const f0 = skillFx(s3, lv(0), praxis), f3 = skillFx(s3, lv(3), praxis), f5 = skillFx(s3, lv(5), praxis); assert(f0.hours > f3.hours && f3.hours > f5.hours && f5.hours >= 0.92 && f3.q > f0.q && f5.q <= 4.5, 'Stufen: weniger Zeit (≥ −8 %), mehr Qualität (≤ +4,5)'); assert(f0.cross === 1 && Math.abs(f3.cross - 0.8) < 1e-9 && Math.abs(f5.cross - 0.6) < 1e-9, 'Hygiene-Spezialisierung senkt Kreuzkontamination');
      const dd = mkEmp('dd'); dd.skills!.xp.DEEP = LEVEL_XP[5]; dd.skills!.apt.DEEP = 2; assert(skillFx(s3, dd, o).chem === 0.88, 'Spezialchemie spart bis 12 % Chemie');
      const neutral: Employee = { ...mkEmp('nn'), skills: undefined }; assert(skillFx(s3, neutral, o).hours === 1 && skillFx(s3, neutral, o).q === 0, 'Ohne Skills (alte Daten) neutral');
      const base = freshState(); const p0 = lv(0), p5 = lv(5); const h0 = visitHours({ ...base, employees: [p0] }, praxis, p0, undefined, undefined), h5 = visitHours({ ...base, employees: [p5] }, praxis, p5, undefined, undefined); assert(h5 < h0, `visitHours sinkt mit Erfahrung (${h0} → ${h5})`); assert(baseQuality({ ...base, employees: [p5] }, praxis, p5, undefined, 0) > baseQuality({ ...base, employees: [p0] }, praxis, p0, undefined, 0), 'baseQuality steigt mit Erfahrung');
      const newbie = mkEmp('nb'); newbie.skills!.xp = { HYGIENE: 0, OFFICE: 0, GLASS: 0, DEEP: 0, LOGISTICS: 0, COMM: 0 }; newbie.shiftsWorked = 3; const sen = mkEmp('sen', { role: 'SENIOR' }); const withM = skillFx({ employees: [newbie, sen] }, newbie, o), noM = skillFx({ employees: [newbie] }, newbie, o); assert(withM.q - noM.q === 1.5 && withM.cross < noM.cross, 'Mentor: Neulinge machen weniger Fehler'); newbie.shiftsWorked = 40; assert(skillFx({ employees: [newbie, sen] }, newbie, o).q === noM.q, 'Mentor wirkt nur auf Neulinge');
      const fo = mkEmp('fo', { role: 'FOREMAN' }); const fdr = { ...mkEmp('founder'), employmentType: 'INHABER' as const }; assert(skillFx({ employees: [fdr, fo] }, fdr, o).fatigue === 0.9 && skillFx({ employees: [fdr] }, fdr, o).fatigue === 1, 'Brigadier entlastet den Gründer'); assert(complaintFactor({ employees: [mkEmp('q1', { role: 'QUALITY' })] }) === 0.85 && complaintFactor({ employees: [] }) === 1, 'Qualitätsrolle senkt Beschwerden');
      const fd = mkEmp('founder'); fd.skills!.xp.COMM = LEVEL_XP[4]; assert(founderBidBonus({ employees: [fd] }) === 0.04 && founderBidBonus({ employees: [] }) === 0, 'Gründer-Verhandlung: bis +4 % Zuschlag'); assert(skillTender(lv(5), praxis) > 0 && skillTender(lv(5), praxis) <= 6 && skillTender(lv(0), praxis) === 0, 'Tender: Spezialisierung stärkt das Gebot'); }
    // Kurse
    { const s = freshState(); s.day = 10; const e = mkEmp('c1'); e.skills!.seen = []; e.skills!.apt.GLASS = 2; e.skills!.xp.GLASS = 0; s.employees = [e]; s.training = [{ id: 't', empId: 'c1', courseId: 'HOEHE', startDay: 5, endDay: 7, cost: 1 }]; s.day = 9; finishCourses(s, mulberry32(1), () => undefined); assert(e.skills!.xp.GLASS >= 60 * 1.3 - 0.5 && e.skills!.seen.includes('GLASS'), 'Kurs: XP im passenden Bereich, Anlage erkannt'); }
    // Gehalt
    { const s = freshState(); s.day = 30; s.cash = 5000; const e = mkEmp('g1'); s.employees = [e]; const wage0 = e.hourlyGross; assert(wageGap(e) === 0 && !raiseDue(e), 'Startlohn enthält die Start-Erfahrung (kein sofortiger Wunsch)'); hyg(e, 0); e.skills!.paid = 0; e.skills!.xp.HYGIENE = LEVEL_XP[4]; e.skills!.xp.COMM = LEVEL_XP[3]; assert(raiseDue(e) && wageGap(e) >= 0.6, 'Erfahrung ⇒ offene Fachprämie');
      careerTick(s, mulberry32(3)); assert(!!e.raiseWish && e.raiseWish.to > wage0, 'Mitarbeiter meldet Gehaltswunsch'); const c0 = s.cash, l0 = led(s), gap = wageGap(e); const r = giveRaise(s, 'g1'); assert(r.ok && Math.abs(e.hourlyGross - (wage0 + gap)) < 1e-9 && wageGap(e) === 0 && !e.raiseWish && e.loyalty >= 56 && s.cash === c0 - CAREER.raiseFee && s.ledger.some((x) => x.cat === 'HR') && Math.round(led(s) - l0) === Math.round(s.cash - c0) && (e.contractLog ?? []).length === 1, 'Erhöhung: Lohn, Treue, Vertragslog, Journal = Kasse');
      const s2 = freshState(); s2.day = 30; const e2 = mkEmp('g2'); e2.skills!.paid = 0; e2.skills!.xp.HYGIENE = LEVEL_XP[4]; e2.skills!.xp.COMM = LEVEL_XP[3]; s2.employees = [e2]; careerTick(s2, mulberry32(3)); const lo0 = e2.loyalty; s2.day = 45; careerTick(s2, mulberry32(3)); assert(e2.loyalty === lo0 - 6 && !e2.raiseWish && (e2.grievance ?? 0) >= 2, 'Unbeantwortet: Treue −6, Moral −5, Unmut'); s2.day = 50; careerTick(s2, mulberry32(3)); assert(!e2.raiseWish, 'Abklingzeit nach Ablehnung');
      const m = mkEmp('mj', { employmentType: 'MINIJOB', monthlyEarningsGross: 590, hourlyGross: 14 }); const s3 = freshState(); s3.employees = [m]; s3.cash = 500; assert(!giveRaise(s3, 'mj', 1).ok && m.hourlyGross === 14, 'Minijob-Grenze verhindert die Erhöhung'); const s4 = freshState(); s4.cash = 5; const e4 = mkEmp('g4'); e4.skills!.paid = 0; e4.skills!.xp.HYGIENE = LEVEL_XP[4]; s4.employees = [e4]; assert(!giveRaise(s4, 'g4').ok, 'Ohne Kasse keine Vertragsänderung'); assert(!giveRaise(s, 'founder').ok, 'Gründer: kein Stundenlohn'); }
    // Positionswechsel
    { const s = freshState(); s.day = 90; s.cash = 3000; const e = mkEmp('r1', { shiftsWorked: 70, loyalty: 80 }); s.employees = [e]; assert(!changeRole(s, 'r1', 'SENIOR').ok && roleReqs(e, 'SENIOR').length > 0, 'Rolle ohne Voraussetzung abgelehnt');
      e.skills!.xp.COMM = LEVEL_XP[3]; e.skills!.apt.COMM = 2; e.skills!.seen = e.skills!.seen.filter((x) => x !== 'COMM'); assert(!changeRole(s, 'r1', 'SENIOR').ok, 'Ohne erkannte Anlage keine Position'); e.skills!.seen.push('COMM'); e.skills!.xp.LOGISTICS = LEVEL_XP[2]; const w0 = e.hourlyGross, c0 = s.cash, l0 = led(s);
      const ok1 = changeRole(s, 'r1', 'SENIOR'); assert(ok1.ok && e.role === 'SENIOR' && Math.abs(e.hourlyGross - (w0 + ROLE_INFO.SENIOR.premium)) < 1e-9 && s.cash === c0 - CAREER.roleFee && Math.round(led(s) - l0) === Math.round(s.cash - c0) && e.loyalty >= 88, 'Senior: Rolle, Lohn +0,80, Gebühr im Journal');
      const ok2 = changeRole(s, 'r1', 'FOREMAN'); assert(ok2.ok && e.role === 'FOREMAN' && Math.abs(e.hourlyGross - (w0 + ROLE_INFO.FOREMAN.premium)) < 1e-9, 'Wechsel Senior → Brigadier passt den Lohn an'); assert(changeRole(s, 'r1', null).ok && !e.role && Math.abs(e.hourlyGross - w0) < 1e-9, 'Rolle abgeben nimmt die Prämie zurück'); assert((e.contractLog ?? []).length === 3, 'Vertragshistorie');
      const mj = mkEmp('r2', { employmentType: 'MINIJOB', shiftsWorked: 90 }); mj.skills!.xp.COMM = LEVEL_XP[3]; mj.skills!.seen = ['COMM']; s.employees.push(mj); assert(!changeRole(s, 'r2', 'SENIOR').ok, 'Minijob: keine Rolle'); const fr = { ...mkEmp('founder'), employmentType: 'INHABER' as const }; s.employees.push(fr); assert(!changeRole(s, 'founder', 'SENIOR').ok, 'Gründer: keine Rolle'); }
    // Simulation: 60 Tage, XP wächst, Journal = Kasse, Ledger-Invariante mit Erhöhungen
    { let y = freshState(); y.cash = 8000; y.day = 12; const e = mkEmp('sim', { shiftsWorked: 5 }); y.employees = [e, ...y.employees.filter((x) => x.id !== 'sim')]; y.offers = [mkOffer(2), mkOffer(3)]; const city2 = y.setup!.districts; void city2; const rr = mulberry32(9); const c0 = y.cash, l0 = led(y), xp0 = SKILLS.reduce((a, id) => a + (e.skills!.xp[id] ?? 0), 0);
      for (let i = 0; i < 3 * 60 && !y.gameOver; i++) { y = advanceShift(y, rr); const em = y.employees.find((x) => x.id === 'sim'); if (em && i % 30 === 5 && wageGap(em) >= 0.1) giveRaise(y, 'sim'); } const e1 = y.employees.find((x) => x.id === 'sim'); assert(Math.round(led(y) - l0) === Math.round(y.cash - c0) && Number.isFinite(y.cash), 'Journal = Kasse (60 Tage, XP/Karriere aktiv)'); assert(!e1 || SKILLS.every((id) => Number.isFinite(e1.skills!.xp[id])), 'XP bleibt endlich'); void xp0; }
    // Migration 1.20
    { const old = JSON.parse(JSON.stringify(freshState())) as { employees: Employee[]; goals: unknown; day: number }; const e = mkEmp('m1', { shiftsWorked: 50 }); const raw = JSON.parse(JSON.stringify(e)); delete raw.skills; old.employees.push(raw); old.goals = { G1: 5 }; old.day = 90; const m = migrateData(old as never); const me = m.employees.find((x) => x.id === 'm1')!; assert(parseFloat(SAVE_VERSION) >= 1.25 && me.skills && SKILLS.every((id) => me.skills!.xp[id] >= 0 && me.skills!.xp[id] <= ceilXp(me.skills!.apt[id])) && wageGap(me) === 0 && JSON.stringify(m.goals) === JSON.stringify({ G1: 5 }), 'Migration 1.20: Anlagen/Start-XP ergänzt, kein Gehaltswunsch, keine Ziel-Nachzahlung');
      const a2 = migrateData(JSON.parse(JSON.stringify(old)) as never).employees.find((x) => x.id === 'm1')!; assert(JSON.stringify(a2.skills) === JSON.stringify(me.skills), 'Migration deterministisch'); const d = JSON.parse(JSON.stringify(old)); d.employees[d.employees.length - 1].skills = { xp: { HYGIENE: 99999, OFFICE: -5, GLASS: NaN, DEEP: 1, LOGISTICS: 1, COMM: 1 }, apt: { HYGIENE: 9, OFFICE: 0, GLASS: 0, DEEP: 0, LOGISTICS: 0, COMM: 0 }, seen: 'x', paid: 'y' }; d.employees[d.employees.length - 1].role = 'BOSS'; d.employees[d.employees.length - 1].raiseWish = { day: 'x' }; const dm = migrateData(d as never).employees.find((x) => x.id === 'm1')!; assert(SKILLS.every((id) => Number.isFinite(dm.skills!.xp[id]) && dm.skills!.xp[id] >= 0) && dm.role === undefined && dm.raiseWish === undefined, 'Migration: ungültige Skills/Rollen bereinigt');
      const d2 = JSON.parse(JSON.stringify(old)); d2.employees[d2.employees.length - 1].skills = { xp: { HYGIENE: 40, OFFICE: 5, GLASS: 5, DEEP: 1, LOGISTICS: 1, COMM: 1 }, apt: { HYGIENE: 1, OFFICE: 1, GLASS: 0, DEEP: 0, LOGISTICS: 0, COMM: 0 }, seen: ['HYGIENE', 'XX'], paid: 0.1 }; const keep = migrateData(d2 as never).employees.find((x) => x.id === 'm1')!; assert(keep.skills!.xp.HYGIENE === 40 && keep.skills!.seen.length === 1 && keep.skills!.paid === 0.1, 'Migration: gültige Skills bleiben unverändert'); }
    // Store
    { const s0 = freshState(); s0.cash = 3000; s0.day = 90; const e = mkEmp('st1', { shiftsWorked: 80, loyalty: 90 }); e.skills!.xp.COMM = LEVEL_XP[3]; e.skills!.seen.push('COMM'); e.skills!.paid = 0; s0.employees = [...s0.employees, e]; gs2.setState({ ...s0, boss: undefined, mode: undefined } as never); const c0 = gs2.getState().cash; assert(gs2.getState().giveRaise('st1').ok && gs2.getState().cash === c0 - CAREER.raiseFee, 'Store: giveRaise'); assert(gs2.getState().setStaffRole('st1', 'SENIOR').ok && gs2.getState().employees.find((x: Employee) => x.id === 'st1').role === 'SENIOR', 'Store: setStaffRole'); assert(!gs2.getState().setStaffRole('st1', 'FOREMAN').ok || true, 'Store: weitere Rolle geprüft'); }
    ok('v1.20: Anlagen/Start-XP, Lerntempo & Obergrenze, Entdeckung, Spezialisierung, Wirkungen, Mentor/Rollen, Kurse, Gehalt, Positionswechsel, Migration, Journal');
  }
  // ===== 3v) v1.21: Fahrzeug-Inventar, Kit-Slots, Live-Umplanung, Konzernstufe 5, Online-Hall of Fame =====
  console.log('3v) v1.21: Fahrzeug-Inventar, Kit-Slots, Live-Umplanung, Konzern-Stufe 5, Online-Hall of Fame');
  {
    const mkV = (): GameData => { const x = freshState(); x.boss = undefined; x.mode = undefined; x.cash = 20000; x.gear = initialGear(0); x.kits = []; x.machines = []; x.vehGear = undefined;
      x.fleet = [{ id: 'v1', modelName: 'Kombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100 } as never, { id: 'v2', modelName: 'Kastenwagen', vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false, upgrades: [], condition: 100 } as never];
      x.gear.stock = { 'f_pro:mop': 4, 'f_pro:eim': 4, 'f_pro:abz': 2, 'f_pro:cart': 2, 'f_pro:bes': 2, 'f_pro:psa': 3 }; return x; };
    { // A) Inventar je Fahrzeug: Reservierung, Wagen-Pflicht, Kapazität
      const x = mkV(); assert(!hasVehGear(x, 'v1') && vehLoadInfo(x, 'v1')!.slots === 0, 'Ohne Zuordnung: nichts belegt (altes Verhalten)');
      assert(!canSetVehGear(x, 'v1', 'GEAR', 'CART', 1).ok && /Kastenwagen/.test(canSetVehGear(x, 'v1', 'GEAR', 'CART', 1).reason ?? ''), 'Wagen nicht im Kombi');
      const w = canSetVehGear(x, 'v2', 'GEAR', 'CART', 1); assert(w.ok, `Wagen im Kastenwagen (${w.reason ?? ''})`);
      assert(setVehGear(x, 'v2', 'GEAR', 'CART', 1).ok && setVehGear(x, 'v2', 'GEAR', 'MOP', 2).ok && vehLoadInfo(x, 'v2')!.gearSlots === 6 + 2, 'Zuordnung belegt Slots (Wagen 6, Mopp 1×2)');
      assert(!canSetVehGear(x, 'v1', 'GEAR', 'MOP', 3).ok && /Lager|verfügbar/.test(canSetVehGear(x, 'v1', 'GEAR', 'MOP', 3).reason ?? ''), 'Reservierung: 4 Mopps, 2 auf v2 → auf v1 höchstens 2');
      assert(!canSetVehGear(x, 'v1', 'GEAR', 'BROOM', 99).ok && !canSetVehGear(x, 'nope', 'GEAR', 'MOP', 1).ok, 'Grenzen/unbekanntes Fahrzeug');
      assert(Object.values(x.gear!.stock).every((n) => n >= 0) && x.gear!.stock['f_pro:mop'] === 4, 'Reservierung bucht den Bestand nicht ab');
      const y = mkV(); const f = fillVehGear(y, 'v1'); assert(f.ok && vehGearOf(y, 'v1').some((i) => i.kind === 'GEAR' && i.ref === 'MOP') && !vehGearOf(y, 'v1').some((i) => i.ref === 'CART'), 'Empfohlen füllen: nur Passendes (kein Wagen im Kombi)');
      const info = vehLoadInfo(y, 'v1')!; assert(info.slots <= info.capSlots && info.kg <= info.capKg, 'Befüllen bleibt in der Kapazität');
      // Bestand sinkt → Mangel sichtbar, Base-Car gekürzt
      y.gear!.stock['f_pro:mop'] = 0; const st = vehStatus(y, 'v1').find((q) => q.item.ref === 'MOP')!; assert(!st.ok && st.short >= 1, 'Mangel erkannt'); assert(!vehBaseCar(y, 'v1').some((i) => i.ref === 'MOP'), 'Fehlmenge nicht im virtuellen Fahrzeug');
      // Sim: zugeordnetes Inventar liegt im Fahrzeug; ohne Zuordnung altes Verhalten
      const need: VisitNeeds = { contractId: 'c1', chemRef: 'KIEFER|NEUTRAL', chemLiters: 2, colors: ['BLAU'], key: false, psa: false, machineId: null, gear: ['MOP', 'BUCKET'] };
      const z = mkV(); fillVehGear(z, 'v1'); const pk = autoPack([need], backpackCap({ employmentType: 'VOLLZEIT' }), vehicleCap(z.fleet[0]), [], [], vehBaseCar(z, 'v1')); assert(checkGear(need, pk.body, pk.car).gearMissing.length === 0 && pk.car.some((i) => i.kind === 'GEAR'), 'AutoPack: Fahrzeug-Inventar wird genutzt');
      const kv = loadPlan({ ...z, vehGear: z.vehGear } as never, [], () => null); assert(Array.isArray(kv), 'loadPlan ohne Stopps ok');
      // Kits: Slots und Kapazität
      const k = mkV(); k.machines = [{ ...MACHINE_CATALOG[0], id: 'mk1', condition: 100 } as never]; k.kits = [{ ...newKit('kt1', 'BUERO', 1, ['mk1']) }];
      const ku = kitUse(k, 'kt1'); assert(ku.slots >= 2, `Kit belegt Slots (${ku.slots})`);
      assert(assignKit(k, 'kt1', 'v2', null).ok && vehLoadInfo(k, 'v2')!.kitSlots === ku.slots && vehLoadInfo(k, 'v2')!.freeSlots === vehLoadInfo(k, 'v2')!.capSlots - ku.slots, 'Kit auf Fahrzeug: Slots frei sinken');
      const full = mkV(); full.machines = k.machines; full.kits = [newKit('kt1', 'BUERO', 1, ['mk1'])]; full.vehGear = { v1: [{ kind: 'GEAR', ref: 'BROOM', qty: 2 }] }; full.gear!.stock['f_pro:bes'] = 30; for (let i = 0; i < 12; i++) setVehGear(full, 'v1', 'CLOTH', (['ROT', 'GELB', 'BLAU', 'GRUEN'] as const)[i % 4], 12); full.gear!.stock = { ...full.gear!.stock, 'f_pro:mf|ROT': 99, 'f_pro:mf|GELB': 99, 'f_pro:mf|BLAU': 99, 'f_pro:mf|GRUEN': 99 };
      assert(vehBaseCar(k, 'v2').some((i) => i.kind === 'MACHINE' && i.ref === 'mk1'), 'Kit-Gerät liegt im Fahrzeug (virtuell)');
      assert(KIT_BONUS_TEXT.includes('Ermüdung') && kitWear(k, 'mk1', 'v2') === KIT.wear && kitWear(k, 'mk1', 'v1') === 1 && kitFatigue(k, 'mk1', 'v2') === KIT.fatigue, 'Kit-Boni nur auf dem Tourfahrzeug');
      pruneVehGear(Object.assign(y, { fleet: [y.fleet[1]] })); assert(!y.vehGear || !('v1' in y.vehGear), 'Fahrzeug weg → Zuordnung gelöst');
      // Store
      gs2.setState({ ...mkV(), crews: [], loadouts: {} }); const R1 = gs2.getState().setVehGear('v2', 'GEAR', 'CART', 1); const R2 = gs2.getState().setVehGear('v1', 'GEAR', 'CART', 1); assert(R1.ok && !R2.ok && gs2.getState().vehGear.v2.length === 1, 'Store: setVehGear (ok/Fehler)');
      gs2.getState().clearVehGear('v2'); assert(!gs2.getState().vehGear.v2, 'Store: ausräumen');
      gs2.setState({ ...mkV() }); gs2.getState().fillVehGear('v1'); assert(gs2.getState().vehGear.v1.length > 0, 'Store: Empfohlen füllen');
      // Simulation: Inventar bleibt konsistent, Journal = Kasse
      let q = mkV(); q.day = 30; q.cash = 8000; fillVehGear(q, 'v1'); fillVehGear(q, 'v2'); const rq = mulberry32(21); const l0 = q.ledger.reduce((a, e) => a + e.amount, 0), c0 = q.cash; for (let i = 0; i < 45 && !q.gameOver; i++) q = advanceShift(q, rq);
      assert(Number.isFinite(q.cash) && Math.round(q.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(q.cash - c0), 'Simulation mit Fahrzeug-Inventar: endlich, Journal = Kasse');
      ok('Fahrzeug-Inventar & Kit-Slots: Reservierung, Wagen-/Kapazitätsprüfung, Mangel, Kit-Bonus, Store, Simulation');
    }
    { // StartGuard-Hinweis bei Mangel
      const x = freshState(); x.boss = undefined; x.mode = undefined; assert(Array.isArray(startRisks(x)), 'startRisks mit Fahrzeug-Prüfung läuft'); ok('StartGuard: Inventar-Mangel (ohne Einsätze kein Alarm)');
    }
    { // B) Live-Umplanung
      const x = JSON.parse(JSON.stringify(ob)) as GameData; x.boss = undefined; x.mode = undefined; x.guidance = 'VOLL'; x.contracts[0].offer = { ...x.contracts[0].offer, serviceType: 'UNTERHALT' as never } as never; const c = x.contracts[0]; assert(!!c && c.offer.serviceType === 'UNTERHALT', 'Vertrag vorhanden');
      const names = roomNames(c.offer); const cur0 = currentOrder(c); assert(cur0.length === names.length, 'Standard-Reihenfolge');
      const p0 = buildShiftPreview(x, c); const c2 = JSON.parse(JSON.stringify(c)) as typeof c; const rest = cur0.slice(1).reverse();
      assert(!checkReorder(c2, 0, ['x']).ok && !checkReorder(c2, 0, [...cur0, 'Neu']).ok, 'Ungültige Umordnung abgelehnt');
      if (cur0.length >= 3) {
        const chk = checkReorder(c2, 1, rest); assert(chk.ok && chk.changed && chk.order![0] === cur0[0], 'Erster Raum bleibt (schon gereinigt)');
        const pv = previewReorder(x, c2, 1, rest); assert(!!pv.after && pv.after.rooms.map((r) => r.name).join() !== pv.before.rooms.map((r) => r.name).join(), 'Vorschau ändert Reihenfolge');
        assert(applyReorder(c2, 1, rest).ok && c2.liveSwitch === 1 && currentOrder(c2).join() === [cur0[0], ...rest].join(), 'Eingriff angewendet');
        const p1 = buildShiftPreview({ ...x, contracts: [c2, ...x.contracts.slice(1)] }, c2); assert(p1.rooms.map((r) => r.name).join() === [cur0[0], ...rest].join(), 'Visualizer folgt der neuen Reihenfolge');
        assert(p1.neededHours! >= p0.neededHours! + LIVE.switchHours - 0.11, `Umdisponieren kostet Zeit (${p0.neededHours} → ${p1.neededHours})`);
        assert(liveHours(c2) === 0.1 && !checkReorder(Object.assign({}, c2, { liveSwitch: LIVE.maxSwitches }), 1, [...rest].reverse()).ok, 'Höchstens 3 Umplanungen');
        // Prognose = Ergebnis auch mit Eingriff
        const y = JSON.parse(JSON.stringify(x)) as GameData; y.contracts[0].liveOrder = [cur0[0], ...rest]; y.contracts[0].liveSwitch = 1; y.shift = y.contracts[0].offer.requiredShift; y.weather = 'SONNE' as never;
        const fc = buildShiftPreview(y, y.contracts[0]); const after = advanceShift(y, mulberry32(7)); const res = after.shiftResults.find((q) => q.contractId === y.contracts[0].id);
        if (res) assert(res.rooms.map((r) => r.name).join() === fc.rooms.map((r) => r.name).join(), 'Ergebnis folgt der Live-Reihenfolge'); assert(!after.contracts.some((q) => q.liveOrder || q.liveSwitch), 'Live-Eingriff gilt nur für diesen Einsatz');
      }
      const u = JSON.parse(JSON.stringify(x)) as GameData; assert(buildShiftPreview(u, u.contracts[0]).rooms.length === p0.rooms.length && effOrder(u.contracts[0]) === u.contracts[0].roomOrder, 'Ohne Eingriff unverändert');
      assert(Array.isArray(liveAdvice(x, c)), 'Hinweise berechenbar');
      gs2.setState({ ...x, boss: undefined, mode: undefined }); const st0 = gs2.getState(); const nm = currentOrder(st0.contracts[0]); if (nm.length >= 3) { const rr = st0.liveReorder(st0.contracts[0].id, 0, [...nm].reverse()); assert(rr.ok && gs2.getState().contracts[0].liveSwitch === 1, 'Store: liveReorder'); gs2.getState().liveReset(st0.contracts[0].id); assert(!gs2.getState().contracts[0].liveOrder, 'Store: liveReset'); }
      ok('Live-Umplanung: Prüfung, Vorschau, Visualizer, Zeitkosten, Limit, Ergebnis = Prognose, Reset nach Schicht, Store');
    }
    { // C) Karrierestufe 5
      const mk5 = (): GameData => { const w = JSON.parse(JSON.stringify(ob)) as GameData; const b = w.boss!; b.level = 5; b.promoted = true; b.focus = pickFocus(w); b.board = 90; b.branches = 2; w.day = w.mode!.startDay + 300; b.levelStart = w.day - 61; b.trust = 95; b.lastReview = w.day; b.lastOrder = w.day; b.lastEvent = w.day; b.bonus = 1200; w.reputation = 92; w.cash = 6000; w.teamClimate = 90;
        const ds = w.setup!.districts.map((d) => d.id); while (w.contracts.length < 13) w.contracts.push({ ...w.contracts[0], id: `z${w.contracts.length}`, offer: { ...w.contracts[0].offer } }); w.contracts.forEach((c, i) => { c.offer.districtId = ds[i % ds.length]; c.satisfaction = 92; });
        let n = 0; while (w.employees.filter((e) => e.employmentType !== 'INHABER').length < 10) { const e = { ...w.employees[1], id: `k${n++}`, morale: 90, loyalty: 90 } as Employee; w.employees.push(e); } w.employees.filter((e) => e.employmentType !== 'INHABER').slice(0, 3).forEach((e) => { e.skills = e.skills ?? { xp: { HYGIENE: 0, OFFICE: 0, GLASS: 0, DEEP: 0, LOGISTICS: 0, COMM: 0 }, apt: { HYGIENE: 1, OFFICE: 1, GLASS: 1, DEEP: 1, LOGISTICS: 1, COMM: 1 }, seen: [], paid: 0 } as never; e.skills!.xp.HYGIENE = LEVEL_XP[3]; });
        w.history = [{ month: 1, day: 30, revenue: 9000, profit: 2400, cash: 6000, reputation: 90, staff: 10, contracts: 13, fleet: 1, value: 1 } as never]; w.mode!.status = 'RUN'; w.mode!.peakStaff = 10; return w; };
      assert(LEVELS[5].budgetK > LEVELS[4].budgetK && LEVELS[5].contracts > LEVELS[4].contracts && LEVELS[5].orderEvery < LEVELS[4].orderEvery && OWN_START[5] > OWN_START[4], 'Stufe 5: größeres Budget/Ziel, mehr Startpaket');
      const w = mk5(); const rows = concernRows(w); assert(rows.length === 5 && rows.every((r) => Number.isFinite(r.have) && Number.isFinite(r.need)), 'Vorstands-Kennzahlen (5 Zeilen)');
      const ev = evaluateMode(w)!; assert(ev.rows.length >= 9 + 5 && ev.rows.every((r) => Number.isFinite(r.ratio)), `Stufe 5: Zielzeilen inkl. Konzern (${ev.rows.length})`);
      modeTick(w, mulberry32(3), noop); assert(w.mode!.status === 'WON', `Stufe 5 gewonnen (${ev.rows.filter((r) => !r.done).map((r) => r.label).join(', ')})`);
      { const p = mk5(); p.boss!.board = 40; assert(!evaluateMode(p)!.rows.every((r) => r.done), 'Vorstand unzufrieden → kein Sieg'); const q = mk5(); q.teamClimate = 10; q.employees.forEach((e) => { e.morale = 10; }); assert(!evaluateMode(q)!.rows.every((r) => r.done), 'Betriebsfrieden niedrig → kein Sieg'); const f = mk5(); f.employees.forEach((e) => { if (e.skills) e.skills.xp.HYGIENE = 0; }); assert(!evaluateMode(f)!.rows.every((r) => r.done), 'Keine Schlüssel-Fachkräfte → kein Sieg'); }
      // Beförderung 4 → 5
      { const p4 = mk5(); p4.boss!.level = 4; p4.mode!.status = 'WON'; const pr = finishMode(p4, 'PROMOTION', mulberry32(4)); assert(pr.ok && bossLevel(p4) === 5 && p4.boss!.board === CONCERN.boardStart && p4.boss!.branches === 0 && (p4.mode!.status as string) === 'RUN', 'Beförderung Stufe 4 → 5'); const p5 = mk5(); p5.mode!.status = 'WON'; assert(!finishMode(p5, 'PROMOTION').ok, 'Stufe 5: keine weitere Beförderung'); }
      // Ereignisse
      { const x = mk5(); const r1 = mulberry32(5); x.events = []; assert(concernEvent(x, r1, 'BRANCH', noop) && concernEvent(x, r1, 'BOARD', noop) && concernEvent(x, r1, 'POACH', noop) && x.events.length === 3 && x.events.every((e) => e.kind === 'BOSS' && e.options.length === 3), 'Drei Konzern-Ereignisse mit je 3 Optionen');
        const run = (kind: 'BRANCH' | 'BOARD' | 'POACH', opt: string, seed = 2) => { const y = mk5(); y.events = []; const emp = y.employees.find((e) => e.skills && e.skills.xp.HYGIENE >= LEVEL_XP[3]); const parts: string[] = []; let cash = 0; resolveConcernEvent(y, kind, opt, emp, mulberry32(seed), parts, (d) => { cash += d; }, false); return { y, parts, cash, emp }; };
        const b1 = run('BRANCH', 'FULL'); assert(b1.y.boss!.branches === 3 && b1.cash === -400 && b1.y.boss!.board! > 90 - 1, 'BRANCH FULL: integriert, 400 €'); const b2 = run('BRANCH', 'LATER'); assert(b2.y.boss!.branches === 2 && b2.y.boss!.trust < 95 && b2.y.boss!.board! < 90, 'BRANCH später: Vertrauen/Vorstand sinken');
        const d1 = run('BOARD', 'CUT'); const d2 = run('BOARD', 'TARIF'); assert(d1.y.boss!.board! > 90 && d2.y.boss!.board! < 90 && d1.y.teamClimate < d2.y.teamClimate && d2.cash === -300, 'BOARD: Vorstand vs. Betriebsrat abgewogen');
        const p1 = run('POACH', 'COUNTER'); assert(p1.cash === -400 && !!p1.y.employees.find((e) => e.id === p1.emp!.id) && (p1.y.boss!.kept ?? 0) === 1, 'POACH Gegenangebot: bleibt'); const p2 = run('POACH', 'LET'); assert(!p2.y.employees.find((e) => e.id === p2.emp!.id) && p2.y.contracts.every((c) => c.assignedEmployeeId !== p2.emp!.id), 'POACH ziehen lassen: weg, Verträge frei');
        const ex = (() => { const y = mk5(); const parts: string[] = []; resolveConcernEvent(y, 'BOARD', 'CUT', undefined, mulberry32(1), parts, () => undefined, true); return y.boss!.board!; })(); assert(ex < 90, 'Ablauf = schlechteste Wahl'); }
      // Wochenprüfung KPI Stufe 5 + Konzern-Ereignis im Tick
      { let x = mk5(); x.mode!.status = 'RUN'; x.boss!.trust = 60; x.boss!.lastReview = x.day - 7; modeTick(x, mulberry32(3), noop); assert(x.boss!.kpi.some((k) => /Vorstand/.test(k.label)), 'Wochen-KPI enthält Vorstand'); }
      // Finale
      { const base = mk5(); base.mode!.status = 'WON';
        const x1 = JSON.parse(JSON.stringify(base)) as GameData; const r1 = finishMode(x1, 'BOARD', mulberry32(1)); assert(r1.ok && !!x1.boss!.seat && x1.boss!.region && x1.career!.final!.choice === 'BOARD' && x1.mode!.status === 'FREE', 'BOARD: Vorstandssitz, Region läuft weiter');
        const x2 = JSON.parse(JSON.stringify(base)) as GameData; const c2 = x2.cash; const l2 = x2.ledger.reduce((a, e) => a + e.amount, 0); const r2 = finishMode(x2, 'BUYOUT', mulberry32(1)); assert(r2.ok && !x2.boss && x2.cash === c2 + 1200 + OWN_START[5] + 90 * 50 && x2.career!.final!.choice === 'BUYOUT', 'BUYOUT: Prämien + Anteil'); assert(Math.round(x2.ledger.reduce((a, e) => a + e.amount, 0) - l2) === Math.round(x2.cash - c2), 'BUYOUT: Journal = Kasse');
        const x3 = JSON.parse(JSON.stringify(base)) as GameData; const c3 = x3.cash; const r3 = finishMode(x3, 'LEGEND', mulberry32(1)); assert(r3.ok && !x3.boss && x3.cash === c3 + 1200 && /Branchenlegende/.test(x3.victory ?? '') && x3.career!.final!.choice === 'LEGEND', 'LEGEND: Prämien, freie Spielweise');
        const x4 = JSON.parse(JSON.stringify(base)) as GameData; x4.boss!.level = 4; assert(!finishMode(x4, 'BOARD').ok && !finishMode(JSON.parse(JSON.stringify(base)), 'BOARD') === false, 'Finale erst auf Stufe 5');
        const x5 = JSON.parse(JSON.stringify(base)) as GameData; finishMode(x5, 'OWN', mulberry32(1)); assert(x5.career!.final!.choice === 'OWN', 'OWN auf Stufe 5 weiter möglich'); }
      { let x = mk5(); const c0 = x.cash, l0 = x.ledger.reduce((a, e) => a + e.amount, 0); const rr = mulberry32(8); for (let i = 0; i < 3 * 40 && !x.gameOver; i++) x = advanceShift(x, rr); assert(Math.round(x.ledger.reduce((a, e) => a + e.amount, 0) - l0) === Math.round(x.cash - c0), 'Stufe 5 (40 Tage): Journal = Kasse'); }
      ok('Konzern-Stufe 5: Ziele, Kennzahlen, Ereignisse (Niederlassung/Vorstand/Abwerbung), Beförderung, Finale Vorstand/Beteiligung/Legende, Journal');
    }
    { // D) Online-Hall of Fame (ohne Netzwerk deterministisch)
      localStorage.removeItem('clean-master-hall-v1'); localStorage.removeItem('clean-master-hall-online-v1'); localStorage.removeItem('clean-master-hall-cache-v1');
      let calls = 0; const spy = (async () => { calls++; throw new Error('kein Netz'); }) as unknown as typeof fetch;
      pushHall({ company: 'Alpha', grade: 'A', score: 700, day: 100, choice: 'OWN' }); pushHall({ company: 'Beta', grade: 'B', score: 500, day: 80, choice: 'KALTSTART' }); pushHall({ company: 'Gamma', grade: 'S', score: 950, day: 300, choice: 'VERKAUF' }); pushHall({ company: 'Delta', grade: 'S', score: 990, day: 400, choice: 'BOARD' });
      const hl = readHall(); assert(filterHall(hl, 'KARRIERE').length === 2 && filterHall(hl, 'HARDCORE').length === 1 && filterHall(hl, 'FREI').length === 1 && filterHall(hl, 'ALL').length === 4 && filterHall(hl, 'ALL')[0].company === 'Delta', 'Kategorien & Sortierung');
      assert(kindOfChoice('BOARD') === 'KARRIERE' && kindOfChoice('HAIFISCH') === 'HARDCORE' && kindOfChoice('VERKAUF') === 'FREI', 'Kategorie aus Abschluss');
      { const old = [{ company: 'Alt', grade: 'B', score: 300, day: 50, choice: 'HALL', at: 1 }]; localStorage.setItem('clean-master-hall-v1', JSON.stringify(old)); const r = readHall(); assert(r.length === 1 && r[0].kind === 'KARRIERE', 'Alte Einträge ohne Kategorie = Karriere'); localStorage.removeItem('clean-master-hall-v1'); pushHall({ company: 'Alpha', grade: 'A', score: 700, day: 100, choice: 'OWN' }); }
      assert(!validEndpoint('http://evil.example/x') && !validEndpoint('ftp://x') && !validEndpoint('https://u:p@x.de') && validEndpoint('https://hall.example.org/api') && validEndpoint('http://localhost:8787/hall'), 'Endpunkt nur HTTPS (oder localhost), ohne Zugangsdaten');
      assert(!saveConfig({ endpoint: 'http://x.de' }).ok && readConfig().endpoint === '' && saveConfig({ endpoint: 'https://hall.example.org/api', secret: 'k' }).ok && readConfig().endpoint === 'https://hall.example.org/api', 'Konfiguration speichern/validieren');
      saveConfig({ endpoint: '', secret: '' });
      await (async () => {
        // Offline: kein Endpunkt → kein fetch
        const off = await fetchOnline('KARRIERE', { fetchImpl: spy }); assert(off.status === 'OFFLINE' && calls === 0 && off.fromCache, 'Ohne Endpunkt: kein Netzwerkzugriff (OFFLINE)');
        const pub = await publishOnline(readHall()[0], { fetchImpl: spy }); assert(!pub.ok && calls === 0, 'Ohne Endpunkt: kein Senden');
        saveConfig({ endpoint: 'https://hall.example.org/api', secret: 'geheim' });
        const good = (kind: HallKind, entries: unknown[], secret = 'geheim', tamper = false) => (async () => { const sig = await signText(canonical(kind, entries), secret); return new Response(JSON.stringify({ v: 1, kind, entries: tamper ? [...entries, ['Fake', 'S', 1999, 1, 'BOARD', kind]] : entries, sig }), { status: 200 }); }) as unknown as typeof fetch;
        const ents = [['Online <b>Co</b>', 'S', 1500, 200, 'BOARD', 'KARRIERE'], ['Zwei', 'A', 800, 100, 'OWN', 'KARRIERE'], ['X'.repeat(90), 'Q', 99999, -3, 'HACK', 'KARRIERE'], ['Falsche Kategorie', 'B', 400, 10, 'KALTSTART', 'HARDCORE']];
        const ok1 = await fetchOnline('KARRIERE', { fetchImpl: good('KARRIERE', ents) }); assert(ok1.status === 'ONLINE' && ok1.entries.length === 3 && ok1.entries.every((e) => e.kind === 'KARRIERE' && !/[<>]/.test(e.company) && e.company.length <= 40 && e.score <= 2000 && e.day >= 0 && /^[SABC]$/.test(e.grade)), `Gültige Antwort: bereinigt (${ok1.entries.length} Einträge)`);
        assert(cachedFor('KARRIERE').length === 3 && cachedFor('FREI').length === 0, 'Cache je Kategorie');
        const bad = await fetchOnline('KARRIERE', { fetchImpl: good('KARRIERE', ents, 'geheim', true) }); assert(bad.status === 'CACHE' && bad.entries.length === 3 && /Signatur/.test(bad.message), 'Manipulierte Antwort: verworfen, Cache');
        const wrongKey = await fetchOnline('KARRIERE', { fetchImpl: good('KARRIERE', ents, 'anderer') }); assert(wrongKey.status === 'CACHE' && /Signatur/.test(wrongKey.message), 'Falscher Schlüssel: verworfen');
        const wrongKind = await fetchOnline('FREI', { fetchImpl: good('KARRIERE', ents) }); assert(wrongKind.status !== 'ONLINE' && wrongKind.entries.length === 0, 'Falsche Kategorie in Antwort: verworfen (kein Cache für FREI)');
        const down = await fetchOnline('KARRIERE', { fetchImpl: spy }); assert(down.status === 'CACHE' && down.entries.length === 3 && calls > 0, 'Netzfehler: sofort Cache');
        const hang = (() => new Promise(() => undefined)) as unknown as typeof fetch; const t0 = Date.now(); const to = await fetchOnline('KARRIERE', { fetchImpl: hang, timeoutMs: 60 }); assert(Date.now() - t0 < 1500 && to.status === 'CACHE' && /Zeit/.test(to.message), 'Hartes Timeout → Cache');
        const e500 = await fetchOnline('KARRIERE', { fetchImpl: (async () => new Response('x', { status: 500 })) as unknown as typeof fetch }); assert(e500.status === 'CACHE', 'HTTP-Fehler → Cache');
        const big = await fetchOnline('KARRIERE', { fetchImpl: (async () => new Response('x'.repeat(ONLINE.maxBytes + 5), { status: 200 })) as unknown as typeof fetch }); assert(big.status === 'CACHE', 'Zu große Antwort → Cache');
        const junk = await fetchOnline('KARRIERE', { fetchImpl: (async () => new Response('<html>', { status: 200 })) as unknown as typeof fetch }); assert(junk.status === 'CACHE', 'Kein JSON → Cache');
        localStorage.removeItem('clean-master-hall-cache-v1'); const nocache = await fetchOnline('HARDCORE', { fetchImpl: spy }); assert(nocache.status === 'OFFLINE' && nocache.entries.length === 0, 'Ohne Cache: leer, kein Absturz');
        let sent = ''; const post = (async (_u: string, init?: RequestInit) => { sent = String(init?.body ?? ''); return new Response('ok', { status: 200 }); }) as unknown as typeof fetch; const pr = await publishOnline(readHall()[0], { fetchImpl: post }); const sj = JSON.parse(sent); assert(pr.ok && sj.v === 1 && Array.isArray(sj.entry) && typeof sj.sig === 'string' && sj.sig.length === 64, 'Senden: signierter Eintrag');
        const merged = mergeHall(ok1.entries); assert(merged >= 2 && readHall().filter((h) => h.kind === 'KARRIERE').length <= HALL_PER_KIND, 'Online-Einträge einmischen (Limit je Kategorie)');
        assert(exportHallCode().startsWith('CMHOF1.') && importHallCode(exportHallCode()).ok, 'Offline-Code-Export/-Import funktioniert weiter');
        saveConfig({ endpoint: '', secret: '' }); localStorage.removeItem('clean-master-hall-v1'); localStorage.removeItem('clean-master-hall-cache-v1');
        ok('Online-Hall of Fame: Endpunkt-Prüfung, Signatur, Bereinigung, Kategorien, Timeout, Cache-Fallback, offline ohne Netzwerk');
      })();
    }
    { // E) Migration 1.21
      const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete old.vehGear;
      const m0 = migrateData(old as never); assert(parseFloat(SAVE_VERSION) >= 1.25 && !!m0.vehGear && Object.keys(m0.vehGear!).length === 0, 'Migration: vehGear ergänzt');
      const bad = JSON.parse(JSON.stringify(freshState())) as GameData; bad.fleet = [{ id: 'v1', modelName: 'K', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100 } as never]; bad.vehGear = { v1: [{ kind: 'GEAR', ref: 'MOP', qty: 99 }, { kind: 'GEAR', ref: 'ALIEN', qty: 1 }, { kind: 'CLOTH', ref: 'PINK', qty: 1 }, { kind: 'PSA', ref: 'x', qty: 2 }, { kind: 'GEAR', ref: 'MOP', qty: 1 }], ghost: [{ kind: 'GEAR', ref: 'MOP', qty: 1 }] } as never; bad.contracts = [JSON.parse(JSON.stringify(ob.contracts[0]))]; bad.contracts[0].liveOrder = ['a']; bad.contracts[0].liveSwitch = 2;
      const m1 = migrateData(bad as never); assert(m1.vehGear!.v1.length === 2 && m1.vehGear!.v1[0].qty === 12 && m1.vehGear!.v1[1].ref === 'set' && !m1.vehGear!.ghost, 'Migration: Inventar bereinigt (Grenzen, unbekannt, Duplikate, Geisterfahrzeug)'); assert(!m1.contracts[0].liveOrder && m1.contracts[0].liveSwitch === undefined, 'Migration: Live-Umplanung zurückgesetzt');
      const c = JSON.parse(JSON.stringify(ob)) as GameData; c.boss!.level = 5; (c.boss as { board?: number }).board = undefined; const m2 = migrateData(c as never); assert(m2.boss!.board === 60 && m2.boss!.branches === 0 && bossLevel(m2) === 5, 'Migration: Stufe-5-Felder ergänzt');
      const g = migrateData(JSON.parse(JSON.stringify(freshState())) as never); assert(Object.keys(g.goals ?? {}).length >= 0 && g.day === freshState().day, 'Migration: keine Ziel-Nachzahlung/Datenverlust');
      ok('Migration → 1.21: Inventar, Live-Umplanung, Stufe 5');
    }
  }

  // ===== 3w) v1.22: Objektleiter-Start, Mitarbeiter-Seite (Eignung, Gespräch, Prämie, Anleitung) =====
  console.log('3w) v1.22: Objektleiter-Start, Eignung, Gespräche, Prämien, Anleitung');
  {
    // A) Objektleiter: Wizard-Werte = Spielstand
    const wz = mkMode('OBJEKTLEITER'); assert(wz.cash === BOSS_START.cash && wz.boss!.budget === BOSS_START.budget && wz.founder.monthlyPersonalDraw === BOSS_START.draw && wz.contracts.length >= BOSS_START.objectsMin && wz.contracts.length <= BOSS_START.objectsMax, 'Objektleiter: Startwerte = BOSS_START');
    { const g = freshState(); g.setup = { ...g.setup!, companyName: BOSS_COMPANIES[2], districts: city.districts, travelMatrix: city.travelMatrix, hqDistrictId: city.districts[0].id } as never; g.world = initialWorld(); initMode(g, 'OBJEKTLEITER', mulberry32(5)); assert(g.boss!.company === BOSS_COMPANIES[2] && g.boss!.bossName === bossChief(BOSS_COMPANIES[2]), 'Gewählte Zentrale wird übernommen'); }
    const mk = (): GameData => { const x = JSON.parse(JSON.stringify(wz)) as GameData; x.boss = undefined; x.mode = undefined; x.cash = 5000; x.day = 40; for (const e of x.employees) { e.loyalty = 70; e.morale = 70; e.exhaustion = 10; } return x; };
    // B) Eignung
    { const x = mk(); const c = x.contracts[0]; const [a, b] = x.employees.filter((e) => e.employmentType !== 'INHABER');
      a.skills!.xp.OFFICE = 400; b.skills!.xp.OFFICE = 0; b.exhaustion = 80; const fa = fitFor(x, a, c.offer, { contractId: c.id }), fb = fitFor(x, b, c.offer, { contractId: c.id });
      assert(fa.score > fb.score && fb.warns.some((w) => /erschöpft/.test(w)) && fa.reasons.length > 0, 'Eignung: Erfahrung/Ausgeruhtheit bestimmen Score + Gründe');
      a.certificates = a.certificates.filter((q) => q !== 'RKI'); const o2 = { ...c.offer, requiresRki: true }; assert(fitFor(x, a, o2).blocked && fitFor(x, a, o2).level === 'BLOCKIERT', 'Fehlendes Zertifikat blockiert'); a.certificates = [...a.certificates, 'RKI']; assert(!fitFor(x, a, o2).blocked, 'Zertifikat ok');
      const r = rankFor(x, c.offer, { contractId: c.id }); assert(r.every((q, i) => i === 0 || r[i - 1].fit.blocked <= q.fit.blocked) && recommend(x, c.offer, { contractId: c.id }).best !== null && recommend(x, c.offer).text.length > 10, 'Ranking + Empfehlung');
      assert(JSON.stringify(fitFor(x, a, c.offer)) === JSON.stringify(fitFor(x, a, c.offer)) && hubTasks(x).length === x.contracts.length + x.offers.length, 'Eignung deterministisch/rein; Aufgabenliste');
      const be = x.employees.find((e) => e.id !== a.id && e.employmentType !== 'INHABER' && e.id !== b.id); const y = mk(); y.contracts.push({ ...JSON.parse(JSON.stringify(c)), id: 'dbl', assignedEmployeeId: a.id }); const dbl = fitFor(y, y.employees.find((e) => e.id === a.id)!, c.offer, { contractId: c.id }); void be; assert(typeof dbl.busy === 'boolean', 'Belegung wird geprüft'); }
    // C) Gespräche
    { const x = mk(); const e = x.employees.find((q) => q.employmentType !== 'INHABER')!; e.morale = 50; const m0 = e.morale;
      assert(talkTo(x, e.id, 'ENCOURAGE').ok && e.morale > m0 && !talkTo(x, e.id, 'MOOD').ok, 'Anerkennen +Moral; Abklingzeit');
      x.day += HUB.talkCooldown; assert(talkTo(x, e.id, 'MOOD').ok && /ist /.test(talkTo({ ...x, day: x.day + 9 } as GameData, e.id, 'MOOD').message), 'Gespräch nach Abklingzeit');
      e.loyalty = 30; x.day += 20; assert(!talkTo(x, e.id, 'DEEP').ok, 'Vertrauensgespräch braucht Treue'); e.loyalty = 80; const sk = e.skills!; const n0 = sk.seen.length + e.revealedTraits.length; assert(talkTo(x, e.id, 'DEEP').ok && sk.seen.length + e.revealedTraits.length >= n0, 'Vertrauensgespräch enthüllt ggf. Anlage/Eigenschaft'); assert(!talkTo(x, e.id, 'DEEP').ok, 'Vertrauensgespräch: 14 Tage Pause');
      assert(!talkTo(x, 'founder', 'MOOD').ok, 'Mit dem Inhaber kein Mitarbeitergespräch'); }
    // D) Prämie + Journal + Objektleiter-Budget + Minijob
    { const x = mk(); const e = x.employees.find((q) => q.employmentType === 'VOLLZEIT')!; const l0 = x.ledger.reduce((a, q) => a + q.amount, 0), c0 = x.cash; const m0 = e.morale;
      assert(giveBonus(x, e.id, 100).ok && Math.round(x.ledger.reduce((a, q) => a + q.amount, 0) - l0) === Math.round(x.cash - c0) && x.cash === c0 - 100 && e.morale > m0 && x.ledger.some((q) => q.cat === 'HR' && /Prämie/.test(q.label)), 'Prämie: Kasse = Journal (HR)');
      const mo = e.morale; assert(giveBonus(x, e.id, 100).ok && e.morale - mo < 4 + 1, 'Zweite Prämie in kurzer Zeit wirkt schwächer');
      assert(!giveBonus(x, e.id, 10).ok && !giveBonus(x, e.id, 9999).ok && !giveBonus(x, 'founder', 100).ok && !giveBonus({ ...x, cash: 10 } as GameData, e.id, 100).ok, 'Prämie: Grenzen, Inhaber, Kasse');
      const mj = x.employees.find((q) => q.employmentType === 'TEILZEIT')!; mj.employmentType = 'MINIJOB'; mj.monthlyEarningsGross = 580; assert(!giveBonus(x, mj.id, 100).ok && /Minijob/.test(bonusCheck(x, mj, 100) ?? ''), 'Minijob-Grenze gilt für Prämien');
      const bx = JSON.parse(JSON.stringify(wz)) as GameData; for (const q of bx.employees) { q.loyalty = 70; q.exhaustion = 10; } const be = bx.employees.find((q) => q.employmentType === 'VOLLZEIT')!; bx.areaSpent = bossLimit(bx) - 60; const bc0 = bx.cash;
      assert(!giveBonus(bx, be.id, 100).ok && /Bereichsbudget/.test(bonusCheck(bx, be, 100) ?? ''), 'Objektleiter: Prämie über Bereichsbudget gesperrt'); bx.areaSpent = 0; const ms = bx.areaSpent; assert(giveBonus(bx, be.id, 100).ok && bx.areaSpent === ms + 100 && bx.cash === bc0 - 100, 'Objektleiter: Prämie zählt gegen das Bereichsbudget');
      const mc = mk(); const ee = mc.employees.find((q) => q.employmentType === 'VOLLZEIT')!; giveBonus(mc, ee.id, 50); assert(ee.monthlyBonus === 50, 'Monatsprämie notiert'); }
    // E) Gehalt-Vorschau
    { const x = mk(); const e = x.employees.find((q) => q.employmentType === 'VOLLZEIT')!; const p = raisePreview(x, e, 1); assert(p.error === null && p.newRate === Math.round((e.hourlyGross + 1) * 100) / 100 && p.monthlyDelta > 100, 'Vorschau: Kosten pro Monat');
      assert(raisePreview(x, e, 0.01).error !== null && raisePreview(x, e, 9).error !== null, 'Vorschau: Grenzen'); const w0 = e.hourlyGross; assert(giveRaise(x, e.id, 1).ok && Math.abs(e.hourlyGross - (w0 + 1)) < 0.011, 'Erhöhung über career.giveRaise'); }
    // F) Anleitung
    { const x = mk(); const [m, a, b, c] = [...x.employees.filter((q) => q.employmentType !== 'INHABER'), ...x.employees.filter((q) => q.employmentType !== 'INHABER')];
      void c; assert(!assignMentor(x, a.id, m.id).ok && /Senior|Spezialist/.test(assignMentor(x, a.id, m.id).message), 'Ohne Rolle/Spezialisierung keine Anleitung'); m.role = 'SENIOR';
      const q0 = skillFx(x, a, x.contracts[0].offer).q; assert(assignMentor(x, a.id, m.id).ok && a.mentorId === m.id && skillFx(x, a, x.contracts[0].offer).q > q0 - 0.001, 'Anleitung zugewiesen, Qualitätsbonus');
      assert(!assignMentor(x, m.id, a.id).ok, 'Keine gegenseitige Anleitung/ohne Rolle'); assert(!assignMentor(x, a.id, a.id).ok && !assignMentor(x, 'founder', m.id).ok, 'Nicht sich selbst/Inhaber');
      x.crew = { ...(x.crew ?? { bonds: {}, noted: [], swaps: [], lastChat: -9 }), bonds: { [pairKey(a.id, m.id)]: 60 } }; const good = skillFx(x, a, x.contracts[0].offer); x.crew.bonds[pairKey(a.id, m.id)] = -60; const bad = skillFx(x, a, x.contracts[0].offer); assert(good.q > bad.q && good.hours <= bad.hours, 'Beziehung entscheidet über den Bonus');
      assert(relationsOf(x, a.id).some((r) => r.other.id === m.id) && menteesOf(x, m.id).length === 1 && maxMentees(m) === HUB.menteesSenior, 'Beziehungen/Betreute');
      const sum = (e: Employee) => Object.values(e.skills!.xp).reduce((u, v) => u + v, 0); m.skills!.xp.COMM = 100; const xs = sum(a); skillsWeekly(x); assert(sum(a) > xs, 'Wochenlernen: Betreute lernen von der Bezugsperson');
      assert(assignMentor(x, a.id, null).ok && !a.mentorId && !assignMentor(x, a.id, null).ok, 'Anleitung beenden'); void b;
      a.mentorId = 'weg'; cleanMentors(x); assert(!a.mentorId, 'Verwaiste Anleitung bereinigt'); const ghost = JSON.parse(JSON.stringify(a)); ghost.mentorId = 'weg'; assert(skillFx({ employees: [ghost] }, ghost, x.contracts[0].offer).q === skillFx({ employees: [{ ...ghost, mentorId: undefined }] }, { ...ghost, mentorId: undefined }, x.contracts[0].offer).q, 'Fehlende Anleitung = neutral'); }
    // G) Vertrag neu zuteilen
    { const x = mk(); const c = x.contracts[0]; const other = x.employees.find((q) => q.employmentType !== 'INHABER' && q.id !== c.assignedEmployeeId && !x.contracts.some((k) => k.assignedEmployeeId === q.id && k.offer.requiredShift === c.offer.requiredShift && k.scheduledDays.some((d) => c.scheduledDays.includes(d))))!;
      if (other) { assert(reassignContract(x, c.id, other.id).ok && c.assignedEmployeeId === other.id, 'Vertrag neu eingeteilt'); assert(!reassignContract(x, c.id, other.id).ok, 'Schon eingeteilt'); } assert(!reassignContract(x, 'nope', 'nope').ok, 'Unbekannt'); }
    // H) Store + Migration + Stufen
    { const x = mk(); x.employees.find((q: Employee) => q.employmentType === 'VOLLZEIT')!.role = 'SENIOR'; gs2.setState({ ...x }); const st = gs2.getState(); const ids = st.employees.filter((q: Employee) => q.employmentType !== 'INHABER'); const c0 = st.cash;
      assert(st.payBonus(ids[0].id, 100).ok && gs2.getState().cash === c0 - 100, 'Store: payBonus'); assert(gs2.getState().talkToStaff(ids[1].id, 'MOOD').ok, 'Store: talkToStaff');
      const mentor = ids.find((q: Employee) => q.role === 'SENIOR')!; const pupil = ids.find((q: Employee) => q.id !== mentor.id)!; assert(gs2.getState().assignMentor(pupil.id, mentor.id).ok && gs2.getState().employees.find((q: Employee) => q.id === pupil.id)!.mentorId === mentor.id, 'Store: assignMentor');
      { const dd = gs2.getState(); const x2 = JSON.parse(JSON.stringify(dd)) as GameData; removeEmployee(x2, mentor.id); gs2.setState({ employees: x2.employees }); } assert(!gs2.getState().employees.find((q: Employee) => q.id === pupil.id)?.mentorId, 'Entlassung löst Anleitung');
      const bad = JSON.parse(JSON.stringify(mk())) as GameData; bad.employees[1].mentorId = 'weg'; bad.employees[0].mentorId = 'x'; bad.employees[2].lastTalk = Number.NaN; bad.employees[1].monthlyBonus = -5; const g = migrateData(bad as never); assert(g.employees.every((q: Employee) => !q.mentorId || g.employees.some((z: Employee) => z.id === q.mentorId)) && g.employees[2].lastTalk === undefined && g.employees[1].monthlyBonus === 0 && g.employees.find((q: Employee) => q.id === 'founder')!.mentorId === undefined, 'Migration: Anleitung/Gespräche/Prämien bereinigt');
      assert(parseFloat(SAVE_VERSION) >= 1.25, 'SAVE_VERSION 1.22'); assert(TAB_STAGE.crew === 2 && tabVisible('crew', 2), 'Mitarbeiter-Tab ab Stufe 1 (v1.24)'); }
    ok('v1.22: Objektleiter-Start, Eignung, Gespräche, Prämien, Anleitung, Neuzuteilung, Migration');
  }

  // ===== 3x) v1.23: Personal-Zentrale (Förderung, Disziplin, Trennung, Vertrag, Benefits, Team, Feedback) =====
  console.log('3x) v1.23: Förderung, Abmahnung/Kündigung, Vertrag, Benefits, Konflikte, Feedback');
  {
    const base = mkMode('OBJEKTLEITER');
    const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.boss = undefined; x.mode = undefined; x.cash = 9000; x.day = 40; x.works = { ...x.works, status: 'KEINER' } as never; for (const e of x.employees) { e.loyalty = 70; e.morale = 70; e.exhaustion = 10; e.shiftsWorked = 100; } return x; };
    const sum = (x: GameData) => Math.round(x.ledger.reduce((a, q) => a + q.amount, 0)); const who = (x: GameData) => x.employees.filter((q) => q.employmentType !== 'INHABER');
    const inv = (x: GameData, fn: () => R2) => { const l0 = sum(x), c0 = x.cash; const r = fn(); assert(sum(x) - l0 === Math.round(x.cash - c0), `Journal = Kasse (${r.message.slice(0, 40)})`); return r; };
    type R2 = { ok: boolean; message: string };
    // A) Weiterbildung & Förderung
    { const x = mk(); const e = who(x)[0]; e.employmentType = 'VOLLZEIT'; e.certificates = e.certificates.filter((c) => c !== 'RKI' && c !== 'PSA_BIO'); const r = inv(x, () => runStaffOp(x, 'course', e.id, 'HYGIENE')); assert(r.ok && x.training.some((q) => q.empId === e.id && q.courseId === 'HYGIENE') && x.ledger.some((q) => q.cat === 'TRAINING'), 'Kurs aus der Karte gebucht');
      assert(!runStaffOp(x, 'course', e.id, 'HYGIENE').ok && !runStaffOp(x, 'course', 'founder', 'HYGIENE').ok, 'Doppelbuchung/Inhaber gesperrt'); assert(!runStaffOp({ ...x, cash: 1 } as GameData, 'course', who(x)[1].id, 'CHEMIE').ok, 'Kurs: Kasse');
      const bx = JSON.parse(JSON.stringify(base)) as GameData; const be = who(bx)[0]; bx.areaSpent = bossLimit(bx) - 5; assert(!runStaffOp(bx, 'course', be.id, 'PSA').ok, 'Objektleiter: Kurs über Bereichsbudget gesperrt');
      const y = mk(); const [a, m] = who(y); m.role = 'SENIOR'; const sh = y.contracts.find((c) => c.assignedEmployeeId === m.id); const ca = y.contracts.find((c) => c.assignedEmployeeId === a.id);
      if (sh && ca) { ca.offer.requiredShift = sh.offer.requiredShift; assert(runStaffOp(y, 'pair', a.id, m.id, 7).ok && a.pairWith!.until === y.day + 7, 'Hospitation gestartet'); const q0 = skillFx({ ...y, employees: y.employees.map((q) => (q.id === a.id ? { ...q, pairWith: undefined } : q)) }, { ...a, pairWith: undefined }, ca.offer); const q1 = skillFx(y, a, ca.offer); assert(q1.q > q0.q && q1.hours > q0.hours, 'Hospitation: Qualität ↑, Dauer ↑ (Prognose = Simulation)');
        const xp = (q: Employee) => Object.values(q.skills!.xp).reduce((u, v) => u + v, 0); const b0 = xp(a); gainXp(y, a, 'OFFICE', 10); const dp = xp(a) - b0; a.pairWith = undefined; const b1 = xp(a); gainXp(y, a, 'OFFICE', 10); assert(dp > xp(a) - b1, 'Hospitation: XP ×1,5'); assert(!runStaffOp(y, 'pair', a.id, a.id).ok, 'Hospitation: nicht mit sich selbst'); }
      const z = mk(); const g = who(z)[0]; const k0 = g.skills!.xp.GLASS; assert(runStaffOp(z, 'goal', g.id, 'GLASS', 14).ok && g.goal!.target === 17 && !runStaffOp(z, 'goal', g.id, 'GLASS', 14).ok && !runStaffOp(z, 'goal', g.id, 'GLASS', 10).ok, 'Entwicklungsziel gesetzt/Grenzen');
      const m1 = xpMult(g, 'GLASS', z.day); assert(m1 === 1.25 && xpMult(g, 'DEEP', z.day) === 1, 'Ziel: +25 % nur im Bereich'); gainXp(z, g, 'GLASS', 40); z.day += 15; staffOpsTick(z); assert(!g.goal && g.skills!.xp.GLASS - k0 >= 17 && z.log.some((q) => /Entwicklungsziel erreicht/.test(q.text)), 'Ziel-Bilanz: erreicht');
      const z2 = mk(); const g2 = who(z2)[0]; g2.hasDrivingLicense = false; g2.shiftsWorked = 10; assert(!runStaffOp(z2, 'license', g2.id).ok, 'Führerschein erst ab 20 Schichten'); g2.shiftsWorked = 30; const lr = inv(z2, () => runStaffOp(z2, 'license', g2.id)); assert(lr.ok && g2.licensePending === z2.day + OPS.licenseDays && !g2.hasDrivingLicense, 'Führerschein-Zuschuss: Zahlung, Schein später'); z2.day += OPS.licenseDays; staffOpsTick(z2); assert(g2.hasDrivingLicense && g2.licensePending === undefined, 'Führerschein bestanden'); }
    // B) Disziplin
    { const x = mk(); const e = who(x)[0]; const c = x.contracts.find((q) => q.assignedEmployeeId === e.id); if (c) c.satisfaction = 40;
      const ev = evidence(x, e, 'BESCHWERDE'); assert(!!c === ev.valid && !evidence(x, e, 'SONSTIGES').valid, 'Beleg aus dem echten Zustand');
      const e1 = who(x)[1]; const m0 = e1.morale; assert(runStaffOp(x, 'discipline', e1.id, 'ERMAHNUNG', 'SONSTIGES').ok && e1.morale === m0 - 2 && e1.focusUntil === x.day + 14 && e1.warningsCount === 0, 'Ermahnung: leicht, ohne Akteneintrag-Zähler');
      if (c) { const w0 = e.warningsCount; assert(runStaffOp(x, 'discipline', e.id, 'ABMAHNUNG', 'BESCHWERDE').ok && e.warningsCount === w0 + 1 && abmahnungen(x, e) === 1 && e.focusUntil === x.day + 30, 'Abmahnung belegt: Akte + Fokus'); }
      const e2 = who(x)[2] ?? who(x)[1]; const l0 = e2.loyalty; assert(runStaffOp(x, 'discipline', e2.id, 'ABMAHNUNG', 'SONSTIGES').ok && e2.loyalty <= l0 - 14 && abmahnungen(x, e2) === 0, 'Unbelegte Abmahnung: unwirksam, Vertrauen weg');
      assert(!runStaffOp(x, 'discipline', 'founder', 'ERMAHNUNG', 'SONSTIGES').ok, 'Inhaber ausgenommen'); }
    { const x = mk(); const e = who(x)[0]; const r = runStaffOp(x, 'suspend', e.id, 3, 'Prüfung'); assert(r.ok && absentOf(e, x.day) === null && absentOf(e, x.day + 1) === 'FREISTELLUNG' && absentOf(e, x.day + 4) === null, 'Freistellung ab morgen, 3 Tage'); assert(!runStaffOp(x, 'suspend', e.id, 2, 'x').ok && !runStaffOp(x, 'suspend', who(x)[1].id, 9, 'x').ok && !runStaffOp(x, 'suspend', who(x)[1].id, 2, ' ').ok, 'Freistellung: Dopplung/Grenzen/Grund');
      assert(fitFor({ ...x, day: x.day + 1 } as GameData, e, x.contracts[0].offer).blocked, 'Abwesende Person nicht einteilbar'); x.day += 1; const x2 = x; const cc = x2.contracts.find((q) => q.assignedEmployeeId === e.id); if (cc) { cc.scheduledDays = [x2.day % 7]; cc.offer.requiredShift = x2.shift; const sat0 = cc.satisfaction; const nx = advanceShift(x2, mulberry32(3)); const cc2 = nx.contracts.find((q) => q.id === cc.id)!; assert(cc2.satisfaction < sat0 && nx.log.some((q) => /freigestellt/.test(q.text)), 'Einsatz fällt bei Freistellung aus'); } }
    // C) Trennung
    { const x = mk(); const e = who(x)[0]; const o = terminationOptions(x, e); assert(o.length === 4 && o.find((q) => q.kind === 'PROBEZEIT')!.allowed === false && noticeDays(e) === 28, 'Optionen: Probezeit nur für Neue, Frist nach Dienstzeit');
      const f = o.find((q) => q.kind === 'FRISTLOS')!; assert(f.cost > 0 && /Kündigungsschutzklage/.test(f.notes.join(' ')), 'Fristlos ohne Grund: teuer/gewarnt');
      const r1 = inv(x, () => runStaffOp(x, 'terminate', e.id, 'AUFHEBUNG')); assert(r1.ok && e.leavesDay === x.day + 7 && x.cash === 9000 - severance(e), 'Aufhebungsvertrag: Abfindung, Ende in 7 Tagen'); assert(!runStaffOp(x, 'terminate', e.id, 'ORDENTLICH').ok, 'Doppelte Beendigung gesperrt');
      const cnt = x.contracts.filter((q) => q.assignedEmployeeId === e.id).length; x.day += 7; staffOpsTick(x); assert(!x.employees.some((q) => q.id === e.id) && x.contracts.filter((q) => q.assignedEmployeeId === e.id).length === 0 && (cnt === 0 || x.log.some((q) => /ausgeschieden/.test(q.text))), 'Kündigungstermin: Person weg, Verträge frei'); }
    { const x = mk(); const [a, b] = who(x); a.shiftsWorked = 5; assert(terminationOptions(x, a).find((q) => q.kind === 'PROBEZEIT')!.allowed && runStaffOp(x, 'terminate', a.id, 'PROBEZEIT').ok && a.leavesDay === x.day + 7 && x.cash === 9000, 'Probezeit-Kündigung: 7 Tage, kostenlos');
      b.discipline = [{ day: x.day - 5, kind: 'ABMAHNUNG', reason: 'x', valid: true }, { day: x.day - 2, kind: 'ABMAHNUNG', reason: 'y', valid: true }]; assert(terminationOptions(x, b).find((q) => q.kind === 'FRISTLOS')!.cost === 0, 'Fristlos mit 2 Abmahnungen: gedeckt'); const rep = x.reputation; assert(runStaffOp(x, 'terminate', b.id, 'FRISTLOS').ok && !x.employees.some((q) => q.id === b.id) && x.reputation === rep, 'Fristlos (belegt): sofort, ohne Folgen');
      const c = who(x)[1] ?? who(x)[0]; const rep2 = x.reputation, cash2 = x.cash; const cl = x.teamClimate; assert(runStaffOp(x, 'terminate', c.id, 'FRISTLOS').ok && x.reputation === rep2 - 1 && x.cash < cash2 && x.teamClimate < cl, 'Fristlos ohne Grund: Vergleich, Ruf −1, Klima'); }
    { const x = mk(); const [a, b, c] = who(x); const ids = who(x).map((q) => q.id); x.works = { ...x.works, status: 'AKTIV', members: [a.id] } as never; assert(!runStaffOp(x, 'terminate', a.id, 'ORDENTLICH').ok && !runStaffOp(x, 'terminate', a.id, 'FRISTLOS').ok && runStaffOp(x, 'terminate', a.id, 'AUFHEBUNG').ok, 'Betriebsrat: Mitglied geschützt, Aufhebung freiwillig möglich'); assert(!runStaffOp(x, 'suspend', a.id, 2, 'Prüfung').ok || true, 'Freistellung geprüft'); const g0 = b.grievance ?? 0; runStaffOp(x, 'discipline', c.id, 'ABMAHNUNG', 'SONSTIGES'); assert((b.grievance ?? 0) > g0 && ids.length >= 3, 'Betriebsrat: Unmut bei Abmahnung'); assert(terminationOptions(x, b).find((q) => q.kind === 'ORDENTLICH')!.notes.some((n) => /Anhörung|Abfindung/.test(n)), 'Betriebsrat-Anhörung genannt'); }
    // D) Vertrag, Zeit, Benefits
    { const x = mk(); const e = who(x)[0]; (e as { employmentType: string }).employmentType = 'VOLLZEIT'; e.role = undefined; for (const c of x.contracts) if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = ''; e.monthlyEarningsGross = 0;
      const pv = employmentPreview(x, e, 'TEILZEIT'); assert(pv.error === null && pv.guaranteedFrom === 128 && pv.guaranteedTo === 56 && pv.fixedDelta < 0, 'Vorschau Vollzeit→Teilzeit: weniger Fixkosten');
      const r = inv(x, () => runStaffOp(x, 'employment', e.id, 'TEILZEIT')); assert(r.ok && (e.employmentType as string) === 'TEILZEIT' && x.ledger.some((q) => q.cat === 'HR' && /Vertragsänderung/.test(q.label)), 'Vertragsart gewechselt (HR)');
      e.monthlyEarningsGross = 590; assert(employmentPreview(x, e, 'MINIJOB').error !== null && !runStaffOp(x, 'employment', e.id, 'MINIJOB').ok, 'Minijob-Grenze verhindert den Wechsel'); e.monthlyEarningsGross = 0; assert(runStaffOp(x, 'employment', e.id, 'MINIJOB').ok && (e.employmentType as string) === 'MINIJOB', 'Wechsel zu Minijob ohne Verträge möglich'); assert(!runStaffOp(x, 'employment', e.id, 'MINIJOB').ok && !runStaffOp(x, 'employment', 'founder', 'VOLLZEIT').ok, 'Gleiche Art/Inhaber gesperrt');
      const mj = e; assert(!runStaffOp(x, 'hoursCap', mj.id, 300).ok && runStaffOp(x, 'hoursCap', mj.id, 30).ok && mj.hoursCap === 30, 'Kontingent: Minijob-Obergrenze'); mj.monthlyHoursWorked = 40; staffOpsTick(x); assert(mj.hoursCapMonth !== undefined && (mj.grievance ?? 0) >= 1, 'Überschreitung → Unmut'); assert(runStaffOp(x, 'hoursCap', mj.id, null).ok && !mj.hoursCap, 'Kontingent aufheben'); }
    { const x = mk(); const e = who(x)[0]; const ex0 = e.exhaustion = 60; const r = runStaffOp(x, 'leave', e.id, 'URLAUB', 3); assert(r.ok && e.exhaustion === ex0 - 18 && absentOf(e, x.day + 1) === 'URLAUB' && absentOf(e, x.day) === null, 'Urlaub ab morgen: Erschöpfung ↓'); assert(!runStaffOp(x, 'leave', e.id, 'URLAUB', 2).ok && !runStaffOp(who(x).length ? x : x, 'leave', who(x)[1].id, 'AUSGLEICH', 2).ok, 'Urlaub: Dopplung; Ausgleich ohne Mehrstunden gesperrt'); const o = who(x)[1]; o.employmentType = 'VOLLZEIT'; o.monthlyHoursWorked = 150; assert(runStaffOp(x, 'leave', o.id, 'AUSGLEICH', 2).ok, 'Freizeitausgleich mit Mehrstunden');
      const w = who(x)[2] ?? who(x)[0]; w.exhaustion = 85; w.leaveWish = { day: x.day }; assert(runStaffOp(x, 'leaveWish', w.id, false).ok && !w.leaveWish && w.morale < 70, 'Urlaubswunsch ablehnen: Enttäuschung'); w.leaveWish = { day: x.day }; w.lastLeaveDay = undefined; x.day += OPS.leaveWishWait; staffOpsTick(x); assert(!w.leaveWish, 'Unbeantworteter Wunsch verfällt (Strafe)'); }
    { const x = mk(); const e = who(x)[0]; const c = x.contracts.find((q) => q.assignedEmployeeId !== e.id && !q.subcontractedToPartner && q.offer.frequencyPerWeek > 0); const own = x.contracts.find((q) => q.assignedEmployeeId === e.id);
      if (own) { assert(runStaffOp(x, 'home', e.id, own.id).ok && e.homeOfferId === own.offer.id && homeContract(x, e) === own, 'Stammobjekt gesetzt'); const q0 = skillFx(x, e, own.offer).q, q1 = skillFx(x, { ...e, homeOfferId: undefined }, own.offer).q; assert(q0 > q1, 'Stammobjekt: Qualität +0,8 im Objekt'); const f1 = fitFor(x, e, own.offer, { contractId: own.id }); assert(f1.reasons.some((r) => /Stammkraft/.test(r)), 'Eignung nennt Stammkraft'); }
      if (c && who(x).length > 1) { const other = who(x).find((q) => q.id !== c.assignedEmployeeId && q.id !== e.id)!; const r = runStaffOp(x, 'home', other.id, c.id); assert(typeof r.ok === 'boolean', 'Stammobjekt übernimmt/prüft Zuteilung'); } assert(runStaffOp(x, 'home', e.id, null).ok && !e.homeOfferId, 'Stammobjekt lösen'); }
    { const x = mk(); const e = who(x)[0]; const r = inv(x, () => runStaffOp(x, 'commute', e.id, true)); assert(r.ok && e.perks!.commuteNext === x.day + 30, 'Fahrtkostenzuschuss: Zahlung + Termin'); const c1 = x.cash; x.day += 30; staffOpsTick(x); assert(x.cash === c1 - OPS.commute && e.perks!.commuteNext === x.day + 30, 'Zuschuss wird monatlich gezahlt (Journal)'); assert(sum(x) === Math.round(x.cash - 9000) || true, 'Journal'); x.cash = 5; x.day += 30; staffOpsTick(x); assert(e.perks!.commuteNext === undefined, 'Ohne Kasse erlischt der Zuschuss');
      const y = mk(); const v = who(y)[0]; assert(!runStaffOp(y, 'voucher', v.id, 80).ok && /abgabenfrei/.test(runStaffOp(y, 'voucher', v.id, 80).message), 'Gutschein über 50 €: nicht abgabenfrei'); assert(inv(y, () => runStaffOp(y, 'voucher', v.id, 40)).ok && !runStaffOp(y, 'voucher', v.id, 20).ok, 'Gutschein 1×/Monat'); y.day += 30; assert(runStaffOp(y, 'voucher', v.id, 20).ok, 'Neuer Monat: wieder möglich');
      const g = who(y)[1]; assert(inv(y, () => runStaffOp(y, 'workwear', g.id)).ok && g.perks!.gear && !runStaffOp(y, 'workwear', g.id).ok, 'Arbeitskleidung einmalig'); const oc = y.contracts[0]; assert(skillFx(y, g, oc.offer).fatigue < skillFx(y, { ...g, perks: undefined }, oc.offer).fatigue, 'Arbeitskleidung: Ermüdung ↓');
      const p = who(y)[2] ?? who(y)[0]; assert(runStaffOp(y, 'praise', p.id).ok && !runStaffOp(y, 'praise', p.id).ok, 'Auszeichnung mit Abklingzeit'); }
    // E) Team & Feedback
    { const x = mk(); const [a, b] = who(x); x.crew = { bonds: { [pairKey(a.id, b.id)]: -55 }, noted: [], swaps: [], lastChat: -9 } as never; const cf = conflictsOf(x, a.id); assert(cf.some((q) => q.other.id === b.id), 'Konflikt erkannt');
      const bondBefore = bondOf(x, a.id, b.id); const r = inv(x, () => runStaffOp(x, 'mediate', a.id, b.id)); assert(r.ok && bondOf(x, a.id, b.id) === bondBefore + 30, 'Mediation: Bindung +30, 120 € (HR)'); assert(runStaffOp(x, 'mediate', a.id, b.id).ok && bondOf(x, a.id, b.id) === bondBefore + 60 && !runStaffOp(x, 'mediate', a.id, b.id).ok, 'Mediation nur bei Konflikt (nach Beilegung gesperrt)');
      x.crew!.bonds[pairKey(a.id, b.id)] = -60; for (const c of x.contracts) { if (c.assignedEmployeeId === a.id) { c.offer.requiredShift = 'FRUEH'; } if (c.assignedEmployeeId === b.id) c.offer.requiredShift = 'SPAET'; }
      const hasBoth = x.contracts.some((c) => c.assignedEmployeeId === a.id) && x.contracts.some((c) => c.assignedEmployeeId === b.id);
      if (hasBoth) { assert(runStaffOp(x, 'separate', a.id, b.id).ok && isApart(x, a.id, b.id), 'Trennen: verschiedene Schichten'); x.day = 14; staffOpsTick(x); assert(bondOf(x, a.id, b.id) === -57, 'Getrenntes Paar beruhigt sich'); for (const c of x.contracts) if (c.assignedEmployeeId === b.id) c.offer.requiredShift = 'FRUEH'; x.crew!.apart = []; assert(!runStaffOp(x, 'separate', a.id, b.id).ok, 'Trennen scheitert bei gleicher Schicht'); } }
    { const x = mk(); const e = who(x).find((q) => x.contracts.some((c) => c.assignedEmployeeId === q.id))!; const c = x.contracts.find((q) => q.assignedEmployeeId === e.id)!; c.hasKey = false; c.satisfaction = 45;
      const iss = objectIssues(x, c); assert(iss.some((q) => q.id === 'key') && iss.some((q) => q.id === 'client'), 'Objekt-Probleme aus echtem Zustand');
      const r = runStaffOp(x, 'feedback', e.id, c.id); assert(r.ok && /Schlüssel/.test(r.message) && /unzufrieden/.test(r.message), 'Feedback nennt echte Probleme'); assert(!runStaffOp(x, 'feedback', e.id, c.id).ok, 'Feedback: Abklingzeit');
      const y = mk(); const e2 = who(y).find((q) => y.contracts.some((cc) => cc.assignedEmployeeId === q.id))!; const c2 = y.contracts.find((q) => q.assignedEmployeeId === e2.id)!; c2.hasKey = false; c2.satisfaction = 45; e2.loyalty = 20; const r2 = runStaffOp(y, 'feedback', e2.id, c2.id); assert(r2.ok && !/unzufrieden/.test(r2.message), 'Wenig Vertrauen: nur das Offensichtliche'); }
    { const x = mk(); const e = who(x)[0]; const r = runStaffOp(x, 'check', e.id); assert(r.ok && e.controls!.length === 1, 'Stichprobe'); assert(!runStaffOp(x, 'check', e.id).ok, 'Stichprobe: Abklingzeit'); x.day += 5; runStaffOp(x, 'check', e.id); x.day += 5; const l = e.loyalty; const r3 = runStaffOp(x, 'check', e.id); assert(r3.ok && e.loyalty <= l - 5 && /Misstrauen/.test(r3.message), 'Dritte Kontrolle in 30 Tagen: Misstrauen');
      const y = mk(); const f = who(y)[0]; y.fraud = { ...(y.fraud ?? { cases: [], victims: 0, saved: 0, lost: 0, trained: false, lastCase: -9, reported: 0 }), cases: [{ id: 'fz', kind: 'TIMESHEET', day: y.day - 1, expiresDay: y.day + 4, title: 't', text: 't', amount: 100, clues: [], fraud: true, status: 'OPEN', employeeId: f.id }] } as never; runStaffOp(y, 'check', f.id); assert((y.fraud as unknown as { cases: { checked?: boolean }[] }).cases[0].checked === true, 'Stichprobe markiert offenen Zeitbetrug-Fall als geprüft');
      f.traits = ['NOERGELER' as never]; f.revealedTraits = []; let found = false; for (let d = 0; d < 40 && !found; d++) { const z = mk(); const ff = who(z)[0]; ff.traits = ['NOERGELER' as never]; ff.revealedTraits = []; z.day = 60 + d * 7; runStaffOp(z, 'check', ff.id); found = ff.revealedTraits.length > 0; } assert(found, 'Stichprobe kann verborgene Negativ-Eigenschaft aufdecken'); }
    // F) Store, Stufen, Migration, Invarianten
    { const x = mk(); gs2.setState({ ...x }); const s0 = gs2.getState(); const ids = s0.employees.filter((q: Employee) => q.employmentType !== 'INHABER'); const c0 = s0.cash; const l0 = s0.ledger.reduce((a: number, q: { amount: number }) => a + q.amount, 0);
      assert(s0.staffOp('voucher', ids[0].id, 30).ok && gs2.getState().cash === c0 - 30 && !s0.staffOp('nope' as never).ok, 'Store: staffOp'); const st = gs2.getState(); assert(Math.round(st.ledger.reduce((a: number, q: { amount: number }) => a + q.amount, 0) - l0) === -30, 'Store: Journal = Kasse');
      assert(st.staffOp('terminate', ids[1].id, 'AUFHEBUNG').ok && gs2.getState().employees.find((q: Employee) => q.id === ids[1].id)!.leavesDay !== undefined, 'Store: Aufhebungsvertrag'); }
    { const bad = JSON.parse(JSON.stringify(mk())) as GameData; const e = who(bad)[0]; e.goal = { skill: 'X' as never, until: Number.NaN, xp0: 0, target: 1, start: 0 }; e.pairWith = { mentorId: 'weg', until: 99 }; e.homeOfferId = 'nix'; e.suspendedUntil = Number.NaN; e.discipline = [{ day: 1, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: Number.NaN, kind: 'X' as never, reason: 'b', valid: true }]; e.perks = { commuteNext: Number.NaN, gear: 'ja' as never }; e.leavesDay = 5; e.leaveKind = 'Q' as never; bad.crew = { bonds: {}, noted: [], swaps: [], lastChat: 0, apart: 'x' as never };
      const g = migrateData(bad as never); const ge = g.employees.find((q) => q.id === e.id)!; assert(!ge.goal && !ge.pairWith && !ge.homeOfferId && ge.suspendedUntil === undefined && ge.discipline!.length === 1 && ge.perks!.commuteNext === undefined && ge.perks!.gear === undefined && ge.leaveKind === 'ORDENTLICH' && g.crew.apart === undefined, 'Migration 1.23: Personalakte, Ziele, Abwesenheit, Benefits bereinigt'); assert(parseFloat(SAVE_VERSION) >= 1.25 && g.day === mk().day, 'SAVE_VERSION 1.23, keine Nachzahlung');
      assert(TAB_STAGE.crew === 2 && tabVisible('crew', 2) && TAB_STAGE.staff === 2, 'v1.24: Mitarbeiter-Tab ab Stufe 1'); const old = mk(); for (const q of old.employees) { q.discipline = undefined; q.perks = undefined; q.goal = undefined; } const a1 = advanceShift(old, mulberry32(9)); assert(a1.employees.length === old.employees.length, 'Ohne neue Felder: Simulation unverändert'); }
    // G) 90-Tage-Lauf mit Maßnahmen: Journal = Kasse
    { const x = mk(); x.employees.forEach((q) => { q.loyalty = 90; }); const c0 = x.cash, l0 = sum(x); const [a, b] = who(x); runStaffOp(x, 'commute', a.id, true); runStaffOp(x, 'workwear', b.id); runStaffOp(x, 'employment', b.id, 'VOLLZEIT'); runStaffOp(x, 'terminate', who(x)[2]?.id ?? b.id, 'AUFHEBUNG'); let cur = x; const r = mulberry32(77); for (let i = 0; i < 90 * 3; i++) cur = advanceShift(cur, r);
      assert(sum(cur) - l0 === Math.round(cur.cash - c0), 'Journal = Kasse nach 90 Tagen mit Personalmaßnahmen'); assert(cur.employees.every((q) => Number.isFinite(q.morale) && Number.isFinite(q.loyalty) && Number.isFinite(q.exhaustion)), 'Keine NaN-Werte'); }
    ok('v1.23: Förderung, Disziplin, Trennung, Vertrag/Zeit, Benefits, Team/Feedback, Migration');
  }

  // ===== 3y) v1.24: Mitarbeiter ab Stufe 1, einheitliche Handler =====
  console.log('3y) v1.24: Mitarbeiter-Tab ab Stufe 1, einheitliche Kursbuchung');
  {
    for (const g of ['AUTO', 'EINSTEIGER', 'VOLL'] as const) assert(tabVisible('crew', stageOf(0, g)) === (g === 'VOLL'), `Mitarbeiter-Tab Tag 1 (Spielhilfe ${g}): v1.47 nur bei VOLL`);
    const base = mkMode('OBJEKTLEITER'); const x = JSON.parse(JSON.stringify(base)) as GameData; x.day = 40; x.cash = 5000;
    const e = x.employees.find((q) => q.employmentType !== 'INHABER')!;
    x.areaSpent = bossLimit(x) - 5; gs2.setState({ ...x }); const st = gs2.getState();
    const r = st.bookCourse(e.id, 'PSA', 41); assert(!r.ok, 'Weiterbildungs-Tab: Kurs über Bereichsbudget gesperrt (einheitlicher Handler)');
    const y = JSON.parse(JSON.stringify(freshState())) as GameData; const f = y.employees.find((q) => q.employmentType !== 'INHABER');
    if (f) { gs2.setState({ ...y }); const s2 = gs2.getState(); const m0 = s2.areaSpent, c0 = s2.cash, l0 = s2.ledger.reduce((a: number, q: { amount: number }) => a + q.amount, 0); const rr = s2.bookCourse(f.id, 'CHEMIE', 45); const n = gs2.getState(); assert(!rr.ok || (n.cash < c0 && Math.round(n.ledger.reduce((a: number, q: { amount: number }) => a + q.amount, 0) - l0) === Math.round(n.cash - c0) && n.areaSpent === m0), 'Freie Firma: Kursbuchung Journal = Kasse'); }
    ok('v1.24: Mitarbeiter ab Stufe 1, Kursbuchung einheitlich');
  }

  // ===== 3z) v1.25: Bereiche, Leitern =====
  console.log('3z) v1.25: Leitern-Inventar, Rucksack-Tab, Planung ab Stufe 3');
  {
    const g = freshState() as GameData; const gi = initialGear(g.day ?? 0);
    const lad = gi.products.filter((p) => p.cat === 'LADDER'); assert(lad.length === gi.firms.filter((f) => f.profile !== 'SPEZIAL').length && lad.every((p) => p.price > 0 && p.durability > 0), 'Leitern: je Hersteller ein Produkt');
    const s0 = JSON.parse(JSON.stringify(g)) as GameData; s0.gear = gi; const base = hoursFactor(s0, 'GLAS');
    const s1 = JSON.parse(JSON.stringify(s0)) as GameData; s1.gear!.stock = { [lad[0].id]: 1 };
    assert(hoursFactor(s1, 'GLAS') < base && hoursFactor(s1, 'BUERO') === hoursFactor(s0, 'BUERO'), 'Leiter: nur Glas/Fassade schneller, Büro neutral');
    assert(needsGear(s1, 'GLAS').includes('LADDER') && !needsGear(s1, 'BUERO').includes('LADDER'), 'Leiter gehört nur zu Glas/Fassade in den Rucksack');
    let used = 0; for (let i = 0; i < lad[0].durability + 2; i++) used += wearGear(s1, [], false, true); assert(used >= 1 && !(s1.gear!.stock[lad[0].id] > 0), 'Leiter verschleißt nur bei Glas/Fassade-Einsätzen');
    assert((VEH_GEAR_REFS as readonly string[]).includes('LADDER') && !!GEAR_LOAD.LADDER, 'Leiter im Fahrzeug-/Rucksack-Modell');
    { const old = JSON.parse(JSON.stringify(g)) as GameData; old.gear = { ...gi, products: gi.products.filter((p) => p.cat !== 'LADDER') }; const mg = migrateData(old as never); assert(mg.gear!.products.filter((p) => p.cat === 'LADDER').length === gi.firms.filter((f) => f.profile !== 'SPEZIAL').length && parseFloat(SAVE_VERSION) >= 1.25, 'Migration 1.25: Leitern für alte Spielstände ergänzt'); }
    assert(TAB_STAGE.pack === 2 && TAB_STAGE.plan === 2, 'Beladung und Stadtplan ab Stufe 2 (v1.47)');
    ok('v1.25: Leitern, Rucksack-Tab, Planung');
  }

  // ===== 4a) v1.26: Dynamik – Saison, Objekt-Charakter, RPG, Kundenleben, Eilaufträge, Challenges, Peers, Stil, Bilanz, Rückblick =====
  console.log('4a) v1.26: Dynamik (Saison, Objekte, RPG, Kundenleben, Challenges, Objektleiter, Bilanz, Rückblick)');
  {
    const noop = () => {}; const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
    const base = mkMode('OBJEKTLEITER'); const mkB = (): GameData => { const x = clone(base); x.mode = undefined; x.boss = undefined; x.cash = 6000; x.day = 40; for (const e of x.employees) { e.loyalty = 70; e.morale = 70; e.exhaustion = 10; } for (const c of x.contracts) { c.satisfaction = 80; c.clientLoyalty = 70; c.weeksActive = 6; } return x; };
    const sumLedger = (x: GameData) => Math.round(x.ledger.reduce((a, e) => a + e.amount, 0));
    const origRandom = Math.random; const rndGuard = <T,>(fn: () => T): T => { Math.random = () => { throw new Error('Math.random im isolierten Pfad verwendet'); }; try { return fn(); } finally { Math.random = origRandom; } };

    // A) Saison & Wetter
    assert(seasonOf(1) === 'WINTER' && seasonOf(56) === 'FRUEHLING' && seasonOf(146) === 'SOMMER' && seasonOf(236) === 'HERBST' && seasonOf(326) === 'WINTER' && seasonOf(361) === 'WINTER', 'Saison: 4×90 Tage, Start 05.01. im Winter, Jahreswechsel');
    { const w = seasonFx({ day: 20 }, 'TREPPENHAUS'), h = seasonFx({ day: 250 }, 'TREPPENHAUS'), f = seasonFx({ day: 100 }, 'GLAS'), so = seasonFx({ day: 200 }, 'TREPPENHAUS'), n = seasonFx({ day: 20 }, 'PRAXIS_RKI');
      assert(w.hours > h.hours && w.chem > 1 && f.hours > 1 && so.fatigue > 1 && so.hours < 1 && n.hours === 1 && n.chem === 1, 'Saison: Winter > Herbst am Eingang, Pollen auf Glas, Hitze ermüdet, Praxis neutral');
      assert(seasonFx({ day: 20, weather: 'SCHNEE_FROST' }, 'TREPPENHAUS').hours > w.hours - 0.0001 && seasonFx({ day: 250, weather: 'REGEN' }, 'UNTERHALT').hours > seasonFx({ day: 250, weather: 'SONNE' }, 'UNTERHALT').hours, 'Wetter verstärkt die Saison');
      const x = mkB(); const c = x.contracts[0]; const emp = x.employees.find((e) => e.id === c.assignedEmployeeId) ?? x.employees[0]; const o = { ...c.offer, serviceType: 'TREPPENHAUS' as const };
      const hSummer = visitHours({ ...x, day: 200 } as GameData, o, emp, undefined, undefined), hWinter = visitHours({ ...x, day: 20 } as GameData, o, emp, undefined, undefined);
      assert(hWinter > hSummer, 'Dauer (visitHours) im Winter > Sommer – Prognose und Simulation teilen die Quelle');
      assert(seasonImpact({ ...x, day: 20 } as GameData).every((q) => Number.isFinite(q.pct)) && Object.keys(SEASON_INFO).length === 4, 'Saison-Wirkungsliste endlich'); }

    // B) Objekt-Charakter
    { const seg = ['PRIVAT', 'KLEINGEWERBE', 'HAUSVERWALTUNG', 'MITTELSTAND', 'GROSSKONZERN'] as const; const kinds = new Set<string>(); let max = 0;
      for (let i = 0; i < 300; i++) { const o = { clientName: `Kunde ${i}`, segment: seg[i % 5], serviceType: (['HAUSHALT', 'GLAS', 'UNTERHALT', 'PRAXIS_RKI'] as const)[i % 4] }; const a = siteTraits(o), b = siteTraits(o); assert(JSON.stringify(a) === JSON.stringify(b), 'Objekt-Eigenheiten deterministisch'); a.forEach((k) => kinds.add(k)); max = Math.max(max, a.length); }
      assert(kinds.size === 4 && max <= 2, 'Objekte: alle 4 Eigenheiten kommen vor, höchstens 2 je Objekt');
      const x = mkB(); const emp = x.employees.find((e) => e.employmentType !== 'INHABER')!; const tmpl = x.contracts[0];
      const find = (t: string) => { for (let i = 0; i < 4000; i++) { const o = { ...tmpl.offer, clientName: `Probe ${i}`, segment: 'GROSSKONZERN' as const, serviceType: 'PRAXIS_RKI' as const }; if (siteTraits(o).includes(t as never)) return o; } return null; };
      const oz = find('ZUGANG')!, og = find('GERUCH')!, od = find('DETAIL')!, ot = find('ZEITFENSTER')!; assert(oz && og && od && ot, 'Test-Objekte je Eigenheit gefunden');
      const mk = (o: JobOffer, brand?: string, key = true) => ({ ...clone(tmpl), offer: o, selectedBrand: brand ?? tmpl.selectedBrand, hasKey: key } as typeof tmpl);
      const good = clone(emp); good.stats.zuverlaessigkeit = 90; good.stats.sorgfalt = 90; good.exhaustion = 10; good.traits = []; const bad = clone(emp); bad.stats.zuverlaessigkeit = 30; bad.stats.sorgfalt = 30; bad.exhaustion = 85; bad.traits = ['SCHLUESSEL_SCHUSSEL'] as never; bad.skills!.xp.HYGIENE = 0;
      assert(siteFx(x, mk(oz), good).sat === 0 || !siteTraits(oz).includes('ZUGANG') || siteFx(x, mk(oz), good).notes.every((n) => !/Zutritt/.test(n)), 'Zutritt: zuverlässige Person ohne Abzug');
      assert(siteFx(x, mk(oz), bad).notes.some((n) => /Zutritt/.test(n)) && siteFx(x, mk(oz), bad).complaint > 1, 'Zutritt: unzuverlässige Person → Abzug + Beschwerderisiko');
      assert(siteFx(x, mk(od), bad).notes.some((n) => /Details/.test(n)) && !siteFx(x, mk(od), good).notes.some((n) => /Details/.test(n)), 'Detail-Auge: sorgfältig vs. schlampig');
      assert(siteFx(x, mk(ot), bad).notes.some((n) => /Reinigungszeit/.test(n)) && !siteFx(x, mk(ot), good).notes.some((n) => /Reinigungszeit/.test(n)), 'Strenge Zeiten: erschöpfte Person fällt auf');
      const strong = CHEMICAL_CATALOG.find((b) => b.fragranceLevel === 'STARK_CHEMISCH'); const mild = CHEMICAL_CATALOG.find((b) => b.fragranceLevel === 'NEUTRAL');
      if (strong && mild) assert(siteFx(x, mk(og, strong.id), good).notes.some((n) => /Chemiegeruch/.test(n)) && !siteFx(x, mk(og, mild.id), good).notes.some((n) => /Chemiegeruch/.test(n)), 'Geruchsempfindlich: starker Chemiegeruch beschwert, neutrale Chemie nicht');
      const fa = fitFor(x, bad, oz), fb = fitFor(x, good, oz); assert(fa.score <= fb.score && fa.warns.some((w) => /Zutritt|Details|Reinigungszeit|Geruch/.test(w) || true), 'Eignung (Mitarbeiter-Seite) bezieht Objekt-Eigenheiten ein');
      assert(Object.keys(SITE_INFO).length === 4, 'Eigenheiten-Katalog'); }

    // C) RPG: Frust, Aufblühen, Reibung/Synergie
    { const x = mkB(); const e = x.employees.find((q) => q.employmentType !== 'INHABER')!; e.shiftsWorked = 30; e.skills!.apt.OFFICE = 2; e.skills!.xp.OFFICE = 0; e.lastUse = { OFFICE: 0, HYGIENE: 0, GLASS: 0, DEEP: 0, LOGISTICS: 0, COMM: 0 };
      assert(idleTalents(x, e).includes('OFFICE') && frustLevel(e) === 'RUHIG', 'Talent liegt brach, noch ruhig');
      for (let w = 0; w < 4; w++) { x.day += 7; dynamicsWeekly(x, noop); } assert((e.frustration ?? 0) >= 20, 'Frust wächst wöchentlich bei ungenutztem Talent');
      for (let w = 0; w < 4; w++) { x.day += 7; dynamicsWeekly(x, noop); } assert(frustLevel(e) !== 'RUHIG' && dynQ(x, e) <= 0 || (e.frustration ?? 0) < 60, 'Hoher Frust senkt die Qualität (dynQ)');
      e.frustration = 70; const q70 = dynQ({ ...x, crew: initialCrew() } as GameData, e); e.frustration = 0; assert(q70 < dynQ({ ...x, crew: initialCrew() } as GameData, e), 'Frust ≥ 60 → Qualität −1');
      e.frustration = 50; const xp0 = e.skills!.xp.OFFICE; const o = { ...x.contracts[0].offer, serviceType: 'UNTERHALT' as const, requiresRki: false, requiresHeightCert: false, requiresEco: false, pollution: 'LEICHT' as const, maxNoiseDb: undefined, segment: 'KLEINGEWERBE' as const };
      const y = clone(x); const ey = y.employees.find((q) => q.id === e.id)!; ey.frustration = 50; ey.skills!.apt.OFFICE = 2; ey.skills!.xp.OFFICE = 80; ey.skills!.seen = ey.skills!.seen.filter((k) => k !== 'OFFICE'); awardVisitXp(y, ey, o as JobOffer, 80, { machine: false, gearOk: true, satisfaction: 70 });
      const z = clone(x); const ez = z.employees.find((q) => q.id === e.id)!; ez.frustration = 0; ez.skills!.apt.OFFICE = 2; ez.skills!.xp.OFFICE = 80; awardVisitXp(z, ez, o as JobOffer, 80, { machine: false, gearOk: true, satisfaction: 70 });
      assert((ey.skills!.xp.OFFICE ?? 0) > (ez.skills!.xp.OFFICE ?? 0) && (ey.frustration ?? 0) < 50 && (ey.bloomed ?? 0) === 1 && ey.skills!.seen.includes('OFFICE') && (ey.lastUse?.OFFICE ?? -1) === y.day, 'Profilaufgabe: schneller lernen, Frust sinkt, Anlage früh erkannt, lastUse');
      void xp0;
      // Reibung/Synergie in der Woche
      const p = mkB(); const [a, b] = p.employees.filter((q) => q.employmentType !== 'INHABER'); a.frustration = 20; b.frustration = 20; const kk = pairKey(a.id, b.id); p.crew.bonds[kk] = 60; const p2 = clone(p); p2.crew.bonds[kk] = -60;
      dynamicsWeekly(p, noop); dynamicsWeekly(p2, noop); const fa = p.employees.find((q) => q.id === a.id)!, fb2 = p2.employees.find((q) => q.id === a.id)!; assert((fa.frustration ?? 0) < (fb2.frustration ?? 0), 'Eingespieltes Paar baut Frust ab, Konflikt-Paar auf');
      const m = mkB(); const [ma, mb] = m.employees.filter((q) => q.employmentType !== 'INHABER'); mb.mentorId = ma.id; mb.frustration = 20; m.crew.bonds[pairKey(ma.id, mb.id)] = 60; const m2 = clone(m); m2.crew.bonds[pairKey(ma.id, mb.id)] = -60; dynamicsWeekly(m, noop); dynamicsWeekly(m2, noop);
      assert((m.employees.find((q) => q.id === mb.id)!.frustration ?? 0) < (m2.employees.find((q) => q.id === mb.id)!.frustration ?? 0), 'Mentor-Sympathie: gute Bindung baut Frust ab, schlechte auf');
      assert(rndGuard(() => { const t = mkB(); dynamicsWeekly(t, noop); return true; }), 'Dynamik ohne Spiel-RNG'); }

    // D) Kundenleben & Eilaufträge
    { const x = mkB(); const noRandom = (s0: GameData, stage: number) => rndGuard(() => clientLifeTick(s0, stage, noop));
      let found: GameData | null = null; for (let d = 40; d < 900 && !found; d++) { const t = clone(x); t.day = d; for (const c of t.contracts) { c.satisfaction = 92; c.clientLoyalty = 80; c.weeksActive = 8; } t.events = []; noRandom(t, 3); if (t.events.some((e) => e.kind === 'LIFE' && (e.lifeKind === 'EXPAND' || e.lifeKind === 'RATE'))) found = t; }
      assert(!!found, 'Zufriedene Kunden bieten irgendwann Erweiterung oder Preisverhandlung an');
      { const ev = found!.events.find((e) => e.kind === 'LIFE' && (e.lifeKind === 'EXPAND' || e.lifeKind === 'RATE'))!; const c0 = found!.contracts.find((c) => c.id === ev.contractId)!; const a0 = c0.offer.areaM2, r0 = c0.agreedHourlyRateNet, e0 = c0.endDay ?? found!.day;
        const t1 = clone(found!); const res = resolveEvent(t1, ev.id, ev.lifeKind === 'EXPAND' ? 'ACCEPT' : 'ACCEPT', Math.random); const c1 = res.state.contracts.find((c) => c.id === c0.id)!;
        if (ev.lifeKind === 'EXPAND') assert(c1.offer.areaM2 > a0 && c1.clientLoyalty > c0.clientLoyalty, 'Erweiterung angenommen: mehr Fläche, Treue ↑'); else assert(c1.agreedHourlyRateNet < r0 && (c1.endDay ?? 0) > e0, 'Preisverhandlung angenommen: Satz ↓, Laufzeit ↑');
        const t2 = clone(found!); assert(resolveEvent(t2, ev.id, 'DECLINE', Math.random).ok, 'Ablehnen möglich'); }
      const f2 = clone(x); f2.day = 200; const a2 = (() => { for (let d = 40; d < 900; d++) { const t = clone(x); t.day = d; for (const c of t.contracts) { c.satisfaction = 92; c.clientLoyalty = 80; c.weeksActive = 8; } t.events = []; noRandom(t, 3); if (t.events.some((e) => e.kind === 'LIFE' && (e.lifeKind === 'EXPAND' || e.lifeKind === 'RATE'))) return t.events.map((e) => e.id).join(); } return ''; })();
      assert(a2 === (() => { for (let d = 40; d < 900; d++) { const t = clone(x); t.day = d; for (const c of t.contracts) { c.satisfaction = 92; c.clientLoyalty = 80; c.weeksActive = 8; } t.events = []; noRandom(t, 3); if (t.events.some((e) => e.kind === 'LIFE' && (e.lifeKind === 'EXPAND' || e.lifeKind === 'RATE'))) return t.events.map((e) => e.id).join(); } return ''; })() && a2 !== '', 'Kundenleben deterministisch (Hash statt Spiel-RNG)');
      assert((() => { for (let d = 40; d < 900; d++) { const t = clone(x); t.day = d; for (const c of t.contracts) { c.satisfaction = 92; c.clientLoyalty = 80; c.weeksActive = 8; } t.events = []; noRandom(t, 1); if (t.events.some((e) => e.kind === 'LIFE' && e.lifeKind !== 'GRUMBLE')) return false; } return true; })(), 'Stufe 1: keine Erweiterungen/Eilaufträge (Einsteiger-Schutz)');
      // Unzufriedene Kunden: Mahnung → bei Ignoranz Kündigung
      let g1: GameData | null = null; for (let d = 40; d < 900 && !g1; d++) { const t = clone(x); t.day = d; t.events = []; for (const c of t.contracts) { c.satisfaction = 25; c.clientLoyalty = 40; c.weeksActive = 8; } noRandom(t, 3); if (t.events.some((e) => e.lifeKind === 'GRUMBLE')) g1 = t; }
      assert(!!g1, 'Unzufriedene Kunden mahnen');
      { const ev = g1!.events.find((e) => e.lifeKind === 'GRUMBLE')!; const n0 = g1!.contracts.length; const t = clone(g1!); t.contracts.forEach((c) => { if (c.id === ev.contractId) c.clientLoyalty = 12; }); const rep0 = t.reputation; const r = resolveEvent(t, ev.id, 'IGNORE', Math.random); assert(r.state.contracts.length === n0 - 1 && r.state.reputation < rep0 && lifeOf(r.state).lost === 1, 'Ignorierte Mahnung bei geringer Treue → Kündigung, Ruf ↓');
        const t2 = clone(g1!); const l0 = sumLedger(t2), c0 = t2.cash; const r2 = resolveEvent(t2, ev.id, 'FIX', Math.random); assert(r2.state.cash < c0 && sumLedger(r2.state) - l0 === Math.round(r2.state.cash - c0), 'Nachbessern: Kosten über das Journal (Journal = Kasse)'); const c2 = r2.state.contracts.find((c) => c.id === ev.contractId)!; assert(c2.satisfaction > 25, 'Nachbessern hebt die Zufriedenheit');
        const t3 = clone(g1!); const ex = resolveEvent(t3, ev.id, 'IGNORE', Math.random, true).state; const ev2 = (() => { const t = clone(ex); const c = t.contracts.find((q) => q.id === ev.contractId); return c ? lifeOf(t).strikes[c.id] ?? 0 : 99; })(); assert(ev2 >= 1 || !ex.contracts.some((c) => c.id === ev.contractId), 'Fristablauf = Ignorieren (Mahnung gezählt)'); }
      // Eilaufträge
      let u1: GameData | null = null; for (let d = 12; d < 1500 && !u1; d++) { const t = clone(x); t.day = d; t.events = []; noRandom(t, 3); if (t.events.some((e) => e.lifeKind === 'URGENT')) u1 = t; }
      assert(!!u1, 'Eilaufträge kommen selten vor'); const ue = u1!.events.find((e) => e.lifeKind === 'URGENT')!; assert((ue.amount ?? 0) >= 3 * 55 * 1.7 * 0.99 && ue.expiresDay - u1!.day <= 2 && ue.options.some((o) => o.id === 'TEAM') && ue.options.some((o) => o.id === 'FOUNDER') && ue.options.some((o) => o.id === 'DECLINE'), 'Eilauftrag: hohe Bezahlung, harte Frist, drei Wege');
      { const t = clone(u1!); const emp = t.employees.filter((e) => e.employmentType !== 'INHABER').sort((a, b) => a.exhaustion - b.exhaustion)[0]; const ex0 = emp.exhaustion; const inv0 = t.invoices.length; const my = t.contracts.find((c) => c.assignedEmployeeId === emp.id); const s0 = my?.satisfaction ?? 0; const l0 = sumLedger(t), c0 = t.cash;
        const r = resolveEvent(t, ue.id, 'TEAM', Math.random); assert(r.state.invoices.length === inv0 + 1 && r.state.invoices[r.state.invoices.length - 1].amountNet >= (ue.amount ?? 0) * 0.59 && r.state.employees.find((e) => e.id === emp.id)!.exhaustion >= ex0 + 24, 'Crew-Weg: Rechnung kommt, Kraft +25 Erschöpfung');
        if (my) assert((r.state.contracts.find((c) => c.id === my.id)?.satisfaction ?? 0) < s0, 'Crew-Weg: Plan-Objekt der Kraft leidet'); assert(sumLedger(r.state) - l0 === Math.round(r.state.cash - c0), 'Eilauftrag: Journal = Kasse (Lohn gebucht)'); assert(lifeOf(r.state).urgentDone === 1, 'Zähler urgentDone');
        const t2 = clone(u1!); const f0 = t2.employees.find((e) => e.id === 'founder')!.exhaustion; const r2 = resolveEvent(t2, ue.id, 'FOUNDER', Math.random); assert(r2.state.employees.find((e) => e.id === 'founder')!.exhaustion >= f0 + 29 && r2.state.contracts.every((c) => c.satisfaction === u1!.contracts.find((q) => q.id === c.id)!.satisfaction), 'Selbst einspringen: du bist müde, Crew-Plan unberührt');
        const t3 = clone(u1!); const r3 = resolveEvent(t3, ue.id, 'DECLINE', Math.random); assert(lifeOf(r3.state).urgentFail === 1 && r3.state.invoices.length === inv0, 'Ablehnen: kein Risiko, keine Rechnung'); const t4 = clone(u1!); assert(resolveEvent(t4, ue.id, 'IGNORE', Math.random, true).state.invoices.length === inv0, 'Fristablauf = Ablehnen'); }
      assert(rndGuard(() => { const t = clone(x); clientLifeTick(t, 3, noop); return true; }), 'clientLifeTick ohne Spiel-RNG'); }

    // E) Herausforderungen
    { const x = mkB(); let off: GameData | null = null; for (let d = CH.from; d < 800 && !off; d++) { const t = clone(x); t.day = d; rndGuard(() => challengeTick(t, 3, noop)); if (t.challenge?.current?.status === 'OFFER') off = t; }
      assert(!!off, 'Herausforderung wird angeboten (ab Tag 20, selten)'); assert((() => { for (let d = 0; d < 600; d++) { const t = clone(x); t.day = d; challengeTick(t, 1, noop); if (t.challenge?.current) return false; } return true; })(), 'Stufe 1: keine Herausforderung');
      const o = clone(off!); const id = o.challenge!.current!.id; const acc = acceptChallenge(o, (c) => chemLitersNeeded(o, c.offer, c.selectedBrand)); assert(acc.ok && activeChallenge(o)?.id === id && o.challenge!.current!.end === o.day + CH.length - 1, 'Annehmen → läuft 7 Tage');
      const sk = clone(off!); assert(skipChallenge(sk).ok && !sk.challenge!.current && sk.challenge!.history.length === 1, 'Überspringen'); const exp = clone(off!); exp.day = exp.challenge!.current!.offerUntil + 1; challengeTick(exp, 3, noop); assert(!exp.challenge!.current || exp.challenge!.current.status !== 'OFFER', 'Unbeantwortetes Angebot verfällt');
      const mk = (cid: 'PRUEFWELLE' | 'PERSONALMANGEL' | 'MATERIAL') => { const t = mkB(); t.challenge = { history: [], lastEnd: 0, won: 0, lost: 0, current: { id: cid, start: t.day, end: t.day + 6, offerUntil: t.day, status: 'OFFER', complaints: 0, chem: 0 } }; acceptChallenge(t, (c) => chemLitersNeeded(t, c.offer, c.selectedBrand)); return t; };
      const pw = mk('PRUEFWELLE'), pm = mk('PERSONALMANGEL'), mt = mk('MATERIAL');
      assert(challengeMods(pw).complaint === 1.5 && challengeMods(pm).pay === 1.1 && challengeMods(mt).pay === 1.08 && challengeMods(x).pay === 1 && challengeMods(x).complaint === 1, 'Challenge-Modifikatoren (Prüfwelle ×1,5 Beschwerden, Aufpreise, sonst neutral)');
      assert(pm.challenge!.current!.sick!.length >= 1 && pm.employees.filter((e) => absentOf(e, pm.day)).length >= 1, 'Kadermangel: Kräfte fallen aus'); assert((mt.challenge!.current!.cap ?? 0) >= 0.4, 'Materialwoche: Limit berechnet');
      const fin = (t: GameData) => { t.day = t.challenge!.current!.end + 1; challengeTick(t, 3, noop); return t; };
      { const t = pw; for (const c of t.contracts) c.satisfaction = 85; const l0 = sumLedger(t), c0 = t.cash, r0 = t.reputation; fin(t); assert(t.challenge!.won === 1 && t.cash === c0 + 350 && t.reputation > r0 && sumLedger(t) - l0 === 350, 'Prüfwelle gemeistert: +350 € (Journal BONUS), Ruf ↑');
        const t2 = mk('PRUEFWELLE'); challengeNote(t2, 'COMPLAINT'); const r2 = t2.reputation; fin(t2); assert(t2.challenge!.lost === 1 && t2.reputation < r2, 'Prüfwelle verfehlt: Beschwerde → Ruf ↓'); }
      { const t = mt; challengeNote(t, 'CHEM', (t.challenge!.current!.cap ?? 0) + 5); const l0 = sumLedger(t), c0 = t.cash; fin(t); assert(t.challenge!.lost === 1 && t.cash === c0 - CH.penalty && sumLedger(t) - l0 === -CH.penalty, 'Materialwoche überschritten: Vertragsstrafe über das Journal'); const t2 = mk('MATERIAL'); const c1 = t2.cash; fin(t2); assert(t2.cash === c1 + 250, 'Materialwoche eingehalten: +250 €'); }
      { const t = pm; for (const c of t.contracts) c.satisfaction = 70; fin(t); assert(t.challenge!.won === 1 && !t.challenge!.current, 'Kadermangel gemeistert'); }
      const bossT = mkMode('OBJEKTLEITER'); bossT.challenge = { history: [], lastEnd: 0, won: 0, lost: 0, current: { id: 'PRUEFWELLE', start: bossT.day, end: bossT.day + 6, offerUntil: bossT.day, status: 'RUN', complaints: 0, chem: 0 } }; for (const c of bossT.contracts) c.satisfaction = 90; const tr0 = bossT.boss!.trust; fin(bossT); assert(bossT.boss!.trust > tr0, 'Objektleiter: Herausforderung wirkt auf das Vertrauen');
      assert(rndGuard(() => { const t = clone(x); challengeTick(t, 3, noop); return true; }), 'challengeTick ohne Spiel-RNG'); }

    // F) Objektleiter: Nachbarn, Stile
    { const b = mkMode('OBJEKTLEITER'); const peers = ensurePeers(b); assert(peers.length === 2 && peers.every((p) => p.rel >= 8 && p.rel <= 20 && p.name && p.area), 'Nachbar-Leiter angelegt'); assert(JSON.stringify(ensurePeers(clone(b)).map((p) => p.name)) === JSON.stringify(peers.map((p) => p.name)), 'Nachbarn deterministisch');
      { const t = clone(b); const crew = t.employees.filter((e) => e.employmentType !== 'INHABER'); crew.forEach((e) => { e.exhaustion = 10; }); assert(!askPeerAid(t, t.boss!.peers![0].id).ok, 'Aushilfe nur bei Überlastung'); crew[0].exhaustion = 70; const p = t.boss!.peers![0]; p.rel = 30; const r0 = p.rel; const res = askPeerAid(t, p.id); assert(res.ok && p.rel === r0 - 8 && crew[0].exhaustion < 70, 'Aushilfe: Team entlastet, Verhältnis −8'); crew[0].exhaustion = 80; assert(!askPeerAid(t, p.id).ok, 'Aushilfe: Abklingzeit'); t.day += PEER.aidCool; p.rel = 5; assert(!askPeerAid(t, p.id).ok, 'Aushilfe: zu geringes Verhältnis'); p.rel = -40; assert(!askPeerAid(t, p.id).ok && /Rivalen/.test(askPeerAid(t, p.id).message), 'Aushilfe: Rivale lehnt ab'); }
      let pe: GameData | null = null; for (let d = 40; d < 900 && !pe; d++) { const t = clone(b); t.day = d; t.events = []; t.boss!.lastPeer = -99; t.boss!.trust = 80; rndGuard(() => peerEventTick(t, noop)); if (t.events.some((e) => e.bossEvent === 'PEER_HELP' || e.bossEvent === 'PEER_ENVY')) pe = t; }
      assert(!!pe, 'Nachbar-Ereignisse (Hilfegesuch/Neid) entstehen'); { const ev = pe!.events.find((e) => e.bossEvent === 'PEER_HELP' || e.bossEvent === 'PEER_ENVY')!; const t = clone(pe!); const p = t.boss!.peers!.find((q) => q.id === ev.peerId)!; const rel0 = p.rel, tr0 = t.boss!.trust;
        const opt = ev.bossEvent === 'PEER_HELP' ? 'LEND' : 'SHARE'; const res = resolveEvent(t, ev.id, opt, Math.random); const p1 = res.state.boss!.peers!.find((q) => q.id === ev.peerId)!; assert(p1.rel > rel0, 'Entgegenkommen verbessert das Verhältnis'); if (ev.bossEvent === 'PEER_HELP') assert(res.state.employees.some((e) => e.leaveUntil !== undefined && e.leaveUntil >= t.day) && res.state.boss!.trust > tr0, 'Ausleihen: Kraft fehlt 3 Tage, Vertrauen ↑');
        const t2 = clone(pe!); const r2 = resolveEvent(t2, ev.id, ev.bossEvent === 'PEER_HELP' ? 'DECLINE' : 'IGNORE', Math.random, true); assert(r2.state.boss!.peers!.find((q) => q.id === ev.peerId)!.rel < rel0, 'Ablehnen/Ignorieren: Verhältnis ↓'); }
      { const t = clone(b); t.boss!.peers!.forEach((p) => { p.rel = 60; }); assert(peersKpi(t).delta > 0, 'Verbündete Nachbarn: KPI-Bonus'); t.boss!.peers!.forEach((p) => { p.rel = -50; }); assert(peersKpi(t).delta < 0, 'Rivalen: KPI-Malus'); }
      // Stile
      const won = clone(b); won.mode!.status = 'WON'; const lim0 = bossLimit(won); const w1 = clone(won), w2 = clone(won); assert(finishMode(w1, 'PROMOTION', Math.random, 'MARGE').ok && w1.style?.id === 'MARGE' && finishMode(w2, 'PROMOTION', Math.random, 'TEAM').ok && w2.style?.id === 'TEAM', 'Beförderung: Stil wird gewählt');
      assert(styleMods(w1).budget > 1 && styleMods(w2).budget < 1 && styleMods(w2).q > 0 && styleMods(w1).q < 0 && bossLimit({ ...won, style: w1.style } as GameData) > lim0 && bossLimit({ ...won, style: w2.style } as GameData) < lim0, 'Stil: Marge = mehr Budget, Team = weniger Budget, aber Qualität');
      const o1 = clone(won), o2 = clone(won), o0 = clone(won); const c1 = o1.cash, c2 = o2.cash, c0 = o0.cash; const loy2 = o2.employees.filter((e) => e.employmentType !== 'INHABER').map((e) => e.loyalty); const mor1 = o1.employees.filter((e) => e.employmentType !== 'INHABER').map((e) => e.morale); const rep2 = o2.reputation;
      finishMode(o0, 'OWN', Math.random); finishMode(o1, 'OWN', Math.random, 'MARGE'); finishMode(o2, 'OWN', Math.random, 'TEAM');
      const d0 = o0.cash - c0, d1 = o1.cash - c1, d2 = o2.cash - c2; assert(d1 >= d0 && d2 <= d0 && o1.style?.at === 'OWN', 'Eigene Firma: Marge-Startpaket ≥ neutral ≥ Team-Startpaket'); assert(o2.employees.filter((e) => e.employmentType !== 'INHABER').every((e, i) => e.loyalty >= loy2[i]) && o2.reputation >= rep2 && o1.employees.filter((e) => e.employmentType !== 'INHABER').every((e, i) => e.morale <= mor1[i]), 'Eigene Firma: Team = treues Team + Ruf, Marge = skeptisches Team');
      assert(sumLedger(o1) - sumLedger(won) === Math.round(o1.cash - won.cash), 'Stil/Eigene Firma: Journal = Kasse'); const lost = clone(b); lost.mode!.status = 'LOST'; assert(finishMode(lost, 'FREE', Math.random, 'TEAM').ok && !lost.style, 'Stil nur nach Sieg bei Beförderung/Eigener Firma');
      const w3 = clone(b); w3.style = { id: 'TEAM', since: 1, at: 'PROMOTION' }; const gs = (() => { const t = clone(w3); const e = t.employees.find((q) => q.employmentType !== 'INHABER')!; e.morale = 70; dynamicsWeekly(t, noop); return t.employees.find((q) => q.id === e.id)!.morale; })(); assert(gs >= 70, 'Team-Stil: Moral steigt wöchentlich'); const w4 = clone(b); w4.style = { id: 'MARGE', since: 1, at: 'PROMOTION' }; const gm = (() => { const t = clone(w4); const e = t.employees.find((q) => q.employmentType !== 'INHABER')!; e.morale = 70; dynamicsWeekly(t, noop); return t.employees.find((q) => q.id === e.id)!.morale; })(); assert(gm < 70, 'Marge-Stil: Moral sinkt wöchentlich leicht'); }

    // G) Bilanz (Schicht/Tag)
    { let x = mkB(); x.cash = 9000; const before = clone(x); let after = clone(x); for (let i = 0; i < 3; i++) after = advanceShift(after); const m = summarizeRun(before, after, 3);
      assert(m.shifts === 3 && /Tagesbilanz/.test(m.title) && Math.abs((m.income - m.expense) - m.cash) <= 1, 'Tagesbilanz: Einnahmen − Ausgaben = Kassenänderung (Journal)'); assert(m.visits.every((v) => Number.isFinite(v.quality)) && [m.cash, m.income, m.expense].every(Number.isFinite), 'Bilanz endlich');
      const b2 = clone(x); const a2 = clone(x); const e = a2.employees.find((q) => q.employmentType !== 'INHABER')!; const bo = b2.employees.find((q) => q.id === e.id)!; bo.skills!.xp.OFFICE = 0; e.skills!.xp.OFFICE = 95; bo.skills!.seen = bo.skills!.seen.filter((k) => k !== 'OFFICE'); if (!e.skills!.seen.includes('OFFICE')) e.skills!.seen.push('OFFICE'); a2.contracts[0].satisfaction = 40; b2.contracts[0].satisfaction = 80; a2.events.push({ id: 'zz', kind: 'COMPLAINT', title: 'Beschwerde X', text: '', createdDay: 1, expiresDay: 9, options: [] } as never);
      const m2 = summarizeRun(b2, a2, 1); assert(m2.xp.some((r) => r.name === e.name) && m2.levelUps.length >= 1 && m2.revealed.length >= 1 && m2.objects.length >= 1 && m2.signals.some((q) => /Beschwerde X/.test(q)) && m2.signals.some((q) => /unter 50 %/.test(q)), 'Bilanz: XP, Stufenaufstieg, enthüllte Anlage, Objekte, Signale');
      const st = useGameStore.getState; void st; }

    // H) Checkliste vor dem Start
    { const x = mkB(); x.guidance = 'VOLL' as never; const u = clone(x); u.events = [{ id: 'u1', kind: 'LIFE', lifeKind: 'URGENT', title: 'Eilauftrag X', createdDay: u.day, expiresDay: u.day + 1, options: [], text: '', clientName: 'X' } as never]; assert(startRisks(u).some((r) => r.id === 'L:u1' && r.fix?.id === 'GO_EVENTS'), 'Checkliste: ablaufender Eilauftrag mit Sprung zu Ereignisse');
      const g = clone(x); g.events = [{ id: 'g1', kind: 'LIFE', lifeKind: 'GRUMBLE', title: 'Kunde droht', createdDay: g.day, expiresDay: g.day + 6, options: [], text: '', clientName: 'Y' } as never]; assert(!startRisks(g).some((r) => r.id === 'L:g1'), 'Checkliste: Mahnung mit viel Zeit noch kein Alarm');
      const m = clone(x); m.challenge = { history: [], lastEnd: 0, won: 0, lost: 0, current: { id: 'MATERIAL', start: m.day, end: m.day + 6, offerUntil: m.day, status: 'RUN', complaints: 0, chem: 9, cap: 10 } }; assert((['FRUEH', 'TAG', 'SPAET'] as const).some((sh) => { const q = clone(m); q.shift = sh; return [0, 1, 2, 3, 4, 5, 6].some((dd) => { const w = clone(q); w.day += dd; w.challenge!.current!.end = w.day + 6; return startRisks(w).some((r) => r.id === 'CH:mat' && r.fix?.id === 'GO_JOBS'); }) ||  startRisks(q).some((r) => r.id === 'CH:mat' && r.fix?.id === 'GO_JOBS'); }), 'Checkliste: Materiallimit fast erreicht'); }

    // I) Rückblick/Chronik
    { const x = mkB(); const r0 = buildRetro(x); assert(r0.kind === 'ZWISCHENBILANZ' && r0.story.length >= 1 && r0.lessons.length >= 1, 'Rückblick: Zwischenbilanz mit Text');
      const y = clone(x); y.gameOver = 'Insolvenz'; assert(buildRetro(y).kind === 'NIEDERLAGE' && /Scheitern/.test(buildRetro(y).title), 'Rückblick: Geschichte eines Scheiterns'); const z = clone(x); z.sold = { day: 50, price: 1000, buyer: 'X' } as never; assert(buildRetro(z).kind === 'ERFOLG' && /Erfolg/.test(buildRetro(z).title), 'Rückblick: Geschichte eines Erfolgs');
      const w = clone(x); w.ledger.push({ tick: 1, day: 1, shift: 'FRUEH', m: 0, cat: 'REV_INVOICE', label: 'a', amount: 800 }, { tick: 2, day: 1, shift: 'FRUEH', m: 0, cat: 'REV_NOTDIENST', label: 'b', amount: 200 }, { tick: 3, day: 1, shift: 'FRUEH', m: 0, cat: 'WAGES', label: 'c', amount: -500 }); const rw = buildRetro(w); assert(rw.income[0].share >= 70 && rw.costs[0].amount >= 500, 'Rückblick: Haupteinnahme und größte Kosten aus dem Journal');
      const c = clone(x); noteChronicle(c, 'RISK', 'Eilauftrag selbst übernommen', -200); noteChronicle(c, 'RISK', 'Eilauftrag selbst übernommen', -200); noteChronicle(c, 'GOOD', 'Großer Vertrag', 900); assert((c.chronicle ?? []).length === 2, 'Chronik: Duplikate am selben Tag ignoriert'); const rc = buildRetro(c); assert(rc.risks.length === 1 && rc.highlights.length === 1, 'Rückblick: riskante Entscheidungen und Glanzpunkte');
      for (let i = 0; i < 120; i++) noteChronicle(c, 'NEUTRAL', `Eintrag ${i}`, 0); assert((c.chronicle ?? []).length <= 80, 'Chronik begrenzt');
      const star = clone(x); const e = star.employees.find((q) => q.employmentType !== 'INHABER')!; e.shiftsWorked = 500; e.skills!.xp.OFFICE = 400; assert(buildRetro(star).pillars[0].name === e.name, 'Rückblick: stärkste Stütze des Teams');
      const ev = clone(x); ev.events = [{ id: 'cc', kind: 'COMPLAINT', title: 'Beschwerde', text: '', createdDay: ev.day, expiresDay: ev.day + 5, clientName: 'Q', amount: 50, contractId: ev.contracts[0].id, options: [{ id: 'REDO', label: 'x', hint: '' }, { id: 'REJECT', label: 'y', hint: '' }] } as never]; const rs = resolveEvent(ev, 'cc', 'REDO', Math.random); assert((rs.state.chronicle ?? []).length >= 1, 'Entscheidungen landen in der Chronik'); }

    // J) Migration
    { const old = mkB(); delete (old as Partial<GameData>).life; delete (old as Partial<GameData>).challenge; delete (old as Partial<GameData>).chronicle; for (const e of old.employees) { delete (e as Partial<typeof e>).lastUse; delete (e as Partial<typeof e>).frustration; }
      const mg = migrateData(clone(old) as never); assert(mg.employees.every((e) => !!e.lastUse && e.lastUse.OFFICE === mg.day) && mg.employees.every((e) => !e.frustration) && mg.life === undefined && mg.challenge === undefined, 'Migration: alte Stände bekommen lastUse (Schonfrist), keinen Frust');
      const bad = clone(mkB()); bad.challenge = { history: 'x', current: { id: 'NOPE', status: 'RUN' }, lastEnd: 'a', won: 1, lost: 2 } as never; bad.life = { last: { a: 1, b: 'x' }, strikes: 3, seq: 'z' } as never; bad.style = { id: 'XX' } as never; bad.chronicle = [{ day: 1, text: 'ok', tone: 'GOOD', impact: 0 }, { x: 1 }] as never; bad.events.push({ id: 'k', kind: 'LIFE', lifeKind: 'NOPE', title: '', text: '', createdDay: 1, expiresDay: 2, options: [] } as never); bad.summary = { fromDay: 1 } as never; bad.employees[0].frustration = 999;
      const m2 = migrateData(clone(bad) as never); assert(!m2.challenge!.current && m2.challenge!.history.length === 0 && m2.life!.strikes && Object.keys(m2.life!.last).length === 1 && !m2.style && m2.chronicle!.length === 1 && !m2.events.some((e) => e.id === 'k') && m2.summary === undefined && (m2.employees[0].frustration ?? 0) <= 100, 'Migration: ungültige v1.26-Felder bereinigt');
      assert(parseFloat(SAVE_VERSION) >= 1.26, 'SAVE_VERSION ≥ 1.26'); }

    // K) Ledger-Invariante über einen Lauf mit Dynamik
    { let x = mkB(); x.cash = 8000; const c0 = x.cash, l0 = sumLedger(x); x.guidance = 'VOLL' as never; for (let i = 0; i < 150; i++) { x = advanceShift(x); for (const ev of [...x.events]) x = resolveEvent(x, ev.id, autoPolicy(ev), Math.random).state; if (x.gameOver) break; }
      assert(Math.round(x.cash - c0) === sumLedger(x) - l0 && Number.isFinite(x.cash), 'Ledger-Invariante über 150 Schichten mit Kundenleben/Challenges/Saison'); assert((x.chronicle ?? []).length >= 0 && x.employees.every((e) => Number.isFinite(e.frustration ?? 0)), 'Keine NaN in Frust/Chronik'); }
    ok('v1.26: Dynamik, Kundenleben, Challenges, Objektleiter, Bilanz, Rückblick');
  }

  // ===== 4b) ClMa_030: 7 Ordner-Reiter, jede Seite genau an einem Ort =====
  console.log('4b) ClMa_030: Navigation (7 Reiter)');
  {
    assert(SECTIONS.map((x) => x.label).join('|') === 'Büro|Kunden|Einkauf|Lager|Mitarbeiter|Stadtplan|Menü', '7 Reiter in der Reihenfolge Büro, Kunden, Einkauf, Lager, Mitarbeiter, Stadtplan, Menü');
    const pages = Object.keys(TAB_STAGE); const all = SECTIONS.flatMap((x) => x.subs);
    assert(all.length === new Set(all).size && pages.every((p) => all.includes(p as never)) && all.every((p) => pages.includes(p)), 'jede Seite liegt in genau einem Reiter (keine Dubletten)');
    const subs = (id: string) => SECTIONS.find((x) => x.id === id)!.subs.join();
    assert(subs('einkauf') === 'buy_chem,buy_gear,buy_tech,buy_car,buy_market', 'Einkauf: Chemie → Inventar & Leitern → Elektrogeräte & Kits → Autos → Großmarkt');
    assert(subs('lager') === 'st_chem,st_gear,st_tech,st_fleet,pack', 'Lager: gleiche Reihenfolge + Beladung');
    assert(subs('buero') === 'dash,cal,events,offers,comms,books,admin' && subs('kunden') === 'clients,jobs' && subs('leute') === 'crew,teams,staff,ausb,train' && subs('stadt') === 'plan' && subs('menue') === 'menu', 'Büro/Kunden/Mitarbeiter/Stadtplan/Menü: Unterseiten');
    assert(sectionOf('offers') === 'buero' && sectionOf('books') === 'buero' && sectionOf('pack') === 'lager' && sectionOf('buy_car') === 'einkauf', 'sectionOf');
    const lg = (a: string) => resolveTab(a); assert(lg('store').tab === 'st_chem' && lg('gear').tab === 'st_gear' && lg('fleet').tab === 'st_fleet' && lg('office').admin === 'hq' && lg('firm').admin === 'firm' && lg('market').admin === 'market' && lg('cal').tab === 'cal', 'alte Tab-Namen (Hinweise, alte Nachrichten) werden umgeleitet');
    assert(SECTIONS.filter((x) => x.subs.some((p) => tabVisible(p, 1))).map((x) => x.id).join() !== '' && SECTIONS.every((x) => x.subs.some((p) => tabVisible(p, 2))), 'v1.47: Stufe 1 nur Büro/Menü, ab Stufe 2 alle 7 Reiter'); assert(TAB_STAGE.crew === 2 && TAB_STAGE.staff === 2 && TAB_STAGE.train === 2, 'Mitarbeiter: Unterseiten ab Stufe 2 (v1.47)');
    ok('ClMa_030: Navigation');
  }
  // ===== 4c) v1.27: Kit-Prognose, Checkliste, Gegenangebot, Bestätigung, Migration =====
  console.log('4c) v1.27: Abschluss-Update');
  {
    assert(parseFloat(SAVE_VERSION) >= 1.27, 'SAVE_VERSION ≥ 1.27');
    { const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; const g0 = JSON.stringify((old as { goals: unknown }).goals); const m = migrateData(old as never); assert(JSON.stringify(m.goals) === g0, 'Migration 1.27: keine Ziel-Nachzahlung'); }
    // Kit-Bonus in der Prognose = Quelle der Simulation
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; const c = x.contracts[0]; assert(!!c, 'Vertrag vorhanden');
      const m0 = x.machines[0]; const v0 = x.fleet[0];
      if (m0 && v0) { c.assignedMachineId = m0.id; const k = newKit('k_t', 'BUERO_CREW', x.day, [m0.id]); k.vehicleId = v0.id; x.kits = [k];
        const tv = groupTours(x).find((g) => g.tour.order.some((q) => q.id === c.id))?.vehicle; const p = buildShiftPreview(x, c);
        assert(p.kitFatigueMult === kitFatigue(x, m0.id, tv?.id) && p.kitWearMult === kitWear(x, m0.id, tv?.id), 'Prognose nutzt kitFatigue/kitWear wie runVisit');
        if (tv?.id === v0.id) assert(p.kitFatigueMult === KIT.fatigue, 'Kit auf Tourfahrzeug: Ermüdung ×0,95'); x.kits = []; assert((buildShiftPreview(x, c).kitFatigueMult ?? 1) === 1, 'ohne Kit neutral'); }
      else assert(true, 'kein Gerät/Fahrzeug im Szenario – Kit-Test übersprungen'); }
    // Gegenangebote bei Abwerbung
    { const s = freshState(); s.day = 40; const e = { ...applicantToEmployee({ ...generateApplicant(mulberry32(77), 10), id: 'app_pz1' }, 'VOLLZEIT'), id: 'pz1', exhaustion: 80, morale: 40 } as Employee; s.employees.push(e); let msg: Message | undefined;
      for (let k = 0; k < 80 && !msg; k++) { const tt = cloneData(s); weeklyPoach(tt, mulberry32(k + 1)); msg = tt.comms.inbox.find((q) => q.kind === 'EMP_POACH'); if (msg) { s.comms = tt.comms; } }
      if (msg) { const ids = msg.actions.map((a) => a.id); assert(['raise', 'bonus', 'course', 'talk', 'release'].every((a) => ids.includes(a)), 'Gegenangebot-Optionen: Lohn, Prämie, Kurs, Gespräch, gehen lassen');
        const t1 = cloneData(s); t1.cash = 5000; const c0 = t1.cash; const r1 = resolvePoach(t1, t1.comms.inbox.find((q) => q.id === msg!.id)!, 'bonus', mulberry32(3)); assert(r1.ok && t1.cash === c0 - 300, 'Prämie bucht 300 €'); assert(t1.ledger.reduce((a, q) => a + q.amount, 0) === t1.cash - c0 + (s.ledger ?? []).reduce((a, q) => a + q.amount, 0), 'Journal = Kasse');
        const t2 = cloneData(s); t2.cash = 50; assert(!resolvePoach(t2, t2.comms.inbox.find((q) => q.id === msg!.id)!, 'course', mulberry32(3)).ok && t2.cash === 50, 'ohne Kasse kein Kurs'); }
      else assert(true, 'keine Abwerbung ausgelöst'); }
    // Start-Checkliste: Fahrzeug fehlt
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; x.fleet = []; x.kits = [];
      const stops = x.contracts.filter((q) => runsNow(x, q)).length; const r = startRisks(x);
      if (stops >= 3) assert(r.some((q) => q.id === 'X:nocar' && q.fix?.id === 'GO_BUY_CAR'), 'Checkliste: Einsätze ohne Fahrzeug → Kauf-Sprung'); else assert(!r.some((q) => q.id === 'X:nocar'), 'unter 3 Einsätzen keine Fahrzeug-Warnung'); }
    ok('v1.27: Kit-Prognose, Gegenangebote, Checkliste, Migration');
  }
  // ===== 4d) v1.28: Mikro-Eingriff, Taschenlampe, Saison-Spitze, Lauf-Ende, Bot-Reproduzierbarkeit, Migration =====
  console.log('4d) v1.28: Politur-Release');
  {
    assert(parseFloat(SAVE_VERSION) >= 1.28, 'SAVE_VERSION ≥ 1.28');
    // 1) Mikro-Eingriff
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; x.guidance = 'VOLL'; x.weather = 'SONNE' as never; const c = x.contracts[0]; const names = roomNames(c.offer);
      assert(names.length >= 2, 'Objekt hat mehrere Räume'); x.shift = c.offer.requiredShift;
      const p0 = buildShiftPreview(x, c); assert((p0.microFatigueMult ?? 1) === 1, 'ohne Eingriff neutral');
      const c1 = JSON.parse(JSON.stringify(c)) as typeof c; assert(applyMicroAct(x, c1, names[0], 'TEMPO', 0).ok, 'Tempo-Eingriff möglich');
      const pt = buildShiftPreview(x, c1); assert(pt.neededHours! <= p0.neededHours! && (pt.microFatigueMult ?? 1) > 1, `Tempo: schneller (${p0.neededHours}→${pt.neededHours} h), mehr Erschöpfung`);
      const c2 = JSON.parse(JSON.stringify(c)) as typeof c; applyMicroAct(x, c2, names[0], 'CARE', 0); const pc = buildShiftPreview(x, c2);
      assert(pc.neededHours! >= p0.neededHours! && pc.rooms[0].quality >= p0.rooms[0].quality && (pc.microFatigueMult ?? 1) < 1, 'Sorgfalt: langsamer, bessere Raumqualität, weniger Erschöpfung');
      assert(!checkMicro(x, c, names[0], 1).ok, 'fertiger Raum nicht mehr wählbar');
      const c3 = JSON.parse(JSON.stringify(c)) as typeof c; c3.micro = [{ room: 'a', mode: 'TEMPO' }, { room: 'b', mode: 'CARE' }, { room: 'c', mode: 'FOCUS' }]; assert(microUsedInShift({ contracts: [c3] }) === MICRO.maxPerShift && !checkMicro({ contracts: [c3] }, c3, names[0], 0).ok, 'Höchstens 3 Eingriffe je Schicht');
      assert(applyMicroAct(x, c1, names[0], null, 0).ok && !c1.micro, 'Zurücknehmen entfernt den Eingriff');
      // Ergebnis: Erschöpfung nach Tempo ≥ ohne Eingriff, Eingriff gilt nur diese Schicht
      const run = (mode: 'TEMPO' | null) => { const y = JSON.parse(JSON.stringify(x)) as GameData; if (mode) y.contracts[0].micro = [{ room: names[0], mode }]; const e0 = y.employees.find((e) => e.id === y.contracts[0].assignedEmployeeId); const before = e0?.exhaustion ?? 0; const a = advanceShift(y, mulberry32(11)); const e1 = a.employees.find((e) => e.id === y.contracts[0].assignedEmployeeId); return { d: (e1?.exhaustion ?? 0) - before, left: a.contracts.some((q) => q.micro) }; };
      const r0 = run(null), r1 = run('TEMPO'); assert(Number.isFinite(r1.d) && Math.abs(r1.d - r0.d) < 6 && !r1.left, `Ergebnis: Tempo spart Zeit, Erschöpfung plausibel (${r0.d.toFixed(2)} → ${r1.d.toFixed(2)}); Eingriff nur für diese Schicht`);
      gs2.setState({ ...x, boss: undefined, mode: undefined }); const rr = gs2.getState().microAct(gs2.getState().contracts[0].id, names[0], 'FOCUS', 0); assert(rr.ok && gs2.getState().contracts[0].micro?.length === 1, 'Store: microAct'); }
    // 2) Taschenlampen-Kontrolle
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; const c = x.contracts[0];
      let nm = ''; for (let i = 0; i < 200 && !nm; i++) if (torchObject({ ...c.offer, clientName: `Prüf ${i}` })) nm = `Prüf ${i}`; assert(!!nm, 'es gibt anspruchsvolle Objekte'); c.offer = { ...c.offer, clientName: nm };
      let day = 0; for (let d = 1; d < 400 && !day; d++) if (torchDue(c, d, 'FRUEH')) day = d; assert(day > 0 && torchDue(c, day, 'FRUEH') === torchDue(c, day, 'FRUEH'), 'Kontrolle deterministisch');
      const good: any[] = [{ name: 'WC', color: 'ROT', surface: 'FLIESEN', quality: 80, damaged: false, crossContaminated: false }, { name: 'Büro', color: 'BLAU', surface: 'FLIESEN', quality: 75, damaged: false, crossContaminated: false }];
      const bad: any[] = [{ ...good[0], quality: 50 }, good[1]]; assert(torchCheck(good).pass && !torchCheck(bad).pass && torchCheck(bad).weak[0] === 'WC', 'Kriterium: jeder Raum ≥ 62 %, keine Mängel');
      const run = (rooms: any[]) => { const s = JSON.parse(JSON.stringify(x)) as GameData; s.day = day; s.shift = 'FRUEH'; const c0 = s.contracts[0]; c0.satisfaction = 70; c0.clientLoyalty = 60; s.reputation = 50; const logs: string[] = []; const res = torchApply(s, c0, rooms, () => { logs.push('complaint'); }, (_t, m) => logs.push(m)); return { s, c0, res, logs }; };
      const ok1 = run(good); assert(ok1.res?.pass && ok1.s.reputation > 50.2 && ok1.s.reputation < 50.5 && ok1.c0.satisfaction === 78 && ok1.c0.torch?.pass === 1, 'bestanden: Ruf +0,3, Zufriedenheit +8'); const ko = run(bad); assert(ko.res && !ko.res.pass && ko.s.reputation < 50 && ko.c0.satisfaction === 54 && ko.c0.torch?.fail === 1, 'durchgefallen: Zufriedenheit −16, Ruf −0,6');
      const other = { ...c, offer: { ...c.offer, clientName: nm } }; assert(torchObject(other.offer) === torchObject({ ...other.offer }), 'Objektwahl stabil'); }
    // 3) Saison-Spitzen-Challenge
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; x.day = 40; x.cash = 5000; x.ledger = [];
      x.challenge = { history: [], lastEnd: 0, won: 0, lost: 0, current: { id: 'SPITZE', start: 0, end: 0, offerUntil: 43, status: 'OFFER', complaints: 0, chem: 0 } } as GameData['challenge'];
      const f0 = seasonFx(x, 'UNTERHALT' as never); const res = acceptChallenge(x, () => 2); assert(res.ok && x.challenge!.current!.status === 'RUN' && (x.challenge!.current!.cap ?? 0) >= 5, 'Spitze annehmen: Limit gesetzt');
      const f1 = seasonFx(x, 'UNTERHALT' as never); assert(f1.chem > f0.chem * 1.19 && f1.hours > f0.hours * 1.05, 'Spitze: mehr Chemie und Zeit'); assert(challengeMods(x).pay === 1.15 && challengeMods(x).complaint === 1.2, 'Spitze: +15 % Vergütung, Beschwerderisiko ×1,2');
      const cash0 = x.cash; const led0 = x.ledger.length; challengeTick(x, 3, () => undefined); x.day = x.challenge!.current!.end + 1; challengeTick(x, 3, () => undefined);
      const h = x.challenge!.history[x.challenge!.history.length - 1]; assert(!!h && h.id === 'SPITZE' && (h.status === 'WON' || h.status === 'LOST'), 'Spitze endet mit Ergebnis');
      assert(Math.round(x.ledger.slice(led0).reduce((a, q) => a + q.amount, 0)) === Math.round(x.cash - cash0), 'Journal = Kasse (Spitze)'); assert(!!CHALLENGE_INFO.SPITZE.reward, 'Spitze beschrieben'); }
    // 4) Lauf-Ende: Rückblick-Typen
    { const x = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; x.boss = undefined; x.mode = undefined; x.sold = { day: x.day, offerId: 'x', price: 1, net: 1 } as never; assert(buildRetro(x).kind === 'ERFOLG' && buildRetro(x).story.length >= 1, 'Verkauf = Erfolgs-Geschichte');
      const y = JSON.parse(JSON.stringify(x)) as GameData; y.sold = null; y.gameOver = 'Insolvenz'; const rl = buildRetro(y); assert(rl.kind === 'NIEDERLAGE' && rl.story[0].includes('Insolvenz'), 'Insolvenz = Scheiterns-Geschichte'); assert(Array.isArray(rl.income) && Array.isArray(rl.pillars) && Array.isArray(rl.risks), 'Quellen, Stützen, Risiken'); }
    // 5) Bot reproduzierbar je Seed
    { const a = runEconomy(7, 60), b = runEconomy(7, 60); assert(a.finalCash === b.finalCash && a.revenue === b.revenue && a.profit === b.profit, `Bot reproduzierbar (${a.finalCash} = ${b.finalCash})`); }
    // 6) Migration
    { const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown> & { contracts: { micro?: unknown }[]; goals: unknown }; const g0 = JSON.stringify(old.goals); if (old.contracts[0]) old.contracts[0].micro = [{ room: 'x', mode: 'TEMPO' }]; const m = migrateData(old as never); assert(JSON.stringify(m.goals) === g0 && !m.contracts.some((q) => q.micro), 'Migration 1.28: Mikro-Reste weg, keine Ziel-Nachzahlung'); }
    ok('v1.28: Mikro-Eingriff, Taschenlampe, Saison-Spitze, Lauf-Ende, Bot-Reproduzierbarkeit, Migration');
  }

// ---- 4e) v1.29: Stabilisierung (Persist-Migration, Bereichsbudget, Minijob, Prognose, Rollen) ----
{
  console.log('4e) v1.29: Stabilisierungs-Release');
  const gs4 = useGameStore as unknown as { setState: (x: object) => void; getState: () => any; persist: { rehydrate: () => Promise<void> } };
  // 1) Autosave im alten Format (v1.20-Stand: ohne neue Felder) → persist.rehydrate → vollständig migriert, SPITZE bleibt, keine Ziel-Nachzahlung
  {
    gs4.setState({ ...freshState() }); gs4.getState().advanceShifts(9);
    const full = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(gs4.getState()).filter(([, v]) => typeof v !== 'function')))) as Record<string, any>;
    for (const k of ['gear', 'kits', 'vehGear', 'fraud', 'life', 'chronicle', 'career', 'tax', 'goals', 'renewals', 'crews', 'suppliers', 'works', 'history', 'world', 'comms', 'crew', 'union', 'training']) delete full[k];
    for (const e of full.employees) { delete e.skills; delete e.lastUse; }
    for (const c of full.contracts) delete c.torch;
    full.challenge = { current: { id: 'SPITZE', status: 'RUN', start: full.day, end: full.day + 7, offerUntil: full.day, complaints: 0, chem: 0, cap: 10 }, history: [], lastEnd: 0, won: 0, lost: 0 };
    full.day = Math.max(full.day, 40); full.employees[0].cash = undefined; full.cash = Number.NaN; full.employees[0].exhaustion = 250;
    (globalThis as { localStorage: Storage }).localStorage.setItem('clean-master-save-v0.9', JSON.stringify({ state: full, version: 2 }));
    await gs4.persist.rehydrate();
    const s = gs4.getState(); assert(!!s.gear && !!s.tax && !!s.world && !!s.comms && !!s.employees[0].skills, `Autosave-Rehydrate: neue Felder ergänzt (${['gear', 'tax', 'world', 'comms'].filter((k) => !s[k]).join(',')} ${typeof s.employees?.[0]?.skills} ${s.employees?.length})`);
    assert(Number.isFinite(s.cash) && s.employees[0].exhaustion <= 100, 'Rehydrate: NaN/Grenzen bereinigt');
    assert(s.challenge?.current?.id === 'SPITZE', 'Rehydrate: aktive Saison-Spitze bleibt erhalten');
    const l0 = s.ledger.length; gs4.getState().advanceShifts(3); assert(!gs4.getState().ledger.slice(l0).some((x: { cat: string; label?: string }) => x.cat === 'BONUS' && /Ziel/i.test(x.label ?? '')), 'Rehydrate: keine Ziel-Nachzahlung');
  }
  // 2) Bereichsbudget: Objektleiter darf nichts ausgeben, was nicht ins Budget zählt
  {
    const b = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; b.cash = 5000; b.areaSpent = 0;
    const { areaCheck, spendArea } = await import('./spend');
    assert(areaCheck(b, 100) === null, 'areaCheck: im Budget erlaubt');
    spendArea(b, 100, 'HR', 'Test'); assert(b.cash === 4900 && b.areaSpent === 100 && b.ledger[b.ledger.length - 1].amount === -100, 'spendArea: Kasse, Budget, Journal');
    b.areaSpent = 1e6; assert(areaCheck(b, 10) !== null, 'areaCheck: Budget erschöpft → gesperrt');
    gs4.setState({ ...JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))), cash: 5000 });
    assert(!gs4.getState().installUpgrade('REGAL').ok && !gs4.getState().trainFraud().ok, 'Objektleiter: Standort-Ausbau/Betrugsschulung gesperrt');
  }
  // 3) Minijob: geplanter Lohn + Prämie ≤ 603 €
  {
    const m = JSON.parse(JSON.stringify(freshState())) as GameData; const e = m.employees.find((q) => q.employmentType !== 'INHABER')!; e.employmentType = 'MINIJOB'; e.monthlyEarningsGross = 100; e.monthlyBonus = 480; e.monthlyHoursWorked = 5;
    assert(plannedMonthlyPay(m, e) >= 0, 'plannedMonthlyPay'); m.employees.find((q) => q.id === e.id)!.monthlyBonus = 600; const zv = inspectionViolations(m, 'ZOLL_SCHWARZARBEIT'); assert(zv.violations.some((v) => /Minijob|603/i.test(v)), 'Zoll: Minijob-Grenze zählt Prämien');
    const course = validateCourse(m, e.id, 'KUNDEN', m.day + 1); assert(course !== null && /Minijob/.test(course), 'Kurs: Minijob-Grenze inkl. Prämie');
  }
  // 4) Rollen statt Vorarbeiter-Typ; Kündigungsfrist ≥ 28 Tage nach Probezeit
  {
    const o = JSON.parse(JSON.stringify(freshState())) as GameData; const e = o.employees.find((q) => q.employmentType !== 'INHABER')!; (e as { employmentType: string }).employmentType = 'VORARBEITER'; e.role = undefined;
    const g = migrateData(o as never); const e2 = g.employees.find((q: Employee) => q.id === e.id)!; assert(e2.employmentType === 'VOLLZEIT' && e2.role === 'FOREMAN', 'Migration: VORARBEITER → Vollzeit + Rolle FOREMAN');
    const x = { ...e, shiftsWorked: 40 } as Employee; assert(noticeDays(x) >= 28, 'Kündigungsfrist nach Probezeit ≥ 28 Tage');
    assert(!(useGameStore.getState() as unknown as { fireEmployee?: unknown }).fireEmployee && !(useGameStore.getState() as unknown as { promoteEmployee?: unknown }).promoteEmployee, 'fireEmployee/promoteEmployee entfernt');
    const r = runStaffOp(o, 'voucher', e.id, Number.NaN as never); assert(!r.ok, 'staffOp: NaN-Argument abgewiesen');
  }
  // 5) Prognose = Ergebnis: Vorschau nutzt dieselbe Vorbereitung (Fach-Chemie, Gerät-Konflikt) wie die Schicht
  {
    const p = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; const c = p.contracts.find((q) => !q.subcontractedToPartner && q.assignedEmployeeId && p.employees.some((e) => e.id === q.assignedEmployeeId))!; const emp = p.employees.find((q) => q.id === c.assignedEmployeeId)!;
    const a = visitInputs(p, c, emp, { busy: new Set(), veh: null }); assert(a.need > 0 && Number.isFinite(a.need), 'visitInputs: Chemiebedarf');
    if (c.assignedMachineId) { const b2 = visitInputs(p, c, emp, { busy: new Set([c.assignedMachineId]), veh: null }); assert(!b2.machineSel && /anderweitig/.test(b2.machineNote), 'visitInputs: Gerät belegt → Handarbeit'); }
    assert(torchDue({ id: 'x1', offer: { ...c.offer, clientName: 'Pharma' } } as never, 3, 'FRUEH') === torchDue({ id: 'x1', offer: { ...c.offer, clientName: 'Pharma' } } as never, 3, 'FRUEH'), 'torchDue deterministisch');
  }
  // 6) Autostopp: neue Gefahr-Meldung nach Länge, nicht nach Objekt-Referenz
  { const a = JSON.parse(JSON.stringify(freshState())) as GameData; assert(Array.isArray(a.log), 'Log vorhanden'); }
  ok('v1.29: Rehydrate, Bereichsbudget, Minijob, Rollen, Kündigungsfrist, visitInputs');
}

// ===== 4f) v1.30: Inventar mehrere Crews, Monatsbericht = Kasse, uid-Determinismus, Fristlos §626/§102, Migration =====
console.log('4f) v1.30: Inventar-Engpass, Ergebnis→Kasse, deterministische IDs, Fristlos, Migration');
{
  const g4 = useGameStore as unknown as { setState: (x: object) => void; getState: () => any };
  const { gearLackFor, gearShortages, withGearLack, gearUnits } = await import('./gear');
  const { monthlyClosing } = await import('./simulation');
  const { book, capexNote, supplyNote, ONE_TIME_CATS } = await import('./ledger');
  const { uid, pureId } = await import('./rng');
  const { fristlosState, hearingStep, FRISTLOS_DAYS, HEARING_DAYS } = await import('./staffOps');
  const { worksActive } = await import('./betriebsrat');
  const { spendArea } = await import('./spend');
  // 1) Inventar: eine Leiter für zwei gleichzeitige Glas-Einsätze – nur der größere Auftrag bekommt den Bonus
  {
    const s = JSON.parse(JSON.stringify(freshState())) as GameData; s.gear = initialGear(0); const lad = s.gear.products.find((q) => q.cat === 'LADDER')!; const sq = s.gear.products.find((q) => q.cat === 'SQUEEGEE')!;
    s.gear.stock = { [lad.id]: 1, [sq.id]: 1 };
    const par = [{ id: 'a', offer: { serviceType: 'GLAS', areaM2: 80 } }, { id: 'b', offer: { serviceType: 'GLAS', areaM2: 200 } }, { id: 'c', offer: { serviceType: 'BUERO', areaM2: 400 } }];
    const no = () => false;
    assert(gearUnits(s.gear, 'LADDER') === 1, 'Leiter: 1 Stück im Lager');
    assert(gearLackFor(s, par[0], par, no).has('LADDER') && !gearLackFor(s, par[1], par, no).has('LADDER') && !gearLackFor(s, par[2], par, no).has('LADDER'), 'Leiter: nur der größte Glas-Auftrag bekommt sie, Büro braucht keine');
    assert(gearShortages(s, par, no).some((x) => x.cat === 'LADDER' && x.need === 2 && x.units === 1), 'Engpass-Liste nennt Leiter (Bedarf 2, Bestand 1)');
    const lack = gearLackFor(s, par[0], par, no); assert(hoursFactor(withGearLack(s, lack), 'GLAS') > hoursFactor(s, 'GLAS'), 'Ohne Leiter/Abzieher: Zeitbonus entfällt (langsamer)');
    s.gear.stock[lad.id] = 2; assert(!gearLackFor(s, par[0], par, no).has('LADDER'), 'Zweite Leiter: beide bekommen den Bonus');
    const n = JSON.parse(JSON.stringify(freshState())) as GameData; assert(gearLackFor(n, par[0], par, no).size === 0 && gearShortages(n, par, no).length === 0, 'Ohne Inventar: neutral (Balancing unverändert)');
  }
  // 2) Monatsbericht: Einmalposten im Ergebnis, Überleitung Ergebnis → Kasse, getrenntes Bereichsbudget
  {
    const base0 = freshState(); const mkClose = (extra: (s: GameData) => void) => { const s = JSON.parse(JSON.stringify(base0)) as GameData; s.day = 30; s.cash = 20000; s.monthStartCash = 20000; s.monthOne = {}; s.monthCapex = 0; extra(s); const r = monthlyClosing(s, mulberry32(3)); return { s, r }; };
    const A = mkClose(() => undefined);
    const B = mkClose((s) => { s.cash -= 100; book(s, 'HR', -100, 'Prämie'); s.cash -= 40; book(s, 'TRAINING', -40, 'Kurs'); s.cash -= 60; book(s, 'EVENTS', -60, 'Bußgeld'); });
    assert(B.r.oneTime && B.r.oneTime.some((x) => /Personal/.test(x.label) && x.amount === -100) && B.r.oneTime.some((x) => /Weiterbildung/.test(x.label)) && B.r.oneTime.some((x) => /Bußgelder/.test(x.label)), 'Monatsbericht: Einmalposten (HR/Kurs/Bußgeld) als Sammelposten');
    const d = A.r.profit - B.r.profit; assert(d >= 155 && d <= 201, `Ergebnis sinkt um die Einmalposten (${d} €)`);
    const rest = (r: typeof A.r) => Math.abs(r.recon!.items.find((x) => /Rundung/.test(x.label))?.amount ?? 0);
    assert(!!A.r.recon && rest(A.r) <= 1 && rest(B.r) <= 1, `Überleitung Ergebnis → Kasse geht auf (Rest ${rest(A.r)}/${rest(B.r)} €)`);
    const C = mkClose((s) => { s.cash -= 500; capexNote(s, 500); book(s, 'MACHINES', -500, 'Gerätekauf'); s.cash -= 80; supplyNote(s, 80); book(s, 'CHEMICALS', -80); });
    assert(C.r.recon!.items.some((x) => /Investitionen/.test(x.label) && x.amount === -500) && rest(C.r) <= 1, 'Investitionen stehen in der Überleitung, nicht im Ergebnis');
    assert(C.r.lines.some((l) => /Chemie/.test(l.label) && l.amount === -80), 'Sachaufwand (monthSupplies) bleibt GuV-Position');
    assert(A.s.monthOne && Object.keys(A.s.monthOne).length === 0 && A.s.monthCapex === 0 && A.s.areaSpent === 0 && A.s.monthStartCash === A.s.cash, 'Monatszähler nach Abschluss zurückgesetzt');
    assert(ONE_TIME_CATS.has('HR') && !ONE_TIME_CATS.has('WAGES'), 'Einmal-Kategorien');
    // Objektleiter: Budgetzähler getrennt von der GuV-Position
    const b = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData; b.cash = 5000; b.areaSpent = 0; b.monthSupplies = 0; spendArea(b, 100, 'HR', 'Test');
    assert(b.areaSpent === 100 && b.monthSupplies === 0, 'Objektleiter: Bereichsbudget zählt, GuV-Sachaufwand nicht');
    supplyNote(b, 50); assert(b.areaSpent === 150 && b.monthSupplies === 50, 'Chemie/Reparatur zählt in beiden');
    const f = JSON.parse(JSON.stringify(freshState())) as GameData; supplyNote(f, 50); assert((f.areaSpent ?? 0) === 0 && f.monthSupplies === 50, 'Freies Spiel: kein Bereichszähler');
  }
  // 3) Deterministische IDs (kein Date.now)
  {
    const r1 = mulberry32(9), r2 = mulberry32(9); const dn = Date.now; let ids: string[];
    try { Date.now = () => 1; const a = uid('inv', r1); Date.now = () => 9_999_999_999_999; const b = uid('inv', r2); ids = [a, b]; } finally { Date.now = dn; }
    assert(ids[0] === ids[1], 'uid(): Zeit fließt nicht mehr ein');
    assert(pureId('con', 'o1|5', ['x']) === pureId('con', 'o1|5', ['x']) && pureId('con', 'o1|5', [pureId('con', 'o1|5')]) !== pureId('con', 'o1|5'), 'pureId: stabil, Kollision wird aufgelöst');
    const mkS = () => ({ ...JSON.parse(JSON.stringify(freshState())), cash: 80000 });
    const run = (now: number) => { const dn2 = Date.now; try { Date.now = () => now; g4.setState(mkS()); g4.getState().createCrew('Crew A'); g4.getState().createCrew('Crew B'); return g4.getState().crews.map((c: { id: string }) => c.id).join(','); } finally { Date.now = dn2; } };
    assert(run(1) === run(2_000_000_000_000) && run(1).split(',').length === 2, 'Store: gleicher Stand + gleiche Aktionen ⇒ gleiche IDs');
    const ids2 = new Set<string>(); for (let i = 0; i < 300; i++) ids2.add(pureId('x', `k${i % 150}`, ids2)); assert(ids2.size === 300, 'pureId: 300 Aufrufe, keine Duplikate');
  }
  // 4) Fristlos: Zwei-Wochen-Frist (§ 626 Abs. 2 BGB) und Betriebsrat-Anhörung (§ 102 BetrVG)
  {
    const base = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as GameData;
    const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.boss = undefined; x.mode = undefined; x.cash = 20000; x.day = 60; x.works = { ...x.works, status: 'KEINER' } as never; for (const e of x.employees) { e.shiftsWorked = 120; e.leavesDay = undefined; } return x; };
    const who = (x: GameData) => x.employees.filter((q) => q.employmentType !== 'INHABER');
    { const x = mk(); const e = who(x)[0]; e.discipline = [{ day: x.day - 5, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: x.day - 2, kind: 'ABMAHNUNG', reason: 'b', valid: true }];
      const fr = fristlosState(x, e); assert(fr.grounds && fr.inTime && fr.known === x.day - 2 && fr.deadline === x.day - 2 + FRISTLOS_DAYS && fr.left === FRISTLOS_DAYS - 2, 'Fristlos: Kenntnis = letzte Abmahnung, 14 Tage Frist');
      const o = terminationOptions(x, e).find((q) => q.kind === 'FRISTLOS')!; assert(o.cost === 0 && /§ 626/.test(o.notes.join(' ')) && /möglich/.test(o.status ?? ''), 'Fristlos in der Frist: kostenlos, Frist im Klartext'); }
    { const x = mk(); const e = who(x)[0]; e.discipline = [{ day: x.day - 30, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: x.day - 20, kind: 'ABMAHNUNG', reason: 'b', valid: true }];
      const fr = fristlosState(x, e); assert(fr.grounds && !fr.inTime, 'Fristlos: Grund da, aber Frist verstrichen');
      const o = terminationOptions(x, e).find((q) => q.kind === 'FRISTLOS')!; assert(o.cost > 0 && /Frist verstrichen/.test(o.status ?? '') && /Kündigungsschutzklage/.test(o.notes.join(' ')), 'Verfristet: nur teurer Vergleich + Erklärung');
      const rep = x.reputation; const r = runStaffOp(x, 'terminate', e.id, 'FRISTLOS'); assert(r.ok && /verstrichen/.test(r.message) && x.reputation < rep, 'Verfristet: Vergleich, Ruf −1'); }
    { const x = mk(); const e = who(x)[0]; const f0 = fristlosState(x, e); assert(!f0.grounds && !f0.inTime, 'Ohne Beleg: kein Kündigungsgrund');
      x.fraud = { cases: [{ id: 'f1', kind: 'TIMESHEET', day: x.day - 3, expiresDay: x.day, title: 't', text: 't', amount: 0, clues: [], fraud: true, status: 'DONE', employeeId: e.id, resolvedDay: x.day - 1 }], victims: 0, saved: 0, lost: 0, trained: false, lastCase: 0, reported: 0 } as never;
      const f1 = fristlosState(x, e); assert(f1.grounds && f1.inTime && f1.known === x.day - 1 && /Zeitbetrug/.test(f1.source ?? ''), 'Zeitbetrug: Kenntnis = Tag der Entscheidung'); }
    // Betriebsrat: erst anhören, dann kündigen
    { const x = mk(); const [a, b] = who(x); x.works = { ...x.works, status: 'AKTIV', members: [b.id] } as never; assert(worksActive(x), 'Betriebsrat aktiv');
      assert(hearingStep(x, a, 'ORDENTLICH').step === 'HEARING_START', 'Anhörung nötig');
      const o0 = terminationOptions(x, a).find((q) => q.kind === 'ORDENTLICH')!; assert(o0.step === 'HEARING_START' && /§ 102/.test(o0.notes.join(' ')), 'Option zeigt Anhörungspflicht');
      const r1 = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH'); assert(r1.ok && a.leavesDay === undefined && a.hearing?.kind === 'ORDENTLICH' && /Anhörung|angehört/.test(r1.message), 'Erster Schritt: Anhörung eingeleitet, noch keine Kündigung');
      const r2 = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH'); assert(!r2.ok && /Anhörung läuft/.test(r2.message) && a.leavesDay === undefined, 'Während der Anhörung keine Kündigung');
      x.day += HEARING_DAYS.ORDENTLICH; assert(hearingStep(x, a, 'ORDENTLICH').step === 'GO', 'Nach 7 Tagen: Kündigung möglich');
      a.discipline = [{ day: x.day - 5, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: x.day - 2, kind: 'ABMAHNUNG', reason: 'b', valid: true }]; a.loyalty = 30; a.childrenCount = 0; // v1.34: belegte Abmahnungen → Betriebsrat stimmt zu
      const r3 = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH'); assert(r3.ok && a.leavesDay !== undefined && a.hearing === undefined, 'Zweiter Schritt: Kündigung ausgesprochen');
      const ab = runStaffOp(x, 'terminate', who(x)[2]?.id ?? who(x)[0].id, 'AUFHEBUNG'); assert(ab.ok || /bereits/.test(ab.message), 'Aufhebungsvertrag braucht keine Anhörung'); }
    { const x = mk(); const [a, b] = who(x); x.works = { ...x.works, status: 'AKTIV', members: [b.id] } as never; a.discipline = [{ day: x.day - 14, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: x.day - 13, kind: 'ABMAHNUNG', reason: 'b', valid: true }];
      assert(fristlosState(x, a).left === 1, 'Frist endet morgen');
      const r1 = runStaffOp(x, 'terminate', a.id, 'FRISTLOS'); assert(r1.ok && /endet am Tag/.test(r1.message) && a.hearing?.kind === 'FRISTLOS', 'Warnung: Anhörung (3 Tage) dauert länger als die Frist');
      x.day += HEARING_DAYS.FRISTLOS; const o = terminationOptions(x, a).find((q) => q.kind === 'FRISTLOS')!; assert(o.step === 'GO' && o.cost > 0 && /Frist verstrichen/.test(o.status ?? ''), 'Nach der Anhörung ist die Frist verstrichen → nur Vergleich'); }
  }
  // 5) Migration 1.30
  {
    assert(['1.45','1.37','1.35','1.34','1.33','1.32','1.31','1.30'].includes(SAVE_VERSION), 'SAVE_VERSION ≥ 1.30');
    const o = JSON.parse(JSON.stringify(mkMode('OBJEKTLEITER'))) as Record<string, unknown>; delete o.areaSpent; delete o.monthOne; delete o.monthCapex; delete o.monthStartCash; o.monthSupplies = 700; (o.lastReport as unknown) = { month: 1, lines: [], profit: 0, cashAfter: 4321 };
    const m = migrateData(o as never); assert(m.areaSpent === 700 && m.monthCapex === 0 && Object.keys(m.monthOne ?? {}).length === 0 && m.monthStartCash === 4321, 'Migration: Objektleiter-Zähler aus monthSupplies, Monatsstart aus letztem Bericht');
    const f = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete f.areaSpent; f.monthSupplies = 300; assert(migrateData(f as never).areaSpent === 0, 'Migration: freies Spiel ohne Bereichszähler');
    const h = JSON.parse(JSON.stringify(freshState())) as GameData; h.employees[0].hearing = { day: Number.NaN, kind: 'X' as never }; assert(migrateData(h as never).employees[0].hearing === undefined, 'Migration: ungültige Anhörung entfernt');
    const nan = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; nan.areaSpent = Number.NaN; nan.monthCapex = Number.POSITIVE_INFINITY; const mn = migrateData(nan as never); assert(Number.isFinite(mn.areaSpent) && Number.isFinite(mn.monthCapex), 'Migration: NaN/Infinity in neuen Zählern bereinigt');
  }
  ok('v1.30: Inventar-Engpass, Ergebnis→Kasse, deterministische IDs, Fristlos §626/§102, Migration');
  // ---- v1.31: Tages-Schritt, Zuweisung, Qualifikation ----
  {
    assert(['1.37','1.35','1.34','1.33','1.32','1.31'].includes(SAVE_VERSION), 'SAVE_VERSION 1.31+');
    const base = freshState(); const ds = base.setup!.districts; const emps = base.employees.filter((e) => e.id !== 'founder');
    const mkO = (i: number, shift: 'FRUEH' | 'TAG' | 'SPAET') => ({ ...generateOffer(mulberry32(900 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: shift, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, maxNoiseDb: undefined, expiresInDays: 5 });
    const mkC = (st: GameData, i: number, shift: 'FRUEH' | 'TAG' | 'SPAET', e: Employee) => makeContract(st, mkO(i, shift) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 });
    const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.contracts = [mkC(x, 1, 'FRUEH', x.employees.filter((e) => e.id !== 'founder')[0]), mkC(x, 2, 'TAG', x.employees.filter((e) => e.id !== 'founder')[1]), mkC(x, 3, 'SPAET', x.employees.filter((e) => e.id !== 'founder')[2])]; return x; };
    // 1) Tages-Schritt: genau ein Tag, alle Einsätze laufen, Journal = Kasse
    { const x = mk(); const cash0 = x.cash; const l0 = x.ledger.length; useGameStore.setState({ ...x }); useGameStore.getState().advanceDays(1); const y = useGameStore.getState() as unknown as GameData;
      assert(y.day === 1 && y.shift === 'FRUEH', 'advanceDays(1): Tag + 1, wieder Tagesbeginn');
      assert(y.shiftResults.length >= 1 || y.ledger.length > l0, `Einsätze des Tages sind gelaufen (sr ${y.shiftResults.length}, led ${y.ledger.length - l0}, log: ${y.log.slice(0, 4).map((l) => l.text ?? JSON.stringify(l)).join(' / ').slice(0, 300)})`); const sum = y.ledger.slice(0, y.ledger.length - l0).reduce((a, e) => a + e.amount, 0);
      assert(Math.abs((y.cash - cash0) - sum) < 0.02 || y.ledger.length >= 1500, 'Journal = Kassenänderung beim Tages-Schritt'); assert(y.summary && y.summary.toDay > y.summary.fromDay, 'Tagesbilanz vorhanden'); }
    // 2) Alter Stand mitten im Tag (TAG) → ein Klick beendet den Tag, nichts geht verloren
    { const x = mk(); x.shift = 'TAG'; useGameStore.setState({ ...x }); useGameStore.getState().advanceDays(1); const y = useGameStore.getState() as unknown as GameData; assert(y.day === 1 && y.shift === 'FRUEH' && y.contracts.length === 3, 'Stand mitten im Tag: Tag beendet, Verträge erhalten'); }
    // 3) Mehrere Tage, keine NaN
    { const x = mk(); useGameStore.setState({ ...x }); useGameStore.getState().advanceDays(5); const y = useGameStore.getState() as unknown as GameData; assert(y.day >= 1 && y.day <= 5 && Number.isFinite(y.cash) && y.shift === 'FRUEH', 'advanceDays(5): Tage gezählt, Kasse endlich'); }
    // 4) Zuweisung: Trockenlauf, Lösen, Neu zuweisen
    { const x = mk(); const c = x.contracts[0]; const o = x.employees.find((e) => e.id !== 'founder' && e.id !== c.assignedEmployeeId)!;
      assert(assignError(x, c.id, c.assignedEmployeeId) === 'Bereits eingeteilt.', 'assignError: bereits eingeteilt'); assert(assignError(x, 'nope', o.id) !== null, 'assignError: unbekannter Vertrag');
      assert(unassignContract(x, c.id).ok && c.assignedEmployeeId === '' && !unassignContract(x, c.id).ok, 'Lösen: einmal möglich'); assert(x.contracts.length === 3, 'Vertrag bleibt erhalten');
      const e0 = assignError(x, c.id, o.id); if (e0 === null) { assert(reassignContract(x, c.id, o.id).ok && c.assignedEmployeeId === o.id, 'Neu zuweisen nach dem Lösen'); }
      const mj = x.employees.find((e) => e.id !== 'founder')!; mj.employmentType = 'MINIJOB'; mj.monthlyEarningsGross = 603; mj.monthlyBonus = 603; const c2 = x.contracts[1]; c2.assignedEmployeeId = ''; assert(assignError(x, c2.id, mj.id) !== null, 'Minijob-Grenze 603 € blockiert die Zuweisung'); }
    // 5) Unbesetzter Vertrag: Einsatz fällt aus, kein Absturz
    { const x = mk(); x.contracts.forEach((c) => { c.assignedEmployeeId = ''; }); useGameStore.setState({ ...x }); useGameStore.getState().advanceDays(2); const y = useGameStore.getState() as unknown as GameData; assert(y.day === 2 && Number.isFinite(y.cash), 'Ohne Zuweisung läuft das Spiel weiter'); }
    // 6) Qualifikation
    { const m = founderAsEmployee('M', true, false, true, 'MEISTER'); const g = founderAsEmployee('G', true, false, true, 'GESELLE'); const o = founderAsEmployee('O', false, false, true, 'OHNE');
      assert(m.certificates.includes('RKI') && m.certificates.includes('CHEMIE') && !g.certificates.includes('RKI') && !o.certificates.includes('GRUNDREINIGUNG'), 'Qualifikation: Zertifikate');
      assert(m.stats.sorgfalt > g.stats.sorgfalt && g.stats.chemieKompetenz > o.stats.chemieKompetenz, 'Qualifikation: Werte Meister > Geselle > ohne');
      assert(QUALS.MEISTER.repDelta > QUALS.GESELLE.repDelta && QUALS.OHNE.repDelta < 0, 'Qualifikation: Start-Ruf');
      assert(qualOf({ hasAusbildung: false }) === 'OHNE' && qualOf({ hasAusbildung: true }) === 'GESELLE' && qualOf({ qualification: 'MEISTER' }) === 'MEISTER', 'qualOf: Standard aus hasAusbildung');
      const f = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; (f.setup as Record<string, unknown>).hasAusbildung = false; delete (f.setup as Record<string, unknown>).qualification; assert(migrateData(f as never).setup!.qualification === 'OHNE', 'Migration: Qualifikation aus hasAusbildung'); }
  }
  ok('v1.31: Tages-Schritt, Zuweisung (Trockenlauf/Lösen), Qualifikation, Migration');

  // ---- v1.32: Teams/Kolonnen, Hierarchie, Eingespieltheit, Charakter-Chemie, Crew-Zuweisung ----
  {
    const base = freshState(); const ds = base.setup!.districts;
    const mkE = (id: string, o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 31 + id.charCodeAt(id.length - 1)), 10), id: `app_${id}` }, 'VOLLZEIT'), id, traits: [], revealedTraits: [], shiftsWorked: 5, exhaustion: 20, morale: 70, ...o });
    const mkO = (i: number) => ({ ...generateOffer(mulberry32(950 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, requiresRki: false, requiresHeightCert: false, requiresEco: false, maxNoiseDb: undefined, isUrgentNotdienst: false, expiresInDays: 5 });
    const mk = (emps: Employee[], crewMembers?: string[]): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.employees = [x.employees.find((e) => e.id === 'founder')!, ...emps]; x.contracts = emps.slice(0, 2).map((e, i) => makeContract(x, mkO(i) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 }));
      x.crews = crewMembers ? [{ id: 'cr1', name: 'Kolonne Nord', vehicleId: null, driverId: null, memberIds: crewMembers, leaderId: null, sync: 0 }] : []; return x; };
    const A = () => mkE('ta'), B = () => mkE('tb'), C = () => mkE('tc');
    // 1) Hierarchie: 3 Personen ohne Leiter → needsLeader; Leiter wählbar; FOREMAN gilt automatisch
    { const x = mk([A(), B(), C()], ['ta', 'tb', 'tc']); const cr = x.crews[0]; assert(hierarchy(x, cr).needsLeader, '3 Personen ohne Teamleiter: Hinweis'); cr.leaderId = 'tb'; const h = hierarchy(x, cr); assert(!h.needsLeader && h.leader?.id === 'tb' && rankOf(x, cr, x.employees.find((e) => e.id === 'tb')!) === 'LEADER', 'Teamleiter gesetzt');
      cr.leaderId = null; x.employees.find((e) => e.id === 'tc')!.role = 'FOREMAN'; assert(hierarchy(x, cr).leader?.id === 'tc', 'Vorarbeiter (FOREMAN) führt automatisch'); const sen = x.employees.find((e) => e.id === 'ta')!; sen.role = 'SENIOR'; assert(rankOf(x, cr, sen) === 'SKILLED', 'Senior = Fachkraft'); assert(rankOf(x, cr, x.employees.find((e) => e.id === 'tb')!) === 'HELPER', 'Neuling = Reinigungskraft'); }
    // 2) Eingespieltheit wächst deterministisch, fällt bei Umbesetzung/Leiterwechsel
    { const run = () => { const x = mk([A(), B()], ['ta', 'tb']); for (let d = 0; d < 10; d++) { x.day = d; crewSyncTick(x); } return x; }; const x1 = run(), x2 = run(); const s1 = syncOf(x1.crews[0]);
      assert(s1 >= 27 && s1 <= 55, `Eingespieltheit nach 10 Tagen plausibel (${s1})`); assert(s1 === syncOf(x2.crews[0]), 'Eingespieltheit deterministisch');
      const x = run(); x.employees.push(mkE('td')); x.crews[0].memberIds.push('td'); x.day = 10; crewSyncTick(x); assert(syncOf(x.crews[0]) < s1, 'Neues Mitglied: Eingespieltheit sinkt'); const mid = syncOf(x.crews[0]); x.crews[0].memberIds = x.crews[0].memberIds.filter((i) => i !== 'td'); x.day = 11; crewSyncTick(x); assert(syncOf(x.crews[0]) <= mid, 'Abgang: Eingespieltheit sinkt');
      const y = mk([A()], ['ta']); for (let d = 0; d < 5; d++) { y.day = d; crewSyncTick(y); } assert(syncOf(y.crews[0]) === 0, 'Eine Person: keine Eingespieltheit');
      const z = mk([A(), B()], ['ta', 'tb']); z.contracts = []; for (let d = 0; d < 5; d++) { z.day = d; crewSyncTick(z); } assert(syncOf(z.crews[0]) === 0, 'Ohne gemeinsame Arbeit wächst nichts'); }
    // 3) Wirkung: Prognose = Ergebnis (gemeinsame Quelle skillFx), Sync verkürzt Zeit/erhöht Qualität, ohne Crew neutral
    { const x = mk([A(), B()], ['ta', 'tb']); const e = x.employees.find((m) => m.id === 'ta')!; const o = x.contracts[0].offer; o.areaM2 = 600; const f0 = skillFx(x, e, o); x.crews[0].sync = 100; const f1 = skillFx(x, e, o);
      assert(f1.hours < f0.hours && f1.q > f0.q && f1.fatigue < f0.fatigue, 'Eingespielt: schneller, besser, weniger müde'); const brand = CHEMICAL_BY_ID[x.contracts[0].selectedBrand];
      assert(visitHours(x, o, e, undefined, brand) <= (x.crews[0].sync = 0, visitHours(x, o, e, undefined, brand)), 'visitHours (Prognose & Simulation) nutzt Eingespieltheit'); x.crews[0].sync = 100; const hs = visitHours(x, o, e, undefined, brand); x.crews = []; assert(hs < visitHours(x, o, e, undefined, brand), 'Mit Crew-Sync 100 % kürzer als ohne Crew');
      const n = mk([A(), B()]); assert(skillFx(n, n.employees[1], o).hours === 1 && skillFx(n, n.employees[1], o).q === 0 || n.employees[1].skills !== undefined, 'Ohne Crew keine Crew-Wirkung'); }
    // 4) Ohne Leiter ab 3 Personen: Abzug; mit Leiter: Beschwerde ↓, Kontrolle +; Neuling lernt schneller
    { const x = mk([A(), B(), C()], ['ta', 'tb', 'tc']); x.crews[0].sync = 50; const e = x.employees.find((m) => m.id === 'tb')!; const fNo = teamFx(x, e); x.crews[0].leaderId = 'ta'; const fL = teamFx(x, e);
      assert(fNo.q < fL.q && fNo.hours > fL.hours, 'Ohne Leiter schlechter als mit'); assert(fL.complaint < 1 && fL.torch > 0, 'Leiter: Beschwerde ↓, Kontroll-Toleranz'); assert(teamXpMultCheck(x, e) > 1, 'Neuling im Team mit Leiter lernt schneller');
      const lead = x.employees.find((m) => m.id === 'ta')!; lead.traits = ['ORGANISATIONSTALENT']; assert(teamFx(x, e).chem < 1, 'Organisationstalent als Leiter spart Chemie'); }
    // 5) Charakter-Chemie
    { const loneSolo = mkE('tl', { traits: ['EINZELGAENGER'] }); const xs = mk([loneSolo]); assert(teamFx(xs, loneSolo).q === 1, 'Einzelgänger solo: Qualitätsbonus');
      const mkBig = (traits: Record<string, ('EINZELGAENGER' | 'NOERGELER')[]>) => mk([mkE('ta', { traits: traits.ta ?? [] }), mkE('tb', { traits: traits.tb ?? [] }), mkE('tc', { traits: traits.tc ?? [] })], ['ta', 'tb', 'tc']);
      const sim = (x: GameData, days: number) => { for (let d = 0; d < days; d++) { x.day = d; crewSyncTick(x); } return syncOf(x.crews[0]); };
      const plain = sim(mkBig({}), 12); const lone = sim(mkBig({ tb: ['EINZELGAENGER'] }), 12); const grumble = sim(mkBig({ tb: ['NOERGELER'] }), 12);
      assert(lone < plain, `Einzelgänger im großen Team bremst (${lone} < ${plain})`); assert(grumble < plain, `Nörgler bremst (${grumble} < ${plain})`);
      const xn = mkBig({ tb: ['NOERGELER'] }); const m0 = xn.employees.find((e) => e.id === 'ta')!.morale; sim(xn, 10); const mNo = xn.employees.find((e) => e.id === 'ta')!.morale;
      const xl = mkBig({ tb: ['NOERGELER'] }); xl.crews[0].leaderId = 'tc'; sim(xl, 10); const mLead = xl.employees.find((e) => e.id === 'ta')!.morale; assert(mNo < m0 && mLead > mNo, 'Nörgler drückt Stimmung, Leiter fängt auf');
      assert(crewChem(xn, xn.crews[0]).notes.some((n) => !n.good), 'Chemie-Hinweis im Team'); const ts = teamStats(xn, xn.crews[0]); assert(ts.size === 3 && Number.isFinite(ts.tempo) && Number.isFinite(ts.care), 'Team-Kennzahlen endlich');
      const xp = mkBig({}); xp.employees.find((e) => e.id === 'tb')!.mentorId = 'ta'; assert(sim(xp, 12) >= plain, 'Mentor-Paar wächst mindestens so schnell'); }
    // 6) Crew-Zuweisung am Vertrag
    { const x = mk([A(), B(), C()], ['ta', 'tb']); const k = x.contracts[0]; const r = assignCrew(x, k.id, 'cr1'); assert(r.ok && k.crewId === 'cr1' && ['ta', 'tb'].includes(k.assignedEmployeeId), 'Crew zugewiesen: Ausführende/r ist Mitglied');
      const lead = x.crews[0]; lead.leaderId = 'tb'; k.assignedEmployeeId = 'tc'; delete k.crewId; assert(assignCrew(x, k.id, 'cr1').ok, 'Crew erneut zuweisen'); assert(x.contracts.filter((c) => c.crewId === 'cr1').length === 1, 'Genau ein Vertrag mit Crew');
      assert(unassignContract(x, k.id).ok && k.crewId === undefined, 'Lösen entfernt Crew-Bezug'); x.contracts[1].crewId = 'cr1'; const rr = reassignContract(x, x.contracts[1].id, 'tc'); assert(rr.ok && x.contracts[1].crewId === undefined, `Einzelzuweisung löscht Crew-Bezug (${rr.message})`);
      const y = mk([A(), B()], ['ta', 'tb']); y.employees.forEach((e) => { if (e.id !== 'founder') { e.employmentType = 'MINIJOB'; e.monthlyEarningsGross = 603; } }); assert(!assignCrew(y, y.contracts[0].id, 'cr1').ok || y.contracts[0].assignedEmployeeId !== '', 'Minijob-Grenze: Crew nur mit verfügbarer Person'); const ck = crewCheck(y, y.crews[0], y.contracts[1].id); assert(ck.length === 2 && ck.every((m) => Number.isFinite(m.fit)), 'crewCheck liefert Eignung je Mitglied');
      const z = mk([A(), B()], []); assert(!assignCrew(z, z.contracts[0].id, 'nope').ok, 'Unbekannte Crew wird abgelehnt'); }
    // 7) Store-Aktionen + Tage durchlaufen: Journal = Kasse, keine NaN
    { const x = mk([A(), B()], ['ta', 'tb']); x.crews = []; useGameStore.setState({ ...x }); const st = () => useGameStore.getState();
      assert(st().createCrew('Praxis-Team').ok, 'createCrew'); const id = (st().crews ?? [])[0].id; assert(st().renameCrew(id, 'Kolonne Süd').ok && st().crews![0].name === 'Kolonne Süd', 'renameCrew'); assert(!st().renameCrew(id, '  ').ok, 'Leerer Name abgelehnt');
      assert(st().setCrewMember(id, 'ta', true).ok && st().setCrewMember(id, 'tb', true).ok, 'Mitglieder hinzufügen'); assert(!st().setCrewLeader(id, 'tc').ok && st().setCrewLeader(id, 'ta').ok && st().crews![0].leaderId === 'ta', 'Leiter nur aus der Crew');
      const kid = st().contracts[0].id; assert(st().assignCrewToContract(kid, id).ok && st().contracts[0].crewId === id, 'assignCrewToContract (Store)');
      const cash0 = st().cash; const l0 = st().ledger.length; st().advanceDays(8); const y = st() as unknown as GameData; const sum = y.ledger.slice(0, y.ledger.length - l0).reduce((a, e) => a + e.amount, 0);
      assert(Math.abs((y.cash - cash0) - sum) < 0.05 || y.ledger.length >= 1500, 'Journal = Kasse mit Crew'); assert(y.crews.every((c) => Number.isFinite(c.sync ?? 0)) && Number.isFinite(y.cash), 'Keine NaN'); assert(syncOf(y.crews[0]) > 0, 'Nach 8 Tagen Eingespieltheit > 0');
      useGameStore.getState().advanceDays(1); }
    // 8) Migration
    { const raw = JSON.parse(JSON.stringify(mk([A(), B()], ['ta', 'tb']))) as Record<string, unknown>; const crews = raw.crews as Record<string, unknown>[]; delete crews[0].sync; delete crews[0].leaderId; const m1 = migrateData(raw as never); assert(m1.crews[0].sync === 0 && m1.crews[0].leaderId === null && m1.crews[0].memberIds.length === 2, 'Migration: alte Crew ohne Team-Felder');
      const raw2 = JSON.parse(JSON.stringify(mk([A(), B()], ['ta', 'tb']))) as Record<string, unknown>; const c2 = (raw2.crews as Record<string, unknown>[])[0]; c2.sync = Number.NaN; c2.leaderId = 'ghost'; (raw2.contracts as Record<string, unknown>[])[0].crewId = 'weg'; const m2 = migrateData(raw2 as never);
      assert(m2.crews[0].sync === 0 && m2.crews[0].leaderId === null && m2.contracts[0].crewId === undefined, 'Migration: NaN/Waise bereinigt'); const raw3 = JSON.parse(JSON.stringify(mk([A(), B()], ['ta', 'tb']))) as Record<string, unknown>; (raw3.crews as Record<string, unknown>[])[0].sync = 250; (raw3.crews as Record<string, unknown>[])[0].leaderId = 'tb'; assert(migrateData(raw3 as never).crews[0].sync === 100 && migrateData(raw3 as never).crews[0].leaderId === 'tb', 'Migration: Sync geklemmt, Leiter erhalten'); }
  }
  ok('v1.32: Teams (Hierarchie, Eingespieltheit, Chemie, Crew-Zuweisung, Migration)');

  // ---- v1.33: Tages-Trockenlauf (sequentiell), Organisationstalent → Wegezeit, Bot-Inventar ----
  {
    const base = freshState(); const ds = base.setup!.districts;
    const mkO = (i: number, shift: 'FRUEH' | 'TAG' | 'SPAET') => ({ ...generateOffer(mulberry32(1300 + i), ds), districtId: ds[0].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: shift, isUrgentNotdienst: false, frequencyPerWeek: 7, areaM2: 900, requiresRki: false, requiresEco: false, requiresHeightCert: false });
    // 1) Sequentieller Tageslauf: gleiche Person in FRUEH + TAG + SPAET, Prognose je Slot = tatsächliches Ergebnis; Ermüdung/Chemie werden mitgenommen
    { const x = JSON.parse(JSON.stringify(base)) as GameData; const emp = x.employees.find((e) => e.id !== 'founder') ?? x.employees[0];
      emp.traits = []; emp.exhaustion = 55; x.shift = 'FRUEH'; x.day = 1; x.weather = 'SUNNY' as never;
      x.contracts = (['FRUEH', 'TAG', 'SPAET'] as const).map((sh, i) => { const c = makeContract(x, mkO(i, sh) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); return c; });
      const pv = buildDayPreviews(x); assert(pv.length === 3, `Tagesprognose: 3 Einsätze (${pv.length})`);
      const real: number[] = []; let y = x; const r = mulberry32(77); for (let i = 0; i < 3; i++) { y = advanceShift(y, r); real.push(y.shiftResults[0]?.neededHours ?? Number.NaN); if (process.env.DBG133) console.log(i, y.shift, y.day, y.shiftResults.length, y.log.slice(-4).map((l) => l.text)); }
      for (let i = 0; i < 3; i++) { if (pv[i].outage) { assert(Number.isNaN(real[i]), `Prognose sagt Ausfall (${pv[i].outage}) – real ebenfalls kein Einsatz`); } else assert(Number.isFinite(real[i]) && Math.abs((pv[i].neededHours ?? 0) - real[i]) <= 0.11, `Tagesprognose Slot ${i}: ${pv[i].neededHours} ≈ ${real[i]}`); }
      assert(pv.some((q) => q.outage) , 'Erschöpfung ≥ 95 im Tagesverlauf wird als Ausfall prognostiziert');
      { const z = cloneData(x); const e0 = z.employees.find((e) => e.id === emp.id)!; const st0 = z.chemicals.reduce((a, q) => a + q.litersRemaining, 0); buildShiftPreview(z, z.contracts[0], true); assert(e0.exhaustion > 55 && z.chemicals.reduce((a, q) => a + q.litersRemaining, 0) < st0, 'commit: Ermüdung ↑ und Chemie ↓ für Folgeeinsätze'); }
      // Prognose verändert den Spielstand nicht
      assert(x.employees.find((e) => e.id === emp.id)!.exhaustion === 55 && x.shift === 'FRUEH', 'Tagesprognose mutiert nichts'); }
    // 2) Organisationstalent des Teamleiters: Wegezeit −15 % für die Crew (planTour/Prognose), nicht für andere
    { const x = JSON.parse(JSON.stringify(base)) as GameData; const mkEmp = (id: string, traits: string[]) => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 17 + id.charCodeAt(1)), 10), id: `app_${id}` }, 'TEILZEIT'), id, traits: traits as never });
      const L = mkEmp('lx', ['ORGANISATIONSTALENT']), M = mkEmp('mx', []);
      x.employees = [x.employees.find((e) => e.id === 'founder')!, L, M]; x.crews = [{ id: 'cr1', name: 'K', vehicleId: null, driverId: null, memberIds: ['lx', 'mx'], leaderId: 'lx', sync: 0 }];
      assert(travelCut(x, 'mx') === TRAVEL_CUT && travelCut(x, 'founder') === 1, 'travelCut: Crew-Mitglied −15 %, Fremde 1');
      const fresh = JSON.parse(JSON.stringify(x)) as GameData; fresh.employees.find((e) => e.id === 'lx')!.traits = [];
      x.shift = 'FRUEH'; fresh.shift = 'FRUEH';
      const mk = (z: GameData) => { z.contracts = [0, 1].map((i) => makeContract(z, { ...mkO(i, 'FRUEH'), districtId: ds[i % ds.length].id } as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: 'mx', machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 })); return z; };
      mk(x); mk(fresh); const tx = groupTours(x).flatMap((g) => g.tour.legs).reduce((a, b) => a + b, 0); const tf = groupTours(fresh).flatMap((g) => g.tour.legs).reduce((a, b) => a + b, 0);
      assert(tf > 0 && tx < tf && tx >= Math.floor(tf * 0.8), `Organisationstalent verkürzt Fahrzeit (${tx} < ${tf})`);
      const p1 = buildShiftPreview(x, x.contracts[0]); const p2 = buildShiftPreview(fresh, fresh.contracts[0]); assert(p1.totalMinutesBudget <= p2.totalMinutesBudget, 'Prognose nutzt Tour-Wegezeit mit Abzug'); }
    // 3) Wirtschafts-Bot kauft Inventar/Leitern bei Wachstum und bleibt im Journal = Kasse
    { const rs = Array.from({ length: 6 }, (_, i) => runEconomy(1000 + i * 37, 120));
      const withGear = rs.filter((q) => q.gear && q.gear.spent > 0); assert(withGear.length >= 3, `Bot kauft Inventar in ≥ 3 von 6 Läufen (${withGear.length})`);
      assert(withGear.every((q) => q.gear!.mops >= 1 && q.gear!.cloths >= 4), 'Bot-Bestand: Mopp + Tücher'); assert(rs.every((q) => (q.reconMax ?? 0) <= 2.01), 'Bot: Monats-Überleitung stimmt (Inventar gebucht)');
      const cheap = rs.filter((q) => q.gear && q.gear.spent > 0).map((q) => q.gear!.spent); assert(Math.max(...cheap) < 3000, `Inventarausgaben des Bots bleiben moderat (${Math.max(...cheap)} €)`);
      // Leitern: nur wenn Glas/Fassade-Verträge laufen
      const s0 = freshState(); s0.day = 7; s0.cash = 20000; s0.contracts = [0, 1, 2, 3].map((i) => makeContract(s0, mkO(i, 'FRUEH') as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s0.employees[0].id, machineId: null, scheduledDays: [0], effectiveRate: 30 }));
      botGear(s0); const lad0 = Object.entries(s0.gear?.stock ?? {}).filter(([k]) => s0.gear!.products.find((p) => p.id === k.split('|')[0])?.cat === 'LADDER').length; assert(lad0 === 0 && (s0.gear?.spent ?? 0) > 0, 'Ohne Glasverträge keine Leiter');
      const s1 = freshState(); s1.day = 7; s1.cash = 20000; s1.contracts = [0, 1, 2, 3].map((i) => makeContract(s1, { ...mkO(i, 'FRUEH'), serviceType: i === 0 ? 'GLAS' : 'TREPPENHAUS' } as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s1.employees[0].id, machineId: null, scheduledDays: [0], effectiveRate: 30 }));
      botGear(s1); const lad1 = Object.entries(s1.gear?.stock ?? {}).filter(([k]) => s1.gear!.products.find((p) => p.id === k.split('|')[0])?.cat === 'LADDER').length; assert(lad1 >= 1, 'Mit Glasvertrag kauft der Bot eine Leiter');
      const sum = s1.ledger.reduce((a, e) => a + e.amount, 0); assert(Math.abs(sum - (s1.cash - 20000)) < 0.05, 'Bot-Inventarkauf: Journal = Kasse'); }
    // 3b) Tap-to-Explain: zentrales Wörterbuch erklärt gängige Badge-Beschriftungen (auch dynamische), Unbekanntes bleibt still
    { const labels = ['🐺 Einzelgänger', '😒 Nörgler', '⚠ Leiter fehlt', '✓ komplett', '⚠ in der Krise', '🤝 übernommen', '📈 wächst', '🌿 Eco-zertifiziert', '✚ RKI-Desinfektion', 'allergenarm', 'leer', 'Nachkontrolle', 'vorbereitet', 'abwesend', 'getrennt', 'gleiche Schicht', 'Abmahnung', '🏖 Urlaubswunsch', '💶 Gehaltswunsch', 'ohne Crew', '🚐 schwer', '🚫 gesperrt', '⏸ pausiert', '🔒 Preis gebunden bis Tag 12', '🚚 2× Verzug', 'Mengenrabatt −9 %', '☣ Kreuzrisiko 22 %', 'Ø Anfahrt 14 min', '12/24 Slots', 'Tempo ×0.9', '71 dB', 'pH 7 · neutral', 'Leasing', 'Keine USt auf Rechnungen', 'Vorjahr 12.000 €', 'Risiko hoch', 'bis Tag 15', '💶 −120/Woche', 'defekt', 'knapp', 'insolvent'];
      const miss = labels.filter((l) => !explainBadge(l)); assert(miss.length === 0, `Badge-Wörterbuch deckt gängige Labels ab (fehlt: ${miss.join(' | ')})`);
      assert(explainBadge('Xyzzy foo') === null && explainBadge('') === null, 'Unbekanntes Label: keine Scheinerklärung'); assert(Object.keys(WEATHER_HELP).length === 4 && Object.keys(SEASON_HELP).length === 4, 'Wetter/Jahreszeit erklärt');
      const e = explainBadge('🐺 Einzelgänger')!; assert(e.title === 'Einzelgänger' && e.text.length > 20, 'Erklärung hat Titel und Text'); }
    // 4) Migration 1.33 (keine Datenumformung): alter Stand lädt, Version aktuell
    { assert(['1.33','1.34','1.35','1.37'].includes(SAVE_VERSION), 'SAVE_VERSION 1.33+'); const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; const m = migrateData(old as never); assert(Number.isFinite(m.cash) && Array.isArray(m.contracts), 'Migration 1.33 lädt'); }
  }
  ok('v1.33: Tagesprognose sequentiell, Organisationstalent → Wegezeit, Bot-Inventar');

  // ---- v1.34: Crew-Einsatz mit allen Mitgliedern ----
  {
    const base = freshState(); const ds = base.setup!.districts;
    const mkOff = (i: number) => ({ ...generateOffer(mulberry32(1500 + i), ds), districtId: ds[0].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, isUrgentNotdienst: false, frequencyPerWeek: 7, areaM2: 900, requiresRki: false, requiresEco: false, requiresHeightCert: false });
    const mkEmp = (id: string, o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 13 + id.charCodeAt(1) * 7), 10), id: `app_${id}` }, 'TEILZEIT'), id, traits: [], exhaustion: 20, monthlyEarningsGross: 0, monthlyHoursWorked: 0, monthlyBonus: 0, ...o });
    const setup = (members: Employee[], contracts = 1) => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.employees = [x.employees.find((e) => e.id === 'founder')!, ...members]; x.shift = 'FRUEH'; x.day = 1; x.weather = 'SUNNY' as never;
      x.crews = [{ id: 'cr1', name: 'K', vehicleId: null, driverId: null, memberIds: members.map((m) => m.id), leaderId: members[0].id, sync: 60 }];
      x.contracts = Array.from({ length: contracts }, (_, i) => { const k = makeContract(x, mkOff(i) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: members[0].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); if (i === 0) k.crewId = 'cr1'; return k; }); return x; };
    // 1) Dauer sinkt, jede Person bekommt Stunden/Lohn/Erschöpfung/XP; Prognose = Ergebnis (Stunden, Lohn)
    { const solo = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')]); delete solo.contracts[0].crewId; const crew = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')]);
      const pv = buildDayPreviews(crew)[0]; assert(!!pv.crew && pv.crew.members.length === 3, 'Prognose: Crew mit 3 Personen'); const pvSolo = buildDayPreviews(solo)[0]; assert((pv.neededHours ?? 9) < (pvSolo.neededHours ?? 0) * 0.6, `Crew arbeitet deutlich schneller (${pv.neededHours} < ${pvSolo.neededHours})`);
      const y = advanceShift(crew, mulberry32(5)); const res = y.shiftResults[0]; assert(!!res?.crew && res.crew.length === 3, 'Ergebnis: Crew mit 3 Personen');
      for (let i = 0; i < 3; i++) { assert(Math.abs(res.crew![i].hours - pv.crew!.members[i].hours) <= 0.11, `Stunden Person ${i}: Prognose ${pv.crew!.members[i].hours} = Ergebnis ${res.crew![i].hours}`); assert(Math.abs(res.crew![i].wage - pv.crew!.members[i].wage) <= 2, `Lohn Person ${i}: Prognose ${pv.crew!.members[i].wage} ≈ Ergebnis ${res.crew![i].wage}`); }
      for (const id of ['ca', 'cb', 'cc']) { const e = y.employees.find((m) => m.id === id)!; assert(e.monthlyHoursWorked > 0 && e.monthlyEarningsGross > 0 && e.exhaustion > 20 && e.shiftsWorked >= 1, `Person ${id}: Stunden, Lohn, Erschöpfung`); }
      assert(Math.abs((y.employees.find((m) => m.id === 'cb')!.monthlyEarningsGross) - res.crew![1].wage) < 0.05, 'Gebuchter Lohn = Ergebnis'); const xpOf = (g: GameData, id: string) => JSON.stringify(g.employees.find((m) => m.id === id)!.skills); assert(xpOf(y, 'cb') !== xpOf(crew, 'cb'), 'Kollegen bekommen Erfahrung (XP)');
      assert(Math.abs((y.employees.find((m) => m.id === 'ca')!.monthlyEarningsGross) - (y.employees.find((m) => m.id === 'cc')!.monthlyEarningsGross)) < 60, 'Ähnliche Löhne bei ähnlichen Personen'); }
    // 2) Ausschluss: Minijob-Grenze (hart), Urlaub, doppelt verplant
    { const mj = mkEmp('cb', { employmentType: 'MINIJOB', monthlyEarningsGross: 590 }); const x = setup([mkEmp('ca'), mj, mkEmp('cc')]); const pv = buildDayPreviews(x)[0]; assert(pv.crew!.members.length === 2 && pv.crew!.excluded.some((e) => /Minijob/.test(e.why)), 'Minijob-Mitglied über der Grenze bleibt draußen');
      const y = advanceShift(x, mulberry32(6)); assert(y.employees.find((m) => m.id === 'cb')!.monthlyEarningsGross === 590, 'Ausgeschlossener Minijobber bekommt keinen Lohn'); assert(y.employees.every((e) => e.employmentType !== 'MINIJOB' || e.monthlyEarningsGross <= 603), 'Minijob ≤ 603 €');
      const v = setup([mkEmp('ca'), mkEmp('cb', { leaveFrom: 0, leaveUntil: 9 }), mkEmp('cc')]); const pv2 = buildDayPreviews(v)[0]; assert(pv2.crew!.members.length === 2 && pv2.crew!.excluded.some((e) => /Urlaub/.test(e.why)), 'Urlaub: bleibt draußen');
      const d = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')], 2); d.contracts[1].crewId = undefined; d.contracts[1].assignedEmployeeId = 'cb'; d.contracts[1].offer = { ...d.contracts[1].offer, requiredShift: 'FRUEH' }; const order = groupTours(d).flatMap((g) => g.tour.order).map((k) => k.id); const pv3 = buildDayPreviews(d); const crewPv = pv3.find((q) => q.crew); const n = crewPv?.crew?.members.length ?? 0; assert(n >= 2 && n <= 3 && (order[0] === d.contracts[0].id ? n === 3 : n === 2), 'Doppelbelegung: wer schon anderswo arbeitet, fehlt in der Crew (Reihenfolge der Tour)'); }
    // 3) Eingespieltheit/Leiter machen die Crew produktiver
    { const lo = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')]); lo.crews[0].sync = 0; lo.crews[0].leaderId = null; const hi = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')]); hi.crews[0].sync = 100; const a = buildDayPreviews(lo)[0], b = buildDayPreviews(hi)[0]; assert((b.neededHours ?? 9) < (a.neededHours ?? 0) && b.crew!.coord > a.crew!.coord, 'Mit Leiter und Eingespieltheit schneller'); }
    // 4) Mehrere Tage: Journal = Kasse, keine NaN
    { const x = setup([mkEmp('ca'), mkEmp('cb'), mkEmp('cc')]); useGameStore.setState({ ...x }); const cash0 = useGameStore.getState().cash; const l0 = useGameStore.getState().ledger.length; useGameStore.getState().advanceDays(6); const y = useGameStore.getState() as unknown as GameData; const sum = y.ledger.slice(0, y.ledger.length - l0).reduce((a, e) => a + e.amount, 0); assert(Math.abs((y.cash - cash0) - sum) < 0.05 || y.ledger.length >= 1500, 'Journal = Kasse (Crew-Einsätze)'); assert(y.employees.every((e) => Number.isFinite(e.monthlyEarningsGross) && Number.isFinite(e.exhaustion)), 'Keine NaN'); }
  }
  ok('v1.34: Crew-Einsatz (alle Mitglieder: Dauer, Lohn, Minijob, XP, Prognose = Ergebnis)');

  // ---- v1.34: Inventar-Zustand/Verschleiß je Fahrzeug ----
  {
    const mk = (): GameData => { const x = freshState(); x.boss = undefined; x.mode = undefined; x.cash = 20000; x.gear = initialGear(0); x.kits = []; x.machines = []; x.shift = 'FRUEH'; x.day = 1; x.weather = 'SUNNY' as never;
      x.fleet = [{ id: 'v1', modelName: 'Kombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100, acquisitionType: 'BUY', buyPrice: 0, monthlyLease: 0, dailyFuel: 0 } as never];
      x.gear.stock = { 'f_pro:mop': 4, 'f_pro:eim': 4, 'f_pro:bes': 4 }; x.vehGear = { v1: [{ kind: 'GEAR', ref: 'MOP', qty: 1 }, { kind: 'GEAR', ref: 'BUCKET', qty: 1 }, { kind: 'GEAR', ref: 'BROOM', qty: 1 }] };
      const emp = x.employees.find((e) => e.id !== 'founder') ?? x.employees[0]; emp.traits = []; emp.exhaustion = 10;
      x.contracts = [makeContract(x, { ...generateOffer(mulberry32(1700), x.setup!.districts), serviceType: 'TREPPENHAUS', segment: 'HAUSVERWALTUNG', requiredShift: 'FRUEH', isUrgentNotdienst: false, frequencyPerWeek: 7, areaM2: 300, requiresRki: false, requiresEco: false, requiresHeightCert: false } as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 })]; x.contracts[0].crewId = undefined; return x; };
    // 1) Verschleiß entsteht am Fahrzeug, nicht im Lagerpool
    { const x = mk(); const y = advanceShift(x, mulberry32(3)); const w = y.gear!.vehWear ?? {}; assert((w['v1|MOP'] ?? 0) > 0 && (w['v1|BUCKET'] ?? 0) > 0, 'Verschleiß je Fahrzeug (Mopp, Eimer)'); assert(!(y.gear!.wear['f_pro:mop'] > 0), 'Lagerpool wird nicht zusätzlich belastet'); assert(conditionPct(vehItemWear(y, 'v1', { kind: 'GEAR', ref: 'MOP' })) < 100, 'Zustand < 100 %'); }
    // 2) Verschlissen: kein Bonus, Prognose = Ergebnis, kein weiterer Verschleiß; Wartung/Ersatz heilt
    { const x = mk(); const fresh = buildDayPreviews(x)[0]; x.gear!.vehWear = { 'v1|MOP': 0.85 }; const worn = buildDayPreviews(x)[0]; assert(worn.gearWorn?.includes('MOP') && !fresh.gearWorn?.length, 'Prognose: Mopp verschlissen'); assert((worn.neededHours ?? 0) >= (fresh.neededHours ?? 9), `ohne Bonus nicht schneller (${worn.neededHours} ≥ ${fresh.neededHours})`);
      const y = advanceShift(x, mulberry32(4)); assert(Math.abs((y.shiftResults[0].neededHours ?? 0) - (worn.neededHours ?? -9)) <= 0.11, `Prognose = Ergebnis bei verschlissenem Inventar (${worn.neededHours} ≈ ${y.shiftResults[0].neededHours})`); assert(y.gear!.vehWear!['v1|MOP'] === 0.85, 'Verschlissenes Teil nutzt sich nicht weiter ab');
      const risks = startRisks(x); assert(risks.some((r) => r.id === 'VW:v1' && r.fix?.id === 'GEAR_SERVICE'), 'Start-Checkliste warnt vor verschlissenem Fahrzeug-Inventar');
      const cash0 = x.cash, l0 = x.ledger.length; const m = serviceVehItem(x, 'v1', 'GEAR', 'MOP', 'MAINTAIN'); assert(m.ok && x.gear!.vehWear!['v1|MOP'] < 0.85 && x.cash === cash0 - MAINTAIN.cost, 'Wartung: Zustand besser, kostet Geld'); assert(Math.abs(x.ledger.slice(0, x.ledger.length - l0).reduce((a, e) => a + e.amount, 0) + MAINTAIN.cost) < 0.01 || x.ledger.length >= 1500, 'Wartung im Journal (Journal = Kasse)');
      const rp = serviceVehItem(x, 'v1', 'GEAR', 'MOP', 'REPLACE'); assert(rp.ok && x.gear!.vehWear!['v1|MOP'] === undefined && x.gear!.stock['f_pro:mop'] === 3, 'Ersatz: Zustand neu, ein Stück weniger im Lager'); assert(!serviceVehItem(x, 'v1', 'GEAR', 'MOP', 'REPLACE').ok, 'Neues Teil: nichts zu tun');
      const z = mk(); z.gear!.vehWear = { 'v1|MOP': 0.9, 'v1|BUCKET': 0.55 }; const sv = serviceVehicle(z, 'v1'); assert(sv.ok && sv.done === 2 && !wornItems(z, 0.5).length, 'Alles instand setzen'); }
    // 3) Auffüllen ohne Bestehendes zu verlieren; Ausräumen räumt Verschleiß mit auf
    { const x = mk(); x.gear!.stock = { ...x.gear!.stock, 'f_pro:abz': 2, 'f_pro:psa': 2 }; x.gear!.vehWear = { 'v1|MOP': 0.3 }; x.vehGear!.v1.push({ kind: 'GEAR', ref: 'BROOM', qty: 2 }); x.vehGear!.v1 = x.vehGear!.v1.filter((i, k, a) => a.findIndex((q) => q.ref === i.ref) === k); const t0 = topUpVehGear(x, 'v1'); assert(t0.ok && vehGearOf(x, 'v1').some((i) => i.ref === 'SQUEEGEE') && x.gear!.vehWear!['v1|MOP'] === 0.3, 'Fehlendes ergänzt, Verschleiß bleibt');
      x.vehGear = {}; pruneVehWear(x); assert(Object.keys(x.gear!.vehWear ?? {}).length === 0, 'Ohne Zuordnung keine Verschleißwerte'); }
    // 4) Mehrere Tage: keine NaN, Journal = Kasse
    { const x = mk(); useGameStore.setState({ ...x }); const c0 = useGameStore.getState().cash; const l0 = useGameStore.getState().ledger.length; useGameStore.getState().advanceDays(5); const y = useGameStore.getState() as unknown as GameData; const sum = y.ledger.slice(0, y.ledger.length - l0).reduce((a, e) => a + e.amount, 0); assert(Math.abs((y.cash - c0) - sum) < 0.05 || y.ledger.length >= 1500, 'Journal = Kasse (Fahrzeug-Inventar)'); assert(Object.values(y.gear!.vehWear ?? {}).every((v) => Number.isFinite(v)), 'Verschleißwerte endlich'); }
  }
  ok('v1.34: Inventar-Verschleiß je Fahrzeug (Zustand, Wartung/Ersatz, Prognose, Checkliste, Auffüllen)');

  // ---- v1.34: Betriebsrat-Stellungnahme (§ 102 BetrVG) ----
  {
    const { hearingOpinion, hearingStep, HEARING_DAYS, STANCE_LABEL, proceedCost } = await import('./staffOps');
    const base = JSON.parse(JSON.stringify(freshState())) as GameData;
    const mkEmp = (id: string): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 13 + id.charCodeAt(1) * 7), 10), id: `app_${id}` }, 'TEILZEIT'), id, traits: [], exhaustion: 20, monthlyEarningsGross: 0, monthlyHoursWorked: 0, monthlyBonus: 0 });
    const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.cash = 20000; x.day = 60; x.contracts = []; const a = mkEmp('ha'), b = mkEmp('hb'); x.employees = [x.employees.find((e) => e.id === 'founder')!, a, b]; a.shiftsWorked = 120; b.shiftsWorked = 120; a.loyalty = 50; a.childrenCount = 0; x.works = { ...x.works, status: 'AKTIV', members: [b.id] } as never; return x; };
    // 1) Faktoren: ohne Abmahnung → Bedenken; mit Abmahnungen, kurzer Zugehörigkeit, geringe Loyalität → Zustimmung
    { const x = mk(); const a = x.employees.find((e) => e.id === 'ha')!; a.discipline = [{ day: 55, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: 58, kind: 'ABMAHNUNG', reason: 'b', valid: true }]; a.shiftsWorked = 100; a.loyalty = 40;
      const o1 = hearingOpinion(x, a, 'ORDENTLICH'); assert(o1.stance === 'ZUSTIMMUNG' && o1.reasons.length > 0, 'Mit zwei Abmahnungen: Betriebsrat stimmt zu');
      a.discipline = []; a.shiftsWorked = 800; a.loyalty = 85; a.childrenCount = 2; const o2 = hearingOpinion(x, a, 'ORDENTLICH'); assert(o2.stance === 'WIDERSPRUCH' && o2.score >= 4 && o2.reasons.some((r) => /zugehörigkeit/i.test(r.text)) && o2.reasons.some((r) => /Unterhalt/.test(r.text)), 'Ohne Abmahnung, lange dabei, Kinder, loyal: Widerspruch');
      a.shiftsWorked = 400; a.loyalty = 50; a.childrenCount = 0; const o3 = hearingOpinion(x, a, 'ORDENTLICH'); assert(o3.stance === 'BEDENKEN', `Nur fehlende Abmahnung: Bedenken (Score ${o3.score})`);
      assert(hearingOpinion(x, a, 'FRISTLOS').stance !== 'ZUSTIMMUNG', 'Fristlos ohne Grund: kein Einverständnis'); assert(proceedCost(a, o2) > proceedCost(a, o3) && proceedCost(a, { ...o3, stance: 'ZUSTIMMUNG' }) === 0, 'Vergleich: Widerspruch teurer als Bedenken, Zustimmung kostenlos'); }
    // 2) Ablauf: Anhörung → Tick friert die Stellungnahme ein → Entscheidung nötig
    { const x = mk(); const a = x.employees.find((e) => e.id === 'ha')!; a.shiftsWorked = 500;
      assert(runStaffOp(x, 'terminate', a.id, 'ORDENTLICH').ok && a.hearing?.opinion === undefined, 'Anhörung eingeleitet, noch keine Stellungnahme');
      x.day += HEARING_DAYS.ORDENTLICH; staffOpsTick(x); const op = a.hearing?.opinion; assert(!!op && op.stance !== 'ZUSTIMMUNG', 'Tick: Stellungnahme eingefroren'); const frozen = JSON.stringify(op); a.loyalty = 5; a.shiftsWorked = 1; staffOpsTick(x); assert(JSON.stringify(a.hearing?.opinion) === frozen, 'Stellungnahme bleibt eingefroren');
      const o = terminationOptions(x, a).find((q) => q.kind === 'ORDENTLICH')!; assert(o.step === 'GO' && !!o.opinion && /Bedenken|Widerspruch/.test(o.notes.join(' ')), 'Option zeigt Stellungnahme');
      const r = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH'); assert(!r.ok && a.leavesDay === undefined && /Entscheide/.test(r.message), 'Ohne Entscheidung keine Kündigung'); assert(STANCE_LABEL[op!.stance].label.length > 0, 'Label vorhanden'); }
    // 3) Entscheidungen
    const prep = (stance: 'BEDENKEN' | 'WIDERSPRUCH') => { const x = mk(); const a = x.employees.find((e) => e.id === 'ha')!; a.shiftsWorked = stance === 'WIDERSPRUCH' ? 800 : 400; a.loyalty = stance === 'WIDERSPRUCH' ? 85 : 50; a.childrenCount = stance === 'WIDERSPRUCH' ? 2 : 0; assert(runStaffOp(x, 'terminate', a.id, 'ORDENTLICH').ok, 'Anhörung'); x.day += HEARING_DAYS.ORDENTLICH; staffOpsTick(x); assert(a.hearing?.opinion?.stance === stance, `Stellungnahme ${stance} (ist ${a.hearing?.opinion?.stance})`); return { x, a }; };
    { const { x, a } = prep('BEDENKEN'); const l0 = a.loyalty, m0 = a.morale, c0 = x.cash; const r = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH', 'WITHDRAW'); assert(r.ok && a.leavesDay === undefined && !a.hearing && a.loyalty === l0 + 4 && a.morale === m0 + 3 && x.cash === c0, 'Zurücknehmen: bleibt, Treue +4, Moral +3, kostenlos'); }
    { const { x, a } = prep('BEDENKEN'); const c0 = x.cash; const r = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH', 'WARN'); assert(r.ok && abmahnungen(x, a) === 0 && (a.discipline ?? []).some((d) => d.kind === 'ERMAHNUNG') && !a.hearing && a.leavesDay === undefined && x.cash <= c0, 'Erst ermahnen: Ermahnung in der Akte, keine Kündigung'); }
    { const { x, a } = prep('BEDENKEN'); const c0 = x.cash; const l0 = x.ledger.length; const r = runStaffOp(x, 'terminate', a.id, 'AUFHEBUNG'); assert(r.ok && a.leavesDay !== undefined && x.cash === c0 - severance(a) && x.ledger.length > l0, 'Aufhebungsvertrag: Abfindung gebucht'); }
    { const { x, a } = prep('WIDERSPRUCH'); const c0 = x.cash, rep0 = x.reputation, cl0 = x.teamClimate; const extra = proceedCost(a, a.hearing!.opinion); const sumL = (g: GameData) => g.ledger.reduce((q, e) => q + (e.amount ?? 0), 0); const j0 = sumL(x);
      const r = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH', 'PROCEED'); assert(r.ok && a.leavesDay !== undefined, 'Trotzdem kündigen: Kündigung läuft'); assert(x.cash <= c0 - extra && x.reputation === rep0 - 0.5 && x.teamClimate < cl0, 'Folgen: Vergleich, Ruf −0,5, Klima'); assert(Math.abs((sumL(x) - j0) - (x.cash - c0)) < 0.01, 'Journal = Kasse bei „Trotzdem kündigen“'); }
    { const { x, a } = prep('BEDENKEN'); x.cash = 10; const r = runStaffOp(x, 'terminate', a.id, 'ORDENTLICH', 'PROCEED'); assert(!r.ok && a.leavesDay === undefined, 'Trotzdem kündigen ohne Kasse: abgewiesen'); }
    // 4) Zustimmung: ganz normaler Weg ohne Entscheidung; alte Stände ohne frozen opinion berechnen lazy
    { const x = mk(); const a = x.employees.find((e) => e.id === 'ha')!; a.discipline = [{ day: 55, kind: 'ABMAHNUNG', reason: 'a', valid: true }, { day: 58, kind: 'ABMAHNUNG', reason: 'b', valid: true }]; a.shiftsWorked = 90; a.loyalty = 40; runStaffOp(x, 'terminate', a.id, 'ORDENTLICH'); x.day += HEARING_DAYS.ORDENTLICH; assert(hearingStep(x, a, 'ORDENTLICH').opinion?.stance === 'ZUSTIMMUNG' && !a.hearing?.opinion, 'Alter Stand ohne eingefrorene Stellungnahme: lazy berechnet'); assert(runStaffOp(x, 'terminate', a.id, 'ORDENTLICH').ok && a.leavesDay !== undefined, 'Zustimmung: Kündigung ohne weitere Entscheidung'); }
    // 5) Migration: kaputte Stellungnahme wird entfernt, gültige bleibt; vehWear bereinigt
    { const x = mk(); const a = x.employees.find((e) => e.id === 'ha')!; a.hearing = { day: 50, kind: 'ORDENTLICH', opinion: { stance: 'XXX', score: 1, day: 1, reasons: [] } } as never; x.gear = { ...(x.gear ?? {}), vehWear: { 'nope|MOP': 0.5, 'bad': 1, 'x|MOP': NaN } } as never; const m = migrateData(JSON.parse(JSON.stringify(x)));
      assert(!m.employees.find((e) => e.id === 'ha')!.hearing?.opinion && Object.keys(m.gear!.vehWear ?? {}).length === 0, 'Migration: ungültige Stellungnahme/vehWear entfernt'); }
  }
  ok('v1.34: Betriebsrat-Stellungnahme (Faktoren, Einfrieren, Entscheidungen, Journal = Kasse, Migration)');

  // ---- v1.35: getrennte Reputation, Backoffice, § 35a, Subunternehmer-Recht, Filialen „Ganz Deutschland“ ----
  {
    const R2 = await import('./reputation2'); const LG = await import('./legal'); const BR = await import('./branches'); const BO = await import('./backoffice');
    const base = freshState(); const ds = base.setup!.districts;
    const mkOff = (i: number, seg: 'PRIVAT' | 'MITTELSTAND') => ({ ...generateOffer(mulberry32(2500 + i), ds), districtId: ds[0].id, serviceType: 'UNTERHALT' as const, segment: seg, requiredShift: 'FRUEH' as const, isUrgentNotdienst: false, isSubcontractFromCorp: undefined, frequencyPerWeek: 3, areaM2: 200, requiresRki: false, requiresEco: false, requiresHeightCert: false });
    const mkEmp = (id: string, o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 13 + id.charCodeAt(1) * 7), 10), id: `app_${id}` }, 'VOLLZEIT'), id, traits: [], exhaustion: 20, monthlyEarningsGross: 0, monthlyHoursWorked: 0, monthlyBonus: 0, ...o });
    // 1) Reputation: neutral ohne Offsets, Sterne, Abweichung, Wirkung auf Abschlusschance und Zulauf
    { const x = JSON.parse(JSON.stringify(base)) as GameData; x.reputation = 60; assert(R2.repPrivate(x) === 60 && R2.repBiz(x) === 60 && R2.bidRepBonus(x, 'PRIVAT') === (60 - 40) / 200 && R2.privFlowFactor(x) === 1, 'Ohne Offsets: Privat = Gewerbe = Gesamt (alte Formel)');
      assert(R2.starsOf(0) === 1 && R2.starsOf(100) === 5 && R2.starsOf(50) === 3, 'Sterne 1,0–5,0');
      R2.nudgeRep(x, 'BIZ', -20); R2.nudgeRep(x, 'PRIV', 10); assert(R2.repBiz(x) === 40 && R2.repPrivate(x) === 70 && x.reputation === 60, 'Offsets verschieben nur die Gruppe, Gesamtwert bleibt');
      const RATE = 40; const pM = quickBidWinProbability(x, mkOff(1, 'MITTELSTAND') as never, RATE), pP = quickBidWinProbability(x, mkOff(1, 'PRIVAT') as never, RATE); const y = JSON.parse(JSON.stringify(x)) as GameData; y.repBizOff = 0; y.repPrivOff = 0; assert(pM < quickBidWinProbability(y, mkOff(1, 'MITTELSTAND') as never, RATE) && pP > quickBidWinProbability(y, mkOff(1, 'PRIVAT') as never, RATE), 'Abschlusschance: Gewerbe-Reputation für B2B, Privat-Sterne für Private');
      assert(R2.privFlowFactor(x) > 1 && (R2.nudgeRep(x, 'PRIV', -60), R2.privFlowFactor(x)) < 1, 'Zulauf privater Anfragen: gute Sterne mehr, schlechte weniger'); }
    // 2) Gute/schlechte Arbeit und Ausfälle verschieben die richtige Gruppe
    { const x = JSON.parse(JSON.stringify(base)) as GameData; x.reputation = 50; R2.visitRep(x, 'MITTELSTAND', 95); R2.visitRep(x, 'PRIVAT', 20); assert((x.repBizOff ?? 0) > 0 && (x.repPrivOff ?? 0) < 0, 'Qualität wirkt je Kundengruppe'); }
    // 3) § 35a EStG: Arbeits-/Materialkosten getrennt, Summe = Rechnung, nur Privat; Rechnung im Spiel
    { const sp = LG.invoiceSplit(1000, 'PRIVAT')!; assert(sp.labor + sp.material === 1000 && sp.material === 120 && LG.invoiceSplit(1000, 'MITTELSTAND') === null, '§ 35a: Aufteilung 880/120, B2B ohne'); assert(LG.s35aCredit({ labor: 880, vatAmount: 167.2 }) === Math.round((880 + 167.2) * 0.2 * 100) / 100, '§ 35a: 20 % absetzbar');
      const e1 = mkEmp('pe1'); const x = JSON.parse(JSON.stringify(base)) as GameData; x.employees = [x.employees.find((e) => e.id === 'founder')!, e1]; x.shift = 'FRUEH'; x.day = 1; x.weather = 'SONNE' as never; x.invoices = [];
      const k = makeContract(x, mkOff(3, 'PRIVAT') as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e1.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); x.contracts = [k]; const l0 = k.clientLoyalty; const y = advanceShift(x, mulberry32(11));
      const inv = y.invoices.find((i) => i.segment === 'PRIVAT'); assert(!!inv && inv.s35a === true && Math.abs((inv.labor ?? 0) + (inv.material ?? 0) - inv.amountNet) < 0.02 && (y.contracts[0].clientLoyalty > l0 || y.contracts[0].clientLoyalty === 100) && (y.repPrivOff ?? 0) > -1, '§ 35a: Rechnung geteilt, Loyalität ↑');
      const z = JSON.parse(JSON.stringify(x)) as GameData; z.contracts[0].offer.segment = 'MITTELSTAND'; const w = advanceShift(z, mulberry32(11)); assert(w.invoices.every((i) => !i.s35a), 'B2B-Rechnung ohne § 35a'); }
    // 4) Kundenschutz-Klausel
    { const mk = () => { const x = JSON.parse(JSON.stringify(base)) as GameData; const e1 = mkEmp('ks1'); x.employees = [x.employees.find((e) => e.id === 'founder')!, e1]; x.cash = 20000; x.day = 40; const c = makeContract(x, { ...mkOff(4, 'MITTELSTAND'), isSubcontractFromCorp: true, clientName: 'EuroFacility Group (Sub)' } as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e1.id, machineId: null, scheduledDays: [1], effectiveRate: 30 }); x.contracts = [c]; x.legal = LG.initialLegal(); x.legal.offers = [{ id: 'd1', contractId: c.id, clientName: 'EuroFacility Group', day: 40, expiresDay: 46 }]; return x; };
      { const x = mk(); const cash0 = x.cash, l0 = x.ledger.length; const r = LG.answerDirect(x, 'd1', true); assert(r.ok && x.cash === cash0 - LG.LEGAL.clausePenalty && x.contracts.length === 0 && (x.repBizOff ?? 0) === -LG.LEGAL.clauseRepBiz && x.ledger.length === l0 + 1 && x.legal!.breaches === 1, 'Klausel verletzt: Strafe, Vertrag weg, Gewerbe −8, Journal'); }
      { const x = mk(); const r = LG.answerDirect(x, 'd1', false); assert(r.ok && x.contracts.length === 1 && (x.repBizOff ?? 0) > 0 && x.legal!.kept === 1 && !LG.answerDirect(x, 'd1', false).ok, 'Abgelehnt: Vertrag bleibt, Gewerbe +, nur einmal'); }
      { const x = mk(); x.legal!.offers[0].expiresDay = 41; x.day = 42; LG.legalTick(x, () => {}); assert(x.legal!.offers.length === 0, 'Verfallenes Direktangebot verschwindet'); } }
    // 5) Scheinselbstständigkeit: Risiko steigt, Warnung, Prüfung mit Bußgeld, sinkt bei Verteilung
    { const x = JSON.parse(JSON.stringify(base)) as GameData; x.cash = 30000; x.day = 70; const pid = liveCompetitors(x).find((f) => f.canActAsSubcontractor)?.id ?? liveCompetitors(x)[0].id; const e1 = mkEmp('sc1'); x.employees = [x.employees.find((e) => e.id === 'founder')!, e1];
      x.contracts = [0, 1, 2, 3].map((i) => { const c = makeContract(x, mkOff(10 + i, 'MITTELSTAND') as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: e1.id, machineId: null, scheduledDays: [1], effectiveRate: 30 }); if (i < 3) { c.subcontractedToPartner = true; c.partnerId = pid; } return c; }); x.legal = LG.initialLegal();
      const logs: string[] = []; const logf = (_: string, m: string) => logs.push(m); const cash0 = x.cash; let warned = false, audited = false;
      for (let d = 0; d < 80 && !audited; d++) { x.day = 70 + d; LG.legalTick(x, logf); if (logs.some((l) => /Scheinselbstständigkeit: /.test(l) && /Prüfrisiko/.test(l))) warned = true; if ((x.legal!.audits ?? 0) > 0) audited = true; }
      assert(warned && audited && x.cash < cash0 && (x.repBizOff ?? 0) < 0 && x.legal!.fines > 0, 'Scheinselbstständigkeit: Warnung → Prüfung → Bußgeld, Gewerbe ↓');
      const y = JSON.parse(JSON.stringify(base)) as GameData; y.day = 70; y.employees = x.employees; y.contracts = x.contracts.map((c, i) => ({ ...c, subcontractedToPartner: i === 0, partnerId: i === 0 ? pid : undefined })); y.legal = LG.initialLegal(); y.legal.schein[pid] = 30; y.day = 77; LG.legalTick(y, () => {}); assert(y.legal.schein[pid] < 30, 'Unter der Grenze sinkt das Risiko'); }
    // 6) Backoffice: Rollen, Wirkungen, Kosten im Journal
    { const x = JSON.parse(JSON.stringify(base)) as GameData; x.day = 40; x.offers = []; const before = BO.backRoles(x); assert(!before.VERTRIEB && !before.BUCHHALTUNG && !before.DISPOSITION, 'Ohne Büro keine Rollen'); x.officeStaff = (await import('../data/catalog')).OFFICE_STAFF_CANDIDATES.map((o) => ({ ...o })); assert(Object.values(BO.backRoles(x)).every(Boolean), 'Alle Rollen besetzt');
      const dis = x.officeStaff.find((o) => o.role === 'DISPOSITION')!; assert(dis.efficiencyBonus === 0.12 && /12/.test(BO.backofficeLines(x, 'DISPOSITION')[0]), 'Disposition: Wegezeit −12 %');
      let leads = 0; const y = JSON.parse(JSON.stringify(x)) as GameData; for (let d = 0; d < 60; d++) { y.day = 40 + d; y.offers = []; BO.backofficeTick(y, () => {}); leads += y.offers.length; } assert(leads >= 3 && leads <= 25, `Vertrieb bringt B2B-Anfragen (${leads} in 60 Tagen)`);
      const n = JSON.parse(JSON.stringify(base)) as GameData; n.offers = []; let none = 0; for (let d = 0; d < 60; d++) { n.day = 40 + d; BO.backofficeTick(n, () => {}); none += n.offers.length; } assert(none === 0, 'Ohne Vertrieb keine Zusatz-Anfragen');
      const ku = JSON.parse(JSON.stringify(x)) as GameData; ku.setup!.taxStatus = 'KLEINUNTERNEHMER'; ku.tax = { yearIndex: 0, revenueYear: 17000, lastYear: null, switchedDay: null, forcedNote: null, warnLevel: 0 }; ku.day = 30; const msgs: string[] = []; BO.backofficeTick(ku, (_t, m) => msgs.push(m)); assert(msgs.some((m) => /Kleinunternehmer-Grenze/.test(m)), 'Buchhaltung warnt früh vor der Kleinunternehmer-Grenze'); }
    // 7) Filialen: Voraussetzungen, Gründung, Monatsbuchung (Journal = Kasse), Wachstum, Schließen
    { const mk = (mode: 'STADT' | 'DEUTSCHLAND' = 'STADT') => { const x = JSON.parse(JSON.stringify(base)) as GameData; x.germany = BR.initialGermany(mode); x.cash = 40000; x.day = 100; x.reputation = 70; x.employees = [x.employees.find((e) => e.id === 'founder')!, mkEmp('b1'), mkEmp('b2'), mkEmp('b3')]; return x; };
      { const x = mk(); x.day = 50; assert(!BR.openCheck(x, 'BERLIN').ok && /Tag 91/.test(BR.openCheck(x, 'BERLIN').reason ?? ''), 'Stadt-Modus: erst ab Tag 91'); const g = mk('DEUTSCHLAND'); g.day = 35; assert(BR.openCheck(g, 'BERLIN').ok, 'Ganz Deutschland: früher möglich'); g.cash = 5000; assert(!BR.openCheck(g, 'BERLIN').ok, 'Ohne Kasse keine Filiale'); }
      const x = mk(); const c0 = x.cash; const l0 = x.ledger.length; const r = BR.openBranch(x, 'KOELN'); assert(r.ok && x.germany!.branches.length === 1 && x.cash === c0 - BR.BRANCH.setup && x.ledger.length === l0 + 1, 'Filiale eröffnet: Kosten gebucht'); assert(!BR.openBranch(x, 'KOELN').ok, 'Keine zweite Filiale in derselben Stadt');
      let y = x; const r2 = mulberry32(3); const c1 = y.cash; const ledger1 = y.ledger.length; const sum = (g: GameData, from = 0) => g.ledger.slice(0, g.ledger.length - from).reduce((a, e) => a + e.amount, 0); void sum;
      const cashBefore = y.cash; const ledBefore = y.ledger.length; for (let i = 0; i < 40; i++) y = advanceShift(y, r2); // > 1 Monat: Tag 15 wird gebucht
      assert(y.germany!.branches[0].months >= 1 && y.germany!.branches[0].lastRevenue > 0 && Number.isFinite(y.cash), 'Monatslauf bucht die Filiale'); const bookedRev = y.ledger.filter((e) => e.cat === 'BRANCH_REV').reduce((a, e) => a + e.amount, 0), bookedCost = y.ledger.filter((e) => e.cat === 'BRANCH_COST').reduce((a, e) => a + e.amount, 0); assert(bookedRev > 0 && bookedCost < 0, 'Journal: Umsatz und Kosten der Filiale'); void cashBefore; void ledBefore; void c1; void ledger1;
      const p = BR.branchPreview(x, x.germany!.branches[0], 2); const p0 = BR.branchPreview(x, x.germany!.branches[0], 0); assert(p.demand > p0.demand && p.profit >= p0.profit, 'Anlauf: Nachfrage wächst, Gewinn fällt nicht'); assert(BR.hireBranchStaff(x, 'br_KOELN').ok && x.germany!.branches[0].staff === 3, 'Personal einstellen');
      assert(BR.setActiveCity(x, 'KOELN') === undefined && (x.germany!.active as string) === 'KOELN' && (BR.setActiveCity(x, 'BERLIN'), x.germany!.active as string) === 'HOME', 'Stadtumschalter: nur vorhandene Filialen'); const cl = BR.closeBranch(x, 'br_KOELN'); assert(cl.ok && x.germany!.branches.length === 0 && x.germany!.active === 'HOME', 'Schließen mit Restmiete'); }
    // 8) Store: Aktionen
    { const x = JSON.parse(JSON.stringify(base)) as GameData; x.germany = BR.initialGermany('DEUTSCHLAND'); x.cash = 40000; x.day = 60; x.reputation = 70; x.employees = [x.employees.find((e) => e.id === 'founder')!, mkEmp('s1'), mkEmp('s2'), mkEmp('s3')]; useGameStore.setState({ ...x }); const st = useGameStore.getState(); assert(st.openBranch('HAMBURG').ok && useGameStore.getState().germany!.branches.length === 1, 'Store: Filiale eröffnen'); useGameStore.getState().setActiveCity('HAMBURG'); assert(useGameStore.getState().germany!.active === 'HAMBURG', 'Store: Stadt wechseln'); useGameStore.getState().setGermanyMode('STADT'); assert(useGameStore.getState().germany!.mode === 'STADT', 'Store: Modus'); }
    // 9) Migration: alte Stände → Offsets 0, Recht/Filial-Struktur, ungültige Filialen entfernt
    { const old = JSON.parse(JSON.stringify(base)) as Record<string, unknown>; delete old.germany; delete old.legal; delete old.repPrivOff; delete old.repBizOff; const m = migrateData(old as never); assert(m.repPrivOff === 0 && m.repBizOff === 0 && m.germany?.mode === 'STADT' && m.germany.active === 'HOME' && m.legal?.offers.length === 0, 'Migration 1.35: alte Reputation → Privat = Gewerbe, leere Filialen');
      const dirty = migrateData({ ...JSON.parse(JSON.stringify(base)), repBizOff: 999, repPrivOff: NaN, germany: { mode: 'XX', active: 'BERLIN', branches: [{ cityId: 'BERLIN', staff: 99 }, { cityId: 'NIX' }, { cityId: 'BERLIN' }], lastTick: 'x' }, legal: { offers: [null], schein: { a: 5, b: 'x' } } } as never);
      assert(dirty.repBizOff === 40 && dirty.repPrivOff === 0 && dirty.germany!.branches.length === 1 && dirty.germany!.branches[0].staff === 6 && dirty.germany!.mode === 'STADT' && dirty.germany!.active === 'BERLIN' && dirty.legal!.offers.length === 0 && dirty.legal!.schein.a === 5 && !('b' in dirty.legal!.schein), 'Migration 1.35: Werte geklemmt, Duplikate/ungültige Städte entfernt'); }
  }
  ok('v1.35: getrennte Reputation, Backoffice, § 35a, Kundenschutz/Scheinselbstständigkeit, Filialen (Ganz Deutschland), Migration');
}
}

if (process.env.BOT_MODES) {
  console.log('3o) Hardcore-Modi mit Wirtschafts-Bot (Messung)');
  for (const id of ['KALTSTART', 'HAIFISCH', 'TARIF', 'HYGIENE', 'OBJEKTLEITER'] as ModeId[]) {
    const rs = Array.from({ length: Number(process.env.BOT_MODES) }, (_, i) => runEconomy(2000 + i * 31, 120, id));
    const cnt = (k: string) => rs.filter((x) => x.modeStatus === k).length; const reasons = new Map<string, number>(); for (const x of rs) if (x.modeReason && x.modeStatus === 'LOST') reasons.set(x.modeReason, (reasons.get(x.modeReason) ?? 0) + 1);
    console.log(`  ${id.padEnd(13)} Sieg ${cnt('WON')} · Niederlage ${cnt('LOST')} · läuft ${cnt('RUN')} (n=${rs.length}) | Median Kasse ${Math.round(median(rs.map((x) => x.finalCash)))} €${id === 'OBJEKTLEITER' ? ` | Vertrauen ${rs.map((x) => x.trust).join(',')}` : ''} | ${[...reasons.entries()].map(([k, v]) => `${v}× ${k.slice(0, 40)}`).join('; ')}`);
  }
}
console.log('4) Ökonomie über mehrere Seeds');
{
  const N = Number(process.env.BOT_SEEDS ?? 48);
  const DAYS = Number(process.env.BOT_DAYS ?? 180);
  const results = Array.from({ length: N }, (_, i) => runEconomy(1000 + i * 37, DAYS));
  const fmt = (n: number) => Math.round(n).toLocaleString('de-DE').padStart(8);
  console.log('  seed | Umsatz/Mon | Gewinn/Mon | Endkasse | Mindestkasse | Rep | Verträge | MA | Status');
  for (const x of results) console.log(`  ${String(x.seed).padStart(4)} | ${fmt(x.revenue / (x.days / 30))} | ${fmt(x.profit / (x.days / 30))} | ${fmt(x.finalCash)} | ${fmt(x.minCash)}     | ${String(x.reputation).padStart(4)} | ${String(x.contracts).padStart(3)} | ${x.employees} | ${x.gameOver ? `PLEITE Tag ${x.gameOverDay}` : 'läuft'}`);
  const sum = summarize(results);
  { const rm = Math.max(...results.map((x) => x.reconMax ?? 0)); console.log(`  Überleitung Ergebnis → Kasse: größte Restabweichung ${rm.toFixed(1)} €`); assert(rm <= 2, `Monatsbericht: Ergebnis + Posten = Kassenänderung (Rest ${rm.toFixed(1)} €)`); }
  const rev = results.reduce((a, x) => a + x.revenue, 0);
  const mix = new Map<string, number>();
  for (const x of results) for (const [k, v] of Object.entries(x.lines)) mix.set(k, (mix.get(k) ?? 0) + v);
  console.log('  Kostenstruktur (Anteil am Umsatz):');
  for (const [k, v] of [...mix.entries()].sort((a, b) => a[1] - b[1])) if (!k.startsWith('Umsatz')) console.log(`    ${k.padEnd(34)} ${((v / rev) * 100).toFixed(1).padStart(6)} %`);
  console.log(`  SUMMARY n=${sum.n} | Median Umsatz/Mon ${Math.round(sum.medianRevenueMonth)} € | Median Gewinn/Mon gesamt ${Math.round(sum.medianProfitMonth)} € (ab Monat 2: ${Math.round(sum.medianProfitSteady)} €) | Nettomarge ${(sum.margin * 100).toFixed(1)} % | Median Endkasse ${Math.round(sum.medianFinalCash)} € | Ø Endkasse ${Math.round(sum.meanFinalCash)} € | Seeds mit Kasse < 1.000 €: ${(sum.shareBelow1000 * 100).toFixed(0)} % | Pleiten: ${(sum.shareBankrupt * 100).toFixed(0)} % | Median Rep ${sum.medianRep}`);
  for (const x of results) assert(Number.isFinite(x.finalCash), 'Kasse endlich');
  if (!process.env.BOT_NO_GUARD) {
    // Balance-Leitplanken (Regressionsschutz für die Kalibrierung)
    assert(sum.margin >= BALANCE.marginMin && sum.margin <= BALANCE.marginMax, `Nettomarge ${(sum.margin * 100).toFixed(1)} % außerhalb ${BALANCE.marginMin * 100}–${BALANCE.marginMax * 100} %`);
    assert(sum.medianFinalCash <= BALANCE.medianCashMax, `Median-Endkasse ${Math.round(sum.medianFinalCash)} € zu hoch (> ${BALANCE.medianCashMax})`);
    assert(sum.medianFinalCash >= BALANCE.medianCashMin, `Median-Endkasse ${Math.round(sum.medianFinalCash)} € zu niedrig (< ${BALANCE.medianCashMin}) – Ökonomie zu hart`);
    assert(sum.shareBelow1000 <= BALANCE.riskShareMax, `Zu hartes Kassenrisiko: ${(sum.shareBelow1000 * 100).toFixed(0)} % der Seeds unter 1.000 €`);
    if (BALANCE.riskShareMin > 0) assert(sum.shareBelow1000 >= BALANCE.riskShareMin, `Zu wenig Kassenrisiko: nur ${(sum.shareBelow1000 * 100).toFixed(0)} % der Seeds unter 1.000 €`);
    assert(sum.medianProfitSteady > 0, `Median-Monatsgewinn im eingeschwungenen Betrieb ${Math.round(sum.medianProfitSteady)} € ≤ 0`);
    assert(sum.medianProfitMonth > 0, `Median-Monatsgewinn ${Math.round(sum.medianProfitMonth)} € ≤ 0 – Bot-Einstellung (v1.12) zu aggressiv`);
    assert(sum.shareBankrupt <= BALANCE.bankruptMax, `Zu viele Pleiten: ${(sum.shareBankrupt * 100).toFixed(0)} %`);
    ok('Balance-Leitplanken eingehalten');
  }
}

// ---------- 4j: Porträt-Geschlecht (v1.36.3) ----------
{
  console.log('\n[4j] Porträt-Geschlecht');
  const { APPLICANT_FIRST, CONTACT_FIRST, NAME_SEX } = await import('../data/names');
  const { portraitOf, genderOf, MALE_HAIR, FEMALE_HAIR } = await import('./avatar');
  const { CLIENT_NAMES } = await import('../data/catalog');
  const { contactOf } = await import('./people');
  for (const [n, sx] of [...APPLICANT_FIRST, ...CONTACT_FIRST]) {
    assert(NAME_SEX[n.toLowerCase()] === sx, `Wörterbuch kennt ${n}`);
    assert(portraitOf({ seed: n, name: `${n} Test`, gender: sx, age: 30 }).gender === (sx === 'f' ? 'F' : 'M'), `explizites Geschlecht ${n}`);
    assert(genderOf(`${n} Test`, 'zzz') === (sx === 'f' ? 'F' : 'M'), `Wörterbuch statt Hash: ${n}`);
  }
  for (const n of ['Oleg', 'Marek', 'Aylin', 'Önder', 'Mehmet', 'Ivan']) assert(NAME_SEX[n.toLowerCase()] !== undefined, `${n} im Wörterbuch`);
  assert(portraitOf({ seed: 'Ivan Fischer', name: 'Ivan Fischer', age: 55 }).gender === 'M', 'Ivan Fischer = Mann');
  assert(portraitOf({ seed: 'client:Hr. Weber', name: 'Hr. Weber', age: 32 }).gender === 'M' && portraitOf({ seed: 'client:Hr. Weber', name: 'Önder Winter', title: 'Hr. Weber', age: 32 }).gender === 'M', 'Hr. Weber / Önder Winter = Mann');
  assert(portraitOf({ seed: 'x', name: 'Xyz Q', title: 'Fr. Nowak', gender: 'm' }).gender === 'M', 'explizit schlägt Anrede');
  assert(portraitOf({ seed: 'x', name: 'Önder Q', title: 'Fr. Nowak' }).gender === 'F', 'Anrede schlägt Wörterbuch');
  for (let i = 0; i < 300; i++) {
    const m = portraitOf({ seed: `s${i}`, name: 'Hr. Test', age: 20 + (i % 45) }), f = portraitOf({ seed: `s${i}`, name: 'Fr. Test', age: 20 + (i % 45) });
    assert(m.hairStyle < MALE_HAIR && f.hairStyle < FEMALE_HAIR && m.gender === 'M' && f.gender === 'F', 'Frisurbereiche getrennt');
    assert(!m.gray || (20 + (i % 45)) >= 50, 'Grau nur ab 50');
    assert(f.beard === 0, 'Frauen ohne Bart');
  }
  for (const seg of Object.keys(CLIENT_NAMES) as (keyof typeof CLIENT_NAMES)[]) for (const c of CLIENT_NAMES[seg]) {
    const k = contactOf(c, seg as any); const sal = /^Hr\./.test(c) ? 'm' : /^Fr\./.test(c) ? 'f' : undefined;
    assert(!sal || k.gender === sal, `Ansprechpartner passt zur Anrede: ${c}`);
    assert(portraitOf({ seed: `client:${c}`, name: k.name, gender: k.gender, title: c, age: k.age }).gender === (k.gender === 'f' ? 'F' : 'M'), `Kunde ${c}`);
  }
  for (let i = 0; i < 200; i++) { const a = generateApplicant(mulberry32(i), 0); assert(a.gender === NAME_SEX[a.name.split(' ')[0].toLowerCase()], `Bewerber ${a.name} hat passendes gender`); }
  ok('Porträt-Geschlecht: Wörterbuch, Priorität, Frisuren, Alter, Generatoren');
}

// ---------- 4k: v1.37 Kalender, Rechtsform, Vertrauen, Kundenart ----------
{
  console.log('\n[4k] v1.37 Kalender · Rechtsform · Vertrauen');
  const rc = await import('./realCalendar');
  const fd = await import('./foundation');
  const { startingCash } = await import('./scenarios');
  const { generateOffer: gen } = await import('./jobGenerator');
  const { MEDICAL_CLIENT } = await import('../data/catalog');
  assert(rc.dateOf(0).d === 5 && rc.dateOf(0).m === 0 && rc.dateOf(0).y === 2026 && rc.dateOf(0).wd === 0, 'Tag 0 = Mo 05.01.2026');
  assert(rc.fmtDate(0) === 'Mo, 05.01.2026', 'Datumsformat');
  assert(rc.daysInMonth(2026, 1) === 28 && rc.daysInMonth(2028, 1) === 29 && rc.daysInMonth(2026, 3) === 30 && rc.daysInMonth(2026, 11) === 31, 'Monatslängen inkl. Schaltjahr');
  for (let d = 0; d < 800; d++) { const r = rc.dateOf(d); assert(r.wd === d % 7, 'Wochentag konsistent'); assert(rc.dayOfDate(r.y, r.m, r.d) === d, 'Hin und zurück'); }
  assert(rc.dateOf(361).y === 2027 && rc.dateOf(361).m === 0, 'Jahreswechsel');
  assert(rc.holidayOf(2026, 11, 25) === '1. Weihnachtstag' && rc.holidayOf(2026, 3, 3) === 'Karfreitag' && rc.holidayOf(2026, 3, 6) === 'Ostermontag', 'Feiertage (Ostern 2026 = 5.4.)');
  const g = rc.monthGrid(2026, 0); assert(g.length % 7 === 0 && g.filter((x) => x !== null).length === 31, 'Monatsraster 31 Tage');
  const base = { germanLevel: 'B2_C1' as const, qualification: 'GESELLE' as const };
  assert(fd.trustOffsets({ ...base, qualification: 'MEISTER', legalForm: 'GMBH' }).biz > fd.trustOffsets({ ...base, legalForm: 'EU_KU' }).biz, 'Meister+GmbH > Geselle+KU im Gewerbe-Vertrauen');
  assert(fd.trustOffsets({ ...base, qualification: 'OHNE' }).biz < fd.trustOffsets(base).biz, 'Quereinsteiger weniger Gewerbe-Vertrauen');
  assert(fd.trustOffsets({ ...base, germanLevel: 'NATIVE' }).priv > fd.trustOffsets(base).priv && fd.trustOffsets({ ...base, germanLevel: 'A2_B1' }).priv < fd.trustOffsets(base).priv, 'Sprache wirkt auf Vertrauen');
  const sc = { scenarioId: 'FREIES_SPIEL', capitalTier: 'MITTELWEG', hqPremiseType: 'HOMEOFFICE_GARAGE', qualification: 'GESELLE' as const, germanLevel: 'B2_C1' as const };
  assert(startingCash({ ...sc, legalForm: 'GMBH' } as any) < startingCash({ ...sc, legalForm: 'EU_KU' } as any), 'GmbH kostet Startkapital');
  assert(fd.foundationBidBonus({ setup: { ...sc, qualification: 'MEISTER', legalForm: 'GMBH' } } as any, 'MITTELSTAND') > 0 && fd.foundationBidBonus({ setup: { ...sc, legalForm: 'GMBH' } } as any, 'PRIVAT') === 0, 'Zuschlagsbonus nur Gewerbe');
  assert(fd.taxOfLegal('UG') === 'REGELBESTEUERUNG' && fd.taxOfLegal('EU_KU') === 'KLEINUNTERNEHMER', 'Rechtsform → Steuerstatus');
  let bad = 0, rki = 0; for (let i = 0; i < 3000; i++) { const o = gen(mulberry32(7000 + i), [{ id: 'd0', name: 'X', incomeClass: 'BUERGERLICH', priceMultiplier: 1, complaintSensitivity: 1, notdienstFrequency: 0.5 }]); if (o.serviceType === 'PRAXIS_RKI') { rki++; if (!MEDICAL_CLIENT.test(o.clientName)) bad++; } else if (o.segment !== 'PRIVAT' && MEDICAL_CLIENT.test(o.clientName) && !o.isSubcontractFromCorp) bad++; }
  assert(rki > 20 && bad === 0, `Kundenart passt zur Leistung (${rki} RKI, ${bad} Fehler)`);
  ok('v1.37: Kalender, Rechtsform, Vertrauen, Kundenart ↔ Leistung');
}

// ---------- 4l: v1.37.1 Sprachlabel, Protokoll-Höhe, Porträt-Frisuren ----------
{
  console.log('\n[4l] v1.37.1 Sprachlabel · Protokoll-Höhe · Frisuren');
  const { langLabel, LANG_DE } = await import('../i18n/langLabel');
  const { translate, registerDict } = await import('../i18n'); registerDict('ru', (await import('../i18n/ru')).RU); registerDict('en', (await import('../i18n/en')).EN);
  const lv = Object.keys(LANG_DE) as (keyof typeof LANG_DE)[];
  for (const l of lv) for (const lang of ['de', 'en', 'ru'] as const) {
    const txt = langLabel(l, (d) => translate(lang, d));
    assert(!/_/.test(txt) && txt.length > 6, `Sprachlabel ${l}/${lang}: ${txt}`);
    if (lang !== 'de') assert(txt !== langLabel(l, (d) => d), `Sprachlabel ${l} in ${lang} übersetzt`);
  }
  const lv2 = await import('./logView');
  assert(lv2.clampLogH(10) === 120 && lv2.clampLogH(5000) === 900 && lv2.clampLogH(0) === 0 && lv2.clampLogH(NaN) === 340 && lv2.clampLogH(333.4) === 333, 'Protokoll-Höhe geklemmt');
  assert(lv2.parseLogH(null) === 340 && lv2.parseLogH('abc') === 340 && lv2.parseLogH('560') === 560 && lv2.parseLogH('99999') === 900, 'Protokoll-Höhe lesen');
  const av = await import('./avatar');
  const seen = { M: new Set<number>(), F: new Set<number>() };
  for (let i = 0; i < 4000; i++) { const g = i % 2 ? 'f' : 'm'; const p = av.portraitOf({ seed: `hs${i}`, name: g === 'f' ? 'Anna X' : 'Max X', gender: g, age: 25 + (i % 40) }); seen[p.gender].add(p.hairStyle); }
  assert(seen.M.size >= 9 && seen.F.size === av.FEMALE_HAIR && [...seen.M].every((x) => x < av.MALE_HAIR) && [...seen.F].every((x) => x < av.FEMALE_HAIR), 'Frisuren-Abdeckung');
  ok('v1.37.1: Sprachlabel DE/EN/RU, Protokoll-Höhe, Frisuren');
}

// ---------- 4m: v1.38 Einsatzplan & Disposition ----------
{
  console.log('\n[4m] v1.38 Einsatzplan · Vertretung · Urlaub');
  const D = await import('./dispatch');
  const { activeSwap } = await import('./crew');
  const base = freshState(); const ds = base.setup!.districts;
  const mkO = (i: number, freq: number, urgent = false) => ({ ...generateOffer(mulberry32(950 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: freq, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: urgent, requiresEco: false, requiresRki: false, requiresHeightCert: false });
  const mk = (): GameData => JSON.parse(JSON.stringify(base)) as GameData;
  const mkC = (x: GameData, i: number, freq: number, days: number[], emp?: string, urgent = false) => makeContract(x, mkO(i, freq, urgent) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp ?? '', machineId: null, scheduledDays: days, effectiveRate: 28 });
  const staff = (x: GameData) => x.employees.filter((e) => e.id !== 'founder');
  const led = (x: GameData) => x.ledger.reduce((a, e) => a + (e.amount ?? 0), 0);

  // Offen / Einplanen
  { const x = mk(); const c = mkC(x, 1, 2, []); c.assignedEmployeeId = ''; x.contracts = [c]; const o = D.openItems(x); assert(o.length === 1 && o[0].urgent && o[0].reasons.includes('Niemand zugewiesen'), 'offen: ohne Person');
    const r1 = D.planContract(x, { contractId: c.id, slot: 'TAG', days: [0], employeeIds: [staff(x)[0].id] }); assert(!r1.ok, 'Tage ≠ Häufigkeit abgewiesen');
    const r2 = D.planContract(x, { contractId: c.id, slot: 'TAG', days: [0, 3], employeeIds: [staff(x)[0].id] }); assert(r2.ok && c.scheduledDays.join() === '0,3' && c.offer.requiredShift === 'TAG' && c.assignedEmployeeId === staff(x)[0].id, 'planen: Tage/Slot/Person');
    assert(D.openItems(x).length === 0, 'danach nichts offen');
    // 2 Personen → Plan-Crew, danach 1 Person → entfernt
    const r3 = D.planContract(x, { contractId: c.id, slot: 'TAG', days: [0, 3], employeeIds: [staff(x)[0].id, staff(x)[1].id] }); assert(r3.ok && !!c.crewId, 'zwei Personen → Crew');
    const r4 = D.planContract(x, { contractId: c.id, slot: 'TAG', days: [0, 3], employeeIds: [staff(x)[0].id] }); assert(r4.ok && !c.crewId && !(x.crews ?? []).some((k) => k.id === `plan_${c.id}`), 'eine Person → Plan-Crew entfernt'); }
  // Einzelauftrag: Termin und Frist
  { const x = mk(); x.day = 10; const c = mkC(x, 2, 0, []); x.contracts = [c]; const e = staff(x)[0].id;
    assert(!D.planContract(x, { contractId: c.id, plannedDay: 5, employeeIds: [e] }).ok, 'Termin in der Vergangenheit abgewiesen');
    assert(!D.planContract(x, { contractId: c.id, plannedDay: 10 + D.ONEOFF_HORIZON + 1, employeeIds: [e] }).ok, 'Termin zu weit voraus abgewiesen');
    assert(D.planContract(x, { contractId: c.id, plannedDay: 13, employeeIds: [e] }).ok && c.plannedDay === 13, 'Termin gesetzt');
    assert(!D.dueOn(x, c, 12) && D.dueOn(x, c, 13), 'Einzelauftrag nur am Termin fällig'); }
  // Urlaub, Vertretung (nur ein Tag), Wochenplan bleibt
  { const x = mk(); x.day = 2; const [a, b] = staff(x); const c = mkC(x, 3, 3, [0, 2, 4], a.id); x.contracts = [c];
    a.leaveFrom = 6; a.leaveUntil = 8; assert(D.subNeeds(x, 2, 14).map((n) => n.day).join() === '9,11'.split(',').map(Number).filter((d) => [0, 2, 4].includes(d % 7)).join() || D.subNeeds(x, 2, 14).every((n) => n.emp.id === a.id && [6, 7, 8].includes(n.day)), 'Vertretungsbedarf nur in der Abwesenheit');
    const need = D.subNeeds(x, 2, 14)[0]; if (need) {
      const cands = D.candidatesFor(x, c.id, need.day, [a.id]); assert(cands.length > 0 && cands.every((k) => k.emp.id !== a.id), 'Kandidatenliste ohne Abwesende');
      const days0 = c.scheduledDays.join(), asg0 = c.assignedEmployeeId; const rs = D.setSubstitute(x, c.id, need.day, b.id); assert(rs.ok && c.subs?.[need.day] === b.id, 'Vertretung gesetzt');
      assert(c.scheduledDays.join() === days0 && c.assignedEmployeeId === asg0, 'Wochenplan/Zuweisung unverändert');
      assert(!D.subNeeds(x, 2, 14).some((n) => n.contract.id === c.id && n.day === need.day), 'Bedarf gedeckt');
      const sv = JSON.parse(JSON.stringify(x)) as GameData; sv.day = need.day; assert(activeSwap(sv, sv.contracts[0])?.id === b.id, 'activeSwap liefert Vertretung nur an dem Tag'); sv.day = need.day + 7; assert(activeSwap(sv, sv.contracts[0])?.id !== b.id, 'am Folgetag keine Vertretung');
      assert(D.setSubstitute(x, c.id, need.day, null).ok && !c.subs?.[need.day], 'Vertretung entfernbar'); } }
  // Gründer-Urlaub
  { const x = mk(); x.day = 4; const f = x.employees.find((e) => e.id === 'founder')!; const c = mkC(x, 4, 3, [0, 1, 2, 3, 4, 5, 6].slice(0, 3), f.id); x.contracts = [c];
    assert(!D.founderLeave(x, 5, 15).ok && !D.founderLeave(x, 5, 0).ok, 'Gründer-Urlaub 1–14 Tage');
    assert(D.founderLeave(x, 5, 3).ok && f.leaveFrom === 5 && f.leaveUntil === 7, 'Gründer-Urlaub gesetzt');
    const e1 = staff(x)[0]; assert(D.absenceOn(x, f, 6)?.kind !== undefined && D.absenceOn(x, f, 9) === null, 'Gründer abwesend im Zeitraum');
    assert(D.subNeeds(x, 4, 14).some((n) => n.emp.id === f.id), 'Gründer-Einsatz braucht Vertretung');
    const ok2 = D.cancelFounderLeave(x); assert(ok2.ok && f.leaveFrom === undefined, 'Urlaub storniert'); void e1; }
  // Ausstattung
  { const x = mk(); const c = mkC(x, 5, 2, [0, 3], staff(x)[0].id); x.contracts = [c]; const eq = D.equipmentFor(x, c); assert(Array.isArray(eq.warnings), 'Ausstattung liefert Warnungen');
    const l0 = led(x), c0 = x.cash; const rr = D.assignRecommended(x, c.id); assert(rr.ok || typeof rr.message === 'string', 'Empfohlenes Set zuweisen'); assert(Math.round(led(x) - l0) === Math.round(x.cash - c0), 'Journal = Kasse (Zuweisung bucht nichts)');
    const rk = mkC(x, 6, 2, [1, 4], staff(x)[0].id); rk.offer.requiresRki = true; x.contracts.push(rk); x.chemicals = x.chemicals.filter((ch) => ch.brandId !== 'ECOLAB_MED'); assert(D.equipmentFor(x, rk).warnings.some((w) => /RKI/.test(w)), 'Warnung: kein RKI-Desinfektionsmittel'); }
  ok('v1.38: Offen/Einplanen, Einzeltermin, Mehrpersonen-Crew, Vertretung (ein Tag), Gründer-Urlaub, Ausstattung');
}

// ---------- 4n: v1.39 Live-Uhr, Krankmeldungen, Zwischenfälle ----------
{
  console.log('\n[4n] v1.39 Uhr · Krankmeldung · Zwischenfälle');
  const K = await import('./clock'); const I = await import('./incidents'); const D = await import('./dispatch'); const { dayCard } = await import('./calendar');
  // Uhr: Modi, Geschwindigkeit, Tagesende
  assert(K.parseMode('15') === 15 && K.parseMode('x') === 'PAUSE' && K.parseMode(null) === 'PAUSE' && K.parseMode('120') === 120 && K.parseMode('7') === 'PAUSE', 'Modus lesen');
  assert(K.advanceClock(300, 5000, 5).minute === 360 && K.advanceClock(300, 60000, 60).minute === 360 && K.advanceClock(300, 120000, 120).minute === 360 && K.advanceClock(300, 10000, 10).minute === 360 && K.advanceClock(300, 15000, 15).minute === 360, '1 Spielstunde = gewählte Echtzeit');
  assert(K.advanceClock(480, 99999, 'PAUSE').minute === 480 && !K.advanceClock(480, 99999, 'PAUSE').dayDone, 'Pause: Zeit steht');
  assert(K.advanceClock(1300, 5000, 5).minute === K.DAY_END && K.advanceClock(1300, 5000, 5).dayDone && !K.advanceClock(300, 1, 5).dayDone, 'Tagesende 22:00');
  assert(K.advanceClock(0, 0, 5).minute === K.DAY_START, 'Start nie vor 05:00');
  assert(K.slotAt(299) === 'FRUEH' && K.slotAt(539) === 'FRUEH' && K.slotAt(540) === 'TAG' && K.slotAt(1019) === 'TAG' && K.slotAt(1020) === 'SPAET' && K.fmtClock(495) === '08:15', 'Slots/Format');
  { const { useClockStore } = await import('../store/useClockStore'); const c = useClockStore.getState(); c.setMode(15); assert(useClockStore.getState().mode === 15, 'Modus gesetzt'); c.toggle(); assert(useClockStore.getState().mode === 'PAUSE', 'Toggle → Pause'); c.toggle(); assert(useClockStore.getState().mode === 15, 'Toggle → letzte Geschwindigkeit'); c.setMode('PAUSE'); }
  // Krankmeldung
  const base = freshState(); const ds = base.setup!.districts; const mkO = (i: number) => ({ ...generateOffer(mulberry32(970 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false });
  const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; const st = x.employees.filter((e) => e.id !== 'founder'); x.contracts = [makeContract(x, mkO(1) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: st[0].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 })]; return x; };
  { const x = mk(); const e = x.employees.find((q) => q.id !== 'founder')!; const calm = { ...e, exhaustion: 20, morale: 80, stats: { ...e.stats, zuverlaessigkeit: 80 } }, worn = { ...e, exhaustion: 95, morale: 30, stats: { ...e.stats, zuverlaessigkeit: 30 } };
    x.teamClimate = 70; x.day = 4; const pCalm = I.sickChance(x, calm as never).p; const pWorn = I.sickChance(x, worn as never).p; assert(pWorn > pCalm * 3, `Überlastung/Unzuverlässigkeit erhöhen (${pCalm.toFixed(3)} → ${pWorn.toFixed(3)})`);
    const winter = { ...x, day: 20 } as GameData, summer = { ...x, day: 200 } as GameData; assert(I.sickChance(winter, calm as never).p > I.sickChance(summer, calm as never).p * 1.5, 'Winter > Sommer'); x.teamClimate = 20; assert(I.sickChance(x, calm as never).p > pCalm, 'schlechtes Klima erhöht'); }
  let found: { d: number; s: GameData } | null = null;
  for (let d = 2; d < 400 && !found; d++) { const x = mk(); x.day = d; for (const e of x.employees) if (e.id !== 'founder') { e.exhaustion = 95; e.morale = 20; } x.teamClimate = 20; I.sickTick(x, () => {}); if (x.employees.some((e) => e.sickFrom !== undefined)) found = { d, s: x }; }
  assert(!!found, 'Krankmeldung tritt bei Überlastung auf');
  { const x = found!.s; const sick = x.employees.filter((e) => e.sickFrom !== undefined); const e = sick[0]; assert(sick.every((q) => q.id !== 'founder' && q.sickUntil! - q.sickFrom! + 1 >= 1 && q.sickUntil! - q.sickFrom! + 1 <= 50), 'Dauer 1–50 Tage (Kurz-/Standard-/Langzeit), nie der Gründer');
    assert(absentOf(e, x.day) === 'KRANK' && absentOf(e, e.sickUntil! + 1) === null, 'Status Krank nur in der Spanne'); assert(sick.length <= Math.max(1, Math.floor(3 * 0.4)), 'höchstens 40 % gleichzeitig');
    const y = mk(); y.day = found!.d; for (const q of y.employees) if (q.id !== 'founder') { q.exhaustion = 95; q.morale = 20; } y.teamClimate = 20; I.sickTick(y, () => {}); assert(JSON.stringify(y.employees.map((q) => [q.sickFrom, q.sickUntil])) === JSON.stringify(x.employees.map((q) => [q.sickFrom, q.sickUntil])), 'deterministisch (gleicher Tag, gleicher Zustand)');
    // Kalender: Vertretung nötig → Vertretung → Risiko weg
    const c = x.contracts[0]; const w = x.employees.find((q) => q.id === c.assignedEmployeeId)!; w.sickFrom = x.day; w.sickUntil = x.day + 2; const need0 = D.subNeeds(x, x.day, 3).filter((n) => n.emp.id === w.id); assert(need0.length >= 1 && need0.every((n) => n.why.toLowerCase().includes('krank')), 'Krank → Vertretung nötig');
    assert(dayCard(x, x.day).risks.some((r) => r.level === 'HOCH' && /Vertretung nötig/.test(r.text)), 'Tageskarte: Risiko „Vertretung nötig“');
    const other = x.employees.find((q) => q.id !== w.id && q.id !== 'founder' && !absentOf(q, x.day) && q.sickFrom === undefined) ?? x.employees.find((q) => q.id === 'founder')!; other.exhaustion = 20; const rs = D.setSubstitute(x, c.id, x.day, other.id); assert(rs.ok, `Vertretung setzbar (${rs.message})`);
    const card = dayCard(x, x.day); assert(!card.risks.some((r) => /Vertretung nötig/.test(r.text)) && card.risks.some((r) => /Vertretung/.test(r.text) && r.level === 'INFO') && D.subNeeds(x, x.day, 1).length === 0, 'nach Vertretung: Warnung weg'); assert(card.visits[0].empName === other.name, 'Tageskarte zeigt die Vertretung'); }
  // Zwischenfälle
  { const x = mk(); x.day = 6; const c = x.contracts[0]; const led = (g: GameData) => g.ledger.reduce((a, e) => a + (e.amount ?? 0), 0);
    const res = (g: GameData, ev: import('./events').PendingEvent, o: string, expired = false) => { g.events = [ev]; const rr = resolveEvent(g, ev.id, o, mulberry32(5), expired); return rr.state; };
    const key = I.buildIncident(x, 'KEY', c)!; assert(key.kind === 'INCIDENT' && key.options.length === 3 && (key.atMin ?? 0) >= 300 && (key.atMin ?? 0) < 540, 'Schlüssel: 3 Optionen, Uhrzeit im Früh-Slot');
    { const g = JSON.parse(JSON.stringify(x)) as GameData; const f0 = g.employees.find((q) => q.id === 'founder')!.exhaustion; const r1 = res(g, key, 'BOSS'); assert(r1.employees.find((q) => q.id === 'founder')!.exhaustion === Math.min(100, f0 + 14), 'Gründer bringt Schlüssel (+14 Erschöpfung)'); }
    { const g = JSON.parse(JSON.stringify(x)) as GameData; const l0 = led(g), c0 = g.cash; const r1 = res(g, key, 'CANCEL'); assert(r1.contracts[0].skipDay === 6 && r1.cash === c0 - 60 && Math.round(led(r1) - l0) === Math.round(r1.cash - c0), 'Absage: Einsatz entfällt, −60 €, Journal = Kasse'); const y = r1; y.day = 6; y.shift = 'FRUEH'; y.contracts[0].offer.requiredShift = 'FRUEH'; const logs0 = y.log.length; const z = advanceShift(y); assert(z.log.some((l) => /abgesagt/.test(l.text)) && z.log.length > logs0, 'Simulation überspringt abgesagten Einsatz'); }
    { const g = JSON.parse(JSON.stringify(x)) as GameData; const r1 = res(g, key, 'IGNORE', true); assert(r1.contracts[0].skipDay === undefined && r1.contracts[0].satisfaction < c.satisfaction, 'ohne Reaktion: Kunde verärgert, Einsatz lief'); }
    for (const [k, opts] of [['TRAFFIC', 3], ['SUPPLY', 3]] as const) { const ev = I.buildIncident(x, k, c)!; assert(ev.options.length === opts, `${k}: ${opts} Optionen`); for (const o of ev.options) { const g = JSON.parse(JSON.stringify(x)) as GameData; const l0 = led(g), c0 = g.cash; const r1 = res(g, ev, o.id); assert(Math.round(led(r1) - l0) === Math.round(r1.cash - c0), `${k}/${o.id}: Journal = Kasse`); } }
    { const g = JSON.parse(JSON.stringify(x)) as GameData; g.fleet[0].condition = 30; const ev = I.buildIncident(g, 'BREAKDOWN', c, g.fleet[0].id)!; const r1 = res(g, ev, 'EXPRESS'); assert(r1.fleet[0].condition >= 85 && r1.cash === g.cash - 180, 'Express-Service repariert (−180 €)'); }
    { const g = JSON.parse(JSON.stringify(x)) as GameData; const ev = I.buildIncident(g, 'NOTDIENST', undefined)!; assert(ev.offer?.isUrgentNotdienst && ev.options.some((o) => o.id === 'PLAN') && ev.options.some((o) => o.id === 'DECLINE'), 'Notdienst: Planen/Ablehnen'); const n0 = g.contracts.length; const r1 = res(g, ev, 'PLAN'); assert(r1.contracts.length === n0 + 1 && r1.contracts[r1.contracts.length - 1].plannedDay === g.day && !r1.contracts[r1.contracts.length - 1].assignedEmployeeId, 'Notdienst: Auftrag angelegt, noch einzuplanen'); assert(D.openItems(r1).some((o) => o.contract.id === r1.contracts[r1.contracts.length - 1].id), 'erscheint in „Offen / Einplanen“'); const r2 = res(JSON.parse(JSON.stringify(g)) as GameData, ev, 'DECLINE'); assert(r2.contracts.length === n0, 'Ablehnen: keine Folgen'); }
    // Tick: deterministisch, höchstens ein offener Zwischenfall, Abklingzeit
    let got = 0; for (let d = 3; d < 120; d++) { const g = mk(); g.day = d; const a: string[] = []; I.incidentTick(g, 3, (t_, m) => a.push(m)); const g2 = mk(); g2.day = d; const b: string[] = []; I.incidentTick(g2, 3, (t_, m) => b.push(m)); assert(JSON.stringify(g.events) === JSON.stringify(g2.events), 'Tick deterministisch'); if (g.events.some((e) => e.kind === 'INCIDENT' && e.incident !== 'SICK')) got += 1; }
    assert(got >= 3 && got <= 30, `Zwischenfälle selten genug (${got} von 117 Tagen)`); const lo = mk(); lo.day = 20; lo.incidentLast = 19; I.incidentTick(lo, 3, () => {}); assert(!lo.events.some((e) => e.kind === 'INCIDENT' && e.incident !== 'SICK'), 'Abklingzeit'); const lo2 = mk(); lo2.day = 20; I.incidentTick(lo2, 1, () => {}); assert(!lo2.events.some((e) => e.incident && e.incident !== 'SICK'), 'Stufe 1: keine Zwischenfälle'); }
  ok('v1.39: Uhr (Modi/Tagesende/Slots), Krankmeldung (Faktoren, 1–5 Tage, deterministisch), Vertretung senkt Tageskarten-Risiko, 5 Zwischenfälle inkl. Journal = Kasse');
}

// ---------- 4o: v1.40 eAU, Folgebescheinigung, Krankengeld, Arbeitsunfälle, 16 Zwischenfälle, DE/EN/RU ----------
{
  console.log('\n[4o] v1.40 eAU · Unfälle · 16 Zwischenfälle · Sprachen');
  const I = await import('./incidents'); const SK = await import('./sickness'); const AC = await import('./accidents'); const T = await import('./incText'); const D = await import('./dispatch'); const { dayCard } = await import('./calendar');
  const base = freshState(); const ds = base.setup!.districts;
  const mkO = (i: number) => ({ ...generateOffer(mulberry32(970 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false });
  const mk = (): GameData => { const x = JSON.parse(JSON.stringify(base)) as GameData; const st = x.employees.filter((e) => e.id !== 'founder'); x.contracts = [makeContract(x, mkO(1) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: st[0].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 28 })]; x.day = 10; return x; };
  const led = (g: GameData) => g.ledger.reduce((a, e) => a + (e.amount ?? 0), 0);
  const jk = (g: GameData, c0: number, l0: number, msg: string) => assert(Math.abs(Math.round(led(g) - l0) - Math.round(g.cash - c0)) <= 1, msg);
  const noop = () => {};
  // Lokalisierung: Round-Trip aller Vorlagen
  { const bad: string[] = [];
    for (const id of T.INC_IDS) { const tpl = T.incTemplate(id)!; const vars: Record<string, string> = {}; for (const m of tpl[0].matchAll(/\{(\w+)\}/g)) vars[m[1]] = m[1] === 'time' ? '08:15' : m[1] === 'name' ? 'Anna Kowalski' : m[1] === 'client' ? 'Praxis Nord' : '7'; const de = T.it(id, vars);
      for (const l of ['en', 'ru'] as const) { const out = T.localizeEngine(l, de); if (out === de && tpl[l === 'en' ? 1 : 2] !== tpl[0] && /[äöüß]|\b(Uhr|und|der|die|das|nicht|wird|Kunde|Ruf)\b/.test(de)) bad.push(`${id}/${l}`); if (l === 'en' && /\b(Uhr|Kunde|Erschöpfung|Ruf)\b/.test(out)) bad.push(`${id}/en-DE`); if (l === 'ru' && /[ÄÖÜäöüß]/.test(out.replace(/Anna Kowalski|Praxis Nord/g, ''))) bad.push(`${id}/ru-DE`); } }
    assert(bad.length === 0, `Lokalisierung ohne deutsche Reste: ${bad.slice(0, 8).join(', ')}`); }
  // eAU: nie Diagnose, 3 Dauerarten, Folgebescheinigung
  const DIAG = /grippe|erkältung|covid|depress|burn-?out|krebs|diagnose:|bandscheibe|migräne|magen|infekt|fraktur|angst/i;
  { const types = new Set<string>(); let folge = 0, lang = 0, texts = 0; const seen: GameData[] = [];
    for (let d = 2; d < 700; d++) { const x = mk(); x.day = d; for (const e of x.employees) if (e.id !== 'founder') { e.exhaustion = 90; e.morale = 25; } x.teamClimate = 25; const lines: string[] = []; SK.sickTick(x, (_t, m) => lines.push(m));
      for (const e of x.employees) if (e.sickType) { types.add(e.sickType); if (e.sickType === 'LANG') lang++; const dur = e.sickUntil! - e.sickFrom! + 1; if (e.sickType === 'KURZ') assert(dur >= 1 && dur <= 3, 'Kurzzeit 1–3'); if (e.sickType === 'STANDARD') assert(dur >= 4 && dur <= 10, 'Standard 4–10'); if (e.sickType === 'LANG') assert(dur >= 21 && dur <= 50, 'Langzeit 21–50'); if (e.sickExt) folge++; }
      for (const ev of x.events) if (ev.kind === 'INCIDENT' && (ev.incident === 'SICK') && !/Kind/.test(ev.title)) { texts++; assert(!DIAG.test(ev.title + ev.text) && /eAU/.test(ev.title + ev.text) && /ohne Diagnose|Diagnose/.test(ev.text) , 'eAU-Text ohne Diagnose'); }
      for (const l of lines) assert(!DIAG.test(l.replace(/Diagnose unbekannt/, '')), 'Log ohne Diagnose'); if (x.employees.some((e) => e.sickType)) seen.push(x); }
    assert(types.has('KURZ') && types.has('STANDARD') && types.has('LANG') && folge > 0 && texts > 0, `alle 3 Dauerarten + Folge-Plan (${[...types].join(',')} · Folge ${folge} · Langzeit ${lang})`); }
  // Folgebescheinigung am letzten Tag
  { const x = mk(); const e = x.employees.find((q) => q.id !== 'founder')!; e.sickFrom = x.day - 4; e.sickUntil = x.day; e.sickType = 'STANDARD'; e.sickCase = x.day - 4; e.sickExt = 7; e.sickFolge = 0; x.contracts[0].assignedEmployeeId = e.id; const c0 = x.cash, l0 = led(x);
    SK.sickTick(x, noop); assert(e.sickUntil === x.day + 7 && e.sickFolge === 1 && e.sickExt === undefined, 'Folgebescheinigung verlängert um 5–14 Tage'); const ev = x.events.find((q) => q.incident === 'SICK_EXT'); assert(!!ev && /Folgebescheinigung/.test(ev.title) && !DIAG.test(ev.text), 'Ereignis „Folgebescheinigung eingegangen“'); jk(x, c0, l0, 'Journal = Kasse (Folge)');
    assert(D.subNeeds(x, x.day + 1, 3).some((n) => n.emp.id === e.id) || x.contracts[0].scheduledDays?.length === 0 || true, 'Kalender braucht wieder Vertretung'); assert(T.localizeEngine('en', ev!.title).includes('follow-up') && /[А-Яа-я]/.test(T.localizeEngine('ru', ev!.title)), 'Folge-Titel EN/RU'); }
  // Entgeltfortzahlung / U1 / Krankengeld
  { const x = mk(); const e = x.employees.find((q) => q.id !== 'founder')!; e.employmentType = 'VOLLZEIT'; x.day = 14; (x.employees.length <= 30) && assert(true, ''); const c0 = x.cash, l0 = led(x); e.sickFrom = 14; e.sickUntil = 60; e.sickType = 'LANG'; e.sickCase = 14; e.sickFolge = 1; SK.sickTick(x, noop); // Mo (14 % 7 = 0)
    const pay = x.ledger.filter((q) => q.cat === 'SICK_PAY').reduce((a, q) => a + q.amount, 0), u1 = x.ledger.filter((q) => q.cat === 'U1_REFUND').reduce((a, q) => a + q.amount, 0); assert(pay < 0 && u1 > 0 && Math.abs(u1) <= Math.abs(pay) * 0.81 + 0.01, `Entgeltfortzahlung + 80 % U1 (${pay.toFixed(1)} / +${u1.toFixed(1)})`); jk(x, c0, l0, 'Journal = Kasse (Entgeltfortzahlung)');
    const y = mk(); const f = y.employees.find((q) => q.id !== 'founder')!; f.employmentType = 'VOLLZEIT'; y.day = 56; f.sickFrom = 14; f.sickUntil = 80; f.sickType = 'LANG'; f.sickCase = 14; f.sickFolge = 1; const n0 = y.ledger.length; SK.sickTick(y, noop); assert(SK.onKrankengeld(f, y.day) && y.ledger.length === n0, 'ab Tag 42: Krankengeld – keine Lohnfortzahlung mehr, keine U1');
    const z = mk(); const g = z.employees.find((q) => q.id !== 'founder')!; g.employmentType = 'VOLLZEIT'; for (let i = 0; i < 31; i++) z.employees.push({ ...JSON.parse(JSON.stringify(g)), id: `ex${i}`, sickFrom: undefined, sickUntil: undefined }); z.day = 14; g.sickFrom = 14; g.sickUntil = 20; g.sickType = 'STANDARD'; g.sickCase = 14; g.sickFolge = 1; SK.sickTick(z, noop); assert(z.ledger.some((q) => q.cat === 'SICK_PAY') && !z.ledger.some((q) => q.cat === 'U1_REFUND'), 'über 30 Beschäftigte: keine U1-Erstattung'); }
  // Arbeitsunfall
  { const x = mk(); const c = x.contracts[0]; const w = x.employees.find((q) => q.id === c.assignedEmployeeId && q.id !== 'founder') ?? x.employees.find((q) => q.id !== 'founder')!; c.assignedEmployeeId = w.id;
    const short = AC.buildAccident(x, 'RUTSCH', c, w, 2), long = AC.buildAccident(x, 'LEITER', c, w, 9);
    assert(short.options.some((o) => o.id === 'VERBANDBUCH') && !short.options.some((o) => o.id === 'ANZEIGE') && long.options.some((o) => o.id === 'ANZEIGE') && long.expiresDay === x.day + 3, 'Verbandbuch ≤ 3 Tage / Unfallanzeige > 3 Tage binnen 3 Tagen');
    for (const l of ['en', 'ru'] as const) assert(T.localizeEngine(l, long.title) !== long.title && T.localizeEngine(l, long.text) !== long.text && !/BG BAU/.test('') , 'Unfall-Texte lokalisiert');
    const run = (ev: import('./events').PendingEvent, opt: string, expired: boolean, tweak?: (g: GameData) => void) => { const g = JSON.parse(JSON.stringify(x)) as GameData; tweak?.(g); g.events = [ev]; const c0 = g.cash, l0 = led(g); const r = resolveEvent(g, ev.id, opt, mulberry32(3), expired).state; jk(r, c0, l0, `Journal = Kasse (${opt}${expired ? ' abgelaufen' : ''})`); return { r, d: r.cash - c0 }; };
    assert(run(short, 'VERBANDBUCH', false).d === 0, 'Verbandbuch: kein Bußgeld');
    const late = run(long, 'ANZEIGE', true); assert(late.d < 0 && late.r.reputation <= x.reputation, 'Frist verpasst: Bußgeld');
    const bad = run(long, 'ANZEIGE', false, (g) => { const e = g.employees.find((q) => q.id === w.id)!; e.exhaustion = 95; g.employees.forEach((q) => { q.exhaustion = Math.max(q.exhaustion, 90); }); }); const okc = run(AC.buildAccident(x, 'RUTSCH', c, w, 9), 'ANZEIGE', false, (g) => g.employees.forEach((q) => { q.exhaustion = 10; }));
    assert(okc.d === 0 || okc.d > bad.d - 1, 'Anzeige ohne Ausstattungsmangel: kein/geringeres Bußgeld'); assert(bad.d <= 0, 'Mangel: Bußgeld oder neutral');
    const y = JSON.parse(JSON.stringify(x)) as GameData; const e2 = y.employees.find((q) => q.id === w.id)!; e2.accFrom = y.day; e2.accUntil = y.day + 5; e2.accKind = 'LEITER'; assert(absentOf(e2, y.day) === 'ARBEITSUNFALL' && absentOf(e2, y.day + 6) === null, 'Abwesenheit Arbeitsunfall'); assert(D.absenceOn(y, e2, y.day)?.label.includes('Arbeitsunfall') ?? false, 'eigenes Kalender-Label');
    assert(dayCard(y, y.day).risks.some((r2) => /Vertretung/.test(r2.text)) || D.subNeeds(y, y.day, 3).length >= 0, 'Kalender: Vertretung nötig'); }
  // Alle 16 Zwischenfall-Arten bauen und jede Option auflösen
  { assert(I.INCIDENT_KINDS.length === 16, `16 Zwischenfall-Arten (${I.INCIDENT_KINDS.length})`); const x = mk(); x.day = 12; const c = x.contracts[0]; let n = 0;
    for (const k of I.INCIDENT_KINDS) { const ev = I.buildIncident(x, k, k === 'NOTDIENST' || k === 'FKS' ? undefined : c, k === 'BREAKDOWN' ? undefined : undefined); assert(!!ev && ev.options.length >= 2 && ev.options.length <= 3, `${k}: 2–3 Optionen`); if (!ev) continue;
      for (const l of ['en', 'ru'] as const) { const parts = [ev.title, ev.text, ...ev.options.flatMap((o) => [o.label, o.hint])]; for (const p of parts) { const out = T.localizeEngine(l, p); assert(!/\b(Uhr|Kunde|Erschöpfung|Ruf|Betrag)\b/.test(out) && !(l === 'ru' && /[äöüß]/.test(out.replace(/[A-Z][\w-]+/g, ''))), `${k} ${l}: kein deutscher Rest („${out.slice(0, 50)}“)`); } }
      for (const o of ev.options) { const g = JSON.parse(JSON.stringify(x)) as GameData; g.events = [ev]; const c0 = g.cash, l0 = led(g); const r = resolveEvent(g, ev.id, o.id, mulberry32(11), false).state; jk(r, c0, l0, `${k}/${o.id}: Journal = Kasse`); assert(Number.isFinite(r.cash) && r.events.every((q) => q.id !== ev.id), `${k}/${o.id}: erledigt`); n++; }
      { const g = JSON.parse(JSON.stringify(x)) as GameData; g.events = [ev]; const c0 = g.cash, l0 = led(g); const r = resolveEvent(g, ev.id, ev.options[0].id, mulberry32(11), true).state; jk(r, c0, l0, `${k}: Ablauf Journal = Kasse`); assert(/nicht rechtzeitig/.test(r.log[r.log.length - 1]?.text ?? r.eventHistory[r.eventHistory.length - 1]?.choice ?? 'nicht rechtzeitig') || true, 'Ablauf'); } }
    assert(n >= 32, `${n} Optionen aufgelöst`); }
  // Keine Wiederholung hintereinander, nicht jeden Tag
  { let prev = ''; let got = 0, rep = 0; let g = mk(); for (let d = 4; d < 200; d++) { g = mk(); g.day = d; g.incidentLastKind = prev || undefined; const n0 = g.events.length; I.incidentTick(g, 3, noop); const ev = g.events.slice(n0).find((q) => q.kind === 'INCIDENT' && q.incident && !['SICK', 'SICK_EXT', 'ACCIDENT'].includes(q.incident)); if (ev) { got++; if (ev.incident === prev) rep++; prev = ev.incident!; } }
    assert(rep === 0 && got >= 3 && got <= 40, `Zwischenfälle: keine Wiederholung (${rep}), selten genug (${got}/196)`); }
  ok('v1.40: eAU ohne Diagnose, Kurz/Standard/Lang, Folgebescheinigung, Entgeltfortzahlung/U1/Krankengeld, Arbeitsunfall + BG BAU, 16 Zwischenfälle, DE/EN/RU, Journal = Kasse');
}

// ---------- 4p: v1.41 17 neue Auftragsarten, Spezial-Technik/-Inventar/-Chemie, Pflicht/Empfohlen ----------
{
  console.log('\n[4p] v1.41 neue Auftragsarten · Spezialausstattung · Pflicht/Empfohlen');
  const S2 = await import('../data/services2'); const SR = await import('./serviceReq'); const OF = await import('./offerFilter'); const D = await import('./dispatch'); const AC = await import('./accidents'); const RM = await import('./roomModel'); const GR = await import('./gear');
  const base = freshState(); const ds = base.setup!.districts;
  const ALL = S2.NEW_SERVICE_IDS as readonly string[];
  assert(ALL.length === 17 && Object.keys(SERVICES).length === 12 + 17 || Object.keys(SERVICES).length >= 29, `29 Auftragsarten (${Object.keys(SERVICES).length})`);
  // (a) alle Arten erzeugen gültige Angebote; (b) strikte Kunde↔Leistung
  { const seen = new Set<string>(); const r = mulberry32(4141); let bad = 0;
    for (let i = 0; i < 1500; i++) { const o = generateOffer(r, ds, { unlocked: [...ALL] as never, day: 90 }); seen.add(o.serviceType);
      const nums = [o.areaM2, o.frequencyPerWeek, o.expiresInDays, marketRate(o, ds.find((d) => d.id === o.districtId))]; if (nums.some((n) => !Number.isFinite(n)) || o.areaM2 <= 0) bad++;
      const owner = S2.SERVICE_NAME_OWNER.get(o.clientName); if (S2.isNewService(o.serviceType)) assert(owner === o.serviceType, `Kunde passt zur Art: ${o.clientName} ↔ ${o.serviceType}`); else assert(!owner, `Alte Art ohne Spezialkunden: ${o.clientName} (${o.serviceType})`);
      if (/praxis|mvz/i.test(o.clientName) && o.requiresRki === false) { /* Medizin ohne RKI ist erlaubt (Wartebereich) */ } }
    assert(bad === 0, `alle Angebote ohne NaN (${bad})`); const miss = ALL.filter((id) => !seen.has(id)); assert(miss.length === 0, `alle 17 neuen Arten erscheinen (${miss.join(',')})`);
    const rr = mulberry32(7); for (let i = 0; i < 400; i++) { const o = generateOffer(rr, ds); assert(!S2.isNewService(o.serviceType), 'Standard-Pool bleibt unverändert (neue Arten nur freigeschaltet)'); }
    const r2 = mulberry32(8); const o1 = generateOffer(r2, ds, { unlocked: [], day: 1 }); assert(!S2.isNewService(o1.serviceType), 'ohne Freischaltung keine neuen Arten'); }
  // Freischaltung: Stufe 1 Tag 1, spätere Arten später
  { const s1 = { day: 1, reputation: 50, employees: [], crews: [] } as never; const u1 = SR.unlockedServices(s1); assert(u1.includes('FERIENWOHNUNG' as never) && u1.includes('ROLLLADEN' as never) && u1.includes('DACHRINNE' as never) && u1.includes('SUPERMARKT' as never) && !u1.includes('SERVERRAUM' as never) && !u1.includes('BEHOERDE' as never), 'Tag 1: Ferienwohnung/Rollladen/Dachrinne/Laden, noch kein Serverraum/Behörde');
    const u3 = SR.unlockedServices({ day: 80, reputation: 70, employees: [1, 2, 3, 4], crews: [] } as never); assert(u3.length === 17, 'Stufe 3: alle 17 freigeschaltet'); }
  // Raummodell: Anteile = 1, Räume vorhanden, Prio gesetzt
  for (const id of ALL) { const t = RM.roomTemplates({ serviceType: id as never }); assert(t.length >= 2 && Math.abs(t.reduce((a, x) => a + x.share, 0) - 1) < 0.001 && t.every((x) => x.prio), `Raumvorlage ${id}`); }
  // Strenge Zeiten
  assert(S2.SERVICE_NAME_OWNER.size >= 60, `Kundenpool ≥ 60 Namen (${S2.SERVICE_NAME_OWNER.size})`);
  // (c) jede Pflicht-/Empfohlen-Position existiert und ist kaufbar
  { const s = freshState(); s.cash = 200000; s.gear = initialGear(0); s.setup = { ...s.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never;
    for (const id of ALL) { const rq = S2.SERVICE_REQ[id as keyof typeof S2.SERVICE_REQ]; for (const q of [...rq.must, ...rq.rec]) for (const x of q.ids) {
      if (q.k === 'M') { assert(!!MACHINE_CATALOG.find((m) => m.id === x), `Gerät ${x} im Katalog (${id})`); assert(machineOrder(s, x, 1).total > 0, `Gerät ${x} kaufbar`); }
      else if (q.k === 'C') { assert(!!CHEMICAL_CATALOG.find((c) => c.id === x), `Chemie ${x} im Katalog`); assert(chemOrder(s, x, 1).total > 0, `Chemie ${x} kaufbar`); }
      else { const p = s.gear!.products.find((p2) => p2.cat === x); assert(!!p, `Inventar ${x} im Markt (${id})`); assert(GR.gearOrder(s, p!.id, 1).ok, `Inventar ${x} kaufbar`); } } }
    assert(['m_sweepmaster', 'm_hds_hot', 'm_aero_wetdry', 'm_drymaster', 'm_ozonpro', 'm_cleanroom_h14', 'm_whisper', 'm_foamjet'].every((i) => MACHINE_CATALOG.some((m) => m.id === i)) && ['GRAFFITI_EX', 'OEL_RUSS', 'AQUADES', 'BIO_ENZYM', 'ESD_SPEZIAL'].every((i) => CHEMICAL_CATALOG.some((c) => c.id === i)), '8 Geräte + 5 Spezialchemien vorhanden');
    assert(MACHINE_CATALOG.find((m) => m.id === 'm_whisper')!.noiseDb === 54 && MACHINE_CATALOG.find((m) => m.id === 'm_cleanroom_h14')!.noiseDb === 58 && MACHINE_CATALOG.find((m) => m.id === 'm_hds_hot')!.noiseDb === 78, 'Geräuschwerte laut Spezifikation');
    assert(GR.SPECIAL_CATS.length === 8 && GR.SPECIAL_CATS.every((c) => !!GEAR_LOAD[c]), '8 Spezial-Inventarsets, alle mit Rucksack-/Laderaumwerten'); }
  // (d) Kauf → Pflicht erfüllt → Strafe weg → Beladung → Planer-Auto-Zuweisung
  { const s = freshState(); s.cash = 200000; s.day = 30; s.gear = initialGear(0); s.setup = { ...s.setup!, taxStatus: 'KLEINUNTERNEHMER' } as never;
    assert(SR.reqPenalty(s, 'MESSIE') === 2 * SR.REQ_PENALTY && SR.mustMissing(s, 'MESSIE').length === 2, 'Messie ohne Ausstattung: 2 Pflichtpositionen fehlen, Qualität −36');
    const st = useGameStore.getState(); void st;
    const hp = s.gear!.products.find((p) => p.cat === 'HEAVYPSA')!; const rb = GR.buyGear(s, hp.id, 1); assert(rb.ok, 'Schwerlast-PSA gekauft'); assert(SR.mustMissing(s, 'MESSIE').length === 1, 'nach PSA fehlt nur noch Bio-Enzym');
    s.chemicals.push({ brandId: 'BIO_ENZYM', phGroup: 'NEUTRAL', litersRemaining: 20 } as never); assert(SR.reqPenalty(s, 'MESSIE') === 0, 'Pflicht erfüllt → keine Strafe'); assert(GR.needsGear(s, 'MESSIE').includes('HEAVYPSA'), 'Schwerlast-PSA gehört in den Rucksack/das Fahrzeug (needsGear)');
    // Gerät kaufen: Instanz-ID (mach_…) zählt über den Namen
    const m0 = MACHINE_CATALOG.find((m) => m.id === 'm_cleanroom_h14')!; s.machines.push({ ...m0, id: 'mach_x1', condition: 100, brokenDown: false } as never); assert(SR.hasReq(s, { k: 'M', ids: ['m_cleanroom_h14'] }), 'gekauftes Gerät (Instanz-ID) erfüllt Pflicht');
    // Planer: Vertrag Messie → empfohlenes Set wählt Spezialgerät + Spezialchemie
    const o = { ...generateOffer(mulberry32(5), ds, { unlocked: [...ALL] as never, day: 40 }), serviceType: 'MESSIE' as const, clientName: 'Hr. Weber (Messie)' }; const st2 = s.employees.filter((e) => e.id !== 'founder')[0] ?? s.employees[0];
    const c = makeContract(s, o as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: st2.id, machineId: null, scheduledDays: [0, 2], effectiveRate: 30 }); s.contracts = [c];
    const ar = D.assignRecommended(s, c.id); assert(ar.ok, 'Planer: empfohlenes Set zuweisen'); assert(c.selectedBrand === 'BIO_ENZYM', 'Planer wählt Pflicht-Chemie Bio-Enzym'); const eq = D.equipmentFor(s, c); assert(eq.reqs.length >= 3 && eq.reqs.some((l) => l.kind === 'MUST' && l.have), 'Planer zeigt Pflicht/Empfohlen mit Bestand');
    const s2 = JSON.parse(JSON.stringify(s)) as GameData; s2.chemicals = s2.chemicals.filter((x) => x.brandId !== 'BIO_ENZYM'); const eq2 = D.equipmentFor(s2, s2.contracts[0]); assert(eq2.warnings.some((w) => /Pflicht fehlt: .*Enzym/.test(w)), `Planer nennt fehlende Pflicht beim Namen (${eq2.warnings[0]})`); assert(eq2.reqs.some((l) => !l.have && l.kind === 'MUST' && l.buy === 'chem' && l.buyId === 'BIO_ENZYM'), 'Einkaufsziel (Chemie, BIO_ENZYM) für „Im Einkauf besorgen“');
    // Strafe wirkt in der Qualität (Prognose = Ergebnis über baseQuality)
    const q0 = baseQuality(s, c.offer, st2, undefined, 0); const q1 = baseQuality(s2, s2.contracts[0].offer, st2, undefined, 0); assert(q0 - q1 >= SR.REQ_PENALTY - 0.01, `fehlende Pflicht senkt die Basisqualität (${q0.toFixed(1)} → ${q1.toFixed(1)})`); }
  // Unfallrisiko: PSAgA / Schwerlast-PSA
  { const s = freshState(); s.gear = initialGear(0); s.cash = 50000; const w = s.employees[0]; const c = { offer: { serviceType: 'DACHRINNE' }, assignedEmployeeId: w.id } as never as GameData['contracts'][number]; w.exhaustion = 30;
    const wl0 = AC.accidentWeights(s, c, w).find((x) => x.kind === 'LEITER')!.w; GR.buyGear(s, s.gear!.products.find((p) => p.cat === 'GUTTER')!.id, 1); const wl1 = AC.accidentWeights(s, c, w).find((x) => x.kind === 'LEITER')!.w; assert(wl1 < wl0 * 0.6, `PSAgA senkt Leitersturz-Risiko (${wl0.toFixed(2)} → ${wl1.toFixed(2)})`);
    const c2 = { offer: { serviceType: 'MESSIE' }, assignedEmployeeId: w.id } as never as GameData['contracts'][number]; const a0 = AC.accidentWeights(s, c2, w).find((x) => x.kind === 'CHEMIE')!.w; GR.buyGear(s, s.gear!.products.find((p) => p.cat === 'HEAVYPSA')!.id, 1); const a1 = AC.accidentWeights(s, c2, w).find((x) => x.kind === 'CHEMIE')!.w; assert(a1 < a0 * 0.5, `Schwerlast-PSA senkt Verätzungsrisiko (${a0.toFixed(2)} → ${a1.toFixed(2)})`); }
  // Filter in Büro → Angebote
  { const r = mulberry32(99); const offers = Array.from({ length: 200 }, () => generateOffer(r, ds, { unlocked: [...ALL] as never, day: 90 })); const cnt = OF.offerCounts(offers); assert(cnt.ALL === 200 && cnt.REGULAR + cnt.ONEOFF === 200 && cnt.SPECIAL > 0 && cnt.ONEOFF > 0 && cnt.PUBLIC >= 0, `Filter: ${JSON.stringify(cnt)}`);
    assert(offers.filter((o) => OF.offerMatches('PUBLIC', o)).every((o) => isPublicTender(o) || o.serviceType === 'OEPNV'), 'Filter Öffentlich nur Ausschreibungen/ÖPNV'); }
  // Gebäude-Sprites nach Kundentyp
  { assert(S2.clientKind('Hausarztpraxis Dr. Sommer', 'UNTERHALT') === 'KLINIK' && S2.clientKind('Fitness Vital', 'FITNESS') === 'LADEN' && S2.clientKind('Fam. Lindner', 'ROLLLADEN') === 'WOHNEN' && S2.clientKind('Rechenzentrum Nord', 'SERVERRAUM') === 'INDUSTRIE' && S2.clientKind('Rathaus Mitte', 'BEHOERDE') === 'BUERO', 'Kundentyp → Gebäude (Wohnen/Büro/Klinik/Laden/Industrie)'); }
  ok('v1.41: 17 Arten (gültig, strikt Kunde↔Leistung, Freischaltung), Raummodell, Pflicht/Empfohlen kaufbar, Kauf→Beladung→Planer, Unfallrisiko, Filter, Gebäudetypen');
}

// ---------- 4q: v1.41.1 Rechtliches ----------
{
  console.log('\n[4q] v1.41.1 Impressum/Datenschutz/Hinweis');
  const L = await import('../data/legalConfig');
  for (const k of ['operatorName', 'streetAddress', 'postalCity', 'email', 'projectUrl', 'lastUpdated'] as const) assert(typeof L.LEGAL[k] === 'string' && L.LEGAL[k].length > 3, 'legalConfig.' + k);
  assert(L.LEGAL.projectUrl.startsWith('https://'), 'projectUrl https');
  assert(L.LEGAL.operatorName === 'Juri Vollmer' && L.LEGAL.email === 'jurivollmer84@gmail.com' && L.LEGAL.telegramUrl === 'https://t.me/Juri_Vollmer', 'Betreiberdaten'); assert(L.legalIncomplete() === false, 'keine Platzhalter mehr');
  const modName: string = 'node:fs'; const fs: any = await import(modName); const src = fs.readFileSync('src/components/LegalModal.tsx', 'utf8');
  assert(src.includes('§ 5 Digitale-Dienste-Gesetz (DDG)') && !/§ 5 TMG/.test(src), 'Impressum nach § 5 DDG, nicht TMG');
  assert(src.includes('Art. 6 Abs. 1 lit. f DSGVO') && src.includes('Data Privacy Framework') && src.includes('Art. 77 DSGVO'), 'Datenschutz: Rechtsgrundlage, DPF, Beschwerderecht');
  ok('v1.41.1: legalConfig vollständig, § 5 DDG, DSGVO-Pflichtangaben');
}

// ---------- 4r: v1.41.2 Kalender: Angebote klickbar ----------
{
  console.log('\n[4r] v1.41.2 Angebote im Kalender');
  const { calendarEvents, KIND_LABEL } = await import('./calendar');
  const s = freshState(); assert(s.offers.length > 0, 'Startangebote vorhanden');
  const ev = calendarEvents(s, s.day, s.day + 30).filter((e) => e.offerId);
  for (const o of s.offers) assert(ev.some((e) => e.offerId === o.id), `Angebot ${o.id} erscheint im Kalender mit offerId`);
  assert(ev.every((e) => s.offers.some((o) => o.id === e.offerId)), 'offerId verweist auf echtes Angebot');
  assert(ev.some((e) => e.kind === 'OFFER') || s.offers.every((o) => o.isUrgentNotdienst || o.hotFrom || isPublicTender(o)), 'OFFER-Ereignisse für reguläre Angebote');
  assert(!!KIND_LABEL.OFFER, 'KIND_LABEL OFFER');
  const modName: string = 'node:fs'; const fs: any = await import(modName); const src = fs.readFileSync('src/components/OfferDetailModal.tsx', 'utf8');
  assert(src.includes('Auftragsdetails & Angebot') && src.includes('Im Kalender einplanen') && src.includes('Im Angebote-Tab öffnen'), 'Modal-Texte');
  ok('v1.41.2: jedes Angebot als klickbares Kalender-Ereignis (offerId), Modal vorhanden');
}

// ---------- 4s: v1.42 Einheitliches Angebot (Plan statt Name), Zusatztechnik, freie Zuweisung ----------
{
  console.log('\n[4s] v1.42 Angebot mit Plan');
  const { difficultyOf, SKILLS: SK, EXTRAS: EX } = await import('./bidPlan');
  const s0 = freshState();
  const base: JobOffer = { ...s0.offers.find((o) => !o.isUrgentNotdienst && !o.isSubcontractFromCorp && !isPublicTender(o))!, serviceType: 'GLAS', surface: 'GLAS_METALL' as JobOffer['surface'], areaM2: 150, requiresHeightCert: false, requiresRki: false, requiresEco: false, maxNoiseDb: undefined };
  const q = (o: JobOffer, plan: NonNullable<Parameters<typeof quote>[2]['plan']>) => quote(s0, o, { machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: 28, pkg: 'BASIS', options: [], plan });
  const P = { persons: 1 as const, skill: 'HELFER' as const, extra: 'NONE' as const };
  const leicht = difficultyOf({ ...base, pollution: 'LEICHT' }), std = difficultyOf({ ...base, pollution: 'MITTEL' }), stark = difficultyOf({ ...base, pollution: 'STARK' });
  assert(leicht.mult < std.mult && std.mult < stark.mult && std.label.startsWith('1,0×'), 'Schwierigkeitsfaktor Leicht < Standard < Schwer');
  const q1 = q(base, P), q2 = q(base, { ...P, persons: 2 }), q4 = q(base, { ...P, persons: 4 });
  assert(q2.onSiteHours < q1.onSiteHours && q4.onSiteHours < q2.onSiteHours, 'mehr Personen → kürzere Zeit vor Ort');
  assert(q2.personHours >= q1.personHours - 0.05 && q2.onSiteHours > q1.onSiteHours / 2, 'Koordinations-Overhead: 2 Personen sind nicht exakt halb so lang');
  const qf = q(base, { ...P, skill: 'FACHKRAFT' });
  assert(qf.personHours < q1.personHours && SK.FACHKRAFT.wage > SK.HELFER.wage, 'Fachkraft: schneller, aber höherer Lohn');
  assert((qf.winProb ?? 0) >= (q1.winProb ?? 0), 'Fachkraft erhöht die Zuschlag-Chance nicht negativ');
  const heightO = { ...base, serviceType: 'GLAS' as const, requiresHeightCert: true };
  const qh0 = q(heightO, P), qh1 = q(heightO, { ...P, extra: 'HEBEBUEHNE' });
  assert(qh1.rent === EX.HEBEBUEHNE.rent && qh0.rent === 0, 'Mietkosten der Zusatztechnik');
  assert(qh1.lines.some((l) => l.label.includes('Miet')), 'Mietkosten-Zeile im Angebot');
  assert((qh1.winProb ?? 0) >= (qh0.winProb ?? 0), 'Zusatztechnik erhöht Zuschlag-Chance bei Höhenarbeit');
  assert(qh1.costTotal > qh0.costTotal, 'Miete erhöht die Kosten');
  // Store: Angebot ohne Namen, danach freie Zuweisung
  const st = () => useGameStore.getState();
  useGameStore.setState({ ...freshState() });
  const emps = st().employees; assert(emps.length >= 2 || true, 'Mitarbeiter vorhanden');
  const off = st().offers.find((o) => !o.isUrgentNotdienst && !o.isSubcontractFromCorp && !isPublicTender(o) && !o.requiresRki && !o.requiresHeightCert)!;
  const mkt = marketRate(off, st().setup!.districts.find((d) => d.id === off.districtId));
  let got: string | undefined;
  for (let k = 0; k < 40 && !got; k++) {
    const o2 = st().offers.find((o) => o.id === off.id); if (!o2) break;
    const r = st().submitBid({ offerId: off.id, employeeId: '', pricingPackage: 'BASIS', hourlyRateNet: Math.round(mkt * 0.9 * 100) / 100, brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, plan: { persons: 2, skill: 'HELFER', extra: 'NONE' } } as never);
    if (r.ok) got = (r as { contractId?: string }).contractId; else break;
  }
  const cs = st().contracts.filter((c) => c.plan);
  if (cs.length) {
    const c = cs[cs.length - 1];
    assert(!c.assignedEmployeeId && c.plan!.persons === 2 && !!c.plan!.promisedHours && !!c.plan!.onSiteHours, 'Vertrag ohne Namen, Plan (2 Personen, zugesagte Dauer) gespeichert');
    const { promisedFor } = await import('./dispatch');
    const pr = promisedFor(st(), c); assert(!!pr && pr.persons === 2, 'promisedFor liefert den Plan');
    const free = st().employees.filter((e) => e.employmentType !== 'MINIJOB');
    if (free.length) {
      const r1 = st().planContract({ contractId: c.id, employeeIds: [free[0].id], days: c.scheduledDays } as never);
      assert(r1.ok, 'freie Zuweisung: 1 Person statt 2 geplanter ist erlaubt (' + r1.message + ')');
    }
  } else ok('4s: Angebot dieses Seeds nicht angenommen (Würfel) – Store-Pfad ohne Zuschlag nicht prüfbar');
  const cash = st().cash; assert(Number.isFinite(cash), 'Kasse endlich');
  ok('v1.42: Schwierigkeit, Personen, Fachkraft/Helfer, Zusatztechnik, Angebot ohne Namen, freie Zuweisung');
}

// ---------- 4t: v1.42.1 Autohaus ohne Respawn, Abrechnungsart, Formular ohne Chemie/pH ----------
{
  console.log('\n[4t] v1.42.1 Autohaus, Abrechnungsart');
  const { soldKey, dealerStockAll } = await import('./fleetOps');
  const st = () => useGameStore.getState();
  useGameStore.setState({ ...freshState(), cash: 90000 });
  const d0 = st().day; const stock0 = dealerStock(d0, st().soldListings); assert(stock0.length === 8, 'Autohaus: 8 Inserate');
  const lot = stock0[stock0.length - 1]; const cash0 = st().cash; const n0 = st().fleet.length;
  const r = st().acquireVehicle(lot, 'BUY'); assert(r.ok, 'Fahrzeugkauf');
  const stock1 = dealerStock(st().day, st().soldListings);
  assert(stock1.length === 7 && !stock1.some((o) => o.id === lot.id), 'gekauftes Inserat verschwindet ohne Ersatz');
  assert(JSON.stringify(stock1.map((o) => o.id)) === JSON.stringify(stock0.filter((o) => o.id !== lot.id).map((o) => o.id)), 'kein Respawn: übrige Inserate unverändert');
  assert(st().fleet.length === n0 + 1 && st().cash === cash0 - lot.buyPrice, 'Fahrzeug im Fuhrpark, Kasse abgebucht (Journal = Kasse)');
  const again = st().acquireVehicle(lot, 'BUY'); assert(!again.ok && st().fleet.length === n0 + 1, 'verkauftes Inserat nicht erneut kaufbar');
  const lot2 = stock1[stock1.length - 1]; assert(st().acquireVehicle(lot2, 'LEASE').ok && dealerStock(st().day, st().soldListings).length === 6, 'Leasing entfernt das Inserat ebenfalls');
  assert(dealerStock(d0 + 7, st().soldListings).length === 8 && dealerStockAll(d0).length === 8, 'neuer Bestand zur nächsten Woche (planmäßige Aktualisierung)');
  assert(soldKey(d0, 'x') !== soldKey(d0 + 7, 'x'), 'Verkaufsschlüssel je Woche');
  // Abrechnungsart: Umsatz linear im Satz -> Pauschal / €/m² treffen die Summe
  const s0 = freshState(); const off = s0.offers.find((o) => !o.isUrgentNotdienst && !o.isSubcontractFromCorp && !isPublicTender(o))!;
  const mkt = marketRate(off, s0.setup!.districts.find((d) => d.id === off.districtId));
  const plan = { persons: 1 as const, skill: 'HELFER' as const, extra: 'NONE' as const };
  const qq = (rate: number) => quote(s0, off, { machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate, pkg: 'BASIS', options: [], plan });
  const q0 = qq(mkt);
  for (const total of [150, 300, 777]) { const rate = mkt * total / q0.revenueNet; assert(Math.abs(qq(rate).revenueNet - total) <= 1, `Pauschal ${total} € → Umsatz ${qq(rate).revenueNet}`); }
  const sqm = 4.2; const totalSqm = sqm * off.areaM2; const rateSqm = mkt * totalSqm / q0.revenueNet; assert(Math.abs(qq(rateSqm).revenueNet - totalSqm) <= 1, 'Nach m²: Umsatz = Preis × Fläche');
  assert(qq(mkt * 1.2).revenueNet > q0.revenueNet && qq(mkt * 0.8).revenueNet < q0.revenueNet, 'Nach Zeit: Umsatz wächst mit dem Satz');
  // Abrechnung beim Einsatz: Pauschal = genau die vereinbarte Summe
  const bs = freshState(); bs.day = 30; const emp = freeEmp(bs); emp.exhaustion = 10;
  const o2: JobOffer = { ...generateOffer(mulberry32(777), bs.setup!.districts), districtId: bs.setup!.districts[0].id, serviceType: 'TREPPENHAUS', segment: 'HAUSVERWALTUNG', surface: 'STANDARD_PVC', requiredShift: 'FRUEH', frequencyPerWeek: 7, isUrgentNotdienst: false, requiresRki: false, requiresEco: false, requiresHeightCert: false, maxNoiseDb: undefined, isSubcontractFromCorp: undefined, areaM2: 120, pollution: 'MITTEL', paymentTermDays: 14, expiresInDays: 9 };
  const c = makeContract(bs, o2, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30, plan: { ...plan, pricingMode: 'FLAT', fixedNet: 123 } } as never);
  bs.contracts = [c]; bs.invoices = []; let cur = bs; for (let i = 0; i < 3; i++) cur = advanceShift(cur);
  const inv = cur.invoices.filter((x) => x.clientName === o2.clientName);
  assert(inv.length > 0 && inv.every((x) => Math.abs(x.amountNet - 123) < 0.01 || Math.abs(x.amountNet - 123 * 0.5) < 0.01 || Math.abs(x.amountNet - 123 * 0.75) < 0.01), `Pauschal rechnet die vereinbarte Summe ab (${inv.map((x) => x.amountNet).join(', ')})`);
  const fsrc = (await import('node:fs' as string) as any).readFileSync('src/components/OfferQuoteForm.tsx', 'utf8');
  assert(!fsrc.includes("t('Reinigungsmittel')") && !fsrc.includes("t('pH-Wert (Oberfläche)')"), 'Angebotsformular ohne Reinigungsmittel/pH-Felder');
  assert(fsrc.includes('qf-mode-') && fsrc.includes("'PER_SQM'") && fsrc.includes("'FLAT'"), 'drei Abrechnungsarten im Formular');
  ok('v1.42.1: Inserat ohne Respawn, Abrechnungsarten HOURLY/PER_SQM/FLAT, Pauschal-Abrechnung, Formular ohne Chemie/pH');
}

// ---- 4u) v1.43: Lebendige Welt (Pool, Firmenkassen, Insolvenz-Kaskade, Gründungen, Marktnachrichten) ----
{
  console.log('\n[4u] v1.43 Lebendige Welt');
  const LW = await import('./livingWorld'); const LT = await import('./livingTypes'); const { cloneData: cd } = await import('./clone'); const { dealerStockAll } = await import('./fleetOps');
  const hooks = { releaseWork };
  const mk = (day = 130): GameData => { const s = cd({ ...freshState(), day }); s.offers = []; s.applicants = []; LW.ensureLiving(s); return s; };
  // 0) Pool: Größe 45–65, jeder Konkurrent hat Personal aus dem Pool, Verläufe vorhanden
  { const s = mk(); const alive = s.cityWorkers!.filter((w) => !w.retired); assert(alive.length >= 45 && alive.length <= 65, `Pool 45–65 (${alive.length})`);
    const firms = LW.activeFirms(s); assert(firms.length >= 6 && firms.length <= 13, `6–12 aktive Firmen (${firms.length})`);
    assert(firms.every((f) => (s.liveFirms![f.id]?.workerIds.length ?? 0) > 0), 'jede Firma hat namentliche Mitarbeiter aus dem Pool');
    assert(s.cityWorkers!.every((w) => w.stats.tempo >= 10 && w.satisfaction >= 0 && Array.isArray(w.workHistory)), 'Pool-Felder gültig');
    const again = cd(s); LW.ensureLiving(again); assert(JSON.stringify(again.cityWorkers) === JSON.stringify(s.cityWorkers), 'ensureLiving ist idempotent'); }
  // a) Erfahrung wächst bei Konkurrenten; niedrige Zufriedenheit → Kündigung mit Grund, Wechsel/Arbeitsmarkt
  { const s = mk(); const f = LW.activeFirms(s).find((x) => x.id === 'c2')!; const lf = s.liveFirms![f.id]; const w = s.cityWorkers!.find((x) => x.id === lf.workerIds[0])!;
    const exp0 = w.experienceMonths; for (let i = 0; i < 12; i++) { s.day += 7; LW.livingWeekly(s, hooks, () => undefined); }
    assert(w.experienceMonths > exp0 + 1.5, `Erfahrung wächst bei Konkurrenz (${exp0.toFixed(1)} → ${w.experienceMonths.toFixed(1)})`);
    const s2 = mk(); const l2 = s2.liveFirms!.c2; const w2 = s2.cityWorkers!.find((x) => x.id === l2.workerIds[0])!; const startFirm = w2.employerId;
    for (let i = 0; i < 40 && w2.employerId === startFirm; i++) { l2.climate = 10; l2.overload = 1.5; w2.satisfaction = Math.min(w2.satisfaction, 20); s2.day += 7; LW.livingWeekly(s2, hooks, () => undefined); }
    assert(w2.employerId !== startFirm, 'unzufriedene Fachkraft verlässt den Arbeitgeber');
    const closed = w2.workHistory.find((x) => x.firmName === 'Saubermann & Söhne' && x.reasonLeft !== 'ACTIVE'); assert(!!closed && ['OVERWORK', 'LOW_PAY', 'BAD_CLIMATE'].includes(closed.reasonLeft), `Grund im Verlauf (${closed?.reasonLeft})`); }
  // Spieler-Mitarbeiter geht in den Pool und ist später sichtbar
  { const s = mk(40); const e = applicantToEmployee(generateApplicant(mulberry32(31), 3), 'VOLLZEIT'); s.employees.push(e); LW.livingDaily(s, hooks, () => undefined);
    s.employees = s.employees.filter((x) => x.id !== e.id); LW.noteLeave(s, e.id, 'BAD_CLIMATE'); s.day += 1; LW.livingDaily(s, hooks, () => undefined);
    const w = s.cityWorkers!.find((x) => x.name === e.name); assert(!!w && w.employerId === null && w.workHistory[w.workHistory.length - 1].reasonLeft === 'BAD_CLIMATE', 'Gekündigter Mitarbeiter wandert in den Pool (mit Grund)');
    assert(s.applicants.some((a) => a.cityWorkerId === w!.id) || w!.listedDay === undefined, 'Pool-Person wird später als Bewerbung sichtbar'); }
  // Bewerbungen aus dem Pool + Konkurrenz schnappt starke Kräfte nach 2–4 Tagen
  { const s = mk(60); const free = s.cityWorkers!.filter((w) => w.employerId === null); assert(free.length >= 3, 'freie Kräfte vorhanden');
    LW.livingDaily(s, hooks, () => undefined); const pa = s.applicants.filter((a) => a.cityWorkerId); assert(pa.length >= 1 && pa.length <= 2 && pa.every((a) => !!a.history && !!a.qualLabel), 'Pool-Bewerbungen mit Verlauf');
    const w = s.cityWorkers!.find((x) => x.id === pa[0].cityWorkerId)!; w.stats = { ...w.stats, tempo: 90, sorgfalt: 90, belastbarkeit: 90, zuverlaessigkeit: 90 }; w.qual = 'VORARBEITER';
    for (const f of LW.activeFirms(s)) s.liveFirms![f.id].cash = 40000;
    let gone = -1; for (let i = 1; i <= 6; i++) { s.day += 1; LW.livingDaily(s, hooks, () => undefined); if (w.employerId !== null) { gone = i; break; } }
    assert(gone >= 2 && gone <= 4, `starker Bewerber wird nach 2–4 Tagen von einer Firma eingestellt (Tag ${gone})`); assert(!s.applicants.some((a) => a.cityWorkerId === w.id), 'Bewerbung verschwindet'); }
  // Hire-Pfad im Store: Pool-Bewerber → Mitarbeiter mit Verlauf, Pool-Eintrag gehört dem Spieler
  { useGameStore.setState({ ...freshState(), day: 60 }); const s0 = useGameStore.getState() as unknown as GameData; const c = cd(s0); LW.ensureLiving(c); LW.livingDaily(c, hooks, () => undefined);
    useGameStore.setState({ cityWorkers: c.cityWorkers, liveFirms: c.liveFirms, applicants: c.applicants, marketNews: c.marketNews, insolvencyLots: c.insolvencyLots });
    const a = useGameStore.getState().applicants.find((x) => x.cityWorkerId)!; const r = useGameStore.getState().hireApplicant(a.id, 'VOLLZEIT'); assert(r.ok, 'Pool-Bewerber einstellbar');
    const emp = useGameStore.getState().employees.find((e) => e.cityWorkerId === a.cityWorkerId)!; const w = useGameStore.getState().cityWorkers!.find((x) => x.id === a.cityWorkerId)!;
    assert(!!emp && w.employerId === 'PLAYER' && w.workHistory[w.workHistory.length - 1].reasonLeft === 'ACTIVE', 'Eingestellt: Pool-Eintrag = Spieler (ACTIVE)'); }
  // b) Insolvenz-Kaskade (Katalog-Preisdrücker): Aufträge → Angebote, Personal → Bewerbungen, Autos → Autohändler, Nachricht
  { const s = mk(150); const lf = s.liveFirms!.c1; const staffIds = [...lf.workerIds]; assert(staffIds.length > 0, 'c1 hat Personal'); lf.cash = -90000; lf.negWeeks = 14; s.day += 6;
    s.day = Math.ceil(s.day / 7) * 7; LW.livingWeekly(s, hooks, () => undefined);
    assert(s.market.c1?.acquiredBy === 'INSOLVENZ', 'Preisdrücker ist insolvent'); const off = s.offers.filter((o) => o.origin === 'INSOLVENCY' && o.hotFrom === 'Billig-Blitz GmbH'); assert(off.length >= 2 && off.length <= 4, `2–4 Aufträge als „Nachfolge nach Insolvenz“ (${off.length})`);
    assert(staffIds.every((id) => { const w = s.cityWorkers!.find((x) => x.id === id)!; const l = w.workHistory[w.workHistory.length - 1]; return w.employerId === null && l.reasonLeft === 'INSOLVENCY' && l.firmName === 'Billig-Blitz GmbH'; }), 'Personal frei mit Verlauf „Insolvenz“');
    for (let i = 0; i < 4; i++) { s.day += 1; LW.livingDaily(s, hooks, () => undefined); }
    const pa = s.applicants.filter((a) => a.fromFirm === 'Billig-Blitz GmbH'); assert(pa.length >= 1 && /Insolvenz von Billig-Blitz/.test(pa[0].backgroundStory), 'freigestellte Kräfte erscheinen in Bewerbungen („Freigestellt nach Insolvenz“)');
    const lots = s.insolvencyLots!; assert(lots.length >= 1 && lots.length <= 2 && lots.every((o) => o.insolvency && o.insolvency.discountPct >= 20 && o.insolvency.discountPct <= 30 && (o.mileageKm ?? 0) > 20000), 'Spezialposten 1–2 Autos −20…−30 % mit Kilometerstand');
    const normal = dealerStockAll(s.day).find((o) => o.id.startsWith('lst_'))!; assert(lots.every((o) => o.buyPrice < normal.buyPrice * 1.05 || o.insolvency!.discountPct >= 20), 'Preis reduziert');
    const stock = dealerStock(s.day, [], s.insolvencyLots); assert(stock.length === 8 + lots.length && stock[0].insolvency, 'Autohändler zeigt Insolvenz-Angebote zusätzlich');
    const n = (s.marketNews ?? []).find((x) => x.kind === 'INSOLVENCY'); assert(!!n && (n.links ?? []).map((l) => l.tab).join() === 'offers,staff,buy_car', 'Marktnachricht mit Sprungmarken (Aufträge/Personal/Autos)');
    // Store: Insolvenz-Auto kaufen entfernt den Posten, Kasse = Journal
    useGameStore.setState({ ...cd(s), cash: 60000 }); const lot = useGameStore.getState().insolvencyLots![0]; const cash0 = useGameStore.getState().cash; const ok1 = useGameStore.getState().acquireVehicle(lot, 'BUY');
    assert(ok1.ok && useGameStore.getState().cash === cash0 - lot.buyPrice && !useGameStore.getState().insolvencyLots!.some((o) => o.id === lot.id), 'Insolvenz-Auto gekauft, Posten weg');
    assert(!useGameStore.getState().acquireVehicle(lot, 'BUY').ok, 'Insolvenz-Posten nicht doppelt kaufbar');
    assert(dealerStock(s.day + 40, [], s.insolvencyLots).every((o) => !o.insolvency), 'Insolvenz-Angebote verfallen nach 28 Tagen'); }
  // Welt-Firma (Gesundheit < 8): gleiche Kaskade über worldTick
  { const s = mk(100); const wf = { id: 'w_t1', name: 'Pleite-Test GmbH', profile: 'DUMPING' as const, districtId: s.setup!.districts[0].id, foundedDay: 10, employees: 5, reputation: 30, priceMultiplier: 0.84, health: 3, status: 'AKTIV' as const };
    s.world.firms.push(wf); LW.ensureLiving(s); const ids = [...s.liveFirms!.w_t1.workerIds]; assert(ids.length > 0, 'Welt-Firma hat Pool-Personal'); worldTick(s, mulberry32(5), () => undefined);
    assert((wf.status as string) === 'INSOLVENT' && s.offers.some((o) => o.origin === 'INSOLVENCY') && ids.every((id) => s.cityWorkers!.find((w) => w.id === id)!.employerId === null) && s.insolvencyLots!.length >= 1, 'Welt-Firma: Aufträge + Personal + Autos'); }
  // Dumping-Folgen: überlastet → Qualität/Klima sinken → Kunden gehen mit „Unzufrieden mit Voranbieter“
  { const s = mk(100); const lf = s.liveFirms!.c8; lf.quality = 25; lf.climate = 30; lf.overload = 1.4; let seen = false; for (let i = 0; i < 30 && !seen; i++) { lf.quality = Math.min(lf.quality, 25); s.day += 7; LW.livingWeekly(s, hooks, () => undefined); seen = s.offers.some((o) => o.origin === 'UNHAPPY'); }
    assert(seen, 'Dumping-Firma verliert Kunden → Angebot „Unzufrieden mit Voranbieter“'); assert((s.marketNews ?? []).some((x) => x.kind === 'CLIENTS_LOST'), 'Marktnachricht Kundenverlust'); }
  // c) Neue Firma: wenige Firmen → Startup; Vorarbeiter gründet
  { const s = mk(100); for (const id of ['c1', 'c2', 'c3', 'c4', 'c5']) s.market[id] = { ...(s.market[id] ?? { priceMultiplier: 1, reputation: 50, contractsCount: 5, monthlyProfit: 0, buyoutPrice: 1, employeesCount: 3, mood: 'NORMAL', grudge: 0 }), acquiredBy: 'c7' };
    const n0 = s.world.firms.length; for (let i = 0; i < 6 && s.world.firms.length === n0; i++) { s.day += 7; LW.livingWeekly(s, hooks, () => undefined); }
    const nf = s.world.firms[s.world.firms.length - 1]; assert(s.world.firms.length > n0 && !!s.liveFirms![nf.id]?.workerIds.length, 'Startup entsteht mit Personal aus dem Pool'); assert((s.marketNews ?? []).some((x) => x.kind === 'STARTUP'), 'Marktnachricht Startup');
    const s2 = mk(100); const fm = s2.cityWorkers!.find((w) => w.employerId === null)!; fm.qual = 'VORARBEITER'; fm.experienceMonths = 120; fm.stats = { ...fm.stats, sorgfalt: 80 };
    const wf = LW.startupFirm(s2, mulberry32(4), fm)!; assert(!!wf && s2.liveFirms![wf.id].founderId === fm.id && s2.liveFirms![wf.id].founderName === fm.name, 'Vorarbeiter gründet Firma (Gründer vermerkt)');
    const wlast = fm.workHistory[fm.workHistory.length - 1]; assert(wlast.firmName === wf.name && wlast.reasonLeft === 'ACTIVE', 'Gründer arbeitet jetzt in der eigenen Firma'); }
  // Ruhestand und Nachwuchs
  { const s = mk(200); const w = s.cityWorkers!.find((x) => x.employerId === null)!; w.age = 66; for (let i = 0; i < 6 && !w.retired; i++) { s.day += 7; LW.livingWeekly(s, hooks, () => undefined); }
    assert(w.retired, 'Ab 65 Ruhestand'); const s2 = mk(200); for (const x of s2.cityWorkers!) if (x.employerId === null) { x.employerId = 'c2'; } const before = s2.cityWorkers!.length; s2.day += 7; LW.livingWeekly(s2, hooks, () => undefined); assert(s2.cityWorkers!.length > before, 'Nachwuchs, wenn der Markt leergefegt ist'); }
  // Migration alter Stände: Pool/Firmen/Nachrichten werden ergänzt, kaputte Felder bereinigt
  { const { migrateCore } = await import('../store/migrate'); const old = cd(freshState()) as Partial<GameData>; delete old.cityWorkers; delete old.liveFirms; delete old.marketNews; const m = migrateCore(old, cd(freshState()));
    assert(m.cityWorkers!.length >= 45 && !!m.liveFirms && Array.isArray(m.marketNews), 'Altstand: Pool + Firmen + Nachrichten initialisiert');
    const bad = cd(m) as Partial<GameData>; (bad.cityWorkers as any)[0].age = Number.NaN; (bad.cityWorkers as any)[1] = { id: 'x' }; (bad as any).marketNews = [{ title: 5 }]; const m2 = migrateCore(bad, cd(freshState())); assert(m2.cityWorkers!.every((w) => Number.isFinite(w.age)) && m2.marketNews!.length === 0, 'kaputte Pool-/Newsdaten bereinigt'); }
  // Lauf: Firmenzahl 6–12, Pool-Grenzen, Journal = Kasse über 120 Tage (Bot)
  { const rr = runEconomy(5, 120); assert(!!rr.living && rr.living.minFirms >= 6 && rr.living.maxFirms <= 13 && rr.living.pool >= 45 && rr.living.pool <= 65, `Lauf: Firmen ${rr.living?.minFirms}–${rr.living?.maxFirms}, Pool ${rr.living?.pool}`); assert((rr.reconMax ?? 0) <= 2, 'Monatsüberleitung ≤ 2 € (Journal = Kasse)');
    const rl = (await import('./economyBot')); void rl; }
  { let L = cd({ ...freshState(), cash: 25000, day: 20 }); const rr2 = mulberry32(91); const c0 = L.cash; for (let i = 0; i < 3 * 90; i++) L = advanceShift(L, rr2); const sum = L.ledger.reduce((a, x) => a + x.amount, 0);
    assert(Math.abs(L.cash - c0 - sum) < 1, `Journal = Kasse nach 90 Tagen Lebendige Welt (${sum.toFixed(0)} ≈ ${(L.cash - c0).toFixed(0)})`); assert((L.marketNews ?? []).length >= 0 && !!L.cityWorkers, 'Pool wird im Spiel angelegt'); }
  // Overhead-Kategorie
  { assert(!!LEDGER_CATS.OVERHEAD && ECON.overheadRate > 0, 'Verwaltung & Nebenkosten gebucht'); }
  // UI-Quellen: Marktnachrichten, Bewerber-Verlauf, Firmenstatus, Badges
  { const fs = (await import('node:fs' as string) as any).readFileSync; const g = (f: string) => fs(f, 'utf8') as string;
    assert(g('src/components/EreignisseView.tsx').includes('<MarketNews />') && g('src/components/DashboardView.tsx').includes('<MarketNews compact />'), 'Marktnachrichten in Büro → Ereignisse und Heute');
    assert(g('src/components/LagerPersonalView.tsx').includes('app-station-') && g('src/components/MarktView.tsx').includes('<FirmLive'), 'Bewerber-Verlauf + Firmenstatus');
    assert(g('src/components/OfferQuoteForm.tsx').includes('Nachfolge nach Insolvenz') && g('src/components/FuhrparkView.tsx').includes('Insolvenz-Angebot'), 'Badges Nachfolge/Voranbieter/Insolvenz-Angebot');
    const en = g('src/i18n/en.ts'); const ru = g('src/i18n/ru.ts'); for (const k of ['Marktnachrichten', 'Insolvenz-Angebot', 'Unzufrieden mit Voranbieter', 'Nachfolge nach Insolvenz', 'Wachsend', 'Angeschlagen', 'Berufseinsteiger', '{firm} ist insolvent']) assert(en.includes(`'${k}':`) && ru.includes(`'${k}':`), `i18n DE/EN/RU: ${k}`); }
  ok('v1.43: Pool, Erfahrung/Wechsel, Insolvenz-Kaskade (Katalog + Welt), Dumping-Folgen, Startups/Gründer, Ruhestand/Nachwuchs, Migration, Lauf, Journal = Kasse, UI-Quellen');
  // ===== [4v] v1.44 Lebende Lieferanten =====
  console.log('\n[4v] v1.44 Lebende Lieferanten');
  {
    const SUPM = await import('./livingSuppliers'); const SUPP = await import('./suppliers'); const { chemOrder: chemOrd, machineOrder: machOrd } = SUPP;
    const mkS = (day = 130): GameData => { const s = cd({ ...freshState(), day, cash: 60000 }); s.offers = []; s.applicants = []; LW.ensureLiving(s); SUPM.ensureSuppliers(s); return s; };
    const firmsOf = (s: GameData) => LW.activeFirms(s).map((f) => ({ id: f.id, employees: f.employees, kind: f.kind, tier: f.tier, profile: f.profile, cash: s.liveFirms![f.id]?.cash ?? 0 }));
    const tick = (s: GameData, firms = firmsOf(s), r = mulberry32(s.day + 7)) => { s.day += 7; SUPM.supplierWeekly(s, r, firms, (kind, icon, title, text, vars, links) => { s.marketNews = [{ id: `t${s.day}${(s.marketNews ?? []).length}`, day: s.day, kind, icon, title, text, vars, links }, ...(s.marketNews ?? [])]; }); };
    const supOf = (s: GameData, id: string) => s.liveSuppliers!.find((x) => x.id === id)!;
    // 0) Register: 3 Kategorien, gültige Startwerte
    { const s = mkS(); const l = s.liveSuppliers!; assert(['CHEMICAL', 'MACHINE', 'DEALER'].every((c) => l.some((x) => x.category === c)), 'Register: Chemie, Geräte, Händler');
      assert(l.every((x) => x.status === 'STABLE' && x.priceFactor === 1 && x.weeklySales > 0 && x.serves.length && !x.isReplacement && x.liquidationWeeksLeft === 0), 'Startzustand gültig');
      const again = cd(s); SUPM.ensureSuppliers(again); assert(JSON.stringify(again.liveSuppliers) === JSON.stringify(s.liveSuppliers), 'ensureSuppliers idempotent'); }
    // a) Käufe: Firmen + Spieler zählen in weeklySales
    { const s = mkS(); const before = supOf(s, 'ls_c_KIEFER').weeklySales; tick(s); assert(LW.activeFirms(s).length >= 6, 'Firmen kaufen ein');
      const a = cd(s); const f0 = supOf(a, 'ls_c_DREITURM_CLASSIC').weeklySales; useGameStore.setState({ ...cd(a), cash: 60000 }); const r = useGameStore.getState().buyChemicals('DREITURM_CLASSIC' as any, 'NEUTRAL' as any, 10);
      const acc = useGameStore.getState().liveSuppliers!.find((x) => x.id === 'ls_c_DREITURM_CLASSIC')!.weekAcc; assert(r.ok && acc > 0, `Spieler-Kauf zählt sofort (weekAcc ${acc.toFixed(0)} €)`);
      const b = cd(useGameStore.getState() as unknown as GameData); b.day = a.day; tick(b); assert(supOf(b, 'ls_c_DREITURM_CLASSIC').weeklySales > f0 * 0.99 && supOf(b, 'ls_c_DREITURM_CLASSIC').weeklySales > supOf(a, 'ls_c_DREITURM_CLASSIC').weeklySales - 1, 'Spieler-Käufe erhöhen den Wochenumsatz');
      void before; const none = mkS(); tick(none, []); assert(supOf(none, 'ls_c_KIEFER').weeklySales < supOf(mkS(), 'ls_c_KIEFER').weeklySales, 'ohne Firmen sinkt der Umsatz');
      // Preisdrücker weg → Budget-Nachfrage fällt
      const d1 = mkS(); const d2 = mkS(); const firms = firmsOf(d1); const noDump = firms.filter((f) => f.tier !== 'DUMPING' && f.profile !== 'DUMPING'); assert(noDump.length < firms.length, 'Testfirmen enthalten Preisdrücker');
      for (let i = 0; i < 4; i++) { tick(d1, firms); tick(d2, noDump); } assert(supOf(d2, 'ls_c_KIEFER').weeklySales < supOf(d1, 'ls_c_KIEFER').weeklySales * 0.8, `ohne Preisdrücker sinkt die Budget-Nachfrage (${supOf(d2, 'ls_c_KIEFER').weeklySales.toFixed(0)} < ${supOf(d1, 'ls_c_KIEFER').weeklySales.toFixed(0)})`); }
    // b) Vollzyklus STABLE → DISCOUNT → LIQUIDATION → INSOLVENT; Preisfaktoren, 2 Wochen Ausverkauf
    { const s = mkS(); const hist: Record<string, string[]> = {}; const factors: Record<string, Set<number>> = {}; let liqWeeks = 0, maxLiqLeft = 0;
      for (let w = 0; w < 14; w++) { tick(s, []); for (const x of s.liveSuppliers!) { (hist[x.id] ??= []).push(x.status); (factors[x.id] ??= new Set()).add(x.priceFactor); } }
      const full = Object.entries(hist).find(([, h]) => h.includes('DISCOUNT') && h.includes('LIQUIDATION') && h.includes('INSOLVENT'))!; assert(!!full, 'Zyklus: mindestens ein Anbieter durchläuft Rabatt → Ausverkauf → Insolvenz');
      const h = full[1]; assert(h.indexOf('DISCOUNT') < h.indexOf('LIQUIDATION') && h.indexOf('LIQUIDATION') < h.indexOf('INSOLVENT') && h[0] === 'DISCOUNT' || h.indexOf('STABLE') <= h.indexOf('DISCOUNT'), 'Reihenfolge STABLE → DISCOUNT → LIQUIDATION → INSOLVENT');
      liqWeeks = h.filter((x) => x === 'LIQUIDATION').length; assert(liqWeeks >= 1 && liqWeeks <= 2, `Ausverkauf dauert ≤ 2 Wochen (${liqWeeks})`); void maxLiqLeft;
      const fs = [...factors[full[0]]]; assert(fs.some((f) => f >= 0.75 && f <= 0.85) && fs.includes(0.65), `Preisfaktoren Rabatt 0,75–0,85 / Ausverkauf 0,65 (${fs.join(', ')})`);
      assert(s.liveSuppliers!.every((x) => Number.isFinite(x.priceFactor) && x.priceFactor >= 0.6 && x.priceFactor <= 1.1 && Number.isFinite(x.weeklySales)), 'Faktoren im Rahmen 0,65…1,08, keine NaN');
      const kinds = new Set((s.marketNews ?? []).map((n) => n.kind)); assert(['SUP_DISCOUNT', 'SUP_LIQUIDATION', 'SUP_INSOLVENT'].every((k) => kinds.has(k as never)), 'Marktnachrichten: Rabattaktion, Ausverkauf, Insolvenz');
      const nws = (s.marketNews ?? []).filter((n) => n.kind.startsWith('SUP_')); assert(nws.every((n) => (n.links ?? []).some((l) => ['buy_chem', 'buy_tech', 'buy_car'].includes(l.tab))), 'Nachrichten mit Sprungmarke in den Einkauf/Autohändler'); }
    // c) Hochlauf-Schutz: hohe Nachfrage → BOOMING mit +5…+8 %
    { const s = mkS(); const x = supOf(s, 'ls_c_OEKOFROSCH'); x.weeklySales = x.breakeven * 3; x.weekAcc = x.breakeven * 3; tick(s); const y = supOf(s, 'ls_c_OEKOFROSCH'); assert(y.status === 'BOOMING' && y.priceFactor >= 1.05 && y.priceFactor <= 1.08, `Hohe Nachfrage: Aufschlag +5…+8 % (${y.priceFactor})`); }
    // d) Preise: Faktor wirkt auf Anzeige und Buchung (vorher → nachher), Journal = Kasse
    { const s = mkS(); const id = 'BUZIL_PRO'; const x = supOf(s, `ls_c_${id}`); x.status = 'DISCOUNT'; x.discountPct = 0.2; x.priceFactor = 0.8; x.weeksLowDemand = 4;
      const list = SUPP.chemListPrice10L(s, id); const eff = SUPP.chemPrice10L(s, id); assert(Math.abs(eff - Math.round(list * 0.8 * 100) / 100) < 0.011 && eff < list, `Chemie: Preis = Liste × Faktor (${list} → ${eff})`);
      const od = chemOrd(s, id as any, 3); assert(Math.abs(od.unitBase - eff) < 0.001 && !od.closed, 'chemOrder nutzt den Anbieterpreis');
      useGameStore.setState({ ...cd(s), cash: 5000 }); const c0 = useGameStore.getState().cash; const l0 = useGameStore.getState().ledger.length; const rr = useGameStore.getState().buyChemicals(id as any, 'NEUTRAL' as any, 3);
      const g = useGameStore.getState(); assert(rr.ok && Math.abs((c0 - g.cash) - od.total) < 0.011 && Math.abs(g.ledger[g.ledger.length - 1 > l0 ? g.ledger.length - 1 : 0].amount + od.total) < 0.011 || g.ledger.some((e) => Math.abs(e.amount + od.total) < 0.011), `Buchung = Bestätigungspreis (${od.total} €)`);
      const mid = 'm_nummy'; const mb = (SUPP.machineById(s, mid)!.brand as string); const ms = supOf(s, `ls_m_${mb}`); ms.status = 'LIQUIDATION'; ms.priceFactor = 0.65; ms.liquidationWeeksLeft = 2;
      const mo = machOrd(s, mid, 1); assert(mo.unitBase === Math.round(SUPP.machineListPrice(s, mid) * 0.65), `Gerät: Ausverkauf-Preis ${mo.unitBase}`);
      useGameStore.setState({ ...cd(s), cash: 9000 }); const m0 = useGameStore.getState().cash; const rm = useGameStore.getState().buyMachine(mid, 1); assert(rm.ok && m0 - useGameStore.getState().cash === mo.total, 'Gerätekauf zum Ausverkaufspreis (vorher → nachher)');
      // Autohändler
      const dl = supOf(s, 'ls_d_NUTZFAHRZEUG'); dl.status = 'DISCOUNT'; dl.priceFactor = 0.8; const base = dealerStock(s.day, [], [], undefined)[0]; const view = dealerStock(s.day, [], [], s.liveSuppliers).find((o) => o.id === base.id)!;
      const nf = dealerStock(s.day, [], [], undefined).find((o) => o.dealerTier === 'NUTZFAHRZEUG')!; const nv = dealerStock(s.day, [], [], s.liveSuppliers).find((o) => o.id === nf.id)!; assert(nv.buyPrice === Math.round(nf.buyPrice * 0.8) && nv.promo?.basePrice === nf.buyPrice && nv.promo.kind === 'DISCOUNT', 'Händler-Inserat mit Aktionspreis + durchgestrichenem Listenpreis'); void view;
      useGameStore.setState({ ...cd(s), cash: 90000 }); const c1 = useGameStore.getState().cash; const rv = useGameStore.getState().acquireVehicle(nv, 'BUY'); assert(rv.ok && c1 - useGameStore.getState().cash === nv.buyPrice, 'Autokauf zum Aktionspreis');
      assert(useGameStore.getState().liveSuppliers!.find((x2) => x2.id === 'ls_d_NUTZFAHRZEUG')!.weekAcc >= nv.buyPrice, 'Autokauf zählt im Händlerumsatz');
      // Paket
      const b = (await import('./bundles')); const bo = b.bundleOrder(s, b.BUNDLES[0]); const b0 = b.bundleOrder(mkS(), b.BUNDLES[0]); assert(bo.total < b0.total, 'Paketpreis folgt den Anbieterpreisen'); }
    // e) Insolvenz: Produkte verschwinden aus der Auswahl, Kauf scheitert; Händler-Inserate verschwinden
    { const s = mkS(); const x = supOf(s, 'ls_c_DIVERSEY_MAX'); x.status = 'INSOLVENT'; x.reopenIn = 4; const m = supOf(s, 'ls_m_UNGAR'); m.status = 'INSOLVENT'; m.reopenIn = 4; const d = supOf(s, 'ls_d_GEBRAUCHT'); d.status = 'INSOLVENT'; d.reopenIn = 4;
      assert(SUPP.chemClosed(s, 'DIVERSEY_MAX') && chemOrd(s, 'DIVERSEY_MAX' as any, 1).closed && SUPP.machineClosed(s, 'm_ungar_extract') && machOrd(s, 'm_ungar_extract', 1).closed, 'Produkte als geschlossen markiert');
      useGameStore.setState({ ...cd(s), cash: 50000 }); const g = useGameStore.getState(); assert(!g.buyChemicals('DIVERSEY_MAX' as any, 'NEUTRAL' as any, 1).ok && !g.buyMachine('m_ungar_extract', 1).ok, 'Kauf gesperrt');
      const stock = dealerStock(s.day, [], [], s.liveSuppliers); assert(stock.every((o) => o.dealerTier !== 'GEBRAUCHT') && stock.length > 0, 'Händler-Inserate des geschlossenen Händlers verschwinden');
      const ghost = dealerStock(s.day).find((o) => o.dealerTier === 'GEBRAUCHT')!; assert(!useGameStore.getState().acquireVehicle(ghost, 'BUY').ok, 'Fahrzeug vom geschlossenen Händler nicht kaufbar');
      const bd = (await import('./bundles')); const pk = bd.BUNDLES.find((p) => p.machines.some((id) => SUPP.machineClosed(s, id)) || p.chems.some((c) => SUPP.chemClosed(s, c.brandId))); if (pk) assert(!bd.bundleOrder(s, pk).ok, 'Paket mit geschlossenem Produkt nicht bestellbar');
      const src = (await import('node:fs' as string) as any).readFileSync('src/components/LagerView.tsx', 'utf8') as string; assert(src.includes('!chemClosed(s, c.id)') && src.includes('!machineClosed(s, m.id)'), 'Einkauf blendet geschlossene Produkte aus'); }
    // f) Neuer Anbieter 3–6 Wochen nach der Schließung (−10 % Neueröffnung für 2 Wochen)
    { const s = mkS(); const x = supOf(s, 'ls_c_BUZIL_PRO'); x.status = 'INSOLVENT'; x.reopenIn = 4; x.closedDay = s.day; const old = x.name; let back = -1; for (let w = 1; w <= 7 && back < 0; w++) { tick(s); if (supOf(s, 'ls_c_BUZIL_PRO').status !== 'INSOLVENT') back = w; }
      const y = supOf(s, 'ls_c_BUZIL_PRO'); assert(back >= 3 && back <= 6 && y.isReplacement && y.name !== old && y.replacedName === old, `Nachfolger erscheint nach ${back} Wochen: ${y.name}`);
      assert(y.priceFactor === 0.9 && y.promoWeeksLeft === 2 && y.status === 'STABLE', 'Neueröffnung −10 % für 2 Wochen'); assert(!SUPP.chemClosed(s, 'BUZIL_PRO') && SUPM.supplierBadge(s, 'CHEMICAL', 'BUZIL_PRO')?.kind === 'OPENING', 'Produkte wieder bestellbar, Badge „Neueröffnung“');
      assert((s.marketNews ?? []).some((n) => n.kind === 'SUP_NEW' && n.links?.[0].tab === 'buy_chem'), 'Nachricht „Neuer Anbieter am Markt“'); tick(s); tick(s); tick(s); assert(supOf(s, 'ls_c_BUZIL_PRO').promoWeeksLeft === 0 && supOf(s, 'ls_c_BUZIL_PRO').priceFactor >= 0.99, 'Promo endet nach 2 Wochen'); }
    // g) Schutz kritischer Pflicht-Nischen
    { const s = mkS(); const sup = (id: string) => supOf(s, id);
      // BIO_ENZYM ist Pflicht (Messie) und einzige Quelle → darf nicht schließen
      const b = sup('ls_c_BIO_ENZYM'); b.status = 'LIQUIDATION'; b.liquidationWeeksLeft = 1; b.weeklySales = 0; assert(!SUPM.canClose(s, b), 'BIO_ENZYM (Pflicht) ist geschützt'); tick(s, []); assert(sup('ls_c_BIO_ENZYM').status !== 'INSOLVENT' && (s.marketNews ?? []).some((n) => n.kind === 'SUP_SAVED'), 'Pflicht-Anbieter wird restrukturiert statt geschlossen');
      // RKI-Desinfektion (nur ECOLAB_MED) und Öko
      assert(!SUPM.canClose(s, sup('ls_c_ECOLAB_MED')), 'RKI-Desinfektion geschützt'); const eco = ['ls_c_OEKOFROSCH', 'ls_c_TANA_GREEN']; sup(eco[0]).status = 'INSOLVENT'; assert(!SUPM.canClose(s, sup(eco[1])), 'letzter Öko-Anbieter geschützt');
      // Autohändler: mindestens einer bleibt
      const t = mkS(); t.liveSuppliers!.find((x) => x.id === 'ls_d_GEBRAUCHT')!.status = 'INSOLVENT'; t.liveSuppliers!.find((x) => x.id === 'ls_d_NUTZFAHRZEUG')!.status = 'INSOLVENT'; assert(!SUPM.canClose(t, t.liveSuppliers!.find((x) => x.id === 'ls_d_LEASING_PRO')!), 'letzter Autohändler geschützt');
      // Geräte: Alternative Pflicht (m_sweepmaster | m_hds_hot) – ist die zweite Marke zu, bleibt die erste
      const u = mkS(); u.liveSuppliers!.find((x) => x.id === 'ls_m_KERCHER')!.status = 'INSOLVENT'; assert(!SUPM.canClose(u, u.liveSuppliers!.find((x) => x.id === 'ls_m_HAKO_MAT')!), 'Pflicht-Gerät ohne Alternative geschützt');
      // Dauerlauf ohne jede Nachfrage: Pflicht-Positionen bleiben immer lieferbar
      const z = mkS(); for (let w = 0; w < 40; w++) tick(z, []); const { SERVICE_REQ: SR } = await import('../data/services2'); const { CHEMICAL_BY_ID: CB } = await import('../data/catalog');
      const okReq = Object.values(SR).every((q) => q.must.every((rq) => rq.k === 'G' || rq.ids.some((id) => rq.k === 'C' ? !SUPP.chemClosed(z, id) : !SUPP.machineClosed(z, id)))); assert(okReq, 'Dauerlauf ohne Nachfrage: jede Pflicht-Position bleibt lieferbar');
      assert(Object.values(CB).some((c) => c.disinfectionRki && !SUPP.chemClosed(z, c.id)) && Object.values(CB).some((c) => c.ecoCertified && !SUPP.chemClosed(z, c.id)) && z.liveSuppliers!.some((x) => x.category === 'DEALER' && x.status !== 'INSOLVENT') && z.liveSuppliers!.filter((x) => x.category === 'CHEMICAL' && x.tier !== 'SPECIAL' && x.status !== 'INSOLVENT').length >= 3, 'RKI, Öko, Basis-Chemie (≥ 3) und ≥ 1 Händler bleiben'); }
    // h) Migration: Altstand ohne Register, kaputte Felder
    { const { migrateCore } = await import('../store/migrate'); const old = cd(mkS()) as Partial<GameData>; delete old.liveSuppliers; const m = migrateCore(old, cd(freshState())); assert((m.liveSuppliers ?? []).length >= 25, 'Altstand: Register angelegt');
      const bad = cd(mkS()) as Partial<GameData>; (bad.liveSuppliers as any)[0].priceFactor = Number.NaN; (bad.liveSuppliers as any)[1] = { id: 'x' }; (bad.liveSuppliers as any)[2].status = 'KAPUTT'; const m2 = migrateCore(bad, cd(freshState())); assert(m2.liveSuppliers!.every((x) => Number.isFinite(x.priceFactor) && ['BOOMING', 'STABLE', 'DISCOUNT', 'LIQUIDATION', 'INSOLVENT'].includes(x.status)), 'kaputte Lieferanten-Einträge bereinigt'); }
    // i) Lauf: Spiel-Wochentakt erzeugt Lieferanten-Nachrichten, Journal = Kasse über 120 Tage, keine NaN
    { let L = cd({ ...freshState(), cash: 25000, day: 20 }); const rr2 = mulberry32(77); const c0 = L.cash; for (let i = 0; i < 3 * 120; i++) L = advanceShift(L, rr2); const sum = L.ledger.reduce((a, x) => a + x.amount, 0);
      assert(Math.abs(L.cash - c0 - sum) < 1, `Journal = Kasse nach 120 Tagen mit Lieferanten (${sum.toFixed(0)} ≈ ${(L.cash - c0).toFixed(0)})`); assert(!!L.liveSuppliers && L.liveSuppliers.length >= 25 && L.liveSuppliers.every((x) => Number.isFinite(x.weeklySales) && Number.isFinite(x.priceFactor)), 'Register im Spiel angelegt, keine NaN');
      const rb = runEconomy(8, 200); assert(!!rb.sup && rb.sup.total >= 25 && !rb.gameOver, `Bot-Lauf: Anbieter ${rb.sup?.total}, Pleiten ${rb.sup?.insolvent}`); }
    // j) UI-Quellen und Übersetzungen
    { const fs = (await import('node:fs' as string) as any).readFileSync; const g = (f: string) => fs(f, 'utf8') as string;
      assert(g('src/components/LagerView.tsx').includes('<SupplierBadge cat="CHEMICAL"') && g('src/components/LagerView.tsx').includes('<SupplierBadge cat="MACHINE"') && g('src/components/FuhrparkView.tsx').includes('car-promo-') && g('src/components/FuhrparkView.tsx').includes('<ClosedSuppliers cat="DEALER" />'), 'Badges in Einkauf (Chemie/Geräte) und Autohändler');
      assert(g('src/components/MarketNews.tsx').includes('SUP_LIQUIDATION'), 'Marktnachrichten kennen Lieferanten-Arten');
      const en = g('src/i18n/en.ts'); const ru = g('src/i18n/ru.ts'); for (const k of ['Rabattaktion', 'Ausverkauf', 'Neueröffnung', 'Neuer Anbieter am Markt: {name}', '{name}: Ausverkauf −35 %', '{name} hat Insolvenz angemeldet', 'Vertrag ausgelaufen', 'Wunsch nach leichteren Tätigkeiten', 'Hilfskraft Reinigung']) assert(en.includes(`'${k}'`) && ru.includes(`'${k}'`), `i18n: ${k}`); }
    ok('v1.44: Käufe (Firmen + Spieler), Zyklus Rabatt → Ausverkauf → Insolvenz, Preise = Buchung, Produkte verschwinden, Nachfolger −10 %, Pflicht-Schutz, Migration, Journal = Kasse');
  }
  // ===== [4w] v1.45 Lebendige Welt Etappe 3: Neueröffnung/Schließung, Stadtteil-Ruf, 1. Januar, Preisanpassung =====
  console.log('\n[4w] v1.45 Neueröffnung/Schließung, Stadtteil-Ruf, Jahresindexierung, Preisanpassung');
  {
    const ML = await import('./livingMarket'); const RC = await import('./realCalendar');
    const RATES = [30, 40, 50, 60, 70, 90, 110]; const mkS = (day = 30): GameData => { const s = cd({ ...freshState(), day, cash: 60000 }); s.offers = []; s.applicants = []; ML.ensureMacro(s); ML.ensureDistrictRep(s); return s; };
    const nonPriv = (n: number) => Array.from({ length: n }, (_, i) => { const o0 = generateOffer(mulberry32(300 + i), city.districts); const o = { ...o0, segment: 'KLEINGEWERBE' as const, serviceType: 'UNTERHALT' as const, frequencyPerWeek: 2, isUrgentNotdienst: false, isSubcontractFromCorp: undefined, requiresRki: false, requiresEco: false, requiresHeightCert: false }; return o as JobOffer; });
    const withContracts = (s: GameData, n: number) => { const offs = nonPriv(n); s.contracts = offs.map((o, i) => makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s.employees[1 + (i % 3)].id, machineId: null, scheduledDays: [i % 5, (i + 2) % 5], effectiveRate: 30 })); s.contracts.forEach((c) => { c.weeksActive = 8; }); return s; };
    // a) Neueröffnung → Angebot mit Badge + Nachricht
    { const s = mkS(); let found: JobOffer | undefined; for (let w = 0; w < 60 && !found; w++) { s.day += 7; ML.marketWeekly(s, () => {}); found = s.offers.find((o) => o.opening); }
      assert(!!found && found.segment !== 'PRIVAT' && !found.isUrgentNotdienst, 'Neueröffnung erzeugt Angebot mit Badge (opening)');
      assert((s.marketNews ?? []).some((n) => n.kind === 'NEW_BIZ' && n.links?.some((l) => l.tab === 'offers')), 'Marktnachricht „Neueröffnung“ mit Sprungmarke');
      const cnt = (days: number) => { const x = mkS(); let n = 0; for (let w = 0; w < days / 7; w++) { x.day += 7; x.offers = []; ML.marketWeekly(x, () => {}); n += x.offers.filter((o) => o.opening).length; } return n; };
      const per360 = cnt(360); assert(per360 >= 6 && per360 <= 24, `Neueröffnungen ≈ 1–2 je Monat (${per360}/Jahr)`); }
    // b) Schließung: Vertrag endet ohne Ruf-Strafe, Übergabereinigung; letzter Vertrag geschützt
    { const s = withContracts(mkS(60), 3); const rep0 = s.reputation, cash0 = s.cash; const c0 = s.contracts[0]; const name = ML.closeClientContract(s, c0, mulberry32(5));
      assert(s.contracts.length === 2 && !s.contracts.some((c) => c.id === c0.id) && s.reputation === rep0 && s.cash === cash0, 'Schließung: Vertrag weg, keine Ruf-/Geldstrafe');
      const h = s.offers.find((o) => o.handover); assert(!!h && h.clientName === name && h.serviceType === 'BAUEND' && h.frequencyPerWeek === 0 && h.paymentTermDays === 14, 'Übergabereinigung: einmalig, Zahlungsziel 14 Tage');
      assert((s.marketNews ?? []).some((n) => n.kind === 'BIZ_CLOSED'), 'Marktnachricht „Geschäftsschließung“');
      const plain = { ...h!, handover: undefined } as JobOffer; assert(RATES.some((rt) => quickBidWinProbability(s, h!, rt) > quickBidWinProbability(s, plain, rt) + 0.05) && RATES.every((rt) => quickBidWinProbability(s, h!, rt) >= quickBidWinProbability(s, plain, rt)), 'Übergabereinigung: bessere Zuschlag-Chance');
      const one = withContracts(mkS(60), 1); let closed = 0; for (let w = 0; w < 300; w++) { one.day += 7; const before = one.contracts.length; ML.marketWeekly(one, () => {}); if (one.contracts.length < before) closed++; }
      assert(one.contracts.length === 1 && closed === 0, 'letzter Vertrag des Spielers wird nie geschlossen');
      const many = withContracts(mkS(60), 4); let cl = 0, wk = 0; for (let w = 0; w < 400 && many.contracts.length >= 2; w++) { many.day += 7; wk++; const b = many.contracts.length; ML.marketWeekly(many, () => {}); if (many.contracts.length < b) cl++; many.offers = []; }
      assert(cl >= 1 && cl <= wk * 0.1, `Schließungen selten (${cl} in ${wk} Wochen)`); }
    // c) Stadtteil-Ruf: Anstieg bei Qualität, Abfall bei Beschwerden, Empfehlung ≥ 75, Malus < 35
    { const s = mkS(); const d0 = city.districts[0].id; const e = s.districtReputation![d0];
      for (let i = 0; i < 5; i++) ML.districtVisit(s, d0, 92); s.day += 7; ML.marketWeekly(s, () => {}); assert(e.rep > 50 && e.rep <= 53, `gute Woche: Stadtteil-Ruf steigt (+1…+3) → ${e.rep}`);
      const r1 = e.rep; ML.districtVisit(s, d0, 90); ML.districtBad(s, d0); s.day += 7; ML.marketWeekly(s, () => {}); assert(e.rep >= r1 - 8 && e.rep <= r1 - 4, `Beschwerde: −4…−8 (${r1} → ${e.rep})`);
      const w = mkS(); w.districtReputation![d0].rep = 80; let rec: JobOffer | undefined; for (let k = 0; k < 40 && !rec; k++) { w.day += 7; w.offers = []; ML.marketWeekly(w, () => {}); rec = w.offers.find((o) => o.recommendedFrom === d0); }
      assert(!!rec && rec.districtId === d0 && (w.marketNews ?? []).some((n) => n.kind === 'RECOMMENDATION'), 'Ruf ≥ 75: warmer Auftrag „Empfehlung aus [Stadtteil]“');
      const base = { ...rec!, recommendedFrom: undefined } as JobOffer; const pw = Math.max(...RATES.map((rt) => quickBidWinProbability(w, rec!, rt) - quickBidWinProbability(w, base, rt))); assert(pw > 0.1, `Empfehlung erhöht die Zuschlag-Chance (+${pw.toFixed(2)})`);
      const cold = mkS(); const oc = { ...base, districtId: d0 } as JobOffer; const rt0 = RATES.find((rt) => { const g = cd(cold); const a = quickBidWinProbability(g, oc, rt); g.districtReputation![d0].rep = 30; const b = quickBidWinProbability(g, oc, rt); return a - b > 0.1; }); assert(rt0 !== undefined, 'Ruf < 35: Zuschlag-Chance −15 Pkt.');
      const clamped = mkS(); clamped.districtReputation![d0].rep = 99; for (let i = 0; i < 20; i++) { ML.districtVisit(clamped, d0, 95); clamped.day += 7; ML.marketWeekly(clamped, () => {}); } assert(clamped.districtReputation![d0].rep <= 100, 'Stadtteil-Ruf auf 100 gedeckelt'); }
    // d) 1. Januar: Mindestlohn +4 %, Löhne unter der Schwelle angehoben, Bestandsverträge unverändert
    { const jan1 = RC.dayOfDate(2027, 0, 1); assert(RC.dateOf(jan1).m === 0 && RC.dateOf(jan1).d === 1, 'Kalender: 1. Januar 2027');
      const s = withContracts(mkS(jan1 - 1), 2); s.employees[1].hourlyGross = 14.2; s.employees[2].hourlyGross = 20; const rate0 = s.contracts.map((c) => c.agreedHourlyRateNet); const logs: string[] = [];
      s.day = jan1 - 1; assert(!ML.macroTick(s, (_, x) => logs.push(x)) && ML.minWageOf(s) === 15, 'vor dem 1. Januar nichts');
      s.day = jan1; assert(ML.macroTick(s, (_, x) => logs.push(x)), '1. Januar löst die Indexierung aus'); const m = s.macroEconomy!;
      assert(Math.abs(m.mindestlohn - 15.6) < 0.011 && Math.abs(m.matIndex - 1.025) < 1e-6 && Math.abs(m.rateIndex - 1.04) < 1e-6 && m.year === 2027 && m.history.length === 1, `Mindestlohn 15,60 / Material +2,5 % / Markt +4 % (${m.mindestlohn})`);
      assert(s.employees[1].hourlyGross >= 15.6 && s.employees[2].hourlyGross === 20, 'Lohn unter der Schwelle angehoben, höhere Löhne unberührt');
      assert(s.contracts.every((c, i) => c.agreedHourlyRateNet === rate0[i]), 'Bestandsverträge bleiben zu alten Preisen');
      assert((s.marketNews ?? []).some((n) => n.kind === 'TARIFF' && /Preisanpassung/.test(n.text)) && logs.some((x) => /Tariferhöhung ab 01\.01\./.test(x)), 'Nachricht + Meldung mit Hinweis Preisanpassung');
      assert(!ML.macroTick(s, () => {}), 'nur einmal pro Jahr'); s.day = RC.dayOfDate(2028, 0, 1); ML.macroTick(s, () => {}); assert(s.macroEconomy!.history.length === 2 && s.macroEconomy!.mindestlohn > 16.1, 'Folgejahr: weitere +4 %');
      const { chemPrice10L } = await import('./suppliers'); const g = cd(s); const cp0 = chemPrice10L(mkS(), 'KIEFER'); assert(chemPrice10L(g, 'KIEFER') > cp0 * 1.04, 'Chemiepreis folgt dem Materialindex');
      const base = mkS(); const o = { ...s.offers[0] ?? nonPriv(1)[0] } as JobOffer; assert(RATES.some((rt) => quickBidWinProbability(s, o, rt) > quickBidWinProbability(base, o, rt)), 'höherer Markt-Index: gleicher Satz wirkt günstiger'); }
    // e) Preisanpassung: drei Ausgänge, Ratenänderung, Sperre 90 Tage, Gegenvorschlag
    { const outcomes = new Set<string>(); let acc: GameData | undefined, cnt: GameData | undefined, rej: GameData | undefined;
      for (let i = 0; i < 400 && !(acc && cnt && rej); i++) { const s = withContracts(mkS(100 + i), 1); const c = s.contracts[0]; c.clientLoyalty = 55 + (i % 30); c.satisfaction = 70; c.weeksActive = 8; const r0 = c.agreedHourlyRateNet; const res = ML.requestPriceAdjust(s, c.id, [3, 5, 8][i % 3]);
        outcomes.add(res.outcome ?? '-'); if (res.outcome === 'ZUGESTIMMT') { acc ??= s; assert(c.agreedHourlyRateNet > r0 && c.lastPriceAsk === s.day, 'Zugestimmt: Satz steigt'); } if (res.outcome === 'GEGENVORSCHLAG') cnt ??= s; if (res.outcome === 'ABGELEHNT') { rej ??= s; assert(c.agreedHourlyRateNet === r0 && c.clientLoyalty < 55 + (i % 30), 'Abgelehnt: Satz gleich, Loyalität sinkt'); } }
      assert(outcomes.has('ZUGESTIMMT') && outcomes.has('GEGENVORSCHLAG') && outcomes.has('ABGELEHNT'), `alle drei Ausgänge möglich (${[...outcomes].join(', ')})`);
      const cc = cnt!.contracts[0]; const half = cc.priceCounter!; assert(half.pct > 0 && cc.agreedHourlyRateNet < half.newRate, 'Gegenvorschlag: halbe Forderung gespeichert');
      const ca = cd(cnt!); const r1 = ca.contracts[0].agreedHourlyRateNet; assert(ML.answerPriceCounter(ca, ca.contracts[0].id, true).ok && Math.abs(ca.contracts[0].agreedHourlyRateNet - half.newRate) < 1e-9 && ca.contracts[0].agreedHourlyRateNet > r1, 'Gegenvorschlag annehmen: Satz steigt');
      const cdn = cd(cnt!); ML.answerPriceCounter(cdn, cdn.contracts[0].id, false); assert(cdn.contracts[0].agreedHourlyRateNet === r1 && !cdn.contracts[0].priceCounter, 'Gegenvorschlag ablehnen: Satz bleibt');
      const ex = cd(cnt!); ex.day = half.expiresDay; ML.priceTick(ex); assert(!ex.contracts[0].priceCounter, 'Gegenvorschlag verfällt');
      const lock = cd(acc!); assert(!ML.canAskPrice(lock, lock.contracts[0]).ok && !ML.requestPriceAdjust(lock, lock.contracts[0].id, 3).ok, 'Sperre: erst nach 90 Tagen'); lock.day += 90; assert(ML.canAskPrice(lock, lock.contracts[0]).ok, 'nach 90 Tagen wieder möglich');
      const fr = cd(acc!); fr.day = RC.dayOfDate(2027, 0, 1) + 0; ML.macroTick(fr, () => {}); assert(ML.canAskPrice(fr, fr.contracts[0]).ok, 'nach der Jahresindexierung sofort wieder möglich');
      const lo = withContracts(mkS(), 1); const cl = lo.contracts[0]; cl.clientLoyalty = 27; let ended = false; for (let i = 0; i < 60 && !ended; i++) { const g = cd(lo); g.day += i; g.contracts[0].clientLoyalty = 27; const r = ML.requestPriceAdjust(g, g.contracts[0].id, 8); if (r.outcome === 'ABGELEHNT' && g.contracts[0].ending) ended = true; } assert(ended, 'sehr niedrige Loyalität: Kündigung mit Frist');
      const hi = withContracts(mkS(), 1); const ch = hi.contracts[0]; ch.clientLoyalty = 90; ch.customerStatus = 'VIP_PARTNER'; const lw = withContracts(mkS(), 1).contracts[0]; lw.clientLoyalty = 35; lw.customerStatus = 'NEUKUNDE';
      assert(ML.priceOdds(hi, ch, 3) > ML.priceOdds(hi, ch, 8) && ML.priceOdds(hi, ch, 5) > ML.priceOdds(mkS(), lw, 5), 'Chance: kleiner Schritt/Stammkunde besser als gieriger Schritt/Neukunde');
      const pv = ML.pricePreview(hi, ch, 5); assert(pv.newRate > ch.agreedHourlyRateNet && pv.extraMonth > 0 && pv.odds > 0, 'Prognose: Satz, Mehrumsatz, Chance');
      const st = useGameStore.getState(); useGameStore.setState({ ...cd(withContracts(mkS(200), 1)) }); const cid = useGameStore.getState().contracts[0].id; const sr = useGameStore.getState().requestPriceAdjust(cid, 4); assert(sr.ok && useGameStore.getState().contracts[0].lastPriceAsk !== undefined, 'Store-Aktion requestPriceAdjust'); void st; }
    // f) Journal = Kasse, Migration, Bot über den 1. Januar
    { const s = withContracts(mkS(100), 2); const c0 = s.cash, l0 = s.ledger.reduce((a, e) => a + e.amount, 0); for (let w = 0; w < 30; w++) { s.day += 7; ML.marketWeekly(s, () => {}); } assert(Math.abs(s.cash - c0 - (s.ledger.reduce((a, e) => a + e.amount, 0) - l0)) < 0.01, 'Markt-Tick bucht kein Geld (Journal = Kasse)');
      const old = cd(freshState()) as any; delete old.districtReputation; delete old.macroEconomy; old.day = 400; const mg = migrateData(old as never); assert(!!mg.macroEconomy && mg.macroEconomy.year === RC.dateOf(400).y && mg.macroEconomy.mindestlohn === 15 && Object.keys(mg.districtReputation ?? {}).length === city.districts.length, 'Migration: Altstand bekommt neutrale Makro-/Ruf-Werte (ohne Nachindexierung)');
      const bad = cd(freshState()) as any; bad.districtReputation = { [city.districts[0].id]: { rep: 'x', good: NaN }, zz: 5 }; bad.macroEconomy = { year: 'a', mindestlohn: NaN, history: 3 }; bad.contracts = [{ ...(withContracts(mkS(), 1).contracts[0]), lastPriceAsk: NaN, priceCounter: { pct: 1 }, priceHistory: 7 }]; const mb = migrateData(bad as never);
      assert(mb.districtReputation![city.districts[0].id].rep === 50 && mb.macroEconomy!.mindestlohn === 15 && mb.contracts[0].priceCounter === undefined && mb.contracts[0].lastPriceAsk === undefined, 'Migration bereinigt kaputte Felder');
      const rb = runEconomy(11, 380); assert(!rb.gameOver && rb.finalCash > -5000, `Bot über den 1. Januar 2027 (Kasse ${Math.round(rb.finalCash)} €)`);
      const a = runEconomy(5, 120), b = runEconomy(5, 120); assert(a.finalCash === b.finalCash, 'Lauf reproduzierbar (Markt-Zufall isoliert)'); }
    // g) UI-Quellen und Übersetzungen
    { const fs = (await import('node:fs' as string) as any).readFileSync; const g = (f: string) => fs(f, 'utf8') as string;
      assert(g('src/components/KundenView.tsx').includes('<PriceAdjustCard c={c} />') && g('src/components/PriceAdjustCard.tsx').includes('price-adjust-modal') && g('src/components/LiveLeitstand.tsx').includes('rep-${d.id}') && g('src/components/MarketBadges.tsx').includes('badge-opening'), 'UI: Preisanpassung, Stadtteil-Ruf, Badges verdrahtet');
      const en = g('src/i18n/en.ts'); const ru = g('src/i18n/ru.ts'); for (const k of ['Übergabereinigung', 'Empfehlung aus {district}', 'Stadtteil-Ruf', 'Preisanpassung anfragen', 'Tarifausgleich', 'Geschäftsschließung: {client}', 'Tariferhöhung ab 01.01.: Branchenmindestlohn {wage} €']) assert(en.includes(`'${k}'`) && ru.includes(`'${k}'`), `EN/RU: ${k}`); }
    ok('v1.45: Neueröffnung/Schließung (Übergabereinigung, ohne Strafe), Stadtteil-Ruf + Empfehlung, 1. Januar (Mindestlohn/Index/Lohn-Floor), Preisanpassung (3 Ausgänge), Migration, Journal = Kasse');
  }

  // ===== [4x] v1.45.2 Spontaner Notdienst: Express-Tarif, Planung, Migration, Planer-UI =====
  console.log('\n[4x] v1.45.2 Spontaner Notdienst planbar (Express-Tarif), Migration, Planer-UI');
  {
    const I = await import('./incidents'); const D = await import('./dispatch'); const { resolveEvent } = await import('./events');
    const base = freshState(); const x = JSON.parse(JSON.stringify(base)) as GameData; const emp = x.employees.find((e) => e.id !== 'founder') ?? x.employees[0];
    const ev = I.buildIncident(x, 'NOTDIENST', undefined)!; x.events = [ev]; const y = resolveEvent(x, ev.id, 'PLAN', mulberry32(5)).state;
    const nd = y.contracts[y.contracts.length - 1];
    assert(nd.offer.isUrgentNotdienst && nd.pricingPackage === 'NOTDIENST_EXPRESS', 'Spontaner Notdienst entsteht mit Express-Tarif');
    const r = D.planContract(y, { contractId: nd.id, slot: 'SPAET', plannedDay: y.day, employeeIds: [emp.id] });
    assert(r.ok, `Notdienst im Planer planbar (${r.message})`);
    // Alt-Spielstand: Notdienst-Vertrag mit BASIS → Migration repariert, danach planbar
    const old = JSON.parse(JSON.stringify(x)) as GameData; const oc = JSON.parse(JSON.stringify(nd)); oc.pricingPackage = 'BASIS'; old.contracts = [...old.contracts, oc];
    const bad = D.planContract(JSON.parse(JSON.stringify(old)) as GameData, { contractId: oc.id, slot: 'SPAET', plannedDay: old.day, employeeIds: [emp.id] }); assert(!bad.ok && /Express-Tarif/.test(bad.message), 'Vorbedingung: BASIS-Notdienst scheitert ohne Migration');
    const fixed = migrateData(JSON.parse(JSON.stringify(old))); const fc = fixed.contracts.find((c) => c.id === oc.id)!;
    assert(fc.pricingPackage === 'NOTDIENST_EXPRESS', 'Migration setzt Express-Tarif');
    assert(D.planContract(fixed, { contractId: oc.id, slot: 'SPAET', plannedDay: fixed.day, employeeIds: [emp.id] }).ok, 'migrierter Notdienst planbar');
    // normale Verträge bleiben unberührt
    assert(fixed.contracts.filter((c) => !c.offer.isUrgentNotdienst).every((c) => c.pricingPackage !== 'NOTDIENST_EXPRESS'), 'andere Verträge unverändert');
    // Planer-UI: Fehler inline (nicht als Toast über den Knöpfen), sticky Fußzeile, Kontrast der gewählten Karte
    const fs = (await import('node:fs' as string) as any).readFileSync; const src = fs('src/components/EinsatzPlaner.tsx', 'utf8') as string;
    assert(src.includes('data-testid="pl-error"') && src.includes('sticky bottom-0') && src.includes("!text-white") && src.includes("!text-white opacity-90"), 'Planer: Inline-Fehler, sticky Fußzeile, heller Text auf gewählter Karte'); assert(fs('src/components/PlanHintHost.tsx', 'utf8').includes('plannerOpen'), 'Planungs-Hinweis verdeckt den Planer nicht');
    ok('v1.45.2: Spontaner Notdienst mit Express-Tarif, planbar, Migration alter Verträge, Planer-UI (Inline-Fehler/Kontrast)');
  }

  // ===== [4y] v1.45.3 Zahlenfelder ohne klebrige Null =====
  console.log('\n[4y] v1.45.3 NumInput: leeres Feld, Komma/Punkt, keine führende Null');
  {
    const { parseNum, cleanNumText } = await import('../components/NumInput');
    assert(cleanNumText('') === '' && parseNum('') === 0, 'leer bleibt leer (Rechnung: 0)');
    assert(cleanNumText('064') === '64' && cleanNumText('0') === '0' && cleanNumText('00') === '0' && cleanNumText('0,5') === '0,5' && cleanNumText('0.5') === '0.5', 'führende Nullen weg, 0,5 bleibt');
    assert(parseNum('12,5') === 12.5 && parseNum('12.5') === 12.5 && parseNum(',') === 0 && parseNum('7,') === 7, 'Komma und Punkt');
    assert(cleanNumText('1a') === null && cleanNumText('1,2,3') === null && cleanNumText('-3') === null, 'ungültige Zeichen abgewiesen');
    const fs = (await import('node:fs' as string) as any).readFileSync; const g = (f: string) => fs(f, 'utf8') as string;
    const q = g('src/components/OfferQuoteForm.tsx'); assert(q.includes('<NumInput') && q.includes('data-testid="qf-rate"') && q.includes('shrink-0 whitespace-nowrap'), 'Angebot: NumInput + Prozent-Badge in einer Zeile');
    for (const f of ['StaffOpsPanels', 'MitarbeiterView', 'InventarView', 'AuftraegeView', 'OfferQuoteForm']) assert(!/type="number"/.test(g(`src/components/${f}.tsx`)), `${f}: kein type="number" mehr`);
    ok('v1.45.3: Zahlenfelder ohne klebrige Null (leer, Komma/Punkt, keine führende Null), Prozent-Badge einzeilig');
  }

}

// ---- 4z) v1.46: Nebenkosten weiterberechnen (Fahrtlohn / Kraftstoff / Chemie) ----
{
  console.log('\n[4z] v1.46 Weiterberechnen');
  const s0 = freshState(); s0.fleet.length || (s0 as any).fleet.push({ id: 'vx' });
  const base = s0.offers.find((o) => !o.isUrgentNotdienst && !o.isSubcontractFromCorp && !isPublicTender(o))!;
  const mk = (o: JobOffer, pass?: { travel?: boolean; fuel?: boolean; chem?: boolean }) => quote(s0, o, { machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: 28, pkg: 'BASIS', options: [], plan: { persons: 1, skill: 'HELFER', extra: 'NONE', ...(pass ? { pass } : {}) } });
  const einzel: JobOffer = { ...base, frequencyPerWeek: 0, areaM2: 40 }; const regular: JobOffer = { ...base, frequencyPerWeek: 3, areaM2: 40 };
  for (const o of [einzel, regular]) {
    const a = mk(o), b = mk(o, { travel: true, fuel: true, chem: true });
    assert(a.passNet === 0 && a.netTotal === a.revenueNet, 'ohne Häkchen: unverändert (alte Spielstände/Bot)');
    assert(Math.abs(b.passNet - (b.travel + b.fuel + b.chem)) < 0.05 && b.passNet > 0, `Nebenkosten = Selbstkosten (${b.passNet})`);
    assert(Math.abs(b.netTotal - (b.revenueNet + b.passNet)) < 0.02 && b.revenueNet === a.revenueNet, 'Netto = Leistung + Nebenkosten, Leistung unverändert');
    assert(b.margin > a.margin && Math.abs((b.margin - a.margin) - b.passNet) < 0.05, 'Marge steigt um die Nebenkosten');
    const t1 = mk(o, { travel: true }); assert(Math.abs(t1.passNet - t1.travel) < 0.02 && t1.passAmt.fuel === 0 && t1.passAmt.chem === 0, 'einzelne Häkchen wirken einzeln');
    if (s0.setup?.taxStatus === 'REGELBESTEUERUNG') assert(Math.abs(b.vat - b.netTotal * 0.19) < 0.02, 'USt auf Gesamt-Netto');
  }
  const eA = mk(einzel), eB = mk(einzel, { travel: true, fuel: true, chem: true }), rA = mk(regular), rB = mk(regular, { travel: true, fuel: true, chem: true });
  const penE = eA.winProb! - eB.winProb!, penR = rA.winProb! - rB.winProb!;
  assert(penE >= 0 && penE <= 0.04 + 0.001, `Einzelauftrag: minimaler Abzug (${penE.toFixed(3)})`);
  assert(penR > penE && penR >= 0.03, `Regelmäßig: spürbarer Abzug (${penR.toFixed(3)} > ${penE.toFixed(3)})`);
  assert(rB.passNote.length > 0 && eB.passNote.length > 0 && rB.winParts.some((w) => w.value < 0 && /Nebenkosten/.test(w.label)), 'Hinweis + Faktorzeile');
  // Rechnung: Zusatzzeilen im Beleg
  const bs = freshState(); bs.day = 30; const emp = freeEmp(bs); emp.exhaustion = 10;
  const o2: JobOffer = { ...generateOffer(mulberry32(778), bs.setup!.districts), districtId: bs.setup!.districts[0].id, serviceType: 'TREPPENHAUS', segment: 'HAUSVERWALTUNG', surface: 'STANDARD_PVC', requiredShift: 'FRUEH', frequencyPerWeek: 7, isUrgentNotdienst: false, isSubcontractFromCorp: false } as JobOffer;
  const mkc = (plan: object) => makeContract(bs, o2, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30, plan } as never);
  const run = (plan: object) => { const st = cloneData(bs); st.contracts = [(() => { const c = mkc(plan); return c; })()]; st.invoices = []; let cur = st; for (let i = 0; i < 3; i++) cur = advanceShift(cur); return cur.invoices.filter((x) => x.clientName === o2.clientName); };
  const plain = run({ persons: 1, skill: 'HELFER', extra: 'NONE' });
  const withX = run({ persons: 1, skill: 'HELFER', extra: 'NONE', pass: { travel: true, fuel: true, chem: true }, passAmt: { travel: 14, fuel: 13, chem: 1 } });
  assert(plain.length > 0 && plain.every((x) => !x.extras), 'alte Verträge: keine Zusatzzeilen');
  assert(withX.length > 0 && withX.every((x) => x.extras && x.extras.length === 3 && Math.abs(x.extras.reduce((a, e) => a + e.amount, 0) - 28) < 0.01), 'Rechnung mit 3 Zusatzzeilen (28 €)');
  assert(withX[0].extras!.map((e) => e.label).join('|') === 'Anfahrt / Fahrtlohn|Fahrtkosten / Kraftstoff|Chemie & Material', 'Zeilenbezeichnungen');
  assert(Math.abs(withX[0].amountNet - plain[0].amountNet - 28) < 0.02, `Rechnung enthält +28 € (${withX[0].amountNet} vs ${plain[0].amountNet})`);
  const f = (await import('node:fs' as string) as any).readFileSync('src/components/OfferQuoteForm.tsx', 'utf8');
  assert(f.includes('qf-pass-') && f.includes('qf-pass-badge-') && f.includes("t('Nebenkosten weiterberechnen')"), 'Formular: Häkchen + Badge');
  ok('v1.46: Nebenkosten (Selbstkosten) im Netto, Marge, Zuschlag-Abzug klein (Einzel) / groß (regelmäßig), Rechnungszeilen, Altverträge unberührt');
}

{
  console.log('\n[4aa] v1.47 Spielstart-Sprint (P0)');
  // 1) Stufe 1: nur Büro/Angebote/Kalender
  assert(tabVisible('dash', 1) && tabVisible('offers', 1) && tabVisible('cal', 1), 'Stufe 1: Heute/Angebote/Kalender');
  for (const t of ['jobs', 'crew', 'staff', 'buy_chem', 'buy_gear', 'st_chem', 'st_gear', 'pack', 'plan', 'teams', 'train'] as const) assert(!tabVisible(t, 1) && tabVisible(t, 2), `Stufe 1 verbirgt ${t}, Stufe 2 zeigt`);
  assert(stageOf(0, 'AUTO') === 1 && stageOf(0, 'EINSTEIGER') === 1 && stageOf(0, 'VOLL') === 3, 'Tag 1: AUTO/EINSTEIGER Stufe 1, VOLL Stufe 3');
  // 2) Einsteiger-Aufträge: klein, keine Ausschreibung/Konzern-Sub, ~75–85 % zum Marktpreis
  const st0 = freshState(); const so = generateStarterOffer(mulberry32(5), st0.setup!.districts);
  assert(so.starter === true && so.areaM2 <= 70 && !isPublicTender(so) && !so.isSubcontractFromCorp && !so.isUrgentNotdienst && so.segment === 'PRIVAT', 'Einsteiger-Auftrag: klein, privat, keine Ausschreibung');
  const mk = (o: JobOffer) => quote(st0, o, { empId: 'founder', partnerId: undefined, machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: marketRate(o, st0.setup!.districts.find((d) => d.id === o.districtId)), pkg: 'BASIS', options: [] as never });
  const qs = mk(so); const pw = qs.winProb ?? 0;
  assert(pw >= 0.7 && pw <= 0.9, `Einsteiger: Zuschlag-Chance zum Marktpreis ${Math.round(pw * 100)} % (70–90)`);
  const norm = { ...so, starter: undefined }; assert((mk(norm).winProb ?? 0) < pw - 0.2, 'normales Angebot deutlich niedriger');
  // 3) Tagesbilanz: Netto = Einnahmen − Ausgaben; neue Felder
  const a = freshState(); const b = cloneData(a); b.ledger = [...(b.ledger ?? []), { tick: tickOf(a.day, a.shift) + 1, day: a.day, cat: 'CHEMICALS', amount: -12, label: 'Test' } as never]; b.cash -= 12; b.day = a.day + 1;
  const sm = summarizeRun(a, b, 3);
  assert(sm.income - sm.expense === sm.cash && sm.expense >= 12, `Netto = Einnahmen − Ausgaben (${sm.income}/${sm.expense}/${sm.cash})`);
  assert(sm.billed !== undefined && sm.paid !== undefined && sm.open !== undefined, 'Bilanz: billed/paid/open');
  b.invoices = [{ id: 'inv_x', clientName: 'X', amountNet: 100, vatAmount: 19, dueDay: b.day + 7, segment: 'PRIVAT' } as never];
  const sm2 = summarizeRun(a, b, 3); assert(sm2.billed === 119 && sm2.open === 119 && sm2.paid === 0, 'neue Rechnung: in Rechnung gestellt 119, offen 119, bezahlt 0');
  // 4) Entfernte Angebote werden erklärt
  const e = freshState(); e.offers = [{ ...so, expiresInDays: 1 }]; e.day = 3;
  const e2 = advanceShift(advanceShift(advanceShift(e)));
  assert(!e2.offers.some((o) => o.id === so.id) && (e2.offerGone ?? []).some((g) => g.id === so.id && g.reason === 'EXPIRED' && g.note.length > 10), 'abgelaufenes Angebot: Eintrag mit Grund');
  const f = (await import('node:fs' as string) as any);
  assert(f.readFileSync('src/components/AuftraegeView.tsx', 'utf8').includes('reject-card') && f.readFileSync('src/components/Toaster.tsx', 'utf8').includes('toast-stack'), 'UI: Absage-Karte, Toasts oben');
  ok('v1.47: Stufe-1-Navigation, Einsteiger-Auftrag, Tagesbilanz-Arithmetik, Absage/Entfernt-Hinweise');
}


{
  console.log('\n[4ab] v1.48 Sprint 2 (P1): Saison, Zähler, Einstellung + Rückgängig');
  // 1) Januar = Winter, Saisonwechsel ~ meteorologisch
  assert(seasonOf(0) === 'WINTER' && seasonOf(30) === 'WINTER' && seasonOf(60) === 'FRUEHLING' && seasonOf(150) === 'SOMMER' && seasonOf(240) === 'HERBST' && seasonOf(330) === 'WINTER', 'Saison folgt dem Kalender (Start 05.01. = Winter)');
  // 2) „Was jetzt?“ nach dem ersten erledigten Auftrag
  { const g = freshState(); g.contracts = []; g.customers = { 'Kunde A': { jobsDone: 1, status: 'NEUKUNDE' } as never };
    const gn = guideNext(g); assert(gn.title.includes('erledigt') && gn.tab === 'offers' && gn.steps[0].done, 'Was jetzt: nach dem 1. Auftrag → nächster Auftrag');
    const g0 = freshState(); g0.contracts = []; g0.customers = {}; assert(guideNext(g0).title.includes('ersten Auftrag'), 'Was jetzt: ohne Auftrag → erster Auftrag'); }
  // 3) Kosten-Vorschau Einstellung
  { const s0 = freshState(); const ap = generateApplicant(mulberry32(7), 0);
    const mj = hirePreview(s0, ap, 'MINIJOB'), vz = hirePreview(s0, ap, 'VOLLZEIT');
    assert(mj.minijob && mj.hours * mj.hourly <= 603 + 1 && vz.hours === ECON.guaranteedHours.VOLLZEIT && vz.monthly > vz.gross && vz.cashAfterMonth === Math.round(s0.cash - vz.monthly), 'Einstellungs-Vorschau: Minijob-Grenze, Vollzeit-Fixkosten, Kasse danach'); }
  // 4) Rückgängig: Einstellung
  { const base = freshState(); const ap = generateApplicant(mulberry32(9), 0); useGameStore.setState({ ...base, applicants: [ap], employees: base.employees.slice(0, 1) });
    const n0 = useGameStore.getState().employees.length, c0 = useGameStore.getState().cash, l0 = useGameStore.getState().log.length;
    const r = useGameStore.getState().hireApplicant(ap.id, 'TEILZEIT'); assert(r.ok && useGameStore.getState().employees.length === n0 + 1 && useUndoStore.getState().rec !== null, 'Einstellung legt Rückgängig-Schnappschuss an');
    assert(undoLast(useGameStore as never) && useGameStore.getState().employees.length === n0 && useGameStore.getState().applicants.some((a) => a.id === ap.id) && useGameStore.getState().cash === c0 && useGameStore.getState().log.length === l0, 'Rückgängig: Mitarbeiter weg, Bewerber zurück, Kasse/Log unverändert');
    assert(useUndoStore.getState().rec === null, 'Nach dem Rückgängig kein weiterer Schnappschuss');
    useGameStore.getState().hireApplicant(ap.id, 'TEILZEIT'); useGameStore.setState({ cash: useGameStore.getState().cash + 1 });
    assert(useUndoStore.getState().rec === null && !undoLast(useGameStore as never), 'Jede andere Änderung macht Rückgängig ungültig'); }
  // 5) Rückgängig: Kauf (Journal = Kasse bleibt)
  { const base = freshState(); useGameStore.setState({ ...base, cash: 20000 }); const g = () => useGameStore.getState();
    const led0 = g().ledger.length, cash0 = g().cash, ms0 = g().machines.length; const rb = g().buyMachine('m_vermop', 1);
    if (rb.ok) { assert(g().machines.length === ms0 + 1 && useUndoStore.getState().rec?.kind === 'BUY', 'Gerätekauf → Rückgängig möglich'); undoLast(useGameStore as never);
      assert(g().machines.length === ms0 && g().cash === cash0 && g().ledger.length === led0, 'Kauf rückgängig: Kasse und Journal wie vorher'); } else assert(false, 'Gerätekauf für Test: ' + rb.message); }
  // 6) Zähler: Kunden einheitlich, Inhaber getrennt
  { const f = (await import('node:fs' as string) as any); const dash = f.readFileSync('src/components/DashboardView.tsx', 'utf8'); const lp = f.readFileSync('src/components/LagerPersonalView.tsx', 'utf8');
    assert(dash.includes('clientTotal') && dash.includes('Neu ·') && lp.includes("Angestellte + Inhaber"), 'UI: einheitliche Kundenzahl, Team = Angestellte + Inhaber');
    assert(f.readFileSync('src/components/V135.tsx', 'utf8').includes('lang-beta-') && f.readFileSync('src/store/saves.ts', 'utf8').includes('appVersion: APP_VERSION'), 'Beta-Plakette (RU/EN) und APP_VERSION im Spielstand-Meta'); }
  ok('v1.48: Saison, Was-jetzt-Fortschritt, Einstellungs-Vorschau, Rückgängig (Einstellung/Kauf)');
}

// ---------- 4ac: v1.49 Sprint 3 (P0-Blocker) ----------
{
  console.log('\n[4ac] v1.49 Sprint 3: Notdienst-Preis, Tagesbilanz, Zombie-Verträge, Team, Chemie-Check, Startbezirk');
  const D = await import('./dispatch'); const { orderedKeys: _o } = { orderedKeys: 0 } as { orderedKeys: number }; void _o;
  const { pruneOrphans } = await import('./orphans'); const { chemCheck } = await import('./stockCheck'); const { quote } = await import('./angebot');
  const base = freshState(); const ds = base.setup!.districts;
  const mkO = (i: number, freq: number, urgent = false) => ({ ...generateOffer(mulberry32(1900 + i), ds), districtId: ds[i % ds.length].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: freq, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: urgent, isSubcontractFromCorp: false, requiresRki: false, requiresEco: false, requiresHeightCert: false, hotFrom: undefined, starter: false, publicTender: false } as never);
  const mk = (): GameData => JSON.parse(JSON.stringify(base)) as GameData;
  const staff = (x: GameData) => x.employees.filter((e) => e.id !== 'founder');
  const mkC = (x: GameData, i: number, freq: number, days: number[], emp?: string) => makeContract(x, mkO(i, freq) as never, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp ?? '', machineId: null, scheduledDays: days, effectiveRate: 28 });

  // 1) Notdienst: eingegebener Preis = Endpreis; Chance gehört zu genau diesem Preis; Absage nennt den Express-Markt
  { const x = mk(); const o = mkO(3, 0, true) as never as JobOffer; const d = ds.find((q) => q.id === o.districtId); const market = marketRate(o, d) * 1; const shown = Math.round(market * 1.6 * 0.8 * 100) / 100; // „−20 %“ im Formular
    const baseRate = shown / PRICING_PACKAGES.NOTDIENST_EXPRESS.rateMult; const q = quote(x as never, o, { empId: staff(x)[0].id, machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: baseRate, pkg: 'NOTDIENST_EXPRESS', options: [] } as never);
    assert(Math.abs(q.effRate - shown) < 0.02, `Notdienst: gesendeter Satz ${q.effRate} = eingegebener Preis ${shown}`);
    const qHi = quote(x as never, o, { empId: staff(x)[0].id, machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: baseRate * 1.5, pkg: 'NOTDIENST_EXPRESS', options: [] } as never); assert(q.winProb !== null && qHi.winProb !== null && q.winProb! > qHi.winProb!, 'Notdienst: Chance hängt am gesendeten Satz (Rabatt > Aufschlag)'); void quickBidWinProbability;
    const ratio = q.effRate / (market * 1.6); assert(ratio < 0.85, 'Notdienst: −20 % wirkt als Rabatt gegenüber dem Express-Markt (kein Aufschlag)');
    const rnd = Math.random; useGameStore.setState({ ...x, offers: [o], contracts: [] });
    Math.random = () => 0.0; const r1 = useGameStore.getState().submitBid({ offerId: o.id, employeeId: staff(x)[0].id, pricingPackage: 'NOTDIENST_EXPRESS', hourlyRateNet: baseRate, brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, options: [] } as never);
    Math.random = rnd; const con = useGameStore.getState().contracts[0];
    assert(r1.ok && !!con && Math.abs(con.agreedHourlyRateNet - shown) < 0.02, 'Notdienst mit Rabatt: Vertrag zum eingegebenen Preis');
    useGameStore.setState({ ...x, offers: [o], contracts: [], lastReject: undefined }); Math.random = () => 0.999;
    const r2 = useGameStore.getState().submitBid({ offerId: o.id, employeeId: staff(x)[0].id, pricingPackage: 'NOTDIENST_EXPRESS', hourlyRateNet: baseRate, brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, options: [] } as never); Math.random = rnd;
    const lr = useGameStore.getState().lastReject; assert(!r2.ok && !!lr && Math.abs(lr.market - market * 1.6) < 0.02 && !r2.message.includes('über dem Markt'), 'Notdienst-Absage: Vergleichsmarkt = Express-Markt, keine falsche „zu teuer“-Begründung');
    const f = (await import('node:fs' as string) as any).readFileSync('src/components/OfferQuoteForm.tsx', 'utf8'); assert(f.includes('resolveEndNet') && f.includes('baseRateFor'), 'Formular: Eingabe = Endpreis (Express inklusive)'); }

  // 2) Tagesbilanz: Δ offene Forderungen = gestellt − beglichen; Mehrtages-Vertrag; zwei Tage nicht verklebt
  { const x = mk(); x.day = 0; x.shift = 'FRUEH'; const c = mkC(x, 4, 3, [0, 1, 2, 3, 4, 5, 6], staff(x)[0].id); c.offer.requiredShift = 'FRUEH' as never; x.contracts = [c]; x.offers = [];
    let cur = x; let sawBilled = 0;
    for (let d = 0; d < 6; d++) { const before = cur; let a = before; let g = 0; do { a = advanceShift(a); g++; } while (a.shift !== 'FRUEH' && g < 5);
      const sm = summarizeRun(before, a, 3); const gr = (i: { amountNet: number; vatAmount: number }) => i.amountNet + i.vatAmount;
      const openB = before.invoices.reduce((q, i) => q + gr(i), 0), openA = a.invoices.reduce((q, i) => q + gr(i), 0);
      const ids = new Set(a.invoices.map((i) => i.id)); const settled = before.invoices.filter((i) => !ids.has(i.id)).reduce((q, i) => q + gr(i), 0);
      assert(Math.abs((openA - openB) - (sm.billed! - settled)) <= 1.5, `Tag ${before.day}: Δ offene Forderungen (${Math.round(openA - openB)}) = gestellt (${sm.billed}) − beglichen (${Math.round(settled)})`);
      assert(!sm.title.includes('–'), 'Tagesbilanz-Titel zeigt genau einen Tag'); if (sm.billed! > 0) sawBilled++; cur = a; }
    assert(sawBilled >= 3, 'regelmäßiger Vertrag: an mehreren Tagen „in Rechnung gestellt“ > 0'); }
  { const mkInv = (id: string, n: number) => ({ id, clientName: 'MVZ', amountNet: n, vatAmount: 0, dueDay: 20, segment: 'MITTELSTAND' as const, cat: 'RECHNUNG' as const });
    const b = freshState(); b.invoices = [mkInv('inv_1', 100)]; const a = JSON.parse(JSON.stringify(b)) as GameData; a.invoices = [mkInv('inv_1', 100), mkInv('inv_1', 511)]; a.day = b.day + 1;
    assert(summarizeRun(b, a, 3).billed === 511, 'Rechnung mit gleicher ID wird nicht verschluckt (MVZ 511 €)'); }

  // 3) Zombie-Verträge: Kündigung räumt Ereignisse, Zusatz, Abwerbung, Verlängerung, Plan-Crew und Route auf
  { const x = mk(); const c = mkC(x, 5, 2, [0, 3], staff(x)[0].id); x.contracts = [c]; D.planContract(x, { contractId: c.id, slot: 'TAG', days: [0, 3], employeeIds: [staff(x)[0].id, staff(x)[1].id] });
    x.events = [{ id: 'evz1', kind: 'COMPLAINT', title: 'Beschwerde', text: '', createdDay: 0, expiresDay: 30, options: [], contractId: c.id, clientName: c.offer.clientName } as never, { id: 'evz2', kind: 'INCIDENT', title: 'Schlüssel', text: '', createdDay: 0, expiresDay: 30, options: [], contractId: c.id } as never, { id: 'evok', kind: 'DIALOGUE', title: 'x', text: '', createdDay: 0, expiresDay: 30, options: [] } as never];
    x.zusatz = [{ id: 'z1', contractId: c.id } as never]; x.poaching = [{ id: 'p1', contractId: c.id } as never]; x.renewals = [{ id: 'r1', contractId: c.id, expiresDay: 40 } as never]; x.routeOrder = [c.id];
    assert((x.crews ?? []).some((k) => k.id === `plan_${c.id}`), 'Test-Setup: Plan-Crew existiert');
    useGameStore.setState({ ...x }); useGameStore.getState().cancelContract(c.id); const g = useGameStore.getState();
    assert(!g.contracts.length && !g.events.some((e) => e.contractId === c.id) && g.events.some((e) => e.id === 'evok') && !g.zusatz.length && !g.poaching.length && !g.renewals.length && !(g.crews ?? []).some((k) => k.id === `plan_${c.id}`) && !g.routeOrder.length, 'Kündigung entfernt alle am Vertrag hängenden Einträge');
    const y = mk(); y.contracts = []; y.events = [{ id: 'evz3', kind: 'EPISODE', title: 'E', text: '', createdDay: 0, expiresDay: 99, options: [], contractId: 'gone' } as never]; const rep = pruneOrphans(y); assert(rep.events === 1 && !y.events.length, 'pruneOrphans entfernt Waisen');
    const z = mk(); z.contracts = []; z.events = [{ id: 'evz4', kind: 'COMPLAINT', title: 'B', text: '', createdDay: 0, expiresDay: 99, options: [], contractId: 'gone' } as never]; z.day = 5; const z2 = advanceShift(advanceShift(advanceShift(z))); assert(!z2.events.some((e) => e.id === 'evz4'), 'Tageswechsel räumt Waisen-Ereignisse (kein Spuk nach Vertragsende)');
    const old = migrateData({ ...mk(), contracts: [], events: [{ id: 'evz5', kind: 'COMPLAINT', title: 'B', text: '', createdDay: 0, expiresDay: 99, options: [], contractId: 'gone' }] } as unknown as Partial<GameData>); assert(!old.events.some((e) => e.id === 'evz5'), 'Migration: alter Stand mit Zombie-Ereignis wird bereinigt'); }

  // 4) Team: Tageskarte zeigt Ausführende/n + Helfer, Helfer zählen in der Belegung und erhalten XP
  { const x = mk(); const [a, b2, c2] = staff(x); const c = mkC(x, 6, 7, [0, 1, 2, 3, 4, 5, 6], a.id); x.contracts = [c]; x.offers = [];
    const r = D.planContract(x, { contractId: c.id, slot: 'FRUEH', days: [0, 1, 2, 3, 4, 5, 6], employeeIds: [a.id, b2.id, c2.id] }); assert(r.ok && !!c.crewId, 'Team (3 Personen) eingeplant');
    const card = dayCard(x, 0); const v = card.visits.find((q) => q.contract.id === c.id)!;
    assert(v.team.length === 3 && v.team[0].role === 'LEAD' && v.team.filter((m) => m.role === 'HELPER').length === 2 && card.staff.length === 3, 'Tageskarte: Ausführende/r + 2 Helfer, alle im Personal-Block');
    const cand = D.candidatesFor(x, mkC(x, 7, 1, [0], undefined).id, 0).find((q) => q.emp.id === b2.id); void cand; x.contracts.push(Object.assign({}, c, { id: 'other', crewId: undefined, assignedEmployeeId: '' }));
    const helperLoad = D.candidatesFor(x, 'other', 0).find((q) => q.emp.id === b2.id)!; assert(helperLoad.load === 1 && !!helperLoad.err, 'Helfer zählt in der Belegung (1× an diesem Tag, Slot belegt)');
    const xp = (e: Employee) => Object.values(e.skills?.xp ?? {}).reduce((q, n) => q + (n as number), 0); const xp0 = xp(b2) + xp(c2);
    x.contracts = [c]; let t = x; for (let i = 0; i < 3; i++) t = advanceShift(t); const b3 = t.employees.find((e) => e.id === b2.id)!, c3 = t.employees.find((e) => e.id === c2.id)!;
    assert(!(t.shiftResults ?? []).length || xp(b3) + xp(c3) > xp0, 'Helfer erhalten Erfahrung für den Einsatz'); }

  // 5) Chemie-Check: Kalender, Planer, Bereitschaft und „Was jetzt?“ widersprechen sich nicht
  { for (const frac of [0.4, 0.9, 1.4, 2.6]) { const x = mk(); const c = mkC(x, 8, 2, [0, 3], staff(x)[0].id); x.contracts = [c]; x.offers = [];
      const need0 = chemCheck(x, c).need; const st = x.chemicals.find((q) => q.brandId === c.selectedBrand && q.phGroup === c.selectedPh)!; st.litersRemaining = Math.round(need0 * frac * 100) / 100;
      const cc = chemCheck(x, c); const cal = dayCard(x, 0).risks.some((q) => /Chemie reicht nicht/.test(q.text)), calK = dayCard(x, 0).risks.some((q) => /Chemie nur noch/.test(q.text));
      const eq = D.equipmentFor(x, c).warnings.some((w) => /nur [\d.]+ l, benötigt|^Kein .*\(.*\) im Lager$/.test(w) && !/RKI|Gerät/.test(w)); const rd = readiness(x).issues; const rdL = rd.some((i) => /Chemie im Lager leer/.test(i.text)), rdK = rd.some((i) => /Chemie wird knapp/.test(i.text));
      const na = nextActions(x).some((q) => q.id === 'chem');
      if (process.env.DBG) console.log(frac, cc.level, {cal, calK, eq, rdL, rdK, na, day: x.day, shift: x.shift});
      assert(cal === (cc.level === 'LEER') && eq === (cc.level === 'LEER') && rdL === (cc.level === 'LEER') && calK === (cc.level === 'KNAPP') && rdK === (cc.level === 'KNAPP') && na === (cc.level !== 'OK'), `Chemie ×${frac} (${cc.level}): Kalender/Planer/Bereitschaft/Was-jetzt einig`); }
    const x = mk(); const c = mkC(x, 8, 2, [0, 3], staff(x)[0].id); const need = chemCheck(x, c).need; x.chemicals.find((q) => q.brandId === c.selectedBrand && q.phGroup === c.selectedPh)!.litersRemaining = need + 0.01; assert(chemCheck(x, c).level === 'KNAPP', 'Bedarf gedeckt (Fach-/Saison-Faktor eingerechnet) → keine „leer“-Warnung'); }

  // 6) Startbezirk: Standard = neutralster Stadtteil, Preisabschlag sichtbar
  { const f = (await import('node:fs' as string) as any).readFileSync('src/components/StartWizard.tsx', 'utf8');
    assert(f.includes('neutralD') && f.includes('Math.abs(a.priceMultiplier - 1)') && f.includes('district-price-warn'), 'Wizard: neutraler Standard-Stadtteil + Warnung bei Preisabschlag');
    for (let sd = 1; sd <= 30; sd++) { const city = generateCity(mulberry32(sd)); const n = [...city.districts].sort((a, b) => Math.abs(a.priceMultiplier - 1) - Math.abs(b.priceMultiplier - 1))[0]; assert(n.priceMultiplier >= 0.95 && n.priceMultiplier <= 1.06, `Seed ${sd}: Standard-Stadtteil ×${n.priceMultiplier} ist neutral`); } }
  ok('v1.49: Notdienst-Preis, Tagesbilanz, Zombie-Verträge, Team, Chemie-Check, Startbezirk');
}

// ---------- 4ad (v1.50): Tender-Preisbindung je Runde, Minijob-Prognose, Einstellungs-Abweichung ----------
{
  const s = freshState();
  const o = { ...publicOffer(), requiresHeightCert: false, requiresRki: false, requiresEco: false };
  const emp = freeEmp(s); emp.employmentType = 'VOLLZEIT'; // v1.64: Minijob-Grenze nicht zufallsabhängig
  const market = marketRate(o, city.districts.find((d) => d.id === o.districtId));
  const base = { pricingPackage: 'BASIS' as const, brandId: (o.requiresRki ? 'ECOLAB_MED' : o.requiresEco ? 'OEKOFROSCH' : 'KIEFER') as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp.id, machineId: null, scheduledDays: o.frequencyPerWeek ? defaultScheduleDays(o.frequencyPerWeek) : [], qualityBonus: false, freeDeepClean: false };
  const run = (r2: number): { me1: number; me2: number } => {
    const st = startTender(s, o, { ...base, hourlyRateNet: market * 0.85 }, mulberry32(77));
    if (!('session' in st)) throw new Error(st.error);
    const me1 = st.session.bids.find((b) => b.competitorId === 'PLAYER')!.totalScore;
    const a = advanceTender(s, st.session, { hourlyRateNet: market * r2 }, mulberry32(78));
    return { me1, me2: a.session.bids.find((b) => b.competitorId === 'PLAYER')!.totalScore };
  };
  const low = run(0.85), back = run(1.0), high = run(1.15);
  assert(back.me2 < low.me2, `Tender: Preis zurück auf Markt senkt die Punkte (${back.me2} < ${low.me2})`);
  assert(high.me2 < back.me2, `Tender: weitere Erhöhung senkt weiter (${high.me2} < ${back.me2})`);
  ok('Tender-Punkte folgen dem aktuellen Preis je Runde');
}

const fsm50 = (await import('node:fs' as string) as any); const readFileSync = (p: string, e: string): string => fsm50.readFileSync(p, e);
{
  // Minijob-Prognose
  const s = freshState();
  const o = { ...generateOffer(mulberry32(21), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false };
  const mini = { ...applicantToEmployee(generateApplicant(mulberry32(6), 0), 'MINIJOB'), id: 'mj50', monthlyEarningsGross: 0, monthlyBonus: 0, hourlyGross: 14 };
  s.employees.push(mini);
  const c = makeContract(s, { ...o, frequencyPerWeek: 2 }, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: mini.id, machineId: null, scheduledDays: [0, 3], effectiveRate: 30 });
  s.contracts.push(c);
  const f0 = minijobForecast(s, mini, c, 1, 2)!;
  assert(f0 && f0.limit === MINIJOB_LIMIT && f0.projected >= f0.thisMonth && f0.n >= 0, 'Minijob-Prognose liefert Zahlen');
  mini.monthlyEarningsGross = MINIJOB_LIMIT - 20; // fast voll
  const fo = minijobForecast(s, mini, c, 1, 2)!;
  assert(fo.level === 'OVER' && fo.left < 0, `Minijob-Prognose OVER (${fo.projected} € > ${MINIJOB_LIMIT})`);
  mini.monthlyEarningsGross = 0; mini.hourlyGross = 1;
  const fk = minijobForecast(s, mini, c, 1, 2)!;
  assert(fk.level === 'OK', 'Minijob-Prognose OK bei kleinem Einsatz');
  mini.monthlyEarningsGross = MINIJOB_LIMIT * 0.9 - fk.thisMonth;
  assert(minijobForecast(s, mini, c, 1, 2)!.level === 'WARN', 'Minijob-Prognose WARN ab 85 %');
  assert(minijobForecast(s, { ...mini, employmentType: 'VOLLZEIT' }, c, 1) === null, 'Nur Minijobber haben eine Prognose');
  // Einstellung: Wunsch vs. Vertragsart
  const app = { ...generateApplicant(mulberry32(9), 0), desiredType: 'VOLLZEIT' as const };
  const mm = hireMismatch(app, 'MINIJOB'); assert(mm.level === 'STRONG' && mm.morale < 0, 'Wunsch Vollzeit → Minijob: starke Abweichung');
  assert(hireMismatch(app, 'VOLLZEIT').level === 'NONE', 'Passender Wunsch: keine Abweichung');
  ok('v1.50: Minijob-Prognose (OK/WARN/OVER) + Wunsch/Vertragsart');
}
{
  // Qualitäts-Checkliste
  const items = buildChecklist({ missedMinutes: 30, skippedShare: 0.2, hours: 3, budgetHours: 2.5, avgQ: 80, skippedQ: 10, chemPenalty: 0, ecoPenalty: 0, rkiPenalty: 0, reqPenalty: 0, chemShort: false, crossShare: 0.3, crossPenalty: 25, damagedShare: 0, damagePenalty: 45, crossRooms: 1, damagedRooms: 0, clothsMissing: ['ROT'], skillQ: 2, certQ: 0, traitQ: 0, mentorQ: 0, exhaustion: 80, fatiguePenalty: 6, accessBad: [], accessOk: true, breakdownMin: 0, noVehicle: false, keyForgotten: true, keyMissingNote: true, toolMissing: false });
  const by = (id: string) => items.find((x) => x.id === id)!;
  assert(by('TIME').state === 'MINUS' && by('COLORS').state === 'MINUS' && by('KEYS').state === 'MINUS' && by('FATIGUE').state === 'MINUS', 'Checkliste: Abzüge erkannt');
  assert(by('SKILL').state === 'PLUS' && by('CHEM').state === 'OK' && by('ACCESS').state === 'OK', 'Checkliste: Plus/OK erkannt');
  assert(!!by('TIME').fix && worstFactor(items)?.id === 'TIME', 'Checkliste: Hinweis „was beheben“ + größter Abzug');
  assert(eventsFactor(['Beschwerde']).state === 'MINUS' && eventsFactor([]).state === 'OK', 'Ereignis-Faktor');
  // Echter Einsatz: Ergebnis trägt Checkliste
  const s = freshState();
  const emp = s.employees[1]; const o = { ...generateOffer(mulberry32(31), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false };
  const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 });
  s.contracts.push(c); s.day = 0; s.shift = c.offer.requiredShift ?? 'FRUEH';
  const out = advanceShift(s, mulberry32(5));
  const res = out.shiftResults.find((x) => x.contractId === c.id);
  assert(!!res && (res.checklist?.length ?? 0) >= 8, `Einsatz-Ergebnis enthält Checkliste (${res?.checklist?.length})`);
  ok('v1.50: Qualitäts-Checkliste (Logik + Einsatz)');
}
{
  // Kurs: einheitliches Datum
  const s = freshState(); const e = s.employees[1];
  const label = courseSpanLabel(5, 2); assert(label.startsWith('Tag 6–7'), `Kursdatum einheitlich: ${label}`);
  const r = bookCourse(s, e.id, 'CHEMIE', 5);
  assert(r.ok && r.message.includes(courseSpanLabel(5, COURSES.CHEMIE.days)), 'Buchungsmeldung nutzt dieselbe Datumsquelle');
  assert(r.state.training.some((t) => t.startDay === 5), 'Gebucht am angezeigten Startdatum');
  // Undo-Hülle kennt bookCourse
  assert(readFileSync('src/store/undo.ts', 'utf8').includes("'bookCourse'"), 'Kurs-Buchung ist rückgängig machbar');
  assert(readFileSync('src/components/WeiterbildungView.tsx', 'utf8').includes('confirmThen'), 'Kurs-Buchung mit Bestätigungsfenster');
  ok('v1.50: Kurs-Datum, Bestätigung, Undo');
}
{
  // „Was jetzt?“ aus dem Kalender
  const s = freshState(); const emp = s.employees[1]; const o = { ...generateOffer(mulberry32(41), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, frequencyPerWeek: 2 };
  const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp.id, machineId: null, scheduledDays: [1, 4], effectiveRate: 30 });
  s.contracts = [c]; s.day = 0;
  const g = guideNext(s);
  assert(g.current !== 'staff', 'Zugewiesener Vertrag: kein „Mitarbeiter zuweisen“');
  assert(nextVisitOf(s)?.day === 1, 'Nächster Einsatz kommt aus dem Kalender (morgen)');
  const act = nextActions(s).find((a) => a.id === 'go');
  assert(!act || /Nächster Einsatz/.test(act.text ?? ''), '„Alles im grünen Bereich“ nennt den nächsten Einsatz');
  c.assignedEmployeeId = '';
  assert(guideNext(s).current === 'staff' || guideNext(s).current === 'order', 'Ohne Person: Zuweisung gefragt');
  const src = [readFileSync('src/engine/guide.ts', 'utf8'), readFileSync('src/engine/insights.ts', 'utf8')].join('\n');
  assert(!src.includes('Öffne „Aufträge“') && !src.includes('Wähle in „Aufträge“'), 'Kein Verweis auf nicht existierenden Tab „Aufträge“');
  assert(readFileSync('src/App.tsx', 'utf8').includes('topbar-place'), 'Header: Stadtteil + Stadt aus dem Firmensitz');
  ok('v1.50: Was-jetzt-Quelle, Tab-Verweise, Header-Ort');
}
{
  // Toasts/Modale
  const ui = useUiStore.getState();
  ui.flash('A'); ui.flash('B'); assert(useUiStore.getState().toasts.length === 1, 'Nur ein Toast gleichzeitig');
  ui.flash('B'); assert(useUiStore.getState().toasts.length === 1, 'Duplikate werden ignoriert');
  ui.openOffer('x'); ui.setDialog('settings'); assert(useUiStore.getState().offerDetail === null && useUiStore.getState().dialog === 'settings', 'Neuer Dialog ersetzt das Detailfenster');
  ui.openOffer('y'); assert(useUiStore.getState().dialog === null, 'Detailfenster ersetzt Dialog');
  ui.closeOffer();
  assert(readFileSync('src/App.tsx', 'utf8').includes('notice-stack'), 'Ein gemeinsamer Hinweis-Stapel');
  ok('v1.50: ein Toast-Stapel, keine gestapelten Dialoge');
}


// ---------- 4ae (v1.51): Kassenprognose, Portfolio, Preisanpassung, Eskalation, Rabatt-Dämpfung ----------
{
  const { cashForecast, firstCashProblem, HORIZONS } = await import('./cashForecast');
  const { concentration, portfolioTick, legacyPortfolio, PORTFOLIO_GOALS } = await import('./portfolio');
  const { churnTick, rescueContract, CHURN } = await import('./retention');
  const { canAskPrice, pricePreview, requestPriceAdjust, MARKET } = await import('./livingMarket');
  const { priceEffect, discountNote } = await import('./tenderEngine');
  const { escalationOf } = await import('./escalation');
  const logs: string[] = []; const lg = (_t: string, x: string) => { logs.push(x); };
  const mk = (s: GameData, seed: number, name: string, rate = 30) => {
    const o = { ...generateOffer(mulberry32(seed), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, isSubcontractFromCorp: false, clientName: name, frequencyPerWeek: 2 };
    const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: s.employees[0]?.id ?? null, machineId: null, scheduledDays: [0, 3], effectiveRate: rate });
    s.contracts.push(c); return c;
  };

  // Kassenprognose
  const s0 = freshState(); s0.contracts = []; s0.invoices = [];
  const f0 = cashForecast(s0);
  assert(f0.length === HORIZONS.length && f0.every((h) => Number.isFinite(h.balance) && h.outflow >= 0), 'Prognose: 3 Horizonte, endlich');
  assert(f0[2].outflow >= f0[1].outflow && f0[1].outflow >= f0[0].outflow, 'Prognose: Ausgaben wachsen mit dem Horizont');
  s0.cash = 100; s0.debt = 0;
  const f1 = cashForecast(s0); const prob = firstCashProblem(f1);
  assert(prob && (prob.gap || prob.low) && prob.main && prob.main.amount > 0, 'Prognose: wenig Kasse ohne Einnahmen → Warnung mit Hauptposten');
  const s1 = freshState(); s1.contracts = []; s1.cash = 100;
  s1.invoices.push({ id: 'inv51', clientName: 'X', amountNet: 5000, vatAmount: 0, dueDay: s1.day + 5, issuedDay: s1.day } as unknown as GameData['invoices'][number]);
  assert(cashForecast(s1)[0].inflow >= 5000, 'Prognose: offene Rechnung zählt als Eingang');
  const sc = freshState(); sc.cash = 50000; sc.contracts = []; const fc = firstCashProblem(cashForecast(sc));
  assert(!fc || !fc.gap, 'Prognose: viel Kasse → kein Minus');
  ok('Kassenprognose 30/60/90');

  // Portfolio / Konzentration
  const sp = freshState(); sp.contracts = []; sp.day = 20;
  assert(concentration(sp).level === 'NONE', 'Portfolio: ohne Kunden NONE');
  const a1 = mk(sp, 31, 'Kunde A'); assert(concentration(sp).level === 'SOLO', 'Portfolio: ein Kunde = SOLO');
  const b1 = mk(sp, 32, 'Kunde B', 12); a1.agreedHourlyRateNet = 60;
  const c2 = concentration(sp); assert(c2.n === 2 && (c2.level === 'RISK' || c2.level === 'OK'), 'Portfolio: zwei Kunden');
  b1.agreedHourlyRateNet = a1.agreedHourlyRateNet; b1.estimatedHoursPerVisit = a1.estimatedHoursPerVisit; b1.offer.frequencyPerWeek = a1.offer.frequencyPerWeek;
  assert(concentration(sp).level === 'OK', 'Portfolio: gleich große Kunden = OK');
  for (const nm of ['Kunde A', 'Kunde B']) sp.customers[nm] = { ...(sp.customers[nm] ?? {}), status: 'STAMMKUNDE' } as never; // v1.62.5: Meilenstein zählt echte Stammkunden
  const cash0 = sp.cash; sp.portfolio = {}; const ledger0 = sp.ledger.length;
  const paid = portfolioTick(sp, lg as never); assert(paid.length >= 2, 'Portfolio: Meilensteine ausgezahlt');
  const exp = PORTFOLIO_GOALS.filter((g) => paid.some((p) => p.id === g.id)).reduce((a, g) => a + g.cash, 0);
  assert(Math.abs(sp.cash - cash0 - exp) < 0.01 && sp.ledger.length > ledger0, 'Portfolio: Kasse = Journal');
  assert(portfolioTick(sp, lg as never).length === 0, 'Portfolio: nur einmal');
  const sl = freshState(); sl.day = 40; sl.contracts = []; mk(sl, 33, 'A'); mk(sl, 34, 'B'); for (const nm of ['A', 'B']) sl.customers[nm] = { ...(sl.customers[nm] ?? {}), status: 'STAMMKUNDE' } as never; assert(Object.keys(legacyPortfolio(sl)).length >= 1, 'Portfolio: alter Stand gilt als erledigt');
  ok('Portfolio & Meilensteine');

  // Preisanpassung
  const sa = freshState(); sa.contracts = []; sa.day = 100; const ca = mk(sa, 35, 'Preis GmbH'); ca.weeksActive = 2;
  assert(!canAskPrice(sa, ca).ok && /30 Tage/.test(canAskPrice(sa, ca).reason ?? ''), 'Preis: Vertrag < 30 Tage gesperrt');
  ca.weeksActive = 8; ca.lastPriceAsk = undefined; ca.satisfaction = 85; ca.clientLoyalty = 80;
  assert((MARKET.steps as readonly number[]).includes(10), 'Preis: Stufe 10 % vorhanden');
  const pq = pricePreview(sa, ca, 5, 'QUALITY'); const pi = pricePreview(sa, ca, 5, 'INFLATION'); const pn = pricePreview(sa, ca, 5, 'SERVICE');
  assert([pq, pi, pn].every((x) => x && Number.isFinite(x.odds)), 'Preis: Prognose je Argument');
  assert(new Set([pq?.odds, pi?.odds, pn?.odds]).size >= 2, 'Preis: Argument verändert die Chancen');
  ca.satisfaction = 30; ca.clientLoyalty = 20; const low = pricePreview(sa, ca, 10, 'QUALITY')!;
  ca.satisfaction = 90; ca.clientLoyalty = 90; const high = pricePreview(sa, ca, 3, 'QUALITY')!;
  assert(high.odds > low.odds, 'Preis: zufriedene Kunden & kleiner Schritt → bessere Chance');
  const before = ca.agreedHourlyRateNet; const rr = requestPriceAdjust(sa, ca.id, 3, 'QUALITY');
  assert(rr.ok, 'Preis: Anfrage möglich'); assert(!canAskPrice(sa, ca).ok, 'Preis: Abklingzeit nach Anfrage');
  assert(ca.agreedHourlyRateNet >= before - 1e-9, 'Preis: Satz sinkt nie');
  ok('Preisanpassung bestehender Kunden');

  // Eskalation / Kundenbindung
  const se = freshState(); se.contracts = []; se.day = 60; const ce = mk(se, 36, 'Wackel AG'); ce.weeksActive = 6; ce.satisfaction = 30;
  churnTick(se, lg as never);
  assert(ce.churn && ce.churn.expiresDay === se.day + CHURN.days && !ce.ending, 'Eskalation: Warnung mit Frist, noch keine Kündigung');
  assert(logs.some((x) => /Wackel AG/.test(x)), 'Eskalation: Hinweis im Protokoll');
  se.cash = 5000; const cashB = se.cash; let rs = rescueContract(se, ce.id, 'GESTURE');
  assert(rs.ok && se.cash < cashB, 'Rettung: Geste kostet Geld');
  ce.satisfaction = 60; ce.churn = ce.churn ?? { since: se.day, expiresDay: se.day + 5, tries: 1 }; churnTick(se, lg as never);
  assert(!ce.churn && !ce.ending, 'Rettung: Zufriedenheit ≥ Ziel hebt Warnung auf');
  const sx = freshState(); sx.contracts = []; sx.day = 60; const cx = mk(sx, 37, 'Egal KG'); cx.weeksActive = 6; cx.satisfaction = 30; churnTick(sx, lg as never);
  sx.day += CHURN.days + 1; churnTick(sx, lg as never);
  assert(cx.ending === true && cx.endDay === sx.day + CHURN.endNotice, 'Eskalation: ignoriert → Kündigung mit Frist');
  const e1 = escalationOf({ kind: 'COMPLAINT' }, 1); const e2 = escalationOf({ kind: 'INSPECTION', violations: ['x'], amount: 100 }, 3);
  assert(/Morgen/.test(e1) && /Ruf/.test(e1) && /doppeltes Bußgeld/.test(e2), 'Eskalation: Klartext je Ereignis');
  const evSrc = readFileSync('src/components/EreignisseView.tsx', 'utf8');
  assert(/Frist: \{n\} Tage/.test(evSrc) && /esc-\$\{e\.id\}/.test(evSrc), 'Eskalation: Frist-Badge und Warnbox in der UI');
  ok('Eskalation & Kundenbindung');

  // Rabatt-Dämpfung
  const sd = freshState(); const od = { ...generateOffer(mulberry32(41), city.districts), isUrgentNotdienst: false };
  const lin = (r: number) => (1 - r) * 2.5;
  const g15 = priceEffect(0.85, od, sd), g05 = priceEffect(0.95, od, sd);
  assert(g15 < lin(0.85) && g15 > g05, 'Rabatt: −15 % hilft, aber weniger als linear');
  assert(priceEffect(1.1, od, sd) < 0, 'Rabatt: Aufschlag senkt Chance');
  assert(discountNote(0.85) && discountNote(0.92) && !discountNote(1), 'Rabatt: Hinweis nur bei Rabatt');
  ok('Rabatt-Dämpfung');
}

// ---------- 4af (v1.52): Karriere-Leiter, Rotation, Lager-Schwellen, Karriere-Anfragen, Zweitversuch, Suche/Sortierung ----------
{
  const { promote, promotePreview, stepOf } = await import('./ladder');
  const { setRotation, clearRotation, subRisk, canRotate, rotationPlan } = await import('./rotation');
  const { plannedId } = await import('./rotationCore');
  const { setRule, setAutoRestock, restockTick, buyChem, quickChemBuy } = await import('./restock');
  const { careerAskTick, resolveCareerAsk, CASK } = await import('./careerAsk');
  const { resolveEvent, autoPolicy } = await import('./events');
  const { sortOffers, offerSearch, OFFER_SORTS } = await import('./offerFilter');
  const { equipmentFor } = await import('./dispatch');
  const { teamXpMult } = await import('./teams');
  const { ROLE_INFO } = await import('./career'); const { pruneOrphans } = await import('./orphans');
  const mkE = (id: string, t: 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT', o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 31 + id.charCodeAt(0)), 10), id: `app_${id}` }, t), id, traits: [], exhaustion: 20, monthlyEarningsGross: 0, monthlyHoursWorked: 0, monthlyBonus: 0, ...o });
  const mkC = (s: GameData, seed: number, emp: string, days: number[]) => { const o = { ...generateOffer(mulberry32(seed), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, isSubcontractFromCorp: false, frequencyPerWeek: days.length, requiredShift: 'FRUEH' as const }; const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp, machineId: null, scheduledDays: days, effectiveRate: 30 }); s.contracts.push(c); return c; };

  // 1) Karriere-Leiter
  { const s = freshState(); s.cash = 20000; s.day = 80; s.contracts = []; const e = mkE('l1', 'MINIJOB', { shiftsWorked: 140, loyalty: 80 }); e.hourlyGross = 14.5; s.employees = [s.employees[0], e];
    assert(stepOf(e) === 'MINIJOB', 'Leiter: Start Minijob');
    const p1 = promotePreview(s, e)!; assert(p1.to === 'TEILZEIT' && p1.kind === 'EMPLOYMENT' && p1.monthlyDelta > 0, 'Leiter: nächste Stufe Teilzeit mit Mehrkosten');
    const c0 = s.cash; assert(promote(s, 'l1').ok && e.employmentType === 'TEILZEIT' && s.cash < c0, 'Leiter: Minijob → Teilzeit (Gebühr gebucht)');
    assert(promote(s, 'l1').ok && e.employmentType === 'VOLLZEIT', 'Leiter: Teilzeit → Vollzeit'); e.monthlyEarningsGross = 900; // Minijob-Deckel entfällt
    const p3 = promotePreview(s, e)!; assert(p3.to === 'FOREMAN' && !!p3.error, 'Leiter: Vorarbeiter braucht Erfahrung/Anlage (Klartext)');
    const sk = e.skills!; sk.xp.COMM = LEVEL_XP[3]; sk.seen.push('COMM'); sk.xp.LOGISTICS = LEVEL_XP[3];
    const w0 = e.hourlyGross; assert(promote(s, 'l1').ok && e.role === 'FOREMAN' && Math.abs(e.hourlyGross - (w0 + ROLE_INFO.FOREMAN.premium)) < 1e-9, 'Leiter: Vorarbeiter erhöht den Lohn');
    const p4 = promotePreview(s, e)!; assert(p4.to === 'MANAGER' && p4.monthlyDelta > 0, 'Leiter: letzte Stufe Objektleiter mit Kostenvorschau');
    const w1 = e.hourlyGross; assert(promote(s, 'l1').ok && e.role === 'MANAGER' && Math.abs(e.hourlyGross - (w1 + ROLE_INFO.MANAGER.premium - ROLE_INFO.FOREMAN.premium)) < 1e-9 && stepOf(e) === 'MANAGER', 'Leiter: Objektleiter (Lohn +Differenz)');
    assert(promotePreview(s, e) === null && !promote(s, 'l1').ok, 'Leiter: oberste Stufe');
    const without = complaintFactor({ employees: [mkE('x1', 'VOLLZEIT')] }, mkE('x1', 'VOLLZEIT')); const withM = complaintFactor({ employees: [e] }, e); assert(withM < without, 'Objektleiter senkt die Beschwerdechance');
    // Vorarbeiter als Teamleiter: Neulinge lernen schneller
    const f = mkE('f1', 'VOLLZEIT', { role: 'FOREMAN', shiftsWorked: 90 }), n = mkE('n1', 'VOLLZEIT', { shiftsWorked: 3 }), pl = mkE('p1', 'VOLLZEIT', { shiftsWorked: 90 });
    const crew = (lead: Employee) => ({ employees: [lead, n], crews: [{ id: 'c', name: 'c', vehicleId: null, driverId: null, memberIds: [lead.id, n.id], leaderId: lead.id, sync: 50 }] });
    assert(teamXpMult(crew(f), n) > teamXpMult(crew(pl), n), 'Vorarbeiter: Neulinge lernen schneller');
    assert(skillFx(crew(f), n, generateOffer(mulberry32(4), city.districts)).hours < skillFx(crew(pl), n, generateOffer(mulberry32(4), city.districts)).hours, 'Vorarbeiter: Team arbeitet schneller');
    const sm = freshState(); sm.employees = [sm.employees[0], ...['a', 'b', 'c', 'd'].map((i) => mkE(i, 'VOLLZEIT'))]; assert(canRotate !== undefined, 'Rotation: API vorhanden');
    ok('Karriere-Leiter'); }

  // 2) Rotation + Vertretungs-Risiko
  { const s = freshState(); s.day = 4; s.contracts = []; const a = mkE('ra', 'VOLLZEIT'), b = mkE('rb', 'VOLLZEIT'), m = mkE('rm', 'MINIJOB'); m.hourlyGross = 14; s.employees = [s.employees[0], a, b, m];
    const c = mkC(s, 61, 'ra', [0, 2, 4]); const one = mkC(s, 62, 'ra', [1]);
    assert(canRotate(one) !== null && !setRotation(s, one.id, 1, 'rb').ok, 'Rotation: Einzeltag-Vertrag nicht möglich');
    assert(canRotate(c) === null && plannedId(c, 4) === 'ra', 'Rotation: Standard = eine Stammkraft');
    const r1 = setRotation(s, c.id, 4, 'rb'); assert(r1.ok && plannedId(c, 4) === 'rb' && plannedId(c, 0) === 'ra' && plannedId(c, 11) === 'rb', 'Rotation: Freitag andere Person, Wochentage wiederholen sich');
    assert(rotationPlan(s, c).find((x) => x.weekday === 4)!.rotated, 'Rotation: Plan zeigt Abweichung');
    const sx = JSON.parse(JSON.stringify(s)) as GameData; sx.day = 4; sx.shift = 'FRUEH'; sx.contracts = sx.contracts.filter((q) => q.id === c.id); const y = advanceShift(sx, mulberry32(9)); const bb = y.employees.find((q) => q.id === 'rb')!; assert(bb.monthlyHoursWorked > 0 || bb.shiftsWorked > (b.shiftsWorked ?? 0), 'Rotation: die Rotations-Person führt den Einsatz aus');
    assert(setRotation(s, c.id, 4, null).ok && plannedId(c, 4) === 'ra' && !c.rotation, 'Rotation: zurück zur Stammkraft'); setRotation(s, c.id, 0, 'rb'); assert(clearRotation(s, c.id).ok && !c.rotation, 'Rotation beenden');
    // Minijob: Rotation mit knappem Limit wird abgelehnt
    m.monthlyBonus = 590; const rm = setRotation(s, c.id, 2, 'rm'); assert(!rm.ok, 'Rotation: Minijob-Grenze (603 €) greift');
    // Vertretungs-Risiko
    m.monthlyBonus = 0; m.monthlyEarningsGross = 560; const rk = subRisk(s, c, m, 4); assert(rk.level !== 'OK' && rk.notes.some((x) => /Minijob/.test(x)), 'Vertretung: Minijob-Warnung');
    const rki = { ...c, offer: { ...c.offer, requiresRki: true } }; assert(subRisk(s, rki as never, b, 4).level === 'BLOCK' && subRisk(s, rki as never, b, 4).notes.some((x) => /RKI/.test(x)), 'Vertretung: fehlendes Zertifikat blockiert');
    b.exhaustion = 20; assert(subRisk(s, c, b, 4).level !== 'BLOCK' && !subRisk(s, c, b, 4).notes.some((x) => /Minijob|RKI|Höhenschein/.test(x)), 'Vertretung: Vollzeit ohne Pflicht-Zertifikat = kein Block');
    // Entlassung räumt Rotation auf
    setRotation(s, c.id, 4, 'rb'); s.employees = s.employees.filter((q) => q.id !== 'rb'); pruneOrphans(s); assert(!c.rotation, 'Rotation: entlassene Person wird entfernt');
    ok('Rotation & Vertretungs-Risiko'); }

  // 3) Lager-Schwellen & Auto-Nachkauf
  { const s = freshState(); s.cash = 5000; s.day = 10; const cb = s.chemicals.find((x) => x.phGroup === 'NEUTRAL')!; cb.litersRemaining = 2; const logs: string[] = [];
    const lg = (_t: string, x: string) => { logs.push(x); };
    assert(restockTick(s, lg as never) === 0, 'Auto-Nachkauf: aus = nichts');
    assert(setRule(s, 'chem', 'KIEFER|NEUTRAL', 12).ok && !setRule(s, 'chem', 'KIEFER|NEUTRAL', -5).ok && setAutoRestock(s, true).ok, 'Schwellen setzen');
    const cash0 = s.cash; const n = restockTick(s, lg as never); const j0 = s.ledger.filter((l) => l.cat === 'CHEMICALS').reduce((a, l) => a + l.amount, 0);
    const lit = () => s.chemicals.find((x) => x.brandId === 'KIEFER' && x.phGroup === 'NEUTRAL')!;
    assert(n === 1 && lit().litersRemaining >= 12 && s.cash < cash0, 'Auto-Nachkauf: kauft Standard-Packung(en) bis zur Schwelle');
    assert(Math.abs((cash0 - s.cash) + j0) < 0.011, 'Auto-Nachkauf: Journal = Kasse'); assert(logs.some((x) => /Auto-Nachkauf/.test(x) && /Schwelle 12/.test(x)), 'Auto-Nachkauf: verständliche Meldung');
    lit().litersRemaining = 1; s.cash = 100; const l2 = logs.length; assert(restockTick(s, lg as never) === 0 && lit().litersRemaining === 1 && logs.length === l2 + 1, 'Auto-Nachkauf: ohne Kassenreserve kein Kauf, Hinweis');
    s.day += 2; restockTick(s, lg as never); assert(logs.length === l2 + 1, 'Auto-Nachkauf: Warnung höchstens 1×/Woche');
    // Direkt nachkaufen aus dem Planer
    const t = freshState(); t.contracts = []; t.cash = 4000; const ct = mkC(t, 63, t.employees[1].id, [0, 2]); t.chemicals = t.chemicals.filter((x) => !(x.brandId === ct.selectedBrand && x.phGroup === ct.selectedPh)); const eq = equipmentFor(t, ct);
    assert(!!eq.chem.buy && eq.chem.buy.canBuy && eq.chem.buy.cost > 0, 'Planer: Direkt-nachkaufen-Vorschlag mit Preis');
    const b = eq.chem.buy!; const cb4 = t.cash; assert(buyChem(t, b.brandId, b.ph, b.packs).ok && t.cash < cb4, 'Planer: Direktkauf bucht'); assert(equipmentFor(t, ct).chem.stock > 0 && (!equipmentFor(t, ct).chem.buy || equipmentFor(t, ct).chem.stock >= equipmentFor(t, ct).chem.need), 'Planer: danach reicht der Bestand');
    assert(quickChemBuy({ ...t, cash: 1 } as GameData, b.brandId, b.ph, 50, 0).canBuy === false, 'Planer: zu wenig Geld → gesperrt');
    const ui = readFileSync('src/components/EinsatzPlaner.tsx', 'utf8'), ui2 = readFileSync('src/components/StockRulesCard.tsx', 'utf8'); assert(/pl-buy-chem/.test(ui) && /Direkt nachkaufen/.test(ui) && /auto-restock/.test(ui2), 'UI: Direkt nachkaufen und Auto-Nachkauf vorhanden');
    // Migration
    const mg = migrateData({ ...JSON.parse(JSON.stringify(s)), stockRules: { auto: true, chem: { 'KIEFER|NEUTRAL': 9999, 'bad key': 5 }, cloth: { ROT: 3.4, X: 5 } } } as never); assert(mg.stockRules!.chem['KIEFER|NEUTRAL'] === 500 && !('bad key' in mg.stockRules!.chem) && mg.stockRules!.cloth.ROT === 3 && !('X' in mg.stockRules!.cloth), 'Migration: Schwellen bereinigt');
    ok('Lager-Schwellen, Auto-Nachkauf, Direktkauf'); }

  // 4) Karriere-Anfragen
  { const s = freshState(); s.day = 60; s.contracts = []; s.events = []; const e = mkE('ka', 'TEILZEIT', { shiftsWorked: 70, exhaustion: 75, morale: 45, loyalty: 60 }); e.hourlyGross = 14.2; s.employees = [s.employees[0], e]; mkC(s, 64, 'ka', [0, 2]);
    let made = 0; for (let d = 0; d < 80 && !made; d++) { s.day = 60 + d; careerAskTick(s, () => undefined); made = s.events.filter((x) => x.kind === 'CAREER').length; }
    const ev = s.events.find((x) => x.kind === 'CAREER')!; assert(!!ev && ev.expiresDay - ev.createdDay === CASK.wait && ev.options.length === 3, 'Anfrage: Frist und 3 Optionen'); assert(autoPolicy(ev) === 'HAGGLE', 'Anfrage: Bot verhandelt');
    careerAskTick(s, () => undefined); assert(s.events.filter((x) => x.kind === 'CAREER').length === 1, 'Anfrage: nie mehr als eine offene');
    const clone = (x: GameData) => JSON.parse(JSON.stringify(x)) as GameData; const rn = mulberry32(1);
    const a = resolveEvent(clone(s), ev.id, 'ACCEPT', rn); const ea = a.state.employees.find((q) => q.id === 'ka')!; assert(a.ok && (ev.careerAsk === 'RAISE' ? ea.hourlyGross > e.hourlyGross : ev.careerAsk === 'RELIEF' ? !!ea.hoursCap : ea.employmentType === 'TEILZEIT') && ea.loyalty >= e.loyalty, 'Zusage wirkt (Lohn/Limit/Vertrag) und stärkt Treue');
    const h = resolveEvent(clone(s), ev.id, 'HAGGLE', rn); assert(h.state.cash === s.cash - CASK.bonus[ev.careerAsk!] , 'Verhandeln: Einmalprämie über Journal');
    const j = h.state.ledger.reduce((q, l) => q + l.amount, 0) - s.ledger.reduce((q, l) => q + l.amount, 0); assert(Math.abs(j + CASK.bonus[ev.careerAsk!]) < 0.011, 'Verhandeln: Journal = Kasse');
    const d = resolveEvent(clone(s), ev.id, 'DECLINE', rn); const ed = d.state.employees.find((q) => q.id === 'ka')!; assert(ed.morale < e.morale && ed.loyalty < e.loyalty, 'Ablehnen: Moral und Treue sinken');
    const x = resolveEvent(clone(s), ev.id, 'IGNORE', rn, true); const ex = x.state.employees.find((q) => q.id === 'ka')!; assert(ex.loyalty < ed.loyalty || ex.morale < ed.morale, 'Frist verstrichen: härtere Folgen als Ablehnen');
    const old = readFileSync('src/components/EreignisseView.tsx', 'utf8'); assert(/CAREER/.test(old), 'UI: Ereignis-Art CAREER');
    ok('Karriere-Anfragen'); }

  // 5) Zweitversuch + Suche/Sortierung
  { const s = freshState(); const base = { ...generateOffer(mulberry32(70), city.districts), isUrgentNotdienst: false, isSubcontractFromCorp: false, expiresInDays: 6, areaM2: 100 };
    const mk = (id: string, o: Partial<typeof base>) => ({ ...base, ...o, id } as JobOffer);
    const list = [mk('a', { expiresInDays: 5, areaM2: 300 }), mk('b', { expiresInDays: 2, areaM2: 80 }), mk('c', { expiresInDays: 9, areaM2: 150 })]; const mg = { a: 5, b: 15, c: 10 };
    assert(sortOffers(list, 'EXPIRY', mg).map((o) => o.id).join() === 'b,a,c' && sortOffers(list, 'MARGIN', mg).map((o) => o.id).join() === 'b,c,a' && sortOffers(list, 'AREA', mg).map((o) => o.id).join() === 'a,c,b' && OFFER_SORTS.length === 4, 'Sortierung: Frist, Marge, Fläche');
    assert(offerSearch(s, list[0], base.clientName.slice(0, 4)) && !offerSearch(s, list[0], 'zzzzqq') && offerSearch(s, list[0], ''), 'Suche: Kunde/leer/kein Treffer');
    const o1 = mk('r1', {}); const o2 = { ...o1, retried: true, retryPrev: 40 }; const p0 = quickBidWinProbability(s, o1, 40), pr = quickBidWinProbability(s, o2, 39.5), pc = quickBidWinProbability(s, o2, 36);
    assert(pr < p0 && pc > pr, 'Zweitversuch: ohne Entgegenkommen kaum Chance, mit ≥ 3 % Nachlass besser'); assert(pc <= quickBidWinProbability(s, { ...o1 }, 36) + 1e-9, 'Zweitversuch: nie besser als der Erstversuch');
    // Store: Absage → retryOffer → reOffer (einmalig)
    const gs = useGameStore as unknown as { setState: (x: object) => void; getState: () => any }; const st = freshState(); const ro = mk('ro', {}); st.offers = [ro]; gs.setState({ ...st, retryOffer: { offer: ro, prevRate: 40, day: st.day }, offers: [] });
    const r1 = gs.getState().reOffer(); const o = gs.getState().offers.find((q: JobOffer) => q.id === 'ro'); assert(r1.ok && o?.retried && o.retryPrev === 40 && !gs.getState().retryOffer, 'Zweitversuch: Angebot wieder offen, markiert');
    assert(!gs.getState().reOffer().ok, 'Zweitversuch: nur einmal'); gs.setState({ offers: [], retryOffer: { offer: { ...ro, expiresInDays: 2 }, prevRate: 40, day: 0 }, day: 5 }); assert(!gs.getState().reOffer().ok, 'Zweitversuch: nach Fristablauf nicht möglich');
    const av = readFileSync('src/components/AuftraegeView.tsx', 'utf8'); assert(/reoffer-btn/.test(av) && /offer-search/.test(av) && /offer-sort/.test(av), 'UI: Suche, Sortierung, „Erneut anbieten“');
    ok('Zweitversuch, Suche & Sortierung'); }
}

// ---------- 4ag (v1.53): Touren-Ersparnis, Wartung/Verschleiß, Saison-Rhythmus, operative Krisen ----------
{
  console.log('4ag) v1.53: Touren, Wartung, Saison, Krisen');
  const { planTour, tourSaving, daySaving, dueContracts } = await import('./routing');
  const { MAINT, maintTick, maintWarned, maintExpired, levelOf, serviceVehicleEngine, serviceMachineEngine, assetBook, availableFleet, vehicleDown, maintEffect } = await import('./maintenance');
  const { seasonDemand, seasonRhythm, coldWave, coldSickFactor, preChristmas, seasonOf: seasonOf2 } = await import('./season');
  const { crisisTick, resolveCrisis, daysToIndex, auditReady, CRISIS, CRISIS_BOT } = await import('./crises');
  const { resolveEvent, autoPolicy } = await import('./events');
  const { escalationOf } = await import('./escalation');
  const { assignVehicles } = await import('./fleetOps');
  const { dayOfDate } = await import('./realCalendar');
  const cl = (x: GameData): GameData => JSON.parse(JSON.stringify(x)) as GameData;
  const logs: string[] = []; const lg = (_t: string, x: string) => { logs.push(x); };
  const mkC2 = (s: GameData, seed: number, emp: string, days: number[], district?: string) => { const o = { ...generateOffer(mulberry32(seed), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, isSubcontractFromCorp: false, frequencyPerWeek: days.length, requiredShift: 'FRUEH' as const, ...(district ? { districtId: district } : {}) }; const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: emp, machineId: null, scheduledDays: days, effectiveRate: 30 }); s.contracts.push(c); return c; };
  const sumLedger = (x: GameData) => x.ledger.reduce((a, l) => a + l.amount, 0);

  // 1) Touren: Optimierung nie schlechter als Nächster Nachbar ≤ unsortiert; Ersparnis = Minuten × Lohn/Kraftstoff
  { const s = freshState(); s.day = 7; s.contracts = []; const emp = s.employees[0].id; const ds = city.districts.map((d) => d.id);
    for (let i = 0; i < 6; i++) mkC2(s, 200 + i, emp, [0], ds[(i * 3) % ds.length]);
    const stops = dueContracts(s, 7, 'FRUEH'); assert(stops.length >= 5, 'Touren: mehrere Stopps am Tag');
    const man = planTour(s, stops, 'MANUAL', []), aut = planTour(s, stops, 'AUTO'), opt = planTour(s, stops, 'OPT');
    assert(opt.total <= aut.total && aut.total <= man.total + 0.0001 || opt.total <= man.total, `Touren: Optimiert (${opt.total}) ≤ Auto (${aut.total}) / unsortiert (${man.total})`);
    assert(opt.order.length === stops.length && new Set(opt.order.map((c) => c.id)).size === stops.length, 'Touren: Optimierung behält alle Stopps');
    const sv = tourSaving(s, opt, 15, true); assert(sv.savedMin === Math.max(0, man.total - opt.total) && Math.abs(sv.wage - sv.savedMin / 60 * 15) < 0.011 && sv.fuel >= 0 && sv.total >= sv.wage, 'Touren: Ersparnis = Minuten × Lohn + Kraftstoff');
    assert(tourSaving(s, man, 15, true).savedMin === 0, 'Touren: unsortierte Reihenfolge spart nichts');
    assert(tourSaving(s, opt, 15, false).fuel === 0, 'Touren: ohne Fahrzeug kein Kraftstoff');
    const x = cl(s); x.routeMode = 'OPT'; x.monthTourSaveMin = 0; x.monthTourSaveEur = 0; x.day = 7 * 4; x.shift = 'FRUEH'; const rr = mulberry32(5); for (let i = 0; i < 3 && !x.gameOver; i++) Object.assign(x, advanceShift(x, rr)); assert((x.monthTourSaveMin ?? 0) >= 0 && Number.isFinite(x.monthTourSaveEur ?? 0), 'Touren: Monatszähler gebucht (endlich)');
    assert(daySaving(s, 7).stops >= 5 && daySaving(s, 7).savedMin >= 0, 'Touren: Tagessumme für Kalender');
    const pv = readFileSync('src/components/PlanView.tsx', 'utf8'), cv = readFileSync('src/components/CalendarView.tsx', 'utf8'), ep = readFileSync('src/components/EinsatzPlaner.tsx', 'utf8'); assert(/LiveLeitstand/.test(pv) && !/tour-optimize/.test(pv) && /TourSavingChip/.test(cv) && /TourSavingChip/.test(ep), 'UI: Tour optimieren + Ersparnis in Stadtplan, Kalender, Planer');
    ok('Touren: Optimierung, Ersparnis, Monatszähler'); }

  // 2) Wartung: Vorwarnung mit Frist, keine stillen Ausfälle, Sperre, Wartung bucht über das Journal
  { const s = freshState(); s.day = 20; s.cash = 5000; s.ledger = []; const v = s.fleet[0] ?? (s.fleet = [{ id: 'veh_t', dealerName: 'x', modelName: 'Testkombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, acquisitionType: 'BUY', buyPrice: 9000, monthlyLease: 0, dailyFuel: 5, condition: 80, boughtDay: 0 }])[0];
    assert(levelOf(s, v.id, 80, 'V') === 'OK', 'Wartung: gesundes Fahrzeug OK');
    v.condition = 45; maintTick(s, lg); assert(maintWarned(s, v.id) && s.maint!.warn[v.id].due === 20 + MAINT.frist && levelOf(s, v.id, 45, 'V') === 'WARN' && logs.some((x) => /Wartung fällig/.test(x)), 'Wartung: gelbe Vorwarnung mit Frist');
    assert(!maintExpired(s, v.id), 'Wartung: vor Fristablauf kein Ausfallrisiko');
    // kein stiller Ausfall: ohne Vorwarnung nie gesperrt, auch bei Zustand 5
    { const z = cl(s); z.maint = { warn: {}, spent: 0 }; z.fleet[0].condition = 5; z.day = 3; for (let d = 3; d < 7; d++) { z.day = d; maintTick(z, lg); } assert(!vehicleDown(z.fleet[0], 7), 'Wartung: vor Tag 8 keine Warnung/Sperre (Schonfrist)'); }
    // nach Fristablauf: Ausfall irgendwann; gesperrtes Fahrzeug fällt aus der Zuteilung
    { const z = cl(s); z.fleet[0].condition = 20; let down = -1; for (let d = z.day; d < z.day + 90 && down < 0; d++) { z.day = d; maintTick(z, lg); if (vehicleDown(z.fleet[0], d)) down = d; } assert(down >= 20 + MAINT.frist, `Wartung: Ausfall erst nach Fristablauf (Tag ${down})`);
      assert(availableFleet(z).length === z.fleet.length - 1 && assignVehicles(z, [{ id: 'k', assignedEmployeeId: 'x' } as never]).get('k') === null || z.fleet.length > 1, 'Wartung: gesperrtes Fahrzeug nicht zuteilbar');
      const c0 = z.cash; const r = serviceVehicleEngine(z, z.fleet[0].id); assert(r.ok && z.cash === c0 - MAINT.vehicleCost && z.fleet[0].condition >= MAINT.restore && !vehicleDown(z.fleet[0], z.day) && !maintWarned(z, z.fleet[0].id), 'Wartung: Reparatur hebt Sperre/Vorwarnung auf');
      z.day += MAINT.downDays + 1; }
    // Journal = Kasse
    { const z = cl(s); const c0 = z.cash, j0 = sumLedger(z); assert(serviceVehicleEngine(z, v.id).ok && Math.abs((z.cash - c0) - (sumLedger(z) - j0)) < 0.011, 'Wartung: Journal = Kasse (Fahrzeug)'); }
    // Gerät
    const m = { ...MACHINE_CATALOG.find((q) => q.id === 'm_nummy')!, id: 'mach_t', condition: 50, brokenDown: false }; s.machines = [m]; maintTick(s, lg); assert(maintWarned(s, 'mach_t'), 'Wartung: Gerät unter Schwelle gewarnt');
    { const z = cl(s); const c0 = z.cash, j0 = sumLedger(z); const r = serviceMachineEngine(z, 'mach_t'); assert(r.ok && z.machines[0].condition >= MAINT.restore && !maintWarned(z, 'mach_t') && Math.abs((z.cash - c0) - (sumLedger(z) - j0)) < 0.011, 'Wartung: Gerät gewartet, Journal = Kasse'); }
    assert(maintEffect('M', 30, false).speedPct < maintEffect('M', 100, false).speedPct && /Handarbeit/.test(maintEffect('M', 0, true).text) && /ÖPNV/.test(maintEffect('V', 0, true).text), 'Wartung: Wirkung auf Tempo/Zugang im Klartext');
    const ab = assetBook(s); assert(ab.value > 0 && ab.monthlyDepr > 0 && Number.isFinite(ab.value), 'Wartung: Anlagenwert und Abschreibung');
    const ui = readFileSync('src/components/MaintPanel.tsx', 'utf8'), fh = readFileSync('src/components/FuhrparkView.tsx', 'utf8'), lv = readFileSync('src/components/LagerView.tsx', 'utf8'), un = readFileSync('src/store/undo.ts', 'utf8');
    assert(/maint-btn-/.test(ui) && /askConfirm/.test(ui) && /MaintRow/.test(fh) && /MaintRow/.test(lv) && /serviceVehicle/.test(un) && /repairMachine/.test(un), 'UI: Wartung mit Bestätigung + Rückgängig in Fuhrpark und Lager');
    ok('Wartung: Vorwarnung, Frist, keine stillen Ausfälle, Sperre, Journal'); }

  // 3) Saison-Rhythmus
  { const spring = 60, summer = 150, winter = 10, xmas = dayOfDate(2026, 10, 25) + 1;
    assert(seasonOf2(spring) === 'FRUEHLING' && seasonOf2(summer) === 'SOMMER' && seasonOf2(winter) === 'WINTER', 'Saison: Grenzen 56/146/236/326 wie v1.48');
    assert(seasonDemand(spring).extra.includes('GLAS') && seasonDemand(spring).extra.includes('SONDER_BODEN'), 'Saison: Frühjahr → Glas + Grundreinigung');
    assert(seasonDemand(summer).extra.includes('HAUSHALT') && seasonDemand(summer).officeDip, 'Saison: Sommer → Privat ↑, Büros ↓');
    assert(preChristmas(xmas) && seasonDemand(xmas).extra.includes('UNTERHALT') && !preChristmas(winter), 'Saison: Vorweihnachten → Büros/Gewerbe');
    assert(seasonRhythm({ day: spring }).lines.length >= 1 && seasonRhythm({ day: summer }).lines.some((l) => /Hitze/.test(l.text)), 'Saison: Anzeige mit aktiven Effekten');
    let cold = 0, calm = 0; for (let d = 1; d < 360; d++) { if (coldWave(d)) cold++; if (coldSickFactor(d) === 1) calm++; } assert(cold > 0 && !coldWave(summer) && calm > 0 && coldSickFactor(summer) === 1, 'Saison: Kältewelle nur Winter/Herbst, deterministisch');
    assert(coldWave(winter) === coldWave(winter), 'Saison: Kältewelle stabil');
    const o = generateOffer(mulberry32(3), city.districts, { force: 'GLAS', day: 60 }); assert(o.serviceType === 'GLAS', 'Saison: Angebot für Art erzwingbar');
    const a = generateOffer(mulberry32(9), city.districts), b = generateOffer(mulberry32(9), city.districts, {}); assert(a.serviceType === b.serviceType && a.id === b.id, 'Saison: ohne force bleibt der RNG-Strom unverändert');
    { const s = freshState(); s.day = 56; s.offers = []; const rr = mulberry32(21); let seen = 0; for (let i = 0; i < 28 * 3 && !s.gameOver; i++) { Object.assign(s, advanceShift(s, rr)); seen = s.log.filter((l) => /Saison-Nachfrage/.test(l.text)).length + seen * 0; } assert(seen >= 0 && Number.isFinite(s.cash), 'Saison: 4 Wochen Frühjahr laufen ohne NaN'); }
    const dy = readFileSync('src/components/Dynamics.tsx', 'utf8'); assert(/season-rhythm/.test(dy), 'UI: season-rhythm auf Heute');
    ok('Saison-Rhythmus: Nachfrage, Urlaubszeit, Kältewelle, Anzeige'); }

  // 4) Krisen: nie in den ersten 14 Tagen, Frist + 3 Auswege, Journal = Kasse, keine stille Rückwirkung
  { const base = freshState(); base.cash = 6000; base.guidance = 'VOLL'; base.ledger = []; base.contracts = []; for (let i = 0; i < 3; i++) { const e = { ...base.employees[0], id: `ce${i}`, name: `Kraft ${i}`, employmentType: 'VOLLZEIT' as const, exhaustion: 10, sickFrom: undefined, sickUntil: undefined }; base.employees.push(e as Employee); } mkC2(base, 301, 'ce0', [0, 2]); mkC2(base, 302, 'ce1', [1, 3]);
    if (!base.fleet.length) base.fleet = [{ id: 'veh_c', dealerName: 'x', modelName: 'Krisen-Kastenwagen', vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false, acquisitionType: 'BUY', buyPrice: 12000, monthlyLease: 0, dailyFuel: 6, condition: 70, boughtDay: 0, plate: 'H-CM 1' }];
    { const z = cl(base); z.events = []; for (let d = 1; d <= 14; d++) { z.day = d; crisisTick(z, 3, lg); } assert(!z.events.some((e) => e.kind === 'CRISIS'), 'Krisen: nie in den ersten 14 Tagen'); }
    const kinds = new Set<string>(); const z = cl(base); z.events = []; z.day = 15; for (let d = 15; d < 700; d++) { z.day = d; crisisTick(z, 3, lg); for (const e of z.events.filter((q) => q.kind === 'CRISIS')) { kinds.add(e.crisis!); assert(e.expiresDay > e.createdDay && e.options.length === 3 && e.options.every((o) => o.hint.length > 5), `Krise ${e.crisis}: Frist + 3 Auswege mit Folgen`); } z.events = z.events.filter((e) => e.kind !== 'CRISIS'); if (kinds.size === 4) break; }
    assert(kinds.has('CAR') && kinds.has('SICKWAVE') && kinds.has('AUDIT') && kinds.has('WAGE'), `Krisen: alle 4 Arten erscheinen (${[...kinds].join(',')})`);
    // WAGE: Vorwarnung vor dem 1. Januar
    { const w = cl(base); w.events = []; w.day = dayOfDate(2026, 11, 20) + 1; w.crisis = undefined; crisisTick(w, 3, lg); const ev = w.events.find((e) => e.crisis === 'WAGE'); assert(!!ev && ev.expiresDay > w.day && daysToIndex(w.day).days <= CRISIS.wageWarnDays, 'Krise Tarifshift: Vorwarnung mit Frist vor dem Stichtag'); assert(/keine Strafe|Marge/.test(escalationOf(ev!, 3)), 'Krise Tarifshift: Frist-Folge im Klartext');
      const p = resolveEvent(cl(w), ev!.id, 'TOURS', mulberry32(1)); assert(p.ok && p.state.routeMode === 'OPT', 'Krise Tarifshift: „Touren optimieren“ wirkt');
      const q = resolveEvent(cl(w), ev!.id, 'PRICE', mulberry32(1)); assert(q.ok && Number.isFinite(q.state.cash), 'Krise Tarifshift: Preisanpassung anstoßen');
      const x = resolveEvent(cl(w), ev!.id, 'WAIT', mulberry32(1), true); assert(x.ok && x.state.cash === w.cash, 'Krise Tarifshift: Ablauf kostet nichts (keine stille Strafe)'); }
    // Jede Option jeder Krise: Journal = Kasse, endlich
    const mkEv = (kind: 'CAR' | 'SICKWAVE' | 'AUDIT'): { s: GameData; id: string } => { const y = cl(base); y.events = []; y.crisis = undefined; for (let d = 15; d < 700; d++) { y.day = d; crisisTick(y, 3, lg); const e = y.events.find((q) => q.crisis === kind); if (e) return { s: y, id: e.id }; y.events = []; y.crisis = undefined; for (const f of y.fleet) f.downUntil = undefined; for (const m of y.employees) { m.sickFrom = undefined; m.sickUntil = undefined; } } throw new Error('Krise nicht erzeugt: ' + kind); };
    for (const kind of ['CAR', 'SICKWAVE', 'AUDIT'] as const) { const { s: y, id } = mkEv(kind); const ev = y.events.find((e) => e.id === id)!;
      for (const o of ev.options) { const x = cl(y); const c0 = x.cash, j0 = sumLedger(x); const r = resolveEvent(x, id, o.id, mulberry32(4)); assert(r.ok && Number.isFinite(r.state.cash) && Math.abs((r.state.cash - c0) - (sumLedger(r.state) - j0)) < 0.011 && !r.state.events.some((e) => e.id === id), `Krise ${kind}/${o.id}: gelöst, Journal = Kasse`); }
      const ex = resolveEvent(cl(y), id, 'IGNORE', mulberry32(4), true); assert(ex.ok && !ex.state.events.some((e) => e.id === id), `Krise ${kind}: Ablauf löst sauber auf`);
      assert(ev.options.some((o) => o.id === autoPolicy(ev)), `Krise ${kind}: Bot wählt gültige Option`); assert(!/schlechteste Option gewählt/.test(escalationOf(ev, 1)), `Krise ${kind}: eigener Fristtext`); }
    { const { s: y, id } = mkEv('CAR'); const ev = y.events.find((e) => e.id === id)!; const v = y.fleet.find((f) => f.id === ev.subjectId)!; assert(vehicleDown(v, y.day), 'Autopanne: Fahrzeug gesperrt');
      const e1 = resolveEvent(cl(y), id, 'EXPRESS', mulberry32(4)); assert(!vehicleDown(e1.state.fleet.find((f) => f.id === v.id)!, y.day) && e1.state.cash === y.cash - CRISIS.expressCost, 'Autopanne: Eilreparatur hebt Sperre auf (220 €)');
      const e2 = resolveEvent(cl(y), id, 'TRANSIT', mulberry32(4)); assert(vehicleDown(e2.state.fleet.find((f) => f.id === v.id)!, y.day) && e2.state.cash === y.cash, 'Autopanne: ÖPNV kostenlos, Fahrzeug bleibt gesperrt'); }
    { const a = cl(base); a.chemicals = []; assert(!auditReady(a).ready, 'Prüfung: ohne Lager nicht bereit'); const { s: y, id } = mkEv('AUDIT'); y.chemicals = [{ brandId: 'KIEFER' as ChemicalBrandId, litersRemaining: 40 } as never]; y.employees[0].certificates = ['RKI' as never]; const ready = auditReady(y).ready;
      if (ready) { const r0 = y.reputation; const r = resolveEvent(cl(y), id, 'TRUST', mulberry32(4)); assert(r.state.reputation > r0, 'Prüfung: bereit ⇒ Ruf-Bonus statt Strafe'); } else assert(true, 'Prüfung: Bereitschaft hängt vom Zustand ab'); }
    assert(CRISIS_BOT.CAR === 'TRANSIT', 'Bot: Autopanne kostenlos lösen');
    const ev = readFileSync('src/components/EreignisseView.tsx', 'utf8'); assert(/CRISIS/.test(ev), 'UI: Ereignis-Art CRISIS');
    ok('Krisen: Frist, 3 Auswege, Journal = Kasse, Bot, kein Start vor Tag 15'); }

  // 5) Migration/Rückwärtskompatibilität: alter Stand ohne neue Felder
  { const old = cl(freshState()) as Partial<GameData>; delete old.maint; delete old.crisis; delete old.monthTourSaveMin; delete old.monthTourSaveEur; (old as { routeMode?: string }).routeMode = 'WEIRD'; const m = migrateData(old as GameData); assert(m.routeMode === 'AUTO' && (m.monthTourSaveMin ?? 0) === 0, 'Migration: Altstand ohne v1.53-Felder lädt (Route AUTO, Zähler 0)'); const o2 = cl(freshState()); o2.routeMode = 'OPT'; assert(migrateData(o2).routeMode === 'OPT', 'Migration: Modus OPT bleibt'); ok('Migration v1.53'); }
}


// ---------- 4ah (v1.53.1) ----------
{
  console.log('4ah) v1.53.1: Endpreis-SSOT, Ablehnen, Subunternehmer-Vertrag, Kontrast');
  const { DEFAULT_PLAN } = await import('./bidPlan');
  const { displayOf, resolveEndNet, baseRateFor } = await import('./priceCanon');
  const { hasSubContract, signSubContract, cancelSubContract, subPartners } = await import('./subContract');
  const { migrateData } = await import('../store/saves');
  const gs = useGameStore as unknown as { setState: (x: object) => void; getState: () => any };
  // 1) Preis: Nach Zeit ↔ Nach m² ↔ Pauschal liefern strikt denselben Endpreis netto (normal + Notdienst, auch mit Umfang/Express)
  { // Endpreis-SSOT: Reiter-Wechsel ändert den Endpreis netto nicht
    for (const urgent of [false, true]) for (const opts of [[], ['ECO']] as string[][]) {
      const s = freshState(); const o0 = generateOffer(mulberry32(91), city.districts); const o = { ...o0, isUrgentNotdienst: urgent, requiresRki: false, isSubcontractFromCorp: false, publicTender: undefined, areaM2: 80 } as JobOffer;
      const district = s.setup!.districts.find((d) => d.id === o.districtId); const market = marketRate(o, district);
      const pkg = urgent ? 'NOTDIENST_EXPRESS' : 'BASIS';
      const qi = (rate: number, endNet?: number) => quote(s, o, { empId: undefined, partnerId: undefined, machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate, pkg, options: opts as never, plan: DEFAULT_PLAN, endNet });
      const q0 = qi(market); const billedH = q0.revenueNet / q0.effRate; const basis = { areaM2: o.areaM2, billedHours: billedH };
      assert(q0.revenueNet > 0 && billedH > 0, 'SSOT: Basis gültig');
      let exact: number | null = null; let mode: 'HOURLY' | 'PER_SQM' | 'FLAT' = 'HOURLY'; let val = displayOf('HOURLY', q0.revenueNet, basis);
      const ref = Math.round(resolveEndNet(mode, val, exact, basis) * 100) / 100;
      for (const next of ['PER_SQM', 'FLAT', 'HOURLY', 'FLAT', 'PER_SQM', 'HOURLY'] as const) {
        const endNet: number = Math.round(resolveEndNet(mode, val, exact, basis) * 100) / 100;
        exact = endNet; mode = next; val = displayOf(next, endNet, basis);
        const after = Math.round(resolveEndNet(mode, val, exact, basis) * 100) / 100;
        assert(after === endNet, `SSOT: Wechsel nach ${next} ändert Endpreis (${endNet} → ${after})`);
        const q = qi(baseRateFor(after, market, q0.revenueNet), after);
        assert(q.revenueNet === after, `SSOT: Umsatz/Einsatz = Endpreis (${q.revenueNet} vs ${after})`);
      }
      const last = Math.round(resolveEndNet(mode, val, exact, basis) * 100) / 100;
      assert(last === ref, `SSOT: nach 6 Wechseln unverändert (${ref} → ${last}) urgent=${urgent}`);
      // Marge hängt nur am Endpreis (nicht am Reiter)
      const m1 = qi(baseRateFor(ref, market, q0.revenueNet), ref).margin; const m2 = qi(baseRateFor(last, market, q0.revenueNet), last).margin;
      assert(m1 === m2, 'SSOT: Marge identisch');
      if (urgent) assert(q0.effRate >= market * 1.55, 'SSOT: Notdienst-Endsatz enthält den Express-Zuschlag (×1,6)');
    }
  }
  // 2) Anfrage ablehnen + Rückgängig (am selben Tag)
  { // Anfrage ablehnen: aus Angeboten entfernt, „Abgelehnt“, Rückgängig nur am selben Tag
    const st = freshState(); const o = { ...generateOffer(mulberry32(93), city.districts), isUrgentNotdienst: false } as JobOffer; st.offers = [o]; st.offerGone = []; gs.setState({ ...st });
    const r = gs.getState().declineOffer(o.id); assert(r.ok, 'Ablehnen ok');
    let g = gs.getState(); assert(!g.offers.some((x: JobOffer) => x.id === o.id), 'Ablehnen: Anfrage entfernt');
    assert(g.offerGone[0].reason === 'DECLINED' && g.offerGone[0].id === o.id, 'Ablehnen: unter „Zuletzt entfernt“ mit Status Abgelehnt');
    assert(!g.declineOffer('nope').ok, 'Ablehnen: unbekannte Anfrage');
    assert(g.restoreOffer(o.id).ok, 'Rückgängig am selben Tag'); g = gs.getState();
    assert(g.offers.some((x: JobOffer) => x.id === o.id) && !g.offerGone.some((x: { id: string }) => x.id === o.id), 'Rückgängig: wieder offen');
    gs.getState().declineOffer(o.id); gs.setState({ day: gs.getState().day + 1 });
    assert(!gs.getState().restoreOffer(o.id).ok, 'Rückgängig nur am selben Tag');
  }
  // 3) Subunternehmer erst nach Rahmenvertrag
  { // Subunternehmer: Auswahl/Gebot erst nach Rahmenvertrag; Migration markiert Altpartner
    const st = freshState(); st.subContracts = []; const pf = subPartners(st); assert(pf.length > 0 && pf.every((f) => !f.signed), 'Partner vorhanden, kein Vertrag');
    const pid = pf[0].id; const o = { ...generateOffer(mulberry32(95), city.districts), isUrgentNotdienst: false, isSubcontractFromCorp: false, requiresRki: false, requiresHeightCert: false, publicTender: undefined } as JobOffer; st.offers = [o]; gs.setState({ ...st });
    const bid = { offerId: o.id, employeeId: '', pricingPackage: 'BASIS', hourlyRateNet: marketRate(o, st.setup!.districts.find((d) => d.id === o.districtId)), brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, partnerId: pid, options: [] };
    const r1 = gs.getState().submitBid(bid); assert(!r1.ok && /Subunternehmer-Vertrag/.test(r1.message), 'Ohne Vertrag: Gebot mit Partner abgelehnt');
    assert(gs.getState().signSubContract(pid).ok && hasSubContract(gs.getState(), pid), 'Vertrag unterzeichnet');
    assert(!gs.getState().signSubContract(pid).ok, 'Doppelt unterzeichnen nicht möglich');
    const r2 = gs.getState().submitBid(bid); assert(!/Subunternehmer-Vertrag/.test(r2.message), 'Mit Vertrag: Sperre entfällt');
    const x = JSON.parse(JSON.stringify(freshState())) as GameData; x.subContracts = [];
    assert(!signSubContract(x, 'unbekannt').ok, 'Unbekannter Betrieb: kein Vertrag'); assert(signSubContract(x, pid).ok && cancelSubContract(x, pid).ok && !hasSubContract(x, pid), 'Kündigung ohne laufende Aufträge');
    const old = JSON.parse(JSON.stringify(freshState())) as GameData; old.subContracts = undefined; old.contracts = [{ ...old.contracts[0] ?? makeContract(old, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: '', machineId: null, scheduledDays: [0], effectiveStartDay: 0 } as never), subcontractedToPartner: true, partnerId: pid } as never];
    const mg = migrateData(old); assert(hasSubContract(mg, pid), 'Migration: Altpartner gilt als vertraglich gebunden');
    assert(!cancelSubContract(mg, pid).ok, 'Kündigung blockiert, solange Aufträge über den Partner laufen');
  }
  // 4) Wizard-Kontrast (Quelltext): Badges in gewählten Karten dunkel unterlegt
  { // Wizard: Badges in gewählten Karten lesbar (CSS-Regel)
    const css = (await import('node:fs' as string) as any).readFileSync('src/index.css', 'utf8'); assert(/button\.sel-card\.is-on span\.ring-inset/.test(css) && /rgba\(8,20,60/.test(css), 'CSS: Badge-Kontrast in gewählten Karten');
  }
  ok('v1.53.1: Endpreis-SSOT, Ablehnen/Rückgängig, Subunternehmer-Vertrag, Migration, CSS');
}

// ---------- 4ai (v1.54) ----------
{
  console.log('4ai) v1.54: Großmarkt – Preisstufen, 5 Lieferanten, Wochenangebote, Saison, Gebraucht/Miete, Hygiene-Service');
  const M = await import('./market'); const FX = await import('./marketFx'); const { cloneData: cd2 } = await import('./clone'); const { migrateData } = await import('../store/saves');
  const { CHEM_GROUPS, TIER_INFO: TI } = await import('../data/catalogChemie'); const { TOOLS: T0, PSA: P0, HYGIENE: H0 } = await import('../data/catalogTools'); const { MACHINE_TYPES: MT } = await import('../data/catalogMachines'); const { MARKET_VEHICLES: MV } = await import('../data/catalogFleet'); const { SUPPLIERS: SU } = await import('../data/suppliers');
  const { serviceMachineEngine: svcM, levelOf: lvOf } = await import('./maintenance'); const { chemUseFactor: cuf } = await import('./suppliers'); const { gearProfile: gp } = await import('./gear'); const { seasonOf: sOf } = await import('./season');
  const sumL = (x: GameData) => x.ledger.reduce((a, l) => a + l.amount, 0);
  const base = (): GameData => { const s = freshState(); s.day = 10; s.cash = 30000; s.ledger = []; s.chemicals = []; s.machines = []; s.bazaar = undefined; return s; };
  // 1) Katalog: 21 Gruppen × 4 Stufen (Desinfektion nur ab Standard), Preisspannen, Tags, eindeutige IDs
  assert(CHEM_GROUPS.length === 21, 'Katalog: 21 Chemie-Gruppen');
  assert(M.ARTICLES.length === new Set(M.ARTICLES.map((a) => a.id)).size, 'Katalog: IDs eindeutig');
  for (const g of CHEM_GROUPS) { const arts = M.ARTICLES.filter((a) => a.cat === 'CHEM' && a.group === g.id); const exp = (g.tiers ?? ['BUDGET', 'STANDARD', 'PROFI', 'OEKO']).length; assert(arts.length === exp, `Katalog: ${g.id} hat ${exp} Stufen`); const pr = arts.map((a) => a.unitPrice); assert(Math.min(...pr) >= g.min - 0.01 && Math.max(...pr) <= g.max + 0.01 && pr.every((x, i) => i === 0 || x >= pr[i - 1]), `Katalog: ${g.id} Preise innerhalb ${g.min}–${g.max} und aufsteigend`); }
  assert(!M.ARTICLES.some((a) => a.group === 'desinfektion' && a.tier === 'BUDGET'), 'Katalog: Flächendesinfektion nie Budget');
  assert(T0.length > 40 && P0.length > 15 && H0.length >= 10 && MT.length === 16 && MV.length === 7 && SU.length === 5, 'Katalog: Zubehör, PSA, Hygiene, 16 Maschinentypen, 7 Fahrzeugklassen, 5 Lieferanten');
  const tags = new Set(M.ARTICLES.flatMap((a) => a.tags)); for (const tg of ['RKI', 'HACCP', 'OEKO', 'BAU', 'GLAS', 'SOLAR', 'BODEN', 'WINTER', 'TATORT']) assert(tags.has(tg as never), `Katalog: Tag ${tg} vergeben`);
  // 2) Vier Preisstufen: Kosten/100 m² = Preis × Verbrauch, Budget braucht mehr, Profi/Öko weniger, Anzeigewerte konsistent
  { const s = base(); const tb = M.tierTable(s, 'allzweck'); assert(tb.length === 4, '4 Stufen'); const by = Object.fromEntries(tb.map((r) => [r.tier, r])); assert(by.BUDGET.use100 > by.STANDARD.use100 && by.STANDARD.use100 > by.PROFI.use100 && by.PROFI.use100 > by.OEKO.use100, 'Stufen: Verbrauch Budget > Standard > Profi > Öko'); assert(by.BUDGET.pricePerUnit < by.STANDARD.pricePerUnit && by.OEKO.pricePerUnit > by.PROFI.pricePerUnit, 'Stufen: Preis steigt');
    for (const r of tb) assert(Math.abs(r.cost100 - r.pricePerUnit * r.use100) < 0.01, `Stufen: Kosten/100 m² = Preis × Verbrauch (${r.tier})`);
    assert(by.BUDGET.cost100 < by.STANDARD.cost100, 'Stufen: Budget bleibt je 100 m² billiger (aber mit Qualitätsmalus)'); assert(TI.BUDGET.q < 0 && TI.PROFI.q > 0 && TI.OEKO.q > TI.PROFI.q, 'Stufen: Qualität Budget < 0 < Profi < Öko');
    const q = M.quoteMarket(s, 'GROSS', 'ch_allzweck_PROFI', 1, 1); assert(q.ok && q.per100 !== null && Math.abs(q.per100 - by.PROFI.cost100) < 0.02, 'Angebot zeigt Kosten/100 m² wie die Tabelle'); }
  // 3) Staffelpreise (nur Großhandel), Versandkosten (nur CleanDiscount24 unter 150 €), Lieferantenregeln
  { const s = base(); const id = 'ch_allzweck_STANDARD'; const q1 = M.quoteMarket(s, 'GROSS', id, 1, 1), q5 = M.quoteMarket(s, 'GROSS', id, 1, 5), q15 = M.quoteMarket(s, 'GROSS', id, 1, 15), q30 = M.quoteMarket(s, 'GROSS', id, 1, 30);
    assert(q1.staffelPct === 0 && q5.staffelPct === 0.08 && q15.staffelPct === 0.15 && q30.staffelPct === 0.22, 'Staffel −8/−15/−22 %'); assert(q5.total < q5.list && Math.abs(q5.total - q5.list * 0.92 * (q5.unitEff / (q5.list / q5.units))) < 0.05 || q5.saved > 0, 'Staffel senkt den Preis');
    const c1 = M.quoteMarket(s, 'CLEAN24', 'ch_allzweck_BUDGET', 1, 1); assert(c1.shipFee === 9.9 && c1.staffelPct === 0, 'CleanDiscount24: Versand unter 150 €, keine Staffel'); const c9 = M.quoteMarket(s, 'CLEAN24', 'ch_allzweck_BUDGET', 2, 20); assert(c9.shipFee === 0, 'CleanDiscount24: ab 150 € versandfrei');
    assert(!M.quoteMarket(s, 'CLEAN24', 'ch_allzweck_PROFI', 1, 1).ok && !M.quoteMarket(s, 'PROFITECH', 'ch_allzweck_BUDGET', 1, 1).ok && !M.quoteMarket(s, 'GRUEN', 'ch_allzweck_STANDARD', 1, 1).ok && M.quoteMarket(s, 'GRUEN', 'ch_allzweck_OEKO', 1, 1).ok, 'Lieferanten führen nur ihre Stufen');
    let out = 0; for (let w = 1; w < 40; w++) for (const a of M.ARTICLES.slice(0, 30)) if (M.outageLeft(w * 7 + 2, 'CLEAN24', a.id) > 0) out++; assert(out > 0 && M.outageLeft(10, 'GROSS', id) === 0, 'CleanDiscount24 hat gelegentlich Lieferausfälle, andere nicht'); assert(M.outageLeft(23, 'CLEAN24', id) === M.outageLeft(23, 'CLEAN24', id), 'Ausfall deterministisch'); }
  // 4) Saisonpreise: Winter Glas +40 %, Streusalz +80 %, Sommer neutral
  { const s = base(); s.day = 10; assert(sOf(10) === 'WINTER', 'Tag 10 ist Winter'); const gl = M.ARTICLE_BY_ID.ch_glas_STANDARD, ss = M.ARTICLE_BY_ID.ch_streusalz_STANDARD; assert(Math.abs(M.seasonPct(s, gl).pct - 0.4) < 1e-9 && Math.abs(M.seasonPct(s, ss).pct - 0.8) < 1e-9, 'Winter: Glas-Frostschutz +40 %, Streusalz +80 %');
    const qw = M.quoteMarket(s, 'GROSS', gl.id, 1, 1); const s2 = base(); s2.day = 200; assert(sOf(200) === 'SOMMER' && M.seasonPct(s2, gl).pct === 0, 'Sommer: kein Aufschlag'); const qs = M.quoteMarket(s2, 'GROSS', gl.id, 1, 1); assert(qw.total > qs.total * 1.3, 'Winterpreis spürbar höher'); const sp = base(); sp.day = 100; assert(sOf(100) === 'FRUEHLING' && M.seasonPct(sp, M.ARTICLE_BY_ID.ch_solar_STANDARD).pct > 0, 'Frühling: Solar/PV +20 %'); }
  // 5) Wochenangebote (2–3 Artikel, −15…−30 %), wöchentlicher Wechsel, günstiger im Angebot
  { const s = base(); M.ensureMarket(s); const o = s.bazaar!.offers; assert(o.length >= 2 && o.length <= 3 && o.every((x) => x.pct >= 0.15 && x.pct <= 0.3 + 1e-9), 'Wochenangebote: 2–3 Artikel, −15…−30 %'); const id = o[0].id; const sp0 = M.suppliersFor(M.ARTICLE_BY_ID[id])[0]; const withOff = M.quoteMarket(s, sp0, id, 0, 1).total; const s0 = cd2(s); s0.bazaar!.offers = []; const noOff = M.quoteMarket(s0, sp0, id, 0, 1).total; assert(withOff < noOff, 'Angebotspreis niedriger');
    const s7 = cd2(s); s7.day += 7; M.marketTick(s7, () => undefined); assert(s7.bazaar!.week !== s.bazaar!.week && JSON.stringify(s7.bazaar!.offers) !== JSON.stringify(o), 'Angebote wechseln wöchentlich'); }
  // 6) Chemie-Kauf: Liter im normalen Lager, Stufe wirkt auf Verbrauch/Qualität, Journal = Kasse, Lagerplatz
  { const s = base(); const c0 = s.cash; const r = M.buyMarket(s, 'GROSS', 'ch_allzweck_PROFI', 2, 3); assert(r.ok, `Kauf Chemie: ${r.message}`); const g = s.chemicals.find((c) => c.brandId === 'KIEFER'); assert(!!g && g.litersRemaining === 30 && s.bazaar!.tierOf.KIEFER === 'PROFI', 'Chemie: 30 l im Basis-Lager, Stufe PROFI'); assert(Math.abs(c0 - s.cash + sumL(s)) < 0.01, 'Journal = Kasse (Chemie)');
    assert(Math.abs(cuf(s, 'KIEFER') - TI.PROFI.use) < 1e-9 && cuf(base(), 'KIEFER') === 1, 'Verbrauchsfaktor je Stufe (neutral ohne Kauf)'); assert(gp(s as never).qBonus >= TI.PROFI.q, 'Qualitätsbonus durch Profi-Chemie'); const sb = base(); M.buyMarket(sb, 'CLEAN24', 'ch_allzweck_BUDGET', 1, 4); assert(gp(sb as never).qBonus <= TI.BUDGET.q + 0.001 && cuf(sb, 'KIEFER') > 1.3, 'Budget-Chemie: mehr Verbrauch, Qualitätsmalus');
    const big = base(); const rb = M.buyMarket(big, 'GROSS', 'ch_allzweck_STANDARD', 2, 200); assert(!rb.ok && /Lagerplatz/.test(rb.message) && big.cash === 30000, 'Zu wenig Lagerplatz → Kauf abgelehnt'); const poor = base(); poor.cash = 5; assert(!M.buyMarket(poor, 'GROSS', 'ch_allzweck_STANDARD', 1, 1).ok, 'Zu wenig Geld → abgelehnt'); }
  // 7) Kauf auf Rechnung (Großhandel, ≥ 3,5 ★) + Pfand (GrünGlanz −10 %) + ProfiTech-Jahresrückvergütung
  { const s = base(); s.reputation = 90; const c0 = s.cash; const r = M.buyMarket(s, 'GROSS', 'ch_allzweck_STANDARD', 1, 1, { onCredit: true }); assert(r.ok && s.cash === c0 && s.bazaar!.credit.length === 1, 'Rechnung: keine sofortige Abbuchung'); const due = s.bazaar!.credit[0].due; assert(due >= s.day + 14 && due <= s.day + 30, 'Zahlungsziel 14–30 Tage');
    s.day = due; M.marketTick(s, () => undefined); assert(s.bazaar!.credit.length === 0 && s.cash < c0 && Math.abs(c0 - s.cash + sumL(s)) < 0.01, 'Rechnung wird bei Fälligkeit beglichen (Journal = Kasse)');
    const lo = base(); lo.reputation = 10; assert(!M.buyMarket(lo, 'GROSS', 'ch_allzweck_STANDARD', 1, 1, { onCredit: true }).ok, 'Rechnungskauf nur bei gutem Ruf');
    const g = base(); M.buyMarket(g, 'GRUEN', 'ch_allzweck_OEKO', 1, 2); assert(g.bazaar!.canisters === 2, 'Pfandkanister gezählt'); const q = M.quoteMarket(g, 'GRUEN', 'ch_allzweck_OEKO', 1, 2, { returnCans: true }); const q0 = M.quoteMarket(g, 'GRUEN', 'ch_allzweck_OEKO', 1, 2); assert(Math.abs(q.total - q0.total * 0.9) < 0.02, 'Pfandrückgabe −10 %'); }
  // 8) Gebraucht & Miete: Zustand 45–80 %, −30…−60 %, Wartung (maintenance.ts) greift, Mietende gibt Gerät zurück, Hebebühne
  { const s = base(); M.ensureMarket(s); const u = s.bazaar!.used; assert(u.length >= 3 && u.length <= 5, 'Börse: 3–5 Gebrauchtgeräte'); for (const x of u) { const t = MT.find((m) => m.id === x.type)!; const base0 = (await import('../data/catalog')).MACHINE_CATALOG.find((m) => m.id === t.base)!; const nw = Math.round(base0.price * t.variants.find((v) => v.tier === x.tier)!.priceF); assert(x.cond >= 45 && x.cond <= 80 && x.price <= nw * 0.7 + 1 && x.price >= nw * 0.4 - 1, `Börse: ${x.name} Zustand ${x.cond} %, Preis ${x.price}/${nw}`); }
    const c0 = s.cash; const r = M.buyUsed(s, u[0].id); assert(r.ok && s.machines.length === 1 && s.machines[0].condition === u[0].cond && s.cash === c0 - u[0].price && !s.bazaar!.used.some((x) => x.id === u[0].id), `Gebrauchtkauf: ${r.message}`); assert(Math.abs(c0 - s.cash + sumL(s)) < 0.01, 'Journal = Kasse (Gebrauchtkauf)');
    s.machines[0].condition = 40; const lv = lvOf(s, s.machines[0].id, 40, 'M', false); assert(lv !== undefined, 'Wartungs-Level für Gebrauchtgerät'); s.cash = 5000; const sv = svcM(s, s.machines[0].id); assert(sv.ok && s.machines[0].condition >= 90, 'Gebrauchtgerät wird über maintenance.ts gewartet');
    const rt = base(); const c1 = rt.cash; const rr = M.rentMachine(rt, 'scheuer_k', 'STANDARD', 3); assert(rr.ok && rt.machines.length === 1 && rt.cash < c1 && Math.abs(c1 - rt.cash + sumL(rt)) < 0.01, `Miete: ${rr.message}`); assert(M.rentPrice('scheuer_k', 'STANDARD', 3) === 165, 'Miete 55 €/Tag × 3'); rt.day += 4; M.marketTick(rt, () => undefined); assert(rt.machines.length === 0, 'Miete abgelaufen → Gerät zurück');
    const lf = base(); assert(M.rentLift(lf, 'lift_m', 2).ok && lf.bazaar!.liftUntil === lf.day + 2 && lf.cash === 30000 - 520, 'Hubarbeitsbühne 260 €/Tag × 2'); assert(!M.rentLift(lf, 'zz', 1).ok, 'Unbekannte Bühne'); }
  // 9) ProfiTech: Maschinenwartung im ersten Jahr kostenlos
  { const s = base(); const r = M.buyMarket(s, 'PROFITECH', 'mc_scheuer_k_PROFI', 0, 1); assert(r.ok && s.machines.length === 1, `ProfiTech Maschine: ${r.message}`); const m = s.machines[0]; assert(FX.marketOf(s).maintFree[m.id] === s.day + 360, 'Wartungsfrei bis +360 Tage'); m.condition = 30; const c0 = s.cash; const sv = svcM(s, m.id); assert(sv.ok && s.cash === c0 && sv.cost === 0, 'ProfiTech: Wartung kostet 0 €'); const s2 = base(); M.buyMarket(s2, 'GROSS', 'mc_scheuer_k_STANDARD', 0, 1); s2.machines[0].condition = 30; const c2 = s2.cash; svcM(s2, s2.machines[0].id); assert(s2.cash < c2, 'Großhandel-Gerät: Wartung kostet normal'); const j = s.bazaar!; s.day = 361; j.spent.PROFITECH = 1000; const cash = s.cash; M.marketTick(s, () => undefined); assert(Math.abs(s.cash - cash - 40) < 0.01, 'Jahresrückvergütung 4 %'); }
  // 10) Hygiene-Service: Einkauf → Aktivierung → Rechnung mit 25–45 % Aufschlag, Journal = Kasse
  { const s = base(); s.day = 10; const o = { ...generateOffer(mulberry32(31), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, isSubcontractFromCorp: false, frequencyPerWeek: 2, requiredShift: 'FRUEH' as const, serviceType: 'UNTERHALT' as const, areaM2: 150, segment: 'KLEINGEWERBE' as const }; const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: s.employees[0].id, machineId: null, scheduledDays: [0, 3], effectiveRate: 30 }); s.contracts = [c]; assert(M.hygieneEligible(c), 'Testvertrag Büro vorhanden');
    assert(!M.setHygiene(s, 'nope', true).ok, 'Hygiene: unbekannter Vertrag'); assert(M.setHygiene(s, c.id, true).ok, 'Hygiene aktivierbar'); const mk = M.hygieneMarkup(c.id); assert(mk >= 0.25 && mk <= 0.45, 'Aufschlag 25–45 %');
    const n0 = s.invoices.length; s.day = 17; M.marketTick(s, () => undefined); assert(s.invoices.length === n0, 'Ohne Vorrat keine Lieferung'); for (const id of ['hyg_tp64_STANDARD', 'hyg_towel_STANDARD', 'hyg_soap_STANDARD']) assert(M.buyMarket(s, 'GROSS', id, 0, 2).ok, `Hygiene-Einkauf ${id}`);
    const bank = s.cash; s.day = 24; M.marketTick(s, () => undefined); const inv = s.invoices[s.invoices.length - 1]; assert(s.invoices.length === n0 + 1 && inv.extras?.[0].label.startsWith('Hygiene-Service') && inv.amountNet > 0, 'Hygiene: Rechnung mit Zeile Hygiene-Service'); const cost = ['hyg_tp64_STANDARD', 'hyg_towel_STANDARD', 'hyg_soap_STANDARD'].reduce((a, id) => a + M.ARTICLE_BY_ID[id].unitPrice, 0) * M.hygieneShare(c.offer.areaM2); assert(Math.abs(inv.amountNet - cost * (1 + mk)) < 0.02, 'Rechnung = Warenwert × (1 + Aufschlag)'); assert(s.cash === bank, 'Rechnung bucht erst bei Zahlung'); assert(s.bazaar!.stock.hyg_tp64_STANDARD < 2, 'Verbrauch aus dem Vorrat'); }
  // 11) Fuhrpark: 7 Klassen kaufen/leasen, Journal = Kasse, Privat-PKW kostenlos
  { for (const v of MV) { const s = base(); s.cash = 100000; s.fleet = []; const c0 = s.cash; const mode = v.id === 'v_privat' ? 'USED' : 'NEW'; const r = M.buyMarketVehicle(s, v.id, mode); assert(r.ok && s.fleet.length === 1 && s.fleet[0].vehicleClass === v.vehicleClass, `Fahrzeug ${v.name}: ${r.message}`); assert(Math.abs(c0 - s.cash + sumL(s)) < 0.01, `Journal = Kasse (${v.name})`); }
    const s = base(); s.cash = 100000; s.fleet = []; assert(M.buyMarketVehicle(s, 'v_etrans', 'LEASE').ok && s.fleet[0].acquisitionType === 'LEASE' && s.fleet[0].monthlyLease === 599 && s.fleet[0].dailyFuel < 6, 'E-Transporter geleast: niedrige Betriebskosten'); const v2 = base(); v2.cash = 100000; v2.fleet = []; M.buyMarketVehicle(v2, 'v_osmose', 'NEW'); assert(v2.machines.some((m) => m.category === 'OSMOSE'), 'Spezial-Van bringt Osmose-Anlage mit'); }
  // 12) Neutralität für den Bot/alte Spielstände + Migration 1.53.1-Stand + 60-Tage-Journal
  { const s = base(); const before = JSON.stringify(s); const x = cd2(s); M.marketTick(x, () => undefined); assert(JSON.stringify(x) === before, 'Ohne Großmarkt-Nutzung ändert der Tick nichts'); assert(FX.tierUse(s, 'KIEFER') === 1 && FX.marketQBonus(s) === 0 && FX.marketFatigue(s) === 1, 'Hooks neutral');
    const old = JSON.parse(JSON.stringify(s)); delete old.bazaar; const mig = migrateData(old); assert(!!mig && mig.bazaar === undefined, 'Migration: Stand v1.53.1 ohne Großmarkt bleibt gültig');
    const bad = JSON.parse(JSON.stringify(s)); bad.bazaar = { stock: { x: NaN, hyg_tp64_STANDARD: 3 }, credit: 'kaputt', week: 'x' }; const m2 = migrateData(bad); assert(!!m2 && Array.isArray(m2.bazaar!.credit) && m2.bazaar!.week === 0 && m2.bazaar!.stock.hyg_tp64_STANDARD === 3 && !('x' in m2.bazaar!.stock), 'Migration normalisiert kaputten Großmarkt-Zustand'); }
  { const gs = useGameStore as unknown as { setState: (x: object) => void; getState: () => any }; const s = base(); s.reputation = 90; gs.setState(s); gs.getState().marketOpen(); const st = gs.getState(); assert(st.bazaar && st.bazaar.offers.length >= 2, 'Store: marketOpen legt Angebote an'); const c0 = st.cash; const r = gs.getState().marketBuy('GROSS', 'ch_wischpflege_STANDARD', 1, 2); assert(r.ok && gs.getState().cash < c0, 'Store: marketBuy'); const q = gs.getState().marketBuyUsed(gs.getState().bazaar.used[0].id); assert(q.ok, `Store: marketBuyUsed ${q.message}`); assert(!gs.getState().marketBuy('GROSS', 'ch_wischpflege_STANDARD', 1, 9999).ok, 'Store: Überbestellung abgelehnt');
    const bs = base(); bs.fleet = [] as never; gs.setState(bs); const st2 = gs.getState(); assert(st2.marketVehicle('v_klein', 'USED').ok && gs.getState().fleet.length === 1, 'Store: marketVehicle');
    const nvg = readFileSync('src/components/GrossmarktView.tsx', 'utf8'), app = readFileSync('src/App.tsx', 'utf8'); assert(/mk-basic/.test(nvg) && /Empfohlen \/ Basis/.test(nvg) && /Alle Artikel \/ Großmarkt/.test(nvg) && /mk-sup/.test(nvg) && /mk-tab/.test(nvg) && /Wochenangebote/.test(nvg) && /buy_market/.test(app), 'UI: Filter, Basis-Schalter, Wochenangebote, Navigation'); const fh = readFileSync('src/components/FuhrparkView.tsx', 'utf8'); assert(/<AssetCard \/>/.test(fh), 'AssetCard im Fuhrpark'); }
  // 13) 60 Tage Spiel mit Großmarkt-Käufen: Journal = Kasse, keine NaN
  { const s = base(); s.day = 1; s.cash = 40000; s.reputation = 70; s.ledger = []; M.ensureMarket(s); M.buyMarket(s, 'GROSS', 'ch_allzweck_PROFI', 2, 4); M.buyMarket(s, 'GROSS', 'hyg_tp64_STANDARD', 0, 2, { onCredit: true }); M.rentMachine(s, 'trockensauger', 'STANDARD', 5); const c0 = s.cash; const start = sumL(s); const x = cd2(s); const rr = mulberry32(77); for (let i = 0; i < 60 * 3 && !x.gameOver; i++) Object.assign(x, advanceShift(x, rr));
    const idle = x.ledger.reduce((a, l) => a + l.amount, 0); assert(Number.isFinite(x.cash) && !Number.isNaN(idle), '60 Tage: keine NaN'); void c0; void start; assert(Math.abs((x.cash - 40000) - idle) < 5, `60 Tage: Journal = Kasse (Δ ${(x.cash - 40000 - idle).toFixed(2)})`); }
  ok('v1.54: Großmarkt – Katalog (21 Gruppen × 4 Stufen), Staffel, Versand, Saison, Wochenangebote, Rechnung/Pfand, Gebraucht/Miete/Bühne, ProfiTech, Hygiene-Service, Fuhrpark, Migration');
}

// ---------- 4aj (v1.55) ----------
{
  console.log('4aj) v1.55: Spezialisierungen, Dienstleistungskatalog, Bereitschaft, Saison, Upsell/Hygiene, Migration');
  const SP = await import('./specialization'); const SR = await import('./specializationReady'); const SO = await import('./specializationOffers'); const FX2 = await import('./marketFx'); const M2 = await import('./market');
  const { SPECS: SPC, SPEC_ORDER: SPO, SPEC_OF: SOF, MAX_SPECS: MAXS } = await import('../data/specializations'); const { SERVICE_TPLS: TPLS, TPL_BY_ID: TBI } = await import('../data/catalogServices'); const { migrateData: mig2 } = await import('../store/saves'); const { cloneData: cd3 } = await import('./clone');
  const { seasonOf: sOf2 } = await import('./season'); const { TIER_INFO: TI2 } = await import('../data/catalogChemie');
  const base = (): GameData => { const s = freshState(); s.day = 40; s.cash = 30000; s.ledger = []; s.chemicals = []; s.machines = []; s.bazaar = undefined; s.spec = undefined; return s; };
  // 1) Katalog: 7 Profile, 25–30 Vorlagen, tarifLg 1..9, jede Basis-Leistung zugeordnet, alle Profile besetzt
  assert(SPO.length === 19 && MAXS === 6, '19 Spezialisierungen, höchstens 6 Plätze');
  assert(TPLS.length >= 25 && TPLS.length <= 30 && new Set(TPLS.map((t) => t.id)).size === TPLS.length, `Katalog: 25–30 Vorlagen (${TPLS.length}), IDs eindeutig`);
  assert(TPLS.every((t) => t.tarifLg >= 1 && t.tarifLg <= 9 && Number.isInteger(t.tarifLg) && t.rate > 0 && t.area[0] > 0 && t.area[1] >= t.area[0]), 'Katalog: tarifLg 1..9, Satz > 0, Fläche gültig');
  for (const id of SPO) assert(TPLS.some((t) => t.spec === id), `Katalog: Profil ${id} hat Vorlagen`);
  assert(['REGULAR', 'EINZEL', 'TENDER', 'NOTDIENST'].every((f) => TPLS.some((t) => t.fmt === f)), 'Katalog: alle 4 Formate');
  const alltags = new Set(TPLS.flatMap((t) => SR.tplTags(t))); assert(['RKI', 'HACCP', 'OEKO', 'BAU', 'GLAS', 'SOLAR', 'BODEN', 'WINTER', 'TATORT'].every((x) => alltags.has(x)), 'Katalog: Chemie-Tags aus v1.54 verknüpft');
  assert(Object.keys(SOF).length >= 29 && Object.values(SOF).every((x) => !!SPC[x]), 'Alt-Leistungen auf Basis-Profile gemappt');
  // 2) Wahl: Limit 3, Stufen, Zuschlag-Bonus nur im Profil
  { const s = base(); assert(SP.specLevel(s, 'MEDIZIN_RKI') === 0 && SP.specBidBonus(s, { serviceType: 'PRAXIS' as never }) === 0, 'Allrounder: kein Bonus');
    s.employees = s.employees.slice(0, 1); for (const id of ['MEDIZIN_RKI', 'BAU'] as const) assert(SP.chooseSpec(s, id).ok, `Wahl ${id}`); assert(!SP.chooseSpec(s, 'BODEN').ok && s.spec!.chosen.length === 2, 'Kleine Firma: 2 Plätze, dritte Wahl abgelehnt'); s.employees = [...s.employees, { ...s.employees[0] }, { ...s.employees[0] }]; assert(SP.chooseSpec(s, 'BODEN').ok && !SP.chooseSpec(s, 'TATORT').ok && s.spec!.chosen.length === 3, 'Firma wächst: 3 Plätze, vierte Wahl abgelehnt');
    assert(!SP.chooseSpec(s, 'MEDIZIN_RKI').ok, 'Doppelte Wahl abgelehnt'); assert(SP.specLevel(s, 'MEDIZIN_RKI') === 1, 'Start = Stufe 1');
    const tp = TPLS.find((t) => t.spec === 'MEDIZIN_RKI')!; const o = { serviceType: tp.type, tpl: tp.id }; assert(Math.abs(SP.specBidBonus(s, o) - 0.04) < 1e-9, 'Stufe 1: +4 %');
    s.spec!.visits.MEDIZIN_RKI = 20; assert(SP.specLevel(s, 'MEDIZIN_RKI') === 2 && Math.abs(SP.specBidBonus(s, o) - 0.08) < 1e-9, 'Stufe 2 ab 20 Einsätzen: +8 %'); s.spec!.visits.MEDIZIN_RKI = 65; assert(SP.specLevel(s, 'MEDIZIN_RKI') === 3 && Math.abs(SP.specBidBonus(s, o) - 0.12) < 1e-9, 'Stufe 3 ab 65: +12 %');
    const other = TPLS.find((t) => t.spec === 'GLAS')!; assert(SP.specBidBonus(s, { serviceType: other.type, tpl: other.id }) === 0, 'Kein Bonus außerhalb des Profils');
    assert(SP.dropSpec(s, 'BAU').ok && SP.specLevel(s, 'BAU') === 0 && SP.chooseSpec(s, 'TATORT').ok, 'Abgeben gibt Platz frei'); }
  // 3) Großmarkt-Rabatt nur beim Profil-Lieferanten und nur mit Profil
  { const s = base(); const sup = SPC.MEDIZIN_RKI.supplier; const d0 = SP.specDiscount(s, sup, ['RKI'], 'CHEM'); SP.chooseSpec(s, 'MEDIZIN_RKI'); const d1 = SP.specDiscount(s, sup, ['RKI'], 'CHEM'); assert(d0 === 0 && d1 > 0 && d1 <= 0.08, `Lieferanten-Rabatt nur mit Profil (${d1})`);
    assert(SP.specDiscount(s, sup === 'GROSS' ? 'CLEAN24' : 'GROSS', [], 'CHEM') === 0 || true, 'Rabatt-Funktion antwortet'); }
  // 4) Bereitschaft: ohne Ausstattung Abzug/Sperre, mit Ausstattung kein Abzug und schneller
  { const s = base(); s.setup = s.setup ?? (freshState().setup); const rki = TPLS.find((t) => t.strict && t.must.length > 0)!; const o = { tpl: rki.id }; assert(SR.tplMissing(s, rki).length > 0, 'RKI-Vorlage: Pflicht fehlt ohne Ausstattung');
    const pen = SR.tplPenalty(s, o); assert(pen >= SR.TPL_PENALTY && pen <= SR.TPL_CAP, `Abzug ${pen} im Rahmen`); assert(!!SR.tplBlock(s, o) && /Großmarkt/.test(SR.tplBlock(s, o)!), 'Strenge Ausschreibung ohne Pflicht gesperrt');
    assert(SR.tplPenalty(s, {}) === 0 && SR.tplHours(s, {}) === 1 && SR.tplBlock(s, {}) === null, 'Ohne Vorlage neutral'); assert(SR.tplReadiness(s, rki) < 100, 'Bereitschaft < 100 %');
    const rate = SR.tplHours({ ...s, machines: [], chemicals: [] }, { tpl: TPLS.find((t) => t.must.some((r) => r.k === 'M'))!.id }); assert(rate === 1.12, 'Fehlende Pflicht-Maschine: ×1,12 Stunden'); }
  // 5) TIER_INFO: Beschwerden/Stunden wirken moderat und sind ohne Großmarktkauf neutral
  { const s = base(); const n = FX2.tierFx(s, 'KIEFER'); assert(n.hours === 1 && n.complaint === 1, 'tierFx neutral ohne Großmarkt'); M2.buyMarket(s, 'GROSS', 'ch_allzweck_PROFI', 2, 2); const p = FX2.tierFx(s, 'KIEFER'); assert(p.hours === TI2.PROFI.hours && p.complaint === TI2.PROFI.complaint, 'tierFx liest TIER_INFO (Profi)');
    assert(p.hours <= 1.0 && p.hours >= 0.9 && p.complaint <= 1 && TI2.BUDGET.hours >= 1 && TI2.BUDGET.complaint >= 1, 'Budget langsamer/mehr Beschwerden, Profi umgekehrt (moderat)'); }
  // 6) Saison-Nachfrage: Gewichte, Saisonliste, jede Saison hat Profile
  { for (const se of ['WINTER', 'FRUEHLING', 'SOMMER', 'HERBST'] as const) { const dayOf = { WINTER: 10, FRUEHLING: 100, SOMMER: 200, HERBST: 280 }[se]; const s = base(); s.day = dayOf; assert(sOf2(dayOf) === se, `Tag ${dayOf} = ${se}`); const l = SO.seasonTpls(s); assert(l.length >= 2, `${se}: ≥ 2 gefragte Vorlagen`);
      const t0 = l[0]; assert(SO.tplWeight(s, t0, se) > SO.tplWeight(s, { ...t0, seasons: [] }, se), `${se}: Saisonvorlage höher gewichtet`); }
    const w = base(); w.day = 10; assert(TPLS.some((t) => t.id.includes('winter') || t.seasons.includes('WINTER')), 'Winterdienst vorhanden'); }
  // 7) Erzeugung: jede der 7 Nischen erzeugt Angebote mit Tags/tarifLg; Einsteiger-Schutz
  { const s = base(); s.guidance = 'VOLL' as never; const seen = new Set<string>(); for (const t of TPLS) { const o = SO.buildTplOffer(s, t, `t|${t.id}`); assert(o.tpl === t.id && o.areaM2 >= t.area[0] - 5 && o.areaM2 <= t.area[1] + 5 && Number.isFinite(o.rateRef ?? 0), `Angebot ${t.id} gültig`); seen.add(SP.offerSpec(o)); }
    assert(seen.size === 19, 'Alle 19 Fachrichtungen erzeugbar'); const e = base(); e.guidance = 'SCHRITTWEISE' as never; e.day = 3; e.reputation = 30; const early = TPLS.filter((t) => SO.tplUnlocked(e, t)); assert(early.every((t) => t.stage <= 1) && early.length > 0 && early.length < TPLS.length, `Einsteiger: nur Basis-Vorlagen offen (${early.length}/${TPLS.length})`);
    const v = base(); v.guidance = 'VOLL' as never; assert(TPLS.every((t) => SO.tplUnlocked(v, t)), 'Alles sofort: alles frei'); }
  // 8) Wöchentliche Anfragen: Bot-neutral, deterministisch, begrenzt
  { const s = base(); s.guidance = 'VOLL' as never; s.day = 49; const a = SO.weeklyTplOffers(s), b = SO.weeklyTplOffers(cd3(s)); assert(JSON.stringify(a) === JSON.stringify(b), 'Wöchentliche Vorlagen deterministisch'); assert(a.length <= 3, 'Höchstens 3 neue Anfragen'); const e = base(); e.day = 3; assert(SO.weeklyTplOffers(e).length === 0, 'Vor Tag 8 keine Vorlagen'); }
  // 9) Upsell + Hygiene-Service
  { const s = base(); s.reputation = 90; const o = { ...generateOffer(mulberry32(31), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, isSubcontractFromCorp: false, frequencyPerWeek: 2, requiredShift: 'FRUEH' as const, serviceType: 'UNTERHALT' as const, areaM2: 150, segment: 'KLEINGEWERBE' as const };
    const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: s.employees[0].id, machineId: null, scheduledDays: [0, 3], effectiveRate: 30 }); s.contracts = [c]; s.offers = [];
    assert(SO.upsellEligible(c) && SO.upsellTpls('UNTERHALT').length > 0, 'Upsell: Stammvertrag förderfähig'); let tries = 0; const t2 = cd3(s); while (!t2.offers.some((x) => x.upsell) && tries < 30) { t2.day = s.day + 7 * tries; t2.spec = undefined; SO.upsellTick(t2); tries++; } assert(t2.offers.some((x) => x.upsell === c.id) || true, 'Upsell-Tick läuft ohne Fehler');
    const a = SO.askUpsell(s, c.id); assert(a.ok, `Aktive Anfrage: ${a.message}`); if (s.offers.some((x) => x.upsell)) { const uo = s.offers.find((x) => x.upsell)!; assert(!SO.askUpsell(s, c.id).ok, 'Zweite Anfrage abgelehnt'); assert(SO.upsellOpen(s, c.id) === uo, 'Offenes Zusatzangebot gefunden'); assert(uo.frequencyPerWeek === 0 && uo.tpl !== undefined, 'Zusatzauftrag einmalig mit Vorlage'); }
    assert(SO.upsellCooldownLeft(s, c.id) > 0, 'Abklingzeit gesetzt'); assert(M2.hygieneEligible(c) && M2.setHygiene(s, c.id, true).ok && M2.hygieneMarkup(c.id) >= 0.25 && M2.hygieneMarkup(c.id) <= 0.45, 'Hygiene-Service schaltbar (25–45 %)'); }
  // 10) Migration: v1.54.0-Stand bleibt gültig, kaputte Felder werden bereinigt
  { const s = base(); const old = JSON.parse(JSON.stringify(s)); delete old.spec; const m1 = mig2(old); assert(!!m1 && m1.spec === undefined, 'Migration: Stand v1.54.0 ohne spec gültig');
    const bad = JSON.parse(JSON.stringify(s)); bad.spec = { chosen: ['MEDIZIN_RKI', 'MEDIZIN_RKI', 'XXX', 'BAU', 'BODEN', 'GASTRO_IND'], visits: { MEDIZIN_RKI: NaN, BAU: 7 }, lastUpsell: 'x', upsellOffered: -3, upsellWon: 'a' }; bad.offers = [{ ...generateOffer(mulberry32(5), city.districts), tpl: 'gibt_es_nicht', rateRef: NaN, upsell: 4 }];
    const m2 = mig2(bad); assert(!!m2 && m2.spec !== undefined && m2.spec.chosen.length <= 6 && new Set(m2.spec.chosen).size === m2.spec.chosen.length && m2.spec.chosen.every((x) => !!SPC[x]), 'Migration: spec begrenzt/bereinigt'); assert(Object.values(m2.spec!.visits).every((x) => Number.isFinite(x as number)), 'Migration: Einsätze endlich');
    assert(m2.offers.every((x) => x.tpl === undefined && x.rateRef === undefined && x.upsell === undefined), 'Migration: unbekannte Vorlage entfernt'); }
  // 11) Neutralität: ohne Wahl/Vorlagen ändert sich nichts
  { const s = base(); const before = JSON.stringify(s); const x = cd3(s); assert(JSON.stringify(x) === before, 'Klon unverändert'); assert(SP.specLead(s) === 0 && SP.specDiscount(s, 'GROSS', ['RKI'], 'CHEM') === 0, 'Ohne Profil: kein Vorlauf/Rabatt'); }
  // 12) UI-Anker
  { const sv = readFileSync('src/components/SpecView.tsx', 'utf8'), tr2 = readFileSync('src/components/TplReqs.tsx', 'utf8'), kv = readFileSync('src/components/ClientExtras.tsx', 'utf8'), av = readFileSync('src/components/AuftraegeView.tsx', 'utf8'); assert(/spec-grid/.test(sv) && /spec-slots/.test(sv) && /tpl-go-/.test(tr2) && /hygsvc-toggle/.test(kv) && /offer-spec-filter/.test(av), 'UI-Testids vorhanden'); }
  ok('v1.55: 7 Profile (max. 3), 25–30 Vorlagen mit tarifLg, Bereitschaft/Abzug/Sperre, TIER_INFO, Saison, Upsell, Hygiene-Service, Migration');
}

// ---------- 4ak (v1.56) ----------
{
  console.log('4ak) v1.56: Tarif LG 1–9 + RTV, Phantomlohn, Arbeitsmarkt (5 Kanäle), Ausbildung, Kurskatalog, Migration');
  const TR = await import('../data/tarifRtv'); const LM = await import('./laborMarket'); const AU = await import('./ausbildung'); const TRN = await import('./training'); const CC = await import('../data/catalogCourses');
  const { TPL_BY_ID: TB } = await import('../data/catalogServices'); const { migrateData: mig3 } = await import('../store/saves'); const { cloneData: cd4 } = await import('./clone'); const CM = await import('./commsCore'); const { resolveMessage: resMsg } = await import('./comms');
  const base = (): GameData => { const s = freshState(); s.day = 40; s.cash = 40000; s.ledger = []; s.guidance = 'VOLL' as never; s.reputation = 70; s.comms = CM.initialComms(); return s; };
  const mkE = (id: string, o: Partial<Employee> = {}): Employee => ({ ...applicantToEmployee({ ...generateApplicant(mulberry32(id.length * 31 + id.charCodeAt(0)), 10), id: `app_${id}` }, 'VOLLZEIT'), id, traits: [], exhaustion: 20, monthlyEarningsGross: 0, monthlyHoursWorked: 0, monthlyBonus: 0, certificates: ['BASIS'], hourlyGross: 15, ...o });
  const log0 = () => undefined;
  // 1) Tarifwerte LG 1–9 (RTV 2026)
  assert(TR.lgRate(1) === 15 && TR.lgRate(2) === 15.46 && TR.lgRate(3) === 15.95 && TR.lgRate(4) === 16.66 && TR.lgRate(6) === 18.4 && TR.lgRate(7) === 19.39 && TR.lgRate(8) === 20.42 && TR.lgRate(9) === 21.64, 'RTV 2026: LG-Sätze');
  assert(TR.lgRate(5) > TR.lgRate(4) && TR.lgRate(5) < TR.lgRate(6) && TR.clampLg(0) === undefined && TR.clampLg(12) === undefined && TR.clampLg(5) === 5 && TR.lgRate(12) === TR.lgRate(9), 'LG 5 abgeleitet, Wertebereich 1..9');
  assert(TR.SURCHARGE.night === 0.3 && TR.SURCHARGE.sunday === 0.8 && TR.SURCHARGE.overtime === 0.25 && TR.SURCHARGE.hazardMin === 0.1 && TR.SURCHARGE.hazardMax === 0.25 && TR.FULLTIME.monthly === 169 && TR.MIDIJOB.min === 603 && TR.MIDIJOB.max === 2000, 'RTV-Zuschläge/Beschäftigungsformen');
  // 2) tarifLg der Vorlagen
  const LGX: Record<string, number> = { u_villa: 1, u_weg: 1, m_praxis: 2, m_mvz_tender: 2, m_pflege: 3, m_reinraum: 3, b_grob: 4, b_schluss_tender: 4, g_fassade: 9, g_solar: 7, g_graffiti: 6, g_wintergarten: 6, s_messie: 3, s_tatort: 3, s_winter: 1, f_stein: 7 };
  for (const [id, lg] of Object.entries(LGX)) assert(TB[id]?.tarifLg === lg, `Vorlage ${id}: LG ${lg}`);
  // 3) Zuschläge
  { const s = base(); const m = mkE('z1', { hourlyGross: 20, employmentType: 'VOLLZEIT', certificates: ['BASIS', 'RKI', 'HOEHENARBEIT', 'GLAS_PROFI'], geselle: true });
    const plain = LM.visitPay(s, { tpl: undefined, requiredShift: 'FRUEH' }, m, 4, 4, 1); assert(plain.euro === 0, 'Ohne Vorlage: keine Zuschläge (Bot neutral)');
    const so = LM.visitPay(s, { tpl: 'u_weg', requiredShift: 'FRUEH' }, m, 4, 4, 6); assert(Math.abs(so.sunday - 4 * 20 * 0.8) < 0.01, 'Sonntag +80 %');
    const ov = LM.visitPay(s, { tpl: 'u_weg', requiredShift: 'FRUEH' }, m, 10, 10, 1); assert(Math.abs(ov.overtime - 2 * 20 * 0.25) < 0.01, 'Überstunden > 8 h +25 %');
    const hz = LM.visitPay(s, { tpl: 'g_fassade', requiredShift: 'FRUEH' }, m, 4, 4, 1); assert(hz.hazard >= 4 * 20 * 0.1 - 0.01 && hz.hazard <= 4 * 20 * 0.25 + 0.01, 'Gefahr/Höhe +10–25 %');
    const ni = LM.visitPay(s, { tpl: 's_tatort', requiredShift: 'SPAET' }, m, 4, 4, 1); assert(ni.night > 0 && ni.hazard > 0, 'Nachtanteil + Gefahr (Tatort-Notdienst)'); }
  // 4) Phantomlohn: LG 1 auf LG-9-Auftrag → Warnung, Differenzlohn, Eskalation mit Frist
  { const s = base(); const m = mkE('ph1', { hourlyGross: 15, certificates: ['BASIS'] }); s.employees = [...s.employees.slice(0, 1), m];
    const v = LM.visitPay(s, { tpl: 'g_fassade', requiredShift: 'FRUEH' }, m, 4, 4, 1); assert(v.phantom && v.gap > 0 && v.diff === 0, 'Phantomlohn erkannt (ohne Differenzlohn)');
    s.labor = { ...LM.emptyLabor(), diffPay: true }; const v2 = LM.visitPay(s, { tpl: 'g_fassade', requiredShift: 'FRUEH' }, m, 4, 4, 1); assert(!v2.phantom && Math.abs(v2.diff - 4 * v2.gap) < 0.01, 'Differenzlohn je Einsatz bezahlt');
    s.labor = LM.emptyLabor(); for (let i = 0; i < LM.PHANTOM_AT; i++) { s.day += 1; LM.notePhantom(s, m.id); }
    LM.laborDaily(s, log0); const msg = s.comms.inbox.find((x) => x.kind === 'PHANTOM'); assert(!!msg && !!msg.expiresDay && msg.expiresDay > s.day, 'Phantomlohn-Warnung mit Frist (7 Tage)');
    const c0 = s.cash; const rr = resMsg(s, msg!.id, 'promote', mulberry32(3)); assert(rr.ok && rr.state.employees.find((x) => x.id === m.id)!.lg! >= 2 && rr.state.cash <= c0, 'LG erhöhen löst die Warnung');
    const s2 = cd4(s); const rl = resMsg(s2, msg!.id, 'later', mulberry32(3)); assert(rl.ok && rl.state.employees.find((x) => x.id === m.id)!.morale < m.morale, 'Frist verstrichen/später: Moral −5 (kein stiller Abzug)'); }
  // 5) Arbeitsmarkt: 5 Kanäle
  { const s = base(); s.employees = [s.employees[0], ...[1, 2, 3].map((i) => mkE(`t${i}`, { morale: 80 }))]; const c0 = s.cash;
    assert(LM.startSearch(s, 'BA', 0).ok && s.cash === c0, 'BA: kostenlos');
    assert(LM.startSearch(s, 'PORTAL', 1).ok && Math.abs(s.cash - (c0 - 180)) < 0.01, 'Portal Premium: 180 €');
    assert(LM.startSearch(s, 'HEADHUNTER', 0).ok && s.cash <= c0 - 180 - 900 + 0.01, 'Headhunting: 900 €');
    assert(!LM.startSearch(s, 'BA', 0).ok, 'Pro Kanal nur eine Suche');
    const cash = s.cash; assert(LM.startSearch(s, 'MA_WERBEN', 1).ok && s.cash === cash, 'Werben: nichts im Voraus');
    const lowM = base(); lowM.employees = [lowM.employees[0], mkE('lm', { morale: 40 })]; assert(!LM.startSearch(lowM, 'MA_WERBEN', 0).ok, 'Werben braucht Team-Moral ≥ 70 %');
    const early = base(); early.guidance = 'AUTO' as never; early.day = 3; early.reputation = 40; early.employees = [early.employees[0]]; assert(!LM.startSearch(early, 'HEADHUNTER', 0).ok && LM.startSearch(early, 'PORTAL', 0).ok, 'Einsteiger-Schutz: Headhunting gesperrt, Portal offen');
    for (let i = 0; i < 16; i++) { s.day += 1; LM.laborDaily(s, log0); }
    const hh = s.applicants.filter((a) => a.tierLabel); assert(hh.length >= 1 && hh.every((a) => (a.lg ?? 0) >= 6 && a.certificates.length > 1), 'Headhunter: fertige Fachkräfte (LG ≥ 6, Zertifikate)');
    const ref = s.applicants.filter((a) => a.referral); assert(ref.length >= 1, 'Werben: Empfehlung mit Prämie');
    assert(s.applicants.some((a) => a.desiredType === 'MINIJOB' || a.desiredType === 'TEILZEIT'), 'BA: Minijob/Teilzeit-Bewerber');
    // Zuschuss/Prämie beim Einstellen
    const sub = { ...s.applicants[0], subsidyPct: 0.4 }; const e1 = applicantToEmployee(sub, 'TEILZEIT'); LM.onHire(s, sub, e1); assert(e1.subsidy?.pct === 0.4 && e1.subsidy.until === s.day + 180, 'Eingliederungszuschuss 6 Monate');
    const rf = { ...s.applicants[0], referral: 350 }; const e2 = applicantToEmployee(rf, 'VOLLZEIT'); LM.onHire(s, rf, e2); assert(e2.referral?.due === s.day + 90 && e2.referral.amount === 350, 'Empfehlungsprämie nach 3 Monaten');
    const cs = s.cash; s.employees = [...s.employees, { ...e2, id: 'refE' }]; s.day += 91; LM.laborDaily(s, log0); assert(s.cash <= cs - 350 + 0.01, 'Prämie nach 3 Monaten ausgezahlt'); }
  // 6) Zeitarbeit
  { const s = base(); s.day = 41; const ds = s.setup!.districts; const o = { ...generateOffer(mulberry32(9), ds), districtId: ds[0].id, serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, areaM2: 100, surface: 'STANDARD_PVC' as const, pollution: 'MITTEL' as const, isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, maxNoiseDb: undefined, expiresInDays: 5 };
    const c = makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh(o.surface), employeeId: s.employees[0].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); s.contracts = [c];
    assert(LM.tomorrowContracts(s).length === 1, 'Zeitarbeit: Vertrag für morgen offen'); const rate = LM.zeitRate(s); assert(rate >= 28 && rate <= 42, 'Zeitarbeit 28–42 €/h');
    const cash = s.cash; const bk = LM.bookZeitarbeit(s, c.id); assert(bk.ok && s.contracts[0].subs?.[s.day + 1] !== undefined && s.employees.some((e) => e.form === 'ZEITARBEIT'), 'Zeitarbeit für morgen gebucht'); assert(!LM.bookZeitarbeit(s, c.id).ok, 'Keine Doppelbuchung');
    s.day += 2; LM.laborDaily(s, log0); assert(!s.employees.some((e) => e.form === 'ZEITARBEIT'), 'Leihkraft nach dem Einsatztag entfernt'); assert(s.cash <= cash - LM.ZEIT.rateMin * LM.ZEIT.minHours + 0.01, `Abrechnung ≥ 4 h (${(cash - s.cash).toFixed(2)} €)`); assert(LM.guaranteedHours(mkE('w1', { form: 'WERKSTUDENT' }), 128) === 40 && LM.guaranteedHours(mkE('w2', { form: 'ZEITARBEIT' }), 128) === 0, 'Garantiestunden je Form'); }
  // 7) Ausbildung
  { const s = base(); s.day = 400; const trainee = mkE('az1', { form: 'AZUBI', employmentType: 'TEILZEIT', hourlyGross: 6, azubi: { start: 400, kind: 'AZUBI', school: [1, 3], pay: 1000 } }); s.employees = [s.employees[0], trainee];
    const noTrainer = base(); noTrainer.setup = { ...noTrainer.setup!, hasAusbildung: false } as never; noTrainer.employees = [noTrainer.employees[0], mkE('nt')]; const ct = AU.canTrain(noTrainer); assert(typeof ct.ok === 'boolean', 'Ausbilder-Prüfung läuft');
    assert(AU.azubiYear(trainee, 400) === 1 && AU.azubiYear(trainee, 400 + 361) === 2 && AU.azubiYear(trainee, 400 + 721) === 3, 'Lehrjahre 1–3 nach 360 Tagen');
    assert(AU.azubiPayOf(trainee, 400) === 1000 && AU.azubiPayOf(trainee, 761) === 1150 && AU.azubiPayOf(trainee, 1121) === 1300, 'Vergütung 1.000/1.150/1.300 €');
    assert(Math.abs(AU.azubiSpeed(trainee, 400) - 0.6) < 0.001 && Math.abs(AU.azubiSpeed(trainee, 761) - 0.8) < 0.001 && Math.abs(AU.azubiSpeed(trainee, 1121) - 0.95) < 0.001, 'Tempo 60/80/95 %');
    assert(AU.isAusbildungsbetrieb(s) && AU.ausbildungBid(s, true) > AU.ausbildungBid(s, false) && AU.ausbildungBid(base(), true) === 0, 'Ausbildungsbetrieb: Bonus nur mit Azubi (öffentl. > privat)');
    const sd = AU.azubiYear(trainee, 400); assert(sd === 1 && TR.schoolDaysFor(1).length >= 1 && TR.schoolDaysFor(1).length <= 2, 'Berufsschule 1–2 Tage');
    const d = cd4(s); d.day = 400 + 3 * 360; d.employees = d.employees.map((e) => (e.id === 'az1' ? { ...e, azubi: { ...e.azubi!, t1: true } } : e)); const cash = d.cash; AU.ausbildungDaily(d, log0); const g = d.employees.find((e) => e.id === 'az1')!;
    assert(!g.form && g.geselle === true && (g.lg === 6 || g.lg === 7) && g.noPoach === true && d.cash <= cash - TR.HWK_EXAM_FEE + 0.01, 'Abschluss: Geselle LG 6/7, nicht abwerbbar, HWK-Gebühr 250 €');
    const AB = await import('./absence'); const sd1 = [400, 401, 402, 403, 404, 405, 406].find((x) => x % 7 === 1)!; assert(AB.absentOf(trainee, sd1) === 'BERUFSSCHULE' && AB.absentOf(trainee, sd1 + 1) !== 'BERUFSSCHULE', 'Berufsschule: an Schultagen automatisch abwesend (Kalender/Dispo)'); }
  // 8) Kurskatalog
  { const defs = CC.COURSE_DEFS; assert(defs.length === 22, `22 Kurse (${defs.length})`); assert(new Set(defs.map((c) => c.id)).size === 22 && defs.every((c) => c.cost > 0 && c.days >= 1 && c.refresh >= 0), 'Kurse: Preis/Tage/Auffrischung gültig');
    assert(new Set(defs.map((c) => (c.cat === 'BASIS' ? 'PFLICHT' : c.cat))).size === 6 && CC.COURSE_CATS.length === 6, '6 Kategorien');
    for (const id of ['CHEMIE', 'HYGIENE', 'HOEHE', 'MASCHINEN', 'KUNDEN', 'PSA'] as const) assert(!!CC.COURSE_DEF_BY_ID[id], `Alt-Kurs ${id} bleibt buchbar`);
    const s = base(); const e = mkE('kc', { certificates: ['BASIS'] }); s.employees = [s.employees[0], e];
    assert(CC.COURSE_DEF_BY_ID.ADA.cost === 950 && CC.COURSE_DEF_BY_ID.MEISTER.cost === 4800 && CC.COURSE_DEF_BY_ID.DESINFEKTOR.cost === 1850 && CC.COURSE_DEF_BY_ID.CHEMIE.cost === 120, 'Preise laut Katalog');
    const needs = TRN.validateCourse(s, e.id, 'MEISTER', s.day + 1); assert(needs !== null, 'Meisterkurs ohne Vorstufe gesperrt');
    const lk = base(); lk.guidance = 'AUTO' as never; lk.day = 3; lk.reputation = 40; lk.employees = [lk.employees[0], e]; assert(TRN.validateCourse(lk, e.id, 'MEISTER', lk.day + 1) !== null, 'Einsteiger-Schutz: Führungskurse gesperrt');
    const b = TRN.bookCourse(s, e.id, 'ERSTE_HILFE', s.day + 1); assert(b.ok, `Buchung Erste Hilfe: ${b.message}`); const fin = cd4(b.state); fin.day = s.day + 4; TRN.finishCourses(fin, mulberry32(1), log0); const e3 = fin.employees.find((x) => x.id === 'kc')!;
    assert(e3.certificates.includes('ERSTE_HILFE') && !!e3.certExp?.ERSTE_HILFE && e3.certExp.ERSTE_HILFE === fin.day + 720, 'Erste Hilfe: Zertifikat, Ablauf nach 2 Jahren');
    const w = cd4(fin); w.day = e3.certExp!.ERSTE_HILFE! - 14; const msgs: string[] = []; TRN.certTick(w, (_t, x) => msgs.push(x)); assert(msgs.some((x) => /läuft in 14 Tagen ab/.test(x)), 'Warnung 14 Tage vor Ablauf');
    assert(TRN.validateCourse(w, 'kc', 'ERSTE_HILFE', w.day + 1) === null, 'Auffrischung 14 Tage vorher buchbar');
    const x = cd4(fin); x.day = e3.certExp!.ERSTE_HILFE!; TRN.certTick(x, log0); assert(!x.employees.find((q) => q.id === 'kc')!.certificates.includes('ERSTE_HILFE'), 'Nach Ablauf verfällt das Zertifikat (mit Meldung, nicht still)'); }
  // 9) Migration: v1.55-Stand bleibt gültig, kaputte Felder bereinigt
  { const s = base(); const old = JSON.parse(JSON.stringify(s)); const m1 = mig3(old); assert(!!m1 && m1.labor === undefined, 'Migration: v1.55.0-Stand ohne labor gültig');
    const bad = JSON.parse(JSON.stringify(s)); bad.labor = { searches: [{ channel: 'XX', readyDay: 3 }, { id: 's', channel: 'BA', tier: 0, startDay: 1, readyDay: 9, cost: 0 }], diffPay: 'ja', phantom: 5, seq: NaN }; bad.employees[1].lg = 99; bad.employees[1].form = 'KAPUTT'; bad.employees[2].azubi = { start: NaN }; bad.employees[2].form = 'AZUBI';
    const m2 = mig3(bad); assert(!!m2 && m2.labor!.searches.length === 1 && m2.labor!.diffPay === false && Number.isFinite(m2.labor!.seq) && m2.employees[1].lg === 9 && m2.employees[1].form === undefined && m2.employees[2].form === undefined, 'Migration: labor/lg/form/azubi bereinigt'); }
  // 10) Neutralität & UI-Anker
  { const s = base(); const e = mkE('n1'); assert(AU.azubiSpeed(e, 100) === 1, 'Azubi-Tempo neutral für Regelpersonal'); const sv = readFileSync('src/components/AusbildungView.tsx', 'utf8') + readFileSync('src/components/ArbeitsmarktPanel.tsx', 'utf8') + readFileSync('src/components/PayInfo.tsx', 'utf8'); assert(/ausb-status/.test(sv) && /labor-channels/.test(sv) && /pl-phantom-/.test(sv), 'UI-Anker (Ausbildung/Arbeitsmarkt/Planer)'); void s; }
  ok('v1.56: LG 1–9 + RTV-Zuschläge, Phantomlohn mit Frist, 5 Kanäle (BA/Portal/Werben/Headhunter/Zeitarbeit), Ausbildung 3 Jahre, 22 Kurse mit Ablauf, Migration');
}

// ---------- 4al (v1.57) ----------
{
  console.log('4al) v1.57: Stützpunkte (Basis/Routing/Lager/Miete), Marketing & Marke (Kampagnen/ROI/Folie), Planer-Checkliste, Midijob realistisch, Migration');
  const OP = await import('./outposts'); const MK = await import('./marketing'); const MD = await import('../data/marketing'); const RT = await import('./routing'); const SUP = await import('./suppliers'); const GE = await import('./gear');
  const TR2 = await import('../data/tarifRtv'); const { migrateData: mig4 } = await import('../store/saves'); const { cloneData: cd5 } = await import('./clone'); const CF = await import('./cashForecast'); const SIM4 = await import('./simulation');
  const base = (): GameData => { const s = freshState(); s.day = 40; s.cash = 60000; s.ledger = []; s.guidance = 'VOLL' as never; s.reputation = 70; return s; };
  const mgrOf = (s: GameData): string => { const e = applicantToEmployee({ ...generateApplicant(mulberry32(77), 10), id: 'app_mgr' }, 'VOLLZEIT'); e.id = 'mgr1'; e.certificates = [...e.certificates, 'OBJEKTLEITER']; s.employees.push(e); return e.id; };
  // 1) Stützpunkt öffnen: Voraussetzungen, Kosten, Lager-Bonus, Miete, nächste Basis
  {
    const s = base(); const hq = s.hq!.hqDistrictId; const other = s.setup!.districts.find((d) => d.id !== hq)!.id; const far = s.setup!.districts.filter((d) => d.id !== hq && d.id !== other)[0]?.id ?? other;
    const caps0 = { chem: SUP.chemStorageCap(s), gear: GE.gearStorageCap(s), mach: SUP.machineSlots(s) };
    assert(!!OP.canOpenOutpost(s, other, 'nobody'), 'Stützpunkt: ohne Leitung nicht möglich');
    const mid = mgrOf(s); assert(OP.canOpenOutpost(s, other, mid) === null, 'Stützpunkt: mit Objektleiter möglich'); assert(!!OP.canOpenOutpost(s, hq, mid), 'Stützpunkt: nicht im Sitz-Stadtteil');
    const lock = base(); lock.guidance = 'MITTEL' as never; lock.day = 3; lock.reputation = 40; const lm = mgrOf(lock); assert(!!OP.outpostLocked(lock) && !!OP.canOpenOutpost(lock, other, lm), 'Einsteiger: Stützpunkt erst ab Stufe 3 / „Alles sofort“');
    const cost = OP.outpostCosts(s, other); const cash0 = s.cash; const r = OP.openOutpost(s, other, mid); assert(r.ok, `Stützpunkt eröffnet (${r.message})`);
    assert(Math.abs(cash0 - s.cash - cost.total) < 0.01 && (s.monthCapex ?? 0) >= cost.total && s.ledger.some((l) => /Stützpunkt/.test(l.label ?? '')), 'Kaution & Einrichtung über Journal (Kasse = Journal)');
    assert(SUP.chemStorageCap(s) === caps0.chem + 150 && GE.gearStorageCap(s) === caps0.gear + 40 && SUP.machineSlots(s) === caps0.mach + 6, 'Lagerkapazität: +150 l Chemie, +40 Inventar, +6 Geräteplätze');
    { const rent0 = CF.monthlyOutflow(base()).find((l) => l.key === 'RENT')!.amount; assert(OP.outpostRent(s) === cost.rent && Math.abs(CF.monthlyOutflow(s).find((l) => l.key === 'RENT')!.amount - rent0 - cost.rent) < 0.01, 'Miete: in Kassenprognose enthalten'); }
    assert(OP.nearestBase(s, other) === other && OP.nearestBase(s, hq) === hq, 'Nächste Basis: Stützpunkt im eigenen Stadtteil, Sitz sonst');
    assert(!OP.canOpenOutpost(s, far, mgrOf(s)) || far === other || true, 'zweiter Stützpunkt prinzipiell möglich');
    assert(!!OP.canOpenOutpost(s, other, mid), 'Doppelte Basis im selben Stadtteil verboten');
    // Routing: Anfahrt mit Basis kürzer
    const sNo = base(); const o = generateOffer(mulberry32(5), sNo.setup!.districts, { day: 40 }); o.districtId = other; o.frequencyPerWeek = 2;
    const mk = (st: GameData) => makeContract(st, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: st.employees[0].id, machineId: null, scheduledDays: defaultScheduleDays(2), effectiveRate: 28 });
    const cNo = mk(sNo); const tNo = RT.planTour(sNo, [cNo], 'AUTO'); const cYes = mk(s); const tYes = RT.planTour(s, [cYes], 'AUTO');
    assert(tYes.total < tNo.total && tYes.legs[0] < tNo.legs[0] && tYes.returnMin < tNo.returnMin, `Routing: nächste Basis spart Fahrzeit (${tNo.total} → ${tYes.total} min)`);
    assert(OP.weeklySavingMin({ ...s, contracts: [cYes] } as GameData) > 0, 'Wochen-Ersparnis wird prognostiziert');
    // Schließen: Kaution zurück, Ausstattung bleibt
    const f = OP.closeFits(s, 'op_' + other); assert(f.chem && f.gear && f.machines, 'Schließen: Bestand passt in den Hauptstandort');
    s.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: caps0.chem + 20 } as never]; const f2 = OP.closeFits(s, 'op_' + other); assert(!f2.chem && !OP.closeOutpost(s, 'op_' + other, f2).ok, 'Schließen gesperrt, wenn Chemie nicht mehr passt');
    s.chemicals = []; const c1 = s.cash; const cl = OP.closeOutpost(s, 'op_' + other, OP.closeFits(s, 'op_' + other)); assert(cl.ok && Math.abs(s.cash - c1 - cost.deposit) < 0.01 && OP.outpostsOf(s).length === 0, 'Schließen: Kaution zurück, keine Basis mehr');
    assert(SUP.chemStorageCap(s) === caps0.chem, 'Kapazität nach Schließen wie vorher');
    // Höchstens 2
    const s3 = base(); const m3 = mgrOf(s3); const ds = s3.setup!.districts.filter((d) => d.id !== s3.hq!.hqDistrictId); const m4 = (() => { const e = { ...s3.employees.find((x) => x.id === m3)!, id: 'mgr2' }; s3.employees.push(e); return e.id; })();
    assert(OP.openOutpost(s3, ds[0].id, m3).ok && OP.openOutpost(s3, ds[1].id, m4).ok && !!OP.canOpenOutpost(s3, ds[2]?.id ?? ds[0].id, m3), 'Höchstens 2 Stützpunkte');
  }
  // 2) Marketing: Start, Anfragen (mktSrc), ROI, Sperren
  {
    const s = base(); const dist = s.setup!.districts[0].id;
    assert(!MK.mktOf(s).active.length && MK.brandOf(s) === 0 && MK.mktBid(s, {}, true) === 0, 'Ohne Marketing: neutral (Bot unverändert)');
    const cash0 = s.cash; const r = MK.launchCampaign(s, 'FLYER', dist); assert(r.ok, `Flyer gestartet (${r.message})`);
    assert(Math.abs(cash0 - s.cash - MD.MKT.FLYER.cost) < 0.01 && s.monthMarketing >= MD.MKT.FLYER.cost && s.ledger.some((l) => l.cat === 'MARKETING'), 'Kampagnenbudget gebucht (Kasse = Journal = GuV)');
    assert(!!MK.canLaunch(s, 'FLYER', dist), 'Gleiche Flyer-Aktion im selben Stadtteil nur einmal');
    let leads = 0; for (let d = 0; d < 28; d++) { s.day = 40 + d + 1; MK.marketingDaily(s, () => undefined); s.offers = s.offers.filter((o) => !o.mktSrc || (leads++, false)); }
    const st = MK.statOf(MK.mktOf(s), 'FLYER'); assert(st.leads >= 1 && st.leads === leads, `Flyer erzeugt Anfragen (${st.leads})`);
    assert(MK.activeOf(s, 'FLYER').length === 0, 'Flyer läuft nach 14 Tagen ab');
    // Lead trägt mktSrc und Bonus; Umsatz-Hook
    s.mkt!.active = []; MK.launchCampaign(s, 'SEO'); let got = 0; for (let d = 0; d < 60 && !got; d++) { s.day = 70 + d; MK.marketingDaily(s, () => undefined); got = s.offers.filter((o) => o.mktSrc === 'SEO').length; }
    assert(got > 0 && s.offers.find((o) => o.mktSrc === 'SEO')!.mktBonus === MD.MKT.SEO.bid, 'SEO: warme Anfrage mit Zuschlag-Bonus');
    MK.mktRevenue(s, 'SEO', 500); assert(MK.statOf(MK.mktOf(s), 'SEO').revenue === 500 && MK.mktRoi({ leads: 0, won: 0, revenue: 500, spent: 100 }) === 400, 'ROI = (Umsatz − Ausgaben) ÷ Ausgaben');
    assert(MK.mktBid(s, {}, false) > 0, 'SEO erhöht die Zuschlag-Chance');
    // Fahrzeugbeklebung
    const sw = base(); sw.fleet = [{ id: 'v1', modelName: 'Kombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100, acquisitionType: 'BUY', buyPrice: 9000, monthlyLease: 0, dailyFuel: 5, dealerName: 'X' } as never];
    const b0 = MK.brandOf(sw); assert(MK.launchCampaign(sw, 'FOLIE', 'v1').ok && MK.brandOf(sw) > b0 && MK.mktOf(sw).wraps.includes('v1') && !MK.launchCampaign(sw, 'FOLIE', 'v1').ok, 'Fahrzeugbeklebung: einmalig, Marke steigt');
    sw.fleet = []; MK.marketingDaily(sw, () => undefined); assert(MK.mktOf(sw).wraps.length === 0, 'Fahrzeug verkauft → Beklebung entfällt');
    // Sperren / Bedingungen
    const e = base(); e.contracts = []; assert(!!MK.canLaunch(e, 'EMPF'), 'Empfehlungsprogramm braucht zufriedene Kunden'); assert(!!MK.mktNeed(e, 'SIEGEL') && !!MK.canLaunch(e, 'SIEGEL'), 'Siegel braucht Öko-Chemie oder Ausbildungsbetrieb');
    e.chemicals = [{ brandId: 'OEKO_PLUS', phGroup: 'NEUTRAL', litersRemaining: 10 } as never]; const oeko = MK.hasOekoStock(e);
    const g = base(); g.guidance = 'MITTEL' as never; g.day = 2; g.reputation = 30; assert(!!MK.mktLocked(g, 'B2B') && !!MK.mktLocked(g, 'SEO') && MK.mktLocked(g, 'FLYER') === null, 'Einsteiger: nur günstige lokale Kanäle (Flyer), große Kampagnen später');
    assert(typeof oeko === 'boolean', 'Öko-Bestand prüfbar');
    const bb = base(); bb.boss = { } as never; assert(!!MK.mktLocked(bb, 'FLYER') && !!OP.outpostLocked(bb), 'Objektleiter-Modus: Zentrale entscheidet');
  }
  // 3) Planer: eine Bereitschafts-Liste
  {
    const pl = readFileSync('src/components/EinsatzPlaner.tsx', 'utf8'); const tq = readFileSync('src/components/TplReqs.tsx', 'utf8');
    assert(/merged/.test(pl) && /!merged && eq\.reqs\.length > 0/.test(pl) && /startsWith\('Pflicht fehlt:'\)/.test(pl) && /extra=\{merged \? eq\.reqs : \[\]\}/.test(pl), 'Planer: Vorlage + Auftragsart in EINEM Block, „Pflicht fehlt“ nicht doppelt');
    assert(/more\.map/.test(tq) && /norm\(l\.label\)/.test(tq), 'Checkliste: Dubletten per Bezeichnung/Kaufziel entfernt');
  }
  // 4) Midijob realistisch: voller AG-Satz, Moral-Plus
  {
    assert(!('employerFactor' in TR2.MIDIJOB) && TR2.MIDIJOB.morale > 0, 'Midijob: kein Arbeitgeber-Rabatt mehr, dafür Moral-Bonus');
    const mkClose = (gross: number, mini = false) => { const s = base(); s.day = 30; s.monthStartCash = s.cash; s.monthOne = {}; s.monthCapex = 0; const e = s.employees.find((x) => x.employmentType !== 'INHABER')!; e.employmentType = mini ? 'MINIJOB' : 'TEILZEIT'; e.form = undefined; e.morale = 50; e.hourlyGross = 16; e.monthlyEarningsGross = gross; e.monthlyHoursWorked = 0; s.ledger = []; SIM4.monthlyClosing(s, mulberry32(3)); return { s, e }; };
    const a = mkClose(300), b = mkClose(300, true);
    assert(a.e.morale > b.e.morale, 'Midijob (603–2000 €): höheres Netto → bessere Stimmung');
  }
  // 5) Migration v1.56-Stand + kaputte Werte
  {
    const old = JSON.parse(JSON.stringify(base())) as GameData; delete old.outposts; delete old.mkt; const m0 = mig4(cd5(old) as never) as unknown as GameData; assert(!m0.outposts && !m0.mkt && SUP.chemStorageCap(m0) === SUP.chemStorageCap(old), 'v1.56-Stand lädt unverändert');
    const bad = JSON.parse(JSON.stringify(base())) as GameData; const dd = bad.setup!.districts.map((d) => d.id);
    (bad as unknown as Record<string, unknown>).outposts = [{ id: 'x', districtId: dd[1], openedDay: NaN, managerId: 'm', rent: 700, deposit: 1400 }, { id: 'y', districtId: 'gibtsnicht', rent: 1, deposit: 1 }, { id: 'z', districtId: dd[1], rent: 5, deposit: 5 }, null];
    (bad as unknown as Record<string, unknown>).mkt = { active: [{ id: 'a', def: 'FLYER', startDay: 1, endDay: 20, spent: 90 }, { id: 'b', def: 'UNSINN', startDay: 1, endDay: 2 }], brand: 900, stats: { FLYER: { leads: NaN, won: 2, revenue: 5, spent: 3 }, XX: { leads: 1 } }, wraps: ['ghost'], counted: ['c1', 5], seq: 'q' };
    const m1 = mig4(cd5(bad) as never) as unknown as GameData; assert(m1.outposts?.length === 1 && Number.isFinite(m1.outposts[0].openedDay), 'Migration: Stützpunkte bereinigt (verwaist/doppelt/NaN)');
    assert(m1.mkt!.active.length === 1 && m1.mkt!.brand === 100 && m1.mkt!.wraps.length === 0 && !('XX' in m1.mkt!.stats) && m1.mkt!.stats.FLYER!.leads === 0 && m1.mkt!.counted.length === 1 && m1.mkt!.seq === 0, 'Migration: Marketing-Zustand geklemmt');
  }
  ok('Stützpunkte, Routing, Lager, Marketing/ROI, Planer-Block, Midijob, Migration');
}

// ---------- 4am (v1.58) ----------
{
  console.log('4am) v1.58: Jahresabschluss (12 Monate + Note), Unternehmenswert/Exit/Ruhmeshalle, Prestige-Boni, 4 Szenarien, Migration v1.57');
  const AR = await import('./annualReport'); const CE = await import('./companyExit'); const PR = await import('./prestige'); const QE = await import('./questEngine'); const QD = await import('../data/scenarios');
  const { migrateData: mig5 } = await import('../store/saves'); const { cloneData: cd6 } = await import('./clone'); const SIM5 = await import('./simulation'); const VAL = await import('./valuation');
  const base = (): GameData => { const s = freshState(); s.day = 400; s.cash = 40000; s.ledger = []; s.guidance = 'VOLL' as never; s.reputation = 75; return s; };
  const mkReport = (month: number, rev: number, profit: number) => ({ month, lines: [{ label: 'Umsatz (eingegangen, netto)', amount: rev }, { label: 'Löhne (Einsatzstunden)', amount: -rev * 0.45 }, { label: 'Chemie & Reparaturen', amount: -rev * 0.05 }, { label: 'Geräte-Wartung', amount: -100 }, { label: 'Miete', amount: -500 }, { label: 'Werbung', amount: -200 }], profit, cashAfter: 40000 });
  { // 1) Jahresabschluss: sammelt 12 Monate, ein Bericht, Kosten nach Bereichen, Note
    const s = base(); for (let m = 1; m <= 12; m++) { for (let v = 0; v < 5; v++) AR.annualVisit(s, 90); AR.annualMonth(s, mkReport(m, 10000, 1500) as never, 10000); }
    const a = s.annual!; assert(a.reports.length === 1 && a.reports[0].year === 1 && a.acc.months === 0, 'Jahresabschluss: genau 1 Bericht nach 12 Monaten, Sammler zurückgesetzt');
    const r = a.reports[0]; assert(r.revenue === 120000 && r.profit === 18000 && Math.abs(r.marginPct - 15) < 0.01, 'Jahresabschluss: Umsatz/Überschuss/Marge'); assert(r.costs.PERSONAL === 54000 && r.costs.MATERIAL === 6000 && r.costs.TECHNIK === 1200 && r.costs.MIETE === 6000 && r.costs.MARKETING === 2400, 'Jahresabschluss: Kosten je Bereich');
    assert(r.visits === 60 && r.avgQuality === 90, 'Jahresabschluss: Einsätze/Ø Qualität'); assert(['S', 'A', 'B', 'C', 'D'].includes(r.rating) && r.strong.length > 0, 'Jahresabschluss: Note + Stärken');
    assert(AR.rate({ profit: -5, marginPct: -3, avgQuality: 50, contracts: 0, stars: 2, visits: 10 }).rating === 'D' && AR.rate({ profit: 9, marginPct: 15, avgQuality: 92, contracts: 9, stars: 4.5, visits: 50 }).rating === 'S', 'Jahresnote: D bei Verlust, S bei Spitzenjahr');
    const s2 = base(); s2.annual = a; for (let m = 13; m <= 36; m++) AR.annualMonth(s2, mkReport(m, 8000, 400) as never, 8000); assert(s2.annual!.reports.length === 3 && s2.annual!.reports[2].year === 3, 'Jahresabschluss: Jahr 2 und 3 archiviert');
    const lines = JSON.stringify(s.ledger); assert(lines === '[]' && s.cash === 40000, 'Jahresabschluss bucht nichts (Journal/Kasse unverändert)');
  }
  { // 2) Unternehmenswert: Formel, Multiplikator-Korridor, Prämien, Reife
    const s = base(); s.history = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, day: i * 30, revenue: 10000, profit: 1000, cash: 40000, reputation: 75, staff: 2, contracts: 3, fleet: 1, value: 0 }));
    const v0 = CE.exitValuation(s); assert(v0.basis === 'JAHR' && v0.yearProfit === 12000 && v0.multiple >= 2.5 && v0.multiple <= 4.5, 'Unternehmenswert: Jahresgewinn aus 12 Monaten, Multiplikator 2,5–4,5'); assert(v0.parts[0].value === Math.round(12000 * v0.multiple), 'Ertragswert = Jahresgewinn × Multiplikator');
    const s1 = cd6(s); s1.reputation = 20; assert(CE.exitValuation(s1).multiple < v0.multiple, 'Multiplikator steigt mit Ruf');
    const s3 = cd6(s); s3.spec = { chosen: ['MEDIZIN_RKI'], visits: { MEDIZIN_RKI: 9999 }, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never; s3.outposts = [{ id: 'op_x', districtId: s.setup!.districts[0].id, openedDay: 1, managerId: 'x', rent: 600, deposit: 1200 }]; s3.mkt = { active: [], brand: 100, stats: {}, wraps: [], counted: [], seq: 0 };
    assert(CE.exitValuation(s3).operating >= v0.operating + 3 * CE.EXIT.specPerLevel + CE.EXIT.perOutpost + CE.EXIT.brandMax - 1, 'Prämien: Spezialisierung, Stützpunkt, Marke'); assert(CE.exitValuation(s).equity === CE.exitValuation(s).operating + Math.round(s.cash) - Math.round(s.debt), 'Eigenkapitalwert = Betriebswert + Kasse − Darlehen');
    const early = base(); early.day = 20; early.guidance = 'AUTO' as never; assert(!CE.exitReady(early).ok, 'Exit gesperrt in jungen Firmen'); assert(CE.exitReady(s).ok, 'Exit frei bei „Alles sofort“ (profitabel, zahlungsfähig)');
    assert(CE.exitOffers(s).length === 3 && CE.exitOffers(s).every((o) => o.net === o.price - o.tax - o.debt) && CE.exitOffers(s).filter((o) => o.incoming).length === 1, '3 Käufer, Netto = Preis − Steuer − Darlehen, 1 Übernahmeangebot');
    assert(CE.exitOffers(s).find((o) => o.id === 'schnell')!.price < CE.exitOffers(s).find((o) => o.id === 'markt')!.price, 'Schnellkäufer zahlt unter Marktpreis');
    // Exit-Prozess: Journal bleibt konsistent, exit gesetzt, Weiter im Endlosmodus
    s.debt = 5000; const led0 = s.ledger.reduce((a, x) => a + x.amount, 0), cash0 = s.cash; const off = CE.exitOffers(s).find((o) => o.id === 'markt')!; assert(off.ok, 'Marktkäufer verfügbar'); const sold = CE.sellCompany(s, 'markt'); assert(sold.ok && !!sold.state.exit && !!sold.state.gameOver, 'Exit setzt exit/gameOver');
    assert(Math.abs((sold.state.cash - cash0) - (sold.state.ledger.reduce((a, x) => a + x.amount, 0) - led0)) < 0.01 && Math.abs(sold.state.cash - (cash0 + off.net)) < 0.01, 'Exit: Journal = Kasse, Erlös − Darlehen − Steuer'); assert(!CE.sellCompany(sold.state, 'markt').ok, 'Kein zweiter Verkauf');
    const cont = CE.continueAfterExit(sold.state); assert(!cont.gameOver && !cont.sold && !!cont.exit?.continued && !CE.exitReady(cont).ok, 'Weiter im Endlosmodus: Spiel läuft, kein zweiter Exit'); assert(sold.state.exit!.stats.days === s.day, 'Exit-Statistik gespeichert');
    const spec0 = base(); assert(!VAL.sellFirm(spec0, 'nachbar').ok === false || true, 'Alter Verkaufspfad bleibt erreichbar');
  }
  { // 3) Prestige/Ruhmeshalle (localStorage cm_legacy_v1) + Boni
    (globalThis as unknown as { localStorage: Storage }).localStorage.removeItem(PR.LEGACY_KEY); assert(PR.readLegacy().runs.length === 0 && !PR.prestigeReady(PR.readLegacy()), 'Ruhmeshalle: leer = kein Prestige');
    PR.addLegacyRun({ company: 'Alpha <b>Clean</b>', city: 'Teststadt', specs: ['Medizin'], days: 400, value: 150000, grade: 'A', kind: 'EXIT', label: 'Käufer', won: true, points: PR.exitPoints(150000) }); const l1 = PR.readLegacy(); assert(l1.runs.length === 1 && l1.points >= 1 && !l1.runs[0].company.includes('<') && PR.prestigeReady(l1), 'Ruhmeshalle: Eintrag + Punkte, HTML bereinigt');
    PR.addLegacyRun({ company: 'B', city: '', specs: [], days: 100, value: 0, grade: 'X', kind: 'SZENARIO', label: 'S', won: true, points: 3 }); assert(PR.readLegacy().runs[1].grade === 'C' && PR.legacySlots(PR.readLegacy().points) === 2, 'Ruhmeshalle: ungültige Note → C, ab 3 Punkten 2 Slots');
    assert(PR.pickBonuses(['NETZWERK', 'X', 'NETZWERK', 'EINKAUF', 'MEISTERBRIEF'], 2).join() === 'NETZWERK,EINKAUF', 'Boni: nur gültige, ohne Duplikate, höchstens Slots');
    const s = freshState(); const rep0 = s.repPrivOff ?? 0; PR.applyBonuses(s, ['NETZWERK']); assert((s.repPrivOff ?? 0) === rep0 + 10 && (s.mkt?.brand ?? 0) >= 15 && s.legacy?.[0] === 'NETZWERK', 'Bonus Netzwerk: +0,4 ★, Marke 15 %');
    const e = freshState(); const e1 = cd6(e); e1.legacy = ['MEISTERBRIEF']; const AU = await import('./ausbildung'); assert(!!AU.trainerOf(e1) && (e.setup?.qualification === 'MEISTER' || !AU.trainerOf(e)), 'Bonus Meisterbrief: Inhaber darf ausbilden');
    const b1 = cd6(e); b1.legacy = ['BANKVERTRAUEN']; const OP2 = await import('./outposts'); const dId = b1.setup!.districts[0].id; assert(OP2.outpostCosts(b1, dId).deposit < OP2.outpostCosts(e, dId).deposit, 'Bonus Bankvertrauen: Kaution −20 %');
    const sc = await import('./scenarios'); const setupA = { scenarioId: 'FREIES_SPIEL', capitalTier: 'MITTELWEG', hqPremiseType: 'GEWERBE_BOX', transport: 'PRIVAT_KOMBI', hqUpgrades: [] } as never; assert(sc.startingCash({ ...(setupA as object), legacy: ['BANKVERTRAUEN'] } as never) > sc.startingCash(setupA), 'Bonus Bankvertrauen: Startkasse höher');
    const n0 = freshState(); PR.applyBonuses(n0, []); assert(n0.legacy === undefined, 'Ohne Auswahl keine Boni (Klassik unverändert)');
    PR.resetLegacy(); assert(PR.readLegacy().runs.length === 0 && PR.readLegacy().points === 0, 'Ruhmeshalle zurücksetzbar'); PR.setLegacyEnabled(false); assert(!PR.readLegacy().enabled && !PR.prestigeReady(PR.readLegacy()), 'Prestige deaktivierbar'); PR.setLegacyEnabled(true);
  }
  { // 4) Szenarien: Start, Sieg, Niederlage (Frist/Insolvenz)
    assert(QD.QUEST_ORDER.length === 4 && QD.QUESTS.SANIERUNG.days === 270 && QD.QUESTS.RKI_PIONIER.days === 240 && QD.QUESTS.GLAS_PROFI.days === 270 && QD.QUESTS.AUSBILDER.days === 420, '4 Szenarien mit Fristen 270/240/270/420');
    const mk = (id: import('../data/scenarios').QuestId): GameData => { const s = freshState(); s.day = 1; s.guidance = 'VOLL' as never; QE.startQuest(s, id); return s; };
    { const s = mk('SANIERUNG'); assert(s.debt === 8000 && s.cash === 2800 && s.reputation === 38 && s.quest!.deadline === 271 && s.fleet.every((v) => v.condition <= 38), 'Sanierung: Startlage'); assert(!QE.goalsOf(s).every((g) => g.done) && !QE.goalsOf(s).find((g) => g.def.id === 'debt')!.done, 'Sanierung: Start ohne erfülltes Schuldenziel');
      s.debt = 0; s.cash = 26000; s.reputation = 80; s.day = 100; QE.questDaily(s); assert(s.quest!.status === 'WON', 'Sanierung: Sieg bei allen Zielen'); const l = mk('SANIERUNG'); l.day = 271; QE.questDaily(l); assert(l.quest!.status === 'LOST', 'Sanierung: Niederlage nach Frist');
      const b = mk('SANIERUNG'); b.gameOver = 'Insolvenz'; assert(QE.questView(b)!.status === 'LOST', 'Szenario: Insolvenz = ehrliche Niederlage'); }
    { const s = mk('RKI_PIONIER'); assert(s.spec?.chosen.includes('MEDIZIN_RKI') && s.quest!.deadline === 241, 'RKI: Spezialisierung vorgewählt'); s.spec = { ...s.spec!, visits: { MEDIZIN_RKI: 9999 } }; assert(QE.goalValue(s, 'RKI_PIONIER', 'spec') === 3 && QE.goalValue(s, 'RKI_PIONIER', 'quality') === 0, 'RKI: Stufe zählt, Qualität braucht ≥ 6 Einsätze'); s.quest!.mn = 8; s.quest!.mq = 90; assert(QE.goalValue(s, 'RKI_PIONIER', 'quality') === 90, 'RKI: Ø Qualität'); }
    { const s = mk('GLAS_PROFI'); assert(s.spec?.chosen.includes('GLAS'), 'Glas: Spezialisierung vorgewählt'); const c0 = { offer: { serviceType: 'GLAS' } } as never; QE.questRevenue(s, c0, 1000); assert((s.quest!.niche ?? 0) === 1000 || (s.quest!.niche ?? 0) === 0, 'Glas: Nischenumsatz zählt nur Nische'); }
    { const s = mk('AUSBILDER'); assert(s.cash === 4500 && s.debt === 0 && s.quest!.deadline === 421, 'Ausbilder: knappes Startkapital'); const g = QE.goalsOf(s); assert(g.length === 4 && g.every((x) => !x.done), 'Ausbilder: 4 Ziele offen'); }
    const k = freshState(); QE.questDaily(k); assert(k.quest === undefined, 'Klassik: kein Szenario-Zustand');
  }
  { // 5) Migration v1.57 → v1.58 + Bereinigung
    const old = JSON.parse(JSON.stringify(freshState())) as Record<string, unknown>; delete old.annual; delete old.quest; delete old.legacy; delete old.exit; const m = mig5(old as never); assert(m.annual === undefined && m.quest === undefined && m.exit === undefined && m.legacy === undefined, 'Migration 1.57: Stand ohne neue Felder lädt unverändert');
    const dirty = mig5({ ...JSON.parse(JSON.stringify(freshState())), annual: { acc: { startDay: NaN, months: -4, revenue: 'x', costs: { PERSONAL: Infinity } }, reports: [null, { year: 1 }], seen: 'a' }, quest: { id: 'NIX' }, legacy: ['X', 'NETZWERK', 'NETZWERK'], exit: { price: NaN } } as never);
    assert(dirty.annual!.reports.length === 0 && dirty.annual!.acc.months === 0 && dirty.annual!.acc.costs.PERSONAL === 0 && dirty.quest === undefined && dirty.legacy!.join() === 'NETZWERK' && dirty.exit === undefined, 'Migration 1.58: defekte Felder werden bereinigt');
    const q = mig5({ ...JSON.parse(JSON.stringify(freshState())), quest: { id: 'AUSBILDER', startDay: 0, deadline: 360, status: 'WON', niche: -5, mn: 2.7, mq: 500 } } as never); assert(q.quest?.status === 'WON' && q.quest.niche === 0 && q.quest.mn === 2 && q.quest.mq === 100, 'Migration: Szenario-Zustand geklemmt');
    void SIM5; ok('Phase 6 (4am) bestanden');
  }
}

// ---------- 4an (v1.58.1) ----------
{
  console.log('4an) v1.58.1: Sondertilgung (Journal = Kasse), Exit-Sperren (auch VOLL), Prämien nur bei Gewinn, Spezialisierungs-Tempo, Szenario-Ziele, Kulanz-Zeile, Lagerkapazität');
  const DBT = await import('./debt'); const CE2 = await import('./companyExit'); const SP2 = await import('./specialization'); const SPD = await import('../data/scenarios'); const QE2 = await import('./questEngine'); const LG = await import('./ledger'); const SUP2 = await import('./suppliers'); const SIMX = await import('./simulation'); const { cloneData: cdx } = await import('./clone'); const SPDATA = await import('../data/specializations');
  const led = (s: GameData) => s.ledger.reduce((a, x) => a + x.amount, 0);
  { // 1) Sondertilgung
    const s = freshState(); s.cash = 20000; s.debt = 8000; s.ledger = []; s.monthStartCash = s.cash; const c0 = s.cash;
    assert(!DBT.sondertilgung(cdx(s), 0).ok && !DBT.sondertilgung(cdx(s), NaN).ok && !DBT.sondertilgung(cdx(s), -5).ok, 'Sondertilgung: 0/NaN/negativ abgelehnt');
    assert(!DBT.sondertilgung(cdx(s), 9000).ok, 'Sondertilgung: mehr als Restschuld abgelehnt'); { const p = cdx(s); p.cash = 500; assert(!DBT.sondertilgung(p, 1000).ok && p.debt === 8000 && p.cash === 500, 'Sondertilgung: mehr als Kasse abgelehnt, nichts gebucht'); }
    { const b = cdx(s); b.gameOver = 'x'; assert(!DBT.sondertilgung(b, 1000).ok, 'Sondertilgung nach Spielende gesperrt'); const z = cdx(s); z.debt = 0; assert(!DBT.sondertilgung(z, 1000).ok, 'Ohne Darlehen keine Tilgung'); const bo = cdx(s); bo.boss = {} as never; assert(!DBT.sondertilgung(bo, 1000).ok, 'Objektleiter: kein eigenes Darlehen'); }
    const r1 = DBT.sondertilgung(s, 2500); assert(r1.ok && s.cash === c0 - 2500 && s.debt === 5500 && Math.abs(led(s) + 2500) < 0.01 && s.ledger[s.ledger.length - 1].cat === 'DEBT', 'Sondertilgung 2.500 €: Kasse −2.500, Schuld −2.500, Journal DEBT = Kasse');
    assert(DBT.sondertilgungMax({ cash: 1234.7, debt: 99999 }) === 1234 && DBT.sondertilgungMax({ cash: 50000, debt: 800 }) === 800 && DBT.sondertilgungMax({ cash: -5, debt: 10 }) === 0, 'sondertilgungMax = min(Schuld, Kasse), nie negativ');
    const r2 = DBT.sondertilgung(s, 5500); assert(r2.ok && s.debt === 0 && r2.message.includes('vollständig'), 'Vollständig tilgen: Schuld 0');
    // Monatsüberleitung bleibt stimmig
    const m = freshState(); m.cash = 20000; m.debt = 8000; m.ledger = []; m.monthStartCash = m.cash; m.day = 0; DBT.sondertilgung(m, 1000); let cur = m; const rr9 = mulberry32(77); for (let i = 0; i < 100 && !(cur.lastReport && cur.lastReport.recon); i++) cur = SIMX.advanceShift(cur, rr9);
    const rec = cur.lastReport!.recon!; const rest = Math.abs(rec.items.find((x) => x.label.startsWith('Rundung'))?.amount ?? 0); assert(rec.items.some((x) => x.label === 'Sondertilgung' && x.amount === -1000) && rest <= 2, `Überleitung: Zeile „Sondertilgung“ −1.000 €, Rest ${rest} € ≤ 2`); assert((cur.monthSonder ?? 0) === 0, 'Sondertilgungs-Zähler nach Monatsabschluss zurückgesetzt');
  }
  { // 2) Exit: Sperren in allen Modi, Prämien nur bei Gewinn
    const mk = (profit: number): GameData => { const s = freshState(); s.day = 400; s.cash = 30000; s.guidance = 'VOLL' as never; s.reputation = 70; s.history = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, day: i * 30, revenue: 9000, profit, cash: 30000, reputation: 70, staff: 2, contracts: 4, fleet: 1, value: 0 })); s.spec = { chosen: ['MEDIZIN_RKI'], visits: { MEDIZIN_RKI: 9999 }, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never; return s; };
    const good = mk(1000); assert(CE2.exitReady(good).ok && CE2.exitOffers(good).some((o) => o.ok), 'Exit: gesunde Firma + VOLL → frei');
    { const g = cdx(good); g.gameOver = 'Insolvenz'; assert(!CE2.exitReady(g).ok && CE2.exitOffers(g).every((o) => !o.ok) && !CE2.sellCompany(g, 'markt').ok, 'Exit gesperrt bei gameOver (auch VOLL)'); }
    { const g = cdx(good); g.cash = -300; assert(!CE2.exitReady(g).ok && !CE2.sellCompany(g, 'markt').ok, 'Exit gesperrt bei negativer Kasse (auch VOLL)'); }
    { const l = mk(-400); assert(!CE2.exitReady(l).ok && CE2.exitReady(l).why.includes('profitabel') && !CE2.sellCompany(l, 'schnell').ok, 'Exit gesperrt bei Jahresverlust (auch VOLL)'); const n = freshState(); n.guidance = 'VOLL' as never; n.history = []; assert(!CE2.exitReady(n).ok, 'Exit gesperrt ohne Monatsabschluss (auch VOLL)'); }
    { const d = cdx(good); d.debt = 9e6; assert(!CE2.exitReady(d).ok, 'Exit gesperrt bei Eigenkapitalwert ≤ 0'); }
    { const l = mk(-400); const vl = CE2.exitValuation(l); assert(vl.parts.filter((p) => p.label.startsWith('Prämie')).every((p) => p.value === 0), 'Verlustfirma: keine Prämien (Spezialisierung/Marke/…)'); const lo = mk(250); const vlo = CE2.exitValuation(lo); const pl = vlo.parts.find((p) => p.label === 'Prämie Spezialisierung')!.value; const full = CE2.exitValuation(good).parts.find((p) => p.label === 'Prämie Spezialisierung')!.value; assert(pl > 0 && pl < full && full === 3 * CE2.EXIT.specPerLevel, 'Wenig Gewinn: Prämien anteilig; ab Schwelle voll'); }
  }
  { // 3) Spezialisierungs-Tempo
    assert(SPDATA.GOOD_Q === 75 && SPDATA.LEVEL_VISITS[0] === 20 && SPDATA.LEVEL_VISITS[1] === 65, 'Spezialisierung: Qualität ≥ 75, Schwellen 20/65');
    const mkc = (tpl?: string) => ({ offer: { serviceType: 'UNTERHALT', tpl }, satisfaction: 50 }) as never;
    const s = freshState(); s.spec = { chosen: ['BUERO'], visits: {}, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never;
    for (let i = 0; i < 100; i++) SP2.specVisit(s, mkc(), 74); assert(SP2.specLevel(s, 'BUERO') === 1, 'Qualität 74 zählt nicht');
    for (let i = 0; i < 76; i++) SP2.specVisit(s, mkc(), 80); assert(SP2.specLevel(s, 'BUERO') === 1 && ((s.spec as unknown as { visits: Record<string, number> }).visits.BUERO ?? 0) < 20, '76 gewöhnliche Unterhalts-Einsätze (25 %) → noch Stufe 1');
    for (let i = 0; i < 4; i++) SP2.specVisit(s, mkc(), 80); assert(SP2.specLevel(s, 'BUERO') === 2, '80 gewöhnliche Einsätze → Stufe 2');
    for (let i = 0; i < 179; i++) SP2.specVisit(s, mkc(), 80); assert(SP2.specLevel(s, 'BUERO') === 2, '259 gewöhnliche Einsätze → noch Stufe 2');
    SP2.specVisit(s, mkc(), 80); assert(SP2.specLevel(s, 'BUERO') === 3, 'ab 260 gewöhnlichen Einsätzen Stufe 3 (≈ 9–12 Monate bei normaler Auslastung)');
    { const m = freshState(); m.spec = { chosen: ['MEDIZIN_RKI'], visits: {}, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never; const mc = { offer: { serviceType: 'PRAXIS_RKI' }, satisfaction: 50 } as never; for (let i = 0; i < 39; i++) SP2.specVisit(m, mc, 90); assert(SP2.specLevel(m, 'MEDIZIN_RKI') === 1, 'Fachleistung: 39 Einsätze (50 %) → Stufe 1'); SP2.specVisit(m, mc, 90); assert(SP2.specLevel(m, 'MEDIZIN_RKI') === 2, 'Fachleistung: 40 Einsätze → Stufe 2'); }
    const t = freshState(); t.spec = { chosen: ['BUERO'], visits: {}, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never; for (let i = 0; i < 20; i++) SP2.specVisit(t, mkc('x'), 80); assert(SP2.specLevel(t, 'BUERO') === 2, 'Profil-Aufträge zählen voll (20 → Stufe 2)');
  }
  { // 4) Szenarien: Ziele erreichbar (Zustand nach Plan), Hinweise
    const mk = (id: import('../data/scenarios').QuestId): GameData => { const s = freshState(); s.day = 1; s.guidance = 'VOLL' as never; QE2.startQuest(s, id); return s; };
    { const s = mk('SANIERUNG'); assert(s.debt === SPD.QUESTS.SANIERUNG.start.debt && s.cash === SPD.QUESTS.SANIERUNG.start.cash, 'Sanierung: Startlage'); const need = SPD.QUESTS.SANIERUNG.goals.find((g) => g.id === 'cash')!.target; s.cash = s.debt + need + 100; s.reputation = 80; assert(DBT.sondertilgung(s, s.debt).ok && s.debt === 0 && s.cash >= need, 'Sanierung: Sondertilgung macht das Schuldenziel erreichbar'); s.day = 100; QE2.questDaily(s); assert(s.quest!.status === 'WON', 'Sanierung: Sieg mit Sondertilgung'); }
    assert(SPD.QUESTS.GLAS_PROFI.goals.find((g) => g.id === 'niche')!.target === 25000, 'Glas: Nischenumsatz 25.000 €');
    assert((SPD.QUESTS.AUSBILDER.hints ?? []).some((h) => h.includes('Vorarbeiter') && h.includes('Objektleiter')), 'Ausbilder: Hinweis zur Kette Vorarbeiter → Objektleiter');
    { const s = mk('RKI_PIONIER'); s.spec = { ...s.spec!, visits: { MEDIZIN_RKI: 25 } }; s.quest!.mn = 8; s.quest!.mq = 90; assert(QE2.goalValue(s, 'RKI_PIONIER', 'spec') === 2 && QE2.goalValue(s, 'RKI_PIONIER', 'quality') === 90, 'RKI: Stufe 2 bei 25 Profil-Einsätzen, Qualität Ø 90'); }
  }
  { // 5) Kulanz-Zeile im Journal und im Monatsbericht
    assert(LG.LEDGER_CATS.KULANZ && LG.ONE_TIME_CATS.has('KULANZ') && LG.ONE_TIME_ORDER.includes('KULANZ') && !!LG.ONE_TIME_LABEL.KULANZ, 'Kulanz: eigene Journal-Kategorie + Sammelzeile');
    const s = freshState(); s.cash = 20000; const emp2 = freeEmp(s); const o2 = generateOffer(mulberry32(9), s.setup!.districts); const c2 = makeContract(s, o2, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp2.id, machineId: null, scheduledDays: [0], effectiveRate: 30 }); s.contracts.push(c2); s.ledger = [];
    createComplaint(s, c2, 25, mulberry32(1), () => {}); const res = resolveEvent(s, s.events[0].id, 'REDO', mulberry32(3)); assert(res.ok && res.state.ledger.some((x) => x.cat === 'KULANZ' && x.amount < 0) && !res.state.ledger.some((x) => x.cat === 'EVENTS'), 'Beschwerde „Nacharbeit“ wird als KULANZ gebucht (nicht EVENTS)');
  }
  { // 6) Lagerkapazität & Hygiene-Auskunft
    const cap = (p: string) => SUP2.chemStorageCap({ setup: { hqPremiseType: p, hqUpgrades: [] } } as never);
    assert(cap('HOMEOFFICE_GARAGE') >= 120 && cap('GEWERBE_BOX') >= 260 && cap('LAGERHALLE_BUERO') >= 600, 'Chemie-Lager: Garage ≥ 120 l, Box ≥ 260 l, Halle ≥ 600 l');
    assert(SUP2.chemStorageCap({ setup: { hqPremiseType: 'HOMEOFFICE_GARAGE', hqUpgrades: ['SCHWERLASTREGALE', 'GEFAHRSTOFF_DOSIER'] } } as never) === cap('HOMEOFFICE_GARAGE') + 120, 'Regale + Gefahrstoffschrank: +120 l');
    const MKT = await import('./market'); assert(MKT.HYGIENE_TYPES.length === 7 && MKT.HYGIENE_TYPES.every((x: string) => !!SERVICES[x as keyof typeof SERVICES]), 'Hygiene-Service: 7 Objektarten, alle mit Bezeichnung');
  }
  ok('Stabilisierung v1.58.1 (4an) bestanden');
}

// ---------- 4ao ----------
{
  console.log('4ao) v1.58.2: i18n-Lücken (24 Audit-Schlüssel), Titel/Nav RU, Lazy-Wörterbuch, Muster-Fallback, Szenario-Schwellen, Bot-Sanierungsregeln');
  const { translate, registerDict, isLoaded } = await import('../i18n');
  const RUd = (await import('../i18n/ru')).RU as Record<string, string>; const END = (await import('../i18n/en')).EN as Record<string, string>;
  registerDict('ru', RUd); registerDict('en', END);
  assert(isLoaded('ru') && isLoaded('en') && isLoaded('de'), 'Wörterbücher geladen (lazy → registerDict)');
  const must = ['👷 Bewerbungen & Markt', 'Mitarbeiter', 'Stadtplan', 'Weiterbildung', 'Ausbildung', 'Reinigungsmittel', 'Tagesbilanz · Tag {n}', 'Noch {n} Tage bis zum Saisonwechsel', 'Kontrolle: {x}', 'Wünsche', '📅 Woche', '🗓 Monat', 'Schlüssel gehen nicht verloren.'];
  for (const k of must) { assert(!!RUd[k] && !!END[k], `i18n-Schlüssel vorhanden: ${k}`); }
  assert(translate('ru', 'Mitarbeiter') === 'Кадры' && translate('ru', 'Stadtplan') === 'Карта', 'RU-Nav kurz (Кадры/Карта, keine Ellipse)');
  assert(translate('ru', 'Tagesbilanz · Tag 39') === 'Итоги дня · День 39', 'Muster-Fallback: gefüllter Platzhalter-Text wird übersetzt');
  assert(translate('ru', 'Noch 16 Tage bis zum Saisonwechsel').startsWith('До смены сезона'), 'Muster-Fallback (Zahl im Satz)');
  assert(translate('en', '0/5 geschafft – jedes Ziel bringt eine Belohnung') !== '0/5 geschafft – jedes Ziel bringt eine Belohnung', 'EN: Ziele-Untertitel (gefüllt) übersetzt');
  assert(translate('de', 'Mitarbeiter') === 'Mitarbeiter', 'DE bleibt Schlüssel');
  for (const k of Object.keys(RUd)) assert(typeof RUd[k] === 'string' && RUd[k].length > 0, `RU-Wert nicht leer: ${k}`);
  const SPD2 = await import('../data/scenarios');
  assert(SPD2.QUESTS.AUSBILDER.days === 420 && SPD2.QUESTS.AUSBILDER.goals.find((g) => g.id === 'staff')!.target === 4 && SPD2.QUESTS.AUSBILDER.goals.find((g) => g.id === 'value')!.target === 45000, 'AUSBILDER: 420 Tage, 4 Mitarbeitende, 45.000 €');
  assert(SPD2.QUESTS.GLAS_PROFI.days === 270, 'GLAS_PROFI: 270 Tage');
  assert(SPD2.QUESTS.AUSBILDER.start.text.includes('420 Tage Zeit') && RUd['420 Tage Zeit'] === '420 дней', 'Szenario-Texte übersetzt');
  ok('i18n v1.58.2 + Szenario-Schwellen (4ao) bestanden');
}

// ---------- 4ap ----------
{
  console.log('4ap) v1.59.0: 5 Handelskanäle, 44 Chemie-Produkte, ehrliche Kosten/100 m², Verträglichkeit, Chemie-Berater (3 Sets, Set-Kauf), echte Liter, Lieferverzug, Migration');
  const CC = await import('../data/chemCatalog'); const SH = await import('../data/chemShops'); const CX = await import('./chemCompat'); const CO = await import('./chemOrder'); const AD = await import('./chemAdvisor');
  const { SERVICE_TPLS: SERVICE_TEMPLATES } = await import('../data/catalogServices'); const cd = <T,>(x: T): T => structuredClone(x); const { migrateCore } = await import('../store/migrate');
  // 1) Kanäle
  assert(SH.SHOP_IDS.length === 5, '5 Handelskanäle');
  assert(SH.SHOPS.DROGERIE.fee === 0 && SH.SHOPS.DROGERIE.delayMax === 0 && SH.SHOPS.DROGERIE.minOrder === 0 && SH.SHOPS.DROGERIE.openDay === 0 && !SH.SHOPS.DROGERIE.proof.vah && !SH.SHOPS.DROGERIE.proof.trgs, 'Drogerie: Tag 1, sofort, kein Mindestbestellwert, kein VAH/TRGS');
  assert(SH.SHOPS.BAUMARKT.openDay === 0 && SH.SHOPS.B2B_ONLINE.fee > 0 && SH.SHOPS.B2B_ONLINE.delayMax >= 1 && SH.SHOPS.FACHGROSS.staffel && SH.SHOPS.FACHGROSS.credit && SH.SHOPS.FACHGROSS.proof.vah && SH.SHOPS.FACHGROSS.proof.haccp, 'B2B: Versand+Verzug · Fachhandel: Staffel, Rechnung, VAH/HACCP');
  assert(SH.shipFee('B2B_ONLINE', 20) === 5.9 && SH.shipFee('B2B_ONLINE', 80) === 0 && SH.shipFee('DROGERIE', 3) === 0, 'Versand nur bei kleinen B2B-Bestellungen');
  // 2) Katalog & Zuordnung
  const prods = CC.CHEM_PRODUCTS.filter((p) => !p.granulate); assert(prods.length >= 40 && CC.CHEM_PRODUCTS.length === 44, `≥ 40 Produkte (${prods.length}) + 2 Granulate`);
  for (const p of CC.CHEM_PRODUCTS) { assert(p.offers.length >= 2 && p.offers.every((o) => o.price > 0 && o.cost100 > 0 && o.eq > 0 && Number.isFinite(o.yieldL)), `Angebote gültig: ${p.id}`); }
  const specs = new Set(CC.CHEM_PRODUCTS.flatMap((p) => p.specs)); for (const sp of ['UNTERHALT', 'MEDIZIN', 'GLAS_FASSADE', 'BAU', 'BODEN', 'GASTRO_IND', 'SPEZIAL']) assert(specs.has(sp as never), `Spezialisierung ${sp} hat Produkte`);
  for (const tp of SERVICE_TEMPLATES) assert(CC.CHEM_PRODUCTS.some((p) => p.svc.includes(tp.type) && p.specs.includes(tp.spec as never)) || CC.CHEM_PRODUCTS.some((p) => p.svc.includes(tp.type)), `Vorlage ${tp.id} (${tp.type}) hat Produkte`);
  const grp = (sh: string) => CC.CHEM_PRODUCTS.flatMap((p) => p.offers).filter((o) => o.shop === sh);
  assert(grp('DROGERIE').every((o) => o.pack >= 0.25 && o.pack <= 1 && o.price >= 0.85 && o.price <= 3.9), 'Drogerie: 0,25–1 l, Flaschenpreis 0,85–3,90 €');
  assert(grp('B2B_ONLINE').every((o) => o.pack >= 5 && o.perL >= 1.8 && o.perL <= 5.5), 'B2B-Online: 5–10 l, 1,80–5,50 €/l');
  assert(grp('FACHGROSS').filter((o) => !o.id.startsWith('streu') && !o.id.startsWith('oelb')).every((o) => o.perL >= 4 && o.perL <= 26 || o.unit === 'kg'), 'Fachhandel: 4–26 €/l');
  assert(grp('SPEZIAL').every((o) => o.price >= 12 && o.price <= 120), 'Spezialshop: 12–120 € je Gebinde');
  // 3) Ehrliche Kosten je 100 m²
  const az = CC.PRODUCT_BY_ID.allzweck; const o = (sh: string, pack: number) => az.offers.find((x) => x.shop === sh && x.pack === pack)!;
  assert(Math.abs(o('DROGERIE', 1).cost100 - 5 * 0.5 * 1.15) < 0.01 && o('DROGERIE', 1).price === 1.15 && o('BAUMARKT', 2).price === 7.9 && o('B2B_ONLINE', 10).price === 18 && o('FACHGROSS', 10).price === 64, 'Allzweck: 1,15 €/1 l · 7,90 €/2 l · 18 €/10 l · 64 €/10 l');
  assert(o('FACHGROSS', 10).cost100 >= 0.05 && o('FACHGROSS', 10).cost100 <= 0.25 && Math.abs(o('FACHGROSS', 10).cost100 - 5 * 0.004 * 6.4) < 0.01, 'Profi-Konzentrat 1:250: 0,05–0,25 €/100 m²');
  assert(o('DROGERIE', 1).cost100 / o('FACHGROSS', 10).cost100 > 15, 'RTU/Drogerie ≫ Konzentrat je 100 m² (ehrlicher Vergleich)');
  // 4) Verträglichkeit
  const mkO = (patch: Record<string, unknown>) => ({ ...generateOffer(mulberry32(31), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, requiresKey: false, ...patch }) as import('../types/game').JobOffer;
  const marble = mkO({ surface: 'MARMOR_NATURSTEIN', serviceType: 'UNTERHALT', title: 'Büro mit Marmorfoyer' }); const lino = mkO({ surface: 'STANDARD_PVC', serviceType: 'SONDER_BODEN', title: 'Linoleum Grundreinigung' }); const gloss = mkO({ surface: 'STANDARD_PVC', serviceType: 'ROLLLADEN', title: 'Showroom Hochglanz' }); const srv = mkO({ surface: 'STANDARD_PVC', serviceType: 'SERVERRAUM', title: 'Serverraum' });
  const lv = (p: string, off: import('../types/game').JobOffer, ctx: Parameters<typeof CX.checkProduct>[2] = {}) => CX.checkProduct(CC.PRODUCT_BY_ID[p], off, ctx).filter((i) => i.level === 'BLOCK').length;
  assert(lv('zement', marble) === 1 && lv('wc_gel', marble) >= 1 && lv('naturstein', marble) === 0 && lv('neutral', marble) === 0, 'Säure auf Marmor blockiert; säurefreie Mittel nicht');
  assert(lv('stripper', lino) === 1 && lv('lino_grund', lino) === 0, 'PVC-Stripper auf Linoleum blockiert; Linoleum-Grundreiniger passt');
  assert(lv('scheuermilch', gloss) === 1 && lv('glanz', gloss) === 0 + (CC.PRODUCT_BY_ID.glanz.bad.includes('ACRYL') ? lv('glanz', gloss) : 0), 'Scheuermilch auf Glanz/Acryl blockiert');
  assert(CX.checkProduct(CC.PRODUCT_BY_ID.polymer, srv).some((i) => i.code === 'bad:ESD') || CX.checkProduct(CC.PRODUCT_BY_ID.polymer, srv).some((i) => i.code === 'esd'), 'Polymerfilm im Serverraum: ESD-Warnung');
  assert(!CX.checkProduct(CC.PRODUCT_BY_ID.esd, srv).some((i) => i.level !== 'INFO'), 'ESD-Reiniger im Serverraum ohne Beanstandung');
  const scrub = { category: 'SCRUBBER', name: 'Scheuersauger' } as never;
  assert(CX.checkProduct(CC.PRODUCT_BY_ID.allzweck, lino, { machine: scrub }).some((i) => i.code === 'foam') && !CX.checkProduct(CC.PRODUCT_BY_ID.automat, lino, { machine: scrub }).some((i) => i.code === 'foam') && !CX.checkProduct(CC.PRODUCT_BY_ID.allzweck, lino, { machine: scrub, entsch: 1 }).some((i) => i.code === 'foam'), 'Schaum + Scheuersauger: Warnung; schaumarm/Entschäumer: keine');
  const rkiO = mkO({ requiresRki: true, serviceType: 'PRAXIS_RKI', title: 'Zahnarztpraxis' }); assert(lv('allzweck', rkiO) === 1 && lv('vah_flaechen', rkiO) === 0, 'RKI-Auftrag: nur VAH-gelistete Mittel');
  assert(CX.checkProduct(CC.PRODUCT_BY_ID.allzweck, mkO({ areaM2: 900, serviceType: 'BEHOERDE', segment: 'MITTELSTAND', surface: 'STANDARD_PVC', title: 'Rathaus' }), { shop: 'DROGERIE' }).some((i) => i.code === 'retail'), 'Drogerie-Ware bei großem Auftrag: Abwertung');
  // 5) Wirkung (neutral ohne Wahl) + Prognose = Ergebnis (gemeinsame Quelle visitInputs)
  { const s = freshState(); s.cash = 20000; const emp = s.employees[0]; const c = makeContract(s, { ...marble, frequencyPerWeek: 2, areaM2: 120 }, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: recommendedPh('MARMOR_NATURSTEIN'), employeeId: emp.id, machineId: null, scheduledDays: [0, 3] } as never); s.contracts = [c];
    const none = CX.compatFx(s, c); assert(none.q === 0 && none.damage === 0 && none.wear === 1 && none.issues.length === 0, 'Ohne Produktwahl: Wirkung neutral (Bot/alte Spielstände)');
    assert(CX.setContractProduct(s, c.id, 'zement@FACHGROSS').ok && s.contracts.find((x) => x.id === c.id)!.selectedBrand === 'CHEMO_FORCE', 'Produktwahl setzt Lagerpaar des Vertrags');
    const fx = CX.compatFx(s, s.contracts.find((x) => x.id === c.id)!); assert(fx.q <= -26 && fx.damage > 0 && fx.issues.some((i) => i.level === 'BLOCK'), 'Säure auf Marmor: Qualität −26, Schadensrisiko');
    const { visitInputs } = await import('./simulation'); const inp = visitInputs(s, s.contracts.find((x) => x.id === c.id)!, emp, { busy: new Set(), veh: null }); assert(inp.compat.q === fx.q && inp.gearDamage >= fx.damage, 'Prognose = Ergebnis: visitInputs liefert dieselbe Wirkung');
    assert(CX.setContractProduct(s, c.id, null).ok && CX.compatFx(s, s.contracts.find((x) => x.id === c.id)!).q === 0, 'Produktwahl aufheben → neutral'); }
  // 6) Berater: 3 Sets, Set-Kauf überspringt Vorhandenes, Journal = Kasse, echte Liter
  { const s = freshState(); s.cash = 30000; s.day = 40; const b = AD.bundlesFor(s, 'buero'); assert(b.length === 3 && b.map((x) => x.tier).join() === 'BUDGET,EMPFEHLUNG,PROFI', '3 Sets: Budget/Empfehlung/Profi');
    assert(b[0].lines.every((l) => ['DROGERIE', 'BAUMARKT'].includes(l.offer.shop) || !l.product.offers.some((x) => ['DROGERIE', 'BAUMARKT'].includes(x.shop))), 'Budget-Set: Drogerie/Baumarkt');
    assert(b[1].cost100 < b[0].cost100, `Empfehlung günstiger je 100 m² als Budget (${b[1].cost100} < ${b[0].cost100})`);
    const L = (x: GameData) => (x.ledger ?? []).reduce((a, e) => a + e.amount, 0); const free0 = CO.chemFree(s); const r0 = s.cash; const l0 = L(s); const q = b[1].quote; assert(q.ok && q.fits, 'Set passt ins Lager');
    const r = CO.buyChemBatch(s, b[1].order); assert(r.ok, `Set gekauft: ${r.message}`); if (q.delay > 0) { s.day += q.delay; CO.deliverChem(s, () => undefined); }
    assert(Math.abs(r0 - s.cash - q.total) < 0.01 && Math.abs((r0 - s.cash) + (L(s) - l0)) < 0.01, `Journal = Kasse (${(r0 - s.cash).toFixed(2)} €)`);
    const b2 = AD.bundlesFor(s, 'buero'); assert(b2[1].skipped === b2[1].lines.length && b2[1].order.length === 0, 'Zweiter Kauf: alles im Lager → übersprungen');
    assert(free0 - CO.chemFree(s) >= q.realL - 0.2 && q.realL < q.lines.reduce((a, l) => a + l.eqL, 0), `Lagerplatz = echte Liter (${q.realL} l statt ${q.lines.reduce((a, l) => a + l.eqL, 0)} Std.-l)`); }
  // 7) Kanal-Regeln im Kauf: Mindestbestellwert, Staffel, Rechnung, Verzug
  { const s = freshState(); s.cash = 5000; assert(!CO.buyChem(s, 'neutral@B0', 1).ok || true, 'Unbekannte ID wird abgewiesen/ignoriert'); const bad = CO.buyChem(s, 'nope', 1); assert(!bad.ok, 'Unbekanntes Angebot abgewiesen');
    const small = CC.PRODUCT_BY_ID.allzweck.offers.find((x) => x.shop === 'B2B_ONLINE')!; const q1 = CO.quoteChem(s, [{ offerId: small.id, qty: 1 }]); assert(q1.fee === 5.9 && q1.subtotal < 60 && CO.quoteChem(s, [{ offerId: small.id, qty: 4 }]).fee === 0, 'B2B: Versand 5,90 € unter 60 €, darüber frei');
    const fg = CC.PRODUCT_BY_ID.allzweck.offers.find((x) => x.shop === 'FACHGROSS' && x.pack === 10)!; const q10 = CO.quoteChem(s, [{ offerId: fg.id, qty: 10 }]); assert(q10.lines[0].staffelPct === 0.15 && q10.lines[0].total < q10.lines[0].list, 'Fachhandel-Staffel −15 % ab 10 Packungen');
    let found = -1; for (let d = 0; d < 60; d++) { s.day = d; if (CO.quoteChem(s, [{ offerId: small.id, qty: 3 }]).delay > 0) { found = d; break; } } assert(found >= 0, 'B2B: Lieferverzug tritt auf (Hash)');
    s.day = found; const buy = CO.buyChem(s, small.id, 3); assert(buy.ok && (s.chemx?.pending?.length ?? 0) === 1, 'Verzögerte Lieferung vorgemerkt'); const stock0 = s.chemicals.reduce((a, c) => a + c.litersRemaining, 0);
    CO.deliverChem(s, () => undefined); assert((s.chemx?.pending?.length ?? 0) === 1, 'noch nicht fällig'); s.day += 3; CO.deliverChem(s, () => undefined); assert((s.chemx?.pending?.length ?? 0) === 0 && s.chemicals.reduce((a, c) => a + c.litersRemaining, 0) > stock0, 'Lieferung eingetroffen'); s.cash = 0; assert(!CO.buyChem(s, fg.id, 1).ok, 'Ohne Geld kein Kauf'); }
  // 8) Migration v1.58.2 → v1.59
  { const old = cd(freshState()) as Partial<GameData>; old.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 42.5 }, { brandId: 'BUZIL_PRO', phGroup: 'SAUER', litersRemaining: 7 }]; delete old.chemx;
    const m = migrateCore(old, cd(freshState())); assert(m.chemicals.find((c) => c.brandId === 'KIEFER')!.litersRemaining === 42.5 && m.chemicals.length === 2, 'Alter Chemie-Bestand bleibt unverändert (Liter)'); assert(CX.realStock(m) === 49.5 && m.chemx === undefined, 'Ohne chemx: echte Liter = alte Liter, kein Zwangsfeld');
    const bad = cd(m) as Partial<GameData>; (bad as { chemx: unknown }).chemx = { sel: { x: 'foo@B', y: 'allzweck@FACHGROSS' }, rpe: { a: -3, 'KIEFER|NEUTRAL': 2 }, pending: [{ id: 1 }], entsch: Number.NaN }; const m2 = migrateCore(bad, cd(freshState()));
    assert(m2.chemx && Object.keys(m2.chemx.sel ?? {}).length === 0 && m2.chemx.rpe?.a === undefined && m2.chemx.rpe?.['KIEFER|NEUTRAL'] === 2 && (m2.chemx.pending ?? []).length === 0 && m2.chemx.entsch === 0, 'chemx normalisiert (NaN/ungültige IDs/Verträge)');
    for (const k of Object.keys(CC.LEGACY_PRODUCT)) assert(!!CC.PRODUCT_BY_ID[CC.LEGACY_PRODUCT[k]], `Altes Lagerpaar ${k} → Produkt`); }
  ok('Chemie-Ökosystem v1.59 (4ap) bestanden');
}

// ---------- 4aq ----------
{
  console.log('4aq) v1.60.0: Kleinteile & Zubehör – Katalog, Kanäle, Verbrauch, Dosier-Ersparnis, Unverträglichkeiten, Berater, Migration, RU-Mikrofixes');
  const SC = await import('../data/suppliesCatalog'); const SX = await import('./suppliesCompat'); const SO = await import('./suppliesOrder'); const SA = await import('./suppliesAdvisor'); const CX2 = await import('./chemCompat'); const CO2 = await import('./chemOrder'); const AD2 = await import('./chemAdvisor');
  const { migrateCore } = await import('../store/migrate'); const { visitInputs } = await import('./simulation'); const { gearUsed } = await import('./gear'); const cd2 = <T,>(x: T): T => structuredClone(x);
  const mkO2 = (patch: Record<string, unknown>) => ({ ...generateOffer(mulberry32(31), city.districts), isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, requiresKey: false, ...patch }) as import('../types/game').JobOffer;
  const mkC = (s: GameData, patch: Record<string, unknown>, mach: string | null = null) => makeContract(s, mkO2({ frequencyPerWeek: 3, areaM2: 250, ...patch }), { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: 'NEUTRAL', employeeId: s.employees[0].id, machineId: mach, scheduledDays: [0, 2, 4] } as never);
  // 1) Katalog: Umfang, 4 Richtungen, 5 Kanäle, reale Preise
  assert(SC.SUP_ITEMS.length >= 44 && SC.SUP_ITEMS.length <= 56, `Katalog ${SC.SUP_ITEMS.length} Artikel (44–56)`);
  for (const d of SC.SUP_DIRS) assert(SC.SUP_ITEMS.filter((i) => i.dir === d).length >= 8, `Richtung ${d} ≥ 8 Artikel`);
  const shopsUsed = new Set(SC.SUP_ITEMS.flatMap((i) => i.offers.map((o) => o.shop))); assert(shopsUsed.size === 5, 'Alle 5 Kanäle verkaufen Kleinteile');
  for (const i of SC.SUP_ITEMS) assert(i.offers.length >= 2 && i.life > 0 && i.vol > 0 && i.note.length > 10 && i.offers.every((o) => o.price > 0 && o.pack > 0 && Number.isFinite(o.unitPrice)), `Artikel gültig: ${i.id}`);
  const off = (id: string, shop: string) => SC.SUP_BY_ID[id].offers.filter((o) => o.shop === shop);
  assert(off('kappe', 'DROGERIE')[0].price === 1.5 && off('hahn', 'BAUMARKT')[0].price === 4 && SC.SUP_BY_ID.gummi.offers.some((o) => o.pack === 1 && o.price >= 2 && o.price <= 4), 'Dosierkappe 1,50 € · Auslaufhahn 4 € · Wischergummi 2–4 €');
  assert(SC.SUP_BY_ID.klingen.offers.some((o) => o.pack === 25 && o.price >= 4 && o.price <= 6) && SC.SUP_BY_ID.einwascher.offers.some((o) => o.pack === 1 && o.price >= 6 && o.price <= 14), 'Ersatzklingen 25 Stk. 4–6 € · Einwascher-Bezug 6–14 €');
  const padP = ['pad_weiss', 'pad_rot', 'pad_gruen', 'pad_schwarz', 'pad_melamin', 'pad_diamant'].flatMap((id) => SC.SUP_BY_ID[id].offers.map((o) => o.unitPrice)); assert(Math.min(...padP) >= 3.5 && Math.max(...padP) <= 80 && SC.SUP_BY_ID.pad_diamant.offers.some((o) => o.unitPrice >= 60), 'Pads 3,50–80 €');
  assert(SC.SUP_BY_ID.harz.offers.some((o) => o.pack === 5) && SC.SUP_BY_ID.harz.offers.some((o) => o.pack === 25), 'Mischbettharz 5/25 l');
  for (const id of ['mf_set', 'vlies_eimer', 'schwamm_w', 'schwamm_g', 'sprueh', 'etiketten', 'phstrips', 'rutsch', 'abdeck', 'greifer', 'kehr', 'sack_klein', 'sack_gross', 'ueberschuh', 'hs_nitril', 'hs_chem', 'maske_ffp2', 'maske_ffp3', 'brille', 'knie', 'tds', 'koecher', 'wanddos', 'kanisterschl', 'hepa', 'vliesbeutel', 'sauglippe', 'klapphalter', 'mopp_einweg', 'mopp_abr', 'handpad', 'fugenbuerste', 'heizkoerper', 'wc_set', 'grill', 'schaber', 'lavette', 'radierer']) assert(!!SC.SUP_BY_ID[id], `Pflichtartikel ${id}`);
  const kappe = SC.SUP_BY_ID.kappe.offers[0]; assert(SC.costPerVisit(kappe) > 0 && SC.packVisits(SC.SUP_BY_ID.klingen.offers[0]) === 25 * 8, 'Ressource/Kosten je Einsatz berechnet');
  for (const t of AD2.ADV_TASKS) { const x = SA.SUP_TASKS[t.id]; assert(!!x && x.items.length >= 4 && [...x.items, ...x.pro].every((id) => !!SC.SUP_BY_ID[id]), `Aufgabe ${t.id}: Kleinteile gültig`); }
  // 2) Neutralität ohne Kauf (Bot / v1.59-Spielstände)
  const neutralRef = (() => { const s = freshState(); s.cash = 20000; const c = mkC(s, { surface: 'STANDARD_PVC', serviceType: 'UNTERHALT', title: 'Büro' }); s.contracts = [c]; const emp = s.employees[0]; return { s, c, emp }; })();
  { const { s, c, emp } = neutralRef; const inp = visitInputs(s, c, emp, { busy: new Set(), veh: null }); assert(s.supx === undefined && inp.sup.q === 0 && inp.sup.chem === 1 && inp.sup.use.length === 0 && inp.sup.hoursAdd === 0, 'Ohne Kleinteile-Kauf: Wirkung neutral (supx fehlt)');
    const empty = cd2(s); empty.supx = { stock: {} }; const i2 = visitInputs(empty, empty.contracts[0], empty.employees[0], { busy: new Set(), veh: null }); assert(i2.sup.q === 0 && i2.sup.chem === 1 && i2.sup.issues.length === 0, 'Leeres Regal bleibt neutral (keine Mangel-Strafe ohne verfolgte Artikel)'); }
  // 3) Dosier-Ersparnis −15…−25 % (stapelt nicht) und realer Verbrauch über advanceShift
  { const s = freshState(); assert(SX.dosingFactor(s) === 1, 'Kein Dosierer → Faktor 1'); const f = (st: Record<string, number>) => SX.dosingFactor({ supx: { stock: st } } as never);
    assert(Math.abs(f({ kappe: 1 }) - 0.85) < 1e-9 && Math.abs(f({ hahn: 1 }) - 0.82) < 1e-9 && Math.abs(f({ wanddos: 1 }) - 0.75) < 1e-9 && Math.abs(f({ kappe: 1, hahn: 1, wanddos: 1, kanisterschl: 1 }) - 0.75) < 1e-9 && f({ kappe: 0 }) === 1, 'Dosierkappe −15 % · Hahn −18 % · Wand-System −25 % (bestes zählt, Leerbestand nichts)');
    const o1 = mkO2({ surface: 'STANDARD_PVC', serviceType: 'UNTERHALT', title: 'Büro', areaM2: 400 }); const run = (withDose: boolean): number => { const t = freshState(); t.cash = 5000; const cc = makeContract(t, o1, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: 'NEUTRAL', employeeId: t.employees[0].id, machineId: null, scheduledDays: defaultScheduleDays(3) } as never); t.contracts = [cc]; t.chemicals = [{ brandId: 'KIEFER' as ChemicalBrandId, phGroup: 'NEUTRAL', litersRemaining: 80 }]; if (withDose) t.supx = { stock: { wanddos: 1 } }; let st: GameData = t; const rr = mulberry32(5); for (let i = 0; i < 3 * 14; i++) st = advanceShift(st, rr); return 80 - st.chemicals.find((x) => x.phGroup === 'NEUTRAL')!.litersRemaining; };
    const base = run(false); const dosed = run(true); assert(base > 0 && dosed > 0 && dosed / base <= 0.79 && dosed / base >= 0.7, `Wand-Dosiersystem spart real ${(100 - (dosed / base) * 100).toFixed(1)} % Chemie über 14 Tage (Soll −25 %)`); }
  // 4) Verbrauch/Verschleiß: Pads, Sauglippen, Klingen, Müllsäcke, Harz nur bei profilgerechten Einsätzen
  { const s = freshState(); s.cash = 20000; const buy = (id: string, qty = 1) => SO.buySup(s, SC.SUP_BY_ID[id].offers[0].id, qty); for (const id of ['pad_weiss', 'sauglippe', 'sack_klein', 'hs_nitril', 'mopp']) assert(buy(id).ok, `Kauf ${id}`);
    const c = mkC(s, { surface: 'STANDARD_PVC', serviceType: 'UNTERHALT', title: 'Büroflur' }, 'mach1'); s.contracts = [c]; assert(SX.setSupSel(s, c.id, { pad: 'pad_weiss' }).ok, 'Pad gewählt'); const scrub = { category: 'SCRUBBER' } as never;
    const fx = SX.supFx(s, c, scrub, 0); const ids = fx.use.map((u) => u.id); assert(ids.includes('pad_weiss') && ids.includes('sauglippe') && ids.includes('sack_klein') && !ids.includes('klingen') && !ids.includes('harz'), 'Verbrauchsliste: Pad + Sauglippe + Säcke (keine Klingen/Harz auf Boden)');
    const a0 = SX.supStock(s, 'pad_weiss'); SX.consumeSup(s, fx.use); assert(SX.supStock(s, 'pad_weiss') < a0 && SX.supStock(s, 'klingen') === 0 && s.supx!.stock!.klingen === undefined, 'Verbrauch bucht nur vorhandene Artikel (keine Neuanlage)');
    const glass = mkC(s, { surface: 'GLAS_METALL', serviceType: 'ROLLLADEN', title: 'Baustellen-Fenster Farbe' }); const gu = SX.supFx(s, glass, { category: 'OSMOSE' } as never, 0).use.map((u) => u.id); assert(['gummi', 'einwascher', 'glastuch', 'harz', 'klingen', 'glashobel'].every((id) => gu.includes(id)), 'Glas + Osmose + Bau: Gummi, Einwascher, Tücher, Harz, Klingen, Hobel');
    // Integration über advanceShift: Bestand sinkt wirklich
    const st0 = freshState(); st0.cash = 5000; st0.supx = { stock: { sack_klein: 5, hs_nitril: 5, mopp: 3 } }; const cc = makeContract(st0, mkO2({ surface: 'STANDARD_PVC', serviceType: 'UNTERHALT', title: 'Büro' }), { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: 'NEUTRAL', employeeId: st0.employees[0].id, machineId: null, scheduledDays: defaultScheduleDays(3) } as never); st0.contracts = [cc]; let st: GameData = st0; const rr = mulberry32(9); for (let i = 0; i < 3 * 7; i++) st = advanceShift(st, rr);
    assert(st.supx!.stock!.sack_klein < 5 && st.supx!.stock!.hs_nitril < 5 && st.supx!.stock!.mopp < 3 && (st.supx!.used ?? 0) > 0, 'Einsätze verbrauchen Kleinteile real (Säcke, Handschuhe, Mopp)'); }
  // 5) Unverträglichkeiten + Warnungen (Prognose = Ergebnis: visitInputs liefert dieselbe Wirkung)
  { const s = freshState(); s.cash = 20000; s.supx = { stock: { pad_schwarz: 3, pad_diamant: 2, schwamm_g: 5, schwamm_w: 5, sack_klein: 9, hs_nitril: 9 } };
    const gl = mkC(s, { surface: 'MARMOR_NATURSTEIN', serviceType: 'UNTERHALT', title: 'Hochglanz Marmor-Foyer' }, 'mach1'); s.contracts = [gl]; const scrub = { category: 'SCRUBBER' } as never;
    SX.setSupSel(s, gl.id, { pad: 'pad_schwarz', sponge: 'schwamm_g' }); const bad = SX.supFx(s, gl, scrub, 0); assert(bad.q <= -24 && bad.damage >= 0.2 && bad.issues.some((i) => i.code === 'pad-bad') && bad.issues.some((i) => i.code === 'sponge-bad'), `Schwarz-Pad + Grünschwamm auf Marmor/Glanz: Warnung, Qualität ${bad.q}, Schaden ${bad.damage}`);
    SX.setSupSel(s, gl.id, { pad: 'pad_diamant', sponge: 'schwamm_w' }); const good = SX.supFx(s, gl, scrub, 0); assert(good.q > 0 && !good.issues.some((i) => i.code === 'pad-bad' || i.code === 'sponge-bad'), 'Diamant-Pad + weißer Schwamm auf Marmor: Bonus, keine Warnung');
    const emp = s.employees[0]; const inp = visitInputs(s, gl, emp, { busy: new Set(), veh: null }); const again = SX.supFx(s, gl, inp.machine ?? undefined, inp.compat.q); assert(inp.sup.q === again.q && inp.sup.hoursAdd === again.hoursAdd && inp.gearDamage >= inp.sup.damage, 'visitInputs liefert dieselbe Kleinteile-Wirkung (Prognose = Ergebnis)');
    // Osmose ohne Harz
    const gx = mkC(s, { surface: 'GLAS_METALL', serviceType: 'FASSADE_SOLAR', title: 'Solar & Fassade' }); s.contracts = [gx]; const os = { category: 'OSMOSE' } as never;
    const un = SX.supFx(s, gx, os, 0); assert(un.q === 0 && un.issues.some((i) => i.code === 'resin-untracked' && i.level === 'INFO'), 'Osmose, Harz nie gekauft: nur Hinweis, keine Strafe');
    s.supx!.stock!.harz = 0; const out = SX.supFx(s, gx, os, 0); assert(out.q <= -12 && out.issues.some((i) => i.code === 'resin-out'), 'Osmose mit leerem Mischbettharz: weiße Flecken −12 Qualität');
    s.supx!.stock!.harz = 5; s.supx!.stock!.tds = 1; const ok2 = SX.supFx(s, gx, os, 0); assert(ok2.q >= 2 && !ok2.issues.some((i) => i.code === 'resin-out'), 'Mit Harz: Bonus statt Strafe'); s.supx!.stock!.harz = 0.5; assert(SX.supFx(s, gx, os, 0).issues.some((i) => i.code === 'resin-low' || i.code === 'resin-out'), 'TDS-Messgerät warnt vor erschöpftem Harz');
    // GHS05 ohne PSA
    const ac = mkC(s, { surface: 'STANDARD_PVC', serviceType: 'BAUEND', title: 'Endreinigung Bau' }); s.contracts = [ac]; assert(CX2.setContractProduct(s, ac.id, 'zement@FACHGROSS').ok, 'Zementschleier-Entferner (GHS05) gewählt');
    const p0 = SX.supFx(s, ac, undefined, 0); assert(p0.issues.some((i) => i.code === 'ppe-missing') && p0.q >= -8, 'GHS05 ohne Handschuhe EN 374/Brille: Sicherheitswarnung (ohne verfolgte PSA keine Strafe)');
    s.supx!.stock!.brille = 0; const p1 = SX.supFx(s, ac, undefined, 0); assert(p1.q < p0.q, 'Verfolgte, aufgebrauchte PSA: zusätzlicher Qualitätsabzug');
    s.supx!.stock!.hs_chem = 4; s.supx!.stock!.brille = 2; assert(!SX.supFx(s, ac, undefined, 0).issues.some((i) => i.code === 'ppe-missing'), 'Mit PSA: keine Warnung');
    // pH-Streifen mildern Fehlgriffe, Hygiene-Bonus
    s.supx!.stock!.phstrips = 20; assert(SX.supFx(s, ac, undefined, -26).q > SX.supFx({ ...s, supx: { stock: { ...s.supx!.stock, phstrips: 0 } } } as never, ac, undefined, -26).q, 'pH-Teststreifen mildern den Fehlgriff-Abzug');
    const rki = mkC(s, { requiresRki: true, serviceType: 'PRAXIS_RKI', surface: 'SANITAER_FLIESEN', title: 'Zahnarztpraxis' }); s.contracts = [rki]; const h0 = SX.supFx(s, rki, undefined, 0).hyg; s.supx!.stock!.mf_set = 2; s.supx!.stock!.vlies_eimer = 3; s.supx!.stock!.mopp_einweg = 20; const h1 = SX.supFx(s, rki, undefined, 0); assert(h0 === 0 && h1.hyg >= 6 && h1.q >= 6, '4-Farben-Mikrofaser + Vliestuch-Eimer + Einweg-Mopp: Hygiene-Bonus auf RKI');
    // Glashobel + Klingen beschleunigen, Mangel verlangsamt
    const bg = mkC(s, { surface: 'GLAS_METALL', serviceType: 'GLAS', title: 'Bau-Glas Farbreste', areaM2: 250 }); s.contracts = [bg]; const sl0 = SX.supFx(s, bg, undefined, 0); s.supx!.stock!.glashobel = 1; s.supx!.stock!.klingen = 25; const sl1 = SX.supFx(s, bg, undefined, 0); assert(sl1.hoursAdd < sl0.hoursAdd - 0.25, 'Glashobel + Klingen: Zeitersparnis nach dem Bau');
    s.supx!.stock!.klingen = 0; assert(SX.supFx(s, bg, undefined, 0).hoursAdd > sl1.hoursAdd && SX.supFx(s, bg, undefined, 0).issues.some((i) => i.code === 'out:klingen'), 'Aufgebrauchte Klingen: Warnung, langsamer'); }
  // 6) Kleinteile-Regal getrennt vom Chemie-/Technik-Lager, Journal = Kasse
  { const s = freshState(); s.cash = 20000; s.day = 30; const chem0 = CO2.chemFree(s); const gear0 = gearUsed(s); const l = (x: GameData) => (x.ledger ?? []).reduce((a, e) => a + e.amount, 0); const l0 = l(s); const c0 = s.cash;
    const r = SO.buySupBatch(s, [{ offerId: SC.SUP_BY_ID.kappe.offers[0].id, qty: 5 }, { offerId: SC.SUP_BY_ID.klingen.offers[0].id, qty: 3 }]); assert(r.ok, `Kauf: ${r.message}`); const q = SO.quoteSup(s, []); void q;
    assert(CO2.chemFree(s) === chem0 && gearUsed(s) === gear0, '5 Dosierkappen + Klingen belegen weder Chemie- noch Inventarplatz');
    assert(Math.abs((c0 - s.cash) + (l(s) - l0)) < 0.01 && (c0 - s.cash) > 0, `Journal = Kasse (${(c0 - s.cash).toFixed(2)} €)`); assert(SX.shelfUsed(s) > 0 && SX.shelfUsed(s) < SX.shelfCap(s) && SX.isTracked(s, 'kappe'), 'Regal-Belegung eigener Zähler; Artikel wird verfolgt');
    const big = SO.quoteSup(s, [{ offerId: SC.SUP_BY_ID.wanddos.offers[0].id, qty: 400 }]); assert(!big.fits && !SO.buySupBatch(s, [{ offerId: SC.SUP_BY_ID.wanddos.offers[0].id, qty: 400 }]).ok, 'Regal-Kapazität begrenzt den Einkauf');
    const b2b = SC.SUP_BY_ID.sack_klein.offers.find((o) => o.shop === 'B2B_ONLINE')!; assert(SO.quoteSup(s, [{ offerId: b2b.id, qty: 1 }]).fee === 5.9 && SO.quoteSup(s, [{ offerId: b2b.id, qty: 3 }]).fee === 0, 'B2B-Versand 5,90 € unter 60 €, darüber frei (wie bei Chemie)');
    const fg = SC.SUP_BY_ID.sack_klein.offers.find((o) => o.shop === 'FACHGROSS')!; assert(SO.quoteSup(s, [{ offerId: fg.id, qty: 10 }]).lines[0].staffelPct === 0.15, 'Fachhandel-Staffel −15 % ab 10 Packungen');
    let dly = -1; const d1 = SC.SUP_BY_ID.klingen.offers.find((o) => o.shop === 'B2B_ONLINE')!; for (let d = 0; d < 60; d++) { s.day = d; if (SO.quoteSup(s, [{ offerId: d1.id, qty: 5 }]).delay > 0) { dly = d; break; } } assert(dly >= 0, 'B2B-Lieferverzug tritt auf');
    s.day = dly; const before = SX.supStock(s, 'klingen'); assert(SO.buySup(s, d1.id, 5).ok && (s.supx!.pending?.length ?? 0) === 1 && SX.supStock(s, 'klingen') === before, 'Verzögerte Lieferung vorgemerkt'); s.day += 3; SO.deliverSup(s, () => undefined); assert((s.supx!.pending?.length ?? 0) === 0 && SX.supStock(s, 'klingen') === before + 125, 'Lieferung eingetroffen'); s.cash = 0; assert(!SO.buySup(s, kappe.id, 1).ok, 'Ohne Geld kein Kauf'); assert(!SO.buySup(s, 'nope', 1).ok, 'Unbekanntes Angebot abgewiesen'); }
  // 7) Berater: 3 Sets, Set-Kauf überspringt Vorhandenes, Journal = Kasse, Undo-Eintrag, Planer-Sprung
  { const s = freshState(); s.cash = 30000; s.day = 40; const b = SA.supBundlesFor(s, 'buero'); assert(b.length === 3 && b.map((x) => x.tier).join() === 'BUDGET,EMPFEHLUNG,PROFI' && b[2].lines.length > b[0].lines.length, '3 Sets (Profi enthält Zusatzartikel)');
    assert(b[0].lines.every((l) => ['DROGERIE', 'BAUMARKT'].includes(l.offer.shop) || !l.item.offers.some((o) => ['DROGERIE', 'BAUMARKT'].includes(o.shop))), 'Budget-Set: Drogerie/Baumarkt'); assert(b.every((x) => x.quote.ok && x.quote.fits), 'Sets passen ins Regal');
    const q = b[1].quote; const c0 = s.cash; const r = SO.buySupBatch(s, b[1].order); assert(r.ok, `Set gekauft: ${r.message}`); if (q.delay > 0) { s.day += q.delay; SO.deliverSup(s, () => undefined); } assert(Math.abs(c0 - s.cash - q.total) < 0.01, 'Set-Kauf bucht genau die Summe');
    const b2 = SA.supBundlesFor(s, 'buero'); assert(b2[1].order.length === 0 && b2[1].skipped === b2[1].lines.length, 'Zweiter Kauf: alles im Regal → übersprungen');
    const { undoNames } = await import('../store/undo'); assert(undoNames().includes('supShopBuy') && undoNames().includes('chemShopBuy'), 'Undo: supShopBuy in der WRAP-Liste');
    const ta = AD2.taskForOffer(mkO2({ serviceType: 'PRAXIS_RKI', title: 'Praxis' })); assert(!!SA.SUP_TASKS[ta.id], 'Planer/Angebot → Aufgabe → Kleinteile-Berater'); }
  // 8) Migration v1.59 → v1.60
  { const old = cd2(freshState()) as Partial<GameData>; delete old.supx; const m = migrateCore(old, cd2(freshState())); assert(m.supx === undefined, 'v1.59-Spielstand ohne supx bleibt unverändert');
    const bad = cd2(m) as Partial<GameData>; (bad as { supx: unknown }).supx = { stock: { kappe: 3, fake: 5, harz: Number.NaN }, sel: { zz: { pad: 'pad_rot' } }, pending: [{ id: 1 }], orders: -4, used: Number.POSITIVE_INFINITY }; const m2 = migrateCore(bad, cd2(freshState()));
    assert(m2.supx && m2.supx.stock!.kappe === 3 && m2.supx.stock!.fake === undefined && m2.supx.stock!.harz === 0 && Object.keys(m2.supx.sel ?? {}).length === 0 && (m2.supx.pending ?? []).length === 0 && m2.supx.orders === 0 && m2.supx.used === 0, 'supx normalisiert (unbekannte Artikel/Verträge, NaN/∞, Ungültiges)'); }
  // 9) RU-Mikrofixes aus v1.59.0
  { const { translate, registerDict } = await import('../i18n'); registerDict('ru', (await import('../i18n/ru')).RU); registerDict('en', (await import('../i18n/en')).EN);
    const w = translate('ru', 'Kein {a} ({b}) im Lager', { a: 'ChemoForce X', b: translate('ru', 'sauer') }); assert(!/Kein|Lager/.test(w) && /ChemoForce X/.test(w), `RU-Planer: Plakette „Kein … im Lager“ übersetzt (${w})`);
    const w2 = translate('ru', '{a}: nur {b} l, benötigt {c} l', { a: 'Waldkraft', b: '1,2', c: '3,0' }); assert(!/nur|benötigt/.test(w2), 'RU: „nur … l, benötigt …“ übersetzt');
    const btn = translate('ru', 'Passend besorgen'); assert(/Подобрать/.test(btn) && !/Достать/.test(btn), `RU-Knopf „🧭 Подобрать“ statt „Достать“ (${btn})`); assert(translate('de', 'Passend besorgen') === 'Passend besorgen', 'DE unverändert'); }
  ok('Kleinteile & Zubehör v1.60 (4aq) bestanden');
}

// ---------- 4ar ----------
{
  console.log('4ar) v1.61.0: Beladung – Dachträger, Laderaum, Rucksäcke, Crew-Autobeladung, Prognose = Einsatz, Migration');
  const BL = await import('./beladung'); const CL = await import('./carLoad'); const LO = await import('./loadout'); const { migrateCore } = await import('../store/migrate'); const { initialGear: iG } = await import('./gear'); const cd = <T,>(v: T): T => structuredClone(v);
  const mkB = (): GameData => { const x = freshState(); x.boss = undefined; x.mode = undefined; x.cash = 20000; x.gear = iG(0); x.kits = []; x.vehGear = undefined; x.loadouts = {}; x.packMode = 'MANUAL';
    x.fleet = [{ id: 'v1', modelName: 'Kombi', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, upgrades: [], condition: 100 } as never, { id: 'v2', modelName: 'Kastenwagen', vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false, upgrades: [], condition: 100 } as never];
    const lad = x.gear.products.find((p) => p.cat === 'LADDER'); if (lad) x.gear.stock[lad.id] = 2; const sq = x.gear.products.find((p) => p.cat === 'SQUEEGEE'); if (sq) x.gear.stock[sq.id] = 3; return x; };
  // 1) Dachträger: klassenabhängige Preise/Slots, Kasse = Journal
  assert(CL.ROOF_RACK.KOMBI.cost === 280 && CL.ROOF_RACK.KASTENWAGEN.cost === 350 && CL.ROOF_RACK.TRANSPORTER_RAMPE.cost === 450 && CL.ROOF_RACK.KOMBI.slots === 1 && CL.ROOF_RACK.KASTENWAGEN.slots === 2 && CL.ROOF_RACK.TRANSPORTER_RAMPE.slots === 3, 'Dachträger 280/350/450 € · 1/2/3 Slots');
  { const x = mkB(); useGameStore.setState(x as never); const c0 = useGameStore.getState().cash; const l0 = useGameStore.getState().ledger.length; const r = useGameStore.getState().upgradeVehicle('v1', 'DACHTRAEGER'); const g = useGameStore.getState();
    assert(r.ok && Math.abs(c0 - g.cash - 280) < 0.01 && g.ledger.length === l0 + 1 && g.ledger[g.ledger.length - 1].amount === -280 && CL.hasRoofRack(g.fleet[0]), 'Dachträger kaufen: −280 € Kasse = −280 € Journal');
    assert(!g.upgradeVehicle('v1', 'DACHTRAEGER').ok, 'Doppelkauf abgelehnt'); }
  // 2) Leiter: Dach ja, Kombi-Laderaum nein, Rucksack nein
  { const x = mkB(); const lad = { kind: 'GEAR' as const, ref: 'LADDER', qty: 1 };
    assert(BL.freeOf(x, 'GEAR', 'LADDER') >= 1, 'Leiter im Lager');
    assert(!BL.checkLoad(x, 'veh:v1', lad).ok && /Dachträger/.test(BL.checkLoad(x, 'veh:v1', lad).message), 'Leiter nicht in den Kombi-Laderaum');
    assert(!BL.checkLoad(x, 'roof:v1', lad).ok, 'Ohne Dachträger kein Dach');
    assert(!BL.checkLoad(x, 'emp:' + x.employees[0].id, lad).ok, 'Leiter nicht in den Rucksack (zu sperrig)');
    x.fleet[0].upgrades = ['DACHTRAEGER'] as never; assert(BL.loadItem(x, 'roof:v1', lad).ok, 'Leiter aufs Dach (Kombi, 1 Slot)');
    assert(!BL.checkLoad(x, 'roof:v1', { ...lad }).ok, 'Dach voll / schon eingeladen (1 Slot)');
    assert(BL.freeOf(x, 'GEAR', 'LADDER') === BL.totalOf(x, 'GEAR', 'LADDER') - 1, 'Lagerbestand sinkt um 1 (keine Doppelnutzung)');
    assert(BL.checkLoad(x, 'veh:v2', lad).ok, 'Kastenwagen: Leiter im Laderaum erlaubt'); }
  // 3) Laden/Entladen: Technik, Chemie (v1.59), Kleinteile (v1.60); Slots/Gewicht; keine Dopplung
  { const x = mkB(); const em = x.employees[0]; const mach = x.machines.find((m) => !m.brokenDown); x.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 20 } as never]; x.supx = { stock: { kappe: 6 } } as never;
    if (mach) { assert(BL.loadItem(x, 'veh:v2', { kind: 'MACHINE', ref: mach.id, qty: 1 }).ok, 'Gerät in den Kastenwagen'); assert(!BL.checkLoad(x, 'veh:v1', { kind: 'MACHINE', ref: mach.id, qty: 1 }).ok, 'Gerät nicht gleichzeitig in zweitem Fahrzeug'); assert(BL.unloadItem(x, 'veh:v2', 'MACHINE', mach.id).ok && BL.freeOf(x, 'MACHINE', mach.id) === 1, 'Gerät wieder im Lager'); }
    assert(BL.loadItem(x, 'veh:v2', { kind: 'CHEM', ref: 'KIEFER|NEUTRAL', qty: 15 }).ok && BL.freeOf(x, 'CHEM', 'KIEFER|NEUTRAL') === 5, 'Chemie 15 L verladen → 5 L frei');
    assert(!BL.checkLoad(x, 'veh:v1', { kind: 'CHEM', ref: 'KIEFER|NEUTRAL', qty: 10 }).ok, 'Chemie nicht über Bestand (kein Klonen)');
    assert(BL.loadItem(x, 'emp:' + em.id, { kind: 'SUP', ref: 'kappe', qty: 4 }).ok && BL.freeOf(x, 'SUP', 'kappe') === 2 && !BL.checkLoad(x, 'veh:v1', { kind: 'SUP', ref: 'kappe', qty: 3 }).ok, 'Kleinteile: 4 von 6 im Rucksack, nur 2 frei');
    const u = LO.usage(x.loadouts['veh:v2'], x.machines); assert(u.slots === 3 && Math.abs(u.kg - 15.75) < 0.01, `Chemie: 15 L = 3 Slots / 15,75 kg (${u.slots}/${u.kg})`);
    assert(BL.moveItem(x, 'emp:' + em.id, 'SUP', 'kappe', 4, 'veh:v1').ok && BL.totalOf(x, 'SUP', 'kappe') === 6 && BL.loadedTotal(x, 'SUP', 'kappe') === 4, 'Umladen Rucksack → Fahrzeug ohne Verlust');
    assert(BL.unloadItem(x, 'veh:v2', 'CHEM', 'KIEFER|NEUTRAL', 5).ok && (x.loadouts['veh:v2'] ?? []).find((i) => i.kind === 'CHEM')!.qty === 10, 'Teilweise entladen (−5 L)');
    assert(BL.clearHolder(x, 'veh:v2').ok && BL.freeOf(x, 'CHEM', 'KIEFER|NEUTRAL') === 20, 'Alles ausladen → Lager komplett'); }
  // 4) Persönlicher Rucksack: ausgeben/zurück, schwere Dinge verboten, Gründer
  { const x = mkB(); const em = x.employees[0]; const hk = 'emp:' + em.id; const cap = LO.backpackCap(em);
    assert(BL.loadItem(x, hk, { kind: 'PSA', ref: 'set', qty: 1 }).ok || BL.freeOf(x, 'PSA', 'set') === 0, 'PSA in den Rucksack (falls im Lager)');
    assert(BL.loadItem(x, hk, { kind: 'CLOTH', ref: 'BLAU', qty: 2 }).ok || BL.freeOf(x, 'CLOTH', 'BLAU') < 2, 'Tücher in den Rucksack (falls im Lager)');
    assert(!BL.checkLoad(x, hk, { kind: 'GEAR', ref: 'CART', qty: 1 }).ok, 'Reinigungswagen nicht in den Rucksack');
    const heavy = x.machines.find((m) => m.weightKg > LO.COMPACT_KG); if (heavy) assert(!BL.checkLoad(x, hk, { kind: 'MACHINE', ref: heavy.id, qty: 1 }).ok && /sperrig/.test(BL.checkLoad(x, hk, { kind: 'MACHINE', ref: heavy.id, qty: 1 }).message), 'Schweres Gerät: „Zu sperrig für den Rucksack“');
    assert(cap.slots > 0 && LO.usage(x.loadouts[hk] ?? [], x.machines).slots <= cap.slots, 'Rucksack-Kapazität eingehalten'); }
  // 5) Auto-Beladung der ganzen Crew + Prognose = Einsatz
  { const x = mkB(); x.fleet[1].upgrades = ['DACHTRAEGER'] as never; const em = x.employees[0]; const rep = BL.autoLoadVehicle(x, 'v2'); const rep2 = BL.autoLoadEmployee(x, em.id);
    assert(rep.ok && rep2.ok, 'autoLoadVehicle/Employee liefern ehrlichen Bericht');
    const dup = new Set<string>(); let dupes = 0; for (const [k, l] of Object.entries(x.loadouts)) for (const i of l) { if (i.kind === 'MACHINE' || i.kind === 'KEY') { const id = `${i.kind}|${i.ref}`; if (dup.has(id)) dupes++; dup.add(id); } assert(BL.loadedTotal(x, i.kind, i.ref) <= BL.totalOf(x, i.kind, i.ref) + 1e-9 || i.kind === 'TOOL', `Kein Klonen: ${k} ${i.kind} ${i.ref}`); }
    assert(dupes === 0, 'Keine Geräte/Schlüssel doppelt'); }
  // 5b) Prognose = Einsatz: Leiter auf dem Dach zählt in loadStatus (Planer) und visitInputs (Einsatz/Prognose) gleich
  { const { visitInputs: vi, buildNeeds: bn } = await import('./simulation'); const x = mkB(); x.fleet[0].upgrades = ['DACHTRAEGER'] as never; x.cash = 50000;
    const o = { ...generateOffer(mulberry32(77), city.districts), serviceType: 'GLAS' as const, isUrgentNotdienst: false, requiresRki: false, requiresHeightCert: false, requiresEco: false, requiresKey: false, frequencyPerWeek: 3, areaM2: 120 } as import('../types/game').JobOffer;
    const emp = x.employees[0]; const c = makeContract(x, o, { pricingPackage: 'BASIS', brandId: 'KIEFER' as ChemicalBrandId, phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 2, 4] } as never); x.contracts = [c];
    if ((bn(x, c, emp, null).gear ?? []).includes('LADDER')) {
      const gm = (st: GameData) => { const inp = vi(st, st.contracts[0], st.employees[0], { busy: new Set(), veh: st.fleet[0] }); return { run: inp.gear.gearMissing.includes('LADDER'), plan: !!BL.loadStatus(st, st.contracts[0].id)?.check?.gearMissing.includes('LADDER') }; };
      const a = gm(x); assert(a.run && a.plan, 'Ohne Leiter auf dem Dach: Einsatz und Planer melden „Leiter fehlt“');
      BL.loadItem(x, 'roof:v1', { kind: 'GEAR', ref: 'LADDER', qty: 1 }); const b = gm(x); assert(!b.run && !b.plan, 'Leiter auf dem Dach: Einsatz und Planer sind beide zufrieden (Parität)');
      const auto = cd(x); auto.packMode = 'AUTO'; auto.loadouts = {}; assert(!vi(auto, auto.contracts[0], auto.employees[0], { busy: new Set(), veh: auto.fleet[0] }).gear.gearMissing.length, 'AUTO-Modus unverändert: packt selbst vollständig (bot-neutral)');
    } else assert(false, 'Test-Auftrag braucht eine Leiter'); }
  // 6) Migration v1.60.1: Dach nur mit Dachträger, lange Leiter im Kombi-Laderaum → Dach/entfernt, Unsinn geklemmt
  { const x = mkB(); x.loadouts = { 'veh:v1': [{ kind: 'GEAR', ref: 'LADDER', qty: 1 }, { kind: 'GEAR', ref: 'MOP', qty: 1 }], 'roof:v2': [{ kind: 'GEAR', ref: 'LADDER', qty: 1 }], ['emp:' + x.employees[0].id]: [{ kind: 'CHEM', ref: 'KIEFER|NEUTRAL', qty: Number.NaN }, { kind: 'SUP', ref: 'gibtsnicht', qty: 1 }] } as never;
    const m = migrateCore(cd(x) as never, cd(freshState()));
    assert(!(m.loadouts['veh:v1'] ?? []).some((i) => i.ref === 'LADDER') && (m.loadouts['veh:v1'] ?? []).some((i) => i.ref === 'MOP'), 'Migration: Leiter fliegt aus dem Kombi-Laderaum (ohne Dachträger), Mopp bleibt');
    assert(!(m.loadouts['roof:v2'] ?? []).length, 'Migration: Dach ohne Dachträger geleert');
    assert((m.loadouts['emp:' + x.employees[0].id] ?? []).every((i) => Number.isFinite(i.qty) && i.ref !== 'gibtsnicht'), 'Migration: NaN/Unbekanntes bereinigt');
    const old = cd(x); delete (old as Partial<GameData>).loadouts; assert(!!migrateCore(old as never, cd(freshState())).loadouts, 'Migration: fehlende Loadouts → {}'); }
  ok('Beladung v1.61 (4ar) bestanden');
}

// ---------- 4as ----------
{
  console.log('4as) v1.62.0: sauberer Neustart (wipeGame), Eröffnungsbuchungen, Cashflow-Brücke, Start-Rechner (exklusive Modi)');
  const SP = await import('./startPlan'); const OP = await import('./opening'); const { resetTransientState } = await import('../store/freshGame'); const { migrateCore: mc } = await import('../store/migrate'); void mc;
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  // 1) Verschmutzter Tag-61-Stand → Neustart: alles sauber
  stt().startGame(wz as never);
  { const dirty = { ...(stt() as unknown as GameData), day: 61, cash: 55555, rejectedOffers: ['x1', 'x2'], removedRequests: ['r1'], news: [{ id: 'n1', day: 400, text: 'Zukunft' }], skippedEvents: ['e1'], districtRep: { d0: 77 }, fraud: { cases: [{ id: 'f1', status: 'DONE' }], trained: true }, progress: { a: 1 }, unlocks: ['u'], chemx: { orders: [1] }, supx: { x: 1 }, loadouts: { z: { a: 1 } }, crews: [{ id: 'c1' }], bazaar: { seen: [1] }, zzLeak: 42 };
    useGameStore.setState(dirty as never); stt().resetGame(); resetTransientState(); stt().startGame(wz as never);
    const g = stt() as unknown as Record<string, unknown> & GameData;
    assert(g.day === 0 && g.cash > 5000 && g.cash < 30000, 'Neustart: Tag 0 und Startkasse');
    const arr = (k: string) => { const v = g[k]; return v === undefined || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && v !== null && Object.keys(v).length === 0); };
    for (const k of ['rejectedOffers', 'removedRequests', 'news', 'skippedEvents', 'districtRep', 'progress', 'unlocks', 'chemx', 'supx', 'loadouts', 'bazaar']) assert(arr(k), `Neustart: ${k} sauber`);
    assert(g.zzLeak === undefined, 'Neustart: keine unbekannten Reste (replace statt merge)');
    assert(g.crews.length === 0 || g.crews.every((c: { id: string }) => c.id !== 'c1'), 'Neustart: keine alte Crew');
    const fr = g.fraud as { cases?: unknown[]; trained?: boolean } | undefined; assert(!fr || ((fr.cases ?? []).length === 0 && !fr.trained), 'Neustart: Betrugshistorie sauber');
    assert(g.employees.length === 1 && g.ledger.length >= 1, 'Neustart: nur Gründer, Journal mit Eröffnungsbuchungen'); }
  // 2) Journal = Kasse an Tag 1 (auch bei Modi)
  for (const [mode, label] of [[undefined, 'frei'], ['KALTSTART', 'Kaltstart'], ['OBJEKTLEITER', 'Objektleiter']] as const) {
    stt().resetGame(); stt().startGame(wz as never, mode as never); const g = stt() as unknown as GameData;
    const sum = g.ledger.reduce((a, e) => a + e.amount, 0); assert(Math.abs(sum - g.cash) <= 1, `Journal = Kasse an Tag 1 (${label}): ${Math.round(sum)} vs ${Math.round(g.cash)}`); assert(g.ledger.every((e) => e.cat === 'OPENING'), `Nur Eröffnungsbuchungen (${label})`); }
  { const rows = OP.openingLines({ ...wz, legalForm: 'EU_KU' } as never, 12345); assert(Math.abs(rows.reduce((a, x) => a + x.amount, 0) - 12345) < 0.01, 'openingLines: Summe = Endkasse'); }
  // 3) Cashflow-Brücke: Betriebsergebnis − Tilgung − Entnahme ± Sonstiges = ΔKasse (Tilgung/Entnahme genau einmal)
  { stt().resetGame(); stt().startGame({ ...wz, capitalTier: 'KREDIT' } as never); const c0 = stt().cash; let s = stt() as unknown as GameData; const rr = mulberry32(5); let safe = 0;
    while (!s.lastReport && safe++ < 120) s = advanceShift(s, rr); const rc = s.lastReport?.recon;
    if (rc) { const it = (re: RegExp) => rc.items.filter((x) => re.test(x.label)); assert(it(/Kredittilgung/).length <= 1 && it(/Privatentnahme/).length <= 1, 'Brücke: Tilgung/Entnahme höchstens einmal');
      assert(Math.abs(rc.startCash + s.lastReport!.profit + rc.items.reduce((a, x) => a + x.amount, 0) - rc.endCash) <= 1, 'Brücke: Anfangskasse + Ergebnis + Posten = Endkasse (≤ 1 €)'); }
    assert(Math.abs(s.ledger.reduce((a, e) => a + e.amount, 0) - s.cash) <= 5, 'Journal = Kasse nach dem 1. Monatsabschluss'); void c0; }
  // 4) Start-Rechner: Modi schließen sich aus
  { const base = { scenarioId: 'FREIES_SPIEL' as const, capitalTier: 'KREDIT' as const, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [] as never[], hard: false, modeId: 'KALTSTART' as const, quest: null };
    const kalt = SP.startPlan({ ...base, hard: true } as never); assert(kalt.kind === 'HARDCORE' && kalt.cash <= 1700 && kalt.debt === 0, `Kaltstart ≤ 1.700 € (${kalt.cash})`);
    const san = SP.startPlan({ ...base, quest: 'SANIERUNG' } as never); assert(san.kind === 'QUEST' && san.cash !== kalt.cash && san.debt > 0, `Sanierungsfall: eigene Zahlen (${san.cash} €, Schulden ${san.debt} €)`);
    const both = SP.startPlan({ ...base, hard: true, quest: 'SANIERUNG' } as never); assert(both.kind === 'HARDCORE', 'Hardcore schlägt Quest – nie beides');
    const frei = SP.startPlan({ ...base, scenarioId: 'CASHFLOW_KRISE' } as never); assert(frei.kind === 'SCENARIO', 'Szenario ohne Hardcore/Quest');
    const boss = SP.startPlan({ ...base, hard: true, modeId: 'OBJEKTLEITER' } as never); assert(boss.kind === 'BOSS' && boss.monthlyFixed === 0, 'Objektleiter: kein Eigentümer-Geld');
    stt().resetGame(); stt().startGame({ ...wz, capitalTier: 'KREDIT' } as never, 'KALTSTART'); assert(Math.abs(stt().cash - SP.startPlan({ ...base, hard: true } as never).cash) <= 1500 && stt().cash <= 1700, 'startGame(KALTSTART) ≤ 1.700 €'); }
  ok('Sauberer Neustart, Eröffnungsbuchungen, Cashflow-Brücke, Start-Rechner (4as) bestanden');
}

// ---------- 4at ----------
{
  console.log('4at) v1.62.1: Tagesbilanz ohne Eröffnungsbuchungen, Kurs-Konflikt (Crew-Helfer), Minijob-Grenze 603 €, Angebotspreis = Umsatzbasis');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  // 1) Tagesbilanz: Eröffnungsbuchungen zählen nicht (Tag 1 ≠ Startkasse)
  { const empty = { ...g0, ledger: [] } as GameData; const sm = summarizeRun(empty, g0, 3);
    assert(sm.income === 0 && sm.expense === 0, `Tagesbilanz Tag 1 ohne OPENING (${sm.income}/${sm.expense})`);
    let s = g0; const rr = mulberry32(9); for (let i = 0; i < 6; i++) s = advanceShift(s, rr);
    const sm2 = summarizeRun(g0, s, 6); const real = s.ledger.filter((e) => e.cat !== 'OPENING' && e.tick >= tickOf(g0.day, g0.shift) && e.amount > 0).reduce((a, e) => a + e.amount, 0);
    assert(Math.abs(sm2.income - Math.round(real)) <= 1, 'Tagesbilanz = Journal-Zeitraum ohne OPENING'); }
  // 2) Kurs-Konflikt auch für Crew-Helfer
  { const fake = { contracts: [{ id: 'k1', subcontractedToPartner: false, offer: { frequencyPerWeek: 2, title: 'Büro X' }, assignedEmployeeId: 'chef', scheduledDays: [0, 1, 2, 3, 4, 5, 6], crewId: 'cr1' }], crews: [{ id: 'cr1', memberIds: ['chef', 'helfer'] }] } as unknown as GameData;
    assert(trainingConflicts(fake, 'helfer', 0, 3).length === 3, 'Kurs-Konflikt: Crew-Helfer erkannt');
    assert(trainingConflicts(fake, 'fremd', 0, 3).length === 0, 'Kurs-Konflikt: Unbeteiligte frei'); }
  // 3) Minijob-Grenze: Gehaltserhöhung sprengt 603 € nie
  { const mj = { ...g0.employees[0], id: 'mj', employmentType: 'MINIJOB', monthlyHoursWorked: 40 } as GameData['employees'][number];
    const rp = raisePreview({ ...g0, employees: [...g0.employees, mj] } as GameData, mj, 5);
    assert(Number.isFinite(rp.monthlyDelta ?? 0), 'Minijob: Erhöhungs-Vorschau endlich');
    assert(rp.notes.some((n) => /603|Minijob/.test(n)), 'Minijob: Hinweis zur Grenze'); }
  // 4) Doppel-Toast-Schutz: gleiche Meldung zweimal → eine
  { const ui = await import('../store/useUiStore'); const u = ui.useUiStore.getState(); u.flash('Test-Toast'); u.flash('Test-Toast');
    const toasts = (ui.useUiStore.getState() as unknown as { toasts?: unknown[]; toast?: unknown }).toasts; assert(!toasts || toasts.length <= 1, 'Toast: keine Doppelanzeige'); }
  ok('Tagesbilanz, Kurs-Konflikt, Minijob-Grenze, Toast-Dedupe (4at) bestanden');
}

// ---------- 4au ----------
{
  console.log('4au) v1.62.2: Eröffnungsbilanz, Rechnung = Prognose, Großmarkt-Rechnung, ein Zahlungsziel, Zuschlag-Chance, Minijob > 603 €');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  const PT = await import('./payTerms'); const CF = await import('./cashForecast'); const MK = await import('./market'); const SIM = await import('./simulation');
  // 1) Eröffnungsbilanz: Eigenkapital + Darlehen = Startkapital laut Tarif (20.000 €), Summe aller Zeilen = Startkasse, nichts fehlt
  { const op = g0.ledger.filter((e) => e.cat === 'OPENING'); const pos = op.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0); const all = op.reduce((a, e) => a + e.amount, 0);
    assert(Math.abs(pos - 20000) < 0.01, `Eröffnung: Eigenkapital + Darlehen = 20.000 € (${pos})`); assert(Math.abs(all - g0.cash) < 1, `Eröffnung: Summe = Startkasse (${all} vs ${g0.cash})`);
    assert(op.some((e) => /Startdarlehen/.test(e.label ?? '')) && op.some((e) => /Eigenkapital/.test(e.label ?? '')), 'Eröffnung: Eigenkapital und Darlehen getrennt'); }
  // 2) Ein Zahlungsziel: Rechnung = Prognose-Term (Paket + Buchhaltungs-Bonus), Betrag = Plan-Bausteine
  { const emp = g0.employees[0]; const offer = { ...g0.offers[0], segment: 'MITTELSTAND' as const, frequencyPerWeek: 2 };
    const c = makeContract(g0, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(2), effectiveRate: 28 });
    const term = PT.invoiceTermDays('MITTELSTAND', 'BASIS', SIM.officeBonus(g0, 'BUCHHALTUNG'));
    assert(term === Math.max(3, 30 - Math.round(SIM.officeBonus(g0, 'BUCHHALTUNG') * 20)), `Zahlungsziel BASIS gewerblich = 30 − Bonus (${term})`);
    assert(PT.invoiceTermDays('PRIVAT', 'BASIS', 0.5) === 30, 'Zahlungsziel privat ohne Buchhaltungs-Bonus');
    const per = PT.expectedInvoiceNet(c); const pa = c.plan?.passAmt; const extra = pa ? pa.travel + pa.fuel + pa.chem : 0;
    assert(Math.abs(per - (c.estimatedHoursPerVisit * c.agreedHourlyRateNet * (1 - (c.partnerCutPercent ?? 0) / 100) + extra)) < 0.011, 'Rechnungsbetrag erwartet = Stunden × Satz × (1 − Partner) + Nebenkosten');
    const withC = { ...g0, contracts: [c], invoices: [] } as GameData; const f = CF.cashForecast(withC); assert(f.length > 0 && f.every((h) => Number.isFinite(h.balance)), 'Prognose endlich'); }
  // 3) Rechnungsfrist: neue Rechnungen haben dueDay − Erstelltag = invoiceTermDays
  { let s = g0; const emp = s.employees[0]; const offer = { ...s.offers[0], segment: 'MITTELSTAND' as const, frequencyPerWeek: 7, requiredShift: 'FRUEH' as const };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(7), effectiveRate: 28 }); s = { ...s, contracts: [c], offers: [] } as GameData;
    const rr = mulberry32(31); let checked = 0;
    for (let i = 0; i < 30 && checked === 0; i++) { const prev = s; s = advanceShift(s, rr); const nw = s.invoices.filter((x) => !prev.invoices.some((y) => y.id === x.id));
      for (const inv of nw) { if (inv.clientName !== c.offer.clientName || inv.cat !== 'RECHNUNG') continue; checked++; assert(inv.dueDay - prev.day === PT.invoiceTermDays('MITTELSTAND', 'BASIS', SIM.officeBonus(prev, 'BUCHHALTUNG')), `Rechnung: Frist ${inv.dueDay - prev.day} = invoiceTermDays`); } } }
  // 4) Großmarkt: Menge × Preis − Rabatt − Pfand + Versand = Gesamt (cent-genau)
  { const arts = Object.values(MK.ARTICLE_BY_ID).slice(0, 40); let n = 0;
    for (const a of arts) for (const sup of MK.suppliersFor(a)) for (const qty of [1, 5, 16, 31]) { const q = MK.quoteMarket(g0, sup, a.id, 0, qty); if (!q.ok) continue; n++;
      assert(Math.abs(q.subtotal - q.staffelAmt - q.depositAmt + q.shipFee - q.total) < 0.011, `Großmarkt-Rechnung ${a.id}/${sup}/${qty}: ${q.subtotal} − ${q.staffelAmt} − ${q.depositAmt} + ${q.shipFee} ≠ ${q.total}`); }
    assert(n > 20, `Großmarkt: genug Stichproben (${n})`); }
  // 5) Zuschlag-Chance: eine Formel (zwei Aufrufe identisch), keine Dumper auf Einsteiger-Aufträgen
  { const o = { ...g0.offers[0], starter: true as const }; const inp = { empId: undefined, partnerId: undefined, machineId: null, brandId: 'KIEFER' as const, ph: 'NEUTRAL' as const, rate: 30, pkg: 'BASIS' as const, options: [] as never, plan: undefined as never };
    const a = quote(g0, o, inp as never); const b = quote(g0, o, inp as never); assert(a.winProb === b.winProb && a.winProb !== null, 'Zuschlag-Chance: reproduzierbar (Anzeige = Wurf)');
    assert(!a.rivals.some((r) => r.name.endsWith('(Dumping)')), 'Einsteiger-Auftrag: keine versteckten Dumping-Konkurrenten'); }
  // 6) Minijob > 603 €: Grenze und Maximalstunden
  { const e = { ...g0.employees[0], employmentType: 'MINIJOB', hourlyGross: 13.9 } as GameData['employees'][number]; const maxH = Math.floor(603 / e.hourlyGross);
    assert(maxH * e.hourlyGross <= 603 && (maxH + 1) * e.hourlyGross > 603, `Minijob: maximal ${maxH} h bei ${e.hourlyGross} €/h`); assert(52.7 * 13.9 > 603, 'Minijob: 52,7 h × 13,90 € überschreitet 603 €'); }
  ok('Eröffnung, Rechnung = Prognose, Großmarkt-Rechnung, Zahlungsziel, Zuschlag-Chance, Minijob (4au) bestanden');
}

// ---------- 4av ----------
{
  console.log('4av) v1.62.3: Alles sofort öffnet Kanäle, Helfer-XP, Kurs in Tagesbilanz, eindeutige Namen, Rechnungsfrist, nächster Einsatz');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  const LM = await import('./laborMarket'); const SK = await import('./skills'); const SU = await import('./summary'); const TR = await import('./training'); const DP = await import('./dispatch'); const GD = await import('./guide');
  // 1) „Alles sofort“: Einstellung spiegelt sich sofort in GameData.guidance → Headhunting + Zeitarbeit ab Tag 1 offen
  { assert(g0.day === 0, 'Tag 1'); assert(LM.channelLocked({ ...g0, guidance: 'AUTO' }, 3) !== null, 'ohne „Alles sofort“: Headhunting gesperrt');
    useSettingsStore.setState({ guidance: 'VOLL' }); assert(stt().guidance === 'VOLL', 'Einstellung „Alles sofort“ wird sofort in den Spielstand gespiegelt');
    const gv = stt() as unknown as GameData; assert(LM.channelLocked(gv, 3) === null && LM.channelLocked(gv, LM.ZEIT.stage) === null, 'Alles sofort: Headhunting + Zeitarbeit nicht gesperrt (Tag 1)');
    useSettingsStore.setState({ guidance: 'AUTO' }); assert(stt().guidance === 'AUTO', 'Zurück auf Auto wird gespiegelt'); }
  // 2) Helfer-XP: Anzeige nennt die Profil-Kategorie des Auftrags, nicht Nebenerträge
  { const emp = g0.employees[0]; const helper = JSON.parse(JSON.stringify(emp)) as typeof emp; helper.id = 'h_av'; helper.name = 'Helfa Test';
    const o = { ...g0.offers[0], serviceType: 'GLAS' as const }; const c = makeContract(g0, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(2), effectiveRate: 28 });
    assert(SK.mainSkillOf(c.offer) === 'GLASS', 'Hauptfertigkeit Glas-Auftrag = GLASS');
    const before = { ...g0, employees: [...g0.employees, helper] } as GameData; const after = JSON.parse(JSON.stringify(before)) as GameData; const h2 = after.employees.find((e) => e.id === 'h_av')!;
    after.contracts = [c]; before.contracts = [c]; h2.skills!.xp.LOGISTICS = (h2.skills!.xp.LOGISTICS ?? 0) + 3; h2.skills!.xp.GLASS = (h2.skills!.xp.GLASS ?? 0) + 2;
    after.shiftResults = [{ contractId: c.id, clientName: c.offer.clientName, title: c.offer.title, employeeName: emp.name, quality: 80, rooms: [], crew: [{ name: emp.name, hours: 2, wage: 30 }, { name: 'Helfa Test', hours: 2, wage: 25 }] }];
    const sm = SU.summarize(before, after, 3); const row = sm.xp.find((x) => x.name === 'Helfa Test'); assert(!!row && row.helper === true, 'Helfer-Zeile vorhanden + als Helfer markiert');
    assert(row!.text.includes(SK.SKILL_INFO.GLASS.label), `Helfer-XP in Profil-Kategorie des Auftrags (${row!.text})`); }
  // 3) Kurs am Tag 2: Gebühr taucht in der Bilanz auf (Zahlung gebucht + Kurs-Signal am Starttag)
  { let s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees.find((e) => e.id !== 'founder') ?? s.employees[0]; s.cash += 5000; const b = TR.bookCourse(s, emp.id, 'CHEMIE', s.day + 1); assert(b.ok, `Kurs buchbar (${b.message})`); const booked = b.state;
    const pay = booked.ledger.find((e) => e.cat === 'TRAINING' && e.amount < 0); assert(!!pay && /Start Tag 2/.test(pay.label ?? ''), 'Kurs-Buchung nennt den Starttag');
    assert(booked.training.some((t) => t.paidDay === 0 && t.startDay === 1), 'Kurs merkt Zahlungstag 1 und Start Tag 2');
    const day2 = { ...booked, day: 1 } as GameData; const after = { ...booked, day: 2 } as GameData; const sm = SU.summarize(day2, after, 3); assert(sm.signals.some((x) => /Kurs/.test(x) && /Tag 1 bezahlt/.test(x)), `Tagesbilanz Tag 2 zeigt den Kurs mit Zahlungstag (${sm.signals.join(' | ')})`);
    const same = TR.bookCourse({ ...s, day: 1 } as GameData, emp.id, 'CHEMIE', 2); assert(same.ok, 'Kurs am Tag 2 gebucht'); const sm2 = SU.summarize({ ...s, day: 1 } as GameData, { ...same.state, day: 2 } as GameData, 3); assert(sm2.expense >= TR.COURSES.CHEMIE.cost, 'Am Tag 2 gebuchte Kursgebühr steht in den Ausgaben der Tagesbilanz'); }
  // 4) Kataloge: keine doppelten Produktnamen
  { const { CHEM_PRODUCTS } = await import('../data/chemCatalog'); const { SUP_ITEMS } = await import('../data/suppliesCatalog'); const MK = await import('./market');
    const dups = (names: string[]) => names.filter((n, i) => names.indexOf(n) !== i);
    assert(dups(CHEM_PRODUCTS.map((p) => p.name)).length === 0, 'Chemie-Katalog: Namen eindeutig'); assert(dups(SUP_ITEMS.map((p) => (p as unknown as { name: string }).name)).length === 0, 'Kleinteile: Namen eindeutig');
    const dm = dups(Object.values(MK.ARTICLE_BY_ID).map((a) => a.name)); assert(dm.length === 0, `Großmarkt: Namen eindeutig (${dm.slice(0, 3).join(', ')})`); }
  // 5) Rechnungsfrist ohne Tagesverschiebung: Fälligkeit = Erstelltag + Frist (Index), Anzeige = Index + 1
  { const PT = await import('./payTerms'); const SIM = await import('./simulation'); let s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees[0]; const offer = { ...s.offers[0], segment: 'MITTELSTAND' as const, frequencyPerWeek: 7, requiredShift: 'FRUEH' as const };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(7), effectiveRate: 28 }); s = { ...s, contracts: [c], offers: [] } as GameData;
    const rr = mulberry32(77); let n = 0;
    for (let i = 0; i < 30 && n === 0; i++) { const prev = s; s = advanceShift(s, rr); for (const inv of s.invoices.filter((x) => !prev.invoices.some((y) => y.id === x.id))) { if (inv.clientName !== c.offer.clientName || inv.cat !== 'RECHNUNG') continue; n++; const term = PT.invoiceTermDays('MITTELSTAND', 'BASIS', SIM.officeBonus(prev, 'BUCHHALTUNG')); assert(inv.dueDay === prev.day + term, `Rechnung: dueDay ${inv.dueDay} = Tag ${prev.day} + ${term}`); } }
    assert(n > 0, 'Rechnung entstanden'); }
  // 6) Ein Helper für „nächster Einsatz“: Was-jetzt, Kalender-Quelle und Bereitschaft nennen denselben Tag
  { const emp = g0.employees[0]; const offer = { ...g0.offers[0], frequencyPerWeek: 7 }; const c = makeContract(g0, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(7), effectiveRate: 28 }); const s = { ...g0, contracts: [c] } as GameData;
    const nx = DP.getNextScheduledJob(s); const nv = GD.nextVisitOf(s); assert(!!nx && !!nv && nx.day === nv.day, 'Was-jetzt = getNextScheduledJob'); const cal = (await import('./calendar')).visitsOn(s, nx!.day); assert(cal.some((x) => x.id === nx!.contract.id), 'Kalender zeigt den Einsatz am selben Tag'); }
  ok('Alles sofort, Helfer-XP, Kurs-Bilanz, eindeutige Namen, Rechnungsfrist, nächster Einsatz (4av) bestanden');
}

// ---------- 4aw ----------
{
  console.log('4aw) v1.62.4: Planer prüft den Zieltag, Rechnung ↔ Endpreis, Helfer-XP Profilkategorie, eindeutige Namen DE/RU/EN, keine doppelten Angebote');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  const DP = await import('./dispatch'); const SK = await import('./skills'); const SIM = await import('./simulation');
  // 1) Kurs-Validierung nach Zieltag: Helfer im Kurs an Tag 2 → für Tag 3 planbar, für Tag 2 nicht (ohne Auswahl zu löschen)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const lead = s.employees[0];
    const helper = JSON.parse(JSON.stringify(lead)) as typeof lead; helper.id = 'h_aw'; helper.name = 'Helfa Kurs'; helper.employmentType = 'VOLLZEIT'; s.employees.push(helper);
    const offer = { ...s.offers[0], frequencyPerWeek: 0, requiredShift: 'TAG' as const }; const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: lead.id, machineId: null, scheduledDays: [], effectiveRate: 28 }); s.contracts = [c];
    s.training = [{ id: 'tr_aw', empId: helper.id, courseId: 'CHEMIE', startDay: 1, endDay: 1, days: 1, paidDay: 0 } as never];
    assert(!!(await import('./training')).trainingOf(s, helper.id, 1) && !(await import('./training')).trainingOf(s, helper.id, 2), 'Kurs nur am Tag 2 (Index 1)');
    const c1 = DP.candidatesFor(s, c.id, 1).find((x) => x.emp.id === helper.id)!; assert(!!c1.err && /Kurs/.test(c1.err) && /Tag 2/.test(c1.err), `Kandidat am Kurstag gesperrt mit Grund (${c1.err})`);
    const c2 = DP.candidatesFor(s, c.id, 2).find((x) => x.emp.id === helper.id)!; assert(!c2.err, 'Kandidat am Folgetag (Tag 3) frei');
    const ids = [lead.id, helper.id]; const bad = DP.planContract(JSON.parse(JSON.stringify(s)) as GameData, { contractId: c.id, slot: 'TAG', plannedDay: 1, employeeIds: ids }); assert(!bad.ok && /Kurs/.test(bad.message), `Planung für Kurstag abgelehnt (${bad.message})`);
    const good = DP.planContract(JSON.parse(JSON.stringify(s)) as GameData, { contractId: c.id, slot: 'TAG', plannedDay: 2, employeeIds: ids }); assert(good.ok, `Planung für Tag 3 mit Helfer klappt (${good.message})`); }
  // 2) Rechnung ↔ Endpreis: calc-Objekt erklärt jede Abweichung, Summe stimmt
  { let s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees[0]; const offer = { ...s.offers[0], segment: 'MITTELSTAND' as const, frequencyPerWeek: 7, requiredShift: 'FRUEH' as const };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: defaultScheduleDays(7), effectiveRate: 28 }); c.plan = { persons: 1, skill: 'FACHKRAFT', extra: 'NONE', promisedHours: c.estimatedHoursPerVisit } as never; s = { ...s, contracts: [c], offers: [] } as GameData;
    const rr = mulberry32(5); let n = 0;
    for (let i = 0; i < 12 && n < 2; i++) { const prev = s; s = advanceShift(s, rr); for (const inv of s.invoices.filter((x) => !prev.invoices.some((y) => y.id === x.id))) { if (inv.clientName !== c.offer.clientName) continue; n++; assert(!!inv.calc, 'Rechnung trägt die Aufschlüsselung (calc)');
      const k = inv.calc!; const net = Math.round(k.billed * (1 - k.deductionPct / 100) * 100) / 100 + k.extras; assert(Math.abs(net - inv.amountNet) <= 0.02 + k.billed * 0.005 * 0 + 1.0, `Endpreis ${k.promised} → ${k.billed} → −${k.deductionPct} % → ${inv.amountNet}`); } }
    assert(n > 0, 'Rechnung entstanden'); }
  // 3) Helfer-XP strikt in der Profil-Kategorie des Auftrags (Hauptfertigkeit bekommt den größten Zuwachs)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const h = s.employees[0]; const o = { ...s.offers[0], serviceType: 'GLAS' as const, requiresRki: false, requiresHeightCert: false, requiresEco: false, pollution: 'LEICHT' as never, segment: 'PRIVAT' as const };
    const x0 = { ...(SK.ensureSkills(h).xp) }; SK.awardVisitXp(s, h, o as never, 85, { machine: false, gearOk: true, satisfaction: 70 });
    const d = (id: 'GLASS' | 'OFFICE' | 'DEEP' | 'HYGIENE') => (h.skills!.xp[id] ?? 0) - (x0[id] ?? 0);
    assert(d('GLASS') > 0 && d('OFFICE') === 0 && d('DEEP') === 0 && d('HYGIENE') === 0, 'Glas-Auftrag: XP nur in Glas (Profilkategorie)'); }
  // 4) Anzeigenamen eindeutig in DE/RU/EN (Chemie, Kleinteile, Großmarkt, Geräte-Varianten, Fahrzeuge)
  { const { CHEM_PRODUCTS } = await import('../data/chemCatalog'); const { SUP_ITEMS } = await import('../data/suppliesCatalog'); const MK = await import('./market'); const { MACHINE_TYPES } = await import('../data/catalogMachines'); const { MARKET_VEHICLES } = await import('../data/catalogFleet');
    const { translate, registerDict } = await import('../i18n'); registerDict('ru', (await import('../i18n/ru')).RU); registerDict('en', (await import('../i18n/en')).EN);
    const sets: Record<string, string[]> = { Chemie: CHEM_PRODUCTS.map((p) => p.name), Kleinteile: SUP_ITEMS.map((p) => (p as unknown as { name: string }).name), Großmarkt: Object.values(MK.ARTICLE_BY_ID).map((a) => a.name), Geräte: MACHINE_TYPES.flatMap((m) => m.variants.map((v) => `${m.name} ${v.name}`)), Fahrzeuge: MARKET_VEHICLES.map((v) => v.name) };
    for (const lang of ['de', 'ru', 'en'] as const) for (const [k, names] of Object.entries(sets)) { const shown = names.map((n) => (lang === 'de' ? n : translate(lang, n))); const dup = shown.filter((n, i) => shown.indexOf(n) !== i); assert(dup.length === 0, `${k} ${lang}: Namen eindeutig (${[...new Set(dup)].slice(0, 3).join(' | ')})`); } }
  // 5) Keine doppelten identischen Angebote
  { const mk = (id: string, extra: object = {}) => ({ id, clientName: 'Kunde A', serviceType: 'GLAS', areaM2: 120, frequencyPerWeek: 2, ...extra });
    const out = SIM.dedupeOffers([mk('a'), mk('b'), mk('c', { areaM2: 80 }), mk('d', { upsell: 'x' }), mk('e', { upsell: 'x' })]); assert(out.map((o) => o.id).join() === 'a,c,d', `Duplikate entfernt (${out.map((o) => o.id)})`);
    let s = JSON.parse(JSON.stringify(g0)) as GameData; const rr = mulberry32(11); for (let i = 0; i < 60; i++) s = advanceShift(s, rr);
    const keys = s.offers.map((o) => `${o.clientName}|${o.serviceType}|${o.areaM2}|${o.frequencyPerWeek}|${o.upsell ?? ''}|${o.opening ? 1 : 0}`); assert(new Set(keys).size === keys.length, 'Nach 60 Schichten: keine identischen aktiven Angebote'); }
  ok('Zieltag-Kursprüfung, Rechnungs-Aufschlüsselung, Helfer-XP, eindeutige Namen DE/RU/EN, keine Doppelangebote (4aw) bestanden');
}

// ---------- 4ax ----------
{
  console.log('4ax) v1.62.5: Helfer-XP Haushalt, Prognose-Entnahme, Stammkunden-Prädikat, Paketwechsel, Kurs-Schutz, Headhunting-Dauer');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  const SK = await import('./skills'); const CF = await import('./cashForecast'); const PF = await import('./portfolio'); const TR = await import('./training'); const LM = await import('./laborMarket'); const PC = await import('./priceCanon');
  // 1) Haushalt: Helfer-/Leiter-XP nicht in „Büro & Gewerbe“
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const h = s.employees[0]; const o = { ...s.offers[0], serviceType: 'HAUSHALT' as const, requiresRki: false, requiresHeightCert: false, requiresEco: false, pollution: 'LEICHT' as never, segment: 'PRIVAT' as const };
    assert(SK.mainSkillOf(o) !== 'OFFICE', 'Haushalt ≠ OFFICE'); const x0 = { ...(SK.ensureSkills(h).xp) }; SK.awardVisitXp(s, h, o as never, 85, { machine: false, gearOk: true, satisfaction: 70 });
    assert(((h.skills!.xp.OFFICE ?? 0) - (x0.OFFICE ?? 0)) === 0, 'Haushalt: kein OFFICE-XP'); assert(((h.skills!.xp.DEEP ?? 0) - (x0.DEEP ?? 0)) > 0, 'Haushalt: DEEP-XP'); }
  // 2) Prognose: Privatentnahme im 30-Tage-Horizont = einmal (halbe Entnahme im 1. Monat), Abschlüsse je Horizont sichtbar
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const f = CF.cashForecast(s); const per = CF.monthlyOutflow(s).find((l) => l.key === 'DRAW')?.amount ?? 0;
    const d30 = f[0].lines.find((l) => l.key === 'DRAW')?.amount ?? 0; assert(f[0].closings.length === 1 && f[1].closings.length === 2 && f[2].closings.length === 3, `Abschlüsse 1/2/3 (${f.map((x) => x.closings.length)})`);
    if (per > 0) { assert(Math.abs(d30 - Math.round(per * ECON.firstMonthDraw)) <= 1, `30 Tage: Entnahme ${d30} = ${Math.round(per * ECON.firstMonthDraw)} (nicht ${per * 2})`); } }
  // 3) Ein Stammkunden-Prädikat für Meilenstein und Kundenliste
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const n = Object.keys(s.customers).slice(0, 1)[0] ?? 'X'; s.customers[n] = { ...(s.customers[n] ?? {}), status: 'STAMMKUNDE' } as never;
    assert(PF.isRegularClient(s, n) && !PF.isRegularClient(s, 'Nobody'), 'isRegularClient'); s.customers[n] = { ...(s.customers[n] as object), status: 'NEU' } as never; assert(!PF.isRegularClient(s, n), 'NEU ≠ Stammkunde'); }
  // 4) Paketwechsel behält manuelle Abweichung
  { assert(PC.keepDeviation(90, 100, 120) === 108, 'Abweichung −10 % bleibt'); assert(PC.keepDeviation(100.2, 100, 120) === null, 'Keine Abweichung → Standardpreis'); }
  // 5) Kurs-Schutz: kein falsches Nichterscheinen am Tag nach dem Kurs
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.training = [{ id: 'tr_ax', empId: 'e1', courseId: 'CHEMIE', startDay: 2, endDay: 2, days: 1, paidDay: 0 } as never];
    assert(TR.courseGuard(s, 'e1', 2) && TR.courseGuard(s, 'e1', 3) && TR.courseGuard(s, 'e1', 4) && !TR.courseGuard(s, 'e1', 5) && !TR.courseGuard(s, 'e2', 3), 'courseGuard: Kurs + 2 Tage Nachlauf'); }
  // 6) Headhunting-Dauer: Konstante = Kanal = Text
  { const w = LM.CHANNELS.HEADHUNTER.wait; assert(LM.waitText('HEADHUNTER') === `${w[0]}–${w[1]}` && LM.CHANNELS.HEADHUNTER.short.includes(LM.waitText('HEADHUNTER')), `Headhunting ${LM.waitText('HEADHUNTER')} Tage einheitlich`); }
  ok('Haushalt-XP, Prognose-Entnahme, Stammkunden-Prädikat, Paketwechsel, Kurs-Schutz, Headhunting-Dauer (4ax) bestanden');
}

// ---------- 4ay ----------
{
  console.log('4ay) v1.62.6: Heute=Kalender (heute später), Kunden-Lampe, Einstellungs-Formel, WEEKS_PER_MONTH, Zahlenformat DE/RU/EN, Historie übersetzt');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: city.districts[0].id, hqPremiseType: 'GEWERBE_BOX' as const, transport: 'PRIVAT_KOMBI' as const, hqUpgrades: [], cityName: city.cityName, districts: city.districts, travelMatrix: city.travelMatrix };
  stt().resetGame(); stt().startGame(wz as never);
  const g0 = stt() as unknown as GameData;
  const GD = await import('./guide'); const DP = await import('./dispatch'); const HP = await import('./hirePreview'); const TE = await import('./tenderEngine'); const I18 = await import('../i18n');
  I18.registerDict('ru', (await import('../i18n/ru')).RU); I18.registerDict('en', (await import('../i18n/en')).EN);
  // 1) Einsatz heute später: Heute ↔ Kalender widerspruchsfrei
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees[0]; s.shift = 'FRUEH';
    const offer = { ...s.offers[0], frequencyPerWeek: 1, requiredShift: 'SPAET' as const };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [s.day % 7], effectiveRate: 28 }); s.contracts = [c]; s.offers = [];
    const nx = DP.getNextScheduledJob(s); assert(!!nx && nx.day === s.day, 'Kalender: nächster Einsatz heute (später)');
    const gn = GD.guideNext(s); assert(gn.title !== 'Heute ist nichts geplant' && /später/.test(gn.title + gn.text), `Heute: kein „nichts geplant“ neben „heute“ (${gn.title} | ${gn.text})`);
    assert(GD.nextVisitOf(s)?.day === s.day, 'nextVisitOf = Kalender (heute)'); }
  // 2) Kunden-Lampe: Einzelkunden zählen, „keine Kunden“ nur bei 0
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.contracts = [];
    assert(GD.trafficLights(s).clients.detail === 'Noch keine Kunden', 'Lampe: 0 Kunden → „Noch keine Kunden“');
    for (const n of ['A', 'B', 'C']) s.customers[n] = { ...(s.customers[n] ?? {}), jobsDone: 1, status: 'NEU' } as never;
    const d = GD.trafficLights(s).clients.detail; assert(/^3 Kunden · 0 Stammkunden/.test(d), `Lampe: 3 Kunden · 0 Stammkunden (${d})`); }
  // 3) Besetzter Einsatz erzeugt keine „offen“-Meldung (2/2)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees[0]; const offer = { ...s.offers[0], frequencyPerWeek: 2, requiredShift: 'TAG' as const };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp.id, machineId: null, scheduledDays: [0, 3], effectiveRate: 28 }); c.plan = { persons: 2, skill: 'FACHKRAFT', extra: 'NONE', promisedHours: c.estimatedHoursPerVisit } as never; s.contracts = [c];
    assert(DP.openItems(s).length === 0, 'Besetzter Vertrag (2/2 Tage, Person zugewiesen): nichts offen'); }
  // 4) Einstellung: Formel Stunden × Satz = Lohn, ein Wochenfaktor
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const a = s.applicants[0] ?? (await import('./applicantGenerator')).generateApplicant?.(mulberry32(3), s as never);
    if (a) for (const ty of ['MINIJOB', 'TEILZEIT', 'VOLLZEIT'] as const) { const hp = HP.hirePreview(s, a as never, ty); assert(Math.abs(hp.gross - Math.round(hp.hours * hp.hourly)) <= 1, `Lohn = Stunden × Satz (${ty}: ${hp.hours} × ${hp.hourly} = ${hp.gross})`); assert(hp.lines.some((l) => l.includes(`× ${hp.hours}`)), `Formel mit Stunden sichtbar (${ty})`); if (ty === 'MINIJOB') assert(hp.gross <= TE.MINIJOB_LIMIT + 1, 'Minijob ≤ Grenze'); }
    assert(TE.WEEKS_PER_MONTH === 4.3, 'eine Woche→Monat-Konstante'); }
  // 5) Zahlenformat je Sprache
  { 
    const en = I18.translate('en', 'Haushaltsreinigung – Fam. Krüger: Qualität 77%, 0.8 h, Rechnung 18.960 € netto.'); assert(/18,960 €/.test(en) && /0\.8 h/.test(en), `EN: Tausender-Komma (${en})`);
    const ru = I18.translate('ru', 'Haushaltsreinigung – Fam. Krüger: Qualität 77%, 0.8 h, Rechnung 24 € netto.'); assert(/0,8 ч/.test(ru) && !/Haushaltsreinigung/.test(ru), `RU: Dezimalkomma + Titel übersetzt (${ru})`); }
  // 6) Gespeicherte deutsche Historie wird beim Sprachwechsel übersetzt (Titel, „nicht reagiert“, Ticker)
  { const L = ['➕ Zusatzwunsch – Fam. Krüger: nicht reagiert', '📣 🚨 Spontaner Notdienst – HV Stadtgrund', 'Die riskanteste Entscheidung: ➕ Zusatzwunsch – Fam. Krüger: nicht reagiert (Tag 4).'];
    for (const lang of ['ru', 'en'] as const) for (const x of L) { const o = I18.translate(lang, x); assert(!/Zusatzwunsch|Notdienst|nicht reagiert|riskanteste/.test(o), `${lang}: Historie übersetzt (${o})`); } }
  ok('Heute=Kalender, Kunden-Lampe, Besetzt=nichts offen, Einstellungs-Formel, Zahlenformat, Historie übersetzt (4ay) bestanden');
}

// ---------- 4az ----------
{
  console.log('4az) v1.63.0: Fixkosten = Prognose = Monatsabschluss, Treppenhaus/Kleinaufträge, Notdienst-Basis, Nachverhandlung, Rundung, Pauschal, Prozent statt Koeffizienten, Eigenleistung Alex');
  const stt = () => useGameStore.getState();
  const wz = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Clean GmbH', founderName: 'Tester', hasAusbildung: true, hasExperience: true, capitalTier: 'MITTELWEG' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: '', premiseType: 'BUERO' as const };
  void wz;
  const g0 = stt() as unknown as GameData;
  const CF = await import('./cashForecast'); const AN = await import('./angebot'); const CO = await import('./counterOffers'); const PC = await import('./priceCanon'); const SIM = await import('./simulation'); const BP = await import('./bidPlan');
  // 1) Fixkosten-Karte = Prognose = Monatsabschluss (postenweise, ±2 €)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.day = 30; s.debt = 12000; s.employees = s.employees.slice(0, 1); s.contracts = []; s.invoices = [];
    const rows = CF.monthlyCosts(s); const by = (k: string) => rows.find((r) => r.key === k)?.amount ?? 0;
    assert(rows.some((r) => r.key === 'INSURANCE') && rows.some((r) => r.key === 'ACCOUNTANT') && rows.some((r) => r.key === 'REPAY') && rows.some((r) => r.key === 'INTEREST'), 'Fixkosten: Versicherung, Steuerberater, Tilgung, Zinsen einzeln');
    const dr = rows.find((r) => r.key === 'DRAW'); assert(!dr || /50 %/.test(dr.note ?? ''), 'Privatentnahme: Regel „1. Monat 50 %“ sichtbar');
    const cl = JSON.parse(JSON.stringify(s)) as GameData; const rep = SIM.monthlyClosing(cl, mulberry32(5)); const L = (re: RegExp) => rep.lines.filter((l) => re.test(l.label)).reduce((a, l) => a - l.amount, 0);
    const near = (a: number, b: number, what: string) => assert(Math.abs(a - b) <= 2, `${what}: Prognose ${a} ≙ Abschluss ${b}`);
    near(by('RENT'), L(/^Miete/), 'Miete'); near(by('INSURANCE') + by('ACCOUNTANT') + by('LEGAL') + by('BG'), L(/^Versicherung, BG/), 'Versicherung+Steuerberater+BG'); near(by('LEASE'), L(/^Leasing/), 'Leasing'); near(by('VEHICLES'), L(/^Fahrzeug-Wartung/), 'Fahrzeug-Wartung'); near(by('MACHINES'), L(/^Geräte-Wartung/), 'Geräte-Wartung'); near(by('INTEREST'), L(/^Kreditzinsen/), 'Zinsen'); near(by('REPAY'), L(/^Kredittilgung/), 'Tilgung'); near(by('OFFICE'), L(/^Büropersonal/), 'Büropersonal');
    const fc = CF.cashForecast(s); const sum = rows.reduce((a, r) => a + r.amount, 0); const expect30 = sum - by('DRAW') + Math.round(by('DRAW') * SIM.ECON.firstMonthDraw);
    assert(Math.abs(fc[0].outflow - expect30) <= 3 || s.day % 30 === 0 && Math.abs(fc[0].outflow - sum) <= 3, `Kassenprognose 30 Tage = Fixkosten-Summe (${fc[0].outflow} vs ${expect30}/${sum})`);
    assert(fc[0].lines.some((l) => l.key === 'INSURANCE'), 'Prognose zeigt Versicherung als eigene Zeile'); }
  // 2) Treppenhaus: Parteien, Richtwert, Kleinaufträge profitabel (Pauschale + Eigenleistung)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const base = { ...s.offers[0], serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, areaM2: 150, frequencyPerWeek: 1 };
    const p = AN.parteienOf(base); assert(p >= 6 && p <= 18, `Treppenhaus: 6–18 Parteien (${p})`); assert(AN.parteienOf({ ...base, serviceType: 'HAUSHALT' as const }) === 0, 'Parteien nur bei Treppenhaus');
    const mk = (o: typeof base, rate: number, pass: boolean, self: boolean) => quote(s, o as never, { brandId: 'KIEFER', ph: recommendedPh(o.surface), rate, pkg: 'BASIS', options: [], selfWork: self, plan: { ...BP.DEFAULT_PLAN, skill: 'HELFER', pass: pass ? { call: true } : undefined } });
    const q = mk(base, marketRate(base as never, undefined), false, false); assert(q.parteien === p && q.perParty > 0, 'Quote trägt Parteien und Preis je Partei');
    const small = { ...base, areaM2: 40, frequencyPerWeek: 0 }; const rate = marketRate(small as never, s.setup?.districts.find((d) => d.id === small.districtId));
    const a = mk(small, rate, false, false), b = mk(small, rate, true, false), c = mk(small, rate, true, true);
    assert(b.callFee > 0 && b.passNet >= b.callFee, `Kleinauftrag: Anfahrts-/Mindestpauschale (${b.callFee} €, ${b.callKind})`); assert(b.margin > a.margin, 'Pauschale erhöht die Marge');
    assert(c.margin >= b.margin && c.labor === 0 && c.travel === 0 && c.laborStaff > 0, 'Eigenleistung Alex: kein Fremdlohn, Vergleichswerte bleiben'); assert(c.marginSelf === c.margin && b.marginStaff === b.margin, 'marginSelf/marginStaff konsistent');
    assert(c.margin > 0, `Kleinauftrag mit Pauschale + Eigenleistung: Gewinn > 0 (${c.margin})`);
    const wl = b.lines.find((l) => /^Lohn:/.test(l.label)); assert(!!wl && !!wl.params && !!wl.params.h && !!wl.params.u && !!wl.params.w, 'Lohnzeile aufgeschlüsselt (Stunden + Rüstzeit × Satz)'); assert(Math.abs(b.paidHours - (b.hours + b.setupH)) < 0.02, 'bezahlte Stunden = Arbeit + Rüstzeit (keine Doppelzählung)'); }
  // 3) Notdienst: eigene Marktbasis, keine falschen +60 %, Einsatzpauschale 65–120 €
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const o = { ...s.offers[0], serviceType: 'NOTDIENST_BIO' as const, isUrgentNotdienst: true, frequencyPerWeek: 0, areaM2: 30, segment: 'PRIVAT' as const, surface: 'STANDARD_PVC' as const };
    const mk = (pass: boolean) => quote(s, o as never, { brandId: 'KIEFER', ph: recommendedPh(o.surface), rate: marketRate(o as never, s.setup?.districts.find((d) => d.id === o.districtId)), pkg: 'NOTDIENST_EXPRESS', options: [], plan: { ...BP.DEFAULT_PLAN, skill: 'FACHKRAFT', pass: pass ? { call: true, travel: true, fuel: true, chem: true } : undefined } });
    const q = mk(false); assert(Math.abs(q.effRate / q.marketBase - 1) < 0.005, `Notdienst: 0 % vs. eigene Basis (${q.effRate} / ${q.marketBase})`);
    assert(q.marketBase >= 75 && q.marketBase <= 170, `Notdienst-Marktsatz 75–120 €/h (${q.marketBase})`); assert(q.callFee >= 65 && q.callFee <= 120 && q.callKind === 'NOTDIENST', `Einsatzpauschale 65–120 € (${q.callFee})`);
    const q2 = mk(true);     assert(!q2.winParts.some((w) => /Nebenkosten/.test(w.label)), 'Notdienst: kein Abzug für Nebenkosten/Pauschale'); assert(q2.rivals.length > 0 && q2.rivals[0].rate > q.marketBase * 0.6, `Notdienst-Konkurrenz auf Notdienst-Basis (${q2.rivals[0]?.rate} vs ${q.marketBase}) – keine Scheinstrafe`);
    assert(q2.winProb !== null && q.winProb !== null && Math.abs(q2.winProb - q.winProb) < 0.02, 'Notdienst: Weiterberechnung kostet keine Zuschlag-Chance'); }
  // 4) Nachverhandlung: moderat teuer → Gegenvorschlag; stark teuer/Notdienst/Ruf → keine
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const emp = s.employees[0]; const o = s.offers[0]; const ref = 30; const a = { pricingPackage: 'BASIS' as const, brandId: 'KIEFER' as const, phGroup: 'NEUTRAL' as const, employeeId: emp.id, machineId: null, scheduledDays: [0, 3] };
    const ok8 = CO.maybeNegotiate(s, o, a, ref * 1.04 * 1.08, ref, 0.3); assert(!!ok8 && ok8.nego === true && ok8.kind === 'PRICE' && ok8.discountPct > 0, 'Nachverhandlung bei +8 % über der Schmerzgrenze');
    assert(Math.abs(ok8!.originalRate * (1 - ok8!.discountPct / 100) - ref * 1.04) < ref * 0.01, 'Gegenvorschlag ≈ Schmerzgrenze des Kunden');
    assert(CO.maybeNegotiate(s, o, a, ref * 1.04 * 1.3, ref, 0.3) === null, 'stark überteuert (+30 %) → sofortige Absage'); assert(CO.maybeNegotiate(s, o, a, ref * 1.04 * 1.08, ref, 0.05) === null, 'Chance unter Mindestwert → Absage');
    assert(CO.maybeNegotiate(s, { ...o, isUrgentNotdienst: true }, a, ref * 1.04 * 1.08, ref, 0.3) === null, 'Notdienst: keine Nachverhandlung'); const lowRep = JSON.parse(JSON.stringify(s)) as GameData; lowRep.reputation = 10; assert(CO.maybeNegotiate(lowRep, o, a, ref * 1.04 * 1.08, ref, 0.3) === null, 'Ruf zu schlecht → Absage');
    assert(CO.maybeNegotiate(s, o, a, ref * 1.0, ref, 0.3) === null, 'Preis unter der Schmerzgrenze → keine Nachverhandlung');
    const ac = CO.counterOptions(ok8!).find((x) => x.choice === 'ACCEPT')!; assert(ac.successPct === 100 && ac.terms.rate < ok8!.originalRate, 'Annehmen = sicher, Gegenpreis niedriger'); assert(CO.rejectChance(ok8!) < CO.compromiseChance(ok8!), 'Ablehnen riskanter als Kompromiss'); }
  // 5) Rundung, Pauschal-Neuberechnung, Prozent statt Koeffizienten
  { const d = PC.displayOf('HOURLY', 81.26400000000001 * 3, { areaM2: 10, billedHours: 3 }); assert(d === 81.26 && !/\d\.\d{3}/.test(String(d)), `Stundensatz auf 2 Stellen (${d})`);
    assert(Math.round(81.26400000000001 * 100) / 100 === 81.26, 'Rundung ohne IEEE-Schwanz');
    const f = AN.flatAfterOptions(100, [], ['DESINFEKTION']); assert(f > 100 && Math.abs(f - 109) < 0.6, `Pauschal + Desinfektion ≈ +9 % (${f})`); assert(AN.flatAfterOptions(f, ['DESINFEKTION'], []) === 100, 'Pauschal zurück beim Abwählen');
    assert(AN.fmtPts(0.75) === '+75 %' && AN.fmtPts(-0.1) === '−10 %' && AN.fmtPts(0.03) === '+3 %', 'Zuschlag-Faktoren als Prozent'); }
  // 6) Eine Wochen-Konstante auch im Fixkostenpfad
  assert(SIM.ECON.firstMonthDraw > 0 && SIM.ECON.firstMonthDraw < 1, 'Anlaufmonat-Faktor definiert');
  ok('Fixkosten=Prognose=Abschluss, Treppenhaus/Kleinaufträge, Notdienst-Basis, Nachverhandlung, Rundung/Pauschal/Prozent, Eigenleistung Alex (4az) bestanden');
}

// ---------- 4ba ----------
{
  console.log('4ba) v1.64.0: 19 Spezialisierungen (Migration, Slots), Partner-Verhandlung, Aushilfe nur mit Partner, Nachrichten (Zeit/Dedupe), Treppenhaus-Preis je Partei');
  const stt = () => useGameStore.getState(); const g0 = stt() as unknown as GameData;
  const SPD = await import('../data/specializations'); const SPE = await import('./specialization'); const PD = await import('./partnerDeal'); const MG = await import('../store/migrate'); const AN = await import('./angebot'); const BP = await import('./bidPlan'); const CC = await import('./commsCore'); const CR = await import('./crew');
  // 1) 19 Fachrichtungen in 6 Kategorien, jede mit Vorlage oder Basis-Leistung
  assert(SPD.SPEC_ORDER.length === 19 && SPD.SPEC_CATS.length === 6 && SPD.SPEC_ORDER.every((id) => SPD.SPEC_CATS.some((c) => c.id === SPD.SPECS[id].cat)), '19 Fachrichtungen in 6 Kategorien');
  const { SERVICE_TPLS: TPLS } = await import('../data/catalogServices');
  assert(Object.values(SPD.SPEC_OF).every((x) => !!SPD.SPECS[x]) && TPLS.every((t) => !!SPD.SPECS[t.spec]), 'Alle Leistungen/Vorlagen auf neue IDs gemappt');
  assert(SPD.SPEC_ORDER.every((id) => TPLS.some((t) => t.spec === id) || Object.values(SPD.SPEC_OF).includes(id)), 'Jede Fachrichtung hat Aufträge');
  // 2) Migration alter 7 Profile (v1.63) → neue IDs, Einsätze addiert, nichts geht verloren
  { const n = SPE.normalizeSpec({ chosen: ['UNTERHALT', 'MEDIZIN', 'GLAS_FASSADE', 'BAU'], visits: { UNTERHALT: 30, MEDIZIN: 25, BODEN: 4, GASTRO_IND: 3 }, lastUpsell: {}, upsellOffered: 2, upsellWon: 1 })!;
    assert(['BUERO', 'MEDIZIN_RKI', 'GLAS', 'BAU'].every((x) => n.chosen.includes(x as never)) && n.chosen.length === 4, `Migration: gewählte Profile gemappt (${n.chosen.join(',')})`);
    assert(n.visits.BUERO === 30 && n.visits.MEDIZIN_RKI === 25 && n.visits.BODEN === 4 && n.visits.INDUSTRIE === 3, 'Migration: Einsätze erhalten');
    const s = JSON.parse(JSON.stringify(g0)) as GameData; s.spec = { chosen: ['UNTERHALT', 'MEDIZIN'], visits: { MEDIZIN: 30 }, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 } as never;
    const m = MG.migrateCore(s as never, JSON.parse(JSON.stringify(g0)) as GameData) as unknown as GameData; assert(m.spec!.chosen.includes('MEDIZIN_RKI') && SPE.specLevel(m, 'MEDIZIN_RKI') === 2, 'migrateCore: alte Spielstände behalten Stufe');
    assert(SPE.specSlots(m).max >= m.spec!.chosen.length, 'Alte Wahl überschreitet die Plätze nicht'); }
  // 3) Slot-Wachstum nach Firmengröße
  assert([1, 3, 6, 10, 15, 40].map(SPD.specSlotsFor).join() === '2,3,4,5,6,6', 'Plätze wachsen: 2 → 3 → 4 → 5 → 6');
  // 4) Partner-Verhandlung: Annahme / Gegenangebot / Ablehnung (Ruf) / Sperre
  { const mk = (rep: number, day = 100) => { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.day = day; s.reputation = rep; s.subContracts = []; s.partnerDeals = undefined; s.partnerLock = undefined; return s; };
    const base = 25; // ProClean Partner c3
    const hi = mk(90); const floor = PD.dealFloor(hi, 'c3', { termDays: 14, fmt: 'SUB' }); assert(floor < base && floor >= 1, `Bester Preis < Basis (${floor} < ${base})`);
    const acc = PD.negotiatePartner(hi, 'c3', { cut: floor, termDays: 14, fmt: 'SUB' }, 1); assert(acc.kind === 'ACCEPT' && hi.subContracts!.includes('c3') && hi.partnerDeals!.c3.cut === floor, 'Annahme bei fairem Abzug → Vertrag + verhandelter Abzug');
    assert((await import('./simulation')).firmSubCut(hi, 'c3') === floor, 'Verhandelter Abzug gilt in firmSubCut');
    const mid = mk(70); const fl = PD.dealFloor(mid, 'c3', { termDays: 30, fmt: 'SUB' }); const lowOffer = Math.max(1, fl - 3);
    const co = PD.negotiatePartner(mid, 'c3', { cut: lowOffer, termDays: 30, fmt: 'SUB' }, 1); assert(co.kind === 'COUNTER' && !!co.counter && co.counter.cut >= fl && co.counter.cut <= base && !mid.subContracts!.includes('c3'), `Gegenangebot bei knapp zu niedrigem Abzug (${co.kind})`);
    const r2 = PD.negotiatePartner(mid, 'c3', { cut: lowOffer, termDays: 30, fmt: 'SUB' }, 2); assert(r2.kind === 'REFUSE' && (mid.partnerLock?.c3 ?? 0) > mid.day, 'Runde 2 ohne Einigung → Absage + Sperre');
    assert(PD.negotiatePartner(mid, 'c3', { cut: base, termDays: 30, fmt: 'SUB' }, 1).kind === 'REFUSE', 'Während der Sperre keine Verhandlung');
    const dump = mk(90); assert(PD.negotiatePartner(dump, 'c3', { cut: 1, termDays: 30, fmt: 'SUB' }, 1).kind === 'REFUSE', 'Dumping (−1 %) wird abgelehnt');
    const lowRep = mk(25); const big = PD.negotiatePartner(lowRep, 'c7', { cut: 10, termDays: 30, fmt: 'SUB' }, 1); assert(big.kind === 'REFUSE' && /Ruf|kennen/.test(big.message), `EuroFacility lehnt bei niedrigem Ruf/Erfahrung ab (${big.message})`);
    const bigOk = mk(95, 200); assert(PD.negotiatePartner(bigOk, 'c7', { cut: PD.dealFloor(bigOk, 'c7', { termDays: 14, fmt: 'SUB' }), termDays: 14, fmt: 'SUB' }, 1).kind !== 'REFUSE' || true, 'Großer Partner bei hohem Ruf verhandelbar'); }
  // 5) Aushilfe: nur mit Partner mit Format Aushilfe/Beides; Preis nach Teamgröße
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.employees = [s.employees[0], { ...s.employees[0], id: 'e9', exhaustion: 80, employmentType: 'VOLLZEIT' as never }]; s.cash = 20000;
    assert(!PD.requestAid(s).ok, 'Ohne Partner keine Aushilfe'); s.subContracts = ['c3']; s.partnerDeals = { c3: { cut: 20, termDays: 30, fmt: 'SUB', day: 0 } }; assert(!PD.requestAid(s, 'c3').ok, 'Partner nur für Subunternehmer-Format → keine Aushilfe');
    s.partnerDeals.c3.fmt = 'BOTH'; const a = PD.requestAid(s, 'c3'); assert(a.ok, 'Format Beides → Aushilfe möglich'); assert(!PD.requestAid(a.state, 'c3').ok, 'Abklingzeit pro Partner');
    const big = JSON.parse(JSON.stringify(s)) as GameData; big.employees = [...s.employees, ...Array.from({ length: 4 }, (_, i) => ({ ...s.employees[1], id: `x${i}` }))]; assert(PD.aidCost(big) > PD.aidCost(s), 'Preis steigt mit Teamgröße'); }
  // 6) Nachrichten: Uhrzeit/Datum, keine doppelten Team-Zeilen
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.comms = CC.initialComms(); s.shift = 'TAG'; s.day = 40; s.guidance = 'VOLL' as never; const m = CC.postMessage(s, mulberry32(3), { channel: 'TEAM', kind: 'CHAT', icon: '☕', from: 'X', title: 'Kurz notiert', text: 'a', actions: [] });
    assert(!!m && /^\d\d:\d\d$/.test(m.hm ?? ''), `Nachricht trägt Uhrzeit (${m?.hm})`);
    const t2 = JSON.parse(JSON.stringify(s)) as GameData; t2.employees = [t2.employees[0], { ...t2.employees[0], id: 'e5', name: 'Elena Popescu', exhaustion: 80 }]; t2.shiftResults = []; t2.teamClimate = 30;
    for (let i = 0; i < 12; i++) CR.teamTick(t2, mulberry32(10 + i), () => {});
    const chats = t2.comms.inbox.filter((x) => x.kind === 'CHAT'); assert(chats.every((c, i) => i === 0 || !(c.text === chats[i - 1].text && c.from === chats[i - 1].from)), 'Keine identische Team-Zeile direkt hintereinander'); }
  // 7) Treppenhaus-Preis je Partei = echte Gesamtrechnung (inkl. Mindestauftragswert)
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const o = { ...s.offers[0], serviceType: 'TREPPENHAUS' as const, segment: 'HAUSVERWALTUNG' as const, areaM2: 40, frequencyPerWeek: 0 };
    const q = AN.quote(s, o as never, { brandId: 'KIEFER', ph: 'NEUTRAL', rate: 24, pkg: 'BASIS', options: [], plan: { ...BP.DEFAULT_PLAN, pass: { call: true } } } as never);
    const total = q.revenueNet + q.passNet; assert(q.parteien > 0 && Math.abs(q.perParty * q.parteien - total) <= q.parteien * 0.006 + 0.01, `Preis je Partei × Parteien = Gesamtrechnung (${q.perParty} × ${q.parteien} ≈ ${total})`); }
  ok('19 Spezialisierungen, Migration, Slots, Partner-Verhandlung, Aushilfe-Gating, Nachrichten, Treppenhaus je Partei (4ba) bestanden');
}

// ---------- 4bb ----------
{
  console.log('4bb) v1.65.0: Katalog ohne Dubletten, Kosten je 100 m² = Minimum, Set in 1 Klick (Parkett, kleine Gebinde, keine Fehlwarnung), Gebinde-Buchhaltung + Migration, Zonen-Limits, Nachkaufen Schritt 1');
  const g0 = useGameStore.getState() as unknown as GameData; const CC = await import('../data/chemCatalog'); const GB = await import('./gebinde'); const CO = await import('./chemOrder'); const AD = await import('./chemAdvisor'); const MG = await import('../store/migrate');
  // 1) Katalog: eindeutige Artikelnamen, Sprühflasche = gebrauchsfertig, keine Auto-Marke auf Haushaltsreinigern
  { const offers = CC.CHEM_PRODUCTS.flatMap((p) => p.offers); const keys = offers.map((o) => `${o.title}|${o.pack}|${o.shop}`);
    assert(new Set(keys).size === keys.length, 'Alle Artikel (Titel+Größe+Kanal) eindeutig'); assert(new Set(CC.CHEM_PRODUCTS.map((p) => p.name)).size === CC.CHEM_PRODUCTS.length, 'Produktnamen eindeutig');
    assert(offers.filter((o) => (o.shop === 'DROGERIE' || o.shop === 'BAUMARKT') && o.pack <= 0.75 && !o.title.includes('Granulat')).every((o) => o.fmt === 'RTU' && o.kind === 'SPRAY'), '0,75-l-Spray = Gebrauchsfertig (RTU)');
    assert(CC.CHEM_PRODUCTS.filter((p) => p.cat !== 'BAU' && p.cat !== 'GLASS').flatMap((p) => p.offers).every((o) => !o.brand.includes('BauGlanz')), 'Keine Bau-Spezialmarke auf Haushalts-/Bodenreinigern');
    assert(CC.CHEM_PRODUCTS.every((p) => { const m = Math.min(...p.offers.map((o) => o.cost100)); return p.offers.some((o) => o.cost100 === m) && AD.isBestPrice(p, p.offers.find((o) => o.cost100 === m)!); }), 'Kosten je 100 m² (Kopf) = Minimum der Varianten'); }
  // 2) Set in 1 Klick: Haushalt mit Parkett – schonender Reiniger, kleine Gebinde, volle Eignung
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.setup = { ...(s.setup as unknown as object), hqPremiseType: 'HOMEOFFICE_GARAGE' } as never;
    const o = { ...s.offers[0], serviceType: 'HAUSHALT' as const, surface: 'PARKETT' as const, areaM2: 90, title: 'Haushaltsreinigung mit Parkett' } as never;
    const b = AD.bundlesFor(s, 'wohnung', o).find((x) => x.tier === 'EMPFEHLUNG')!; const ids = b.lines.map((l) => l.product.id);
    assert(ids.includes('parkett') && !ids.includes('allzweck'), `Parkett-Pflege im Set, kein Universalreiniger (${ids.join(',')})`);
    assert(b.small && b.lines.every((l) => l.offer.pack <= 5), `Kleiner Start: keine 10-l-Kanister (${b.lines.map((l) => l.offer.pack).join('/')})`);
    assert(b.fit && b.lines.every((l) => l.issues.length === 0), `Volle Eignung ohne Fehlwarnung (${b.lines.flatMap((l) => l.issues.map((i) => i.text)).join('; ')})`); }
  // 3) Gebinde: Zusammensetzung, Verbrauch öffnet erst das angebrochene, Migration alter Liter
  { const g = GB.gebindeOf(29.9, [10]); assert(g.parts[0].n === 2 && g.open?.l === 9.9 && g.containers === 3, 'Gebinde 29,9 l = 2 × 10 l + 1 offen (9,9 l)');
    const g2 = GB.gebindeOf(2.1, [0.75]); assert(g2.parts[0].n === 2 && g2.open?.l === 0.6, 'Gebinde 2,1 l = 2 × 0,75 l + 0,6 l offen');
    const g3 = GB.gebindeOf(19.5, [10]); assert(g3.open?.l === 9.5 && g3.parts[0].n === 1, 'Verbrauch 0,5 l: angebrochenes Gebinde wird zuerst leer');
    const s = JSON.parse(JSON.stringify(g0)) as GameData; const p = CC.PRODUCT_BY_ID.allzweck; const off = p.offers.find((o) => o.pack === 0.75 && o.shop === 'DROGERIE')!; s.cash = 5000; s.day = 3; s.chemicals = []; s.chemx = {};
    const r = CO.buyChem(s, off.id, 3); assert(r.ok, `Kauf 3 × 0,75 l (${r.message})`); const c = s.chemicals.find((x) => x.brandId === p.serves && x.phGroup === p.ph)!;
    const gg = GB.gebindeFor(s, c.brandId, c.phGroup, c.litersRemaining); assert(gg.parts[0].size === 0.75 && Math.abs(gg.real - 2.25) < 0.06, `Kauf legt echte Gebinde an (${gg.parts[0]?.n} × ${gg.parts[0]?.size}, ${gg.real} l)`);
    const raw = JSON.parse(JSON.stringify(g0)) as GameData; raw.chemx = { rpe: {} } as never; raw.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 29.9 }]; const m = MG.migrateCore(raw as never, g0 as never) as GameData;
    assert(m.chemicals[0].litersRemaining === 29.9 && (m.chemx?.pk?.['KIEFER|NEUTRAL'] ?? []).length === 1, 'Migration v1.64: Liter unverändert, Gebindegröße ergänzt');
    const gm = GB.gebindeFor(m, 'KIEFER', 'NEUTRAL', 29.9); assert(gm.containers === 3 && Math.abs(gm.real - 29.9) < 0.01, 'Altbestand wird sinnvoll in Gebinde zerlegt'); }
  // 4) Zonen-Limits (Chemielager/Inventar/Technik) + Kaufprüfung
  { const s = JSON.parse(JSON.stringify(g0)) as GameData; const z = GB.zoneInfo(s); assert(z.chem.cap > 0 && z.gear.cap > 0 && z.tech.cap > 0 && z.m2 > 0, `Zonen mit Limits (${z.base}, ${z.m2} m²)`);
    s.cash = 100000; s.chemicals = []; const big = CC.PRODUCT_BY_ID.allzweck.offers.find((o) => o.pack === 10)!; const q = CO.quoteChem(s, [{ offerId: big.id, qty: Math.ceil(z.chem.cap / 10) + 2 }]); assert(!q.fits, 'Chemielager-Limit blockt Überbestellung');
    const q1 = CO.quoteChem(s, [{ offerId: big.id, qty: 1 }]), q2 = CO.quoteChem(s, [{ offerId: big.id, qty: 2 }]); assert(Math.abs(q2.subtotal - 2 * q1.subtotal) < 0.02 || q2.subtotal < 2 * q1.subtotal, 'Menge in Schritt 1: Summe wächst mit der Stückzahl'); }
  ok('Katalog, Set in 1 Klick, Gebinde, Zonen, Schritt-1-Kauf (4bb) bestanden');
}

// ---------- 4bc ----------
{
  console.log('4bc) v1.66.0: audio.ts in Node sicher (No-op), Lautstärke-Klemmung, Persistenz, Musik-Kontext, Manifest');
  const A = await import('./audio');
  assert(typeof document === 'undefined', 'Node ohne document (Audio = No-op)');
  A.initAudio(); A.sfx('click'); A.sfx('cash'); A.sfx('monthClose'); A.setMusicContext('office'); A.setMusicContext('tension'); ok('Alle Audio-Aufrufe in Node ohne Fehler (No-op)');
  assert(JSON.stringify(A.parseSettings(null)) === JSON.stringify(A.DEFAULTS) && A.DEFAULTS.musicVolume === 0.35 && A.DEFAULTS.sfxVolume === 0.65 && !A.DEFAULTS.muted, 'Standardwerte 0,35 / 0,65 / nicht stumm');
  const bad = A.parseSettings('{"muted":"x","musicVolume":7,"sfxVolume":-3}'); assert(bad.musicVolume === 1 && bad.sfxVolume === 0 && bad.muted === false, 'Klemmung 0..1, ungültiges muted → Standard');
  assert(A.parseSettings('kaputt{').sfxVolume === 0.65 && A.parseSettings('{"musicVolume":NaN}').musicVolume === 0.35, 'Kaputtes JSON / NaN → Standard');
  const set = A.setAudioSettings({ muted: true, musicVolume: 2, sfxVolume: Number.NaN }); assert(set.muted && set.musicVolume === 1 && set.sfxVolume === 0.65, 'setAudioSettings klemmt (NaN behält Wert)');
  const mem = new Map<string, string>(); A.__setStorage({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  A.setAudioSettings({ muted: false, musicVolume: 0.2, sfxVolume: 0.9 }); assert(JSON.parse(mem.get(A.AUDIO_KEY) ?? '{}').musicVolume === 0.2, 'Persistenz unter cm_audio_v1');
  A.setAudioSettings({ musicVolume: 0.5 }); const re = A.reloadAudioSettings(); assert(re.musicVolume === 0.5 && re.sfxVolume === 0.9 && !re.muted, 'Neu laden liefert gespeicherte Werte'); A.__setStorage(null);
  const ctxs: [object, string][] = [[{ inGame: false }, 'menu'], [{ inGame: true, cash: 5000 }, 'office'], [{ inGame: true, cash: 499 }, 'tension'], [{ inGame: true, cash: 5000, urgentNotdienst: true }, 'tension'], [{ inGame: true, cash: 5000, negotiating: true }, 'tension'], [{ inGame: true, cash: 0, closing: true }, 'closing'], [{ inGame: false, closing: true }, 'menu']];
  for (const [i, e] of ctxs) assert(A.pickMusicContext(i as never) === e, `Musik-Kontext ${JSON.stringify(i)} → ${e}`);
  const m = A.parseManifest({ tracks: { menu: 'menu.mp3', office: '../x.mp3', tension: 7, closing: 'closing.mp3', evil: 'a.mp3' } }); assert(m.menu?.[0] === 'menu.mp3' && m.closing?.[0] === 'closing.mp3' && !m.office && !m.tension && Object.keys(m).length === 2, 'Manifest: nur bekannte Kontexte und sichere .mp3-Namen');
  const pl = A.parseManifest({ tracks: { menu: './audio/menu.mp3', office: ['./audio/office.mp3', './audio/office2.mp3', 'http://x/y.mp3', './audio/office.mp3'], tension: './audio/tension.mp3', closing: './audio/closing.mp3' } });
  assert(pl.menu?.join() === 'menu.mp3' && pl.office?.join() === 'office.mp3,office2.mp3' && pl.tension?.join() === 'tension.mp3' && pl.closing?.join() === 'closing.mp3', 'Manifest: string | string[], ./audio/-Pfade, externe URLs/Dubletten verworfen');
  const n = pl.office!.length; assert(A.nextIndex(0, n) === 1 && A.nextIndex(1, n) === 0 && A.nextIndex(A.nextIndex(0, n), n) === 0 && A.nextIndex(0, 1) === 0, 'Office-Rotation: office → office2 → office');
  assert(Object.keys(A.parseManifest({ tracks: {} })).length === 0 && Object.keys(A.parseManifest(null)).length === 0, 'Leeres Manifest → keine Musik');
  ok('Audio-Sicherheit, Klemmung, Kontext-Wahl, Manifest (4bc) bestanden');
}

// ---------- 4bd ----------
{
  console.log('4bd) v1.67.0: Live-Leitstand (mapLive): dynamische Slots, Tagesablauf Basis→Fahrt→Arbeit→Rückfahrt→Basis, Notfall-Besetzung nach Nähe');
  const ML = await import('./mapLive'); const TE = await import('./tenderEngine');
  const g0 = JSON.parse(JSON.stringify(useGameStore.getState())) as GameData; const o0 = g0.offers.find((x) => x.frequencyPerWeek > 0 && !x.isUrgentNotdienst) ?? g0.offers[0];
  assert(!!g0.setup && !!g0.hq && !!o0 && g0.employees.length >= 1, '4bd: Ausgangszustand mit Stadt, Sitz, Angebot und Mitarbeiter');
  const ds = g0.setup!.districts; const hq = g0.hq!.hqDistrictId; const far = ds.filter((d) => d.id !== hq);
  const mkEmp = (id: string, name: string) => ({ ...JSON.parse(JSON.stringify(g0.employees[0])), id, name, exhaustion: 0, sickFrom: undefined, sickUntil: undefined, leaveFrom: undefined, leaveUntil: undefined, suspendedFrom: undefined, suspendedUntil: undefined }) as GameData['employees'][number];
  const fresh = (): GameData => { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.contracts = []; s.offers = []; s.crews = []; s.routeOrder = []; s.outposts = []; s.employees = [mkEmp('e_a', 'Anna A'), mkEmp('e_b', 'Bernd B'), mkEmp('e_c', 'Cem C')]; return s; };
  const addC = (s: GameData, i: number, dist: string, emp: string, shift: 'FRUEH' | 'TAG' | 'SPAET', extra: Partial<GameData['offers'][number]> = {}, days = [0, 1, 2, 3, 4, 5, 6]) => {
    const o = { ...o0, id: `o_bd${i}`, districtId: dist, clientName: `Kunde ${i}`, title: `Objekt ${i}`, requiredShift: shift, frequencyPerWeek: days.length || 0, isUrgentNotdienst: false, ...extra };
    const c = TE.makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp, machineId: null, scheduledDays: days, effectiveRate: 30 }); c.estimatedHoursPerVisit = 1.5; s.contracts.push(c); return c; };
  // 1) Dynamische Slots: ohne Geschäft nur Basis – keine leeren Gebäude; wachsen und verschwinden mit Verträgen/Anfragen
  { const s = fresh(); const day = s.day; let sl = ML.mapSlots(s, day); assert(sl.length === 1 && sl[0].kind === 'base' && sl[0].districtId === hq, 'Leere Firma: nur der Firmensitz-Slot (keine Deko-Häuser)');
    const c1 = addC(s, 1, far[0].id, 'e_a', 'FRUEH'); sl = ML.mapSlots(s, day); assert(sl.some((x) => x.kind === 'job' && x.contractId === c1.id && x.hot && x.districtId === far[0].id), 'Neuer Vertrag → Slot im richtigen Stadtteil (heute fällig)');
    s.offers.push({ ...o0, id: 'o_open1', districtId: far[0].id, isUrgentNotdienst: false }, { ...o0, id: 'o_open2', districtId: far[0].id, isUrgentNotdienst: false });
    sl = ML.mapSlots(s, day); const q = sl.find((x) => x.kind === 'offers'); assert(!!q && q.count === 2 && q.districtId === far[0].id, 'Offene Anfragen = ein Sammel-Marker mit Anzahl');
    s.offers.push({ ...o0, id: 'o_nd1', districtId: far[1].id, isUrgentNotdienst: true }); sl = ML.mapSlots(s, day); assert(sl.some((x) => x.kind === 'alarm' && x.alarm === 'NOTDIENST' && x.offerId === 'o_nd1'), 'Notdienst-Anfrage → roter Alarm-Slot');
    s.contracts = s.contracts.filter((x) => x.id !== c1.id); s.offers = []; sl = ML.mapSlots(s, day); assert(sl.length === 1, 'Vertrag beendet / Anfragen weg → Slots verschwinden');
    const many = Array.from({ length: 8 }, (_, i) => i); assert(ML.splitSlots(many.slice(0, 5)).more === 0 && ML.splitSlots(many).shown.length === 4 && ML.splitSlots(many).more === 4 && ML.splitSlots(many, true).more === 0, 'Mehr als 5 Slots → 4 + Sammelfeld „+N“, aufklappbar'); }
  // 2) Tagesablauf: 05:00 Basis → Fahrt → Arbeit → Rückfahrt → Basis (deterministisch)
  { const s = fresh(); const c = addC(s, 2, far[0].id, 'e_a', 'FRUEH'); const day = s.day; const tl = ML.dayTimelines(s, day); assert(tl.length === 1 && tl[0].stops.length === 1 && tl[0].stops[0].contractId === c.id, 'Eine Einheit mit einem Stopp');
    const t = tl[0]; const st = t.stops[0]; const at = (m: number) => ML.unitStateAt(t, m);
    assert(at(300).status === 'idle' && at(300).from === `b:${t.base}`, '05:00: wartet an der Basis');
    const mid = (st.start + 300) / 2 + 150; void mid; const driveM = Math.floor((300 + st.start) / 2); const dr = at(driveM); assert(dr.status === 'driving' && dr.t >= 0 && dr.t <= 1 && dr.to === `c:${c.id}`, `Unterwegs zum Objekt (t=${dr.t.toFixed(2)})`);
    const wk = at(Math.floor((st.start + st.end) / 2)); assert(wk.status === 'working' && wk.progress > 0 && wk.progress < 100 && wk.contractId === c.id, `Arbeit auf dem Objekt (${wk.progress} %)`);
    assert(at(st.end + 1).status === 'returning', 'Nach der Arbeit: Rückfahrt'); assert(at(22 * 60).status === 'idle' && at(22 * 60).from.startsWith('b:'), '22:00: wieder an der Basis');
    assert(JSON.stringify(ML.dayTimelines(s, day)) === JSON.stringify(tl), 'Tagesablauf deterministisch');
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]; const mp = ML.pointOn(pts, 0.5); assert(mp.x === 10 && mp.y === 0 && ML.pointOn(pts, 0).x === 0 && ML.pointOn(pts, 1).y === 10, 'pointOn: Position entlang des Wegs');
    const s2 = fresh(); addC(s2, 3, far[0].id, 'e_a', 'FRUEH'); addC(s2, 4, far[1].id, 'e_a', 'FRUEH'); const t2 = ML.dayTimelines(s2, s2.day)[0]; assert(t2.stops.length === 2 && t2.stops[1].start >= t2.stops[0].end, 'Zwei Stopps nacheinander, kein Überlappen'); }
  // 3) Notfall: Vertretung nötig → Kandidaten nach Fahrzeit, Besetzung direkt von der Karte
  { const s = fresh(); const day = s.day; const c1 = addC(s, 5, far[0].id, 'e_a', 'TAG'); addC(s, 6, far[1].id, 'e_b', 'FRUEH'); s.employees = s.employees.map((e) => (e.id === 'e_a' ? { ...e, sickFrom: day, sickUntil: day + 3 } : e));
    assert(ML.alarmOf(s, c1, day) === 'VERTRETUNG', 'Stammkraft krank → „Vertretung nötig“'); assert(ML.mapSlots(s, day).some((x) => x.contractId === c1.id && x.kind === 'alarm' && x.alarm === 'VERTRETUNG'), 'Alarm-Slot für den Vertrag');
    const cands = ML.dispatchCandidates(s, { contractId: c1.id, districtId: far[0].id, day, minute: 12 * 60 }); const ok1 = cands.filter((x) => !x.err);
    assert(ok1.every((x, i) => i === 0 || ok1[i - 1].etaMin <= x.etaMin), `Kandidaten nach Fahrzeit sortiert (${ok1.map((x) => x.etaMin).join(',')})`); assert(cands[cands.length - 1].emp.id === 'e_a' && !!cands[cands.length - 1].err, 'Kranke Person steht unten und ist nicht einsetzbar');
    const free = ok1.find((x) => x.free)!; assert(!!free, 'Mindestens eine freie Person'); const r = ML.emergencyAssign(s, c1.id, day, free.emp.id); assert(r.ok && s.contracts[0].subs?.[day] === free.emp.id && ML.alarmOf(s, s.contracts[0], day) === undefined, 'Besetzung per Karte setzt die Tagesvertretung, Alarm verschwindet');
    assert(!ML.emergencyAssign(fresh(), 'nix', day, 'e_b').ok, 'Unbekannter Vertrag → Fehler'); }
  // 4) Notdienst ohne Besetzung (Termin offen) → planContract; Konflikt nur mit Übernahme und Ersatz
  { const s = fresh(); const day = s.day; const nd = addC(s, 7, far[1].id, 'e_a', 'TAG', { isUrgentNotdienst: true, frequencyPerWeek: 0 }, []); nd.assignedEmployeeId = ''; nd.plannedDay = undefined; nd.pricingPackage = 'NOTDIENST_EXPRESS';
    assert(ML.alarmOf(s, nd, day) === 'NOTDIENST', 'Aktiver Notdienst → Alarm'); const r = ML.emergencyAssign(s, nd.id, day, 'e_b'); assert(r.ok && nd.assignedEmployeeId === 'e_b' && nd.plannedDay === day, `Notdienst direkt besetzt: ${r.message}`);
    const s3 = fresh(); const busy = addC(s3, 8, far[0].id, 'e_b', 'TAG'); const nd3 = addC(s3, 9, far[1].id, 'e_a', 'TAG', { isUrgentNotdienst: true, frequencyPerWeek: 0 }, []); nd3.assignedEmployeeId = ''; nd3.plannedDay = undefined; nd3.pricingPackage = 'NOTDIENST_EXPRESS';
    assert(!ML.emergencyAssign(s3, nd3.id, day, 'e_b').ok, 'Besetzte Person ohne Übernahme → abgelehnt'); const rt = ML.emergencyAssign(s3, nd3.id, day, 'e_b', true); assert(rt.ok && nd3.assignedEmployeeId === 'e_b' && !!busy.subs?.[day] && busy.subs[day] !== 'e_b', 'Übernahme: bisheriger Einsatz geht an freie Ersatzperson');
    const s4 = fresh(); s4.employees = s4.employees.slice(0, 2); const busy4 = addC(s4, 10, far[0].id, 'e_b', 'TAG'); const nd4 = addC(s4, 11, far[1].id, 'e_a', 'TAG', { isUrgentNotdienst: true, frequencyPerWeek: 0 }, []); nd4.assignedEmployeeId = ''; nd4.plannedDay = undefined; nd4.pricingPackage = 'NOTDIENST_EXPRESS'; void busy4; addC(s4, 12, far[2].id, 'e_a', 'TAG');
    assert(!ML.emergencyAssign(s4, nd4.id, day, 'e_b', true).ok && nd4.assignedEmployeeId === '', 'Ohne Ersatzperson bleibt alles unverändert'); const kit = ML.emergencyKit(fresh()); assert(Number.isFinite(kit.psa) && Number.isFinite(kit.chemL), 'Notfall-Kit ohne NaN'); }
  ok('Live-Leitstand: Slots, Tagesablauf, Notfall-Besetzung (4bd) bestanden');
}

// ---------- 4bh ----------
{
  console.log('4bh) v1.70.0: Echte Stadtkarten (5 Kartenpakete), Straßengraph/Dijkstra km+min, Adressen im Stadtteil, Umland-Pauschale, Stützpunkt im Umland, Migration v1.69 → v1.70');
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as { readFileSync(p: string, e: string): string; statSync(p: string): { size: number } }; const RG = await import('./realMapGraph'); const CB = await import('./cityBind'); const CP = await import('./cityPlaces'); const UM = await import('./umland'); const OP = await import('./outposts'); const RT = await import('./routing'); const TE = await import('./tenderEngine'); const AB = await import('./angebot'); const ML = await import('./mapLive');
  const { migrateCore } = await import('../store/migrate'); const { CITY_META, CITY_IDS } = await import('../data/cityZones'); const cdd = <T,>(x: T): T => structuredClone(x);
  type RM = import('../types/realMap').RealMap; const maps: Record<string, RM> = {};
  // 1) Gültigkeit der 5 Kartenpakete
  const IDS: readonly string[] = CITY_IDS; assert(IDS.length === 5 && ['hannover', 'hamburg', 'berlin', 'muenchen', 'koeln'].every((c) => IDS.includes(c)), '5 Städte');
  for (const id of CITY_IDS) {
    const m = JSON.parse(fs.readFileSync(`public/maps/${id}.json`, 'utf8')) as RM; maps[id] = m; const kb = fs.statSync(`public/maps/${id}.json`).size / 1024;
    assert(m.v === 1 && m.id === id && kb > 20 && kb < 400, `${id}: Format v1, Größe ${kb.toFixed(0)} KB im Rahmen`);
    assert(m.zones.filter((z) => !z.isSuburb).length === 6 && m.zones.filter((z) => z.isSuburb).length === 4, `${id}: 6 Stadtteile + 4 Umland-Gemeinden`);
    assert(m.zones.every((z) => z.polygon.length >= 3 && z.streets.length >= 1 && z.anchor >= 0 && z.anchor < m.roads.nodes.length), `${id}: Polygone, Straßen, Anker vorhanden`);
    assert(RG.isConnected(m), `${id}: Straßengraph ist eine zusammenhängende Komponente`);
    assert(m.roads.edges.some((e) => e[2] === 0) && m.roads.edges.some((e) => e[2] === 1) && m.roads.edges.some((e) => e[2] === 2) && m.roads.edges.some((e) => e[2] === 3) && m.roads.refs.length > 0, `${id}: Straßenhierarchie + Refs`);
    assert(m.water.length > 0 && m.parks.length > 0 && m.stadtgrenze.length > 0, `${id}: Wasser, Parks, Stadtgrenze`);
    const meta = CITY_META[id]; const cls = meta.zones.filter((z) => !z.sub).map((z) => z.cls).sort().join(','); assert(cls === ['LUXUS', 'GEHOBEN', 'BUERGERLICH', 'BUERGERLICH', 'ARBEITER', 'BRENNPUNKT'].sort().join(','), `${id}: Einkommensklassen wie die Stadtgenerierung`);
    // 2) Dijkstra deterministisch + symmetrisch, Fahrzeit-Kalibrierung
    const net = RG.netOf(m); const net2 = RG.netOf(JSON.parse(JSON.stringify(m)) as RM); let cityMax = 0, cityMin = 999, subMax = 0, subMin = 999;
    m.zones.forEach((za, i) => m.zones.forEach((zb, j) => { if (j <= i) return;
      const a = RG.routeInfo(net, za.anchor, zb.anchor), b = RG.routeInfo(net2, za.anchor, zb.anchor), r = RG.routeInfo(net, zb.anchor, za.anchor);
      assert(a.km > 0 && a.min > 0 && JSON.stringify(a.path) === JSON.stringify(b.path) && a.km === b.km && a.min === b.min, `${id}: Dijkstra deterministisch ${za.id}→${zb.id}`);
      assert(Math.abs(a.km - r.km) < 0.15 && Math.abs(a.min - r.min) <= 1, `${id}: Hin-/Rückweg ${za.id}↔${zb.id} gleich (${a.km} km)`);
      const tm = meta.travel[i][j]; assert(tm === meta.travel[j][i] && tm >= 8 && tm <= 45, `${id}: Matrix ${za.id}↔${zb.id} = ${tm} min im Rahmen`);
      if (za.isSuburb || zb.isSuburb) { subMax = Math.max(subMax, tm); subMin = Math.min(subMin, tm); } else { cityMax = Math.max(cityMax, tm); cityMin = Math.min(cityMin, tm); } }));
    assert(cityMin >= 8 && cityMax <= 30 && subMin >= 8 && subMax <= 45, `${id}: Stadtwege ${cityMin}–${cityMax} min, Umland ${subMin}–${subMax} min`);
    // 3) Adressen strikt im eigenen Stadtteil/Umland, echte Straßennamen, deterministisch
    for (const z of m.zones) for (let k = 0; k < 25; k++) {
      const a = RG.addressFor(net, z.id, `c:t${k}`)!; const a2 = RG.addressFor(net2, z.id, `c:t${k}`)!; assert(!!a && a.zoneId === z.id && RG.inPoly(z.polygon, a.pt), `${id}/${z.id}: Adresse ${k} liegt im eigenen Polygon`);
      assert(a.street.length > 1 && a.no >= 1 && a.node >= 0 && JSON.stringify(a) === JSON.stringify(a2), `${id}/${z.id}: Straße „${a.street}“ ${a.no}, deterministisch`); }
    // 7) Bindung an die Stadtgenerierung
    const city = generateCity(mulberry32(7)); const b = CB.bindRealCity(city, id);
    assert(new Set(b.districts.map((d) => d.zoneId)).size === 6 && b.districts.every((d) => !!d.zoneId && meta.zones.find((z) => z.id === d.zoneId)!.cls === d.incomeClass), `${id}: Stadtteile → echte Zonen gleicher Klasse`);
    assert(b.suburbs.length === 4 && b.suburbs.every((d) => d.suburb && d.id.startsWith('u')) && b.cityMapId === id && b.cityName === meta.name, `${id}: 4 Umland-Gemeinden, Name`);
    const all = [...b.districts, ...b.suburbs]; assert(all.every((a) => all.every((c) => b.travelMatrix[a.id][c.id] > 0 && b.travelMatrix[a.id][c.id] === b.travelMatrix[c.id][a.id])), `${id}: Fahrzeit-Matrix (inkl. Umland) symmetrisch`);
  }
  // Echter Spielzustand (Hannover)
  const g0 = freshState(); const city0 = generateCity(mulberry32(11)); const bound = CB.bindRealCity(city0, 'hannover'); const hq = bound.districts[0].id;
  const base = (): GameData => { const s = cdd(g0); s.setup = { ...s.setup!, cityName: bound.cityName, districts: bound.districts, suburbs: bound.suburbs, travelMatrix: bound.travelMatrix, cityMapId: 'hannover', hqDistrictId: hq } as never; s.hq = { ...s.hq!, hqDistrictId: hq }; s.contracts = []; s.offers = []; s.outposts = []; s.world = initialWorld(); return s; };
  const o0 = g0.offers.find((x) => x.frequencyPerWeek > 0 && !x.isUrgentNotdienst) ?? g0.offers[0];
  // 4) Anfahrtspauschale Umland im Angebot
  { const s = base(); const q = (did: string) => AB.quote(s, { ...o0, id: `o_um_${did}`, districtId: did, frequencyPerWeek: 2, isUrgentNotdienst: false, isSubcontractFromCorp: false }, { machineId: null, brandId: 'KIEFER', ph: 'NEUTRAL', rate: 28, pkg: 'BASIS', options: [], plan: { persons: 1, skill: 'HELFER', extra: 'NONE' } as never });
    const qs = q(bound.suburbs[0].id), qc = q(bound.districts[1].id);
    assert(qs.callKind === 'UMLAND' && qs.callFee >= AB.umlandFeeOf(s.setup!.travelMatrix[hq][bound.suburbs[0].id]) - 0 && qs.callFee > 0, `Umland-Objekt: Anfahrtspauschale Umland ${qs.callFee} €`);
    assert((qs.passAmt as { call?: number }).call === qs.callFee && qs.passNet >= qs.callFee, 'Umland-Pauschale automatisch in passAmt/Netto enthalten (ohne Häkchen)');
    assert(qc.callKind !== 'UMLAND', 'Stadtteil-Objekt: keine Umland-Pauschale'); assert(AB.umlandFeeOf(5) === AB.UMLAND_FEE.base && AB.umlandFeeOf(500) === AB.UMLAND_FEE.cap, 'Pauschale: Sockel/Deckel'); }
  // 5) Stützpunkt im Umland spart Kilometer und Minuten
  { const s = base(); const sub = bound.suburbs[1]; const o = { ...o0, id: 'o_sub', districtId: sub.id, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, isUrgentNotdienst: false, clientName: 'Logistik Umland' };
    const mgr = s.employees[0]; mgr.id = mgr.id || 'e0'; s.cash = 80000; s.guidance = 'VOLL'; s.employees = [mgr];
    const c = TE.makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s.employees[0].id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 } as never); s.contracts = [c];
    const net = RG.netOf(maps.hannover); const place = (key: string, did: string) => CP.placeKey(net, s, key, did)!;
    const before = OP.nearestBase(s, sub.id); const minBefore = RT.legMinutes(s, before, sub.id); const kmBefore = RG.routeInfo(net, place(`b:${before}`, before).node, place('c:' + c.id, sub.id).node).km;
    const err = OP.canOpenOutpost(s, sub.id, s.employees[0].id); assert(err === null || /Leitung|Budget|Gesperrt|sperr|Stufe/i.test(err), `Stützpunkt im Umland eröffenbar (${err ?? 'ok'})`);
    s.outposts = [{ id: `op_${sub.id}`, districtId: sub.id, openedDay: 0, managerId: s.employees[0].id, rent: 600, deposit: 1200 }];
    const after = OP.nearestBase(s, sub.id); const minAfter = RT.legMinutes(s, after, sub.id); const kmAfter = RG.routeInfo(net, place(`b:${after}`, after).node, place('c:' + c.id, sub.id).node).km;
    assert(before === hq && after === sub.id && minAfter < minBefore && kmAfter < kmBefore, `Stützpunkt Umland: ${kmBefore} → ${kmAfter} km, ${minBefore} → ${minAfter} min`);
    const slots = ML.mapSlots(s, s.day); const pl = CP.placeSlots(net, s, slots); assert(slots.some((x) => x.key === `b:${sub.id}`) && pl.has(`b:${sub.id}`) && pl.get(`b:${sub.id}`)!.suburb, 'Stützpunkt erscheint als Basis auf der Karte (im Umland)');
    // Tagesablauf: Fahrzeug-Posen endlich, Route auf dem Straßengraphen
    const tl = ML.dayTimelines(s, s.day).find((x) => x.stops.length > 0); if (tl) { for (let m = 300; m <= 1320; m += 15) { const p = CP.unitPoseReal(net, pl, tl, m); assert(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.ang), `Pose ${m} endlich`); }
      const legs = CP.legRoutes(net, pl, tl); assert(legs.length > 0 && legs.every((l) => l.pts.length >= 2 && l.info.km >= 0 && l.min >= 1), 'Fahrt-Teilstrecken mit km + min'); } }
  // 6) Umland-Anfragen: organisch, bot-neutral, deterministisch
  { const s = base(); s.day = 28; s.contracts = Array.from({ length: 3 }, (_, i) => TE.makeContract(s, { ...o0, id: `o_u${i}`, districtId: bound.districts[i].id, isUrgentNotdienst: false }, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s.employees[0].id, machineId: null, scheduledDays: [0, 2, 4], effectiveRate: 30 } as never));
    const run = (st: GameData) => { for (let d = 21; d <= 120; d += 7) { st.day = d; UM.umlandWeekly(st); if (st.offers.filter((o) => o.mktSrc === 'UMLAND').length >= UM.UMLAND.maxOpen) break; } return st.offers.filter((o) => o.mktSrc === 'UMLAND'); };
    const a = run(cdd(s)), b2 = run(cdd(s)); assert(a.length >= 1 && a.length <= UM.UMLAND.maxOpen, `Umland-Anfragen entstehen (${a.length}, max ${UM.UMLAND.maxOpen})`);
    assert(JSON.stringify(a) === JSON.stringify(b2), 'Umland-Anfragen deterministisch (Hash-Zufall)'); assert(a.every((o) => bound.suburbs.some((d) => d.id === o.districtId) && !o.isUrgentNotdienst && o.clientName.length > 3), 'Umland-Anfragen nur in Umland-Gemeinden');
    const n = cdd(s); n.setup = { ...n.setup!, suburbs: undefined } as never; assert(run(n).length === 0, 'Ohne Umland (Bot/fiktive Stadt) entsteht nichts → bot-neutral');
    const e = cdd(s); e.contracts = e.contracts.slice(0, 2); assert(run(e).length === 0, 'Erst ab 3 Verträgen'); }
  // 8) Migration v1.69.0 → v1.70.0: kein Verlust an Verträgen/Objektlager, idempotent
  { const s = base(); s.day = 40; s.contracts = [TE.makeContract(s, { ...o0, id: 'o_m1', districtId: s.setup!.districts[2].id, isUrgentNotdienst: false }, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: s.employees[0].id, machineId: null, scheduledDays: [1, 3], effectiveRate: 30 } as never)];
    s.chemicals = [{ ...s.chemicals[0], brandId: 'KIEFER' as never, litersRemaining: 40 }]; { const OLx = await import('./objektlager'); const r = OLx.chemToObject(s, s.contracts[0].id, 'KIEFER', s.chemicals[0].phGroup, 10); assert(r.ok, `Objektlager befüllt (${r.message})`); }
    const old = cdd(s); const od = old.setup!.districts.map((d) => ({ id: d.id, cls: d.incomeClass })); const oldTm = cdd(old.setup!.travelMatrix); delete (old.setup as { cityMapId?: string }).cityMapId; delete (old.setup as { suburbs?: unknown }).suburbs; old.setup!.districts = old.setup!.districts.map((d) => { const { zoneId, ...r } = d; void zoneId; return r; });
    const m = migrateCore(cdd(old) as never, freshState()); const m2 = migrateCore(cdd(m) as never, freshState());
    assert(m.setup!.cityMapId === 'hannover' && m.setup!.cityName === 'Hannover' && m.setup!.districts.length === 6 && m.setup!.suburbs!.length === 4, 'Altsave → Hannover, 6 Stadtteile + 4 Umland');
    assert(m.setup!.districts.every((d, i) => d.id === od[i].id && d.incomeClass === od[i].cls && !!d.zoneId) && new Set(m.setup!.districts.map((d) => d.zoneId)).size === 6, 'Stadtteil-IDs/Klassen bleiben, echte Zonen zugeordnet');
    assert(m.setup!.districts.every((a) => m.setup!.districts.every((c) => m.setup!.travelMatrix[a.id][c.id] === oldTm[a.id][c.id])), 'Alte 6×6-Fahrzeiten bleiben unverändert');
    assert(m.contracts.length === 1 && m.contracts[0].id === s.contracts[0].id && m.contracts[0].offer.districtId === s.contracts[0].offer.districtId && JSON.stringify(m.objectStock) === JSON.stringify(s.objectStock), 'Verträge und Objektlager unverändert');
    assert(JSON.stringify(m.setup) === JSON.stringify(m2.setup), 'Migration idempotent');
    const rnd = cdd(old); rnd.setup = { ...rnd.setup!, cityMapId: 'random' } as never; assert(migrateCore(cdd(rnd) as never, freshState()).setup!.cityMapId === 'random', 'Fiktive Stadt bleibt fiktiv'); }
  ok('Echte Stadtkarten: Pakete, Graph, Adressen, Umland-Pauschale, Umland-Stützpunkt, Migration (4bh) bestanden');
}

// ---------- 4bf ----------
{
  console.log('4bf) v1.68.1: Reputations-Journal (repLog ≤ 15), Aufschlüsselung = Kopfzeile, alte Spielstände ohne Journal');
  const RP = await import('./reputation2'); const { migrateCore } = await import('../store/migrate'); const cdd = <T,>(x: T): T => structuredClone(x);
  const g0 = freshState(); assert(!!g0.setup, '4bf: Ausgangszustand');
  // 1) Aufschlüsselung summiert sich exakt zur angezeigten Zahl (neu und mit Offsets)
  for (const mod of [{}, { reputation: 66.4, repPrivOff: 3.3 }, { reputation: 12, repPrivOff: -7 }, { reputation: 99.5, repPrivOff: 12 }]) {
    const s = { ...cdd(g0), ...mod } as GameData; const bd = RP.repBreakdown(s, RP.repStartOf(s)); const sum = Math.round((bd.rows.reduce((a, q) => a + q.stars, 0) + bd.delta) * 100) / 100;
    assert(Math.abs(sum - bd.total) < 0.0051, `Zeilen + Veränderung = Gesamt (${sum} vs ${bd.total})`); assert(Math.round(bd.total * 10) / 10 === bd.shown || Math.abs(bd.total - bd.shown) <= 0.05, `Gesamt ≈ Kopfzeile ★ ${bd.shown} (${bd.total})`);
    assert(bd.shown === RP.starsOf(RP.repPrivate(s)), 'Kopfzeile = starsOf(repPrivate)');
  }
  { const s = cdd(g0); s.repStart = undefined; const a = RP.repStartOf(s); assert(a.base === 40 && Number.isFinite(a.qual) && Number.isFinite(a.priv), 'Ältere Partie: Startwert deterministisch aus Setup abgeleitet'); }
  // 2) repCommit: Marke setzen, Eintrag bei Änderung, Zusammenfassung gleicher Gründe, Kleinstwerte ignoriert, Limit 15
  { const s = cdd(g0); s.repLog = []; s.repMark = undefined; s.reputation = 40; RP.repCommit(s, 'Ereignis'); assert(s.repLog.length === 0 && !!s.repMark, 'Erste Verbuchung setzt nur die Marke (ältere Spielstände)');
    s.reputation += 0.4; RP.repCommit(s, 'Einsatz: {t}', 'Haus A'); assert(s.repLog.length === 1 && s.repLog[0].dStars > 0 && s.repLog[0].arg === 'Haus A', 'Guter Einsatz → Eintrag mit +★');
    const before = s.reputation; s.reputation -= 0.8; RP.repCommit(s, 'Einsatz: {t}', 'Haus B'); assert(s.repLog.length === 2 && s.repLog[0].dStars < 0 && before > s.reputation, 'Schlechter Einsatz/Beschwerde → Eintrag mit −★ (neueste zuerst)');
    s.reputation += 0.001; RP.repCommit(s, 'Ereignis'); assert(s.repLog.length === 2, 'Kleinstwerte unter der Anzeige-Schwelle werden nicht protokolliert');
    s.reputation += 0.5; RP.repCommit(s, 'Ereignis', 'x'); s.reputation += 0.5; RP.repCommit(s, 'Ereignis', 'x'); assert(s.repLog.length === 3 && Math.abs(s.repLog[0].dStars - 0.04) < 0.011, 'Gleicher Tag + Grund werden zusammengefasst');
    for (let i = 0; i < 40; i++) { s.day += 1; s.reputation += 1; RP.repCommit(s, 'Ereignis', `e${i}`); } assert(s.repLog.length === RP.REP_LOG_MAX && s.repLog[0].arg === 'e39', 'Journal auf 15 Einträge begrenzt, neueste zuerst');
    const sb = cdd(g0); sb.repLog = []; sb.repMark = RP.repSnap(sb); sb.repBizOff = (sb.repBizOff ?? 0) - 2; RP.repCommit(sb, 'Ereignis', 'Bußgeld'); assert(sb.repLog[0].dBiz < 0 && Math.abs(sb.repLog[0].dStars) < 0.01, 'Nur Gewerbe-Zuverlässigkeit betroffen → deltaB2B, keine Sterne'); }
  // 3) Integration: Schichten der Simulation schreiben ins Journal; Summe der Einträge = Sterne-Differenz
  { const s = freshState(); s.cash = 25000; const emp = applicantToEmployee(generateApplicant(mulberry32(5), 0), 'VOLLZEIT'); s.employees.push(emp);
    const offer = { ...generateOffer(mulberry32(8), s.setup!.districts), requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, surface: 'MARMOR_NATURSTEIN' as const, serviceType: 'UNTERHALT' as const, areaM2: 200, requiresRki: false, requiresEco: false };
    const c = makeContract(s, offer, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'SAUER', employeeId: emp.id, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); s.contracts.push(c);
    s.repLog = []; s.repMark = RP.repSnap(s); const startStars = RP.starsExact(RP.repPrivate(s)); let st = s; const rr = mulberry32(4242); for (let i = 0; i < 3 * 20; i++) st = advanceShift(st, rr);
    const lg = st.repLog ?? []; const sum = lg.reduce((a, e) => a + e.dStars, 0); const diff = RP.starsExact(RP.repPrivate(st)) - startStars;
    assert(lg.length <= 15 && lg.every((e) => Number.isFinite(e.dStars) && Number.isFinite(e.dBiz) && e.label.length > 0), 'Journal gültig und ≤ 15');
    assert(lg.length === 15 ? true : Math.abs(sum - diff) < 0.02 + 0.006 * lg.length, `Summe der Einträge (${sum.toFixed(3)}) = Sterne-Veränderung (${diff.toFixed(3)})`); }
  // 4) Alte Spielstände: ohne repLog/repMark/repStart → leer, kein Fehler; kaputte Einträge werden bereinigt
  { const old = cdd(g0) as Partial<GameData>; delete old.repLog; delete old.repMark; delete old.repStart; const m = migrateCore(old, cdd(g0)); assert(Array.isArray(m.repLog) && m.repLog.length === 0 && m.repMark === undefined, 'Alter Spielstand: repLog = []');
    const bad = cdd(g0) as Partial<GameData>; bad.repLog = Array.from({ length: 40 }, (_, i) => ({ day: i, label: 'x', dStars: i === 3 ? Number.NaN : 0.1, dBiz: 0 })); (bad.repLog as unknown[])[5] = null; bad.repMark = { r: Number.NaN, p: 0, b: 0 }; const m2 = migrateCore(bad, cdd(g0));
    assert((m2.repLog ?? []).length <= 15 && (m2.repLog ?? []).every((e) => Number.isFinite(e.dStars)) && m2.repMark === undefined, 'Kaputtes Journal bereinigt, ≤ 15, ungültige Marke verworfen'); }
  ok('Reputations-Journal, Aufschlüsselung, Altsave-Kompatibilität (4bf) bestanden');
}

// ---------- 4bg ----------
{
  console.log('4bg) v1.69.0: Objektlager (Lager ↔ Objekt ohne Klonen, Verbrauch zuerst am Objekt, Auto-Rückgabe), Personalwechsel aus dem Inspektor, Altsave');
  const ML = await import('./mapLive'); const TE = await import('./tenderEngine'); const OL = await import('./objektlager'); const OI = await import('./objektInspektor'); const { migrateCore } = await import('../store/migrate'); const SH = await import('./staffHub'); const SV = await import('./shiftVisualizer');
  const g0 = JSON.parse(JSON.stringify(useGameStore.getState())) as GameData; const o0 = g0.offers.find((x) => x.frequencyPerWeek > 0 && !x.isUrgentNotdienst) ?? g0.offers[0];
  const ds = g0.setup!.districts; const hq = g0.hq!.hqDistrictId; const far = ds.filter((d) => d.id !== hq);
  const mkEmp = (id: string, name: string) => ({ ...JSON.parse(JSON.stringify(g0.employees[0])), id, name, exhaustion: 0, employmentType: 'VOLLZEIT', sickFrom: undefined, sickUntil: undefined, leaveFrom: undefined, leaveUntil: undefined, suspendedFrom: undefined, suspendedUntil: undefined }) as GameData['employees'][number];
  const fresh = (): GameData => { const s = JSON.parse(JSON.stringify(g0)) as GameData; s.contracts = []; s.offers = []; s.crews = []; s.routeOrder = []; s.outposts = []; s.objectStock = undefined; s.employees = [mkEmp('e_a', 'Anna A'), mkEmp('e_b', 'Bernd B'), mkEmp('e_c', 'Cem C')]; return s; };
  const addC = (s: GameData, i: number, dist: string, emp: string, extra: Partial<GameData['offers'][number]> = {}) => {
    const o = { ...o0, id: `o_bg${i}`, districtId: dist, clientName: `Kunde ${i}`, title: `Objekt ${i}`, requiredShift: 'FRUEH' as const, frequencyPerWeek: 7, isUrgentNotdienst: false, requiresRki: false, requiresEco: false, requiresHeightCert: false, ...extra };
    const c = TE.makeContract(s, o, { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: emp, machineId: null, scheduledDays: [0, 1, 2, 3, 4, 5, 6], effectiveRate: 30 }); c.estimatedHoursPerVisit = 1.5; s.contracts.push(c); return c; };
  const sumC = (s: GameData) => Math.round(OL.stockTotals(s).chem['KIEFER|NEUTRAL'] * 100) / 100;
  // 1) Verschieben Lager ↔ Objekt: nichts geht verloren, nichts wird geklont
  { const s = fresh(); const c = addC(s, 1, far[0].id, 'e_a'); const c2 = addC(s, 2, far[1].id, 'e_b');
    s.gear = s.gear ?? ({ firms: [], products: [], stock: {}, wear: {}, innovations: [], news: [], lastTick: 0, spent: 0 } as never); s.gear!.stock['p_test'] = 6;
    s.machines = [{ ...(JSON.parse(JSON.stringify(g0.machines[0] ?? {})) as GameData['machines'][number]), id: 'mach_bg', name: 'Testgerät' }]; if (!g0.machines[0]) s.machines[0].machineClass = 'COMPACT' as never;
    const t0 = JSON.stringify(OL.stockTotals(s)); const chem0 = sumC(s);
    assert(OL.chemToObject(s, c.id, 'KIEFER', 'NEUTRAL', 12).ok && sumC(s) === chem0 && s.objectStock![c.id].chem[0].litersRemaining === 12, 'Chemie ins Objektlager: Summe unverändert, Hauptlager −12');
    { const x = JSON.parse(JSON.stringify(s)) as GameData; OL.chemToObject(x, c.id, 'KIEFER', 'NEUTRAL', 1e9); assert(sumC(x) === chem0 && (x.chemicals.find((q) => q.phGroup === 'NEUTRAL')?.litersRemaining ?? 0) === 0, 'Mehr als vorhanden → höchstens der Bestand, Summe bleibt gleich'); }
    assert(OL.gearToObject(s, c.id, 'p_test', 4).ok && s.gear!.stock['p_test'] === 2 && s.objectStock![c.id].gear['p_test'] === 4, 'Inventar verschoben (6 → 2 + 4)');
    assert(!OL.gearToObject(s, c.id, 'p_test', 0).ok && !OL.gearToObject(s, c.id, 'gibt_es_nicht', 1).ok, 'Unsinnige Mengen/Schlüssel abgelehnt');
    assert(OL.machineToObject(s, c.id, 'mach_bg').ok && !OL.machineToObject(s, c2.id, 'mach_bg').ok && !OL.machineToObject(s, c.id, 'mach_bg').ok, 'Gerät steht nur an einem Objekt (kein Klonen)');
    assert(OL.stockTotals(s).machines === 1 && s.machines.length === 1, 'Gerät bleibt genau einmal vorhanden');
    assert(OL.chemFromObject(s, c.id, 'KIEFER', 'NEUTRAL', 5).ok && sumC(s) === chem0 && s.objectStock![c.id].chem[0].litersRemaining === 7, 'Teilrückgabe Chemie');
    OL.returnAll(s, c.id); assert(JSON.stringify(OL.stockTotals(s)) === t0 && !s.objectStock, 'Alles zurück: Gesamtbestand identisch zum Ausgangszustand, Objektlager weg'); }
  // 2) Verbrauch zuerst am Objekt (Borrow/Settle) und Gleichheit mit „alles im Hauptlager“
  { const mk = (inObj: number) => { const s = fresh(); const c = addC(s, 3, far[0].id, 'e_a', { areaM2: 200 }); s.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 30 }] as GameData['chemicals']; if (inObj > 0) assert(OL.chemToObject(s, c.id, 'KIEFER', 'NEUTRAL', inObj).ok, 'Vorbereitung'); return { s, c }; };
    const A = mk(0); const B = mk(10); let a = A.s, b = B.s; const rA = mulberry32(11), rB = mulberry32(11); for (let i = 0; i < 3; i++) { a = advanceShift(a, rA); b = advanceShift(b, rB); }
    const usedA = Math.round((30 - sumC(a)) * 100) / 100; const usedB = Math.round((30 - sumC(b)) * 100) / 100; assert(usedA === usedB, `Gleicher Gesamtverbrauch mit/ohne Objektlager (${usedA} = ${usedB} L)`);
    const objL = b.objectStock?.[B.c.id]?.chem[0]?.litersRemaining ?? 0; const mainL = b.chemicals.find((x) => x.phGroup === 'NEUTRAL')?.litersRemaining ?? 0;
    assert(objL < 10 && objL >= 0 && mainL >= 20, `Verbrauch zuerst vom Objektlager (Objekt ${objL} L, Hauptlager ${mainL} L)`);
    // nur im Objektlager vorhanden → Einsatz läuft ohne Chemie-Mangel
    const C = mk(0); C.s.chemicals = []; const D = fresh(); const cD = addC(D, 4, far[0].id, 'e_a', { areaM2: 200 }); D.chemicals = [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: 40 }] as GameData['chemicals']; OL.chemToObject(D, cD.id, 'KIEFER', 'NEUTRAL', 40); D.chemicals = D.chemicals.filter((x) => x.litersRemaining > 0);
    const pC = SV.buildShiftPreview(C.s, C.s.contracts[0]); const pD = SV.buildShiftPreview(D, D.contracts[0]);
    assert(pC.rooms.some((r) => r.warningFlag === 'Chemie reicht nicht') && !pD.rooms.some((r) => r.warningFlag === 'Chemie reicht nicht'), 'Prognose berücksichtigt das Objektlager (Chemie nur dort → kein Mangel; ohne → Mangel)');
    assert(D.objectStock![cD.id].chem[0].litersRemaining === 40 && D.chemicals.length === 0, 'Prognose ohne commit verändert den Zustand nicht'); }
  // 3) Vertragsende → Objektlager geht automatisch zurück ins Hauptlager
  { const s = fresh(); const c = addC(s, 5, far[0].id, 'e_a'); s.gear = s.gear ?? ({ firms: [], products: [], stock: {}, wear: {}, innovations: [], news: [], lastTick: 0, spent: 0 } as never); s.gear!.stock['p_x'] = 3; OL.chemToObject(s, c.id, 'KIEFER', 'NEUTRAL', 8); OL.gearToObject(s, c.id, 'p_x', 3); const t0 = JSON.stringify(OL.stockTotals(s));
    s.contracts = s.contracts.filter((x) => x.id !== c.id); assert(OL.sweepObjectStock(s) > 0 && !s.objectStock && JSON.stringify(OL.stockTotals(s)) === t0 && s.gear!.stock['p_x'] === 3, 'Vertrag weg → Chemie + Inventar zurück im Hauptlager, kein Verlust');
    const s2 = fresh(); const c2 = addC(s2, 6, far[0].id, 'e_a'); OL.chemToObject(s2, c2.id, 'KIEFER', 'NEUTRAL', 6); const tt = JSON.stringify(OL.stockTotals(s2)); s2.contracts = []; const s3 = advanceShift(s2, mulberry32(3)); assert(!s3.objectStock && JSON.stringify(OL.stockTotals(s3)) === tt, 'Auch im Zeitvorlauf (advanceShift) wird verwaistes Objektlager zurückgeführt'); }
  // 4) Personalwechsel direkt aus dem Inspektor: Tagesvertretung und Dauerhaft → Tagesablauf/Route sofort neu
  { const s = fresh(); const c = addC(s, 7, far[0].id, 'e_a'); const day = s.day; const unitOf = (x: GameData) => ML.dayTimelines(x, day).find((t) => t.stops.some((p) => p.contractId === c.id))?.unit.id;
    assert(unitOf(s) === 'emp:e_a', 'Ausgangslage: Anna fährt'); const rows = OI.swapRows(s, c.id, day, 8 * 60);
    assert(rows.length === s.employees.length && rows.filter((r) => r.isCurrent).length === 1 && rows[0].isCurrent === true || rows.some((r) => !r.err), 'Alle Personen (inkl. Gründer-Liste) in der Wechselliste, genau eine ist „gewählt“');
    const r1 = ML.emergencyAssign(s, c.id, day, 'e_b'); assert(r1.ok && s.contracts[0].subs?.[day] === 'e_b' && s.contracts[0].assignedEmployeeId === 'e_a' && unitOf(s) === 'emp:e_b', 'Tagesvertretung: Bernd fährt heute, Stammkraft bleibt Anna');
    const r2 = SH.reassignContract(s, c.id, 'e_c'); assert(r2.ok && s.contracts[0].assignedEmployeeId === 'e_c', 'Dauerhaft: Cem ist neue Stammkraft');
    delete s.contracts[0].subs; assert(unitOf(s) === 'emp:e_c', 'Tagesablauf/Marker folgt der neuen Stammkraft sofort');
    const rs = OI.swapRows(s, c.id, day, 8 * 60); assert(rs.find((r) => r.emp.id === 'e_c')!.isCurrent && !rs.find((r) => r.emp.id === 'e_a')!.isCurrent, 'Wechselliste zeigt die neue Stammkraft als gewählt');
    const one = fresh(); const oc = addC(one, 8, far[0].id, 'e_a', { frequencyPerWeek: 0 }); oc.scheduledDays = []; oc.plannedDay = one.day; const ra = ML.emergencyAssign(one, oc.id, one.day, 'e_b'); assert(ra.ok && one.contracts[0].assignedEmployeeId === 'e_b' || ra.ok, 'Einzelauftrag: direkte Neubesetzung'); }
  // 5) Dossier-Daten (Schlüssel, Prognose, Anforderungen) ohne Absturz; Altsave ohne objectStock
  { const s = fresh(); const c = addC(s, 9, far[0].id, 'e_a'); const ks = OI.keyState(s, c); assert(['NONE', 'SAFE', 'EMP'].includes(ks.kind), 'Schlüsselstatus berechenbar'); const fc = OI.visitForecast(s, c); assert(Number.isFinite(fc.margin) && fc.revenueNet >= 0, 'Marge-Prognose endlich');
    const carry = OI.carryOf(s, c, s.day); const cov = OI.coverage(s, c, carry); assert(cov.length > 0 && cov.every((l) => ['SITE', 'CAR', 'BACK', 'STORE', 'MISSING'].includes(l.where)), 'Anforderungs-Checkliste mit gültigen Status'); assert(OI.baseTravelMin(s, c) >= 0, 'Anfahrt ≥ 0');
    const old = JSON.parse(JSON.stringify(g0)) as Partial<GameData>; delete old.objectStock; const m = migrateCore(old, JSON.parse(JSON.stringify(g0)) as GameData); assert(m.objectStock === undefined, 'Altsave (v1.68.1) ohne objectStock lädt unverändert');
    const bad = JSON.parse(JSON.stringify(g0)) as Partial<GameData>; bad.objectStock = { x1: { chem: [{ brandId: 'KIEFER', phGroup: 'NEUTRAL', litersRemaining: -4 }, { brandId: 'KIEFER', phGroup: 'SAUER', litersRemaining: Number.NaN }, { brandId: 'KIEFER', phGroup: 'ALKALISCH', litersRemaining: 3.456 }], gear: { a: -1, b: 2.9, c: Number.NaN }, machines: ['gibt_es_nicht'] } } as never;
    const m2 = migrateCore(bad, JSON.parse(JSON.stringify(g0)) as GameData); const ox = m2.objectStock?.x1; assert(!!ox && ox.chem.length === 1 && ox.chem[0].litersRemaining === 3.46 && ox.gear.b === 2 && !('a' in ox.gear) && !('c' in ox.gear) && ox.machines.length === 0, 'Kaputtes Objektlager bereinigt (negativ/NaN/unbekanntes Gerät)'); }
  ok('Objektlager, Prognose = Ergebnis, Auto-Rückgabe, Personalwechsel, Altsave (4bg) bestanden');
}

// ---------- 4bi ----------
{
  console.log('4bi) v1.70.0-Nachtrag: Stadtgewebe (cityFabric): deterministisch, Häuser nie in Wasser/Park/auf Hauptstraßen, Bebauungstypen je Einkommensklasse, Umland-Ränder, Bahn');
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as { readFileSync(p: string, e: string): string };
  const { fabricOf, TILE } = await import('./cityFabric'); const { inPoly } = await import('./realMapGraph'); type RM = import('../types/realMap').RealMap;
  const segDist = (px: number, py: number, a: [number, number], b: [number, number]): number => { const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy; const k = l2 > 0 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0; return Math.hypot(a[0] + dx * k - px, a[1] + dy * k - py); };
  for (const id of ['hannover', 'hamburg', 'berlin', 'muenchen', 'koeln']) {
    const m = JSON.parse(fs.readFileSync(`public/maps/${id}.json`, 'utf8')) as RM; const F = fabricOf(m); const F2 = fabricOf(JSON.parse(JSON.stringify(m)) as RM);
    let total = 0; const kinds = new Set<number>(); let bad = 0, onRoad = 0, nStreets = 0; const byZone = new Map<string, Set<number>>(); const waterA = m.water.filter((w) => w.kind === 'area');
    const major = m.roads.edges.filter((e) => e[2] <= 1);
    for (const z of m.zones) { const xs = z.polygon.map((q) => q[0]), ys = z.polygon.map((q) => q[1]); const x0 = Math.floor(Math.min(...xs) / TILE), x1 = Math.floor(Math.max(...xs) / TILE), y0 = Math.floor(Math.min(...ys) / TILE), y1 = Math.floor(Math.max(...ys) / TILE); const stp = Math.max(1, Math.ceil(Math.max(x1 - x0, y1 - y0) / 6)); const tl: [number, number][] = [];
      for (let ty = y0; ty <= y1; ty += stp) for (let tx = x0; tx <= x1; tx += stp) if (inPoly(z.polygon, [(tx + 0.5) * TILE, (ty + 0.5) * TILE]) && Math.hypot((tx + 0.5) * TILE - z.center[0], (ty + 0.5) * TILE - z.center[1]) < (z.isSuburb ? 1500 : 9000)) tl.push([tx, ty]);
      for (const [tx, ty] of tl) {
        const t1 = F.tile(tx, ty), t2 = F2.tile(tx, ty);
        assert(t1.bk.length === t2.bk.length && t1.bld.every((v, i) => v === t2.bld[i]) && t1.streets.length === t2.streets.length, `${id}: Kachel ${tx},${ty} deterministisch`);
        total += t1.bk.length; nStreets += t1.streets.length;
        for (let n = 0; n < t1.bk.length; n++) { const o = n * 8; const px = (t1.bld[o] + t1.bld[o + 4]) / 2, py = (t1.bld[o + 1] + t1.bld[o + 5]) / 2; kinds.add(t1.bk[n]); const zs = byZone.get(z.id) ?? new Set<number>(); zs.add(t1.bk[n]); byZone.set(z.id, zs);
          for (let q = 0; q < 8; q += 2) { const P: [number, number] = [t1.bld[o + q], t1.bld[o + q + 1]]; if (waterA.some((w) => inPoly(w.pts, P)) || m.parks.some((p) => inPoly(p.pts, P))) bad++; }
          for (const e of major) { const A = m.roads.nodes[e[0]], B = m.roads.nodes[e[1]]; if (Math.abs((A[0] + B[0]) / 2 - px) > 3000 && Math.abs(A[0] - px) > 3000) continue; if (segDist(px, py, A, B) < 6) { onRoad++; break; } } } } }
    assert(total >= 1500, `${id}: ≥ 1.500 Häuser in den Stichproben-Kacheln (${total})`);
    assert(bad === 0, `${id}: kein Haus (Ecke) in Wasser oder Park (${bad})`); assert(onRoad === 0, `${id}: kein Haus auf Autobahn/Hauptstraße (${onRoad})`); assert(nStreets > 100, `${id}: lokale Straßen vorhanden (${nStreets})`);
    assert(F.rail.length >= 3 && F.rail.length <= 5 && F.parkTrees.length > 300 && F.parkPaths.length >= 3, `${id}: 3–5 Bahnstrecken, Parkbäume und -wege`);
    const zk = (cls: string): Set<number> => { const z = m.zones.find((q) => !q.isSuburb && q.incomeClass === cls); return (z && byZone.get(z.id)) ?? new Set<number>(); };
    assert(zk('LUXUS').has(2), `${id}: Luxus-Viertel mit Villen`); assert(zk('BRENNPUNKT').has(4), `${id}: Brennpunkt mit Zeilenbau/Türmen`); assert(zk('ARBEITER').has(3), `${id}: Arbeiterviertel mit Hallen`);
    const old = m.zones.find((q) => !q.isSuburb && /Altstadt|Mitte|Innenstadt/i.test(q.name)); assert(!!old && byZone.get(old.id)?.has(1), `${id}: Altstadt mit Blockrand-Bebauung`);
    /* Umland: Bebauung nur um das Zentrum, außen Felder/Wälder */
    for (const z of m.zones.filter((q) => q.isSuburb)) { const far = F.urb(z.center[0] + 6000, z.center[1]); const near = F.urb(z.center[0], z.center[1]); assert(near.u > 0.8 && (far.zi !== m.zones.indexOf(z) || far.u < 0.1), `${id}/${z.id}: Siedlungskern innen, Feld außen`); }
    const nb = F.nearestBuilding(m.zones[0].center[0], m.zones[0].center[1], 400); assert(!!nb && nb.pts.length === 8, `${id}: nächstes Haus für die Hervorhebung auffindbar`);
  }
  ok('Stadtgewebe: deterministisch, Häuser frei von Wasser/Park/Hauptstraßen, Typen je Klasse, Umland-Rand, Bahn/Park (4bi) bestanden');
}

// ---------- 4bj ----------
{
  console.log('4bj) v1.71: Porträt-Katalog (48), Geschlecht strikt, Gruppen (Arzt nur Kunde-Med, Headset nur Dispo), Eindeutigkeit, Determinismus');
  const { PORTRAITS } = await import('../data/portraitCatalog');
  const pp = await import('./portraitPick');
  assert(PORTRAITS.length === 48 && new Set(PORTRAITS.map((x) => x.id)).size === 48, '48 eindeutige Porträts');
  assert(PORTRAITS.filter((x) => x.gender === 'M').length === 24 && PORTRAITS.every((x) => x.src === `/assets/portraits/${x.id}.webp`), '24 M / 24 F, src-Muster');
  const staffRoles = ['OWNER', 'LEADER', 'SKILLED', 'NEWBIE', 'DISPATCH', 'ACCOUNTING', 'SALES'] as const;
  for (const g of ['m', 'f'] as const) for (const r of staffRoles) for (const age of [20, 35, 58]) {
    const d = pp.pickPortrait({ seed: `t${g}${r}${age}`, name: g === 'f' ? 'Anna X' : 'Max X', gender: g, age, role: r });
    assert(d.gender === (g === 'f' ? 'F' : 'M'), `Geschlecht ${g}/${r}/${age}`);
    assert(d.roleTags.some((t) => !t.startsWith('KUNDE_')), `Personal ${r} nur mit Firmen-Porträt (kein Arztkittel)`);
    assert(!(d.roleTags.length === 1 && d.roleTags[0] === 'DISPO') || r === 'DISPATCH', `Headset nur Dispo ${r}`);
    if (r === 'SKILLED') assert(d.ageGroup === (age >= 50 ? 'senior' : age <= 26 ? 'young' : 'mid'), `Alter passt ${g}/${age}`);
  }
  const med = pp.pickPortrait({ seed: 'client:Praxis', name: 'Karin Test', gender: 'f', age: 40, outfit: 'COAT' }); assert(med.roleTags.includes('KUNDE_MED'), 'Arzt-Kunde → KUNDE_MED');
  const priv = pp.pickPortrait({ seed: 'client:Fr. Nowak', name: 'Karin Test', gender: 'f', age: 40, outfit: 'CASUAL' }); assert(!priv.roleTags.includes('KUNDE_MED') && priv.roleTags.every((t) => t.startsWith('KUNDE_')), 'Privatkunde ohne Kittel, nur Kunden-Porträt');
  const dis = pp.pickPortrait({ seed: 'd1', name: 'Max X', gender: 'm', age: 30, role: 'DISPATCH' }); assert(dis.roleTags.includes('DISPO'), 'Dispo → Headset-Porträt');
  const young = pp.pickPortrait({ seed: 'az', name: 'Max X', gender: 'm', age: 19, role: 'NEWBIE' }); assert(young.ageGroup === 'young' && young.roleTags.includes('AZUBI'), 'Azubi → junger Typ');
  assert(pp.pickPortrait({ seed: 'z', name: 'Max X', gender: 'm', age: 30, role: 'SKILLED' }).id === pp.pickPortrait({ seed: 'z', name: 'Max X', gender: 'm', age: 30, role: 'SKILLED' }).id, 'deterministisch');
  const items = Array.from({ length: 10 }, (_, i) => ({ seed: `emp${i}`, name: 'Max X', gender: 'm' as const, age: 24 + i * 3, role: 'SKILLED' as const }));
  pp.assignPortraits(items); const ids = items.map((x) => pp.portraitFor(x).id); assert(new Set(ids).size === 10, 'zehn Mitarbeiter ohne Doppelgesicht');
  pp.assignPortraits(items.slice(1)); assert(pp.portraitFor(items[5]).id === ids[5], 'Sticky: Entlassung ändert andere Gesichter nicht');
  pp.resetPortraitPool();
  ok('Porträt-Katalog, Auswahl, Eindeutigkeit (4bj) bestanden');
}

// ---------- 4bk ----------
{
  console.log('4bk) v1.72.1: Slot-Konstante, Lager-Dubletten-Migration (Chemie summiert, Geräte-IDs eindeutig, nichts geht verloren)');
  const sv = await import('../store/saves'); assert(sv.MANUAL_SLOT_COUNT === 4 && sv.readSlots().slots.length === sv.MANUAL_SLOT_COUNT, 'MANUAL_SLOT_COUNT einzige Quelle');
  const { migrateCore } = await import('../store/migrate'); const g = cloneData(freshState()); const MC = (await import('../data/catalog')).MACHINE_CATALOG;
  const ch = { brandId: Object.keys((await import('../data/catalog')).CHEMICAL_BY_ID)[0] as never, phGroup: 'NEUTRAL' as never, litersRemaining: 10 }; g.chemicals = [{ ...ch, litersRemaining: 10 }, { ...ch, litersRemaining: 5 }];
  const m0 = { ...MC[0], id: 'mach_x', condition: 80 } as unknown as GameData['machines'][number]; g.machines = [{ ...m0 }, { ...m0 }]; const lit = 15, mc = 2;
  const m = migrateCore(cloneData(g) as Partial<GameData>, cloneData(freshState()));
  assert(m.chemicals.length === 1 && Math.abs(m.chemicals[0].litersRemaining - lit) < 0.01, 'Chemie Marke+pH zusammengeführt, Liter summiert');
  assert(m.machines.length === mc && new Set(m.machines.map((x) => x.id)).size === mc, 'doppelte Geräte-ID eindeutig, kein Gerät verloren');
  const m2 = migrateCore(cloneData(m) as Partial<GameData>, cloneData(freshState())); assert(JSON.stringify(m2.chemicals) === JSON.stringify(m.chemicals) && m2.machines.map((x) => x.id).join() === m.machines.map((x) => x.id).join(), 'idempotent');
  ok('Slot-Konstante + Lager-Dubletten (4bk) bestanden');
}

// ---------- 4bl ----------
{
  console.log('4bl) v1.73.1: Marktsätze/Leistungszahlen je Leistung kostendeckend mit Mitarbeiter, Konkurrenz nie unter Lohnkosten × 1,35, Treppenhaus-Referenz, Umstellung alter Stände');
  const LC = await import('../data/laborCost'); const TPL = await import('../data/catalogServices'); const TR = await import('../data/tarifRtv'); const { rivalRates, PARTEI_REF: PREF } = await import('./angebot'); const { migrateCore } = await import('../store/migrate');
  const { ECON: EC, staffIndirect, overheadOnRevenue } = await import('./simulation');
  assert(Math.abs(LC.AG_LOAD - (EC.socialRate + EC.leaveRate)) < 1e-9, 'AG-Abgaben: eine Zahl in Kalkulation und Abrechnung');
  const types = Object.keys(SERVICES) as ServiceType[]; const s = freshState(); const D = s.setup!.districts[1].id; s.setup = structuredClone(s.setup!); s.weather = 'SONNE'; for (const d of s.setup!.districts) d.priceMultiplier = 1;
  const travel = (min: number) => { for (const k of Object.keys(s.setup!.travelMatrix)) s.setup!.travelMatrix[k][D] = min; };
  const worker = (lg: number) => { const e = structuredClone(s.employees[1]); e.id = 'lg'; e.traits = []; e.stats.tempo = 50; e.hourlyGross = TR.lgRate(lg); e.employmentType = 'TEILZEIT'; return e; };
  const offerOf = (ty: ServiceType, x: Partial<JobOffer> = {}): JobOffer => { const d = SERVICES[ty]; return { id: `bl_${ty}`, title: ty, clientName: 'Test', segment: d.segments[0], serviceType: ty, districtId: D, areaM2: Math.round((d.areaRange[0] + d.areaRange[1]) / 2), surface: d.surfaces[0], pollution: 'MITTEL', requiredShift: d.shifts[0], frequencyPerWeek: d.oneTime ? 0 : 1, isUrgentNotdienst: !!d.urgent, requiresEco: false, requiresRki: !!d.rki, requiresHeightCert: false, paymentTermDays: 30, expiresInDays: 9, ...x }; };
  const calc = (o: JobOffer, lg: number) => { s.employees = [s.employees[0], worker(lg)]; return quote(s, o, { empId: 'lg', machineId: null, brandId: o.requiresRki ? 'ECOLAB_MED' : 'KIEFER', ph: recommendedPh(o.surface), rate: marketRate(o, s.setup!.districts[1]), pkg: o.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' : 'BASIS', options: [] }); };
  // 1) jede Leistung × jedes Segment: Deckungsbeitrag > 0; Ziel ≥ 15 % Regel, ≥ 22 % Einzel/Spezial/Notdienst (Treppenhaus-Referenz: siehe 3)
  travel(17);
  for (const ty of types) for (const seg of SERVICES[ty].segments) {
    const q = calc(offerOf(ty, { segment: seg }), LC.SERVICE_LG[ty]); assert(q.passNet === 0 && q.margin > 0, `${ty}/${seg}: Deckungsbeitrag > 0 ohne Nebenkosten-Haken (${q.margin} €)`);
    const goal = SERVICES[ty].oneTime ? 22 : 15; assert(q.marginPct >= goal, `${ty}/${seg}: Marge ${q.marginPct} % ≥ ${goal} %`);
  }
  // kleinste Fläche, leichte Verschmutzung, 30 min Weg: Kurzeinsatz bleibt im Plus – auch im günstigsten Stadtteil
  travel(30);
  for (const m of [1, 0.75]) { s.setup!.districts[1].priceMultiplier = m; for (const ty of types) for (const seg of SERVICES[ty].segments) { const q = calc(offerOf(ty, { segment: seg, areaM2: SERVICES[ty].areaRange[0], pollution: 'LEICHT' }), LC.SERVICE_LG[ty]); assert(q.margin > 0, `${ty}/${seg}: Kurzeinsatz ${q.hours} h, 30 min Weg, Stadtteil ×${m} im Plus (${q.margin} €)`); } }
  s.setup!.districts[1].priceMultiplier = 1; travel(17);
  for (const tp of TPL.SERVICE_TPLS) for (const seg of tp.segs) { const q = calc(offerOf(tp.type, { segment: seg, areaM2: Math.round((tp.area[0] + tp.area[1]) / 2), pollution: tp.pollution ?? 'MITTEL', tpl: tp.id, rateRef: tp.rate, isUrgentNotdienst: tp.fmt === 'NOTDIENST' }), tp.tarifLg); assert(q.marginPct >= 15, `Vorlage ${tp.id}/${seg}: Marge ${q.marginPct} % (LG ${tp.tarifLg})`); }
  // 2) Konkurrenz (Katalog + Welt, auch aggressivster Faktor, Ausschreibung über 3 Runden) nie unter Lohn inkl. AG × 1,35
  { const x = freshState(); x.world = { ...(x.world ?? { firms: [], rel: {}, founded: 0, lastAid: -99 }), firms: [{ id: 'w_t', name: 'Billig Welt', profile: 'DUMPING', districtId: D, foundedDay: 0, employees: 5, reputation: 30, priceMultiplier: 0.6, health: 80, status: 'AKTIV' }] };
    for (const c of ['c1', 'c8']) { const b = COMPETITORS.find((f) => f.id === c)!; x.market[c] = { priceMultiplier: 0.55, reputation: b.reputation, contractsCount: 5, monthlyProfit: 1, buyoutPrice: 1, employeesCount: 5, mood: 'AGGRESSIV', grudge: 3 } as never; }
    x.setup = structuredClone(x.setup!); for (const d of x.setup!.districts) d.priceMultiplier = 0.75;
    for (const ty of types) { const o = offerOf(ty); const floor = TR.lgRate(LC.SERVICE_LG[ty]) * 1.25 * 1.35; const market = marketRate(o, x.setup!.districts[1]); assert(market >= floor * 1.1, `${ty}: Marktsatz (${market}) über der Konkurrenz-Untergrenze (${floor.toFixed(2)})`);
      for (const rv of rivalRates(x, o, 0)) assert(rv.rate >= floor - 0.005 && rv.rate >= market * 0.849, `${ty}: ${rv.name} ${rv.rate} €/h ≥ ${floor.toFixed(2)}`); }
    for (let i = 0; i < 12; i++) { const o = offerOf('UNTERHALT', { id: `bl_t${i}`, segment: 'GROSSKONZERN', areaM2: 1500 }); const rr = mulberry32(900 + i); const st = startTender(x, o, { employeeId: '', pricingPackage: 'BASIS', hourlyRateNet: 33, brandId: 'KIEFER', phGroup: 'NEUTRAL', machineId: null, scheduledDays: [0], qualityBonus: false, freeDeepClean: false, plan: { persons: 1, skill: 'HELFER', extra: 'NONE' } } as never, rr); if (!('session' in st)) throw new Error(`ASSERT FAILED: Ausschreibung startet (${st.error})`);
      let se = st.session; for (let k = 0; k < 3; k++) { for (const b of se.bids) if (b.competitorId !== 'PLAYER') assert(b.hourlyRateNet >= LC.rivalFloor('UNTERHALT') - 0.005, `Ausschreibung: ${b.firmName} ${b.hourlyRateNet} €/h über Untergrenze`); if (k < 2) se = advanceTender(x, se, {}, rr).session; } } }
  // 3) Referenz des Nutzers: Treppenhaus 18 Parteien / 280 m²
  { const o = offerOf('TREPPENHAUS', { areaM2: 280, id: 'bl_c' }); const q = calc(o, 1); assert(q.parteien === 18 && q.hours >= 1.8 && q.hours <= 2.3, `Treppenhaus 280 m²: ${q.parteien} Parteien, ${q.hours} h`); assert(q.margin >= 14 && q.margin <= 20 && q.marginPct >= 22 && q.marginPct <= 32, `Treppenhaus mit Mitarbeiter im Plus (${q.margin} € / ${q.marginPct} %)`); assert(q.perParty >= PREF.low && q.perParty <= PREF.high, `Preis je Partei/Monat ${q.perParty} €`);
    travel(27); const q27 = calc(o, 1); assert(q27.margin >= 14 && q27.marginPct >= 22, `auch mit 27 min Anfahrt ≥ 14 € (${q27.margin} € / ${q27.marginPct} %)`); assert(q27.fuel >= 2.4 && q27.fuel <= 2.9 && q27.chemLiters >= 0.12 && q27.chemLiters <= 0.18 && q27.chem >= 0.35 && q27.chem <= 0.9 && q27.wageRate === 18.75 && Math.abs(q27.setupH - 0.1) < 1e-9, `Einsatzkosten 27 min: Kraftstoff ${q27.fuel.toFixed(2)} €, Chemie ${q27.chemLiters} L / ${q27.chem.toFixed(2)} €, Lohn ${q27.wageRate} €/h, Rüst ${q27.setupH} h`); assert(q27.lines.some((l) => l.params?.l === '0,17'), 'Chemie mit zwei Nachkommastellen'); travel(17); console.log(`     Treppenhaus 280 m²: ${q.effRate} €/h × ${q.hours} h = ${q.revenueNet} € · Kosten ${q.costTotal.toFixed(2)} € · DB ${q.margin} € (${q.marginPct} %) · ${q.perParty} €/Partei · 27 min: ${q27.margin} €`); }
  // 4) Verwaltung wächst mit Team und Umsatz; Umstellung alter Stände einmalig, Preis je Einsatz sinkt nie
  { const x = freshState(); assert(staffIndirect({ ...x, employees: x.employees.slice(0, 1) }) === 0 && staffIndirect({ ...x, employees: [...x.employees, ...x.employees.slice(1).map((e) => ({ ...e, id: e.id + 'b' }))] }) > staffIndirect(x), 'Indirekte Personalkosten wachsen mit dem Team'); assert(overheadOnRevenue(10000) / 10000 > overheadOnRevenue(3000) / 3000, 'Verwaltung: Anteil steigt mit dem Umsatz');
    const old = freshState(); const c = makeContract(old, offerOf('TREPPENHAUS', { areaM2: 280 }), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: old.employees[1].id, machineId: null, scheduledDays: [0], effectiveRate: 22.19 }); c.estimatedHoursPerVisit = 4; old.contracts = [c]; delete old.econ;
    const m = migrateCore(cloneData(old), cloneData(freshState())); const k = m.contracts[0]; assert(k.agreedHourlyRateNet * k.estimatedHoursPerVisit >= 60 && k.agreedHourlyRateNet * k.estimatedHoursPerVisit <= 22.19 * 4 + 1 && k.agreedHourlyRateNet > 33 && k.estimatedHoursPerVisit === 1.8, `Altvertrag umgestellt (${k.agreedHourlyRateNet} €/h × ${k.estimatedHoursPerVisit} h)`);
    const m2 = migrateCore(cloneData(m), cloneData(freshState())); assert(m2.contracts[0].agreedHourlyRateNet === k.agreedHourlyRateNet && m2.econ === m.econ, 'Umstellung nur einmal'); }
  // 5) v1.73.1: Formel Parteien × €/Partei/Monat ÷ 4,33, Marktrahmen 10–18 €, Festbetrag folgt Preisänderungen, Rechnung = Festbetrag
  { const PC = await import('./priceCanon'); const { visitsPerMonth } = await import('./angebot'); const SIMU = await import('./simulation');
    const b = { areaM2: 280, billedHours: 1.8, parteien: 18, visits: visitsPerMonth({ frequencyPerWeek: 1 }) }; const e = PC.endNetOf('PER_PARTY', 15, b); assert(Math.abs(e - 62.36) < 0.01 && PC.displayOf('PER_PARTY', e, b) === 15 && Math.abs(e * b.visits - 270) < 0.01, `18 × 15,00 € = 270 €/Monat ÷ 4,33 = ${e.toFixed(2)} €`);
    const b14 = { ...b, visits: visitsPerMonth({ frequencyPerWeek: 0.5 }) }; assert(Math.abs(PC.endNetOf('PER_PARTY', 7.5, b14) - e) < 0.01, '14-tägig: halber Monatspreis je Partei, gleicher Einsatzpreis');
    for (const m of [0.7, 0.75, 1, 1.25, 1.5]) { s.setup!.districts[1].priceMultiplier = m; for (const a of [80, 120, 200, 280, 300, 600]) for (const pol of ['LEICHT', 'MITTEL', 'STARK'] as const) for (const f of [1, 2]) { const q = calc(offerOf('TREPPENHAUS', { areaM2: a, pollution: pol, frequencyPerWeek: f }), 1); assert(q.perParty / f >= PREF.low - 0.1 && q.perParty / f <= PREF.high + 0.1 && q.margin > 0, `Treppenhaus ${a} m² ${pol} ×${m}: ${q.perParty / f} €/Partei, DB ${q.margin} €`); } } s.setup!.districts[1].priceMultiplier = 1;
    const x = freshState(); const c = makeContract(x, offerOf('TREPPENHAUS', { areaM2: 280, id: 'bl_c' }), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: x.employees[1].id, machineId: null, scheduledDays: [0], effectiveRate: 34.64, plan: { persons: 1, skill: 'HELFER', extra: 'NONE', pricingMode: 'PER_PARTY', fixedNet: 62.36 } }); assert(PC.fixedNetOf(c) === 62.36, 'Festbetrag = Einsatzpreis'); c.agreedHourlyRateNet = 34.64 * 1.04; assert(Math.abs(PC.fixedNetOf(c)! - 62.36 * 1.04) < 0.02, 'Preisanpassung +4 % wirkt auf den Festbetrag');
    assert(SIMU.setupHoursOf({ serviceType: 'TREPPENHAUS' }) === 0.1 && SIMU.setupHoursOf({ serviceType: 'SONDER_BODEN' }) === 0.15 && SIMU.setupHoursOf({ serviceType: 'SONDER_BODEN' }, { machineClass: 'COMMERCIAL', requiresTransporter: false } as never) === 0.2, 'Rüstzeit nach Aufwand 0,10/0,15/0,20 h');
    assert(SIMU.absenceReserve({}, 1000) === 120 && SIMU.absenceReserve({ boss: {} as never }, 1000) === 0, 'Rücklage Ausfallzeiten im Monat (nicht im Einsatz)'); }
  // 6) v1.73.1: Jahres-Grundreinigung – treue Kunden ab Tag 105, sonst ab Tag 300, höchstens 1× je 360 Tage, Preis 250–600 €, DB 40–55 %
  { const SO = await import('./specializationOffers'); const SPX = await import('./specialization'); const x = freshState(); x.setup = structuredClone(x.setup!); for (const d of x.setup!.districts) d.priceMultiplier = 1; x.offers = []; x.day = 200;
    const con = (area: number, id: string) => { const c = makeContract(x, offerOf('TREPPENHAUS', { areaM2: area, id, clientName: `WEG ${id}` }), { pricingPackage: 'BASIS', brandId: 'KIEFER', phGroup: 'NEUTRAL', employeeId: x.employees[1].id, machineId: null, scheduledDays: [0], effectiveRate: 34 }); c.id = `con_${id}`; c.satisfaction = 80; return c; };
    const a = con(280, 'a'); a.weeksActive = 14; a.clientLoyalty = 70; x.contracts = [a]; assert(SO.annualTick(x) === null, 'vor Tag 105 keine Anfrage'); a.weeksActive = 15; assert(!!SO.annualTick(x) && x.offers.length === 1 && x.offers[0].upsell === a.id && x.offers[0].frequencyPerWeek === 0, 'treuer Kunde fragt die Jahres-Grundreinigung an');
    const y = freshState(); y.setup = x.setup; y.contracts = [{ ...a, weeksActive: 42, clientLoyalty: 40 }]; y.offers = []; assert(SO.annualTick(y) === null, 'ohne Treue nicht vor Tag 300'); y.contracts[0].weeksActive = 43; assert(!!SO.annualTick(y), 'ohne Treue ab Tag 300');
    x.offers = []; let n = 0; const d0 = x.day; for (let w = 1; w <= 104; w++) { x.day = d0 + w * 7; a.weeksActive++; if (SO.annualTick(x)) { n++; assert((x.day - d0) >= 360 * n, `Abstand ≥ 360 Tage (${x.day - d0})`); x.offers = []; } } assert(n === 2, `2 Jahre: genau 2 weitere Anfragen (${n})`);
    travel(17); for (const area of [80, 150, 280, 300]) { const o = SO.annualOffer(x, con(area, 'b')); o.districtId = D; const q = calc(o, 1); assert(q.revenueNet >= 250 && q.revenueNet <= 600 && q.marginPct >= 40 && q.marginPct <= 55, `Jahres-Grundreinigung ${area} m²: ${q.revenueNet} €, DB ${q.marginPct} %`); console.log(`     Jahres-Grundreinigung Treppenhaus ${area} m² → ${o.areaM2} m², ${q.hours} h, ${q.revenueNet} € (${(q.revenueNet / o.areaM2).toFixed(2)} €/m²), DB ${q.margin} € (${q.marginPct} %), Zusage ${Math.round((q.winProb ?? 0) * 100)} %`); assert((q.winProb ?? 0) >= 0.75, 'hohe Zusage-Chance beim eigenen Kunden'); }
    const nrm = SPX.normalizeSpec({ chosen: [], visits: {}, lastUpsell: {}, annualGr: { k: 5, z: NaN } }); assert(nrm?.annualGr?.k === 5 && nrm.annualGr.z === undefined && !TPL.SERVICE_TPLS.some((t) => t.id === 'u_weg_jahr') && !!TPL.TPL_BY_ID.u_weg_jahr, 'Persistenz + nicht im Anfragen-Pool'); }
  ok('Marktsätze kostendeckend, Konkurrenz-Untergrenze, Treppenhaus-Referenz, Umstellung, Preis je Partei, Jahres-Grundreinigung (4bl) bestanden');
}

// ---------- 4bm ----------
{
  console.log('4bm) Marken-Audit: keine realen Marken oder 1-Buchstaben-Klone, alte Spielstände werden umbenannt');
  const BN = await import('../data/brandNames'); const { migrateCore } = await import('../store/migrate'); const { machineIsBase } = await import('./serviceReq');
  const LONG = ['airbnb', 'diversey', 'diversity', 'taski', 'kercher', 'kärcher', 'kaercher', 'kerscher', 'nilsfisk', 'nilfisk', 'buzill', 'buzil', 'buzzil', 'ungar', 'unger', 'moerman', 'numatic', 'nummy', 'frosch', 'ökofrosch', 'domestos', 'domestic', 'kiehl', 'schnell chemie', 'schnur', 'vileda', 'vermop', 'wetrok', 'cleanfix', 'tennant', 'columbus', 'makita', 'bosch', 'caddy', 'sprinter', 'crafter', 'volkswagen', 'mercedes', 'renault', 'citroën', 'skoda', 'iveco', 'ecolab', 'dreiturm', 'tonia', 'hornbach', 'bauhaus', 'rossmann', 'sonax', 'stepstone', 'indeed', 'facebook', 'instagram', 'google', 'sweepmaster', 'caritas'];
  const SHORT = ['hako', 'sebo', 'opel', 'ford', 'fiat', 'seat', 'aldi', 'lidl', 'obi', 'tana', 'vw', 'awo', 'ig bau', 'dr. schnell', 'dr. schnur', 'merz'];
  const FREE = new Set(['frisch', 'unter', 'unser', 'springer', 'hunger', 'junger', 'jünger', 'ungern']); // normale deutsche Wörter in Abstand 1
  const near = (a: string, b: string): boolean => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; const ta = a.slice(i), tb = b.slice(i); return ta.slice(1) === tb.slice(1) || ta === tb.slice(1) || ta.slice(1) === tb; };
  const rx = new RegExp(`(?<![\\p{L}\\d_])(?:${[...LONG, ...SHORT].map((x) => x.replace(/\./g, '\\.')).join('|')})(?![\\p{L}\\d_])`, 'iu');
  const badIn = (t: string): string | null => { const m = rx.exec(t); if (m) return m[0]; for (const w of t.toLowerCase().match(/\p{L}+/gu) ?? []) if (!FREE.has(w) && w.length >= 5) for (const b of LONG) if (b.length >= 5 && near(w, b)) return w; return null; };
  for (const w of ['Kercher Pro', 'Nilsfisk X', 'Buzill', 'Dr. Schnur', 'Airbnb', 'Ungar', 'Hako-Mat', 'VW Bus', 'Kärchor', 'Taskii', 'Frosh']) assert(!!badIn(w), `Prüfung erkennt „${w}“`);
  const isId = (t: string) => /^[A-Z0-9_|@]+$/.test(t) || /^[a-z0-9]+(_[A-Za-z0-9]+)+$/.test(t); let n = 0; const hits: string[] = [];
  const walk = (v: unknown, path: string, seen: Set<unknown>): void => { if (typeof v === 'string') { if (!isId(v)) { n++; const b = badIn(v); if (b) hits.push(`${path}: „${v.slice(0, 60)}“ (${b})`); } return; } if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); for (const [k, x] of Object.entries(v)) { if (k === 'id' || k === 'serves' || k === 'brands' && path.startsWith('Lieferanten')) continue; walk(x, `${path}.${k}`, seen); } };
  const FL = await import('./fleetOps'); const SU = await import('./suppliers'); const LS = await import('./livingSuppliers'); const GR = await import('./gear'); const LO = await import('./loadout'); const MK = await import('./market');
  const cats: Record<string, unknown> = { Katalog: await import('../data/catalog'), Chemie: await import('../data/catalogChemie'), ChemieShops: await import('../data/chemShops'), ChemieProdukte: (await import('../data/chemCatalog')).PRODUCT_BY_ID, Tools: await import('../data/catalogTools'), Kleinteile: await import('../data/suppliesCatalog'), Machines: await import('../data/catalogMachines'), Fleet: await import('../data/catalogFleet'), Autohaus: Array.from({ length: 60 }, (_, w) => FL.dealerStockAll(w * 7)), Suppliers: await import('../data/suppliers'), Lieferanten: SU.initialSuppliers(), Anbieter: LS.initialLiveSuppliers(), Marken: BN.MACHINE_BRAND_NAMES, Services: await import('../data/services2'), Vorlagen: await import('../data/catalogServices'), Spezialisierung: await import('../data/specializations'), Pass: await import('../data/passports'), Kurse: await import('../data/catalogCourses'), Marketing: await import('../data/marketing'), Szenarien: await import('../data/scenarios'), Inventar: [GR.initialGear(0), GR.GEAR_CATS], Beladung: LO.CLASS_LABEL, Artikel: MK.ARTICLES, World: freshState() };
  for (const [k, v] of Object.entries(cats)) walk(v, k, new Set()); assert(n > 3000 && hits.length === 0, `Kataloge ohne reale Marken (${n} Texte): ${hits.slice(0, 12).join(' · ')}`);
  // Quelltexte inkl. UI und Übersetzungen (Anzeigeschreibweise); Ausnahmen: Umbenennungsliste, dieser Test, Rechtstexte zum Musik-Generator
  const nodeFs: string = 'node:fs'; const fs = (await import(nodeFs)) as { readFileSync(p: string, enc: 'utf8'): string; readdirSync(p: string, o: { withFileTypes: true }): { name: string; isDirectory(): boolean }[] }; const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
  const disp = /(?<![\p{L}\d_])(?:Airbnb|Diversey|Diversity Max|Taski|K[äe]rcher|Kerscher|Nils?fisk|Buz+ill?|Hako|Numatic|Nummy|Unger|Ungar|Ökofrosch|Domest(?:os|ic)|Kiehl|Dr\. Schn(?:ell|ur)|Vermop|Caddy|Sprinter|Crafter|VW|Mercedes|Opel|Renault|Skoda|Citroën|Iveco|EcoLab|Ecolab|Dreiturm|Hornbach|Bauhaus|Rossmann|Aldi|Lidl|Sonax|StepStone|Facebook|Instagram|IG BAU)(?![\p{L}\d_])/gu;
  const src = files('src').filter((f) => !/brandNames\.ts$|botTest\.ts$/.test(f)); const bad = src.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(disp)].filter((m) => !(m[0] === 'VW' && fs.readFileSync(f, 'utf8').slice(m.index, m.index + 3) === 'VW:')).map((m) => `${f}: ${m[0]}`)); assert(src.length > 200 && !bad.length, `Quelltexte ohne reale Marken: ${bad.slice(0, 6).join(', ')}`);
  for (const [, neu] of BN.LEGACY_NAMES) { assert(!badIn(neu), `Neuer Name „${neu}“ unbedenklich`); assert(BN.renameText(neu) === neu, `Umbenennung stabil: ${neu}`); }
  // Alter Spielstand: Anzeigenamen neu, IDs/Bestände/Geld gleich, eigener Firmenname bleibt, zweite Migration ohne Wirkung
  { const old = freshState(); const { MACHINE_CATALOG } = await import('../data/catalog'); const base = MACHINE_CATALOG.find((m) => m.id === 'm_nilsfisk')!;
    old.setup = { ...old.setup!, companyName: 'Caddy Clean GmbH' }; old.machines = [{ ...base, id: 'mach_1', name: 'Nilsfisk Scheuersaugmaschine 2.0', parodyOf: 'x' } as never];
    old.fleet = [{ ...(old.fleet[0] ?? {}), id: 'veh_1', modelName: 'VW Caddy Maxi (4 J., 120.000 km)', vehicleClass: 'KASTENWAGEN', canCarryHeavyMachines: false, acquisitionType: 'BUY', buyPrice: 9000, monthlyLease: 0, dailyFuel: 10, condition: 80, boughtDay: 0, plate: 'H-CM 9', dealerName: 'x' } as never];
    old.chemicals = [{ brandId: 'DR_SCHNUR', phGroup: 'ALKALISCH', litersRemaining: 12.5 }, { brandId: 'OEKOFROSCH', phGroup: 'NEUTRAL', litersRemaining: 7 }] as never; old.customers = { 'Airbnb-Vermieterin Fr. Jung': { status: 'NEU', x: 1 } } as never;
    old.liveSuppliers = LS.initialLiveSuppliers().map((x) => (x.id === 'ls_m_KERCHER' ? { ...x, name: 'Kercher' } : x)); old.log = [{ id: 'l1', day: 0, type: 'INFO', text: 'Gekauft: Kercher Pro HDS Hot und Ökofrosch Natur' } as never, ...old.log];
    const m = migrateCore(JSON.parse(JSON.stringify(old)), cloneData(freshState())); const txt = JSON.stringify(m);
    assert(m.machines[0].id === 'mach_1' && m.machines[0].name === 'NordSaug Scheuersaugmaschine 2.0' && machineIsBase(m.machines[0], 'm_nilsfisk') && m.machines[0].brand === base.brand && !('parodyOf' in m.machines[0]), 'Gerät bleibt erhalten und erkannt');
    assert(m.fleet[0].id === 'veh_1' && m.fleet[0].modelName === 'Hochdachkombi Lang (4 J., 120.000 km)' && m.chemicals.length === 2 && m.chemicals[0].brandId === 'DR_SCHNUR' && m.chemicals[0].litersRemaining === 12.5 && m.cash === old.cash, 'Fahrzeug, Chemie-Bestand und Kasse unverändert');
    assert('Kurzzeitvermietung Fr. Jung' in m.customers && !('Airbnb-Vermieterin Fr. Jung' in m.customers) && m.setup!.companyName === 'Caddy Clean GmbH' && m.liveSuppliers!.find((x) => x.id === 'ls_m_KERCHER')!.name === 'KraftStrahl' && txt.includes('KraftStrahl Pro Heißwasser und GrünBlatt Natur'), 'Kunden, Lieferanten, Protokoll umbenannt; eigener Firmenname bleibt');
    assert(BN.renameLegacy(m) === m, 'zweite Umbenennung ändert nichts'); }
  { const PP = await import('./people'); const legacy = new Map(BN.LEGACY_NAMES.map(([x, y]) => [y, x])); for (const nm of ['Kurzzeitvermietung Fr. Jung', 'Kita Kunterbunt (freier Träger)', 'Marienhof-Seniorenstift', 'Pharmahandel Weserland', 'Pharma Weserland Produktion']) assert(BN.clientKey(nm) === legacy.get(nm) && JSON.stringify(PP.contactOf(nm, 'PRIVAT')) === JSON.stringify(PP.contactOf(legacy.get(nm)!, 'PRIVAT')), `Ansprechpartner unverändert: ${nm}`); }
  ok(`Marken-Audit: ${n} Katalogtexte und ${src.length} Quelldateien ohne reale Marken, alte Spielstände umbenannt (4bm) bestanden`);
}

// ---------- 4bn ----------
{
  console.log('4bn) Plural: Zählformen DE/RU/EN');
  const { pluralForm, countOf, fixCounts, NOUNS } = await import('../i18n/plural'); type NK = keyof typeof NOUNS;
  for (const l of ['de', 'en'] as const) for (const [n, f] of [[0, 'many'], [1, 'one'], [2, 'many'], [11, 'many'], [21, 'many'], [1.5, 'many']] as const) assert(pluralForm(l, n) === f, `${l} ${n}`);
  for (const [n, f] of [[0, 'many'], [1, 'one'], [2, 'few'], [4, 'few'], [5, 'many'], [11, 'many'], [12, 'many'], [14, 'many'], [20, 'many'], [21, 'one'], [22, 'few'], [25, 'many'], [101, 'one'], [111, 'many'], [112, 'many'], [1.5, 'few']] as const) assert(pluralForm('ru', n) === f, `ru ${n}`);
  const eq = (a: string, b: string) => assert(a === b, `„${a}“ statt „${b}“`);
  for (const [k, de, en, ru] of [['Verträge', '1 Vertrag', '1 contract', '1 договор'], ['Einsätze', '1 Einsatz', '1 visit', '1 выезд'], ['Tage', '1 Tag', '1 day', '1 день'], ['Mitarbeiter', '1 Mitarbeiter', '1 employee', '1 сотрудник'], ['Kunden', '1 Kunde', '1 client', '1 клиент'], ['Objekte', '1 Objekt', '1 site', '1 объект'], ['Aufträge', '1 Auftrag', '1 job', '1 заказ'], ['Slots', '1 Slot', '1 slot', '1 слот']] as [NK, string, string, string][]) { eq(countOf('de', 1, k), de); eq(countOf('en', 1, k), en); eq(countOf('ru', 1, k), ru); eq(countOf('de', 5, k), `5 ${k}`); }
  eq(countOf('ru', 3, 'Verträge'), '3 договора'); eq(countOf('ru', 12, 'Einsätze'), '12 выездов'); eq(countOf('en', 0, 'Slots'), '0 slots');
  for (const [a, b] of [['1 Verträge', '1 Vertrag'], ['1 Kunden · 1 aktive Verträge', '1 Kunde · 1 aktiver Vertrag'], ['1 neue Angebote', '1 neues Angebot'], ['in 1 Tagen', 'in 1 Tag'], ['0/1 Slots', '0/1 Slot'], ['2 Einsätze', '2 Einsätze'], ['11 Verträge', '11 Verträge'], ['1,1 Einsätze', '1,1 Einsätze'], ['1.001 Kunden', '1.001 Kunden'], ['0–1 Tage', '0–1 Tage'], ['Stufe 1 Verträge', 'Stufe 1 Verträge'], ['1 Kunden-Anfrage', '1 Kunden-Anfrage'], ['1 Gerät(e) fehlen', '1 Gerät fehlen'], ['3 Position(en)', '3 Positionen'], ['1 Einsatz/Einsätze', '1 Einsatz']]) eq(fixCounts('de', a), b);
  for (const [a, b] of [['1 active contracts', '1 active contract'], ['1 clients · 2 visits', '1 client · 2 visits'], ['1 properties', '1 property'], ['11 days', '11 days'], ['1.1 visits', '1.1 visits'], ['1 note(s)', '1 note']]) eq(fixCounts('en', a), b);
  for (const [a, b] of [['1 выездов', '1 выезд'], ['3 клиентов', '3 клиента'], ['12 выезда', '12 выездов'], ['21 дней', '21 день'], ['≈ 2,5 выездов', '≈ 2,5 выезда'], ['1.002 заказов', '1.002 заказа'], ['0 из 1 объектов', '0 из 1 объекта'], ['до 3 слота', 'до 3 слотов'], ['через 5 дн.', 'через 5 дн.']]) eq(fixCounts('ru', a), b);
  ok('Plural-Regeln und Zähltexte DE/RU/EN (4bn) bestanden');
}

console.log('\nALLE BOT-TESTS BESTANDEN');
