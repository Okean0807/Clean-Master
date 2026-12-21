import type { RealMap, RmPt } from '../types/realMap';
import { TILE, type Fabric, type FabricTile } from '../engine/cityFabric';

/**
 * v1.70.0-Nachtrag Canvas2D-Unterlage der Stadtkarte (devicePixelRatio, 0 Netzwerk): Gelände/Felder/Wälder, Siedlungsraster, Parks (Bäume/Wege), Wasser mit Uferkante,
 * Straßen mit Hülle (Autobahn/Haupt/Neben/Anlieger), Bahn, Blöcke + Häuser mit Schatten/2,5D, Zonengrenzen, Taktik-Überlagerung, Hervorhebung unserer Objekte,
 * sowie Beschriftungen (Schilder, Gewässer, Parks, Straßennamen) mit Bounding-Box-Entzerrung. Interaktive Elemente bleiben im SVG darüber.
 */
export interface Palette { dark: boolean; bg: string; urbanLo: string; urbanHi: string; fields: string[]; meadow: string; forest: string; forestTree: string; park: string; parkTree: string; parkPath: string; water: string; shore: string; waterTxt: string;
  bld: string[][]; blk: string[]; garden: string; bStroke: string; shadow: string; wall: string; road: { fill: string; cas: string }[]; bridge: string; rail: string; railIn: string; zoneLine: string; grenze: string; txt: string; halo: string }
const light = (): Palette => ({ dark: false, bg: '#e1e9d1', urbanLo: '#ece8dd', urbanHi: '#ddd6c8',
  fields: ['', '#e5ebc6', '#dbe5bb', '#eee9bd', '#e8e0b4', '#d7e4b8'], meadow: '#d3e4b2', forest: '#bcd79c', forestTree: '#86b36a',
  park: '#c3e3a6', parkTree: '#7fb262', parkPath: 'rgba(255,255,255,.75)', water: '#a8d3ec', shore: '#c8e4f3', waterTxt: '#2b6a8f',
  bld: [['#cdc3b4', '#c3b9aa'], ['#d6b394', '#cda386'], ['#d0c9bb', '#c7c0b2'], ['#b3bcc8', '#a9b3c0'], ['#bbbcc9', '#aeb0c0']], blk: ['#d0c6b7', '#d6b99f', '#d6d0c3', '#c4c9d1', '#c9c9d3'],
  garden: '#cfe6b6', bStroke: 'rgba(96,86,74,.38)', shadow: 'rgba(70,58,46,.25)', wall: '#aaa397',
  road: [{ fill: '#f5a94a', cas: '#c27a22' }, { fill: '#ffeaa6', cas: '#aaa28a' }, { fill: '#ffffff', cas: '#c4beae' }, { fill: '#ffffff', cas: '#d9d3c5' }],
  bridge: '#9a8a7a', rail: '#8d8d96', railIn: '#ffffff', zoneLine: 'rgba(115,105,85,.26)', grenze: 'rgba(71,85,105,.72)', txt: '#4b5563', halo: 'rgba(255,255,255,.92)' });
const dark = (): Palette => ({ dark: true, bg: '#17222b', urbanLo: '#1f2b36', urbanHi: '#273542',
  fields: ['', '#1d2b27', '#202f2a', '#232f27', '#222c25', '#1c2a2a'], meadow: '#1e3027', forest: '#172a20', forestTree: '#1d3a2a',
  park: '#1f3a2a', parkTree: '#2a4f37', parkPath: 'rgba(200,210,220,.25)', water: '#153148', shore: '#1d4260', waterTxt: '#7fb4d6',
  bld: [['#34414f', '#3a4857'], ['#4a4048', '#53474f'], ['#38434f', '#3e4a56'], ['#3a4552', '#323d4a'], ['#3d4350', '#464c5a']], blk: ['#33404d', '#4a4048', '#384450', '#394450', '#3d4350'],
  garden: '#21402d', bStroke: 'rgba(0,0,0,.45)', shadow: 'rgba(0,0,0,.35)', wall: '#222c36',
  road: [{ fill: '#c98630', cas: '#6e4a17' }, { fill: '#8d7d48', cas: '#463e22' }, { fill: '#566577', cas: '#2a3441' }, { fill: '#46556a', cas: '#263140' }],
  bridge: '#6a5a4a', rail: '#6b7280', railIn: '#cbd5e1', zoneLine: 'rgba(200,210,220,.18)', grenze: 'rgba(203,213,225,.65)', txt: '#cbd5e1', halo: 'rgba(15,23,42,.88)' });
export const palette = (isDark: boolean): Palette => (isDark ? dark() : light());

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface HL { pts: number[]; color: string; sel: boolean }
export interface GraphLabels { shields: { x: number; y: number; ref: string; kind: number }[]; local: { x: number; y: number; ang: number; name: string; len: number; kind: number }[] }
export interface DrawArgs {
  ctx: CanvasRenderingContext2D; map: RealMap; F: Fabric; G: GraphLabels; pal: Palette; w: number; h: number; dpr: number; view: { x: number; y: number; z: number }; fitZ: number;
  tint: ((zi: number) => string | null) | null; hl: HL[]; occ: Rect[]; budget: number;
}
export interface DrawStats { tiles: number; blocks: number; buildings: number; streets: number; labels: number; more: boolean; level: 'coarse' | 'blocks' | 'houses' }

interface Graph { paths: Path2D[]; bridge: Path2D; bridgeL: Path2D; zones: Path2D[]; grenze: Path2D }
const graphCache = new WeakMap<RealMap, Graph>();
function graphOf(map: RealMap): Graph {
  let g = graphCache.get(map); if (g) return g; const n = map.roads.nodes; const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]; const bridge = new Path2D(), bridgeL = new Path2D();
  for (const e of map.roads.edges) { const a = n[e[0]], b = n[e[1]]; const P = e[5] ? (e[2] === 3 ? bridgeL : bridge) : paths[e[2]]; P.moveTo(a[0], a[1]); P.lineTo(b[0], b[1]); }
  const zones = map.zones.map((z) => { const p = new Path2D(); z.polygon.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; });
  const grenze = new Path2D(); for (const q of map.stadtgrenze) { grenze.moveTo(q[0], q[1]); grenze.lineTo(q[2], q[3]); }
  g = { paths, bridge, bridgeL, zones, grenze }; graphCache.set(map, g); return g;
}
interface TP { blk: Path2D[]; bld: Path2D[]; garden: Path2D; streets: Path2D; fld: Path2D[]; trees: Path2D; forestTrees: Path2D }
const tpCache = new WeakMap<FabricTile, TP>();
function pathsOf(t: FabricTile): TP {
  let p = tpCache.get(t); if (p) return p; const quad = (P: Path2D, a: Float32Array, o: number): void => { P.moveTo(a[o], a[o + 1]); P.lineTo(a[o + 2], a[o + 3]); P.lineTo(a[o + 4], a[o + 5]); P.lineTo(a[o + 6], a[o + 7]); P.closePath(); };
  const blk = [0, 1, 2, 3, 4].map(() => new Path2D()); t.blkK.forEach((k, i) => quad(blk[k], t.blk, i * 8));
  const bld = Array.from({ length: 10 }, () => new Path2D()); t.bk.forEach((k, i) => quad(bld[k * 2 + (i & 1)], t.bld, i * 8));
  const garden = new Path2D(); for (let i = 0; i < t.garden.length; i += 8) quad(garden, t.garden, i);
  const streets = new Path2D(); for (let i = 0; i < t.st.length; i += 4) { streets.moveTo(t.st[i], t.st[i + 1]); streets.lineTo(t.st[i + 2], t.st[i + 3]); }
  const fld = [0, 1, 2, 3, 4, 5].map(() => new Path2D()); t.fldK.forEach((k, i) => { const x = t.fld[i * 3], y = t.fld[i * 3 + 1], s = t.fld[i * 3 + 2]; fld[k].rect(x, y, s, s); });
  const trees = new Path2D(); for (let i = 0; i < t.trees.length; i += 3) { trees.moveTo(t.trees[i] + t.trees[i + 2], t.trees[i + 1]); trees.arc(t.trees[i], t.trees[i + 1], t.trees[i + 2], 0, 6.2832); }
  p = { blk, bld, garden, streets, fld, trees, forestTrees: trees }; tpCache.set(t, p); return p;
}
/* Siedlungs-/Landbild (weich skaliert) je Karte + Thema */
const coarseImg = new WeakMap<RealMap, Map<boolean, HTMLCanvasElement>>();
function coarseOf(F: Fabric, pal: Palette): HTMLCanvasElement {
  let m = coarseImg.get(F.map); if (!m) { m = new Map(); coarseImg.set(F.map, m); } const hit = m.get(pal.dark); if (hit) return hit;
  const c = F.coarse; const cv = document.createElement('canvas'); cv.width = c.w; cv.height = c.h; const cx = cv.getContext('2d'); if (!cx) return cv; const img = cx.createImageData(c.w, c.h);
  const hex = (s: string): number[] => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; const lo = hex(pal.urbanLo), hi = hex(pal.urbanHi); const fl = pal.fields.map((s) => (s ? hex(s) : [0, 0, 0])); const me = hex(pal.meadow), fo = hex(pal.forest);
  const sm = (a: number, b: number, x: number): number => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }; const mix = (p: number[], q: number[], f: number): number[] => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
  for (let j = 0; j < c.h; j++) for (let i0 = 0; i0 < c.w; i0++) { const i = j * c.w + i0; const u = c.u[i] / 255; const n = c.n[i] / 255; const nz = ((Math.imul(i, 2654435761) >>> 24) / 255 - 0.5) * 3; const urbanZone = c.kind[i] === 0;
    const crop = mix(mix(fl[1], fl[2], c.m[i] / 255), mix(fl[3], fl[5], c.m[i] / 255), sm(0.35, 0.65, c.m[i] / 255) * 0.5); const wild = mix(mix(crop, me, sm(0.46, 0.56, n)), fo, sm(0.64, 0.82, n));
    const urb = mix(lo, hi, Math.min(1, u * 1.15)); const col = urbanZone ? mix(wild, urb, Math.min(1, 0.25 + u * 1.6)) : mix(wild, urb, sm(0.05, 0.3, u));
    const edge = Math.min(i0, j, c.w - 1 - i0, c.h - 1 - j); img.data[i * 4] = col[0] + nz; img.data[i * 4 + 1] = col[1] + nz; img.data[i * 4 + 2] = col[2] + nz; img.data[i * 4 + 3] = Math.round(255 * Math.min(1, edge / 10)); }
  cx.putImageData(img, 0, 0); m.set(pal.dark, cv); return cv;
}
const ro = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
export const rectOf = (cx: number, cy: number, w: number, h: number): Rect => ({ x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 });

export function drawBase(a: DrawArgs): DrawStats {
  const { ctx, map, F, pal, w, h, dpr, view, fitZ } = a; const z = view.z; const rel = z / fitZ; const G = graphOf(map);
  const tx = w / 2 - view.x * z, ty = h / 2 - view.y * z; const vx0 = view.x - w / 2 / z, vx1 = view.x + w / 2 / z, vy0 = view.y - h / 2 / z, vy1 = view.y + h / 2 / z;
  const st: DrawStats = { tiles: 0, blocks: 0, buildings: 0, streets: 0, labels: 0, more: false, level: 'coarse' };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, w, h);
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * tx, dpr * ty); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const px = (n: number): number => n / z; // Bildschirm-Pixel → Welt
  /* 1) Gelände + Siedlungsraster */
  const c = F.coarse; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(coarseOf(F, pal), c.x0, c.y0, c.w * c.cell, c.h * c.cell);
  /* Kacheln im Blick: nah = Straßen/Häuser, mittel = Blöcke; fern = nur Siedlungsraster (Anzahl der Siedlungskacheln begrenzt) */
  const collect = (det: boolean): [number, number][] => { const out: [number, number][] = []; if (z >= 0.011) for (let iy = Math.floor(vy0 / TILE); iy <= Math.floor(vy1 / TILE); iy++) for (let ix = Math.floor(vx0 / TILE); ix <= Math.floor(vx1 / TILE); ix++) if (det || F.urbanTile(ix, iy)) out.push([ix, iy]); return out; };
  let detail = z >= 0.04; let cand = collect(detail); if (detail && cand.length > 420) { detail = false; cand = collect(false); }
  const useTiles = cand.length > 0 && cand.length <= (detail ? 420 : 3200); const houses = useTiles && detail && z >= 0.16 && cand.length <= 64; const walls = houses && z >= 0.5;
  st.level = houses ? 'houses' : useTiles ? 'blocks' : 'coarse'; const vis: FabricTile[] = []; let budget = a.budget; let missing = 0;
  if (useTiles) for (const [ix, iy] of cand) { if (!F.has(ix, iy)) { if (budget <= 0) { st.more = true; missing++; continue; } budget--; } vis.push(F.tile(ix, iy)); }
  /* Straßenraster-Andeutung der Stadtteile (Überblick, Abstand ≥ 4 px), nur dort, wo noch keine Kacheln gezeichnet werden */
  if (!useTiles) for (const zi of F.zones.filter((q) => !q.sub)) { const zn = map.zones[zi.i]; const bb = zi.bb; if (bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
    const step = zi.B * Math.max(1, Math.ceil(4.5 / (zi.B * z))); ctx.save(); ctx.clip(G.zones[zi.i]); ctx.strokeStyle = pal.dark ? 'rgba(255,255,255,.05)' : 'rgba(110,98,80,.22)'; ctx.lineWidth = px(0.7); ctx.beginPath(); const R = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 200; const cx0 = (bb[0] + bb[2]) / 2, cy0 = (bb[1] + bb[3]) / 2;
    for (let q = -Math.ceil(R / step); q <= Math.ceil(R / step); q++) { const o = q * step; ctx.moveTo(cx0 + zi.ca * o - zi.sa * -R, cy0 + zi.sa * o + zi.ca * -R); ctx.lineTo(cx0 + zi.ca * o - zi.sa * R, cy0 + zi.sa * o + zi.ca * R); ctx.moveTo(cx0 - zi.sa * o + zi.ca * -R, cy0 + zi.ca * o + zi.sa * -R); ctx.lineTo(cx0 - zi.sa * o + zi.ca * R, cy0 + zi.ca * o + zi.sa * R); }
    ctx.stroke(); ctx.restore(); void zn; }
  st.tiles = vis.length;
  if (detail) for (const t of vis) { const p = pathsOf(t); for (let k = 1; k <= 5; k++) { ctx.fillStyle = k === 4 ? pal.forest : k === 3 ? pal.meadow : pal.fields[k]; ctx.fill(p.fld[k]); } if (z > 0.1) { ctx.fillStyle = pal.forestTree; ctx.fill(p.trees); } }
  /* 2) Parks + Wasser (+ Ufer) */
  for (const pk of map.parks) { ctx.beginPath(); pk.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = pal.park; ctx.fill(); }
  if (z > 0.035) { const pt = F.parkTrees; ctx.fillStyle = pal.parkTree; ctx.globalAlpha = 0.85; ctx.beginPath(); for (let i = 0; i < pt.length; i += 3) { const x = pt[i], y = pt[i + 1]; if (x < vx0 - 20 || x > vx1 + 20 || y < vy0 - 20 || y > vy1 + 20) continue; const r = Math.max(pt[i + 2], px(1.6)); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); } ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.parkPath; ctx.lineWidth = Math.max(px(1), 3); ctx.setLineDash([px(5), px(4)]); ctx.beginPath(); for (const l of F.parkPaths) for (let i = 0; i < l.length; i += 2) (i ? ctx.lineTo(l[i], l[i + 1]) : ctx.moveTo(l[i], l[i + 1])); ctx.stroke(); ctx.setLineDash([]); }
  for (const wt of map.water) {
    if (wt.kind === 'area') { ctx.beginPath(); wt.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.strokeStyle = pal.shore; ctx.lineWidth = px(5); ctx.stroke(); ctx.fillStyle = pal.water; ctx.fill(); }
    else { const wd = Math.max(px(2.2), wt.w ?? 60); ctx.beginPath(); wt.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.strokeStyle = pal.shore; ctx.lineWidth = wd + px(3.2); ctx.stroke(); ctx.strokeStyle = pal.water; ctx.lineWidth = wd; ctx.stroke(); } }
  for (const e of F.ext) if (e.k === 2) { const wd = Math.max(px(2.2), e.pts[4] ?? 60); ctx.beginPath(); ctx.moveTo(e.pts[0], e.pts[1]); ctx.lineTo(e.pts[2], e.pts[3]); ctx.strokeStyle = pal.shore; ctx.lineWidth = wd + px(3.2); ctx.stroke(); ctx.strokeStyle = pal.water; ctx.lineWidth = wd; ctx.stroke(); }
  /* 3) Blöcke / Häuser / Straßen der Kacheln */
  if (vis.length) {
    if (z >= 0.025) { const wm = Math.max(px(detail ? 1.2 : 1), 9); if (detail) { ctx.strokeStyle = pal.road[3].cas; ctx.lineWidth = wm + px(1.8); for (const t of vis) ctx.stroke(pathsOf(t).streets); }
    ctx.strokeStyle = pal.road[3].fill; ctx.lineWidth = wm; for (const t of vis) ctx.stroke(pathsOf(t).streets);
    for (const t of vis) st.streets += t.streets.length; }
    if (!houses) { for (const t of vis) { const p = pathsOf(t); for (let k = 0; k < 5; k++) { ctx.fillStyle = pal.blk[k]; ctx.fill(p.blk[k]); } st.blocks += t.blkK.length; } }
    else {
      for (const t of vis) { ctx.fillStyle = pal.garden; ctx.fill(pathsOf(t).garden); }
      const sh = Math.min(px(2.4), 4.5); ctx.fillStyle = pal.shadow; ctx.save(); ctx.translate(sh * 0.9, sh); for (const t of vis) for (const P of pathsOf(t).bld) ctx.fill(P); ctx.restore();
      const rise = walls ? Math.min(px(5), 9) : 0;
      if (walls) { ctx.fillStyle = pal.wall; for (const f of [0.34, 0.67]) { ctx.save(); ctx.translate(-rise * 0.35 * f, -rise * f); for (const t of vis) for (const P of pathsOf(t).bld) ctx.fill(P); ctx.restore(); } }
      ctx.save(); ctx.translate(-rise * 0.35, -rise); for (const t of vis) { const p = pathsOf(t); for (let k = 0; k < 10; k++) { ctx.fillStyle = pal.bld[k >> 1][k & 1]; ctx.fill(p.bld[k]); } st.buildings += t.bk.length; }
      ctx.strokeStyle = pal.bStroke; ctx.lineWidth = px(0.7); for (const t of vis) for (const P of pathsOf(t).bld) ctx.stroke(P); ctx.restore();
    }
  }
  /* 4) Bahn */
  { const cas = Math.max(px(2.4), 4); ctx.strokeStyle = pal.rail; ctx.lineWidth = cas; ctx.beginPath(); for (const l of F.rail) for (let i = 0; i < l.length; i += 2) (i ? ctx.lineTo(l[i], l[i + 1]) : ctx.moveTo(l[i], l[i + 1])); ctx.stroke();
    ctx.strokeStyle = pal.railIn; ctx.lineWidth = Math.max(px(1.2), 2.2); ctx.setLineDash([Math.max(px(4), 8), Math.max(px(4), 8)]); ctx.stroke(); ctx.setLineDash([]); }
  /* 5) Straßen */
  const minF = [5.2, 3.8, 2.6, 1.5], wm = [26, 18, 12, 8]; const aLocal = Math.max(0, Math.min(1, (rel - 1.3) / 1.6)); const aSec = Math.max(0, Math.min(1, (rel - 0.5) / 0.6));
  const strokeKind = (P: Path2D, kk: number): void => { const wd = Math.max(px(minF[kk]), wm[kk]); ctx.strokeStyle = pal.road[kk].cas; ctx.lineWidth = wd + px(1.7); ctx.stroke(P); ctx.strokeStyle = pal.road[kk].fill; ctx.lineWidth = wd; ctx.stroke(P); };
  for (const kk of [3, 2, 1, 0] as const) { const al = kk === 3 ? aLocal : kk === 2 ? aSec : 1; if (al <= 0) continue; ctx.globalAlpha = al; strokeKind(G.paths[kk], kk); }
  ctx.globalAlpha = 1;
  for (const e of F.ext) if (e.k < 2) { ctx.beginPath(); ctx.moveTo(e.pts[0], e.pts[1]); ctx.lineTo(e.pts[2], e.pts[3]); const wd = Math.max(px(minF[e.k]), wm[e.k]); ctx.strokeStyle = pal.road[e.k].cas; ctx.lineWidth = wd + px(1.7); ctx.stroke(); ctx.strokeStyle = pal.road[e.k].fill; ctx.lineWidth = wd; ctx.stroke(); }
  { const br = aLocal > 0.5 ? [G.bridge, G.bridgeL] : [G.bridge]; for (const P of br) { ctx.strokeStyle = pal.bridge; ctx.lineWidth = Math.max(px(minF[2]), wm[2]) + px(2.6); ctx.stroke(P); ctx.strokeStyle = pal.road[2].fill; ctx.lineWidth = Math.max(px(minF[2]), wm[2]); ctx.stroke(P); } }
  /* 6) Grenzen (dünn) */
  ctx.strokeStyle = pal.zoneLine; ctx.lineWidth = px(0.9); for (const P of G.zones) ctx.stroke(P);
  ctx.strokeStyle = pal.grenze; ctx.lineWidth = px(1.5); ctx.setLineDash([px(7), px(5)]); ctx.stroke(G.grenze); ctx.setLineDash([]);
  /* 7) Taktik-Überlagerung (Zonenfüllung nur hier, halbtransparent) */
  if (a.tint) { ctx.globalAlpha = 0.27; map.zones.forEach((_, i) => { const col = a.tint?.(i); if (!col) return; ctx.fillStyle = col; ctx.fill(G.zones[i]); }); ctx.globalAlpha = 1; }
  /* 8) Hervorhebung unserer Objekte */
  for (const o of a.hl) { const p = o.pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } const ext = Math.max(x1 - x0, y1 - y0) * z;
    ctx.save(); ctx.beginPath(); if (ext < 7) { const r = px(4.5), cx0 = (x0 + x1) / 2, cy0 = (y0 + y1) / 2; ctx.arc(cx0, cy0, r, 0, 6.2832); } else { ctx.moveTo(p[0], p[1]); for (let i = 2; i < 8; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); }
    ctx.shadowColor = o.color; ctx.shadowBlur = o.sel ? 14 : 8; ctx.fillStyle = o.color; ctx.globalAlpha = 0.85; ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.strokeStyle = o.sel ? '#1d4ed8' : '#ffffff'; ctx.lineWidth = px(o.sel ? 2.4 : 1.6); ctx.stroke(); ctx.restore(); }
  /* 9) Beschriftungen in Bildschirmkoordinaten */
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const occ: Rect[] = a.occ.slice(); const S = (x: number, y: number): [number, number] => [x * z + tx, y * z + ty];
  const text = (s: string, sx: number, sy: number, ang: number, size: number, col: string, italic = false): boolean => {
    ctx.font = `${italic ? 'italic ' : ''}600 ${size}px system-ui, -apple-system, sans-serif`; const tw = ctx.measureText(s).width; const ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang)); const bw = tw * ca + (size + 3) * sa + 4, bh = tw * sa + (size + 3) * ca + 4; const r = rectOf(sx, sy, bw, bh);
    if (r.x0 < 2 || r.y0 < 2 || r.x1 > w - 2 || r.y1 > h - 2) return false; for (const o of occ) if (ro(o, r)) return false; occ.push(r);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = pal.halo; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore(); st.labels++; return true; };
  const inV = (x: number, y: number, pad = 0): boolean => x > vx0 - pad && x < vx1 + pad && y > vy0 - pad && y < vy1 + pad;
  if (rel > 1.1) { const done = new Set<string>(); for (const q of a.G.shields) { if (!inV(q.x, q.y, 100) || done.has(q.ref + Math.round(q.x / 4000) + Math.round(q.y / 4000))) continue; const [sx, sy] = S(q.x, q.y); const wdt = q.ref.length * 6.4 + 10; const r = rectOf(sx, sy, wdt, 15); if (r.x1 < 0 || r.y1 < 0 || r.x0 > w || r.y0 > h || occ.some((o) => ro(o, r))) continue; occ.push(r); done.add(q.ref + Math.round(q.x / 4000) + Math.round(q.y / 4000)); st.labels++;
    ctx.fillStyle = q.kind === 0 ? '#1d4ed8' : '#facc15'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(r.x0 + 1, r.y0 + 1, wdt, 13, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = q.kind === 0 ? '#fff' : '#1f2937'; ctx.font = '800 9.5px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.ref, r.x0 + 1 + wdt / 2, r.y0 + 8); } }
  if (rel > 1.4) for (const wt of map.water) if (wt.name) { const m = wt.pts[Math.floor(wt.pts.length / 2)]; if (inV(m[0], m[1], 300)) { const [sx, sy] = S(m[0], m[1]); text(wt.name, sx, sy, 0, 10.5, pal.waterTxt, true); } }
  if (rel > 2) for (const pk of map.parks) if (pk.name) { let cx0 = 0, cy0 = 0; for (const q of pk.pts) { cx0 += q[0]; cy0 += q[1]; } cx0 /= pk.pts.length; cy0 /= pk.pts.length; if (inV(cx0, cy0, 300)) { const [sx, sy] = S(cx0, cy0); text(pk.name, sx, sy, 0, 10, '#3f7a35'); } }
  /* Straßennamen: erst ab mittlerem Zoom, je Name höchstens einmal, nur ohne Überschneidung */
  if (rel > 3.2) { const cand: { x: number; y: number; ang: number; name: string; len: number }[] = [];
    for (const t of vis) for (const s of t.streets) { const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2; if (!inV(mx, my, 50) || s.len * z < s.name.length * 5.4 + 16) continue; let ang = Math.atan2(s.y2 - s.y1, s.x2 - s.x1); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI; cand.push({ x: mx, y: my, ang, name: s.name, len: s.len }); }
    for (const q of a.G.local) { if (q.kind < 2 || !inV(q.x, q.y, 50) || q.len * z < q.name.length * 5.4 + 16) continue; cand.push({ x: q.x, y: q.y, ang: q.ang * Math.PI / 180, name: q.name, len: q.len }); }
    cand.sort((p, q) => q.len - p.len); const seen = new Set<string>(); let n = 0; for (const q of cand) { if (seen.has(q.name) || n > 45) continue; const [sx, sy] = S(q.x, q.y); if (text(q.name.length > 24 ? q.name.slice(0, 23) + '…' : q.name, sx, sy, q.ang, 9.5, pal.txt)) { seen.add(q.name); n++; } } }
  return st;
}
export type { RmPt };
