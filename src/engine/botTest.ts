import './nodeShim';
/* Headless-Bot-Test: `npm run test:bot`. Wirft bei Fehlern (Exit-Code ≠ 0). Nicht Teil des App-Bundles. */
import type { ChemicalBrandId, PhGroup } from '../types/game';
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

declare const process: { env: Record<string, string | undefined> };

/** Balance-Ziele für den 180-Tage-Bot (Gründer-Szenario Mittelweg). */
const BALANCE = { marginMin: 0.04, marginMax: 0.13, medianCashMin: -2000, medianCashMax: 12000, riskShareMin: 0.2, riskShareMax: 0.7, bankruptMax: 0.25 } as const;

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
    machines: [], tender: null, ownedFirms: [], marketing: [], officeStaff: [],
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
  // Gewinnrate bei Marktpreis
  let wins = 0; const N = 200;
  for (let i = 0; i < N; i++) {
    const a = startTender(s, o, { ...base, hourlyRateNet: market * 0.97, qualityBonus: true }, r);
    if (!('session' in a)) break;
    const b = advanceTender(s, a.session, { hourlyRateNet: market * 0.95 }, r);
    const c = advanceTender(s, b.session, { hourlyRateNet: market * 0.93 }, r);
    if (c.result?.won) wins++;
  }
  console.log(`  Gewinnrate bei ~95 % Marktpreis: ${(wins / N * 100).toFixed(0)} % (${N} Läufe)`);
  assert(wins > 0 && wins < N, 'Gewinnrate weder 0 noch 100 %');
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
    st().advanceShifts(21);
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
