import { seasonDemand } from './season';
import { distOf } from './cityBind';
import { maintTick, maintWarned, maintExpired, MAINT } from './maintenance';
import { crisisTick } from './crises';
import { restockTick } from './restock';
import { marketTick } from './market';
import { compatFx } from './chemCompat';
import { supFx, consumeSup } from './suppliesCompat';
import { manualCar, smallManual, carryView, consumeCarriedSup, roofKey } from './carLoad';
import { deliverSup } from './suppliesOrder';
import { deliverChem } from './chemOrder';
import { plannedId } from './rotationCore';
import { buildChecklist, eventsFactor } from './qualityList';
import { EXTRAS } from './bidPlan';
import { legalMonthly } from './foundation';
import { portfolioTick } from './portfolio';
import { oneOffReady } from './planDue';
import type {
  ActiveContract, ChemicalBrand, CustomerStatus, DailyLogEntry, Employee, FleetVehicle, JobOffer, MachineItem, ShiftType, WeatherType,
  PendingInvoice,
} from '../types/game';
import { MINIJOB_LIMIT } from './tenderEngine';
import { taxTick, addTaxRevenue, inputVatOf } from './tax';
import type { GameData, MonthReport } from '../types/state';
import { invoiceTermDays } from './payTerms';
import { CAPITAL_TIERS, CHEM_LITERS_PER_M2, CHEM_SPECIAL_MULT, CHEMICAL_BY_ID, HQ_PREMISES, PH_COMPAT, PRICING_PACKAGES, SERVICES } from '../data/catalog';
import { generateApplicant, MIN_HOURLY_WAGE } from './applicantGenerator';
import { scenarioGoal } from './scenarios';
import { generateOffer } from './jobGenerator';
import { unlockedServices, reqPenalty } from './serviceReq';
import { tplPenalty, tplHours } from './specializationReady';
import { specVisit } from './specialization';
import { fixedNetOf } from './priceCanon';
import { weeklyTplOffers, annualTick, upsellTick } from './specializationOffers';
import { tierFx } from './marketFx';
import { visitPay, notePhantom, guaranteedHours } from './laborMarket';
import { azubiSpeed, azubiPayOf } from './ausbildung';
import { outpostRent } from './outposts';
import { mktRevenue } from './marketing';
import { annualMonth, annualVisit, annualDay } from './annualReport';
import { questDaily, questRevenue, questVisit } from './questEngine';
import { WERKSTUDENT, MIDIJOB } from '../data/tarifRtv';
import { rivalFloor } from '../data/laborCost';
import { book, supplyNote, ONE_TIME_ORDER, ONE_TIME_LABEL } from './ledger';
import { ROUTE, legMinutes, planTour, dueContracts, groupTours, tourSaving } from './routing';
import { optionChemFactor, optionHoursFactor, optionLoyalty } from './serviceOptions';
import { chemUseFactor, suppliersWeekly } from './suppliers';
import { loadPlan, wearFactor, fuelFactor } from './fleetOps';
import { worksMonthlyCost, WORKS } from './betriebsrat';
import { pushHistory } from './valuation';
import { backpackCap, vehicleCap, autoPack, checkGear, consume, chemRef, needsKey, needsPsa, holderKey, COMPACT_KG, type VisitNeeds, type Loadout } from './loadout';
import { TRAIT_LABEL } from './applicantGenerator';
import { renewalTick } from './renewals';
import { goalsTick } from './goals';
import { PROTOCOLS, CLOTH_REBUY, CLOTH_WASH_H, QUICK_INCIDENT, protocolHours, protocolOf, sensitivity } from './protocol';
import { DAMAGE_PENALTY, CROSS_PENALTY, TIME, effOrder, liveHours, roomTemplates, evaluateRooms, overallQuality, planRoomTimes, timeBudgetHours, type RoomResult } from './roomModel';
import { chance, clamp, hashStr, mulberry32, pick, randInt, uid, type Rng } from './rng';
import { cloneData } from './clone';
import { pruneOrphans } from './orphans';
import { commsDaily, commsWeekly } from './comms';
import { activeSwap, crewTempo, updateBonds } from './crew';
import { hasCert, trainingOf } from './training';
import { absentOf, ABSENCE_LABEL } from './absence';
import { staffOpsTick } from './staffOps';
import { isStrikeToday } from './union';
import { updateRelations, growthTick, mergerTick, releaseWork } from './world';
import { livingDaily, noteLeave } from './livingWorld';
import { districtVisit, matIdx } from './livingMarket';
import { modeMods, modeTick, bossAllows } from './hardcore';
import { fraudTick } from './fraud';
import { incidentTick } from './incidents';
import { dynQ, siteFx, siteRoll, dynamicsWeekly, iso } from './dynamics';
import { seasonFx } from './season';
import { clientLifeTick } from './clientLife';
import { challengeTick, challengeMods, challengeNote } from './challenges';
import { crewPlan } from './crewVisit';
import { skillFx, awardVisitXp, skillsWeekly, complaintFactor } from './skills';
import { careerTick } from './career';
import { careerAskTick } from './careerAsk';
import { teamTick } from './teams';
import { gearProfile, hoursFactor, wearGear, wornCats, gearTick, supplyTick, needsGear, gearLackFor, withGearLack } from './gear';
const GEAR_CAT_LABEL: Record<string, string> = { MOP: 'Mopp', BUCKET: 'Eimer', CART: 'Wagen', BROOM: 'Besen', SQUEEGEE: 'Abzieher', LADDER: 'Leiter', PSA: 'PSA' };
import { stageOf } from './stage';
import { kitFatigue, kitWear } from './kits';
import { torchApply } from './torch';
import { applyS35a, legalTick } from './legal';
import { backofficeTick } from './backoffice';
import { branchMonthly } from './branches';
import { objBorrow, objSettle, sweepObjectStock } from './objektlager';
import { nudgeSeg, visitRep, privFlowFactor, repPrivate, repCommit } from './reputation2';
import { applyMicro, microFatigue, microHours } from './micro';
import { vehBaseCar } from './vehGear';
import { liveCompetitor, marketPressure, pickRival, updateCompetitors } from './competitors';
import { createComplaint, maybeEpisode, expireEvents, maybeDialogue, maybeInspection, runDueInspections } from './events';
import { spendArea, areaCheck } from './spend';

export const SHIFTS: ShiftType[] = ['FRUEH', 'TAG', 'SPAET'];
export const SHIFT_LABEL: Record<ShiftType, string> = { FRUEH: 'Frühschicht', TAG: 'Tagschicht', SPAET: 'Spätschicht' };
export const DAYS_PER_MONTH = 30;

/** Ökonomie-Parameter an einer Stelle (Balancing). */
export const ECON = {
  earlyShieldDays: 28, // v1.28: Anlaufschutz – Beschwerdechance steigt von ×0,55 (Tag 1) linear auf ×1 (Tag 28)
  firstMonthDraw: 0.5, // v1.11: Anlaufmonat – nur halbe Privatentnahme (Balancing)
  setupHours: { base: 0.1, equipped: 0.15, heavy: 0.2 }, // v1.73.1: bezahlte, nicht abrechenbare Rüstzeit je Einsatz (vorher pauschal 0,25 h) – siehe `setupHoursOf`
  guaranteedHours: { INHABER: 0, MINIJOB: 0, TEILZEIT: 56, VOLLZEIT: 128, VORARBEITER: 128 } as Record<Employee['employmentType'], number>, // bezahlte Monatsstunden, auch ohne Auslastung
  socialRate: 0.21, // Arbeitgeberanteil SV
  leaveRate: 0.04, // v1.73.1: Umlagen U1/U2/U3 – zusammen 25 % AG-Abgaben; Urlaub/Krankheit/Feiertage stecken in `absenceRate` (Monat), nicht mehr im Einsatz
  minijobRate: 0.3, // Pauschalabgaben
  insuranceFixed: 90, // Betriebshaftpflicht etc. / Monat
  overheadRate: 0.04, // v1.57: 6 % → 4 % (Ausgleich für den realistischen Midijob ohne AG-Rabatt) · v1.43: Verwaltung & Nebenkosten (Telefon, Software, Verbrauchsmaterial, Kleinreparaturen) – Anteil am Netto-Umsatz
  overheadStep: { from: 5000, rate: 0.16 }, // v1.73.1: Umsatz über 5.000 €/Monat +16 % (Kalkulation, Qualitätskontrolle, Mahnwesen, Software) – Ausgleich für die niedrigeren Einsatzkosten, v1.73.0: ab 6.000 € +6 %
  absenceRate: 0.12, // v1.73.1: Monatsrücklage Ausfallzeiten (Urlaub, Krankheit, Feiertage ≈ 30 Tage) auf die Bruttolöhne – vorher als 10 % in jedem Einsatz
  staffIndirect: { free: 2, perHead: 80, minijob: 0.4 }, // v1.73.0: indirekte Personalkosten/Monat ab dem 3. Beschäftigten (Arbeitskleidung, Einarbeitung, Unterweisung, Objektkontrolle, unproduktive Zeit)
  payrollPerHead: 25, bookkeepingFixed: 150, // Steuerberater / Monat (entfällt mit Buchhaltungskraft)
  bgRate: 0.02, // Berufsgenossenschaft auf Bruttolohn
  repGainDamping: 100, // Ruf-Zuwachs sinkt linear mit Ruf: gain × (1 − rep/damping)
};
/** v1.73.1: Rüstzeit nach Aufwand – Regeleinsatz von Hand 6 min, mit Gerät oder Sonderleistung 9 min, mit schwerem Gerät bzw. beidem 12 min. Einzige Quelle für Angebot, Prognose und Abrechnung. */
export function setupHoursOf(o: Pick<JobOffer, 'serviceType'>, m?: Pick<GameData['machines'][number], 'machineClass' | 'requiresTransporter'> | null): number {
  const special = SERVICES[o.serviceType].oneTime; const gear = !!m && m.machineClass !== 'MANUAL';
  return (m?.requiresTransporter || (special && gear)) ? ECON.setupHours.heavy : special || gear ? ECON.setupHours.equipped : ECON.setupHours.base;
}
export const weekday = (day: number) => day % 7;

const POLLUTION_MULT = { LEICHT: 0.8, MITTEL: 1, STARK: 1.4 } as const;
const STATUS_ORDER: CustomerStatus[] = ['NEUKUNDE', 'STAMMKUNDE', 'VIP_PARTNER'];

export { cloneData };

function addLog(s: GameData, type: DailyLogEntry['type'], text: string) {
  s.log = [{ day: s.day, type, text }, ...s.log].slice(0, 120);
}
export const officeBonus = (s: GameData, role: 'DISPOSITION' | 'BUCHHALTUNG' | 'VERTRIEB') =>
  s.officeStaff.filter((o) => o.role === role).reduce((a, o) => a + o.efficiencyBonus, 0);

const WEATHER: WeatherType[] = ['SONNE', 'SONNE', 'REGEN', 'SCHNEE_FROST', 'STURM_GLAETTE'];
export const randomWeather = (r: Rng, day: number): WeatherType => {
  const month = Math.floor(day / DAYS_PER_MONTH) % 12;
  if (month >= 5 && month <= 8) return chance(r, 0.2) ? 'REGEN' : 'SONNE';
  return pick(r, WEATHER);
};

/** Wegezeit in Minuten (Firmensitz → Objekt), inkl. Fahrzeug, Wetter und Disposition. */
export function travelMinutes(s: GameData, districtId: string): number {
  return legMinutes(s, null, districtId);
}

/** Gerät beschleunigt nur passende Leistungen voll; unpassende Geräte bringen kaum Vorteil. */
export function machineSpeed(m: MachineItem | undefined, offer: JobOffer): number {
  if (!m || m.brokenDown) return 1;
  const fit = m.suitableServices.includes(offer.serviceType);
  const wear = 0.75 + 0.25 * (m.condition / 100);
  return fit ? Math.max(1, m.speedFactor * wear) : 1.05;
}

export function estimateHours(offer: JobOffer, emp: Employee | undefined, machine?: MachineItem): number {
  const def = SERVICES[offer.serviceType];
  const speed = emp ? 0.6 + (emp.stats.tempo / 100) * 0.8 : 1;
  const raw = ((offer.areaM2 / def.m2PerHour) * POLLUTION_MULT[offer.pollution]) / speed / machineSpeed(machine, offer) * optionHoursFactor(offer.options);
  return Math.round(raw * 10) / 10;
}

/** Konzentrat-Bedarf (Liter) für einen Einsatz. */
export function chemLitersNeeded(s: Pick<GameData, 'hq'> & Partial<Pick<GameData, 'suppliers'>>, offer: JobOffer, brandId: ActiveContract['selectedBrand']): number {
  const brand = CHEMICAL_BY_ID[brandId];
  const dosing = s.hq?.installedUpgrades.includes('GEFAHRSTOFF_DOSIER') ? 0.8 : 1;
  const l = offer.areaM2 * CHEM_LITERS_PER_M2 * (SERVICES[offer.serviceType].oneTime ? CHEM_SPECIAL_MULT : 1) * POLLUTION_MULT[offer.pollution] * (100 / (brand?.dilutionRatio ?? 100)) * dosing * optionChemFactor(offer.options) * chemUseFactor(s as Pick<GameData, 'suppliers'>, brandId);
  return Math.max(0.03, Math.round(l * 100) / 100);
}

export const firmSubCut = (s: Pick<GameData, 'ownedFirms' | 'market'> & Partial<Pick<GameData, 'partnerDeals'>>, firmId: string): number => {
  const f = liveCompetitor(s, firmId);
  if (!f) return 0;
  return s.ownedFirms.includes(firmId) ? 10 : s.partnerDeals?.[firmId]?.cut ?? f.subcontractorCutPercent; // v1.64: verhandelter Abzug
};

/** Deterministischer Teil der Einsatzqualität (ohne Zufall) – Grundlage für Simulation und Visualizer-Prognose. */
export function baseQuality(s: Pick<GameData, 'hq' | 'teamClimate' | 'gear' | 'employees'> & Partial<Pick<GameData, 'crew' | 'contracts' | 'day' | 'shift' | 'style' | 'machines' | 'chemicals' | 'suppliers'>> & { gearLack?: ReadonlySet<string> }, o: JobOffer, emp: Employee, brand: ChemicalBrand | undefined, qMod: number): number {
  let q = emp.stats.sorgfalt * 0.45 + emp.stats.chemieKompetenz * 0.2 + emp.stats.tempo * 0.1 + 25 + qMod - emp.exhaustion * 0.15;
  if (s.hq?.installedUpgrades.includes('GEWERBE_WAESCHEREI')) q += 4;
  q += (s.teamClimate - 50) * 0.08;
  q += gearProfile(s).qBonus; // v1.15: Mikrofaser-Dichte/PSA
  q += skillFx(s, emp, o).q; // v1.20: Erfahrung/Spezialisierung/Mentor
  q += dynQ(s, emp); // v1.26: Reibung/Synergie, Frust, Führungsstil
  q -= reqPenalty(s, o.serviceType); // v1.41: fehlende Pflichtausstattung (Spezialgerät/-chemie/-PSA)
  q -= tplPenalty(s, o); // v1.55: Pflichtausstattung der Auftragsvorlage (Chemie-Tag/Technik/Inventar)
  if (o.requiresEco && !brand?.ecoCertified) q -= 22;
  if (o.requiresRki && !brand?.disinfectionRki) q -= 30;
  if (o.isUrgentNotdienst && !emp.certificates.includes('PSA_BIO')) q -= 10;
  if ((o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR') && hasCert(emp, 'HOEHENARBEIT')) q += 4;
  return q;
}

/** Tatsächliche Einsatzdauer (h) ohne Chemie-Engpass: Tempo, Erschöpfung, Eigenschaften, Marke, Gerät. Gemeinsam für Simulation und Visualizer. */
export function visitHours(s: Pick<GameData, 'hq' | 'crew' | 'contracts' | 'day' | 'shift' | 'employees' | 'gear'> & Partial<Pick<GameData, 'crews'>> & Partial<Pick<GameData, 'weather'>> & { gearLack?: ReadonlySet<string> }, o: JobOffer, emp: Employee, machine: MachineItem | undefined, brand: ChemicalBrand | undefined): number {
  let hours = Math.round(estimateHours(o, emp, machine) * traitMod(emp, o.requiredShift).t * (1 + emp.exhaustion / 250) * (brand ? 1 / brand.speedFactor : 1) * 10) / 10;
  if (emp.traits.includes('TECHNIK_MUFFEL') && machine) hours = Math.round(hours * 1.1 * 10) / 10;
  if (s.hq?.installedUpgrades.includes('SCHWERLASTREGALE')) hours = Math.round(hours * 0.96 * 10) / 10;
  if (machine && hasCert(emp, 'MASCHINEN')) hours = Math.round(hours * 0.95 * 10) / 10;
  hours = Math.round(hours * hoursFactor(s, o.serviceType) * 10) / 10; // v1.15: Inventar (Mopp/Eimer/Wagen/Abzieher)
  hours = Math.round(hours * crewTempo(s, emp.id) * 10) / 10; // v1.7: eingespielte Paare schneller, Konflikt-Paare langsamer
  hours = Math.round(hours * skillFx(s, emp, o).hours * 10) / 10; // v1.20: Erfahrung/Spezialisierung
  hours = Math.round(hours * seasonFx(s, o.serviceType).hours * 10) / 10; // v1.26: Saison/Wetter
  hours = Math.round(hours * tplHours(s as Partial<GameData>, o) * tierFx(s as { bazaar?: GameData['bazaar'] }, brand?.id ?? '').hours * 10) / 10; // v1.55: Profil-Technik · Preisstufe der Chemie (TIER_INFO)
  if (emp.form === 'AZUBI' || emp.form === 'UMSCHUELER' || emp.form === 'PRAKTIKANT') hours = Math.round(hours / azubiSpeed(emp, s.day) * 10) / 10; // v1.56: Azubi-Tempo
  if (o.protocol && o.protocol !== 'STANDARD') hours = protocolHours(hours, o, new Set(roomTemplates(o).map((x) => x.color)).size); // v1.9: Reinigungsprotokoll
  return hours;
}
/** Normaldauer: normal müder Mitarbeiter (Erschöpfung 40), intaktes Gerät, volle Chemie – Grundlage des Zeitbudgets (nur vorübergehende Störungen führen zu Zeitmangel). */
export function normalVisitHours(s: Pick<GameData, 'hq' | 'machines' | 'crew' | 'contracts' | 'day' | 'shift' | 'employees' | 'gear'>, c: ActiveContract, emp: Employee): number {
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
  return visitHours(s, c.offer, { ...emp, exhaustion: TIME.baselineExhaustion }, m ? { ...m, brokenDown: false } : undefined, CHEMICAL_BY_ID[c.selectedBrand]);
}
export const visitBudgetHours = (s: GameData, c: ActiveContract, emp: Employee): number => timeBudgetHours(normalVisitHours(s, c, emp));

export function traitMod(emp: Employee, shift: ShiftType) {
  let q = 0;
  let t = 1;
  const has = (x: Employee['traits'][number]) => emp.traits.includes(x);
  if (has('PERFEKTIONIST')) { q += 8; t *= 1.1; }
  if (has('SCHLAMPIG')) q -= 12;
  if (has('ANPACKER')) t *= 0.9;
  if (has('FRUEHAUFSTEHER') && shift === 'FRUEH') q += 6;
  if (has('MORGENMUFFEL') && shift === 'FRUEH') q -= 8;
  if (has('NACHTEULE') && shift === 'SPAET') q += 6;
  return { q, t };
}

function upsertCustomer(s: GameData, c: ActiveContract, quality: number) {
  const o = c.offer;
  const rec = s.customers[o.clientName] ?? { name: o.clientName, segment: o.segment, status: 'NEUKUNDE' as CustomerStatus, jobsDone: 0, avgQuality: quality, lastJobDay: s.day };
  rec.jobsDone += 1;
  rec.avgQuality = Math.round((rec.avgQuality * 0.7 + quality * 0.3) * 10) / 10;
  rec.lastJobDay = s.day;
  const old = rec.status;
  if (rec.jobsDone >= 12 && rec.avgQuality >= 80) rec.status = 'VIP_PARTNER';
  else if (rec.jobsDone >= 3 && rec.avgQuality >= 60) rec.status = 'STAMMKUNDE';
  if (STATUS_ORDER.indexOf(rec.status) < STATUS_ORDER.indexOf(old)) rec.status = old;
  if (rec.status !== old) addLog(s, 'SUCCESS', `${o.clientName} ist jetzt ${rec.status === 'VIP_PARTNER' ? 'VIP-Partner' : 'Stammkunde'}!`);
  s.customers[o.clientName] = rec;
  s.contracts.forEach((x) => { if (x.offer.clientName === o.clientName) x.customerStatus = rec.status; });
  return rec;
}

interface VisitCtx {
  busyMachines: Set<string>;
  legs: Map<string, number>; // Fahrminuten je Vertrag (Tour)
  stop: Map<string, number>; // Stopp-Nummer in der Tour (für Fahrzeugwahl)
  extraMin: Map<string, number>; // Panne-Verzögerung
  veh: Map<string, FleetVehicle | null>;
  parallel: ActiveContract[]; // v1.30: gleichzeitige Einsätze der Schicht (Inventar-Verteilung)
  busyEmp?: Set<string>; workers?: string[]; // v1.34: Personen, die in dieser Schicht schon arbeiten (Crew-Einsätze reservieren Mitglieder)
}

/** v1.62.4: erstes Angebot je Kunde + Leistung + Fläche + Rhythmus bleibt; Upsell/Eröffnung/Übergabe-Angebote zählen als eigene Art. */
export function dedupeOffers<T extends { clientName: string; serviceType: string; areaM2: number; frequencyPerWeek?: number; upsell?: string; opening?: boolean; id: string }>(offers: T[]): T[] {
  const seen = new Set<string>();
  return offers.filter((o) => { const k = `${o.clientName}|${o.serviceType}|${o.areaM2}|${o.frequencyPerWeek ?? 0}|${o.upsell ?? ''}|${o.opening ? 1 : 0}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
function bookInvoice(s: GameData, c: ActiveContract, amountGross: number, quality: number, r: Rng, calc?: { promised: number; hoursPromised?: number; hoursBilled?: number }) {
  const pa = c.plan?.passAmt; // v1.46: weiterberechnete Nebenkosten (zum Angebotszeitpunkt festgelegt, ohne Beanstandungsabzug)
  const extras: NonNullable<PendingInvoice['extras']> = pa ? ([['travel', 'Anfahrt / Fahrtlohn', pa.travel], ['fuel', 'Fahrtkosten / Kraftstoff', pa.fuel], ['chem', 'Chemie & Material', pa.chem], ['call', 'Einsatz-/Anfahrtspauschale', pa.call ?? 0]] as const).filter((x) => x[2] > 0).map((x) => ({ key: x[0], label: x[1], amount: x[2] })) : [];
  const extraSum = Math.round(extras.reduce((a, x) => a + x.amount, 0) * 100) / 100;
  const o = c.offer;
  const deduction = quality < 45 ? (quality < 30 ? 0.5 : 0.25) : 0;
  const amount = Math.round((Math.round(amountGross * (1 - deduction) * challengeMods(s).pay * 100) / 100 + extraSum) * 100) / 100; // v1.26: Prüfwelle/Kadermangel/Materialwoche zahlen mehr
  questRevenue(s, c, amount); // v1.58
  if (o.mktSrc) mktRevenue(s, o.mktSrc, amount); // v1.57: Marketing-ROI
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.round(amount * 0.19 * 100) / 100 : 0;
  const dueIn = invoiceTermDays(o.segment, c.pricingPackage, officeBonus(s, 'BUCHHALTUNG'));
  const cat = c.pricingPackage === 'NOTDIENST_EXPRESS' ? 'NOTDIENST' as const : dueIn <= 3 ? 'SOFORT' as const : 'RECHNUNG' as const;
  const inv: PendingInvoice = { id: uid('inv', r), clientName: o.clientName, amountNet: amount, vatAmount: vat, dueDay: s.day + dueIn, segment: o.segment, cat, ...(extras.length ? { extras } : {}),
    ...(calc ? { calc: { promised: Math.round(calc.promised * 100) / 100, billed: Math.round(amountGross * 100) / 100, deductionPct: Math.round(deduction * 100), extras: extraSum, ...(calc.hoursPromised !== undefined ? { hoursPromised: calc.hoursPromised, hoursBilled: calc.hoursBilled } : {}) } } : {}) };
  applyS35a(s, c, inv); // v1.35: § 35a EStG – Arbeits-/Materialkosten getrennt ausweisen
  s.invoices.push(inv);
  return { amount, deduction };
}

/** v1.28: dämpft zufällige Beschwerden in den ersten Wochen (nur Zufall, nie Qualität/Prognose). */
export const earlyShield = (day: number): number => day >= ECON.earlyShieldDays || (globalThis as { __noShield?: boolean }).__noShield ? 1 : 0.55 + 0.45 * Math.max(0, day - 1) / (ECON.earlyShieldDays - 1);
function afterVisit(s: GameData, c: ActiveContract, quality: number, r: Rng, timeout?: { skippedShare: number; complaintRisk: number; rooms: string[] }, emp?: Employee) {
  const o = c.offer;
  const pkg = PRICING_PACKAGES[c.pricingPackage];
  const service = hasCert(emp, 'KUNDEN'); // v1.7: Kundenservice-Kurs
  c.satisfaction = Math.round(clamp(c.satisfaction * 0.7 + quality * 0.3 + (service ? 1.5 : 0), 0, 100));
  annualVisit(s, quality); questVisit(s, c, quality); // v1.58
  { const lv = specVisit(s, c, quality); if (lv) addLog(s, 'INFO', lv); } // v1.55: Profil-Fortschritt + Vertrauen in der Nische
  c.clientLoyalty = clamp(c.clientLoyalty + (quality >= 70 ? 2 + pkg.loyaltyBonus : quality < 45 ? -10 : 0), 0, 100);
  c.cleanVisitsStreak = quality >= 60 ? c.cleanVisitsStreak + 1 : 0;
  const repDelta = quality >= 85 ? 0.4 : quality >= 70 ? 0.15 : quality < 45 ? -0.8 : 0;
  s.reputation = clamp(s.reputation + (repDelta > 0 ? repDelta * Math.max(0, 1 - s.reputation / ECON.repGainDamping) * 1.6 : repDelta), 0, 100);
  const rec = upsertCustomer(s, c, quality);
  if (timeout) { c.satisfaction = Math.round(clamp(c.satisfaction - timeout.skippedShare * 12, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty - Math.round(timeout.skippedShare * 12), 0, 100); }
  const sf = siteFx(s, c, emp, s.shift); // v1.26: Objekt-Eigenheiten (deterministisch)
  if (sf.sat > 0) c.satisfaction = Math.round(clamp(c.satisfaction - sf.sat, 0, 100));
  const cm = challengeMods(s).complaint * earlyShield(s.day); // v1.26: Prüfwelle · v1.28: Anlaufschutz
  const timeoutComplaint = !!timeout && chance(r, Math.min(0.95, timeout.complaintRisk * cm));
  let mainComplaint = false;
  if ((quality < 50 && chance(r, Math.min(0.95, (quality < 30 ? 0.6 : 0.3) * (service ? 0.6 : 1) * complaintFactor(s, emp) * cm * Math.min(1.6, sf.complaint) * tierFx(s, c.selectedBrand).complaint))) || timeoutComplaint) { mainComplaint = true; createComplaint(s, c, quality, r, (t, x) => addLog(s, t, x), timeoutComplaint && timeout ? `Zeitmangel: nicht gereinigt wurden ${timeout.rooms.join(', ')}` : undefined); }
  if (!mainComplaint && sf.sat > 0 && quality < 75 && siteRoll(c, s.day, s.shift) < 0.12 * sf.complaint * cm) createComplaint(s, c, quality, r, (t, x) => addLog(s, t, x), sf.notes[0]?.replace(/^\S+\s/, ''));
  if (rec.status !== 'NEUKUNDE' && s.zusatz.length < 6 && chance(r, rec.status === 'VIP_PARTNER' ? 0.25 : 0.1)) {
    const st = pick(r, ['TEPPICH_POLSTER', 'GLAS', 'SONDER_BODEN'] as const);
    const area = randInt(r, 4, 20) * 5;
    const hrs = Math.round((area / SERVICES[st].m2PerHour) * 10) / 10;
    s.zusatz.push({ id: uid('zus', r), contractId: c.id, clientName: o.clientName, customerStatus: rec.status, title: `${SERVICES[st].label} (Zusatz)`, serviceType: st, areaM2: area, payoutNet: Math.round(hrs * SERVICES[st].baseRate * (rec.status === 'VIP_PARTNER' ? 1.15 : 1.05)), hoursNeeded: hrs, createdDay: s.day });
    addLog(s, 'SUCCESS', `${o.clientName} fragt einen Zusatzauftrag an.`);
  }
}

/** Einsatz durch einen Subunternehmer (Konkurrent als Partner): kein Lohn, keine Chemie, Qualität = Ruf des Partners. */
function runPartnerVisit(s: GameData, c: ActiveContract, r: Rng) {
  const o = c.offer;
  const partner = liveCompetitor(s, c.partnerId ?? '');
  if (!partner) { c.satisfaction -= 10; addLog(s, 'WARNING', `${o.title}: Partner nicht verfügbar.`); return; }
  const quality = Math.round(clamp(partner.reputation * 0.8 + 10 + (r() - 0.5) * 20, 5, 100));
  const hours = estimateHours(o, undefined);
  const gross = (PRICING_PACKAGES[c.pricingPackage].fixedPrice ? c.estimatedHoursPerVisit : hours) * c.agreedHourlyRateNet * (1 - c.partnerCutPercent / 100);
  const { amount, deduction } = bookInvoice(s, c, gross, quality, r);
  addLog(s, quality < 45 ? 'WARNING' : 'INFO', `${o.title} (Partner ${partner.name}): Qualität ${quality}%, Rechnung ${amount.toFixed(0)} € netto${deduction ? ` (−${deduction * 100}% Beanstandung)` : ''}.`);
  afterVisit(s, c, quality, r);
}

export interface RevealCtx { shift: ShiftType; exhaustion: number; quality: number; damaged: boolean; cross: boolean; machine: boolean; ph: string; fragrance?: string; disinfectant: boolean; extra?: Partial<Record<Employee['traits'][number], string>> }
/** Verborgene Eigenschaften zeigen sich in passenden Situationen (Stress, Überlastung, Fehler, Chemie, Technik) – nicht per Zeitablauf. */
export function revealTraits(s: Pick<GameData, 'teamClimate' | 'employees' | 'log' | 'day'>, emp: Employee, r: Rng, c: RevealCtx) {
  const hidden = emp.traits.filter((t) => !emp.revealedTraits.includes(t));
  if (!hidden.length) return;
  const why = (t: Employee['traits'][number]): string | null => {
    if (c.extra?.[t]) return c.extra[t]!;
    switch (t) {
      case 'MORGENMUFFEL': return c.shift === 'FRUEH' ? 'schlecht gelaunt in der Frühschicht' : null;
      case 'SCHLAMPIG': return c.cross ? 'Tuchwechsel vergessen' : c.quality < 55 ? 'unsaubere Arbeit' : null;
      case 'CHEMIESKEPTIKER': return c.ph !== 'NEUTRAL' ? `zögert beim ${c.ph === 'SAUER' ? 'sauren' : 'alkalischen'} Mittel` : null;
      case 'RUECKENPROBLEME': return c.exhaustion >= 55 ? 'klagt bei Überlastung über den Rücken' : null;
      case 'EINZELGAENGER': return s.teamClimate < 55 || s.employees.length >= 4 ? 'meidet das Team' : null;
      case 'GERUCHSEMPFINDLICH': return c.fragrance === 'STARK_CHEMISCH' || c.disinfectant ? 'leidet unter dem Geruch der Chemie' : null;
      case 'TECHNIK_MUFFEL': return c.machine ? 'kommt mit dem Gerät nicht klar' : null;
      case 'QUATSCHTASSE': return emp.shiftsWorked >= 4 ? 'redet zu viel beim Kunden' : null;
      case 'NOERGELER': return emp.morale < 55 || emp.warningsCount > 0 ? 'nörgelt bei schlechter Stimmung' : null;
      case 'SCHLUESSEL_SCHUSSEL': return null; // zeigt sich beim Packen (vergessener Schlüssel)
      default: return null;
    }
  };
  for (const t of hidden) {
    const reason = why(t);
    if (reason && chance(r, 0.6)) { emp.revealedTraits.push(t); s.log.unshift({ day: s.day, type: 'WARNING', text: `🔎 ${emp.name}: Eigenschaft „${TRAIT_LABEL[t]}“ aufgefallen (${reason}).` }); return; }
  }
}

/** Was für diesen Einsatz im Gepäck sein muss (Chemie, Tücher je Raumfarbe, Schlüssel, PSA, Gerät). */
export function buildNeeds(s: GameData, c: ActiveContract, emp: Employee, machineId: string | null): VisitNeeds {
  const o = c.offer; const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const colors = [...new Set(evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, emp, order: effOrder(c) }).map((x) => x.color))];
  return { contractId: c.id, chemRef: chemRef(c.selectedBrand, c.selectedPh), chemLiters: chemLitersNeeded(s, o, c.selectedBrand), colors, key: needsKey(c), psa: needsPsa(c), machineId, clothQty: PROTOCOLS[protocolOf(o)].clothQty, gear: needsGear(s, o.serviceType) };
}

/**
 * v1.29: Gemeinsame Vorbereitung eines Einsatzes für `runVisit` und `buildShiftPreview` (Prognose = Ergebnis):
 * Gerät (busy/defekt), Chemie (inkl. Fach-Ersparnis & Saison), Gepäck/Rucksack, Fehlteile, Tücher-Plan, Zeit-/Schadenszuschläge.
 * Rein – schreibt nichts; der Zufall (vergessener Schlüssel) kommt über `forgetKey`, die Prognose nimmt ihn nicht an.
 */
export function visitInputs(s: GameData, c: ActiveContract, emp: Employee, env: { busy: ReadonlySet<string>; veh: FleetVehicle | null; forgetKey?: () => boolean }) {
  const o = c.offer; const brand = CHEMICAL_BY_ID[c.selectedBrand];
  let machineSel = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined; let machineNote = '';
  if (machineSel) {
    if (env.busy.has(machineSel.id)) { machineNote = `${machineSel.name} ist anderweitig im Einsatz`; machineSel = undefined; }
    else if (machineSel.brokenDown) { machineNote = `${machineSel.name} ist defekt`; machineSel = undefined; }
  } else if (c.assignedMachineId) machineNote = 'zugewiesenes Gerät nicht mehr vorhanden';
  const fx = skillFx(s, emp, o);
  const need0 = chemLitersNeeded(s, o, c.selectedBrand) * fx.chem * seasonFx(s, o.serviceType).chem;
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh);
  const have = stock?.litersRemaining ?? 0;
  const needs = buildNeeds(s, c, emp, machineSel?.id ?? null);
  const manual = s.packMode === 'MANUAL'; const veh = env.veh;
  let body: Loadout; let car: Loadout;
  if (manual) { body = s.loadouts[holderKey('emp', emp.id)] ?? []; car = manualCar(s, veh); }
  else { const pk = autoPack([needs], backpackCap(emp), veh ? vehicleCap(veh) : null, s.machines, [], vehBaseCar(s, veh?.id)); body = pk.body; car = pk.car; }
  let keyForgot = false;
  if (needs.key && emp.traits.includes('SCHLUESSEL_SCHUSSEL') && env.forgetKey?.()) { keyForgot = true; body = body.filter((x) => !(x.kind === 'KEY' && x.ref === c.id)); }
  const gear0 = checkGear(needs, body, car); const gear = { ...gear0, clothsMissing: [...gear0.clothsMissing] };
  const extra = keyForgot ? { SCHLUESSEL_SCHUSSEL: 'Schlüssel zu Hause vergessen' } : undefined;
  let gearHours = 0; let gearDamage = 0; let clothN = 0;
  if (gear.clothsMissing.length && c.clothPlan) { clothN = gear.clothsMissing.length; if (c.clothPlan !== 'NACHKAUFEN') gearHours += CLOTH_WASH_H * clothN; gear.clothsMissing = []; }
  if (gear.keyMissing) gearHours += 0.75;
  if (gear.toolMissing) { gearHours += 0.3; gearDamage += 0.05; }
  const machine = gear.machineMissing ? undefined : machineSel;
  const gearShare = needs.gear?.length ? gear.gearMissing.length / needs.gear.length : 0;
  const compat = compatFx(s, c, machine ?? undefined); gearHours += compat.hoursAdd; gearDamage += compat.damage; // v1.59: Produktwahl (neutral ohne Wahl)
  const sup = supFx(manual && smallManual(s) ? carryView(s, body, car) : s, c, machine ?? undefined, compat.q); gearHours += sup.hoursAdd; gearDamage += sup.damage; const need = need0 * sup.chem; // v1.60: Kleinteile (neutral ohne Kauf)
  return { compat, sup, manual, body, car, machineSel, machine, machineNote, fx, need, stock, have, needs, gear0, gear, extra, clothN, gearHours, gearDamage, gearShare, keyForgot, brand };
}

function runVisit(s: GameData, c: ActiveContract, emp: Employee, r: Rng, ctx: VisitCtx) {
  const o = c.offer;

  // ---- v1.29: gemeinsame Vorbereitung (Gerät, Chemie, Gepäck) – dieselbe Quelle wie der Visualizer ----
  const veh = ctx.veh.has(c.id) ? ctx.veh.get(c.id) ?? null : s.fleet.length ? s.fleet[(ctx.stop.get(c.id) ?? 0) % s.fleet.length] : null;
  const inp = visitInputs(s, c, emp, { busy: ctx.busyMachines, veh, forgetKey: () => chance(r, 0.14) });
  const { fx, need, stock, have, needs, gear, extra, manual, body, car } = inp; let machine = inp.machine;
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const pkg = PRICING_PACKAGES[c.pricingPackage];
  const { q: qMod } = traitMod(emp, o.requiredShift);
  if (inp.machineSel) ctx.busyMachines.add(inp.machineSel.id);
  if (inp.machineNote) addLog(s, 'WARNING', `${o.title}: ${inp.machineNote} – Einsatz von Hand.`);
  const travelH0 = ((ctx.legs.get(c.id) ?? travelMinutes(s, o.districtId)) + (ctx.extraMin.get(c.id) ?? 0)) / 60;
  const refuse = (why: string, share: number) => {
    // Einsatz scheitert: nur Fahrzeit wird bezahlt, Kunde verärgert
    c.satisfaction = Math.round(clamp(c.satisfaction - 12, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty - 8, 0, 100);
    s.reputation = clamp(s.reputation - 0.3, 0, 100);
    const paid = travelH0 + share;
    const w = emp.employmentType === 'INHABER' ? 0 : paid * emp.hourlyGross;
    if (emp.employmentType !== 'INHABER') s.monthTravelWages = (s.monthTravelWages ?? 0) + travelH0 * emp.hourlyGross;
    emp.monthlyHoursWorked += paid; emp.monthlyEarningsGross += w; emp.shiftsWorked += 1;
    revealTraits(s, emp, r, { shift: o.requiredShift, exhaustion: emp.exhaustion, quality: 60, damaged: false, cross: false, machine: false, ph: c.selectedPh, disinfectant: false, extra });
    addLog(s, 'DANGER', `🎒 ${o.title}: ${why} – Einsatz gescheitert (${emp.name}).`);
  };
  if (inp.gear0.keyMissing && chance(r, 0.55)) { refuse('Schlüssel fehlt, niemand öffnet', 0.5); return; }
  if (inp.gear0.psaMissing) { refuse('Ohne PSA/Schutzausrüstung darf nicht gearbeitet werden', 0.3); return; }
  // v1.9: Entscheidung bei fehlenden Tüchern (Reservetücher kaufen oder auswaschen)
  if (inp.clothN) {
    const n = inp.clothN;
    if (c.clothPlan === 'NACHKAUFEN') { const cost = n * CLOTH_REBUY; s.cash -= cost; supplyNote(s, cost); book(s, 'CHEMICALS', -cost, `Reservetücher (${o.clientName})`); addLog(s, 'INFO', `🧺 ${o.title}: ${n} Reservetuch/-tücher gekauft (−${cost} €).`); }
    else addLog(s, 'INFO', `🧺 ${o.title}: Tücher zwischendurch ausgewaschen (+${Math.round(CLOTH_WASH_H * n * 60)} min).`);
  }
  c.clothPlan = undefined;
  if (c.plan && c.plan.extra !== 'NONE') { const rent = c.plan.extra === 'HEBEBUEHNE' && (s.bazaar?.liftUntil ?? 0) >= s.day ? 0 : EXTRAS[c.plan.extra].rent; s.cash -= rent; supplyNote(s, rent); book(s, 'LEASING', -rent, `Miete ${EXTRAS[c.plan.extra].label} (${o.clientName})`); }
  if (protocolOf(o) === 'STRIKT') { const cost = PROTOCOLS.STRIKT.extraCost; s.cash -= cost; supplyNote(s, cost); book(s, 'CHEMICALS', -cost, `Tuchwäsche Strikt-Protokoll (${o.clientName})`); }
  if (gear.keyMissing) addLog(s, 'WARNING', `🎒 ${o.title}: Schlüssel vergessen – 45 min verloren, bis er gebracht wird.`);
  if (gear.toolMissing) addLog(s, 'WARNING', `🎒 ${o.title}: Kleinwerkzeug fehlt – Improvisation kostet Zeit und erhöht das Schadensrisiko.`);
  if (gear.machineMissing && inp.machineSel) { addLog(s, 'WARNING', `🎒 ${o.title}: ${inp.machineSel.name} nicht eingeladen – Einsatz von Hand.`); ctx.busyMachines.delete(inp.machineSel.id); }
  const { gearHours, gearDamage, gearShare } = inp;
  const lack = gearLackFor(s, c, ctx.parallel, needsPsa); const lackBusy = lack.size; const wornNow = wornCats(s, veh?.id); for (const k of wornNow) (lack as Set<string>).add(k); const sv = withGearLack(s, lack); // v1.30: Inventar nur für so viele gleichzeitige Einsätze wie Stücke vorhanden; v1.34: verschlissenes Fahrzeug-Inventar zählt nicht
  if (lackBusy) addLog(s, 'INFO', `🧰 ${o.title}: ${[...lack].filter((k) => !wornNow.includes(k as never)).map((k) => GEAR_CAT_LABEL[k] ?? k).join(', ')} bereits anderweitig im Einsatz – ohne deren Bonus.`);
  if (wornNow.length) addLog(s, 'WARNING', `🔧 ${o.title}: ${wornNow.map((k) => GEAR_CAT_LABEL[k] ?? k).join(', ')} auf ${veh?.modelName ?? 'dem Fahrzeug'} verschlissen – kein Bonus, bis gewartet/ersetzt (Lager → Fuhrpark).`);
  if (gear.gearMissing.length) addLog(s, 'WARNING', `🎒 ${o.title}: Inventar nicht eingeladen (${gear.gearMissing.join(', ')}) – Zeit- und Ermüdungsvorteile entfallen.`);
  let hours = Math.round((visitHours(sv, o, emp, machine, brand) * (1 + (1 - hoursFactor(sv, o.serviceType)) * gearShare) + gearHours + liveHours(c) + microHours(c, visitHours(sv, o, emp, machine, brand))) * 10) / 10;
  const travelH = travelH0;
  // v1.34: Crew-Einsatz – alle verfügbaren Mitglieder arbeiten mit (Dauer sinkt, jede Person wird bezahlt)
  const setupH = setupHoursOf(o, machine);
  const cp = crewPlan(s, c, emp, ctx.busyEmp ?? new Set<string>(), (e) => visitHours(s, o, e, undefined, brand), travelH0, setupH);
  const team = cp && cp.members.length > 1 ? cp : null;
  if (team) { hours = Math.round(hours * team.factor * 10) / 10; for (const m of team.members) { ctx.busyEmp?.add(m.id); if (m.id !== emp.id) ctx.workers?.push(m.id); } }

  const baseQ = baseQuality(sv, o, emp, brand, qMod) + inp.compat.q + inp.sup.q + (r() - 0.5) * 16;
  let chemPenalty = 0;
  let visitPenalty = 0;

  // ---- Chemie: Lager UND Gepäck müssen reichen ----
  const avail = Math.min(have, need * gear.chemShare);
  challengeNote(s, 'CHEM', avail); // v1.26: Materialwoche zählt den Verbrauch
  if (avail >= need) {
    stock!.litersRemaining = Math.round((have - need) * 100) / 100;
    if (stock!.litersRemaining < need * 3) addLog(s, 'WARNING', `Lager knapp: ${brand?.name} (${c.selectedPh}) nur noch ${stock!.litersRemaining.toFixed(2)} L.`);
  } else {
    // Teilmenge / Leerstand: Qualität und Tempo leiden
    const share = need > 0 ? avail / need : 0;
    if (stock) stock.litersRemaining = Math.round((have - avail) * 100) / 100;
    chemPenalty = 30 * (1 - share);
    hours = Math.round(hours * (1 + 0.3 * (1 - share)) * 10) / 10;
    addLog(s, 'DANGER', have < need ? `${o.title}: Chemie leer (${brand?.name}, ${c.selectedPh})! Nachbestellen im Lager-Tab.` : `🎒 ${o.title}: Chemie nicht (ausreichend) eingeladen – nur ${Math.round(share * 100)} % dabei.`);
  }

  // ---- Räume: pH-Verträglichkeit & Oberflächenrisiko je Raum (gemeinsames Modell mit dem Visualizer) ----
  const roomEvals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp, crossMult: gearProfile(sv).crossMult * fx.cross, order: effOrder(c) });
  for (const re of roomEvals) {
    if (gear.clothsMissing.includes(re.color)) { re.crossChance = Math.max(re.crossChance, 0.35); re.qAdj -= 5; }
    if (gearDamage > 0 && re.damageChance >= 0) re.damageChance += gearDamage;
  }
  applyMicro(roomEvals, c); // v1.28: Mikro-Eingriffe (gleiche Quelle wie der Visualizer)
  if (gear.clothsMissing.length) addLog(s, 'WARNING', `🎒 ${o.title}: Tücher fehlen (${gear.clothsMissing.join(', ')}) – Kreuzkontaminationsgefahr.`);

  consumeSup(s, inp.sup.use); // v1.60: Kleinteile-Verbrauch (nur Artikel im Regal)
  if (manual && smallManual(s)) consumeCarriedSup(s, holderKey('emp', emp.id), veh ? [holderKey('veh', veh.id), roofKey(veh.id)] : [], inp.sup.use); // v1.61: auch aus dem Verladenen
  // ---- Geräte-Verschleiß & Risiken ----
  if (machine) {
    const careful = (emp.traits.includes('MASCHINEN_FLUESSTERER') ? 0.5 : emp.traits.includes('TECHNIK_MUFFEL') ? 1.5 : 1) * (hasCert(emp, 'MASCHINEN') ? 0.7 : 1) * inp.compat.wear;
    if (inp.compat.foamUse && (s.chemx?.entsch ?? 0) > 0) s.chemx!.entsch = Math.max(0, Math.round((s.chemx!.entsch! - 0.1) * 100) / 100);
    machine.condition = clamp(Math.round((machine.condition - (1.5 + r() * 1.5) * careful * kitWear(s, machine.id, veh?.id)) * 10) / 10, 0, 100);
    const breakChance = machine.condition < 40 ? (40 - machine.condition) / 150 : 0;
    if (chance(r, breakChance) && maintWarned(s, machine.id)) { /* v1.53: nur nach Vorwarnung (keine stillen Ausfälle) */ machine.brokenDown = true; visitPenalty += 5; addLog(s, 'DANGER', `${machine.name} ist ausgefallen (Zustand ${machine.condition}%)! Reparatur im Lager-Tab.`); }
    else if (machine.condition < 25) addLog(s, 'WARNING', `${machine.name}: Zustand nur noch ${machine.condition}% – bald Ausfall.`);
  }
  // ---- Zeitbudget: Pflichträume zuerst, Rest bei Zeitmangel SKIPPED_TIME_OUT ----
  const budgetHours = team ? Math.round(visitBudgetHours(s, c, emp) * team.factor * 10) / 10 : visitBudgetHours(s, c, emp);
  const plan = planRoomTimes(roomEvals, hours, budgetHours, !!effOrder(c)?.length);
  const roomResults: RoomResult[] = roomEvals.map((re, i) => {
    if (plan.skipped[i]) return { name: re.name, color: re.color, surface: re.surface, quality: TIME.skippedQuality, damaged: false, crossContaminated: false, skipped: true };
    let q = baseQ + re.qAdj - chemPenalty - visitPenalty;
    const damaged = re.damageChance > 0 && chance(r, re.damageChance);
    const crossContaminated = re.crossChance > 0 && chance(r, re.crossChance);
    if (damaged) { q -= DAMAGE_PENALTY; addLog(s, 'DANGER', `Oberflächenschaden bei ${o.clientName} (${re.name}): ${re.surface} (pH ${c.selectedPh}${machine ? `, ${machine.name}` : ''})!`); }
    if (crossContaminated) { q -= CROSS_PENALTY; addLog(s, 'DANGER', `Kreuzkontamination bei ${o.clientName} (${re.name}): rotes Tuch in der Küche – Tuchwechsel vergessen!`); }
    return { name: re.name, color: re.color, surface: re.surface, quality: Math.round(clamp(q, 5, 100)), damaged, crossContaminated };
  });
  const quality = overallQuality(roomEvals.map((re, i) => ({ share: re.share, quality: roomResults[i].quality })));
  // v1.9: Ökonomisches Protokoll in empfindlichen Sektoren → Hygiene-Vorfälle (Beschwerde, Prüfrisiko)
  let hygieneIncident = false;
  if (protocolOf(o) === 'SCHNELL') {
    const sens = sensitivity(o); const crossed = roomResults.some((x) => x.crossContaminated);
    const traitMul = emp.traits.includes('SCHLAMPIG') ? 1.6 : emp.traits.includes('PERFEKTIONIST') ? 0.4 : 1;
    const incChance = Math.min(0.9, (QUICK_INCIDENT * sens * traitMul * (hasCert(emp, 'RKI') ? 0.6 : 1)) + (crossed ? 0.25 * sens : 0));
    if (sens >= 0.5 && chance(r, incChance)) { hygieneIncident = true; c.hygieneMiss = (c.hygieneMiss ?? 0) + 1; addLog(s, 'WARNING', `🧼 ${o.title}: Ökonomisches Protokoll – Hygiene-Mangel bemerkt (Zonenwechsel ohne Tuchwechsel).`); }
  }
  const skippedNames = roomResults.filter((x) => x.skipped).map((x) => x.name);
  const workedHours = Math.round((hours - plan.missedMinutes / 60) * 10) / 10;
  const sfx0 = siteFx(s, c, emp, s.shift); const sfS = skillFx(sv, emp, o);
  const avgQ = roomEvals.reduce((a, re, k) => a + (plan.skipped[k] ? 0 : re.share * (roomResults[k].quality)), 0) / Math.max(0.01, roomEvals.reduce((a, re, k) => a + (plan.skipped[k] ? 0 : re.share), 0));
  const checklist = buildChecklist({ missedMinutes: plan.missedMinutes, skippedShare: plan.skippedShare, hours, budgetHours, avgQ: isFinite(avgQ) ? avgQ : baseQ, skippedQ: TIME.skippedQuality,
    chemPenalty, ecoPenalty: o.requiresEco && !brand?.ecoCertified ? 22 : 0, rkiPenalty: o.requiresRki && !brand?.disinfectionRki ? 30 : 0, reqPenalty: reqPenalty(s, o.serviceType), chemShort: chemPenalty > 0,
    crossShare: roomEvals.reduce((a, re, k) => a + (roomResults[k].crossContaminated ? re.share : 0), 0), crossPenalty: CROSS_PENALTY, damagedShare: roomEvals.reduce((a, re, k) => a + (roomResults[k].damaged ? re.share : 0), 0), damagePenalty: DAMAGE_PENALTY,
    crossRooms: roomResults.filter((x) => x.crossContaminated).length, damagedRooms: roomResults.filter((x) => x.damaged).length, clothsMissing: gear.clothsMissing,
    skillQ: sfS.q, certQ: (o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR') && hasCert(emp, 'HOEHENARBEIT') ? 4 : 0, traitQ: qMod, mentorQ: 0,
    exhaustion: emp.exhaustion, fatiguePenalty: emp.exhaustion * 0.15 - 6 > 0 ? emp.exhaustion * 0.15 - 6 : 0,
    accessBad: sfx0.notes.filter((n) => n.startsWith('🚪')), accessOk: sfx0.ok.includes('ZUGANG'), breakdownMin: ctx.extraMin.get(c.id) ?? 0, noVehicle: !s.fleet.length,
    keyForgotten: gear.keyMissing, keyMissingNote: gear.keyMissing, toolMissing: gear.toolMissing });
  const evIdsBefore = new Set(s.events.map((e) => e.id));
  s.shiftResults.push({ contractId: c.id, clientName: o.clientName, title: o.title, employeeName: team ? `${emp.name} +${team.members.length - 1}` : emp.name, crew: team ? team.members.map((m) => ({ name: m.name, hours: Math.round((hours - plan.missedMinutes / 60) * 10) / 10, wage: m.employmentType === 'INHABER' ? 0 : Math.round((Math.round((hours - plan.missedMinutes / 60) * 10) / 10 + travelH + setupH) * m.hourlyGross * 100) / 100 })) : undefined, quality, rooms: roomResults, budgetHours, neededHours: hours, missedMinutes: plan.missedMinutes, complaintRisk: Math.round(plan.complaintRisk * 100), checklist });
  if (skippedNames.length) addLog(s, 'WARNING', `⏱ ${o.title}: Zeit reicht nicht (${hours.toFixed(1)} h nötig, ${budgetHours.toFixed(1)} h Budget) – nicht gereinigt: ${skippedNames.join(', ')}.`);

  const billedHours = pkg.fixedPrice ? c.estimatedHoursPerVisit : workedHours * (team ? team.members.length : 1); // v1.34: Crew rechnet Personenstunden ab
  const fixedNet = fixedNetOf(c); // v1.42.1: Pauschal / €/m² = vereinbarte Summe
  const { amount, deduction } = bookInvoice(s, c, fixedNet ?? billedHours * c.agreedHourlyRateNet, quality, r, { promised: fixedNet ?? (c.plan?.promisedHours ?? c.estimatedHoursPerVisit) * c.agreedHourlyRateNet, ...(fixedNet === undefined ? { hoursPromised: c.plan?.promisedHours ?? c.estimatedHoursPerVisit, hoursBilled: Math.round(billedHours * 100) / 100 } : {}) });

  const fatBase = (1 - (1 - gearProfile(sv).fatigueMult) * (1 - gearShare)) * kitFatigue(s, machine?.id ?? c.assignedMachineId ?? undefined, veh?.id) * microFatigue(c) * seasonFx(s, o.serviceType).fatigue;
  for (const m of team ? team.members : [emp]) { // v1.34: jede beteiligte Person – Stunden, Fahrtlohn, Lohn, Minijob, Erschöpfung
    const paidHours = workedHours + travelH + setupH;
    const wage = m.employmentType === 'INHABER' ? 0 : paidHours * m.hourlyGross;
    if (m.employmentType !== 'INHABER') s.monthTravelWages = (s.monthTravelWages ?? 0) + travelH * m.hourlyGross;
    m.monthlyHoursWorked += paidHours;
    m.monthlyEarningsGross += wage;
    if (o.tpl && wage > 0) { const vp = visitPay(s, o, m, workedHours, paidHours, s.day); m.monthlyEarningsGross += vp.euro; if (vp.phantom) notePhantom(s, m.id); } // v1.56: RTV-Zuschläge/Differenzlohn (nur Vorlagen-Aufträge)
    if (m.employmentType === 'MINIJOB' && m.monthlyEarningsGross + (m.monthlyBonus ?? 0) > MINIJOB_LIMIT && m.minijobWarnMonth !== Math.floor(s.day / 30)) { m.minijobWarnMonth = Math.floor(s.day / 30); addLog(s, 'WARNING', `⚠ ${m.name}: Minijob-Grenze (${MINIJOB_LIMIT} €) überschritten – Einsätze umplanen oder auf Teilzeit wechseln (Zoll-Prüfung!).`); }
    m.shiftsWorked += 1;
    m.exhaustion = clamp(m.exhaustion + workedHours * 4 * fatBase * (m.id === emp.id ? fx.fatigue : skillFx(s, m, o).fatigue) - (m.traits.includes('STAHL_MAGEN') ? 1 : 0), 0, 100);
  }
  wearGear(s, needs.colors, needsPsa(c), o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR', [...gear.gearMissing, ...lack], veh?.id, o.serviceType); // v1.15: Inventar-Verschleiß (v1.34: je Fahrzeug)
  revealTraits(s, emp, r, { shift: o.requiredShift, exhaustion: emp.exhaustion, quality, damaged: roomResults.some((x) => x.damaged), cross: roomResults.some((x) => x.crossContaminated), machine: !!machine, ph: c.selectedPh, fragrance: brand?.fragranceLevel, disinfectant: !!brand?.disinfectionRki, extra });
  if (manual) {
    // Verbrauch aus dem gepackten Gepäck (Rucksack zuerst, dann Fahrzeug) – nachpacken nötig!
    const used = Math.min(need, avail); const fromBody = Math.min(used, body.filter((x) => x.kind === 'CHEM' && x.ref === needs.chemRef).reduce((a, x) => a + x.qty, 0));
    s.loadouts[holderKey('emp', emp.id)] = consume(body, needs, { chem: fromBody });
    if (veh) s.loadouts[holderKey('veh', veh.id)] = consume(s.loadouts[holderKey('veh', veh.id)] ?? [], { ...needs, colors: [] }, { chem: used - fromBody });
  }
  addLog(s, quality < 45 ? 'WARNING' : 'INFO', `${o.title}: Qualität ${quality}%, ${workedHours.toFixed(1)} h${machine ? ` (${machine.name})` : ''}, Rechnung ${amount.toFixed(0)} € netto${deduction ? ` (−${deduction * 100}% Beanstandung)` : ''}.`);
  if (hygieneIncident) { c.satisfaction = Math.round(clamp(c.satisfaction - 6, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty - 4, 0, 100); if (chance(r, 0.35 * sensitivity(o))) createComplaint(s, c, quality, r, (tt, x) => addLog(s, tt, x), 'Hygiene-Mängel (verkürzte Tuch-/Zonenwechsel)'); }
  afterVisit(s, c, quality, r, plan.skippedShare > 0 ? { skippedShare: plan.skippedShare, complaintRisk: plan.complaintRisk, rooms: skippedNames } : undefined, emp);
  visitRep(s, o.segment, quality); districtVisit(s, o.districtId, quality); // v1.45: Stadtteil-Ruf // v1.35: gute/schlechte Arbeit wirkt auf die Reputation der Kundengruppe
  torchApply(s, c, roomResults, (rr, cause) => createComplaint(s, c, quality, rr, (t, x) => addLog(s, t, x), cause), (t, x) => addLog(s, t, x)); // v1.28: Taschenlampen-Kontrolle (deterministisch)
  maybeEpisode(s, r, c, emp.id, (ty, x) => addLog(s, ty, x)); // v1.10: Situation am Einsatzort
  { const myRes = s.shiftResults.find((x) => x.contractId === c.id && x.checklist); if (myRes) { const notes = s.events.filter((e) => !evIdsBefore.has(e.id) && e.contractId === c.id).map((e) => e.title); if (hygieneIncident) notes.push('Hygiene-Mangel'); myRes.checklist = [...(myRes.checklist ?? []), eventsFactor(notes)]; } }
  for (const m of team ? team.members : [emp]) awardVisitXp(s, m, o, quality, { machine: !!machine, gearOk: !gear.gearMissing.length && !gear.toolMissing && !gear.keyMissing, satisfaction: c.satisfaction }); // v1.20/v1.34: Erfahrung je Person (deterministisch)
}

function executeShift(s: GameData, r: Rng) {
  s.shiftResults = [];
  const busy = new Set<string>();
  const workers: string[] = [];
  const ctx: VisitCtx = { busyMachines: new Set(), legs: new Map(), stop: new Map(), extraMin: new Map(), veh: new Map(), parallel: [], busyEmp: busy, workers };
  const done: string[] = [];
  // Tour der Schicht: Firmensitz → Stopps (manuell oder automatisch geordnet) → zurück; Fahrzeit, Kraftstoff, Verschleiß
  const groups = groupTours(s); // v1.8: je Fahrzeug/Crew eine Tour
  const order: ActiveContract[] = [];
  const plan = loadPlan(s, groups.flatMap((g) => g.tour.order), (c) => { const e = s.employees.find((x) => x.id === c.assignedEmployeeId); if (!e) return null; const n = buildNeeds(s, c, e, c.assignedMachineId); return { contractId: c.id, machineId: n.machineId, chemLiters: n.chemLiters, machineKg: 0 }; });
  for (const g of groups) {
    g.tour.order.forEach((c, i) => { ctx.legs.set(c.id, g.tour.legs[i]); ctx.stop.set(c.id, order.length); ctx.veh.set(c.id, g.vehicle); order.push(c); });
    if (!g.vehicle && s.fleet.length) for (const c of g.tour.order) ctx.extraMin.set(c.id, (ctx.extraMin.get(c.id) ?? 0) + 15); // v1.53: alle Fahrzeuge gesperrt → ÖPNV
    if (!g.vehicle || !s.fleet.length) continue;
    const v = s.fleet.find((x) => x.id === g.vehicle!.id)!; const over = plan.find((p) => p.vehicle.id === v.id)?.overloaded ? 1.25 : 1;
    if (over > 1) addLog(s, 'WARNING', `🚐 ${v.modelName} ist überladen (${plan.find((p) => p.vehicle.id === v.id)!.usedKg}/${vehicleCap(v).kg} kg) – Verschleiß +25 %.`);
    { const ws = g.tour.order.map((c) => s.employees.find((e) => e.id === c.assignedEmployeeId)).filter((e): e is Employee => !!e && e.employmentType !== 'INHABER'); const sv = tourSaving(s, g.tour, ws.length ? ws.reduce((a, e) => a + e.hourlyGross, 0) / ws.length : 0, true); s.monthTourSaveMin = (s.monthTourSaveMin ?? 0) + sv.savedMin; s.monthTourSaveEur = Math.round(((s.monthTourSaveEur ?? 0) + sv.total) * 100) / 100; } // v1.53: Ersparnis gegenüber unoptimierter Reihenfolge
    s.monthRouteMin = (s.monthRouteMin ?? 0) + g.tour.total; v.mileageKm = (v.mileageKm ?? 0) + Math.round(g.tour.total * 0.6);
    g.tour.order.forEach((c, i) => {
      v.condition = Math.round(clamp(v.condition - (g.tour.legs[i] + (i === g.tour.order.length - 1 ? g.tour.returnMin : 0)) * ROUTE.wearPerMin * wearFactor(v) * over * modeMods(s).wear, 0, 100) * 100) / 100;
      if (v.condition < ROUTE.breakdownBelow && chance(r, ROUTE.breakdownChance) && maintWarned(s, v.id)) { ctx.extraMin.set(c.id, ROUTE.breakdownMinutes); if (maintExpired(s, v.id)) v.downUntil = s.day + MAINT.downDays; addLog(s, 'DANGER', `🚐 Panne: ${v.modelName} (Zustand ${v.condition.toFixed(0)} %) – ${ROUTE.breakdownMinutes} min verloren. Werkstatt im Büro-Tab.`); }
    });
  }
  ctx.parallel = order;
  const partner = s.contracts.filter((c) => c.subcontractedToPartner && c.offer.requiredShift === s.shift && (c.offer.frequencyPerWeek === 0 ? oneOffReady(c, s.day) : c.scheduledDays.includes(weekday(s.day))));
  for (const c of [...partner, ...order]) {
    const o = c.offer;
    const oneTime = o.frequencyPerWeek === 0;
    if (c.subcontractedToPartner) {
      runPartnerVisit(s, c, r);
      if (oneTime) done.push(c.id);
      continue;
    }
    if (c.skipDay === s.day) { addLog(s, 'INFO', `${o.title}: heute abgesagt (Zwischenfall).`); continue; } // v1.39
    const swapped = activeSwap(s, c); // v1.7: genehmigter Schichttausch
    const emp = swapped ?? s.employees.find((e) => e.id === plannedId(c, s.day)) ?? s.employees.find((e) => e.id === c.assignedEmployeeId); // v1.52: Rotation
    if (swapped) { swapped.morale = clamp(swapped.morale - 0.5, 0, 100); addLog(s, 'INFO', `🔁 ${swapped.name} springt bei ${o.title} ein (Schichttausch).`); }
    if (!emp) { c.satisfaction -= 15; addLog(s, 'WARNING', `${o.title}: kein Mitarbeiter zugewiesen – Einsatz ausgefallen.`); continue; }
    if (emp.employmentType !== 'INHABER' && isStrikeToday(s)) { c.satisfaction -= 10; c.clientLoyalty = clamp(c.clientLoyalty - 6, 0, 100); s.reputation = clamp(s.reputation - 0.3, 0, 100); addLog(s, 'DANGER', `✊ Warnstreik: ${o.title} fällt aus (${emp.name}).`); continue; }
    if (trainingOf(s, emp.id, s.day)) { c.satisfaction -= 6; addLog(s, 'WARNING', `🎓 ${emp.name} ist im Kurs – ${o.title} ausgefallen. Einsatz neu besetzen!`); continue; }
    { const ab = absentOf(emp, s.day); if (ab) { c.satisfaction -= 6; addLog(s, 'WARNING', `${emp.name} ist ${ABSENCE_LABEL[ab]} – ${o.title} ausgefallen. Einsatz neu besetzen!`); continue; } }
    if (busy.has(emp.id)) { c.satisfaction -= 8; addLog(s, 'WARNING', `${emp.name} ist doppelt verplant (${o.title} ausgefallen).`); continue; }
    if (emp.exhaustion >= 95) { c.satisfaction -= 8; nudgeSeg(s, c.offer.segment, -0.6); addLog(s, 'WARNING', `${emp.name} ist erschöpft und meldet sich krank.`); continue; }
    if (emp.childrenCount > 0 && chance(r, 0.03 * emp.childrenCount)) { c.satisfaction -= 6; emp.morale = clamp(emp.morale - 3, 0, 100); addLog(s, 'WARNING', `${emp.name}: Familien-Notfall (Kind krank) – ${o.title} ausgefallen.`); continue; }
    busy.add(emp.id); workers.push(emp.id);
    if (emp.childrenCount > 0 && s.shift === 'SPAET') emp.morale = clamp(emp.morale - 0.5, 0, 100); // Schichtwunsch: Spätschicht ist mit Kinderbetreuung unbeliebt
    repCommit(s, 'Ereignis'); { const bw = objBorrow(s, c.id); runVisit(s, c, emp, r, ctx); objSettle(s, bw); } repCommit(s, 'Einsatz: {t}', c.offer.title); // v1.68.1: Reputations-Journal (nur Anzeige)
    if (oneTime) done.push(c.id);
  }
  s.contracts = s.contracts.filter((c) => !done.includes(c.id));
  updateBonds(s, workers);
}

function nextDay(s: GameData, r: Rng) {
  s.day += 1;
  // v1.4: unbeantwortete Gegenangebote verfallen – der Kunde zieht sich zurück
  const lapsed = (s.counters ?? []).filter((x) => x.expiresDay <= s.day);
  if (lapsed.length) { s.counters = s.counters.filter((x) => x.expiresDay > s.day); lapsed.forEach((x) => addLog(s, 'WARNING', `🤝 ${x.clientName} springt ab: Du hast nicht auf sein Gegenangebot geantwortet.`)); }
  s.weather = randomWeather(r, s.day);
  renewalTick(s, r); // v1.9: Vertragsende/Verlängerung
  pruneOrphans(s); // v1.49: Ereignisse/Zusatz/Abwerbung/Planer-Crews beendeter Verträge entfernen
  staffOpsTick(s); // v1.23: Ziele, Führerschein, Zuschüsse, Urlaubswünsche, Kündigungstermine
  if (!s.boss) taxTick(s, (ty, x) => addLog(s, ty, x)); // v1.11 (Objektleiter: keine eigene Steuerlast): Jahreswechsel, Kleinunternehmer-Grenze
  for (const e of s.employees) {
    e.exhaustion = clamp(e.exhaustion - 18, 0, 100);
    if (e.employmentType === 'INHABER' && absentOf(e, s.day) === 'URLAUB') e.exhaustion = clamp(e.exhaustion - 12, 0, 100); // v1.38: Gründer-Urlaub erholt zusätzlich
    if (e.exhaustion > 70) e.morale = clamp(e.morale - 2, 0, 100);
  }
  // Zahlungseingänge
  const due = s.invoices.filter((i) => i.dueDay <= s.day);
  if (due.length) {
    const net = due.reduce((a, i) => a + i.amountNet, 0);
    const vat = due.reduce((a, i) => a + i.vatAmount, 0);
    s.cash += net + vat; s.monthRevenue += net; s.vatLiability += vat; addTaxRevenue(s, net);
    const catOf = { RECHNUNG: 'REV_INVOICE', SOFORT: 'REV_SOFORT', NOTDIENST: 'REV_NOTDIENST', ZUSATZ: 'REV_ZUSATZ', B2B: 'REV_B2B' } as const;
    for (const i of due) book(s, catOf[i.cat ?? 'RECHNUNG'], i.amountNet);
    book(s, 'VAT_IN', vat);
    addLog(s, 'SUCCESS', `${due.length} Zahlung(en) eingegangen: ${(net + vat).toFixed(0)} €.`);
    s.invoices = s.invoices.filter((i) => i.dueDay > s.day);
  }
  // Angebote altern, neue kommen
  s.offers = s.offers.map((o) => ({ ...o, expiresInDays: o.expiresInDays - 1 }));
  { const gone = s.offers.filter((o) => o.expiresInDays <= 0); // v1.47: Entfernen erklären (Frist abgelaufen)
    if (gone.length) { s.offerGone = [...gone.map((o) => ({ id: o.id, clientName: o.clientName, title: o.title, day: s.day, reason: 'EXPIRED' as const, note: o.isUrgentNotdienst ? 'Notdienst nicht rechtzeitig angenommen.' : 'Anfragefrist abgelaufen – der Kunde hat sich anderweitig entschieden.' })), ...(s.offerGone ?? [])].slice(0, 8); for (const o of gone.slice(0, 2)) addLog(s, 'INFO', `📭 Anfrage „${o.clientName}“ ist abgelaufen (Frist).`); }
    s.offers = s.offers.filter((o) => o.expiresInDays > 0); }
  if (s.retryOffer && s.retryOffer.offer.expiresInDays - (s.day - s.retryOffer.day) < 1) s.retryOffer = undefined; // v1.52: Zweitversuch verfällt mit der Frist
  if (s.setup && chance(r, 0.6)) {
    const unl = unlockedServices(s); const o = generateOffer(r, s.setup.districts, { unlocked: unl, day: s.day }); const pf = privFlowFactor(s);
    if (!(o.segment === 'PRIVAT' && pf < 1 && iso(`${s.day}|pf|${o.id}`) > pf)) s.offers.push(o); // v1.35: schwache Privatkunden-Sterne = weniger private Anfragen
    if (pf > 1 && iso(`${s.day}|pfx`) < pf - 1) { let n = 0; const hr = () => iso(`${s.day}|pfr|${n++}`); const x = generateOffer(hr, s.setup.districts, { segments: ['PRIVAT'], unlocked: unl, day: s.day }); s.offers.push({ ...x, id: `${x.id}p${s.day}` }); } // gute Sterne: Weiterempfehlung
  }
  s.zusatz = s.zusatz.filter((z) => s.day - z.createdDay <= 10);

  // Abwerbeversuche verfallen -> Kunde weg
  const expired = s.poaching.filter((p) => s.day - p.createdDay > 4);
  for (const p of expired) {
    s.contracts = s.contracts.filter((c) => c.id !== p.contractId);
    s.reputation = clamp(s.reputation - 1, 0, 100);
    addLog(s, 'DANGER', `${p.clientName} wechselt zu ${p.competitorName}!`);
  }
  s.poaching = s.poaching.filter((p) => s.day - p.createdDay <= 4);
  expireEvents(s, r);
  runDueInspections(s, r, (t, x) => addLog(s, t, x));
  maybeDialogue(s, r, (t, x) => addLog(s, t, x));
  commsDaily(s, r, (t, x) => addLog(s, t, x)); // v1.7: Kurse, Markt, Team, Gewerkschaft, Nachrichten

  if (weekday(s.day) === 0) nextWeek(s, r);
  if (s.day % DAYS_PER_MONTH === 0) monthlyClosing(s, r);
  incidentTick(s, stageOf(s.day, s.guidance), (t, x) => addLog(s, t, x)); // v1.39: Krankmeldungen + Zwischenfälle (Hash-Zufall)
  fraudTick(s, stageOf(s.day, s.guidance), (t, x) => addLog(s, t, x)); // v1.17: Betrugsversuche (eigener Zufallsstrom)
  if (s.day % 7 === 0) skillsWeekly(s); // v1.20: Führungserfahrung (ohne Zufall)
  maintTick(s, (t, x) => addLog(s, t, x)); // v1.53: Wartungs-Vorwarnung mit Frist
  crisisTick(s, stageOf(s.day, s.guidance), (t, x) => addLog(s, t, x)); // v1.53: operative Krisen
  careerAskTick(s, (t, x) => addLog(s, t, x)); // v1.52
  careerTick(s, r); // v1.20: Gehaltswünsche
  teamTick(s, (t, x) => addLog(s, t, x)); // v1.32: Eingespieltheit der Teams
  deliverChem(s, (t, x) => addLog(s, t, x)); // v1.59: verzögerte Chemie-Lieferungen
  deliverSup(s, (t, x) => addLog(s, t, x)); // v1.60: verzögerte Kleinteile-Lieferungen
  marketTick(s, (t, x) => addLog(s, t, x)); // v1.54: Großmarkt (Wochenangebote, Rechnungen, Mietpark, Hygiene-Service) – nur wenn je genutzt
  restockTick(s, (t, x) => addLog(s, t, x)); // v1.52: Auto-Nachkauf (nur bei aktiviertem Schalter)
  supplyTick(s, (cost) => bossAllows(s, cost).ok, (t, x) => addLog(s, t, x)); // v1.16: Rahmenverträge (täglich, ohne Zufall)
  gearTick(s, (t, x) => addLog(s, t, x), stageOf(s.day, s.guidance)); // v1.15: Inventar-Markt (wöchentlich) + v1.16 Rückrufe
  modeTick(s, r, (t, x) => addLog(s, t, x)); // v1.14: Szenario-Auswertung / Objektleiter
  clientLifeTick(s, stageOf(s.day, s.guidance), (t, x) => addLog(s, t, x)); // v1.26: Kundenstimmung, Verlängerung/Erweiterung, Eilaufträge (isolierter Zufall)
  challengeTick(s, stageOf(s.day, s.guidance), (t, x) => addLog(s, t, x)); // v1.26: Wochen-Herausforderungen
  backofficeTick(s, (t, x) => addLog(s, t, x)); // v1.35: Vertrieb-Leads, Buchhaltungs-Warnung
  branchMonthly(s, (t, x) => addLog(s, t, x)); // v1.35: Filialen (Tag%30==15)
  legalTick(s, (t, x) => addLog(s, t, x)); // v1.35: Kundenschutz-Klausel, Scheinselbstständigkeit
  if (s.day % 7 === 0) dynamicsWeekly(s, (t, x) => addLog(s, t, x)); // v1.26: Frust/Synergie
  livingDaily(s, { releaseWork }, (t, x) => addLog(s, t, x)); // v1.43: Lebendige Welt (Pool, Firmenkassen, Insolvenz-Kaskade, Gründungen)
}

function nextWeek(s: GameData, r: Rng) {
  // Marketing
  const active = s.marketing.filter((m) => m.active);
  const cost = active.reduce((a, m) => a + m.weeklyCost, 0);
  if (cost) { s.monthMarketing += cost; spendArea(s, cost, 'MARKETING'); addLog(s, 'INFO', `Werbekosten: ${cost} €.`); }
  if (s.setup) for (const m of active) {
    for (let i = 0; i < m.extraOffersPerCycle; i++) s.offers.push(generateOffer(r, s.setup.districts, { segments: chance(r, m.privatReachBonus / (m.privatReachBonus + m.gewerbeReachBonus)) ? ['PRIVAT'] : ['KLEINGEWERBE', 'HAUSVERWALTUNG', 'MITTELSTAND'], unlocked: unlockedServices(s), day: s.day }));
  }
  { const tp = s.offers.filter((o) => o.tpl || o.mktSrc); s.offers = tp.length ? [...s.offers.filter((o) => !o.tpl && !o.mktSrc).slice(-24), ...tp.slice(-14)] : s.offers.slice(-24); } // v1.55: Vorlagen-Anfragen verdrängen keine normalen Angebote
  { // v1.53: Saison-Nachfrage (Hash-gesteuert; Büro-Dämpfung im Sommer)
    const dm = seasonDemand(s.day);
    if (s.setup && dm.extra.length && iso(`sdem|${s.day}`) < dm.p) { const t = dm.extra[Math.floor(iso(`sdemt|${s.day}`) * dm.extra.length) % dm.extra.length]; const o = generateOffer(mulberry32(hashStr(`sdem|${s.day}`)), s.setup.districts, { force: t, day: s.day });/* eigener Zufallsstrom: Spiel-RNG bleibt unberührt */ s.offers.push({ ...o, seasonal: true }); addLog(s, 'INFO', `📈 Saison-Nachfrage: neue Anfrage „${o.title}“.`); }
    if (dm.officeDip && iso(`sdip|${s.day}`) < 0.15) { const i = s.offers.findIndex((o) => o.serviceType === 'UNTERHALT' && !o.starter); if (i >= 0) s.offers.splice(i, 1); }
  }
  { // v1.55: Profil-Anfragen (Auftragsvorlagen) + Zusatzaufträge bei Stammkunden – Hash-Strom, Spiel-RNG unberührt
    for (const o of weeklyTplOffers(s)) { s.offers.push(o); addLog(s, 'INFO', `🆕 Neue Anfrage: ${o.title}`); }
    const am = annualTick(s); if (am) addLog(s, 'INFO', am); // v1.73.1: Jahres-Grundreinigung eigener Treppenhäuser
    const um = upsellTick(s); if (um) addLog(s, 'INFO', um);
    s.offers = dedupeOffers(s.offers); // v1.62.4: keine identischen aktiven Angebote (Kunde + Leistung + Fläche)
  }
  // Bewerber
  const fresh = Array.from({ length: randInt(r, 2, 4) }, () => generateApplicant(r, s.day));
  s.applicants = [...s.applicants.filter((a) => s.day - a.createdDay < 21), ...fresh].slice(-14);
  maybeInspection(s, r, (t, x) => addLog(s, t, x));
  commsWeekly(s, r); // v1.7: Abwerbung von Mitarbeitern, B2B-Anfragen
  // Kündigungen bei dauerhaft schlechter Stimmung
  for (const e of [...s.employees]) {
    if (e.employmentType !== 'INHABER' && e.loyalty < 15 && e.morale < 25 && chance(r, 0.35 * (worksMonthlyCost(s) > 0 ? WORKS.quitFactor : 1))) {
      noteLeave(s, e.id, e.hourlyGross < MIN_HOURLY_WAGE + 1.2 ? 'LOW_PAY' : e.exhaustion > 60 ? 'OVERWORK' : 'BAD_CLIMATE');
      s.employees = s.employees.filter((x) => x.id !== e.id);
      for (const c of s.contracts) if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = '';
      s.teamClimate = clamp(s.teamClimate - 6, 0, 100);
      addLog(s, 'DANGER', `${e.name} hat gekündigt (Moral und Treue am Boden)! Verträge neu besetzen.`);
    }
  }
  // Wochenzuwachs Vertragsalter + Abwerbung
  for (const c of s.contracts) {
    c.weeksActive += 1;
    const vipSafe = c.customerStatus === 'VIP_PARTNER' && c.satisfaction >= 75;
    const p = 0.3 * (1 + marketPressure(s)) * (1 - c.clientLoyalty / 100) * (c.satisfaction < 70 ? 1.5 : 0.5);
    if (!vipSafe && !s.poaching.some((x) => x.contractId === c.id) && chance(r, p)) {
      const comp = pickRival(s, r);
      s.poaching.push({ id: uid('poach', r), contractId: c.id, clientName: c.offer.clientName, competitorName: comp.name, discountOfferedPercent: poachDiscount(c, randInt(r, 8, 15)), createdDay: s.day });
      addLog(s, 'WARNING', `${comp.name} wirbt ${c.offer.clientName} ab – reagiere im Aufträge-Tab!`);
    }
  }
}

/** v1.73.0: Abwerbung nie unter die Lohnkosten-Untergrenze der Konkurrenz (mind. 3 % Nachlass, sonst wäre es kein Angebot). */
const poachDiscount = (c: ActiveContract, pct: number): number => Math.max(3, Math.min(pct, Math.floor((1 - rivalFloor(c.offer.serviceType) / Math.max(1, c.agreedHourlyRateNet)) * 100)));

/** v1.63: statische Monatskosten (unabhängig vom Umsatz) – gemeinsame Quelle für `monthlyClosing`, Kassenprognose und die Fixkosten-Karte. */
export interface StaticCosts { own: boolean; insurance: number; bookkeeping: number; legal: number; bg: number; office: number; premise: number; lease: number; vehicles: number; machines: number; works: number; interest: number; repay: number }
export function staticCosts(s: GameData, wages: number): StaticCosts {
  const own = !s.boss; // v1.14: Objektleiter – Fixkosten, Miete, Steuern und Entnahme trägt die Zentrale
  const insurance = own ? ECON.insuranceFixed : 0;
  const bookkeeping = own && !s.officeStaff.some((o) => o.role === 'BUCHHALTUNG') ? ECON.bookkeepingFixed + Math.max(0, s.employees.filter((e) => e.employmentType !== 'INHABER').length - 3) * ECON.payrollPerHead * (s.employees.some((e) => e.role === 'MANAGER') ? 0.6 : 1) : 0;
  const legal = own ? legalMonthly(s) : 0;
  const bg = wages * ECON.bgRate;
  const office = s.officeStaff.reduce((a, o) => a + o.monthlySalaryGross * 1.21, 0);
  const premise = (own && s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent * (distOf(s.setup, s.hq!.hqDistrictId)?.priceMultiplier ?? 1) : 0) + (own ? outpostRent(s) : 0); // v1.57: + Stützpunkt-Mieten
  const lease = s.fleet.filter((v) => v.acquisitionType === 'LEASE').reduce((a, v) => a + v.monthlyLease, 0);
  const vehicles = s.fleet.reduce((a, v) => a + 25 + (v.acquisitionType === 'BUY' ? v.buyPrice * 0.004 : 0), 0);
  const machines = s.machines.reduce((a, m) => a + m.maintenanceCostMonthly, 0);
  const works = worksMonthlyCost(s); // v1.8: Betriebsrat (Freistellung + Sachkosten)
  const tier = s.setup ? CAPITAL_TIERS[s.setup.capitalTier] : CAPITAL_TIERS.SPARER;
  return { own, insurance, bookkeeping, legal, bg, office, premise, lease, vehicles, machines, works, interest: own ? s.debt * 0.004 : 0, repay: own ? Math.min(s.debt, tier.monthlyDebtService) : 0 };
}

/** v1.73.0: Verwaltung als Anteil am Monatsumsatz, oberhalb der Stufe mit höherem Satz. */
export const overheadOnRevenue = (rev: number): number => Math.max(0, rev) * ECON.overheadRate + Math.max(0, rev - ECON.overheadStep.from) * ECON.overheadStep.rate;
/** v1.73.0: indirekte Personalkosten (wachsen mit dem Team; Objektleiter: trägt die Zentrale). */
export function staffIndirect(s: Pick<GameData, 'employees' | 'boss'>): number {
  if (s.boss) return 0;
  const w = s.employees.filter((e) => e.employmentType !== 'INHABER' && e.form !== 'ZEITARBEIT').map((e) => (e.employmentType === 'MINIJOB' ? ECON.staffIndirect.minijob : 1)).sort((a, b) => b - a);
  return Math.round(w.slice(ECON.staffIndirect.free).reduce((a, x) => a + x, 0) * ECON.staffIndirect.perHead);
}
/** v1.73.1: Rücklage Ausfallzeiten im Monatsabschluss (Objektleiter: trägt die Zentrale). */
export const absenceReserve = (s: Pick<GameData, 'boss'>, wages: number): number => (s.boss ? 0 : Math.round(Math.max(0, wages) * ECON.absenceRate));
export function monthlyClosing(s: GameData, r: Rng): MonthReport {
  const month = Math.round(s.day / DAYS_PER_MONTH);
  const lines: MonthReport['lines'] = [];
  const add = (label: string, amount: number) => { if (Math.abs(amount) > 0.5) lines.push({ label, amount: Math.round(amount) }); };

  add('Umsatz (eingegangen, netto)', s.monthRevenue);
  let wages = 0, social = 0, idle = 0;
  for (const e of s.employees) {
    if (e.form === 'ZEITARBEIT') continue; // v1.56: Zeitarbeit wird je Einsatz bezahlt
    const guaranteed = guaranteedHours(e, ECON.guaranteedHours[e.employmentType]);
    const fixedPay = e.form === 'AZUBI' || e.form === 'UMSCHUELER' || e.form === 'PRAKTIKANT' ? azubiPayOf(e, s.day) : undefined;
    const idleHours = Math.max(0, guaranteed - e.monthlyHoursWorked - (e.monthlySickHours ?? 0)); // v1.40: Krankheitsstunden sind bereits als Entgeltfortzahlung gebucht
    const idleCost = s.boss ? 0 : idleHours * e.hourlyGross; // v1.14: Objektleiter – Garantiestunden trägt die Zentrale
    idle += idleCost;
    let gross = fixedPay !== undefined ? fixedPay : e.monthlyEarningsGross + idleCost;
    if (e.subsidy && s.day <= e.subsidy.until) gross *= 1 - e.subsidy.pct; // v1.56: Eingliederungszuschuss mindert die Lohnkosten
    wages += gross;
    const midi = e.employmentType !== 'MINIJOB' && e.form !== 'WERKSTUDENT' && fixedPay === undefined && gross > MIDIJOB.min && gross <= MIDIJOB.max;
    social += gross * (e.employmentType === 'MINIJOB' ? ECON.minijobRate : e.form === 'WERKSTUDENT' ? WERKSTUDENT.socialRate : (ECON.socialRate + ECON.leaveRate));
    if (midi) e.morale = Math.min(100, e.morale + MIDIJOB.morale); // v1.57: Midijob = höheres Netto für die Beschäftigten
    e.monthlyHoursWorked = 0; e.monthlySickHours = 0; e.monthlyEarningsGross = 0; e.monthlyBonus = 0;
  }
  const sc = staticCosts(s, wages); // v1.63: EINE Quelle für Prognose, Fixkosten-Karte und Monatsabschluss
  const own = sc.own; const fixedIns = sc.insurance; const bookk = sc.bookkeeping;
  const insurance = sc.insurance + sc.bookkeeping + sc.legal + sc.bg;
  const overhead = own ? Math.round(overheadOnRevenue(s.monthRevenue)) + staffIndirect(s) : 0; const absence = absenceReserve(s, wages);
  const office = sc.office; const premise = sc.premise; const lease = sc.lease; const maint = sc.vehicles;
  const fuel0 = s.fleet.reduce((a, v) => a + v.dailyFuel * 20 * fuelFactor(v), 0) * ROUTE.fixedFuelShare + (s.fleet.length ? (s.monthRouteMin ?? 0) * ROUTE.fuelPerMin : 0);
  const fuel = fuel0 * modeMods(s).fuel * matIdx(s); // v1.14: Kaltstart – höherer Verbrauch
  const machineMaint = sc.machines; const works = sc.works;
  const holdings = s.ownedFirms.reduce((a, id) => a + (liveCompetitor(s, id)?.monthlyProfit ?? 0) * 0.5, 0);
  const repay = sc.repay; const interest = sc.interest;

  add('Löhne (Einsatzstunden)', -(wages - idle)); add('Leerlauf (Garantiestunden)', -idle); add('Sozialabgaben & Urlaub', -social); add('Versicherung, BG & Steuerberater', -insurance); add('Verwaltung & Nebenkosten', -overhead); add('Rücklage Ausfallzeiten', -absence); add('Büropersonal', -office);
  add('Miete', -premise); add('Leasing', -lease); add('Fahrzeug-Wartung', -maint); add('Kraftstoff', -fuel);
  add('Werbung', -s.monthMarketing); add('Kreditzinsen', -interest);
  add('Betriebsrat (Freistellung, Sachkosten)', -works); add('Chemie & Reparaturen', -s.monthSupplies); add('Geräte-Wartung', -machineMaint); add('Beteiligungen (Gewinnanteil)', holdings);
  // v1.30: Einmalbuchungen des Monats (sofort bezahlt) als Sammelposten – damit Ergebnis und Kasse zusammenpassen
  const one = s.monthOne ?? {};
  const oneTime: { label: string; amount: number }[] = [];
  for (const cat of ONE_TIME_ORDER) { const a = Math.round((one[cat] ?? 0) * 100) / 100; if (Math.abs(a) > 0.5) { oneTime.push({ label: ONE_TIME_LABEL[cat] ?? cat, amount: Math.round(a) }); add(ONE_TIME_LABEL[cat] ?? cat, a); } }
  const oneSum = ONE_TIME_ORDER.reduce((a, cat) => a + (one[cat] ?? 0), 0);
  const bonusIn = one.BONUS ?? 0; // Prämien/Starthilfe: Kasse, aber kein Betriebsergebnis

  const profitBeforeTax = s.monthRevenue + holdings - wages - social - insurance - overhead - absence - office - premise - lease - maint - fuel - machineMaint - works - s.monthSupplies - s.monthMarketing - interest + oneSum;
  const drawPaid = own ? Math.round(s.founder.monthlyPersonalDraw * (month <= 1 ? ECON.firstMonthDraw : 1)) : 0; // v1.11: Anlaufmonat – halbe Entnahme
  const incomeTax = own ? Math.max(0, (profitBeforeTax - drawPaid) * 0.2) : 0;
  add('Steuern (ESt/GewSt, Schätzung)', -incomeTax);
  const inVat = inputVatOf(s, s.monthSupplies + fuel + maint + machineMaint + lease); // v1.11: Vorsteuer nur bei Regelbesteuerung
  const vatPay = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.max(0, Math.round((s.vatLiability - inVat) * 100) / 100) : 0;
  add(inVat ? `Umsatzsteuer-Zahllast (nach ${Math.round(inVat)} € Vorsteuer)` : 'Umsatzsteuer-Zahllast', -vatPay);
  add('Kredittilgung', -repay);
  add('Privatentnahme', -drawPaid);

  // Umsatz/Marketing wurden bereits (bzw. wöchentlich) verbucht; echte Barabflüsse hier:
  const travelWage = Math.min(Math.max(0, s.monthTravelWages ?? 0), wages - idle);
  book(s, 'WAGES', -(wages - idle - travelWage)); book(s, 'TRAVEL', -travelWage); book(s, 'IDLE', -idle); book(s, 'SOCIAL', -social);
  book(s, 'INSURANCE', -(fixedIns + wages * ECON.bgRate)); book(s, 'ACCOUNTANT', -bookk); book(s, 'OVERHEAD', -overhead); book(s, 'OVERHEAD', -absence, 'Rücklage Ausfallzeiten');
  book(s, 'OFFICE_STAFF', -office); book(s, 'RENT', -premise); book(s, 'LEASING', -lease); book(s, 'VEHICLES', -maint); book(s, 'FUEL', -fuel); book(s, 'MACHINES', -machineMaint, 'Geräte-Wartung'); if (works) book(s, 'WORKS', -works, 'Betriebsrat (§37/§40 BetrVG)');
  book(s, 'HOLDINGS', holdings); book(s, 'INTEREST', -interest); book(s, 'TAX', -incomeTax); book(s, 'VAT_PAY', -vatPay, inVat ? `USt-Zahllast (Vorsteuer −${Math.round(inVat)} €)` : undefined); book(s, 'DEBT', -repay); book(s, 'DRAW', -drawPaid);
  const outflow = wages + social + insurance + overhead + absence + office + premise + lease + maint + fuel + machineMaint + works - holdings + interest + incomeTax + vatPay + repay + drawPaid;
  s.cash -= outflow;
  s.debt = Math.max(0, s.debt - repay);

  // Betriebsklima & Markt
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER');
  if (crew.length) s.teamClimate = clamp(s.teamClimate + (crew.reduce((a, e) => a + e.morale, 0) / crew.length - s.teamClimate) * 0.15, 0, 100);
  updateCompetitors(s, r, (t, x) => addLog(s, t, x));
  updateRelations(s); // v1.7: Beziehungen zu den Firmen
  growthTick(s, r, (t, x) => addLog(s, t, x)); // v1.12: Firmenwachstum
  mergerTick(s, r, (t, x) => addLog(s, t, x)); // v1.13: Übernahmen

  // Privatleben
  let privateCost = 0;
  const draw = s.founder.monthlyPersonalDraw;
  s.founder.stressLevel = clamp(s.founder.stressLevel + (draw < 1500 ? 8 : draw > 2000 ? -5 : 0) + (s.cash < 2000 ? 6 : -2), 0, 100);
  s.founder.familyHappiness = clamp(s.founder.familyHappiness + (draw >= 1500 ? 3 : -6), 0, 100);
  if (own && s.founder.stressLevel > 70 && chance(r, 0.4)) {
    const cost = randInt(r, 300, 900);
    s.cash -= cost; book(s, 'PRIVATE', -cost); add('Privater Notfall (Auto/Familie)', -cost); privateCost += cost;
    addLog(s, 'WARNING', `Privater Notfall kostet ${cost} €.`);
  }

  const profit = Math.round(profitBeforeTax - incomeTax);
  const report: MonthReport = { month, lines, profit, cashAfter: Math.round(s.cash) };
  if (oneTime.length) report.oneTime = oneTime;
  const startCash = s.monthStartCash ?? s.lastReport?.cashAfter; // v1.30: Überleitung Ergebnis → Kassenänderung
  if (startCash !== undefined) {
    const items: { label: string; amount: number }[] = [];
    const push = (label: string, amount: number) => { if (Math.abs(amount) > 0.5) items.push({ label, amount: Math.round(amount) }); };
    const vatIn = s.vatLiability;
    push('Umsatzsteuer vereinnahmt (durchlaufend)', vatIn); push('Umsatzsteuer-Zahllast', -vatPay); push('Kredittilgung', -repay); push('Sondertilgung', -(s.monthSonder ?? 0)); push('Privatentnahme', -drawPaid); push('Privater Notfall', -privateCost);
    push('Prämien & Starthilfe (kein Betriebsergebnis)', bonusIn); push('Investitionen (Geräte, Fahrzeuge, Module, Übernahmen)', -(s.monthCapex ?? 0));
    const known = profit + items.reduce((a, x) => a + x.amount, 0);
    const delta = Math.round(s.cash - startCash);
    push('Rundung & Sonstiges', delta - known);
    report.recon = { startCash: Math.round(startCash), endCash: Math.round(s.cash), items };
  }
  s.lastReport = report;
  addLog(s, profit >= 0 ? 'SUCCESS' : 'DANGER', `Monatsabschluss ${month}: Ergebnis ${profit} €, Kasse ${Math.round(s.cash)} €.`);
  pushHistory(s, report, s.monthRevenue); // v1.8: Entwicklung je Monat
  annualMonth(s, report, s.monthRevenue); // v1.58: Jahresabschluss-Sammler
  s.monthSonder = 0; s.monthTourSaveMin = 0; s.monthTourSaveEur = 0; s.monthRevenue = 0; s.monthMarketing = 0; s.monthSupplies = 0; s.areaSpent = 0; s.monthOne = {}; s.monthCapex = 0; s.monthStartCash = s.cash; s.vatLiability = 0; s.monthTravelWages = 0; s.monthRouteMin = 0;
  return report;
}

/** Schiebt die Simulation um genau eine Schicht weiter. Gibt neuen Zustand zurück (Eingabe bleibt unverändert). */
export function advanceShift(data: GameData, r: Rng = Math.random): GameData {
  if (data.gameOver || !data.setup) return data;
  const s = cloneData(data);
  executeShift(s, r);
  for (const c of s.contracts) if (c.liveOrder || c.liveSwitch || c.micro) { delete c.liveOrder; delete c.liveSwitch; delete c.micro; } // v1.21: Live-Umplanung gilt nur für diesen Einsatz
  const i = SHIFTS.indexOf(s.shift);
  if (i === SHIFTS.length - 1) { s.shift = 'FRUEH'; nextDay(s, r); } else s.shift = SHIFTS[i + 1];
  goalsTick(s, (ty, x) => addLog(s, ty, x)); // v1.10: Mini-Ziele
  portfolioTick(s, (ty, x) => addLog(s, ty, x)); // v1.51: Diversifikations-Meilensteine
  if (!s.victory) {
    const g = scenarioGoal(s);
    if (g?.done) { s.victory = `Ziel erreicht: ${g.title}!`; addLog(s, 'SUCCESS', `🏆 ${s.victory} Du kannst weiterspielen.`); }
  }
  if (s.cash < -10000) s.gameOver = 'Insolvenz: Dein Konto ist mehr als 10.000 € im Minus.';
  else if (s.founder.stressLevel >= 100) s.gameOver = 'Burnout: Du kannst nicht mehr.';
  sweepObjectStock(s); // v1.69.0: Objektlager beendeter Verträge zurück ins Hauptlager
  { const l0 = s.log[0]; repCommit(s, 'Ereignis', l0 && l0.day === s.day ? l0.text.slice(0, 70) : undefined); } // v1.68.1
  return s;
}
