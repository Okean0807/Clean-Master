import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { useGameStore } from './store/useGameStore';
import { currentLang, loadLang } from './i18n';
import { startDomFallback } from './i18n/domFallback';

// Nur im Dev-Server: Store für E2E-Skripte erreichbar (kein Eingriff in den Produktions-Build)
if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) { (window as unknown as { __store: typeof useGameStore }).__store = useGameStore; void import('./store/usePlanUi').then((m) => { (window as unknown as { __plan: typeof m.usePlanUi }).__plan = m.usePlanUi; }); }

// v1.58.2: gespeicherte Sprache vor dem ersten Render laden (kein Aufblitzen von Deutsch)
void loadLang(currentLang()).finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  startDomFallback();
});
