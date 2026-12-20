import type { JobOffer } from '../types/game';
import { distOf } from '../engine/cityBind';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n';
import { MARKET, districtRepOf } from '../engine/livingMarket';
import { Badge } from './ui';

/** v1.45: Badges Neueröffnung / Empfehlung aus [Stadtteil] / Übergabereinigung / schwacher Stadtteil-Ruf (Angebotskarte + Detailfenster). */
export default function OfferTags({ offer }: { offer: JobOffer }) {
  const t = useT(); const s = useGameStore();
  const dn = (id: string) => distOf(s.setup, id)?.name ?? '';
  const rep = districtRepOf(s, offer.districtId);
  return (
    <>
      {distOf(s.setup, offer.districtId)?.suburb && <span data-testid="badge-umland"><Badge tone="violet" title={t('Umland: längere Anfahrt, dafür wird die „Anfahrtspauschale Umland“ automatisch berechnet.')}>🛣️ {t('Umland')}</Badge></span>}
      {offer.opening && <span data-testid="badge-opening"><Badge tone="green" title={t('Ein Geschäft eröffnet neu im Stadtteil und sucht eine Reinigungsfirma.')}>🏪 {t('Neueröffnung')}</Badge></span>}
      {offer.recommendedFrom && <span data-testid="badge-rec"><Badge tone="green" title={t('Zufriedene Kunden empfehlen dich: Zuschlag-Chance +{n} Pkt., der Kunde feilscht weniger.', { n: Math.round(MARKET.warmBonus * 100) })}>🗣️ {t('Empfehlung aus {district}', { district: dn(offer.recommendedFrom) })}</Badge></span>}
      {offer.handover && <span data-testid="badge-handover"><Badge tone="amber" title={t('Der Kunde schließt den Betrieb und bittet zum Abschied um eine Endreinigung (Zahlung in 14 Tagen, ohne Ruf-Strafe).')}>🚪 {t('Übergabereinigung')}</Badge></span>}
      {rep < MARKET.repCold && !offer.recommendedFrom && <span data-testid="badge-coldrep"><Badge tone="red" title={t('Schwacher Stadtteil-Ruf: Zuschlag-Chance −{n} Pkt. in diesem Stadtteil.', { n: Math.round(MARKET.coldMalus * 100) })}>📉 {t('Stadtteil-Ruf niedrig')}</Badge></span>}
    </>
  );
}
