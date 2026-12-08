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
export const uid = (prefix: string, r: Rng = Math.random): string =>
  `${prefix}_${Math.floor(r() * 1e9).toString(36)}${Date.now().toString(36).slice(-3)}`;
export function shuffle<T>(r: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
