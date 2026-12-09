import { useMemo, useState } from 'react';
import type { ClothColor } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/guide';
import { CLOTH_COLORS, CLOTH_LABEL, GEAR_CATS, PROFILE_LABEL, basicProducts, countOf, gearDiscount, gearOf, gearOrder, gearPackPrice, gearProfile, gearStorageCap, gearUsed, nextGearTier, type GearCat, type GearProduct } from '../engine/gear';
import { Badge, Bar, Btn, Card, PageHeader, eur } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) alert(r.message); };
const pct = (m: number | undefined) => (m === undefined || m === 1 ? null : `${m < 1 ? '−' : '+'}${Math.abs(Math.round((1 - m) * 100))} %`);

function Effects({ p }: { p: GearProduct }) {
  const chips: [string, string][] = [];
  const t = pct(p.hoursMult); if (t) chips.push(['⏱ Zeit', t]);
  const g = pct(p.glassMult); if (g) chips.push(['🪟 Glas-Zeit', g]);
  const f = pct(p.fatigueMult); if (f) chips.push(['😮‍💨 Ermüdung', f]);
  const c = pct(p.crossMult); if (c) chips.push(['🔀 Kreuzrisiko', c]);
  if (p.qBonus) chips.push(['⭐ Qualität', `+${p.qBonus}`]);
  return <div className="mt-1 flex flex-wrap gap-1">{chips.map(([k, v]) => <Badge key={k} tone="green">{k} {v}</Badge>)}{p.eco && <Badge tone="sky">🌱 Öko</Badge>}{p.antibac && <Badge tone="violet">🦠 antibakteriell</Badge>}{p.heavy && <Badge tone="amber">🚐 Fahrzeug nötig</Badge>}</div>;
}

function Row({ p, detail, brand }: { p: GearProduct; detail: boolean; brand: boolean }) {
  const s = useGameStore(); const buy = useGameStore((x) => x.buyGear);
  const [packs, setPacks] = useState(1); const [color, setColor] = useState<ClothColor>('ROT');
  const firm = gearOf(s).firms.find((f) => f.id === p.firm); const od = gearOrder(s, p.id, packs); const unit = gearPackPrice(s, p.id);
  const have = p.cat === 'CLOTH' ? CLOTH_COLORS.reduce((a, c) => a + countOf(s, p.id, c), 0) : countOf(s, p.id);
  const nt = nextGearTier(packs);
  return (
    <div className="subcard p-3" data-testid={`gear-${p.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium">{p.name} {p.innovation && <Badge tone="violet">💡 Neu</Badge>}</div>
          {brand && firm && <div className="text-xs text-slate-400">{firm.name} · {PROFILE_LABEL[firm.profile]} · Güte {'★'.repeat(p.tier)}</div>}
          <div className="text-xs text-slate-400">{p.pack} Stück/Pack · {eur(unit)} {firm && firm.promoPct > 0 && <Badge tone="amber">Aktion −{Math.round(firm.promoPct * 100)} %</Badge>}</div>
        </div>
        <div className="text-right text-xs text-slate-400">Bestand <b className="text-slate-100">{have}</b></div>
      </div>
      {detail && <><Effects p={p} /><div className="mt-1 text-[0.6875rem] text-slate-500">{p.text} Haltbarkeit ≈ {p.durability} Einsätze/Stück{p.density ? ` · Dichte ${p.density} g/m²` : ''} · Einsatz: {p.sector}</div></>}
      {p.cat === 'CLOTH' && <div className="mt-2 flex flex-wrap gap-1">{CLOTH_COLORS.map((c) => <button key={c} onClick={() => setColor(c)} className={`rounded px-2 py-1 text-xs ${color === c ? 'bg-accent-600 text-white' : 'bg-slate-800 text-slate-300'}`}>{CLOTH_LABEL[c]}{detail ? ` (${countOf(s, p.id, c)})` : ''}</button>)}</div>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input type="number" min={1} max={50} value={packs} onChange={(e) => setPacks(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} className="field w-16" aria-label="Packungen" />
        <Btn size="sm" disabled={!od.ok} onClick={() => say(buy(p.id, packs, p.cat === 'CLOTH' ? color : undefined))} data-testid={`buy-${p.id}`}>Kaufen · {eur(od.total)}</Btn>
        {detail && gearDiscount(packs) > 0 && <Badge tone="green">Mengenrabatt −{Math.round(gearDiscount(packs) * 100)} %</Badge>}
        {detail && nt && <span className="text-[0.6875rem] text-slate-500">ab {nt.from} Packs −{Math.round(nt.pct * 100)} %</span>}
      </div>
      {!od.ok && od.reason && <div className="mt-1 text-xs text-rose-300">{od.reason}</div>}
      {detail && od.ok && s.setup?.taxStatus === 'REGELBESTEUERUNG' && <div className="mt-1 text-[0.6875rem] text-slate-500">Netto nach Vorsteuer ≈ {eur(od.net)}</div>}
    </div>
  );
}

/** Inventar-Markt: Basis-Ansicht (Stufe 1) → Marken/Kennwerte (Stufe 2) → Markt, Firmen, Innovationen (Stufe 3). */
export default function InventarView() {
  const s = useGameStore(); const guidance = useSettingsStore((x) => x.guidance); const stage = stageOf(s.day, guidance);
  const [cat, setCat] = useState<GearCat | 'ALL'>('ALL');
  const g = gearOf(s); const prof = gearProfile(s); const used = gearUsed(s); const cap = gearStorageCap(s);
  const list = useMemo(() => (stage === 1 ? basicProducts(s) : g.products.filter((p) => cat === 'ALL' || p.cat === cat)).slice().sort((a, b) => a.cat.localeCompare(b.cat) || a.price - b.price), [stage, g.products, cat, s.day]); // eslint-disable-line react-hooks/exhaustive-deps
  const buy = useGameStore((x) => x.buyGear);
  return (
    <div>
      <PageHeader title="🧽 Inventar & Verbrauchsmaterial" hint="Tücher, Mopps, Eimer, Wagen, Besen, Abzieher und PSA. Gutes Material macht schneller, schont die Kräfte und senkt das Kreuzkontaminations-Risiko.">Ohne eigenes Inventar arbeitet das Team mit einfacher Basis-Ausstattung. Gekaufte Ausrüstung nutzt sich pro Einsatz ab und wirkt automatisch.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="🗄 Lager & Wirkung" className="lg:col-span-1">
          <Bar value={Math.min(100, (used / cap) * 100)} tone={used / cap > 0.9 ? 'rose' : 'emerald'} label={`Lagerplatz ${used} / ${cap}`} />
          <div className="mt-3 flex flex-wrap gap-1.5" data-testid="gear-effects">
            {prof.active.length === 0 ? <span className="text-xs text-slate-400">Noch nichts im Lager – Basis-Ausstattung.</span> : <>
              {pct(prof.hoursMult) && <Badge tone="green">⏱ Zeit {pct(prof.hoursMult)}</Badge>}
              {pct(prof.fatigueMult) && <Badge tone="green">😮‍💨 Ermüdung {pct(prof.fatigueMult)}</Badge>}
              {pct(prof.crossMult) && <Badge tone="green">🔀 Kreuzrisiko {pct(prof.crossMult)}</Badge>}
              {prof.qBonus > 0 && <Badge tone="green">⭐ Qualität +{prof.qBonus}</Badge>}
            </>}
          </div>
          {stage >= 2 && prof.active.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-slate-400">{prof.active.map((a) => <li key={a.id}>{GEAR_CATS[a.cat].icon} {a.name}</li>)}</ul>}
          {stage === 1 && <p className="mt-3 text-xs text-slate-400">Tipp: Ein Tücher-Set in allen 4 Farben ist der einfachste Anfang.</p>}
        </Card>
        <div className="space-y-3 lg:col-span-2">
          {stage === 1 && (
            <Card title="Basis-Inventar" subtitle="Einfache Standard-Qualität – Marken und Kennwerte schaltet das Spiel später frei.">
              <div className="mb-2"><Btn size="sm" onClick={() => { const p = basicProducts(s).find((x) => x.cat === 'CLOTH'); if (p) CLOTH_COLORS.forEach((c) => say(buy(p.id, 1, c))); }} data-testid="buy-cloth-set">🧽 Tücher-Set (alle 4 Farben) kaufen</Btn></div>
              <div className="space-y-2">{list.filter((p) => p.cat !== 'CLOTH').map((p) => <Row key={p.id} p={p} detail={false} brand={false} />)}</div>
            </Card>
          )}
          {stage >= 2 && (
            <>
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Kategorie">
                {(['ALL', ...Object.keys(GEAR_CATS)] as (GearCat | 'ALL')[]).map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-lg px-2.5 py-1.5 text-xs ${cat === c ? 'bg-accent-600 text-white' : 'bg-slate-900 text-slate-300'}`}>{c === 'ALL' ? 'Alle' : `${GEAR_CATS[c].icon} ${GEAR_CATS[c].label}`}</button>)}
              </div>
              <div className="grid gap-2 md:grid-cols-2">{list.map((p) => <Row key={p.id} p={p} detail={stage >= 3} brand />)}</div>
            </>
          )}
        </div>
      </div>
      {stage >= 3 && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="🏭 Hersteller" subtitle="Preisindex, Aktionen, Neueröffnungen.">
            <div className="space-y-1.5" data-testid="gear-firms">{g.firms.map((f) => <div key={f.id} className="flex flex-wrap items-center justify-between gap-1 text-sm"><span><b>{f.name}</b> <span className="text-xs text-slate-400">{PROFILE_LABEL[f.profile]}</span></span><span className="text-xs">Index {f.priceIdx.toFixed(2)} {f.promoPct > 0 && <Badge tone="amber">−{Math.round(f.promoPct * 100)} %</Badge>} {f.opened > 0 && s.day - f.opened < 30 && <Badge tone="sky">neu</Badge>}</span></div>)}</div>
          </Card>
          <Card title="📰 Markt-News & Innovationen">
            {g.news.length === 0 ? <p className="text-xs text-slate-400">Noch keine Meldungen – der Markt bewegt sich wöchentlich.</p> : <ul className="space-y-1 text-sm" data-testid="gear-news">{g.news.slice(0, 8).map((n, i) => <li key={i}><span className="text-xs text-slate-500">Tag {n.day + 1}</span> {n.text}</li>)}</ul>}
          </Card>
        </div>
      )}
    </div>
  );
}
