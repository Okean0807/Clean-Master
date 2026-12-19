import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import { useT, numLocale } from '../i18n';
import { Badge, Btn, Card, eur, type Tone } from './ui';
import { purchaseThen } from './PurchaseConfirm';
import { CAT_INFO, CHEM_CATS, CHEM_PRODUCTS, GHS_INFO, PACK_LABEL, PRODUCT_BY_ID, SURF_LABEL, phKind, type ChemCat, type ChemOffer, type ChemProduct } from '../data/chemCatalog';
import { SHOPS, SHOP_IDS, type ShopId } from '../data/chemShops';
import { ADV_TASKS, TASK_BY_ID, TIER_META, badgesFor, bundlesFor, isBestPrice, taskForOffer, type Bundle, type BadgeKey } from '../engine/chemAdvisor';
import { checkProduct } from '../engine/chemCompat';
import { txIssue } from './ChemPick';
import { quoteChem, chemFree } from '../engine/chemOrder';
import type { GameData } from '../types/state';
import type { JobOffer } from '../types/game';
import { AppSelect } from './AppSelect';
import { ChemIcon, ChannelBadge } from './icons/ProductIcon';
import QtyStepper from './QtyStepper';

const money = (n: number) => `${n.toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const liters = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString(numLocale())} l`;
const PH_TONE: Record<string, Tone> = { SAUER: 'red', NEUTRAL: 'green', ALKALISCH: 'sky' };
const BADGE_META: Record<BadgeKey, { text: string; tone: Tone }> = {
  CONTRACTS: { text: '✅ Für deine Verträge', tone: 'green' }, SAFE: { text: '🟢 Sicher für Einsteiger', tone: 'green' },
  GHS: { text: '⚠️ GHS / vorsichtig bei Stein', tone: 'amber' }, BEST: { text: '💎 Beste Kosten/100 m²', tone: 'sky' },
};

/** pH-Skala 0–14 mit markiertem Bereich. */
export function PhScale({ lo, hi }: { lo: number; hi: number }) {
  const l = Math.max(0, Math.min(14, lo)); const h = Math.max(l, Math.min(14, hi));
  return (<div className="min-w-0" data-testid="ph-scale">
    <div className="relative h-3 rounded-full" style={{ background: 'linear-gradient(90deg,#ef4444,#f59e0b 25%,#22c55e 50%,#38bdf8 75%,#6366f1)' }}>
      <div className="absolute top-[-2px] h-[16px] rounded-full bg-white/25 ring-2 ring-white" style={{ left: `${(l / 14) * 100}%`, width: `${Math.max(2.5, ((h - l) / 14) * 100)}%` }} />
    </div>
    <div className="mt-0.5 flex justify-between text-[0.625rem] text-slate-500"><span>0</span><span>3</span><span>7</span><span>11</span><span>14</span></div>
  </div>);
}
const phText = (p: ChemProduct) => (p.phLo === p.phHi ? `pH ${String(p.phLo).replace('.', ',')}` : `pH ${String(p.phLo).replace('.', ',')}–${String(p.phHi).replace('.', ',')}`);
const FOAM_L = { SCHAUMARM: 'Schaumarm', NORMAL: 'Normal', AKTIV: 'Aktivschaum' } as const;

/** Produktdatenblatt (kompakt, aufklappbar). */
export function Datasheet({ p, o }: { p: ChemProduct; o?: ChemOffer }) {
  const t = useT(); const ref = o ?? [...p.offers].sort((a, b) => a.cost100 - b.cost100)[0];
  const dil = ref.share >= 1 ? t('gebrauchsfertig (RTU)') : `${t('Konzentrat')} ${(ref.share * 100).toLocaleString(numLocale(), { maximumFractionDigits: 2 })} % (1:${Math.round(1 / ref.share - 1)})`;
  return (<div className="mt-2 space-y-2 rounded-lg bg-slate-900/70 p-2 text-xs" data-testid={`cat-sheet-${p.id}`}>
    <div><div className="mb-1 flex items-center justify-between"><b>{t('pH-Wert')}</b><span className="text-slate-300">{phText(p)}</span></div><PhScale lo={p.phLo} hi={p.phHi} /></div>
    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
      <div><span className="text-slate-500">{t('Format')}</span><div>{dil}</div></div>
      <div><span className="text-slate-500">{t('Ergiebigkeit')}</span><div>{liters(ref.yieldL)} {t('Arbeitslösung je Packung')}</div></div>
      <div><span className="text-slate-500">{t('Kosten je 100 m²')}</span><div className="font-semibold text-emerald-300">{money(ref.cost100)}</div></div>
      <div><span className="text-slate-500">{t('Schaum')}</span><div>{t(FOAM_L[ref.foam])}</div></div>
      <div><span className="text-slate-500">{t('Einwirkzeit')}</span><div>{p.contact > 0 ? t('{n} Min.', { n: p.contact }) : t('sofort')}</div></div>
      <div><span className="text-slate-500">{t('Nachweise')}</span><div>{p.appr.length ? p.appr.map((a) => a === 'VAH' ? 'VAH/RKI' : a === 'HACCP' ? 'IHO/HACCP' : a === 'OEKO' ? 'EU-Ecolabel/C2C' : 'C2C').join(' · ') : t('keine')}</div></div>
    </div>
    <div><span className="text-slate-500">CLP/GHS</span><div className="flex flex-wrap gap-1">{p.ghs.length ? p.ghs.map((g) => <Badge key={g} tone={GHS_INFO[g].ppe ? 'red' : 'amber'} title={t(GHS_INFO[g].label)}>{GHS_INFO[g].icon} {g}</Badge>) : <span className="text-slate-400">{t('kein Gefahrstoff')}</span>}</div>{p.ghs.some((g) => GHS_INFO[g].ppe) && <div className="mt-0.5 text-amber-300">🦺 {t('Handschuhe & Schutzbrille (PSA) tragen')}</div>}</div>
    <div><span className="text-slate-500">{t('Geeignet für')}</span><div className="flex flex-wrap gap-1">{p.ok.length ? p.ok.map((x) => <Badge key={x} tone="green">✓ {t(SURF_LABEL[x])}</Badge>) : <span className="text-slate-400">–</span>}</div></div>
    {p.bad.length > 0 && <div><span className="text-slate-500">{t('Verboten auf')}</span><div className="flex flex-wrap gap-1">{p.bad.map((x) => <Badge key={x} tone="red">✗ {t(SURF_LABEL[x])}</Badge>)}</div></div>}
    <div className="text-slate-400">{t(p.note)}</div>
  </div>);
}

function OfferRow({ o, p, s }: { o: ChemOffer; p: ChemProduct; s: GameData }) {
  const t = useT(); const buy = useGameStore((x) => x.chemShopBuy); const [qty, setQty] = useState(1);
  const q = quoteChem(s, [{ offerId: o.id, qty }]); const sh = SHOPS[o.shop];
  const go = (credit = false) => purchaseThen({ name: `${t(p.name)} · ${o.sizeLabel}`, category: t(sh.name), qty: `${qty}× ${o.sizeLabel}`, total: q.total, discount: q.saved > 0 ? `−${money(q.saved)}` : undefined, note: [q.fee > 0 ? t('Versand {n}', { n: money(q.fee) }) : '', q.delay > 0 ? t('Lieferung in bis zu {n} Tagen', { n: q.delay }) : '', credit ? t('auf Rechnung') : ''].filter(Boolean).join(' · ') || undefined }, () => { const r = buy([{ offerId: o.id, qty }], { onCredit: credit }); notify(r.message, r.ok); });
  const kindL = t(PACK_LABEL[o.kind]); const small = o.fmt === 'RTU' && o.kind === 'SPRAY';
  return (<li className="space-y-1.5 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid={`offer-${o.id}`}>
    <div className="flex min-w-0 items-start gap-2">
      <ChemIcon kind={o.kind} ph={p.ph} size={34} />
      <span className="min-w-0 flex-1"><b className="block leading-tight">{o.title}</b>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-400"><ChannelBadge ch={o.shop} label={t(sh.short)} /><span className="whitespace-nowrap">{o.sizeLabel.replace(' ', '\u00A0')} {kindL}</span><span>·</span><span className="whitespace-nowrap">{o.fmt === 'RTU' ? (small ? t('Gebrauchsfertig') : 'RTU') : t('Konzentrat')}</span></span></span>
    </div>
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 text-slate-400"><span>{money(o.perL)}/{o.unit} · <b className="whitespace-nowrap text-emerald-300">{money(o.cost100)} /100 m²</b>{isBestPrice(p, o) && ' 💎'}</span>
      <span className="flex flex-wrap justify-end gap-1">{q.lines[0] && q.lines[0].staffelPct > 0 && <Badge tone="green">−{Math.round(q.lines[0].staffelPct * 100)} %</Badge>}{q.lines[0] && q.lines[0].dealPct > 0 && <Badge tone="amber">{t('Wochenangebot')} −{Math.round(q.lines[0].dealPct * 100)} %</Badge>}</span></div>
    <div className="grid grid-cols-[auto_1fr] items-center gap-2">
      <QtyStepper label={t('Menge')} value={qty} onChange={setQty} testid={`qty-${o.id}`} />
      <Btn size="sm" tone="ghost" className="w-full whitespace-nowrap" disabled={!q.ok || !q.fits || !q.affordable} title={!q.fits ? t('Lager voll') : !q.affordable ? t('Nicht genug Geld.') : undefined} onClick={() => go(false)} data-testid={`offer-buy-${o.id}`}>{t('Kaufen')} · {money(q.total - q.fee)}</Btn>
    </div>
    {q.canCredit && <Btn size="sm" tone="ghost" className="w-full" onClick={() => go(true)}>{t('auf Rechnung')}</Btn>}
  </li>);
}

function ProductCard({ p, s, shops, open, onToggle }: { p: ChemProduct; s: GameData; shops: ShopId[]; open: boolean; onToggle: () => void }) {
  const t = useT(); const offers = p.offers.filter((o) => shops.includes(o.shop)).sort((a, b) => a.cost100 - b.cost100 || a.price - b.price); const best = [...offers].sort((a, b) => a.cost100 - b.cost100)[0];
  const badges = badgesFor(s, p); if (best && isBestPrice(p, best)) badges.push('BEST');
  return (<li className="subcard p-2 text-sm" data-testid={`cat-prod-${p.id}`}>
    <div className="flex w-full min-w-0 cursor-pointer items-start gap-2 text-left" onClick={onToggle}>
      {best ? <ChemIcon kind={best.kind} ph={p.ph} size={32} /> : <span className="text-lg">{CAT_INFO[p.cat].icon}</span>}
      <span className="min-w-0 flex-1"><span role="button" tabIndex={0} aria-expanded={open} className="block font-medium leading-tight" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}>{t(p.name)}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-1"><Badge tone={PH_TONE[phKind(p)]}>{phText(p)}</Badge>{p.rtu ? <Badge>RTU</Badge> : <Badge tone="sky">{t('Konzentrat')}</Badge>}{p.appr.includes('VAH') && <Badge tone="green">VAH/RKI</Badge>}{p.appr.includes('HACCP') && <Badge tone="green">HACCP</Badge>}{p.appr.includes('OEKO') && <Badge tone="green">🌿</Badge>}{p.foam === 'SCHAUMARM' && <Badge>{t('Schaumarm')}</Badge>}</span>
        <span className="mt-0.5 flex flex-wrap gap-1">{badges.map((b) => <Badge key={b} tone={BADGE_META[b].tone}>{t(BADGE_META[b].text)}</Badge>)}</span></span>
      <span className="shrink-0 text-right text-xs text-slate-400">{best ? <>{t('ab')} <b className="whitespace-nowrap text-emerald-300">{money(best.cost100)}</b><br /><span className="whitespace-nowrap">/100 m²</span></> : '–'}</span>
    </div>
    {open && <>
      <Datasheet p={p} o={best} />
      <ul className="mt-2 space-y-1">{offers.map((o) => <OfferRow key={o.id} o={o} p={p} s={s} />)}</ul>
      {!offers.length && <div className="mt-1 text-xs text-slate-500">{t('In den gewählten Kanälen nicht erhältlich.')}</div>}
    </>}
  </li>);
}

function Catalog({ s, focus }: { s: GameData; focus: string | null }) {
  const t = useT(); const [shops, setShops] = useState<ShopId[]>(SHOP_IDS); const [cat, setCat] = useState<ChemCat | 'ALL'>('ALL'); const [ph, setPh] = useState<'ALL' | 'SAUER' | 'NEUTRAL' | 'ALKALISCH'>('ALL');
  const [flt, setFlt] = useState<{ vah: boolean; haccp: boolean; foam: boolean; oeko: boolean }>({ vah: false, haccp: false, foam: false, oeko: false }); const [q, setQ] = useState(''); const [open, setOpen] = useState<string | null>(focus);
  useEffect(() => { if (focus) { setOpen(focus); setShops(SHOP_IDS); setCat('ALL'); } }, [focus]);
  const list = useMemo(() => CHEM_PRODUCTS.filter((p) => p.offers.some((o) => shops.includes(o.shop)) && (cat === 'ALL' || p.cat === cat) && (ph === 'ALL' || phKind(p) === ph)
    && (!flt.vah || p.appr.includes('VAH')) && (!flt.haccp || p.appr.includes('HACCP')) && (!flt.foam || p.foam === 'SCHAUMARM') && (!flt.oeko || p.appr.includes('OEKO'))
    && (!q.trim() || t(p.name).toLowerCase().includes(q.trim().toLowerCase()) || p.name.toLowerCase().includes(q.trim().toLowerCase()))), [shops, cat, ph, flt, q, t]);
  const Chip = ({ on, onClick, children, id }: { on: boolean; onClick: () => void; children: React.ReactNode; id?: string }) => <button type="button" aria-pressed={on} data-testid={id} onClick={onClick} className={`min-h-[30px] rounded-full px-2 text-[0.6875rem] ring-1 ${on ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{children}</button>;
  return (<div className="space-y-2" data-testid="chem-catalog">
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Handelskanäle')}>
      <Chip on={shops.length === SHOP_IDS.length} onClick={() => setShops(SHOP_IDS)}>{t('Alle Kanäle')}</Chip>
      {SHOP_IDS.map((id) => <Chip key={id} id={`cat-shop-${id}`} on={shops.length === 1 && shops[0] === id} onClick={() => setShops([id])}>{t(SHOPS[id].short)}</Chip>)}
    </div>
    {shops.length === 1 && <div className="rounded-lg bg-slate-900/60 p-2 text-xs text-slate-300" data-testid="shop-note"><b>{t(SHOPS[shops[0]].sub)}</b><br />{t(SHOPS[shops[0]].note)}</div>}
    <div className="flex flex-wrap items-center gap-1.5">
      <AppSelect aria-label={t('Kategorie')} className="field !w-auto" value={cat} onChange={(e) => setCat(e.target.value as ChemCat | 'ALL')}><option value="ALL">{t('Alle Kategorien')}</option>{CHEM_CATS.map((c) => <option key={c} value={c}>{CAT_INFO[c].icon} {t(CAT_INFO[c].label)}</option>)}</AppSelect>
      <AppSelect aria-label="pH" className="field !w-auto" value={ph} onChange={(e) => setPh(e.target.value as typeof ph)}><option value="ALL">pH: {t('Alle')}</option><option value="SAUER">{t('Sauer')}</option><option value="NEUTRAL">{t('Neutral')}</option><option value="ALKALISCH">{t('Alkalisch')}</option></AppSelect>
      <input aria-label={t('Suche')} placeholder={t('Suche…')} className="field !w-32" value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
    <div className="flex flex-wrap gap-1.5"><Chip on={flt.vah} onClick={() => setFlt({ ...flt, vah: !flt.vah })}>VAH/RKI</Chip><Chip on={flt.haccp} onClick={() => setFlt({ ...flt, haccp: !flt.haccp })}>HACCP</Chip><Chip on={flt.foam} onClick={() => setFlt({ ...flt, foam: !flt.foam })}>{t('Schaumarm')}</Chip><Chip on={flt.oeko} onClick={() => setFlt({ ...flt, oeko: !flt.oeko })}>🌿 {t('Öko')}</Chip></div>
    <div className="text-xs text-slate-400" data-testid="cat-count">{t('{n} Produkte', { n: list.length })} · {t('Lager frei')}: {liters(chemFree(s))}</div>
    <ul className="space-y-1.5">{list.map((p) => <ProductCard key={p.id} p={p} s={s} shops={shops} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />)}</ul>
  </div>);
}

function BundleCard({ b, s }: { b: Bundle; s: GameData }) {
  const t = useT(); const buy = useGameStore((x) => x.chemShopBuy); const m = TIER_META[b.tier]; const q = b.quote; const empty = b.order.length === 0;
  const doBuy = () => purchaseThen({ name: `${m.icon} ${t(m.label)} · ${t(b.task.label)}`, category: t('Chemie-Set'), qty: t('{n} Produkte', { n: b.order.length }), total: q.total, discount: q.saved > 0 ? `−${money(q.saved)}` : undefined, note: [b.skipped ? t('{n} schon im Lager – übersprungen', { n: b.skipped }) : '', q.fee > 0 ? t('Versand {n}', { n: money(q.fee) }) : '', q.delay > 0 ? t('Lieferung in bis zu {n} Tagen', { n: q.delay }) : ''].filter(Boolean).join(' · ') || undefined }, () => { const r = buy(b.order); notify(r.message, r.ok); });
  return (<div className={`subcard p-2.5 text-sm ${b.tier === 'EMPFEHLUNG' ? 'ring-1 ring-emerald-500/60' : ''}`} data-testid={`adv-bundle-${b.tier}`}>
    <div className="flex flex-wrap items-center justify-between gap-1"><b>{m.icon} {t(m.label)}</b><span className="text-xs text-slate-400">≈ {money(b.cost100)}/100 m²</span></div>
    <div className="text-xs text-slate-400">{t(m.sub)}</div>
    <div className="mt-0.5 flex flex-wrap gap-1">{b.fit ? <Badge tone="green">✓ {t('Volle Eignung')}</Badge> : <Badge tone="amber">⚠ {t('Eignung prüfen')}</Badge>}{b.small && <Badge tone="sky">{t('Handliche Gebinde')}</Badge>}</div>
    <ul className="mt-1.5 space-y-1 text-xs">{b.lines.map((l) => (<li key={l.product.id} className={l.skip ? 'opacity-60' : ''}><span className="font-medium">{t(l.product.name)}</span> <span className="text-slate-400">· {t(SHOPS[l.offer.shop].short)} {l.offer.sizeLabel} · {l.skip ? t('✅ im Lager') : money(l.offer.price)}</span>
      {l.issues.length > 0 && <div className="text-amber-300">⚠️ {txIssue(t, l.issues[0])}</div>}</li>))}</ul>
    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs"><span>{t('Summe')}: <b>{empty ? '–' : money(q.total)}</b>{q.fee > 0 && <span className="text-slate-400"> ({t('inkl. Versand {n}', { n: money(q.fee) })})</span>}</span><span className="text-slate-400">{t('Lager frei')}: {liters(q.free)}{!empty && ` · ${t('benötigt')} ${liters(q.realL)}`}</span></div>
    <Btn size="sm" className="mt-1.5 w-full" disabled={empty || !q.ok || !q.fits || !q.affordable} onClick={doBuy} data-testid={`adv-buy-${b.tier}`}>{empty ? t('Alles schon im Lager') : !q.fits ? t('Lager zu voll') : !q.affordable ? t('Nicht genug Geld.') : t('Set in 1 Klick kaufen')}</Btn>
  </div>);
}

function Advisor({ s, jump, onCatalog }: { s: GameData; jump: { task?: string; contractId?: string } | null; onCatalog: (pid: string) => void }) {
  const t = useT(); const [task, setTask] = useState<string>('buero'); const [src, setSrc] = useState<string>('');
  const ctx = (id: string): { o: JobOffer; label: string } | null => { const c = s.contracts.find((x) => x.id === id); if (c) return { o: c.offer, label: c.offer.title }; const f = s.offers.find((x) => x.id === id); return f ? { o: f, label: f.title } : null; };
  useEffect(() => { if (jump?.contractId) { const x = ctx(jump.contractId); if (x) { setSrc(jump.contractId); setTask(taskForOffer(x.o).id); } } else if (jump?.task && TASK_BY_ID[jump.task]) { setTask(jump.task); setSrc(''); } }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = src ? ctx(src) : null; const bundles = useMemo(() => bundlesFor(s, task, cur?.o), [s, task, cur]);
  const tk = TASK_BY_ID[task];
  const pickSrc = (id: string) => { setSrc(id); const x = id ? ctx(id) : null; if (x) setTask(taskForOffer(x.o).id); };
  return (<div className="space-y-2" data-testid="chem-advisor">
        <label className="block text-xs text-slate-400">{t('Aus einem Auftrag')}
      <AppSelect aria-label={t('Auftrag wählen')} className="field mt-0.5 w-full" value={src} onChange={(e) => pickSrc(e.target.value)} data-testid="adv-src"><option value="">{t('– Aufgabe unten wählen –')}</option>
        {s.contracts.length > 0 && <optgroup label={t('Laufende Aufträge')}>{s.contracts.map((c) => <option key={c.id} value={c.id}>{c.offer.title}</option>)}</optgroup>}
        {s.offers.length > 0 && <optgroup label={t('Offene Anfragen')}>{s.offers.slice(0, 12).map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</optgroup>}</AppSelect></label>
    <label className="block text-xs text-slate-400">{t('Aufgabe')}
      <AppSelect aria-label={t('Aufgabe')} className="field mt-0.5 w-full" value={task} onChange={(e) => { setTask(e.target.value); setSrc(''); }} data-testid="adv-task">{ADV_TASKS.map((x) => <option key={x.id} value={x.id}>{x.icon} {t(x.label)}</option>)}</AppSelect></label>
    <div className="subcard p-2 text-xs" data-testid="adv-why"><div className="mb-1 font-semibold">{tk.icon} {t(tk.label)} – {t('das brauchst du und warum')}</div>
      <ul className="space-y-1.5">{tk.products.map((id) => { const p = PRODUCT_BY_ID[id]; const iss = cur ? checkProduct(p, cur.o).filter((i) => i.level !== 'INFO') : []; return (<li key={id}><button type="button" className="text-left underline decoration-dotted" onClick={() => onCatalog(id)}>{t(p.name)}</button> <span className="text-slate-500">({phText(p)})</span> – <span className="text-slate-300">{t(tk.why[id] ?? p.note)}</span>{iss.length > 0 && <div className="text-amber-300">⚠️ {txIssue(t, iss[0])}</div>}</li>); })}</ul></div>
    <div className="grid gap-2 md:grid-cols-3">{bundles.map((b) => <BundleCard key={b.tier} b={b} s={s} />)}</div>
    <Btn size="sm" tone="ghost" className="w-full" data-testid="adv-to-sup" onClick={() => useUiStore.getState().goSup(src ? { contractId: src } : { task })}>🧩 {t('Passende Kleinteile dazu suchen')}</Btn>
  </div>);
}

type Mode = 'ADV' | 'CAT';
/** Einkaufsseite „Reinigungsmittel“: Berater (Einsteiger) · Katalog · Handelskanäle. Für v1.60 (Kleinteile-Shop) reicht ein weiterer Reiter/Kanal-Eintrag. */
export default function ChemShopView({ onOld }: { onOld?: (old: boolean) => void }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const guidance = useSettingsStore((x) => x.guidance);
  const hl = useUiStore((x) => x.buyHighlight); const jump = useUiStore((x) => x.chemJump); const clear = useUiStore((x) => x.clearChemJump);
  const [mode, setMode] = useState<Mode | 'OLD'>(() => (guidance === 'VOLL' ? 'CAT' : 'ADV')); const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => { if (jump) { if (jump.product) { setMode('CAT'); setFocus(jump.product); } else setMode('ADV'); const id = window.setTimeout(clear, 600); return () => window.clearTimeout(id); } }, [jump, clear]);
  useEffect(() => { if (hl) setMode('OLD'); }, [hl]); // v1.41-Sprung „Besorgen“ zeigt die klassische Liste mit Markierung
  useEffect(() => { onOld?.(mode === 'OLD'); }, [mode, onOld]);
  const M: [Mode | 'OLD', string, string][] = [['ADV', '🧭 Berater', 'chem-mode-adv'], ['CAT', '🛒 Katalog', 'chem-mode-cat'], ['OLD', '📦 Klassisch', 'chem-mode-old']];
  return (<div className="space-y-3" data-testid="chem-shop">
    <Card title={`🛒 ${t('Chemie einkaufen')}`} subtitle={t('5 Handelskanäle: Drogerie · Baumarkt · Online-B2B · Fachgroßhandel · Spezialchemie')}>
      <div className="mb-2 grid grid-cols-3 gap-1.5" role="tablist">{M.map(([k, l, id]) => <button key={k} role="tab" aria-selected={mode === k} data-testid={id} type="button" onClick={() => setMode(k)} className={`min-h-[40px] rounded-lg px-1 text-sm ring-1 ${mode === k ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{t(l)}</button>)}</div>
      {mode === 'ADV' && <Advisor s={s} jump={jump} onCatalog={(pid) => { setFocus(pid); setMode('CAT'); }} />}
      {mode === 'CAT' && <Catalog s={s} focus={focus} />}
      {mode === 'OLD' && <div className="text-xs text-slate-400">{t('Klassischer Einkauf: Marken nach pH-Bereich und 10-L-Packungen (v1.58).')}</div>}
    </Card>
  </div>);
}
export { eur };
