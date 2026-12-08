import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActiveContract, DealerOffer, FounderSetup, HqUpgradeId, PricingPackageId, ChemicalBrandId, EmploymentType,
} from '../types/game';
import type { GameData } from '../types/state';
import { CAPITAL_TIERS, CAR_DEALER_OFFERS, HQ_PREMISES, HQ_UPGRADES, MARKETING_CATALOG, OFFICE_STAFF_CANDIDATES, PRICING_PACKAGES, SCENARIOS, marketRate } from '../data/catalog';
import { advanceShift, estimateHours, SHIFTS } from '../engine/simulation';
import { applicantToEmployee, founderAsEmployee, generateApplicant } from '../engine/applicantGenerator';
import { generateOffer, defaultScheduleDays } from '../engine/jobGenerator';
import { chance, clamp, uid } from '../engine/rng';

const initialData = (): GameData => ({
  setup: null, hq: null, day: 0, shift: 'FRUEH', weather: 'SONNE', cash: 0, debt: 0, reputation: 40,
  vatLiability: 0, monthRevenue: 0, monthMarketing: 0,
  founder: { monthlyPersonalDraw: 1800, stressLevel: 20, familyHappiness: 70 },
  employees: [], applicants: [], offers: [], contracts: [], invoices: [], zusatz: [], poaching: [], customers: {},
  marketing: MARKETING_CATALOG.map((m) => ({ ...m })), officeStaff: [], fleet: [], log: [], lastReport: null, gameOver: null,
});

export interface BidInput {
  offerId: string;
  employeeId: string;
  pricingPackage: PricingPackageId;
  hourlyRateNet: number;
  brandId: ChemicalBrandId;
}
export type ActionResult = { ok: boolean; message: string };
const ok = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });

interface GameActions {
  startGame: (setup: FounderSetup) => void;
  resetGame: () => void;
  advanceShifts: (n: number) => void;
  hireApplicant: (id: string, type?: Exclude<EmploymentType, 'INHABER'>) => ActionResult;
  rejectApplicant: (id: string) => void;
  fireEmployee: (id: string) => void;
  promoteEmployee: (id: string) => ActionResult;
  submitBid: (b: BidInput) => ActionResult;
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
}
export type GameStore = GameData & GameActions;

const hasPc = (s: GameData) => !!s.hq?.installedUpgrades.includes('BESPRECHUNG_PC');

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...initialData(),

      startGame: (setup) => {
        const tier = CAPITAL_TIERS[setup.capitalTier];
        const sc = SCENARIOS[setup.scenarioId];
        const base = initialData();
        const founder = founderAsEmployee(setup.founderName, setup.hasAusbildung, setup.hasExperience, setup.germanLevel === 'B2_C1');
        const day0 = { ...base, setup, hq: { hqDistrictId: setup.hqDistrictId, premiseType: setup.hqPremiseType, installedUpgrades: [] as HqUpgradeId[] } };
        const premiseCost = HQ_PREMISES[setup.hqPremiseType].baseRent * 2; // Kaution
        set({
          ...day0,
          cash: (sc.cashOverride ?? tier.cash) - premiseCost,
          debt: sc.cashOverride ? 0 : tier.debt,
          reputation: sc.reputation,
          employees: [founder],
          fleet: [{ id: 'privat', dealerName: 'Privat', modelName: 'Privat-PKW (Kombi)', vehicleClass: 'KOMBI', canCarryHeavyMachines: false, acquisitionType: 'BUY', buyPrice: 0, monthlyLease: 0, dailyFuel: 12, condition: 60 }],
          applicants: Array.from({ length: 5 }, () => generateApplicant(Math.random, 0)),
          offers: Array.from({ length: 6 }, () => generateOffer(Math.random, setup.districts)),
          log: [{ day: 0, type: 'INFO', text: `${setup.companyName} startet in ${setup.cityName}. Viel Erfolg, ${setup.founderName}!` }],
        });
      },
      resetGame: () => set({ ...initialData() }),

      advanceShifts: (n) => {
        let s = get() as GameData;
        for (let i = 0; i < n && !s.gameOver; i++) s = advanceShift(s);
        set(s);
      },

      hireApplicant: (id, type) => {
        const s = get();
        const a = s.applicants.find((x) => x.id === id);
        if (!a) return fail('Bewerber nicht mehr verfügbar.');
        if (s.employees.length >= 12) return fail('Maximal 12 Mitarbeiter in dieser Version.');
        const emp = applicantToEmployee(a, type);
        set({ employees: [...s.employees, emp], applicants: s.applicants.filter((x) => x.id !== id), log: [{ day: s.day, type: 'SUCCESS' as const, text: `${emp.name} eingestellt (${emp.employmentType}).` }, ...s.log].slice(0, 120) });
        return ok(`${emp.name} eingestellt.`);
      },
      rejectApplicant: (id) => set((s) => ({ applicants: s.applicants.filter((a) => a.id !== id) })),
      fireEmployee: (id) => set((s) => (id === 'founder' ? s : { employees: s.employees.filter((e) => e.id !== id), contracts: s.contracts.map((c) => (c.assignedEmployeeId === id ? { ...c, assignedEmployeeId: '' } : c)) })),
      promoteEmployee: (id) => {
        const s = get();
        const e = s.employees.find((x) => x.id === id);
        if (!e || e.employmentType === 'INHABER' || e.employmentType === 'VORARBEITER') return fail('Nicht möglich.');
        if (e.shiftsWorked < 20 || e.stats.zuverlaessigkeit < 60) return fail('Braucht ≥ 20 Schichten und Zuverlässigkeit ≥ 60.');
        set({ employees: s.employees.map((x) => (x.id === id ? { ...x, employmentType: 'VORARBEITER', hourlyGross: Math.round((x.hourlyGross + 2) * 100) / 100, morale: clamp(x.morale + 10, 0, 100) } : x)) });
        return ok(`${e.name} ist jetzt Vorarbeiter/in (+2 €/h).`);
      },

      submitBid: (b) => {
        const s = get();
        if (!s.setup || !s.hq) return fail('Kein Spiel aktiv.');
        const offer = s.offers.find((o) => o.id === b.offerId);
        const emp = s.employees.find((e) => e.id === b.employeeId);
        if (!offer) return fail('Angebot abgelaufen.');
        if (!emp) return fail('Wähle einen Mitarbeiter.');
        const pkg = PRICING_PACKAGES[b.pricingPackage];
        if (pkg.urgentOnly && !offer.isUrgentNotdienst) return fail('Express-Tarif nur für Notdienste.');
        if (offer.isUrgentNotdienst && b.pricingPackage !== 'NOTDIENST_EXPRESS') return fail('Notdienste müssen zum Express-Tarif angeboten werden.');
        if (offer.requiresRki && !emp.certificates.includes('RKI')) return fail(`${emp.name} hat kein RKI-Zertifikat.`);
        if (offer.requiresHeightCert && !emp.certificates.includes('HOEHENARBEIT')) return fail(`${emp.name} hat keinen Höhenschein.`);
        if (offer.segment === 'GROSSKONZERN' && s.hq.premiseType === 'HOMEOFFICE_GARAGE') return fail('Konzerne arbeiten nicht mit Garagen-Firmen – such dir ein Gewerbeobjekt.');
        if (s.contracts.length >= HQ_PREMISES[s.hq.premiseType].maxContracts) return fail('Kapazität deines Standorts erreicht.');

        const days = offer.frequencyPerWeek === 0 ? [] : defaultScheduleDays(offer.frequencyPerWeek);
        // Konflikte: gleicher Mitarbeiter, gleiche Schicht, gleicher Tag
        const clash = s.contracts.some((c) => c.assignedEmployeeId === emp.id && c.offer.requiredShift === offer.requiredShift && c.scheduledDays.some((d) => days.includes(d)));
        if (clash) return fail(`${emp.name} ist in dieser Schicht bereits verplant.`);

        const market = marketRate(offer, s.setup.districts.find((d) => d.id === offer.districtId));
        const rate = Math.round(b.hourlyRateNet * pkg.rateMult * 100) / 100;
        const ratio = rate / (market * (offer.isUrgentNotdienst ? 1.6 : 1));
        const repBonus = (s.reputation - 40) / 200;
        const salesBonus = ['HAUSVERWALTUNG', 'MITTELSTAND'].includes(offer.segment) ? s.officeStaff.filter((o) => o.role === 'VERTRIEB').reduce((a, o) => a + o.efficiencyBonus, 0) : 0;
        const p = clamp(1.15 - (ratio - 1) * 3 + repBonus + salesBonus, 0.05, 0.97);
        const remaining = s.offers.filter((o) => o.id !== offer.id);
        if (!chance(Math.random, p)) {
          set({ offers: remaining, log: [{ day: s.day, type: 'WARNING' as const, text: `${offer.clientName} wählt die Konkurrenz (Angebot ${rate.toFixed(2)} €/h, Markt ${market.toFixed(2)} €/h).` }, ...s.log].slice(0, 120) });
          return fail(`Absage: ${offer.clientName} hat ein günstigeres/besseres Angebot erhalten.`);
        }
        const contract: ActiveContract = {
          id: uid('con'), offer, pricingPackage: b.pricingPackage, agreedHourlyRateNet: rate,
          estimatedHoursPerVisit: estimateHours(offer, emp), selectedBrand: b.brandId, selectedPh: 'NEUTRAL',
          assignedMachineId: null, assignedEmployeeId: emp.id, scheduledDays: days, subcontractedToPartner: false, partnerCutPercent: 0,
          satisfaction: 70, clientLoyalty: 40 + (s.customers[offer.clientName] ? 20 : 0), customerStatus: s.customers[offer.clientName]?.status ?? 'NEUKUNDE',
          weeksActive: 0, cleanVisitsStreak: 0, hasKey: s.hq.installedUpgrades.includes('SCHLUESSELTRESOR'),
        };
        set({ contracts: [...s.contracts, contract], offers: remaining, log: [{ day: s.day, type: 'SUCCESS' as const, text: `Zuschlag: ${offer.title} zu ${rate.toFixed(2)} €/h.` }, ...s.log].slice(0, 120) });
        return ok(`Zuschlag! ${offer.title}`);
      },
      cancelContract: (id) => set((s) => ({ contracts: s.contracts.filter((c) => c.id !== id), reputation: clamp(s.reputation - 0.5, 0, 100) })),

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
          invoices: [...s.invoices, { id: uid('inv'), clientName: z.clientName, amountNet: z.payoutNet, vatAmount: Math.round(vat * 100) / 100, dueDay: s.day + 14, segment: c!.offer.segment }],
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
      dismissOffice: (id) => set((s) => ({ officeStaff: s.officeStaff.filter((o) => o.id !== id) })),
      acquireVehicle: (offer, type) => {
        const s = get();
        const cost = type === 'BUY' ? offer.buyPrice : offer.leaseDownPayment;
        if (s.cash < cost) return fail('Nicht genug Geld.');
        set({
          cash: s.cash - cost,
          fleet: [...s.fleet, { id: uid('veh'), dealerName: offer.dealerName, modelName: offer.modelName, vehicleClass: offer.vehicleClass, canCarryHeavyMachines: offer.canCarryHeavyMachines, acquisitionType: type, buyPrice: offer.buyPrice, monthlyLease: type === 'LEASE' ? offer.monthlyLease : 0, dailyFuel: offer.dailyFuel, condition: offer.initialCondition }],
        });
        return ok(`${offer.modelName} ${type === 'BUY' ? 'gekauft' : 'geleast'}.`);
      },
      installUpgrade: (id) => {
        const s = get();
        if (!s.hq) return fail('Kein Spiel.');
        if (s.hq.installedUpgrades.includes(id)) return fail('Bereits installiert.');
        const cost = HQ_UPGRADES[id].cost;
        if (s.cash < cost) return fail('Nicht genug Geld.');
        set({ cash: s.cash - cost, hq: { ...s.hq, installedUpgrades: [...s.hq.installedUpgrades, id] } });
        return ok(`${HQ_UPGRADES[id].label} installiert.`);
      },
      setDraw: (v) => set((s) => ({ founder: { ...s.founder, monthlyPersonalDraw: clamp(Math.round(v / 50) * 50, 1100, 2400) } })),
      takeBreak: () => {
        const s = get();
        if (s.founder.stressLevel < 5) return fail('Du bist entspannt genug.');
        // Ein Tag Auszeit = 3 Schichten ohne Gründer-Einsatz (Simulation läuft weiter)
        set({ founder: { ...s.founder, stressLevel: clamp(s.founder.stressLevel - 15, 0, 100), familyHappiness: clamp(s.founder.familyHappiness + 5, 0, 100) } });
        get().advanceShifts(SHIFTS.length);
        return ok('Auszeit genommen: Stress −15 %.');
      },
    }),
    {
      name: 'clean-master-save-v0.9',
      version: 1,
      partialize: (s) => {
        const data: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') data[k] = v;
        return data as unknown as GameStore;
      },
    },
  ),
);

