import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import { useUiStore } from '../store/useUiStore';
import { useGameStore } from '../store/useGameStore';

/** v1.72: schwebende Feedback-Pille (Titel + Spiel). Unter Modalen (z-30 < z-50), versteckt bei Dialog/Modal/Vollbild-Karte. */
export default function FeedbackFab() {
  const t = useT();
  const screen = useUiStore((s) => s.screen);
  const hidden = useUiStore((s) => s.feedback || !!s.dialog || !!s.legal || !!s.offerDetail || s.mapFull);
  const inGame = useGameStore((s) => !!s.setup) && screen !== 'title';
  const [modal, setModal] = useState(false);
  useEffect(() => {
    let raf = 0;
    const read = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setModal(document.body.classList.contains('dialog-open') || !!document.querySelector('[role="dialog"][aria-modal="true"]'))); };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  if (hidden || modal) return null;
  const pos = inGame
    ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 sm:right-5'
    : 'bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4';
  return (
    <button type="button" onClick={() => useUiStore.getState().openFeedback()} data-testid="feedback-fab" aria-label={t('Feedback / Fehler melden')} title={t('Feedback / Fehler melden')}
      className={`fixed z-30 inline-flex items-center gap-1.5 rounded-full text-sm font-bold ${inGame ? 'h-10 w-10 justify-center sm:h-auto sm:w-auto sm:px-3.5 sm:py-2' : 'min-h-[40px] px-3.5 py-2'} shadow-lg shadow-black/40 ring-1 ring-white/40 active:scale-95 ${pos}`}
      style={{ background: 'linear-gradient(180deg,#fcd34d,#f59e0b)', color: '#1c1203' }}>
      <span aria-hidden>💬</span><span className={inGame ? 'hidden sm:inline' : ''}>{t('Feedback')}</span>
    </button>
  );
}
