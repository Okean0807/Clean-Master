import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { fabricOf } from '../engine/cityFabric';
import { drawBase, palette, rectOf, type HL, type Rect } from './cityCanvas';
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
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

interface Layers { shields: { x: number; y: number; ref: string; kind: number }[]; local: { x: number; y: number; ang: number; name: string; len: number; kind: number }[]; b: RealMap['bounds']; city: { x0: number; y0: number; x1: number; y1: number }; all: { x0: number; y0: number; x1: number; y1: number } }
function buildLayers(m: RealMap): Layers {
  const n = m.roads.nodes; const refEdges = new Map<string, number[]>(); const lab: Layers['local'] = [];
  m.roads.edges.forEach((e, i) => { const a = n[e[0]], b = n[e[1]]; if (e[4] >= 0 && e[2] <= 1) { const r = m.roads.refs[e[4]]; refEdges.set(r, [...(refEdges.get(r) ?? []), i]); }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e[3] >= 0 && e[2] >= 2 && len > 140) { let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; lab.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ang, name: m.roads.names[e[3]], len, kind: e[2] }); } });
  const shields: Layers['shields'] = []; refEdges.forEach((ids, ref) => { const k = ids.length; for (const f of [0.2, 0.55, 0.85]) { const e = m.roads.edges[ids[Math.min(k - 1, Math.floor(f * k))]]; const a = n[e[0]], b = n[e[1]]; shields.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ref, kind: e[2] }); } });
  const cz = m.zones.filter((z) => !z.isSuburb); const xs = cz.flatMap((z) => z.polygon.map((p) => p[0])), ys = cz.flatMap((z) => z.polygon.map((p) => p[1]));
  return { shields, local: lab, b: m.bounds, city: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, all: (() => { const ax = m.zones.flatMap((z) => z.polygon.map((p) => p[0])), ay = m.zones.flatMap((z) => z.polygon.map((p) => p[1])); const x0 = Math.min(...ax), x1 = Math.max(...ax), y0 = Math.min(...ay), y1 = Math.max(...ay); const px = (x1 - x0) * 0.03, py = (y1 - y0) * 0.03; return { x0: x0 - px, y0: y0 - py, x1: x1 + px, y1: y1 + py }; })() };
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
  const box = useRef<HTMLDivElement>(null); const [size, setSize] = useState({ w: 340, h: 320, ok: false });
  const L = useMemo(() => (map ? buildLayers(map) : null), [map]);
  const net = useMemo(() => (map ? netOf(map) : null), [map]);
  const F = useMemo(() => (map ? fabricOf(map) : null), [map]); const themeId = useSettingsStore((x) => x.theme); const isDark = themeId === 'graphit' || themeId === 'blau' || themeId === 'kontrast';
  const cv = useRef<HTMLCanvasElement>(null);
  const places = useMemo(() => (net && s.setup ? placeSlots(net, s, slots) : new Map()), [net, s.setup, slots]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoneDistrict = useMemo(() => new Map(allPlaces(s.setup).map((d) => [d.zoneId ?? '', d])), [s.setup]);
  const hqId = s.hq?.hqDistrictId ?? ''; const premise = s.hq?.premiseType ?? 'HOMEOFFICE_GARAGE';

  /* Kamera (Weltkoordinaten = Meter, Zoom = Pixel je Meter) */
  const b = map?.bounds ?? { x0: -1000, y0: -1000, x1: 1000, y1: 1000 };
  const fb = L?.all ?? b; const fitZ = Math.min(size.w / (fb.x1 - fb.x0), size.h / (fb.y1 - fb.y0)); const zMin = fitZ * 0.9, zMax = Math.max(fitZ * 40, 0.6);
  const [cam, setCam] = useState({ x: 0, y: 0, z: 0.01 }); const [anim, setAnim] = useState(false); const touched = useRef(false); const camRef = useRef(cam); const tweenOn = useRef(false); const lastCamEdit = useRef(-1e9); const fitFor = useRef('');
  const [tween, setTween] = useState<{ x: number; y: number; z: number } | null>(null); const view = tween ?? cam; const viewRef = useRef(view); viewRef.current = view;
  useEffect(() => {
    if (!anim) { tweenOn.current = false; setTween(null); return; } const from = viewRef.current; if (from.x === cam.x && from.y === cam.y && from.z === cam.z) return; const t0 = performance.now(); let raf = 0;
    const step = (now: number) => { const p = Math.min(1, (now - t0) / 550); if (p >= 1) { tweenOn.current = false; setTween(null); return; } tweenOn.current = true; const e = 1 - Math.pow(1 - p, 3); setTween({ x: from.x + (cam.x - from.x) * e, y: from.y + (cam.y - from.y) * e, z: from.z * Math.pow(cam.z / from.z, e) }); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => { cancelAnimationFrame(raf); };
  }, [cam, anim]);
  const cityBox = L?.city ?? b;
  const zoomFor = useCallback((x0: number, y0: number, x1: number, y1: number, pad = 28, maxZ = zMax) => Math.min(maxZ, (size.w - pad * 2) / Math.max(200, x1 - x0), (size.h - pad * 2) / Math.max(200, y1 - y0)), [size, zMax]);
  const fitCam = useCallback(() => ({ x: (fb.x0 + fb.x1) / 2, y: (fb.y0 + fb.y1) / 2, z: fitZ }), [fb, fitZ]);
  useEffect(() => { const el = box.current; if (!el) return; const read = () => { const w = Math.max(200, el.clientWidth), h = Math.max(200, el.clientHeight); setSize((o) => (o.ok && o.w === w && o.h === h ? o : { w, h, ok: true })); }; read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect(); }, [map]);
  /* Autofit nur beim ersten Laden bzw. bei neuer Stadt – nie beim Größenwechsel (Adressleiste/Sheet): die Weltmitte bleibt dann erhalten */
  useEffect(() => { if (!map || !size.ok || fitFor.current === map.id) return; fitFor.current = map.id; touched.current = false; setAnim(false); const c = fitCam(); camRef.current = c; setCam(c); }, [map, fitCam, size.ok]);
  const clampCam = useCallback((c: { x: number; y: number; z: number }) => { const mx = (b.x1 - b.x0) * 0.25, my = (b.y1 - b.y0) * 0.25; return { z: Math.max(zMin, Math.min(zMax, c.z)), x: Math.max(b.x0 - mx, Math.min(b.x1 + mx, c.x)), y: Math.max(b.y0 - my, Math.min(b.y1 + my, c.y)) }; }, [zMin, zMax, b]);
  const go = useCallback((c: { x: number; y: number; z: number }, animate = true) => { touched.current = true; const n = clampCam(c); camRef.current = n; if (!animate) lastCamEdit.current = performance.now(); setAnim(animate); setCam(n); }, [clampCam]);
  /** Nutzereingriff: läuft ein Tween, startet die Handbewegung von der ANGEZEIGTEN Kamera (kein Sprung zum Ziel) */
  const grab = (): { x: number; y: number; z: number } => { if (tweenOn.current) { tweenOn.current = false; camRef.current = { ...viewRef.current }; } return camRef.current; };
  /** Einheitliche Zoom-Formel um einen Ankerpunkt (Container-Pixel): Weltpunkt unter dem Anker bleibt fix; bei unverändertem Maßstab keine Änderung */
  const zoomAt = (nzRaw: number, ax: number, ay: number): void => { const c = grab(); const nz = Math.max(zMin, Math.min(zMax, nzRaw)); if (nz === c.z) return; const wx = c.x + (ax - size.w / 2) / c.z, wy = c.y + (ay - size.h / 2) / c.z; go({ x: wx - (ax - size.w / 2) / nz, y: wy - (ay - size.h / 2) / nz, z: nz }, false); };
  const zoomBy = (f: number) => { const { vx, vy } = visCenter(); zoomAt(grab().z * f, vx, vy); }; // Anker = Mitte des sichtbaren Kartenbereichs (bei offenem Sheet)
  const fit = () => { grab(); go(fitCam(), true); };
  const showCity = () => { grab(); go({ x: (cityBox.x0 + cityBox.x1) / 2, y: (cityBox.y0 + cityBox.y1) / 2, z: zoomFor(cityBox.x0, cityBox.y0, cityBox.x1, cityBox.y1) }); };
  const zoomPts = (pts: RmPt[], pad = 44, maxZ = 0.5) => { grab(); const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1])); go({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: zoomFor(x0, y0, x1, y1, pad, maxZ) }); };

  const visCenter = useCallback((): { vx: number; vy: number } => {
    let vx = size.w / 2, vy = size.h / 2; const el = box.current; const sh = document.querySelector('[data-testid="map-sheet"]'); if (!el || !sh) return { vx, vy };
    const cr = el.getBoundingClientRect(); const sr = sh.getBoundingClientRect(); const top = fullscreen ? 100 : 0;
    if (sr.left > cr.left + cr.width * 0.4) vx = Math.max(60, sr.left - cr.left) / 2; else if (sr.top > cr.top + 40) { const bottom = Math.max(top + 120, Math.min(cr.height, sr.top - cr.top)); vy = top + (bottom - top) / 2; }
    return { vx, vy };
  }, [size, fullscreen]);
  const focusPoint = useCallback((pt: RmPt, z?: number) => { grab(); const zz = Math.max(0.0001, Math.min(zMax, z ?? Math.max(cam.z, fitZ * 3.6, 0.28))); const { vx, vy } = visCenter(); go({ x: pt[0] - (vx - size.w / 2) / zz, y: pt[1] - (vy - size.h / 2) / zz, z: zz }); }, [cam.z, fitZ, zMax, visCenter, size, go]);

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
  const rel2 = (e: { clientX: number; clientY: number }): { x: number; y: number } => { const r = box.current?.getBoundingClientRect(); return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }; };
  const pinch = useRef<{ d0: number; z0: number; wx: number; wy: number } | null>(null);
  const startPinch = () => { const [a, c2] = [...ptrs.current.values()]; const c = grab(); const mx = (a.x + c2.x) / 2, my = (a.y + c2.y) / 2; pinch.current = { d0: Math.max(1, Math.hypot(a.x - c2.x, a.y - c2.y)), z0: c.z, wx: c.x + (mx - size.w / 2) / c.z, wy: c.y + (my - size.h / 2) / c.z }; drag.current = { x: 0, y: 0, cx: c.x, cy: c.y, moved: true, d0: 0, z0: c.z }; };
  const onDown = (e: React.PointerEvent) => { const c = grab(); ptrs.current.set(e.pointerId, rel2(e)); moved.current = false; if (ptrs.current.size === 1) { const q = rel2(e); drag.current = { x: q.x, y: q.y, cx: c.x, cy: c.y, moved: false, d0: 0, z0: c.z }; pinch.current = null; } else if (ptrs.current.size === 2) startPinch(); };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || !ptrs.current.has(e.pointerId)) return; ptrs.current.set(e.pointerId, rel2(e));
    if (ptrs.current.size >= 2 && pinch.current) { const [a, c2] = [...ptrs.current.values()]; moved.current = true; const pc = pinch.current; const mx = (a.x + c2.x) / 2, my = (a.y + c2.y) / 2; const nz = Math.max(zMin, Math.min(zMax, pc.z0 * Math.hypot(a.x - c2.x, a.y - c2.y) / pc.d0)); go({ x: pc.wx - (mx - size.w / 2) / nz, y: pc.wy - (my - size.h / 2) / nz, z: nz }, false); return; }
    const q = rel2(e); const dx = q.x - d.x, dy = q.y - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 5) { d.moved = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ok */ } if (d.moved) { d.x = q.x; d.y = q.y; return; } }
    if (d.moved) { moved.current = true; const z = camRef.current.z; go({ x: d.cx - (q.x - d.x) / z, y: d.cy - (q.y - d.y) / z, z }, false); }
  };
  const onUp = (e: React.PointerEvent) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) { drag.current = null; pinch.current = null; setTimeout(() => { moved.current = false; }, 0); }
    else if (ptrs.current.size === 1) { /* 2 → 1 Finger: Drag-Start auf den verbleibenden Finger zurücksetzen (kein Sprung) */ const r = [...ptrs.current.values()][0]; pinch.current = null; const c = camRef.current; drag.current = { x: r.x, y: r.y, cx: c.x, cy: c.y, moved: true, d0: 0, z0: c.z }; }
  };
  /* Wheel/Touchmove nativ (nicht passiv), damit der Browser weder zoomt noch scrollt/Gummiband; Wheel zoomt um den Mauszeiger */
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {}); wheelRef.current = (e: WheelEvent) => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; const q = rel2(e); zoomAt(grab().z * Math.pow(1.0018, -Math.max(-240, Math.min(240, dy))), q.x, q.y); };
  useEffect(() => { const el = box.current; if (!el) return; const w = (e: WheelEvent) => wheelRef.current(e); const tm = (e: TouchEvent) => { e.preventDefault(); }; el.addEventListener('wheel', w, { passive: false }); el.addEventListener('touchmove', tm, { passive: false }); return () => { el.removeEventListener('wheel', w); el.removeEventListener('touchmove', tm); }; }, [!!map]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (fn: () => void) => () => { if (!moved.current) fn(); };

  /* Hervorhebung: unser Objekt = nächstgelegenes Haus der Bebauung */
  const hlList: HL[] = useMemo(() => {
    if (!F || !map) return []; const sel2 = sel?.t === 'slot' || sel?.t === 'dispatch' ? sel.key : ''; const out: HL[] = []; const seen = new Set<string>();
    for (const sl of slots) { const p = places.get(sl.key); if (!p || sl.kind === 'offers') continue; const bld = F.nearestBuilding(p.pt[0], p.pt[1], sl.kind === 'base' ? 140 : 95); if (!bld) continue; const id = `${Math.round(bld.cx)},${Math.round(bld.cy)}`; if (seen.has(id)) continue; seen.add(id);
      const color = sl.kind === 'alarm' ? '#e11d48' : sl.kind === 'base' ? '#f5b324' : sl.hot ? '#22c55e' : allPlaces(s.setup).find((q) => q.id === sl.districtId)?.suburb ? '#8b5cf6' : '#3b82f6'; out.push({ pts: bld.pts, color, sel: sel2 === sl.key }); }
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [F, map, places, slots, sel]);
  const drawRef = useRef<{ w: number; h: number; view: { x: number; y: number; z: number }; fitZ: number; tint: ((zi: number) => string | null) | null; tintKey: string; hl: HL[]; occ: Rect[]; dark: boolean } | null>(null); const lastKey = useRef('');
  const rafRef = useRef(0); const moreRef = useRef(false);
  useLayoutEffect(() => {
    const a = drawRef.current; const c = cv.current; if (!a || !c || !map || !F || !L) return;
    const key = [a.w, a.h, a.view.x.toFixed(1), a.view.y.toFixed(1), a.view.z.toExponential(4), a.dark, a.tintKey, a.hl.map((o) => o.color + o.sel + o.pts[0].toFixed(0)).join(), a.occ.map((o) => `${o.x0 | 0},${o.y0 | 0},${o.x1 | 0}`).join(';')].join('|'); if (key === lastKey.current && !moreRef.current) return; lastKey.current = key; cancelAnimationFrame(rafRef.current);
    const run = (): void => { const ctx = c.getContext('2d'); if (!ctx) return; const dpr = Math.min(2.5, window.devicePixelRatio || 1); const bw = Math.round(a.w * dpr), bh = Math.round(a.h * dpr); if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
      const st = drawBase({ ctx, map, F, G: L, pal: palette(a.dark), w: a.w, h: a.h, dpr, view: a.view, fitZ: a.fitZ, tint: a.tint, hl: a.hl, occ: a.occ, budget: 10 });
      c.dataset.level = st.level; c.dataset.tiles = String(st.tiles); c.dataset.blocks = String(st.blocks); c.dataset.buildings = String(st.buildings); c.dataset.streets = String(st.streets); c.dataset.labels = String(st.labels); c.dataset.dark = a.dark ? '1' : '0';
      moreRef.current = st.more; if (st.more) rafRef.current = requestAnimationFrame(run); };
    run();
  });
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);
  if (!s.setup?.cityMapId || (!map && !loading && !failed)) return null;
  if (!map || !L || !net) return <div className="grid h-64 place-items-center rounded-xl border border-slate-700 text-sm text-slate-400" data-testid="rm-loading">{failed ? t('Kartenpaket konnte nicht geladen werden.') : t('Karte wird geladen …')}</div>;

  const z = view.z; const lodK = Math.max(0.5, Math.min(1, 0.5 + (z / fitZ) * 0.1)); const k = (px: number) => px / z; const tx = size.w / 2 - view.x * z, ty = size.h / 2 - view.y * z;
  const rel = z / fitZ;
  const vx0 = view.x - size.w / 2 / z, vx1 = view.x + size.w / 2 / z, vy0 = view.y - size.h / 2 / z, vy1 = view.y + size.h / 2 / z;
  const inView = (x: number, y: number, pad = 0) => x > vx0 - pad && x < vx1 + pad && y > vy0 - pad && y < vy1 + pad;
  const night = Math.max(0, Math.min(0.2, minute < 330 ? (330 - minute) / 150 : minute > 1170 ? (minute - 1170) / 500 : 0));
  const selKey = sel?.t === 'slot' || sel?.t === 'dispatch' ? sel.key : '';
  const dim = (key: string, sl?: { kind: string }) => who !== 'all' && sl?.kind === 'job' && !tls.some((x) => x.unit.id === who && x.stops.some((p) => `c:${p.contractId}` === key));
  const fillOf = (zn: RealMap['zones'][number]): string => { const d = zoneDistrict.get(zn.id); if (ov === 'rep') return repColor(d ? districtRepOf(s, d.id) : 50); if (ov === 'inc') return INC_FILL[zn.incomeClass]; return zn.isSuburb ? '#e6ebd6' : STD_FILL[zn.incomeClass]; };
  const poseKey = new Map<string, number>(); const parkN = new Map<string, number>(); poses.forEach(({ p }) => { if (!p.moving) parkN.set(p.key, (parkN.get(p.key) ?? 0) + 1); });
  const stopsToShow = who !== 'all' || routes.length <= 2 || !!selUnit;
  const wideScr = typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 640px)').matches; const camBottom = sel && !wideScr ? 'calc(54dvh + 0.5rem)' : 'max(1.4rem, env(safe-area-inset-bottom))';
  const dWarn = (d: string) => { const x = allPlaces(s.setup).find((q) => q.id === d); return !!x?.suburb; };

  /* Beschriftungs-Priorität: 1 Pins/Fahrzeuge/Basis · 2 Stadtteil-Namen · (Canvas: 3 Schilder, 4 Straßen) */
  const dk = isDark; const hit = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const scr = (x: number, y: number): [number, number] => [(x - view.x) * z + size.w / 2, (y - view.y) * z + size.h / 2];
  const occPins: Rect[] = []; for (const sl of slots) { const p = places.get(sl.key); if (!p) continue; const [sx, sy] = scr(p.pt[0], p.pt[1]); occPins.push(sl.kind === 'base' ? rectOf(sx, sy - 14, 88, 50) : rectOf(sx, sy - 14, 30, 42)); }
  for (const { p } of poses) { const [sx, sy] = scr(p.x, p.y); occPins.push(rectOf(sx, sy - 8, 34, 34)); }
  const zlabels = map.zones.map((zn) => { const d = zoneDistrict.get(zn.id); const n = d ? s.contracts.filter((c) => c.offer.districtId === d.id).length : 0; if (zn.isSuburb && rel <= 0.9) return null; const hq = d?.id === hqId; const on = !!(sel?.t === 'district' && d && sel.id === d.id);
    const sub = rel < 2.2 ? '' : zn.isSuburb ? `${t('Umland')} · ${t('Objekte: {n}', { n })}` : `${t(DISTRICT_LABEL[zn.incomeClass])} · ${t('Objekte: {n}', { n })}`; const nm = (hq ? '★ ' : '') + cut(rel < 2.2 ? zn.name.split(/[ \/]/)[0] : zn.name, 20) + (rel < 2.2 && n > 0 ? ` · ${n}` : ''); const lw = Math.max(nm.length * 7.6, sub.length * 5.8) + 14; const lh = sub ? 27 : 17; const sc = rel < 2.2 ? 0.62 : rel > 6 ? 0.8 : 0.9;
    const [sx, sy] = scr(zn.labelAnchor[0], zn.labelAnchor[1]); return { zn, d, n, hq, on, nm, sub, lw, lh, sc, sx, sy, dy: 0 }; }).filter((q): q is NonNullable<typeof q> => !!q);
  const shownZ = new Set<string>(); const zoneOcc: Rect[] = []; [...zlabels].sort((a, b) => Number(b.on) - Number(a.on) || Number(b.hq) - Number(a.hq) || b.n - a.n).forEach((q) => { for (const off of [0, -26, 26, -52, 52]) { const r = rectOf(q.sx, q.sy + off, q.lw * q.sc + 4, q.lh * q.sc + 4); if ((q.on || !occPins.some((o) => hit(o, r))) && !zoneOcc.some((o) => hit(o, r))) { q.dy = off; shownZ.add(q.zn.id); zoneOcc.push(r); break; } } });
  const tintFn = ov === 'std' ? null : (zi: number): string | null => fillOf(map.zones[zi]);
  drawRef.current = { w: size.w, h: size.h, view, fitZ, tint: tintFn, tintKey: ov === 'std' ? '' : ov + map.zones.map((zn) => fillOf(zn)).join(''), hl: hlList, occ: [...occPins, ...zoneOcc], dark: isDark };

  return (
    <div className={fullscreen ? 'h-full' : 'space-y-2'} data-testid="rm-wrap">
      <div ref={box} data-testid="real-map" data-city={map.id} data-z={cam.z.toExponential(3)} data-fit={fitZ.toExponential(3)} data-cx={Math.round(cam.x)} data-cy={Math.round(cam.y)} data-ov={ov} data-sheet={sel ? 'open' : 'closed'}
        className={`relative w-full touch-none select-none overflow-hidden bg-[#dfe9d3] ${fullscreen ? 'h-full' : 'rounded-xl border border-slate-700'}`} style={{ touchAction: 'none', overscrollBehavior: 'none', ...(fullscreen ? {} : { aspectRatio: '1 / 1', maxHeight: '72vh', minHeight: 320 }) }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <canvas ref={cv} data-testid="rm-canvas" className="absolute inset-0 block" style={{ width: size.w, height: size.h }} aria-hidden="true" />
        <svg width={size.w} height={size.h} className="absolute inset-0 block" role="img" aria-label={t('Stadtkarte {city} mit Stadtteilen, Umland, Straßen, Objekten und Fahrzeugen', { city: map.name })}>
          <g data-testid="rm-world" style={{ transform: `translate(${tx}px, ${ty}px) scale(${z})`, transformOrigin: '0 0' }}>
            {/* Klickflächen der Stadtteile (Füllung/Straßen/Häuser liegen im Canvas darunter) */}
            <g data-testid="rm-zones">{map.zones.map((zn) => { const d = zoneDistrict.get(zn.id); const on = sel?.t === 'district' && d && sel.id === d.id;
              return <polygon key={zn.id} points={poly(zn.polygon)} fill="transparent" stroke={on ? '#1d4ed8' : 'none'} strokeWidth={on ? 3 : 0} vectorEffect="non-scaling-stroke" strokeLinejoin="round" data-zone={zn.id} data-suburb={zn.isSuburb ? '1' : '0'} className="cursor-pointer"
                onClick={tap(() => { if (d) setSel({ t: 'district', id: d.id }); })} />; })}</g>
            {/* Routen */}
            {routes.map(({ tl, legs }) => { const isSel = !selUnit || selUnit === tl.unit.id; return (
              <g key={`rt-${tl.unit.id}`} data-testid={`rm-route-${tl.unit.id}`} opacity={isSel ? 1 : 0.35} pointerEvents="none">
                {legs.map((l, i) => l.pts.length > 1 && <g key={i}><polyline points={poly(l.pts)} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity=".9" /><polyline points={poly(l.pts)} fill="none" stroke={tl.unit.color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 6" vectorEffect="non-scaling-stroke" className="dio-flow" /></g>)}
              </g>); })}
            {/* Stadtteil-Namen (Bounding-Box-Entzerrung: nur sichtbar, wenn frei) */}
            {zlabels.filter((q) => shownZ.has(q.zn.id)).map(({ zn, d, n, hq, on, nm, sub, lw, lh, sc, dy }) =>
              <g key={`lb${zn.id}`} data-native="" transform={`translate(${zn.labelAnchor[0]},${zn.labelAnchor[1] + dy / z}) scale(${k(sc)})`} role="button" tabIndex={0} className="cursor-pointer" data-testid={`rm-d-${d?.id ?? zn.id}`} aria-label={`${zn.name}: ${t('Objekte: {n}', { n })}`} onClick={tap(() => { if (d) setSel({ t: 'district', id: d.id }); })} onKeyDown={(e) => { if (e.key === 'Enter' && d) setSel({ t: 'district', id: d.id }); }}>
                <rect x={-lw / 2} y={sub ? -13 : -9} width={lw} height={lh} rx="8" fill={dk ? '#0f172a' : '#fff'} fillOpacity=".78" stroke={on ? '#1d4ed8' : hq ? '#e8a21b' : zn.isSuburb ? '#7c8f5a' : '#94a3b8'} strokeWidth={on ? 2.6 : 1.2} strokeDasharray={zn.isSuburb ? '4 3' : undefined} />
                <text y={sub ? -1 : 4} textAnchor="middle" fontSize="12" fontWeight="800" fill={dk ? '#f1f5f9' : '#0f172a'}>{nm}</text>{sub && <text y="10.5" textAnchor="middle" fontSize="8.6" fill={dk ? '#cbd5e1' : '#475569'}>{sub}</text>}</g>)}
            {/* Pins */}
            {slots.map((sl) => { const p = places.get(sl.key); if (!p) return null; const on = selKey === sl.key; const key = sl.key.replace(':', '-'); const kk = (on ? 1.12 : 1) * 0.86; const sub = dWarn(sl.districtId);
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
                  style={{ transform: `translate(${p.x + off}px, ${p.y}px) scale(${k(sc)})`, transition: live && !anim && performance.now() - lastCamEdit.current > 600 ? 'transform .3s linear' : 'none' }}>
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
