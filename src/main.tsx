import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { useGameStore } from './store/useGameStore';
import { currentLang, loadLang } from './i18n';
import { startDomFallback } from './i18n/domFallback';
import ErrorBoundary from './components/ErrorBoundary';

// v1.61.1: Veralteter index.html-Cache verweist auf nicht mehr vorhandene Chunks → einmalig neu laden (Flag verhindert Endlosschleife)
window.addEventListener('vite:preloadError', (e) => { try { if (sessionStorage.getItem('cm_chunk_reload') === '1') return; sessionStorage.setItem('cm_chunk_reload', '1'); e.preventDefault(); location.reload(); } catch { /* ignorieren */ } });
setTimeout(() => { try { sessionStorage.removeItem('cm_chunk_reload'); } catch { /* ignorieren */ } }, 15000);

// Nur im Dev-Server: Store für E2E-Skripte erreichbar (kein Eingriff in den Produktions-Build)
if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) { (window as unknown as { __store: typeof useGameStore }).__store = useGameStore; void import('./store/usePlanUi').then((m) => { (window as unknown as { __plan: typeof m.usePlanUi }).__plan = m.usePlanUi; }); }

// v1.58.2: gespeicherte Sprache vor dem ersten Render laden (kein Aufblitzen von Deutsch)
void loadLang(currentLang()).finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ErrorBoundary><App /></ErrorBoundary>
    </React.StrictMode>
  );
  startDomFallback();
});
