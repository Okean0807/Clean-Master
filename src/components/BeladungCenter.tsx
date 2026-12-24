import { trN } from '../i18n';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import type { GameData } from '../types/state';
import type { FleetVehicle } from '../types/game';
import { GEAR_LOAD, holderKey, usage, vehicleCap, backpackCap, CLASS_LABEL, type LoadItem, type LoadKind } from '../engine/loadout';
import { roofCap, roofKey, hasRoofRack, isLongItem, ROOF_RACK } from '../engine/carLoad';
import { freeOf, gearUntracked, isBulky, labelOf, loadStatus, whereIs, checkLoad, holderName, trLoad } from '../engine/beladung';
import { crewList, upgradeCost } from '../engine/fleetOps';
import { isTracked, supStock } from '../engine/suppliesCompat';
import { Badge, Bar, Btn, Card, Empty, eur } from './ui';
import { AppSelect } from './AppSelect';

const n1 = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
type Note = { text: string; ok: boolean } | null;
interface Row { kind: LoadKind; ref: string; step: number; unit: string }
interface Section { id: string; title: string; icon: string; rows: Row[] }

/** Lager-Positionen, die sich auf einen Träger laden lassen (nur was im Lager ist oder schon verladen wurde). */
function sectionsFor(s: GameData, hk: string, isEmp: boolean): Section[] {
  const loaded = (k: LoadKind, r: string) => Object.values(s.loadouts).some((l) => l.some((x) => x.kind === k && x.ref === r));
  const keep = (k: LoadKind, r: string) => freeOf(s, k, r) > 0 || loaded(k, r);
  const empId = isEmp ? hk.slice(4) : null;
  const sec: Section[] = [];
  const mach = s.machines.filter((m) => !m.brokenDown).map((m) => ({ kind: 'MACHINE' as const, ref: m.id, step: 1, unit: '' })).filter((r) => keep(r.kind, r.ref));
  if (mach.length) sec.push({ id: 'machines', title: 'Technik', icon: '⚙️', rows: mach });
  const gear = [...Object.keys(GEAR_LOAD)].map((c) => ({ kind: 'GEAR' as const, ref: c, step: 1, unit: '' })).filter((r) => keep(r.kind, r.ref));
  if (gear.length) sec.push({ id: 'gear', title: 'Inventar & Leitern', icon: '🪜', rows: gear });
  const chem = s.chemicals.filter((c) => c.litersRemaining > 0 || loaded('CHEM', `${c.brandId}|${c.phGroup}`)).map((c) => ({ kind: 'CHEM' as const, ref: `${c.brandId}|${c.phGroup}`, step: 5, unit: 'L' }));
  if (chem.length) sec.push({ id: 'chem', title: 'Chemie', icon: '🧴', rows: chem });
  const sup = Object.keys(s.supx?.stock ?? {}).filter((id) => isTracked(s, id) && (supStock(s, id) > 0.04 || loaded('SUP', id))).map((id) => ({ kind: 'SUP' as const, ref: id, step: 1, unit: '' }));
  if (sup.length) sec.push({ id: 'sup', title: 'Kleinteile', icon: '🧩', rows: sup });
  const ppe: Row[] = [{ kind: 'PSA', ref: 'set', step: 1, unit: '' }, ...(['ROT', 'GELB', 'BLAU', 'GRUEN'] as const).map((c) => ({ kind: 'CLOTH' as const, ref: c, step: 2, unit: '' })), { kind: 'TOOL', ref: 'kit', step: 1, unit: '' }];
  sec.push({ id: 'ppe', title: 'PSA, Tücher & Werkzeug', icon: '🦺', rows: ppe.filter((r) => r.kind === 'TOOL' || keep(r.kind, r.ref)) });
  if (isEmp) {
    const keys = s.contracts.filter((c) => c.assignedEmployeeId === empId && !c.subcontractedToPartner).map((c) => ({ kind: 'KEY' as const, ref: c.id, step: 1, unit: '' })).filter((r) => keep(r.kind, r.ref));
    if (keys.length) sec.push({ id: 'keys', title: 'Schlüssel', icon: '🔑', rows: keys });
  }
  return sec;
}

function WhereText({ s, kind, refId, hk }: { s: GameData; kind: LoadKind; refId: string; hk: string }) {
  const t = useT(); const w = whereIs(s, kind, refId).filter((x) => x.key !== hk);
  if (!w.length) return null;
  return <span className="text-slate-500"> · {w.map((x) => `${x.key.startsWith('roof:') ? t('Dach') : x.key.startsWith('veh:') ? t('Kofferraum') : t('Bei')}: ${x.label.replace(' (Dach)', '')}`).join(', ')}</span>;
}

/** Eine Zeile „im Lager“ mit Verladen-Knopf(en). */
function StockRow({ s, row, hk, vehicle, say }: { s: GameData; row: Row; hk: string; vehicle: FleetVehicle | null; say: (n: Note) => void }) {
  const t = useT(); const add = useGameStore((x) => x.addLoad); const upgrade = useGameStore((x) => x.upgradeVehicle);
  const l = labelOf(s, row.kind, row.ref); const free = freeOf(s, row.kind, row.ref); const isEmp = hk.startsWith('emp:');
  const longIt = isLongItem(row); const q = row.kind === 'CHEM' ? Math.min(row.step, Math.max(1, Math.floor(free))) : row.step;
  const go = (key: string) => { const r = add(key, { kind: row.kind, ref: row.ref, qty: q }); say({ text: trLoad(t, r.message), ok: r.ok }); };
  const noRack = !!vehicle && longIt && !hasRoofRack(vehicle);
  return (
    <li className="flex flex-wrap items-center gap-1.5 rounded-lg px-1 py-1" data-testid={`bel-row-${row.kind}-${row.ref}`}>
      <span aria-hidden className="text-base">{l.icon}</span>
      <div className="min-w-0 flex-1 basis-40"><div className="truncate text-sm">{t(l.label)}</div>
        <div className="text-[11px] text-slate-400">{t('Im Lager')}: <b>{row.kind === 'TOOL' || gearUntracked(s, row.kind) ? '∞' : `${n1(free)}${row.unit ? ` ${row.unit}` : ''}`}</b>{free <= 0 && row.kind !== 'TOOL' && <WhereText s={s} kind={row.kind} refId={row.ref} hk={hk} />}{free > 0 && <WhereText s={s} kind={row.kind} refId={row.ref} hk={hk} />}</div></div>
      <div className="flex flex-wrap items-center gap-1">
        {hk.startsWith('veh:') && longIt && vehicle && (noRack
          ? <Btn size="sm" tone="warn" data-testid={`bel-rack-${row.ref}`} onClick={() => { const r = upgrade(vehicle.id, 'DACHTRAEGER'); say({ text: trLoad(t, r.message), ok: r.ok }); }}>{`🪜 ${t('Dachträger einbauen')} · ${eur(upgradeCost(vehicle, 'DACHTRAEGER'))}`}</Btn>
          : <Btn size="sm" disabled={free <= 0} data-testid={`bel-roof-${row.ref}`} onClick={() => go(roofKey(vehicle.id))}>{`🪜 ${t('Auf das Dach')}`}</Btn>)}
        <Btn size="sm" tone="ghost" disabled={free <= 0 && row.kind !== 'TOOL'} data-testid={`bel-add-${row.kind}-${row.ref}`} onClick={() => go(hk)}>{isEmp ? `+ ${t('Ausgeben')}` : `+ ${t('Verladen')}`}</Btn>
      </div>
    </li>
  );
}

function StockSections({ s, hk, vehicle, say }: { s: GameData; hk: string; vehicle: FleetVehicle | null; say: (n: Note) => void }) {
  const t = useT(); const secs = useMemo(() => sectionsFor(s, hk, hk.startsWith('emp:')), [s, hk]);
  return (
    <div className="mt-2 space-y-1.5" data-testid="bel-stock">
      <div className="text-xs font-semibold text-slate-400">{hk.startsWith('emp:') ? `📦 ${t('Aus dem Lager ausgeben')}` : `📦 ${t('Aus dem Lager laden')}`}</div>
      {secs.map((c) => (
        <details key={c.id} className="subcard px-2 py-1" data-testid={`bel-sec-${c.id}`}>
          <summary className="min-h-[36px] cursor-pointer select-none py-1 text-sm font-medium">{c.icon} {t(c.title)} <span className="text-xs font-normal text-slate-400">({c.rows.length})</span></summary>
          {c.rows.length ? <ul className="divide-y divide-slate-700/20">{c.rows.map((r) => <StockRow key={`${r.kind}${r.ref}`} s={s} row={r} hk={hk} vehicle={vehicle} say={say} />)}</ul> : <p className="py-2 text-xs text-slate-400">{t('Nichts im Lager.')}</p>}
        </details>
      ))}
    </div>
  );
}

/** Verladene Positionen eines Trägers (− / × / Umladen). */
function LoadedList({ s, hk, say }: { s: GameData; hk: string; say: (n: Note) => void }) {
  const t = useT(); const unload = useGameStore((x) => x.unloadItem); const move = useGameStore((x) => x.moveLoad);
  const list = s.loadouts[hk] ?? [];
  if (!list.length) return <p className="py-1.5 text-xs text-slate-400" data-testid="bel-empty">{t('Noch nichts verladen.')}</p>;
  const targets = (it: LoadItem) => {
    const out: { v: string; label: string }[] = [];
    for (const v of s.fleet) { if (holderKey('veh', v.id) !== hk && !isLongItem(it)) out.push({ v: holderKey('veh', v.id), label: `🚐 ${v.modelName}` }); if (isLongItem(it) && hasRoofRack(v) && roofKey(v.id) !== hk) out.push({ v: roofKey(v.id), label: `🪜 ${v.modelName} (${t('Dach')})` }); if (isLongItem(it) && v.vehicleClass !== 'KOMBI' && holderKey('veh', v.id) !== hk) out.push({ v: holderKey('veh', v.id), label: `🚐 ${v.modelName}` }); }
    if (!isBulky(s, it)) for (const e of s.employees) if (holderKey('emp', e.id) !== hk) out.push({ v: holderKey('emp', e.id), label: `👤 ${e.name}` });
    return out;
  };
  return (
    <ul className="space-y-1" data-testid="bel-loaded">
      {list.map((it) => { const l = labelOf(s, it.kind, it.ref); const step = it.kind === 'CHEM' ? 5 : it.kind === 'CLOTH' ? 2 : 1; const tg = targets(it); return (
        <li key={`${it.kind}${it.ref}`} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-500/5 px-2 py-1" data-testid={`bel-item-${it.kind}-${it.ref}`}>
          <span aria-hidden>{l.icon}</span><span className="min-w-0 flex-1 basis-36 truncate text-sm">{t(l.label)}{it.qty !== 1 || it.kind === 'CHEM' ? <b> ×{n1(it.qty)}{it.kind === 'CHEM' ? ' L' : ''}</b> : null}</span>
          <div className="flex items-center gap-1">
            {it.qty > step && <Btn size="sm" tone="ghost" aria-label={t('Ausladen')} onClick={() => { const r = unload(hk, it.kind, it.ref, step); say({ text: trLoad(t, r.message), ok: r.ok }); }}>− {step}</Btn>}
            <Btn size="sm" tone="ghost" data-testid={`bel-off-${it.kind}-${it.ref}`} aria-label={t('Abladen')} onClick={() => { const r = unload(hk, it.kind, it.ref); say({ text: trLoad(t, r.message), ok: r.ok }); }}>×</Btn>
            {tg.length > 0 && <AppSelect aria-label="Umladen nach" className="field !w-auto !min-h-[32px] !py-0.5 text-xs" value="" onChange={(e) => { const r = move(hk, it.kind, it.ref, it.qty, e.target.value); say({ text: trLoad(t, r.message), ok: r.ok }); }}><option value="">{`→ ${t('Weitergeben')}…`}</option>{tg.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</AppSelect>}
          </div>
        </li>
      ); })}
    </ul>
  );
}

const NoteBox = ({ n }: { n: Note }) => (n ? <div role="status" data-testid="bel-note" className={`mt-2 rounded-lg px-2 py-1.5 text-xs ${n.ok ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-700'}`}>{n.ok ? '✓ ' : '⚠ '}{n.text}</div> : null);

function Zone({ title, sub, children, testid }: { title: ReactNode; sub?: ReactNode; children: ReactNode; testid: string }) {
  return <section className="subcard mt-2 p-2.5" data-testid={testid}><div className="mb-1.5 flex flex-wrap items-center justify-between gap-1"><h4 className="text-sm font-semibold">{title}</h4>{sub}</div>{children}</section>;
}

function VehicleCard({ s, v, say, note }: { s: GameData; v: FleetVehicle; say: (n: Note) => void; note: Note }) {
  const t = useT(); const auto = useGameStore((x) => x.autoLoad); const clear = useGameStore((x) => x.clearLoad); const upgrade = useGameStore((x) => x.upgradeVehicle);
  const bk = holderKey('veh', v.id); const rk = roofKey(v.id); const cap = vehicleCap(v); const u = usage(s.loadouts[bk] ?? [], s.machines); const rc = roofCap(v); const roofList = s.loadouts[rk] ?? []; const used = roofList.reduce((a, x) => a + x.qty, 0);
  const cr = crewList(s).find((c) => c.vehicleId === v.id);
  return (
    <div data-testid={`bel-veh-${v.id}`}>
      <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 truncate">🚐 {v.modelName}</b><Badge tone="sky">{t(CLASS_LABEL[v.vehicleClass])}</Badge>{cr && <Badge tone="green">👥 {cr.name}</Badge>}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Btn size="sm" data-testid="bel-auto-veh" onClick={() => { const r = auto('veh', v.id); say({ text: trLoad(t, r.message), ok: r.ok }); }}>⚡ {t('Auto-Beladung für die Schicht')}</Btn>
        <Btn size="sm" tone="ghost" data-testid="bel-clear-veh" onClick={() => { clear(bk); clear(rk); say({ text: `${v.modelName}: ${t('alles zurück ins Lager.')}`, ok: true }); }}>↩ {t('Alles ins Lager zurück')}</Btn>
      </div>
      <Zone testid="bel-roof" title={<>🪜 {t('Dach')} <span className="text-xs font-normal text-slate-400">(Dachträger)</span></>} sub={hasRoofRack(v) ? <Badge tone="green">{`${t('Dach')}: ${used} / ${rc.slots}`}</Badge> : <Badge tone="amber">{t('kein Dachträger')}</Badge>}>
        {hasRoofRack(v) ? (
          <>
            <div className="mb-1.5 flex gap-1" aria-label={t('Dach-Slots')}>{Array.from({ length: rc.slots }, (_, i) => <span key={i} className={`grid h-9 flex-1 place-items-center rounded border text-lg ${i < used ? 'border-sky-500/50 bg-sky-500/10' : 'border-dashed border-slate-500/40 text-slate-400'}`}>{i < used ? '🪜' : '＋'}</span>)}</div>
            <LoadedList s={s} hk={rk} say={say} />
          </>
        ) : (
          <div className="text-xs text-slate-500"><p>{t('Lange Leitern und Stangen passen nicht in den Laderaum – sie gehören auf einen Dachträger.')} ({ROOF_RACK[v.vehicleClass].slots} {t('Dach-Slots')})</p>
            <Btn size="sm" tone="warn" className="mt-1.5" data-testid="bel-install-rack" onClick={() => { const r = upgrade(v.id, 'DACHTRAEGER'); say({ text: trLoad(t, r.message), ok: r.ok }); }}>🪜 {t('Dachträger einbauen')} · {eur(upgradeCost(v, 'DACHTRAEGER'))}</Btn></div>
        )}
      </Zone>
      <Zone testid="bel-body" title={<>📦 {t('Laderaum')}</>} sub={<Badge tone={u.slots > cap.slots || u.kg > cap.kg ? 'red' : 'slate'}>{`${u.slots}/${trN(cap.slots, 'Slots')} · ${Math.round(u.kg)}/${cap.kg} kg`}</Badge>}>
        <Bar value={Math.min(100, (u.slots / cap.slots) * 100)} tone={u.slots > cap.slots * 0.9 ? 'amber' : 'sky'} label={t('Slots')} right={`${u.slots}/${cap.slots}`} />
        <div className="mt-1"><Bar value={Math.min(100, (u.kg / cap.kg) * 100)} tone={u.kg > cap.kg * 0.9 ? 'amber' : 'sky'} label={t('Nutzlast')} right={`${Math.round(u.kg)}/${cap.kg} kg`} /></div>
        <div className="mt-1.5"><LoadedList s={s} hk={bk} say={say} /></div>
      </Zone>
      <StockSections s={s} hk={bk} vehicle={v} say={say} />
      <NoteBox n={note} />
    </div>
  );
}

function EmployeeCard({ s, id, say, note }: { s: GameData; id: string; say: (n: Note) => void; note: Note }) {
  const t = useT(); const auto = useGameStore((x) => x.autoLoad); const clear = useGameStore((x) => x.clearLoad);
  const e = s.employees.find((x) => x.id === id); if (!e) return null;
  const hk = holderKey('emp', e.id); const cap = backpackCap(e); const u = usage(s.loadouts[hk] ?? [], s.machines); const cr = crewList(s).find((c) => c.memberIds.includes(e.id)); const veh = cr?.vehicleId ? s.fleet.find((v) => v.id === cr.vehicleId) ?? null : null;
  return (
    <div data-testid={`bel-emp-${e.id}`}>
      <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 truncate">🎒 {e.name}</b><Badge tone="slate">{e.employmentType === 'INHABER' ? t('Gründer') : t('Mitarbeiter')}</Badge>{veh && <Badge tone="sky">🚐 {veh.modelName}</Badge>}</div>
      <Zone testid="bel-pack" title={<>🎒 {t('Rucksack')}</>} sub={<Badge tone={u.slots > cap.slots || u.kg > cap.kg ? 'red' : 'slate'}>{`${u.slots}/${trN(cap.slots, 'Slots')} · ${n1(u.kg)}/${cap.kg} kg`}</Badge>}>
        <Bar value={Math.min(100, (u.slots / cap.slots) * 100)} tone={u.slots > cap.slots * 0.9 ? 'amber' : 'sky'} label={t('Slots')} right={`${u.slots}/${cap.slots}`} />
        <div className="mt-1"><Bar value={Math.min(100, (u.kg / cap.kg) * 100)} tone={u.kg > cap.kg * 0.9 ? 'amber' : 'sky'} label={t('Gewicht')} right={`${n1(u.kg)}/${cap.kg} kg`} /></div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Btn size="sm" data-testid="bel-auto-emp" onClick={() => { const r = auto('emp', e.id); say({ text: trLoad(t, r.message), ok: r.ok }); }}>⚡ {t('Rucksack für die Objekte packen')}</Btn>
          <Btn size="sm" tone="ghost" data-testid="bel-clear-emp" onClick={() => { clear(hk); say({ text: `${e.name}: ${t('alles zurück ins Lager.')}`, ok: true }); }}>↩ {t('Alles zurückgeben')}</Btn>
        </div>
        <div className="mt-1.5"><LoadedList s={s} hk={hk} say={say} /></div>
      </Zone>
      <p className="mt-1.5 text-[11px] text-slate-400">ℹ {t('Zu sperrig für den Rucksack – in das Fahrzeug oder aufs Dach laden.')}</p>
      <StockSections s={s} hk={hk} vehicle={veh} say={say} />
      <NoteBox n={note} />
    </div>
  );
}

function CrewCard({ s, id, say, note, open }: { s: GameData; id: string; say: (n: Note) => void; note: Note; open: (tab: 'veh' | 'emp', id: string) => void }) {
  const t = useT(); const auto = useGameStore((x) => x.autoLoad); const cr = crewList(s).find((c) => c.id === id); if (!cr) return null;
  const veh = cr.vehicleId ? s.fleet.find((v) => v.id === cr.vehicleId) ?? null : null; const members = cr.memberIds.map((m) => s.employees.find((e) => e.id === m)).filter((e): e is NonNullable<typeof e> => !!e);
  const contracts = s.contracts.filter((c) => !c.subcontractedToPartner && cr.memberIds.includes(c.assignedEmployeeId));
  const sts = contracts.map((c) => loadStatus(s, c.id)).filter((x): x is NonNullable<typeof x> => !!x);
  const bad = sts.filter((x) => !x.ok).length;
  return (
    <div data-testid={`bel-crew-${cr.id}`}>
      <div className="flex flex-wrap items-center gap-1.5"><b className="min-w-0 flex-1 truncate">👥 {cr.name}</b>{bad ? <Badge tone="amber">⚠ {bad}</Badge> : sts.length ? <Badge tone="green">✓ {t('komplett')}</Badge> : null}</div>
      <div className="mt-2"><Btn size="sm" data-testid="bel-auto-crew" onClick={() => { const r = auto('crew', cr.id); say({ text: trLoad(t, r.message), ok: r.ok }); }}>⚡ {t('Ganze Crew bestücken')}</Btn></div>
      <Zone testid="bel-crew-veh" title={<>🚐 {t('Fahrzeug der Crew')}</>} sub={veh ? <Btn size="sm" tone="ghost" onClick={() => open('veh', veh.id)}>{t('Öffnen')}</Btn> : undefined}>
        {veh ? (() => { const cap = vehicleCap(veh); const u = usage(s.loadouts[holderKey('veh', veh.id)] ?? [], s.machines); const ru = (s.loadouts[roofKey(veh.id)] ?? []).reduce((a, x) => a + x.qty, 0); return (
          <div className="space-y-1 text-xs"><div><b>{veh.modelName}</b> · {t('Laderaum')}: {u.slots}/{trN(cap.slots, 'Slots')} · {Math.round(u.kg)}/{cap.kg} kg</div><div>🪜 {t('Dach')}: {hasRoofRack(veh) ? `${ru}/${roofCap(veh).slots}` : t('kein Dachträger')}</div></div>); })() : <p className="text-xs text-slate-400">{t('Der Crew ist noch kein Fahrzeug zugeordnet (Fuhrpark).')}</p>}
      </Zone>
      <Zone testid="bel-crew-members" title={<>🎒 {t('Rucksäcke der Crew')}</>}>
        <ul className="space-y-1">{members.map((e) => { const c = backpackCap(e); const u = usage(s.loadouts[holderKey('emp', e.id)] ?? [], s.machines); return (
          <li key={e.id} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate">{e.name}{cr.driverId === e.id ? ` · 🚗` : ''}</span><span className="text-xs text-slate-400">{u.slots}/{trN(c.slots, 'Slots')}</span><Btn size="sm" tone="ghost" onClick={() => open('emp', e.id)}>{t('Öffnen')}</Btn></li>); })}</ul>
      </Zone>
      <Zone testid="bel-crew-jobs" title={<>📋 {t('Aufträge der Crew')}</>}>
        {sts.length ? <ul className="space-y-1.5">{sts.map((x) => { const c = s.contracts.find((y) => y.id === x.contractId)!; return (
          <li key={x.contractId} className="text-sm"><div className="flex items-center gap-1.5"><span className="min-w-0 flex-1 truncate">{c.offer.title}</span>{x.ok ? <Badge tone="green">✓</Badge> : <Badge tone="amber">⚠ {x.issues.length}</Badge>}</div>{!x.ok && <ul className="list-disc pl-5 text-xs text-amber-700">{x.issues.map((i) => <li key={i}>{trLoad(t, i)}</li>)}</ul>}</li>); })}</ul> : <p className="text-xs text-slate-400">{t('Der Crew sind noch keine Aufträge zugeteilt.')}</p>}
      </Zone>
      <NoteBox n={note} />
    </div>
  );
}

export default function BeladungCenter() {
  const t = useT(); const s = useGameStore() as unknown as GameData; const setTab = useUiStore((u) => u.setTab); const jump = useUiStore((u) => u.belJump); const clearJump = useUiStore((u) => u.clearBelJump);
  const [tab, setT] = useState<'veh' | 'emp' | 'crew'>('veh'); const [sel, setSel] = useState<Record<string, string>>({}); const [note, say] = useState<Note>(null);
  const crews = crewList(s);
  const subjects = { veh: s.fleet.map((v) => ({ id: v.id, label: v.modelName })), emp: s.employees.map((e) => ({ id: e.id, label: e.name })), crew: crews.map((c) => ({ id: c.id, label: c.name })) };
  useEffect(() => { if (jump) { setT(jump.tab); if (jump.id) setSel((p) => ({ ...p, [jump.tab]: jump.id! })); clearJump(); } }, [jump, clearJump]);
  const list = subjects[tab]; const cur = list.find((x) => x.id === sel[tab])?.id ?? list[0]?.id;
  const open = (tb: 'veh' | 'emp', id: string) => { setT(tb); setSel((p) => ({ ...p, [tb]: id })); say(null); };
  const TABS: { id: 'veh' | 'emp' | 'crew'; label: string }[] = [{ id: 'veh', label: '🚐 Fahrzeuge' }, { id: 'emp', label: '🎒 Mitarbeiter' }, { id: 'crew', label: '👥 Teams' }];
  void holderName; void checkLoad;
  return (
    <Card title={`🎒 ${t('Beladung')}`} subtitle={t('Was liegt im Lager – und wohin damit? Fahrzeug, Dach, Rucksack oder ganze Crew.')}>
      <div role="tablist" aria-label={t('Beladung')} className="mb-2 flex flex-wrap gap-1.5">
        {TABS.map((x) => <button key={x.id} role="tab" aria-selected={tab === x.id} data-testid={`bel-tab-${x.id}`} onClick={() => { setT(x.id); say(null); }} className={`min-h-[40px] rounded-lg px-3 text-sm font-medium ring-1 ${tab === x.id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-500/10 ring-slate-500/30'}`}>{t(x.label)} <span className="text-xs opacity-80">({subjects[x.id].length})</span></button>)}
      </div>
      {list.length > 1 && cur && <AppSelect aria-label={tab === 'veh' ? 'Fahrzeug wählen' : tab === 'emp' ? 'Mitarbeiter wählen' : 'Crew wählen'} className="field mb-2" value={cur} onChange={(e) => { setSel((p) => ({ ...p, [tab]: e.target.value })); say(null); }} data-testid="bel-select">{list.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</AppSelect>}
      {tab === 'veh' && (cur ? <VehicleCard key={cur} s={s} v={s.fleet.find((v) => v.id === cur)!} say={say} note={note} /> : <Empty icon="🚶">{t('Kein Fahrzeug – nur Rucksack. Schwere Geräte bleiben zu Hause. Kauf im Fuhrpark-Tab.')}<div className="mt-2"><Btn size="sm" onClick={() => setTab('buy_car')}>🚗 {t('Zum Autohaus')}</Btn></div></Empty>)}
      {tab === 'emp' && (cur ? <EmployeeCard key={cur} s={s} id={cur} say={say} note={note} /> : <Empty icon="👷">{t('Noch kein Mitarbeiter.')}</Empty>)}
      {tab === 'crew' && (cur ? <CrewCard key={cur} s={s} id={cur} say={say} note={note} open={open} /> : <Empty icon="👥"><div>{t('Noch keine Crew. Lege unter Mitarbeiter → Teams eine Crew an, dann bestückst du sie hier mit einem Klick.')}</div><div className="mt-2"><Btn size="sm" data-testid="bel-to-teams" onClick={() => setTab('teams')}>👥 {t('Zu den Teams')}</Btn></div></Empty>)}
    </Card>
  );
}
