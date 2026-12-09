import { ModeEndDialog } from './components/ModeCard';
import { useEffect, useRef, useState } from 'react';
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
import BuchhaltungView from './components/BuchhaltungView';
import PlanView from './components/PlanView';
import CalendarView from './components/CalendarView';
import CommsView from './components/CommsView';
import FirmaView from './components/FirmaView';
import FuhrparkView from './components/FuhrparkView';
import InventarView from './components/InventarView';
import KundenView from './components/KundenView';
import WeiterbildungView from './components/WeiterbildungView';
import MitarbeiterView from './components/MitarbeiterView';
import { stageOf, tabVisible } from './engine/guide';
import { useSettingsStore } from './store/useSettingsStore';
import SettingsDialog from './components/SettingsDialog';
import SavesDialog from './components/SavesDialog';
import TitleScreen, { HelpDialog } from './components/TitleScreen';
import StartGuardDialog from './components/StartGuard';
import Toaster from './components/Toaster';
import LoadoutPanel from './components/LoadoutPanel';
import TutorialOverlay from './components/TutorialOverlay';
import { startAutosave } from './store/saves';
import { SHIFT_LABEL, DAYS_PER_MONTH } from './engine/simulation';
import { Btn, eur } from './components/ui';

const TABS: { id: TabId; icon: string; label: string; short: string }[] = [
  { id: 'dash', icon: '📊', label: 'Übersicht', short: 'Start' },
  { id: 'jobs', icon: '📋', label: 'Aufträge & Schicht', short: 'Aufträge' },
  { id: 'clients', icon: '🤝', label: 'Kunden', short: 'Kunden' },
  { id: 'crew', icon: '👥', label: 'Mitarbeiter-Center', short: 'Center' },
  { id: 'staff', icon: '👷', label: 'Bewerber & Einstellung', short: 'Bewerber' },
  { id: 'train', icon: '🎓', label: 'Weiterbildung', short: 'Kurse' },
  { id: 'store', icon: '📦', label: 'Chemie & Maschinenpark', short: 'Chemie' },
  { id: 'gear', icon: '🧽', label: 'Inventar & Leitern', short: 'Inventar' },
  { id: 'fleet', icon: '🚐', label: 'Fuhrpark & Crews', short: 'Fuhrpark' },
  { id: 'pack', icon: '🎒', label: 'Rucksack & Beladung', short: 'Rucksack' },
  { id: 'books', icon: '🧾', label: 'Buchhaltung', short: 'Journal' },
  { id: 'firm', icon: '🏛', label: 'Firma & Profil', short: 'Firma' },
  { id: 'office', icon: '🏢', label: 'Standort & Büro', short: 'Standort' },
  { id: 'market', icon: '🏆', label: 'Markt & Firmen', short: 'Markt' },
  { id: 'cal', icon: '📆', label: 'Kalender', short: 'Kalender' },
  { id: 'plan', icon: '🗺', label: 'Planung & Karte', short: 'Plan' },
  { id: 'events', icon: '⚖️', label: 'Ereignisse', short: 'Events' },
  { id: 'comms', icon: '💬', label: 'Nachrichten', short: 'Chat' },
];
/** v1.25: 6 Bereiche – jeder Bereich bündelt die Unterseiten seiner Aufgabe. */
type SectionId = 'start' | 'kunden' | 'leute' | 'lager' | 'finanzen' | 'buero';
const SECTIONS: { id: SectionId; icon: string; label: string; short: string; subs: TabId[] }[] = [
  { id: 'start', icon: '📊', label: 'Start', short: 'Start', subs: ['dash'] },
  { id: 'kunden', icon: '🤝', label: 'Kunden & Aufträge', short: 'Kunden', subs: ['jobs', 'clients'] },
  { id: 'leute', icon: '👥', label: 'Mitarbeiter', short: 'Mitarbeiter', subs: ['crew', 'staff', 'train'] },
  { id: 'lager', icon: '📦', label: 'Lager & Fuhrpark', short: 'Lager', subs: ['store', 'gear', 'fleet', 'pack'] },
  { id: 'finanzen', icon: '💶', label: 'Finanzen', short: 'Finanzen', subs: ['books'] },
  { id: 'buero', icon: '🏢', label: 'Büro & Verwaltung', short: 'Büro', subs: ['firm', 'office', 'market', 'cal', 'plan', 'events', 'comms'] },
];
const sectionOf = (tab: TabId): SectionId => SECTIONS.find((x) => x.subs.includes(tab))?.id ?? 'start';

export default function App() {
  const setup = useGameStore((s) => s.setup);
  const resetGame = useGameStore((s) => s.resetGame);
  const pendingEvents = useGameStore((s) => s.events.length);
  const pendingCounters = useGameStore((s) => (s.counters ?? []).length);
  const asks = useGameStore((s) => (s.comms?.inbox ?? []).filter((m) => m.actions.length > 0).length);
  const urgentAsks = useGameStore((s) => (s.comms?.inbox ?? []).filter((m) => m.actions.length > 0 && m.expiresDay !== undefined && m.expiresDay - s.day <= 1).length);
  const trainActive = useGameStore((s) => (s.training ?? []).length + (s.comms?.inbox ?? []).filter((m) => m.kind === 'TRAIN_REQ').length);
  const urgentEvents = useGameStore((s) => s.events.filter((e) => e.expiresDay - s.day <= 1).length);
  const cash = useGameStore((s) => s.cash);
  const day = useGameStore((s) => s.day);
  const shift = useGameStore((s) => s.shift);
  const tab = useUiStore((s) => s.tab);
  const setTab = useUiStore((s) => s.setTab);
  const dialog = useUiStore((s) => s.dialog);
  const setDialog = useUiStore((s) => s.setDialog);
  const screen = useUiStore((s) => s.screen);
  const setScreen = useUiStore((s) => s.setScreen);
  const toMenu = () => { if (confirm('Zum Hauptmenü? Nicht gespeicherter Fortschritt (seit dem letzten Autosave) kann verloren gehen – das Spiel bleibt zum Weiterspielen erhalten.')) setScreen('title'); };
  const [more, setMore] = useState(false);
  const guidance = useSettingsStore((x) => x.guidance);
  const stage = stageOf(day, guidance);
  const extra: TabId[] = [...(asks > 0 ? (['comms'] as TabId[]) : []), ...(trainActive > 0 ? (['train'] as TabId[]) : [])];
  const visible = (id: TabId) => tabVisible(id, stage, pendingEvents > 0, extra);
  const lastSub = useRef<Partial<Record<SectionId, TabId>>>({});
  const curSection = sectionOf(tab); lastSub.current[curSection] = tab;
  const visibleSections = SECTIONS.filter((x) => x.subs.some(visible));
  const goSection = (id: SectionId) => { const sec = SECTIONS.find((x) => x.id === id)!; const remembered = lastSub.current[id]; const target = remembered && visible(remembered) ? remembered : sec.subs.find(visible); if (target) setTab(target); setMore(false); };
  const subTabs = SECTIONS.find((x) => x.id === curSection)!.subs.filter(visible);
  useEffect(() => { if (setup && !tabVisible(tab, stage, pendingEvents > 0, extra)) setTab('dash'); }, [setup, tab, stage, pendingEvents, asks, trainActive, setTab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => startAutosave(), []);
  const dialogs = <>{dialog === 'settings' && <SettingsDialog />}{dialog === 'saves' && <SavesDialog />}{dialog === 'help' && <HelpDialog />}<StartGuardDialog /><TutorialOverlay />{screen !== 'title' && <ModeEndDialog />}<Toaster /></>;
  if (screen === 'title') return <><TitleScreen />{dialogs}</>;
  if (!setup) return <><div className="mx-auto max-w-3xl px-3 pt-3"><Btn tone="ghost" size="sm" onClick={() => setScreen('title')}>← Hauptmenü</Btn></div><StartWizard />{dialogs}</>;
  const badge = (id: TabId) => id === 'jobs' && pendingCounters > 0 ? <span className="ml-1 rounded-full bg-violet-600 px-1.5 text-[0.625rem] font-bold text-white" title="Gegenangebote">{pendingCounters}</span> : (id === 'events' && pendingEvents > 0 ? <span className={`ml-1 rounded-full px-1.5 text-[0.625rem] font-bold text-white ${urgentEvents ? 'bg-rose-600' : 'bg-amber-600'}`}>{pendingEvents}</span> : (id === 'comms' && asks > 0 ? <span className={`ml-1 rounded-full px-1.5 text-[0.625rem] font-bold text-white ${urgentAsks ? 'bg-rose-600' : 'bg-violet-600'}`} title="Offene Anfragen">{asks}</span> : null));
  const secBadge = (id: SectionId, cls = 'ml-1') => {
    const n = id === 'kunden' ? pendingCounters : id === 'buero' ? pendingEvents + asks : 0; if (!n) return null;
    const hot = id === 'buero' && (urgentEvents > 0 || urgentAsks > 0);
    return <span className={`${cls} rounded-full px-1.5 text-[0.625rem] font-bold text-white ${hot ? 'bg-rose-600' : id === 'kunden' ? 'bg-violet-600' : 'bg-amber-600'}`} data-testid={`badge-${id}`}>{n}</span>;
  };
  return (
    <div className="mx-auto min-h-screen max-w-7xl px-3 pb-safe pt-3 sm:px-4">
      <header className="sticky top-0 z-30 -mx-3 mb-4 border-b border-slate-800 bg-slate-950/90 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold sm:text-lg">🧹 {setup.companyName}</h1>
            <div className="truncate text-[0.6875rem] text-slate-400">{setup.cityName} · Tag {day + 1} · {SHIFT_LABEL[shift]} · Abschluss in {DAYS_PER_MONTH - (day % DAYS_PER_MONTH)} T</div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-sm font-bold ring-1 ring-inset ${cash < 0 ? 'bg-rose-950 text-rose-300 ring-rose-800' : 'bg-slate-900 text-emerald-300 ring-slate-700'}`} title="Kasse">{eur(cash)}</div>
            <div className="relative md:hidden">
              <Btn tone="ghost" size="sm" onClick={() => setMore((m) => !m)} aria-expanded={more} aria-label="Menü" data-testid="menu-mobile">☰</Btn>
              {more && <div className="absolute right-0 top-full z-50 mt-1 grid w-52 gap-1 rounded-xl border border-slate-700 bg-slate-950 p-2 shadow-xl" data-testid="service-mobile">
                <button onClick={() => { setMore(false); toMenu(); }} className="min-h-[40px] rounded-lg bg-slate-900 px-2 text-left text-xs text-slate-200" data-testid="to-menu-mobile">🏠 Hauptmenü</button>
                <button onClick={() => { setMore(false); setDialog('saves'); }} className="min-h-[40px] rounded-lg bg-slate-900 px-2 text-left text-xs text-slate-200">💾 Spielstände</button>
                <button onClick={() => { setMore(false); setDialog('settings'); }} className="min-h-[40px] rounded-lg bg-slate-900 px-2 text-left text-xs text-slate-200">⚙️ Einstellungen</button>
                <button onClick={() => { setMore(false); confirm('Spielstand löschen und neu beginnen?') && resetGame(); }} className="min-h-[40px] rounded-lg bg-slate-900 px-2 text-left text-xs text-rose-300">🗑 Neu beginnen</button>
              </div>}
            </div>
            <div className="hidden items-center gap-2 md:flex" data-testid="header-service">
              <Btn tone="ghost" size="sm" onClick={toMenu} aria-label="Hauptmenü" title="Hauptmenü" data-testid="to-menu">🏠</Btn>
              <Btn tone="ghost" size="sm" onClick={() => setDialog('saves')} aria-label="Spielstände" title="Spielstände">💾</Btn>
              <Btn tone="ghost" size="sm" onClick={() => setDialog('settings')} aria-label="Einstellungen" title="Einstellungen">⚙️</Btn>
              <Btn tone="ghost" size="sm" onClick={() => confirm('Spielstand löschen und neu beginnen?') && resetGame()}>Neu</Btn>
            </div>
          </div>
        </div>
        <nav className="mt-2 hidden flex-wrap gap-1 md:flex" aria-label="Hauptnavigation">
          {visibleSections.map((x) => <button key={x.id} onClick={() => goSection(x.id)} aria-current={curSection === x.id ? 'page' : undefined} data-testid={`nav-${x.id}`} className={`rounded-lg px-3 py-1.5 text-sm transition ${curSection === x.id ? 'bg-accent-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}>{x.icon} {x.label}{secBadge(x.id)}</button>)}
        </nav>
        {subTabs.length > 1 && <nav className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5" aria-label="Unterseiten" data-testid="subnav">
          {subTabs.map((s2) => { const meta = TABS.find((x) => x.id === s2)!; return <button key={s2} onClick={() => setTab(s2)} aria-current={tab === s2 ? 'page' : undefined} data-testid={`sub-${s2}`} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs ring-1 ${tab === s2 ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{meta.icon} {meta.label}{badge(s2)}</button>; })}
        </nav>}
      </header>
      <main>
        {tab === 'dash' && <DashboardView />}
        {tab === 'jobs' && <AuftraegeView />}
        {tab === 'events' && <EreignisseView />}
        {tab === 'staff' && <LagerPersonalView />}
        {tab === 'crew' && <MitarbeiterView />}
        {tab === 'store' && <LagerView />}
        {tab === 'office' && <BueroView />}
        {tab === 'cal' && <CalendarView />}
        {tab === 'plan' && <PlanView />}
        {tab === 'books' && <BuchhaltungView />}
        {tab === 'comms' && <CommsView />}
        {tab === 'train' && <WeiterbildungView />}
        {tab === 'market' && <MarktView />}
        {tab === 'firm' && <FirmaView />}
        {tab === 'fleet' && <FuhrparkView />}
        {tab === 'clients' && <KundenView />}
        {tab === 'gear' && <InventarView />}
        {tab === 'pack' && <LoadoutPanel />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Hauptnavigation mobil">
        <div className="mx-auto flex max-w-lg" data-testid="bottom-nav">
          {visibleSections.map((x) => (
            <button key={x.id} onClick={() => goSection(x.id)} data-testid={`nav-${x.id}`} className={`relative flex min-h-[46px] min-w-0 flex-1 flex-col items-center justify-center gap-px px-0.5 text-[0.5625rem] leading-tight ${curSection === x.id ? 'text-emerald-400' : 'text-slate-400'}`} aria-current={curSection === x.id ? 'page' : undefined}>
              <span className="text-base leading-none" aria-hidden>{x.icon}</span><span className="max-w-full truncate">{x.short}</span>
              {secBadge(x.id, 'absolute right-0.5 top-0.5')}
            </button>
          ))}
        </div>
      </nav>
      {dialogs}
    </div>
  );
}
