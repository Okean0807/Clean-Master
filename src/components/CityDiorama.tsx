import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useLeitUi } from '../store/useLeitUi';
import { useT } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { fmtClock, DAY_START, DAY_END } from '../engine/clock';
import type { MapSlot, Timeline } from '../engine/mapLive';
import {
  CELL, GAP, HALF, LABEL_FONT, labelCenter, PLOT_SIZE, ROWS, assignLots, boxesOverlap, buildRoadGraph, cellLots, hashStr, isoPt, labelBox, placeDistricts, roadRoute, rowY0, unitPose, worldBounds, worldH, worldW,
  type CellPos, type Lot, type P2, type RoadGraph,
} from '../engine/dioramaRoad';
import { spriteUrl, buildingSprite, type SpriteName } from './Sprite';
import { useLeitData } from './LeitBar';

/**
 * v1.68.0 Diorama: große isometrische Stadt (reines SVG) mit echtem Straßengraphen, Kamera (Ziehen/Zoomen/Gesamtansicht/Fokus),
 * Routen entlang der Straßen und lebenden Fahrzeugen. Gleiche Dispatcher-Leiste/Karten wie der Stadtplan (`useLeitUi`).
 */
export interface DioLayout { id: string; name: string; x: number; y: number; isHq: boolean; isBranch?: boolean }
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };
interface Look { ground: string; edge: string; walls: string[]; roofs: string[]; kinds: [string, number][] }
const LOOK: Record<string, Look> = {
  LUXUS: { ground: '#c6e3ac', edge: '#8bbf6f', walls: ['#f4ece0', '#ece2d2', '#f1e6df', '#e8e4d6'], roofs: ['#b4553d', '#a34a35', '#8f5b3b'], kinds: [['villa', 0.55], ['garden', 0.85], ['house', 1]] },
  GEHOBEN: { ground: '#d9e5c4', edge: '#a9c58c', walls: ['#e9d9c0', '#e0cfb4', '#ead9cb', '#d9cdb8'], roofs: ['#9b4f3b', '#8a5a46', '#7a4b3a'], kinds: [['house', 0.3], ['blockL', 0.8], ['garden', 1]] },
  BUERGERLICH: { ground: '#d2dcc1', edge: '#a8bb97', walls: ['#d6dde6', '#cdd5de', '#e2dccb', '#c9d2c8'], roofs: ['#8b97a6', '#7d8896', '#a0a7b0'], kinds: [['office', 0.35], ['house', 0.65], ['block', 0.9], ['park', 1]] },
  ARBEITER: { ground: '#d8d1bc', edge: '#b9b095', walls: ['#b9a592', '#a99684', '#c0b19a', '#9fa3a8'], roofs: ['#77716b', '#6a655f', '#84796c'], kinds: [['block', 0.35], ['ware', 0.7], ['yard', 0.85], ['house', 1]] },
  BRENNPUNKT: { ground: '#c7c8c9', edge: '#9a9ca0', walls: ['#8f949c', '#7d838c', '#a0a0a0', '#6f7580'], roofs: ['#4b5058', '#5a5f68', '#3f444c'], kinds: [['tower', 0.5], ['block', 0.8], ['ware', 0.9], ['yard', 1]] },
};
const shade = (hex: string, f: number): string => { const n = parseInt(hex.slice(1), 16); const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))); return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('')}`; };
const pts = (a: P2[]) => a.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
const P = (x: number, y: number, z = 0) => isoPt(x, y, z);
const quad = (x0: number, y0: number, x1: number, y1: number, z = 0) => pts([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]);
const rnd = (key: string, salt = 0) => (hashStr(key + '#' + salt) % 10000) / 10000;

function Box({ x, y, w, d, h, wall, roof, gable, windows }: { x: number; y: number; w: number; d: number; h: number; wall: string; roof: string; gable?: boolean; windows?: boolean }) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2;
  const L = pts([P(x0, y1), P(x1, y1), P(x1, y1, h), P(x0, y1, h)]); const R = pts([P(x1, y0), P(x1, y1), P(x1, y1, h), P(x1, y0, h)]);
  const win = windows ? [0.3, 0.55, 0.8].map((k) => <polyline key={k} points={pts([P(x0 + 1, y1, h * k), P(x1 - 1, y1, h * k)])} stroke="#fff" strokeOpacity=".5" strokeWidth="1.3" strokeDasharray="1.6 1.6" fill="none" />) : null;
  if (gable) { const r = d * 0.36; const ridge0 = P(x0, y, h + r), ridge1 = P(x1, y, h + r);
    return <g><polygon points={L} fill={wall} /><polygon points={`${R} ${pts([P(x1, y0, h), P(x1, y, h + r), P(x1, y1, h)])}`} fill={shade(wall, 0.78)} />
      <polygon points={pts([P(x0, y1, h), P(x1, y1, h), { x: ridge1.x, y: ridge1.y }, { x: ridge0.x, y: ridge0.y }])} fill={roof} /><polygon points={pts([P(x0, y1, h), P(x0, y0, h), ridge0])} fill={shade(wall, 0.9)} /></g>; }
  return <g><polygon points={L} fill={wall} /><polygon points={R} fill={shade(wall, 0.78)} /><polygon points={quad(x0, y0, x1, y1, h)} fill={roof} />{win}</g>;
}
const Tree = ({ x, y, s = 1, c = '#4f9a4a' }: { x: number; y: number; s?: number; c?: string }) => { const b = P(x, y), t = P(x, y, 7 * s); return <g><ellipse cx={b.x} cy={b.y + 0.6} rx={3.6 * s} ry={1.7 * s} fill="#000" opacity=".14" /><line x1={b.x} y1={b.y} x2={t.x} y2={t.y + 1} stroke="#6b4b2e" strokeWidth={1.1 * s} /><circle cx={t.x} cy={t.y - 1} r={4.4 * s} fill={c} /><circle cx={t.x - 1.3 * s} cy={t.y - 2.3 * s} r={2.5 * s} fill={shade(c, 1.18)} opacity=".8" /></g>; };

type Item = { depth: number; el: ReactNode };
function bgBuilding(cell: CellPos, cls: string, lot: Lot): Item[] {
  const lk = LOOK[cls] ?? LOOK.BUERGERLICH; const key = `${cell.id}/${lot.id}`; const r = rnd(key); const kind = (lk.kinds.find(([, p]) => r < p) ?? lk.kinds[lk.kinds.length - 1])[0];
  const wall = lk.walls[hashStr(key) % lk.walls.length]; const roof = lk.roofs[hashStr(key + 'r') % lk.roofs.length]; const x = lot.x, y = lot.y; const dp = x + y; const o: Item[] = [];
  const add = (el: ReactNode, d = dp) => o.push({ depth: d, el: <g key={`${key}-${o.length}`}>{el}</g> });
  const j = (k: number) => (rnd(key, k) - 0.5) * 1.6;
  switch (kind) {
    case 'villa': add(<Box x={x + j(1)} y={y + j(2)} w={10} d={9} h={5 + rnd(key, 3) * 2} wall={wall} roof={roof} gable />); add(<Tree x={x + 5} y={y + 5} s={0.9} />, dp + 4); break;
    case 'house': add(<Box x={x} y={y} w={9} d={8} h={5 + rnd(key, 3) * 1.5} wall={wall} roof={roof} gable />); break;
    case 'blockL': add(<Box x={x} y={y} w={12} d={11} h={11 + rnd(key, 3) * 4} wall={wall} roof={roof} gable windows />); break;
    case 'block': add(<Box x={x} y={y} w={12} d={12} h={14 + rnd(key, 3) * 8} wall={wall} roof={shade(roof, 1.08)} windows />); break;
    case 'office': add(<Box x={x} y={y} w={12} d={11} h={22 + rnd(key, 3) * 10} wall="#aec4d8" roof="#8fa6bb" windows />); break;
    case 'tower': add(<Box x={x} y={y} w={10} d={10} h={30 + rnd(key, 3) * 16} wall={wall} roof={roof} windows />); break;
    case 'ware': add(<Box x={x} y={y} w={14} d={11} h={7 + rnd(key, 3) * 2} wall={wall} roof={shade(roof, 1.15)} />); break;
    case 'yard': add(<polygon points={quad(x - 7, y - 7, x + 7, y + 7)} fill="#bdb6a4" />, dp - 3); add(<Box x={x - 3} y={y - 2} w={6} d={3} h={3} wall="#c0603f" roof="#a24d30" />, dp); add(<Box x={x + 3} y={y + 3} w={6} d={3} h={3} wall="#3f7fb0" roof="#336a96" />, dp + 2); break;
    case 'garden': add(<polygon points={quad(x - 7, y - 7, x + 7, y + 7)} fill="#a9d68f" />, dp - 3); add(<Tree x={x - 3} y={y - 2} />, dp - 1); add(<Tree x={x + 3} y={y + 3} s={0.85} c="#5aa650" />, dp + 2); break;
    default: add(<polygon points={quad(x - 7, y - 7, x + 7, y + 7)} fill="#9fd08a" />, dp - 3); add(<ellipse cx={P(x + 2, y + 2).x} cy={P(x + 2, y + 2).y} rx="5" ry="2.6" fill="#7cc0e0" />, dp - 2); add(<Tree x={x - 4} y={y - 3} />, dp - 1); add(<Tree x={x - 3} y={y + 4} s={0.8} />, dp + 1);
  }
  return o;
}

/** Statische Welt: Boden, Stadtteil-Flächen, Fluss, Straßen mit Markierung, Brücken, Randbäume. */
const GroundLayer = memo(function GroundLayer({ cols, cells, clsOf }: { cols: number; cells: CellPos[]; clsOf: Record<string, string> }) {
  const W = worldW(cols), H = worldH(); const out: ReactNode[] = [];
  const BIG = 520; const riverY0 = CELL, riverY1 = CELL + GAP;
  out.push(<polygon key="land" points={quad(-BIG, -BIG, W + BIG, H + BIG)} fill="#bfdca4" />);
  out.push(<polygon key="water" points={quad(-BIG, riverY0, W + BIG, riverY1)} fill="#7cc4e6" />);
  out.push(<polygon key="bank1" points={quad(-BIG, riverY0 - 3, W + BIG, riverY0)} fill="#d9d2b4" />, <polygon key="bank2" points={quad(-BIG, riverY1, W + BIG, riverY1 + 3)} fill="#d9d2b4" />);
  for (let i = -6; i < cols * 4 + 6; i++) { const x = i * 40 + (i % 2) * 9; out.push(<polyline key={`rp${i}`} points={pts([P(x, riverY0 + 12), P(x + 14, riverY0 + 12 + (i % 3))])} stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" fill="none" />, <polyline key={`rq${i}`} points={pts([P(x + 20, riverY0 + 30), P(x + 32, riverY0 + 30)])} stroke="#fff" strokeOpacity=".4" strokeWidth="1" fill="none" />); }
  for (const c of cells) { const lk = LOOK[clsOf[c.id]] ?? LOOK.BUERGERLICH;
    out.push(<polygon key={`g${c.id}`} points={quad(c.x0, c.y0, c.x0 + CELL, c.y0 + CELL)} fill={lk.ground} stroke={lk.edge} strokeWidth="1.2" data-cell={c.id} />); }
  // Straßen
  const road = (key: string, x0: number, y0: number, x1: number, y1: number, hw: number, fill = '#6f7683') => {
    const horiz = y0 === y1; const q = horiz ? quad(x0, y0 - hw, x1, y0 + hw) : quad(x0 - hw, y0, x0 + hw, y1);
    out.push(<polygon key={`${key}w`} points={horiz ? quad(x0, y0 - hw - 1.6, x1, y0 + hw + 1.6) : quad(x0 - hw - 1.6, y0, x0 + hw + 1.6, y1)} fill="#e7e2d3" />, <polygon key={key} points={q} fill={fill} />,
      <polyline key={`${key}m`} points={pts([P(x0, y0), P(x1, y1)])} stroke="#f5f1d8" strokeWidth="1.1" strokeDasharray="5 4" fill="none" opacity=".9" />);
  };
  for (let r = 0; r < ROWS; r++) for (const y of [rowY0(r), rowY0(r) + CELL]) road(`hy${r}-${y}`, 0, y, W, y, 4.6);
  for (let c = 0; c <= cols; c++) for (let r = 0; r < ROWS; r++) road(`vx${c}-${r}`, c * CELL, rowY0(r), c * CELL, rowY0(r) + CELL, 4.6);
  for (const c of cells) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x1 = c.cx + dx * HALF, y1 = c.cy + dy * HALF; road(`s${c.id}-${dx}${dy}`, Math.min(c.cx, x1), Math.min(c.cy, y1), Math.max(c.cx, x1), Math.max(c.cy, y1), 3, '#7a808b'); }
    out.push(<polygon key={`pl${c.id}`} points={quad(c.cx - 6, c.cy - 6, c.cx + 6, c.cy + 6)} fill="#757c88" />);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -2; k <= 2; k++) { const px = c.cx + dx * 8.4, py = c.cy + dy * 8.4; const a = dx ? [px - 0.7, py + k * 1.1 - 0.4, px + 0.7, py + k * 1.1 + 0.4] : [px + k * 1.1 - 0.4, py - 0.7, px + k * 1.1 + 0.4, py + 0.7]; out.push(<polygon key={`z${c.id}${dx}${dy}${k}`} points={quad(a[0], a[1], a[2], a[3])} fill="#f4f4f4" opacity=".9" />); } }
  // Brücken
  for (let c = 0; c <= cols; c++) { const x = c * CELL; out.push(<polygon key={`br${c}`} points={quad(x - 6.4, riverY0 - 1, x + 6.4, riverY1 + 1)} fill="#8a8f98" stroke="#5f6570" strokeWidth=".8" />, <polygon key={`brd${c}`} points={quad(x - 4.6, riverY0 - 1, x + 4.6, riverY1 + 1)} fill="#6f7683" />,
    <polyline key={`brl${c}`} points={pts([P(x - 6.4, riverY0, 2.4), P(x - 6.4, riverY1, 2.4)])} stroke="#e8edf3" strokeWidth="1.3" fill="none" />, <polyline key={`brr${c}`} points={pts([P(x + 6.4, riverY0, 2.4), P(x + 6.4, riverY1, 2.4)])} stroke="#e8edf3" strokeWidth="1.3" fill="none" />,
    <polyline key={`brm${c}`} points={pts([P(x, riverY0), P(x, riverY1)])} stroke="#f5f1d8" strokeWidth="1" strokeDasharray="4 3" fill="none" />); }
  // Randbäume / Wald außerhalb der Stadt
  const trees: Item[] = [];
  for (let i = 0; i < 150; i++) { const a = rnd('ot' + i), b = rnd('ot' + i, 1); const x = -150 + a * (W + 300), y = -150 + b * (H + 300); const inCity = x > -14 && x < W + 14 && y > -14 && y < H + 14; const inRiver = y > riverY0 - 6 && y < riverY1 + 6; if (inCity || inRiver) continue; trees.push({ depth: x + y, el: <Tree key={`ot${i}`} x={x} y={y} s={0.9 + rnd('ot' + i, 2) * 0.7} c={['#4f9a4a', '#5aa650', '#3f8a46'][i % 3]} /> }); }
  trees.sort((a, b) => a.depth - b.depth);
  return <g>{out}{trees.map((t) => t.el)}</g>;
});

type Place = { cell: CellPos; lot: Lot };
const CarShape = memo(function CarShape({ color, ang, car, label, working }: { color: string; ang: number; car: boolean; label: string; working: boolean }) {
  return (
    <g>
      <ellipse cx="0" cy="1.5" rx={car ? 10 : 5} ry={car ? 4 : 2.4} fill="#000" opacity=".22" />
      {car ? <g transform={`rotate(${ang})`}><rect x="-8.5" y="-3.6" width="17" height="7.2" rx="2.6" fill={color} stroke="#fff" strokeWidth=".9" /><rect x="-1.5" y="-2.8" width="6" height="5.6" rx="1.4" fill="#e0f2fe" opacity=".9" /></g>
        : <g><rect x="-2.6" y="-6" width="5.2" height="8" rx="2.4" fill={color} stroke="#fff" strokeWidth=".8" /><circle cx="0" cy="-8.4" r="2.6" fill="#f5d0a9" stroke="#fff" strokeWidth=".6" /></g>}
      <g transform="translate(0,-13)"><circle r="6.4" fill={color} stroke="#fff" strokeWidth="1" /><text y="2.3" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#fff">{label}</text></g>
      {working && <circle cx="9" cy="-13" r="2.2" fill="#22c55e" stroke="#fff" strokeWidth=".6" />}
    </g>);
});

export function CityDiorama({ layout, fullscreen = false }: { layout: DioLayout[]; fullscreen?: boolean }) {
  const t = useT(); const s = useGameStore(); const { sel, setSel, who } = useLeitUi(); const { day, minute, slots, tls, alarms, live } = useLeitData();
  const mode = useLeitUi((u) => u.mode);
  const { cols, cells } = useMemo(() => placeDistricts(layout), [layout]);
  const g: RoadGraph = useMemo(() => buildRoadGraph(cols), [cols]);
  const clsOf = useMemo(() => Object.fromEntries((s.setup?.districts ?? []).map((d) => [d.id, d.incomeClass])) as Record<string, string>, [s.setup]);
  const nameOf = useMemo(() => Object.fromEntries(layout.map((l) => [l.id, l])) as Record<string, DioLayout>, [layout]);
  const cellById = useMemo(() => new Map(cells.map((c) => [c.id, c])), [cells]);
  const premise = s.hq?.premiseType ?? 'HOMEOFFICE_GARAGE'; const hqId = s.hq?.hqDistrictId ?? '';

  /* Grundstücke */
  const place = useMemo(() => {
    const m = new Map<string, Place>(); const taken = new Map<string, Set<string>>();
    for (const c of cells) { const keys = slots.filter((x) => x.districtId === c.id).map((x) => x.key); const am = assignLots(c, keys); taken.set(c.id, new Set([...am.values()].map((l) => l.id))); am.forEach((lot, k) => m.set(k, { cell: c, lot })); }
    return { m, taken };
  }, [cells, slots]);
  const nodeOf = useCallback((n: string): string => { const k = n.startsWith('b:') ? n : `c:${n.slice(2)}`; const p = place.m.get(k); if (p) return p.lot.door; const d = n.startsWith('b:') ? n.slice(2) : s.contracts.find((c) => c.id === n.slice(2))?.offer.districtId ?? hqId; const c = cellById.get(d) ?? cells[0]; return c ? `c:${c.col}:${c.row}` : ''; }, [place, s.contracts, hqId, cellById, cells]);
  const lotPos = (key: string): P2 | null => { const p = place.m.get(key); return p ? { x: p.lot.x, y: p.lot.y } : null; };

  /* Stadtobjekte (nach Tiefe sortiert) */
  const items = useMemo(() => {
    const all: Item[] = [];
    for (const c of cells) {
      const cls = clsOf[c.id] ?? 'BUERGERLICH'; const { lots, base, plazas } = cellLots(c); const used = place.taken.get(c.id) ?? new Set<string>();
      for (const l of lots) if (!used.has(l.id)) all.push(...bgBuilding(c, cls, l).map((it) => ({ depth: it.depth, el: <g key={`bg-${c.id}-${l.id}-${it.depth}`} data-cell={c.id}>{it.el}</g> })));
      if (!used.has('base')) all.push({ depth: base.x + base.y, el: <g key={`pb${c.id}`} data-cell={c.id}><polygon points={quad(base.x - 6, base.y - 6, base.x + 6, base.y + 6)} fill="#c9c4b0" /></g> });
      plazas.forEach((p, i) => all.push({ depth: p.x + p.y - 3, el: <g key={`pz${c.id}${i}`} data-cell={c.id}><polygon points={quad(p.x - 6, p.y - 6, p.x + 6, p.y + 6)} fill="#b6d79b" /><Tree x={p.x} y={p.y} s={0.8} /></g> }));
    }
    for (const sl of slots) {
      const p = place.m.get(sl.key); if (!p) continue; const { lot } = p; const base = sl.kind === 'base'; const o = lot.x + lot.y;
      if (sl.kind === 'offers') { all.push(...bgBuilding(p.cell, clsOf[p.cell.id] ?? 'BUERGERLICH', lot).map((it) => ({ depth: it.depth, el: <g key={`of-${sl.key}-${it.depth}`} data-slot={sl.key}>{it.el}</g> }))); continue; }
      const img = base ? spriteUrl(HQ_BY_PREMISE[premise] ?? 'hq_1_garage') : sl.serviceType ? spriteUrl(buildingSprite(sl.serviceType, sl.seed ?? '', sl.clientName)) : '';
      const pos = P(lot.x, lot.y); const sz = base ? 40 : 34;
      all.push({ depth: o + 3, el: <g key={`sp${sl.key}`} data-slot={sl.kind === 'base' ? undefined : sl.key} data-base={sl.kind === 'base' ? sl.key : undefined} opacity={sl.kind === 'job' && !sl.hot ? 0.88 : 1}><polygon points={quad(lot.x - 7.5, lot.y - 7.5, lot.x + 7.5, lot.y + 7.5)} fill={base ? '#fdecb5' : sl.alarm ? '#fecdd3' : sl.hot ? '#bbf7d0' : '#e5e7eb'} stroke={base ? '#e8a21b' : sl.alarm ? '#e11d48' : sl.hot ? '#16a34a' : '#cbd5e1'} strokeWidth="1.2" />
        {img && <image href={img} x={pos.x - sz / 2} y={pos.y + 7 - sz} width={sz} height={sz} style={sl.hot || base || sl.alarm ? { filter: `drop-shadow(0 0 3px ${base ? '#f5b324' : sl.alarm ? '#e11d48' : '#22c55e'})` } : undefined} />}</g> });
    }
    return all.sort((a, b) => a.depth - b.depth);
  }, [cells, clsOf, place, slots, premise]);

  /* Kamera */
  const box = useRef<HTMLDivElement>(null); const [size, setSize] = useState({ w: 340, h: 320 });
  const b = useMemo(() => worldBounds(cols), [cols]);
  const fitZ = Math.min(size.w / (b.x1 - b.x0), size.h / (b.y1 - b.y0)); const zMin = fitZ * 0.85, zMax = Math.max(fitZ * 7, 3.2);
  const fitCam = useCallback(() => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, z: fitZ }), [b, fitZ]);
  const [cam, setCam] = useState({ x: 0, y: 0, z: 0.5 }); const [anim, setAnim] = useState(false); const touched = useRef(false);
  useEffect(() => { const el = box.current; if (!el) return; const read = () => setSize({ w: Math.max(200, el.clientWidth), h: Math.max(200, el.clientHeight) }); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { if (!touched.current) { setAnim(false); setCam(fitCam()); } }, [fitCam]);
  const clampCam = useCallback((c: { x: number; y: number; z: number }) => { const z = Math.max(zMin, Math.min(zMax, c.z)); return { z, x: Math.max(b.x0, Math.min(b.x1, c.x)), y: Math.max(b.y0, Math.min(b.y1, c.y)) }; }, [zMin, zMax, b]);
  const go = useCallback((c: { x: number; y: number; z: number }, animate = true) => { touched.current = true; setAnim(animate); setCam(clampCam(c)); }, [clampCam]);
  const zoomBy = (f: number) => go({ ...cam, z: cam.z * f });
  const fit = () => { touched.current = false; setAnim(true); setCam(fitCam()); };
  const zoomBox = (pts2: P2[], padPx = 44, maxZ = 3) => { const sp = pts2.map((p) => P(p.x, p.y)); const x0 = Math.min(...sp.map((p) => p.x)), x1 = Math.max(...sp.map((p) => p.x)), y0 = Math.min(...sp.map((p) => p.y)) - 20, y1 = Math.max(...sp.map((p) => p.y)); const z = Math.min(maxZ, (size.w - padPx * 2) / Math.max(40, x1 - x0), (size.h - padPx * 2) / Math.max(40, y1 - y0)); go({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z }); };

  /* v1.69.0: Auswahl → Kamera fährt sanft zum Objekt; sichtbarer Bereich = Karte minus Schublade (Objekt bleibt darüber/daneben sichtbar) */
  const visCenter = useCallback((): { vx: number; vy: number } => {
    let vx = size.w / 2, vy = size.h / 2; const el = box.current; const sh = document.querySelector('[data-testid="map-sheet"]'); if (!el || !sh) return { vx, vy };
    const cr = el.getBoundingClientRect(); const sr = sh.getBoundingClientRect(); const top = fullscreen ? 100 : 0;
    if (sr.left > cr.left + cr.width * 0.4) vx = Math.max(60, sr.left - cr.left) / 2; else if (sr.top > cr.top + 40) { const bottom = Math.max(top + 120, Math.min(cr.height, sr.top - cr.top)); vy = top + (bottom - top) / 2; }
    return { vx, vy };
  }, [size, fullscreen]);
  const focusPoint = useCallback((pt: P2, z?: number) => { const q = P(pt.x, pt.y, 10); const zz = Math.max(0.01, Math.min(zMax, z ?? Math.max(cam.z, Math.min(2.8, fitZ * 2.6)))); const { vx, vy } = visCenter(); go({ x: q.x - (vx - size.w / 2) / zz, y: q.y - (vy - size.h / 2) / zz, z: zz }); }, [cam.z, fitZ, zMax, visCenter, size, go]);
  const selId = sel ? JSON.stringify(sel) : '';
  useEffect(() => {
    if (!sel) return; const h = window.setTimeout(() => {
      if (sel.t === 'slot' || sel.t === 'dispatch') { const p = lotPos(sel.key); if (p) focusPoint(p); }
      else if (sel.t === 'unit') { const q = posOfUnit.get(sel.id); if (q) focusPoint(q); }
      else if (sel.t === 'district') { const c = cellById.get(sel.id); if (c) focusPoint({ x: c.cx, y: c.cy }, Math.min(zMax, Math.max(fitZ * 2, 1.6))); }
    }, 70); return () => window.clearTimeout(h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selId]);
  const onWorld = (e: React.MouseEvent) => {
    if (moved.current) return; const el = (e.target as Element).closest('[data-slot],[data-base],[data-cell]'); if (!el) return;
    const sk = el.getAttribute('data-slot') ?? el.getAttribute('data-base'); const sl = sk ? slots.find((x) => x.key === sk) : undefined;
    if (sl) { setSel(sl.kind === 'alarm' ? { t: 'dispatch', key: sl.key } : { t: 'slot', key: sl.key }); return; }
    const cid = el.getAttribute('data-cell'); if (cid) setSel({ t: 'district', id: cid });
  };

  /* Routen */
  const showUnits = tls.filter((x) => who === 'all' || x.unit.id === who);
  const selUnit = sel?.t === 'unit' ? sel.id : who !== 'all' ? who : '';
  const routeOf = useCallback((tl: Timeline): { pts: P2[]; legs: { pts: P2[]; min: number; from: string; to: string }[]; stops: { n: number; key: string }[] } => {
    const legs = tl.segs.filter((x) => x.kind === 'travel').map((x) => ({ pts: roadRoute(g, nodeOf(x.from), nodeOf(x.to)), min: Math.round(x.t1 - x.t0), from: x.from, to: x.to }));
    return { pts: legs.flatMap((l) => l.pts), legs, stops: tl.stops.map((p, i) => ({ n: i + 1, key: `c:${p.contractId}` })) };
  }, [g, nodeOf]);
  const routes = useMemo(() => showUnits.map((tl) => ({ tl, ...routeOf(tl) })), [showUnits, routeOf]); // eslint-disable-line react-hooks/exhaustive-deps

  const focus = () => {
    const u = selUnit ? tls.find((x) => x.unit.id === selUnit) : undefined;
    if (u) { const r = routeOf(u); const pp = [...r.pts, ...u.stops.map((p) => lotPos(`c:${p.contractId}`)).filter((p): p is P2 => !!p)]; if (pp.length) { zoomBox(pp); return; } }
    const a = alarms[0]; const ap = a ? lotPos(a.key) : null; if (ap) { zoomBox([ap, { x: ap.x + 30, y: ap.y + 30 }, { x: ap.x - 30, y: ap.y - 30 }], 40, 2.6); return; }
    const mv = tls.map((tl) => ({ tl, p: unitPose(g, nodeOf, tl, minute) })).find((x) => x.p.moving); if (mv) { zoomBox([mv.p, { x: mv.p.x + 40, y: mv.p.y + 40 }, { x: mv.p.x - 40, y: mv.p.y - 40 }], 40, 2.6); return; }
    const h = lotPos(`b:${hqId}`); if (h) zoomBox([h, { x: h.x + 40, y: h.y + 40 }, { x: h.x - 40, y: h.y - 40 }], 40, 2.4); else fit();
  };
  const focusCell = (c: CellPos) => zoomBox([{ x: c.x0, y: c.y0 }, { x: c.x0 + CELL, y: c.y0 }, { x: c.x0, y: c.y0 + CELL }, { x: c.x0 + CELL, y: c.y0 + CELL }], 20, 2.2);

  /* Gesten */
  const ptrs = useRef(new Map<number, P2>()); const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean; d0: number; z0: number } | null>(null); const moved = useRef(false);
  const onDown = (e: React.PointerEvent) => { ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = false; if (ptrs.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, d0: 0, z0: cam.z }; else { const [a, c2] = [...ptrs.current.values()]; drag.current = { x: 0, y: 0, cx: cam.x, cy: cam.y, moved: true, d0: Math.hypot(a.x - c2.x, a.y - c2.y), z0: cam.z }; } };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || !ptrs.current.has(e.pointerId)) return; ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size >= 2) { const [a, c2] = [...ptrs.current.values()]; moved.current = true; const dist = Math.hypot(a.x - c2.x, a.y - c2.y); if (d.d0 > 0) go({ ...cam, z: d.z0 * dist / d.d0 }, false); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 5) { d.moved = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ok */ } }
    if (d.moved) { moved.current = true; go({ x: d.cx - dx / cam.z, y: d.cy - dy / cam.z, z: cam.z }, false); }
  };
  const onUp = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); if (ptrs.current.size === 0) { drag.current = null; setTimeout(() => { moved.current = false; }, 0); } };
  const onWheel = (e: React.WheelEvent) => { e.preventDefault(); go({ ...cam, z: cam.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15) }, false); };
  const tap = (fn: () => void) => () => { if (!moved.current) fn(); };

  /* Maßstab für gleichbleibend große Pins/Beschriftungen */
  const kPin = Math.max(0.45, Math.min(3, 20 / (22 * cam.z))); const kLab = Math.min(1.15, 11 / (LABEL_FONT * cam.z));
  const tx = size.w / 2 - cam.x * cam.z, ty = size.h / 2 - cam.y * cam.z;
  const night = Math.max(0, Math.min(0.2, minute < 330 ? (330 - minute) / 150 : minute > 1170 ? (minute - 1170) / 500 : 0));
  const dim = (key: string, sl?: MapSlot) => who !== 'all' && sl?.kind === 'job' && !tls.some((x) => x.unit.id === who && x.stops.some((p) => `c:${p.contractId}` === key));
  const selKey = sel?.t === 'slot' || sel?.t === 'dispatch' ? sel.key : '';
  const posOfUnit = useMemo(() => new Map<string, ReturnType<typeof unitPose>>(), []); posOfUnit.clear();
  const poses = tls.filter((x) => who === 'all' || x.unit.id === who).map((tl) => { const p = unitPose(g, nodeOf, tl, minute); posOfUnit.set(tl.unit.id, p); return { tl, p }; });
  const parkIdx = new Map<string, number>(); const parkN = new Map<string, number>(); poses.forEach(({ p }) => { if (!p.moving) parkN.set(p.node, (parkN.get(p.node) ?? 0) + 1); });
  const stopsToShow = who !== 'all' || routes.length <= 2 || !!selUnit;

  return (
    <div className={fullscreen ? 'h-full' : 'space-y-2'} data-testid="dio-wrap">
      <div ref={box} data-testid="city-diorama" data-z={cam.z.toFixed(2)} data-fit={fitZ.toFixed(2)} data-cx={Math.round(cam.x)} data-cy={Math.round(cam.y)} className={`relative w-full touch-none select-none overflow-hidden bg-[#bfdca4] ${fullscreen ? 'h-full' : 'rounded-xl border border-slate-700'}`} data-sheet={sel ? 'open' : 'closed'} style={fullscreen ? undefined : { aspectRatio: '1 / 0.9', maxHeight: '72vh', minHeight: 320 }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        <svg width={size.w} height={size.h} className="absolute inset-0 block" role="img" aria-label={t('Diorama: isometrische Stadt mit Straßen, Objekten und Fahrzeugen')}>
          <rect width={size.w} height={size.h} fill="#bfdca4" />
          <g data-testid="dio-world" style={{ transform: `translate(${tx}px, ${ty}px) scale(${cam.z})`, transformOrigin: '0 0', transition: anim ? 'transform .55s cubic-bezier(.22,.7,.2,1)' : 'none' }}>
            <g onClick={onWorld} data-testid="dio-ground"><GroundLayer cols={cols} cells={cells} clsOf={clsOf} />
            {items.map((i) => i.el)}</g>
            {/* Routen entlang der Straßen */}
            {routes.map(({ tl, legs }) => { const isSel = !selUnit || selUnit === tl.unit.id; return (
              <g key={`rt-${tl.unit.id}`} data-testid={`dio-route-${tl.unit.id}`} opacity={isSel ? 1 : 0.35} pointerEvents="none">
                {legs.map((l, i) => l.pts.length > 1 && <g key={i}><polyline points={pts(l.pts.map((p) => P(p.x, p.y)))} fill="none" stroke="#fff" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" opacity=".85" /><polyline points={pts(l.pts.map((p) => P(p.x, p.y)))} fill="none" stroke={tl.unit.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="7 6" className="dio-flow" /></g>)}
              </g>); })}
            {/* Stadtteil-Beschriftung */}
            {cells.map((c) => { const lay = nameOf[c.id]; if (!lay) return null; const cls = clsOf[c.id] ?? 'BUERGERLICH'; const n = s.contracts.filter((x) => x.offer.districtId === c.id).length; const sub = `${t(DISTRICT_LABEL[cls as keyof typeof DISTRICT_LABEL] ?? '')} · ${t('Objekte: {n}', { n })}`; const lb = labelBox(c, (lay.isHq ? '★ ' : '') + lay.name, sub); const on = sel?.t === 'district' && sel.id === c.id; const ctr = labelCenter(c);
              const go2 = tap(() => { setSel({ t: 'district', id: c.id }); });
              return <g key={`lb${c.id}`} role="button" tabIndex={0} className="cursor-pointer" data-testid={`dio-d-${c.id}`} aria-label={`${lay.name}: ${t('Objekte: {n}', { n })}`} onClick={go2} onKeyDown={(e) => { if (e.key === 'Enter') go2(); }} transform={`translate(${ctr.x},${ctr.y}) scale(${kLab})`}>
                <rect x={-lb.w / 2} y={-lb.h / 2} width={lb.w} height={lb.h} rx="9" fill="#fff" fillOpacity=".92" stroke={on ? '#1d4ed8' : lay.isHq ? '#e8a21b' : (LOOK[cls] ?? LOOK.BUERGERLICH).edge} strokeWidth={on ? 3 : 2} data-testid={`dio-lbl-${c.id}`} />
                <text y="-3" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">{(lay.isHq ? '★ ' : '') + (lay.name.length > 18 ? lay.name.slice(0, 17) + '…' : lay.name)}</text>
                <text y="12" textAnchor="middle" fontSize="11.5" fill="#334155">{sub}</text></g>; })}
            {/* Fahrzeuge / Fußgänger */}
            {poses.map(({ tl, p }) => { const q = P(p.x, p.y); const i = parkIdx.get(p.node) ?? 0; if (!p.moving) parkIdx.set(p.node, i + 1); const n = parkN.get(p.node) ?? 1; const off = p.moving ? 0 : (i - (n - 1) / 2) * 9; const isSel = selUnit === tl.unit.id; const car = !!tl.unit.vehicle;
              const lp = p.status === 'working' ? lotPos(`c:${tl.stops.find((x) => minute >= x.start && minute < x.end)?.contractId ?? ''}`) : null; const pr = lp ? P(lp.x, lp.y, 40) : null;
              return (
                <g key={tl.unit.id}>
                  <g data-testid={`unit-${tl.unit.id}`} data-status={p.status} data-x={Math.round(p.x)} data-y={Math.round(p.y)} role="button" tabIndex={0} className="cursor-pointer" aria-label={tl.unit.label} onClick={tap(() => setSel({ t: 'unit', id: tl.unit.id }))} onKeyDown={(e) => { if (e.key === 'Enter') setSel({ t: 'unit', id: tl.unit.id }); }}
                    style={{ transform: `translate(${q.x + off}px, ${q.y}px) scale(${Math.max(0.8, Math.min(2.4, kPin * 0.6)) * (isSel ? 1.15 : 1)})`, transition: live && anim === false ? 'transform .3s linear' : 'none' }}>
                    <circle r={Math.max(12, 19 / (cam.z * Math.max(0.8, Math.min(2.4, kPin * 0.6))))} fill="transparent" />{isSel && <circle r="15" fill="none" stroke="#1d4ed8" strokeWidth="2" />}<CarShape color={tl.unit.color} ang={p.ang} car={car} label={tl.unit.short} working={p.status === 'working'} /></g>
                  {pr && <g transform={`translate(${pr.x},${pr.y}) scale(${kPin * 0.7})`} pointerEvents="none"><rect x="-17" y="-4" width="34" height="8" rx="4" fill="#fff" stroke="#64748b" strokeWidth=".8" /><rect x="-16" y="-3" width={32 * p.progress / 100} height="6" rx="3" fill="#16a34a" data-testid="work-progress" /><text y="-7" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">{p.progress} %</text></g>}
                </g>); })}
            {/* Pins: Notdienst, Anfragen, Firmensitz */}
            {slots.map((sl) => { const p = place.m.get(sl.key); if (!p) return null; const q = P(p.lot.x, p.lot.y, sl.kind === 'offers' ? 18 : 32); const on = selKey === sl.key; const k = on ? kPin * 1.1 : kPin; const key = sl.key.replace(':', '-');
              const click = tap(() => { if (sl.kind === 'alarm') setSel({ t: 'dispatch', key: sl.key }); else setSel({ t: 'slot', key: sl.key }); });
              const ring = P(p.lot.x, p.lot.y);
              const hit = <circle cx={ring.x} cy={ring.y - 8} r={Math.max(PLOT_SIZE * 0.85, 19 / cam.z)} fill="transparent" />;
              if (sl.kind === 'alarm') return <g key={`pin${sl.key}`} role="button" tabIndex={0} aria-label={`${sl.title} – ${t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}`} data-testid={`slot-${key}`} data-kind="alarm" data-alarm={sl.alarm} className="cursor-pointer" onClick={click} onKeyDown={(e) => { if (e.key === 'Enter') click(); }} opacity={dim(sl.key, sl) ? 0.4 : 1}>{hit}
                <circle cx={ring.x} cy={ring.y} r={PLOT_SIZE * 0.9} fill="none" stroke="#e11d48" strokeWidth="1.6" className="animate-pulse" />
                <g transform={`translate(${q.x},${q.y}) scale(${k})`}><circle r="13" fill="#e11d48" stroke="#fff" strokeWidth="2" className="animate-pulse" /><text y="5" textAnchor="middle" fontSize="14">🚨</text><polygon points="-4,11 4,11 0,18" fill="#e11d48" /></g></g>;
              if (sl.kind === 'offers') return <g key={`pin${sl.key}`} role="button" tabIndex={0} aria-label={`${t('Anfragen')} ${sl.count}`} data-testid={`slot-${key}`} data-kind="offers" className="cursor-pointer" onClick={click} onKeyDown={(e) => { if (e.key === 'Enter') click(); }}>{hit}
                <g transform={`translate(${q.x},${q.y}) scale(${k})`}><circle r="12" fill="#f59e0b" stroke="#fff" strokeWidth="2" /><text y="4.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">✉{sl.count}</text><polygon points="-4,10 4,10 0,17" fill="#f59e0b" /></g></g>;
              if (sl.kind === 'base') { const tag = sl.title === 'Firmensitz' ? 'CLEAN-MASTER' : t('Stützpunkt'); return <g key={`pin${sl.key}`} role="button" tabIndex={0} aria-label={t(sl.title)} data-testid={sl.title === 'Firmensitz' ? 'dio-hq' : `slot-${key}`} data-kind="base" className="cursor-pointer" onClick={click} onKeyDown={(e) => { if (e.key === 'Enter') click(); }}>{hit}
                <g transform={`translate(${P(p.lot.x, p.lot.y).x},${P(p.lot.x, p.lot.y).y + 14 * k}) scale(${k * 0.7})`}><rect x={-tag.length * 3.4 - 8} y="-9" width={tag.length * 6.8 + 16} height="18" rx="9" fill="#f5b324" stroke="#fff" strokeWidth="1.6" /><text y="4" textAnchor="middle" fontSize="10" fontWeight="800" fill="#3b2a05">{tag}</text></g></g>; }
              return <g key={`pin${sl.key}`} role="button" tabIndex={0} aria-label={sl.title} data-testid={`slot-${key}`} data-kind="job" data-hot={sl.hot ? '1' : '0'} className="cursor-pointer" onClick={click} onKeyDown={(e) => { if (e.key === 'Enter') click(); }} opacity={dim(sl.key, sl) ? 0.4 : 1}>{hit}
                {on && <circle cx={ring.x} cy={ring.y} r={PLOT_SIZE * 0.85} fill="none" stroke="#1d4ed8" strokeWidth="1.8" />}
                {sl.hot && !sl.partner && <g transform={`translate(${q.x + 6},${q.y + 10}) scale(${kPin * 0.55})`}><circle r="5" fill="#10b981" stroke="#fff" strokeWidth="1.6" /></g>}</g>; })}
            {/* Haltestellen 1, 2, 3 */}
            {stopsToShow && routes.map(({ tl, stops }) => (selUnit && selUnit !== tl.unit.id) ? null : stops.map((st) => { const lp = lotPos(st.key); if (!lp) return null; const q = P(lp.x, lp.y, 34); return (
              <g key={`st-${tl.unit.id}-${st.n}`} data-testid={`dio-stop-${tl.unit.id}-${st.n}`} transform={`translate(${q.x},${q.y}) scale(${kPin * 0.62})`} pointerEvents="none"><circle r="10" fill={tl.unit.color} stroke="#fff" strokeWidth="2" /><text y="4" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">{st.n}</text></g>); }))}
            {/* Fahrzeit-Chips */}
            {selUnit && routes.filter((r) => r.tl.unit.id === selUnit).map(({ tl, legs }) => legs.map((l, i) => { if (l.pts.length < 2 || l.min < 2) return null; const m = poseOn2(l.pts); const q = P(m.x, m.y, 10); const txt = `${tl.unit.vehicle ? '🚐' : '🚶'} ${t('{n} min', { n: l.min })}`; return (
              <g key={`chip-${i}`} data-testid="dio-chip" transform={`translate(${q.x},${q.y}) scale(${kPin * 0.55})`} pointerEvents="none"><rect x={-txt.length * 3.6 - 6} y="-10" width={txt.length * 7.2 + 12} height="20" rx="10" fill="#0f172a" stroke={tl.unit.color} strokeWidth="1.6" opacity=".92" /><text y="4.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{txt}</text></g>); }))}
          </g>
          {night > 0 && <rect width={size.w} height={size.h} fill="#0b1b4a" opacity={night} pointerEvents="none" />}
        </svg>
        {!fullscreen && <div className="pointer-events-none absolute left-2 top-2 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold" style={{ background: "rgba(15,23,42,.82)", color: "#fff" }} data-testid="dio-time">{live ? t('Live · {time}', { time: fmtClock(minute) }) : `${wdShort(mode as number)} · ${fmtClock(minute)}`}{minute < DAY_START || minute > DAY_END ? '' : ''}</div>}
        {fullscreen && <FullCamButtons sheet={!!sel} zoomIn={() => zoomBy(1.4)} zoomOut={() => zoomBy(1 / 1.4)} fit={fit} focus={focus} t={t} />}
      </div>
      {!fullscreen && <div className="flex flex-wrap items-center gap-1.5" data-testid="dio-cam">
        <CamBtn label="+" aria={t('Vergrößern')} testid="dio-zoom-in" onClick={() => zoomBy(1.4)} /><CamBtn label="−" aria={t('Verkleinern')} testid="dio-zoom-out" onClick={() => zoomBy(1 / 1.4)} />
        <CamBtn wide label={`⤢ ${t('Ganze Stadt')}`} aria={t('Ganze Stadt')} testid="dio-fit" onClick={fit} /><CamBtn wide label={`🎯 ${t('Fokus')}`} aria={t('Fokus')} testid="dio-focus" onClick={focus} />
        <span className="ml-auto text-[0.625rem] text-slate-500">↔ {t('ziehen · zoomen')}</span>
      </div>}
      {!fullscreen && tls.length === 0 && <div className="text-center text-[0.6875rem] text-slate-500">{t('Für diesen Tag sind keine Einsätze geplant.')}</div>}
    </div>
  );
}
const CamBtn = ({ label, aria, testid, onClick, wide }: { label: string; aria: string; testid: string; onClick: () => void; wide?: boolean }) => (
  <button type="button" data-testid={testid} aria-label={aria} onClick={onClick} onPointerDown={(e) => e.stopPropagation()} style={{ background: 'rgba(15,23,42,.88)', color: '#fff' }} className={`grid min-h-[36px] place-items-center rounded-lg text-sm font-bold shadow ring-1 ring-slate-500 ${wide ? 'px-2.5 text-xs' : 'min-w-[36px] text-lg'}`}>{label}</button>);
function poseOn2(p: P2[]): P2 { let tot = 0; for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); let w = tot / 2; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); if (w <= l) { const k = l ? w / l : 0; return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, y: p[i - 1].y + (p[i].y - p[i - 1].y) * k }; } w -= l; } return p[p.length - 1]; }
void GAP; void boxesOverlap;
function FullCamButtons({ sheet, zoomIn, zoomOut, fit, focus, t }: { sheet: boolean; zoomIn: () => void; zoomOut: () => void; fit: () => void; focus: () => void; t: (d: string) => string }) {
  const wide = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 640px)').matches;
  const bottom = sheet && !wide ? 'calc(54dvh + 0.5rem)' : 'max(0.75rem, env(safe-area-inset-bottom))'; const right = sheet && wide ? 'calc(380px + 0.75rem)' : '0.75rem';
  return (<>
    <div className="absolute left-3 flex gap-1.5" style={{ bottom }} data-testid="dio-cam-left"><CamBtn label="+" aria={t('Vergrößern')} testid="dio-zoom-in" onClick={zoomIn} /><CamBtn label="−" aria={t('Verkleinern')} testid="dio-zoom-out" onClick={zoomOut} /></div>
    <div className="absolute flex gap-1.5" style={{ bottom, right }} data-testid="dio-cam-right"><CamBtn wide label={`⤢ ${t('Ganze Stadt')}`} aria={t('Ganze Stadt')} testid="dio-fit" onClick={fit} /><CamBtn wide label={`🎯 ${t('Fokus')}`} aria={t('Fokus')} testid="dio-focus" onClick={focus} /></div></>);
}
