import { useEffect, useState } from 'react';
import type { RealMap } from '../types/realMap';

/** v1.70.0: lädt `public/maps/<id>.json` genau einmal (lazy, same-origin, 0 externe Anfragen) und hält es im Modul-Cache. */
const cache = new Map<string, RealMap>(); const pending = new Map<string, Promise<RealMap | null>>();
export const cachedMap = (id: string | undefined): RealMap | null => (id ? cache.get(id) ?? null : null);
export function loadRealMap(id: string): Promise<RealMap | null> {
  const hit = cache.get(id); if (hit) return Promise.resolve(hit);
  let p = pending.get(id);
  if (!p) { p = fetch(`/maps/${id}.json`).then((r) => (r.ok ? (r.json() as Promise<RealMap>) : null)).then((m) => { if (m && m.v === 1) { cache.set(id, m); return m; } return null; }).catch(() => null).finally(() => pending.delete(id)); pending.set(id, p); }
  return p;
}
export function registerRealMap(m: RealMap): void { cache.set(m.id, m); }
/** Hook: `{ map, loading, failed }`; ohne `id` (fiktive Stadt) → nichts. */
export function useRealMap(id: string | undefined): { map: RealMap | null; loading: boolean; failed: boolean } {
  const [, force] = useState(0); const [failed, setFailed] = useState(false);
  useEffect(() => { if (!id || cache.has(id)) return; let live = true; setFailed(false); void loadRealMap(id).then((m) => { if (!live) return; if (!m) setFailed(true); force((x) => x + 1); }); return () => { live = false; }; }, [id]);
  const map = cachedMap(id); return { map, loading: !!id && !map && !failed, failed };
}
