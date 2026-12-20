/**
 * Gegenangebote (v1.4): Nach einem erfolgreichen Schnell-Angebot kann der Kunde nachverhandeln
 * (−5…8 % Preis, kostenlose Grundreinigung oder kostenlose Qualitätskontrolle). Der Spieler wählt
 * ACCEPT (sicher, aber teurer), COMPROMISE (Mitte, Risiko Absage) oder REJECT (alter Preis, größeres Risiko).
 * Alles rein: arbeitet auf einer Kopie (`cloneData`). Öffentliche Ausschreibungen verhandeln bereits in 3 Runden und bekommen keine Gegenangebote.
 */
import { rateIdx } from './livingMarket';
import { distOf } from './cityBind';
import type { ChemicalBrandId, CompetitorFirm, JobOffer, PhGroup, PricingPackageId } from '../types/game';
import type { GameData } from '../types/state';
import { marketRate } from '../data/catalog';
import { cloneData, estimateHours, officeBonus } from './simulation';
import { book, areaNote } from './ledger';
import { liveCompetitor, reactToPlayer } from './competitors';
import { makeContract, validateAssignment } from './tenderEngine';
import { chance, clamp, pick, randInt, pureId, uid, type Rng } from './rng';

export type CounterKind = 'PRICE' | 'DEEP_CLEAN' | 'QUALITY_CHECK';
export type CounterChoice = 'ACCEPT' | 'COMPROMISE' | 'REJECT';
export const COUNTER_TTL_DAYS = 3;
export const COUNTER_CHANCE = { base: 0.28, overpriced: 0.2, cheapFactor: 0.25, min: 0.03, max: 0.7 } as const;
export const KIND_LABEL: Record<CounterKind, string> = { PRICE: 'Preisnachlass', DEEP_CLEAN: 'Gratis-Grundreinigung', QUALITY_CHECK: 'Gratis-Qualitätskontrolle' };

export interface CounterAssignment {
  pricingPackage: PricingPackageId; brandId: ChemicalBrandId; phGroup: PhGroup; employeeId: string; machineId: string | null; scheduledDays: number[]; partnerId?: string; plan?: import('../types/game').BidPlan;
}
export interface CounterOffer {
  id: string;
  offer: JobOffer;
  clientName: string;
  kind: CounterKind;
  assignment: CounterAssignment;
  originalRate: number; // vom Spieler gebotener Stundensatz (netto, inkl. Paket)
  market: number;
  discountPct: number; // nur PRICE
  cost: number; // einmalige Kosten der Gratis-Leistung (volle Forderung)
  flex: number; // Verhandlungsbereitschaft 0–1
  text: string;
  /** v1.63: Nachverhandlung nach knapp verfehltem Zuschlag (statt sofortiger Absage) */ nego?: true;
  createdDay: number;
  expiresDay: number;
}
export interface CounterTerms { rate: number; cost: number; label: string }
export interface CounterOption { choice: CounterChoice; label: string; terms: CounterTerms; successPct: number; marginDeltaPct: number; hint: string }

const wageCost = (s: GameData, offer: JobOffer, employeeId: string) => {
  const emp = s.employees.find((e) => e.id === employeeId);
  return estimateHours(offer, emp) * ((emp?.hourlyGross || 15) * 1.21 + 4);
};

/** Würfelt, ob der Kunde nachverhandelt, und erzeugt das Gegenangebot (oder null). */
export function maybeCounter(s: GameData, offer: JobOffer, a: CounterAssignment, rate: number, market: number, r: Rng): CounterOffer | null {
  if (offer.isSubcontractFromCorp || offer.isUrgentNotdienst) return null;
  const ratio = rate / market;
  let p: number = COUNTER_CHANCE.base + (ratio > 1.05 ? COUNTER_CHANCE.overpriced : 0);
  if (ratio < 0.95) p *= COUNTER_CHANCE.cheapFactor;
  p *= offer.segment === 'PRIVAT' ? 0.6 : offer.segment === 'GROSSKONZERN' ? 1.5 : offer.segment === 'KLEINGEWERBE' ? 1 : 1.3;
  const status = s.customers[offer.clientName]?.status;
  if (status === 'STAMMKUNDE' || status === 'VIP_PARTNER') p *= 0.8;
  if (!chance(r, clamp(p, COUNTER_CHANCE.min, COUNTER_CHANCE.max))) return null;

  const kind: CounterKind = pick(r, offer.segment === 'PRIVAT' ? ['PRICE', 'PRICE', 'DEEP_CLEAN'] as const : ['PRICE', 'PRICE', 'DEEP_CLEAN', 'QUALITY_CHECK'] as const);
  const flex = clamp(0.5 + (s.reputation - 50) / 200 + (status === 'VIP_PARTNER' ? 0.2 : status === 'STAMMKUNDE' ? 0.1 : 0) + (ratio > 1.05 ? -0.05 : 0.05) + officeBonus(s, 'VERTRIEB'), 0.25, 0.85);
  const discountPct = kind === 'PRICE' ? randInt(r, 5, 8) : 0;
  const base = wageCost(s, offer, a.employeeId);
  const cost = kind === 'DEEP_CLEAN' ? Math.round(base) : kind === 'QUALITY_CHECK' ? Math.round(base * 0.3 * 3) : 0;
  const text = kind === 'PRICE'
    ? `${offer.clientName} will unterschreiben, wenn du den Stundensatz um ${discountPct} % senkst (${rate.toFixed(2)} → ${(rate * (1 - discountPct / 100)).toFixed(2)} €/h).`
    : kind === 'DEEP_CLEAN' ? `${offer.clientName} verlangt zum Start eine kostenlose Grundreinigung (ca. ${cost} € Aufwand für dich).`
    : `${offer.clientName} will in den ersten 3 Monaten monatlich eine kostenlose Qualitätskontrolle vor Ort (ca. ${cost} € Aufwand).`;
  return { id: pureId('ctr', `${offer.id}|${s.day}`, (s.counters ?? []).map((x) => x.id)), offer, clientName: offer.clientName, kind, assignment: a, originalRate: rate, market, discountPct, cost, flex, text, createdDay: s.day, expiresDay: s.day + COUNTER_TTL_DAYS };
}

export const compromiseChance = (co: CounterOffer) => co.nego ? clamp(0.3 + 0.5 * co.flex, 0.25, 0.75) : clamp(0.55 + 0.4 * co.flex, 0.5, 0.9);
export const rejectChance = (co: CounterOffer) => co.nego ? clamp(0.04 + 0.2 * co.flex, 0.03, 0.2) : clamp(0.15 + 0.6 * co.flex, 0.1, 0.7);

/** v1.63: Nachverhandlung – Preis knapp über der Schmerzgrenze des Kunden (bis +15 %): statt sofortiger Absage genau ein Gegenvorschlag. Deterministisch (kein Zufall). */
export const NEGO = { minP: 0.12, maxOver: 1.15, accept: 1.04 } as const;
export function maybeNegotiate(s: GameData, offer: JobOffer, a: CounterAssignment, rate: number, refMarket: number, p: number): CounterOffer | null {
  if (offer.isSubcontractFromCorp || offer.isUrgentNotdienst || offer.retried || refMarket <= 0) return null;
  if (s.reputation < 30 || p < NEGO.minP) return null; // Ruf/Chance zu schlecht → klare Absage
  const target = Math.round(refMarket * NEGO.accept * 100) / 100; const over = rate / target;
  if (over <= 1 || over > NEGO.maxOver) return null;
  const discountPct = Math.max(1, Math.round((1 - target / rate) * 1000) / 10);
  const status = s.customers[offer.clientName]?.status;
  const flex = clamp(0.5 + (s.reputation - 50) / 200 + (status === 'VIP_PARTNER' ? 0.2 : status === 'STAMMKUNDE' ? 0.1 : 0) + officeBonus(s, 'VERTRIEB'), 0.25, 0.85);
  const text = `${offer.clientName}: Der Preis ist ihm etwas zu hoch (${rate.toFixed(2)} €/h, ${Math.round((over - 1) * 100)} % über seiner Schmerzgrenze). Gegenvorschlag: ${target.toFixed(2)} €/h (−${discountPct} %).`;
  return { id: pureId('ctr', `${offer.id}|${s.day}|nego`, (s.counters ?? []).map((x) => x.id)), offer, clientName: offer.clientName, kind: 'PRICE', assignment: a, originalRate: rate, market: refMarket, discountPct, cost: 0, flex, text, nego: true, createdDay: s.day, expiresDay: s.day + COUNTER_TTL_DAYS };
}

export function counterTerms(co: CounterOffer, choice: CounterChoice): CounterTerms {
  const f = choice === 'ACCEPT' ? 1 : choice === 'COMPROMISE' ? 0.5 : 0;
  if (co.kind === 'PRICE') {
    const d = Math.round(co.discountPct * f * 10) / 10;
    return { rate: Math.round(co.originalRate * (1 - d / 100) * 100) / 100, cost: 0, label: d > 0 ? `−${d} % Preis` : 'Preis bleibt' };
  }
  const cost = Math.round(co.cost * f);
  return { rate: co.originalRate, cost, label: cost > 0 ? `${co.kind === 'DEEP_CLEAN' ? 'Grundreinigung' : 'Qualitätskontrollen'} ${choice === 'COMPROMISE' ? '(halb) ' : ''}≈ ${cost} €` : 'keine Zugabe' };
}

/** Die drei Antworten mit Konditionen, Erfolgschance und Margen-Wirkung (für die UI). */
export function counterOptions(co: CounterOffer): CounterOption[] {
  const mk = (choice: CounterChoice, label: string, successPct: number, hint: string): CounterOption => {
    const terms = counterTerms(co, choice);
    return { choice, label, terms, successPct, marginDeltaPct: co.kind === 'PRICE' ? Math.round((terms.rate / co.originalRate - 1) * 1000) / 10 : 0, hint };
  };
  return [
    mk('ACCEPT', 'Annehmen', 100, 'Sicherer Vertrag, aber du zahlst den vollen Preis der Forderung.'),
    mk('COMPROMISE', 'Kompromiss (Mitte)', Math.round(compromiseChance(co) * 100), 'Halbe Forderung. Lehnt der Kunde ab, ist der Auftrag weg.'),
    mk('REJECT', 'Ablehnen (alter Preis)', Math.round(rejectChance(co) * 100), 'Keine Zugeständnisse. Hohes Risiko, dass der Kunde abspringt.'),
  ];
}

/** Unterschreibt ein Schnell-Angebot: Vertrag anlegen, Einmalkosten buchen, Konkurrenz reagieren lassen. Rein. */
export function signQuickBid(s: GameData, offer: JobOffer, a: CounterAssignment, o: { rate: number; extraCost?: number; loyaltyBonus?: number; satisfactionBonus?: number; logText?: string }): GameData {
  const n = cloneData(s);
  const log = (type: 'SUCCESS' | 'WARNING' | 'INFO', text: string) => { n.log = [{ day: n.day, type, text }, ...n.log].slice(0, 120); };
  const district = distOf(n.setup, offer.districtId);
  const market = marketRate(offer, district) * rateIdx(s);
  const partner: CompetitorFirm | undefined = a.partnerId ? liveCompetitor(n, a.partnerId) : undefined;
  const c = makeContract(n, offer, { ...a, scheduledDays: a.scheduledDays, effectiveRate: o.rate, loyaltyBonus: o.loyaltyBonus });
  if (o.satisfactionBonus) c.satisfaction = clamp(c.satisfaction + o.satisfactionBonus, 0, 100);
  n.contracts.push(c);
  n.offers = n.offers.filter((x) => x.id !== offer.id);
  if (o.extraCost) { n.cash -= o.extraCost; areaNote(n, o.extraCost); book(n, 'CONCESSIONS', -o.extraCost, `Zugeständnis ${offer.clientName}`); log('WARNING', `Zugeständnis an ${offer.clientName} kostet ${o.extraCost} €.`); }
  if (!offer.isSubcontractFromCorp && !partner) reactToPlayer(n, { kind: 'QUICK_WIN', rate: o.rate, market }, (t, x) => log(t, x));
  log('SUCCESS', o.logText ?? `Zuschlag: ${offer.title} zu ${o.rate.toFixed(2)} €/h${partner ? ` (Partner ${partner.name})` : ''}.`);
  return n;
}

export interface CounterResolution { state: GameData; signed: boolean; message: string }

export function resolveCounter(s: GameData, id: string, choice: CounterChoice, r: Rng): CounterResolution | { error: string } {
  const co = (s.counters ?? []).find((x) => x.id === id);
  if (!co) return { error: 'Gegenangebot abgelaufen.' };
  const err = validateAssignment(s, co.offer, { ...co.assignment, scheduledDays: co.assignment.scheduledDays, unassigned: !!co.assignment.plan });
  const without = (st: GameData) => { st.counters = (st.counters ?? []).filter((x) => x.id !== id); return st; };
  const lose = (why: string): CounterResolution => {
    const n = without(cloneData(s));
    n.log = [{ day: n.day, type: 'WARNING' as const, text: `🤝 ${co.clientName} springt ab: ${why}` }, ...n.log].slice(0, 120);
    return { state: n, signed: false, message: `Auftrag verloren – ${why}` };
  };
  if (err) return lose(`Vertrag nicht mehr möglich (${err})`);
  const p = choice === 'ACCEPT' ? 1 : choice === 'COMPROMISE' ? compromiseChance(co) : rejectChance(co);
  if (!chance(r, p)) return lose(choice === 'COMPROMISE' ? 'der Kompromiss war ihm nicht genug.' : co.nego ? 'er nimmt einen anderen Anbieter.' : 'er besteht auf seiner Forderung.');
  const t = counterTerms(co, choice);
  const goodwill = co.kind !== 'PRICE' && t.cost > 0 ? (co.kind === 'QUALITY_CHECK' ? 8 : 6) * (choice === 'COMPROMISE' ? 0.5 : 1) : 0;
  const n = without(signQuickBid(s, co.offer, co.assignment, {
    rate: t.rate, extraCost: t.cost, loyaltyBonus: Math.round(goodwill), satisfactionBonus: Math.round(goodwill / 2),
    logText: `Zuschlag nach Verhandlung: ${co.offer.title} zu ${t.rate.toFixed(2)} €/h (${KIND_LABEL[co.kind]}: ${t.label}).`,
  }));
  return { state: n, signed: true, message: `Einigung! ${co.offer.title} – ${t.label}.` };
}
