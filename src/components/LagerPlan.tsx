import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useT, nf } from '../i18n';
import type { GameData } from '../types/state';
import type { PhGroup } from '../types/game';
import { CHEMICAL_CATALOG } from '../data/catalog';
import { CAT_INFO, LEGACY_PRODUCT, PACK_LABEL, PRODUCT_BY_ID, type ChemCat } from '../data/chemCatalog';
import { gebindeFor, zoneInfo, type Zone } from '../engine/gebinde';
import { gearOf, GEAR_CATS } from '../engine/gear';
import { Badge, Bar, type Tone } from './ui';
import { ChemIcon, GearIcon, ApplianceIcon, gearKindOf } from './icons/ProductIcon';
import { ChemPassportView } from './Passport';
import QtyStepper from './QtyStepper';
import { Btn } from './ui';
import { purchaseThen } from './PurchaseConfirm';
import { quoteChem } from '../engine/chemOrder';
import { notify } from '../store/notify';
import type { ChemProduct } from '../data/chemCatalog';

const money = (n: number) => `${nf(n, 2)}\u00A0€`;
/** Nachkaufen-Angebot: günstigstes Angebot mit handlicher Packung (≤ 5 l) – sonst das günstigste. */
export const restockOffer = (p: ChemProduct) => { const small = p.offers.filter((o) => o.pack <= 5); return [...(small.length ? small : p.offers)].sort((a, b) => a.cost100 - b.cost100)[0]; };
/** Schnell-Nachkauf (Schritt 1, Kasse- und Lagerprüfung über `quoteChem`). */
export function ChemRestock({ p }: { p: ChemProduct }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const buy = useGameStore((x) => x.chemShopBuy); const [qty, setQty] = useState(1); const o = restockOffer(p); const q = quoteChem(s, [{ offerId: o.id, qty }]);
  const go = () => purchaseThen({ name: `${o.title} · ${o.sizeLabel}`, category: t('Nachkaufen'), qty: `${qty}× ${o.sizeLabel}`, total: q.total, note: q.fee > 0 ? t('Versand {n}', { n: money(q.fee) }) : undefined }, () => { const r = buy([{ offerId: o.id, qty }]); notify(r.message, r.ok); });
  return (<div className="mt-1.5 grid grid-cols-[auto_1fr] items-center gap-2" data-testid={`restock-${p.id}`}><QtyStepper label={t('Menge')} value={qty} onChange={setQty} testid={`restock-qty-${p.id}`} />
    <Btn size="sm" tone="ghost" className="w-full whitespace-nowrap" disabled={!q.ok || !q.fits || !q.affordable} title={!q.fits ? t('Lager voll') : !q.affordable ? t('Nicht genug Geld.') : undefined} onClick={go} data-testid={`restock-buy-${p.id}`}>{t('Nachkaufen')} · {qty}× {o.sizeLabel.replace(' ', '\u00A0')} · {money(q.total)}</Btn></div>);
}

const PH_TONE: Record<PhGroup, Tone> = { SAUER: 'red', NEUTRAL: 'green', ALKALISCH: 'sky' };
const PH_L: Record<PhGroup, string> = { SAUER: 'Sauer', NEUTRAL: 'Neutral', ALKALISCH: 'Alkalisch' };
const GROUPS: { id: string; label: string; cats: ChemCat[] }[] = [
  { id: 'ALL', label: 'Allzweck / Neutral', cats: ['DAILY'] }, { id: 'SAN', label: 'Sanitär / Sauer', cats: ['SANITARY'] }, { id: 'GLS', label: 'Glas', cats: ['GLASS'] },
  { id: 'DES', label: 'Desinfektion / RKI', cats: ['MEDICAL'] }, { id: 'KIT', label: 'Küche & Hotel', cats: ['KITCHEN'] }, { id: 'BOD', label: 'Boden & Stein', cats: ['FLOOR'] }, { id: 'SPZ', label: 'Spezial / Industrie', cats: ['BAU'] },
];
const fillTone = (u: number, c: number): 'emerald' | 'amber' | 'rose' => (c <= 0 ? 'emerald' : u / c > 0.92 ? 'rose' : u / c > 0.75 ? 'amber' : 'emerald');

/** v1.65: Grundriss (Garage/Keller → Gewerbe-Box → Lagerhalle) mit 3 Zonen, Füllanzeigen und Zonen-Filter. */
export function LagerPlan({ zone, onZone }: { zone: Zone; onZone: (z: Zone) => void }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const z = zoneInfo(s);
  const Z = (id: Zone, x: number, w: number, fill: string, label: string) => (
    <g key={id} role="button" tabIndex={0} aria-label={label} aria-pressed={zone === id} data-testid={`zone-${id}`} onClick={() => onZone(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onZone(id); } }} className="cursor-pointer">
      <rect x={x} y="22" width={w} height="86" rx="6" fill={fill} stroke={zone === id ? '#38bdf8' : '#334155'} strokeWidth={zone === id ? 3 : 1.5} opacity={zone === id ? 1 : 0.85} /></g>);
  return (<div className="space-y-2" data-testid="lager-plan">
    <div className="flex flex-wrap items-center justify-between gap-1 text-sm"><b>{t(z.base)}</b><span className="text-xs text-slate-400">{z.m2}&nbsp;m²</span></div>
    <svg viewBox="0 0 360 120" className="w-full rounded-lg bg-slate-900/70" role="img" aria-label={t('Grundriss Lager')}>
      <rect x="4" y="14" width="352" height="100" rx="8" fill="none" stroke="#64748b" strokeWidth="2" /><text x="10" y="11" fontSize="8" fill="#94a3b8">{t(z.base)} · {z.m2} m²</text>
      {Z('CHEM', 10, 150, '#3f1d1d', t('Chemielager'))}{Z('GEAR', 166, 90, '#1e3a5f', t('Regal: Inventar & Textilien'))}{Z('TECH', 262, 88, '#1f3b2c', t('Stellplätze: Geräte & Leitern'))}
      {/* Gefahrstoffschrank mit Auffangwanne: Säuren links, Laugen rechts getrennt */}
      <g pointerEvents="none"><rect x="20" y="34" width="130" height="50" rx="3" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.5" /><line x1="85" y1="34" x2="85" y2="84" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="3 2" />
        <rect x="24" y="38" width="57" height="42" rx="2" fill="#ef4444" opacity=".3" /><rect x="89" y="38" width="57" height="42" rx="2" fill="#38bdf8" opacity=".3" />
        <text x="52" y="62" fontSize="9" textAnchor="middle" fill="#fecaca">{t('Sauer')}</text><text x="117" y="62" fontSize="9" textAnchor="middle" fill="#bae6fd">{t('Alkalisch')}</text>
        <rect x="18" y="86" width="134" height="6" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1" /><text x="85" y="102" fontSize="8" textAnchor="middle" fill="#fbbf24">{t('Auffangwanne')}</text>
        <text x="85" y="29" fontSize="9" textAnchor="middle" fill="#fecaca" fontWeight="bold">{t('Chemielager')}</text><text x="85" y="45" fontSize="6.5" textAnchor="middle" fill="#fca5a5">{t('Gefahrstoffschrank')}</text>
        <text x="211" y="30" fontSize="8.5" textAnchor="middle" fill="#bfdbfe" fontWeight="bold">{t('Inventar')}</text>
        {[0, 1, 2].map((i) => <rect key={i} x="176" y={38 + i * 22} width="70" height="16" rx="2" fill="#93c5fd" opacity=".35" />)}
        <text x="306" y="30" fontSize="8.5" textAnchor="middle" fill="#bbf7d0" fontWeight="bold">{t('Technik')}</text>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={270 + (i % 2) * 40} y={38 + Math.floor(i / 2) * 32} width="34" height="26" rx="3" fill="none" stroke="#86efac" strokeDasharray="3 2" />)}</g>
    </svg>
    <div className="grid gap-1.5 sm:grid-cols-3" data-testid="zone-gauges">
      <div data-testid="gauge-chem"><Bar value={Math.min(100, (z.chem.used / Math.max(1, z.chem.cap)) * 100)} tone={fillTone(z.chem.used, z.chem.cap)} label={`${t('Chemie')} ${nf(z.chem.used, 1)} / ${z.chem.cap} ${t('l')}`} right={t('{n} Gebinde', { n: z.chem.containers })} height="h-1.5" /></div>
      <div data-testid="gauge-gear"><Bar value={Math.min(100, (z.gear.used / Math.max(1, z.gear.cap)) * 100)} tone={fillTone(z.gear.used, z.gear.cap)} label={`${t('Inventar')} ${nf(z.gear.used, 0)} / ${z.gear.cap}`} right={t('Regalplätze')} height="h-1.5" /></div>
      <div data-testid="gauge-tech"><Bar value={Math.min(100, (z.tech.used / Math.max(1, z.tech.cap)) * 100)} tone={fillTone(z.tech.used, z.tech.cap)} label={`${t('Technik')} ${z.tech.used} / ${z.tech.cap}`} right={t('Stellplätze')} height="h-1.5" /></div>
    </div>
    {(z.chem.acid > 0 && z.chem.alk > 0) && <div className="text-[0.6875rem] text-emerald-300" data-testid="zone-sep">✓ {t('Säuren und Laugen getrennt gelagert (TRGS 510).')}</div>}
  </div>);
}

/** Kompakte, gruppierte Chemie-Liste mit Gebinde-Zusammensetzung. */
export function ChemStockList() {
  const t = useT(); const s = useGameStore() as unknown as GameData; const [f, setF] = useState<'ALL' | PhGroup | 'LOW'>('ALL'); const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => s.chemicals.map((c) => {
    const pid = LEGACY_PRODUCT[`${c.brandId}|${c.phGroup}`]; const p = pid ? PRODUCT_BY_ID[pid] : undefined; const b = CHEMICAL_CATALOG.find((x) => x.id === c.brandId)!;
    const g = gebindeFor(s, c.brandId, c.phGroup, c.litersRemaining); return { c, p, b, g, name: p?.name ?? b.name, cat: p?.cat ?? 'DAILY' as ChemCat, low: g.real < 3 };
  }), [s.chemicals, s.chemx]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows.filter((r) => f === 'ALL' || (f === 'LOW' ? r.low : r.c.phGroup === f));
  const Chip = ({ id, label }: { id: typeof f; label: string }) => <button type="button" aria-pressed={f === id} data-testid={`stock-f-${id}`} onClick={() => setF(id)} className={`min-h-[30px] rounded-full px-2.5 text-[0.6875rem] ring-1 ${f === id ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{label}</button>;
  const fmt = (g: ReturnType<typeof gebindeFor>) => { const a = g.parts.map((p) => `${p.n} × ${nf(p.size, p.size % 1 ? 2 : 0)} ${t('l')} ${t(PACK_LABEL[p.kind])}`); if (g.open) a.push(`1 × ${nf(g.open.size, g.open.size % 1 ? 2 : 0)} ${t('l')} (${t('{n} l offen', { n: nf(g.open.l, 1) })})`); return a.join(' + ') || '–'; };
  return (<div className="space-y-2" data-testid="chem-stock-list">
    <div className="flex flex-wrap gap-1.5"><Chip id="ALL" label={t('Alle')} /><Chip id="SAUER" label={`pH ${t('Sauer')}`} /><Chip id="NEUTRAL" label={`pH ${t('Neutral')}`} /><Chip id="ALKALISCH" label={`pH ${t('Alkalisch')}`} /><Chip id="LOW" label={t('Läuft aus')} /></div>
    {shown.length === 0 && <div className="text-xs text-slate-400">{rows.length ? t('Nichts in dieser Auswahl.') : t('Lager leer – kaufe unten Chemie ein.')}</div>}
    {GROUPS.map((gr) => { const list = shown.filter((r) => gr.cats.includes(r.cat)); if (!list.length) return null; return (
      <div key={gr.id} data-testid={`stock-group-${gr.id}`}><div className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400">{CAT_INFO[gr.cats[0]].icon} {t(gr.label)}</div>
        <ul className="space-y-1">{list.map((r) => { const k = r.c.brandId + r.c.phGroup; const kind = (r.g.open ?? r.g.parts[0])?.kind ?? 'CANISTER'; return (
          <li key={k} className="subcard p-2 text-xs" data-testid={`stock-row-${k}`}>
            <button type="button" aria-expanded={open === k} className="flex w-full min-w-0 items-start gap-2 text-left" onClick={() => setOpen(open === k ? null : k)}>
              <ChemIcon kind={kind} ph={r.c.phGroup} size={34} />
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-1"><b className="text-sm leading-tight">{t(r.name)}</b><Badge tone={PH_TONE[r.c.phGroup]}>pH {t(PH_L[r.c.phGroup])}</Badge>{r.low && <Badge tone="red">{t('fast leer')}</Badge>}</span>
                <span className="mt-0.5 block text-slate-300" data-testid={`stock-geb-${k}`}><b className="whitespace-nowrap">{nf(r.g.real, 1)}&nbsp;{t('l')}</b> · {fmt(r.g)}</span></span></button>
            {r.low && r.p && !r.p.granulate && <ChemRestock p={r.p} />}
            {open === k && <ChemPassportView brand={r.b} focus={r.c.phGroup} />}
          </li>); })}</ul></div>); })}
  </div>);
}

/** Zonen-Listen für Inventar-Regal und Technik-Stellplätze (kompakt). */
export function GearZoneList({ zone }: { zone: 'GEAR' | 'TECH' }) {
  const t = useT(); const s = useGameStore() as unknown as GameData; const g = gearOf(s);
  if (zone === 'TECH') return (<ul className="space-y-1" data-testid="zone-list-tech">{s.machines.length === 0 && <li className="text-xs text-slate-400">{t('Noch keine Geräte – Aufträge laufen von Hand.')}</li>}
    {s.machines.map((m) => <li key={m.id} className="subcard flex items-center gap-2 p-2 text-xs"><ApplianceIcon kind={/saug/i.test(m.name) ? 'VACUUM' : /hochdruck/i.test(m.name) ? 'PRESSURE' : /scheuer/i.test(m.name) ? 'SCRUBBER' : /extra|sprüh/i.test(m.name) ? 'EXTRACTOR' : /polier|einscheiben/i.test(m.name) ? 'POLISHER' : /dampf/i.test(m.name) ? 'STEAM' : 'GENERIC'} size={30} /><b className="min-w-0 flex-1 truncate">{t(m.name)}</b><Badge tone={m.condition < 30 ? 'red' : m.condition < 60 ? 'amber' : 'green'}>{Math.round(m.condition)} %</Badge></li>)}</ul>);
  const items = Object.entries(g.stock).filter(([, n]) => n > 0).map(([k, n]) => { const [id, col] = k.split('|'); const p = g.products.find((x) => x.id === id); return p ? { k, n, p, col } : null; }).filter((x): x is NonNullable<typeof x> => !!x);
  return (<ul className="space-y-1" data-testid="zone-list-gear">{items.length === 0 && <li className="text-xs text-slate-400">{t('Noch nichts im Lager – Basis-Ausstattung.')}</li>}
    {items.map((i) => <li key={i.k} className="subcard flex items-center gap-2 p-2 text-xs"><GearIcon kind={gearKindOf(i.p.cat, i.p.name)} color={i.col} size={30} /><span className="min-w-0 flex-1 truncate"><b>{t(i.p.name)}</b>{i.col ? ` · ${t(i.col === 'GRUEN' ? 'Grün' : i.col === 'ROT' ? 'Rot' : i.col === 'BLAU' ? 'Blau' : 'Gelb')}` : ''} <span className="text-slate-500">{GEAR_CATS[i.p.cat]?.label ? t(GEAR_CATS[i.p.cat].label) : ''}</span></span><b>{i.n}</b></li>)}</ul>);
}
