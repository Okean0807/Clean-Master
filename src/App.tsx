import { AnnualDialog, ExitDialog, QuestEndDialog } from './components/V158';
import ClockChip from './components/ClockChip';
import { AudioDirector, SoundButton } from './components/AudioUi';
import ClockDriver from './components/ClockDriver';
import { ConfirmHost } from './components/ConfirmModal';
import { PurchaseHost } from './components/PurchaseConfirm';
import { ModeEndDialog } from './components/ModeCard';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { usePortraitPool } from './components/usePortraitPool';
import { useUiStore, type PageId, type TabId } from './store/useUiStore';
import { installNavHistory, navBack, resetNav, useNavStore } from './store/navHistory';
import DashboardView from './components/DashboardView';
import { useShallow } from 'zustand/react/shallow';
import { useT, tr, nf } from './i18n';
import { Sprite, SECTION_SPRITE } from './components/Sprite';
import { repBiz, repPrivate, starsOf } from './engine/reputation2';
import { BackofficeCard, GermanyPanel, LegalCard } from './components/V135';
import Tip from './components/Tip';
import { fmtDate } from './engine/realCalendar';
import { stageOf, tabVisible } from './engine/guide';
import { useSettingsStore } from './store/useSettingsStore';
import TitleScreen, { HelpDialog } from './components/TitleScreen';
import StartGuardDialog from './components/StartGuard';
import Toaster from './components/Toaster';
import PlanHintHost from './components/PlanHintHost';
import { UndoBar } from './components/UndoBar';
import TutorialOverlay from './components/TutorialOverlay';
import { startAutosave } from './store/saves';
import SaveBadge from './components/SaveBadge';
import { DAYS_PER_MONTH } from './engine/simulation';
import { requestAdvance } from './components/StartGuard';
import { BackArrow, Btn, eur } from './components/ui';
const RunEndDialog = lazy(() => import('./components/RunEndDialog'));
const DaySummaryModal = lazy(() => import('./components/DaySummaryModal'));
const LoadoutPanel = lazy(() => import('./components/LoadoutPanel'));
import FeedbackFab from './components/FeedbackFab';
const FeedbackDialog = lazy(() => import('./components/FeedbackDialog'));
const LegalModal = lazy(() => import('./components/LegalModal'));
const SavesDialog = lazy(() => import('./components/SavesDialog'));
const SettingsDialog = lazy(() => import('./components/SettingsDialog'));
const MitarbeiterView = lazy(() => import('./components/MitarbeiterView'));
const CommsView = lazy(() => import('./components/CommsView'));
const BuchhaltungView = lazy(() => import('./components/BuchhaltungView'));
const EreignisseView = lazy(() => import('./components/EreignisseView'));
const LagerView = lazy(() => import('./components/LagerView'));
const LagerPersonalView = lazy(() => import('./components/LagerPersonalView'));
const AuftraegeView = lazy(() => import('./components/AuftraegeView'));
const KundenView = lazy(() => import('./components/KundenView'));
const TeamsView = lazy(() => import('./components/TeamsView').then((m) => ({ default: m.TeamsView })));
const FuhrparkView = lazy(() => import('./components/FuhrparkView'));
const InventarView = lazy(() => import('./components/InventarView'));
const CalendarView = lazy(() => import('./components/CalendarView'));
const MenuView = lazy(() => import('./components/MenuView'));
const AdminView = lazy(() => import('./components/AdminView'));
const AusbildungView = lazy(() => import('./components/AusbildungView'));
const WeiterbildungView = lazy(() => import('./components/WeiterbildungView'));
const PlanView = lazy(() => import('./components/PlanView'));
const StartWizard = lazy(() => import('./components/StartWizard'));
const GrossmarktView = lazy(() => import('./components/GrossmarktView'));

const TABS: { id: PageId; icon: string; label: string }[] = [
  { id: 'dash', icon: '📊', label: 'Heute' },
  { id: 'cal', icon: '📆', label: 'Kalender' },
  { id: 'events', icon: '⚖️', label: 'Ereignisse' },
  { id: 'offers', icon: '📣', label: 'Angebote' },
  { id: 'comms', icon: '💬', label: 'Nachrichten' },
  { id: 'books', icon: '🧾', label: 'Finanzen' },
  { id: 'admin', icon: '🏛', label: 'Verwaltung' },
  { id: 'clients', icon: '🤝', label: 'Kunden & Objekte' },
  { id: 'jobs', icon: '📋', label: 'Verträge & Tagesablauf' },
  { id: 'buy_chem', icon: '🧴', label: 'Reinigungsmittel' },
  { id: 'buy_gear', icon: '🧽', label: 'Inventar & Leitern' },
  { id: 'buy_tech', icon: '🔌', label: 'Elektrogeräte & Kits' },
  { id: 'buy_car', icon: '🚗', label: 'Autos' },
  { id: 'buy_market', icon: '🏪', label: 'Großmarkt' },
  { id: 'st_chem', icon: '🧴', label: 'Reinigungsmittel' },
  { id: 'st_gear', icon: '🧽', label: 'Inventar & Leitern' },
  { id: 'st_tech', icon: '🔌', label: 'Elektrogeräte & Kits' },
  { id: 'st_fleet', icon: '🚐', label: 'Fuhrpark' },
  { id: 'pack', icon: '🎒', label: 'Beladung' },
  { id: 'crew', icon: '👥', label: 'Team' },
  { id: 'staff', icon: '👷', label: 'Bewerbungen & Markt' },
  { id: 'ausb', icon: '🎓', label: 'Ausbildung' },
  { id: 'teams', icon: '🧑‍🤝‍🧑', label: 'Teams' },
  { id: 'train', icon: '🎓', label: 'Weiterbildung' },
  { id: 'plan', icon: '🗺', label: 'Stadtplan' },
  { id: 'menu', icon: '☰', label: 'Menü' },
];
import { SECTIONS, sectionOf, type SectionId } from './engine/nav';

/** Scrollt so, dass der Oberrand von `el` vollständig unter der klebenden Kopfzeile liegt (reale Höhe + 12 px). */
function scrollBelowTopbar(el: Element): void {
  const hb = document.querySelector('header.topbar')?.getBoundingClientRect().bottom ?? 0;
  window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - hb - 12), behavior: 'smooth' });
}
export default function App() {
  const t = useT();
  usePortraitPool();
  const setup = useGameStore((s) => s.setup);
  const hqId = useGameStore((s) => s.hq?.hqDistrictId ?? '');
  const repState = useGameStore(useShallow((s) => ({ reputation: s.reputation, repPrivOff: s.repPrivOff, repBizOff: s.repBizOff })));
  const pendingEvents = useGameStore((s) => s.events.length);
  const pendingCounters = useGameStore((s) => (s.counters ?? []).length);
  const asks = useGameStore((s) => (s.comms?.inbox ?? []).filter((m) => m.actions.length > 0).length);
  const urgentAsks = useGameStore((s) => (s.comms?.inbox ?? []).filter((m) => m.actions.length > 0 && m.expiresDay !== undefined && m.expiresDay - s.day <= 1).length);
  const trainActive = useGameStore((s) => (s.training ?? []).length + (s.comms?.inbox ?? []).filter((m) => m.kind === 'TRAIN_REQ').length);
  const urgentEvents = useGameStore((s) => s.events.filter((e) => e.expiresDay - s.day <= 1).length);
  const cash = useGameStore((s) => s.cash);
  const day = useGameStore((s) => s.day);
  const gameOver = useGameStore((s) => !!s.gameOver);
  const tab = useUiStore((s) => s.tab);
  const setTab = useUiStore((s) => s.setTab);
  const dialog = useUiStore((s) => s.dialog);
  const screen = useUiStore((s) => s.screen);
  const navDepth = useNavStore((s) => s.depth); const goAdmin = useUiStore((s) => s.goAdmin);
  useEffect(() => { installNavHistory(); }, []);
  useEffect(() => { if (screen === 'game') resetNav(); }, [screen]);
  const setScreen = useUiStore((s) => s.setScreen);
  const guidance = useSettingsStore((x) => x.guidance);
  const stage = stageOf(day, guidance);
  const extra: TabId[] = [...(asks > 0 ? (['comms'] as TabId[]) : []), ...(trainActive > 0 ? (['train'] as TabId[]) : [])];
  const visible = (id: TabId) => tabVisible(id, stage, pendingEvents > 0, extra);
  const lastSub = useRef<Partial<Record<SectionId, PageId>>>({});
  const curSection = sectionOf(tab); lastSub.current[curSection] = tab;
  const visibleSections = SECTIONS.filter((x) => x.subs.some(visible));
  const goSection = (id: SectionId) => { const sec = SECTIONS.find((x) => x.id === id)!; const remembered = lastSub.current[id]; const target = remembered && visible(remembered) ? remembered : sec.subs.find(visible); if (target) setTab(target); };
  const subTabs = SECTIONS.find((x) => x.id === curSection)!.subs.filter(visible);
  useEffect(() => { if (setup && !tabVisible(tab, stage, pendingEvents > 0, extra)) setTab('dash'); }, [setup, tab, stage, pendingEvents, asks, trainActive, setTab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => startAutosave(), []);
  const dialogs = <Suspense fallback={null}><ClockDriver />{dialog === 'settings' && <SettingsDialog />}{dialog === 'saves' && <SavesDialog />}{dialog === 'help' && <HelpDialog />}<LegalModal /><FeedbackDialog /><FeedbackFab /><StartGuardDialog /><ConfirmHost /><PurchaseHost /><DaySummaryModal />{screen !== 'title' && <><RunEndDialog /><ExitDialog /><QuestEndDialog /><AnnualDialog /></>}<TutorialOverlay />{screen !== 'title' && <ModeEndDialog />}<div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-[66] flex flex-col items-center gap-2 px-3 sm:bottom-4" data-testid="notice-stack"><Toaster /><PlanHintHost />{screen !== 'title' && <UndoBar />}</div></Suspense>;
  if (screen === 'title') return <><AudioDirector /><TitleScreen />{dialogs}</>;
  if (!setup) return <><div className="mx-auto max-w-3xl px-3 pt-3"><Btn tone="ghost" size="md" className="!ring-2 !ring-sky-600 font-semibold" onClick={() => setScreen('title')}><BackArrow /> {tr('Hauptmenü')}</Btn></div><Suspense fallback={<div className="p-6 text-center text-sm text-slate-500">…</div>}><StartWizard /></Suspense>{dialogs}</>;
  const hqDistrictName = setup.districts.find((d) => d.id === hqId)?.name ?? '';
  const badge = (id: PageId) => id === 'offers' && pendingCounters > 0 ? <span className="ml-1 rounded-full bg-violet-600 px-1.5 text-[0.625rem] font-bold text-white" title="Gegenangebote">{pendingCounters}</span> : (id === 'events' && pendingEvents > 0 ? <span className={`ml-1 rounded-full px-1.5 text-[0.625rem] font-bold text-white ${urgentEvents ? 'bg-rose-600' : 'bg-amber-600'}`}>{pendingEvents}</span> : (id === 'comms' && asks > 0 ? <span className={`ml-1 rounded-full px-1.5 text-[0.625rem] font-bold text-white ${urgentAsks ? 'bg-rose-600' : 'bg-violet-600'}`} title="Offene Anfragen">{asks}</span> : null));
  const secBadge = (id: SectionId, cls = 'ml-1') => {
    const n = id === 'buero' ? pendingEvents + asks + pendingCounters : 0; if (!n) return null;
    const hot = urgentEvents > 0 || urgentAsks > 0;
    return <span className={`${cls} rounded-full px-1.5 text-[0.625rem] font-bold text-white ${hot ? 'bg-rose-600' : 'bg-amber-600'}`} data-testid={`badge-${id}`}>{n}</span>;
  };
  return (
    <div className="mx-auto min-h-screen max-w-7xl px-3 pb-safe pt-3 sm:px-4"><AudioDirector />
      <header className="topbar sticky top-0 z-30 -mx-3 mb-4 border-b border-slate-800 bg-slate-950/90 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="min-w-0 basis-full min-[430px]:basis-auto">
            <div className="flex items-center gap-1.5">{navDepth > 0 && <button type="button" className="inline-flex h-[42px] w-[42px] shrink-0 select-none items-center justify-center rounded-xl bg-slate-800 text-slate-100 active:scale-95" style={{ border: "2px solid #0284c7", boxShadow: "0 3px 8px rgba(2,132,199,.35)" }} aria-label={tr('Zurück')} title={tr('Zurück')} data-testid="nav-back" onClick={() => navBack()}><BackArrow /></button>}<h1 className="min-w-0 truncate text-base font-bold sm:text-lg">🧹 {setup.companyName}</h1><SoundButton className="ml-auto" /><SaveBadge /></div>
            <div className="truncate text-[0.6875rem] text-slate-400"><span data-testid="topbar-place" title={tr("Firmensitz: Stadtteil, Stadt")}>{hqDistrictName ? `${hqDistrictName}, ` : ''}{setup.cityName}</span> · <span data-testid="topbar-date">{fmtDate(day)}</span> · {tr('Tag {n} · Abschluss in {d} T', { n: day + 1, d: DAYS_PER_MONTH - (day % DAYS_PER_MONTH) })}</div>
          </div>
          <button type="button" onClick={() => { setTab('books'); window.setTimeout(() => { const t = document.querySelector('[data-testid="cash-forecast"],[data-testid="fixkosten"]'); if (t) scrollBelowTopbar(t); }, 80); }} className={`select-none flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-0.5 text-sm font-bold ring-1 ring-inset ${cash < 0 ? 'bg-rose-950 text-rose-300 ring-rose-800' : 'bg-slate-900 text-emerald-300 ring-slate-700'}`} title={t("Kasse")} data-testid="topbar-cash"><Sprite name="kasse" size={26} fallback="💶" />{eur(cash)}</button>
          <button type="button" onClick={() => { goAdmin('mkt'); window.setTimeout(() => { const el = document.getElementById('rep-card'); if (el) { scrollBelowTopbar(el); el.classList.add('rep-flash'); window.setTimeout(() => el.classList.remove('rep-flash'), 1300); } }, 150); }} title={`${t("Firmenruf / Bewertung (1,0 – 5,0 ★)")}: ${t("Privatkunden")} ★ ${nf(starsOf(repPrivate(repState)), 1)} · ${t("Gewerbe")} ${Math.round(repBiz(repState))} %`} className="select-none flex items-center gap-1 whitespace-nowrap rounded-xl bg-slate-900 px-2 py-0.5 text-sm font-bold text-amber-300 ring-1 ring-inset ring-slate-700" data-testid="topbar-rep"><Sprite name="ruf" size={26} fallback="⭐" />★ {nf(starsOf(repPrivate(repState)), 1)}<span className="hidden text-xs font-semibold text-slate-400 sm:inline">· {Math.round(repBiz(repState))} %</span></button>
          <ClockChip />
          <button type="button" data-testid="next-day" onClick={() => requestAdvance(1)} disabled={gameOver} title={tr("Nächster Tag: alle Einsätze des Tages laufen, dann beginnt Tag + 1")} className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-40">▶ <span className="hidden min-[430px]:inline">{tr('Nächster')} </span>{tr('Tag')}</button>
        </div>
        {subTabs.length > 1 && <nav className="mt-1.5 flex flex-wrap gap-1 pb-0.5" aria-label="Unterseiten" data-testid="subnav">
          {subTabs.map((s2) => { const meta = TABS.find((x) => x.id === s2)!; return <button key={s2} onClick={() => setTab(s2)} aria-current={tab === s2 ? 'page' : undefined} data-testid={`sub-${s2}`} className={`max-w-full shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs ring-1 ${tab === s2 ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{meta.icon} {t(meta.label)}{badge(s2)}</button>; })}
        </nav>}
      </header>
      <main>
        <Suspense fallback={<div className="p-6 text-center text-sm text-slate-500" data-testid="lazy-fallback">…</div>}>
        {tab === 'dash' && <DashboardView />}
        {tab === 'cal' && <CalendarView />}
        {tab === 'events' && <EreignisseView />}
        {tab === 'offers' && <AuftraegeView part="offers" />}
        {tab === 'comms' && <CommsView />}
        {tab === 'books' && <BuchhaltungView />}
        {tab === 'admin' && <AdminView />}
        {tab === 'clients' && <KundenView />}
        {tab === 'jobs' && <><LegalCard /><AuftraegeView part="contracts" /></>}
        {tab === 'buy_chem' && <LagerView part="chem-buy" />}
        {tab === 'buy_gear' && <InventarView part="buy" />}
        {tab === 'buy_tech' && <LagerView part="tech-buy" />}
        {tab === 'buy_car' && <FuhrparkView part="buy" />}
        {tab === 'buy_market' && <GrossmarktView />}
        {tab === 'st_chem' && <LagerView part="chem-stock" />}
        {tab === 'st_gear' && <InventarView part="stock" />}
        {tab === 'st_tech' && <LagerView part="tech-stock" />}
        {tab === 'st_fleet' && <FuhrparkView part="stock" />}
        {tab === 'pack' && <LoadoutPanel />}
        {tab === 'crew' && <><MitarbeiterView /><div className="mt-3"><BackofficeCard /></div></>}
        {tab === 'staff' && <LagerPersonalView />}
        {tab === 'teams' && <TeamsView />}
        {tab === 'ausb' && <AusbildungView />}
        {tab === 'train' && <WeiterbildungView />}
        {tab === 'plan' && <GermanyPanel><PlanView /></GermanyPanel>}
        {tab === 'menu' && <MenuView />}
      
        </Suspense>
      </main>
      <nav className="folder-bar fixed inset-x-0 bottom-0 z-40 border-t border-slate-700 bg-slate-900 pb-[env(safe-area-inset-bottom)]" aria-label="Hauptnavigation">
        <div className="mx-auto flex max-w-7xl items-end px-1 sm:px-4" data-testid="folder-tabs" role="tablist">
          {visibleSections.map((x, k) => {
            const on = curSection === x.id;
            return (
              <button key={x.id} role="tab" aria-selected={on} aria-current={on ? 'page' : undefined} onClick={() => goSection(x.id)} data-testid={`nav-${x.id}`}
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 9px) 100%, 9px 100%)' }}
                className={`folder-tab relative flex min-w-0 flex-1 flex-col items-center justify-center px-1.5 leading-tight transition-colors ${k > 0 ? '-ml-2' : ''} ${on ? 'z-10 -mt-px h-[58px] bg-slate-950 text-emerald-300' : 'h-[50px] bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                {on && <span className="tab-line absolute inset-x-3 top-0 h-0.5 rounded-b bg-emerald-400" aria-hidden />}
                <Sprite name={SECTION_SPRITE[x.id]} size={on ? 32 : 28} fallback={x.icon} />
                <span className="max-w-full truncate text-[0.5625rem] font-medium tracking-tight sm:text-xs">{t(x.label)}</span>
                {secBadge(x.id, 'absolute right-1.5 top-0.5')}
              </button>
            );
          })}
        </div>
      </nav>
      {dialogs}
    </div>
  );
}
