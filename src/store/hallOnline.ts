/**
 * v1.21 Online-Hall-of-Fame: schlanker, optionaler Anbieter (HTTPS-Endpunkt) mit hartem Timeout, Prüfsumme/Signatur
 * (HMAC-SHA-256 mit gemeinsamem Schlüssel), strenger Validierung und sofortigem Fallback auf den lokalen Cache.
 * - Ohne konfigurierten Endpunkt gibt es **keinen** Netzwerkzugriff (verify/Offline-Modus deterministisch).
 * - Netz ist injizierbar (`fetchImpl`), damit Tests ohne Netz laufen.
 * Protokoll: GET  {endpoint}?kind=FREI|HARDCORE|KARRIERE → { v:1, kind, entries:[[company,grade,score,day,choice,kind]…], sig }
 *            POST {endpoint}   { v:1, entry:[…], sig }                       sig = HMAC(key, JSON.stringify([v, kind|entry]))
 */
import { HALL_KINDS, cleanHall, filterHall, trimHall, type HallEntry, type HallKind } from './hall';

const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export const ONLINE_KEY = 'clean-master-hall-online-v1'; // { endpoint, secret }
export const CACHE_KEY = 'clean-master-hall-cache-v1'; // { [kind]: { at, entries } }
export const ONLINE = { timeoutMs: 4000, maxBytes: 64 * 1024, maxEntries: 50, cacheMaxAgeMs: 7 * 24 * 3600 * 1000 };
export interface OnlineConfig { endpoint: string; secret: string }
export type OnlineStatus = 'OFFLINE' | 'ONLINE' | 'CACHE' | 'ERROR';
export interface OnlineResult { status: OnlineStatus; entries: HallEntry[]; message: string; fromCache: boolean; at?: number }
export interface OnlineOpts { fetchImpl?: typeof fetch; timeoutMs?: number; now?: () => number }

/** Nur HTTPS (oder http://localhost für Entwicklung), keine Zugangsdaten in der URL. */
export function validEndpoint(u: string): boolean {
  try { const x = new URL(u); if (x.username || x.password) return false; return x.protocol === 'https:' || (x.protocol === 'http:' && (x.hostname === 'localhost' || x.hostname === '127.0.0.1')); } catch { return false; }
}
export function readConfig(): OnlineConfig {
  try { const raw = storage()?.getItem(ONLINE_KEY); const o = raw ? JSON.parse(raw) : {}; return { endpoint: typeof o.endpoint === 'string' && validEndpoint(o.endpoint) ? o.endpoint : '', secret: typeof o.secret === 'string' ? o.secret.slice(0, 200) : '' }; } catch { return { endpoint: '', secret: '' }; }
}
export function saveConfig(c: Partial<OnlineConfig>): { ok: boolean; message: string } {
  const cur = readConfig(); const endpoint = (c.endpoint ?? cur.endpoint).trim(); const secret = (c.secret ?? cur.secret).slice(0, 200);
  if (endpoint && !validEndpoint(endpoint)) return { ok: false, message: 'Endpunkt muss mit https:// beginnen (ohne Zugangsdaten).' };
  try { storage()?.setItem(ONLINE_KEY, JSON.stringify({ endpoint, secret })); } catch { /* ignorieren */ }
  return { ok: true, message: endpoint ? 'Online-Anbieter gespeichert.' : 'Online-Anbieter entfernt – nur lokal.' };
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** HMAC-SHA-256 (hex) über den kanonischen Text; ohne Web-Crypto → leer (Verifikation schlägt dann fehl, nichts wird übernommen). */
export async function signText(text: string, secret: string): Promise<string> {
  const c = (globalThis as { crypto?: Crypto }).crypto; if (!c?.subtle) return '';
  const key = await c.subtle.importKey('raw', new TextEncoder().encode(secret || 'clean-master'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await c.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}
const slim = (h: HallEntry) => [h.company, h.grade, h.score, h.day, h.choice, h.kind];
export const canonical = (kind: string, entries: unknown[]) => JSON.stringify([1, kind, entries]);
export async function signEntries(kind: HallKind, list: HallEntry[], secret: string): Promise<string> { return signText(canonical(kind, list.map(slim)), secret); }
/** Konstantzeit-Vergleich der Signaturen. */
const same = (a: string, b: string) => { if (a.length !== b.length || !a.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/** Antwort prüfen: Größe, Struktur, Signatur, Bereinigung. Wirft nie. */
export async function parseOnline(body: string, kind: HallKind, secret: string): Promise<{ ok: boolean; entries: HallEntry[]; message: string }> {
  if (body.length > ONLINE.maxBytes) return { ok: false, entries: [], message: 'Antwort zu groß.' };
  let o: { v?: number; kind?: string; entries?: unknown; sig?: unknown };
  try { o = JSON.parse(body); } catch { return { ok: false, entries: [], message: 'Antwort ist kein gültiges JSON.' }; }
  if (!o || o.v !== 1 || o.kind !== kind || !Array.isArray(o.entries) || o.entries.length > ONLINE.maxEntries || typeof o.sig !== 'string') return { ok: false, entries: [], message: 'Antwort hat falsches Format.' };
  const expect = await signText(canonical(kind, o.entries), secret);
  if (!same(expect, o.sig)) return { ok: false, entries: [], message: 'Signatur/Prüfsumme stimmt nicht – Antwort verworfen.' };
  const entries = o.entries.map((r) => (Array.isArray(r) ? cleanHall({ company: r[0], grade: r[1], score: r[2], day: r[3], choice: r[4], kind: r[5] ?? kind, at: 0 }) : null)).filter((x): x is HallEntry => !!x && x.kind === kind);
  return { ok: true, entries: trimHall(entries), message: `${entries.length} Einträge geprüft.` };
}

type Cache = Partial<Record<HallKind, { at: number; entries: HallEntry[] }>>;
export function readCache(): Cache {
  try { const raw = storage()?.getItem(CACHE_KEY); const o = raw ? JSON.parse(raw) : {}; const out: Cache = {}; for (const k of HALL_KINDS) { const c = o?.[k]; if (c && Array.isArray(c.entries)) out[k] = { at: Number(c.at) || 0, entries: c.entries.map(cleanHall).filter((x: HallEntry | null): x is HallEntry => !!x && x.kind === k).slice(0, ONLINE.maxEntries) }; } return out; } catch { return {}; }
}
function writeCache(kind: HallKind, entries: HallEntry[], at: number) { try { const c = readCache(); c[kind] = { at, entries }; storage()?.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* ignorieren */ } }
export const cachedFor = (kind: HallKind | 'ALL'): HallEntry[] => { const c = readCache(); return trimHall(HALL_KINDS.flatMap((k) => (kind === 'ALL' || kind === k ? c[k]?.entries ?? [] : []))); };

async function withTimeout(f: typeof fetch, url: string, init: RequestInit, ms: number): Promise<Response> {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null; let timer: ReturnType<typeof setTimeout> | undefined;
  const t = new Promise<never>((_, rej) => { timer = setTimeout(() => { ac?.abort(); rej(new Error('Zeitüberschreitung')); }, ms); });
  try { return await Promise.race([f(url, { ...init, signal: ac?.signal, credentials: 'omit', cache: 'no-store', redirect: 'error' }), t]); } finally { if (timer) clearTimeout(timer); }
}

/** Online-Liste einer Kategorie laden; bei jedem Problem sofort lokaler Cache. Wirft nie. */
export async function fetchOnline(kind: HallKind, opts: OnlineOpts = {}): Promise<OnlineResult> {
  const cfg = readConfig(); const now = (opts.now ?? Date.now)(); const cache = readCache()[kind];
  const fallback = (status: OnlineStatus, message: string): OnlineResult => ({ status: cache?.entries.length ? 'CACHE' : status, entries: cache?.entries ?? [], message: cache?.entries.length ? `${message} – zeige Cache (${new Date(cache.at).toLocaleDateString('de-DE')}).` : message, fromCache: true, at: cache?.at });
  if (!cfg.endpoint) return { status: 'OFFLINE', entries: cache?.entries ?? [], message: 'Kein Online-Anbieter eingestellt – lokale Liste.', fromCache: true, at: cache?.at };
  const f = opts.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined); if (!f) return fallback('OFFLINE', 'Kein Netzwerk verfügbar');
  try {
    const res = await withTimeout(f, `${cfg.endpoint}${cfg.endpoint.includes('?') ? '&' : '?'}kind=${kind}`, { method: 'GET', headers: { Accept: 'application/json' } }, opts.timeoutMs ?? ONLINE.timeoutMs);
    if (!res.ok) return fallback('ERROR', `Anbieter antwortet mit ${res.status}`);
    const p = await parseOnline(await res.text(), kind, cfg.secret); if (!p.ok) return fallback('ERROR', p.message);
    writeCache(kind, p.entries, now); return { status: 'ONLINE', entries: p.entries, message: p.message, fromCache: false, at: now };
  } catch (e) { return fallback('OFFLINE', (e as Error)?.message === 'Zeitüberschreitung' ? 'Zeitüberschreitung (4 s)' : 'Anbieter nicht erreichbar'); }
}
/** Eigenen Eintrag melden (best effort). Der lokale Eintrag existiert unabhängig davon. */
export async function publishOnline(entry: HallEntry, opts: OnlineOpts = {}): Promise<{ ok: boolean; message: string }> {
  const cfg = readConfig(); if (!cfg.endpoint) return { ok: false, message: 'Kein Online-Anbieter eingestellt – Eintrag bleibt lokal.' };
  const f = opts.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined); if (!f) return { ok: false, message: 'Kein Netzwerk – Eintrag bleibt lokal.' };
  try {
    const body = JSON.stringify({ v: 1, entry: slim(entry), sig: await signEntries(entry.kind, [entry], cfg.secret) });
    const res = await withTimeout(f, cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }, opts.timeoutMs ?? ONLINE.timeoutMs);
    return res.ok ? { ok: true, message: 'Eintrag online gemeldet.' } : { ok: false, message: `Anbieter lehnt ab (${res.status}) – Eintrag bleibt lokal.` };
  } catch { return { ok: false, message: 'Anbieter nicht erreichbar – Eintrag bleibt lokal.' }; }
}
export { filterHall };
