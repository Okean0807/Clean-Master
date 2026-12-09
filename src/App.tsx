import { useGameStore } from './store/useGameStore';
import { useUiStore, type TabId } from './store/useUiStore';
import StartWizard from './components/StartWizard';
import DashboardView from './components/DashboardView';
import AuftraegeView from './components/AuftraegeView';
import LagerPersonalView from './components/LagerPersonalView';
import BueroView from './components/BueroView';
import LagerView from './components/LagerView';
import MarktView from './components/MarktView';
import EreignisseView from './components/EreignisseView';
import { SHIFT_LABEL, DAYS_PER_MONTH } from './engine/simulation';
import { Btn, eur } from './components/ui';

const TABS: { id: TabId; icon: string; label: string; short: string }[] = [
  { id: 'dash', icon: '📊', label: 'Übersicht', short: 'Start' },
  { id: 'jobs', icon: '📋', label: 'Aufträge', short: 'Jobs' },
  { id: 'events', icon: '⚖️', label: 'Ereignisse', short: 'Events' },
  { id: 'staff', icon: '👷', label: 'Personal', short: 'Team' },
  { id: 'store', icon: '📦', label: 'Lager & Geräte', short: 'Lager' },
  { id: 'office', icon: '🏢', label: 'Standort & Büro', short: 'Büro' },
  { id: 'market', icon: '🏆', label: 'Markt (M&A)', short: 'Markt' },
];

export default function App() {
  const setup = useGameStore((s) => s.setup);
  const resetGame = useGameStore((s) => s.resetGame);
  const pendingEvents = useGameStore((s) => s.events.length);
  const pendingCounters = useGameStore((s) => (s.counters ?? []).length);
  const urgentEvents = useGameStore((s) => s.events.filter((e) => e.expiresDay - s.day <= 1).length);
  const cash = useGameStore((s) => s.cash);
  const day = useGameStore((s) => s.day);
  const shift = useGameStore((s) => s.shift);
  const tab = useUiStore((s) => s.tab);
  const setTab = useUiStore((s) => s.setTab);
  if (!setup) return <StartWizard />;
  const badge = (id: TabId) => id === 'jobs' && pendingCounters > 0 ? <span className="ml-1 rounded-full bg-violet-600 px-1.5 text-[10px] font-bold text-white" title="Gegenangebote">{pendingCounters}</span> : (id === 'events' && pendingEvents > 0 ? <span className={`ml-1 rounded-full px-1.5 text-[10px] font-bold text-white ${urgentEvents ? 'bg-rose-600' : 'bg-amber-600'}`}>{pendingEvents}</span> : null);
  return (
    <div className="mx-auto min-h-screen max-w-7xl px-3 pb-safe pt-3 sm:px-4">
      <header className="sticky top-0 z-30 -mx-3 mb-4 border-b border-slate-800 bg-slate-950/90 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold sm:text-lg">🧹 {setup.companyName}</h1>
            <div className="truncate text-[11px] text-slate-400">{setup.cityName} · Tag {day + 1} · {SHIFT_LABEL[shift]} · Abschluss in {DAYS_PER_MONTH - (day % DAYS_PER_MONTH)} T</div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-sm font-bold ring-1 ring-inset ${cash < 0 ? 'bg-rose-950 text-rose-300 ring-rose-800' : 'bg-slate-900 text-emerald-300 ring-slate-700'}`} title="Kasse">{eur(cash)}</div>
            <Btn tone="ghost" size="sm" onClick={() => confirm('Spielstand löschen und neu beginnen?') && resetGame()}>Neu</Btn>
          </div>
        </div>
        <nav className="mt-2 hidden gap-1 md:flex" aria-label="Hauptnavigation">
          {TABS.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-3 py-1.5 text-sm transition ${tab === t.id ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>{t.icon} {t.label}{badge(t.id)}</button>)}
        </nav>
      </header>
      <main>
        {tab === 'dash' && <DashboardView />}
        {tab === 'jobs' && <AuftraegeView />}
        {tab === 'events' && <EreignisseView />}
        {tab === 'staff' && <LagerPersonalView />}
        {tab === 'store' && <LagerView />}
        {tab === 'office' && <BueroView />}
        {tab === 'market' && <MarktView />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Hauptnavigation mobil">
        <div className="mx-auto grid max-w-lg grid-cols-7">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] ${tab === t.id ? 'text-emerald-400' : 'text-slate-400'}`} aria-current={tab === t.id ? 'page' : undefined}>
              <span className="text-lg leading-none" aria-hidden>{t.icon}</span>{t.short}
              {t.id === 'jobs' && pendingCounters > 0 && <span className="absolute right-2 top-1 rounded-full bg-violet-600 px-1.5 text-[10px] font-bold text-white">{pendingCounters}</span>}
              {t.id === 'events' && pendingEvents > 0 && <span className={`absolute right-2 top-1 rounded-full px-1.5 text-[10px] font-bold text-white ${urgentEvents ? 'bg-rose-600' : 'bg-amber-600'}`}>{pendingEvents}</span>}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
