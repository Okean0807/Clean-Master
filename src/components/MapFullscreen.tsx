import { BackArrow } from './ui';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useGameStore } from '../store/useGameStore';
import { useClockStore } from '../store/useClockStore';
import { useLeitUi } from '../store/useLeitUi';
import { useUiStore } from '../store/useUiStore';
import { closeMapFull } from '../store/navHistory';
import { useT } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { fmtClock } from '../engine/clock';
import { useLeitData } from './LeitBar';

/** v1.69.0 Vollbild-Karte: Karte füllt 100 % des Bildschirms, darüber ein kompaktes halbtransparentes HUD (kein TopBar, keine Tab-Leiste). */
export function FullscreenButton({ className = '' }: { className?: string }) {
  const t = useT(); const set = useUiStore((u) => u.setMapFull);
  return <button type="button" data-testid="map-fullscreen-open" onClick={() => set(true)} className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-700 px-3 text-xs font-bold text-white ring-1 ring-sky-400 ${className}`}>⛶ {t('Vollbild')}</button>;
}

const pill = (on: boolean) => `min-h-[32px] rounded-full px-2.5 text-[0.75rem] font-semibold ring-1 ${on ? 'bg-sky-600 text-white ring-sky-300' : 'bg-slate-900/80 text-slate-200 ring-slate-600'}`;
function Hud({ view, setView, real }: { view: 'real' | 'map'; setView: (v: 'real' | 'map') => void; real: boolean }) {
  const t = useT(); const s = useGameStore(); const clk = useClockStore(); const u = useLeitUi(); const { alarms, minute, live } = useLeitData(); const [fo, setFo] = useState(false);
  const opts = (() => { const ids = new Set<string>(); const out: { id: string; label: string }[] = [];
    for (const c of s.contracts) { if (c.subcontractedToPartner) continue; const crew = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId) : undefined; const e = s.employees.find((x) => x.id === c.assignedEmployeeId);
      const id = crew ? `crew:${crew.id}` : e ? `emp:${e.id}` : ''; if (id && !ids.has(id)) { ids.add(id); out.push({ id, label: crew ? `🚐 ${crew.name}` : `👤 ${e!.name.split(' ')[0]}` }); } } return out; })();
  const cur = u.who === 'all' ? t('Alle') : opts.find((o) => o.id === u.who)?.label ?? t('Alle');
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-1 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]" data-testid="map-hud">
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-950/70 p-1.5 backdrop-blur">
        <button type="button" data-testid="map-fullscreen-close" onClick={closeMapFull} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-sky-700 px-4 text-sm font-bold text-white shadow-md ring-2 ring-sky-300"><BackArrow /> {t('Schließen')}</button>
        <button type="button" data-testid="hud-clock" onClick={() => clk.toggle()} aria-label={clk.mode === 'PAUSE' ? t('Uhr starten') : t('Uhr anhalten')} className={pill(false)}>{clk.mode === 'PAUSE' ? '▶' : '⏸'} {fmtClock(minute)}</button>
        {real && <div className="flex gap-1" role="group" aria-label={t('Ansicht')}><button type="button" data-testid="hud-view-real" aria-pressed={view === 'real'} onClick={() => setView('real')} className={pill(view === 'real')}>{t('Karte')}</button><button type="button" data-testid="hud-view-map" aria-pressed={view === 'map'} onClick={() => setView('map')} className={pill(view === 'map')}>{t('Schema')}</button></div>}
        {alarms.length > 0 && <button type="button" data-testid="hud-alarm" onClick={() => u.setSel({ t: 'dispatch', key: alarms[0].key })} className="min-h-[32px] rounded-full bg-rose-700 px-2.5 text-[0.75rem] font-bold text-white ring-1 ring-rose-300"><span className="animate-pulse">🚨</span> {t('Notdienst')} · {alarms.length}</button>}
      </div>
      <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl bg-slate-950/70 p-1.5 backdrop-blur" data-testid="hud-days">
        <button type="button" data-testid="hud-mode-live" aria-pressed={live} onClick={() => u.setMode('live')} className={pill(live)}>{t('Live')}</button>
        {Array.from({ length: 7 }, (_, i) => <button key={i} type="button" data-testid={`hud-wd-${i}`} aria-pressed={u.mode === i} onClick={() => u.setMode(i)} className={`${pill(u.mode === i)} !px-2`}>{wdShort(i)}</button>)}
        <button type="button" data-testid="hud-filter-toggle" aria-expanded={fo} onClick={() => setFo(!fo)} className={`${pill(u.who !== 'all')} ml-auto max-w-[9rem] truncate`}>👥 {cur} {fo ? '▴' : '▾'}</button>
      </div>
      {fo && <div className="pointer-events-auto flex flex-wrap gap-1 rounded-2xl bg-slate-950/80 p-1.5 backdrop-blur" data-testid="hud-filter"><button type="button" onClick={() => { u.setWho('all'); setFo(false); }} className={pill(u.who === 'all')}>{t('Alle')}</button>{opts.map((o) => <button key={o.id} type="button" data-testid={`hud-who-${o.id}`} onClick={() => { u.setWho(o.id); setFo(false); }} className={`${pill(u.who === o.id)} max-w-[9rem] truncate`}>{o.label}</button>)}</div>}
    </div>);
}

export function MapFullscreen({ view, setView, real = false, children }: { view: 'real' | 'map'; setView: (v: 'real' | 'map') => void; real?: boolean; children: ReactNode }) {
  const full = useUiStore((u) => u.mapFull);
  useEffect(() => { if (!full) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') closeMapFull(); }; window.addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; }; }, [full]);
  if (!full || typeof document === 'undefined') return null;
  return createPortal(
    <div data-testid="map-fullscreen" className="fixed inset-0 z-[60] h-[100dvh] w-screen overflow-hidden bg-[#bfdca4]">
      <div className="absolute inset-0" data-testid="map-fullscreen-body">{children}</div>
      <Hud view={view} setView={setView} real={real} />
    </div>, document.body);
}
