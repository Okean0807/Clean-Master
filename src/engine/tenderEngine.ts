/**
 * Tender-Engine: 3-Runden-Ausschreibung gegen den Konkurrenz-Pool, Subunternehmer-Logik und M&A.
 * Alle Funktionen sind rein (Eingabe-Zustand wird nie mutiert).
 */
import { rivalRate } from '../data/laborCost';
import { livingPressure } from './livingWorld';
import { distOf } from './cityBind';
import { SKILLS, heightRelevant } from './bidPlan';
import { foundationBidBonus } from './foundation';
import { specBidBonus } from './specialization';
import { modeMods } from './hardcore';
import { districtPressure } from './growth';
import { taxFit } from './tax';
import type {
  ActiveContract, ActiveTenderSession, ChemicalBrandId, CompetitorFirm, JobOffer, PhGroup, PricingPackageId, TenderBid,
} from '../types/game';
import type { GameData } from '../types/state';
import { rateIdx, districtBidAdj } from './livingMarket';
import { CHEMICAL_BY_ID, HQ_PREMISES, PRICING_PACKAGES, marketRate } from '../data/catalog';
import { cloneData, estimateHours, firmSubCut } from './simulation';
import { book, areaNote, capexNote } from './ledger';
import { liveCompetitor, liveCompetitors, reactToPlayer, worldCompetitors } from './competitors';
import { certMatch } from './training';
import { skillTender, founderBidBonus } from './skills';
import { clamp, shuffle, pureId, uid, type Rng } from './rng';
import { makeTenderCounter } from './tenderCounter';
import { bidRepBonus, repFor } from './reputation2';
import { ausbildungBid } from './ausbildung';
import { mktBid } from './marketing';
import { optionLoyalty, optionPriceFactor } from './serviceOptions';

export const DUMPING_FLOOR = 0.78; // Unter 78 % des Marktpreises = Unterbietung → Ausschluss bei öffentlicher Ausschreibung
/** v1.29: voraussichtlicher Monatsverdienst aus den zugewiesenen Verträgen (Grundlage für Minijob-Prämien-Prüfung). */
/** v1.62.6: EINE Umrechnung Woche → Monat für Lohnanzeigen/Prognosen (Minijob-Grenze, Kassenprognose, Marktlohn). */
export const WEEKS_PER_MONTH = 4.3;
export const plannedMonthlyPay = (s: GameData, emp: import('../types/game').Employee): number => s.contracts.filter((c) => c.assignedEmployeeId === emp.id).reduce((acc, c) => acc + estimateHours(c.offer, emp) * (c.offer.frequencyPerWeek === 0 ? (emp.employmentType === 'MINIJOB' ? 1 : 0.3) : emp.employmentType === 'MINIJOB' ? Math.ceil(c.offer.frequencyPerWeek * 30 / 7) : c.offer.frequencyPerWeek * WEEKS_PER_MONTH) * emp.hourlyGross, 0);
export const MINIJOB_LIMIT = 603; // Verdienstgrenze Minijob (Annahme, an einer Stelle anpassbar)

export interface TenderInput {
  pricingPackage: PricingPackageId;
  hourlyRateNet: number;
  brandId: ChemicalBrandId;
  phGroup: PhGroup;
  employeeId: string; // leer bei Subunternehmer-Vergabe
  machineId: string | null;
  scheduledDays: number[];
  qualityBonus: boolean; // Qualitätsgarantie: +Qualität, −3 % Preis
  freeDeepClean: boolean; // Gratis-Grundreinigung zum Start: +Qualität, kostet einmalig Geld
  partnerId?: string; // Weitergabe an Subunternehmer
  plan?: import('../types/game').BidPlan; // v1.42: Kalkulation ohne Namen
}

// ---------- Regeln ----------

export function isPublicTender(o: JobOffer): boolean {
  if (o.isSubcontractFromCorp || o.isUrgentNotdienst) return false;
  return o.segment === 'GROSSKONZERN' || ((o.segment === 'MITTELSTAND' || o.segment === 'HAUSVERWALTUNG') && o.areaM2 >= 300);
}

export function tenderWeights(o: JobOffer): ActiveTenderSession['weighting'] {
  if (o.requiresEco) return { priceWeight: 0.4, qualityWeight: 0.3, ecoWeight: 0.3 };
  if (o.segment === 'GROSSKONZERN') return { priceWeight: 0.4, qualityWeight: 0.35, ecoWeight: 0.25 };
  return { priceWeight: 0.5, qualityWeight: 0.35, ecoWeight: 0.15 };
}

/** Gemeinsame Prüfung für Schnell-Angebot und Ausschreibung. Gibt Fehlertext oder null zurück. */
export function validateAssignment(s: GameData, offer: JobOffer, a: { employeeId: string; machineId: string | null; partnerId?: string; brandId: ChemicalBrandId; pricingPackage: PricingPackageId; scheduledDays: number[]; unassigned?: boolean }): string | null {
  if (!s.hq || !s.setup) return 'Kein Spiel aktiv.';
  const pkg = PRICING_PACKAGES[a.pricingPackage];
  if (pkg.urgentOnly && !offer.isUrgentNotdienst) return 'Express-Tarif nur für Notdienste.';
  if (offer.isUrgentNotdienst && a.pricingPackage !== 'NOTDIENST_EXPRESS') return 'Notdienste müssen zum Express-Tarif angeboten werden.';
  if (offer.segment === 'GROSSKONZERN' && !offer.isSubcontractFromCorp && s.hq.premiseType === 'HOMEOFFICE_GARAGE') return 'Konzerne arbeiten nicht mit Garagen-Firmen – such dir ein Gewerbeobjekt.';
  if (s.contracts.length >= HQ_PREMISES[s.hq.premiseType].maxContracts) return 'Kapazität deines Standorts erreicht.';
  if (a.partnerId) {
    const f = liveCompetitor(s, a.partnerId);
    if (!f || !f.canActAsSubcontractor || f.acquiredBy) return 'Dieser Betrieb arbeitet nicht (mehr) als Subunternehmer.';
    if (offer.requiresRki && !(f.specialty.includes('RKI') || f.tier === 'KONZERN')) return `${f.name} hat keine RKI-Zulassung.`;
    return null;
  }
  const emp = s.employees.find((e) => e.id === a.employeeId);
  if (!emp && !a.unassigned) return 'Wähle einen Mitarbeiter.';
  if (emp) {
  if (offer.requiresRki && !emp.certificates.includes('RKI')) return `${emp.name} hat kein RKI-Zertifikat.`;
  if (offer.requiresHeightCert && !emp.certificates.includes('HOEHENARBEIT')) return `${emp.name} hat keinen Höhenschein.`;
  const clash = s.contracts.some((c) => c.assignedEmployeeId === emp.id && c.offer.requiredShift === offer.requiredShift && c.scheduledDays.some((d) => a.scheduledDays.includes(d)));
  if (clash) return `${emp.name} ist in dieser Schicht bereits verplant.`;
  if (emp.employmentType === 'MINIJOB') {
    const visitsPerMonth = (o: JobOffer) => (o.frequencyPerWeek === 0 ? 1 : Math.ceil(o.frequencyPerWeek * 30 / 7)); // v1.58.1: Worst-Case im 30-Tage-Monat (z. B. 2×/Woche → bis 9 Einsätze statt 8,6)
    const load = (o: JobOffer) => estimateHours(o, emp) * visitsPerMonth(o) * emp.hourlyGross;
    const projected = s.contracts.filter((c) => c.assignedEmployeeId === emp.id).reduce((acc, c) => acc + load(c.offer), 0) + load(offer) + (emp.monthlyBonus ?? 0); // v1.29: Prämien zählen mit
    if (projected > MINIJOB_LIMIT) return `${emp.name} ist Minijobber (Grenze ${MINIJOB_LIMIT} €/Monat) – geplant wären ca. ${Math.round(projected)} €.`;
  }
  }
  if (a.machineId) {
    const m = s.machines.find((x) => x.id === a.machineId);
    if (!m) return 'Gerät nicht vorhanden.';
    if (m.brokenDown) return `${m.name} ist defekt.`;
    if (m.requiresTransporter && !s.fleet.some((v) => v.canCarryHeavyMachines)) return `${m.name} braucht einen Transporter mit Rampe.`;
    if (offer.maxNoiseDb !== undefined && m.noiseDb > offer.maxNoiseDb) return `${m.name} ist zu laut (${m.noiseDb} dB > ${offer.maxNoiseDb} dB).`;
  }
  return null;
}

/** Zuschlagswahrscheinlichkeit beim Schnell-Angebot (kleine Aufträge ohne Ausschreibung). */
export const QUICK_BID = { base: 0.5, priceSlope: 2.5, min: 0.03, max: 0.9, repWeight: 1.4, discSat: 0.45, discRef: 0.2 } as const;
/** v1.51: Preis-Effekt auf die Zuschlag-Chance. Aufpreis wirkt linear wie bisher; Rabatte haben abnehmenden Ertrag (−15 % bringt nicht mehr das 1,5-Fache von −10 %),
 *  bei Premium-Kunden (Luxus/gehoben, medizinisch) wirkt ein Kampfpreis misstrauisch. */
export function priceEffect(ratio: number, offer: Pick<JobOffer, 'districtId' | 'segment'>, s: GameData): number {
  if (ratio >= 1) return -(ratio - 1) * QUICK_BID.priceSlope;
  const disc = 1 - ratio; const gain = QUICK_BID.priceSlope * disc * (1 - QUICK_BID.discSat * clamp(disc / QUICK_BID.discRef, 0, 1));
  const cls = distOf(s.setup, offer.districtId)?.incomeClass;
  const premium = cls === 'LUXUS' || cls === 'GEHOBEN' ? 0.5 : 0; const doubt = premium * Math.max(0, disc - 0.08) * 1.2; // Premiumkunden: >8 % Rabatt = Qualitätszweifel
  return gain - doubt;
}
/** Hinweis bei aggressivem Rabatt (UI). */
export const discountNote = (ratio: number): string | null => ratio < 0.88 ? 'Starker Rabatt: die Marge schrumpft stark, und viele Kunden zweifeln bei Kampfpreisen an der Qualität – der Zuschlag wird nicht mehr im gleichen Maß wahrscheinlicher.' : ratio < 0.94 ? 'Rabatt über 6 %: spürbarer Druck auf die Marge – Qualität und Ruf überzeugen oft mehr als der Preis.' : null;
export function quickBidWinProbability(s: GameData, offer: JobOffer, effectiveRate: number, partner?: CompetitorFirm): number {
  if (offer.isSubcontractFromCorp) return 0.95;
  const starterBonus = offer.starter ? 0.32 : 0; // v1.47: Einsteiger-Auftrag ≈ 80 % zum Marktpreis
  const market = marketRate(offer, distOf(s.setup, offer.districtId)) * rateIdx(s);
  const ratio = effectiveRate / (market * (offer.isUrgentNotdienst ? 1.6 : 1));
  const repBonus = bidRepBonus(s, offer.segment); // v1.35: Privat- bzw. Gewerbe-Reputation
  const sales = offer.segment === 'HAUSVERWALTUNG' || offer.segment === 'MITTELSTAND' ? s.officeStaff.filter((o) => o.role === 'VERTRIEB').reduce((a, o) => a + o.efficiencyBonus, 0) : 0;
  const p = QUICK_BID.base + priceEffect(ratio, offer, s) + repBonus * QUICK_BID.repWeight + sales + (partner ? (partner.reputation - s.reputation) / 300 : 0) + (offer.hotFrom ? 0.12 : 0) + founderBidBonus(s) + foundationBidBonus(s, offer.segment) + starterBonus + specBidBonus(s, offer) + (offer.upsell ? 0.3 : 0) + ausbildungBid(s, isPublicTender(offer)) + mktBid(s, offer, isPublicTender(offer)); // „heißer“ Auftrag: weniger Konkurrenz; v1.20 Verhandlung des Gründers
  const sens = modeMods(s).priceSens * clamp(ratio - 0.95, 0, 0.5) * 4; // v1.14: Haifischbecken – Kunden reagieren auf Aufpreise
  // v1.52: Zweitversuch – der Kunde ist reserviert (−6 Pkt.); ohne spürbares Entgegenkommen (< 3 % günstiger) fast chancenlos
  const retry = offer.retried ? (offer.retryPrev !== undefined && effectiveRate >= offer.retryPrev * 0.97 ? -0.2 : -0.06) : 0;
  return clamp(p - sens + retry + taxFit(s, offer.segment) + districtPressure(s, offer.districtId) + livingPressure(s) + districtBidAdj(s, offer), QUICK_BID.min, QUICK_BID.max);
}

// ---------- Gebote ----------

const tierEco = (f: CompetitorFirm, offer: JobOffer): number => {
  const base = f.tier === 'SPEZIALIST' || f.tier === 'KONZERN' ? 70 : f.tier === 'FAMILIENBETRIEB' ? 45 : 30;
  return offer.requiresEco && base < 60 ? Math.max(15, base - 15) : base;
};
const firmHasRki = (f: CompetitorFirm) => f.specialty.includes('RKI') || f.tier === 'KONZERN';

function competitorBid(f: CompetitorFirm, offer: JobOffer, market: number, hours: number, r: Rng, prev?: TenderBid): TenderBid {
  const lim = (x: number) => rivalRate(offer.serviceType, market, x); // v1.73.0: nie unter Lohnkosten × 1,35 bzw. −15 % Marktsatz
  const floor = lim(f.priceMultiplier * (f.tier === 'DUMPING' ? 0.8 : 0.88));
  const rate = prev
    ? Math.max(floor, prev.hourlyRateNet * (1 - (0.02 + r() * 0.04)))
    : lim(f.priceMultiplier * (0.97 + r() * 0.08));
  const hourly = Math.round(rate * 100) / 100;
  const quality = prev?.qualityScore ?? Math.round(clamp(f.reputation * 0.85 + 8 + (r() - 0.5) * 10, 5, 100));
  const eco = prev?.ecoScore ?? tierEco(f, offer);
  let note = prev ? 'senkt den Preis' : '';
  let dq = false;
  if (offer.requiresRki && !firmHasRki(f)) { dq = true; note = 'Keine RKI-Zulassung'; }
  else if (hourly < market * DUMPING_FLOOR) { dq = true; note = 'Unterbietung (Dumping) – ausgeschlossen'; }
  return { competitorId: f.id, firmName: f.name, tier: f.tier, hourlyRateNet: hourly, visitTotalNet: Math.round(hourly * hours), qualityScore: quality, ecoScore: eco, totalScore: 0, disqualifiedDumping: dq, note };
}

function playerBid(s: GameData, session: ActiveTenderSession, market: number): TenderBid {
  const o = session.offer;
  const pkg = PRICING_PACKAGES[session.pricingPackage];
  const partner = session.asSubcontractor ? liveCompetitor(s, session.partnerId ?? '') : undefined;
  const emp = s.employees.find((e) => e.id === session.employeeId);
  const machine = session.machineId ? s.machines.find((m) => m.id === session.machineId) : undefined;
  const brand = CHEMICAL_BY_ID[session.brandId];
  const hourly = Math.round(session.playerHourlyRateNet * pkg.rateMult * optionPriceFactor(o.options) * (session.playerQualityBonusAdded ? 0.97 : 1) * 100) / 100;
  const hours = estimateHours(o, emp, machine);

  let quality: number;
  let eco: number;
  let note = '';
  let dq = false;
  if (partner) {
    quality = partner.reputation * 0.8 + 10;
    eco = tierEco(partner, o);
    if (o.requiresRki && !firmHasRki(partner)) { dq = true; note = `${partner.name} ohne RKI-Zulassung`; }
  } else {
    quality = 0.45 * repFor(s, o.segment) + 0.3 * (emp?.stats.sorgfalt ?? 40) + 0.1 * (emp?.stats.chemieKompetenz ?? 40) + 0.1 * (emp?.stats.kundenumgang ?? 40) + 5;
    if (machine && machine.suitableServices.includes(o.serviceType)) quality += 4;
    quality += skillTender(emp, o); // v1.20 Spezialisierung
    if (session.plan) quality += SKILLS[session.plan.skill].quality + (heightRelevant(o) && session.plan.extra !== 'NONE' ? 3 : 0); // v1.42
    quality += Math.min(9, certMatch(emp, o) * 3); // v1.7 Weiterbildung: passende Zertifikate stärken das Gebot
    if (s.hq?.installedUpgrades.includes('GEWERBE_WAESCHEREI')) quality += 3;
    eco = brand?.ecoCertified ? 90 : brand?.allergenFree ? 55 : 30;
    if (o.requiresRki && !brand?.disinfectionRki) { dq = true; note = 'Kein RKI-zugelassenes Mittel gewählt'; }
  }
  if (session.playerQualityBonusAdded) quality += 7;
  if (session.playerFreeDeepCleanAdded) quality += 6;
  if (o.segment === 'MITTELSTAND' || o.segment === 'HAUSVERWALTUNG') quality += s.officeStaff.filter((x) => x.role === 'VERTRIEB').reduce((a, x) => a + x.efficiencyBonus * 30, 0);
  if (!dq && session.isPublicTender && hourly < market * DUMPING_FLOOR) { dq = true; note = 'Unterbietung (Dumping) – ausgeschlossen'; }
  return { competitorId: 'PLAYER', firmName: 'Du', tier: 'PLAYER', hourlyRateNet: hourly, visitTotalNet: Math.round(hourly * hours), qualityScore: Math.round(clamp(quality, 5, 100)), ecoScore: eco, totalScore: 0, disqualifiedDumping: dq, note };
}

export function scoreBids(bids: TenderBid[], w: ActiveTenderSession['weighting']): TenderBid[] {
  const valid = bids.filter((b) => !b.disqualifiedDumping);
  const lowest = valid.length ? Math.min(...valid.map((b) => b.hourlyRateNet)) : 1;
  return bids.map((b) => {
    if (b.disqualifiedDumping) return { ...b, totalScore: 0 };
    const price = clamp((lowest / b.hourlyRateNet) * 100, 0, 100);
    return { ...b, totalScore: Math.round((w.priceWeight * price + w.qualityWeight * b.qualityScore + w.ecoWeight * b.ecoScore) * 10) / 10 };
  });
}

const withInput = (session: ActiveTenderSession, i: Partial<TenderInput>): ActiveTenderSession => ({
  ...session,
  pricingPackage: i.pricingPackage ?? session.pricingPackage,
  playerHourlyRateNet: i.hourlyRateNet ?? session.playerHourlyRateNet,
  playerQualityBonusAdded: i.qualityBonus ?? session.playerQualityBonusAdded,
  playerFreeDeepCleanAdded: i.freeDeepClean ?? session.playerFreeDeepCleanAdded,
  brandId: i.brandId ?? session.brandId,
  phGroup: i.phGroup ?? session.phGroup,
  machineId: i.machineId === undefined ? session.machineId : i.machineId,
});

export function startTender(s: GameData, offer: JobOffer, input: TenderInput, r: Rng): { session: ActiveTenderSession } | { error: string } {
  const err = validateAssignment(s, offer, { ...input, unassigned: !!input.plan && !input.employeeId });
  if (err) return { error: err };
  if (!isPublicTender(offer)) return { error: 'Für diese Anfrage gibt es keine Ausschreibung.' };
  const district = distOf(s.setup, offer.districtId);
  const market = marketRate(offer, district) * rateIdx(s);
  const partner = input.partnerId ? liveCompetitor(s, input.partnerId) : undefined;
  const big = offer.segment === 'GROSSKONZERN' || offer.areaM2 >= 800;
  const pool = [...liveCompetitors(s), ...worldCompetitors(s)].filter((f) => !s.ownedFirms.includes(f.id) && !f.acquiredBy && f.id !== input.partnerId && (big || f.tier !== 'KONZERN'));
  const rivals = shuffle(r, pool).slice(0, 4);
  const base: ActiveTenderSession = {
    offer, round: 1, isPublicTender: true, weighting: tenderWeights(offer), pricingPackage: input.pricingPackage,
    playerHourlyRateNet: input.hourlyRateNet, playerQualityBonusAdded: input.qualityBonus, playerFreeDeepCleanAdded: input.freeDeepClean,
    brandId: input.brandId, phGroup: input.phGroup, machineId: input.machineId, employeeId: input.employeeId, scheduledDays: input.scheduledDays,
    asSubcontractor: !!partner, partnerCutPercent: partner ? firmSubCut(s, partner.id) : 0, partnerId: partner?.id, bids: [],
  };
  const emp = s.employees.find((e) => e.id === input.employeeId);
  const hours = estimateHours(offer, emp);
  (base as ActiveTenderSession).plan = input.plan;
  const bids = [playerBid(s, base, market), ...rivals.map((f) => competitorBid(f, offer, market, hours, r))];
  return { session: { ...base, bids: scoreBids(bids, base.weighting) } };
}

export interface TenderResult { won: boolean; winner: TenderBid; message: string }

/** Nächste Runde: Spieler passt Gebot an, Konkurrenz reagiert, schwächster Bieter scheidet aus. Runde 3 entscheidet. */
export function advanceTender(s: GameData, session: ActiveTenderSession, update: Partial<TenderInput>, r: Rng): { session: ActiveTenderSession; result: TenderResult | null } {
  const district = distOf(s.setup, session.offer.districtId);
  const market = marketRate(session.offer, district) * rateIdx(s);
  const next = withInput({ ...session, round: Math.min(3, session.round + 1) as 1 | 2 | 3 }, update);
  const emp = s.employees.find((e) => e.id === next.employeeId);
  const machine = next.machineId ? s.machines.find((m) => m.id === next.machineId) : undefined;
  const hours = estimateHours(next.offer, emp, machine);
  const rivals = session.bids.filter((b) => b.competitorId !== 'PLAYER').map((b) => competitorBid(liveCompetitor(s, b.competitorId)!, next.offer, market, hours, r, b));
  let bids = scoreBids([playerBid(s, next, market), ...rivals], next.weighting);
  if (next.round < 3) {
    const rivalsLeft = bids.filter((b) => b.competitorId !== 'PLAYER');
    if (rivalsLeft.length > 2) {
      const weakest = [...rivalsLeft].sort((a, b) => a.totalScore - b.totalScore)[0];
      bids = bids.filter((b) => b.competitorId !== weakest.competitorId);
    }
  }
  const out = { ...next, bids };
  if (next.round < 3) return { session: out, result: null };
  const ranking = [...bids].sort((a, b) => b.totalScore - a.totalScore);
  const winner = ranking[0];
  const me = bids.find((b) => b.competitorId === 'PLAYER')!;
  const won = winner.competitorId === 'PLAYER' && !me.disqualifiedDumping;
  if (!won && !session.counter) { const counter = makeTenderCounter(bids, r); if (counter) return { session: { ...out, counter }, result: null }; } // v1.8: knapp unterlegen → Gegenangebot
  return { session: out, result: { won, winner, message: won ? `Zuschlag! Punkte ${winner.totalScore}.` : me.disqualifiedDumping ? `Ausgeschlossen: ${me.note}.` : `${winner.firmName} gewinnt (${winner.totalScore} Pkt. vs. deine ${me.totalScore}).` } };
}

// ---------- Vertrag ----------

export function makeContract(s: GameData, offer: JobOffer, i: Pick<TenderInput, 'pricingPackage' | 'brandId' | 'phGroup' | 'employeeId' | 'machineId' | 'scheduledDays' | 'partnerId' | 'plan'> & { effectiveRate: number; loyaltyBonus?: number }): ActiveContract {
  const emp = s.employees.find((e) => e.id === i.employeeId);
  const machine = i.machineId ? s.machines.find((m) => m.id === i.machineId) : undefined;
  return {
    id: pureId('con', `${offer.id}|${s.day}`, s.contracts.map((x) => x.id)), plan: i.plan?.fixedNet ? { ...i.plan, fixedRate: i.effectiveRate } : i.plan, offer, pricingPackage: i.pricingPackage, agreedHourlyRateNet: i.effectiveRate,
    estimatedHoursPerVisit: estimateHours(offer, emp, machine), selectedBrand: i.brandId, selectedPh: i.phGroup,
    assignedMachineId: i.partnerId ? null : i.machineId, assignedEmployeeId: i.partnerId ? '' : i.employeeId, scheduledDays: i.scheduledDays,
    subcontractedToPartner: !!i.partnerId, partnerCutPercent: i.partnerId ? firmSubCut(s, i.partnerId) : 0, partnerId: i.partnerId,
    satisfaction: 70, clientLoyalty: 40 + (s.customers[offer.clientName] ? 20 : 0) + (i.loyaltyBonus ?? 0) + optionLoyalty(offer.options),
    customerStatus: s.customers[offer.clientName]?.status ?? 'NEUKUNDE', weeksActive: 0, cleanVisitsStreak: 0,
    endDay: s.day + 90, hasKey: !!s.hq?.installedUpgrades.includes('SCHLUESSELTRESOR'),
  };
}

export function applyTenderOutcome(s: GameData, session: ActiveTenderSession, result: TenderResult): GameData {
  const n = cloneData(s);
  const o = session.offer;
  n.tender = null;
  n.offers = n.offers.filter((x) => x.id !== o.id);
  const log = (type: 'SUCCESS' | 'WARNING', text: string) => { n.log = [{ day: n.day, type, text }, ...n.log].slice(0, 120); };
  const district = distOf(n.setup, o.districtId);
  const mkt = marketRate(o, district) * rateIdx(n);
  const cLog = (t: 'INFO' | 'WARNING', text: string) => { n.log = [{ day: n.day, type: t, text }, ...n.log].slice(0, 120); };
  if (!result.won) {
    log('WARNING', `Ausschreibung ${o.title} verloren: ${result.message}`);
    reactToPlayer(n, { kind: 'TENDER_LOSS', rate: session.playerHourlyRateNet, market: mkt, winnerId: result.winner.competitorId }, cLog);
    return n;
  }
  const me = session.bids.find((b) => b.competitorId === 'PLAYER')!;
  const emp = n.employees.find((e) => e.id === session.employeeId);
  if (session.playerFreeDeepCleanAdded) {
    const cost = Math.round(estimateHours(o, emp) * ((emp?.hourlyGross || 15) * 1.21 + 4));
    n.cash -= cost; areaNote(n, cost); book(n, 'CONCESSIONS', -cost, 'Gratis-Grundreinigung');
    log('WARNING', `Gratis-Grundreinigung kostet ${cost} €.`);
  }
  const c = makeContract(n, o, { pricingPackage: session.pricingPackage, brandId: session.brandId, phGroup: session.phGroup, employeeId: session.employeeId, machineId: session.machineId, scheduledDays: session.scheduledDays, partnerId: session.partnerId, plan: session.plan, effectiveRate: me.hourlyRateNet, loyaltyBonus: 10 });
  n.contracts.push(c);
  n.reputation = clamp(n.reputation + (o.segment === 'GROSSKONZERN' ? 2 : 1), 0, 100);
  log('SUCCESS', `Ausschreibung gewonnen: ${o.title} zu ${me.hourlyRateNet.toFixed(2)} €/h.`);
  const runnerUp = [...session.bids].filter((b) => b.competitorId !== 'PLAYER' && !b.disqualifiedDumping).sort((a, b) => b.totalScore - a.totalScore)[0];
  reactToPlayer(n, { kind: 'TENDER_WIN', rate: me.hourlyRateNet, market: mkt, rivalIds: runnerUp ? [runnerUp.competitorId] : [] }, cLog);
  return n;
}

// ---------- M&A ----------

export function checkBuyout(s: GameData, firmId: string): { ok: boolean; price: number; reason: string } {
  const f = liveCompetitor(s, firmId);
  if (!f) return { ok: false, price: 0, reason: 'Unbekannte Firma.' };
  if (s.ownedFirms.includes(firmId)) return { ok: false, price: 0, reason: 'Bereits übernommen.' };
  if (f.acquiredBy) return { ok: false, price: 0, reason: `Bereits von ${liveCompetitor(s, f.acquiredBy)?.name ?? 'einem Konkurrenten'} übernommen.` };
  if (f.tier === 'KONZERN') return { ok: false, price: f.buyoutPrice, reason: 'Konzerne stehen nicht zum Verkauf.' };
  if (s.reputation < 30) return { ok: false, price: f.buyoutPrice, reason: 'Reputation ≥ 30 nötig (Bank-Finanzierung).' };
  if (s.cash < f.buyoutPrice) return { ok: false, price: f.buyoutPrice, reason: 'Nicht genug Geld.' };
  return { ok: true, price: f.buyoutPrice, reason: '' };
}

export function applyBuyout(s: GameData, firmId: string): GameData {
  const chk = checkBuyout(s, firmId);
  if (!chk.ok) return s;
  const f = liveCompetitor(s, firmId)!;
  const n = cloneData(s);
  n.cash -= chk.price; capexNote(n, chk.price); book(n, 'ACQUISITIONS', -chk.price, `Übernahme ${f.name}`);
  n.ownedFirms.push(firmId);
  n.reputation = clamp(n.reputation + (f.tier === 'DUMPING' ? -3 : f.reputation > 70 ? 3 : 1), 0, 100);
  n.log = [{ day: n.day, type: 'SUCCESS' as const, text: `${f.name} übernommen (${chk.price.toLocaleString('de-DE')} €). Gewinnanteil ca. ${Math.round(f.monthlyProfit * 0.5)} €/Monat; als Subunternehmer nur 10 % Abzug.` }, ...n.log].slice(0, 120);
  return n;
}
