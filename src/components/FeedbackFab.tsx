import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import { useUiStore } from '../store/useUiStore';
import { useGameStore } from '../store/useGameStore';

const MIN_KEY = 'cm_feedback_min';
const readMin = (): boolean => { try { return sessionStorage.getItem(MIN_KEY) === '1'; } catch { return false; } };

/** v1.72: schwebende Feedback-Pille (Titel + Spiel). Unter Modalen (z-30 < z-50), versteckt bei Dialog/Modal/Vollbild-Karte. */
export default function FeedbackFab() {
  const t = useT();
  const screen = useUiStore((s) => s.screen);
  const hidden = useUiStore((s) => s.feedback || !!s.dialog || !!s.legal || !!s.offerDetail || s.mapFull);
  const inGame = useGameStore((s) => !!s.setup) && screen !== 'title';
  const [modal, setModal] = useState(false);
  const [min, setMin] = useState(readMin);
  const fold = (v: boolean) => { setMin(v); try { sessionStorage.setItem(MIN_KEY, v ? '1' : '0'); } catch { /* ohne Speicher: gilt bis zum Neuladen */ } };
  useEffect(() => {
    let raf = 0;
    const read = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setModal(document.body.classList.contains('dialog-open') || !!document.querySelector('[role="dialog"][aria-modal="true"]'))); };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  if (hidden || modal) return null;
  const open = () => useUiStore.getState().openFeedback(); const label = t('Feedback / Fehler melden');
  const gold = { background: 'linear-gradient(180deg,#fcd34d,#f59e0b)', color: '#1c1203' };
  if (!inGame) return (
    <button type="button" onClick={open} data-testid="feedback-fab" aria-label={label} title={label} style={gold}
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold shadow-lg shadow-black/40 ring-1 ring-white/40 active:scale-95">
      <span aria-hidden>💬</span><span>{t('Feedback')}</span>
    </button>
  );
  // v1.73.3: im Spiel kompakt und halbtransparent; „›“ klappt den Knopf für diese Sitzung zur schmalen Lasche am Rand ein (liegt im Seitenrand, nicht über Bedienelementen)
  const calm = 'opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 active:opacity-100';
  if (min) return (
    <button type="button" onClick={() => fold(false)} data-testid="feedback-tab" aria-label={t('Feedback-Knopf einblenden')} title={t('Feedback-Knopf einblenden')} style={gold}
      className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-0 z-30 flex h-12 w-3.5 items-center justify-center rounded-l-lg text-sm font-black leading-none ${calm}`}><span aria-hidden>‹</span></button>
  );
  return (
    <div className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-1.5 z-30 flex h-10 items-stretch overflow-hidden rounded-full shadow-md shadow-black/30 ring-1 ring-white/40 sm:right-5 ${calm}`} style={gold} data-testid="feedback-dock">
      <button type="button" onClick={open} data-testid="feedback-fab" aria-label={label} title={label} className="inline-flex w-10 items-center justify-center gap-1.5 text-sm font-bold sm:w-auto sm:pl-3.5 sm:pr-2"><span aria-hidden>💬</span><span className="hidden sm:inline">{t('Feedback')}</span></button>
      <button type="button" onClick={() => fold(true)} data-testid="feedback-fold" aria-label={t('Feedback-Knopf einklappen')} title={t('Feedback-Knopf einklappen')} className="flex w-7 items-center justify-center border-l border-black/15 pr-1 text-base font-black leading-none"><span aria-hidden>›</span></button>
    </div>
  );
}
