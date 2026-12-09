/**
 * v1.15 Geräte-Pakete (Kits) im Fuhrpark: gekaufte Pakete werden einem Fahrzeug und optional einer Crew zugeordnet.
 * - Schwere Geräte (Transporter-Pflicht) nur auf Fahrzeugen mit `canCarryHeavyMachines`.
 * - Ein Fahrzeug trägt höchstens 2 Kits (Laderaum); ein Kit gehört zu genau einem Fahrzeug.
 * - Wirkung: Ist das Einsatzgerät Teil eines Kits auf dem Fahrzeug der Tour, ist die Crew eingespielt (weniger Ermüdung `KIT.fatigue`).
 */
import type { GameData } from '../types/state';
import { BUNDLES } from './bundles';
import { vehLoadInfo, kitUse } from './vehGear';

export interface OwnedKit { id: string; bundleId: string; label: string; icon: string; day: number; machineIds: string[]; vehicleId: string | null; crewId: string | null }
export const KIT = { perVehicle: 2, fatigue: 0.95, wear: 0.9 };
/** v1.21: Bonus-Beschreibung eines Kits auf dem Tourfahrzeug (Ermüdung −5 %, Geräteverschleiß −10 %). */
export const KIT_BONUS_TEXT = 'Ermüdung −5 % · Geräteverschleiß −10 % (nur wenn das Kit auf dem Tourfahrzeug liegt)';

export const kitsOf = (s: Pick<GameData, 'kits'>): OwnedKit[] => s.kits ?? [];
export const kitOfMachine = (s: Pick<GameData, 'kits'>, machineId: string): OwnedKit | undefined => kitsOf(s).find((k) => k.machineIds.includes(machineId));
export const vehicleKits = (s: Pick<GameData, 'kits'>, vehicleId: string) => kitsOf(s).filter((k) => k.vehicleId === vehicleId);

export function newKit(id: string, bundleId: string, day: number, machineIds: string[]): OwnedKit {
  const b = BUNDLES.find((x) => x.id === bundleId);
  return { id, bundleId, label: b?.label ?? 'Paket', icon: b?.icon ?? '🎁', day, machineIds, vehicleId: null, crewId: null };
}
export interface KitCheck { ok: boolean; reason?: string; heavy: boolean }
/** Prüft die Zuordnung Kit → Fahrzeug/Crew (rein). */
export function canAssignKit(s: GameData, kitId: string, vehicleId: string | null, crewId: string | null): KitCheck {
  const k = kitsOf(s).find((x) => x.id === kitId); if (!k) return { ok: false, reason: 'Paket nicht gefunden.', heavy: false };
  const heavy = k.machineIds.some((id) => !!s.machines.find((m) => m.id === id)?.requiresTransporter);
  if (!vehicleId) return { ok: true, heavy };
  const v = s.fleet.find((x) => x.id === vehicleId); if (!v) return { ok: false, reason: 'Fahrzeug nicht gefunden.', heavy };
  if (heavy && !v.canCarryHeavyMachines) return { ok: false, reason: `${k.label} enthält schwere Geräte – ${v.modelName} kann sie nicht laden (Transporter nötig).`, heavy };
  if (vehicleKits(s, vehicleId).filter((x) => x.id !== kitId).length >= KIT.perVehicle) return { ok: false, reason: `${v.modelName} trägt schon ${KIT.perVehicle} Pakete.`, heavy };
  { const info = vehLoadInfo(s, vehicleId); const u = kitUse(s, kitId); const cur = k.vehicleId === vehicleId; // v1.21: Kit belegt Laderaum-Slots/kg
    if (info && !cur && u.slots > info.freeSlots + 1e-9) return { ok: false, reason: `Laderaum von ${v.modelName} reicht nicht: ${k.label} braucht ${u.slots} Slots, frei sind ${Math.max(0, info.freeSlots)} (Inventar/Pakete belegen ${info.slots}).`, heavy };
    if (info && !cur && u.kg > info.freeKg + 1e-9) return { ok: false, reason: `Nutzlast von ${v.modelName} überschritten (${Math.round(u.kg)} kg nötig, ${Math.max(0, info.freeKg)} kg frei).`, heavy }; }
  if (crewId) { const c = (s.crews ?? []).find((x) => x.id === crewId); if (!c) return { ok: false, reason: 'Crew nicht gefunden.', heavy }; if (c.vehicleId && c.vehicleId !== vehicleId) return { ok: false, reason: `Die Crew „${c.name}“ fährt ein anderes Fahrzeug.`, heavy }; }
  return { ok: true, heavy };
}
export function assignKit(s: GameData, kitId: string, vehicleId: string | null, crewId: string | null): { ok: boolean; message: string } {
  const chk = canAssignKit(s, kitId, vehicleId, crewId); if (!chk.ok) return { ok: false, message: chk.reason ?? 'Nicht möglich.' };
  const k = kitsOf(s).find((x) => x.id === kitId)!; k.vehicleId = vehicleId;
  k.crewId = vehicleId ? (crewId ?? (s.crews ?? []).find((c) => c.vehicleId === vehicleId)?.id ?? null) : null;
  const v = vehicleId ? s.fleet.find((x) => x.id === vehicleId) : null;
  return { ok: true, message: v ? `${k.label} → ${v.modelName}${k.crewId ? ` · Crew „${(s.crews ?? []).find((c) => c.id === k.crewId)?.name}“` : ''}.` : `${k.label} zurück im Lager.` };
}
/** Fahrzeug- oder Crew-Löschung/Verkauf: Zuordnungen lösen. */
export function releaseKitsOfVehicle(s: GameData, vehicleId: string) { for (const k of kitsOf(s)) if (k.vehicleId === vehicleId) { k.vehicleId = null; k.crewId = null; } }
/** Ermüdungsfaktor eines Einsatzes: Einsatzgerät gehört zu einem Kit auf dem Tourfahrzeug. */
export function kitFatigue(s: Pick<GameData, 'kits'>, machineId: string | undefined, vehicleId: string | undefined | null): number {
  if (!machineId || !vehicleId) return 1;
  const k = kitOfMachine(s, machineId); return k && k.vehicleId === vehicleId ? KIT.fatigue : 1;
}
/** v1.21: Verschleißfaktor des Einsatzgeräts (Kit auf dem Tourfahrzeug). */
export function kitWear(s: Pick<GameData, 'kits'>, machineId: string | undefined, vehicleId: string | undefined | null): number {
  if (!machineId || !vehicleId) return 1;
  const k = kitOfMachine(s, machineId); return k && k.vehicleId === vehicleId ? KIT.wear : 1;
}
