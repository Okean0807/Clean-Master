import { useUndoStore, undoLast } from '../store/undo';
import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { Btn } from './ui';
import { useT } from '../i18n';

/** v1.48: „↩ Rückgängig“ für die letzte Einstellung/den letzten Kauf (nur solange seitdem nichts anderes passiert ist). */
export function UndoBar() {
  const rec = useUndoStore((u) => u.rec); const day = useGameStore((s) => s.day); const t = useT();
  if (!rec || rec.day !== day) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-[58] flex justify-center px-3 sm:bottom-4" data-testid="undo-bar">
      <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border border-amber-700 bg-slate-900 p-2 text-xs shadow-xl" role="status">
        <span className="min-w-0 flex-1 break-words text-slate-200">{rec.label}</span>
        <Btn size="sm" tone="ghost" data-testid="undo-btn" onClick={() => { const ok = undoLast(useGameStore as never); notify(ok ? t('Rückgängig gemacht.') : t('Nicht mehr rückgängig zu machen.'), ok); }}>↩ {t('Rückgängig')}</Btn>
        <button type="button" aria-label={t('Schließen')} className="px-1 text-slate-400" onClick={() => useUndoStore.setState({ rec: null })}>✕</button>
      </div>
    </div>
  );
}
