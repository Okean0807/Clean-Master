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
import BeladungCenter from './BeladungCenter';

const requiredFor = (g: StopGear, ms: Parameters<typeof itemsFor>[1]) => (g.needs ? itemsFor(g.needs, ms).map((x) => x.item) : []);
const itemLabel = (it: LoadItem, machines: { id: string; name: string }[]) => {
  if (it.kind === 'CHEM') { const [b, ph] = it.ref.split('|'); return `${CHEMICAL_BY_ID[b as keyof typeof CHEMICAL_BY_ID]?.name ?? b} (${ph}) ${it.qty} L`; }
  if (it.kind === 'CLOTH') return `${CLOTH_ICON[it.ref as ClothColor] ?? ''} Tücher ${it.ref} ×${it.qty}`;
  if (it.kind === 'GEAR') return `${GEAR_LOAD[it.ref]?.icon ?? ''} ${GEAR_LOAD[it.ref]?.label ?? 'Inventar'}`;
  if (it.kind === 'MACHINE') return machines.find((m) => m.id === it.ref)?.name ?? 'Gerät';
  return KIND_LABEL[it.kind].label + (it.kind === 'KEY' ? ` ×${it.qty}` : '');
};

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
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const manual = s.packMode === 'MANUAL';
  return (
    <div className="space-y-3" data-tour="pack">
      <Card title={<>🎒 {tr('Packmodus')}<Hint title={tr("Packmodus")} text={tr("Automatisch: Der Rucksack wird vor jedem Einsatz passend gepackt. Manuell: Du packst selbst – Verbrauch bleibt, du musst nachpacken.")} /></>} subtitle={tr("Automatisch: vor jeder Schicht wird passend für den Einsatz gepackt (ein vergessener Schlüssel ist nur bei „Manuell“ ein Problem). Manuell: Deine Beladung unten zählt wirklich – Fehlendes wirkt im Einsatz und in der Prognose.")}>
        <div className="flex flex-wrap items-center gap-2">
          {(['AUTO', 'MANUAL'] as const).map((m) => <button key={m} aria-pressed={s.packMode === m} data-testid={`pack-mode-${m}`} onClick={() => s.setPackMode(m)} className={`min-h-[40px] rounded-lg px-3 text-sm font-medium ring-1 ${s.packMode === m ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-500/10 ring-slate-500/30'}`}>{m === 'AUTO' ? `⚙️ ${tr('Automatisch')}` : `🖐 ${tr('Manuell')}`}</button>)}
          <Btn size="sm" onClick={() => setMsg(s.packAuto().message)} data-testid="pack-all">🧳 {tr('Alle Objekte automatisch bestücken')}</Btn>
        </div>
        {!manual && <p className="mt-2 text-xs text-slate-400" data-testid="pack-auto-note">⚙️ {tr('Automatik aktiv: vor jedem Einsatz wird passend gepackt. Deine Beladung unten wird erst im manuellen Modus verbindlich.')}{stage < 3 ? ` ${tr('Du kannst sie schon jetzt vorbereiten.')}` : ''}</p>}
        {msg && <div role="status" className="mt-2 text-xs text-emerald-700">{tr(msg)}</div>}
      </Card>
      <BeladungCenter />
      <Card title="✅ Tages-Check" subtitle={`Nächster Tag: Tag ${s.day + 2} · ${fmtDate(s.day + 1)}`}><ShiftCheck /></Card>
    </div>
  );
}
