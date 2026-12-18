import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** v1.61.1: Kern-Module (engine/data/store) werden in topologischer Reihenfolge ihrer Abhängigkeiten zu Chunks gepackt.
 *  Importe laufen so immer nur von späteren zu früheren Chunks → keine zyklischen Chunk-Abhängigkeiten
 *  (Ursache des Weißbildschirms „Cannot access … before initialization“ in v1.61.0). Zyklen zwischen Modulen bleiben in einem Chunk (SCC). */
const CORE = /[\\/]src[\\/](engine|data|store)[\\/]/;
const CHUNK_BUDGET = 330_000; // Zeichen transformierten Codes je Chunk (≈ 330–400 KB minifiziert)
let coreMap: Map<string, string> | null = null;
type GetIds = () => IterableIterator<string>; type GetInfo = (id: string) => { importedIds: readonly string[]; code: string | null; isEntry?: boolean } | null;
function buildCoreMap(getIds: GetIds, getInfo: GetInfo): Map<string, string> {
  const nodes = [...getIds()].filter((i) => CORE.test(i) && !/(botTest|fuzzTest|economyBot)/.test(i)).sort();
  const set = new Set(nodes); const edges = new Map<string, string[]>();
  for (const n of nodes) edges.set(n, (getInfo(n)?.importedIds ?? []).filter((d) => set.has(d)));
  // Tarjan (iterativ)
  const idx = new Map<string, number>(), low = new Map<string, number>(), on = new Set<string>(), stack: string[] = [], sccs: string[][] = []; let counter = 0;
  for (const root of nodes) {
    if (idx.has(root)) continue;
    const work: [string, number][] = [[root, 0]];
    while (work.length) {
      const [v, i] = work[work.length - 1];
      if (i === 0) { idx.set(v, counter); low.set(v, counter); counter++; stack.push(v); on.add(v); }
      const es = edges.get(v)!;
      if (i < es.length) { work[work.length - 1][1]++; const w = es[i]; if (!idx.has(w)) work.push([w, 0]); else if (on.has(w)) low.set(v, Math.min(low.get(v)!, idx.get(w)!)); }
      else { work.pop(); if (work.length) { const u = work[work.length - 1][0]; low.set(u, Math.min(low.get(u)!, low.get(v)!)); } if (low.get(v) === idx.get(v)) { const c: string[] = []; let w: string; do { w = stack.pop()!; on.delete(w); c.push(w); } while (w !== v); sccs.push(c); } }
    }
  }
  // Tarjan liefert SCCs bereits mit Abhängigkeiten zuerst (umgekehrt topologisch zur Importrichtung)
  const map = new Map<string, string>(); let n = 1, size = 0;
  for (const c of sccs) {
    const sz = c.reduce((a, m) => a + (getInfo(m)?.code?.length ?? 0), 0);
    if (size > 0 && size + sz > CHUNK_BUDGET) { n++; size = 0; }
    size += sz; for (const m of c) map.set(m, `core-${n}`);
  }
  return map;
}
function coreChunkOf(id: string, getIds: GetIds, getInfo: GetInfo): string | undefined {
  if (!CORE.test(id)) return undefined;
  coreMap ??= buildCoreMap(getIds, getInfo);
  return coreMap.get(id);
}

export default defineConfig({
  plugins: [react()],
  build: {
    // Der Kern (74 Module in einem Import-Zyklus, siehe coreChunkOf) lässt sich nicht ohne Chunk-Zyklus teilen → ein Chunk ≈ 565 KB.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // v1.58.2: Vendor + große Datenkataloge getrennt cachebar (Sprachwörterbücher und Ansichten sind dynamische Importe)
        manualChunks(id, { getModuleIds, getModuleInfo }) {
          if (id.includes('node_modules')) return /react|scheduler/.test(id) ? 'vendor-react' : 'vendor';
          return coreChunkOf(id, getModuleIds, getModuleInfo);
        },
      },
    },
  },
});
