export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: Rng, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
export const randInt = (r: Rng, min: number, max: number): number => min + Math.floor(r() * (max - min + 1));
export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
export const chance = (r: Rng, p: number): boolean => r() < p;
/** v1.30: ID aus dem Zufallsstrom `r` – kein Zeitstempel mehr (gleicher Stand + gleiche Aktionen ⇒ gleiche IDs). */
export const uid = (prefix: string, r: Rng): string => `${prefix}_${Math.floor(r() * 1e9).toString(36)}`;
/** Stabiler 32-Bit-Hash (FNV-1a) eines Textes. */
export function hashStr(text: string): number { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
/**
 * v1.30: Deterministische ID ohne Zufall und ohne Zustandsänderung: Hash aus `key` (z. B. Tag + Bezug), bei Kollision
 * mit `taken` wird hochgezählt. Für Aktionen ohne eigenen Zufallsstrom (Store, Verträge, Rechnungen).
 */
export function pureId(prefix: string, key: string, taken: Iterable<string> = []): string {
  const set = taken instanceof Set ? (taken as Set<string>) : new Set(taken);
  let n = 0; let id = `${prefix}_${hashStr(key).toString(36)}`;
  while (set.has(id)) { n++; id = `${prefix}_${hashStr(`${key}#${n}`).toString(36)}`; }
  return id;
}
export function shuffle<T>(r: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
