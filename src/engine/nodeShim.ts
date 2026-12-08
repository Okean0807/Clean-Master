/** Nur für Node-Tests: einfacher localStorage-Ersatz, damit zustand/persist ohne Browser läuft. */
const mem = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
} as Storage });
// zustand/persist greift über `window.localStorage` zu.
if (!('window' in globalThis)) Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: globalThis });
