import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useClockStore } from '../store/useClockStore';
import { useUiStore } from '../store/useUiStore';
import { useLeitUi } from '../store/useLeitUi';
import { useT } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { dueOn } from '../engine/dispatch';
import { fmtClock, DAY_START, DAY_END } from '../engine/clock';
import { dayTimelines, mapSlots, type MapSlot, type Timeline } from '../engine/mapLive';
import { Badge, Btn, Card } from './ui';
import { DispatchPanel, DistrictCard, SlotCard, UnitCard } from './LeitPanels';

/** v1.68.0: gemeinsame Daten (Tag/Minute/Slots/Tagesablauf) für Stadtplan und Diorama – eine Quelle, synchron. */
export function useLeitData(): { day: number; minute: number; slots: MapSlot[]; tls: Timeline[]; alarms: MapSlot[]; live: boolean } {
  const s = useGameStore(); const mode = useLeitUi((u) => u.mode); const scrub = useLeitUi((u) => u.scrub); const cm = useClockStore((c) => c.minute);
  const today = s.day; const day = mode === 'live' ? today : today + ((mode - (today % 7) + 7) % 7);
  const minute = mode === 'live' ? Math.max(DAY_START, Math.min(DAY_END, cm)) : scrub;
  const slots = useMemo(() => mapSlots(s, day), [s.contracts, s.offers, s.employees, s.hq, s.outposts, s.day, day]); // eslint-disable-line react-hooks/exhaustive-deps
  const tls = useMemo(() => dayTimelines(s, day), [s.contracts, s.employees, s.crews, s.fleet, s.routeOrder, s.day, day, s.setup]); // eslint-disable-line react-hooks/exhaustive-deps
  return { day, minute, slots, tls, alarms: slots.filter((x) => x.kind === 'alarm'), live: mode === 'live' };
}

const chip = (on: boolean) => `min-h-[30px] rounded-full px-2.5 text-xs ring-1 ${on ? 'bg-slate-600 text-white ring-slate-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`;

/** Dispatcher-Leiste über Stadtplan UND Diorama: Live + Mo–So, Filter, Uhr, Notfall. */
export function LeitBar() {
  const t = useT(); const s = useGameStore(); const clk = useClockStore(); const u = useLeitUi(); const { alarms, minute, live } = useLeitData();
  const today = s.day;
  const dueDots = (d: number) => { const dd = today + ((d - (today % 7) + 7) % 7); return { any: s.contracts.some((c) => dueOn(s, c, dd) && !c.subcontractedToPartner), red: dd === today && alarms.length > 0 }; };
  const filterOpts = useMemo(() => { const ids = new Set<string>(); const out: { id: string; label: string }[] = [];
    for (const c of s.contracts) { if (c.subcontractedToPartner) continue; const crew = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId) : undefined; const e = s.employees.find((x) => x.id === c.assignedEmployeeId);
      const id = crew ? `crew:${crew.id}` : e ? `emp:${e.id}` : ''; if (id && !ids.has(id)) { ids.add(id); out.push({ id, label: crew ? `🚐 ${crew.name}` : `👤 ${e!.name.split(' ')[0]}` }); } }
    return out; }, [s.contracts, s.crews, s.employees]);
  const dayBtn = (label: string, on: boolean, onClick: () => void, testid: string, dots?: ReactNode) => (
    <button key={testid} type="button" data-testid={testid} aria-pressed={on} onClick={onClick} className={`relative min-h-[34px] min-w-0 flex-1 rounded-md px-0.5 text-[0.75rem] font-semibold ring-1 ${on ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{label}{dots}</button>);
  const dot = (cls: string, right: string) => <span aria-hidden className={`absolute top-0.5 h-1.5 w-1.5 rounded-full ${cls} ${right}`} />;
  return (
    <Card title={`🧭 ${t('Leitstand')}`} subtitle={live ? t('Live · {time}', { time: fmtClock(minute) }) : `${wdShort(u.mode as number)} · ${t('Plan')} ${fmtClock(minute)}`}
      right={<div className="flex items-center gap-1">
        <Btn size="sm" tone="ghost" data-testid="clock-toggle" aria-label={clk.mode === 'PAUSE' ? t('Uhr starten') : t('Uhr anhalten')} onClick={() => clk.toggle()}>{clk.mode === 'PAUSE' ? '▶' : '⏸'}</Btn>
        <Btn size="sm" tone="ghost" data-testid="legend-toggle" aria-label={t('Legende')} aria-pressed={u.legend} onClick={() => u.toggleLegend()}>?</Btn></div>}>
      <div data-testid="leit-bar">
        <div className="mb-2 flex gap-1" data-testid="day-bar">
          {dayBtn(t('Live'), live, () => u.setMode('live'), 'mode-live')}
          {Array.from({ length: 7 }, (_, i) => { const dd = dueDots(i); return dayBtn(wdShort(i), u.mode === i, () => u.setMode(i), `wd-${i}`, <>{dd.any && dot('bg-sky-300', 'left-1')}{dd.red && dot('bg-rose-500', 'right-1')}</>); })}
        </div>
        {!live && <label className="mb-2 flex items-center gap-2 text-xs text-slate-300"><span className="w-12 shrink-0 tabular-nums">{fmtClock(u.scrub)}</span><input data-testid="scrub" type="range" min={DAY_START} max={DAY_END} step={5} value={u.scrub} onChange={(e) => u.setScrub(+e.target.value)} className="min-w-0 flex-1" aria-label={t('Uhrzeit')} /></label>}
        <div className="mb-2 flex flex-wrap gap-1" data-testid="who-filter">
          <button type="button" aria-pressed={u.who === 'all'} onClick={() => u.setWho('all')} data-testid="who-all" className={chip(u.who === 'all')}>{t('Alle')}</button>
          {filterOpts.map((f) => <button key={f.id} type="button" aria-pressed={u.who === f.id} onClick={() => u.setWho(f.id)} data-testid={`who-${f.id}`} className={`${chip(u.who === f.id)} max-w-[9rem] truncate`}>{f.label}</button>)}
        </div>
        {alarms.length > 0 && <button type="button" data-testid="alarm-quick" onClick={() => u.setSel({ t: 'dispatch', key: alarms[0].key })} className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-3 text-sm font-bold text-white ring-1 ring-rose-400"><span className="animate-pulse">🚨</span>{t('Sofort entsenden')} · {alarms.length}</button>}
        {u.legend ? <div className="mt-2 flex flex-wrap gap-1.5 text-[0.6875rem]" data-testid="legend"><Badge tone="green">● {t('läuft')}</Badge><Badge tone="red">● {t('Notdienst / Vertretung')}</Badge><Badge tone="amber">● {t('offene Anfragen')}</Badge><Badge tone="violet">● {t('Partner')}</Badge><Badge>🚐 {t('Fahrzeug')} · ● {t('zu Fuß')}</Badge></div>
          : <div className="mt-2 flex gap-3 text-[0.6875rem] text-slate-400" data-testid="legend-mini"><span><b className="text-emerald-400">●</b> {t('läuft')}</span><span><b className="text-rose-400">●</b> {t('Notfall')}</span><span><b className="text-amber-400">●</b> {t('Anfragen')}</span></div>}
      </div>
    </Card>);
}

/** Aktions-Karten (Einheit / Objekt / Stadtteil / Sofort entsenden) – für beide Ansichten identisch. */
export function LeitPanels() {
  const t = useT(); const s = useGameStore(); const setTab = useUiStore((x) => x.setTab); const u = useLeitUi(); const { day, minute, slots, tls } = useLeitData();
  const ref = useRef<HTMLDivElement>(null); const sel = u.sel;
  useEffect(() => { if (sel && ref.current) ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [sel]);
  const slotByKey = (k: string) => slots.find((x) => x.key === k);
  const slotsIn = (id: string) => slots.filter((x) => x.districtId === id);
  const close = () => u.setSel(null);
  const pick = (k: string) => { const sl = slotByKey(k); if (sl) u.setSel(sl.kind === 'alarm' ? { t: 'dispatch', key: sl.key } : { t: 'slot', key: sl.key }); };
  return (
    <div ref={ref} className="space-y-3" data-testid="leit-panels">
      {sel?.t === 'unit' && <UnitCard s={s} tl={tls.find((x) => x.unit.id === sel.id)} minute={minute} t={t} onClose={close} />}
      {sel?.t === 'dispatch' && <DispatchPanel key={sel.key} sl={slotByKey(sel.key)} s={s} day={day} minute={minute} t={t} onClose={close} setTab={setTab} />}
      {sel?.t === 'slot' && <SlotCard sl={slotByKey(sel.key)} s={s} day={day} t={t} onClose={close} setTab={setTab} />}
      {sel?.t === 'district' && <DistrictCard id={sel.id} slots={slotsIn(sel.id)} s={s} t={t} onPick={pick} onClose={close} />}
    </div>);
}
