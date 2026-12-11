import type { ActiveContract, FleetVehicle, ShiftType } from '../types/game';
import { oneOffDay, oneOffReady } from './planDue';
import type { GameData } from '../types/state';
import { clamp } from './rng';
import { travelCut } from './teams';
import { assignVehicles, crewOfEmployee, type FleetCrew } from './fleetOps';

/** v1.5 Routenplanung: Schicht-Tour (Firmensitz → Stopps → zurück), manuell oder automatisch. Rein, ohne Mutation. */
export type RouteMode = 'AUTO' | 'MANUAL';
export const ROUTE = {
  /** Kraftstoff-Kosten pro Fahrminute (Rest der Fixkosten bleibt als Grundbetrag). */
  fuelPerMin: 0.14,
  fixedFuelShare: 0.35,
  /** Fahrzeugverschleiß (Zustandspunkte) pro Fahrminute. */
  wearPerMin: 0.006,
  breakdownBelow: 25,
  breakdownChance: 0.04,
  breakdownMinutes: 30,
};

type Pick = Pick_<GameData, 'setup' | 'hq' | 'fleet' | 'weather' | 'officeStaff'> & Partial<Pick_<GameData, 'employees' | 'crews'>>;
type Pick_<T, K extends keyof T> = { [P in K]: T[P] };

/** Faktor für Fahrzeug, Wetter und Disposition – gemeinsam mit `travelMinutes`. */
export function legFactor(s: Pick): number {
  const car = s.fleet.length > 0 ? 1 : 1.7;
  const weather = s.weather === 'SONNE' ? 1 : s.weather === 'REGEN' ? 1.15 : 1.4;
  const dispo = s.officeStaff.filter((o) => o.role === 'DISPOSITION').reduce((a, o) => a + o.efficiencyBonus, 0);
  return car * weather * (1 - clamp(dispo, 0, 0.4));
}

/** Fahrzeit zwischen zwei Stadtteilen (null = Firmensitz) in Minuten. */
export function legMinutes(s: Pick, from: string | null, to: string): number {
  if (!s.setup || !s.hq) return 20;
  const a = from ?? s.hq.hqDistrictId;
  return Math.max(1, Math.round((s.setup.travelMatrix[a]?.[to] ?? 20) * legFactor(s)));
}

export interface Tour { order: ActiveContract[]; legs: number[]; returnMin: number; total: number; mode: RouteMode }

/** Verträge, die in (Tag, Schicht) tatsächlich selbst gefahren werden (ohne Subunternehmer-Einsätze). */
export function dueContracts(s: Pick_<GameData, 'contracts'>, day: number, shift: ShiftType): ActiveContract[] {
  return s.contracts.filter((c) => !c.subcontractedToPartner && c.offer.requiredShift === shift && (c.offer.frequencyPerWeek === 0 ? oneOffReady(c, day) : c.scheduledDays.includes(day % 7)));
}

/** Nächster-Nachbar-Heuristik vom Firmensitz aus. */
function nearestNeighbour(s: Pick, stops: ActiveContract[]): ActiveContract[] {
  const left = [...stops]; const out: ActiveContract[] = []; let at: string | null = null;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (legMinutes(s, at, left[i].offer.districtId) < legMinutes(s, at, left[best].offer.districtId)) best = i;
    const [c] = left.splice(best, 1); out.push(c); at = c.offer.districtId;
  }
  return out;
}

export function planTour(s: Pick, stops: ActiveContract[], mode: RouteMode, manualOrder: string[] = []): Tour {
  const idx = (c: ActiveContract) => { const i = manualOrder.indexOf(c.id); return i < 0 ? 1e6 : i; };
  const order = mode === 'AUTO' ? nearestNeighbour(s, stops) : [...stops].sort((a, b) => idx(a) - idx(b)); // stabil: Unbekannte behalten Vertragsreihenfolge
  let at: string | null = null; const legs: number[] = [];
  const cut = (m: number, c: ActiveContract) => Math.max(1, Math.round(m * travelCut(s, c.assignedEmployeeId))); // v1.33: Organisationstalent als Teamleiter
  for (const c of order) { legs.push(cut(legMinutes(s, at, c.offer.districtId), c)); at = c.offer.districtId; }
  const returnMin = order.length ? cut(legMinutes(s, at, s.hq?.hqDistrictId ?? ''), order[order.length - 1]) : 0;
  return { order, legs, returnMin, total: legs.reduce((a, b) => a + b, 0) + returnMin, mode };
}

/** Tour für (Tag, Schicht) mit den Einstellungen des Spielstands. */
export const tourFor = (s: GameData, day = s.day, shift = s.shift): Tour => planTour(s, dueContracts(s, day, shift), s.routeMode ?? 'AUTO', s.routeOrder ?? []);

/** Vergleich Auto/Manuell für die Anzeige. */
export const tourCompare = (s: GameData, day = s.day, shift = s.shift) => {
  const stops = dueContracts(s, day, shift);
  return { auto: planTour(s, stops, 'AUTO'), manual: planTour(s, stops, 'MANUAL', s.routeOrder ?? []) };
};

/** Layout der Stadtteile für die Karte (0–100): Radius ∝ Fahrzeit vom Firmensitz, Winkel gleichmäßig. */
export function districtLayout(s: Pick_<GameData, 'setup' | 'hq'>): { id: string; name: string; x: number; y: number; isHq: boolean }[] {
  if (!s.setup || !s.hq) return [];
  const hq = s.hq.hqDistrictId; const others = s.setup.districts.filter((d) => d.id !== hq);
  const times = others.map((d) => s.setup!.travelMatrix[hq]?.[d.id] ?? 20); const max = Math.max(1, ...times), min = Math.min(...times, max);
  const out = [{ id: hq, name: s.setup.districts.find((d) => d.id === hq)?.name ?? 'Sitz', x: 50, y: 50, isHq: true }];
  others.forEach((d, i) => {
    const t = s.setup!.travelMatrix[hq]?.[d.id] ?? 20; const rad = 20 + (max === min ? 0.5 : (t - min) / (max - min)) * 22;
    const ang = (i / Math.max(1, others.length)) * Math.PI * 2 - Math.PI / 2;
    out.push({ id: d.id, name: d.name, x: Math.round((50 + Math.cos(ang) * rad * 1.05) * 10) / 10, y: Math.round((50 + Math.sin(ang) * rad * 0.9) * 10) / 10, isHq: false });
  });
  return out;
}

/** Wochen-Raster: pro Tag (Mo–So) und Schicht die Einsätze. */
export function weekGrid(s: GameData) {
  const grid: Record<number, Record<ShiftType, ActiveContract[]>> = {};
  for (let d = 0; d < 7; d++) grid[d] = { FRUEH: [], TAG: [], SPAET: [] };
  for (const c of s.contracts) {
    if (c.subcontractedToPartner) continue;
    const days = c.offer.frequencyPerWeek === 0 ? [oneOffDay(c, s.day) % 7] : c.scheduledDays;
    for (const d of days) grid[d][c.offer.requiredShift].push(c);
  }
  return grid;
}

/** Doppelbelegung: Mitarbeiter mit mehr als einem Einsatz in derselben Schicht (fällt aus). */
export function conflicts(cell: ActiveContract[]): Set<string> {
  const seen = new Map<string, number>(); const bad = new Set<string>();
  for (const c of cell) { seen.set(c.assignedEmployeeId, (seen.get(c.assignedEmployeeId) ?? 0) + 1); if ((seen.get(c.assignedEmployeeId) ?? 0) > 1) bad.add(c.assignedEmployeeId); }
  return bad;
}

/** v1.8: Touren je Fahrzeug/Crew. Ohne Fahrzeug oder mit einem Fahrzeug entspricht das genau `tourFor`. */
export interface TourGroup { key: string; vehicle: FleetVehicle | null; crew: FleetCrew | null; tour: Tour }
export function groupTours(s: GameData, day = s.day, shift = s.shift): TourGroup[] {
  const stops = dueContracts(s, day, shift); if (!stops.length) return [];
  const veh = assignVehicles(s, stops); const by = new Map<string, ActiveContract[]>();
  for (const c of stops) { const k = veh.get(c.id)?.id ?? 'none'; by.set(k, [...(by.get(k) ?? []), c]); }
  return [...by.entries()].map(([key, list]) => ({ key, vehicle: veh.get(list[0].id) ?? null, crew: crewOfEmployee(s, list[0].assignedEmployeeId) ?? null, tour: planTour(s, list, s.routeMode ?? 'AUTO', s.routeOrder ?? []) }));
}
