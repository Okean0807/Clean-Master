import { MaintRow, AssetCard } from './MaintPanel';
import { tr } from '../i18n';
import { Sprite, PH_GROUP_SPRITE, machineSprite } from './Sprite';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
const ChemShopView = lazy(() => import('./ChemShopView'));
import { FilterChips } from './Dynamics';
import { SPECIAL_CHEM_IDS, SPECIAL_MACHINE_IDS } from '../data/services2';
import { useUiStore } from '../store/useUiStore';
import { notify } from '../store/notify';
import type { PhGroup } from '../types/game';
import { CHEMICAL_CATALOG } from '../data/catalog';
import SupplierBadge, { ClosedSuppliers } from './SupplierBadge';
import { chemClosed, machineClosed, chemListPrice10L, machineListPrice, allMachines, chemGenOf, chemOrder, machineOrder, BULK_TIERS, MACHINE_TIERS, isShort, machinePrice, suppliersOf, machineSlots, brandLabel } from '../engine/suppliers';
import { BUNDLES, bundleOrder } from '../engine/bundles';
import { useGameStore } from '../store/useGameStore';
import StockRulesCard from './StockRulesCard';
import { KitsCard } from './FuhrparkView';
import { ChemPassportView, MachinePassportView } from './Passport';
import { purchaseThen } from './PurchaseConfirm';
import { Badge, Bar, Btn, Card, Empty, PageHeader, eur, type Tone } from './ui';
import { AppSelect } from './AppSelect';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) notify(r.message, r.ok); };
const PH: PhGroup[] = ['SAUER', 'NEUTRAL', 'ALKALISCH'];
const PH_TONE: Record<PhGroup, Tone> = { SAUER: 'red', NEUTRAL: 'green', ALKALISCH: 'sky' };

const TITLES: Record<LagerPart, [string, string, string]> = {
  'chem-stock': ['🧴 Lager: Reinigungsmittel', 'Bestand und Verbrauch deiner Chemie. Ist sie leer, leidet die Qualität.', 'Leeres Chemie-Lager kostet Qualität (−30 %) und Tempo. Nachbestellen im Einkauf.'],
  'chem-buy': ['🛒 Einkauf: Reinigungsmittel', 'Chemie nach pH-Bereich und Menge kaufen; Mengenrabatt und Herstellermarkt.', 'Zuerst den pH-Bereich wählen – er muss zur Oberfläche passen.'],
  'tech-stock': ['⚙️ Lager: Elektrogeräte & Kits', 'Deine Geräte mit Zustand, Wartung und Passport; Kits werden im Lager den Fahrzeugen zugeordnet.', 'Geräte beschleunigen passende Leistungen, verschleißen aber und können ausfallen.'],
  'tech-buy': ['🛒 Einkauf: Elektrogeräte & Kits', 'Gerätehandel mit Mengenrabatt und Geräte-Pakete für Crews.', 'Scheuersauger/Hochdruck erhöhen auf empfindlichen Böden das Schadensrisiko.'],
};
export type LagerPart = 'chem-stock' | 'chem-buy' | 'tech-stock' | 'tech-buy';
export default function LagerView({ part }: { part: LagerPart }) {
  const show = (x: LagerPart) => x === part; const [chemOld, setChemOldRaw] = useState(false); const setChemOld = useCallback((v: boolean) => setChemOldRaw(v), []);
  const s = useGameStore();
  const [ph, setPh] = useState<PhGroup>('NEUTRAL'); const hl = useUiStore((x) => x.buyHighlight); const [cf, setCf] = useState<'ALL' | 'SPEZ' | 'STD'>('ALL'); const [mf, setMf] = useState<'ALL' | 'SPEZ' | 'STD'>('ALL');
  useEffect(() => { if (hl && SPECIAL_CHEM_IDS.includes(hl)) setCf('SPEZ'); if (hl && SPECIAL_MACHINE_IDS.includes(hl)) setMf('SPEZ'); }, [hl]);
  const pass = (f: 'ALL' | 'SPEZ' | 'STD', id: string, list: readonly string[]) => f === 'ALL' || (f === 'SPEZ') === list.includes(id);
  useEffect(() => { if (!hl || (part !== 'chem-buy' && part !== 'tech-buy')) return; const t1 = window.setTimeout(() => document.querySelector(`[data-buy-id="${hl}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150); const t2 = window.setTimeout(() => useUiStore.getState().clearHighlight(), 7000); return () => { window.clearTimeout(t1); window.clearTimeout(t2); }; }, [hl, part]);
  const [packs, setPacks] = useState(1);
  const [qty, setQty] = useState(1);
  const cap = chemOrder(s, 'KIEFER', 1);
  const hasTransporter = s.fleet.some((v) => v.canCarryHeavyMachines);
  return (
    <div>
      <PageHeader title={TITLES[part][0]} hint={TITLES[part][1]}>{TITLES[part][2]}</PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {show('chem-stock') && (
        <Card title="🧴 Chemie-Lager" subtitle="Verbrauch je Einsatz = m² × Verschmutzung ÷ Verdünnung.">
          {s.chemicals.length === 0 && <Empty icon="🪣">Lager leer – kaufe unten Chemie ein.</Empty>}
          <div className="space-y-2">
            {s.chemicals.map((c) => {
              const b = CHEMICAL_CATALOG.find((x) => x.id === c.brandId)!;
              return (
                <div key={c.brandId + c.phGroup} className="subcard p-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-1"><span className="flex items-center gap-1.5 font-medium"><Sprite name={PH_GROUP_SPRITE[c.phGroup] ?? 'chem_neutral'} size={34} />{b.name}</span><span className="flex gap-1"><Badge tone={PH_TONE[c.phGroup]}>pH {c.phGroup}</Badge>{c.litersRemaining < 3 && <Badge tone="red">fast leer</Badge>}</span></div>
                  <Bar value={Math.min(100, (c.litersRemaining / 40) * 100)} tone={c.litersRemaining < 3 ? 'red' : c.litersRemaining < 10 ? 'amber' : 'green'} label="Vorrat" tip="Restmenge dieses Reinigers in Litern. Ist er leer, arbeiten Einsätze mit Zeit- und Qualitätsverlust – rechtzeitig nachkaufen." right={`${c.litersRemaining.toFixed(1)} L`} />
                  <ChemPassportView brand={b} focus={c.phGroup} />
                </div>
              );
            })}
          </div>
        </Card>)}
        {show('chem-stock') && <StockRulesCard />}

        {show('chem-buy') && <div className="lg:col-span-2"><Suspense fallback={null}><ChemShopView onOld={setChemOld} /></Suspense></div>}
        {show('chem-buy') && chemOld && (
        <Card title="🛒 Chemie einkaufen" subtitle="Wähle zuerst den pH-Bereich – er muss zur Oberfläche passen." right={<AppSelect aria-label="pH-Bereich" className="field !w-auto" value={ph} onChange={(e) => setPh(e.target.value as PhGroup)}>{PH.map((p) => <option key={p}>{p}</option>)}</AppSelect>} className="min-w-0">
          <div className="mb-2 min-w-0 space-y-1.5 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="bulk-info">
            <div className="flex flex-wrap items-center gap-2"><label className="text-slate-300">Menge: <AppSelect aria-label="Packungen (10 L)" className="field !w-auto" value={packs} onChange={(e) => setPacks(+e.target.value)}>{[1, 3, 6, 10, 20].map((n) => <option key={n} value={n}>{n} × 10 L{n > 1 ? ` (−${Math.round((BULK_TIERS.filter((t) => n >= t.packs).pop()?.pct ?? 0) * 100)} %)` : ''}</option>)}</AppSelect></label>
              <span className="min-w-0 basis-full text-slate-400">Mengenrabatt: {BULK_TIERS.map((t) => `ab ${t.packs} Pack. −${Math.round(t.pct * 100)} %`).join(' · ')}</span></div>
            <Bar value={Math.min(100, (cap.stock / cap.cap) * 100)} tone={cap.room < 20 ? 'amber' : 'sky'} tip="Lagerplatz für Chemie in Litern. Größere Räume und Regale fassen mehr; ist das Lager voll, kannst du nichts nachbestellen." label={`Lager ${cap.stock.toFixed(0)} / ${cap.cap} L`} right={`${cap.room.toFixed(0)} L frei`} height="h-1.5" />
          </div>
          <ClosedSuppliers cat="CHEMICAL" /><div className="mb-2"><FilterChips testid="chem-filter" value={cf} onChange={setCf} options={[['ALL', 'Alle'], ['SPEZ', '⭐ Spezial'], ['STD', 'Standard']] as const} /></div>
          <ul className="space-y-1.5">
            {CHEMICAL_CATALOG.filter((c) => !chemClosed(s, c.id) && pass(cf, c.id, SPECIAL_CHEM_IDS)).map((c) => { const od = chemOrder(s, c.id, packs); return (
              <li key={c.id} className={`subcard p-2 text-sm ${hl === c.id ? 'ring-2 ring-amber-400' : ''}`} data-buy-id={c.id} data-testid={`chem-${c.id}`}>
                <div className="flex items-center gap-2">
                <Sprite name={PH_GROUP_SPRITE[ph] ?? 'chem_neutral'} size={38} /><div className="min-w-0 flex-1"><div className="truncate font-medium">{tr(c.name)}{chemGenOf(s, c.id) > 0 && <Badge tone="sky" title="Neue Rezeptur: −8 % Verbrauch je Generation">Gen {chemGenOf(s, c.id) + 1}</Badge>}{isShort(s, c.id) && <Badge tone="red">knapp</Badge>}</div><div className="flex flex-wrap gap-1 text-[0.6875rem] text-slate-400"><span>1:{c.dilutionRatio}</span><span>pH {c.phTypical[ph]}</span>{c.ecoCertified && <Badge tone="green">🌿 Eco</Badge>}{c.disinfectionRki && <Badge tone="amber">✚ RKI</Badge>}{c.damageRiskModifier > 1.2 && <Badge tone="red">⚠ schadensanfällig</Badge>}</div></div>
                <Btn size="sm" tone="ghost" disabled={!od.fitsStorage || od.short} title={!od.fitsStorage ? `Nur ${od.room.toFixed(0)} L Platz frei` : od.short ? 'Nicht lieferbar' : undefined} onClick={() => purchaseThen({ name: tr(c.name), category: tr('Reinigungsmittel'), qty: `${packs} × 10 L (${od.liters} L)`, total: od.total, discount: od.pct > 0 ? `${tr('Mengenrabatt')} −${Math.round(od.pct * 100)} %` : undefined }, () => say(s.buyChemicals(c.id, ph, packs)))}>🛒 {tr('Kaufen')} · +{od.liters} L · {eur(od.total)}{od.short ? ' ⚠' : ''}</Btn>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.6875rem]" data-testid="bulk-line">
                  <span className="text-slate-400">Einzel {eur(od.unitBase)}/10 L{od.pct > 0 && <> → <b className="text-emerald-300">{od.unit.toFixed(2)} €/10 L</b> (−{Math.round(od.pct * 100)} %)</>}</span>
                  <SupplierBadge cat="CHEMICAL" k={c.id} listPrice={chemListPrice10L(s, c.id)} unit="€/10 L" />
                  {od.saved > 0 && <span className="text-emerald-300">Ersparnis {od.saved.toFixed(2)} €</span>}
                  {od.next && <span className="text-slate-500">ab {od.next.packs} Pack.: −{Math.round(od.next.pct * 100)} %</span>}
                  {s.setup?.taxStatus === 'REGELBESTEUERUNG' && <span className="text-slate-500">nach Vorsteuer ≈ {eur(od.netAfterVat)}</span>}
                  {!od.fitsStorage && <span className="text-amber-300">Lager voll – nur {od.room.toFixed(0)} L frei</span>}
                  {od.fitsStorage && !od.affordable && <span className="text-rose-300">zu wenig Kasse</span>}
                </div>
                <ChemPassportView brand={c} focus={ph} />
              </li>
            ); })}
          </ul>
        </Card>)}

        {show('tech-stock') && <AssetCard />}
        {show('tech-stock') && (
        <Card title={`⚙️ Eigene Geräte (${s.machines.length})`}>
          {s.machines.length === 0 && <Empty icon="🧽">Noch keine Geräte – Aufträge laufen von Hand.</Empty>}
          <div className="space-y-2">
            {s.machines.map((m) => (
              <div key={m.id} className="subcard p-2.5 text-sm">
                <div className="flex items-center justify-between gap-2"><b className="flex items-center gap-1.5"><Sprite name={machineSprite(m.name)} size={34} />{m.name}</b>{m.brokenDown ? <Badge tone="red">defekt</Badge> : <Badge tone={m.condition < 30 ? 'red' : m.condition < 60 ? 'amber' : 'green'}>{m.condition}%</Badge>}</div>
                <div className="my-1.5"><Bar tip="Zustand des Geräts. Er sinkt bei jedem Einsatz; unter 30 % drohen Ausfälle und Schäden – dann warten oder ersetzen." label="Zustand" right={`${Math.round(m.condition)} %`} value={m.condition} tone={m.condition < 30 ? 'red' : m.condition < 60 ? 'amber' : 'green'} /></div>
                <MaintRow kind="M" item={m} />
                <div className="mt-1.5 flex gap-2"><Btn size="sm" tone="ghost" onClick={() => say(s.sellMachine(m.id))}>Verkaufen</Btn></div>
                <MachinePassportView machine={m} />
              </div>
            ))}
          </div>
        </Card>)}
        {show('tech-stock') && <div className="lg:col-span-2"><KitsCard /></div>}

        {show('chem-buy') && chemOld && (
        <Card title="🏭 Herstellermarkt" subtitle="Preise schwanken wöchentlich; neue Rezepturen und Geräte erscheinen mit der Zeit." className="lg:col-span-2">
          {(() => { const sp = suppliersOf(s); return (<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5">{sp.firms.map((f) => (<div key={f.id} className="subcard flex items-center justify-between gap-2 p-2 text-sm"><span className="min-w-0 flex-1"><span className="flex min-w-0 items-center gap-2"><Sprite name={f.kind === 'CHEM' ? 'chem_neutral' : 'mach_scheuersaug'} size={34} fallback={f.kind === 'CHEM' ? '🧴' : '⚙️'} /><span className="min-w-0"><b className="block truncate">{f.name}</b><span className="block truncate text-xs text-slate-400">{f.brands.map(brandLabel).join(' · ')}</span></span></span></span><span className="flex shrink-0 gap-1"><Badge tone="sky" title="Innovationskraft">💡 {Math.round(f.innovation)}</Badge><Badge tone={f.health < 35 ? 'red' : 'green'}>❤ {Math.round(f.health)}</Badge></span></div>))}</div>
            <div>{sp.exclusive && <div className="mb-2 rounded-lg bg-violet-950/50 p-2 text-sm text-violet-200">🤝 Exklusivvertrag mit {sp.firms.find((f) => f.id === sp.exclusive!.firmId)?.name} bis Tag {sp.exclusive.until} (−{Math.round(sp.exclusive.discount * 100)} % eigene Marken)</div>}
              <ul className="space-y-1 text-xs text-slate-300">{sp.news.slice(0, 6).map((n, i) => <li key={i}>{n.icon} <span className="text-slate-500">Tag {n.day + 1}</span> {n.text}</li>)}{!sp.news.length && <li className="text-slate-500">Noch keine Neuigkeiten.</li>}</ul></div>
          </div>); })()}
        </Card>)}

        {show('tech-buy') && (
        <Card title="🎁 Geräte-Pakete für Crews" subtitle="Geräte + Chemie zum Paketpreis – günstiger als einzeln (nicht mit den Mengenrabatten kombinierbar)." className="lg:col-span-2" right={<Badge tone="slate">Stellplätze {s.machines.length}/{machineSlots(s)}</Badge>}>
          <div className="grid gap-2 md:grid-cols-2" data-testid="bundles">
            {BUNDLES.map((b) => { const o = bundleOrder(s, b); return (
              <div key={b.id} className="subcard p-2.5 text-sm" data-testid="bundle">
                <div className="flex flex-wrap items-center justify-between gap-2"><b>{b.icon} {b.label}</b><Badge tone="green">−{Math.round(b.discount * 100)} %</Badge></div>
                <div className="mt-0.5 text-xs text-slate-400">{b.crew} · {b.text}</div>
                <div className="mt-1 text-xs text-slate-300">{b.machines.length} Geräte · {o.liters} L Chemie · Einzeln {eur(o.listPrice)} → <b className="text-emerald-300">{eur(o.total)}</b> · Ersparnis <b className="text-emerald-300">{eur(o.saved)}</b>{s.setup?.taxStatus === 'REGELBESTEUERUNG' ? ` · nach Vorsteuer ≈ ${eur(o.netAfterVat)}` : ''}</div>
                {o.needsTransporter && !o.hasTransporter && <div className="mt-1 text-xs text-amber-300">🚚 Enthält Geräte, die einen Transporter mit Rampe brauchen.</div>}
                {o.reason && <div className="mt-1 text-xs text-rose-300">{o.reason}</div>}
                <div className="mt-1.5"><Btn size="sm" disabled={!o.ok} onClick={() => purchaseThen({ name: `${b.icon} ${b.label}`, category: tr('Geräte-Paket'), qty: `${b.machines.length} ${tr('Geräte')} + ${o.liters} L`, total: o.total, discount: `${tr('Ersparnis')} ${eur(o.saved)}` }, () => say(s.buyBundle(b.id)))}>Paket kaufen ({eur(o.total)})</Btn></div>
              </div>); })}
          </div>
        </Card>)}

        {show('tech-buy') && (
        <Card title="🏪 Gerätehandel" right={!hasTransporter && <Badge tone="amber">🚚 Kein Transporter mit Rampe</Badge>}>
          <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="machine-bulk-info">
            <label className="text-slate-300">Stückzahl: <AppSelect aria-label="Stückzahl Geräte" className="field !w-auto" value={qty} onChange={(e) => setQty(+e.target.value)}>{[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n}×{n > 1 ? ` (−${Math.round((MACHINE_TIERS.filter((t) => n >= t.qty).pop()?.pct ?? 0) * 100)} %)` : ''}</option>)}</AppSelect></label>
            <span className="text-slate-400">Mengenrabatt: {MACHINE_TIERS.map((t) => `ab ${t.qty} Stück −${Math.round(t.pct * 100)} %`).join(' · ')}</span>
            <span className="text-slate-300">Stellplätze {machineOrder(s, allMachines(s)[0].id, 1).used}/{machineOrder(s, allMachines(s)[0].id, 1).slots}</span>
          </div>
          <ClosedSuppliers cat="MACHINE" /><div className="mb-2"><FilterChips testid="mach-filter" value={mf} onChange={setMf} options={[['ALL', 'Alle'], ['SPEZ', '⭐ Spezial'], ['STD', 'Standard']] as const} /></div>
          <ul className="space-y-1.5">
            {allMachines(s).filter((m) => !machineClosed(s, m.id) && pass(mf, m.id, SPECIAL_MACHINE_IDS)).map((m) => { const mo = machineOrder(s, m.id, qty); return (
              <li key={m.id} className={`subcard p-2 text-sm ${hl === m.id ? 'ring-2 ring-amber-400' : ''}`} data-buy-id={m.id} data-testid={`mach-${m.id}`}>
                <div className="flex items-center gap-2">
                <Sprite name={machineSprite(m.name)} size={40} /><div className="min-w-0 flex-1"><div className="truncate font-medium">{tr(m.name)}{m.requiresTransporter && ' 🚚'}</div><div className="flex flex-wrap gap-1 text-[0.6875rem] text-slate-400"><Badge tone="green">Tempo ×{m.speedFactor}</Badge><Badge tone={m.noiseDb > 78 ? 'amber' : 'slate'}>{m.noiseDb ? `${m.noiseDb} dB` : 'leise'}</Badge><Badge>{eur(m.maintenanceCostMonthly)}/Monat</Badge></div></div>
                <Btn size="sm" tone="ghost" disabled={!mo.fitsSlots || mo.short || !mo.affordable} title={!mo.fitsSlots ? `Nur ${mo.freeSlots} Stellplätze frei` : undefined} data-testid={`buy-mach-${m.id}`} onClick={() => purchaseThen({ name: tr(m.name), category: tr('Elektrogeräte'), qty: `${qty} ${tr(qty > 1 ? 'Stück' : 'Stück')}`, total: mo.total, discount: mo.pct > 0 ? `${tr('Mengenrabatt')} −${Math.round(mo.pct * 100)} % (${tr('ab 2 Stück')})` : undefined }, () => say(s.buyMachine(m.id, qty)))}>🛒 {!mo.fitsSlots ? tr('Lager voll') : mo.short || !mo.affordable ? tr('Zu wenig Geld') : <>{tr('Kaufen')} · {qty > 1 ? `${qty}× ` : ''}{eur(mo.total)}</>}</Btn>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.6875rem]" data-testid="machine-bulk-line">
                  <span className="text-slate-400">Einzel {eur(mo.unitBase)}{mo.pct > 0 && <> → <b className="text-emerald-300">{eur(mo.unit)}/Stück</b> (−{Math.round(mo.pct * 100)} %)</>}</span>
                  <SupplierBadge cat="MACHINE" k={m.brand as string} listPrice={machineListPrice(s, m.id)} />
                  {mo.saved > 0 && <span className="text-emerald-300">Ersparnis {eur(mo.saved)}</span>}
                  {mo.next && <span className="text-slate-500">ab {mo.next.qty} Stück: −{Math.round(mo.next.pct * 100)} %</span>}
                  {s.setup?.taxStatus === 'REGELBESTEUERUNG' && <span className="text-slate-500">nach Vorsteuer ≈ {eur(mo.netAfterVat)}</span>}
                  {!mo.fitsSlots && <span className="text-amber-300">Lager voll – nur {mo.freeSlots} Platz/Plätze frei</span>}
                  {mo.fitsSlots && !mo.affordable && <span className="text-rose-300">zu wenig Kasse</span>}
                  {mo.needsTransporter && !mo.hasTransporter && <span className="text-amber-300">🚚 braucht Transporter mit Rampe</span>}
                </div>
                <MachinePassportView machine={m} />
              </li>
            ); })}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Scheuersauger/Hochdruck auf Parkett & Marmor erhöhen das Schadensrisiko. Laute Geräte (&gt; 78 dB) außerhalb der Tagschicht können Ärger mit dem Ordnungsamt bringen.</p>
        </Card>)}
      </div>
    </div>
  );
}
