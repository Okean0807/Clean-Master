import { trN } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import { crewOfVehicle } from '../engine/fleetOps';
import { KIT, KIT_BONUS_TEXT, vehicleKits } from '../engine/kits';
import { MAINTAIN, conditionPct, vehItemWear, wornItems, VEH_CLOTH_COLORS, VEH_GEAR_REFS, canSetVehGear, hasVehGear, itemLabel, itemUse, kitUse, stockOf, vehGearOf, vehLoadInfo, vehStatus, type VehKind } from '../engine/vehGear';
import { Badge, Bar, Btn, Card, Empty } from './ui';
import { useState } from 'react';
import { tr } from '../i18n';
import QtyStepper from './QtyStepper';
import { gearOf, gearOrder } from '../engine/gear';
import { purchaseThen } from './PurchaseConfirm';
import { notify } from '../store/notify';
import { eur } from './ui';
import type { ClothColor } from '../types/game';
import { GearIcon, gearKindOf } from './icons/ProductIcon';

/** v1.65: Schnell-Nachkauf im Lager (günstigstes Produkt der Kategorie, Schritt 1, Kasse-/Platzprüfung über `gearOrder`). */
function GearRestock({ kind, ref_ }: { kind: VehKind; ref_: string }) {
  const s = useGameStore(); const g = s as unknown as GameData; const [n, setN] = useState(1);
  const cat = kind === 'CLOTH' ? 'CLOTH' : kind === 'PSA' ? 'PSA' : ref_; const p = [...gearOf(g).products].filter((x) => x.cat === cat && !gearOf(g).banned?.[x.id]).sort((a, b) => a.price - b.price)[0]; if (!p) return null;
  const o = gearOrder(g, p.id, n); const col = kind === 'CLOTH' ? (ref_ as ClothColor) : undefined;
  return (<div className="mt-1 grid grid-cols-[auto_1fr] items-center gap-2" data-testid={`restock-${ref_}`}><QtyStepper label="Menge" value={n} onChange={setN} testid={`restock-qty-${ref_}`} />
    <Btn size="sm" tone="ghost" className="w-full whitespace-nowrap" disabled={!o.ok} title={o.ok ? undefined : o.reason} data-testid={`restock-buy-${ref_}`}
      onClick={() => purchaseThen({ name: p.name, category: 'Nachkaufen', qty: `${n}× ${p.pack}`, total: o.total }, () => { const r = s.buyGear(p.id, n, col); notify(r.message, r.ok); })}>{tr('Nachkaufen')} · {n}×&nbsp;{p.pack}&nbsp;{tr('Stk')} · {eur(o.total)}</Btn></div>);
}

/** v1.21: Belegung des Laderaums eines Fahrzeugs (Inventar + Kits) – Slots, Inhalt, Boni. Auch im Rucksack-Tab. */
export function VehSlotsInfo({ vehicleId }: { vehicleId: string }) {
  const s = useGameStore() as unknown as GameData; const info = vehLoadInfo(s, vehicleId); if (!info) return null;
  const kits = vehicleKits(s, vehicleId); const gear = vehGearOf(s, vehicleId);
  if (!kits.length && !gear.length) return <div className="mt-1 text-xs text-slate-500" data-testid={`veh-slots-${vehicleId}`}>Laderaum: nichts fest zugeordnet (Auto-Packen füllt aus dem Lager).</div>;
  return (
    <div className="mt-1 rounded-lg border border-slate-800 p-2 text-xs" data-testid={`veh-slots-${vehicleId}`}>
      <div className="flex flex-wrap items-center justify-between gap-1"><b>🧳 Fest belegt: {info.slots}/{trN(info.capSlots, 'Slots')} · {Math.round(info.kg)}/{info.capKg} kg</b><Badge tone={info.freeSlots < 4 ? 'amber' : 'slate'}>{info.freeSlots} {info.freeSlots === 1 ? 'Slot' : 'Slots'} frei</Badge></div>
      {kits.map((k) => <div key={k.id} className="mt-1 flex flex-wrap items-center gap-1"><span>{k.icon} {k.label}</span><Badge>{kitUse(s, k.id).slots} {kitUse(s, k.id).slots === 1 ? 'Slot' : 'Slots'}</Badge><span className="text-slate-400">{k.machineIds.map((id) => s.machines.find((m) => m.id === id)?.name).filter(Boolean).join(', ')}</span></div>)}
      {kits.length > 0 && <div className="mt-0.5 text-emerald-300">🎁 {KIT_BONUS_TEXT}</div>}
      {gear.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{gear.map((g) => { const l = itemLabel(g); return <Badge key={g.kind + g.ref}>{l.icon} {g.qty}× {l.label} · {itemUse(g).slots} {itemUse(g).slots === 1 ? 'Slot' : 'Slots'}</Badge>; })}</div>}
    </div>
  );
}

/** v1.21: Inventar je Fahrzeug/Crew zuordnen (Reservierung aus dem Lager, Kapazitäts- und Wagen-Prüfung). */
export default function VehGearPanel() {
  const s = useGameStore(); const g = s as unknown as GameData; const flash = (m: string) => useUiStore.getState().flash?.(m);
  return (
    <Card title="🧰 Inventar je Fahrzeug" subtitle="Mopps, Eimer, Besen, Abzieher, Wagen, Tücher und PSA fest einem Fahrzeug (und seiner Crew) zuordnen. Das ist eine Reservierung aus dem Lager; Kits belegen Laderaum mit. Ohne Zuordnung packt die Automatik aus dem Lager." >
      {!s.fleet.length ? <Empty icon="🚐">Kein Fahrzeug – Inventar liegt im Rucksack.</Empty> : (
        <div className="grid min-w-0 gap-2 lg:grid-cols-2" data-testid="vehgear">
          {s.fleet.map((v) => {
            const crew = crewOfVehicle(s, v.id); const info = vehLoadInfo(g, v.id)!; const st = vehStatus(g, v.id); const short = st.filter((x) => !x.ok);
            const cur = (kind: VehKind, ref: string) => vehGearOf(g, v.id).find((x) => x.kind === kind && x.ref === ref)?.qty ?? 0;
            const row = (kind: VehKind, ref: string) => {
              const l = itemLabel({ kind, ref }); const q = cur(kind, ref); const up = canSetVehGear(g, v.id, kind, ref, q + 1); const have = stockOf(g, { kind, ref });
              return (
                <div key={kind + ref} className="rounded border border-slate-800 px-1.5 py-1 text-xs" data-testid={`vg-${v.id}-${ref}`}><div className="flex flex-wrap items-center gap-1.5">
                  <GearIcon kind={kind === 'CLOTH' ? 'CLOTH' : kind === 'PSA' ? 'PSA' : gearKindOf('', l.label)} color={kind === 'CLOTH' ? ref : undefined} size={26} />
                  <span className="min-w-0 flex-1 basis-28 truncate">{tr(l.label)} <span className={have <= q || have <= 1 ? 'text-amber-300' : 'text-slate-500'}>· {tr('Lager')} {have}</span>{q > 0 && (() => { const w = vehItemWear(g, v.id, { kind, ref }); const c = conditionPct(w); return <span className={`ml-1 ${c <= 20 ? 'text-rose-300' : c <= 40 ? 'text-amber-300' : 'text-emerald-300'}`} data-testid={`vg-cond-${v.id}-${ref}`} title="Zustand des Teils auf diesem Fahrzeug – ab 20 % bringt es keinen Bonus mehr">· {c} %</span>; })()}</span>
                  {q > 0 && vehItemWear(g, v.id, { kind, ref }) > 0.01 && <><button className="min-h-[32px] rounded bg-slate-800 px-1.5" title={`Warten: ${MAINTAIN.cost} €, Zustand +${Math.round(MAINTAIN.relief * 100)} %`} onClick={() => flash(s.serviceVehGearItem(v.id, kind, ref, 'MAINTAIN').message)} aria-label={`${l.label} warten`} data-testid={`vg-maintain-${v.id}-${ref}`}>🔧</button><button className="min-h-[32px] rounded bg-slate-800 px-1.5" title="Ersetzen: altes Teil ausmustern, neues aus dem Lager" onClick={() => flash(s.serviceVehGearItem(v.id, kind, ref, 'REPLACE').message)} aria-label={`${l.label} ersetzen`} data-testid={`vg-replace-${v.id}-${ref}`}>♻</button></>}
                  <button className="min-h-[32px] min-w-[32px] rounded bg-slate-800 disabled:opacity-30" disabled={q <= 0} onClick={() => flash(s.setVehGear(v.id, kind, ref, q - 1).message)} aria-label={`${l.label} weniger`}>−</button>
                  <span className="text-[0.625rem] text-slate-500">{tr('Im Auto')}</span><b className="w-5 text-center">{q}</b>
                  <button className="min-h-[32px] min-w-[32px] rounded bg-slate-800 disabled:opacity-30" disabled={!up.ok} title={up.ok ? '' : up.reason} onClick={() => flash(s.setVehGear(v.id, kind, ref, q + 1).message)} aria-label={`${l.label} mehr`}>+</button>
                </div>{(have <= 1 || have < q + 1) && <GearRestock kind={kind} ref_={ref} />}</div>
              );
            };
            return (
              <div key={v.id} className="subcard min-w-0 p-3" data-testid={`vehgear-${v.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-1"><b>{v.modelName.slice(0, 32)}</b><span className="flex gap-1">{crew ? <Badge tone="green">👥 {crew.name}</Badge> : <Badge>keine Crew</Badge>}<Badge tone="sky">{info.slots}/{trN(info.capSlots, 'Slots')}</Badge></span></div>
                <Bar value={Math.min(100, (info.slots / info.capSlots) * 100)} tone={info.freeSlots < 4 ? 'amber' : 'sky'} label={tr('Laderaum (Kits {k}, Inventar {i})', { k: info.kitSlots, i: info.gearSlots })} />
                <div className="mt-2 grid gap-1 sm:grid-cols-2">{VEH_GEAR_REFS.map((r) => row('GEAR', r))}{VEH_CLOTH_COLORS.map((c) => row('CLOTH', c))}{row('PSA', 'set')}</div>
                {v.vehicleClass === 'KOMBI' && <div className="mt-1 text-[0.6875rem] text-slate-500">Reinigungswagen passen nur in Kastenwagen oder Transporter.</div>}
                {short.length > 0 && <div className="mt-1 rounded border border-amber-800 bg-amber-950/20 p-1.5 text-xs text-amber-200" role="alert">⚠ Bestand reicht nicht: {short.map((x) => `${itemLabel(x.item).label} (${x.short} fehlen)`).join(', ')} – im Inventar-Markt nachkaufen.</div>}
                <VehSlotsInfo vehicleId={v.id} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn size="sm" tone="ghost" onClick={() => flash(s.fillVehGear(v.id).message)} data-testid={`vg-fill-${v.id}`}>✨ Empfohlen füllen</Btn>
                  <Btn size="sm" tone="ghost" onClick={() => flash(s.topUpVehGear(v.id).message)} data-testid={`vg-topup-${v.id}`}>➕ Fehlendes ergänzen</Btn>
                  {wornItems(g, 0.5).some((x) => x.vehicleId === v.id) && <Btn size="sm" tone="warn" onClick={() => flash(s.serviceVehGear(v.id).message)} data-testid={`vg-service-${v.id}`}>🔧 Verschlissenes instand setzen</Btn>}
                  {hasVehGear(g, v.id) && <Btn size="sm" tone="ghost" onClick={() => flash(s.clearVehGear(v.id).message)}>🗑 Ausräumen</Btn>}
                  <span className="self-center text-[0.6875rem] text-slate-500">Kits: {vehicleKits(g, v.id).length}/{KIT.perVehicle}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
