import { useSaveStatus, flushAutosave, readSlots } from '../store/saves';
import { useT } from '../i18n';

/** v1.62: kompakter Speicherstatus (✓ gespeichert / … schreibt / ⚠ Fehler) mit Sofort-Speichern per Tipp. */
export default function SaveBadge() {
  const t = useT(); const st = useSaveStatus((s) => s.state); const at = useSaveStatus((s) => s.at); const error = useSaveStatus((s) => s.error);
  const stamp = at ?? (readSlots().auto ? new Date(readSlots().auto!.meta.savedAt).getTime() : null);
  const time = stamp ? new Date(stamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const glyph = st === 'saving' ? '…' : st === 'error' ? '⚠' : '✓';
  const label = st === 'saving' ? t('Speichert …') : st === 'error' ? `${t('Speichern fehlgeschlagen')}${error ? `: ${t(error)}` : ''}` : `${t('Gespeichert')}${time ? ` ${time}` : ''}`;
  return (
    <button type="button" data-testid="save-badge" data-state={st} aria-label={`${label} – ${t('Jetzt speichern')}`} title={`${label} – ${t('Jetzt speichern')}`} onClick={() => flushAutosave(true)}
      className={`inline-flex h-6 shrink-0 items-center gap-0.5 rounded-md px-1.5 text-[0.6875rem] font-semibold ring-1 ring-inset ${st === 'error' ? 'bg-rose-950 text-rose-300 ring-rose-800' : st === 'saving' ? 'bg-slate-900 text-amber-300 ring-slate-700' : 'bg-slate-900 text-emerald-300 ring-slate-700'}`}>💾<span aria-hidden>{glyph}</span></button>
  );
}
