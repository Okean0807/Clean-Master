import type { GameData } from '../types/state';

/** Tiefe Kopie nur der Spieldaten – ignoriert Funktionen (z. B. Store-Aktionen), die structuredClone sprengen würden. */
export function cloneData(d: GameData): GameData {
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) if (typeof v !== 'function') plain[k] = v;
  return structuredClone(plain) as unknown as GameData;
}
