import { trN } from '../i18n';
import NumInput from './NumInput';
import { tr, nf } from '../i18n';
import { Sprite } from './Sprite';
import VehGearPanel from './VehGearPanel';
import { notify } from '../store/notify';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
const SuppliesShopView = lazy(() => import('./SuppliesShopView'));
import { useUiStore } from '../store/useUiStore';
import type { ClothColor } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/guide';
import { GEAR_LOAD } from '../engine/loadout';
import { SUPPLY, openRecalls, recallOptions, supplyOf, supplyQuote, stockOfProduct, CLOTH_COLORS, CLOTH_LABEL, GEAR_CATS, isSpecialCat, PROFILE_LABEL, basicProducts, countOf, gearDiscount, gearOf, gearOrder, gearPackPrice, gearProfile, gearStorageCap, gearUsed, nextGearTier, type GearCat, type GearProduct } from '../engine/gear';
import { purchaseThen } from './PurchaseConfirm';
import { Badge, Bar, Btn, Card, PageHeader, eur } from './ui';
import { AppSelect } from './AppSelect';
import { GearIcon, gearKindOf } from './icons/ProductIcon';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) notify(r.message, r.ok); };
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
  const nt = nextGearTier(packs); const hl = useUiStore((x) => x.buyHighlight);
  return (
    <div className={`subcard p-3 ${hl === p.cat ? 'ring-2 ring-amber-400' : ''}`} data-testid={`gear-${p.id}`} data-buy-id={p.cat}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <GearIcon kind={gearKindOf(p.cat, p.name)} color={p.cat === 'CLOTH' ? color : undefined} size={40} />
        <div className="min-w-0">
          <div className="font-medium">{p.name} {p.innovation && <Badge tone="violet">💡 Neu</Badge>} {gearOf(s).banned?.[p.id] && <Badge tone="red">🚫 gesperrt</Badge>}</div>
          {brand && firm && <div className="text-xs text-slate-400">{firm.name} · {PROFILE_LABEL[firm.profile]} · Güte {'★'.repeat(p.tier)}</div>}
          <div className="text-xs text-slate-400">{p.pack} Stück/Pack · {eur(unit)} {firm && firm.promoPct > 0 && <Badge tone="amber">Aktion −{Math.round(firm.promoPct * 100)} %</Badge>}</div>
        </div>
        <div className="text-right text-xs text-slate-400">Bestand <b className="text-slate-100">{have}</b></div>
      </div>
      {detail && <><Effects p={p} /><div className="mt-1 text-[0.6875rem] text-slate-500">{p.text} Haltbarkeit ≈ {trN(p.durability, 'Einsätze')}/Stück{p.density ? ` · Dichte ${p.density} g/m²` : ''} · Einsatz: {p.sector}</div></>}
      {p.cat === 'CLOTH' && <div className="mt-2 flex flex-wrap gap-1">{CLOTH_COLORS.map((c) => <button key={c} onClick={() => setColor(c)} className={`rounded px-2 py-1 text-xs ${color === c ? 'bg-accent-600 text-white' : 'bg-slate-800 text-slate-300'}`}>{CLOTH_LABEL[c]}{detail ? ` (${countOf(s, p.id, c)})` : ''}</button>)}</div>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <NumInput value={packs} onChange={(n) => setPacks(Math.max(1, Math.min(50, n || 1)))} className="field w-16" aria-label="Packungen" />
        <Btn size="sm" disabled={!od.ok} onClick={() => purchaseThen({ name: `${p.name}${p.cat === 'CLOTH' ? ' · ' + CLOTH_LABEL[color] : ''}`, category: tr('Inventar & Leitern'), qty: `${packs} × ${p.pack} ${tr('Stück')}`, total: od.total, discount: gearDiscount(packs) > 0 ? `${tr('Mengenrabatt')} −${Math.round(gearDiscount(packs) * 100)} %` : undefined }, () => say(buy(p.id, packs, p.cat === 'CLOTH' ? color : undefined)))} data-testid={`buy-${p.id}`}>🛒 {tr('Kaufen')} · {eur(od.total)}</Btn>
        {detail && gearDiscount(packs) > 0 && <Badge tone="green">Mengenrabatt −{Math.round(gearDiscount(packs) * 100)} %</Badge>}
        {detail && nt && <span className="text-[0.6875rem] text-slate-500">ab {trN(nt.from, 'Packs')} −{Math.round(nt.pct * 100)} %</span>}
      </div>
      {!od.ok && od.reason && <div className="mt-1 text-xs text-rose-300">{od.reason}</div>}
      {detail && od.ok && s.setup?.taxStatus === 'REGELBESTEUERUNG' && <div className="mt-1 text-[0.6875rem] text-slate-500">Netto nach Vorsteuer ≈ {eur(od.net)}</div>}
    </div>
  );
}


function Recalls() {
  const s = useGameStore(); const resolve = useGameStore((x) => x.resolveRecall); const open = openRecalls(s); const done = (s.gear?.recalls ?? []).filter((r) => r.status === 'DONE').slice(-3).reverse();
  if (!open.length && !done.length) return null;
  return (
    <Card title={`📢 Rückrufe${open.length ? ` (${open.length} offen)` : ''}`} subtitle="Einzelne Chargen können mangelhaft sein oder wegen neuer Normen zurückgerufen werden. Unbeantwortet wird die Charge nach Fristende eingezogen (Ruf −1)." tone={open.length ? 'red' : undefined} className="mt-4">
      <div className="space-y-3" data-testid="recalls">
        {open.map((r) => { const p = s.gear?.products.find((x) => x.id === r.productId); const banned = r.choice === 'BAN';
          return (
            <div key={r.id} className="subcard p-3" data-testid={`recall-${r.id}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-medium">{p?.name ?? 'Produkt'} · {r.batch}</div><div className="text-xs text-slate-400">{r.reason === 'DEFEKT' ? 'Fertigungsfehler in der Charge' : 'Sicherheitsnorm geändert'} · {stockOfProduct(s, r.productId)} Stück im Lager · Wert {eur(r.value)}</div></div><Badge tone={r.expiresDay - s.day <= 2 ? 'red' : 'amber'}>{banned ? `Prüfung bis Tag ${r.expiresDay + 1}` : `Frist: Tag ${r.expiresDay + 1}`}</Badge></div>
              {!banned && <div className="mt-2 grid gap-1.5 sm:grid-cols-2">{recallOptions(s, r).map((o) => <button key={o.id} onClick={() => say(resolve(r.id, o.id))} className="rounded-lg bg-slate-800 p-2 text-left text-xs hover:bg-slate-700" data-testid={`recall-${o.id}`}><b className="text-slate-100">{o.label}</b><div className="text-slate-400">{o.hint}</div></button>)}</div>}
              {banned && <div className="mt-2 text-xs text-amber-300">🚫 {r.result}</div>}
            </div>
          ); })}
        {done.length > 0 && <ul className="space-y-0.5 text-xs text-slate-400">{done.map((r) => <li key={r.id}>Tag {r.day + 1}: {r.result}</li>)}</ul>}
      </div>
    </Card>
  );
}

function Supplies({ detail }: { detail: boolean }) {
  const s = useGameStore(); const sub = useGameStore((x) => x.subscribeGear); const [lock, setLock] = useState(false); const upd = useGameStore((x) => x.updateSupply); const cancel = useGameStore((x) => x.cancelSupply);
  const g = gearOf(s); const [pid, setPid] = useState('f_pro:mf'); const [color, setColor] = useState<ClothColor>('ROT'); const [packs, setPacks] = useState(2); const [every, setEvery] = useState(14);
  const prod = g.products.find((p) => p.id === pid); const q = supplyQuote(s, pid, packs, every); const list = supplyOf(s);
  return (
    <Card title={`📦 Rahmenverträge (${list.length}/${SUPPLY.maxContracts})`} subtitle={`Regelmäßige Lieferung mit −${Math.round(SUPPLY.discount * 100)} % Rabatt zusätzlich zur Mengenstaffel. Jederzeit pausierbar/kündbar. Fehlt Kasse oder Platz, wird die Lieferung ausgesetzt (nach ${SUPPLY.maxFails} Versuchen pausiert).`} className="mt-4">
      <div className="space-y-2" data-testid="supplies">
        {list.length === 0 && <p className="text-xs text-slate-400">Noch kein Rahmenvertrag – Nachschub kommt dann automatisch.</p>}
        {list.map((c) => { const p = g.products.find((x) => x.id === c.productId);
          return (
            <div key={c.id} className="subcard p-3 text-sm" data-testid={`supply-${c.id}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-medium">{p?.name ?? 'Produkt'}{c.color ? ` ${CLOTH_LABEL[c.color]}` : ''} <span className="text-xs text-slate-400">· {trN(c.packs, 'Packs')} alle {trN(c.every, 'Tage')}</span></div>{c.lockUnit && c.lockUntil !== undefined && c.lockUntil >= s.day && <Badge tone="sky">🔒 Preis gebunden bis Tag {c.lockUntil + 1}</Badge>}{(c.delays ?? 0) > 0 && <Badge tone="slate">🚚 {c.delays}× Verzug</Badge>}{c.paused ? <Badge tone="amber">⏸ pausiert</Badge> : <Badge tone="green">Nächste Lieferung Tag {c.nextDay + 1}</Badge>}</div>
              {detail && <div className="mt-1 text-xs text-slate-400">{c.delivered} Lieferungen · {eur(c.spent)} gesamt{c.note ? ` · ⚠ ${c.note}` : ''}</div>}
              {!detail && c.note && <div className="mt-1 text-xs text-amber-300">⚠ {c.note}</div>}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Btn size="sm" tone="ghost" onClick={() => say(upd(c.id, { paused: !c.paused }))}>{c.paused ? '▶ Fortsetzen' : '⏸ Pausieren'}</Btn>
                <Btn size="sm" tone="ghost" onClick={() => say(upd(c.id, { packs: Math.max(1, c.packs - 1) }))}>− Menge</Btn>
                <Btn size="sm" tone="ghost" onClick={() => say(upd(c.id, { packs: Math.min(SUPPLY.maxPacks, c.packs + 1) }))}>+ Menge</Btn>
                <Btn size="sm" tone="danger" onClick={() => say(cancel(c.id))}>Kündigen</Btn>
              </div>
            </div>
          ); })}
        <div className="subcard p-3">
          <div className="mb-2 text-xs font-medium text-slate-300">Neuer Rahmenvertrag</div>
          <div className="flex flex-wrap items-center gap-2">
            <AppSelect className="field !w-auto max-w-[14rem]" aria-label="Produkt" value={pid} onChange={(e) => setPid(e.target.value)} data-testid="supply-product">{g.products.filter((p) => !p.innovation || true).map((p) => <option key={p.id} value={p.id}>{p.name}{detail ? ` – ${g.firms.find((f) => f.id === p.firm)?.name ?? ''}` : ''}</option>)}</AppSelect>
            {prod?.cat === 'CLOTH' && <AppSelect className="field !w-auto" aria-label="Farbe" value={color} onChange={(e) => setColor(e.target.value as ClothColor)}>{CLOTH_COLORS.map((c) => <option key={c} value={c}>{CLOTH_LABEL[c]}</option>)}</AppSelect>}
            <label className="text-xs text-slate-400">Packs <NumInput value={packs} onChange={(n) => setPacks(Math.max(1, n || 1))} className="field ml-1 w-16" aria-label="Packs je Lieferung" /></label>
            <label className="text-xs text-slate-400">alle <NumInput value={every} onChange={(n) => setEvery(n || SUPPLY.minEvery)} className="field ml-1 w-16" aria-label="Intervall in Tagen" /> Tage</label>
            <label className="flex items-center gap-1 text-xs text-slate-400"><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} data-testid="supply-lock" /> 🔒 Preisbindung (12 Wochen)</label>
            <Btn size="sm" disabled={!q.ok} onClick={() => say(sub(pid, packs, every, prod?.cat === 'CLOTH' ? color : undefined, lock))} data-testid="supply-add">Abschließen</Btn>
          </div>
          <div className="mt-1 text-xs text-slate-400" data-testid="supply-quote">{q.ok ? `${eur(q.perDelivery)} je Lieferung · ≈ ${eur(q.perMonth)}/Monat · spart ${eur(q.saved)} je Lieferung (−${Math.round(q.pct * 100)} %)` : q.reason}</div>
        </div>
      </div>
    </Card>
  );
}

/** Inventar-Markt: Basis-Ansicht (Stufe 1) → Marken/Kennwerte (Stufe 2) → Markt, Firmen, Innovationen (Stufe 3). */
export default function InventarView({ part }: { part: 'stock' | 'buy' }) {
  const s = useGameStore(); const guidance = useSettingsStore((x) => x.guidance); const stage = stageOf(s.day, guidance);
  const [cat, setCat] = useState<GearCat | 'ALL' | 'SPEZ'>('ALL'); const hl = useUiStore((x) => x.buyHighlight);
  useEffect(() => { if (!hl || part !== 'buy') return; if (isSpecialCat(hl)) setCat('SPEZ'); const t1 = window.setTimeout(() => document.querySelector(`[data-buy-id="${hl}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120); const t2 = window.setTimeout(() => useUiStore.getState().clearHighlight(), 7000); return () => { window.clearTimeout(t1); window.clearTimeout(t2); }; }, [hl, part]);
  const g = gearOf(s); const prof = gearProfile(s); const used = gearUsed(s); const cap = gearStorageCap(s);
  const list = useMemo(() => (stage === 1 ? basicProducts(s) : g.products.filter((p) => cat === 'ALL' || (cat === 'SPEZ' ? isSpecialCat(p.cat) : p.cat === cat))).slice().sort((a, b) => a.cat.localeCompare(b.cat) || a.price - b.price), [stage, g.products, cat, s.day]); // eslint-disable-line react-hooks/exhaustive-deps
  const buy = useGameStore((x) => x.buyGear); const [old, setOldRaw] = useState(false); const setOld = useCallback((v: boolean) => setOldRaw(v), []);
  return (
    <div>
      <PageHeader title={part === 'buy' ? '🛒 Einkauf: Besen, Wischgestell, Inventar & Leitern' : '🗄 Lager: Besen, Wischgestell, Inventar & Leitern'} hint="Tücher, Mopps, Eimer, Wagen, Besen, Abzieher und PSA. Gutes Material macht schneller, schont die Kräfte und senkt das Kreuzkontaminations-Risiko.">Ohne eigenes Inventar arbeitet das Team mit einfacher Basis-Ausstattung. Gekaufte Ausrüstung nutzt sich pro Einsatz ab und wirkt automatisch.</PageHeader>
      {part === 'buy' && <Suspense fallback={null}><SuppliesShopView onOld={setOld} /></Suspense>}
      {part === 'stock' && <div className="grid gap-4 lg:grid-cols-2">
        <Card title="🗄 Lager & Wirkung">
          <Bar value={Math.min(100, (used / cap) * 100)} tone={used / cap > 0.9 ? 'rose' : 'emerald'} label={`Lagerplatz ${used} / ${cap}`} />
          <div className="mt-3 flex flex-wrap gap-1.5" data-testid="gear-effects">
            {prof.active.length === 0 ? <span className="text-xs text-slate-400">Noch nichts im Lager – Basis-Ausstattung.</span> : <>
              {pct(prof.hoursMult) && <Badge tone="green">⏱ Zeit {pct(prof.hoursMult)}</Badge>}
              {pct(prof.fatigueMult) && <Badge tone="green">😮‍💨 Ermüdung {pct(prof.fatigueMult)}</Badge>}
              {pct(prof.crossMult) && <Badge tone="green">🔀 Kreuzrisiko {pct(prof.crossMult)}</Badge>}
              {prof.qBonus > 0 && <Badge tone="green">⭐ Qualität +{prof.qBonus}</Badge>}
            </>}
          </div>
          {stage >= 2 && prof.active.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-slate-400">{prof.active.map((a) => <li key={a.id}>{GEAR_CATS[a.cat].icon} {a.name}{GEAR_LOAD[a.cat] ? ` · 🎒 ${GEAR_LOAD[a.cat].slots} Slot${GEAR_LOAD[a.cat].slots > 1 ? 's' : ''}, ${GEAR_LOAD[a.cat].kg} kg` : ''}</li>)}</ul>}
          {stage >= 2 && prof.active.some((a) => GEAR_LOAD[a.cat]) && <p className="mt-2 text-[0.6875rem] text-slate-500">Mopp, Eimer, Besen, Abzieher und Wagen müssen im Rucksack bzw. Fahrzeug liegen (Planung → Rucksack). Was fehlt, wirkt auf der Schicht nicht.</p>}
          {stage === 1 && <p className="mt-3 text-xs text-slate-400">Tipp: Ein Tücher-Set in allen 4 Farben ist der einfachste Anfang.</p>}
        </Card>
        <VehGearPanel />
      </div>}
      {part === 'buy' && old && <div className="grid gap-4">
        <div className="space-y-3">
          {stage === 1 && (
            <Card title="Basis-Inventar" subtitle="Einfache Standard-Qualität – Marken und Kennwerte schaltet das Spiel später frei.">
              <div className="mb-2"><Btn size="sm" onClick={() => { const p = basicProducts(s).find((x) => x.cat === 'CLOTH'); if (p) purchaseThen({ name: tr('Tücher-Set (alle 4 Farben)'), category: tr('Inventar & Leitern'), qty: `4 × ${p.pack} ${tr('Stück')}`, total: gearOrder(s, p.id, 1).total * 4 }, () => CLOTH_COLORS.forEach((c) => say(buy(p.id, 1, c)))); }} data-testid="buy-cloth-set">🧽 Tücher-Set (alle 4 Farben) kaufen</Btn></div>
              <div className="space-y-2">{list.filter((p) => p.cat !== 'CLOTH').map((p) => <Row key={p.id} p={p} detail={false} brand={false} />)}</div>
            </Card>
          )}
          {stage === 1 && (
            <Card title="⭐ Spezial-Ausstattung" subtitle="Für besondere Auftragsarten (Messie, Serverraum, Dachrinne …) – im Planer steht, was die Art als Pflicht verlangt.">
              <div className="space-y-2" data-testid="special-gear">{g.products.filter((p) => isSpecialCat(p.cat)).map((p) => <Row key={p.id} p={p} detail={false} brand={false} />)}</div>
            </Card>
          )}
          {stage >= 2 && (
            <>
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Kategorie">
                {(['ALL', 'SPEZ', ...Object.keys(GEAR_CATS)] as (GearCat | 'ALL' | 'SPEZ')[]).map((c) => <button key={c} data-testid={`gear-cat-${c}`} onClick={() => setCat(c)} className={`rounded-lg px-2.5 py-1.5 text-xs ${cat === c ? 'bg-accent-600 text-white' : 'bg-slate-900 text-slate-300'}`}>{c === 'ALL' ? 'Alle' : c === 'SPEZ' ? '⭐ Spezial' : `${GEAR_CATS[c].icon} ${tr(GEAR_CATS[c].label)}`}</button>)}
              </div>
              <div className="grid gap-2 md:grid-cols-2">{list.map((p) => <Row key={p.id} p={p} detail={stage >= 3} brand />)}</div>
            </>
          )}
        </div>
      </div>}
      {part === 'buy' && old && stage >= 2 && <Recalls />}
      {part === 'buy' && old && stage >= 2 && <Supplies detail={stage >= 3} />}
      {part === 'buy' && old && stage >= 3 && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="🏭 Hersteller" subtitle="Preisindex, Aktionen, Neueröffnungen.">
            <div className="space-y-1.5" data-testid="gear-firms">{g.firms.map((f) => <div key={f.id} className="flex flex-wrap items-center justify-between gap-1 text-sm"><span><b>{f.name}</b> <span className="text-xs text-slate-400">{PROFILE_LABEL[f.profile]}</span></span><span className="text-xs">Index {nf(f.priceIdx, 2)} {f.promoPct > 0 && <Badge tone="amber">−{Math.round(f.promoPct * 100)} %</Badge>} {f.opened > 0 && s.day - f.opened < 30 && <Badge tone="sky">neu</Badge>}</span></div>)}</div>
          </Card>
          <Card title="📰 Markt-News & Innovationen">
            {g.news.length === 0 ? <p className="text-xs text-slate-400">Noch keine Meldungen – der Markt bewegt sich wöchentlich.</p> : <ul className="space-y-1 text-sm" data-testid="gear-news">{g.news.slice(0, 8).map((n, i) => <li key={i}><span className="text-xs text-slate-500">Tag {n.day + 1}</span> {n.text}</li>)}</ul>}
          </Card>
        </div>
      )}
    </div>
  );
}
