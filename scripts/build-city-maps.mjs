#!/usr/bin/env node
/**
 * v1.70.0 – baut die lokalen Stadtkarten `public/maps/<id>.json` + `src/data/cityZones.ts` (reproduzierbar, deterministisch, 0 Netzwerk).
 * Quelle: `scripts/city-src/<id>.mjs` (handdigitalisierte WGS84-Näherung: Zonenzentren, Flüsse, Parks, Magistralen).
 * Ist Overpass erreichbar, lassen sich die Quellen daraus ersetzen; hier war das nicht möglich (siehe docs/reports/v1.70.0-report.md).
 * Zonen = Power-Diagramm (Zentren + Gewichte) im Kartenrahmen; Straßengraph = Magistralen (Quelle) + lokales Raster je Zone mit echten Straßennamen.
 *   node scripts/build-city-maps.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CITIES = ['hannover', 'hamburg', 'berlin', 'muenchen', 'koeln'];
const SPEED = [90, 48, 38, 28]; // km/h: Autobahn, Haupt-, Neben-, Anliegerstraße
const KIND = { motorway: 0, primary: 1, secondary: 2, local: 3 };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const rd = (v) => Math.round(v);

/* ───────── Geometrie ───────── */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }
function segInter(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]]; const den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; if (t < 1e-6 || t > 1 - 1e-6 || u < 1e-6 || u > 1 - 1e-6) return null; return { t, u, p: [a[0] + r[0] * t, a[1] + r[1] * t] }; }
function clipHalf(poly, n, c) { // behält n·p <= c
  const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; const da = n[0] * a[0] + n[1] * a[1] - c, db = n[0] * b[0] + n[1] * b[1] - c;
    if (da <= 0) out.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }
const centroid = (poly) => { let a = 0, x = 0, y = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; const f = p[0] * q[1] - q[0] * p[1]; a += f; x += (p[0] + q[0]) * f; y += (p[1] + q[1]) * f; } a /= 2; return a ? [x / (6 * a), y / (6 * a)] : poly[0]; };

function build(src) {
  const [lon0, lat0, lon1, lat1] = src.bbox; const clon = (lon0 + lon1) / 2, clat = (lat0 + lat1) / 2; const kx = Math.cos(clat * Math.PI / 180) * 111320, ky = 110574;
  const P = ([lon, lat]) => [(lon - clon) * kx, -(lat - clat) * ky];
  const B = { x0: -(lon1 - lon0) / 2 * kx, y0: -(lat1 - lat0) / 2 * ky, x1: (lon1 - lon0) / 2 * kx, y1: (lat1 - lat0) / 2 * ky };
  const rect = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]];

  /* Zonen: Power-Diagramm */
  const sites = [...src.zones.map((z, i) => ({ ...z, idx: i, c: P(z.c), w: (z.r * 1000) ** 2 })), ...(src.fillers ?? []).map((f, i) => ({ id: `f${i}`, filler: true, c: P(f), w: (900) ** 2 }))];
  for (const s of sites) { let poly = rect; for (const o of sites) { if (o === s) continue; const n = [2 * (o.c[0] - s.c[0]), 2 * (o.c[1] - s.c[1])]; const c = o.c[0] ** 2 + o.c[1] ** 2 - (s.c[0] ** 2 + s.c[1] ** 2) - (o.w - s.w); poly = clipHalf(poly, n, c); if (poly.length < 3) break; } s.poly = poly; }
  const zones = sites.filter((s) => !s.filter && !s.filler);
  const isSub = (s) => !!s.sub;
  // Stadtgrenze: Zellkanten Stadt|Vorort
  const border = [];
  for (const s of zones.filter((z) => !isSub(z))) for (let i = 0; i < s.poly.length; i++) { const a = s.poly[i], b = s.poly[(i + 1) % s.poly.length]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const di = (m[0] - s.c[0]) ** 2 + (m[1] - s.c[1]) ** 2 - s.w;
    if (sites.some((o) => o.sub && Math.abs((m[0] - o.c[0]) ** 2 + (m[1] - o.c[1]) ** 2 - o.w - di) < 2e4)) border.push([rd(a[0]), rd(a[1]), rd(b[0]), rd(b[1])]); }

  /* Wasser / Parks */
  const water = src.water.map((w) => ({ name: w.name, kind: w.kind, ...(w.w ? { w: w.w } : {}), pts: w.pts.map(P).map(([x, y]) => [rd(x), rd(y)]) }));
  const parks = src.parks.map((p) => ({ name: p.name, pts: p.pts.map(P).map(([x, y]) => [rd(x), rd(y)]) }));
  const wLines = []; const wAreas = [];
  for (const w of water) { if (w.kind === 'line') for (let i = 1; i < w.pts.length; i++) wLines.push([w.pts[i - 1], w.pts[i]]); else wAreas.push(w.pts); }
  const parkPolys = parks.map((p) => p.pts);
  const crossesWater = (a, b) => { for (const [c, d] of wLines) if (segInter(a, b, c, d)) return true; for (const poly of wAreas) { for (let i = 0; i < poly.length; i++) if (segInter(a, b, poly[i], poly[(i + 1) % poly.length])) return true; if (inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], poly)) return true; } return false; };
  const inWater = (p) => wAreas.some((poly) => inPoly(p, poly));
  const inPark = (p) => parkPolys.some((poly) => inPoly(p, poly));

  /* Graph */
  const nodes = []; const grid = new Map(); const SNAP = 35;
  const nodeAt = (p) => { const gx = Math.round(p[0] / SNAP), gy = Math.round(p[1] / SNAP); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const id of grid.get(`${gx + dx}:${gy + dy}`) ?? []) if (dist(nodes[id], p) < SNAP) return id; nodes.push([p[0], p[1]]); const id = nodes.length - 1; const k = `${gx}:${gy}`; grid.set(k, [...(grid.get(k) ?? []), id]); return id; };
  const edges = []; const eset = new Set(); const names = []; const refs = [];
  const nameIdx = (n) => { if (!n) return -1; let i = names.indexOf(n); if (i < 0) { names.push(n); i = names.length - 1; } return i; };
  const refIdx = (n) => { if (!n) return -1; let i = refs.indexOf(n); if (i < 0) { refs.push(n); i = refs.length - 1; } return i; };
  const addEdge = (a, b, kind, name, ref, z = -1, force = false) => { if (a === b) return; const k = a < b ? `${a}:${b}` : `${b}:${a}`; if (eset.has(k)) return; const br = crossesWater(nodes[a], nodes[b]); if (br && !force && kind === 3) return; eset.add(k); edges.push([a, b, kind, nameIdx(name), refIdx(ref), br ? 1 : 0, z]); return true; };

  /* Magistralen: Schnittpunkte einfügen, verdichten */
  const roads = src.roads.map((r) => ({ ...r, pts: r.pts.map(P) }));
  const withIns = roads.map((r) => ({ r, ins: r.pts.slice(0, -1).map(() => []) }));
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
    const a = roads[i], b = roads[j]; if ((a.kind === 'motorway') !== (b.kind === 'motorway') ) continue;
    for (let s = 0; s < a.pts.length - 1; s++) for (let t = 0; t < b.pts.length - 1; t++) { const x = segInter(a.pts[s], a.pts[s + 1], b.pts[t], b.pts[t + 1]); if (x) { withIns[i].ins[s].push({ t: x.t, p: x.p }); withIns[j].ins[t].push({ t: x.u, p: x.p }); } }
  }
  const arterNodes = []; const motorJunc = [];
  withIns.forEach(({ r, ins }) => {
    const pts = []; for (let s = 0; s < r.pts.length - 1; s++) { pts.push(r.pts[s]); ins[s].sort((a, b) => a.t - b.t).forEach((q) => pts.push(q.p)); } pts.push(r.pts[r.pts.length - 1]);
    const maxSeg = r.kind === 'motorway' ? 1500 : 650; const dense = []; for (let i = 0; i < pts.length; i++) { dense.push(pts[i]); if (i < pts.length - 1) { const d = dist(pts[i], pts[i + 1]); const n = Math.floor(d / maxSeg); for (let k = 1; k <= n; k++) { const f = k / (n + 1); dense.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]); } } }
    const ids = dense.map(nodeAt); let acc = 0;
    for (let i = 1; i < ids.length; i++) { addEdge(ids[i - 1], ids[i], KIND[r.kind], r.name, r.ref, -1, true); acc += dist(nodes[ids[i - 1]], nodes[ids[i]]); if (r.kind === 'motorway' && (acc > 2600 || i === ids.length - 1)) { motorJunc.push(ids[i]); acc = 0; } }
    if (r.kind === 'motorway') motorJunc.push(ids[0]);
    ids.forEach((id) => { if (r.kind !== 'motorway') arterNodes.push(id); });
  });
  const nonMotor = () => { const m = new Set(); for (const e of edges) if (e[2] !== 0) { m.add(e[0]); m.add(e[1]); } return m; };

  /* Lokale Raster je Zone */
  const latt = new Map(); // zoneIdx → nodeIds
  zones.forEach((z) => {
    const sp = isSub(z) ? 1000 : 650; const th = ((hash(z.id) % 50) - 25) * Math.PI / 180; const cs = Math.cos(th), sn = Math.sin(th);
    const [cx, cy] = z.c; const R = Math.max(...z.poly.map((p) => dist(p, z.c))) + sp; const n = Math.ceil(R / sp); const m = new Map(); const ids = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const p = [cx + i * sp * cs - j * sp * sn, cy + i * sp * sn + j * sp * cs]; if (!inPoly(p, z.poly) || inWater(p) || inPark(p)) continue; const id = nodeAt(p); m.set(`${i}:${j}`, id); ids.push(id); }
    const nm = z.streets; const L = nm.length;
    for (const [k, a] of m) { const [i, j] = k.split(':').map(Number); const e = m.get(`${i + 1}:${j}`); const f = m.get(`${i}:${j + 1}`);
      if (e !== undefined) addEdge(a, e, 3, nm[((j % L) + L) % L], undefined, z.idx);
      if (f !== undefined) addEdge(a, f, 3, nm[(((i + 3) % L) + L) % L], undefined, z.idx); }
    latt.set(z.idx, ids);
  });
  const allLatt = [...latt.values()].flat(); const zoneOfNode = new Map(); latt.forEach((ids, zi) => ids.forEach((id) => zoneOfNode.set(id, zi)));
  /* Zonen verbinden: Nachbarknoten verschiedener Zonen */
  for (let i = 0; i < allLatt.length; i++) for (let j = i + 1; j < allLatt.length; j++) { const a = allLatt[i], b = allLatt[j]; if (zoneOfNode.get(a) === zoneOfNode.get(b)) continue; if (dist(nodes[a], nodes[b]) < 1250) addEdge(a, b, 3, undefined, undefined, -1); }
  /* Brücken über Wasser: nur alle ~1,1 km je Gewässer, damit Wege realistisch bleiben (v1.70.0) */
  { const cand = []; for (let i = 0; i < allLatt.length; i++) for (let j = i + 1; j < allLatt.length; j++) { const a = allLatt[i], b = allLatt[j]; const d = dist(nodes[a], nodes[b]); if (d < 1300 && crossesWater(nodes[a], nodes[b])) cand.push([d, a, b]); }
    cand.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]); const acc = [];
    for (const [, a, b] of cand) { const mid = [(nodes[a][0] + nodes[b][0]) / 2, (nodes[a][1] + nodes[b][1]) / 2]; if (acc.some((q) => dist(q, mid) < 1100)) continue; acc.push(mid); addEdge(a, b, 3, 'Brücke', undefined, -1, true); } }
  /* Magistralen ↔ Raster */
  for (const a of new Set(arterNodes)) { let best = -1, bd = 480; for (const b of allLatt) { const d = dist(nodes[a], nodes[b]); if (d < bd) { bd = d; best = b; } } if (best >= 0) addEdge(a, best, 3, undefined, undefined, -1, true); }
  /* Autobahn-Anschlussstellen */
  { const nm = nonMotor(); for (const j of new Set(motorJunc)) { let best = -1, bd = 3500; for (const b of nm) { const d = dist(nodes[j], nodes[b]); if (d < bd) { bd = d; best = b; } } if (best >= 0) addEdge(j, best, 2, 'Anschlussstelle', undefined, -1, true); } }
  /* Komponenten verbinden */
  for (let guard = 0; guard < 60; guard++) {
    const par = nodes.map((_, i) => i); const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (const e of edges) par[f(e[0])] = f(e[1]);
    const comp = new Map(); nodes.forEach((_, i) => { const r = f(i); comp.set(r, [...(comp.get(r) ?? []), i]); });
    if (comp.size === 1) break;
    const main = [...comp.values()].sort((a, b) => b.length - a.length)[0]; const mainSet = new Set(main);
    for (const [r, list] of comp) { if (list === main) continue; let best = null, bd = Infinity; for (const a of list) for (const b of main) { const d = dist(nodes[a], nodes[b]); if (d < bd) { bd = d; best = [a, b]; } }
      if (best && (bd < 1600 || list.length >= 25)) addEdge(best[0], best[1], 2, undefined, undefined, -1, true);
      else { const s = new Set(list); for (let i = edges.length - 1; i >= 0; i--) if (s.has(edges[i][0]) || s.has(edges[i][1])) edges.splice(i, 1); } /* kleine, weit entfernte Inseln verwerfen */ void r; }
    void mainSet;
  }
  /* Isolierte Knoten entfernen, Indizes neu vergeben */
  { const deg = new Array(nodes.length).fill(0); for (const e of edges) { deg[e[0]]++; deg[e[1]]++; } const remap = new Array(nodes.length).fill(-1); const keep = []; nodes.forEach((n, i) => { if (deg[i] > 0) { remap[i] = keep.length; keep.push(n); } });
    for (const e of edges) { e[0] = remap[e[0]]; e[1] = remap[e[1]]; } for (const [zi, ids] of latt) latt.set(zi, ids.map((i) => remap[i]).filter((i) => i >= 0)); nodes.length = 0; keep.forEach((n) => nodes.push(n)); }

  /* Dijkstra (Zeit) */
  const adj = nodes.map(() => []); edges.forEach((e, i) => { const len = dist(nodes[e[0]], nodes[e[1]]); const h = len / 1000 / SPEED[e[2]]; adj[e[0]].push([e[1], h, len]); adj[e[1]].push([e[0], h, len]); void i; });
  const dij = (src0) => { const d = new Array(nodes.length).fill(Infinity), km = new Array(nodes.length).fill(0), dn = new Array(nodes.length).fill(false); d[src0] = 0; for (;;) { let u = -1, b = Infinity; for (let i = 0; i < d.length; i++) if (!dn[i] && d[i] < b) { b = d[i]; u = i; } if (u < 0) break; dn[u] = true; for (const [v, h, len] of adj[u]) if (d[u] + h < d[v] - 1e-12) { d[v] = d[u] + h; km[v] = km[u] + len / 1000; } } return { d, km }; };
  const anchor = zones.map((z) => { let best = -1, bd = Infinity; for (const id of latt.get(z.idx) ?? []) { const d = dist(nodes[id], z.c); if (d < bd) { bd = d; best = id; } } return best; });
  const travel = zones.map(() => []); const kmT = zones.map(() => []);
  zones.forEach((za, i) => { const { d, km } = dij(anchor[i]); zones.forEach((zb, j) => {
    if (i === j) { travel[i][j] = 5; kmT[i][j] = 2; return; }
    const sub = isSub(za) || isSub(zb); const raw = d[anchor[j]] * 60 * 1.12 + 4; travel[i][j] = Math.max(sub ? 16 : 8, Math.min(sub ? 45 : 30, Math.round(raw))); kmT[i][j] = Math.round(km[anchor[j]] * 10) / 10; }); });
  // symmetrisch
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) { const m = Math.round((travel[i][j] + travel[j][i]) / 2); travel[i][j] = travel[j][i] = m; const k = Math.round((kmT[i][j] + kmT[j][i]) * 5) / 10; kmT[i][j] = kmT[j][i] = k; }

  const out = {
    v: 1, id: src.id, name: src.name, origin: { lon: clon, lat: clat }, bounds: { x0: rd(B.x0), y0: rd(B.y0), x1: rd(B.x1), y1: rd(B.y1) },
    zones: zones.map((z, i) => ({ id: z.id, name: z.name, isSuburb: isSub(z), incomeClass: z.cls, polygon: z.poly.map(([x, y]) => [rd(x), rd(y)]), labelAnchor: centroid(z.poly).map(rd), anchor: anchor[i], center: z.c.map(rd), streets: z.streets })),
    stadtgrenze: border, water, parks,
    roads: { nodes: nodes.map(([x, y]) => [rd(x), rd(y)]), edges, names, refs },
  };
  const ts = { id: src.id, name: src.name, blurb: src.blurb, zones: zones.map((z, i) => ({ id: z.id, name: z.name, sub: isSub(z), cls: z.cls, x: rd(z.c[0]), y: rd(z.c[1]) })), travel, km: kmT };
  // Qualitätschecks
  const stats = { nodes: nodes.length, edges: edges.length, motorway: edges.filter((e) => e[2] === 0).length, bridges: edges.filter((e) => e[5]).length };
  return { out, ts, stats };
}

mkdirSync(join(ROOT, 'public/maps'), { recursive: true });
const tsAll = [];
for (const id of CITIES) {
  const src = (await import(`./city-src/${id}.mjs`)).default; const { out, ts, stats } = build(src);
  const json = JSON.stringify(out); writeFileSync(join(ROOT, 'public/maps', `${id}.json`), json); tsAll.push(ts);
  const mat = ts.travel.map((r) => r.join(',')).join(' | '); console.log(id.padEnd(9), `${(json.length / 1024).toFixed(0)} KB`, JSON.stringify(stats), '\n   min:', mat.slice(0, 120));
}
const body = `// GENERIERT von scripts/build-city-maps.mjs (v1.70.0) – nicht von Hand ändern.\n// Zonen-Tabelle je Stadt: Einkommensklasse, Mittelpunkt (m), Fahrzeit [min] und Straßenkilometer zwischen den Zonen (Dijkstra auf dem Kartengraphen).\nexport interface CityZoneMeta { id: string; name: string; sub: boolean; cls: 'LUXUS' | 'GEHOBEN' | 'BUERGERLICH' | 'ARBEITER' | 'BRENNPUNKT'; x: number; y: number }\nexport interface CityMeta { id: string; name: string; blurb: string; zones: CityZoneMeta[]; travel: number[][]; km: number[][] }\nexport const CITY_META: Record<string, CityMeta> = ${JSON.stringify(Object.fromEntries(tsAll.map((t) => [t.id, t])), null, 1)};\nexport const CITY_IDS = ${JSON.stringify(CITIES)} as const;\n`;
writeFileSync(join(ROOT, 'src/data/cityZones.ts'), body);
console.log('OK');
