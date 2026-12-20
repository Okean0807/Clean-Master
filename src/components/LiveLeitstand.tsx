import { useMemo, useState, type ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useClockStore } from '../store/useClockStore';
import { useUiStore, type TabId } from '../store/useUiStore';
import { usePlanUi } from '../store/usePlanUi';
import { useT } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { spriteUrl, buildingSprite, type SpriteName } from './Sprite';
import { Badge, Btn, Card, Empty } from './ui';
import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { districtRepOf, repLevel } from '../engine/livingMarket';
import { dueOn } from '../engine/dispatch';
import { fmtClock, DAY_START, DAY_END } from '../engine/clock';
import { nearestBase } from '../engine/outposts';
import {
  dayTimelines, dispatchCandidates, districtOfNode, emergencyKit, mapSlots, pointOn, splitSlots, unitStateAt,
  type MapSlot, type Timeline, type UnitState,
} from '../engine/mapLive';
import type { GameData } from '../types/state';


/** v1.67.0 Live-Leitstand: Stadtplan als Dispatcher-Pult (feste 2×3-Kacheln, dynamische Slots, Live-Marker, Notfall-Entsendung). */
const REP_FILL = { WARM: '#15803d', NEUTRAL: '#475569', KALT: '#b91c1c' } as const;
const TINT: Record<string, { fill: string; stroke: string }> = {
  LUXUS: { fill: '#efe6fa', stroke: '#a78bda' }, GEHOBEN: { fill: '#e2edfc', stroke: '#7aa7e6' }, BUERGERLICH: { fill: '#e4f3e4', stroke: '#74b87a' },
  ARBEITER: { fill: '#fcf1d6', stroke: '#e0b24a' }, BRENNPUNKT: { fill: '#fbe6e6', stroke: '#e07a7a' },
};
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

/* Geometrie (viewBox-Einheiten): 2 Spalten, Rand 4, Straße in der Mitte (x = 100). Kachel: Kopf 0–14, Slots 15–54, Fahrspur 58–68. */
const M = 4, TW = 92, TH = 70, GAP = 8, STREET_X = 100, HEAD = 14, CW = 28, CH = 19, LANE = 64;
const tilePos = (i: number) => ({ x: M + (i % 2) * (TW + GAP), y: M + Math.floor(i / 2) * (TH + GAP) });
const cellPos = (t: { x: number; y: number }, k: number) => ({ x: t.x + 2 + (k % 3) * (CW + 2), y: t.y + HEAD + 2 + Math.floor(k / 3) * (CH + 1.5) });

type Sel = { t: 'district'; id: string } | { t: 'slot'; key: string } | { t: 'unit'; id: string } | { t: 'dispatch'; key: string } | null;
type Pt = { x: number; y: number };

function stateText(t: (d: string, v?: Record<string, string | number>) => string, s: GameData, st: UnitState): string {
  const name = (id?: string) => s.contracts.find((c) => c.id === id)?.offer.title ?? '';
  if (st.status === 'driving') return t('Unterwegs · {n} min', { n: st.minutesLeft });
  if (st.status === 'returning') return t('Rückfahrt · {n} min', { n: st.minutesLeft });
  if (st.status === 'working') return t('Reinigt: {name} · {p} %', { name: name(st.contractId), p: st.progress });
  if (st.status === 'waiting') return t('Pause · {n} min', { n: st.minutesLeft });
  return t('Frei an der Basis');
}

export default function LiveLeitstand({ onDiorama }: { onDiorama?: (v: boolean) => void }) {
  const t = useT(); const s = useGameStore(); const setTab = useUiStore((u) => u.setTab);
  const clk = useClockStore(); const [mode, setMode] = useState<'live' | number>('live'); const [scrub, setScrub] = useState(8 * 60);
  const [sel, setSel] = useState<Sel>(null); const [who, setWho] = useState('all'); const [legend, setLegend] = useState(false); const [open, setOpen] = useState<string[]>([]);
  void onDiorama;
  const today = s.day; const day = mode === 'live' ? today : today + ((mode - (today % 7) + 7) % 7);
  const minute = mode === 'live' ? Math.max(DAY_START, Math.min(DAY_END, clk.minute)) : scrub;
  const districts = s.setup?.districts ?? []; const hqId = s.hq?.hqDistrictId ?? '';

  const order = useMemo(() => {
    const hqRow = districts.find((d) => d.id === hqId); const rest = districts.filter((d) => d.id !== hqId).sort((a, b) => (s.setup?.travelMatrix[hqId]?.[a.id] ?? 20) - (s.setup?.travelMatrix[hqId]?.[b.id] ?? 20) || (a.id < b.id ? -1 : 1));
    return hqRow ? [hqRow, ...rest] : rest;
  }, [districts, hqId, s.setup]);
  const slots = useMemo(() => mapSlots(s, day), [s.contracts, s.offers, s.employees, s.hq, s.outposts, s.day, day]);
  const tls = useMemo(() => dayTimelines(s, day), [s.contracts, s.employees, s.crews, s.fleet, s.routeOrder, s.day, day, s.setup]);
  const alarms = slots.filter((x) => x.kind === 'alarm');
  const rows = Math.ceil(order.length / 2); const VBH = M * 2 + rows * (TH + GAP) - GAP;
  const slotsIn = (id: string) => slots.filter((x) => x.districtId === id);

  /* Zellposition jedes (sichtbaren) Slots; versteckte Slots liegen im „+N“-Feld */
  const place = useMemo(() => {
    const m = new Map<string, { tile: Pt; cell: Pt; k: number }>(); const more = new Map<string, { cell: Pt; n: number; k: number }>();
    order.forEach((d, i) => { const tile = tilePos(i); const { shown, more: n } = splitSlots(slotsIn(d.id), open.includes(d.id));
      shown.forEach((sl, k) => m.set(sl.key, { tile, cell: cellPos(tile, k), k })); if (n) { more.set(d.id, { cell: cellPos(tile, shown.length), n, k: shown.length }); slotsIn(d.id).slice(shown.length).forEach((sl) => m.set(sl.key, { tile, cell: cellPos(tile, shown.length), k: shown.length })); } });
    return { m, more };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, slots, open]);
  const lanePt = (node: string): Pt => {
    const d = districtOfNode(s, node); const key = node.startsWith('b:') ? `b:${d}` : `c:${node.slice(2)}`; const p = place.m.get(key);
    if (p) return { x: p.cell.x + CW / 2, y: p.tile.y + LANE };
    const i = order.findIndex((x) => x.id === d); const tile = tilePos(Math.max(0, i)); return { x: tile.x + TW / 2, y: tile.y + LANE };
  };
  const route = (a: string, b: string): Pt[] => { const A = lanePt(a), B = lanePt(b); if (Math.abs(A.y - B.y) < 0.5) return [A, B]; return [A, { x: STREET_X, y: A.y }, { x: STREET_X, y: B.y }, B]; };

  const posOf = (tl: Timeline, st: UnitState): Pt => (st.status === 'driving' || st.status === 'returning') ? pointOn(route(st.from, st.to), st.t) : lanePt(st.status === 'idle' || st.status === 'waiting' ? st.from : st.from || `b:${tl.base}`);
  const units = tls.filter((x) => who === 'all' || x.unit.id === who);
  const dueDots = (d: number) => { const dd = today + ((d - (today % 7) + 7) % 7); return { any: s.contracts.some((c) => dueOn(s, c, dd) && !c.subcontractedToPartner), red: dd === today && alarms.length > 0 }; };
  const filterOpts = useMemo(() => { const ids = new Set<string>(); const out: { id: string; label: string }[] = [];
    for (const c of s.contracts) { if (c.subcontractedToPartner) continue; const crew = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId) : undefined; const e = s.employees.find((x) => x.id === c.assignedEmployeeId);
      const id = crew ? `crew:${crew.id}` : e ? `emp:${e.id}` : ''; if (id && !ids.has(id)) { ids.add(id); out.push({ id, label: crew ? `🚐 ${crew.name}` : `👤 ${e!.name.split(' ')[0]}` }); } }
    return out; }, [s.contracts, s.crews, s.employees]);
  const slotByKey = (k: string) => slots.find((x) => x.key === k);

  const clickSlot = (sl: MapSlot) => { if (sl.kind === 'alarm') setSel({ t: 'dispatch', key: sl.key }); else setSel({ t: 'slot', key: sl.key }); };
  const dayBtn = (label: string, on: boolean, onClick: () => void, testid: string, dots?: ReactNode) => (
    <button key={testid} type="button" data-testid={testid} aria-pressed={on} onClick={onClick} className={`relative min-h-[34px] min-w-0 flex-1 rounded-md px-0.5 text-[0.75rem] font-semibold ring-1 ${on ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{label}{dots}</button>);
  const dot = (cls: string, right: string) => <span aria-hidden className={`absolute top-0.5 h-1.5 w-1.5 rounded-full ${cls} ${right}`} />;

  return (
    <div className="space-y-3" data-testid="leitstand">
      <Card title={`🗺 ${t('Stadtplan')}`} subtitle={mode === 'live' ? t('Live · {time}', { time: fmtClock(minute) }) : `${wdShort(day % 7)} · ${t('Plan')} ${fmtClock(minute)}`}
        right={<div className="flex items-center gap-1">
          <Btn size="sm" tone="ghost" data-testid="clock-toggle" aria-label={clk.mode === 'PAUSE' ? t('Uhr starten') : t('Uhr anhalten')} onClick={() => clk.toggle()}>{clk.mode === 'PAUSE' ? '▶' : '⏸'}</Btn>
          <Btn size="sm" tone="ghost" data-testid="legend-toggle" aria-label={t('Legende')} aria-pressed={legend} onClick={() => setLegend(!legend)}>?</Btn></div>}>
        <div className="mb-2 flex gap-1" data-testid="day-bar">
          {dayBtn(t('Live'), mode === 'live', () => setMode('live'), 'mode-live')}
          {Array.from({ length: 7 }, (_, i) => { const dd = dueDots(i); return dayBtn(wdShort(i), mode === i, () => setMode(i), `wd-${i}`, <>{dd.any && dot('bg-sky-300', 'left-1')}{dd.red && dot('bg-rose-500', 'right-1')}</>); })}
        </div>
        {mode !== 'live' && <label className="mb-2 flex items-center gap-2 text-xs text-slate-300"><span className="w-12 shrink-0 tabular-nums">{fmtClock(scrub)}</span><input data-testid="scrub" type="range" min={DAY_START} max={DAY_END} step={5} value={scrub} onChange={(e) => setScrub(+e.target.value)} className="min-w-0 flex-1" aria-label={t('Uhrzeit')} /></label>}
        <div className="mb-2 flex flex-wrap gap-1" data-testid="who-filter">
          <button type="button" aria-pressed={who === 'all'} onClick={() => setWho('all')} data-testid="who-all" className={`min-h-[30px] rounded-full px-2.5 text-xs ring-1 ${who === 'all' ? 'bg-slate-600 text-white ring-slate-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{t('Alle')}</button>
          {filterOpts.map((f) => <button key={f.id} type="button" aria-pressed={who === f.id} onClick={() => setWho(f.id)} data-testid={`who-${f.id}`} className={`min-h-[30px] max-w-[9rem] truncate rounded-full px-2.5 text-xs ring-1 ${who === f.id ? 'bg-slate-600 text-white ring-slate-400' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{f.label}</button>)}
        </div>
        {alarms.length > 0 && <button type="button" data-testid="alarm-quick" onClick={() => setSel({ t: 'dispatch', key: alarms[0].key })} className="mb-2 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-3 text-sm font-bold text-white ring-1 ring-rose-400"><span className="animate-pulse">🚨</span>{t('Sofort entsenden')} · {alarms.length}</button>}
        {legend && <div className="mb-2 flex flex-wrap gap-1.5 text-[0.6875rem]" data-testid="legend"><Badge tone="green">● {t('läuft')}</Badge><Badge tone="red">● {t('Notdienst / Vertretung')}</Badge><Badge tone="amber">● {t('offene Anfragen')}</Badge><Badge tone="violet">● {t('Partner')}</Badge><Badge>🚐 {t('Fahrzeug')} · ● {t('zu Fuß')}</Badge></div>}
        {!legend && <div className="mb-1.5 flex gap-3 text-[0.6875rem] text-slate-400" data-testid="legend-mini"><span><b className="text-emerald-400">●</b> {t('läuft')}</span><span><b className="text-rose-400">●</b> {t('Notfall')}</span><span><b className="text-amber-400">●</b> {t('Anfragen')}</span></div>}

        <svg viewBox={`0 0 200 ${VBH}`} role="img" aria-label={t('Stadtplan mit Stadtteilen, Straßen und Firmensitz')} data-testid="city-map" className="block w-full rounded-xl border border-slate-300 bg-[#e6eedc]" style={{ touchAction: 'manipulation' }}>
          <rect width="200" height={VBH} fill="#e6eedc" />
          <rect x={STREET_X - 4} y="0" width="8" height={VBH} fill="#fff" opacity=".9" />
          {Array.from({ length: rows - 1 }, (_, r) => <rect key={r} x="0" y={M + (r + 1) * (TH + GAP) - GAP} width="200" height={GAP} fill="#fff" opacity=".9" />)}
          {order.map((d, i) => {
            const tile = tilePos(i); const isHq = d.id === hqId; const tint = isHq ? { fill: '#fff6d8', stroke: '#e8a21b' } : TINT[d.incomeClass] ?? TINT.BUERGERLICH; const all = slotsIn(d.id); const { shown, more } = splitSlots(all, open.includes(d.id));
            const rep = Math.round(districtRepOf(s, d.id)); const nJobs = s.contracts.filter((c) => c.offer.districtId === d.id).length; const sd = sel?.t === 'district' && sel.id === d.id;
            return (
              <g key={d.id} data-testid={`map-d-${d.id}`}>
                <rect x={tile.x} y={tile.y} width={TW} height={TH} rx="3" fill={tint.fill} stroke={sd ? '#1d4ed8' : tint.stroke} strokeWidth={sd ? 1.2 : 0.7} />
                <rect x={tile.x + 57} y={tile.y + 58} width={0} height={0} />
                <rect x={tile.x + 1.5} y={tile.y + 58} width={TW - 3} height={9} rx="2" fill="#cfd8e3" opacity=".7" data-testid={`lane-${d.id}`} />
                <g role="button" tabIndex={0} className="cursor-pointer" aria-label={`${d.name}: ${t('Objekte: {n}', { n: nJobs })}`} data-testid={`map-hd-${d.id}`} onClick={() => setSel({ t: 'district', id: d.id })} onKeyDown={(e) => { if (e.key === 'Enter') setSel({ t: 'district', id: d.id }); }}>
                  <rect x={tile.x + 0.5} y={tile.y + 0.5} width={TW - 1} height={HEAD} rx="2.6" fill="#fff" opacity=".72" />
                  <text x={tile.x + 3} y={tile.y + 6.4} fontSize="5.6" fontWeight="800" fill="#0f172a" data-testid={`map-lbl-${d.id}`}>{cut(d.name, 20)}</text>
                  <text x={tile.x + 3} y={tile.y + 11.8} fontSize="4.2" fill="#334155">{cut(t(DISTRICT_LABEL[d.incomeClass]), 11)} · {t('Objekte: {n}', { n: nJobs })}</text>
                  <text x={tile.x + TW - 3} y={tile.y + 11.8} textAnchor="end" fontSize="4.4" fontWeight="800" fill={REP_FILL[repLevel(rep)]} data-testid={`rep-${d.id}`}>{t('Ruf')} {rep}</text>
                </g>
                {shown.map((sl, k) => <SlotCell key={sl.key} sl={sl} pos={cellPos(tile, k)} s={s} dim={who !== 'all' && sl.kind === 'job' && !tls.some((x) => x.unit.id === who && x.stops.some((p) => p.contractId === sl.contractId))} selected={(sel?.t === 'slot' || sel?.t === 'dispatch') && sel.key === sl.key} onClick={() => clickSlot(sl)} t={t} premise={s.hq?.premiseType ?? 'HOMEOFFICE_GARAGE'} hq={isHq} />)}
                {more > 0 && <g role="button" tabIndex={0} className="cursor-pointer" data-testid={`more-${d.id}`} aria-label={`+${more}`} onClick={() => { setOpen(open.includes(d.id) ? open.filter((x) => x !== d.id) : [...open, d.id]); setSel({ t: 'district', id: d.id }); }}>
                  <rect x={cellPos(tile, shown.length).x} y={cellPos(tile, shown.length).y} width={CW} height={CH} rx="2.4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth=".5" />
                  <text x={cellPos(tile, shown.length).x + CW / 2} y={cellPos(tile, shown.length).y + 11.5} textAnchor="middle" fontSize="8" fontWeight="800" fill="#334155">+{more}</text></g>}
              </g>);
          })}
          {/* geplante Wege der gewählten Einheit */}
          {units.filter((x) => who !== 'all').map((tl) => <g key={`r-${tl.unit.id}`} data-testid="route-lines">{tl.segs.filter((g) => g.kind === 'travel').map((g, i) => <polyline key={i} points={route(g.from, g.to).map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={tl.unit.color} strokeWidth="1" strokeDasharray="2.4 1.6" opacity=".8" strokeLinecap="round" />)}</g>)}
          {/* Live-Marker */}
          {(() => { const info = units.map((tl) => { const st = unitStateAt(tl, minute); return { tl, st, p: posOf(tl, st), moving: st.status === 'driving' || st.status === 'returning' }; });
            const grp = new Map<string, number>(); info.forEach((u) => { if (!u.moving) { const k = `${Math.round(u.p.x)},${Math.round(u.p.y)}`; grp.set(k, (grp.get(k) ?? 0) + 1); } }); const seen = new Map<string, number>();
            return info.map(({ tl, st, p, moving }) => { const k = `${Math.round(p.x)},${Math.round(p.y)}`; const n = grp.get(k) ?? 1; const i = seen.get(k) ?? 0; if (!moving) seen.set(k, i + 1); const off = moving ? 0 : (i - (n - 1) / 2) * 7.4; const car = !!tl.unit.vehicle;
            return (
              <g key={tl.unit.id} data-testid={`unit-${tl.unit.id}`} data-status={st.status} role="button" tabIndex={0} className="cursor-pointer" aria-label={`${tl.unit.label}: ${stateText(t, s, st)}`} onClick={() => setSel({ t: 'unit', id: tl.unit.id })} onKeyDown={(e) => { if (e.key === 'Enter') setSel({ t: 'unit', id: tl.unit.id }); }}
                style={{ transform: `translate(${p.x + off}px, ${p.y}px)`, transition: 'transform .35s linear' }}>
                {car ? <rect x="-5.2" y="-3.4" width="10.4" height="6.8" rx="1.8" fill={tl.unit.color} stroke="#fff" strokeWidth=".7" /> : <circle r="3.6" fill={tl.unit.color} stroke="#fff" strokeWidth=".7" />}
                <text y="1.3" textAnchor="middle" fontSize="3.6" fontWeight="800" fill="#fff">{tl.unit.short}</text>
                {st.status === 'working' && <g><rect x="-5" y="4.2" width="10" height="1.6" rx=".8" fill="#fff" stroke="#94a3b8" strokeWidth=".2" /><rect x="-5" y="4.2" width={10 * st.progress / 100} height="1.6" rx=".8" fill="#16a34a" data-testid="work-progress" /></g>}
              </g>); }); })()}
        </svg>
      </Card>

      {sel?.t === 'unit' && <UnitCard s={s} tl={tls.find((x) => x.unit.id === sel.id)} minute={minute} t={t} onClose={() => setSel(null)} />}
      {sel?.t === 'dispatch' && <DispatchPanel key={sel.key} sl={slotByKey(sel.key)} s={s} day={day} minute={minute} t={t} onClose={() => setSel(null)} setTab={setTab} />}
      {sel?.t === 'slot' && <SlotCard sl={slotByKey(sel.key)} s={s} day={day} t={t} onClose={() => setSel(null)} setTab={setTab} />}
      {sel?.t === 'district' && <DistrictCard id={sel.id} slots={slotsIn(sel.id)} s={s} t={t} onPick={(k) => { const sl = slotByKey(k); if (sl) clickSlot(sl); }} onClose={() => setSel(null)} />}
      {tls.length === 0 && !sel && <Empty icon="🛋">{t('Für diesen Tag sind keine Einsätze geplant.')}</Empty>}
      {!sel && tls.length > 0 && <div className="text-center text-[0.6875rem] text-slate-500">{t('Tippe auf einen Marker, ein Objekt oder einen Stadtteil.')}</div>}
    </div>
  );
}

function SlotCell({ sl, pos, s, dim, selected, onClick, t, premise, hq }: { sl: MapSlot; pos: Pt; s: GameData; dim: boolean; selected: boolean; onClick: () => void; t: (d: string, v?: Record<string, string | number>) => string; premise: string; hq: boolean }) {
  const red = sl.kind === 'alarm'; const orange = sl.kind === 'offers';
  const stroke = red ? '#e11d48' : orange ? '#f59e0b' : sl.partner ? '#8b5cf6' : sl.hot ? '#0284c7' : '#cbd5e1';
  const img = sl.kind === 'base' ? spriteUrl(hq ? HQ_BY_PREMISE[premise] ?? 'hq_1_garage' : 'hq_1_garage') : sl.serviceType ? spriteUrl(buildingSprite(sl.serviceType, sl.seed ?? '', sl.clientName)) : '';
  const label = sl.kind === 'base' ? t(sl.title === 'Firmensitz' ? 'Sitz' : sl.title) : orange ? t('Anfragen') : sl.alarm === 'VERTRETUNG' ? t('Vertretung') : sl.alarm === 'NOTDIENST' ? t('Notfall') : sl.title;
  const aria = `${label}${sl.alarm ? ` – ${t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}` : ''}`;
  void s;
  return (
    <g role="button" tabIndex={0} className="cursor-pointer" opacity={dim ? 0.35 : sl.kind === 'job' && !sl.hot ? 0.85 : 1} aria-label={aria} data-testid={`slot-${sl.key.replace(':', '-')}`} data-kind={sl.kind} data-alarm={sl.alarm ?? ''} onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}>
      <rect x={pos.x} y={pos.y} width={CW} height={CH} rx="2.4" fill={orange ? '#fff1d6' : red ? '#ffe4e8' : '#fff'} stroke={selected ? '#1d4ed8' : stroke} strokeWidth={selected ? 1.2 : red ? 1 : sl.hot ? 0.9 : 0.5} className={red ? 'animate-pulse' : undefined} />
      {orange ? <text x={pos.x + CW / 2} y={pos.y + 9.6} textAnchor="middle" fontSize="7" fontWeight="800" fill="#b45309">✉ {sl.count}</text>
        : img ? <image href={img} x={pos.x + CW / 2 - 6} y={pos.y + 0.8} width="12" height="12" /> : null}
      <text x={pos.x + CW / 2} y={pos.y + CH - 2.2} textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#1e293b">{cut(label, 8)}</text>
      {red && <g><circle cx={pos.x + CW - 2.6} cy={pos.y + 2.6} r="2.5" fill="#e11d48" stroke="#fff" strokeWidth=".4" /><text x={pos.x + CW - 2.6} y={pos.y + 4} textAnchor="middle" fontSize="3.6" fontWeight="800" fill="#fff">!</text></g>}
      {sl.kind === 'job' && !sl.partner && <circle cx={pos.x + 2.8} cy={pos.y + 2.8} r="1.4" fill={sl.hot ? '#10b981' : '#94a3b8'} stroke="#fff" strokeWidth=".3" />}
    </g>
  );
}

const Close = ({ onClose, t }: { onClose: () => void; t: (d: string) => string }) => <Btn size="sm" tone="ghost" onClick={onClose} data-testid="panel-close" aria-label={t('Schließen')}>✕</Btn>;
type T = (d: string, v?: Record<string, string | number>) => string;

function UnitCard({ s, tl, minute, t, onClose }: { s: GameData; tl?: Timeline; minute: number; t: T; onClose: () => void }) {
  const move = useGameStore((g) => g.moveStop);
  if (!tl) return null; const st = unitStateAt(tl, minute);
  return (
    <Card title={`${tl.unit.crewId ? '🚐' : '👤'} ${tl.unit.label}`} right={<Close onClose={onClose} t={t} />} tone="sky">
      <div className="flex flex-wrap items-center gap-1.5 text-sm" data-testid="unit-card"><Badge tone={st.status === 'working' ? 'green' : st.status === 'idle' ? 'slate' : 'sky'}>{stateText(t, s, st)}</Badge>{tl.unit.vehicle && <Badge>🚐 {tl.unit.vehicle}</Badge>}</div>
      <ol className="mt-2 space-y-1.5">
        {tl.stops.map((p, i) => { const c = s.contracts.find((x) => x.id === p.contractId); if (!c) return null; const sameSlotPrev = i > 0 && tl.stops[i - 1].slot === p.slot; const sameSlotNext = i < tl.stops.length - 1 && tl.stops[i + 1].slot === p.slot;
          return (<li key={p.contractId} className="subcard flex items-center gap-2 p-2 text-sm"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-600 text-xs font-bold text-white">{i + 1}</span>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{fmtClock(p.start)}–{fmtClock(p.end)} · {s.setup?.districts.find((d) => d.id === p.districtId)?.name}</div></div>
            {(sameSlotPrev || sameSlotNext) && <div className="flex gap-1"><Btn size="sm" tone="ghost" aria-label={t('Früher')} disabled={!sameSlotPrev} data-testid={`stop-up-${i}`} onClick={() => move(p.contractId, -1)}>▲</Btn><Btn size="sm" tone="ghost" aria-label={t('Später')} disabled={!sameSlotNext} data-testid={`stop-down-${i}`} onClick={() => move(p.contractId, 1)}>▼</Btn></div>}</li>); })}
        <li className="px-2 text-[0.6875rem] text-slate-500">↩ {t('Rückfahrt zur Basis')}: {fmtClock(tl.segs[tl.segs.length - 1]?.t0 ?? DAY_START)}–{fmtClock(tl.segs[tl.segs.length - 1]?.t1 ?? DAY_START)}</li>
      </ol>
    </Card>);
}

function SlotCard({ sl, s, day, t, onClose, setTab }: { sl?: MapSlot; s: GameData; day: number; t: T; onClose: () => void; setTab: (x: TabId) => void }) {
  const openOffer = useUiStore((u) => u.openOffer); const openPlanner = usePlanUi((u) => u.openPlanner);
  if (!sl) return null; const c = sl.contractId ? s.contracts.find((x) => x.id === sl.contractId) : undefined; const d = s.setup?.districts.find((x) => x.id === sl.districtId)?.name ?? '';
  if (sl.kind === 'offers') return (
    <Card title={`✉ ${t('Offene Anfragen')} · ${d}`} right={<Close onClose={onClose} t={t} />} tone="amber"><ul className="space-y-1.5">{(sl.offerIds ?? []).map((id) => { const o = s.offers.find((x) => x.id === id); if (!o) return null; return <li key={id} className="subcard flex items-center gap-2 p-2 text-sm"><span className="min-w-0 flex-1 truncate">{o.title}</span><Btn size="sm" data-testid={`open-offer-${id}`} onClick={() => { setTab('offers'); openOffer(id); }}>{t('Angebot öffnen')}</Btn></li>; })}</ul></Card>);
  if (sl.kind === 'base') return <Card title={`🏠 ${t(sl.title)} · ${d}`} right={<Close onClose={onClose} t={t} />}><div className="text-sm text-slate-300">{t('Hier starten und enden alle Touren.')}</div></Card>;
  if (!c) return null;
  return (
    <Card title={`🏢 ${c.offer.title}`} subtitle={`${c.offer.clientName} · ${d}`} right={<Close onClose={onClose} t={t} />}>
      <div className="flex flex-wrap gap-1.5 text-xs"><Badge tone={sl.hot ? 'green' : 'slate'}>{sl.hot ? t('Einsatz am gewählten Tag') : t('Heute kein Einsatz')}</Badge>{sl.partner && <Badge tone="violet">{t('Partner')}</Badge>}<Badge>{Math.round(c.satisfaction)} %</Badge></div>
      <div className="mt-2"><Btn size="sm" data-testid="open-planner" onClick={() => { openPlanner({ contractId: c.id, day }); setTab('cal'); }}>{t('Im Planer öffnen')}</Btn></div>
    </Card>);
}

function DistrictCard({ id, slots, s, t, onPick, onClose }: { id: string; slots: MapSlot[]; s: GameData; t: T; onPick: (k: string) => void; onClose: () => void }) {
  const d = s.setup?.districts.find((x) => x.id === id); if (!d) return null;
  return (
    <div data-testid="district-card"><Card title={`📍 ${d.name}${id === s.hq?.hqDistrictId ? ` (${t('Firmensitz')})` : ''}`} right={<Close onClose={onClose} t={t} />}>
      {slots.length === 0 ? <Empty icon="🏘">{t('Hier gibt es noch keine Objekte.')}</Empty> : <ul className="space-y-1.5">{slots.map((sl) => <li key={sl.key}><button type="button" onClick={() => onPick(sl.key)} className={`subcard flex min-h-[40px] w-full items-center gap-2 p-2 text-left text-sm ${sl.kind === 'alarm' ? '!border-rose-600' : ''}`}><span className="min-w-0 flex-1 truncate">{sl.kind === 'offers' ? `✉ ${sl.count} ${t('Anfragen')}` : sl.kind === 'base' ? `🏠 ${t(sl.title)}` : sl.title}</span>{sl.alarm && <Badge tone="red">{t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}</Badge>}</button></li>)}</ul>}
    </Card></div>);
}

function DispatchPanel({ sl, s, day, minute, t, onClose, setTab }: { sl?: MapSlot; s: GameData; day: number; minute: number; t: T; onClose: () => void; setTab: (x: TabId) => void }) {
  const [msg, setMsg] = useState<string | null>(null); const openOffer = useUiStore((u) => u.openOffer);
  const cands = useMemo(() => (sl ? dispatchCandidates(s, { contractId: sl.contractId, districtId: sl.districtId, day, minute }) : []), [sl, s, day, minute]);
  if (!sl) return null; const kit = emergencyKit(s); const dn = s.setup?.districts.find((x) => x.id === sl.districtId)?.name ?? '';
  const apply = (empId: string, takeOver: boolean) => {
    if (!sl.contractId) return;
    const r = useGameStore.getState().emergencyAssign(sl.contractId, day, empId, takeOver);
    if (r.ok) { notify(t(r.message), true); setMsg(null); onClose(); } else setMsg(t(r.message));
  };
  const etaText = (c: (typeof cands)[number]) => c.etaMin === 0 ? t('{n} min — schon im Stadtteil', { n: 0 }) : c.origin === 'base' ? t('{n} min — von der Basis', { n: c.etaMin }) : t('{n} min — aus {d}', { n: c.etaMin, d: s.setup?.districts.find((x) => x.id === c.fromDistrict)?.name ?? '' });
  void nearestBase;
  return (
    <Card title={`🚨 ${t('Sofort entsenden')} · ${sl.title}`} subtitle={`${dn} · ${t(sl.alarm === 'VERTRETUNG' ? 'Vertretung nötig' : 'Notdienst')}`} right={<Close onClose={onClose} t={t} />} tone="red">
      <div className="mb-2 flex flex-wrap gap-1.5 text-[0.6875rem]" data-testid="kit"><Badge tone={kit.psa > 0 ? 'green' : 'amber'}>🦺 PSA {kit.psa > 0 ? `✓ ${kit.psa}` : '✗'}</Badge><Badge tone={kit.chemL > 0 ? 'green' : 'amber'}>🧪 {t('Chemie')} {kit.chemL} l</Badge></div>
      {sl.offerId && <div className="mb-2 rounded-lg bg-amber-500/10 p-2 text-xs text-amber-200">{t('Diese Notdienst-Anfrage ist noch nicht angenommen. Nimm sie zuerst an, danach kannst du hier eine Person entsenden.')}<div className="mt-1.5"><Btn size="sm" data-testid="open-nd-offer" onClick={() => { setTab('offers'); openOffer(sl.offerId!); }}>{t('Angebot öffnen')}</Btn></div></div>}
      <ul className="space-y-1.5" data-testid="dispatch-list">
        {cands.map((c) => (
          <li key={c.emp.id} className={`subcard flex flex-wrap items-center gap-2 p-2 text-sm ${c.err && !/schon bei/.test(c.err) ? 'opacity-50' : ''}`} data-testid={`cand-${c.emp.id}`}>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.emp.name}</div><div className="text-[0.6875rem] text-slate-400" data-testid="cand-eta">{etaText(c)}</div>
              <div className="mt-0.5 flex flex-wrap gap-1 text-[0.625rem]"><Badge tone={c.fresh >= 60 ? 'green' : c.fresh >= 35 ? 'amber' : 'red'}>{t('Frische')} {c.fresh} %</Badge>{c.err && !/schon bei/.test(c.err) ? <Badge tone="red">{t(c.err)}</Badge> : c.free ? <Badge tone="green">{t('frei')}</Badge> : <Badge tone="amber">{t('im Einsatz')}</Badge>}</div></div>
            {sl.contractId && (!c.err || /schon bei/.test(c.err ?? '')) && (c.free && !c.err
              ? <Btn size="sm" data-testid={`dispatch-${c.emp.id}`} onClick={() => apply(c.emp.id, false)}>{t('Einsetzen')}</Btn>
              : <Btn size="sm" tone="ghost" data-testid={`dispatch-${c.emp.id}`} onClick={() => confirmThen({ title: t('Von anderem Einsatz abziehen?'), lines: [t('{n} ist gerade eingeplant ({job}). Der bisherige Einsatz wird, wenn möglich, an eine freie Ersatzperson übergeben.', { n: c.emp.name, job: c.busyWith ?? '' })], okLabel: t('Hierher abziehen') }, () => apply(c.emp.id, true))}>{t('Hierher abziehen')}</Btn>)}
          </li>))}
      </ul>
      {msg && <div className="mt-2 rounded-lg bg-rose-950/60 p-2 text-xs text-rose-200" data-testid="dispatch-msg">{msg}</div>}
    </Card>);
}
