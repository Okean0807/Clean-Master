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
    const read = () => setModal(document.body.classList.contains('dialog-open'));
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  if (hidden || modal) return null;
  const pos = inGame
    ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 sm:right-5'
    : 'bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4';
  return (
    <button type="button" onClick={() => useUiStore.getState().openFeedback()} data-testid="feedback-fab" aria-label={t('Feedback / Fehler melden')} title={t('Feedback / Fehler melden')}
      className={`fixed z-30 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold shadow-lg shadow-black/40 ring-1 ring-white/40 active:scale-95 ${pos}`}
      style={{ background: 'linear-gradient(180deg,#fcd34d,#f59e0b)', color: '#1c1203' }}>
      <span aria-hidden>💬</span><span>{t('Feedback')}</span>
    </button>
  );
}
