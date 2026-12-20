import type { GameData } from '../types/state';
import type { RealMap, RmPt } from '../types/realMap';
import type { MapSlot, Timeline } from './mapLive';
import { unitStateAt } from './mapLive';
import { DAY_END, DAY_START } from './clock';
import { addressFor, netOf, poseAlong, routeInfo, type Address, type RoadNet, type RouteInfo } from './realMapGraph';
import { allPlaces, isSuburb } from './cityBind';

/**
 * v1.70.0 Platzierung von Objekten auf der echten Stadtkarte + Fahrzeug-Posen entlang des Straßengraphen. Rein, deterministisch (Hash je Schlüssel).
 */
export interface Placed extends Address { key: string; zoneName: string; suburb: boolean; label: string }
const zoneIdOf = (s: Pick<GameData, 'setup'>, districtId: string): string | undefined => allPlaces(s.setup).find((d) => d.id === districtId)?.zoneId;
/** Adresse für Slot-Schlüssel (`b:<district>`, `c:<contractId>`, `o:<offerId>`, `q:<district>`). */
export function placeKey(net: RoadNet, s: Pick<GameData, 'setup'>, key: string, districtId: string): Placed | null {
  const zid = zoneIdOf(s, districtId); if (!zid) return null; const a = addressFor(net, zid, key); if (!a) return null; const z = net.map.zones.find((q) => q.id === zid)!;
  return { ...a, key, zoneName: z.name, suburb: z.isSuburb || isSuburb(s.setup, districtId), label: `${a.street} ${a.no} · ${z.name}` };
}
export function placeSlots(net: RoadNet, s: Pick<GameData, 'setup'>, slots: MapSlot[]): Map<string, Placed> {
  const m = new Map<string, Placed>(); for (const sl of slots) { const p = placeKey(net, s, sl.key, sl.districtId); if (p) m.set(sl.key, p); } return m;
}
/** Graph-Knoten zu einem Timeline-Knoten (`b:<d>`/`c:<id>`). */
export function nodeFor(places: Map<string, Placed>, n: string, fallback?: Placed): Placed | undefined { return places.get(n) ?? fallback; }
export interface LegRoute { from: string; to: string; info: RouteInfo; pts: RmPt[]; min: number }
/** Fahrt-Teilstrecken einer Einheit: Straßenroute (km) und Fahrzeit laut Tagesplan (min). */
export function legRoutes(net: RoadNet, places: Map<string, Placed>, tl: Timeline): LegRoute[] {
  const out: LegRoute[] = [];
  for (const sg of tl.segs) { if (sg.kind !== 'travel') continue; const a = places.get(sg.from), b = places.get(sg.to); if (!a || !b) continue; const info = routeInfo(net, a.node, b.node);
    out.push({ from: sg.from, to: sg.to, info, pts: [a.pt, ...info.pts, b.pt], min: Math.round(sg.t1 - sg.t0) }); }
  return out;
}
export interface RealPose { x: number; y: number; ang: number; moving: boolean; status: string; progress: number; key: string; km: number; minLeft: number }
export function unitPoseReal(net: RoadNet, places: Map<string, Placed>, tl: Timeline, minute: number): RealPose {
  const st = unitStateAt(tl, Math.max(DAY_START, Math.min(DAY_END, minute))); const home = places.get(`b:${tl.base}`);
  const A = places.get(st.from) ?? home, B = places.get(st.to) ?? home;
  if ((st.status === 'driving' || st.status === 'returning') && A && B) { const info = routeInfo(net, A.node, B.node); const pts: RmPt[] = [A.pt, ...info.pts, B.pt]; const p = poseAlong(pts, st.t); return { ...p, moving: true, status: st.status, progress: 0, key: st.to, km: info.km, minLeft: st.minutesLeft }; }
  const at = st.status === 'idle' && !st.from ? home : A ?? home; return { x: at?.pt[0] ?? 0, y: at?.pt[1] ?? 0, ang: 0, moving: false, status: st.status, progress: st.progress, key: at?.key ?? '', km: 0, minLeft: st.minutesLeft };
}
export { netOf };
export const kmText = (km: number): string => km.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Straßenkilometer + Fahrzeit zwischen zwei Orten des Spiels (Basis → Objekt). */
export function distanceBetween(net: RoadNet, s: Pick<GameData, 'setup'>, fromKey: string, fromDistrict: string, toKey: string, toDistrict: string): { km: number; node: [number, number] } | null {
  const a = placeKey(net, s, fromKey, fromDistrict), b = placeKey(net, s, toKey, toDistrict); if (!a || !b) return null; const r = routeInfo(net, a.node, b.node); return { km: r.km, node: [r.min, r.path.length] };
}
