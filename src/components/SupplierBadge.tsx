import { useGameStore } from '../store/useGameStore';
import { useT, numLocale } from '../i18n';
import { closedSuppliers, supplierBadge, SUP_CAT_LABEL } from '../engine/livingSuppliers';
import type { SupCategory } from '../engine/livingTypes';
import { Badge } from './ui';

/** v1.44: Anbieter-Status (Rabattaktion / Ausverkauf / Neueröffnung / hohe Nachfrage) mit durchgestrichenem Listenpreis. */
export default function SupplierBadge({ cat, k, listPrice, unit = '€' }: { cat: SupCategory; k: string; listPrice?: number; unit?: string }) {
  const t = useT(); const ls = useGameStore((s) => s.liveSuppliers); const b = supplierBadge({ liveSuppliers: ls }, cat, k); if (!b) return null;
  const text = b.kind === 'DISCOUNT' ? `${t('Rabattaktion')} −${b.pct} %` : b.kind === 'LIQUIDATION' ? t('Ausverkauf −{pct} % (noch {n} Wo.)', { pct: b.pct, n: b.weeksLeft ?? 0 }) : b.kind === 'OPENING' ? `${t('Neueröffnung')} −${b.pct} %` : `${t('Hohe Nachfrage')} +${b.pct} %`;
  const tone = b.kind === 'LIQUIDATION' ? 'red' : b.kind === 'BOOMING' ? 'amber' : 'green';
  return (
    <span className="inline-flex flex-wrap items-center gap-1 align-middle" data-testid={`sup-badge-${k}`}>
      <Badge tone={tone} title={`${t('Anbieter')}: ${b.supplier}`}>{b.kind === 'LIQUIDATION' ? '🔥' : b.kind === 'OPENING' ? '🆕' : b.kind === 'BOOMING' ? '📈' : '🏷'} {text}</Badge>
      {listPrice !== undefined && b.kind !== 'BOOMING' && <s className="text-[0.6875rem] text-slate-500" data-testid={`sup-strike-${k}`}>{listPrice.toLocaleString(numLocale())} {unit}</s>}
    </span>
  );
}

/** Geschlossene Anbieter einer Kategorie (Produkte nicht bestellbar, Ersatz erwartet). */
export function ClosedSuppliers({ cat }: { cat: SupCategory }) {
  const t = useT(); const ls = useGameStore((s) => s.liveSuppliers); const list = closedSuppliers({ liveSuppliers: ls }, cat); if (!list.length) return null;
  return (
    <div className="mb-2 space-y-1" data-testid={`closed-sup-${cat}`}>
      {list.map((x) => <div key={x.id} className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-2 text-xs text-rose-200">🏚 <b>{x.name}</b> ({t(SUP_CAT_LABEL[x.category])}): {t('Insolvenz angemeldet – nicht bestellbar. Ein neuer Anbieter wird in 3–6 Wochen erwartet.')}</div>)}
    </div>
  );
}
