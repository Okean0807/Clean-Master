import type { District, DistrictClass, FounderSetup } from '../types/game';
import { CITY_META, CITY_IDS } from '../data/cityZones';
import { classMeta } from './cityGenerator';

/**
 * v1.70.0 Bindung einer (zufällig erzeugten) Stadt an ein lokales Kartenpaket: Stadtteile → echte Zonen gleicher Einkommensklasse,
 * Umland-Gemeinden (`suburbs`), Fahrzeiten aus dem Straßengraphen. Rein, ohne RNG.
 */
export const DEFAULT_CITY = 'hannover';
export const hasCityMap = (id: string | undefined): id is string => !!id && id in CITY_META;
export { CITY_META, CITY_IDS };

/** Stadtteil/Gemeinde (inkl. Umland) – statt `setup.districts.find`. */
export const distOf = (setup: Pick<FounderSetup, 'districts' | 'suburbs'> | undefined | null, id: string | undefined): District | undefined => {
  if (!setup || !id) return undefined; return setup.districts.find((d) => d.id === id) ?? setup.suburbs?.find((d) => d.id === id);
};
/** Alle Orte (Stadt + Umland). */
export const allPlaces = (setup: Pick<FounderSetup, 'districts' | 'suburbs'> | undefined | null): District[] => (setup ? [...setup.districts, ...(setup.suburbs ?? [])] : []);
export const isSuburb = (setup: Pick<FounderSetup, 'districts' | 'suburbs'> | undefined | null, id: string | undefined): boolean => !!setup?.suburbs?.some((d) => d.id === id);

const mkSub = (cityId: string, zi: number, idx: number): District => { const z = CITY_META[cityId].zones[zi]; const m = classMeta(z.cls); return { id: `u${idx}`, name: z.name, incomeClass: z.cls, priceMultiplier: Math.round(m.mult * 100) / 100, complaintSensitivity: m.complaint, notdienstFrequency: m.notdienst, zoneId: z.id, suburb: true }; };

/** Weist jedem Stadtteil die erste freie Zone gleicher Klasse zu (Reihenfolge = Kartenpaket). */
export function bindDistricts(cityId: string, districts: District[]): District[] {
  const meta = CITY_META[cityId]; const used = new Set<string>(); const cityZones = meta.zones.filter((z) => !z.sub);
  return districts.map((d) => { const z = cityZones.find((q) => q.cls === d.incomeClass && !used.has(q.id)) ?? cityZones.find((q) => !used.has(q.id)); if (!z) return d; used.add(z.id); return { ...d, name: z.name, zoneId: z.id }; });
}
export function buildSuburbs(cityId: string): District[] { const meta = CITY_META[cityId]; return meta.zones.map((z, i) => ({ z, i })).filter((x) => x.z.sub).map((x, k) => mkSub(cityId, x.i, k)); }

/** Fahrzeit-Matrix aus dem Kartenpaket (Stadt + Umland); Stadtteile ohne Zone behalten ihre Werte. */
export function bindTravel(cityId: string, districts: District[], suburbs: District[], old?: Record<string, Record<string, number>>): Record<string, Record<string, number>> {
  const meta = CITY_META[cityId]; const idx = (zid?: string) => meta.zones.findIndex((z) => z.id === zid); const all = [...districts, ...suburbs]; const out: Record<string, Record<string, number>> = {};
  for (const a of all) { out[a.id] = {}; for (const b of all) { const ia = idx(a.zoneId), ib = idx(b.zoneId); const v = ia >= 0 && ib >= 0 ? meta.travel[ia][ib] : old?.[a.id]?.[b.id] ?? (a.id === b.id ? 5 : 25); out[a.id][b.id] = v; } }
  return out;
}
/** Neue Stadt: gewählte Karte anwenden (Namen, Zonen, Umland, Matrix). */
export function bindRealCity<T extends { cityName: string; districts: District[]; travelMatrix: Record<string, Record<string, number>> }>(city: T, cityId: string): T & { cityMapId: string; suburbs: District[] } {
  const districts = bindDistricts(cityId, city.districts); const suburbs = buildSuburbs(cityId);
  return { ...city, cityName: CITY_META[cityId].name, districts, suburbs, cityMapId: cityId, travelMatrix: bindTravel(cityId, districts, suburbs) };
}
/** Weiche Migration eines v1.69-Setups (idempotent): Hannover, Zonen nach Klasse, Umland ergänzen, alte 6×6-Matrix bleibt. */
export function migrateSetupToMap(setup: FounderSetup): FounderSetup {
  if (hasCityMap(setup.cityMapId) && setup.suburbs && setup.suburbs.length) return setup;
  if (setup.cityMapId && !hasCityMap(setup.cityMapId)) return setup;
  const cityId = DEFAULT_CITY; const districts = bindDistricts(cityId, setup.districts); const suburbs = buildSuburbs(cityId);
  const tm = bindTravel(cityId, districts, suburbs, setup.travelMatrix);
  for (const a of setup.districts) for (const b of setup.districts) if (setup.travelMatrix?.[a.id]?.[b.id] != null) tm[a.id][b.id] = setup.travelMatrix[a.id][b.id];
  return { ...setup, cityMapId: cityId, cityName: CITY_META[cityId].name, districts, suburbs, travelMatrix: tm };
}
