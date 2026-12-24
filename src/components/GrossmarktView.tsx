import { trN } from '../i18n';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUiStore } from '../store/useUiStore';
import { useT, nf, numLocale } from '../i18n';
import { notify } from '../store/notify';
import { purchaseThen } from './PurchaseConfirm';
import QtyStepper from './QtyStepper';
import NumInput from './NumInput';
const MACHINE_TYPE_NAME: Record<string, string> = Object.fromEntries(MACHINE_TYPES.map((x) => [x.id, x.name]));
import { Badge, Bar, Btn, Card, Empty, PageHeader, eur, type Tone } from './ui';
import { ARTICLES, ARTICLE_BY_ID, CAT_LABEL, SUPPLIERS, MARKET_VEHICLES, TIERS, TIER_INFO, quoteMarket, suppliersFor, tierTable, groupLabel, offerPct, seasonPct, outageLeft, marketUsed, hygieneEligible, hygieneMarkup, hygieneShare, rentPrice } from '../engine/market';
import { marketOf } from '../engine/marketFx';
import { CHEM_BY_GROUP, type MarketArticle, type Tier } from '../data/catalogChemie';
import { MACHINE_TYPES, LIFT_RENT } from '../data/catalogMachines';
import { SUPPLIER_BY_ID, type MSupplierId, type MarketCat } from '../data/suppliers';
import { chemStorageCap, chemStock, machineSlots } from '../engine/suppliers';
import { gearStorageCap } from '../engine/gear';
import { vehicleCap } from '../engine/loadout';
import type { GameData } from '../types/state';
import { SERVICES } from '../data/catalog';
import { HYGIENE_TYPES } from '../engine/market';

type Tab = 'catalog' | 'deals' | 'used' | 'fleet' | 'hyg' | 'stock';
const TONE: Record<Tier, Tone> = { BUDGET: 'slate', STANDARD: 'sky', PROFI: 'amber', OEKO: 'green' };
const money = (n: number) => `${n.toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const BASIC_TAGS = ['BAU', 'TATORT', 'SOLAR', 'WINTER'];
const Chips = <T extends string>({ value, onChange, opts, id }: { value: T; onChange: (v: T) => void; opts: readonly (readonly [T, string])[]; id: string }) => (
  <div className="flex flex-wrap gap-1.5" data-testid={id}>{opts.map(([k, l]) => <button key={k} type="button" data-testid={`${id}-${k}`} aria-pressed={value === k} onClick={() => onChange(k)} className={`rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${value === k ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-800/60 ring-slate-700'}`}>{l}</button>)}</div>
);

/** Bestell-Panel unter einem Artikel: Lieferant, Packung, Menge, Staffel/Pfand/Rechnung → Kaufbestätigung. */
function Order({ a, onClose, only }: { a: MarketArticle; onClose: () => void; only?: MSupplierId }) {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData;
  const sups = suppliersFor(a).filter((x) => !only || x === only);
  const [sup, setSup] = useState<MSupplierId>(sups[0]); const [pk, setPk] = useState(a.packs.length > 1 ? 1 : 0); const [qty, setQty] = useState(1); const [credit, setCredit] = useState(false); const [cans, setCans] = useState(false);
  const q = quoteMarket(g, sup, a.id, pk, qty, { onCredit: credit, returnCans: cans }); const S = SUPPLIER_BY_ID[sup];
  const go = () => purchaseThen({ name: a.name, category: `${t(CAT_LABEL[a.cat])} · ${S.name}`, qty: `${q.units} ${a.unit}`, total: q.total, discount: q.saved > 0 ? `−${money(q.saved)}` : undefined, note: credit ? t('Zahlung bei Fälligkeit (Kauf auf Rechnung)') : q.shipFee ? `${t('inkl. Versand')} ${money(q.shipFee)}` : undefined }, () => { const r = s.marketBuy(sup, a.id, pk, qty, { onCredit: credit, returnCans: cans }); notify(r.message, r.ok); if (r.ok) onClose(); });
  return (
    <div data-testid={`order-${a.id}`} className="mt-2 space-y-2 rounded-lg bg-slate-800/70 p-2.5 text-xs">
      <div className="flex flex-wrap gap-1.5">{sups.map((x) => <button key={x} type="button" data-testid={`ord-sup-${x}`} aria-pressed={sup === x} onClick={() => setSup(x)} className={`rounded-full px-2 py-1 ring-1 ring-inset ${sup === x ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900/50 ring-slate-700'}`}>{SUPPLIER_BY_ID[x].icon} {SUPPLIER_BY_ID[x].name}</button>)}</div>
      {a.packs.length > 1 && <div className="flex gap-1.5">{a.packs.map((p, i) => <button key={p.label} type="button" aria-pressed={pk === i} onClick={() => setPk(i)} className={`rounded-full px-2 py-1 ring-1 ring-inset ${pk === i ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900/50 ring-slate-700'}`}>{p.label}</button>)}</div>}
      <label className="flex items-center gap-2">{t('Packungen')}<QtyStepper label={t('Packungen')} value={qty} onChange={setQty} testid="mk-qty" /></label>
      {S.staffel && <p className="text-slate-400">{t('Staffelpreise')}: ≥5 −8 % · ≥15 −15 % · ≥30 −22 %{q.staffelPct ? ` → ${t('jetzt')} −${Math.round(q.staffelPct * 100)} %` : ''}</p>}
      {q.canCredit && <label className="flex items-center gap-2"><input type="checkbox" checked={credit} onChange={(e) => setCredit(e.target.checked)} /> {t('Auf Rechnung (14–30 Tage)')}</label>}
      {S.deposit && a.cat === 'CHEM' && a.unit === 'l' && <label className="flex items-center gap-2"><input type="checkbox" checked={cans} onChange={(e) => setCans(e.target.checked)} /> {t('Pfandkanister zurückgeben (−10 %)')} · {marketOf(g).canisters} {t('im Lager')}</label>}
      {q.outage > 0 && <p className="text-amber-300">⚠ {t('Aktuell nicht lieferbar')} ({trN(q.outage, 'Tage')})</p>}
      {q.storage.fits && <p className="text-[0.6875rem] text-slate-400" data-testid="mk-free">📦 {t('Lager frei')}: {q.storage.free.toFixed(q.storage.unit === 'l' ? 0 : 1)} {q.storage.unit}</p>}
      {!q.storage.fits && <p className="text-rose-300">⚠ {t('Zu wenig Lagerplatz')}: {q.storage.free.toFixed(q.storage.unit === 'l' ? 0 : 1)} {q.storage.unit} {t('frei')}{q.storage.unit === 'l' && <> · {t('Lager ausbauen: Stadtplan → Ausbau (Regale, Gefahrstoffschrank), größerer Standort oder Stützpunkt.')}</>}</p>}
      {q.ok && (() => { const goods = Math.round((q.subtotal - q.staffelAmt - q.depositAmt) * 100) / 100; const adj = Math.round((goods - q.list) * 100) / 100; const pct = q.list > 0 ? Math.round(Math.abs(adj) / q.list * 100) : 0; const bu = q.units > 0 ? q.list / q.units : 0; const dec = Math.abs(bu * 100 - Math.round(bu * 100)) < 1e-6 ? 2 : 4;
        const parts = [SUPPLIER_BY_ID[sup].name, q.staffelPct ? `${t('Staffel')} −${Math.round(q.staffelPct * 100)} %` : '', q.depositPct ? `${t('Pfand')} −${Math.round(q.depositPct * 100)} %` : ''].filter(Boolean).join(' · ');
        return <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 rounded-lg bg-slate-900/50 p-2 text-[0.6875rem] text-slate-300" data-testid="ord-math">
          <dt>{q.units} {a.unit} × {nf(bu, dec)} €</dt><dd className="text-right" data-testid="ord-sub">{money(q.list)}</dd>
          {adj !== 0 && <><dt>{adj < 0 ? '−' : '+'} {pct} % ({parts})</dt><dd className={`text-right ${adj < 0 ? 'text-emerald-300' : 'text-amber-300'}`}>{adj < 0 ? '−' : '+'}{money(Math.abs(adj))}</dd></>}
          {q.shipFee > 0 && <><dt>+ {t('Versand')}</dt><dd className="text-right">{money(q.shipFee)}</dd></>}
          <dt className="font-semibold text-slate-100">= {t('Zu zahlen')}</dt><dd className="text-right font-semibold text-slate-100" data-testid="ord-math-total">{money(q.total)}</dd>
        </dl>; })()}
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm" data-testid="ord-total">{money(q.total)}</b>{q.shipFee > 0 && <span className="text-slate-400">{t('inkl. Versand')} {money(q.shipFee)}</span>}<Btn size="sm" data-testid={`ord-buy-${a.id}`} disabled={!q.ok || q.outage > 0 || !q.storage.fits} onClick={go}>🛒 {t('Kaufen')}</Btn></div>
    </div>
  );
}

function ChemGroupCard({ group, filter, sup }: { group: string; filter: Tier | 'ALL'; sup: MSupplierId | 'ALL' }) {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData; const grp = CHEM_BY_GROUP[group]; const [open, setOpen] = useState<string | null>(null);
  const rows = tierTable(g, group, sup === 'ALL' ? undefined : sup).filter((r) => (filter === 'ALL' || r.tier === filter) && (sup === 'ALL' || suppliersFor(ARTICLE_BY_ID[r.id]).includes(sup)));
  if (!rows.length) return null;
  const season = seasonPct(g, ARTICLE_BY_ID[rows[0].id]);
  return (
    <div data-testid={`grp-${group}`} className="subcard p-2.5">
      <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 text-sm">{t(grp.name)}</b><Badge tone="slate">{grp.ph}</Badge>{grp.tags.map((x) => <Badge key={x} tone={x === 'OEKO' ? 'green' : 'violet'}>{x}</Badge>)}{season.pct > 0 && <Badge tone="amber">📈 +{Math.round(season.pct * 100)} %</Badge>}</div>
      <p className="mt-0.5 text-[0.6875rem] text-slate-400">{t(grp.note)}{grp.shelfWeeks ? ` · ${t('Haltbarkeit nach Anbruch')} ${trN(grp.shelfWeeks, 'Wochen')}` : ''}{season.note ? ` · ${t(season.note)}` : ''}</p>
      <div className="mt-2 space-y-1.5">
        {rows.map((r) => { const a = ARTICLE_BY_ID[r.id]; const off = offerPct(marketOf(g), r.id); return (
          <div key={r.id} data-testid={`row-${r.id}`} className="rounded-lg bg-slate-800/60 p-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5"><Badge tone={TONE[r.tier]}>{TIER_INFO[r.tier].icon} {t(TIER_INFO[r.tier].label)}</Badge>{off > 0 && <Badge tone="red">🔥 −{Math.round(off * 100)} %</Badge>}<span className="ml-auto font-semibold">{money(r.pricePerUnit)}/{grp.unit}</span></div>
            <div className="mt-1 grid grid-cols-2 gap-x-3 text-slate-300"><span>{t('Verbrauch/100 m²')}: <b>{r.use100.toLocaleString(numLocale())} {grp.unit}</b></span><span>{t('Kosten/100 m²')}: <b data-testid={`cost100-${r.id}`}>{money(r.cost100)}</b></span></div>
            <p className="mt-0.5 text-[0.6875rem] text-slate-400">{t(TIER_INFO[r.tier].short)}</p>
            <div className="mt-1.5 flex justify-end"><Btn size="sm" tone="ghost" data-testid={`open-${r.id}`} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? t('Schließen') : `🛒 ${t('Bestellen')}`}</Btn></div>
            {open === r.id && <Order a={a} onClose={() => setOpen(null)} only={sup === 'ALL' ? undefined : sup} />}
          </div>); })}
      </div>
    </div>
  );
}

function ArticleRow({ a, sup }: { a: MarketArticle; sup: MSupplierId | 'ALL' }) {
  const t = useT(); const g = useGameStore() as unknown as GameData; const [open, setOpen] = useState(false);
  const off = offerPct(marketOf(g), a.id); const se = seasonPct(g, a); const price = a.unitPrice * (1 + se.pct) * (1 - off);
  const out = sup !== 'ALL' ? outageLeft(g.day, sup, a.id) : 0; const have = marketOf(g).stock[a.id] ?? 0;
  return (
    <div data-testid={`row-${a.id}`} className="subcard p-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 text-sm">{t(a.name)}</b><Badge tone={TONE[a.tier]}>{TIER_INFO[a.tier].icon} {t(TIER_INFO[a.tier].label)}</Badge></div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">{a.tags.map((x) => <Badge key={x} tone={x === 'OEKO' ? 'green' : 'violet'}>{x}</Badge>)}{off > 0 && <Badge tone="red">🔥 −{Math.round(off * 100)} %</Badge>}{se.pct > 0 && <Badge tone="amber">📈 +{Math.round(se.pct * 100)} %</Badge>}{out > 0 && <Badge tone="red">{t('nicht lieferbar')} {trN(out, 'Tage')}</Badge>}{have > 0 && <Badge tone="green">{t('Vorrat')} {Math.round(have * 10) / 10}</Badge>}<span className="ml-auto font-semibold">{money(price)} / {a.unit}</span></div>
      {a.note && <p className="mt-0.5 text-[0.6875rem] text-slate-400">{t(a.note)}</p>}
      <div className="mt-1.5 flex justify-end"><Btn size="sm" tone="ghost" data-testid={`open-${a.id}`} onClick={() => setOpen(!open)}>{open ? t('Schließen') : `🛒 ${t('Bestellen')}`}</Btn></div>
      {open && <Order a={a} onClose={() => setOpen(false)} only={sup === 'ALL' ? undefined : sup} />}
    </div>
  );
}

export default function GrossmarktView() {
  const t = useT(); const s = useGameStore(); const g = s as unknown as GameData; const guidance = useSettingsStore((x) => x.guidance);
  const [tab, setTab] = useState<Tab>('catalog'); const [basic, setBasic] = useState(guidance !== 'VOLL'); const [sup, setSup] = useState<MSupplierId | 'ALL'>('ALL'); const [cat, setCat] = useState<MarketCat>('CHEM'); const [tier, setTier] = useState<Tier | 'ALL'>('ALL'); const [q, setQ] = useState('');
  const jump = useUiStore((u) => u.marketJump); const clearJump = useUiStore((u) => u.clearMarketJump); const [tag, setTag] = useState<string | null>(null); const [grp, setGrp] = useState<string | null>(null);
  useEffect(() => { if (!jump) return; setBasic(false); setSup('ALL'); setTier('ALL'); setQ(jump.q && !jump.group ? jump.q : ''); setTag(jump.tag ?? null); setGrp(jump.group ?? null); setCat(jump.cat ?? 'CHEM'); setTab(jump.tab ?? 'catalog'); clearJump(); }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!s.bazaar) s.marketOpen(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const m = marketOf(g);
  const all = guidance === 'VOLL' || !basic;
  const okA = (a: MarketArticle) => (!tag || (a.tags as string[]).includes(tag)) && (!grp || a.group === grp) && (all || ((a.tier === 'BUDGET' || a.tier === 'STANDARD') && !a.tags.some((x) => BASIC_TAGS.includes(x)))) && (tier === 'ALL' || a.tier === tier) && (sup === 'ALL' || suppliersFor(a).includes(sup)) && (!q.trim() || t(a.name).toLowerCase().includes(q.trim().toLowerCase()) || groupLabel(a).toLowerCase().includes(q.trim().toLowerCase()));
  const list = ARTICLES.filter((a) => a.cat === cat && okA(a));
  const groups = [...new Set(list.map((a) => a.group))];
  const TABS: [Tab, string][] = [['catalog', `📚 ${t('Katalog')}`], ['deals', `🔥 ${t('Wochenangebote')}`], ['used', `♻️ ${t('Gebraucht & Miete')}`], ...(all ? [['fleet', `🚐 ${t('Fuhrpark')}`] as [Tab, string], ['hyg', `🧻 ${t('Hygiene-Service')}`] as [Tab, string]] : []), ['stock', `📦 ${t('Lager & Rechnungen')}`]];
  const cats: [MarketCat, string][] = [['CHEM', t('Chemie')], ['TOOL', t('Zubehör')], ['PSA', t('PSA & Verbrauch')], ...(all ? [['HYG', t('Hygiene-Service')] as [MarketCat, string], ['MACHINE', t('Technik')] as [MarketCat, string]] : [])];
  return (
    <div data-testid="market">
      <PageHeader title={`🏪 ${t('Großmarkt')}`} hint={t('Vier Preisstufen, fünf Lieferanten, Wochenangebote und Gebrauchtmarkt. Bei jedem Artikel siehst du den Preis und was er dich je 100 m² wirklich kostet.')}>{t('Preis pro Liter ist nicht alles: Budget braucht mehr Mittel, Profi spart Verbrauch, Öko bringt Qualität.')}</PageHeader>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" data-testid="mk-basic" aria-pressed={!all} disabled={guidance === 'VOLL'} onClick={() => setBasic(!basic)} className="rounded-full bg-slate-800/60 px-3 py-1.5 text-xs ring-1 ring-inset ring-slate-700">{all ? `🧰 ${t('Alle Artikel / Großmarkt')}` : `⭐ ${t('Empfohlen / Basis')}`}</button>
        <span className="text-[0.6875rem] text-slate-400">{all ? t('Alle Stufen und Spezialartikel') : t('Nur Budget & Standard – tippe zum Umschalten auf alle Artikel')}</span>
      </div>
      {(tag || grp) && <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs" data-testid="mk-jump-filter"><Badge tone="amber">{t('Filter')}: {tag ?? t(MACHINE_TYPE_NAME[grp ?? ''] ?? grp ?? '')}</Badge><Btn size="sm" tone="ghost" data-testid="mk-jump-clear" onClick={() => { setTag(null); setGrp(null); }}>✕ {t('Filter aufheben')}</Btn></div>}
      <div className="mb-3"><Chips id="mk-tab" value={tab} onChange={setTab} opts={TABS} /></div>
      {tab === 'catalog' && (
        <div className="space-y-3">
          <Card title={`🚚 ${t('Lieferanten')}`} subtitle={t('Filter: wer führt den Artikel? Preise, Versand und Regeln unterscheiden sich.')}>
            <Chips id="mk-sup" value={sup} onChange={setSup} opts={[['ALL' as MSupplierId | 'ALL', t('Alle')], ...SUPPLIERS.map((x) => [x.id as MSupplierId | 'ALL', `${x.icon} ${x.name.split(' ')[0]}`] as const)]} />
            {sup !== 'ALL' && <p data-testid="mk-sup-info" className="mt-2 text-xs text-slate-300"><b>{SUPPLIER_BY_ID[sup].name}</b>: {t(SUPPLIER_BY_ID[sup].tagline)}</p>}
          </Card>
          <div className="space-y-2"><Chips id="mk-cat" value={cat} onChange={setCat} opts={cats} /><Chips id="mk-tier" value={tier} onChange={setTier} opts={[['ALL' as Tier | 'ALL', t('Alle Stufen')], ...TIERS.map((x) => [x as Tier | 'ALL', `${TIER_INFO[x].icon} ${t(TIER_INFO[x].label)}`] as const)]} /><input data-testid="mk-search" className="field w-full" placeholder={t('Suchen …')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {cat === 'MACHINE' && sup === 'BOERSE' && <Empty icon="♻️">{t('Die Maschinen-Börse verkauft Gebrauchtgeräte und vermietet – siehe Reiter „Gebraucht & Miete“.')}</Empty>}
          {groups.length === 0 && !(cat === 'MACHINE' && sup === 'BOERSE') && <Empty icon="🔍">{t('Keine Artikel für diese Filter.')}</Empty>}
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {cat === 'CHEM' ? groups.map((gr) => <ChemGroupCard key={gr} group={gr} filter={tier} sup={sup} />) : list.map((a) => <ArticleRow key={a.id} a={a} sup={sup} />)}
          </div>
        </div>
      )}
      {tab === 'deals' && (
        <Card title={`🔥 ${t('Wochenangebote')}`} subtitle={`${t('Wechseln jede Woche (−15 … −30 %)')} · ${t('Woche')} ${Math.floor(g.day / 7) + 1}`}>
          {m.offers.length === 0 ? <Empty icon="🏷">{t('Diese Woche keine Angebote.')}</Empty> : <div className="grid grid-cols-1 gap-2 lg:grid-cols-2" data-testid="mk-deals">{m.offers.map((o) => ARTICLE_BY_ID[o.id] && okA({ ...ARTICLE_BY_ID[o.id], tier: ARTICLE_BY_ID[o.id].tier }) ? <ArticleRow key={o.id} a={ARTICLE_BY_ID[o.id]} sup={sup} /> : null)}</div>}
        </Card>
      )}
      {tab === 'used' && <UsedAndRent g={g} />}
      {tab === 'fleet' && <FleetTab g={g} />}
      {tab === 'hyg' && <HygieneTab g={g} />}
      {tab === 'stock' && <StockTab g={g} />}
    </div>
  );
}

function UsedAndRent({ g }: { g: GameData }) {
  const t = useT(); const s = useGameStore(); const m = marketOf(g); const [days, setDays] = useState(3); const [lift, setLift] = useState(0);
  const slots = machineSlots(g);
  return (
    <div className="space-y-3">
      <Card title={`♻️ ${t('Gebrauchtmarkt')} · ${SUPPLIER_BY_ID.BOERSE.name}`} subtitle={`${t('Stellplätze')}: ${g.machines.length}/${slots} · ${t('Neue Auswahl jede Woche')}`}>
        {m.used.length === 0 ? <Empty icon="🔧">{t('Gerade nichts im Angebot.')}</Empty> : <div className="grid grid-cols-1 gap-2 lg:grid-cols-2" data-testid="mk-used">{m.used.map((u) => (
          <div key={u.id} data-testid={`used-${u.id}`} className="subcard p-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 text-sm">{t(u.name)}</b><Badge tone={u.cond >= 70 ? 'green' : u.cond >= 55 ? 'amber' : 'red'}>{t('Zustand')} {u.cond} %</Badge></div>
            <Bar value={u.cond} tone={u.cond >= 70 ? 'green' : u.cond >= 55 ? 'amber' : 'rose'} label={t('Verschleiß')} />
            <div className="mt-1.5 flex items-center justify-between"><b className="text-sm">{eur(u.price)}</b><Btn size="sm" data-testid={`buy-used-${u.id}`} disabled={g.machines.length >= slots} onClick={() => purchaseThen({ name: `${u.name} (${t('gebraucht')})`, category: `♻️ ${SUPPLIER_BY_ID.BOERSE.name}`, qty: `1 · ${t('Zustand')} ${u.cond} %`, total: u.price, note: t('Wartung nach Kauf einplanen – Zustand wird in der Wartungsliste geführt.') }, () => { const r = s.marketBuyUsed(u.id); notify(r.message, r.ok); })}>🛒 {t('Kaufen')}</Btn></div>
          </div>))}</div>}
      </Card>
      <Card title={`📅 ${t('Tagesmiete')}`} subtitle={t('Gerät mieten statt kaufen – kommt automatisch zurück.')}>
        <label className="mb-2 flex items-center gap-2 text-xs">{t('Mietdauer (Tage)')}<NumInput value={days} onChange={(v) => setDays(Math.min(30, Math.max(1, Math.floor(v))))} className="field w-20" data-testid="rent-days" /></label>
        <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2">{MACHINE_TYPES.filter((x) => x.rentPerDay > 0).map((x) => { const v = x.variants.find((y) => y.tier === 'STANDARD') ?? x.variants[0]; return (
          <div key={x.id} className="subcard flex items-center gap-2 p-2 text-xs"><span>{x.icon}</span><span className="min-w-0 flex-1">{t(v.name)}<br /><span className="text-slate-400">{money(x.rentPerDay)}/{t('Tag')}</span></span><Btn size="sm" tone="ghost" data-testid={`rent-${x.id}`} disabled={g.machines.length >= slots} onClick={() => purchaseThen({ name: `${v.name} (${t('Miete')})`, category: `📅 ${SUPPLIER_BY_ID.BOERSE.name}`, qty: `${trN(days, 'Tage')}`, total: rentPrice(x.id, v.tier, days) }, () => { const r = s.marketRent(x.id, v.tier, days); notify(r.message, r.ok); })}>{money(rentPrice(x.id, v.tier, days))}</Btn></div>); })}</div>
      </Card>
      <Card title={`🏗 ${t('Hubarbeitsbühne mieten')}`} subtitle={`${eur(LIFT_RENT.min)} – ${eur(LIFT_RENT.max)} / ${t('Tag')} · ${t('Solange die Bühne läuft, entfällt die Hebebühnen-Miete je Einsatz im Angebot.')}`}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Chips id="lift-opt" value={String(lift) as '0' | '1' | '2'} onChange={(v) => setLift(Number(v))} opts={LIFT_RENT.options.map((o, i) => [String(i) as '0' | '1' | '2', `${o.label} · ${eur(o.perDay)}`] as const)} />
          <Btn size="sm" data-testid="rent-lift" onClick={() => { const o = LIFT_RENT.options[lift]; purchaseThen({ name: o.label, category: `🏗 ${t('Miete')}`, qty: `${trN(days, 'Tage')}`, total: o.perDay * days }, () => { const r = s.marketLift(o.id, days); notify(r.message, r.ok); }); }}>{t('Mieten')} · {trN(days, 'Tage')}</Btn>
          {m.liftUntil >= g.day && <Badge tone="green">{t('läuft bis Tag')} {m.liftUntil}</Badge>}
        </div>
      </Card>
    </div>
  );
}

function FleetTab({ g }: { g: GameData }) {
  const t = useT(); const s = useGameStore();
  const buy = (v: (typeof MARKET_VEHICLES)[number], mode: 'NEW' | 'USED' | 'LEASE') => { const cost = v.id === 'v_privat' ? 0 : mode === 'LEASE' ? v.leaseDown : mode === 'NEW' ? v.newPrice : v.usedPrice; purchaseThen({ name: v.name + (mode === 'USED' ? ` (${t('gebraucht')})` : ''), category: `🚐 ${t('Fuhrpark')}`, qty: mode === 'LEASE' ? `${t('Leasing')} ${eur(v.lease)}/${t('Monat')}` : '1', total: cost, note: mode === 'LEASE' ? t('Anzahlung jetzt, Monatsrate im Monatsabschluss') : undefined }, () => { const r = s.marketVehicle(v.id, mode); notify(r.message, r.ok); }); };
  return (
    <div className="grid grid-cols-1 gap-2 lg:grid-cols-2" data-testid="mk-fleet">
      {MARKET_VEHICLES.map((v) => { const cap = vehicleCap({ vehicleClass: v.vehicleClass, upgrades: [] }); return (
        <div key={v.id} data-testid={`veh-${v.id}`} className="subcard p-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 text-sm">{v.icon} {t(v.name)}</b>{v.eco && <Badge tone="green">🌿 {t('Öko-Bonus')}</Badge>}{v.city && <Badge tone="sky">🅿 {t('Stadt')}</Badge>}{v.osmose && <Badge tone="violet">💧 Osmose</Badge>}</div>
          <p className="mt-0.5 text-slate-400">{t(v.note)}</p>
          <div className="mt-1 grid grid-cols-3 gap-1 text-center"><span className="rounded bg-slate-800/60 p-1">{t('Slots')}<br /><b>{cap.slots}</b></span><span className="rounded bg-slate-800/60 p-1">{t('Nutzlast')}<br /><b>{cap.kg} kg</b></span><span className="rounded bg-slate-800/60 p-1">{t('Sprit/Tag')}<br /><b>{eur(v.fuelPerDay)}</b></span></div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{v.id === 'v_privat' ? <Btn size="sm" data-testid={`veh-own`} onClick={() => buy(v, 'USED')}>{t('Eigenes Auto einsetzen')}</Btn> : <><Btn size="sm" tone="ghost" data-testid={`veh-new-${v.id}`} onClick={() => buy(v, 'NEW')}>{t('Neu')} {eur(v.newPrice)}</Btn><Btn size="sm" tone="ghost" data-testid={`veh-used-${v.id}`} onClick={() => buy(v, 'USED')}>{t('Gebraucht')} {eur(v.usedPrice)}</Btn><Btn size="sm" tone="ghost" data-testid={`veh-lease-${v.id}`} onClick={() => buy(v, 'LEASE')}>{t('Leasing')} {eur(v.lease)}/{t('Monat')}</Btn></>}</div>
        </div>); })}
      <p className="text-[0.6875rem] text-slate-400 lg:col-span-2">{t('Fahrzeuge landen im Fuhrpark (Lager → Fuhrpark) mit Wartung, Verschleiß und Anlagenwert.')} {g.fleet.length} {t('im Bestand')}.</p>
    </div>
  );
}

function HygieneTab({ g }: { g: GameData }) {
  const t = useT(); const s = useGameStore(); const m = marketOf(g);
  const eligible = g.contracts.filter(hygieneEligible);
  return (
    <div className="space-y-3">
      <Card title={`🧻 ${t('Hygiene-Service')}`} subtitle={t('Du lieferst Papier, Handtücher und Seife ins Objekt und berechnest 25–45 % Aufschlag. Einkauf unter „Katalog → Hygiene-Service“.')}>
        <div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="subcard p-2"><div className="label">{t('Umsatz bisher')}</div><b data-testid="hyg-rev">{money(m.hygRev)}</b></div><div className="subcard p-2"><div className="label">{t('Lieferungen')}</div><b>{m.hygCount}</b></div><div className="subcard p-2"><div className="label">{t('Vorrat (Kartons)')}</div><b>{Math.round(Object.entries(m.stock).filter(([k]) => k.startsWith('hyg_')).reduce((a, [, n]) => a + n, 0) * 10) / 10}</b></div></div>
      </Card>
      <div className="rounded-lg border border-slate-700/60 p-2 text-xs text-slate-300" data-testid="hyg-types"><b>{t('Verfügbar für diese Objektarten')}:</b> {HYGIENE_TYPES.map((x) => t(SERVICES[x as keyof typeof SERVICES].label)).join(' · ')}<div className="mt-0.5 text-slate-500">{t('Nicht verfügbar für Wohnungen, Haushalte, Treppenhäuser, Baustellen und Sonderleistungen – dort gibt es keine Sanitärräume mit Hygiene-Bedarf.')}</div></div>
      {g.contracts.length > eligible.length && <div className="text-[0.6875rem] text-slate-500" data-testid="hyg-na">{t('Ohne Hygiene-Service')}: {g.contracts.filter((c) => !hygieneEligible(c)).map((c) => c.offer.clientName).join(', ')}</div>}
      {eligible.length === 0 ? <Empty icon="🏢">{t('Noch kein passender Vertrag (Büro, Praxis, Pflege, Schule, Fitness, Handel).')}</Empty> : eligible.map((c) => (
        <div key={c.id} data-testid={`hyg-${c.id}`} className="subcard flex flex-wrap items-center gap-2 p-2.5 text-xs"><span className="min-w-0 flex-1"><b className="text-sm">{c.offer.clientName}</b><br /><span className="text-slate-400">{t('Aufschlag')} {Math.round(hygieneMarkup(c.id) * 100)} % · {t('Verbrauch')} {hygieneShare(c.offer.areaM2)} {t('Karton/Woche je Sorte')}</span></span><Btn size="sm" tone={m.hygiene[c.id] ? 'danger' : 'primary'} data-testid={`hyg-toggle-${c.id}`} onClick={() => { const r = s.marketHygiene(c.id, !m.hygiene[c.id]); notify(r.message, r.ok); }}>{m.hygiene[c.id] ? t('Beenden') : t('Aktivieren')}</Btn></div>))}
    </div>
  );
}

function StockTab({ g }: { g: GameData }) {
  const t = useT(); const m = marketOf(g); const chemCap = chemStorageCap(g); const gCap = gearStorageCap(g); const used = marketUsed(g); const ui = useUiStore();
  const items = Object.entries(m.stock).filter(([, n]) => n > 0).map(([id, n]) => ({ a: ARTICLE_BY_ID[id], n })).filter((x) => x.a);
  return (
    <div className="space-y-3">
      <Card title={`📦 ${t('Lagerkapazität')}`}>
        <div className="space-y-2" data-testid="mk-capacity">
          <Bar value={(chemStock(g) / chemCap) * 100} tone={chemStock(g) / chemCap > 0.9 ? 'rose' : 'sky'} label={`🧴 ${t('Chemie')}: ${Math.round(chemStock(g))}/${chemCap} l`} />
          <Bar value={(used / gCap) * 100} tone={used / gCap > 0.9 ? 'rose' : 'sky'} label={`🧽 ${t('Zubehör, PSA & Hygiene')}: ${used}/${gCap} Slots`} />
          <Bar value={(g.machines.length / machineSlots(g)) * 100} tone={g.machines.length >= machineSlots(g) ? 'rose' : 'sky'} label={`🔌 ${t('Geräte')}: ${g.machines.length}/${machineSlots(g)} ${t('Stellplätze')}`} />
        </div>
      </Card>
      <Card title={`🧾 ${t('Offene Rechnungen & Miete')}`} subtitle={`${t('Ersparnis durch Rabatte/Staffeln bisher')}: ${money(m.saved)}`}>
        {m.credit.length === 0 && m.rentals.length === 0 ? <Empty icon="✅">{t('Nichts offen.')}</Empty> : <ul className="space-y-1 text-xs">{m.credit.map((c) => <li key={c.id} className="subcard flex justify-between p-2"><span>🧾 {c.label}</span><b>{money(c.amount)} · {t('fällig Tag')} {c.due}</b></li>)}{m.rentals.filter((r) => r.until >= g.day).map((r) => <li key={r.id} className="subcard flex justify-between p-2"><span>📅 {r.name}</span><b>{t('bis Tag')} {r.until}</b></li>)}</ul>}
      </Card>
      <Card title={`🎒 ${t('Bestand aus dem Großmarkt')}`}>
        {items.length === 0 ? <Empty icon="📭">{t('Noch nichts gekauft.')}</Empty> : <ul className="space-y-1 text-xs" data-testid="mk-stock">{items.map(({ a, n }) => <li key={a.id} className="subcard flex items-center justify-between gap-2 p-2"><span className="min-w-0">{t(a.name)} <Badge tone={TONE[a.tier]}>{t(TIER_INFO[a.tier].label)}</Badge></span><b>{Math.round(n * 10) / 10}</b></li>)}</ul>}
        <div className="mt-2"><Btn size="sm" tone="ghost" onClick={() => ui.setTab('st_chem')}>{t('Zum Chemie-Lager')}</Btn></div>
      </Card>
    </div>
  );
}
