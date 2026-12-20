import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useLeitUi } from '../store/useLeitUi';
import { useRealMap } from '../store/realMapCache';
import { useT } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { fmtClock } from '../engine/clock';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { districtRepOf } from '../engine/livingMarket';
import { allPlaces } from '../engine/cityBind';
import { netOf, poseAlong, fmtKm } from '../engine/realMapGraph';
import { legRoutes, placeSlots, unitPoseReal } from '../engine/cityPlaces';
import type { RealMap, RmPt, RmIncome } from '../types/realMap';
import { spriteUrl, buildingSprite, type SpriteName } from './Sprite';
import { useLeitData } from './LeitBar';

/**
 * v1.70.0 Echte Stadtkarte (Draufsicht, lokales Kartenpaket `public/maps/<id>.json`, 0 externe Anfragen): Stadtteil-/Umland-Flächen, Stadtgrenze, Wasser, Parks,
 * Straßenhierarchie (Autobahn/Haupt-/Neben-/Anliegerstraßen, Schilder), Objekte mit echter Adresse, Routen auf dem Straßengraphen (km + min), lebende Fahrzeuge.
 */
export type Overlay = 'std' | 'rep' | 'inc';
const INC_FILL: Record<RmIncome, string> = { LUXUS: '#d8c6f0', GEHOBEN: '#bcd5f5', BUERGERLICH: '#c9e6c7', ARBEITER: '#f6e3a8', BRENNPUNKT: '#f2b9b5' };
const STD_FILL: Record<RmIncome, string> = { LUXUS: '#f1ece3', GEHOBEN: '#efeadf', BUERGERLICH: '#ece8dc', ARBEITER: '#e8e3d6', BRENNPUNKT: '#e4dfd3' };
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };
const REP_STOPS: [number, number, number][] = [[242, 140, 130], [246, 214, 120], [140, 205, 140]];
const repColor = (rep: number): string => { const k = Math.max(0, Math.min(1, rep / 100)) * 2; const a = REP_STOPS[Math.min(1, Math.floor(k))], b = REP_STOPS[Math.min(2, Math.floor(k) + 1)]; const f = k - Math.min(1, Math.floor(k)); return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * f)).join(',')})`; };
const poly = (p: RmPt[]): string => p.map((q) => `${Math.round(q[0])},${Math.round(q[1])}`).join(' ');
const path = (list: RmPt[][]): string => list.map((l) => 'M' + l.map((q) => `${Math.round(q[0])} ${Math.round(q[1])}`).join('L')).join('');
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

interface Layers { dKind: string[]; dBridge: string; dBridgeLocal: string; shields: { x: number; y: number; ref: string; kind: number }[]; local: { x: number; y: number; ang: number; name: string; len: number; kind: number }[]; b: RealMap['bounds']; city: { x0: number; y0: number; x1: number; y1: number }; all: { x0: number; y0: number; x1: number; y1: number } }
function buildLayers(m: RealMap): Layers {
  const n = m.roads.nodes; const byKind: RmPt[][][] = [[], [], [], []]; const br: RmPt[][] = []; const brL: RmPt[][] = []; const refEdges = new Map<string, number[]>(); const lab: Layers['local'] = [];
  m.roads.edges.forEach((e, i) => { const a = n[e[0]], b = n[e[1]]; byKind[e[2]].push([a, b]); if (e[5]) (e[2] === 3 ? brL : br).push([a, b]); if (e[4] >= 0 && e[2] <= 1) { const r = m.roads.refs[e[4]]; refEdges.set(r, [...(refEdges.get(r) ?? []), i]); }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e[3] >= 0 && e[2] >= 2 && len > 140) { let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; lab.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ang, name: m.roads.names[e[3]], len, kind: e[2] }); } });
  const shields: Layers['shields'] = []; refEdges.forEach((ids, ref) => { const k = ids.length; for (const f of [0.2, 0.55, 0.85]) { const e = m.roads.edges[ids[Math.min(k - 1, Math.floor(f * k))]]; const a = n[e[0]], b = n[e[1]]; shields.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ref, kind: e[2] }); } });
  const cz = m.zones.filter((z) => !z.isSuburb); const xs = cz.flatMap((z) => z.polygon.map((p) => p[0])), ys = cz.flatMap((z) => z.polygon.map((p) => p[1]));
  return { dKind: byKind.map(path), dBridge: path(br), dBridgeLocal: path(brL), shields, local: lab, b: m.bounds, city: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, all: (() => { const ax = m.zones.flatMap((z) => z.polygon.map((p) => p[0])), ay = m.zones.flatMap((z) => z.polygon.map((p) => p[1])); const x0 = Math.min(...ax), x1 = Math.max(...ax), y0 = Math.min(...ay), y1 = Math.max(...ay); const px = (x1 - x0) * 0.03, py = (y1 - y0) * 0.03; return { x0: x0 - px, y0: y0 - py, x1: x1 + px, y1: y1 + py }; })() };
}

const Car = memo(function Car({ color, ang, car, label, working }: { color: string; ang: number; car: boolean; label: string; working: boolean }) {
  return (<g>
    <ellipse cx="0" cy="1.5" rx={car ? 10 : 5} ry={car ? 4 : 2.4} fill="#000" opacity=".22" />
    {car ? <g transform={`rotate(${ang})`}><rect x="-8.5" y="-3.6" width="17" height="7.2" rx="2.6" fill={color} stroke="#fff" strokeWidth=".9" /><rect x="-1.5" y="-2.8" width="6" height="5.6" rx="1.4" fill="#e0f2fe" opacity=".9" /><path d="M8.5 0l-3.5-2.6v5.2z" fill="#fff" opacity=".9" /></g>
      : <g><rect x="-2.6" y="-6" width="5.2" height="8" rx="2.4" fill={color} stroke="#fff" strokeWidth=".8" /><circle cx="0" cy="-8.4" r="2.6" fill="#f5d0a9" stroke="#fff" strokeWidth=".6" /></g>}
    <g transform="translate(0,-13)"><circle r="6.4" fill={color} stroke="#fff" strokeWidth="1" /><text y="2.3" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#fff">{label}</text></g>
    {working && <circle cx="9" cy="-13" r="2.2" fill="#22c55e" stroke="#fff" strokeWidth=".6" />}
  </g>);
});

const CamBtn = ({ label, aria, testid, onClick, wide }: { label: string; aria: string; testid: string; onClick: () => void; wide?: boolean }) => (
  <button type="button" data-testid={testid} aria-label={aria} onClick={onClick} onPointerDown={(e) => e.stopPropagation()} style={{ background: 'rgba(15,23,42,.88)', color: '#fff' }} className={`grid min-h-[36px] place-items-center rounded-lg text-sm font-bold shadow ring-1 ring-slate-500 ${wide ? 'px-2.5 text-xs' : 'min-w-[36px] text-lg'}`}>{label}</button>);

export function RealCityMap({ fullscreen = false }: { fullscreen?: boolean }) {
  const t = useT(); const s = useGameStore(); const { sel, setSel, who } = useLeitUi(); const mode = useLeitUi((u) => u.mode); const { minute, slots, tls, alarms, live } = useLeitData();
  const { map, loading, failed } = useRealMap(s.setup?.cityMapId);
  const [ov, setOv] = useState<Overlay>('std');
  const box = useRef<HTMLDivElement>(null); const [size, setSize] = useState({ w: 340, h: 320 });
  const L = useMemo(() => (map ? buildLayers(map) : null), [map]);
  const net = useMemo(() => (map ? netOf(map) : null), [map]);
  const places = useMemo(() => (net && s.setup ? placeSlots(net, s, slots) : new Map()), [net, s.setup, slots]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoneDistrict = useMemo(() => new Map(allPlaces(s.setup).map((d) => [d.zoneId ?? '', d])), [s.setup]);
  const hqId = s.hq?.hqDistrictId ?? ''; const premise = s.hq?.premiseType ?? 'HOMEOFFICE_GARAGE';

  /* Kamera (Weltkoordinaten = Meter, Zoom = Pixel je Meter) */
  const b = map?.bounds ?? { x0: -1000, y0: -1000, x1: 1000, y1: 1000 };
  const fb = L?.all ?? b; const fitZ = Math.min(size.w / (fb.x1 - fb.x0), size.h / (fb.y1 - fb.y0)); const zMin = fitZ * 0.9, zMax = Math.max(fitZ * 40, 0.6);
  const [cam, setCam] = useState({ x: 0, y: 0, z: 0.01 }); const [anim, setAnim] = useState(false); const touched = useRef(false);
  const cityBox = L?.city ?? b;
  const zoomFor = useCallback((x0: number, y0: number, x1: number, y1: number, pad = 28, maxZ = zMax) => Math.min(maxZ, (size.w - pad * 2) / Math.max(200, x1 - x0), (size.h - pad * 2) / Math.max(200, y1 - y0)), [size, zMax]);
  const fitCam = useCallback(() => ({ x: (fb.x0 + fb.x1) / 2, y: (fb.y0 + fb.y1) / 2, z: fitZ }), [fb, fitZ]);
  useEffect(() => { const el = box.current; if (!el) return; const read = () => setSize({ w: Math.max(200, el.clientWidth), h: Math.max(200, el.clientHeight) }); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect(); }, [map]);
  useEffect(() => { if (map && !touched.current) { setAnim(false); setCam(fitCam()); } }, [map, fitCam]);
  const clampCam = useCallback((c: { x: number; y: number; z: number }) => ({ z: Math.max(zMin, Math.min(zMax, c.z)), x: Math.max(b.x0, Math.min(b.x1, c.x)), y: Math.max(b.y0, Math.min(b.y1, c.y)) }), [zMin, zMax, b]);
  const go = useCallback((c: { x: number; y: number; z: number }, animate = true) => { touched.current = true; setAnim(animate); setCam(clampCam(c)); }, [clampCam]);
  const zoomBy = (f: number) => go({ ...cam, z: cam.z * f });
  const fit = () => { touched.current = true; setAnim(true); setCam(clampCam(fitCam())); };
  const showCity = () => go({ x: (cityBox.x0 + cityBox.x1) / 2, y: (cityBox.y0 + cityBox.y1) / 2, z: zoomFor(cityBox.x0, cityBox.y0, cityBox.x1, cityBox.y1) });
  const zoomPts = (pts: RmPt[], pad = 44, maxZ = 0.5) => { const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1])); go({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: zoomFor(x0, y0, x1, y1, pad, maxZ) }); };

  const visCenter = useCallback((): { vx: number; vy: number } => {
    let vx = size.w / 2, vy = size.h / 2; const el = box.current; const sh = document.querySelector('[data-testid="map-sheet"]'); if (!el || !sh) return { vx, vy };
    const cr = el.getBoundingClientRect(); const sr = sh.getBoundingClientRect(); const top = fullscreen ? 100 : 0;
    if (sr.left > cr.left + cr.width * 0.4) vx = Math.max(60, sr.left - cr.left) / 2; else if (sr.top > cr.top + 40) { const bottom = Math.max(top + 120, Math.min(cr.height, sr.top - cr.top)); vy = top + (bottom - top) / 2; }
    return { vx, vy };
  }, [size, fullscreen]);
  const focusPoint = useCallback((pt: RmPt, z?: number) => { const zz = Math.max(0.0001, Math.min(zMax, z ?? Math.max(cam.z, fitZ * 3.6))); const { vx, vy } = visCenter(); go({ x: pt[0] - (vx - size.w / 2) / zz, y: pt[1] - (vy - size.h / 2) / zz, z: zz }); }, [cam.z, fitZ, zMax, visCenter, size, go]);

  /* Einheiten */
  const routes = useMemo(() => (net ? tls.filter((x) => who === 'all' || x.unit.id === who).map((tl) => ({ tl, legs: legRoutes(net, places, tl) })) : []), [net, tls, who, places]);
  const poses = net ? tls.filter((x) => who === 'all' || x.unit.id === who).map((tl) => ({ tl, p: unitPoseReal(net, places, tl, minute) })) : [];
  const selUnit = sel?.t === 'unit' ? sel.id : who !== 'all' ? who : '';
  const selId = sel ? JSON.stringify(sel) : '';
  useEffect(() => {
    if (!sel || !map) return; const h = window.setTimeout(() => {
      if (sel.t === 'slot' || sel.t === 'dispatch') { const p = places.get(sel.key); if (p) focusPoint(p.pt); }
      else if (sel.t === 'unit') { const q = poses.find((x) => x.tl.unit.id === sel.id)?.p; if (q) focusPoint([q.x, q.y]); }
      else if (sel.t === 'district') { const d = allPlaces(s.setup).find((x) => x.id === sel.id); const z = map.zones.find((q) => q.id === d?.zoneId); if (z) { const xs = z.polygon.map((p) => p[0]), ys = z.polygon.map((p) => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const { vx, vy } = visCenter(); const zz = Math.min(zMax, zoomFor(x0, y0, x1, y1, 30, fitZ * 8)); go({ x: z.labelAnchor[0] - (vx - size.w / 2) / zz, y: z.labelAnchor[1] - (vy - size.h / 2) / zz, z: zz }); } }
    }, 70); return () => window.clearTimeout(h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selId, !!map]);
  const focus = () => {
    const u = selUnit ? routes.find((r) => r.tl.unit.id === selUnit) : undefined;
    if (u) { const pp = [...u.legs.flatMap((l) => l.pts), ...u.tl.stops.map((p) => places.get(`c:${p.contractId}`)?.pt).filter((p): p is RmPt => !!p)]; if (pp.length > 1) { zoomPts(pp); return; } }
    const a = alarms[0]; const ap = a ? places.get(a.key)?.pt : undefined; if (ap) { zoomPts([ap, [ap[0] + 900, ap[1] + 900], [ap[0] - 900, ap[1] - 900]], 40, 0.5); return; }
    const mv = poses.find((x) => x.p.moving); if (mv) { zoomPts([[mv.p.x, mv.p.y], [mv.p.x + 1500, mv.p.y + 1500], [mv.p.x - 1500, mv.p.y - 1500]], 40, 0.5); return; }
    const h = places.get(`b:${hqId}`)?.pt; if (h) zoomPts([h, [h[0] + 1500, h[1] + 1500], [h[0] - 1500, h[1] - 1500]], 40, 0.5); else showCity();
  };

  /* Gesten */
  const ptrs = useRef(new Map<number, { x: number; y: number }>()); const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean; d0: number; z0: number } | null>(null); const moved = useRef(false);
  const onDown = (e: React.PointerEvent) => { ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = false; if (ptrs.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, d0: 0, z0: cam.z }; else { const [a, c2] = [...ptrs.current.values()]; drag.current = { x: 0, y: 0, cx: cam.x, cy: cam.y, moved: true, d0: Math.hypot(a.x - c2.x, a.y - c2.y), z0: cam.z }; } };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || !ptrs.current.has(e.pointerId)) return; ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size >= 2) { const [a, c2] = [...ptrs.current.values()]; moved.current = true; const dist = Math.hypot(a.x - c2.x, a.y - c2.y); if (d.d0 > 0) go({ ...cam, z: d.z0 * dist / d.d0 }, false); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 5) { d.moved = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ok */ } }
    if (d.moved) { moved.current = true; go({ x: d.cx - dx / cam.z, y: d.cy - dy / cam.z, z: cam.z }, false); }
  };
  const onUp = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); if (ptrs.current.size === 0) { drag.current = null; setTimeout(() => { moved.current = false; }, 0); } };
  const onWheel = (e: React.WheelEvent) => { e.preventDefault(); go({ ...cam, z: cam.z * (e.deltaY < 0 ? 1.18 : 1 / 1.18) }, false); };
  const tap = (fn: () => void) => () => { if (!moved.current) fn(); };

  if (!s.setup?.cityMapId || (!map && !loading && !failed)) return null;
  if (!map || !L || !net) return <div className="grid h-64 place-items-center rounded-xl border border-slate-700 text-sm text-slate-400" data-testid="rm-loading">{failed ? t('Kartenpaket konnte nicht geladen werden.') : t('Karte wird geladen …')}</div>;

  const z = cam.z; const lodK = Math.max(0.5, Math.min(1, 0.5 + (z / fitZ) * 0.1)); const k = (px: number) => px / z; const tx = size.w / 2 - cam.x * z, ty = size.h / 2 - cam.y * z;
  const rel = z / fitZ; const showLocal = rel > 2.2, showSec = rel > 0.9, showStreets = rel > 6, showShield = rel > 1.1;
  const vx0 = cam.x - size.w / 2 / z, vx1 = cam.x + size.w / 2 / z, vy0 = cam.y - size.h / 2 / z, vy1 = cam.y + size.h / 2 / z;
  const inView = (x: number, y: number, pad = 0) => x > vx0 - pad && x < vx1 + pad && y > vy0 - pad && y < vy1 + pad;
  const night = Math.max(0, Math.min(0.2, minute < 330 ? (330 - minute) / 150 : minute > 1170 ? (minute - 1170) / 500 : 0));
  const selKey = sel?.t === 'slot' || sel?.t === 'dispatch' ? sel.key : '';
  const dim = (key: string, sl?: { kind: string }) => who !== 'all' && sl?.kind === 'job' && !tls.some((x) => x.unit.id === who && x.stops.some((p) => `c:${p.contractId}` === key));
  const fillOf = (zn: RealMap['zones'][number]): string => { const d = zoneDistrict.get(zn.id); if (ov === 'rep') return repColor(d ? districtRepOf(s, d.id) : 50); if (ov === 'inc') return INC_FILL[zn.incomeClass]; return zn.isSuburb ? '#e6ebd6' : STD_FILL[zn.incomeClass]; };
  const kinds = [{ w: 7, c: 5.6, fill: '#f2b24a', cas: '#b97a1a' }, { w: 5.2, c: 4.2, fill: '#ffe08a', cas: '#c9a33a' }, { w: 3.6, c: 2.6, fill: '#ffffff', cas: '#c9c4b4' }, { w: 2.2, c: 1.4, fill: '#ffffff', cas: '#d6d1c2' }] as const;
  const poseKey = new Map<string, number>(); const parkN = new Map<string, number>(); poses.forEach(({ p }) => { if (!p.moving) parkN.set(p.key, (parkN.get(p.key) ?? 0) + 1); });
  const stopsToShow = who !== 'all' || routes.length <= 2 || !!selUnit;
  const wideScr = typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 640px)').matches; const camBottom = sel && !wideScr ? 'calc(54dvh + 0.5rem)' : 'max(1.4rem, env(safe-area-inset-bottom))';
  const dWarn = (d: string) => { const x = allPlaces(s.setup).find((q) => q.id === d); return !!x?.suburb; };

  return (
    <div className={fullscreen ? 'h-full' : 'space-y-2'} data-testid="rm-wrap">
      <div ref={box} data-testid="real-map" data-city={map.id} data-z={cam.z.toExponential(3)} data-fit={fitZ.toExponential(3)} data-cx={Math.round(cam.x)} data-cy={Math.round(cam.y)} data-ov={ov} data-sheet={sel ? 'open' : 'closed'}
        className={`relative w-full touch-none select-none overflow-hidden bg-[#dfe9d3] ${fullscreen ? 'h-full' : 'rounded-xl border border-slate-700'}`} style={fullscreen ? undefined : { aspectRatio: '1 / 1', maxHeight: '72vh', minHeight: 320 }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        <svg width={size.w} height={size.h} className="absolute inset-0 block" role="img" aria-label={t('Stadtkarte {city} mit Stadtteilen, Umland, Straßen, Objekten und Fahrzeugen', { city: map.name })}>
          <rect width={size.w} height={size.h} fill="#dfe9d3" />
          <g data-testid="rm-world" style={{ transform: `translate(${tx}px, ${ty}px) scale(${z})`, transformOrigin: '0 0', transition: anim ? 'transform .55s cubic-bezier(.22,.7,.2,1)' : 'none' }}>
            {/* Flächen: Umland + Stadtteile */}
            <g data-testid="rm-zones">{map.zones.map((zn) => { const d = zoneDistrict.get(zn.id); const on = sel?.t === 'district' && d && sel.id === d.id;
              return <polygon key={zn.id} points={poly(zn.polygon)} fill={fillOf(zn)} stroke={on ? '#1d4ed8' : '#9aa38a'} strokeWidth={on ? 3 : 1} vectorEffect="non-scaling-stroke" strokeLinejoin="round" data-zone={zn.id} data-suburb={zn.isSuburb ? '1' : '0'} className="cursor-pointer"
                onClick={tap(() => { if (d) setSel({ t: 'district', id: d.id }); })} />; })}</g>
            {map.parks.map((p, i) => <polygon key={`pk${i}`} points={poly(p.pts)} fill="#b9dca0" stroke="#8fbf74" strokeWidth=".8" vectorEffect="non-scaling-stroke" opacity=".9" pointerEvents="none" />)}
            {map.water.map((w, i) => w.kind === 'area' ? <polygon key={`w${i}`} points={poly(w.pts)} fill="#9fd0ea" stroke="#7fb9d9" strokeWidth=".8" vectorEffect="non-scaling-stroke" pointerEvents="none" /> : <polyline key={`w${i}`} points={poly(w.pts)} fill="none" stroke="#9fd0ea" strokeWidth={Math.max(2.2, (w.w ?? 60) * z)} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
            {/* Stadtgrenze */}
            <path d={map.stadtgrenze.map((q) => `M${Math.round(q[0])} ${Math.round(q[1])}L${Math.round(q[2])} ${Math.round(q[3])}`).join('')} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="8 5" vectorEffect="non-scaling-stroke" data-testid="rm-stadtgrenze" pointerEvents="none" />
            {/* Straßen: Hülle, dann Füllung; Anliegerstraßen erst bei Zoom */}
            <g pointerEvents="none" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {([3, 2, 1, 0] as const).map((kk) => (kk === 3 && !showLocal) || (kk === 2 && !showSec) ? null : <g key={kk}><path d={L.dKind[kk]} stroke={kinds[kk].cas} strokeWidth={rel < 1.5 ? kinds[kk].c + 0.8 : kinds[kk].w + 1.4} vectorEffect="non-scaling-stroke" /><path d={L.dKind[kk]} stroke={kinds[kk].fill} strokeWidth={rel < 1.5 ? kinds[kk].c : kinds[kk].w} vectorEffect="non-scaling-stroke" data-testid={`rm-roads-${kk}`} /></g>)}
              <path d={showLocal ? L.dBridge + L.dBridgeLocal : L.dBridge} stroke="#9a5b3c" strokeWidth={kinds[2].w + 2.6} vectorEffect="non-scaling-stroke" opacity=".55" data-testid="rm-bridges" /><path d={showLocal ? L.dBridge + L.dBridgeLocal : L.dBridge} stroke="#fff" strokeWidth={kinds[2].w} vectorEffect="non-scaling-stroke" />
            </g>
            {/* Schilder A2/B6 */}
            {showShield && L.shields.filter((q) => inView(q.x, q.y, 400)).map((q, i) => <g key={`sh${i}`} transform={`translate(${q.x},${q.y}) scale(${k(1)})`} pointerEvents="none"><rect x={-q.ref.length * 3.4 - 5} y="-8" width={q.ref.length * 6.8 + 10} height="16" rx="3" fill={q.kind === 0 ? '#1d4ed8' : '#facc15'} stroke="#fff" strokeWidth="1.2" /><text y="4" textAnchor="middle" fontSize="10" fontWeight="800" fill={q.kind === 0 ? '#fff' : '#1f2937'}>{q.ref}</text></g>)}
            {showStreets && L.local.filter((q) => inView(q.x, q.y, 200) && (q.kind === 2 || rel > 11)).slice(0, 70).map((q, i) => <text key={`st${i}`} transform={`translate(${q.x},${q.y}) rotate(${q.ang}) scale(${k(1)})`} textAnchor="middle" fontSize="9.5" fill="#475569" stroke="#fff" strokeWidth="2.4" paintOrder="stroke" pointerEvents="none">{cut(q.name, 22)}</text>)}
            {/* Wasser-/Park-Namen */}
            {rel > 1.4 && map.water.filter((w) => w.name).map((w, i) => { const m = w.pts[Math.floor(w.pts.length / 2)]; return inView(m[0], m[1], 800) ? <text key={`wn${i}`} transform={`translate(${m[0]},${m[1]}) scale(${k(1)})`} textAnchor="middle" fontSize="10.5" fontStyle="italic" fill="#2b6a8f" stroke="#fff" strokeWidth="2.4" paintOrder="stroke" pointerEvents="none">{w.name}</text> : null; })}
            {rel > 2 && map.parks.filter((p) => p.name).map((p, i) => { const cx = p.pts.reduce((a, q) => a + q[0], 0) / p.pts.length, cy = p.pts.reduce((a, q) => a + q[1], 0) / p.pts.length; return inView(cx, cy, 800) ? <text key={`pn${i}`} transform={`translate(${cx},${cy}) scale(${k(1)})`} textAnchor="middle" fontSize="10" fill="#3f7a35" stroke="#fff" strokeWidth="2.2" paintOrder="stroke" pointerEvents="none">🌳 {p.name}</text> : null; })}
            {/* Routen */}
            {routes.map(({ tl, legs }) => { const isSel = !selUnit || selUnit === tl.unit.id; return (
              <g key={`rt-${tl.unit.id}`} data-testid={`rm-route-${tl.unit.id}`} opacity={isSel ? 1 : 0.35} pointerEvents="none">
                {legs.map((l, i) => l.pts.length > 1 && <g key={i}><polyline points={poly(l.pts)} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity=".9" /><polyline points={poly(l.pts)} fill="none" stroke={tl.unit.color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 6" vectorEffect="non-scaling-stroke" className="dio-flow" /></g>)}
              </g>); })}
            {/* Stadtteil-Namen */}
            {map.zones.map((zn) => { const d = zoneDistrict.get(zn.id); const n = d ? s.contracts.filter((c) => c.offer.districtId === d.id).length : 0; const small = zn.isSuburb ? rel > 0.9 : true; if (!small) return null; const hq = d?.id === hqId; const on = sel?.t === 'district' && d && sel.id === d.id;
              const sub = rel < 2.2 ? '' : zn.isSuburb ? `${t('Umland')} · ${t('Objekte: {n}', { n })}` : `${t(DISTRICT_LABEL[zn.incomeClass])} · ${t('Objekte: {n}', { n })}`; const nm = (hq ? '★ ' : '') + cut(rel < 2.2 ? zn.name.split(/[ \/]/)[0] : zn.name, 20) + (rel < 2.2 && n > 0 ? ` · ${n}` : ''); const lw = Math.max(nm.length * 7.6, sub.length * 5.8) + 14; const lh = sub ? 27 : 17;
              return <g key={`lb${zn.id}`} transform={`translate(${zn.labelAnchor[0]},${zn.labelAnchor[1]}) scale(${k(rel < 2.2 ? 0.62 : rel > 6 ? 0.8 : 0.9)})`} role="button" tabIndex={0} className="cursor-pointer" data-testid={`rm-d-${d?.id ?? zn.id}`} aria-label={`${zn.name}: ${t('Objekte: {n}', { n })}`} onClick={tap(() => { if (d) setSel({ t: 'district', id: d.id }); })} onKeyDown={(e) => { if (e.key === 'Enter' && d) setSel({ t: 'district', id: d.id }); }}>
                <rect x={-lw / 2} y={sub ? -13 : -9} width={lw} height={lh} rx="8" fill="#fff" fillOpacity=".9" stroke={on ? '#1d4ed8' : hq ? '#e8a21b' : zn.isSuburb ? '#7c8f5a' : '#94a3b8'} strokeWidth={on ? 2.6 : 1.4} strokeDasharray={zn.isSuburb ? '4 3' : undefined} />
                <text y={sub ? -1 : 4} textAnchor="middle" fontSize="12" fontWeight="800" fill="#0f172a">{nm}</text>{sub && <text y="10.5" textAnchor="middle" fontSize="8.6" fill="#475569">{sub}</text>}</g>; })}
            {/* Pins */}
            {slots.map((sl) => { const p = places.get(sl.key); if (!p) return null; const on = selKey === sl.key; const key = sl.key.replace(':', '-'); const kk = on ? 1.12 : 1; const sub = dWarn(sl.districtId);
              const click = tap(() => { if (sl.kind === 'alarm') setSel({ t: 'dispatch', key: sl.key }); else setSel({ t: 'slot', key: sl.key }); });
              const common = { role: 'button', tabIndex: 0, className: 'cursor-pointer', onClick: click, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') click(); } } as const;
              const T = `translate(${p.pt[0]},${p.pt[1]}) scale(${k(kk * lodK)})`;
              if (sl.kind === 'alarm') return <g key={`pin${sl.key}`} {...common} aria-label={`${sl.title} – ${t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}`} data-testid={`slot-${key}`} data-kind="alarm" data-alarm={sl.alarm} opacity={dim(sl.key, sl) ? 0.4 : 1}><g transform={T}><circle r="18" fill="transparent" /><circle r="12" fill="#e11d48" stroke="#fff" strokeWidth="2" className="animate-pulse" /><text y="5" textAnchor="middle" fontSize="13">🚨</text><polygon points="-4,10 4,10 0,17" fill="#e11d48" /></g></g>;
              if (sl.kind === 'offers') return <g key={`pin${sl.key}`} {...common} aria-label={`${t('Anfragen')} ${sl.count}`} data-testid={`slot-${key}`} data-kind="offers"><g transform={T}><circle r="18" fill="transparent" /><circle r="11" fill="#f59e0b" stroke="#fff" strokeWidth="2" /><text y="4" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#fff">✉{sl.count}</text><polygon points="-4,9 4,9 0,16" fill="#f59e0b" /></g></g>;
              if (sl.kind === 'base') { const tag = sl.title === 'Firmensitz' ? 'CLEAN-MASTER' : t('Stützpunkt'); const img = spriteUrl(HQ_BY_PREMISE[premise] ?? 'hq_1_garage'); return <g key={`pin${sl.key}`} {...common} aria-label={t(sl.title)} data-testid={sl.title === 'Firmensitz' ? 'rm-hq' : `slot-${key}`} data-kind="base"><g transform={T}><circle r="20" fill="transparent" /><image href={img} x="-17" y="-34" width="34" height="34" /><rect x={-tag.length * 3.2 - 7} y="2" width={tag.length * 6.4 + 14} height="15" rx="7.5" fill="#f5b324" stroke="#fff" strokeWidth="1.4" /><text y="12.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#3b2a05">{tag}</text></g></g>; }
              const img = sl.serviceType ? spriteUrl(buildingSprite(sl.serviceType, sl.seed ?? '', sl.clientName)) : '';
              return <g key={`pin${sl.key}`} {...common} aria-label={sl.title} data-testid={`slot-${key}`} data-kind="job" data-hot={sl.hot ? '1' : '0'} data-suburb={sub ? '1' : '0'} opacity={dim(sl.key, sl) ? 0.4 : 1}><g transform={T}><circle r="18" fill="transparent" />
                <circle r="12.5" cy="-14" fill={sl.hot ? '#bbf7d0' : '#f8fafc'} stroke={on ? '#1d4ed8' : sub ? '#7c3aed' : sl.hot ? '#16a34a' : '#94a3b8'} strokeWidth={on ? 3 : 2} strokeDasharray={sub ? '3 2' : undefined} />{img && <image href={img} x="-10" y="-24" width="20" height="20" />}<polygon points="-4,-3 4,-3 0,4" fill={sub ? '#7c3aed' : '#64748b'} /></g></g>; })}
            {/* Fahrzeuge */}
            {poses.map(({ tl, p }) => { const i = poseKey.get(p.key) ?? 0; if (!p.moving) poseKey.set(p.key, i + 1); const n = parkN.get(p.key) ?? 1; const off = p.moving ? 0 : (i - (n - 1) / 2) * 12 / z; const isSel = selUnit === tl.unit.id; const car = !!tl.unit.vehicle; const sc = 1.25 * Math.max(0.8, lodK) * (isSel ? 1.15 : 1);
              const lp = p.status === 'working' ? places.get(`c:${tl.stops.find((x) => minute >= x.start && minute < x.end)?.contractId ?? ''}`) : undefined;
              return (<g key={tl.unit.id}>
                <g data-testid={`unit-${tl.unit.id}`} data-status={p.status} data-x={Math.round(p.x)} data-y={Math.round(p.y)} data-ang={Math.round(p.ang)} role="button" tabIndex={0} className="cursor-pointer" aria-label={tl.unit.label} onClick={tap(() => setSel({ t: 'unit', id: tl.unit.id }))} onKeyDown={(e) => { if (e.key === 'Enter') setSel({ t: 'unit', id: tl.unit.id }); }}
                  style={{ transform: `translate(${p.x + off}px, ${p.y}px) scale(${k(sc)})`, transition: live && !anim ? 'transform .3s linear' : 'none' }}>
                  <circle r="19" fill="transparent" />{isSel && <circle r="15" fill="none" stroke="#1d4ed8" strokeWidth="2" />}<Car color={tl.unit.color} ang={p.ang} car={car} label={tl.unit.short} working={p.status === 'working'} /></g>
                {lp && <g transform={`translate(${lp.pt[0]},${lp.pt[1]}) scale(${k(0.9)})`} pointerEvents="none"><g transform="translate(0,-34)"><rect x="-17" y="-4" width="34" height="8" rx="4" fill="#fff" stroke="#64748b" strokeWidth=".8" /><rect x="-16" y="-3" width={32 * p.progress / 100} height="6" rx="3" fill="#16a34a" data-testid="work-progress" /><text y="-7" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">{p.progress} %</text></g></g>}
              </g>); })}
            {/* Haltestellen + Fahrzeit-Chips */}
            {stopsToShow && routes.map(({ tl }) => (selUnit && selUnit !== tl.unit.id) ? null : tl.stops.map((st, n) => { const p = places.get(`c:${st.contractId}`); if (!p) return null; return <g key={`st-${tl.unit.id}-${n}`} data-testid={`rm-stop-${tl.unit.id}-${n + 1}`} transform={`translate(${p.pt[0] + 11 / z},${p.pt[1] - 33 / z}) scale(${k(0.7)})`} pointerEvents="none"><circle r="10" fill={tl.unit.color} stroke="#fff" strokeWidth="2" /><text y="4" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">{n + 1}</text></g>; }))}
            {selUnit && routes.filter((r) => r.tl.unit.id === selUnit).map(({ tl, legs }) => legs.map((l, i) => { if (l.pts.length < 2 || l.min < 2) return null; const m = poseAlong(l.pts, 0.5); const txt = `${tl.unit.vehicle ? '🚐' : '🚶'} ${t('{km} km · {n} min', { km: fmtKm(l.info.km), n: l.min })}`; return (
              <g key={`chip-${i}`} data-testid="rm-chip" transform={`translate(${m.x},${m.y}) scale(${k(0.72)})`} pointerEvents="none"><rect x={-txt.length * 3.5 - 6} y="-10" width={txt.length * 7 + 12} height="20" rx="10" fill="#0f172a" stroke={tl.unit.color} strokeWidth="1.6" opacity=".92" /><text y="4.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{txt}</text></g>); }))}
          </g>
          {night > 0 && <rect width={size.w} height={size.h} fill="#0b1b4a" opacity={night} pointerEvents="none" />}
        </svg>
        {/* Überlagerungen */}
        {!(fullscreen && sel && !wideScr) && <div className="absolute flex gap-1" style={fullscreen ? { left: '0.5rem', bottom: `calc(${camBottom} + 44px)` } : { right: 8, top: 8 }} role="group" aria-label={t('Überlagerung')} data-testid="rm-overlays" onPointerDown={(e) => e.stopPropagation()}>
          {([['std', 'Standard'], ['rep', 'Reputation'], ['inc', 'Einkommen']] as const).map(([id, lab]) => <button key={id} type="button" data-testid={`rm-ov-${id}`} aria-pressed={ov === id} onClick={() => setOv(id)} className={`min-h-[32px] rounded-full px-2.5 text-[0.7rem] font-semibold ring-1 ${ov === id ? 'bg-sky-700 text-white ring-sky-300' : 'bg-slate-950/80 text-slate-100 ring-slate-600'}`}>{t(lab)}</button>)}
        </div>}
        {ov !== 'std' && !(fullscreen && sel && !wideScr) && <div className="pointer-events-none absolute rounded-lg px-2 py-1 text-[0.65rem] ring-1 ring-slate-300" style={{ background: 'rgba(255,255,255,.92)', color: '#334155', ...(fullscreen ? { left: '0.5rem', bottom: `calc(${camBottom} + 84px)` } : { right: 8, top: 46 }) }} data-testid="rm-legend">
          {ov === 'rep' ? <span>{t('Stadtteil-Ruf')}: <span style={{ color: repColor(10) }}>■</span> {t('kalt')} <span style={{ color: repColor(50) }}>■</span> <span style={{ color: repColor(90) }}>■</span> {t('warm')}</span>
            : <span className="flex flex-wrap gap-x-2">{(Object.keys(INC_FILL) as RmIncome[]).map((c) => <span key={c}><span style={{ color: INC_FILL[c] }}>■</span> {t(DISTRICT_LABEL[c])}</span>)}</span>}</div>}
        <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[0.55rem]" data-testid="rm-attribution" style={{ background: 'rgba(255,255,255,.8)', color: '#475569', ...(fullscreen ? { bottom: 'max(0.2rem, env(safe-area-inset-bottom))' } : {}) }}>© {t('OpenStreetMap-Mitwirkende')}</div>
        {!fullscreen && <div className="pointer-events-none absolute left-2 top-2 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold" style={{ background: 'rgba(15,23,42,.82)', color: '#fff' }} data-testid="rm-time">{live ? t('Live · {time}', { time: fmtClock(minute) }) : `${wdShort(mode as number)} · ${fmtClock(minute)}`}</div>}
        {fullscreen && <CamRow sheet={!!sel} zoomIn={() => zoomBy(1.5)} zoomOut={() => zoomBy(1 / 1.5)} city={showCity} all={fit} focus={focus} t={t} />}
      </div>
      {!fullscreen && <div className="flex flex-wrap items-center gap-1.5" data-testid="rm-cam">
        <CamBtn label="+" aria={t('Vergrößern')} testid="rm-zoom-in" onClick={() => zoomBy(1.5)} /><CamBtn label="−" aria={t('Verkleinern')} testid="rm-zoom-out" onClick={() => zoomBy(1 / 1.5)} />
        <CamBtn wide label={t('Stadt')} aria={t('Stadt')} testid="rm-city" onClick={showCity} /><CamBtn wide label={`+ ${t('Umland')}`} aria={t('Umland')} testid="rm-all" onClick={fit} /><CamBtn wide label={`🎯 ${t('Fokus')}`} aria={t('Fokus')} testid="rm-focus" onClick={focus} />
        <span className="ml-auto text-[0.625rem] text-slate-500">↔ {t('ziehen · zoomen')}</span>
      </div>}
      {!fullscreen && tls.length === 0 && <div className="text-center text-[0.6875rem] text-slate-500">{t('Für diesen Tag sind keine Einsätze geplant.')}</div>}
    </div>
  );
}
function CamRow({ sheet, zoomIn, zoomOut, city, all, focus, t }: { sheet: boolean; zoomIn: () => void; zoomOut: () => void; city: () => void; all: () => void; focus: () => void; t: (d: string) => string }) {
  const wide = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 640px)').matches;
  const bottom = sheet && !wide ? 'calc(54dvh + 0.5rem)' : 'max(1.4rem, env(safe-area-inset-bottom))'; const right = sheet && wide ? 'calc(380px + 0.75rem)' : '0.5rem';
  return (<>
    <div className="absolute left-2 flex gap-1.5" style={{ bottom }} data-testid="rm-cam-left"><CamBtn label="+" aria={t('Vergrößern')} testid="rm-zoom-in" onClick={zoomIn} /><CamBtn label="−" aria={t('Verkleinern')} testid="rm-zoom-out" onClick={zoomOut} /></div>
    <div className="absolute flex gap-1.5" style={{ bottom, right }} data-testid="rm-cam-right"><CamBtn wide label={t('Stadt')} aria={t('Stadt')} testid="rm-city" onClick={city} /><CamBtn wide label={`+ ${t('Umland')}`} aria={t('Umland')} testid="rm-all" onClick={all} /><CamBtn wide label={`🎯 ${t('Fokus')}`} aria={t('Fokus')} testid="rm-focus" onClick={focus} /></div></>);
}
export default RealCityMap;
