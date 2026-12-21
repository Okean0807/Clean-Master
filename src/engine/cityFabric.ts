import type { RealMap, RmPt, RmIncome } from '../types/realMap';
import { inPoly } from './realMapGraph';

/**
 * v1.70.0-Nachtrag Stadtgewebe: deterministische, rein lokale Erzeugung von Straßenraster, Gebäudegrundrissen, Bahnstrecken, Feldern/Wäldern und Parkbäumen
 * aus dem Kartenpaket (`RealMap`). Alles per Hash-Strom (Stadt-ID + Kachel/Zelle) – kein Spiel-RNG, kein Date.now/Math.random, keine Netzwerkzugriffe.
 * Die Bebauung entsteht lazy je Kachel (600 m); ein grobes Siedlungsraster (200 m) deckt den Überblick ab.
 */
export const TILE = 600; const LAND = 120; const COARSE = 200; const COARSE_PAD = 7000;
export type BldKind = 0 | 1 | 2 | 3 | 4; // 0 Wohnhaus · 1 Altstadt (warm) · 2 Villa · 3 Halle/Gewerbe · 4 Zeilenbau/Turm
export interface FStreet { x1: number; y1: number; x2: number; y2: number; name: string; len: number }
export interface FabricTile {
  ix: number; iy: number;
  /** Gebäude: 8 Zahlen je Haus (4 Ecken) */ bld: Float32Array; bk: Uint8Array; bh: Uint8Array;
  /** Innenblöcke je bebauter Zelle (4 Ecken), Art */ blk: Float32Array; blkK: Uint8Array;
  /** Gärten (Villen) als Vierecke */ garden: Float32Array;
  streets: FStreet[]; /** Segmente x1,y1,x2,y2 für den Pfad */ st: Float32Array;
  /** Land: x,y,Größe */ fld: Float32Array; fldK: Uint8Array; /** Bäume x,y,r */ trees: Float32Array;
}
export interface ZoneInfo { i: number; cx: number; cy: number; R: number; Rc: number; ang: number; ca: number; sa: number; B: number; old: boolean; bb: [number, number, number, number]; cls: RmIncome; sub: boolean }
export interface Coarse { x0: number; y0: number; cell: number; w: number; h: number; kind: Uint8Array; u: Uint8Array; /** Rauschen Wald/Wiese (0–255) */ n: Uint8Array; /** Feldton-Mix (0–255) */ m: Uint8Array }
export interface Fabric {
  map: RealMap; seed: number; zones: ZoneInfo[]; coarse: Coarse;
  rail: number[][]; ext: { k: 0 | 1 | 2; pts: number[] }[]; parkTrees: Float32Array; parkPaths: number[][];
  tile(ix: number, iy: number): FabricTile; has(ix: number, iy: number): boolean; /** Kachel liegt (laut Grobraster) im Siedlungsgebiet */ urbanTile(ix: number, iy: number): boolean;
  nearestBuilding(x: number, y: number, maxD: number): { pts: number[]; kind: BldKind; cx: number; cy: number } | null;
  urb(x: number, y: number): { u: number; zi: number; ind: boolean };
  buildingCount(): number;
}

const GENERIC = ['Bahnhofstraße', 'Gartenstraße', 'Schulstraße', 'Goethestraße', 'Schillerstraße', 'Lindenallee', 'Am Markt', 'Kirchweg', 'Rosenweg', 'Birkenweg', 'Waldstraße', 'Mühlenweg', 'Bergstraße', 'Feldstraße', 'Ringstraße', 'Hauptstraße', 'Poststraße', 'Wiesenweg', 'Eichenstraße', 'Ahornweg', 'Dorfstraße', 'Industriestraße', 'Am Anger', 'Uferweg', 'Brunnenstraße', 'Friedhofsweg', 'Marktstraße', 'Mozartstraße', 'Parkstraße', 'Sonnenweg'];
const KB = [{ w: 0, r: 15 }, { w: 1, r: 12 }, { w: 2, r: 10 }, { w: 3, r: 8 }];

class Idx {
  m = new Map<number, number[]>(); s: number[] = []; constructor(private cell: number) {}
  private key(ix: number, iy: number): number { return (ix + 4096) * 8192 + (iy + 4096); }
  add(x1: number, y1: number, x2: number, y2: number, r: number): void {
    const id = this.s.length / 5; this.s.push(x1, y1, x2, y2, r); const L = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(1, Math.ceil(L / 60)); const c = this.cell;
    for (let k = 0; k <= n; k++) { const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n; const k0 = this.key(Math.floor(x / c), Math.floor(y / c)); const a = this.m.get(k0); if (!a) this.m.set(k0, [id]); else if (a[a.length - 1] !== id) a.push(id); }
  }
  near(x: number, y: number, pad: number): boolean {
    const c = this.cell; const rg = Math.ceil((pad + 60) / c); const cx = Math.floor(x / c), cy = Math.floor(y / c);
    for (let i = -rg; i <= rg; i++) for (let j = -rg; j <= rg; j++) { const a = this.m.get(this.key(cx + i, cy + j)); if (!a) continue;
      for (const id of a) { const o = id * 5; const ax = this.s[o], ay = this.s[o + 1], bx = this.s[o + 2], by = this.s[o + 3]; const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy; const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0; const qx = ax + dx * t - x, qy = ay + dy * t - y; const rr = this.s[o + 4] + pad; if (qx * qx + qy * qy < rr * rr) return true; } }
    return false;
  }
}
const bboxOf = (p: RmPt[]): [number, number, number, number] => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return [x0, y0, x1, y1]; };
const hashStr = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };

const cache = new WeakMap<RealMap, Fabric>();
export function fabricOf(map: RealMap): Fabric { let f = cache.get(map); if (!f) { f = make(map); cache.set(map, f); } return f; }

function make(map: RealMap): Fabric {
  const seed = hashStr('fabric:' + map.id);
  const hf = (a: number, b: number, c: number, d = 0): number => { let h = (seed ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, -2048144777) ^ Math.imul(d | 0, -1028477379)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const nodes = map.roads.nodes;
  /* Zonen-Parameter */
  const zones: ZoneInfo[] = map.zones.map((z, i) => {
    const bb = bboxOf(z.polygon); let a = 0; for (let k = 0, j = z.polygon.length - 1; k < z.polygon.length; j = k++) a += z.polygon[j][0] * z.polygon[k][1] - z.polygon[k][0] * z.polygon[j][1]; const area = Math.abs(a) / 2; const R = Math.sqrt(area / Math.PI);
    let sx = 0, sy = 0; for (const e of map.roads.edges) { if (e[6] !== i || e[2] === 0) continue; const p = nodes[e[0]], q = nodes[e[1]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const ph = Math.atan2(q[1] - p[1], q[0] - p[0]) * 4; sx += l * Math.cos(ph); sy += l * Math.sin(ph); }
    const ang = Math.abs(sx) + Math.abs(sy) > 1 ? Math.atan2(sy, sx) / 4 : hf(i, 0, 7) * Math.PI / 2;
    const old = !z.isSuburb && /Altstadt|Mitte|Innenstadt/i.test(z.name);
    const B = old ? 70 : z.isSuburb ? (z.incomeClass === 'ARBEITER' ? 140 : 88) : z.incomeClass === 'BRENNPUNKT' ? 110 : z.incomeClass === 'ARBEITER' ? 130 : z.incomeClass === 'LUXUS' ? 120 : z.incomeClass === 'GEHOBEN' ? 95 : 85;
    return { i, cx: z.center[0], cy: z.center[1], R, Rc: Math.max(1100, Math.min(2000, R * 0.28)), ang, ca: Math.cos(ang), sa: Math.sin(ang), B, old, bb, cls: z.incomeClass, sub: z.isSuburb };
  });
  /* Hindernis-Indizes */
  const roadIdx = new Idx(250); const majIdx = new Idx(400); const majHard = new Idx(400); const obsIdx = new Idx(250);
  for (const e of map.roads.edges) { const p = nodes[e[0]], q = nodes[e[1]]; const r = KB[e[2]].r; roadIdx.add(p[0], p[1], q[0], q[1], r); if (e[2] <= 2) majIdx.add(p[0], p[1], q[0], q[1], 0); if (e[2] <= 1) majHard.add(p[0], p[1], q[0], q[1], 0); }
  for (const w of map.water) for (let k = 1; k < w.pts.length; k++) obsIdx.add(w.pts[k - 1][0], w.pts[k - 1][1], w.pts[k][0], w.pts[k][1], w.kind === 'line' ? (w.w ?? 60) / 2 + 3 : 3);
  const waterA = map.water.filter((w) => w.kind === 'area').map((w) => ({ p: w.pts, bb: bboxOf(w.pts) })); const parks = map.parks.map((p) => ({ p: p.pts, bb: bboxOf(p.pts) }));
  const inBB = (b: number[], x: number, y: number, pad = 0): boolean => x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
  const inWaterA = (x: number, y: number): boolean => { for (const w of waterA) if (inBB(w.bb, x, y) && inPoly(w.p, [x, y])) return true; return false; };
  const inPark = (x: number, y: number): boolean => { for (const w of parks) if (inBB(w.bb, x, y) && inPoly(w.p, [x, y])) return true; return false; };
  /* Bahn: Hbf = Zentrum der Altstadt, Strecken zu den Umland-Zentren */
  const hb = zones.find((z) => z.old) ?? zones.find((z) => !z.sub) ?? zones[0]; const rail: number[][] = [];
  const subs = zones.filter((z) => z.sub).sort((a, b) => Math.atan2(a.cy - hb.cy, a.cx - hb.cx) - Math.atan2(b.cy - hb.cy, b.cx - hb.cx));
  const targets: [number, number][] = subs.map((z) => [z.cx, z.cy]); if (targets.length < 5) { const far = zones.filter((z) => !z.sub).sort((a, b) => Math.hypot(b.cx - hb.cx, b.cy - hb.cy) - Math.hypot(a.cx - hb.cx, a.cy - hb.cy))[0]; if (far && targets.length < 4) targets.push([far.cx, far.cy]); }
  targets.slice(0, 5).forEach((t, k) => { const L = Math.hypot(t[0] - hb.cx, t[1] - hb.cy); const nx = -(t[1] - hb.cy) / L, ny = (t[0] - hb.cx) / L; const amp = (hf(k, 1, 9) - 0.5) * 0.18 * L; const n = Math.max(6, Math.ceil(L / 350)); const pts: number[] = [];
    for (let i = 0; i <= n; i++) { const f = i / n; const w = Math.sin(f * Math.PI) * amp * (0.7 + 0.3 * Math.sin(f * 7 + k)); pts.push(hb.cx + (t[0] - hb.cx) * f + nx * w, hb.cy + (t[1] - hb.cy) * f + ny * w); }
    rail.push(pts); for (let i = 2; i < pts.length; i += 2) obsIdx.add(pts[i - 2], pts[i - 1], pts[i], pts[i + 1], 16); });
  const zoneAtPt = (x: number, y: number): number => { for (const z of zones) if (inBB(z.bb, x, y) && inPoly(map.zones[z.i].polygon, [x, y])) return z.i; return -1; };
  /* Fortsetzung von Autobahnen/Flüssen über den Kartenrand */
  const ext: Fabric['ext'] = []; const deg = new Map<number, number>(); for (const e of map.roads.edges) if (e[2] <= 1) { deg.set(e[0], (deg.get(e[0]) ?? 0) + 1); deg.set(e[1], (deg.get(e[1]) ?? 0) + 1); }
  for (const e of map.roads.edges) { if (e[2] > 1) continue; for (const [a, b] of [[e[0], e[1]], [e[1], e[0]]] as const) if (deg.get(a) === 1 && zoneAtPt(nodes[a][0], nodes[a][1]) < 0) { const p = nodes[a], q = nodes[b]; const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; ext.push({ k: e[2] as 0 | 1, pts: [p[0], p[1], p[0] + (p[0] - q[0]) / L * (e[2] === 0 ? 9000 : 3500), p[1] + (p[1] - q[1]) / L * (e[2] === 0 ? 9000 : 3500)] }); } }
  for (const w of map.water) if (w.kind === 'line' && w.pts.length > 1) { const n = w.pts.length; for (const [a, b] of [[0, 1], [n - 1, n - 2]]) { const p = w.pts[a], q = w.pts[b]; const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; ext.push({ k: 2, pts: [p[0], p[1], p[0] + (p[0] - q[0]) / L * 9000, p[1] + (p[1] - q[1]) / L * 9000, (w.w ?? 60) as number] }); } }
  /* Parks: Bäume + Wege */
  const trees: number[] = []; const parkPaths: number[][] = [];
  parks.forEach((pk, k) => { const [x0, y0, x1, y1] = pk.bb; const sp = Math.max(38, Math.sqrt(((x1 - x0) * (y1 - y0)) / 1400)); for (let x = x0; x < x1; x += sp) for (let y = y0; y < y1; y += sp) { const px = x + (hf(Math.floor(x), Math.floor(y), k, 3) - 0.5) * sp * 0.9, py = y + (hf(Math.floor(x), Math.floor(y), k, 4) - 0.5) * sp * 0.9; if (hf(Math.floor(x), Math.floor(y), k, 5) < 0.8 && inPoly(pk.p, [px, py])) trees.push(px, py, 7 + hf(Math.floor(x), Math.floor(y), k, 6) * 6); }
    for (let w = 0; w < 3; w++) { const a = pk.p[Math.floor(hf(k, w, 11) * pk.p.length)], b = pk.p[Math.floor(hf(k, w, 12) * pk.p.length)]; const mx = (a[0] + b[0]) / 2 + (hf(k, w, 13) - 0.5) * 300, my = (a[1] + b[1]) / 2 + (hf(k, w, 14) - 0.5) * 300; const line: number[] = []; for (let s = 0; s <= 10; s++) { const f = s / 10; const u = 1 - f; line.push(u * u * a[0] + 2 * u * f * mx + f * f * b[0], u * u * a[1] + 2 * u * f * my + f * f * b[1]); } parkPaths.push(line); } });
  const parkTrees = new Float32Array(trees);

  const urb = (x: number, y: number): { u: number; zi: number; ind: boolean } => {
    const zi = zoneAtPt(x, y); if (zi < 0) return { u: 0, zi, ind: false }; const z = zones[zi]; const d = Math.hypot(x - z.cx, y - z.cy);
    if (!z.sub) { const base = z.old ? 1 : z.cls === 'BRENNPUNKT' ? 0.95 : z.cls === 'BUERGERLICH' ? 0.9 : z.cls === 'GEHOBEN' ? 0.85 : z.cls === 'ARBEITER' ? 0.82 : 0.75; let u = Math.max(0, Math.min(1, base * (1.08 - 0.62 * Math.pow(d / z.R, 1.5)))); if (u < 0.6 && majIdx.near(x, y, 180)) u = 0.6; return { u, zi, ind: false }; }
    const dd = d / z.Rc; let u = dd < 0.7 ? 0.97 : Math.max(0, 1 - (dd - 0.7) / 0.6); let ind = false;
    if (u < 0.5 && d < z.Rc * 2.6 && majHard.near(x, y, 330)) { u = 0.78; ind = true; } else if (z.cls === 'ARBEITER' && dd > 0.55 && dd < 1.5 && u > 0) ind = true;
    return { u, zi, ind };
  };
  /* Grobes Siedlungs-/Landraster (Überblick, weich skaliert) */
  const bx0 = map.bounds.x0 - COARSE_PAD, by0 = map.bounds.y0 - COARSE_PAD, bx1 = map.bounds.x1 + COARSE_PAD, by1 = map.bounds.y1 + COARSE_PAD; const cw = Math.ceil((bx1 - bx0) / COARSE), ch = Math.ceil((by1 - by0) / COARSE);
  const vn = (x: number, y: number, k: number, sc = 1100): number => { const gx = x / sc, gy = y / sc; const ix = Math.floor(gx), iy = Math.floor(gy); const fx = gx - ix, fy = gy - iy; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hf(ix, iy, k), b = hf(ix + 1, iy, k), c = hf(ix, iy + 1, k), d = hf(ix + 1, iy + 1, k); return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy; };
  const landKind = (x: number, y: number): number => { const n = vn(x, y, 21); if (n > 0.66) return 4; if (n > 0.5) return 3; const m = hf(Math.floor(x / 260), Math.floor(y / 190), 22); return m < 0.4 ? 1 : m < 0.75 ? 2 : 5; };
  const ck = new Uint8Array(cw * ch), cu = new Uint8Array(cw * ch), cn = new Uint8Array(cw * ch), cm = new Uint8Array(cw * ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const x = bx0 + (i + 0.5) * COARSE, y = by0 + (j + 0.5) * COARSE; const r = urb(x, y); const o = j * cw + i; cu[o] = Math.round(r.u * 255); cn[o] = Math.round(vn(x, y, 21) * 255); cm[o] = Math.round(vn(x + 3000, y - 2000, 23) * 255); ck[o] = r.u > 0.12 ? 0 : (r.zi >= 0 && !zones[r.zi].sub ? 0 : landKind(x, y)); }
  const coarse: Coarse = { x0: bx0, y0: by0, cell: COARSE, w: cw, h: ch, kind: ck, u: cu, n: cn, m: cm };

  /* Kacheln */
  const tiles = new Map<number, FabricTile>(); const key = (ix: number, iy: number): number => (ix + 4096) * 8192 + (iy + 4096);
  const memo = new Map<number, boolean>();
  const blocked = (x: number, y: number, pad: number): boolean => inWaterA(x, y) || inPark(x, y) || roadIdx.near(x, y, pad) || obsIdx.near(x, y, pad);
  const cellKey = (zi: number, i: number, j: number): number => ((zi * 2048 + (i + 1024)) * 2048) + (j + 1024);
  const cellGeom = (z: ZoneInfo, i: number, j: number): { x: number; y: number; h: number } => { const u = (i + 0.5) * z.B, v = (j + 0.5) * z.B; return { x: z.cx + z.ca * u - z.sa * v, y: z.cy + z.sa * u + z.ca * v, h: z.B / 2 - 7 }; };
  const isBuilt = (zi: number, i: number, j: number): boolean => {
    const k = cellKey(zi, i, j); const c = memo.get(k); if (c !== undefined) return c; const z = zones[zi]; const g = cellGeom(z, i, j); const poly = map.zones[zi].polygon; let ok = inBB(z.bb, g.x, g.y) && inPoly(poly, [g.x, g.y]);
    if (ok) { const r = urb(g.x, g.y); ok = r.zi === zi && (0.4 * hf(i, j, zi, 1) + 0.6 * vn(g.x, g.y, 51, 360)) < Math.max(0, Math.min(1, (r.u - 0.12) * 1.5)) * 0.9 + (r.u > 0.8 ? 0.2 : 0); }
    if (ok) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const px = g.x + z.ca * g.h * sx * 0.9 - z.sa * g.h * sy * 0.9, py = g.y + z.sa * g.h * sx * 0.9 + z.ca * g.h * sy * 0.9; if (!inPoly(poly, [px, py]) || inWaterA(px, py) || inPark(px, py)) { ok = false; break; } }
    if (ok && (inWaterA(g.x, g.y) || obsIdx.near(g.x, g.y, g.h * 0.6))) ok = false;
    if (memo.size > 300000) memo.clear(); memo.set(k, ok); return ok;
  };
  const build = (ix: number, iy: number): FabricTile => {
    const x0 = ix * TILE, y0 = iy * TILE, x1 = x0 + TILE, y1 = y0 + TILE;
    const bld: number[] = [], bk: number[] = [], bh: number[] = [], blk: number[] = [], blkK: number[] = [], garden: number[] = [], fld: number[] = [], fldK: number[] = [], tr: number[] = [];
    /* Land */
    for (let cy = Math.floor(y0 / LAND); cy < Math.ceil(y1 / LAND); cy++) for (let cx = Math.floor(x0 / LAND); cx < Math.ceil(x1 / LAND); cx++) {
      const px = (cx + 0.5) * LAND, py = (cy + 0.5) * LAND; const r = urb(px, py); if (r.zi >= 0 && (!zones[r.zi].sub || r.u > 0.12)) continue; const kd = landKind(px, py);
      fld.push(cx * LAND, cy * LAND, LAND); fldK.push(kd);
      if (kd === 4) for (let t = 0; t < 4; t++) tr.push(cx * LAND + hf(cx, cy, t, 31) * LAND, cy * LAND + hf(cx, cy, t, 32) * LAND, 6 + hf(cx, cy, t, 33) * 4);
      else if (kd === 3 && hf(cx, cy, 34) < 0.18) tr.push(px + (hf(cx, cy, 35) - 0.5) * 60, py + (hf(cx, cy, 36) - 0.5) * 60, 5 + hf(cx, cy, 37) * 3);
    }
    /* Zonen-Raster */
    const edgeSets = new Map<string, Set<number>>(); const lineName = new Map<string, string>();
    for (const z of zones) {
      if (z.bb[2] < x0 || z.bb[0] > x1 || z.bb[3] < y0 || z.bb[1] > y1) continue; const zone = map.zones[z.i]; const B = z.B;
      const us: number[] = [], vs: number[] = []; for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { us.push((px - z.cx) * z.ca + (py - z.cy) * z.sa); vs.push(-(px - z.cx) * z.sa + (py - z.cy) * z.ca); }
      const i0 = Math.floor(Math.min(...us) / B) - 1, i1 = Math.ceil(Math.max(...us) / B) + 1, j0 = Math.floor(Math.min(...vs) / B) - 1, j1 = Math.ceil(Math.max(...vs) / B) + 1;
      const pool = [...zone.streets, ...GENERIC];
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const g = cellGeom(z, i, j); if (g.x < x0 || g.x >= x1 || g.y < y0 || g.y >= y1) continue; if (!isBuilt(z.i, i, j)) continue;
        const r = urb(g.x, g.y); const h = g.h; const ca = z.ca, sa = z.sa;
        const P = (du: number, dv: number): [number, number] => [g.x + ca * du - sa * dv, g.y + sa * du + ca * dv];
        const typ: 'old' | 'villa' | 'rows' | 'zeilen' | 'ind' | 'plat' = r.ind ? 'ind' : z.old ? 'old' : z.sub ? (hf(i, j, z.i, 8) < 0.45 ? 'villa' : 'rows') : z.cls === 'LUXUS' ? 'villa' : z.cls === 'BRENNPUNKT' ? 'plat' : z.cls === 'ARBEITER' ? (hf(i, j, z.i, 9) < 0.7 ? 'ind' : 'rows') : hf(i, j, z.i, 10) < 0.4 ? 'zeilen' : 'rows';
        const kind: BldKind = typ === 'old' ? 1 : typ === 'villa' ? 2 : typ === 'ind' ? 3 : typ === 'plat' ? 4 : 0;
        const bq = [...P(-h, -h), ...P(h, -h), ...P(h, h), ...P(-h, h)]; blk.push(...bq); blkK.push(kind);
        /* Straßen (Zellrand) */
        const add = (axis: 'u' | 'v', line: number, seg: number): void => { const k = `${z.i}|${axis}|${line}`; let s = edgeSets.get(k); if (!s) { s = new Set(); edgeSets.set(k, s); lineName.set(k, pool[Math.floor(hf(z.i, line * 2 + (axis === 'u' ? 0 : 1), 41) * pool.length)]); } s.add(seg); };
        add('u', i, j); add('u', i + 1, j); add('v', j, i); add('v', j + 1, i);
        /* Gebäude */
        const put = (du: number, dv: number, hl: number, hw: number, rot: number, kd: BldKind, ht: number): void => {
          const c = Math.cos(rot), s = Math.sin(rot); const [cx0, cy0] = P(du, dv); const ax = (ca * c - sa * s), ay = (sa * c + ca * s); const nx = -ay, ny = ax;
          const pts: number[] = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(cx0 + ax * hl * a + nx * hw * b, cy0 + ay * hl * a + ny * hw * b);
          if (blocked(cx0, cy0, 4)) return; for (let q = 0; q < 8; q += 2) if (blocked(pts[q], pts[q + 1], 3)) return;
          bld.push(...pts); bk.push(kd); bh.push(Math.max(3, Math.min(70, Math.round(ht))));
        };
        const rnd = (k: number): number => hf(i, j, z.i * 7 + k, 50);
        if (typ === 'old' || typ === 'rows') {
          const dp = (typ === 'old' ? 13.5 : 11.5) + rnd(1) * 2.5; const gap = typ === 'old' ? 1.2 : 3 + rnd(2) * 3; const hLo = typ === 'old' ? 14 : 9; const ids = [0, 1, 2, 3];
          if (typ === 'rows' && rnd(3) < 0.3) ids.splice(Math.floor(rnd(4) * 4), 1); // offene Ecke
          for (const side of ids) { const horiz = side < 2; const span = horiz ? h : h - dp; let pos = -span; let n = 0;
            while (pos < span - 6 && n < 12) { const len = Math.min(span - pos, 11 + hf(i * 13 + n, j, z.i + side, 51) * 14); if (len < 6) break; if (hf(i * 5 + n, j, z.i + side, 52) > (typ === 'old' ? 0.03 : 0.1)) { const mid = pos + len / 2; const off = (h - dp / 2) * (side % 2 === 0 ? -1 : 1); if (horiz) put(mid, off, (len - gap) / 2, dp / 2, 0, kind, hLo + hf(i, j + n, side, 53) * 9); else put(off, mid, dp / 2, (len - gap) / 2, 0, kind, hLo + hf(i, j + n, side, 53) * 9); } pos += len; n++; } }
        } else if (typ === 'zeilen') {
          for (let v = -h + 7; v < h - 5; v += 27) { let u = -h + 2; let n = 0; while (u < h - 14 && n < 4) { const len = 26 + hf(i + n, j, Math.round(v), 54) * 18; const L = Math.min(len, h - u - 1); if (L > 12) put(u + L / 2, v, L / 2 - 1.5, 5.3, 0, 0, 10 + hf(i, j, n, 55) * 6); u += L + 4; n++; } }
        } else if (typ === 'plat') {
          for (let v = -h + 9; v < h - 6; v += 30) { const len = 56 + rnd(Math.round(v)) * 20; const off = (rnd(5) - 0.5) * (2 * h - len) * 0.6; put(off, v, len / 2, 6, 0, 4, 20 + rnd(6) * 12); }
          if (rnd(7) < 0.35) put(h * 0.55 * (rnd(8) < 0.5 ? -1 : 1), 0, 8.5, 8.5, 0.2, 4, 42 + rnd(9) * 14);
        } else if (typ === 'villa') {
          const pl = 32; const n = Math.max(1, Math.floor(2 * h / pl)); const o = -(n * pl) / 2 + pl / 2; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (hf(i * 9 + a, j * 9 + b, z.i, 56) < 0.1) continue; const du = o + a * pl, dv = o + b * pl; const [gx, gy] = P(du, dv); const gq = [...P(du - 14, dv - 14), ...P(du + 14, dv - 14), ...P(du + 14, dv + 14), ...P(du - 14, dv + 14)]; if (!blocked(gx, gy, 4)) garden.push(...gq); put(du + (hf(i * 9 + a, j, b, 57) - 0.5) * 6, dv + (hf(i, j * 9 + b, a, 58) - 0.5) * 6, 5.6 + hf(i + a, j + b, 1, 59) * 2, 4.8 + hf(i + a, j + b, 2, 59) * 1.6, (hf(i + a, j + b, 3, 59) - 0.5) * 0.25, 2, 6 + hf(i + a, j + b, 4, 59) * 3); }
        } else {
          const one = rnd(1) < 0.4; if (one) put(0, 0, Math.min(46, h * 0.72), Math.min(30, h * 0.44), 0, 3, 9 + rnd(2) * 5); else for (const dv of [-h * 0.5, h * 0.5]) put((rnd(3) - 0.5) * 12, dv, Math.min(52, h * 0.78), Math.min(22, h * 0.3), 0, 3, 8 + rnd(4) * 6);
          if (rnd(5) < 0.25) put(-h * 0.3, 0, 12, 7, 0, 3, 6); // Anbau
        }
      }
    }
    /* Straßen aus Randmengen: aufeinanderfolgende Segmente zusammenfassen */
    const streets: FStreet[] = []; const st: number[] = [];
    edgeSets.forEach((set, k) => { const [zs, axis, ls] = k.split('|'); const z = zones[+zs]; const line = +ls; const segs = [...set].sort((a, b) => a - b); const name = lineName.get(k) ?? '';
      let a = segs[0], prev = a; const flush = (s0: number, s1: number): void => { const t0 = s0 * z.B, t1 = (s1 + 1) * z.B; const c = line * z.B;
        const p = axis === 'u' ? [z.cx + z.ca * c - z.sa * t0, z.cy + z.sa * c + z.ca * t0, z.cx + z.ca * c - z.sa * t1, z.cy + z.sa * c + z.ca * t1] : [z.cx + z.ca * t0 - z.sa * c, z.cy + z.sa * t0 + z.ca * c, z.cx + z.ca * t1 - z.sa * c, z.cy + z.sa * t1 + z.ca * c];
        streets.push({ x1: p[0], y1: p[1], x2: p[2], y2: p[3], name, len: t1 - t0 }); st.push(p[0], p[1], p[2], p[3]); };
      for (let q = 1; q < segs.length; q++) { if (segs[q] !== prev + 1) { flush(a, prev); a = segs[q]; } prev = segs[q]; } flush(a, prev); });
    return { ix, iy, bld: new Float32Array(bld), bk: new Uint8Array(bk), bh: new Uint8Array(bh), blk: new Float32Array(blk), blkK: new Uint8Array(blkK), garden: new Float32Array(garden), streets, st: new Float32Array(st), fld: new Float32Array(fld), fldK: new Uint8Array(fldK), trees: new Float32Array(tr) };
  };
  const tile = (ix: number, iy: number): FabricTile => { const k = key(ix, iy); let t = tiles.get(k); if (!t) { if (tiles.size > 2800) tiles.clear(); t = build(ix, iy); tiles.set(k, t); } return t; };
  const nearestBuilding: Fabric['nearestBuilding'] = (x, y, maxD) => {
    const ix = Math.floor(x / TILE), iy = Math.floor(y / TILE); let best: { pts: number[]; kind: BldKind; cx: number; cy: number } | null = null; let bd = maxD;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = tile(ix + a, iy + b); for (let n = 0; n < t.bk.length; n++) { const o = n * 8; const cx = (t.bld[o] + t.bld[o + 4]) / 2, cy = (t.bld[o + 1] + t.bld[o + 5]) / 2; const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = { pts: Array.from(t.bld.subarray(o, o + 8)), kind: t.bk[n] as BldKind, cx, cy }; } } }
    return best;
  };
  const urbanTile = (ix: number, iy: number): boolean => { const c = coarse; const i0 = Math.floor((ix * TILE - c.x0) / c.cell), i1 = Math.floor(((ix + 1) * TILE - c.x0) / c.cell), j0 = Math.floor((iy * TILE - c.y0) / c.cell), j1 = Math.floor(((iy + 1) * TILE - c.y0) / c.cell); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (i >= 0 && j >= 0 && i < c.w && j < c.h && c.u[j * c.w + i] > 22) return true; return false; };
  const buildingCount = (): number => { let n = 0; for (const t of tiles.values()) n += t.bk.length; return n; };
  return { map, seed, zones, coarse, rail, ext, parkTrees, parkPaths, tile, has: (ix, iy) => tiles.has(key(ix, iy)), urbanTile, nearestBuilding, urb, buildingCount };
}
