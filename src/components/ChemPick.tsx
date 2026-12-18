import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import { useT } from '../i18n';
import { Badge, Btn } from './ui';
import { CAT_INFO, CHEM_CATS, CHEM_PRODUCTS, PRODUCT_BY_ID, shopsOf, SURF_LABEL } from '../data/chemCatalog';
import { SHOPS, type ShopId } from '../data/chemShops';
import { splitSel, surfaceTags, type CompatIssue } from '../engine/chemCompat';
import type { ActiveContract } from '../types/game';
import { AppSelect } from './AppSelect';

/** Planer-Warnungen der Engine (deutsche Sätze) lokalisieren – Muster mit übersetzten Variablen. */
export const txWarn = (t: (de: string, v?: Record<string, string | number>) => string, w: string): string => {
  const a = /^Kein (.+) \((SAUER|NEUTRAL|ALKALISCH)\) im Lager$/.exec(w); if (a) return t('Kein {a} ({b}) im Lager', { a: t(a[1]), b: t(a[2] === 'SAUER' ? 'sauer' : a[2] === 'NEUTRAL' ? 'neutral' : 'alkalisch') });
  const b = /^(.+): nur ([\d.,]+) l, benötigt ([\d.,]+) l$/.exec(w); if (b) return t('{a}: nur {b} l, benötigt {c} l', { a: t(b[1]), b: b[2], c: b[3] });
  return t(w);
};
export const txIssue = (t: (de: string, v?: Record<string, string | number>) => string, i: CompatIssue): string => t(i.tpl, Object.fromEntries(Object.entries(i.vars).map(([k, v]) => [k, t(v)])));
/** Einsatz-Planer: Reinigungsmittel (Produkt) wählen, Verträglichkeit sofort sehen, direkt in den Berater springen. */
export default function ChemPick({ c, issues, sel, onClose }: { c: ActiveContract; issues: CompatIssue[]; sel?: string; onClose: () => void }) {
  const t = useT(); const set = useGameStore((x) => x.setChemProduct); const cur = splitSel(sel); const tags = surfaceTags(c.offer);
  const apply = (key: string | null) => { const r = set(c.id, key); notify(r.message, r.ok); };
  const pick = (pid: string) => { if (!pid) { apply(null); return; } const p = PRODUCT_BY_ID[pid]; const sh = shopsOf(p); apply(`${pid}@${sh.includes('FACHGROSS') ? 'FACHGROSS' : sh[0]}`); };
  const bad = issues.filter((i) => i.level === 'BLOCK'); const warn = issues.filter((i) => i.level === 'WARN'); const info = issues.filter((i) => i.level === 'INFO');
  return (<div className="mt-2 rounded-lg bg-slate-800/60 p-2 ring-1 ring-slate-700" data-testid="pl-chem">
    <div className="label mb-1">🧪 {t('Reinigungsmittel für diesen Auftrag')}</div>
    <div className="mb-1 flex flex-wrap gap-1 text-[0.6875rem] text-slate-400">{t('Oberfläche')}: {tags.map((x) => <Badge key={x}>{t(SURF_LABEL[x])}</Badge>)}</div>
    <div className="flex flex-wrap items-center gap-2">
      <AppSelect aria-label={t('Produkt')} className="field w-full min-w-0 basis-full" value={cur?.p.id ?? ''} onChange={(e) => pick(e.target.value)} data-testid="pl-chem-select"><option value="">{t('— Standard-Chemie des Vertrags —')}</option>
        {CHEM_CATS.map((k) => <optgroup key={k} label={`${CAT_INFO[k].icon} ${t(CAT_INFO[k].label)}`}>{CHEM_PRODUCTS.filter((p) => p.cat === k && !p.granulate).map((p) => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</optgroup>)}</AppSelect>
      {cur && <AppSelect aria-label={t('Bezugsquelle')} className="field !w-auto" value={cur.shop ?? ''} onChange={(e) => apply(`${cur.p.id}@${e.target.value as ShopId}`)}>{shopsOf(cur.p).map((sh) => <option key={sh} value={sh}>{SHOPS[sh].icon} {t(SHOPS[sh].name)}</option>)}</AppSelect>}
      <Btn size="sm" tone="ghost" data-testid="pl-chem-buy" onClick={() => { onClose(); useUiStore.getState().goChem({ contractId: c.id }); }}>🧭 {t('Passend besorgen')}</Btn>
    </div>
    {bad.length > 0 && <ul className="mt-2 space-y-1" data-testid="pl-chem-bad">{bad.map((i) => <li key={i.code} className="rounded-lg border-2 border-rose-500 bg-rose-950/60 p-1.5 text-xs font-semibold text-rose-100">⛔ {txIssue(t, i)}</li>)}<li className="text-[0.6875rem] text-rose-200">{t('Trotzdem eingesetzt: Qualität −26, Schaden-/Beschwerderisiko steigt.')}</li></ul>}
    {warn.length > 0 && <ul className="mt-1.5 space-y-1" data-testid="pl-chem-warn">{warn.map((i) => <li key={i.code} className="rounded-lg border border-amber-600 bg-amber-950/50 p-1.5 text-xs text-amber-100">⚠ {txIssue(t, i)}</li>)}</ul>}
    {info.length > 0 && <ul className="mt-1.5 space-y-1">{info.map((i) => <li key={i.code} className="text-xs text-sky-200">🦺 {txIssue(t, i)}</li>)}</ul>}
    {cur && !issues.length && <div className="mt-1.5 text-xs text-emerald-300">✅ {t('Passt zu Oberfläche und Nachweisen.')}</div>}
  </div>);
}
