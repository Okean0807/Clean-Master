/**
 * Spielstände (v1.5): Autosave + 4 manuelle Slots in localStorage (`clean-master-slots-v1`), Export/Import als JSON-Datei.
 * Alte Spielstände werden beim Laden mit Standardwerten für neue Felder ergänzt (`migrateData`).
 */
import { APP_VERSION } from '../data/appVersion';
import { VEH_CLOTH_COLORS, VEH_GEAR_REFS, type VehGearItem } from '../engine/vehGear';
import { SKILLS, skillsForEmployee, ceilXp, skillPremium } from '../engine/skills';
import { ROLE_LIST } from '../engine/career';
import type { Employee, SkillState } from '../types/game';
import { legacyGoals } from '../engine/goals';
import { initialTax, legacyTax } from '../engine/tax';
import { initialGear, ensureLadders } from '../engine/gear';
import { initialSuppliers } from '../engine/suppliers';
import { initialWorks } from '../engine/betriebsrat';
import { plateOf } from '../engine/fleetOps';
import type { GameData } from '../types/state';
import { initialData, useGameStore } from './useGameStore';
import { useUiStore } from './useUiStore';
import { initialWorld } from '../engine/worldTypes';
import { initialComms } from '../engine/commsCore';
import { initialUnion } from '../engine/union';
import { initialCrew } from '../engine/crew';

export const SLOTS_KEY = 'clean-master-slots-v1';
export const SLOT_COUNT = 4;
export const SAVE_FORMAT = 'clean-master-save';
export const SAVE_VERSION = '1.37';

export interface SaveMeta { company: string; city: string; day: number; cash: number; reputation: number; savedAt: string; version: string; appVersion?: string }
export interface SaveSlot { meta: SaveMeta; data: GameData }
export interface SlotsFile { auto: SaveSlot | null; slots: (SaveSlot | null)[] }
export type SlotId = 'auto' | 0 | 1 | 2 | 3;

export const dataOf = (state: object): GameData => {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(state)) if (typeof v !== 'function') o[k] = v;
  return o as unknown as GameData;
};
export const metaOf = (d: GameData): SaveMeta => ({ company: d.setup?.companyName ?? '–', city: d.setup?.cityName ?? '–', day: d.day + 1, cash: Math.round(d.cash), reputation: Math.round(d.reputation), savedAt: new Date().toISOString(), version: SAVE_VERSION, appVersion: APP_VERSION });

import { migrateCore } from './migrate';
export { migrateCore } from './migrate';
/** Ergänzt fehlende Felder (alte Spielstände) mit Standardwerten. */
export const migrateData = (raw: Partial<GameData>): GameData => migrateCore(raw, initialData());

const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export function readSlots(): SlotsFile {
  const empty: SlotsFile = { auto: null, slots: Array.from({ length: SLOT_COUNT }, () => null) };
  try {
    const raw = storage()?.getItem(SLOTS_KEY);
    if (!raw) return empty;
    const j = JSON.parse(raw) as Partial<SlotsFile>;
    return { auto: j.auto ?? null, slots: Array.from({ length: SLOT_COUNT }, (_, i) => j.slots?.[i] ?? null) };
  } catch { return empty; }
}
function writeFile(f: SlotsFile): { ok: boolean; error?: string } {
  try { storage()?.setItem(SLOTS_KEY, JSON.stringify(f)); return { ok: true }; } catch (e) { return { ok: false, error: `Speicher voll oder gesperrt (${(e as Error).message})` }; }
}
export function saveToSlot(id: SlotId, data: GameData): { ok: boolean; error?: string } {
  if (!data.setup) return { ok: false, error: 'Kein laufendes Spiel zum Speichern.' };
  const f = readSlots();
  const slot: SaveSlot = { meta: metaOf(data), data: JSON.parse(JSON.stringify(data)) };
  if (id === 'auto') f.auto = slot; else f.slots[id] = slot;
  return writeFile(f);
}
export function deleteSlot(id: SlotId) {
  const f = readSlots();
  if (id === 'auto') f.auto = null; else f.slots[id] = null;
  return writeFile(f);
}
export function loadSlot(id: SlotId): { ok: boolean; error?: string } {
  const f = readSlots();
  const slot = id === 'auto' ? f.auto : f.slots[id];
  if (!slot) return { ok: false, error: 'Dieser Slot ist leer.' };
  return loadData(slot.data);
}
export function loadData(raw: Partial<GameData>): { ok: boolean; error?: string } {
  if (!raw || typeof raw !== 'object' || !raw.setup) return { ok: false, error: 'Kein gültiger Spielstand (Firmen-Setup fehlt).' };
  let data: GameData; try { data = migrateData(raw); } catch (e) { return { ok: false, error: `Spielstand beschädigt (${(e as Error).message})` }; }
  useGameStore.setState(data);
  useUiStore.getState().setScreen('game');
  return { ok: true };
}

export function exportJson(data: GameData): string {
  return JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, meta: metaOf(data), data }, null, 1);
}
export function parseImport(text: string): { ok: true; slot: SaveSlot } | { ok: false; error: string } {
  let j: { format?: string; meta?: SaveMeta; data?: GameData };
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'Datei ist kein gültiges JSON.' }; }
  if (j.format !== SAVE_FORMAT || !j.data) return { ok: false, error: 'Unbekanntes Dateiformat (erwartet: Clean-Master-Spielstand).' };
  if (!j.data.setup) return { ok: false, error: 'Der Spielstand enthält kein Firmen-Setup.' };
  const data = migrateData(j.data);
  return { ok: true, slot: { meta: { ...metaOf(data), ...(j.meta ?? {}) }, data } };
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Autosave: schreibt nach jeder Schicht (entprellt) in den Autosave-Slot. Gibt die Abmelde-Funktion zurück. */
export function startAutosave(): () => void {
  let last = '';
  return useGameStore.subscribe((s) => {
    if (!s.setup) return;
    const key = `${s.day}-${s.shift}`;
    if (key === last) return;
    last = key;
    clearTimeout(timer);
    timer = setTimeout(() => saveToSlot('auto', dataOf(useGameStore.getState())), 600);
  });
}
