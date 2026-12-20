/**
 * v1.70.0 Lokale Stadtkarte (`public/maps/<id>.json`, erzeugt von `scripts/build-city-maps.mjs`). Koordinaten in Metern
 * (x nach Osten, y nach Süden = Bildschirm), Ursprung = Kartenmitte (`origin` = WGS84). 0 Netzwerkzugriffe außer dem Laden dieser Datei.
 */
export type RmPt = [number, number];
export type RmIncome = 'LUXUS' | 'GEHOBEN' | 'BUERGERLICH' | 'ARBEITER' | 'BRENNPUNKT';
export interface RmZone { id: string; name: string; isSuburb: boolean; incomeClass: RmIncome; polygon: RmPt[]; labelAnchor: RmPt; /** Knoten-Index (Ankerpunkt für Fahrzeiten) */ anchor: number; center: RmPt; streets: string[] }
export interface RmWater { name: string; kind: 'line' | 'area'; w?: number; pts: RmPt[] }
export interface RmPark { name: string; pts: RmPt[] }
/** Kante: [von, nach, Klasse 0 Autobahn · 1 Haupt- · 2 Neben- · 3 Anliegerstraße, Name-Index (−1 keiner), Ref-Index (−1 keiner), Brücke 0/1, Zonen-Index (−1 keiner)] */
export type RmEdge = [number, number, 0 | 1 | 2 | 3, number, number, 0 | 1, number];
export interface RealMap {
  v: 1; id: string; name: string; origin: { lon: number; lat: number };
  bounds: { x0: number; y0: number; x1: number; y1: number };
  zones: RmZone[]; /** Stadtgrenze als Segmente [x1,y1,x2,y2] */ stadtgrenze: number[][];
  water: RmWater[]; parks: RmPark[];
  roads: { nodes: RmPt[]; edges: RmEdge[]; names: string[]; refs: string[] };
}
export type RoadKindName = 'motorway' | 'primary' | 'secondary' | 'local';
