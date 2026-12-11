import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import { reqLines, REQ_PENALTY } from '../engine/serviceReq';
import { isNewService, SERVICE_META } from '../data/services2';
import { Badge, Btn } from './ui';

/** v1.41: Pflicht-/Empfohlen-Ausstattung einer Auftragsart gegen den Bestand, mit Sprung in den Einkauf. */
export default function ReqList({ serviceType }: { serviceType: string }) {
  const s = useGameStore(); const t = useT(); const goBuy = useUiStore((x) => x.goBuy);
  if (!isNewService(serviceType)) return null;
  const lines = reqLines(s, serviceType); if (!lines.length) return null;
  const miss = lines.filter((l) => l.kind === 'MUST' && !l.have).length;
  return (
    <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="req-list">
      <div className="mb-1 text-slate-300">{t(SERVICE_META[serviceType].note)}</div>
      {miss > 0 && <div className="mb-1 text-rose-300" data-testid="req-penalty">{t('Pflicht fehlt: Qualität −{n} Punkte je fehlender Position.', { n: REQ_PENALTY })}</div>}
      <ul className="space-y-1">{lines.map((l, i) => (
        <li key={i} className="flex flex-wrap items-center gap-1.5">
          <Badge tone={l.have ? 'green' : l.kind === 'MUST' ? 'red' : 'amber'}>{l.have ? '✓' : l.kind === 'MUST' ? t('Pflicht') : t('Empfohlen')}</Badge>
          <span className="min-w-0 flex-1 break-words">{l.icon} {t(l.name)}</span>
          {!l.have && <Btn size="sm" tone="ghost" data-testid={`offer-buy-${l.buyId}`} onClick={() => goBuy(l.buy, l.buyId)}>🛒 {t('Im Einkauf besorgen')}</Btn>}
        </li>))}</ul>
    </div>
  );
}
