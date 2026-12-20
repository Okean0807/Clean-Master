import { DAY_END, DAY_START } from './clock';
import { unitStateAt, type Timeline } from './mapLive';

/**
 * v1.68.0 Diorama: reine Geometrie + Straßengraph der isometrischen Stadt (kein Store-/UI-Import, keine Zufallszahlen).
 * Welt: Raster aus Zellen (Stadtteile) – 2 Reihen × `cols` Spalten, dazwischen ein Fluss (Brücken auf den senkrechten Hauptstraßen).
 * Jede Zelle: Kreuzung `c:col:row` + 4 Nebenstraßen (N/E/S/W) mit je 4 Hausnummern-Knoten, die an die Hauptstraßen anschließen.
 * Routen = Dijkstra (deterministisch, Gleichstand nach Knoten-ID); Fahrzeug-Pose = Interpolation entlang der Route.
 */
export const CELL = 140; export const GAP = 44; export const HALF = CELL / 2; export const ROWS = 2;
const SPOKE_D = [11, 27, 43, 59]; // Abstand der Hausnummern-Knoten vom Zentrum
const PLOT = 14; const PITCH = 16; const PLOT0 = 4;
export type Dir = 'N' | 'E' | 'S' | 'W';
export const DIRS: Dir[] = ['N', 'E', 'S', 'W'];
const DV: Record<Dir, { x: number; y: number }> = { N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 } };

export interface P2 { x: number; y: number }
export interface RNode extends P2 { id: string }
export interface RoadGraph { cols: number; nodes: Map<string, RNode>; adj: Map<string, { to: string; w: number }[]>; bridges: [string, string][]; cache: Map<string, string[]> }

export const rowY0 = (r: number) => r * (CELL + GAP);
export const worldW = (cols: number) => cols * CELL;
export const worldH = () => ROWS * CELL + (ROWS - 1) * GAP;
/** Isometrische Projektion (Bodenpunkt → Bildschirm, Höhe z hebt nach oben). */
export const isoPt = (x: number, y: number, z = 0): P2 => ({ x: (x - y) * 0.866, y: (x + y) * 0.5 - z });

export function buildRoadGraph(cols: number): RoadGraph {
  const g: RoadGraph = { cols, nodes: new Map(), adj: new Map(), bridges: [], cache: new Map() };
  const node = (id: string, x: number, y: number) => { if (!g.nodes.has(id)) { g.nodes.set(id, { id, x, y }); g.adj.set(id, []); } return id; };
  const link = (a: string, b: string) => { const A = g.nodes.get(a)!, B = g.nodes.get(b)!; const w = Math.hypot(A.x - B.x, A.y - B.y); g.adj.get(a)!.push({ to: b, w }); g.adj.get(b)!.push({ to: a, w }); };
  const aid = (x: number, y: number) => `a:${x}:${y}`;
  const W = worldW(cols);
  // waagerechte Hauptstraßen: Oberkante/Unterkante jeder Zellenreihe
  const hy: number[] = []; for (let r = 0; r < ROWS; r++) hy.push(rowY0(r), rowY0(r) + CELL);
  for (const y of hy) { let prev = ''; for (let x = 0; x <= W; x += HALF) { const id = node(aid(x, y), x, y); if (prev) link(prev, id); prev = id; } }
  // senkrechte Hauptstraßen an den Spaltengrenzen, je Reihe; Brücke über den Fluss zwischen den Reihen
  for (let c = 0; c <= cols; c++) {
    const x = c * CELL;
    for (let r = 0; r < ROWS; r++) {
      const y0 = rowY0(r); let prev = '';
      for (let y = y0; y <= y0 + CELL; y += HALF) { const id = node(aid(x, y), x, y); if (prev) link(prev, id); prev = id; }
    }
    for (let r = 0; r < ROWS - 1; r++) { const a = aid(x, rowY0(r) + CELL), b = aid(x, rowY0(r + 1)); link(a, b); g.bridges.push([a, b]); }
  }
  // Zellen: Kreuzung + Nebenstraßen
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
    const cx = c * CELL + HALF, cy = rowY0(r) + HALF; const C = node(`c:${c}:${r}`, cx, cy);
    for (const d of DIRS) {
      let prev = C;
      SPOKE_D.forEach((dist, k) => { const id = node(`s:${c}:${r}:${d}:${k}`, cx + DV[d].x * dist, cy + DV[d].y * dist); link(prev, id); prev = id; });
      link(prev, aid(cx + DV[d].x * HALF, cy + DV[d].y * HALF));
    }
  }
  return g;
}

/** Kürzester Weg (Knoten-IDs); deterministisch (Gleichstand → kleinere ID). Gecacht je Graph. */
export function shortestPath(g: RoadGraph, from: string, to: string): string[] {
  if (!g.nodes.has(from) || !g.nodes.has(to)) return [];
  if (from === to) return [from];
  const key = `${from}>${to}`; const hit = g.cache.get(key); if (hit) return hit;
  const dist = new Map<string, number>([[from, 0]]); const prev = new Map<string, string>(); const done = new Set<string>();
  for (;;) {
    let cur = ''; let best = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && (d < best - 1e-9 || (Math.abs(d - best) <= 1e-9 && id < cur))) { best = d; cur = id; }
    if (!cur) break; if (cur === to) break; done.add(cur);
    for (const e of g.adj.get(cur) ?? []) { const nd = best + e.w; const old = dist.get(e.to); if (old === undefined || nd < old - 1e-9 || (Math.abs(nd - old) <= 1e-9 && cur < (prev.get(e.to) ?? '~'))) { dist.set(e.to, nd); prev.set(e.to, cur); } }
  }
  if (!dist.has(to)) return [];
  const out: string[] = [to]; while (out[0] !== from) out.unshift(prev.get(out[0])!);
  g.cache.set(key, out); return out;
}
export const nodePts = (g: RoadGraph, ids: string[]): P2[] => ids.map((i) => g.nodes.get(i)!).filter(Boolean).map((n) => ({ x: n.x, y: n.y }));
export const polyLen = (pts: P2[]): number => { let t = 0; for (let i = 1; i < pts.length; i++) t += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return t; };
export interface Pose extends P2 { ang: number }
/** Position + Fahrtrichtung (Weltkoordinaten, Winkel in Grad der Bildschirm-Richtung) bei Anteil t der Polylinie. */
export function poseOn(pts: P2[], t: number): Pose {
  if (!pts.length) return { x: 0, y: 0, ang: 0 };
  if (pts.length === 1) return { ...pts[0], ang: 0 };
  const tot = polyLen(pts); let want = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (want <= l || i === pts.length - 1) { const k = l ? Math.min(1, want / l) : 0; const a = isoPt(pts[i - 1].x, pts[i - 1].y), b = isoPt(pts[i].x, pts[i].y);
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
    want -= l;
  }
  return { ...pts[pts.length - 1], ang: 0 };
}

/* ───────── Stadtteile → Zellen, Grundstücke ───────── */
export interface CellPos { id: string; col: number; row: number; cx: number; cy: number; x0: number; y0: number }
/** Stadtteile nach (Karten-)Lage auf Zellen verteilen: obere Hälfte = Reihe 0, je Reihe von links nach rechts. */
export function placeDistricts(layout: { id: string; x: number; y: number }[]): { cols: number; cells: CellPos[] } {
  const list = [...layout].sort((a, b) => a.y - b.y || (a.id < b.id ? -1 : 1)); const cols = Math.max(2, Math.ceil(list.length / 2));
  const rows: { id: string; x: number; y: number }[][] = [list.slice(0, Math.min(cols, Math.ceil(list.length / 2))), list.slice(Math.min(cols, Math.ceil(list.length / 2)))];
  const cells: CellPos[] = [];
  rows.forEach((row, r) => row.sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1)).forEach((d, c) => { const x0 = c * CELL, y0 = rowY0(r); cells.push({ id: d.id, col: c, row: r, x0, y0, cx: x0 + HALF, cy: y0 + HALF }); }));
  return { cols, cells };
}
export interface Lot { id: string; x: number; y: number; door: string; ring: 0 | 1; q: number; i: number; j: number }
const QUADS: { sx: number; sy: number; a: Dir; b: Dir }[] = [{ sx: 1, sy: -1, a: 'E', b: 'N' }, { sx: 1, sy: 1, a: 'E', b: 'S' }, { sx: -1, sy: 1, a: 'W', b: 'S' }, { sx: -1, sy: -1, a: 'W', b: 'N' }];
export const PLOT_SIZE = PLOT;
const spokeId = (cell: CellPos, d: Dir, k: number) => `s:${cell.col}:${cell.row}:${d}:${k}`;
/** Alle Grundstücke einer Zelle (Basis-Grundstück separat); Ring 0 = direkt an einer Nebenstraße. */
export function cellLots(cell: CellPos): { base: Lot; lots: Lot[]; plazas: P2[] } {
  const lots: Lot[] = []; const plazas: P2[] = []; let base: Lot | null = null;
  QUADS.forEach((qd, q) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = cell.cx + qd.sx * (PLOT0 + PLOT / 2 + PITCH * i), y = cell.cy + qd.sy * (PLOT0 + PLOT / 2 + PITCH * j);
      if (i === 0 && j === 0) { if (q === 1) base = { id: 'base', x, y, door: `c:${cell.col}:${cell.row}`, ring: 0, q, i, j }; else plazas.push({ x, y }); continue; }
      const door = j === 0 ? spokeId(cell, qd.a, i) : i === 0 ? spokeId(cell, qd.b, j) : spokeId(cell, qd.a, i);
      lots.push({ id: `${q}:${i}:${j}`, x, y, door, ring: i === 0 || j === 0 ? 0 : 1, q, i, j });
    }
  });
  return { base: base!, lots, plazas };
}
export const hashStr = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
/** Slot-Schlüssel → Grundstück (stabil per Hash, Ring 0 zuerst; `b:*` → Basis-Grundstück). Überzählige bleiben unplatziert. */
export function assignLots(cell: CellPos, keys: string[]): Map<string, Lot> {
  const { base, lots } = cellLots(cell); const out = new Map<string, Lot>(); const used = new Set<string>();
  const r0 = lots.filter((l) => l.ring === 0), r1 = lots.filter((l) => l.ring === 1);
  for (const k of [...keys].sort()) {
    if (k.startsWith('b:')) { out.set(k, base); continue; }
    for (const pool of [r0, r1]) { const st = hashStr(k) % pool.length; let done = false; for (let n = 0; n < pool.length; n++) { const l = pool[(st + n) % pool.length]; if (!used.has(l.id)) { used.add(l.id); out.set(k, l); done = true; break; } } if (done) break; }
  }
  return out;
}

/* ───────── Beschriftung ───────── */
export const LABEL_H = 40; export const LABEL_FONT = 16;
export const labelWidth = (name: string, sub = '') => Math.max(110, Math.min(name.length, 18) * LABEL_FONT * 0.58 + 26, sub.length * 11.5 * 0.56 + 22);
/** Beschriftungsfeld (Bildschirm-/Iso-Koordinaten): Reihe 0 über der Nordkante, Reihe 1 unter der Südkante – deckt keine Gebäude ab. */
export function labelCenter(cell: CellPos): P2 {
  const n = ROWS - 1; if (cell.row < n) { const m = isoPt(cell.cx, cell.y0); return { x: m.x + 50, y: m.y - 58 }; }
  const m = isoPt(cell.cx, cell.y0 + CELL); return { x: m.x - 50, y: m.y + 58 };
}
export function labelBox(cell: CellPos, name: string, sub = ''): { x: number; y: number; w: number; h: number } {
  const c = labelCenter(cell); const w = labelWidth(name, sub); return { x: c.x - w / 2, y: c.y - LABEL_H / 2, w, h: LABEL_H };
}
export const boxesOverlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Sichtbarer Gesamtbereich (Bildschirm-Koordinaten) inkl. Rand und Beschriftungen. */
export function worldBounds(cols: number, pad = 24): { x0: number; y0: number; x1: number; y1: number } {
  const W = worldW(cols), H = worldH(); const pts = [isoPt(0, 0), isoPt(W, 0), isoPt(0, H), isoPt(W, H)]; const bx = [...pts.map((p) => p.x)], by = [...pts.map((p) => p.y)];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) { const cell: CellPos = { id: '', col: c, row: r, x0: c * CELL, y0: rowY0(r), cx: c * CELL + HALF, cy: rowY0(r) + HALF }; const b = labelBox(cell, 'x'.repeat(16), 'x'.repeat(34)); bx.push(b.x, b.x + b.w); by.push(b.y, b.y + b.h); }
  return { x0: Math.min(...bx) - pad, y0: Math.min(...by) - pad, x1: Math.max(...bx) + pad, y1: Math.max(...by) + pad };
}

/* ───────── Fahrzeuge ───────── */
export interface UnitPose extends Pose { moving: boolean; status: string; progress: number; node: string }
/** Pose einer Einheit zur Minute: fährt entlang der Straßenroute zwischen den Türknoten, steht sonst am Knoten. `nodeOf`: Karten-Knoten (b:/c:) → Graph-Knoten. */
export function unitPose(g: RoadGraph, nodeOf: (n: string) => string, tl: Timeline, minute: number): UnitPose {
  const st = unitStateAt(tl, Math.max(DAY_START, Math.min(DAY_END, minute)));
  const A = nodeOf(st.from), B = nodeOf(st.to);
  if (st.status === 'driving' || st.status === 'returning') { const pts = nodePts(g, shortestPath(g, A, B)); const p = poseOn(pts, st.t); return { ...p, moving: true, status: st.status, progress: 0, node: B }; }
  const n = g.nodes.get(st.status === 'idle' && !st.from ? nodeOf(`b:${tl.base}`) : A) ?? g.nodes.get(nodeOf(`b:${tl.base}`));
  return { x: n?.x ?? 0, y: n?.y ?? 0, ang: 0, moving: false, status: st.status, progress: st.progress, node: n?.id ?? '' };
}
/** Straßenroute einer Fahrt als Weltkoordinaten. */
export const roadRoute = (g: RoadGraph, a: string, b: string): P2[] => nodePts(g, shortestPath(g, a, b));
