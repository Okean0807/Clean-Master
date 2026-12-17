import { useGameStore } from '../store/useGameStore';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { CLOTH_COLORS, countOf, gearOf, gearPackPrice } from '../engine/gear';
import { RESTOCK, rulesOf, ruleKey } from '../engine/restock';
import { chemOrder } from '../engine/suppliers';
import { notify } from '../store/notify';
import { Badge, Btn, Card, eur } from './ui';
import NumInput from './NumInput';
import { useT } from '../i18n';
import type { ChemicalBrandId, PhGroup } from '../types/game';

const COLOR_ICON = { ROT: '🟥', GELB: '🟨', BLAU: '🟦', GRUEN: '🟩' } as const;
/** v1.52: Mindestbestände je Chemie (Marke + pH) und Tuchfarbe mit Schalter „Auto-Nachkauf“. */
export default function StockRulesCard() {
  const s = useGameStore(); const t = useT(); const r = rulesOf(s);
  const keys = [...new Set([...s.chemicals.map((c) => ruleKey(c.brandId, c.phGroup)), ...Object.keys(r.chem)])];
  const cloth = gearOf(s).products.some((p) => p.cat === 'CLOTH');
  return (
    <Card title={`🛒 ${t('Mindestbestand & Auto-Nachkauf')}`} subtitle={t('Fällt der Vorrat unter die Schwelle, wird die Standard-Packung nachbestellt – solange die Kasse eine Reserve behält.')}>
      <div className="flex flex-wrap items-center gap-2" data-testid="restock-box">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.auto} data-testid="auto-restock" onChange={(e) => { const x = s.setAutoRestock(e.target.checked); notify(x.message, x.ok); }} /> <b>Auto-Nachkauf</b></label>
        <Badge tone={r.auto ? 'green' : 'slate'} title={`${t('Reserve in der Kasse')}: ${RESTOCK.reserve} €`}>{r.auto ? t('aktiv') : t('aus')}</Badge>
      </div>
      <div className="mt-2 space-y-1.5">
        {keys.length === 0 && <p className="text-xs text-slate-400">{t('Noch keine Chemie im Lager.')}</p>}
        {keys.map((k) => {
          const [b, ph] = k.split('|') as [ChemicalBrandId, PhGroup]; const brand = CHEMICAL_BY_ID[b]; if (!brand) return null;
          const have = s.chemicals.find((c) => c.brandId === b && c.phGroup === ph)?.litersRemaining ?? 0; const min = r.chem[k] ?? 0; const low = min > 0 && have < min;
          return (
            <div key={k} className="subcard flex flex-wrap items-center gap-2 p-2 text-sm" data-testid={`rule-chem-${k}`}>
              <span className="min-w-0 flex-1"><b>{brand.name}</b> <span className="text-slate-400">pH {ph}</span><br /><span className={`text-xs ${low ? 'text-amber-300' : 'text-slate-400'}`}>{have.toFixed(1)} L · {t('Packung')} 10 L ≈ {eur(chemOrder(s, b, 1).total)}</span></span>
              <label className="flex items-center gap-1 text-xs text-slate-300">{t('Schwelle')} <NumInput value={min} onChange={(n) => { const x = s.setStockRule('chem', k, n); if (!x.ok) notify(x.message, false); }} className="field !w-16 !py-1" aria-label={`${t('Mindestbestand')} ${brand.name}`} data-testid={`rule-input-${k}`} /> L</label>
              {low && <Badge tone="amber">{t('unter Schwelle')}</Badge>}
            </div>);
        })}
        {cloth && <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" data-testid="rule-cloth">{CLOTH_COLORS.map((c) => { const p = gearOf(s).products.filter((x) => x.cat === 'CLOTH').sort((a, z) => gearPackPrice(s, a.id) - gearPackPrice(s, z.id))[0]; const have = p ? countOf(s, p.id, c) : 0; const min = r.cloth[c] ?? 0;
          return <label key={c} className="subcard flex flex-col gap-0.5 p-2 text-xs text-slate-300">{COLOR_ICON[c]} {t('Tücher')} {c}<span className={min > 0 && have < min ? 'text-amber-300' : 'text-slate-400'}>{have} {t('Stück')}</span>
            <NumInput value={min} onChange={(n) => { const x = s.setStockRule('cloth', c, n); if (!x.ok) notify(x.message, false); }} className="field !w-full !py-1" aria-label={`${t('Mindestbestand')} ${c}`} data-testid={`rule-cloth-${c}`} /></label>; })}</div>}
      </div>
      <p className="mt-1 text-[0.6875rem] text-slate-500">{t('Käufe erscheinen im Journal und im Ereignisprotokoll („Auto-Nachkauf“). Fehlt Geld oder Platz, meldet das Spiel es höchstens einmal pro Woche.')}</p>
    </Card>
  );
}
