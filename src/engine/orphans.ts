/**
 * v1.49: Zombie-Schutz. Wird ein Vertrag beendet/gekündigt/verloren, dürfen daran hängende Ereignisse, Zusatzaufträge,
 * Abwerbungen, Verlängerungen, Planer-Crews und manuelle Routenplätze nicht weiterleben. Rein auf dem übergebenen Zustand (mutiert `s`).
 * Aufruf: täglich in `nextDay`, bei `cancelContract` und beim Laden alter Spielstände (`migrateCore`).
 */
import type { GameData } from '../types/state';

export interface OrphanReport { events: number; zusatz: number; poaching: number; renewals: number; crews: number; route: number; total: number }

export function pruneOrphans(s: GameData): OrphanReport {
  const ids = new Set((s.contracts ?? []).map((c) => c.id));
  const gone = (id?: string): boolean => !!id && !ids.has(id);
  const rep: OrphanReport = { events: 0, zusatz: 0, poaching: 0, renewals: 0, crews: 0, route: 0, total: 0 };
  if (Array.isArray(s.events)) { const n = s.events.length; s.events = s.events.filter((e) => !gone(e.contractId)); rep.events = n - s.events.length; }
  if (Array.isArray(s.zusatz)) { const n = s.zusatz.length; s.zusatz = s.zusatz.filter((z) => !gone(z.contractId)); rep.zusatz = n - s.zusatz.length; }
  if (Array.isArray(s.poaching)) { const n = s.poaching.length; s.poaching = s.poaching.filter((p) => !gone(p.contractId)); rep.poaching = n - s.poaching.length; }
  if (Array.isArray(s.renewals)) { const n = s.renewals.length; s.renewals = s.renewals.filter((r) => !gone(r.contractId)); rep.renewals = n - s.renewals.length; }
  if (Array.isArray(s.crews)) { const n = s.crews.length; s.crews = s.crews.filter((c) => !(c.id.startsWith('plan_') && !ids.has(c.id.slice(5)))); rep.crews = n - s.crews.length; }
  if (Array.isArray(s.routeOrder)) { const n = s.routeOrder.length; s.routeOrder = s.routeOrder.filter((id) => ids.has(id)); rep.route = n - s.routeOrder.length; }
  { // v1.52: Wochentags-Rotation – entlassene Personen/ungeplante Tage entfernen; bei < 2 Einsatztagen entfällt die Rotation
    const emps = new Set((s.employees ?? []).map((e) => e.id));
    for (const c of s.contracts ?? []) { if (!c.rotation) continue; for (const k of Object.keys(c.rotation)) { const wd = Number(k); if (!emps.has(c.rotation[wd]) || !c.scheduledDays.includes(wd) || c.rotation[wd] === c.assignedEmployeeId) delete c.rotation[wd]; } if (!Object.keys(c.rotation).length || c.scheduledDays.length < 2) delete c.rotation; }
  }
  rep.total = rep.events + rep.zusatz + rep.poaching + rep.renewals + rep.crews + rep.route;
  return rep;
}
