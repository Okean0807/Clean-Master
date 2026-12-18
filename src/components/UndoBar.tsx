import { useUndoStore, undoLast } from '../store/undo';
import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { Btn } from './ui';
import { useT } from '../i18n';
import { useUiStore } from '../store/useUiStore';

/** v1.48: „↩ Rückgängig“ für die letzte Einstellung/den letzten Kauf (nur solange seitdem nichts anderes passiert ist). */
export function UndoBar() {
  const rec = useUndoStore((u) => u.rec); const day = useGameStore((s) => s.day); const t = useT(); const dup = useUiStore((u) => u.toasts.some((x) => x.text === rec?.label)); // v1.62.2: gleiche Meldung nicht zweimal (Toast + Rückgängig-Leiste)
  if (!rec || rec.day !== day) return null;
  return (
    <div className="pointer-events-none flex w-full justify-center" data-testid="undo-bar">
      <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border border-amber-700 bg-slate-900 p-2 text-xs shadow-xl" role="status">
        <span className="min-w-0 flex-1 break-words text-slate-200">{dup ? t('Letzte Aktion rückgängig machen?') : rec.label}</span>
        <Btn size="sm" tone="ghost" data-testid="undo-btn" onClick={() => { const ok = undoLast(useGameStore as never); notify(ok ? t('Rückgängig gemacht.') : t('Nicht mehr rückgängig zu machen.'), ok); }}>↩ {t('Rückgängig')}</Btn>
        <button type="button" aria-label={t('Schließen')} className="px-1 text-slate-400" onClick={() => useUndoStore.setState({ rec: null })}>✕</button>
      </div>
    </div>
  );
}
