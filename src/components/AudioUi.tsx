import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import { getAudioSettings, subscribeAudio, setAudioSettings, sfx, initAudio, setMusicContext, pickMusicContext, musicTracks } from '../engine/audio';
import type { GameData } from '../types/state';

export const useAudio = () => useSyncExternalStore(subscribeAudio, getAudioSettings, getAudioSettings);

/** Reiner Oberflächen-Dirigent: globale Klick-SFX, Spiel-Ereignis-SFX (aus Store-Differenzen) und Musik-Kontext. Ändert keinen Spielzustand. */
export function AudioDirector() {
  const screen = useUiStore((s) => s.screen); const offerOpen = useUiStore((s) => !!s.offerDetail);
  const prev = useRef<{ cash: number; contracts: number; inbox: number; urgent: number; deals: number; day: number } | null>(null); const closeUntil = useRef(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    initAudio();
    const onClick = (e: Event) => { const el = (e.target as HTMLElement | null)?.closest?.('button,[role="button"],[role="tab"],a'); if (!el || (el as HTMLButtonElement).disabled || el.closest('[data-nosfx]')) return; const id = el.getAttribute('data-testid') ?? ''; sfx(/^(vg-|restock|pl-)/.test(id) ? 'pack' : 'click'); };
    window.addEventListener('pointerdown', onClick, { passive: true, capture: true }); return () => window.removeEventListener('pointerdown', onClick, true);
  }, []);
  useEffect(() => useGameStore.subscribe((st) => {
    const s = st as unknown as GameData; const cur = { cash: s.cash, contracts: s.contracts.length, inbox: s.comms?.inbox?.length ?? 0, urgent: s.offers.filter((o) => o.isUrgentNotdienst).length, deals: Object.keys(s.partnerDeals ?? {}).length, day: s.day };
    const p = prev.current; prev.current = cur; if (!p || useUiStore.getState().screen !== 'game') return;
    if (cur.day < p.day) return; // Laden/Neustart
    if (cur.day > p.day && cur.day % 30 === 0) { sfx('monthClose'); closeUntil.current = cur.day; setTick((x) => x + 1); return; }
    if (cur.urgent > p.urgent) sfx('emergency'); else if (cur.contracts > p.contracts || cur.deals > p.deals) sfx('success'); else if (cur.cash > p.cash + 0.5 && cur.day === p.day) sfx('cash'); else if (cur.inbox > p.inbox) sfx('notify');
  }), []);
  const cash = useGameStore((s) => (s as unknown as GameData).cash); const urgent = useGameStore((s) => (s as unknown as GameData).offers.some((o) => o.isUrgentNotdienst)); const tender = useGameStore((s) => !!(s as unknown as GameData).tender); const day = useGameStore((s) => (s as unknown as GameData).day);
  useEffect(() => { setMusicContext(pickMusicContext({ inGame: screen === 'game', cash, urgentNotdienst: urgent, negotiating: tender || offerOpen, closing: closeUntil.current > 0 && closeUntil.current === day && tick > 0 && day % 30 === 0 })); }, [screen, cash, urgent, tender, offerOpen, day, tick]);
  return null;
}
const Icon = ({ off }: { off: boolean }) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />{off ? <path d="M17 9l5 6m0-6l-5 6" /> : <><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></>}</svg>);
/** Kompakter Mute-Schalter (Kopfzeile + Startbildschirm). */
export function SoundButton({ className = '', glass = false }: { className?: string; glass?: boolean }) {
  const a = useAudio(); const t = useT(); const label = a.muted ? t('Ton einschalten') : t('Ton ausschalten');
  return <button type="button" data-nosfx data-testid="sound-toggle" aria-pressed={a.muted} aria-label={label} title={label} style={glass ? { background: 'rgba(15,23,42,.55)', color: '#e2e8f0', border: '1px solid rgba(255,255,255,.2)', borderRadius: 9999, width: 36, height: 36, backdropFilter: 'blur(8px)' } : undefined} onClick={() => { setAudioSettings({ muted: !a.muted }); if (a.muted) sfx('click'); }} className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-200 ring-1 ring-slate-700 ${a.muted ? 'opacity-60' : ''} ${className}`}><Icon off={a.muted} /></button>;
}
/** Einstellungen → „Ton & Musik“. */
export function AudioSettingsSection() {
  const a = useAudio(); const t = useT(); const tracks = musicTracks();
  const Slider = ({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) => (<label className="mb-2 block text-sm"><span className="flex items-center justify-between"><span>{label}</span><b data-testid={`${id}-pct`}>{Math.round(value * 100)} %</b></span>
    <input type="range" min={0} max={100} step={1} value={Math.round(value * 100)} data-testid={id} aria-label={label} onChange={(e) => onChange(Number(e.target.value) / 100)} className="mt-1 h-6 w-full accent-sky-500" /></label>);
  return (<fieldset className="mb-4" data-testid="audio-settings"><legend className="label">🔊 {t('Ton & Musik')}</legend>
    <label className="mb-2 flex min-h-[40px] items-center gap-2 text-sm"><input type="checkbox" data-testid="set-sound" checked={!a.muted} onChange={(e) => setAudioSettings({ muted: !e.target.checked })} />{a.muted ? t('Ton ausgeschaltet') : t('Ton eingeschaltet')}</label>
    <Slider id="set-music" label={t('Musik')} value={a.musicVolume} onChange={(v) => setAudioSettings({ musicVolume: v })} />
    <Slider id="set-sfx" label={t('Soundeffekte (SFX)')} value={a.sfxVolume} onChange={(v) => setAudioSettings({ sfxVolume: v })} />
    <button type="button" data-testid="sound-test" data-nosfx className="min-h-[40px] rounded-lg bg-slate-800 px-3 text-sm text-slate-200 ring-1 ring-slate-700" onClick={() => { sfx('cash'); window.setTimeout(() => sfx('success'), 450); }}>🔔 {t('Test-Sound')}</button>
    <p className="mt-1 text-xs text-slate-400" data-testid="music-status">{tracks.length ? t('Musik-Tracks geladen: {n}', { n: tracks.length }) : t('Hintergrundmusik: noch keine Tracks hinterlegt.')}</p></fieldset>);
}
