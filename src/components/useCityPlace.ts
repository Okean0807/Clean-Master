import { useMemo } from 'react';
import type { GameData } from '../types/state';
import { useRealMap } from '../store/realMapCache';
import { netOf, routeInfo } from '../engine/realMapGraph';
import { placeKey, type Placed } from '../engine/cityPlaces';
import { nearestBase } from '../engine/outposts';
import { isSuburb } from '../engine/cityBind';

/** v1.70.0: echte Adresse (Kartenpaket) + Straßenkilometer von der nächsten Basis; ohne Karte (fiktive Stadt) nur das Umland-Kennzeichen. */
export interface CityPlace { place: Placed | null; km: number | null; suburb: boolean; baseKm: number | null }
export function useCityPlace(s: GameData, key: string, districtId: string): CityPlace {
  const { map } = useRealMap(s.setup?.cityMapId); const suburb = isSuburb(s.setup, districtId);
  return useMemo(() => {
    if (!map) return { place: null, km: null, suburb, baseKm: null };
    const net = netOf(map); const place = placeKey(net, s, key, districtId); if (!place) return { place: null, km: null, suburb, baseKm: null };
    const bd = nearestBase(s, districtId); const base = placeKey(net, s, `b:${bd}`, bd); const km = base ? routeInfo(net, base.node, place.node).km : null;
    return { place, km, suburb: place.suburb, baseKm: km };
  }, [map, s.setup, s.hq, s.outposts, key, districtId]); // eslint-disable-line react-hooks/exhaustive-deps
}
