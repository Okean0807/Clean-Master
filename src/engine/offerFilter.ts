/** v1.41: Filter der Anfragen im Büro → Angebote (rein). Ein Angebot kann in mehreren Gruppen liegen (z. B. öffentlich + regelmäßig). */
import type { JobOffer } from '../types/game';
import { isNewService, type NewService, SERVICE_META, SERVICE_REQ } from '../data/services2';
import { isPublicTender } from './tenderEngine';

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
export const offerCounts = (offers: JobOffer[]): Record<OfferFilter, number> => Object.fromEntries(OFFER_FILTERS.map(([k]) => [k, offers.filter((o) => offerMatches(k, o)).length])) as Record<OfferFilter, number>;
