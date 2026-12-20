/**
 * v1.66 AudioManager (rein Oberfläche, kein Spiel-Zustand): Einstellungen (`cm_audio_v1`), prozedurale Web-Audio-SFX und Musik-Player
 * mit Kreuzblende. Ohne `window`/`AudioContext` (Node: botTest/verify/fuzz) sind alle Aufrufe No-ops. Kein Spiel-RNG, keine Zeit-API der Engine.
 */
export type SfxName = 'click' | 'cash' | 'success' | 'notify' | 'warn' | 'emergency' | 'pack' | 'monthClose';
export type MusicCtx = 'menu' | 'office' | 'tension' | 'closing';
export interface AudioSettings { muted: boolean; musicVolume: number; sfxVolume: number }
export const AUDIO_KEY = 'cm_audio_v1';
export const DEFAULTS: AudioSettings = { muted: false, musicVolume: 0.35, sfxVolume: 0.65 };
export const clamp01 = (v: unknown, fb: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fb);
/** Einstellungen aus rohem JSON normalisieren (kaputte Werte → Standard, Lautstärke 0..1). */
export function parseSettings(raw: string | null | undefined): AudioSettings {
  try { const o = raw ? (JSON.parse(raw) as Partial<AudioSettings>) : {}; return { muted: typeof o.muted === 'boolean' ? o.muted : DEFAULTS.muted, musicVolume: clamp01(o.musicVolume, DEFAULTS.musicVolume), sfxVolume: clamp01(o.sfxVolume, DEFAULTS.sfxVolume) }; } catch { return { ...DEFAULTS }; }
}
/** Musik-Kontext aus dem Spielzustand: Menü/Assistent → menu; Notdienst, niedrige Kasse (< 500 €) oder Verhandlung → tension; Monatsabschluss → closing; sonst office. */
export function pickMusicContext(i: { inGame: boolean; cash?: number; urgentNotdienst?: boolean; negotiating?: boolean; closing?: boolean }): MusicCtx {
  if (!i.inGame) return 'menu'; if (i.closing) return 'closing';
  if (i.urgentNotdienst || i.negotiating || (typeof i.cash === 'number' && i.cash < 500)) return 'tension'; return 'office';
}
const hasWin = typeof window !== 'undefined' && typeof document !== 'undefined';
let override: Pick<Storage, 'getItem' | 'setItem'> | null = null;
/** Nur für Tests: Speicher austauschen. */
export const __setStorage = (st: Pick<Storage, 'getItem' | 'setItem'> | null): void => { override = st; };
const store = (): Pick<Storage, 'getItem' | 'setItem'> | null => { if (override) return override; try { return hasWin ? window.localStorage : null; } catch { return null; } };
let settings: AudioSettings = parseSettings(store()?.getItem(AUDIO_KEY));
const subs = new Set<() => void>();
export const getAudioSettings = (): AudioSettings => settings;
export const subscribeAudio = (fn: () => void): (() => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export function setAudioSettings(p: Partial<AudioSettings>): AudioSettings {
  settings = { muted: p.muted ?? settings.muted, musicVolume: clamp01(p.musicVolume ?? settings.musicVolume, settings.musicVolume), sfxVolume: clamp01(p.sfxVolume ?? settings.sfxVolume, settings.sfxVolume) };
  try { store()?.setItem(AUDIO_KEY, JSON.stringify(settings)); } catch { /* voll/gesperrt */ }
  applyMusicVolume(); if (settings.muted) pauseMusic(); else resumeMusic(); subs.forEach((f) => f()); return settings;
}
/** Nur für Tests: Zustand neu aus dem Speicher laden. */
export const reloadAudioSettings = (): AudioSettings => { settings = parseSettings(store()?.getItem(AUDIO_KEY)); return settings; };

/* ───────── Web Audio ───────── */
type ACtor = typeof AudioContext;
let ctx: AudioContext | null = null; let unlocked = false; let master: GainNode | null = null;
const ACtx = (): ACtor | null => (hasWin ? ((window as unknown as { AudioContext?: ACtor; webkitAudioContext?: ACtor }).AudioContext ?? (window as unknown as { webkitAudioContext?: ACtor }).webkitAudioContext ?? null) : null);
function ensureCtx(): AudioContext | null {
  if (!unlocked) return null; const C = ACtx(); if (!C) return null;
  if (!ctx) { try { ctx = new C(); master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination); } catch { ctx = null; return null; } }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined); return ctx;
}
interface Tone { f: number; t: number; d: number; type?: OscillatorType; g?: number; lp?: number; f2?: number }
function play(tones: Tone[], vol: number): void {
  const c = ensureCtx(); if (!c || !master) return; const now = c.currentTime;
  for (const x of tones) {
    const o = c.createOscillator(); const f = c.createBiquadFilter(); const g = c.createGain(); const s = now + x.t; const e = s + x.d; const peak = Math.max(0.0001, (x.g ?? 0.5) * vol * 0.5);
    o.type = x.type ?? 'sine'; o.frequency.setValueAtTime(x.f, s); if (x.f2) o.frequency.exponentialRampToValueAtTime(x.f2, e);
    f.type = 'lowpass'; f.frequency.value = x.lp ?? 4200; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(peak, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, e);
    o.connect(f); f.connect(g); g.connect(master); o.start(s); o.stop(e + 0.02);
  }
}
const N = { c4: 261.6, e4: 329.6, g4: 392, a4: 440, c5: 523.3, e5: 659.3, g5: 784, a5: 880, c6: 1046.5, g3: 196, d4: 293.7, f4: 349.2, a3: 220 };
const SFX: Record<SfxName, Tone[]> = {
  click: [{ f: 1500, f2: 900, t: 0, d: 0.045, type: 'triangle', g: 0.35, lp: 3000 }],
  cash: [{ f: N.e5, t: 0, d: 0.22, g: 0.5 }, { f: N.a5, t: 0.09, d: 0.32, g: 0.5 }, { f: N.c6, t: 0.09, d: 0.3, g: 0.18 }],
  success: [{ f: N.c4, t: 0, d: 0.5, g: 0.4 }, { f: N.e4, t: 0.08, d: 0.5, g: 0.4 }, { f: N.g4, t: 0.16, d: 0.55, g: 0.4 }, { f: N.c5, t: 0.24, d: 0.7, g: 0.45 }],
  notify: [{ f: N.g5, t: 0, d: 0.14, g: 0.4 }, { f: N.e5, t: 0.13, d: 0.22, g: 0.4 }],
  warn: [{ f: N.a3, t: 0, d: 0.16, type: 'triangle', g: 0.5, lp: 900 }, { f: N.a3 * 0.84, t: 0.19, d: 0.22, type: 'triangle', g: 0.5, lp: 900 }],
  emergency: [0, 0.28, 0.56].map((t) => ({ f: 740, t, d: 0.2, type: 'triangle' as const, g: 0.4, lp: 1800 })),
  pack: [{ f: 380, f2: 190, t: 0, d: 0.1, g: 0.6, lp: 1200 }],
  monthClose: [{ f: N.g3, t: 0, d: 1.1, g: 0.35 }, { f: N.d4, t: 0.05, d: 1.1, g: 0.3 }, { f: N.g4, t: 0.1, d: 1.2, g: 0.3 }, { f: N.c5, t: 0.15, d: 1.3, g: 0.25 }],
};
let lastClick = -1e9; let lastAny = new Map<SfxName, number>();
const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : 0);
/** SFX abspielen (gemutet/ohne Gesten-Freischaltung/ohne Browser: No-op; Klicks gedrosselt ~40 ms, gleiche Signale ~120 ms). */
export function sfx(name: SfxName): void {
  if (!hasWin || settings.muted || settings.sfxVolume <= 0) return; const t = nowMs();
  if (name === 'click') { if (t - lastClick < 40) return; lastClick = t; } else { if (t - (lastAny.get(name) ?? -1e9) < 120) return; lastAny.set(name, t); }
  try { play(SFX[name], settings.sfxVolume); } catch { /* Audio nicht verfügbar */ }
}

/* ───────── Musik (nur Dateien aus manifest.json; Kontext = Datei oder Playlist) ───────── */
export const FADE_MS = 1200;
let manifest: Partial<Record<MusicCtx, string[]>> = {}; let manifestLoaded = false;
const els = new Map<string, HTMLAudioElement>(); let current: MusicCtx | null = null; let curEl: HTMLAudioElement | null = null; let wanted: MusicCtx | null = null; let hiddenPaused = false;
const plIdx: Partial<Record<MusicCtx, number>> = {};
export const musicTracks = (): MusicCtx[] => Object.keys(manifest) as MusicCtx[];
const baseUrl = (): string => (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) || './';
/** Parst manifest.json (`{ tracks: { office: ["./audio/office.mp3", "./audio/office2.mp3"], menu: "./audio/menu.mp3" } }`): String oder String[]; nur bekannte Kontexte, nur lokale .mp3 (Name oder `./audio/Name`), Ergebnis = Dateinamen. */
export function parseManifest(j: unknown): Partial<Record<MusicCtx, string[]>> {
  const out: Partial<Record<MusicCtx, string[]>> = {}; const t = (j as { tracks?: Record<string, unknown> } | null)?.tracks; if (!t || typeof t !== 'object') return out;
  for (const k of ['menu', 'office', 'tension', 'closing'] as MusicCtx[]) {
    const raw = t[k]; const list = Array.isArray(raw) ? raw : [raw]; const names: string[] = [];
    for (const v of list) { if (typeof v !== 'string') continue; const m = /^(?:\.\/audio\/)?([\w.-]+\.mp3)$/i.exec(v); if (m && !names.includes(m[1])) names.push(m[1]); }
    if (names.length) out[k] = names;
  } return out;
}
/** Nächster Titel der Playlist (zyklisch: office → office2 → office). */
export const nextIndex = (i: number, n: number): number => (n <= 1 ? 0 : (i + 1) % n);
async function loadManifest(): Promise<void> {
  if (manifestLoaded || !hasWin || typeof fetch !== 'function') return; manifestLoaded = true;
  try { const r = await fetch(`${baseUrl()}audio/manifest.json`, { cache: 'no-cache' }); if (!r.ok) return; manifest = parseManifest(await r.json()); } catch { /* ohne Manifest keine Musik */ }
  if (wanted) setMusicContext(wanted);
}
function fileEl(f: string, loop: boolean): HTMLAudioElement | null {
  if (!hasWin) return null; let a = els.get(f); if (!a) { a = new Audio(`${baseUrl()}audio/${f}`); a.preload = 'auto'; a.volume = 0; els.set(f, a); } a.loop = loop; return a;
}
const target = (): number => (settings.muted ? 0 : settings.musicVolume);
const fades = new Map<HTMLAudioElement, number>();
function fade(a: HTMLAudioElement, to: number, done?: () => void): void {
  const prev = fades.get(a); if (prev) clearInterval(prev); const from = a.volume; const steps = Math.max(1, Math.round(FADE_MS / 50)); let i = 0;
  const id = window.setInterval(() => { i++; a.volume = Math.min(1, Math.max(0, from + ((to - from) * i) / steps)); if (i >= steps) { clearInterval(id); fades.delete(a); done?.(); } }, 50); fades.set(a, id);
}
function applyMusicVolume(): void { if (curEl && !fades.has(curEl)) curEl.volume = target(); }
function pauseMusic(): void { els.forEach((a) => a.pause()); }
function resumeMusic(): void { if (settings.muted || hiddenPaused || !curEl) return; if (unlocked) { void curEl.play().catch(() => undefined); fade(curEl, target()); } }
/** Titel i des Kontexts starten (Kreuzblende zum vorherigen Element). */
function startTrack(c: MusicCtx, i: number): void {
  const list = manifest[c]; if (!list || !list.length) { current = null; curEl = null; return; }
  const idx = ((i % list.length) + list.length) % list.length; plIdx[c] = idx;
  const next = fileEl(list[idx], list.length === 1 && c !== 'closing'); const old = curEl; if (!next) return;
  if (old && old !== next) fade(old, 0, () => old.pause());
  current = c; curEl = next; if (c === 'closing' || next.ended) next.currentTime = 0; else if (old !== next && list.length > 1) next.currentTime = 0;
  let moved = false;
  const advance = () => { if (moved || curEl !== next || wanted !== c) return; moved = true; if (c === 'closing') setMusicContext('office'); else if (list.length > 1) startTrack(c, nextIndex(idx, list.length)); };
  next.onended = advance;
  next.ontimeupdate = () => { if (list.length > 1 && c !== 'closing' && next.duration > FADE_MS / 1000 + 1 && next.duration - next.currentTime <= FADE_MS / 1000) advance(); };
  if (settings.muted || !unlocked || hiddenPaused) { next.volume = 0; return; }
  next.volume = 0; void next.play().then(() => fade(next, target())).catch(() => undefined);
}
/** Musikkontext wechseln (Kreuzblende ~1,2 s). Ohne Manifest-Eintrag bleibt es still. */
export function setMusicContext(c: MusicCtx): void {
  wanted = c; if (!hasWin) return; if (!manifestLoaded) { void loadManifest(); return; }
  if (c === current && curEl) return; startTrack(c, plIdx[c] ?? 0);
}
/** Globale Freischaltung (erste Geste) + Sichtbarkeit; mehrfach aufrufbar. */
let inited = false;
export function initAudio(): void {
  if (inited || !hasWin) return; inited = true; void loadManifest();
  const un = () => { if (unlocked) return; unlocked = true; ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.removeEventListener(e, un, true)); ensureCtx(); if (wanted) { const w = wanted; current = null; curEl = null; setMusicContext(w); } };
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, un, { capture: true, passive: true } as AddEventListenerOptions));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenPaused = true; pauseMusic(); if (ctx && ctx.state === 'running') void ctx.suspend().catch(() => undefined); } else { hiddenPaused = false; if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => undefined); resumeMusic(); } });
}
