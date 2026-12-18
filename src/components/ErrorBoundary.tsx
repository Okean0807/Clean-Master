import { Component, type ErrorInfo, type ReactNode } from 'react';

const SAVE_KEY = 'clean-master-save-v0.9';
const SLOTS_KEY = 'clean-master-slots-v1';
type L = 'de' | 'ru' | 'en';
const TX: Record<L, { title: string; sub: string; reload: string; exp: string; reset: string; confirm: string; err: string }> = {
  de: { title: 'Hoppla – etwas ist schiefgelaufen', sub: 'Dein Spielstand ist nicht verloren. Lade die Seite neu oder sichere ihn zuerst als Datei.', reload: 'Neu laden', exp: 'Spielstand exportieren (JSON)', reset: 'Beschädigten Spielstand zurücksetzen', confirm: 'Aktuellen Spielstand wirklich löschen? Exportiere ihn vorher, falls du ihn behalten willst.', err: 'Fehler' },
  ru: { title: 'Ой — что-то пошло не так', sub: 'Сохранение не потеряно. Перезагрузите страницу или сначала сохраните его в файл.', reload: 'Перезагрузить', exp: 'Экспортировать сейв (JSON)', reset: 'Сбросить повреждённый сейв', confirm: 'Точно удалить текущий сейв? Если он нужен — сначала экспортируйте.', err: 'Ошибка' },
  en: { title: 'Oops – something went wrong', sub: 'Your save is not lost. Reload the page or export it to a file first.', reload: 'Reload', exp: 'Export save (JSON)', reset: 'Reset corrupted save', confirm: 'Really delete the current save? Export it first if you want to keep it.', err: 'Error' },
};
function lang(): L {
  try { const l = (JSON.parse(localStorage.getItem('clean-master-settings-v1') ?? '{}') as { state?: { lang?: string } }).state?.lang; if (l === 'ru' || l === 'en' || l === 'de') return l; } catch { /* ignorieren */ }
  return /^ru/i.test(navigator.language) ? 'ru' : /^de/i.test(navigator.language) ? 'de' : 'en';
}
function exportSave() {
  const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(SLOTS_KEY) ?? '{}';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = `clean-master-save-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
}

interface State { error: Error | null }
/** Letztes Sicherheitsnetz: statt weißem Bildschirm ein Wiederherstellungs-Bildschirm mit Fehlertext, Neuladen, Export und Reset. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('ErrorBoundary', error, info.componentStack); }
  render() {
    const { error } = this.state; if (!error) return this.props.children;
    const t = TX[lang()]; const btn = { minHeight: 44, padding: '10px 16px', borderRadius: 12, border: '1px solid #94a3b8', background: '#fff', color: '#0f172a', font: 'inherit', fontWeight: 600, cursor: 'pointer' } as const;
    return (
      <div role="alert" data-testid="error-boundary" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16, background: '#f1f5f9', color: '#0f172a', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 460, width: '100%', background: '#fff', borderRadius: 16, padding: 20, boxShadow: '0 8px 30px rgba(0,0,0,.12)' }}>
          <div style={{ fontSize: 40 }}>🧹</div>
          <h1 style={{ fontSize: 20, margin: '8px 0' }}>{t.title}</h1>
          <p style={{ fontSize: 14, color: '#475569' }}>{t.sub}</p>
          <pre style={{ fontSize: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 8, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 140, overflow: 'auto' }}>{t.err}: {error.message}</pre>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <button type="button" style={{ ...btn, background: '#0284c7', color: '#fff', border: 'none' }} data-testid="eb-reload" onClick={() => location.reload()}>{t.reload}</button>
            <button type="button" style={btn} data-testid="eb-export" onClick={exportSave}>{t.exp}</button>
            <button type="button" style={{ ...btn, color: '#b91c1c', borderColor: '#fca5a5' }} data-testid="eb-reset" onClick={() => { if (confirm(t.confirm)) { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignorieren */ } location.reload(); } }}>{t.reset}</button>
          </div>
        </div>
      </div>
    );
  }
}
