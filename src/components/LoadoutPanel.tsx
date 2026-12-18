import { tr } from '../i18n';
import { fmtDate } from '../engine/realCalendar';
import { empSprite, Sprite, buildingSprite } from './Sprite';
import { VehSlotsInfo } from './VehGearPanel';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { shiftGear, stageOf, type StopGear } from '../engine/guide';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUiStore } from '../store/useUiStore';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { CLASS_LABEL, CLOTH_ICON, COMPACT_KG, KIND_LABEL, VEHICLE_CAP, backpackCap, holderKey, needsKey, slotsOf, usage, itemsFor, type Capacity, type LoadItem, type Loadout } from '../engine/loadout';
import type { ClothColor, FleetVehicle } from '../types/game';
import { Badge, Bar, Btn, Card, Empty } from './ui';
import { GEAR_LOAD } from '../engine/loadout';
import { bestIn, gearOf, type GearCat } from '../engine/gear';
import { Avatar, BackpackSvg, RoomScene, VehicleSvg } from './Visuals';
import Hint from './Hint';
import ProtocolPanel from './ProtocolPanel';
import { AppSelect } from './AppSelect';

const requiredFor = (g: StopGear, ms: Parameters<typeof itemsFor>[1]) => (g.needs ? itemsFor(g.needs, ms).map((x) => x.item) : []);
const itemLabel = (it: LoadItem, machines: { id: string; name: string }[]) => {
  if (it.kind === 'CHEM') { const [b, ph] = it.ref.split('|'); return `${CHEMICAL_BY_ID[b as keyof typeof CHEMICAL_BY_ID]?.name ?? b} (${ph}) ${it.qty} L`; }
  if (it.kind === 'CLOTH') return `${CLOTH_ICON[it.ref as ClothColor] ?? ''} Tücher ${it.ref} ×${it.qty}`;
  if (it.kind === 'GEAR') return `${GEAR_LOAD[it.ref]?.icon ?? ''} ${GEAR_LOAD[it.ref]?.label ?? 'Inventar'}`;
  if (it.kind === 'MACHINE') return machines.find((m) => m.id === it.ref)?.name ?? 'Gerät';
  return KIND_LABEL[it.kind].label + (it.kind === 'KEY' ? ` ×${it.qty}` : '');
};

/** RPG-Slot-Raster: jedes Item belegt so viele Felder, wie es Platz braucht. */
function SlotGrid({ load, cap, machines, onRemove }: { load: Loadout; cap: Capacity; machines: { id: string; name: string; weightKg: number; tankLiters: number }[]; onRemove?: (i: number) => void }) {
  const ms = machines as never;
  const cells: { icon: string; label: string; idx: number }[] = [];
  load.forEach((it, idx) => { const n = slotsOf(it, ms); for (let k = 0; k < n; k++) cells.push({ icon: it.kind === 'CLOTH' ? CLOTH_ICON[it.ref as ClothColor] : it.kind === 'GEAR' ? GEAR_LOAD[it.ref]?.icon ?? '🧹' : KIND_LABEL[it.kind].icon, label: itemLabel(it, machines), idx }); });
  const total = Math.max(cap.slots, cells.length);
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(30px,1fr))' }} role="list" aria-label="Slots">
      {Array.from({ length: total }, (_, i) => cells[i] ? (
        <button key={i} type="button" role="listitem" title={cells[i].label + (onRemove ? ' – klicken zum Entfernen' : '')} onClick={() => onRemove?.(cells[i].idx)} className={`grid h-8 place-items-center rounded border text-base ${i >= cap.slots ? 'border-rose-700 bg-rose-950/40' : 'border-slate-600 bg-slate-800'} ${onRemove ? 'hover:border-rose-500' : 'cursor-default'}`}>{cells[i].icon}</button>
      ) : <div key={i} role="listitem" className="h-8 rounded border border-dashed border-slate-800" />)}
    </div>
  );
}

function Holder({ id, title, sub, cap, kind, vehicle, missing = 0 }: { id: string; title: string; sub: string; cap: Capacity; kind: 'emp' | 'veh'; vehicle?: FleetVehicle; missing?: number }) {
  const s = useGameStore();
  const load = s.loadouts[id] ?? [];
  const u = usage(load, s.machines);
  const manual = s.packMode === 'MANUAL';
  const [msg, setMsg] = useState('');
  const [chem, setChem] = useState(''); const [mach, setMach] = useState(''); const [key, setKey] = useState('');
  const add = (item: LoadItem) => { const r = s.addLoad(id, item); setMsg(r.ok ? '' : r.message); };
  const keyContracts = s.contracts.filter((c) => (kind === 'emp' ? c.assignedEmployeeId === id.slice(4) : true) && !c.subcontractedToPartner && needsKey(c));
  return (
    <div className="subcard p-3 text-sm">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-1"><div className="flex items-center gap-2">{kind === 'emp' ? <Sprite name="kit_rucksack" size={42} fallback="🎒" /> : vehicle && <VehicleSvg cls={vehicle.vehicleClass} fill={Math.min(1, u.slots / cap.slots)} broken={vehicle.condition < 25} size={96} />}<div><b>{title}</b><div className="text-[0.6875rem] text-slate-400">{sub}</div></div></div><Badge tone={u.slots > cap.slots || u.kg > cap.kg ? 'red' : 'slate'}>{u.slots}/{cap.slots} Slots · {Math.round(u.kg)}/{cap.kg} kg</Badge></div>
      <SlotGrid load={load} cap={cap} machines={s.machines} onRemove={manual ? (i) => s.removeLoad(id, i) : undefined} />
      <Bar value={Math.min(100, (u.kg / cap.kg) * 100)} tone={u.kg > cap.kg * 0.9 ? 'amber' : 'sky'} label="Nutzlast" />
      {manual && (
        <div className="mt-2 space-y-1.5">
          <div className="flex flex-wrap gap-1">
            {(['ROT', 'GELB', 'BLAU', 'GRUEN'] as ClothColor[]).map((c) => <Btn key={c} size="sm" tone="ghost" onClick={() => add({ kind: 'CLOTH', ref: c, qty: 4 })}>{CLOTH_ICON[c]} +4</Btn>)}
            <Btn size="sm" tone="ghost" onClick={() => add({ kind: 'PSA', ref: 'set', qty: 1 })}>🦺 PSA</Btn>
            <Btn size="sm" tone="ghost" onClick={() => add({ kind: 'TOOL', ref: 'kit', qty: 1 })}>🧰 Werkzeug</Btn>
            {kind === 'veh' && <Btn size="sm" tone="ghost" onClick={() => add({ kind: 'CART', ref: 'cart', qty: 1 })}>🛒 Wagen</Btn>}
            {Object.keys(GEAR_LOAD).filter((c) => !!bestIn(gearOf(s), c as GearCat)).map((c) => <Btn key={c} size="sm" tone="ghost" onClick={() => add({ kind: 'GEAR', ref: c, qty: 1 })}>{GEAR_LOAD[c].icon} {tr(GEAR_LOAD[c].label)}</Btn>)}
          </div>
          <div className="flex flex-wrap gap-1">
            <AppSelect aria-label="Chemie wählen" className="field !w-auto max-w-[10rem] !py-1 text-xs" value={chem} onChange={(e) => setChem(e.target.value)}><option value="">🧴 Chemie…</option>{s.chemicals.map((c) => <option key={`${c.brandId}|${c.phGroup}`} value={`${c.brandId}|${c.phGroup}`}>{CHEMICAL_BY_ID[c.brandId]?.name} ({c.phGroup}) – Lager {c.litersRemaining.toFixed(0)} L</option>)}</AppSelect>
            <Btn size="sm" tone="ghost" disabled={!chem} onClick={() => add({ kind: 'CHEM', ref: chem, qty: 5 })}>+5 L</Btn>
          </div>
          <div className="flex flex-wrap gap-1">
            <AppSelect aria-label="Schlüssel wählen" className="field !w-auto max-w-[10rem] !py-1 text-xs" value={key} onChange={(e) => setKey(e.target.value)}><option value="">🔑 Schlüssel…</option>{keyContracts.map((c) => <option key={c.id} value={c.id}>{c.offer.title}</option>)}</AppSelect>
            <Btn size="sm" tone="ghost" disabled={!key} onClick={() => add({ kind: 'KEY', ref: key, qty: 1 })}>Einpacken</Btn>
            <AppSelect aria-label="Gerät wählen" className="field !w-auto max-w-[10rem] !py-1 text-xs" value={mach} onChange={(e) => setMach(e.target.value)}><option value="">⚙️ Gerät…</option>{s.machines.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.weightKg} kg)</option>)}</AppSelect>
            <Btn size="sm" tone="ghost" disabled={!mach} onClick={() => add({ kind: 'MACHINE', ref: mach, qty: 1 })}>Einladen</Btn>
            <Btn size="sm" tone="danger" onClick={() => s.clearLoad(id)}>Leeren</Btn>
          </div>
          {msg && <div role="alert" className="text-xs text-rose-300">{msg}</div>}
        </div>
      )}
    </div>
  );
}

/** Tages-Check: pro Stopp Szene, Person, benötigte Teile – Fehlendes rot gestrichelt mit „Doch einpacken“. */
function ShiftCheck() {
  const s = useGameStore();
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const gears = shiftGear(s);
  const [msg, setMsg] = useState('');
  if (!gears.length) return <Empty icon="🧳">Am nächsten Tag steht kein Einsatz an.</Empty>;
  const manual = s.packMode === 'MANUAL';
  const totalMissing = gears.reduce((a, g) => a + g.missing.length, 0);
  const addMissing = (g: StopGear, it: LoadItem) => {
    const m = it.kind === 'MACHINE' ? s.machines.find((x) => x.id === it.ref) : undefined;
    const toCar = !!g.vehicleId && !!m && (m.weightKg > COMPACT_KG || m.requiresTransporter);
    const r = s.addLoad(toCar ? holderKey('veh', g.vehicleId!) : holderKey('emp', g.emp!.id), it); setMsg(r.message);
  };
  return (
    <div className="space-y-2">
      {manual && totalMissing > 0 && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-700 bg-amber-950/40 p-2 text-sm"><span>⚠ {totalMissing} Teil(e) fehlen für die nächste Schicht.</span><Btn size="sm" onClick={() => setMsg(s.topUpLoad().message)}>➕ Alles ergänzen</Btn></div>}
      {!manual && <div className="rounded-lg border border-emerald-800 bg-emerald-950/30 p-2 text-xs text-emerald-200">⚙️ Automatisch gepackt – vor jedem Einsatz wird passend eingepackt.</div>}
      {msg && <div role="status" className="text-xs text-sky-300">{msg}</div>}
      <ul className="space-y-1.5">
        {gears.map((g) => (
          <li key={g.contract.id} className={`subcard p-2 text-sm ${g.check?.issues.length ? '!border-amber-700' : ''}`}>
            <div className="flex items-center gap-2">
              <Sprite name={buildingSprite(g.contract.offer.serviceType, g.contract.id, g.contract.offer.clientName)} size={44} fallback="🏢" />
              {g.emp && <Avatar role={empSprite(g.emp)} gender={g.emp.gender} name={g.emp.name} exhaustion={g.emp.exhaustion} morale={g.emp.morale} size={34} />}
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{g.contract.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{g.emp ? g.emp.name : '⚠ kein Mitarbeiter'}</div></div>
              {g.check?.issues.length ? <Badge tone="amber">⚠ {g.check.issues.length}</Badge> : <Badge tone="green">✓ komplett</Badge>}
            </div>
            {g.needs && (
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="list" aria-label="Benötigte Teile">
                {requiredFor(g, s.machines).map((it) => { const miss = g.missing.some((m) => m.kind === it.kind && m.ref === it.ref); return (
                  <span key={`${it.kind}${it.ref}`} role="listitem" title={itemLabel(it, s.machines) + (miss ? ' – FEHLT' : '')} className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs ring-1 ${miss ? 'border border-dashed border-rose-500 bg-rose-950/40 text-rose-200 ring-rose-700' : 'bg-slate-800 text-slate-200 ring-slate-700'}`}>
                    <span aria-hidden>{it.kind === 'CLOTH' ? CLOTH_ICON[it.ref as ClothColor] : it.kind === 'GEAR' ? GEAR_LOAD[it.ref]?.icon : KIND_LABEL[it.kind].icon}</span>{miss ? 'fehlt' : '✓'}
                    {miss && manual && g.emp && <button type="button" className="ml-1 rounded bg-rose-700 px-1.5 py-0.5 text-[0.625rem] font-bold text-white" onClick={() => addMissing(g, it)}>Doch einpacken</button>}
                  </span>
                ); })}
              </div>
            )}
            {!!g.check?.issues.length && <ul className="mt-1 list-disc pl-5 text-xs text-amber-200">{g.check.issues.map((x) => <li key={x}>{x}{x.includes('Schlüssel') ? ' → Einsatz scheitert (55 %) oder 45 min Verzug' : x.includes('PSA') ? ' → Einsatz verweigert' : x.includes('Gerät') ? ' → Handarbeit, langsamer' : x.includes('Tücher') ? ' → Kreuzkontaminationsgefahr' : x.includes('Chemie') ? ' → schlechtere Qualität, mehr Zeit' : ' → Zeitverlust, Schadensrisiko'}</li>)}</ul>}
            {(stage >= 3 || !!g.check?.clothsMissing.length) && <ProtocolPanel contractId={g.contract.id} missing={g.check?.clothsMissing ?? []} showProtocol={stage >= 3} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LoadoutPanel() {
  const s = useGameStore();
  const [msg, setMsg] = useState('');
  const setTab = useUiStore((u) => u.setTab);
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const gears = shiftGear(s);
  const missingFor = (id: string) => (s.packMode === 'MANUAL' ? gears.filter((g) => (g.emp && holderKey('emp', g.emp.id) === id) || (g.vehicleId && holderKey('veh', g.vehicleId) === id)).reduce((a, g) => a + g.missing.length, 0) : 0);
  return (
    <div className="space-y-3" data-tour="pack">
      <Card title={<>🎒 Packmodus<Hint title="Packmodus" text="Automatisch: Der Rucksack wird vor jedem Einsatz passend gepackt. Manuell: Du packst selbst – Verbrauch bleibt, du musst nachpacken." /></>} subtitle="Automatisch: vor jeder Schicht wird passend für den Einsatz gepackt (ein vergessener Schlüssel ist nur bei „Schlüssel-Schussel“ möglich). Manuell: du packst Rucksack und Fahrzeug selbst – Verbrauch bleibt, nachpacken nötig.">
        {stage < 3 && s.packMode === 'AUTO' ? <div className="text-xs text-slate-300">⚙️ Du bist im Automatik-Modus – das Gepäck wird für dich gepackt. Manuelles Packen schaltet sich ab Tag 4 frei (oder in den Einstellungen unter „Spielhilfe“).</div> : (
        <div className="flex flex-wrap items-center gap-2">
          {(['AUTO', 'MANUAL'] as const).map((m) => <button key={m} aria-pressed={s.packMode === m} onClick={() => s.setPackMode(m)} className={`min-h-[36px] rounded-lg px-3 text-xs font-medium ring-1 ${s.packMode === m ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-950 text-slate-300 ring-slate-700'}`}>{m === 'AUTO' ? '⚙️ Automatisch' : '✋ Manuell'}</button>)}
          <Btn size="sm" onClick={() => setMsg(s.packAuto().message)}>🧳 Auto-Packen für zugewiesene Objekte</Btn>
        </div>)}
        {msg && <div role="status" className="mt-2 text-xs text-emerald-300">{msg}</div>}
      </Card>
      <Card title="✅ Tages-Check" subtitle={`Nächster Tag: Tag ${s.day + 2} · ${fmtDate(s.day + 1)}`}><ShiftCheck /></Card>
      <Card title="🚐 Fahrzeuge" subtitle="Laderaum (Slots) und Nutzlast nach Fahrzeugklasse.">
        {s.fleet.length === 0 ? <Empty icon="🚶">Kein Fahrzeug – nur Rucksack. Schwere Geräte bleiben zu Hause. Kauf im Fuhrpark-Tab.</Empty> : (
          <div className="grid gap-2 lg:grid-cols-2">{s.fleet.map((v) => { const cap = VEHICLE_CAP[v.vehicleClass]; return (
            <div key={v.id} className="space-y-1.5"><Holder id={holderKey('veh', v.id)} kind="veh" vehicle={v} missing={missingFor(holderKey('veh', v.id))} title={v.modelName} sub={`${CLASS_LABEL[v.vehicleClass]} · Zustand ${Math.round(v.condition)} %${v.canCarryHeavyMachines ? ' · Rampe' : ''}`} cap={cap} /><VehSlotsInfo vehicleId={v.id} />
              <div className="flex items-center justify-between gap-2 text-xs"><Bar value={v.condition} tone={v.condition < 30 ? 'red' : v.condition < 60 ? 'amber' : 'green'} label="Verschleiß" />{stage >= 2 && <Btn size="sm" tone="ghost" onClick={() => setTab('fleet')} data-testid="to-fleet">🔧 Werkstatt im Fuhrpark</Btn>}</div></div>
          ); })}</div>
        )}
      </Card>
      <Card title="👷 Rucksäcke" subtitle="Gründer 12 Slots / 16 kg, Mitarbeiter 10 Slots / 14 kg.">
        <div className="grid gap-2 lg:grid-cols-2">{s.employees.map((e) => <Holder key={e.id} id={holderKey('emp', e.id)} kind="emp" missing={missingFor(holderKey('emp', e.id))} title={e.name} sub={e.employmentType === 'INHABER' ? 'Gründer' : e.employmentType} cap={backpackCap(e)} />)}</div>
      </Card>
    </div>
  );
}
