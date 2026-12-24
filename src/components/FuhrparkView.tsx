import { trN } from '../i18n';
import { MaintRow, AssetCard } from './MaintPanel';
import SupplierBadge, { ClosedSuppliers } from './SupplierBadge';
import { CarIcon, type CarKind } from './icons/ProductIcon';
const carKind = (c: string): CarKind => (c === 'KASTENWAGEN' ? 'CARGO' : c === 'TRANSPORTER_RAMPE' ? 'TRANSPORTER' : 'KOMBI');
import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { useState } from 'react';
import { useUiStore } from '../store/useUiStore';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import { CLASS_LABEL, VEHICLE_CAP, vehicleCap } from '../engine/loadout';
import { UPGRADES, upgradeCost, crewList, crewOfVehicle, dealerStock, leaseExitFee, loadPlan, resaleValue, weekOf, type UpgradeId } from '../engine/fleetOps';
import { groupTours } from '../engine/routing';
import { buildNeeds } from '../engine/simulation';
import { KIT, canAssignKit, kitsOf, vehicleKits } from '../engine/kits';
import { Avatar, VehicleSvg } from './Visuals';
import type { DealerOffer } from '../types/game';
import { Badge, Bar, Btn, Card, Empty, PageHeader, eur } from './ui';

const say = (r: { ok: boolean; message: string }) => { if (!r.ok) notify(r.message, r.ok); };

export function KitsCard() {
  const s = useGameStore(); const assignKit = useGameStore((x) => x.assignKit); const crews = crewList(s);
  return (
    <Card title={`🎁 Geräte-Pakete (${kitsOf(s).length})`} subtitle={`Pakete aus dem Lager einem Fahrzeug (max. ${KIT.perVehicle} je Fahrzeug) und der Crew zuordnen. Passt das Einsatzgerät zum Fahrzeug der Tour, ist die Crew eingespielt (−5 % Ermüdung).`} className="lg:col-span-2">
      {!kitsOf(s).length ? <Empty icon="🎁">Noch kein Paket – kaufe eins im Einkauf unter „Elektrogeräte & Kits“.</Empty> : (
        <div className="grid gap-2 md:grid-cols-2" data-testid="kits">
          {kitsOf(s).map((k) => {
            const veh = k.vehicleId ? s.fleet.find((v) => v.id === k.vehicleId) : null; const heavy = k.machineIds.some((id) => !!s.machines.find((m) => m.id === id)?.requiresTransporter);
            return (
              <div key={k.id} className="subcard p-3" data-testid={`kit-${k.id}`}>
                <div className="flex items-start justify-between gap-2"><div><div className="font-medium">{k.icon} {k.label}</div><div className="text-xs text-slate-400">{k.machineIds.map((id) => s.machines.find((m) => m.id === id)?.name).filter(Boolean).join(', ') || 'Geräte verkauft'}</div></div>{heavy && <Badge tone="amber">🚐 schwer</Badge>}</div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <AppSelect className="field" aria-label="Fahrzeug" value={k.vehicleId ?? ''} onChange={(e) => say(assignKit(k.id, e.target.value || null, null))}>
                    <option value="">Im Lager</option>
                    {s.fleet.map((v) => { const c = canAssignKit(s, k.id, v.id, null); return <option key={v.id} value={v.id} disabled={!c.ok && v.id !== k.vehicleId}>{v.modelName} ({vehicleKits(s, v.id).length}/{KIT.perVehicle}){c.ok || v.id === k.vehicleId ? '' : ' ✗'}</option>; })}
                  </AppSelect>
                  {veh && <AppSelect className="field" aria-label="Crew" value={k.crewId ?? ''} onChange={(e) => say(assignKit(k.id, k.vehicleId, e.target.value || null))}><option value="">Crew automatisch</option>{crews.filter((c) => !c.vehicleId || c.vehicleId === k.vehicleId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</AppSelect>}
                  {veh ? <Badge tone="green">auf {veh.modelName}</Badge> : <Badge>im Lager</Badge>}
                </div>
                {heavy && !s.fleet.some((v) => v.canCarryHeavyMachines) && <div className="mt-1 text-xs text-amber-300">Schwere Geräte brauchen einen Transporter.</div>}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

import { purchaseThen } from './PurchaseConfirm';
import { tr, numLocale } from '../i18n';
import { AppSelect } from './AppSelect';
function askCar(_cash: number, o: DealerOffer, type: 'BUY' | 'LEASE', fn: () => void) {
  const lease = type === 'LEASE';
  purchaseThen({ name: o.modelName, category: lease ? tr('Fahrzeug-Leasing') : tr('Fahrzeugkauf'), qty: `${(o.mileageKm ?? 0).toLocaleString(numLocale())} km · ${tr('Zustand')} ${o.initialCondition} %`, total: lease ? o.leaseDownPayment : o.buyPrice, note: lease ? `${tr('Anzahlung')} + ${o.monthlyLease} €/${tr('Monat')} ${tr('Leasing')}` : o.dealerName }, fn);
}

export default function FuhrparkView({ part }: { part: 'buy' | 'stock' }) {
  const s = useGameStore(); const assignKit = useGameStore((x) => x.assignKit);
  const [name, setName] = useState('');
  const stock = dealerStock(s.day, s.soldListings, s.insolvencyLots, s.liveSuppliers); const crews = crewList(s);
  const groups = useGameMemo(s, () => groupTours(s));
  const plan = useGameMemo(s, () => loadPlan(s, groups.flatMap((g) => g.tour.order), (c) => { const e = s.employees.find((x) => x.id === c.assignedEmployeeId); if (!e) return null; const n = buildNeeds(s, c, e, c.assignedMachineId); return { contractId: c.id, machineId: n.machineId, chemLiters: n.chemLiters, machineKg: 0 }; }));
  const free = (id: string) => !crews.some((c) => c.memberIds.includes(id));
  return (
    <div>
      <PageHeader title={part === 'buy' ? '🛒 Einkauf: Autos' : '🚐 Lager: Fuhrpark, Crews & Werkstatt'} hint="Kaufen, leasen, ausbauen – und feste Crews je Fahrzeug festlegen. Eine Crew teilt sich Fahrzeug, Tour und Beladung.">Jedes Fahrzeug hat Slots (Laderaum) und Nutzlast (kg). Crews fahren immer mit „ihrem“ Fahrzeug – ohne Crew wird reihum zugeteilt.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        {part === 'buy' && (
        <Card title="🏪 Autohaus" subtitle={`Angebote der Woche ${weekOf(s.day) + 1} – der Bestand wechselt jeden Montag.`}>
          <ClosedSuppliers cat="DEALER" />
          {!stock.length && <Empty icon="🚗">{tr('Alle Inserate dieser Woche sind verkauft – am Montag kommen neue.')}</Empty>}
          <ul className="space-y-2">
            {stock.map((o) => (
              <li key={o.id} className="subcard p-2.5 text-sm" data-testid={`car-lot-${o.id}`}>
                <div className="flex items-start gap-2">
                  <CarIcon kind={carKind(o.vehicleClass)} size={64} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{o.modelName}</div>
                    <div className="text-xs text-slate-400">{o.dealerName}</div>
                    {o.promo && <div className="mt-1" data-testid={`car-promo-${o.id}`}><SupplierBadge cat="DEALER" k={o.dealerTier} listPrice={o.promo.basePrice} /></div>}
                    {o.insolvency && <div className="mt-1"><span data-testid={`ins-badge-${o.id}`}><Badge tone="amber" title={tr('Firmenwagen aus einer Insolvenz – kurz verfügbar, deutlich unter Händlerpreis.')}>🏚 {tr('Insolvenz-Angebot')} −{o.insolvency.discountPct} %</Badge></span></div>}
                    <div className="mt-1 flex flex-wrap gap-1"><Badge>{CLASS_LABEL[o.vehicleClass]}</Badge><Badge tone="sky">{VEHICLE_CAP[o.vehicleClass].slots} {VEHICLE_CAP[o.vehicleClass].slots === 1 ? 'Slot' : 'Slots'} · {VEHICLE_CAP[o.vehicleClass].kg} kg</Badge><Badge tone={o.initialCondition >= 80 ? 'green' : o.initialCondition >= 60 ? 'amber' : 'red'}>Zustand {o.initialCondition} %</Badge>{o.canCarryHeavyMachines && <Badge tone="violet">Rampe</Badge>}<Badge>⛽ {o.dailyFuel} €/Tag</Badge></div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2"><Btn size="sm" data-testid={`car-buy-${o.id}`} onClick={() => askCar(s.cash, o, 'BUY', () => say(s.acquireVehicle(o, 'BUY')))}>Kaufen · {eur(o.buyPrice)}</Btn><Btn size="sm" tone="ghost" data-testid={`car-lease-${o.id}`} onClick={() => askCar(s.cash, o, 'LEASE', () => say(s.acquireVehicle(o, 'LEASE')))}>Leasen · {eur(o.leaseDownPayment)} + {eur(o.monthlyLease)}/M</Btn></div>
              </li>
            ))}
          </ul>
        </Card>
        )}
        {part === 'stock' && (
        <div className="space-y-4">
          <AssetCard />
          <Card title={`🚗 Mein Fuhrpark (${s.fleet.length})`}>
            {!s.fleet.length && <Empty icon="🚶">Noch kein Fahrzeug – Anfahrt per ÖPNV dauert ×1,7 länger.</Empty>}
            <div className="space-y-2">
              {s.fleet.map((v) => {
                const cap = vehicleCap(v); const cr = crewOfVehicle(s, v.id); const pl = plan.find((p) => p.vehicle.id === v.id);
                return (
                  <div key={v.id} className="subcard p-2.5 text-sm">
                    <div className="flex items-start gap-2">
                      <span className={v.condition < 25 ? 'opacity-60 grayscale' : ''}><CarIcon kind={carKind(v.vehicleClass)} size={56} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1"><b className="truncate">{v.modelName}</b><span className="rounded bg-slate-800 px-1.5 text-[0.6875rem] text-slate-300 ring-1 ring-slate-600">{v.plate ?? '—'}</span></div>
                        <div className="mt-1 flex flex-wrap gap-1"><Badge tone={v.acquisitionType === 'LEASE' ? 'violet' : 'slate'}>{v.acquisitionType === 'LEASE' ? 'Leasing' : 'Eigentum'}</Badge><Badge tone="sky">{trN(cap.slots, 'Slots')} · {cap.kg} kg</Badge>{cr ? <Badge tone="green">👥 {cr.name}</Badge> : <Badge>ohne Crew</Badge>}{(v.mileageKm ?? 0) > 0 && <Badge>{(v.mileageKm ?? 0).toLocaleString(numLocale())} km</Badge>}</div>
                      </div>
                    </div>
                    <div className="my-1.5"><Bar value={v.condition} tone={v.condition < 30 ? 'red' : v.condition < 60 ? 'amber' : 'green'} label="Zustand" right={`${Math.round(v.condition)} %`} /></div>
                    {pl && <div className="my-1.5"><Bar value={Math.min(100, (pl.usedKg / pl.cap.kg) * 100)} tone={pl.overloaded ? 'red' : 'sky'} label={tr("Beladung nächster Tag")} right={`${pl.usedKg}/${pl.cap.kg} kg · ${pl.usedSlots}/${pl.cap.slots} Slots`} /></div>}
                    <MaintRow kind="V" item={v} />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(Object.keys(UPGRADES) as UpgradeId[]).map((u) => { const has = (v.upgrades ?? []).includes(u); return <Btn key={u} size="sm" tone="ghost" disabled={has} title={UPGRADES[u].desc} onClick={() => say(s.upgradeVehicle(v.id, u))}>{UPGRADES[u].icon} {UPGRADES[u].label}{has ? ' ✓' : ` · ${eur(upgradeCost(v, u))}`}</Btn>; })}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Btn size="sm" tone="ghost" onClick={() => { confirmThen(v.acquisitionType === 'LEASE' ? { title: 'Leasing vorzeitig beenden?', cost: `Gebühr ${eur(leaseExitFee(v))}`, effects: ['Fahrzeug wird zurückgegeben', 'Crew-Zuordnung und Kits werden gelöst'], danger: true } : { title: `${v.modelName} verkaufen?`, cost: `Erlös ${eur(resaleValue(v, s.day))}`, effects: ['Crew-Zuordnung und Kits werden gelöst'], danger: true }, () => say(s.sellVehicle(v.id))); }}>{v.acquisitionType === 'LEASE' ? `Rückgabe · ${eur(leaseExitFee(v))}` : `Verkaufen · ${eur(resaleValue(v, s.day))}`}</Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
        )}
        {part === 'stock' && (
        <Card title={`👥 Crews & Fahrzeuge (${crews.length}/6)`} subtitle="Teams, Hierarchie und Eingespieltheit pflegst du unter Mitarbeiter → Teams. Hier nur die Fahrzeug-Bindung." className="lg:col-span-2">
          <div className="mb-2"><Btn size="sm" tone="ghost" data-testid="goto-teams" onClick={() => useUiStore.getState().setTab('teams')}>🧑‍🤝‍🧑 Zu Mitarbeiter → Teams</Btn></div>
          {!crews.length && <Empty icon="👥">Noch keine Crew – Einsätze werden reihum auf die Fahrzeuge verteilt.</Empty>}
          <div className="grid gap-3 md:grid-cols-2">
            {crews.map((c) => (
              <div key={c.id} className="subcard p-2.5 text-sm" data-testid={`fleet-crew-${c.id}`}>
                <div className="flex items-center justify-between"><b>{c.name}</b><span className="text-xs text-slate-400">{c.memberIds.length} Pers. · 🤝 {Math.round(c.sync ?? 0)} %</span></div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs">{c.memberIds.map((id) => { const e = s.employees.find((x) => x.id === id); return e ? <span key={id} className="flex items-center gap-1 rounded-full bg-slate-800 py-0.5 pl-0.5 pr-2 ring-1 ring-slate-700"><Avatar name={e.name} size={20} age={e.age} exhaustion={e.exhaustion} morale={e.morale} /> {e.name.split(' ')[0]}</span> : null; })}</div>
                <AppSelect aria-label="Fahrzeug der Crew" className="field mt-2" value={c.vehicleId ?? ''} onChange={(e) => say(s.setCrewVehicle(c.id, e.target.value || null))}><option value="">Kein Fahrzeug</option>{s.fleet.map((v) => <option key={v.id} value={v.id}>{v.modelName.slice(0, 28)}</option>)}</AppSelect>
              </div>
            ))}
          </div>
        </Card>
        )}
        {part === 'stock' && (
        <Card title="🧭 Touren & Beladung des nächsten Tages" className="lg:col-span-2">
          {!groups.length ? <Empty icon="🗺">Keine Einsätze am nächsten Tag.</Empty> : (
            <div className="grid gap-2 md:grid-cols-2">
              {groups.map((g) => { const pl = plan.find((p) => p.vehicle.id === g.vehicle?.id); return (
                <div key={g.key} className="subcard p-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-1"><b>{g.vehicle ? g.vehicle.modelName.slice(0, 30) : 'Ohne Fahrzeug'}</b><span className="flex gap-1">{g.crew && <Badge tone="green">👥 {g.crew.name}</Badge>}<Badge tone="sky">🚗 {g.tour.total} min</Badge></span></div>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-xs text-slate-300">{g.tour.order.map((c, i) => <li key={c.id}>{c.offer.title} <span className="text-slate-500">(+{g.tour.legs[i]} min)</span></li>)}</ol>
                  {pl && <div className="mt-1.5 text-xs">{pl.overloaded ? <span className="text-rose-300">⚠ Überladen ({pl.usedKg}/{pl.cap.kg} kg, {pl.usedSlots}/{trN(pl.cap.slots, 'Slots')}) – Verschleiß +25 %.</span> : <span className="text-slate-400">Beladung {pl.usedKg}/{pl.cap.kg} kg · {pl.usedSlots}/{trN(pl.cap.slots, 'Slots')}</span>}</div>}
                </div>
              ); })}
            </div>
          )}
        </Card>
        )}
      </div>
    </div>
  );
}
