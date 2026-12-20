import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useLeitUi } from '../store/useLeitUi';
import { useLeitData } from './LeitBar';
import { useT } from '../i18n';
import { allPlaces } from '../engine/cityBind';
import { spriteUrl, buildingSprite, type SpriteName } from './Sprite';
import { stateText } from './LeitPanels';
import { Card, Empty } from './ui';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { districtRepOf, repLevel } from '../engine/livingMarket';
import { districtOfNode, pointOn, splitSlots, unitStateAt, type MapSlot, type Timeline, type UnitState } from '../engine/mapLive';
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

type Pt = { x: number; y: number };

const Shell = ({ fullscreen, title, children }: { fullscreen: boolean; title: string; children: React.ReactNode }) => fullscreen ? <div className="h-full w-full bg-[#e6eedc] px-1 pb-2 pt-[104px]">{children}</div> : <Card title={title}>{children}</Card>;
export default function LiveLeitstand({ fullscreen = false }: { fullscreen?: boolean } = {}) {
  const t = useT(); const s = useGameStore(); const { sel, setSel, who } = useLeitUi(); const [open, setOpen] = useState<string[]>([]);
  const { day, minute, slots, tls, alarms } = useLeitData(); void alarms; void day;
  const districts = allPlaces(s.setup); const hqId = s.hq?.hqDistrictId ?? '';

  const order = useMemo(() => {
    const hqRow = districts.find((d) => d.id === hqId); const rest = districts.filter((d) => d.id !== hqId).sort((a, b) => Number(!!a.suburb) - Number(!!b.suburb) ||  (s.setup?.travelMatrix[hqId]?.[a.id] ?? 20) - (s.setup?.travelMatrix[hqId]?.[b.id] ?? 20) || (a.id < b.id ? -1 : 1));
    return hqRow ? [hqRow, ...rest] : rest;
  }, [districts, hqId, s.setup]);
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
  const slotByKey = (k: string) => slots.find((x) => x.key === k);

  const clickSlot = (sl: MapSlot) => { if (sl.kind === 'alarm') setSel({ t: 'dispatch', key: sl.key }); else setSel({ t: 'slot', key: sl.key }); };
  return (
    <div className={fullscreen ? 'h-full' : 'space-y-3'} data-testid="leitstand">
      <Shell fullscreen={fullscreen} title={`🗺 ${t('Stadtplan')}`}>
        <svg viewBox={`0 0 200 ${VBH}`} role="img" aria-label={t('Stadtplan mit Stadtteilen, Straßen und Firmensitz')} data-testid="city-map" className={fullscreen ? 'block h-full w-full' : 'block w-full rounded-xl border border-slate-300 bg-[#e6eedc]'} preserveAspectRatio="xMidYMid meet" style={{ touchAction: 'manipulation' }}>
          <rect width="200" height={VBH} fill="#e6eedc" />
          <rect x={STREET_X - 4} y="0" width="8" height={VBH} fill="#fff" opacity=".9" />
          {Array.from({ length: rows - 1 }, (_, r) => <rect key={r} x="0" y={M + (r + 1) * (TH + GAP) - GAP} width="200" height={GAP} fill="#fff" opacity=".9" />)}
          {order.map((d, i) => {
            const tile = tilePos(i); const isHq = d.id === hqId; const tint = isHq ? { fill: '#fff6d8', stroke: '#e8a21b' } : TINT[d.incomeClass] ?? TINT.BUERGERLICH; const all = slotsIn(d.id); const { shown, more } = splitSlots(all, open.includes(d.id));
            const rep = Math.round(districtRepOf(s, d.id)); const nJobs = s.contracts.filter((c) => c.offer.districtId === d.id).length; const sd = sel?.t === 'district' && sel.id === d.id;
            return (
              <g key={d.id} data-testid={`map-d-${d.id}`}>
                <rect x={tile.x} y={tile.y} width={TW} height={TH} rx="3" fill={tint.fill} stroke={sd ? '#1d4ed8' : tint.stroke} strokeWidth={sd ? 1.2 : 0.7} strokeDasharray={d.suburb ? '2.4 1.6' : undefined} data-suburb={d.suburb ? '1' : '0'} />
                <rect x={tile.x + 57} y={tile.y + 58} width={0} height={0} />
                <rect x={tile.x + 1.5} y={tile.y + 58} width={TW - 3} height={9} rx="2" fill="#cfd8e3" opacity=".7" data-testid={`lane-${d.id}`} />
                <g role="button" tabIndex={0} className="cursor-pointer" aria-label={`${d.name}: ${t('Objekte: {n}', { n: nJobs })}`} data-testid={`map-hd-${d.id}`} onClick={() => setSel({ t: 'district', id: d.id })} onKeyDown={(e) => { if (e.key === 'Enter') setSel({ t: 'district', id: d.id }); }}>
                  <rect x={tile.x + 0.5} y={tile.y + 0.5} width={TW - 1} height={HEAD} rx="2.6" fill="#fff" opacity=".72" />
                  <text x={tile.x + 3} y={tile.y + 6.4} fontSize="5.6" fontWeight="800" fill="#0f172a" data-testid={`map-lbl-${d.id}`}>{cut(d.name, 20)}</text>
                  <text x={tile.x + 3} y={tile.y + 11.8} fontSize="4.2" fill="#334155">{d.suburb ? t('Umland') : cut(t(DISTRICT_LABEL[d.incomeClass]), 11)} · {t('Objekte: {n}', { n: nJobs })}</text>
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
      </Shell>

      {!fullscreen && tls.length === 0 && !sel && <Empty icon="🛋">{t('Für diesen Tag sind keine Einsätze geplant.')}</Empty>}
      {!fullscreen && !sel && tls.length > 0 && <div className="text-center text-[0.6875rem] text-slate-500">{t('Tippe auf einen Marker, ein Objekt oder einen Stadtteil.')}</div>}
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

