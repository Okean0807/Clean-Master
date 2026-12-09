/**
 * v1.21 Inventar je Fahrzeug/Crew: Mopps, Eimer, Besen, Abzieher, Wagen, Mikrofasertücher (4 Farben) und PSA werden einem
 * Fahrzeug fest zugeordnet (die Crew fährt es). Die Zuordnung ist eine **Reservierung** aus dem Lager (Bestand wird nicht
 * abgebucht, damit `gearProfile` und der Verschleiß wie bisher laufen). Kits belegen Laderaum-Slots (Slots/kg des Fahrzeugs).
 * Ohne Zuordnung gilt unverändert das alte Verhalten (virtuelles Auto-Packen).
 */
import type { ClothColor } from '../types/game';
import type { GameData } from '../types/state';
import { GEAR_LOAD, kgOf, slotsOf, vehicleCap, type LoadItem, type Loadout } from './loadout';
import { GEAR_CATS, gearOf, stockKey, type GearCat } from './gear';
import { kitsOf, vehicleKits } from './kits';

export type VehKind = 'GEAR' | 'CLOTH' | 'PSA';
export interface VehGearItem { kind: VehKind; ref: string; qty: number }
export const VEH_CLOTH_COLORS: ClothColor[] = ['ROT', 'GELB', 'BLAU', 'GRUEN'];
export const VEH_GEAR_REFS = ['MOP', 'BUCKET', 'BROOM', 'SQUEEGEE', 'LADDER', 'CART'] as const;
export const MAX_PER_ITEM = 12;

export const vehGearOf = (s: Pick<GameData, 'vehGear'>, vehicleId: string): VehGearItem[] => s.vehGear?.[vehicleId] ?? [];
export const hasVehGear = (s: Pick<GameData, 'vehGear'>, vehicleId: string | undefined | null): boolean => !!vehicleId && vehGearOf(s, vehicleId).length > 0;

export const itemLabel = (it: Pick<VehGearItem, 'kind' | 'ref'>): { label: string; icon: string } => {
  if (it.kind === 'GEAR') return { label: GEAR_LOAD[it.ref]?.label ?? it.ref, icon: GEAR_LOAD[it.ref]?.icon ?? '🧹' };
  if (it.kind === 'CLOTH') return { label: `Tücher ${it.ref}`, icon: { ROT: '🟥', GELB: '🟨', BLAU: '🟦', GRUEN: '🟩' }[it.ref] ?? '🧽' };
  return { label: 'PSA-Set', icon: '🦺' };
};
/** Slots/kg eines Zuordnungseintrags (Wagen zählen als Laderaum-Teil). */
export function itemUse(it: VehGearItem): { slots: number; kg: number } {
  if (it.kind === 'GEAR') { const g = GEAR_LOAD[it.ref]; return { slots: (g?.slots ?? 1) * it.qty, kg: (g?.kg ?? 1) * it.qty }; }
  if (it.kind === 'CLOTH') return { slots: Math.ceil(it.qty / 8), kg: it.qty * 0.15 };
  return { slots: it.qty, kg: 1.2 * it.qty };
}
const catOf = (it: Pick<VehGearItem, 'kind' | 'ref'>): GearCat => (it.kind === 'CLOTH' ? 'CLOTH' : it.kind === 'PSA' ? 'PSA' : (it.ref as GearCat));
/** Bestand im Lager (alle nicht gesperrten Produkte der Kategorie; Tücher je Farbe). */
export function stockOf(s: Pick<GameData, 'gear'>, it: Pick<VehGearItem, 'kind' | 'ref'>): number {
  const g = gearOf(s); const cat = catOf(it); let n = 0;
  for (const p of g.products) if (p.cat === cat && !g.banned?.[p.id]) n += g.stock[stockKey(p.id, cat === 'CLOTH' ? (it.ref as ClothColor) : undefined)] ?? 0;
  return n;
}
/** Insgesamt reservierte Menge (alle Fahrzeuge, optional ohne ein Fahrzeug). */
export function reserved(s: Pick<GameData, 'vehGear'>, it: Pick<VehGearItem, 'kind' | 'ref'>, exceptVeh?: string): number {
  let n = 0; for (const [vid, list] of Object.entries(s.vehGear ?? {})) { if (vid === exceptVeh) continue; for (const x of list) if (x.kind === it.kind && x.ref === it.ref) n += x.qty; } return n;
}
/** Belegung des Laderaums: Inventar + Kits. */
export interface VehLoadInfo { slots: number; kg: number; capSlots: number; capKg: number; gearSlots: number; kitSlots: number; freeSlots: number; freeKg: number }
export function kitUse(s: GameData, kitId: string): { slots: number; kg: number } {
  const k = kitsOf(s).find((x) => x.id === kitId); if (!k) return { slots: 0, kg: 0 };
  return k.machineIds.reduce((a, id) => ({ slots: a.slots + slotsOf({ kind: 'MACHINE', ref: id, qty: 1 }, s.machines), kg: a.kg + kgOf({ kind: 'MACHINE', ref: id, qty: 1 }, s.machines) }), { slots: 0, kg: 0 });
}
export function vehLoadInfo(s: GameData, vehicleId: string): VehLoadInfo | null {
  const v = s.fleet.find((x) => x.id === vehicleId); if (!v) return null; const cap = vehicleCap(v);
  const g = vehGearOf(s, vehicleId).reduce((a, it) => { const u = itemUse(it); return { slots: a.slots + u.slots, kg: a.kg + u.kg }; }, { slots: 0, kg: 0 });
  const k = vehicleKits(s, vehicleId).reduce((a, x) => { const u = kitUse(s, x.id); return { slots: a.slots + u.slots, kg: a.kg + u.kg }; }, { slots: 0, kg: 0 });
  const slots = g.slots + k.slots; const kg = g.kg + k.kg;
  return { slots, kg: Math.round(kg * 10) / 10, capSlots: cap.slots, capKg: cap.kg, gearSlots: g.slots, kitSlots: k.slots, freeSlots: cap.slots - slots, freeKg: Math.round((cap.kg - kg) * 10) / 10 };
}
export interface VehCheck { ok: boolean; reason?: string }
/** Prüft „Menge `qty` von `item` auf Fahrzeug setzen“ (rein). qty 0 = entfernen (immer ok). */
export function canSetVehGear(s: GameData, vehicleId: string, kind: VehKind, ref: string, qty: number): VehCheck {
  const v = s.fleet.find((x) => x.id === vehicleId); if (!v) return { ok: false, reason: 'Fahrzeug nicht gefunden.' };
  if (!Number.isFinite(qty) || qty < 0 || qty > MAX_PER_ITEM) return { ok: false, reason: `Menge 0–${MAX_PER_ITEM}.` };
  if (qty === 0) return { ok: true };
  if (kind === 'GEAR' && !VEH_GEAR_REFS.includes(ref as typeof VEH_GEAR_REFS[number])) return { ok: false, reason: 'Unbekanntes Inventar.' };
  if (kind === 'CLOTH' && !VEH_CLOTH_COLORS.includes(ref as ClothColor)) return { ok: false, reason: 'Unbekannte Tuchfarbe.' };
  if (kind === 'GEAR' && ref === 'CART' && v.vehicleClass === 'KOMBI') return { ok: false, reason: `Reinigungswagen brauchen einen Kastenwagen oder Transporter – ${v.modelName} ist zu klein.` };
  const item = { kind, ref } as VehGearItem; const have = stockOf(s, item); const other = reserved(s, item, vehicleId);
  if (qty + other > have) return { ok: false, reason: `Lager: nur ${Math.max(0, have - other)} ${itemLabel(item).label} verfügbar (${other} auf anderen Fahrzeugen reserviert).` };
  const cur = vehGearOf(s, vehicleId).filter((x) => !(x.kind === kind && x.ref === ref)); const info = vehLoadInfo({ ...s, vehGear: { ...(s.vehGear ?? {}), [vehicleId]: cur } } as GameData, vehicleId)!;
  const u = itemUse({ kind, ref, qty });
  if (u.slots > info.freeSlots + 1e-9) return { ok: false, reason: `Laderaum voll: ${u.slots} Slots nötig, ${Math.max(0, info.freeSlots)} frei (Kits belegen ${info.kitSlots}).` };
  if (u.kg > info.freeKg + 1e-9) return { ok: false, reason: `Nutzlast überschritten (${Math.round(u.kg)} kg nötig, ${Math.max(0, info.freeKg)} kg frei).` };
  return { ok: true };
}
export function setVehGear(s: GameData, vehicleId: string, kind: VehKind, ref: string, qty: number): { ok: boolean; message: string } {
  const c = canSetVehGear(s, vehicleId, kind, ref, qty); if (!c.ok) return { ok: false, message: c.reason ?? 'Nicht möglich.' };
  const vg = (s.vehGear ??= {}); const list = (vg[vehicleId] ?? []).filter((x) => !(x.kind === kind && x.ref === ref));
  if (qty > 0) list.push({ kind, ref, qty: Math.floor(qty) }); if (list.length) vg[vehicleId] = list; else delete vg[vehicleId]; // leeres Objekt bleibt (Store-Merge)
  const v = s.fleet.find((x) => x.id === vehicleId)!; const l = itemLabel({ kind, ref });
  return { ok: true, message: qty > 0 ? `${l.icon} ${Math.floor(qty)}× ${l.label} → ${v.modelName}.` : `${l.label} von ${v.modelName} abgeladen.` };
}
/** Empfohlener Grundsatz je Fahrzeug (nur was im Lager ist und passt): 1× Mopp/Eimer/Besen/Abzieher, Wagen (falls möglich), 2 Tücher je Farbe, PSA. */
export function recommendedSet(s: GameData, vehicleId: string): VehGearItem[] {
  const out: VehGearItem[] = []; const v = s.fleet.find((x) => x.id === vehicleId); if (!v) return out;
  const want: VehGearItem[] = [...VEH_GEAR_REFS.map((r) => ({ kind: 'GEAR' as const, ref: r, qty: 1 })), ...VEH_CLOTH_COLORS.map((c) => ({ kind: 'CLOTH' as const, ref: c, qty: 2 })), { kind: 'PSA', ref: 'set', qty: 1 }];
  const tmp = { ...s, vehGear: { ...(s.vehGear ?? {}), [vehicleId]: [] as VehGearItem[] } } as GameData;
  for (const w of want) { const r = canSetVehGear(tmp, vehicleId, w.kind, w.ref, w.qty); if (r.ok) { tmp.vehGear![vehicleId].push(w); out.push(w); } }
  return out;
}
export function fillVehGear(s: GameData, vehicleId: string): { ok: boolean; message: string; added: number } {
  const v = s.fleet.find((x) => x.id === vehicleId); if (!v) return { ok: false, message: 'Fahrzeug nicht gefunden.', added: 0 };
  s.vehGear ??= {}; s.vehGear[vehicleId] = []; const rec = recommendedSet(s, vehicleId);
  if (rec.length) s.vehGear[vehicleId] = rec; else delete s.vehGear[vehicleId];
  return rec.length ? { ok: true, message: `${v.modelName}: ${rec.length} Inventar-Positionen aus dem Lager zugeordnet.`, added: rec.length } : { ok: false, message: 'Im Lager ist nichts, was sich zuordnen lässt (Inventar-Markt besuchen).', added: 0 };
}
/** Zuordnung zu einem Fahrzeug, das es nicht mehr gibt, oder mehr als der Bestand hergibt: bereinigen (Verkauf/Migration). */
export function pruneVehGear(s: GameData): void {
  if (!s.vehGear) return; const ids = new Set(s.fleet.map((v) => v.id));
  for (const vid of Object.keys(s.vehGear)) if (!ids.has(vid) || !Array.isArray(s.vehGear[vid]) || !s.vehGear[vid].length) delete s.vehGear[vid];
}
/** Zuordnungs-Status je Position: reicht der Bestand (Reservierung aus dem Lager)? */
export interface VehStatus { item: VehGearItem; stock: number; ok: boolean; short: number }
export function vehStatus(s: GameData, vehicleId: string): VehStatus[] {
  return vehGearOf(s, vehicleId).map((item) => { const total = stockOf(s, item); const other = reserved(s, item, vehicleId); const avail = Math.max(0, total - other); const short = Math.max(0, item.qty - avail); return { item, stock: avail, ok: short === 0, short }; });
}
/** Fertiges Fahrzeug-Beladungsprofil für `autoPack` (baseCar): nur was der Bestand hergibt; Kits mit ihren Geräten. */
export function vehBaseCar(s: GameData, vehicleId: string | null | undefined): Loadout {
  if (!vehicleId) return []; const out: Loadout = [];
  for (const st of vehStatus(s, vehicleId)) { const q = Math.min(st.item.qty, st.item.qty - st.short); if (q <= 0) continue; out.push({ kind: st.item.kind === 'GEAR' ? 'GEAR' : st.item.kind, ref: st.item.ref, qty: q } as LoadItem); }
  for (const k of vehicleKits(s, vehicleId)) for (const id of k.machineIds) if (s.machines.some((m) => m.id === id && !m.brokenDown) && !out.some((x) => x.kind === 'MACHINE' && x.ref === id)) out.push({ kind: 'MACHINE', ref: id, qty: 1 });
  return out;
}
export const catLabel = (cat: GearCat) => GEAR_CATS[cat]?.label ?? cat;
