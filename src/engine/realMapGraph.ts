import type { RealMap, RmEdge, RmPt, RoadKindName } from '../types/realMap';

/**
 * v1.70.0 Straßengraph der lokalen Stadtkarte – rein, deterministisch, ohne Store/UI/Zufall.
 * Dijkstra nach Fahrzeit (Autobahn schneller als Anliegerstraße), km und Minuten je Route, Adressen auf echten Straßennamen.
 */
export const KIND_NAMES: RoadKindName[] = ['motorway', 'primary', 'secondary', 'local'];
export const SPEED_KMH = [90, 48, 38, 28] as const;
/** Gleiche Umrechnung wie im Kartenbauer (`scripts/build-city-maps.mjs`): Verkehr/Parken + Übergabe. */
export const MIN_FACTOR = 1.12; export const MIN_FIXED = 4;
export interface AdjE { to: number; h: number; len: number; e: number }
export interface RoadNet { map: RealMap; adj: AdjE[][]; cache: Map<string, number[]>; zoneEdges: Map<number, number[]> }

const nets = new WeakMap<RealMap, RoadNet>();
export const dist2 = (a: RmPt, b: RmPt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function netOf(map: RealMap): RoadNet {
  const hit = nets.get(map); if (hit) return hit;
  const n = map.roads.nodes.length; const adj: AdjE[][] = Array.from({ length: n }, () => []); const zoneEdges = new Map<number, number[]>();
  map.roads.edges.forEach((ed: RmEdge, i) => { const len = dist2(map.roads.nodes[ed[0]], map.roads.nodes[ed[1]]); const h = len / 1000 / SPEED_KMH[ed[2]]; adj[ed[0]].push({ to: ed[1], h, len, e: i }); adj[ed[1]].push({ to: ed[0], h, len, e: i });
    if (ed[2] === 3 && ed[3] >= 0 && ed[6] >= 0 && len > 60) zoneEdges.set(ed[6], [...(zoneEdges.get(ed[6]) ?? []), i]); });
  const net: RoadNet = { map, adj, cache: new Map(), zoneEdges }; nets.set(map, net); return net;
}

class Heap { private a: [number, number][] = []; get size() { return this.a.length; }
  push(k: number, v: number) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] < a[i][0] || (a[p][0] === a[i][0] && a[p][1] <= a[i][1])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop(): [number, number] { const a = this.a; const top = a[0]; const last = a.pop()!; if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; const lt = (x: number, y: number) => a[x][0] < a[y][0] || (a[x][0] === a[y][0] && a[x][1] < a[y][1]); if (l < a.length && lt(l, m)) m = l; if (r < a.length && lt(r, m)) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } }

/** Schnellster Weg (Knoten-Indizes); Gleichstand → kleinerer Knotenindex. Gecacht je Graph. */
export function shortestPath(net: RoadNet, from: number, to: number): number[] {
  const n = net.adj.length; if (from < 0 || to < 0 || from >= n || to >= n) return []; if (from === to) return [from];
  const key = `${from}>${to}`; const hit = net.cache.get(key); if (hit) return hit;
  const d = new Float64Array(n).fill(Infinity); const prev = new Int32Array(n).fill(-1); d[from] = 0; const h = new Heap(); h.push(0, from);
  while (h.size) { const [du, u] = h.pop(); if (du > d[u] + 1e-12) continue; if (u === to) break;
    for (const e of net.adj[u]) { const nd = du + e.h; if (nd < d[e.to] - 1e-12 || (Math.abs(nd - d[e.to]) <= 1e-12 && u < prev[e.to])) { d[e.to] = nd; prev[e.to] = u; h.push(nd, e.to); } } }
  if (!Number.isFinite(d[to])) return [];
  const out = [to]; while (out[0] !== from) out.unshift(prev[out[0]]);
  if (net.cache.size > 3000) net.cache.clear(); net.cache.set(key, out); return out;
}
export interface RouteInfo { path: number[]; pts: RmPt[]; km: number; min: number; edges: number[] }
export function routeInfo(net: RoadNet, from: number, to: number): RouteInfo {
  const path = shortestPath(net, from, to); const pts = path.map((i) => net.map.roads.nodes[i]); let km = 0, h = 0; const edges: number[] = [];
  for (let i = 1; i < path.length; i++) { const e = net.adj[path[i - 1]].find((x) => x.to === path[i]); if (e) { km += e.len / 1000; h += e.h; edges.push(e.e); } }
  return { path, pts, km: Math.round(km * 10) / 10, min: Math.round(h * 60 * MIN_FACTOR + MIN_FIXED), edges };
}
export const polylineLen = (pts: RmPt[]): number => { let t = 0; for (let i = 1; i < pts.length; i++) t += dist2(pts[i - 1], pts[i]); return t; };
/** Position + Fahrtrichtung (Grad, Bildschirmrichtung) bei Anteil t der Polylinie. */
export function poseAlong(pts: RmPt[], t: number): { x: number; y: number; ang: number } {
  if (!pts.length) return { x: 0, y: 0, ang: 0 }; if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], ang: 0 };
  const tot = polylineLen(pts); let want = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 1; i < pts.length; i++) { const l = dist2(pts[i - 1], pts[i]); if (want <= l || i === pts.length - 1) { const k = l ? Math.min(1, want / l) : 0; return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, ang: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180 / Math.PI }; } want -= l; }
  return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], ang: 0 };
}
export function nearestNode(map: RealMap, p: RmPt): number { let b = -1, bd = Infinity; map.roads.nodes.forEach((n, i) => { const d = (n[0] - p[0]) ** 2 + (n[1] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }

const hashStr = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
export interface Address { zoneId: string; street: string; no: number; pt: RmPt; node: number; edge: number }
/** Deterministische Adresse auf einer echten Anliegerstraße der Zone (nie außerhalb); `taken` verhindert doppelte Adressen. */
export function addressFor(net: RoadNet, zoneId: string, seed: string, taken?: Set<string>): Address | null {
  const map = net.map; const zi = map.zones.findIndex((z) => z.id === zoneId); if (zi < 0) return null;
  const es = net.zoneEdges.get(zi) ?? []; if (!es.length) { const z = map.zones[zi]; return { zoneId, street: z.streets[0] ?? '', no: 1, pt: z.center, node: z.anchor, edge: -1 }; }
  for (let k = 0; k < 24; k++) {
    const h = hashStr(`${seed}#${k}`); const ei = es[h % es.length]; const ed = map.roads.edges[ei]; const t = 0.2 + ((h >>> 8) % 60) / 100; const a = map.roads.nodes[ed[0]], b = map.roads.nodes[ed[1]];
    if (k < 23 && !inPoly(map.zones[zi].polygon, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) continue; // Adresse strikt im eigenen Stadtteil/Umland
    const no = 1 + 2 * (((h >>> 16) % 48)) + ((h >>> 5) & 1); const key = `${ei}:${no}`; if (taken?.has(key) && k < 23) continue; taken?.add(key);
    return { zoneId, street: map.roads.names[ed[3]], no, pt: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], node: t < 0.5 ? ed[0] : ed[1], edge: ei };
  }
  return null;
}
/** Punkt-in-Polygon (Strahlverfahren). */
export function inPoly(poly: RmPt[], p: RmPt): boolean { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }
export const fmtKm = (km: number): string => km.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Zone, in der ein Punkt liegt (Polygon-Test). */
export function zoneAt(map: RealMap, p: RmPt): string | null { for (const z of map.zones) { let c = false; const poly = z.polygon; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } if (c) return z.id; } return null; }
/** Verbindungs-Check: alle Knoten in einer Komponente? */
export function isConnected(map: RealMap): boolean { const net = netOf(map); const n = net.adj.length; if (!n) return false; const seen = new Uint8Array(n); const st = [0]; seen[0] = 1; let c = 1; while (st.length) { const u = st.pop()!; for (const e of net.adj[u]) if (!seen[e.to]) { seen[e.to] = 1; c++; st.push(e.to); } } return c === n; }
