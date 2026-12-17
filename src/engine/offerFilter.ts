/** v1.41: Filter der Anfragen im Büro → Angebote (rein). Ein Angebot kann in mehreren Gruppen liegen (z. B. öffentlich + regelmäßig). */
import type { JobOffer } from '../types/game';
import { isNewService, type NewService, SERVICE_META, SERVICE_REQ } from '../data/services2';
import { isPublicTender } from './tenderEngine';
import { offerSpec } from './specialization';
import { tplOf, tplTags } from './specializationReady';
import type { SpecId } from '../data/specializations';

export type OfferFilter = 'ALL' | 'REGULAR' | 'ONEOFF' | 'SPECIAL' | 'PUBLIC';
export const OFFER_FILTERS: readonly (readonly [OfferFilter, string])[] = [['ALL', 'Alle'], ['REGULAR', 'Regelmäßig'], ['ONEOFF', 'Einzel / Notdienst'], ['SPECIAL', 'Spezial'], ['PUBLIC', 'Öffentlich']];

export function offerMatches(f: OfferFilter, o: JobOffer): boolean {
  if (f === 'ALL') return true;
  const oneOff = o.frequencyPerWeek === 0 || !!o.isUrgentNotdienst;
  if (f === 'ONEOFF') return oneOff;
  if (f === 'REGULAR') return !oneOff;
  if (f === 'PUBLIC') return isPublicTender(o) || (isNewService(o.serviceType) && SERVICE_META[o.serviceType as NewService].group === 'PUBLIC');
  const st = o.serviceType;
  return !!o.requiresRki || st === 'NOTDIENST_BIO' || (isNewService(st) && (SERVICE_META[st].group === 'SPECIAL' || SERVICE_REQ[st].must.length > 0));
}
/** v1.55: Filter nach Spezialisierung (Profil) bzw. Zusatzaufträgen und nach Anforderungs-Tag (RKI, Osmose, Hubbühne …). */
export type SpecFilter = 'ALL' | SpecId | 'UPSELL';
export const TAG_FILTERS = ['RKI', 'Osmose', 'Hubbühne', 'PSA', 'BAU', 'Hochdruck'] as const;
export const specMatches = (f: SpecFilter, o: JobOffer): boolean => f === 'ALL' || (f === 'UPSELL' ? !!o.upsell : offerSpec(o) === f);
export function tagMatches(tag: string, o: JobOffer): boolean { if (tag === 'ALL') return true; const t = tplOf(o); return !!t && tplTags(t).includes(tag); }
export const offerCounts = (offers: JobOffer[]): Record<OfferFilter, number> => Object.fromEntries(OFFER_FILTERS.map(([k]) => [k, offers.filter((o) => offerMatches(k, o)).length])) as Record<OfferFilter, number>;

// ---------- v1.52: Suche & Sortierung ----------
import type { GameData } from '../types/state';
import { PRICING_PACKAGES, marketRate, recommendedPh, SERVICES } from '../data/catalog';
import { quote } from './angebot';
import { DEFAULT_PLAN } from './bidPlan';
import { rateIdx } from './livingMarket';

export type OfferSort = 'EXPIRY' | 'MARGIN' | 'AREA' | 'TYPE';
export const OFFER_SORTS: readonly (readonly [OfferSort, string])[] = [['EXPIRY', 'Frist'], ['MARGIN', 'Marge'], ['AREA', 'Fläche m²'], ['TYPE', 'Auftragsart']];
/** Suchtext: Kunde, Titel, Stadtteil, Auftragsart (Name + Rohwert). */
export function offerSearch(s: Pick<GameData, 'setup'>, o: JobOffer, q: string): boolean {
  const n = q.trim().toLowerCase(); if (!n) return true;
  const d = s.setup?.districts.find((x) => x.id === o.districtId)?.name ?? '';
  return [o.clientName, o.title, d, SERVICES[o.serviceType]?.label ?? '', o.serviceType].some((x) => String(x).toLowerCase().includes(n));
}
/** Erwartete Marge (%) bei Marktpreis mit Standard-Besetzung – dieselbe Rechnung wie das Angebotsformular. */
export function offerMarginPct(s: GameData, o: JobOffer): number {
  const district = s.setup?.districts.find((d) => d.id === o.districtId);
  const xm = o.isUrgentNotdienst ? PRICING_PACKAGES.NOTDIENST_EXPRESS.rateMult : 1; const market = marketRate(o, district) * rateIdx(s);
  try { return quote(s, o, { empId: undefined, brandId: o.requiresRki ? 'ECOLAB_MED' : o.requiresEco ? 'OEKOFROSCH' : 'KIEFER', ph: recommendedPh(o.surface), rate: market * xm, pkg: o.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' : 'BASIS', options: [], plan: { ...DEFAULT_PLAN, skill: o.requiresRki || o.requiresHeightCert ? 'FACHKRAFT' : 'HELFER' } }).marginPct; } catch { return 0; }
}
/** Sortiert (neue Liste). `margins` = vorberechnete Margen je Angebots-ID. */
export function sortOffers(list: JobOffer[], by: OfferSort, margins: Record<string, number>): JobOffer[] {
  const k = [...list]; const tie = (a: JobOffer, b: JobOffer) => (a.id < b.id ? -1 : 1);
  if (by === 'EXPIRY') return k.sort((a, b) => a.expiresInDays - b.expiresInDays || tie(a, b));
  if (by === 'MARGIN') return k.sort((a, b) => (margins[b.id] ?? 0) - (margins[a.id] ?? 0) || tie(a, b));
  if (by === 'AREA') return k.sort((a, b) => b.areaM2 - a.areaM2 || tie(a, b));
  return k.sort((a, b) => String(SERVICES[a.serviceType]?.label ?? a.serviceType).localeCompare(String(SERVICES[b.serviceType]?.label ?? b.serviceType), 'de') || a.expiresInDays - b.expiresInDays || tie(a, b));
}
