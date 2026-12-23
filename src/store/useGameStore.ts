import { askUpsell } from '../engine/specializationOffers';
import { distOf } from '../engine/cityBind';
import { chooseSpec, dropSpec, specOf } from '../engine/specialization';
import { tplBlock } from '../engine/specializationReady';
import type { SpecId } from '../data/specializations';
import { buyChemBatch } from '../engine/chemOrder';
import { buySupBatch } from '../engine/suppliesOrder';
import { setSupSel as setSupSelFn } from '../engine/suppliesCompat';
import { setContractProduct } from '../engine/chemCompat';
import { ensureMarket, buyMarket, buyUsed, rentMachine, rentLift, buyMarketVehicle, setHygiene, type BuyOpts } from '../engine/market';
import type { MSupplierId } from '../data/suppliers';
import type { Tier } from '../data/catalogChemie';
import { MAINT, machineCost, serviceMachineEngine, serviceVehicleEngine as wartungVehicle } from '../engine/maintenance';
import { hireMismatch } from '../engine/hirePreview';
import { rescueContract, type RescueId } from '../engine/retention';
import type { PriceArg } from '../engine/livingMarket';
import { rateIdx, minWageOf, requestPriceAdjust as requestPriceAdjustEngine, answerPriceCounter as answerPriceCounterEngine } from '../engine/livingMarket';
import { legalOf, taxOfLegal, trustOffsets } from '../engine/foundation';
import * as dispatchEngine from '../engine/dispatch';
import { BUNDLES, bundleOrder } from '../engine/bundles';
import { useMemo, useRef } from 'react';
import { giveRaise as giveRaiseEngine, changeRole as changeRoleEngine } from '../engine/career';
import { runStaffOp, bookCourseChecked, type StaffOpName, type StaffOpArgs } from '../engine/staffOps';
import * as mapLiveEngine from '../engine/mapLive';
import { chemToObject, chemFromObject, gearToObject, gearFromObject, machineToObject, machineFromObject, sweepObjectStock } from '../engine/objektlager';
import { talkTo as talkEngine, giveBonus as bonusEngine, assignMentor as assignEngine, reassignContract as reassignEngine, unassignContract as unassignEngine, raiseSideEffects, type TalkTopic } from '../engine/staffHub';
import type { StaffRole } from '../types/game';
import { answerFraud as answerFraudEngine, trainFraud as trainFraudEngine, buyInsurance as buyInsuranceEngine, cancelInsurance as cancelInsuranceEngine, type FraudChoice } from '../engine/fraud';
import { setRotation as setRotationE, clearRotation as clearRotationE } from '../engine/rotation';
import { setRule as setRuleE, setAutoRestock as setAutoE, buyChem as buyChemE } from '../engine/restock';
import { promote as promoteEngine } from '../engine/ladder';
import { initialGear, buyGear as buyGearEngine, gearOrder, addSupply, updateSupply, cancelSupply, resolveRecall as resolveRecallEngine, type RecallChoice } from '../engine/gear';
import { applyReorder as applyLiveReorder } from '../engine/liveOrder';
import { applyMicroAct, type MicroMode } from '../engine/micro';
import { assignKit as assignKitEngine, newKit } from '../engine/kits';
import { setVehGear as setVehGearEngine, fillVehGear as fillVehGearEngine, serviceVehItem as serviceVehItemEngine, serviceVehicle as serviceVehicleEngine, topUpVehGear as topUpVehGearEngine, pruneVehWear, type VehKind } from '../engine/vehGear';
import type { ClothColor } from '../types/game';
import { acquireWorldFirm } from '../engine/acquire';
import { openBranch as openBranchE, hireBranchStaff as hireBranchStaffE, closeBranch as closeBranchE, setActiveCity as setActiveCityE, germanyOf, initialGermany, type CityId } from '../engine/branches';
import { initialLegal, answerDirect as answerDirectE } from '../engine/legal';
import { roomNames } from '../engine/roomModel';
import { pushHall, modeScore, readHall } from './hall';
import { publishOnline } from './hallOnline';
/** Meldet den jüngsten Eintrag online – nur wenn ein Anbieter eingestellt ist (sonst kein Netzwerkzugriff). */
const announceHall = () => { const h = readHall().sort((a, b) => b.at - a.at)[0]; if (h) void publishOnline(h).catch(() => undefined); };
import { initMode, finishMode as finishModeEngine, bossAllows, type ModeId, type FinishChoice } from '../engine/hardcore';
import { initialSuppliers, chemOrder, machineOrder, chemPrice10L, isShort, machineById, machinePrice, allMachines, chemClosed, machineClosed } from '../engine/suppliers';
import { addSale, dealerOpen } from '../engine/livingSuppliers';
import { switchTax as switchTaxEngine } from '../engine/tax';
import { initialTax } from '../engine/tax';
import { loadItem as loadItemEngine, unloadItem as unloadItemEngine, moveItem as moveItemEngine, autoLoadVehicle, autoLoadEmployee, autoLoadCrew } from '../engine/beladung';
import { UPGRADES, upgradeCost, soldKey, weekOf, crewList, dealerStock, leaseExitFee, plateOf, resaleValue, setCrewVehicleError, validateCrewMember, type UpgradeId } from '../engine/fleetOps';
import { worksOnFire } from '../engine/betriebsrat';
import { openingLines } from '../engine/opening';
import { cloneData } from '../engine/clone';
import { installUndo } from './undo';
import { PROTOCOLS, CLOTH_REBUY, type ProtocolId } from '../engine/protocol';
import { answerRenewal as answerRenewalEngine, type RenewalAction, type RenewalCounter } from '../engine/renewals';
import { doWorksAction, type WorksActionId } from '../engine/betriebsrat';
import { sondertilgung } from '../engine/debt';
import { sellCompany as sellCompanyEngine, continueAfterExit, exitValuation } from '../engine/companyExit';
import { QUESTS, type QuestId } from '../data/scenarios';
import { startQuest } from '../engine/questEngine';
import { addLegacyRun, applyBonuses, exitPoints, pickBonuses } from '../engine/prestige';
import { SPEC_ORDER, SPECS } from '../data/specializations';
import { specLevel } from '../engine/specialization';
import { answerTenderCounter, type TenderCounterChoice } from '../engine/tenderCounter';
import { optionLoyalty, optionPriceFactor, withOptions } from '../engine/serviceOptions';
import { quote as quoteOffer, rivalRates } from '../engine/angebot';
import { normalizeFace, type FaceSpec } from '../engine/people';
import { initialWorks } from '../engine/betriebsrat';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  DealerOffer, FounderSetup, HqUpgradeId, PricingPackageId, ChemicalBrandId, EmploymentType, PhGroup,
} from '../types/game';
import type { GameData } from '../types/state';
import { migrateCore } from './migrate';
import { ECON_VERSION } from './econ173';
import { areaCheck, BOSS_LOCK } from '../engine/spend';
import { CAPITAL_TIERS, CAR_DEALER_OFFERS, CHEM_STARTER_LITERS, CHEMICAL_BY_ID, HQ_PREMISES, HQ_UPGRADES, MACHINE_CATALOG, MARKETING_CATALOG, OFFICE_STAFF_CANDIDATES, PRICING_PACKAGES, SCENARIOS, marketRate, recommendedPh } from '../data/catalog';
import { liveCompetitor, reactToPlayer } from '../engine/competitors';
import { cancelSubContract, hasSubContract, signSubContract } from '../engine/subContract';
import { resolveEvent } from '../engine/events';
import { pruneOrphans } from '../engine/orphans';
import { acceptChallenge as acceptChallengeEngine, skipChallenge as skipChallengeEngine } from '../engine/challenges';
import { askPeerAid } from '../engine/peers';
import { summarize } from '../engine/summary';
import type { StyleId } from '../engine/style';
import { markRead, resolveMessage } from '../engine/comms';
import { bookCourse, cancelCourse, type CourseId } from '../engine/training';
import { startSearch, bookZeitarbeit, raiseLg, laborOf, onHire, type SearchChannel, type Search } from '../engine/laborMarket';
import { hireTrainee, eqToAzubi } from '../engine/ausbildung';
import { openOutpost, closeOutpost, closeFits } from '../engine/outposts';
import { launchCampaign, stopCampaign } from '../engine/marketing';
import type { MktId } from '../data/marketing';
import { requestAid, negotiatePartner, type DealOffer, type DealResult } from '../engine/partnerDeal';
import { useSettingsStore } from './useSettingsStore';
import { QUALS, qualOf } from '../engine/qualification';
import { repCommit, repSnap } from '../engine/reputation2';
import { advanceShift, buildNeeds, firmSubCut, SHIFTS, chemLitersNeeded } from '../engine/simulation';
import { planTour } from '../engine/routing';
import { shiftGear } from '../engine/guide';
import { autoPack, backpackCap, holderKey, missingItems, vehicleCap, type LoadItem, type Loadout } from '../engine/loadout';
import { pushLedger, areaNote, supplyNote, capexNote } from '../engine/ledger';
import { maybeCounter, maybeNegotiate, resolveCounter, signQuickBid, type CounterChoice } from '../engine/counterOffers';
import { advanceTender, applyBuyout, applyTenderOutcome, checkBuyout, isPublicTender, makeContract, quickBidWinProbability, startTender, validateAssignment, type TenderInput } from '../engine/tenderEngine';
import { applicantToEmployee, founderAsEmployee, generateApplicant } from '../engine/applicantGenerator';
import { hireFromCity } from '../engine/livingWorld';
import { startingCash } from '../engine/scenarios';
import { generateOffer, generateStarterOffer, defaultScheduleDays } from '../engine/jobGenerator';
import { unlockedServices } from '../engine/serviceReq';
import { chance, clamp, pureId } from '../engine/rng';
import { initialWorld } from '../engine/worldTypes';
import { initialComms } from '../engine/commsCore';
import { initialUnion } from '../engine/union';
import { initialCrew } from '../engine/crew';
import { assignCrew as assignCrewEngine } from '../engine/teamAssign';

export const initialData = (): GameData => ({
  setup: null, hq: null, day: 0, shift: 'FRUEH', weather: 'SONNE', cash: 0, debt: 0, reputation: 40, econ: ECON_VERSION,
  vatLiability: 0, monthRevenue: 0, monthMarketing: 0, monthSupplies: 0, areaSpent: 0, monthStartCash: 0, monthOne: {}, monthCapex: 0, monthSonder: 0,
  founder: { monthlyPersonalDraw: 1800, stressLevel: 20, familyHappiness: 70 },
  employees: [], applicants: [], offers: [], contracts: [], invoices: [], zusatz: [], poaching: [], customers: {}, chemicals: [], machines: [], tender: null, ownedFirms: [], market: {}, events: [], eventHistory: [], inspections: [], counters: [], ledger: [], monthTravelWages: 0, routeMode: 'AUTO', routeOrder: [], monthRouteMin: 0, packMode: 'AUTO', loadouts: {}, teamClimate: 60, shiftResults: [], world: initialWorld(), comms: initialComms(), training: [], union: initialUnion(), crew: initialCrew(), crews: [], suppliers: initialSuppliers(), works: initialWorks(), history: [], sold: null, founderFace: null, renewals: [], tax: initialTax(), goals: {}, guidance: 'AUTO',
  marketing: MARKETING_CATALOG.map((m) => ({ ...m })), officeStaff: [], fleet: [], log: [], lastReport: null, gameOver: null, mode: undefined, boss: undefined, germany: undefined, legal: undefined, repPrivOff: 0, repBizOff: 0, gear: initialGear(0), kits: [],
});

export interface BidInput {
  offerId: string;
  employeeId: string;
  pricingPackage: PricingPackageId;
  hourlyRateNet: number;
  brandId: ChemicalBrandId;
  phGroup?: PhGroup;
  machineId?: string | null;
  partnerId?: string; // Weitergabe an Subunternehmer
  qualityBonus?: boolean;
  freeDeepClean?: boolean;
  options?: string[]; // v1.8: Leistungsoptionen der Angebots-Checkliste
  plan?: import('../types/game').BidPlan; // v1.42: Kalkulation ohne Mitarbeiter-Namen
}
export type ActionResult = { ok: boolean; message: string };
const ok = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });

interface GameActions {
  startGame: (setup: FounderSetup, modeId?: ModeId, extra?: { quest?: QuestId }) => void;
  continueExit: () => void; ackQuest: () => void; seenAnnual: () => void; ackExit: () => void;
  finishMode: (choice: FinishChoice, style?: StyleId) => ActionResult;
  acceptChallenge: () => ActionResult; skipChallenge: () => ActionResult; askPeer: (peerId: string) => ActionResult; // v1.26
  buyBundle: (id: string) => ActionResult;
  acquireFirm: (id: string) => ActionResult;
  /** v1.35 */
  openBranch: (cityId: CityId) => ActionResult;
  hireBranchStaff: (id: string) => ActionResult;
  closeBranch: (id: string) => ActionResult;
  setActiveCity: (where: 'HOME' | CityId) => void;
  setGermanyMode: (mode: 'STADT' | 'DEUTSCHLAND') => void;
  answerDirect: (id: string, takeIt: boolean) => ActionResult;
  resetGame: () => void;
  advanceShifts: (n: number) => void;
  /** v1.31: der Spieler-Schritt – ganze Tage (intern laufen alle Einsatz-Slots des Tages nacheinander). */
  advanceDays: (n: number) => void;
  resolveEvent: (eventId: string, optionId: string) => ActionResult;
  resolveMessage: (id: string, actionId: string) => ActionResult;
  markCommsRead: () => void;
  bookCourse: (empId: string, courseId: CourseId, startDay: number) => ActionResult;
  cancelCourse: (id: string) => ActionResult;
  requestAid: (firmId?: string) => ActionResult;
  negotiatePartner: (firmId: string, o: DealOffer, round: 1 | 2) => DealResult;
  hireApplicant: (id: string, type?: Exclude<EmploymentType, 'INHABER'>, form?: 'WERKSTUDENT') => ActionResult;
  /** v1.56 Arbeitsmarkt/Ausbildung */
  startSearch: (channel: SearchChannel, tier: number, track?: Search['track']) => ActionResult;
  bookZeitarbeit: (contractId: string) => ActionResult;
  raiseLg: (empId: string, to?: number) => ActionResult;
  setDiffPay: (on: boolean) => void;
  hireTrainee: (applicantId: string) => ActionResult;
  eqToAzubi: (empId: string) => ActionResult;
  /** v1.57 Stützpunkte & Marketing */
  openOutpost: (districtId: string, managerId: string) => ActionResult;
  closeOutpost: (id: string) => ActionResult;
  launchCampaign: (id: MktId, target?: string) => ActionResult;
  stopCampaign: (campaignId: string) => ActionResult;
  rejectApplicant: (id: string) => void;
  submitBid: (b: BidInput) => ActionResult;
  /** v1.53.1: Anfrage ablehnen (landet unter „Zuletzt entfernte Anfragen“, am selben Tag rückgängig) */ declineOffer: (offerId: string) => ActionResult;
  restoreOffer: (goneId: string) => ActionResult;
  /** v1.53.1: Subunternehmer-Rahmenvertrag */ signSubContract: (firmId: string) => ActionResult; cancelSubContract: (firmId: string) => ActionResult;
  /** v1.52: abgelehntes Angebot einmalig erneut anbieten (Frist muss noch laufen) */ reOffer: () => ActionResult;
  resolveCounter: (id: string, choice: CounterChoice) => ActionResult;
  startTender: (b: BidInput) => ActionResult;
  advanceTender: (update: Partial<TenderInput>) => ActionResult;
  abortTender: () => void;
  buyChemicals: (brandId: ChemicalBrandId, phGroup: PhGroup, packs10L: number) => ActionResult;
  buyMachine: (catalogId: string, qty?: number) => ActionResult;
  repairMachine: (id: string) => ActionResult;
  sellMachine: (id: string) => ActionResult;
  buyFirm: (id: string) => ActionResult;
  cancelContract: (id: string) => void;
  acceptZusatz: (id: string) => ActionResult;
  respondPoaching: (id: string, counter: boolean) => void;
  toggleMarketing: (id: string) => ActionResult;
  hireOffice: (id: string) => ActionResult;
  dismissOffice: (id: string) => void;
  acquireVehicle: (offer: DealerOffer, type: 'BUY' | 'LEASE') => ActionResult;
  installUpgrade: (id: HqUpgradeId) => ActionResult;
  setDraw: (v: number) => void;
  takeBreak: () => ActionResult;
  setRouteMode: (m: 'AUTO' | 'MANUAL' | 'OPT') => void;
  moveStop: (contractId: string, dir: -1 | 1) => void;
  setPackMode: (m: 'AUTO' | 'MANUAL') => void;
  packAuto: () => ActionResult;
  addLoad: (holder: string, item: LoadItem) => ActionResult;
  unloadItem: (holder: string, kind: LoadItem['kind'], ref: string, qty?: number) => ActionResult;
  moveLoad: (from: string, kind: LoadItem['kind'], ref: string, qty: number, to: string) => ActionResult;
  autoLoad: (scope: 'veh' | 'emp' | 'crew', id: string) => ActionResult;
  removeLoad: (holder: string, index: number) => void;
  clearLoad: (holder: string) => void;
  serviceVehicle: (id: string) => ActionResult;
  /** v1.54 Großmarkt */
  marketOpen: () => void;
  /** v1.59: Chemie-Ökosystem (5 Kanäle, Sets, Produktwahl) */
  chemShopBuy: (lines: { offerId: string; qty: number }[], opts?: { onCredit?: boolean }) => ActionResult;
  supShopBuy: (lines: { offerId: string; qty: number }[], opts?: { onCredit?: boolean }) => ActionResult;
  setSupSel: (contractId: string, patch: { pad?: string | null; sponge?: string | null }) => ActionResult;
  setChemProduct: (contractId: string, key: string | null) => ActionResult;
  marketBuy: (supplier: MSupplierId, articleId: string, packIdx: number, qty: number, opts?: BuyOpts) => ActionResult;
  marketBuyUsed: (usedId: string) => ActionResult;
  marketRent: (typeId: string, tier: Tier, days: number) => ActionResult;
  marketLift: (optId: string, days: number) => ActionResult;
  marketVehicle: (vid: string, mode: 'NEW' | 'USED' | 'LEASE') => ActionResult;
  marketHygiene: (contractId: string, on: boolean) => ActionResult;
  /** v1.55 */ specChoose: (id: SpecId) => ActionResult; specDrop: (id: SpecId) => ActionResult; askUpsell: (contractId: string) => ActionResult;
  topUpLoad: () => ActionResult;
  upgradeVehicle: (id: string, up: UpgradeId) => ActionResult;
  sellVehicle: (id: string) => ActionResult;
  buyGear: (productId: string, packs: number, color?: ClothColor) => ActionResult;
  assignKit: (kitId: string, vehicleId: string | null, crewId?: string | null) => ActionResult;
  setVehGear: (vehicleId: string, kind: VehKind, ref: string, qty: number) => ActionResult; // v1.21
  fillVehGear: (vehicleId: string) => ActionResult;
  clearVehGear: (vehicleId: string) => ActionResult;
  /** v1.34: Fahrzeug-Inventar warten/ersetzen (eine Position) bzw. alles Verschlissene eines Fahrzeugs instand setzen */
  serviceVehGearItem: (vehicleId: string, kind: VehKind, ref: string, mode: 'MAINTAIN' | 'REPLACE') => ActionResult;
  serviceVehGear: (vehicleId: string) => ActionResult;
  topUpVehGear: (vehicleId: string) => ActionResult;
  subscribeGear: (productId: string, packs: number, every: number, color?: ClothColor, lock?: boolean) => ActionResult;
  updateSupply: (id: string, patch: { packs?: number; every?: number; paused?: boolean }) => ActionResult;
  cancelSupply: (id: string) => ActionResult;
  resolveRecall: (id: string, choice: RecallChoice) => ActionResult;
  answerFraud: (id: string, choice: FraudChoice) => ActionResult;
  trainFraud: () => ActionResult;
  buyFraudInsurance: () => ActionResult;
  giveRaise: (id: string, amount?: number) => ActionResult;
  setStaffRole: (id: string, role: StaffRole | null) => ActionResult;
  /** v1.52: Lager-Schwellen, Auto-Nachkauf, Direktkauf Chemie */ setStockRule: (kind: 'chem' | 'cloth', key: string, min: number) => ActionResult; setAutoRestock: (on: boolean) => ActionResult; buyChemDirect: (brandId: ChemicalBrandId, ph: PhGroup, packs: number) => ActionResult;
  /** v1.52: Wochentags-Rotation */ setRotation: (contractId: string, weekday: number, empId: string | null) => ActionResult; clearRotation: (contractId: string) => ActionResult;
  /** v1.52: Karriere-Leiter eine Stufe weiter (mit Undo) */ promoteStaff: (id: string) => ActionResult;
  talkToStaff: (id: string, topic: TalkTopic) => ActionResult;
  staffOp: <K extends StaffOpName>(op: K, ...args: StaffOpArgs<K>) => ActionResult;
  payBonus: (id: string, amount: number) => ActionResult;
  assignMentor: (id: string, mentorId: string | null) => ActionResult;
  reassignContract: (contractId: string, empId: string) => ActionResult;
  planContract: (p: import('../engine/dispatch').PlanInput) => ActionResult;
  setSubstitute: (contractId: string, day: number, empId: string | null) => ActionResult;
  /** v1.67: Notdienst/Vertretung direkt von der Karte besetzen (optional Übernahme aus einem Slot-Konflikt). */
  emergencyAssign: (contractId: string, day: number, empId: string, takeOver?: boolean) => ActionResult;
  /** v1.69.0: Objektlager – Chemie/Inventar/Geräte zwischen Hauptlager und Objekt verschieben. */
  objectStockMove: (contractId: string, kind: 'CHEM' | 'GEAR' | 'MACHINE', ref: string, qty: number, dir: 'TO' | 'FROM') => ActionResult;
  assignRecommendedKit: (contractId: string) => ActionResult;
  setContractMachine: (contractId: string, machineId: string | null) => ActionResult;
  founderLeave: (from: number, days: number) => ActionResult;
  cancelFounderLeave: () => ActionResult;
  unassignContract: (contractId: string) => ActionResult;
  cancelFraudInsurance: () => ActionResult;
  createCrew: (name: string) => ActionResult;
  deleteCrew: (id: string) => void;
  setCrewMember: (crewId: string, empId: string, on: boolean) => ActionResult;
  renameCrew: (crewId: string, name: string) => ActionResult;
  setCrewLeader: (crewId: string, empId: string | null) => ActionResult;
  assignCrewToContract: (contractId: string, crewId: string) => ActionResult;
  setCrewVehicle: (crewId: string, vehicleId: string | null) => ActionResult;
  answerTenderCounter: (choice: TenderCounterChoice) => ActionResult;
  sellFirm: (buyerId: string) => ActionResult;
  repayDebt: (amount: number) => ActionResult;
  setFounderFace: (face: FaceSpec) => void;
  setProtocol: (contractId: string, p: ProtocolId) => ActionResult;
  setRoomOrder: (contractId: string, order: string[] | null) => ActionResult;
  liveReorder: (contractId: string, done: number, remaining: string[]) => ActionResult; // v1.21
  microAct: (contractId: string, room: string, mode: MicroMode | null, done: number) => ActionResult; // v1.28
  liveReset: (contractId: string) => ActionResult;
  setClothPlan: (contractId: string, plan: 'WASCHEN' | 'NACHKAUFEN' | null) => ActionResult;
  answerRenewal: (renId: string, action: RenewalAction, counter?: RenewalCounter) => ActionResult;
  requestPriceAdjust: (contractId: string, pct: number, arg?: PriceArg) => ActionResult;
  rescueClient: (contractId: string, id: RescueId) => ActionResult;
  answerPriceCounter: (contractId: string, accept: boolean) => ActionResult;
  switchTax: (to: 'KLEINUNTERNEHMER' | 'REGELBESTEUERUNG') => ActionResult;
  worksAction: (id: WorksActionId) => ActionResult;
}
export type GameStore = GameData & GameActions;

/** v1.29: Log-Einträge sind Kopien (structuredClone) – neue Einträge per Schlüssel, nicht per Referenz erkennen. */
const logKey = (l: { day: number; type: string; text: string }) => `${l.day}|${l.type}|${l.text}`;
const newLogs = (log: GameData['log'], topKey: string | null) => { if (!topKey) return log; const i = log.findIndex((l) => logKey(l) === topKey); return i < 0 ? log : log.slice(0, i); };

const hasPc = (s: GameData) => !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC');

/** v1.62: Ersetzt den kompletten Spielzustand (replace statt merge) – Funktionen/Aktionen bleiben, jedes Daten-Feld (auch optionale) wird auf den Neustart-Zustand gesetzt. */
function wipeGame(): void {
  const st = useGameStore.getState() as unknown as Record<string, unknown>;
  const fns = Object.fromEntries(Object.entries(st).filter(([, v]) => typeof v === 'function'));
  useGameStore.setState({ ...fns, ...initialData() } as unknown as GameStore, true);
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...initialData(),

      startGame: (setup, modeId, extra) => {
        setup = { ...setup, legacy: pickBonuses(setup.legacy, 2) }; // v1.58: Prestige-Boni (leer = Klassik)
        const lf = legalOf(setup); setup = { ...setup, legalForm: lf, taxStatus: taxOfLegal(lf) }; // v1.37: Rechtsform bestimmt die Besteuerung
        const tier = CAPITAL_TIERS[setup.capitalTier];
        const sc = SCENARIOS[setup.scenarioId];
        wipeGame(); // v1.62: Neue Partie startet auf völlig leerem Spielzustand (kein Merge mit der alten)
        const base = initialData();
        const founder = founderAsEmployee(setup.founderName, setup.hasAusbildung, setup.hasExperience, setup.germanLevel !== 'A2_B1', qualOf(setup), setup.germanLevel === 'NATIVE');
        const upgrades = (setup.hqUpgrades ?? []) as HqUpgradeId[];
        const transport = setup.transport ?? 'PRIVAT_KOMBI';
        const used = CAR_DEALER_OFFERS[0];
        const fleet =
          transport === 'OEPNV' ? []
          : transport === 'GEBRAUCHT_KOMBI' ? [{ id: 'gebraucht', dealerName: used.dealerName, modelName: used.modelName, vehicleClass: used.vehicleClass, canCarryHeavyMachines: false, acquisitionType: 'BUY' as const, buyPrice: used.buyPrice, monthlyLease: 0, dailyFuel: used.dailyFuel, condition: used.initialCondition }]
          : [{ id: 'privat', dealerName: 'Privat', modelName: 'Privat-PKW (Kombi)', vehicleClass: 'KOMBI' as const, canCarryHeavyMachines: false, acquisitionType: 'BUY' as const, buyPrice: 0, monthlyLease: 0, dailyFuel: 12, condition: 60 }];
        // Cashflow-Krise: zwei offene Altforderungen, die erst später eingehen
        const invoices = setup.scenarioId === 'CASHFLOW_KRISE'
          ? [{ id: 'alt1', clientName: 'Altkunde Hausverwaltung Klar', amountNet: 1900, vatAmount: setup.taxStatus === 'REGELBESTEUERUNG' ? 361 : 0, dueDay: 14, segment: 'HAUSVERWALTUNG' as const }, { id: 'alt2', clientName: 'Altkunde Café Lindenhof', amountNet: 1200, vatAmount: setup.taxStatus === 'REGELBESTEUERUNG' ? 228 : 0, dueDay: 28, segment: 'KLEINGEWERBE' as const }]
          : [];
        set({
          ...base,
          setup,
          germany: initialGermany(setup.germanyMode ? 'DEUTSCHLAND' : 'STADT'), legal: initialLegal(), repPrivOff: trustOffsets(setup).priv, repBizOff: trustOffsets(setup).biz, repLog: [], repMark: undefined, repStart: { base: sc.reputation, qual: QUALS[qualOf(setup)].repDelta, qualId: QUALS[qualOf(setup)].id, priv: trustOffsets(setup).priv, biz: trustOffsets(setup).biz },
          hq: { hqDistrictId: setup.hqDistrictId, premiseType: setup.hqPremiseType, installedUpgrades: upgrades },
          cash: startingCash({ ...setup, transport, hqUpgrades: upgrades }),
          debt: sc.cashOverride ? 0 : tier.debt,
          reputation: clamp(sc.reputation + QUALS[qualOf(setup)].repDelta, 0, 100),
          employees: [founder],
          chemicals: (['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((ph) => ({ brandId: 'KIEFER' as ChemicalBrandId, phGroup: ph, litersRemaining: CHEM_STARTER_LITERS })),
          fleet, invoices, founderFace: setup.face ? normalizeFace(setup.face, setup.founderName, 34) : null,
          applicants: Array.from({ length: 5 }, () => generateApplicant(Math.random, 0)),
          offers: [generateStarterOffer(Math.random, setup.districts, 'HAUSHALT'), ...Array.from({ length: 4 }, () => generateOffer(Math.random, setup.districts, { unlocked: unlockedServices({ day: 1, reputation: 50, employees: [], crews: [] } as never), day: 1 })).map((o) => (isPublicTender(o) || o.isSubcontractFromCorp || o.areaM2 > 150 ? generateStarterOffer(Math.random, setup.districts, 'HAUSHALT') : o))],
          log: [{ day: 0, type: 'INFO', text: `${setup.companyName} startet in ${setup.cityName}. Viel Erfolg, ${setup.founderName}!` }],
        });
        if (modeId) { const d = cloneData(get() as GameData); initMode(d, modeId, Math.random); set(d); } // v1.14: Hardcore-Szenario / Objektleiter
        { const d = cloneData(get() as GameData); applyBonuses(d, pickBonuses(setup.legacy, 2)); if (extra?.quest && !modeId) startQuest(d, extra.quest); set(d); } // v1.58: Prestige-Boni + Szenario-Startlage
        { const d = get() as GameData; if (d.setup) { let lg = [] as GameData['ledger']; for (const o of openingLines(d.setup, d.cash)) lg = pushLedger(lg, 0, 'FRUEH', 'OPENING', o.amount, o.label); set({ ledger: lg }); } } // v1.62: Journal = Startkapital
        set({ monthStartCash: get().cash, monthOne: {}, monthCapex: 0, monthSonder: 0, areaSpent: 0 }); // v1.30: Start der Monats-Überleitung
      },
      finishMode: (choice, style) => {
        const before = get() as GameData; const d = cloneData(before); const res = finishModeEngine(d, choice, Math.random, style);
        if (res.ok) {
          set(d); const f = d.career?.final; if (f && f.choice !== 'FREE') { pushHall({ company: f.company, grade: f.grade, score: f.score, day: f.day, choice: f.choice, kind: 'KARRIERE' }); announceHall(); }
          const m0 = before.mode; if (m0 && m0.status === 'WON' && m0.id !== 'OBJEKTLEITER' && !m0.acknowledged) { // v1.21: Hardcore-Szenario gewonnen → Eintrag
            const sc = modeScore({ cash: before.cash, reputation: before.reputation, contracts: before.contracts.length, staff: before.employees.filter((e) => e.employmentType !== 'INHABER').length, days: (m0.endDay ?? before.day) - m0.startDay });
            pushHall({ company: before.setup?.companyName ?? 'Meine Firma', grade: sc.grade, score: sc.score, day: m0.endDay ?? before.day, choice: m0.id, kind: 'HARDCORE' }); announceHall();
          }
        }
        return res.ok ? ok(res.message) : fail(res.message);
      },
      buyBundle: (id) => {
        const s = get() as GameData; const b = BUNDLES.find((x) => x.id === id); if (!b) return fail('Unbekanntes Paket.');
        const od = bundleOrder(s, b); if (!od.ok) return fail(od.reason ?? 'Paket nicht bestellbar.');
        const g = bossAllows(s, od.total); if (!g.ok) return fail(g.message);
        const d = cloneData(s); const label = `Paket ${b.label} (−${Math.round(b.discount * 100)} %)`;
        { let ls = d.liveSuppliers; for (const id2 of b.machines) { const m2 = machineById(d, id2); if (m2) ls = addSale(ls, 'MACHINE', m2.brand as string, machinePrice(d, id2) * (1 - b.discount)); } for (const c2 of b.chems) ls = addSale(ls, 'CHEMICAL', c2.brandId, chemPrice10L(d, c2.brandId) * c2.packs * (1 - b.discount)); d.liveSuppliers = ls; }
        d.cash -= od.total; supplyNote(d, od.chemCost); areaNote(d, od.machinesCost); capexNote(d, od.machinesCost);
        d.ledger = pushLedger(d.ledger, d.day, d.shift, 'MACHINES', -od.machinesCost, `${label}: Geräte`); d.ledger = pushLedger(d.ledger, d.day, d.shift, 'CHEMICALS', -od.chemCost, `${label}: Chemie`);
        const kitMachines: string[] = [];
        for (const id2 of b.machines) { const m = machineById(d, id2); if (m) { const nid = pureId('mach', `${d.day}|${b.id}|${id2}|${d.machines.length}`, d.machines.map((x) => x.id)); kitMachines.push(nid); d.machines.push({ ...m, id: nid, condition: 100, brokenDown: false }); } }
        d.kits = [...(d.kits ?? []), newKit(pureId('kit', `${d.day}|${b.id}|${(d.kits ?? []).length}`, (d.kits ?? []).map((k) => k.id)), b.id, d.day, kitMachines)]; // v1.15: Paket → Fuhrpark zuordnen
        for (const c of b.chems) { const ex = d.chemicals.find((x) => x.brandId === c.brandId && x.phGroup === c.phGroup); if (ex) ex.litersRemaining = Math.round((ex.litersRemaining + c.packs * 10) * 100) / 100; else d.chemicals.push({ brandId: c.brandId, phGroup: c.phGroup, litersRemaining: c.packs * 10 }); }
        set(d); return ok(`${b.label}: ${b.machines.length} Geräte + ${od.liters} L Chemie für ${od.total} € – du sparst ${od.saved} €.`);
      },
      openBranch: (cityId) => { const d = cloneData(get() as GameData); const r = openBranchE(d, cityId); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      hireBranchStaff: (id) => { const d = cloneData(get() as GameData); const r = hireBranchStaffE(d, id); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      closeBranch: (id) => { const d = cloneData(get() as GameData); const r = closeBranchE(d, id); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      setActiveCity: (where) => { const d = cloneData(get() as GameData); setActiveCityE(d, where); set({ germany: d.germany }); },
      setGermanyMode: (mode) => { const d = cloneData(get() as GameData); germanyOf(d).mode = mode; set({ germany: d.germany }); },
      answerDirect: (id, takeIt) => { const d = cloneData(get() as GameData); const r = answerDirectE(d, id, takeIt); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      acquireFirm: (id) => { const res = acquireWorldFirm(get() as GameData, id, Math.random); if (res.ok) set(res.state); return res.ok ? ok(res.message) : fail(res.message); },
      resetGame: () => wipeGame(), // v1.62: Ersetzen statt Mischen – keine Reste der alten Partie

      advanceShifts: (n) => {
        let s = { ...(get() as GameData), guidance: useSettingsStore.getState().guidance }; // Einsteiger-Stufe in den Zustand spiegeln (steuert Nachrichten)
        const start = s; let done = 0;
        for (let i = 0; i < n && !s.gameOver; i++) {
          const before = { ev: s.events.length, poach: s.poaching.length, zus: s.zusatz.length, logTop: s.log.length ? logKey(s.log[0]) : null, won: !!s.victory };
          s = advanceShift(s); done += 1;
          // Automatisch anhalten, wenn der Spieler reagieren muss (nur bei Mehrfach-Vorlauf)
          if (n > 1 && (s.events.length > before.ev || s.poaching.length > before.poach || s.zusatz.length > before.zus || (!before.won && !!s.victory) || newLogs(s.log, before.logTop).some((l) => l.type === 'DANGER'))) break;
        }
        if (done) s = { ...s, summary: summarize(start, s, done) }; // v1.26: Bilanz des Vorlaufs
        set(s);
      },
      advanceDays: (n) => {
        let s = { ...(get() as GameData), guidance: useSettingsStore.getState().guidance };
        const start = s; let done = 0;
        for (let i = 0; i < n && !s.gameOver; i++) {
          const before = { ev: s.events.length, poach: s.poaching.length, zus: s.zusatz.length, logTop: s.log.length ? logKey(s.log[0]) : null, won: !!s.victory };
          let guard = 0;
          do { s = advanceShift(s); done += 1; guard += 1; } while (!s.gameOver && s.shift !== 'FRUEH' && guard < SHIFTS.length + 1); // bis der Tag gewechselt hat (auch aus alten Ständen mitten im Tag)
          if (n > 1 && (s.events.length > before.ev || s.poaching.length > before.poach || s.zusatz.length > before.zus || (!before.won && !!s.victory) || newLogs(s.log, before.logTop).some((l) => l.type === 'DANGER'))) break;
        }
        if (done) s = { ...s, summary: summarize(start, s, done) };
        set(s);
      },

      resolveMessage: (id, actionId) => {
        const res = resolveMessage(get() as GameData, id, actionId, Math.random);
        if (res.ok) set(res.state);
        return res.ok ? ok(res.message) : fail(res.message);
      },
      markCommsRead: () => { const s = get() as GameData; const n = markRead(s); if (n !== s) set({ comms: n.comms }); },
      bookCourse: (empId, courseId, startDay) => {
        const d = cloneData(get() as GameData); const res = bookCourseChecked(d, empId, courseId, startDay);
        if (res.ok) set(d);
        return res.ok ? ok(res.message) : fail(res.message);
      },
      cancelCourse: (id) => {
        const res = cancelCourse(get() as GameData, id);
        if (res.ok) set(res.state);
        return res.ok ? ok(res.message) : fail(res.message);
      },
      negotiatePartner: (firmId, o, round) => { const x = cloneData(get() as unknown as GameData); const r = negotiatePartner(x, firmId, o, round); set({ subContracts: x.subContracts, partnerDeals: x.partnerDeals, partnerLock: x.partnerLock, world: x.world }); return r; },
      requestAid: (firmId) => {
        const res = requestAid(get() as GameData, firmId);
        if (res.ok) set(res.state);
        return res.ok ? ok(res.message) : fail(res.message);
      },

      acceptChallenge: () => { const d = cloneData(get() as GameData); const res = acceptChallengeEngine(d, (c) => chemLitersNeeded(d, c.offer, c.selectedBrand)); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      skipChallenge: () => { const d = cloneData(get() as GameData); const res = skipChallengeEngine(d); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      askPeer: (peerId) => { const d = cloneData(get() as GameData); const res = askPeerAid(d, peerId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      resolveEvent: (eventId, optionId) => {
        const res = resolveEvent(get() as GameData, eventId, optionId, Math.random);
        if (res.ok) set(res.state);
        return res.ok ? ok(res.message) : fail(res.message);
      },

      hireApplicant: (id, type, form) => {
        const s = get();
        const a = s.applicants.find((x) => x.id === id);
        if (!a) return fail('Bewerber nicht mehr verfügbar.');
        if (s.employees.length >= 12) return fail('Maximal 12 Mitarbeiter in dieser Version.');
        let emp = applicantToEmployee(a, type);
        let pool = s.cityWorkers;
        if (a.cityWorkerId) { const h = hireFromCity(s.cityWorkers, a, emp, s.setup?.companyName ?? 'Eigene Firma', s.day); emp = h.emp; pool = h.workers; } else if (a.history) emp = { ...emp, history: a.history };
        { const mm = hireMismatch(a, emp.employmentType as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT'); if (mm.level !== 'NONE') { emp.morale = Math.max(0, emp.morale + mm.morale); emp.loyalty = Math.max(0, emp.loyalty + mm.loyalty); } } // v1.50: abweichende Beschäftigungsart wirkt auf Start-Moral/Treue
        if (form === 'WERKSTUDENT') emp.form = 'WERKSTUDENT'; // v1.56: Werkstudent (≤ 20 h/Wo.)
        { const dd = cloneData(s as GameData); onHire(dd, a, emp); } // v1.56: Zuschuss/Prämie/LG aus dem Kanal
        emp.hourlyGross = Math.max(emp.hourlyGross, minWageOf(s)); // v1.45: Branchenmindestlohn
        if (s.union?.wageBonus) emp.hourlyGross = Math.round((emp.hourlyGross + s.union.wageBonus) * 100) / 100; // v1.7: geltender Haustarif-Zuschlag
        set({ cityWorkers: pool, employees: [...s.employees, emp], applicants: s.applicants.filter((x) => x.id !== id), log: [{ day: s.day, type: 'SUCCESS' as const, text: `${emp.name} eingestellt (${emp.employmentType}).` }, ...s.log].slice(0, 120) });
        return ok(`${emp.name} eingestellt.`);
      },
      startSearch: (channel, tier, track) => { const d = cloneData(get() as GameData); const r = startSearch(d, channel, tier, track); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      bookZeitarbeit: (cid) => { const d = cloneData(get() as GameData); const r = bookZeitarbeit(d, cid); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      raiseLg: (empId, to) => { const d = cloneData(get() as GameData); const r = raiseLg(d, empId, to); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      setDiffPay: (on) => set((s) => ({ labor: { ...laborOf(s as GameData), diffPay: on } })),
      hireTrainee: (aid) => { const d = cloneData(get() as GameData); const a = d.applicants.find((x) => x.id === aid); if (!a) return fail('Bewerber nicht mehr verfügbar.'); const r = hireTrainee(d, a); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      eqToAzubi: (empId) => { const d = cloneData(get() as GameData); const r = eqToAzubi(d, empId); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      openOutpost: (districtId, managerId) => { const d = cloneData(get() as GameData); d.guidance = useSettingsStore.getState().guidance; const r = openOutpost(d, districtId, managerId); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      closeOutpost: (id) => { const d = cloneData(get() as GameData); const r = closeOutpost(d, id, closeFits(d, id)); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      launchCampaign: (id, target) => { const d = cloneData(get() as GameData); d.guidance = useSettingsStore.getState().guidance; const r = launchCampaign(d, id, target); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      stopCampaign: (cid) => { const d = cloneData(get() as GameData); const r = stopCampaign(d, cid); if (r.ok) set(d); return r.ok ? ok(r.message) : fail(r.message); },
      rejectApplicant: (id) => set((s) => ({ applicants: s.applicants.filter((a) => a.id !== id) })),
      declineOffer: (offerId) => {
        const s = get(); const o = s.offers.find((x) => x.id === offerId); if (!o) return fail('Anfrage nicht mehr offen.');
        if (s.tender?.offer?.id === offerId) return fail('Für diese Anfrage läuft gerade eine Ausschreibung.');
        const gone = { id: o.id, clientName: o.clientName, title: o.title, day: s.day, reason: 'DECLINED' as const, note: 'Von dir abgelehnt', offer: o };
        set({ offers: s.offers.filter((x) => x.id !== offerId), offerGone: [gone, ...(s.offerGone ?? [])].slice(0, 8), log: [{ day: s.day, type: 'INFO' as const, text: `Anfrage von ${o.clientName} abgelehnt.` }, ...s.log].slice(0, 120) });
        return ok(`${o.clientName}: Anfrage abgelehnt – bis zum Tagesende rückgängig machbar.`);
      },
      restoreOffer: (goneId) => {
        const s = get(); const g = (s.offerGone ?? []).find((x) => x.id === goneId && x.reason === 'DECLINED'); if (!g?.offer) return fail('Nicht wiederherstellbar.');
        if (g.day !== s.day) return fail('Rückgängig nur am selben Tag möglich.');
        if (s.offers.some((x) => x.id === g.id)) return fail('Die Anfrage ist bereits offen.');
        set({ offers: [g.offer, ...s.offers], offerGone: (s.offerGone ?? []).filter((x) => x.id !== goneId) });
        return ok(`${g.clientName}: Anfrage wieder offen.`);
      },
      signSubContract: (firmId) => { const x = cloneData(get() as unknown as GameData); const r = signSubContract(x, firmId); if (r.ok) set({ subContracts: x.subContracts }); return r; },
      cancelSubContract: (firmId) => { const x = cloneData(get() as unknown as GameData); const r = cancelSubContract(x, firmId); if (r.ok) set({ subContracts: x.subContracts }); return r; },
      reOffer: () => {
        const s = get(); const ro = s.retryOffer; if (!ro) return fail('Kein abgelehntes Angebot zum erneuten Anbieten.');
        const left = ro.offer.expiresInDays - (s.day - ro.day);
        if (left < 1) { set({ retryOffer: undefined }); return fail('Die Frist der Anfrage ist abgelaufen.'); }
        if (s.offers.some((o) => o.id === ro.offer.id)) return fail('Die Anfrage ist bereits offen.');
        set({ offers: [{ ...ro.offer, expiresInDays: left, retried: true, retryPrev: ro.prevRate }, ...s.offers], retryOffer: undefined, lastReject: undefined });
        return ok(`${ro.offer.clientName}: Anfrage wieder offen (noch ${left} Tage). Ein zweiter Versuch ist nur einmal möglich – komm dem Kunden preislich entgegen (≥ 3 % unter ${ro.prevRate.toFixed(2).replace('.', ',')} €/h).`);
      },
      submitBid: (b) => {
        const s = get();
        if (!s.setup || !s.hq) return fail('Kein Spiel aktiv.');
        const offer0 = s.offers.find((o) => o.id === b.offerId);
        if (!offer0) return fail('Angebot abgelaufen.');
        const offer = withOptions(offer0, b.options); // v1.8: Checkliste (Optionen) wirkt auf Stunden, Chemie, Preis, Lärmgrenze
        const blk = tplBlock(s as unknown as GameData, offer); if (blk) return fail(blk); // v1.55: strenge Vorlagen brauchen Pflichtausstattung
        if (isPublicTender(offer)) return fail('Öffentliche Ausschreibung: bitte „Ausschreibung starten“ (3 Runden) nutzen.');
        const pkg = PRICING_PACKAGES[b.pricingPackage];
        const days = offer.frequencyPerWeek === 0 ? [] : defaultScheduleDays(offer.frequencyPerWeek);
        const ph = b.phGroup ?? recommendedPh(offer.surface);
        const err = validateAssignment(s, offer, { employeeId: b.employeeId, machineId: b.machineId ?? null, partnerId: b.partnerId, brandId: b.brandId, pricingPackage: b.pricingPackage, scheduledDays: days, unassigned: !!b.plan && !b.employeeId });
        if (err) return fail(err);
        if (b.partnerId && !hasSubContract(s, b.partnerId)) return fail('Noch kein Subunternehmer-Vertrag mit diesem Partner – bitte zuerst unter Büro → Verwaltung → Partner abschließen.');

        const district = distOf(s.setup, offer.districtId);
        const market = marketRate(offer, district) * rateIdx(s);
        // Subunternehmer-Auftrag eines Konzerns: Festpreis mit Konzern-Abzug, keine Konkurrenz
        const corpCut = liveCompetitor(s, 'c7')?.subcontractorCutPercent ?? 20;
        const rate = offer.isSubcontractFromCorp ? Math.round(market * (1 - corpCut / 100) * 100) / 100 : Math.round(b.hourlyRateNet * pkg.rateMult * optionPriceFactor(offer.options) * 100) / 100;
        const refMarket = market * (offer.isUrgentNotdienst ? pkg.rateMult : 1); // v1.49: Vergleichsbasis Notdienst = Express-Marktpreis
        const partner = b.partnerId ? liveCompetitor(s, b.partnerId) : undefined;
        const partnerNet = partner ? 1 - firmSubCut(s, partner.id) / 100 : 1;
        if (partner && rate * partnerNet < market * 0.4) return fail('Nach Partner-Abzug bleibt kaum Marge.');
        const q = quoteOffer(s, offer0, { empId: b.employeeId, partnerId: b.partnerId, machineId: b.machineId ?? null, brandId: b.brandId, ph, rate: b.hourlyRateNet, pkg: b.pricingPackage, options: (b.options ?? []) as never, plan: b.plan });
        const p = q.winProb ?? quickBidWinProbability(s, offer, rate, partner);
        const remaining = s.offers.filter((o) => o.id !== offer.id);
        if (!chance(Math.random, p)) {
          // v1.63: Nachverhandlung statt sofortiger Absage, wenn der Preis nur moderat über der Schmerzgrenze liegt
          const nego = maybeNegotiate(s, offer, { pricingPackage: b.pricingPackage, brandId: b.brandId, phGroup: ph, employeeId: b.employeeId, machineId: b.machineId ?? null, scheduledDays: days, partnerId: b.partnerId, plan: b.plan && q ? { ...b.plan, promisedHours: q.personHours, onSiteHours: q.onSiteHours } : undefined }, rate, refMarket, p);
          if (nego) {
            set({ offers: remaining, counters: [...(s.counters ?? []), nego], log: [{ day: s.day, type: 'INFO' as const, text: `🤝 ${offer.clientName}: Nachverhandlung – Gegenvorschlag ${(nego.originalRate * (1 - nego.discountPct / 100)).toFixed(2)} €/h (−${nego.discountPct} %).` }, ...s.log].slice(0, 120) });
            return ok(`🤝 ${offer.clientName} will nachverhandeln – antworte im Bereich „Gegenangebote“.`);
          }
          // v1.47: Absage mit Begründung (Preis, Konkurrenz, Ruf, Zahlungsziel) statt nur Logzeile
          const ratio = rate / refMarket; const rv = rivalRates(s, offer0, 0)[0]; const rep = offer.segment === 'PRIVAT' ? s.repPrivOff ?? 0 : s.repBizOff ?? 0;
          const reasons: string[] = [];
          if (ratio > 1.04) reasons.push(`Dein Preis (${rate.toFixed(2)} €/h) liegt ${Math.round((ratio - 1) * 100)} % über dem Markt (${refMarket.toFixed(2)} €/h).`);
          if (rv && rv.rate < rate) reasons.push(`${rv.name} war mit ${rv.rate.toFixed(2)} €/h günstiger.`);
          if (rep < -5 || s.reputation < 45) reasons.push(`Deine Reputation (${Math.round(s.reputation)}) ist noch niedrig – Kunden zögern bei neuen Anbietern.`);
          if (offer.paymentTermDays >= 30) reasons.push(`Langes Zahlungsziel (${offer.paymentTermDays} Tage) macht das Angebot für dich weniger attraktiv.`);
          if (!reasons.length) reasons.push('Bei dieser Chance war es Pech: Ein anderer Anbieter wirkte überzeugender. Ein Versuch mit etwas niedrigerem Preis lohnt sich.');
          const gone = { id: offer.id, clientName: offer.clientName, title: offer.title, day: s.day, reason: 'LOST' as const, note: reasons[0] };
          set({ offers: remaining, retryOffer: offer0.retried ? undefined : { offer: offer0, prevRate: rate, day: s.day }, offerGone: [gone, ...(s.offerGone ?? [])].slice(0, 8), lastReject: { clientName: offer.clientName, title: offer.title, day: s.day, ownRate: rate, market: refMarket, rival: rv ? { name: rv.name, rate: rv.rate } : undefined, winPct: Math.round(p * 100), reasons, rangeMin: Math.round(refMarket * 0.9 * 100) / 100, rangeMax: Math.round(refMarket * 100) / 100 }, log: [{ day: s.day, type: 'WARNING' as const, text: `${offer.clientName} wählt die Konkurrenz (Angebot ${rate.toFixed(2)} €/h, Markt ${market.toFixed(2)} €/h).` }, ...s.log].slice(0, 120) });
          return fail(`Absage von ${offer.clientName}: ${reasons[0]}`);
        }
        const assignment = { pricingPackage: b.pricingPackage, brandId: b.brandId, phGroup: ph, employeeId: b.employeeId, machineId: b.machineId ?? null, scheduledDays: days, partnerId: b.partnerId, plan: b.plan && q ? { ...b.plan, promisedHours: q.personHours, onSiteHours: q.onSiteHours } : undefined };
        // v1.4: Kunde kann nachverhandeln (Gegenangebot) – Entscheidung im Aufträge-Tab
        const counter = maybeCounter(s, offer, assignment, rate, refMarket, Math.random);
        if (counter) {
          set({ offers: remaining, counters: [...(s.counters ?? []), counter], log: [{ day: s.day, type: 'INFO' as const, text: `🤝 ${offer.clientName} macht ein Gegenangebot (${counter.kind === 'PRICE' ? `−${counter.discountPct} % Preis` : counter.kind === 'DEEP_CLEAN' ? 'Gratis-Grundreinigung' : 'Gratis-Qualitätskontrolle'}).` }, ...s.log].slice(0, 120) });
          return ok(`🤝 ${offer.clientName} will nachverhandeln – antworte im Bereich „Gegenangebote“.`);
        }
        set({ ...signQuickBid(s, offer, assignment, { rate }), ...(offer.upsell ? { spec: { ...specOf(s), upsellWon: specOf(s).upsellWon + 1, upsellRes: { ...(specOf(s).upsellRes ?? {}), [offer.upsell]: { day: s.day, st: 'ACCEPTED' as const } } } } : {}) });
        return ok(`Zuschlag! ${offer.title}`);
      },
      resolveCounter: (id, choice) => {
        const res = resolveCounter(get(), id, choice, Math.random);
        if ('error' in res) return fail(res.error);
        set(res.state);
        return res.signed ? ok(res.message) : fail(res.message);
      },

      startTender: (b) => {
        const s = get();
        const offer0 = s.offers.find((o) => o.id === b.offerId);
        if (!offer0) return fail('Angebot abgelaufen.');
        const offer = withOptions(offer0, b.options);
        if (s.tender) return fail('Es läuft bereits eine Ausschreibung.');
        const blk = tplBlock(s as unknown as GameData, offer); if (blk) return fail(blk); // v1.55
        if (b.partnerId && !hasSubContract(s, b.partnerId)) return fail('Noch kein Subunternehmer-Vertrag mit diesem Partner – bitte zuerst unter Büro → Verwaltung → Partner abschließen.');
        const days = offer.frequencyPerWeek === 0 ? [] : defaultScheduleDays(offer.frequencyPerWeek);
        const res = startTender(s, offer, { pricingPackage: b.pricingPackage, hourlyRateNet: b.hourlyRateNet, brandId: b.brandId, phGroup: b.phGroup ?? recommendedPh(offer.surface), employeeId: b.employeeId, machineId: b.machineId ?? null, scheduledDays: days, qualityBonus: !!b.qualityBonus, freeDeepClean: !!b.freeDeepClean, partnerId: b.partnerId , plan: b.plan}, Math.random);
        if ('error' in res) return fail(res.error);
        set({ tender: res.session });
        return ok('Ausschreibung eröffnet – Runde 1.');
      },
      advanceTender: (update) => {
        const s = get();
        if (!s.tender) return fail('Keine Ausschreibung aktiv.');
        if (s.tender.counter) return fail('Beantworte zuerst das Gegenangebot der Vergabestelle.');
        const step = advanceTender(s, s.tender, update, Math.random);
        if (!step.result) { set({ tender: step.session }); return ok(`Runde ${step.session.round}.`); }
        set(applyTenderOutcome(s, step.session, step.result));
        return step.result.won ? ok(step.result.message) : fail(step.result.message);
      },
      abortTender: () => set((s) => ({ tender: null, log: s.tender ? [{ day: s.day, type: 'WARNING' as const, text: `Ausschreibung ${s.tender.offer.title} zurückgezogen.` }, ...s.log].slice(0, 120) : s.log })),

      buyChemicals: (brandId, phGroup, packs) => {
        const s = get();
        const brand = CHEMICAL_BY_ID[brandId];
        const n = Math.max(1, Math.floor(packs));
        if (chemClosed(s, brandId)) return fail(`${brand.name}: Der Anbieter ist insolvent – derzeit nicht bestellbar.`);
        if (isShort(s, brandId)) return fail(`${brand.name} ist derzeit nicht lieferbar (Lieferengpass).`);
        const od = chemOrder(s as GameData, brandId, n); const cost = od.total;
        const gb = bossAllows(s as GameData, cost); if (!gb.ok) return fail(gb.message);
        if (!od.fitsStorage) return fail(`Zu wenig Lagerplatz: ${od.room.toFixed(0)} L frei (Kapazität ${od.cap} L). Bestelle weniger oder baue das Lager aus (Stadtplan → Ausbau: Regale, Gefahrstoffschrank; größerer Standort; Stützpunkt).`);
        if (s.cash < cost) return fail('Nicht genug Geld.');
        const liters = n * 10;
        const has = s.chemicals.some((c) => c.brandId === brandId && c.phGroup === phGroup);
        set({
          liveSuppliers: addSale(s.liveSuppliers, 'CHEMICAL', brandId, cost),
          cash: s.cash - cost, monthSupplies: s.monthSupplies + cost, areaSpent: s.boss ? (s.areaSpent ?? 0) + cost : s.areaSpent, ledger: pushLedger(s.ledger, s.day, s.shift, 'CHEMICALS', -cost, od.pct ? `Chemie ${brand.name} ${n}×10 L (−${Math.round(od.pct * 100)} % Mengenrabatt)` : undefined),
          chemicals: has ? s.chemicals.map((c) => (c.brandId === brandId && c.phGroup === phGroup ? { ...c, litersRemaining: Math.round((c.litersRemaining + liters) * 100) / 100 } : c)) : [...s.chemicals, { brandId, phGroup, litersRemaining: liters }],
        });
        return ok(`${liters} L ${brand.name} (${phGroup}) für ${cost} € gekauft${od.saved > 0 ? ` – du sparst ${od.saved} € (Mengenrabatt ${Math.round(od.pct * 100)} %)` : ''}.`);
      },
      buyMachine: (catalogId, qty = 1) => {
        const s = get(); const n = Math.max(1, Math.floor(qty));
        const m = machineById(s, catalogId);
        if (!m) return fail('Unbekanntes Gerät.');
        if (machineClosed(s, catalogId)) return fail(`${m.name}: Der Hersteller ist insolvent – derzeit nicht bestellbar.`);
        if (isShort(s, catalogId)) return fail(`${m.name} ist derzeit nicht lieferbar (Lieferengpass).`);
        const od = machineOrder(s as GameData, catalogId, n); const price = od.total;
        const gb = bossAllows(s as GameData, price); if (!gb.ok) return fail(gb.message);
        if (!od.fitsSlots) return fail(`Zu wenig Stellplätze: ${od.freeSlots} frei (Lager ${od.slots}). Bestelle weniger oder verkaufe alte Geräte.`);
        if (s.cash < price) return fail('Nicht genug Geld.');
        const taken = new Set(s.machines.map((x) => x.id)); const fresh = Array.from({ length: n }, (_, k) => { const id = pureId('mach', `${s.day}|${m.id}|${s.machines.length + k}`, taken); taken.add(id); return { ...m, id, condition: 100, brokenDown: false }; });
        set({ liveSuppliers: addSale(s.liveSuppliers, 'MACHINE', m.brand as string, price), cash: s.cash - price, areaSpent: s.boss ? (s.areaSpent ?? 0) + price : s.areaSpent, monthCapex: (s.monthCapex ?? 0) + price, ledger: pushLedger(s.ledger, s.day, s.shift, 'MACHINES', -price, n > 1 ? `${n}× ${m.name} (−${Math.round(od.pct * 100)} % Mengenrabatt)` : undefined), machines: [...s.machines, ...fresh] });
        return ok(n > 1 ? `${n}× ${m.name} für ${price} € gekauft – du sparst ${od.saved} € (Mengenrabatt ${Math.round(od.pct * 100)} %).` : `${m.name} gekauft.`);
      },
      repairMachine: (id) => {
        const s = get(); const m = s.machines.find((x) => x.id === id); if (!m) return fail('Gerät nicht gefunden.');
        const gb = bossAllows(s as GameData, machineCost(m)); if (!gb.ok) return fail(gb.message);
        const d = cloneData(s as GameData); const res = serviceMachineEngine(d, id); if (!res.ok) return fail(res.message);
        set(d); return ok(res.message);
      },
      sellMachine: (id) => {
        const s = get();
        if (s.boss) return fail(BOSS_LOCK);
        const m = s.machines.find((x) => x.id === id);
        if (!m) return fail('Gerät nicht gefunden.');
        const value = Math.round(m.price * 0.5 * (m.condition / 100));
        set({ cash: s.cash + value, monthCapex: (s.monthCapex ?? 0) - value, ledger: pushLedger(s.ledger, s.day, s.shift, 'ASSET_SALE', value), machines: s.machines.filter((x) => x.id !== id), contracts: s.contracts.map((c) => (c.assignedMachineId === id ? { ...c, assignedMachineId: null } : c)) });
        return ok(`${m.name} für ${value} € verkauft.`);
      },
      buyFirm: (id) => {
        const s = get(); if (s.boss) return fail('Als Objektleiter kannst du keine Firmen übernehmen.');
        const chk = checkBuyout(s, id);
        if (!chk.ok) return fail(chk.reason);
        set(applyBuyout(s, id));
        return ok('Übernahme abgeschlossen.');
      },

      cancelContract: (id) => set((s) => { const d = { ...s, contracts: s.contracts.filter((c) => c.id !== id), reputation: clamp(s.reputation - 0.5, 0, 100) } as GameData; pruneOrphans(d); return d; }), // v1.49: hängende Ereignisse/Pläne mit entfernen

      acceptZusatz: (id) => {
        const s = get();
        const z = s.zusatz.find((x) => x.id === id);
        if (!z) return fail('Abgelaufen.');
        const c = s.contracts.find((x) => x.id === z.contractId);
        const emp = s.employees.find((e) => e.id === c?.assignedEmployeeId);
        if (!emp) return fail('Kein zugewiesener Mitarbeiter.');
        const wage = z.hoursNeeded * emp.hourlyGross;
        const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? z.payoutNet * 0.19 : 0;
        set({
          zusatz: s.zusatz.filter((x) => x.id !== id),
          invoices: [...s.invoices, { id: pureId('inv', `${s.day}|${z.id}`, s.invoices.map((x) => x.id)), clientName: z.clientName, amountNet: z.payoutNet, vatAmount: Math.round(vat * 100) / 100, dueDay: s.day + 14, segment: c!.offer.segment, cat: 'ZUSATZ' as const }],
          employees: s.employees.map((e) => (e.id === emp.id ? { ...e, monthlyEarningsGross: e.monthlyEarningsGross + wage, monthlyHoursWorked: e.monthlyHoursWorked + z.hoursNeeded, exhaustion: clamp(e.exhaustion + z.hoursNeeded * 3, 0, 100) } : e)),
          contracts: s.contracts.map((x) => (x.id === c!.id ? { ...x, clientLoyalty: clamp(x.clientLoyalty + 5, 0, 100) } : x)),
        });
        return ok(`Zusatzauftrag erledigt: +${z.payoutNet} € netto.`);
      },
      respondPoaching: (id, counter) => {
        const s = get();
        const p = s.poaching.find((x) => x.id === id);
        if (!p) return;
        if (counter) {
          set({
            poaching: s.poaching.filter((x) => x.id !== id),
            contracts: s.contracts.map((c) => (c.id === p.contractId ? { ...c, agreedHourlyRateNet: Math.round(c.agreedHourlyRateNet * (1 - p.discountOfferedPercent / 100) * 100) / 100, clientLoyalty: clamp(c.clientLoyalty + 25, 0, 100) } : c)),
          });
        } else {
          set({ poaching: s.poaching.filter((x) => x.id !== id), contracts: s.contracts.filter((c) => c.id !== p.contractId) });
        }
      },

      toggleMarketing: (id) => {
        const s = get();
        if (!hasPc(s)) return fail('Baue zuerst „Besprechungsraum & Büro-PC“ am Standort aus.');
        set({ marketing: s.marketing.map((m) => (m.id === id ? { ...m, active: !m.active } : m)) });
        return ok('Kampagne umgeschaltet.');
      },
      hireOffice: (id) => {
        const s = get();
        if (!hasPc(s)) return fail('Büro-PC fehlt.');
        const c = OFFICE_STAFF_CANDIDATES.find((x) => x.id === id);
        if (!c || s.officeStaff.some((o) => o.id === id)) return fail('Nicht verfügbar.');
        set({ officeStaff: [...s.officeStaff, c] });
        return ok(`${c.name} eingestellt.`);
      },
      setRouteMode: (routeMode) => set({ routeMode }),
      moveStop: (contractId, dir) => set((s) => {
        // Reihenfolge der Tour der Schicht dieses Vertrags (Tag = nächster Einsatz); getauscht wird in der globalen Reihenfolge
        const c = s.contracts.find((x) => x.id === contractId); if (!c) return {};
        const group = s.contracts.filter((x) => !x.subcontractedToPartner && x.offer.requiredShift === c.offer.requiredShift);
        const ids = planTour(s, group, 'MANUAL', s.routeOrder).order.map((x) => x.id);
        const i = ids.indexOf(contractId), j = i + dir; if (i < 0 || j < 0 || j >= ids.length) return {};
        [ids[i], ids[j]] = [ids[j], ids[i]];
        const rest = s.routeOrder.filter((id) => !ids.includes(id));
        return { routeOrder: [...rest, ...ids] };
      }),
      setPackMode: (packMode) => set({ packMode }),
      packAuto: () => {
        const d = cloneData(get() as GameData); if (!d.employees.length) return fail('Keine Mitarbeiter.');
        let loaded = 0, open = 0; d.loadouts = {};
        for (const v of d.fleet) { const r = autoLoadVehicle(d, v.id); loaded += r.report?.loaded ?? 0; open += r.report?.missing.length ?? 0; }
        for (const e of d.employees) { const r = autoLoadEmployee(d, e.id); loaded += r.report?.loaded ?? 0; open += r.report?.missing.length ?? 0; }
        set({ loadouts: d.loadouts });
        return open ? ok(`Gepackt (${loaded} Position(en)) – ${open} Teil(e) fehlen oder passen nicht (Lager/Kapazität).`) : ok(`Alles gepackt (${loaded} Position(en)).`);
      },
      addLoad: (holder, item) => { const d = cloneData(get() as GameData); const r = loadItemEngine(d, holder, item); if (!r.ok) return fail(r.message); set({ loadouts: d.loadouts }); return ok(r.message); },
      unloadItem: (holder, kind, ref, qty) => { const d = cloneData(get() as GameData); const r = unloadItemEngine(d, holder, kind, ref, qty); if (!r.ok) return fail(r.message); set({ loadouts: d.loadouts }); return ok(r.message); },
      moveLoad: (from, kind, ref, qty, to) => { const d = cloneData(get() as GameData); const r = moveItemEngine(d, from, kind, ref, qty, to); if (!r.ok) return fail(r.message); set({ loadouts: d.loadouts }); return ok(r.message); },
      autoLoad: (scope, id) => { const d = cloneData(get() as GameData); const r = scope === 'veh' ? autoLoadVehicle(d, id) : scope === 'emp' ? autoLoadEmployee(d, id) : autoLoadCrew(d, id); if (!r.ok) return fail(r.message); set({ loadouts: d.loadouts }); return ok(r.message); },
      removeLoad: (holder, index) => set((s) => ({ loadouts: { ...s.loadouts, [holder]: (s.loadouts[holder] ?? []).filter((_, i) => i !== index) } })),
      clearLoad: (holder) => set((s) => ({ loadouts: { ...s.loadouts, [holder]: [] } })),
      topUpLoad: () => {
        // Doch noch einpacken: ergänzt in Rucksack/Fahrzeug nur, was für die nächste Schicht fehlt (manueller Packmodus)
        const s = get(); const stops = shiftGear(s); if (!stops.length) return ok('Keine Einsätze in der nächsten Schicht.');
        const loads: Record<string, Loadout> = { ...s.loadouts }; let added = 0, left = 0;
        for (const g of stops) {
          if (!g.emp || !g.needs) continue;
          const bk = holderKey('emp', g.emp.id); const veh = g.vehicleId ? s.fleet.find((v) => v.id === g.vehicleId) ?? null : null; const ck = veh ? holderKey('veh', veh.id) : null;
          const pk = autoPack([g.needs], backpackCap(g.emp), veh ? vehicleCap(veh) : null, s.machines, loads[bk] ?? [], ck ? loads[ck] ?? [] : []);
          const before = missingItems(g.needs, loads[bk] ?? [], ck ? loads[ck] ?? [] : [], s.machines).length;
          loads[bk] = pk.body; if (ck) loads[ck] = pk.car;
          const after = missingItems(g.needs, pk.body, pk.car, s.machines).length; added += before - after; left += after;
        }
        set({ loadouts: loads });
        return left ? ok(`${added} Teil(e) ergänzt – ${left} passen nicht mehr hinein (Kapazität).`) : ok(added ? `${added} Teil(e) ergänzt – alles komplett.` : 'Nichts fehlt.');
      },
      marketOpen: () => { const d = cloneData(get() as GameData); ensureMarket(d); set({ bazaar: d.bazaar }); },
      supShopBuy: (lines, opts) => { const d = cloneData(get() as GameData); const r = buySupBatch(d, lines, opts); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      setSupSel: (cid, patch) => { const d = cloneData(get() as GameData); const r = setSupSelFn(d, cid, patch); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      chemShopBuy: (lines, opts) => { const d = cloneData(get() as GameData); const r = buyChemBatch(d, lines, opts); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      setChemProduct: (cid, key) => { const d = cloneData(get() as GameData); const r = setContractProduct(d, cid, key); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      marketBuy: (sup, id, pk, qty, opts) => { const d = cloneData(get() as GameData); const r = buyMarket(d, sup, id, pk, qty, opts); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      marketBuyUsed: (id) => { const d = cloneData(get() as GameData); const r = buyUsed(d, id); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      marketRent: (type, tier, days) => { const d = cloneData(get() as GameData); const r = rentMachine(d, type, tier, days); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      marketLift: (opt, days) => { const d = cloneData(get() as GameData); const r = rentLift(d, opt, days); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      marketVehicle: (vid, mode) => { const d = cloneData(get() as GameData); const r = buyMarketVehicle(d, vid, mode); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      askUpsell: (cid) => { const d = cloneData(get() as GameData); const r = askUpsell(d, cid); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      specChoose: (id) => { const d = cloneData(get() as GameData); const r = chooseSpec(d, id); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      specDrop: (id) => { const d = cloneData(get() as GameData); const r = dropSpec(d, id); set(d); return ok(r.message); },
      marketHygiene: (cid, on) => { const d = cloneData(get() as GameData); const r = setHygiene(d, cid, on); if (!r.ok) return fail(r.message); set(d); return ok(r.message); },
      serviceVehicle: (id) => {
        const s = get(); const v = s.fleet.find((x) => x.id === id); if (!v) return fail('Fahrzeug nicht gefunden.');
        { const ae = areaCheck(s as GameData, MAINT.vehicleCost); if (ae) return fail(ae); }
        const d = cloneData(s as GameData); const res = wartungVehicle(d, id); if (!res.ok) return fail(res.message);
        set(d); return ok(res.message);
      },

      upgradeVehicle: (id, up) => {
        const s = get(); const v = s.fleet.find((x) => x.id === id); if (!v) return fail('Fahrzeug nicht gefunden.');
        const def = UPGRADES[up]; if ((v.upgrades ?? []).includes(up)) return fail('Bereits eingebaut.'); const cost = upgradeCost(v, up);
        { const ae = areaCheck(s as GameData, cost); if (ae) return fail(ae); }
        set({ cash: s.cash - cost, areaSpent: s.boss ? (s.areaSpent ?? 0) + cost : s.areaSpent, monthCapex: (s.monthCapex ?? 0) + cost, ledger: pushLedger(s.ledger, s.day, s.shift, 'VEHICLES', -cost, `${def.label} (${v.modelName})`), fleet: s.fleet.map((x) => (x.id === id ? { ...x, upgrades: [...(x.upgrades ?? []), up] } : x)) });
        return ok(`${def.icon} ${def.label} in ${v.modelName} eingebaut: ${def.desc}.`);
      },
      buyGear: (productId, packs, color) => {
        const s = get() as GameData; const od = gearOrder(s, productId, packs); const g = bossAllows(s, od.total); if (od.ok && !g.ok) return fail(g.message);
        const d = cloneData(s); const res = buyGearEngine(d, productId, packs, color, (cat, amount, label) => { d.ledger = pushLedger(d.ledger, d.day, d.shift, cat, amount, label); });
        if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message);
      },
      subscribeGear: (productId, packs, every, color, lock) => { const d = cloneData(get() as GameData); const res = addSupply(d, productId, packs, every, color, pureId('sup', `${d.day}|${productId}|${(d.gear?.contracts ?? []).length}`, (d.gear?.contracts ?? []).map((c) => c.id)), !!lock); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      updateSupply: (id, patch) => { const d = cloneData(get() as GameData); const res = updateSupply(d, id, patch); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      cancelSupply: (id) => { const d = cloneData(get() as GameData); const res = cancelSupply(d, id); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      answerFraud: (id, choice) => { const d = cloneData(get() as GameData); const res = answerFraudEngine(d, id, choice, (t, x) => { d.log = [{ day: d.day, type: t, text: x }, ...d.log].slice(0, 200); }); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      trainFraud: () => { const d = cloneData(get() as GameData); const res = trainFraudEngine(d); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      giveRaise: (id, amount) => { const d = cloneData(get() as GameData); const res = giveRaiseEngine(d, id, amount); if (res.ok) { raiseSideEffects(d, id, amount ?? 0); set(d); } return res.ok ? ok(res.message) : fail(res.message); },
      staffOp: (op, ...args) => { const d = cloneData(get() as GameData); const res = runStaffOp(d, op, ...args); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      talkToStaff: (id, topic) => { const d = cloneData(get() as GameData); const res = talkEngine(d, id, topic); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      payBonus: (id, amount) => { const d = cloneData(get() as GameData); const res = bonusEngine(d, id, amount); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      unassignContract: (contractId) => { const d = cloneData(get() as GameData); const res = unassignEngine(d, contractId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      planContract: (p) => { const d = cloneData(get() as GameData); const res = dispatchEngine.planContract(d, p); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setSubstitute: (contractId, day, empId) => { const d = cloneData(get() as GameData); const res = dispatchEngine.setSubstitute(d, contractId, day, empId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      objectStockMove: (contractId, kind, ref, qty, dir) => { const d = cloneData(get() as GameData); const res = kind === 'CHEM' ? (dir === 'TO' ? chemToObject : chemFromObject)(d, contractId, ref.split('|')[0], ref.split('|')[1], qty) : kind === 'GEAR' ? (dir === 'TO' ? gearToObject : gearFromObject)(d, contractId, ref, qty) : (dir === 'TO' ? machineToObject : machineFromObject)(d, contractId, ref); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      emergencyAssign: (contractId, day, empId, takeOver = false) => { const d = cloneData(get() as GameData); const res = mapLiveEngine.emergencyAssign(d, contractId, day, empId, takeOver); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      assignRecommendedKit: (contractId) => { const d = cloneData(get() as GameData); const res = dispatchEngine.assignRecommended(d, contractId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setContractMachine: (contractId, machineId) => { const d = cloneData(get() as GameData); const res = dispatchEngine.setContractMachine(d, contractId, machineId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      founderLeave: (from, days) => { const d = cloneData(get() as GameData); const res = dispatchEngine.founderLeave(d, from, days); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      cancelFounderLeave: () => { const d = cloneData(get() as GameData); const res = dispatchEngine.cancelFounderLeave(d); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      reassignContract: (contractId, empId) => { const d = cloneData(get() as GameData); const res = reassignEngine(d, contractId, empId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      assignMentor: (id, mentorId) => { const d = cloneData(get() as GameData); const res = assignEngine(d, id, mentorId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      promoteStaff: (id) => { const d = cloneData(get() as GameData); const res = promoteEngine(d, id); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setRotation: (cid, wd, eid) => { const d = cloneData(get() as GameData); const res = setRotationE(d, cid, wd, eid); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      clearRotation: (cid) => { const d = cloneData(get() as GameData); const res = clearRotationE(d, cid); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setStockRule: (kind, key, min) => { const d = cloneData(get() as GameData); const res = setRuleE(d, kind, key, min); if (res.ok) set({ stockRules: d.stockRules }); return res.ok ? ok(res.message) : fail(res.message); },
      setAutoRestock: (on) => { const d = cloneData(get() as GameData); const res = setAutoE(d, on); if (res.ok) set({ stockRules: d.stockRules }); return res.ok ? ok(res.message) : fail(res.message); },
      buyChemDirect: (brandId, ph, packs) => { const d = cloneData(get() as GameData); const res = buyChemE(d, brandId, ph, packs); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setStaffRole: (id, role) => { const d = cloneData(get() as GameData); const res = changeRoleEngine(d, id, role); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      buyFraudInsurance: () => { const d = cloneData(get() as GameData); const res = buyInsuranceEngine(d); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      cancelFraudInsurance: () => { const d = cloneData(get() as GameData); const res = cancelInsuranceEngine(d); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      resolveRecall: (id, choice) => { const d = cloneData(get() as GameData); const res = resolveRecallEngine(d, id, choice, (t, x) => { d.log = [{ day: d.day, type: t, text: x }, ...d.log].slice(0, 200); }); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      assignKit: (kitId, vehicleId, crewId = null) => { const d = cloneData(get() as GameData); const res = assignKitEngine(d, kitId, vehicleId, crewId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setVehGear: (vehicleId, kind, ref, qty) => { const d = cloneData(get() as GameData); const res = setVehGearEngine(d, vehicleId, kind, ref, qty); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      fillVehGear: (vehicleId) => { const d = cloneData(get() as GameData); const res = fillVehGearEngine(d, vehicleId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      clearVehGear: (vehicleId) => { const d = cloneData(get() as GameData); if (d.vehGear) delete d.vehGear[vehicleId]; pruneVehWear(d); set(d); return ok('Fahrzeug ausgeräumt.'); },
      serviceVehGearItem: (vehicleId, kind, ref, mode) => { const d = cloneData(get() as GameData); const res = serviceVehItemEngine(d, vehicleId, kind, ref, mode); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      topUpVehGear: (vehicleId) => { const d = cloneData(get() as GameData); const res = topUpVehGearEngine(d, vehicleId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      serviceVehGear: (vehicleId) => { const d = cloneData(get() as GameData); const res = serviceVehicleEngine(d, vehicleId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      sellVehicle: (id) => {
        const s = get(); if (s.boss) return fail(BOSS_LOCK); const v = s.fleet.find((x) => x.id === id); if (!v) return fail('Fahrzeug nicht gefunden.');
        const crews = crewList(s).map((c) => (c.vehicleId === id ? { ...c, vehicleId: null } : c));
        const kits = (s.kits ?? []).map((k) => (k.vehicleId === id ? { ...k, vehicleId: null, crewId: null } : k));
        if (v.acquisitionType === 'LEASE') {
          const fee = leaseExitFee(v); if (s.cash < fee) return fail(`Vorzeitige Rückgabe kostet ${fee} € (2 Leasingraten).`);
          set({ cash: s.cash - fee, monthCapex: (s.monthCapex ?? 0) + fee, ledger: pushLedger(s.ledger, s.day, s.shift, 'LEASING', -fee, `Leasing-Rückgabe ${v.modelName}`), fleet: s.fleet.filter((x) => x.id !== id), crews, kits, vehGear: Object.fromEntries(Object.entries(s.vehGear ?? {}).filter(([k]) => k !== id)) });
          return ok(`${v.modelName} zurückgegeben (Gebühr ${fee} €).`);
        }
        const val = resaleValue(v, s.day);
        set({ cash: s.cash + val, monthCapex: (s.monthCapex ?? 0) - val, ledger: pushLedger(s.ledger, s.day, s.shift, 'ASSET_SALE', val, `Fahrzeugverkauf ${v.modelName}`), fleet: s.fleet.filter((x) => x.id !== id), crews, kits, vehGear: Object.fromEntries(Object.entries(s.vehGear ?? {}).filter(([k]) => k !== id)) });
        return ok(`${v.modelName} für ${val} € verkauft.`);
      },
      createCrew: (name) => {
        const s = get(); const list = crewList(s); if (list.length >= 6) return fail('Maximal 6 Crews.');
        const nm = name.trim() || `Crew ${list.length + 1}`;
        set({ crews: [...list, { id: pureId('crew', `${s.day}|${nm}|${list.length}`, list.map((c) => c.id)), name: nm.slice(0, 24), vehicleId: null, driverId: null, memberIds: [] }] });
        return ok(`Crew „${nm}“ angelegt.`);
      },
      deleteCrew: (id) => set((s) => ({ crews: crewList(s).filter((c) => c.id !== id) })),
      setCrewMember: (crewId, empId, on) => {
        const s = get();
        if (on) { const err = validateCrewMember(s, crewId, empId); if (err) return fail(err); }
        const crews = crewList(s).map((c) => {
          if (c.id !== crewId) return c.memberIds.includes(empId) && on ? { ...c, memberIds: c.memberIds.filter((x) => x !== empId), driverId: c.driverId === empId ? null : c.driverId } : c;
          const memberIds = on ? [...new Set([...c.memberIds, empId])] : c.memberIds.filter((x) => x !== empId);
          const driverId = c.driverId && memberIds.includes(c.driverId) ? c.driverId : memberIds.find((id) => s.employees.find((e) => e.id === id)?.hasDrivingLicense) ?? null;
          return { ...c, memberIds, driverId };
        });
        set({ crews });
        return ok(on ? 'Zur Crew hinzugefügt.' : 'Aus der Crew entfernt.');
      },
      renameCrew: (crewId, name) => {
        const s = get(); const nm = name.trim().slice(0, 24); if (!nm) return fail('Bitte einen Namen eingeben.');
        if (!crewList(s).some((c) => c.id === crewId)) return fail('Crew nicht gefunden.');
        set({ crews: crewList(s).map((c) => (c.id === crewId ? { ...c, name: nm } : c)) }); return ok(`Umbenannt in „${nm}“.`);
      },
      setCrewLeader: (crewId, empId) => {
        const s = get(); const c = crewList(s).find((x) => x.id === crewId); if (!c) return fail('Crew nicht gefunden.');
        if (empId && !c.memberIds.includes(empId)) return fail('Teamleiter muss Mitglied der Crew sein.');
        set({ crews: crewList(s).map((x) => (x.id === crewId ? { ...x, leaderId: empId } : x)) });
        return ok(empId ? `${s.employees.find((e) => e.id === empId)?.name ?? 'Person'} leitet jetzt „${c.name}“.` : 'Teamleiter entfernt.');
      },
      assignCrewToContract: (contractId, crewId) => { const d = cloneData(get() as GameData); const res = assignCrewEngine(d, contractId, crewId); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      setCrewVehicle: (crewId, vehicleId) => {
        const s = get(); const err = setCrewVehicleError(s, crewId, vehicleId); if (err) return fail(err);
        set({ crews: crewList(s).map((c) => (c.id === crewId ? { ...c, vehicleId } : c)) });
        return ok(vehicleId ? 'Fahrzeug der Crew zugeordnet.' : 'Fahrzeug-Zuordnung aufgehoben.');
      },
      answerTenderCounter: (choice) => {
        const s = get(); if (!s.tender?.counter) return fail('Kein Gegenangebot offen.');
        const res = answerTenderCounter(s, s.tender, choice, Math.random);
        set(applyTenderOutcome(s, res.session, res.result));
        return res.result.won ? ok(res.result.message) : fail(res.result.message);
      },
      repayDebt: (amount) => { const x = cloneData(get() as GameData); const r = sondertilgung(x, amount); if (!r.ok) return fail(r.message); set({ cash: x.cash, debt: x.debt, monthSonder: x.monthSonder, ledger: x.ledger }); return ok(r.message); },
      sellFirm: (buyerId) => {
        const s = get(); if (s.boss) return fail('Als Objektleiter kannst du die Firma nicht verkaufen – sie gehört der Zentrale.'); const res = sellCompanyEngine(s as GameData, buyerId); if (!res.ok) return fail(res.message);
        set(res.state); { const ex = res.state.exit; if (ex) { const sc = Math.min(2000, Math.round(ex.net / 100)); const grade = sc >= 900 ? 'S' : sc >= 650 ? 'A' : sc >= 400 ? 'B' : 'C'; pushHall({ company: res.state.setup?.companyName ?? 'Meine Firma', grade, score: sc, day: ex.day, choice: 'VERKAUF', kind: 'FREI' }); announceHall();
          addLegacyRun({ company: res.state.setup?.companyName ?? 'Meine Firma', city: res.state.setup?.cityName ?? '', specs: ex.stats.specs, days: ex.day, value: ex.price, grade, kind: 'EXIT', label: ex.buyer, won: true, points: exitPoints(ex.price) }); } } return ok(res.message);
      },
      continueExit: () => { const d = continueAfterExit(get() as GameData); set(d); },
      ackExit: () => { const e = (get() as GameData).exit; if (e && !e.acknowledged) set({ exit: { ...e, acknowledged: true } }); },
      seenAnnual: () => { const a = (get() as GameData).annual; if (a) set({ annual: { ...a, seen: a.reports.length ? a.reports[a.reports.length - 1].year : a.seen } }); },
      ackQuest: () => {
        const s = get() as GameData; const q = s.quest; if (!q || q.acknowledged) return; const lost = q.status === 'LOST' || (q.status === 'RUNNING' && !!s.gameOver && !s.exit); if (q.status === 'RUNNING' && !lost) return;
        const def = QUESTS[q.id]; const won = q.status === 'WON'; const ev = exitValuation(s);
        addLegacyRun({ company: s.setup?.companyName ?? 'Meine Firma', city: s.setup?.cityName ?? '', specs: SPEC_ORDER.filter((x) => specLevel(s, x) > 0).map((x) => SPECS[x].label).slice(0, 3), days: s.day - q.startDay, value: Math.max(0, ev.equity), grade: won ? 'A' : 'D', kind: 'SZENARIO', label: def.title, won, points: won ? def.points : 0 });
        if (won) { pushHall({ company: s.setup?.companyName ?? 'Meine Firma', grade: 'A', score: Math.min(2000, 600 + Math.round(Math.max(0, s.cash) / 100)), day: s.day, choice: 'HALL', kind: 'FREI' }); announceHall(); }
        set({ quest: { ...q, status: won ? 'WON' : 'LOST', endDay: q.endDay ?? s.day, acknowledged: true } });
      },
      setFounderFace: (face) => set({ founderFace: face }),
      liveReorder: (contractId, done, remaining) => {
        const d = cloneData(get() as GameData); const c = d.contracts.find((x) => x.id === contractId); if (!c) return fail('Vertrag nicht gefunden.');
        const res = applyLiveReorder(c, done, remaining); if (!res.ok) return fail(res.message); set({ contracts: d.contracts }); return ok(res.message);
      },
      microAct: (contractId, room, mode, done) => {
        const d = cloneData(get() as GameData); const c = d.contracts.find((x) => x.id === contractId); if (!c) return fail('Vertrag nicht gefunden.');
        const res = applyMicroAct(d, c, room, mode, done); if (!res.ok) return fail(res.message); set({ contracts: d.contracts }); return ok(res.message);
      },
      liveReset: (contractId) => { const s = get(); set({ contracts: s.contracts.map((x) => { if (x.id !== contractId) return x; const { liveOrder: _a, liveSwitch: _b, ...rest } = x; return rest as typeof x; }) }); return ok('Umplanung zurückgesetzt.'); },
      setRoomOrder: (contractId, order) => {
        const s = get(); const c = s.contracts.find((x) => x.id === contractId); if (!c) return fail('Vertrag nicht gefunden.');
        const names = roomNames(c.offer);
        if (order === null || (order.length === names.length && order.every((n, i) => n === names[i]))) { set({ contracts: s.contracts.map((x) => (x.id === contractId ? { ...x, roomOrder: undefined } : x)) }); return ok('Raum-Reihenfolge: Standard (nach Priorität).'); }
        if (order.length !== names.length || new Set(order).size !== names.length || !order.every((n) => names.includes(n))) return fail('Ungültige Raum-Reihenfolge.');
        set({ contracts: s.contracts.map((x) => (x.id === contractId ? { ...x, roomOrder: [...order] } : x)) });
        return ok(`Raum-Reihenfolge für ${c.offer.clientName}: ${order.join(' → ')}.`);
      },
      setProtocol: (contractId, p) => {
        const s = get(); const c = s.contracts.find((x) => x.id === contractId); if (!c) return fail('Vertrag nicht gefunden.');
        if (!(p in PROTOCOLS)) return fail('Unbekanntes Protokoll.');
        set({ contracts: s.contracts.map((x) => (x.id === contractId ? { ...x, hygieneMiss: 0, offer: { ...x.offer, protocol: p === 'STANDARD' ? undefined : p } } : x)) });
        return ok(`Protokoll „${PROTOCOLS[p].label}“ für ${c.offer.clientName}.`);
      },
      setClothPlan: (contractId, plan) => {
        const s = get(); if (!s.contracts.some((x) => x.id === contractId)) return fail('Vertrag nicht gefunden.');
        set({ contracts: s.contracts.map((x) => (x.id === contractId ? { ...x, clothPlan: plan ?? undefined } : x)) });
        return ok(plan === 'NACHKAUFEN' ? `Reservetücher (+${CLOTH_REBUY} € je Farbe) werden gekauft.` : plan === 'WASCHEN' ? 'Tücher werden zwischendurch ausgewaschen (+10 min je Farbe).' : 'Entscheidung zurückgenommen.');
      },
      switchTax: (to) => { if (get().boss) return fail('Die Steuerform bestimmt die Zentrale.'); const d = cloneData(get() as GameData); const res = switchTaxEngine(d, to); if (res.ok) set(d); return res.ok ? ok(res.message) : fail(res.message); },
      answerRenewal: (renId, action, counter) => {
        const d = cloneData(get() as GameData); const res = answerRenewalEngine(d, renId, action, counter, Math.random);
        set(d); return res.ok ? ok(res.message) : fail(res.message);
      },
      rescueClient: (contractId, id) => { const d = cloneData(get() as GameData); const res = rescueContract(d, contractId, id); if (!res.ok) return fail(res.message); set(d); return ok(res.message); },
      requestPriceAdjust: (contractId, pct, arg) => { const d = cloneData(get() as GameData); const res = requestPriceAdjustEngine(d, contractId, pct, arg); if (!res.ok) return fail(res.message); set(d); return ok(res.message); },
      answerPriceCounter: (contractId, accept) => { const d = cloneData(get() as GameData); const res = answerPriceCounterEngine(d, contractId, accept); if (!res.ok) return fail(res.message); set(d); return ok(res.message); },
      worksAction: (id) => {
        const d = cloneData(get() as GameData); const res = doWorksAction(d, id); if (!res.ok) return fail(res.message);
        set(d); return ok(res.message);
      },
      dismissOffice: (id) => set((s) => ({ officeStaff: s.officeStaff.filter((o) => o.id !== id) })),
      acquireVehicle: (offer, type) => {
        const s = get();
        if (!offer.insolvency && (s.soldListings ?? []).includes(soldKey(s.day, offer.id))) return fail('Dieses Inserat ist bereits verkauft.');
        if (offer.insolvency && !(s.insolvencyLots ?? []).some((o) => o.id === offer.id)) return fail('Dieses Insolvenz-Angebot ist nicht mehr verfügbar.');
        if (!offer.insolvency && !dealerOpen(s, offer.dealerTier)) return fail('Dieser Autohändler hat Insolvenz angemeldet.');
        if (!offer.insolvency && !dealerStock(s.day, s.soldListings, [], s.liveSuppliers).some((o) => o.id === offer.id && o.buyPrice === offer.buyPrice)) return fail('Dieses Angebot hat sich geändert – bitte neu laden.');
        const cost = type === 'BUY' ? offer.buyPrice : offer.leaseDownPayment;
        { const ae = areaCheck(s as GameData, cost); if (ae) return fail(ae); }
        set({
          ...(offer.insolvency ? {} : { liveSuppliers: addSale(s.liveSuppliers, 'DEALER', offer.dealerTier, cost) }),
          ...(offer.insolvency ? { insolvencyLots: (s.insolvencyLots ?? []).filter((o) => o.id !== offer.id) } : { soldListings: [...(s.soldListings ?? []).filter((k) => k.startsWith(`${weekOf(s.day)}|`)), soldKey(s.day, offer.id)] }),
          cash: s.cash - cost, areaSpent: s.boss ? (s.areaSpent ?? 0) + cost : s.areaSpent, monthCapex: (s.monthCapex ?? 0) + cost, ledger: pushLedger(s.ledger, s.day, s.shift, 'VEHICLES', -cost, type === 'BUY' ? `Fahrzeugkauf ${offer.modelName}` : `Leasing-Anzahlung ${offer.modelName}`),
          fleet: [...s.fleet, { id: pureId('veh', `${s.day}|${offer.modelName}|${s.fleet.length}`, s.fleet.map((v) => v.id)), dealerName: offer.dealerName, modelName: offer.modelName, vehicleClass: offer.vehicleClass, canCarryHeavyMachines: offer.canCarryHeavyMachines, acquisitionType: type, buyPrice: offer.buyPrice, monthlyLease: type === 'LEASE' ? offer.monthlyLease : 0, dailyFuel: offer.dailyFuel, condition: offer.initialCondition, mileageKm: offer.mileageKm ?? (offer.initialCondition >= 100 ? 0 : 60000), upgrades: [], boughtDay: s.day, plate: plateOf(pureId('plt', `${s.day}|${offer.modelName}|${s.fleet.length}`)) }],
        });
        return ok(`${offer.modelName} ${type === 'BUY' ? 'gekauft' : 'geleast'}.`);
      },
      installUpgrade: (id) => {
        const s = get();
        if (!s.hq) return fail('Kein Spiel.');
        if (s.boss) return fail(BOSS_LOCK);
        if (s.hq.installedUpgrades.includes(id)) return fail('Bereits installiert.');
        const cost = HQ_UPGRADES[id].cost;
        if (s.cash < cost) return fail('Nicht genug Geld.');
        set({ cash: s.cash - cost, monthCapex: (s.monthCapex ?? 0) + cost, ledger: pushLedger(s.ledger, s.day, s.shift, 'MODULES', -cost, HQ_UPGRADES[id].label), hq: { ...s.hq, installedUpgrades: [...s.hq.installedUpgrades, id] } });
        return ok(`${HQ_UPGRADES[id].label} installiert.`);
      },
      setDraw: (v) => set((s) => (s.boss ? s : ({ founder: { ...s.founder, monthlyPersonalDraw: clamp(Math.round(v / 50) * 50, 1100, 2400) } }))),
      takeBreak: () => {
        const s = get();
        if (s.founder.stressLevel < 5) return fail('Du bist entspannt genug.');
        // Ein Tag Auszeit = 3 Schichten ohne Gründer-Einsatz (Simulation läuft weiter)
        set({ founder: { ...s.founder, stressLevel: clamp(s.founder.stressLevel - 15, 0, 100), familyHappiness: clamp(s.founder.familyHappiness + 5, 0, 100) } });
        get().advanceDays(1);
        return ok('Auszeit genommen: Stress −15 %.');
      },
    }),
    {
      name: 'clean-master-save-v0.9',
      version: 37,
      // v1.29: der Autosave von zustand läuft durch dieselbe Migration wie Slots/Import (Sanitizer, keine Nachzahlung von Zielen).
      migrate: (persisted) => persisted as GameStore,
      merge: (persisted, current) => {
        const p = persisted as Partial<GameStore> | undefined;
        if (!p || !p.setup) return { ...current, ...(p ?? {}) };
        try { return { ...current, ...migrateCore(p as Partial<GameData>, initialData()) } as GameStore; }
        catch (e) { // v1.61.1: ein kaputter Spielstand darf nie den Start verhindern – Kopie sichern, frisch starten
          try { localStorage.setItem('clean-master-save-corrupt-backup', JSON.stringify(p)); console.warn('Spielstand-Migration fehlgeschlagen, Sicherung angelegt', e); } catch { /* ignorieren */ }
          return current;
        }
      },
      partialize: (s) => {
        const data: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') data[k] = v;
        return data as unknown as GameStore;
      },
    },
  ),
);
installUndo(useGameStore as unknown as Parameters<typeof installUndo>[0]); // v1.48: Rückgängig für Einstellung/Kauf

/**
 * v1.30: Rechnet teure Ableitungen nur neu, wenn sich ein Feld des Spielstands tatsächlich ändert (Referenzvergleich je Feld),
 * nicht bei jedem lokalen Re-Render (Eingaben, Animations-Ticks, Tab-Wechsel).
 */
export function useGameMemo<T>(s: object, fn: () => T, extra: readonly unknown[] = []): T {
  // v1.34: Abhängigkeits-Array fester Länge (optionale Felder können im Spiel neu entstehen) – Version zählt hoch, wenn sich ein Feld ändert
  const prev = useRef<{ s: Record<string, unknown>; extra: readonly unknown[]; v: number }>({ s: {}, extra: [], v: 0 });
  const cur = s as Record<string, unknown>; const p = prev.current;
  const ka = Object.keys(cur), kb = Object.keys(p.s);
  const changed = ka.length !== kb.length || ka.some((k) => cur[k] !== p.s[k]) || extra.length !== p.extra.length || extra.some((x, i) => x !== p.extra[i]);
  if (changed) prev.current = { s: cur, extra, v: p.v + 1 };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(fn, [prev.current.v]);
}

/** v1.62.3: „Alles sofort“ (Einstellung) gilt sofort überall – `GameData.guidance` spiegelt die Einstellung ständig (nicht erst nach dem nächsten Zeitvorlauf). */
const syncGuidance = () => { const g = useSettingsStore.getState().guidance; if (useGameStore.getState().guidance !== g) useGameStore.setState({ guidance: g } as never); };
useSettingsStore.subscribe(syncGuidance); useGameStore.subscribe(syncGuidance); syncGuidance();

/* v1.68.1: Reputationsänderungen außerhalb der Simulation (Ziele, Kurse, Kündigungen …) ins Journal – nur Anzeige, ändert keine Spielwerte. */
useGameStore.subscribe((st, prev) => {
  if (!st.setup) return; const a = repSnap(st); const m = st.repMark;
  if (m && a.r === m.r && a.p === m.p && a.b === m.b) return;
  const tmp = { ...st, repLog: [...(st.repLog ?? [])] } as GameData; const l0 = st.log[0]; const fresh = l0 && l0 !== prev.log[0] && l0.day === st.day;
  repCommit(tmp, 'Ereignis', fresh ? l0.text.slice(0, 70) : undefined);
  useGameStore.setState({ repLog: tmp.repLog, repMark: tmp.repMark });
});

/* v1.69.0: Objektlager beendeter/aufgelöster Verträge sofort zurück ins Hauptlager (auch bei Aktionen außerhalb der Simulation). */
useGameStore.subscribe((st) => {
  if (!st.objectStock || !Object.keys(st.objectStock).some((id) => !st.contracts.some((c) => c.id === id))) return;
  const d = cloneData(st as GameData); if (sweepObjectStock(d) > 0) useGameStore.setState(d as never);
});
