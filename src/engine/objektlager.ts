import type { ChemicalStock } from '../types/game';
import type { GameData, ObjectStock } from '../types/state';
import { gearOf, productOf } from './gear';

/**
 * v1.69.0 Objektlager („Putzkammer vor Ort“): Chemie, Inventar und Geräte, die direkt am Objekt lagern.
 * - Chemie/Inventar werden physisch vom Hauptlager in das Objektlager VERSCHOBEN (nie geklont); Geräte bleiben genau einmal vorhanden (Markierung `machines`).
 * - Einsatz: `objBorrow` mischt das Objektlager für die Dauer des Einsatzes in die Hauptlager, `objSettle` bucht den Verbrauch zuerst vom Objektlager ab,
 *   danach vom Hauptlager. Ohne Objektlager ist alles ein No-Op (bot-neutral, Prognose = Ergebnis bleibt erhalten).
 * - Vertragsende: `sweepObjectStock` gibt alles an das Hauptlager zurück.
 */
export const OBJ_CHEM_STEP = 5;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const objStockOf = (s: Pick<GameData, 'objectStock'>, contractId: string): ObjectStock | undefined => s.objectStock?.[contractId];
export const objIsEmpty = (o: ObjectStock | undefined): boolean => !o || (o.chem.every((c) => c.litersRemaining <= 0) && Object.values(o.gear).every((n) => n <= 0) && o.machines.length === 0);
const ensure = (s: GameData, id: string): ObjectStock => { s.objectStock = s.objectStock ?? {}; return (s.objectStock[id] = s.objectStock[id] ?? { chem: [], gear: {}, machines: [] }); };
const tidy = (s: GameData, id: string) => { const o = s.objectStock?.[id]; if (!o) return; o.chem = o.chem.filter((c) => c.litersRemaining > 0.001); for (const k of Object.keys(o.gear)) if (o.gear[k] <= 0) delete o.gear[k]; if (objIsEmpty(o)) delete s.objectStock![id]; if (s.objectStock && !Object.keys(s.objectStock).length) s.objectStock = undefined; };
type Res = { ok: boolean; message: string };
const ok = (message: string): Res => ({ ok: true, message }); const bad = (message: string): Res => ({ ok: false, message });

export function chemToObject(s: GameData, contractId: string, brandId: string, ph: string, liters: number): Res {
  if (!s.contracts.some((c) => c.id === contractId)) return bad('Vertrag nicht gefunden.');
  const st = s.chemicals.find((x) => x.brandId === brandId && x.phGroup === ph); const q = r2(Math.min(liters, st?.litersRemaining ?? 0));
  if (!st || q <= 0) return bad('Nicht genug Chemie im Lager.');
  st.litersRemaining = r2(st.litersRemaining - q); const o = ensure(s, contractId); const t = o.chem.find((x) => x.brandId === brandId && x.phGroup === ph);
  if (t) t.litersRemaining = r2(t.litersRemaining + q); else o.chem.push({ brandId: st.brandId, phGroup: st.phGroup, litersRemaining: q });
  return ok(`${q} L ins Objektlager gebracht.`);
}
export function chemFromObject(s: GameData, contractId: string, brandId: string, ph: string, liters: number): Res {
  const o = objStockOf(s, contractId); const t = o?.chem.find((x) => x.brandId === brandId && x.phGroup === ph); const q = r2(Math.min(liters, t?.litersRemaining ?? 0));
  if (!o || !t || q <= 0) return bad('Im Objektlager ist davon nichts vorhanden.');
  t.litersRemaining = r2(t.litersRemaining - q); const m = s.chemicals.find((x) => x.brandId === brandId && x.phGroup === ph);
  if (m) m.litersRemaining = r2(m.litersRemaining + q); else s.chemicals.push({ brandId: t.brandId, phGroup: t.phGroup, litersRemaining: q } as ChemicalStock);
  tidy(s, contractId); return ok(`${q} L zurück ins Hauptlager.`);
}
export function gearToObject(s: GameData, contractId: string, key: string, qty: number): Res {
  if (!s.contracts.some((c) => c.id === contractId)) return bad('Vertrag nicht gefunden.');
  const g = s.gear; const have = g?.stock[key] ?? 0; const q = Math.floor(Math.min(qty, have)); if (!g || q <= 0) return bad('Nicht genug im Inventar-Lager.');
  g.stock[key] = have - q; if (g.stock[key] <= 0) delete g.stock[key]; const o = ensure(s, contractId); o.gear[key] = (o.gear[key] ?? 0) + q; return ok(`${q} Stück ins Objektlager gebracht.`);
}
export function gearFromObject(s: GameData, contractId: string, key: string, qty: number): Res {
  const o = objStockOf(s, contractId); const have = o?.gear[key] ?? 0; const q = Math.floor(Math.min(qty, have)); if (!o || !s.gear || q <= 0) return bad('Im Objektlager ist davon nichts vorhanden.');
  o.gear[key] = have - q; s.gear.stock[key] = (s.gear.stock[key] ?? 0) + q; tidy(s, contractId); return ok(`${q} Stück zurück ins Hauptlager.`);
}
/** Gerät einmalig am Objekt „stationieren“ (nur ein Objekt, nicht in einem Gepäckstück). */
export function machineToObject(s: GameData, contractId: string, machineId: string): Res {
  if (!s.contracts.some((c) => c.id === contractId)) return bad('Vertrag nicht gefunden.');
  const m = s.machines.find((x) => x.id === machineId); if (!m) return bad('Gerät nicht gefunden.');
  for (const [k, o] of Object.entries(s.objectStock ?? {})) if (o.machines.includes(machineId)) return bad(k === contractId ? 'Das Gerät steht schon hier.' : 'Das Gerät steht schon an einem anderen Objekt.');
  if (Object.values(s.loadouts ?? {}).some((l) => l.some((it) => it.kind === 'MACHINE' && it.ref === machineId))) return bad('Das Gerät ist eingeladen – erst ausladen.');
  ensure(s, contractId).machines.push(machineId); return ok(`${m.name} steht jetzt im Objektlager.`);
}
export function machineFromObject(s: GameData, contractId: string, machineId: string): Res {
  const o = objStockOf(s, contractId); if (!o || !o.machines.includes(machineId)) return bad('Das Gerät steht nicht im Objektlager.');
  o.machines = o.machines.filter((x) => x !== machineId); tidy(s, contractId); return ok('Gerät zurück ins Hauptlager.');
}

/** Alles aus dem Objektlager zurück ins Hauptlager (Vertragsende / Auflösung). */
export function returnAll(s: GameData, contractId: string): number {
  const o = s.objectStock?.[contractId]; if (!o) return 0; let n = 0;
  for (const c of [...o.chem]) { chemFromObject(s, contractId, c.brandId, c.phGroup, c.litersRemaining); n += 1; }
  for (const k of Object.keys(o.gear)) { gearFromObject(s, contractId, k, o.gear[k]); n += 1; }
  n += o.machines.length; if (s.objectStock) { delete s.objectStock[contractId]; if (!Object.keys(s.objectStock).length) s.objectStock = undefined; } return n;
}
/** Objektlager von Verträgen, die es nicht mehr gibt, zurückführen (ohne Verlust). */
export function sweepObjectStock(s: GameData): number {
  if (!s.objectStock) return 0; let n = 0; for (const id of Object.keys(s.objectStock)) if (!s.contracts.some((c) => c.id === id)) n += returnAll(s, id); return n;
}

export interface Borrowed { id: string; chem: Record<string, { obj: number; merged: number; fresh: boolean }>; gear: Record<string, { obj: number; merged: number }> }
const ck = (b: string, p: string) => `${b}|${p}`;
/** Objektlager für die Dauer des Einsatzes in die Hauptlager mischen. Gibt `null` zurück, wenn es kein Objektlager gibt. */
export function objBorrow(s: GameData, contractId: string): Borrowed | null {
  const o = s.objectStock?.[contractId]; if (!o || objIsEmpty(o)) return null; const b: Borrowed = { id: contractId, chem: {}, gear: {} };
  for (const c of o.chem) { let m = s.chemicals.find((x) => x.brandId === c.brandId && x.phGroup === c.phGroup); const fresh = !m; if (!m) { m = { brandId: c.brandId, phGroup: c.phGroup, litersRemaining: 0 } as ChemicalStock; s.chemicals.push(m); }
    m.litersRemaining = r2(m.litersRemaining + c.litersRemaining); b.chem[ck(c.brandId, c.phGroup)] = { obj: c.litersRemaining, merged: m.litersRemaining, fresh }; }
  if (Object.keys(o.gear).length) { const g = gearOf(s); if (!s.gear) s.gear = g; for (const [k, n] of Object.entries(o.gear)) { s.gear.stock[k] = (s.gear.stock[k] ?? 0) + n; b.gear[k] = { obj: n, merged: s.gear.stock[k] }; } }
  return b;
}
/** Verbrauch zuerst vom Objektlager abziehen, Rest bleibt im Hauptlager. */
export function objSettle(s: GameData, b: Borrowed | null): void {
  if (!b) return; const o = s.objectStock?.[b.id]; if (!o) return;
  for (const [k, v] of Object.entries(b.chem)) { const [brandId, ph] = k.split('|'); const m = s.chemicals.find((x) => x.brandId === brandId && x.phGroup === ph); const after = m?.litersRemaining ?? 0;
    const used = Math.max(0, v.merged - after); const objNew = r2(Math.max(0, v.obj - used)); const t = o.chem.find((x) => x.brandId === brandId && x.phGroup === ph); if (t) t.litersRemaining = objNew;
    if (m) { m.litersRemaining = r2(Math.max(0, after - objNew)); if (v.fresh && m.litersRemaining <= 0) s.chemicals = s.chemicals.filter((x) => x !== m); } }
  for (const [k, v] of Object.entries(b.gear)) { const after = s.gear?.stock[k] ?? 0; const used = Math.max(0, v.merged - after); const objNew = Math.max(0, v.obj - used); o.gear[k] = objNew; if (s.gear) { const main = Math.max(0, after - objNew); if (main > 0) s.gear.stock[k] = main; else delete s.gear.stock[k]; } }
  tidy(s, b.id);
}
/** Gesamtsumme je Chemie/Inventar (Haupt- + Objektlager) – Erhaltungsprüfung. */
export function stockTotals(s: GameData): { chem: Record<string, number>; gear: Record<string, number>; machines: number } {
  const chem: Record<string, number> = {}; const gear: Record<string, number> = {}; let machines = 0;
  const addC = (c: ChemicalStock) => { chem[ck(c.brandId, c.phGroup)] = r2((chem[ck(c.brandId, c.phGroup)] ?? 0) + c.litersRemaining); };
  s.chemicals.forEach(addC); for (const [k, n] of Object.entries(s.gear?.stock ?? {})) gear[k] = (gear[k] ?? 0) + n;
  for (const o of Object.values(s.objectStock ?? {})) { o.chem.forEach(addC); for (const [k, n] of Object.entries(o.gear)) gear[k] = (gear[k] ?? 0) + n; machines += o.machines.length; }
  void machines; return { chem, gear, machines: s.machines.length };
}
export const gearLabel = (s: Pick<GameData, 'gear'>, key: string): string => { const [id, color] = key.split('|'); const p = productOf(s, id); return p ? `${p.name}${color ? ` (${color})` : ''}` : key; };
