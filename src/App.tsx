import { useState } from 'react';
import { useGameStore } from './store/useGameStore';
import StartWizard from './components/StartWizard';
import DashboardView from './components/DashboardView';
import AuftraegeView from './components/AuftraegeView';
import LagerPersonalView from './components/LagerPersonalView';
import BueroView from './components/BueroView';
import LagerView from './components/LagerView';
import MarktView from './components/MarktView';
import EreignisseView from './components/EreignisseView';
import { Btn } from './components/ui';

const TABS = [
  { id: 'dash', label: '📊 Übersicht' },
  { id: 'jobs', label: '📋 Aufträge' },
  { id: 'events', label: '⚖️ Ereignisse' },
  { id: 'staff', label: '👷 Personal' },
  { id: 'store', label: '📦 Lager & Geräte' },
  { id: 'office', label: '🏢 Standort & Büro' },
  { id: 'market', label: '🏆 Markt (M&A)' },
] as const;

export default function App() {
  const setup = useGameStore((s) => s.setup);
  const resetGame = useGameStore((s) => s.resetGame);
  const pendingEvents = useGameStore((s) => s.events.length);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('dash');
  if (!setup) return <StartWizard />;
  return (
    <div className="mx-auto max-w-7xl p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-xl font-bold">{setup.companyName}</h1><div className="text-xs text-slate-400">{setup.cityName} · Inhaber {setup.founderName}</div></div>
        <nav className="flex flex-wrap gap-1">
          {TABS.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`rounded px-3 py-1.5 text-sm ${tab === t.id ? 'bg-emerald-600' : 'bg-slate-800 hover:bg-slate-700'}`}>{t.label}{t.id === 'events' && pendingEvents > 0 && <span className="ml-1 rounded-full bg-rose-600 px-1.5 text-xs">{pendingEvents}</span>}</button>)}
          <Btn tone="ghost" onClick={() => confirm('Spielstand löschen und neu beginnen?') && resetGame()}>Neu</Btn>
        </nav>
      </header>
      {tab === 'dash' && <DashboardView />}
      {tab === 'jobs' && <AuftraegeView />}
      {tab === 'events' && <EreignisseView />}
      {tab === 'staff' && <LagerPersonalView />}
      {tab === 'store' && <LagerView />}
      {tab === 'office' && <BueroView />}
      {tab === 'market' && <MarktView />}
    </div>
  );
}
