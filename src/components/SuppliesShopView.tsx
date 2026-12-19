import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import { useT, tr, currentLang, numLocale } from '../i18n';
import { Badge, Btn, Card, type Tone } from './ui';
import { purchaseThen } from './PurchaseConfirm';
import { DIR_INFO, SUP_BY_ID, SUP_DIRS, SUP_ITEMS, costPerVisit, packVisits, supShopsOf, type SupDir, type SupItem, type SupOffer } from '../data/suppliesCatalog';
import { SURF_LABEL } from '../data/chemCatalog';
import { SHOPS, SHOP_IDS, type ShopId } from '../data/chemShops';
import { ADV_TASKS, TASK_BY_ID, TIER_META, taskForOffer } from '../engine/chemAdvisor';
import { SUP_TASKS, supBadges, supBundlesFor, type SupBadge, type SupBundle } from '../engine/suppliesAdvisor';
import { quoteSup } from '../engine/suppliesOrder';
import { isTracked, shelfCap, shelfUsed, supStock, visitsLeft } from '../engine/suppliesCompat';
import type { GameData } from '../types/state';
import type { JobOffer } from '../types/game';
import { AppSelect } from './AppSelect';
import QtyStepper from './QtyStepper';
import { GearIcon, PadIcon, ChannelBadge, gearKindOf } from './icons/ProductIcon';
const PAD_OF: Record<string, string> = { pad_weiss: 'WEISS', pad_rot: 'ROT', pad_gruen: 'GRUEN', pad_schwarz: 'SCHWARZ', pad_melamin: 'MELAMIN', pad_diamant: 'DIAMANT' };
const CLOTH_OF: Record<string, string> = { mf_set: 'ROT', mf_pack: 'BLAU', wc_set: 'ROT', lavette: 'GELB', glastuch: 'BLAU' };
/** Kleinteil → eigenes SVG (Pads rund in Farbe, Tücher in Farbe, sonst nach Name). */
function SupIcon({ id, name, size = 30 }: { id: string; name: string; size?: number }) {
  if (PAD_OF[id]) return <PadIcon color={PAD_OF[id]} size={size} />; if (id === 'handpad') return <PadIcon color="BLAU" size={size} />;
  const k = id === 'klingen' ? 'BLADES' : id === 'glashobel' ? 'SCRAPER' : id === 'gummi' ? 'SQUEEGEE' : id === 'koecher' ? 'BELT' : id === 'harz' ? 'RESIN' : id === 'tds' ? 'TDS' : id === 'einwascher' ? 'TBAR' : id.startsWith('mopp') ? 'MOPHEAD' : id === 'vlies_eimer' ? 'BUCKET' : gearKindOf('', name);
  return <GearIcon kind={k} color={CLOTH_OF[id]} size={size} />;
}

const money = (n: number) => `${n.toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const RU_PL: Record<string, [string, string, string]> = { Set: ['набор', 'набора', 'наборов'], Klinge: ['лезвие', 'лезвия', 'лезвий'], Satz: ['комплект', 'комплекта', 'комплектов'], Rolle: ['рулон', 'рулона', 'рулонов'], Paar: ['пара', 'пары', 'пар'], Streifen: ['полоска', 'полоски', 'полосок'] };
const DE_PL: Record<string, string> = { Klinge: 'Klingen', Satz: 'Sätze', Rolle: 'Rollen', Streifen: 'Streifen' };
const EN_PL = new Set(['Set', 'Klinge', 'Satz', 'Rolle', 'Paar', 'Streifen']);
/** Packungsangabe mit korrekter Mehrzahl (RU: 1/2–4/5+, EN: -s); `unit` = deutsche Einheit. */
const packLbl = (pack: number, unit: string): string => {
  const lang = currentLang(); const n = Math.round(pack); const frac = Math.abs(pack - n) > 1e-9; let u = tr(unit);
  if (lang === 'ru' && RU_PL[unit]) { const m10 = n % 10, m100 = n % 100; const f = RU_PL[unit]; u = frac ? f[1] : m10 === 1 && m100 !== 11 ? f[0] : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? f[1] : f[2]; }
  else if (lang === 'en' && EN_PL.has(unit) && (frac || n !== 1)) u = unit === 'Paar' ? 'pairs' : `${u}s`;
  else if (lang === 'de' && n !== 1 && DE_PL[unit]) u = DE_PL[unit]; /* v1.65: 25 Klingen, 3 Sätze, 2 Rollen */
  return `${String(pack).replace('.', ',')}\u00A0${u}`;
};
const perVisit = (n: number) => (n < 0.01 ? '< 0,01 €' : money(n));
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString(numLocale());
const BADGE: Record<SupBadge, { text: string; tone: Tone }> = { CONTRACTS: { text: '✅ Für deine Verträge', tone: 'green' }, NEW: { text: '🟢 Für Einsteiger', tone: 'green' }, EMPTY: { text: '⚠️ Verbrauchsartikel aufgebraucht', tone: 'amber' } };

/** Vorrats-Chip eines Artikels. */
export function StockChip({ s, id }: { s: GameData; id: string }) {
  const t = useT(); const n = supStock(s, id); const v = visitsLeft(s, id);
  if (!isTracked(s, id)) return <Badge>{t('nicht im Lager')}</Badge>;
  if (n <= 0.04) return <Badge tone="red">{t('aufgebraucht')}</Badge>;
  return <Badge tone={v < 6 ? 'amber' : 'green'}>{t('Vorrat')}: {num(n)} {SUP_BY_ID[id].unit} · ≈ {t('{n} Einsätze', { n: num(v) })}</Badge>;
}
/** Passport eines Artikels (kompakt, aufklappbar). */
export function SupPassport({ it, s }: { it: SupItem; s: GameData }) {
  const t = useT(); const cheapest = [...it.offers].sort((a, b) => costPerVisit(a) - costPerVisit(b))[0];
  return (<div className="mt-2 space-y-2 rounded-lg bg-slate-900/70 p-2 text-xs" data-testid={`sup-sheet-${it.id}`}>
    <div className="text-slate-300">{t(it.note)}</div>
    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
      <div><span className="text-slate-500">{t('Ressource')}</span><div>{t('1 {u} reicht für ≈ {n} Einsätze', { u: t(it.unit), n: num(it.life) })}</div></div>
      <div><span className="text-slate-500">{t('Kosten je Einsatz')}</span><div className="font-semibold text-emerald-300">{perVisit(costPerVisit(cheapest))}</div></div>
      <div><span className="text-slate-500">{t('Kanäle')}</span><div>{supShopsOf(it).map((sh) => t(SHOPS[sh].short)).join(' · ')}</div></div>
      <div><span className="text-slate-500">{t('Lager')}</span><div><StockChip s={s} id={it.id} /></div></div>
    </div>
    {it.ok.length > 0 && <div><span className="text-slate-500">{t('Geeignet für')}</span><div className="flex flex-wrap gap-1">{it.ok.map((x) => <Badge key={x} tone="green">✓ {t(SURF_LABEL[x])}</Badge>)}</div></div>}
    {it.bad.length > 0 && <div><span className="text-slate-500">{t('Verboten auf')}</span><div className="flex flex-wrap gap-1">{it.bad.map((x) => <Badge key={x} tone="red">✗ {t(SURF_LABEL[x])}</Badge>)}</div></div>}
  </div>);
}
function OfferRow({ o, it, s }: { o: SupOffer; it: SupItem; s: GameData }) {
  const t = useT(); const buy = useGameStore((x) => x.supShopBuy); const [qty, setQty] = useState(1); const q = quoteSup(s, [{ offerId: o.id, qty }]); const sh = SHOPS[o.shop]; const sz = packLbl(o.pack, it.unit);
  const go = (credit = false) => purchaseThen({ name: `${t(it.name)} · ${sz}`, category: t(sh.name), qty: `${qty}× ${sz}`, total: q.total, discount: q.saved > 0 ? `−${money(q.saved)}` : undefined, note: [q.fee > 0 ? t('Versand {n}', { n: money(q.fee) }) : '', q.delay > 0 ? t('Lieferung in bis zu {n} Tagen', { n: q.delay }) : '', credit ? t('auf Rechnung') : ''].filter(Boolean).join(' · ') || undefined }, () => { const r = buy([{ offerId: o.id, qty }], { onCredit: credit }); notify(r.message, r.ok); });
  return (<li className="space-y-1.5 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid={`sup-offer-${o.id}`}>
    <div className="flex min-w-0 items-start gap-2"><SupIcon id={it.id} name={it.name} size={32} />
      <span className="min-w-0 flex-1"><b className="block leading-tight">{sz}</b><span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-slate-400"><ChannelBadge ch={o.shop} label={t(sh.short)} /><span className="whitespace-nowrap">{money(o.unitPrice)}/{t(it.unit)}</span><span className="whitespace-nowrap">≈ {t('{n} Einsätze', { n: num(packVisits(o)) })}</span></span></span>
      <span className="flex flex-wrap justify-end gap-1">{q.lines[0] && q.lines[0].staffelPct > 0 && <Badge tone="green">−{Math.round(q.lines[0].staffelPct * 100)} %</Badge>}{q.lines[0] && q.lines[0].dealPct > 0 && <Badge tone="amber">{t('Wochenangebot')} −{Math.round(q.lines[0].dealPct * 100)} %</Badge>}</span></div>
    <div className="grid grid-cols-[auto_1fr] items-center gap-2"><QtyStepper label={t('Menge')} value={qty} onChange={setQty} testid={`qty-${o.id}`} />
      <Btn size="sm" tone="ghost" className="w-full whitespace-nowrap" disabled={!q.ok || !q.fits || !q.affordable} title={!q.fits ? t('Regal voll') : !q.affordable ? t('Nicht genug Geld.') : undefined} onClick={() => go(false)} data-testid={`sup-buy-${o.id}`}>{t('Kaufen')} · {money(q.total - q.fee)}</Btn></div>
    {q.canCredit && <Btn size="sm" tone="ghost" onClick={() => go(true)}>{t('auf Rechnung')}</Btn>}
  </li>);
}
function ItemCard({ it, s, shops, open, onToggle }: { it: SupItem; s: GameData; shops: ShopId[]; open: boolean; onToggle: () => void }) {
  const t = useT(); const offers = it.offers.filter((o) => shops.includes(o.shop)); const best = [...offers].sort((a, b) => a.price - b.price)[0]; const badges = supBadges(s, it);
  return (<li className="subcard p-2 text-sm" data-testid={`sup-item-${it.id}`}>
    <button type="button" className="flex w-full min-w-0 items-start gap-2 text-left" aria-expanded={open} onClick={onToggle}>
      <SupIcon id={it.id} name={it.name} />
      <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{t(it.name)}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-1">{badges.map((b) => <Badge key={b} tone={BADGE[b].tone}>{t(BADGE[b].text)}</Badge>)}{isTracked(s, it.id) && !badges.includes('EMPTY') && <StockChip s={s} id={it.id} />}</span></span>
      <span className="shrink-0 text-right text-xs text-slate-400">{best ? <>{t('ab')} <b className="text-emerald-300">{money(best.price)}</b><br />/{packLbl(best.pack, it.unit)}</> : '–'}</span>
    </button>
    {open && <><SupPassport it={it} s={s} /><ul className="mt-2 space-y-1">{offers.map((o) => <OfferRow key={o.id} o={o} it={it} s={s} />)}</ul>{!offers.length && <div className="mt-1 text-xs text-slate-500">{t('In den gewählten Kanälen nicht erhältlich.')}</div>}</>}
  </li>);
}
function Catalog({ s, focus }: { s: GameData; focus: string | null }) {
  const t = useT(); const [shops, setShops] = useState<ShopId[]>(SHOP_IDS); const [dir, setDir] = useState<SupDir | 'ALL'>('ALL'); const [q, setQ] = useState(''); const [open, setOpen] = useState<string | null>(focus);
  useEffect(() => { if (focus) { setOpen(focus); setShops(SHOP_IDS); setDir('ALL'); } }, [focus]);
  const list = useMemo(() => SUP_ITEMS.filter((i) => i.offers.some((o) => shops.includes(o.shop)) && (dir === 'ALL' || i.dir === dir) && (!q.trim() || t(i.name).toLowerCase().includes(q.trim().toLowerCase()) || i.name.toLowerCase().includes(q.trim().toLowerCase()))), [shops, dir, q, t]);
  const Chip = ({ on, onClick, children, id }: { on: boolean; onClick: () => void; children: React.ReactNode; id?: string }) => <button type="button" aria-pressed={on} data-testid={id} onClick={onClick} className={`min-h-[30px] rounded-full px-2 text-[0.6875rem] ring-1 ${on ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{children}</button>;
  return (<div className="space-y-2" data-testid="sup-catalog">
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Handelskanäle')}><Chip on={shops.length === SHOP_IDS.length} onClick={() => setShops(SHOP_IDS)}>{t('Alle Kanäle')}</Chip>{SHOP_IDS.map((id) => <Chip key={id} id={`sup-shop-${id}`} on={shops.length === 1 && shops[0] === id} onClick={() => setShops([id])}>{t(SHOPS[id].short)}</Chip>)}</div>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Richtung')}><Chip on={dir === 'ALL'} onClick={() => setDir('ALL')}>{t('Alle Richtungen')}</Chip>{SUP_DIRS.map((d) => <Chip key={d} id={`sup-dir-${d}`} on={dir === d} onClick={() => setDir(d)}>{DIR_INFO[d].icon} {t(DIR_INFO[d].label)}</Chip>)}</div>
    <input aria-label={t('Suche')} placeholder={t('Suche…')} className="field w-full" value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="text-xs text-slate-400" data-testid="sup-count">{t('{n} Artikel', { n: list.length })} · {t('Regal')}: {num(shelfUsed(s))} / {shelfCap(s)}</div>
    <ul className="space-y-1.5">{list.map((i) => <ItemCard key={i.id} it={i} s={s} shops={shops} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} />)}</ul>
  </div>);
}
function BundleCard({ b, s }: { b: SupBundle; s: GameData }) {
  const t = useT(); const buy = useGameStore((x) => x.supShopBuy); const m = TIER_META[b.tier]; const q = b.quote; const empty = b.order.length === 0; const task = TASK_BY_ID[b.taskId];
  const doBuy = () => purchaseThen({ name: `${m.icon} ${t(m.label)} · ${t(task.label)}`, category: t('Kleinteile-Set'), qty: t('{n} Artikel', { n: b.order.length }), total: q.total, discount: q.saved > 0 ? `−${money(q.saved)}` : undefined, note: [b.skipped ? t('{n} schon im Lager – übersprungen', { n: b.skipped }) : '', q.fee > 0 ? t('Versand {n}', { n: money(q.fee) }) : '', q.delay > 0 ? t('Lieferung in bis zu {n} Tagen', { n: q.delay }) : ''].filter(Boolean).join(' · ') || undefined }, () => { const r = buy(b.order); notify(r.message, r.ok); });
  return (<div className={`subcard p-2.5 text-sm ${b.tier === 'EMPFEHLUNG' ? 'ring-1 ring-emerald-500/60' : ''}`} data-testid={`sup-bundle-${b.tier}`}>
    <div className="flex flex-wrap items-center justify-between gap-1"><b>{m.icon} {t(m.label)}</b><span className="text-xs text-slate-400">≈ {t('{n} Einsätze', { n: b.visits })}</span></div>
    <ul className="mt-1.5 space-y-1 text-xs">{b.lines.map((l) => (<li key={l.item.id} className={l.skip ? 'opacity-60' : ''}><span className="font-medium">{t(l.item.name)}</span> <span className="text-slate-400">· {t(SHOPS[l.offer.shop].short)} · {l.qty}× {packLbl(l.offer.pack, l.item.unit)} · {l.skip ? t('✅ im Lager') : money(l.total)}</span></li>))}</ul>
    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs"><span>{t('Summe')}: <b>{empty ? '–' : money(q.total)}</b>{q.fee > 0 && <span className="text-slate-400"> ({t('inkl. Versand {n}', { n: money(q.fee) })})</span>}</span><span className="text-slate-400">{t('Regal frei')}: {num(q.free)}{!empty && ` · ${t('benötigt')} ${num(q.vol)}`}</span></div>
    <Btn size="sm" className="mt-1.5 w-full" disabled={empty || !q.ok || !q.fits || !q.affordable} onClick={doBuy} data-testid={`sup-bundle-buy-${b.tier}`}>{empty ? t('Alles schon im Lager') : !q.fits ? t('Regal zu voll') : !q.affordable ? t('Nicht genug Geld.') : t('Set in 1 Klick kaufen')}</Btn>
  </div>);
}
function Advisor({ s, jump, onCatalog }: { s: GameData; jump: { task?: string; contractId?: string } | null; onCatalog: (id: string) => void }) {
  const t = useT(); const [task, setTask] = useState('buero'); const [src, setSrc] = useState('');
  const ctx = (id: string): JobOffer | null => s.contracts.find((x) => x.id === id)?.offer ?? s.offers.find((x) => x.id === id) ?? null;
  useEffect(() => { if (jump?.contractId) { const o = ctx(jump.contractId); if (o) { setSrc(jump.contractId); setTask(taskForOffer(o).id); } } else if (jump?.task && SUP_TASKS[jump.task]) { setTask(jump.task); setSrc(''); } }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  const bundles = useMemo(() => supBundlesFor(s, task), [s, task]); const tk = TASK_BY_ID[task]; const tt = SUP_TASKS[task];
  return (<div className="space-y-2" data-testid="sup-advisor">
    <label className="block text-xs text-slate-400">{t('Aus einem Auftrag')}
      <AppSelect aria-label={t('Auftrag wählen')} className="field mt-0.5 w-full" value={src} onChange={(e) => { setSrc(e.target.value); const o = e.target.value ? ctx(e.target.value) : null; if (o) setTask(taskForOffer(o).id); }} data-testid="sup-src"><option value="">{t('– Aufgabe unten wählen –')}</option>
        {s.contracts.length > 0 && <optgroup label={t('Laufende Aufträge')}>{s.contracts.map((c) => <option key={c.id} value={c.id}>{c.offer.title}</option>)}</optgroup>}
        {s.offers.length > 0 && <optgroup label={t('Offene Anfragen')}>{s.offers.slice(0, 12).map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</optgroup>}</AppSelect></label>
    <label className="block text-xs text-slate-400">{t('Aufgabe')}
      <AppSelect aria-label={t('Aufgabe')} className="field mt-0.5 w-full" value={task} onChange={(e) => { setTask(e.target.value); setSrc(''); }} data-testid="sup-task">{ADV_TASKS.map((x) => <option key={x.id} value={x.id}>{x.icon} {t(x.label)}</option>)}</AppSelect></label>
    <div className="subcard p-2 text-xs" data-testid="sup-why"><div className="mb-1 font-semibold">{tk.icon} {t(tk.label)} – {t('Wozu jede Kleinigkeit?')}</div>
      <ul className="space-y-1.5">{tt.items.map((id) => <li key={id}><button type="button" className="text-left underline decoration-dotted" onClick={() => onCatalog(id)}>{t(SUP_BY_ID[id].name)}</button> – <span className="text-slate-300">{t(SUP_BY_ID[id].note)}</span></li>)}</ul></div>
    <div className="grid gap-2 md:grid-cols-3">{bundles.map((b) => <BundleCard key={b.tier} b={b} s={s} />)}</div>
  </div>);
}
type Mode = 'ADV' | 'CAT' | 'OLD';
/** Einkauf → Inventar: Berater · Katalog · Klassisch (die klassische Inventar-Ansicht bleibt in `InventarView`). */
export default function SuppliesShopView({ onOld }: { onOld?: (old: boolean) => void }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const guidance = useSettingsStore((x) => x.guidance);
  const hl = useUiStore((x) => x.buyHighlight); const jump = useUiStore((x) => x.supJump); const clear = useUiStore((x) => x.clearSupJump);
  const [mode, setMode] = useState<Mode>(() => (guidance === 'VOLL' ? 'CAT' : 'ADV')); const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => { if (jump) { if (jump.item) { setMode('CAT'); setFocus(jump.item); } else setMode('ADV'); const id = window.setTimeout(clear, 600); return () => window.clearTimeout(id); } }, [jump, clear]);
  useEffect(() => { if (hl) setMode('OLD'); }, [hl]);
  useEffect(() => { onOld?.(mode === 'OLD'); }, [mode, onOld]);
  const M: [Mode, string, string][] = [['ADV', '🧭 Kleinteile-Berater', 'sup-mode-adv'], ['CAT', '🧩 Kleinteile', 'sup-mode-cat'], ['OLD', '🧹 Klassisch', 'sup-mode-old']];
  return (<div className="mb-3 space-y-3" data-testid="sup-shop">
    <Card title={`🧩 ${t('Kleinteile & Zubehör')}`} subtitle={t('Pads, Gummis, Klingen, Dosierhilfen, PSA – in 5 Handelskanälen')}>
      <div className="mb-2 grid grid-cols-3 gap-1.5" role="tablist">{M.map(([k, l, id]) => <button key={k} role="tab" aria-selected={mode === k} data-testid={id} type="button" onClick={() => setMode(k)} className={`min-h-[40px] rounded-lg px-1 text-[0.8125rem] leading-tight ring-1 ${mode === k ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{t(l)}</button>)}</div>
      {mode === 'ADV' && <Advisor s={s} jump={jump} onCatalog={(id) => { setFocus(id); setMode('CAT'); }} />}
      {mode === 'CAT' && <Catalog s={s} focus={focus} />}
      {mode === 'OLD' && <div className="text-xs text-slate-400">{t('Klassisches Inventar: Tücher, Mopps, Eimer, Wagen, Leitern und PSA (v1.15).')}</div>}
    </Card>
  </div>);
}
