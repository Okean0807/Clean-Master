/**
 * v1.41: Pflicht-/Empfohlen-Ausstattung der Auftragsarten gegen den echten Bestand (Geräte, Inventar/PSA, Chemie)
 * und Freischaltung nach Firmenstufe. Rein, deterministisch; Strafe fließt in `baseQuality` (Prognose = Ergebnis).
 */
import type { JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID, MACHINE_CATALOG } from '../data/catalog';
import { isNewService, SERVICE_REQ, SERVICE_STAGE, type NewService, type Req, NEW_SERVICE_IDS } from '../data/services2';
import { GEAR_CATS, bestIn, gearOf, type GearCat } from './gear';
import { machineById } from './suppliers';

/** Qualitätsabzug je fehlender Pflichtposition (max. `REQ_CAP`). */
export const REQ_PENALTY = 18; export const REQ_CAP = 36;
export type TabHint = 'tech' | 'chem' | 'gear' | 'car';
export interface ReqLine {
  req: Req; kind: 'MUST' | 'REC'; have: boolean;
  /** Anzeigename: vorhandene Position, sonst die empfohlene (günstigste) Option. */
  name: string; icon: string;
  /** Kaufziel: ID (Gerät `m_…`, Chemiemarke oder Inventar-Kategorie) und Einkaufs-Unterseite. */
  buyId: string; buy: TabHint;
}
/** Gekaufte Geräte haben eine eigene Instanz-ID (`mach_…`) – die Katalog-Zugehörigkeit steckt im Namen (auch Folgegenerationen beginnen mit dem Katalognamen). */
export const machineIsBase = (m: { id: string; name: string }, baseId: string): boolean => m.id === baseId || m.id.startsWith(`${baseId}#`) || (() => { const n = MACHINE_CATALOG.find((x) => x.id === baseId)?.name; return !!n && m.name.startsWith(n); })();
const ownsMachine = (s: Pick<GameData, 'machines'>, id: string) => s.machines.some((m) => !m.brokenDown && machineIsBase(m, id));
const ownsChem = (s: Pick<GameData, 'chemicals'>, id: string) => s.chemicals.some((c) => c.brandId === id && c.litersRemaining > 0.5);
const ownsGear = (s: Pick<GameData, 'gear'>, id: string) => { const g = s.gear; return !!g && Object.keys(g.stock).length > 0 && !!bestIn(g, id as GearCat); };
export function hasReq(s: Pick<GameData, 'machines' | 'chemicals' | 'gear'>, r: Req): boolean { return r.ids.some((id) => (r.k === 'M' ? ownsMachine(s, id) : r.k === 'C' ? ownsChem(s, id) : ownsGear(s, id))); }
const nameOf = (s: Pick<GameData, 'suppliers'>, k: Req['k'], id: string): { name: string; icon: string } => k === 'M' ? { name: machineById(s as never, id)?.name ?? MACHINE_CATALOG.find((m) => m.id === id)?.name ?? id, icon: '⚙️' } : k === 'C' ? { name: CHEMICAL_BY_ID[id as keyof typeof CHEMICAL_BY_ID]?.name ?? id, icon: '🧴' } : { name: GEAR_CATS[id as GearCat]?.label ?? id, icon: GEAR_CATS[id as GearCat]?.icon ?? '🧰' };
export function reqLines(s: Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'>, serviceType: string): ReqLine[] {
  if (!isNewService(serviceType)) return [];
  const r = SERVICE_REQ[serviceType]; const out: ReqLine[] = [];
  for (const [kind, list] of [['MUST', r.must], ['REC', r.rec]] as const) for (const q of list) {
    const have = hasReq(s, q); const got = have ? q.ids.find((id) => hasReq(s, { k: q.k, ids: [id] })) ?? q.ids[0] : q.ids[0];
    const n = nameOf(s, q.k, got); out.push({ req: q, kind, have, name: n.name, icon: n.icon, buyId: got, buy: q.k === 'M' ? 'tech' : q.k === 'C' ? 'chem' : 'gear' });
  }
  return out;
}
export const mustMissing = (s: Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'>, serviceType: string): ReqLine[] => reqLines(s, serviceType).filter((l) => l.kind === 'MUST' && !l.have);
export const recMissing = (s: Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'>, serviceType: string): ReqLine[] => reqLines(s, serviceType).filter((l) => l.kind === 'REC' && !l.have);
/** Qualitätsabzug (Punkte) für fehlende Pflichtausstattung; 0 ohne Pflicht oder wenn Bestand-Daten fehlen. */
export function reqPenalty(s: Partial<Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'>>, serviceType: string): number {
  if (!isNewService(serviceType) || !s.machines || !s.chemicals) return 0;
  const n = mustMissing(s as never, serviceType).length; return Math.min(REQ_CAP, n * REQ_PENALTY);
}

/** Freischaltung: Stufe 1 ab Tag 1, Stufe 2 ab Tag 20 oder Ruf ≥ 55, Stufe 3 ab Tag 60, Ruf ≥ 65 und ≥ 4 Beschäftigten. */
export function serviceStageOf(s: Pick<GameData, 'day' | 'reputation' | 'employees' | 'crews'>): 1 | 2 | 3 {
  const staff = s.employees.length + ((s.crews?.length ?? 0) > 0 ? 1 : 0);
  if (s.day >= 60 && s.reputation >= 65 && staff >= 4) return 3;
  if (s.day >= 20 || s.reputation >= 55) return 2;
  return 1;
}
export const unlockedServices = (s: Pick<GameData, 'day' | 'reputation' | 'employees' | 'crews'>): NewService[] => { const st = serviceStageOf(s); return NEW_SERVICE_IDS.filter((id) => SERVICE_STAGE[id] <= st); };
export const unlockHint = (id: NewService): string => SERVICE_STAGE[id] === 1 ? 'ab Tag 1' : SERVICE_STAGE[id] === 2 ? 'ab Tag 20 oder Ruf 55' : 'ab Tag 60, Ruf 65 und 4 Mitarbeitern';
export const offerReqs = (s: Pick<GameData, 'machines' | 'chemicals' | 'gear' | 'suppliers'>, o: Pick<JobOffer, 'serviceType'>) => reqLines(s, o.serviceType);
export { gearOf };
