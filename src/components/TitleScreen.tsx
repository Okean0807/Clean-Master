import { trN } from '../i18n';
import { SoundButton } from './AudioUi';
import { QUESTS } from '../data/scenarios';
import { LegacyHallButton } from './V158';
import { CharacterAvatar } from './CharacterAvatar';
import { useT } from '../i18n';
import { tr } from '../i18n';
import { LangSwitch } from './V135';
import NewGameModal from './NewGameModal';
import { resetTransientState } from '../store/freshGame';
import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { APP_VERSION } from '../data/appVersion';
import { MANUAL_SLOT_COUNT, dataOf, loadData, metaOf, readSlots, type SaveMeta } from '../store/saves';
import { MODE_INFO } from '../engine/hardcore';
import type { GameData } from '../types/state';
import Dialog from './Dialog';
import { LegalLinks } from './LegalModal';
import { eur } from './ui';

/** v1.72: vektorielles Logo – Schild (Türkis/Gold) mit Besen und Funken. */
export function Emblem({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Clean-Master" data-testid="title-emblem" style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.45))' }}>
      <defs>
        <linearGradient id="em-shield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2dd4bf" /><stop offset="1" stopColor="#0f766e" /></linearGradient>
        <linearGradient id="em-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset=".55" stopColor="#f59e0b" /><stop offset="1" stopColor="#b45309" /></linearGradient>
      </defs>
      <path d="M48 5 85 18v28c0 24-15 38-37 46C26 84 11 70 11 46V18Z" fill="url(#em-gold)" />
      <path d="M48 11 79 22v24c0 20-12 32-31 39C29 78 17 66 17 46V22Z" fill="url(#em-shield)" />
      <path d="M48 11 79 22v10L48 22 17 32V22Z" fill="#fff" opacity=".16" />
      <g transform="rotate(38 48 52)">
        <rect x="45.6" y="22" width="4.8" height="30" rx="2.4" fill="#fef3c7" />
        <path d="M37 52h22l5 20H32Z" fill="url(#em-gold)" stroke="#92400e" strokeWidth="1" strokeLinejoin="round" />
        <path d="M40 58v12M46 58v14M52 58v14M58 58v12" stroke="#92400e" strokeWidth="1.1" strokeLinecap="round" opacity=".7" />
      </g>
      <g fill="#fff"><path d="M30 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" /><path d="M67 40l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4Z" opacity=".9" /><circle cx="26" cy="56" r="1.6" opacity=".8" /><circle cx="71" cy="62" r="1.3" opacity=".7" /></g>
    </svg>
  );
}

const latest = (): { meta: SaveMeta; data: GameData; src: string } | null => {
  const st = useGameStore.getState();
  if (st.setup) { const d = dataOf(st); return { meta: metaOf(d), data: d, src: 'Laufendes Spiel' }; }
  const f = readSlots();
  const all = [f.auto ? { ...f.auto, src: 'Autosave' } : null, ...f.slots.map((x, i) => x ? { ...x, src: `Slot ${i + 1}` } : null)].filter(Boolean) as { meta: SaveMeta; data: GameData; src: string }[];
  all.sort((a, b) => b.meta.savedAt.localeCompare(a.meta.savedAt));
  return all[0] ?? null;
};

export function HelpDialog() {
  const setDialog = useUiStore((s) => s.setDialog);
  return (
    <Dialog title={tr(`Hilfe & Über das Spiel`)} onClose={() => setDialog(null)} wide>
      <div className="space-y-4 text-sm text-slate-300">
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Ziel`)}</h3><p>{tr(`Du führst einen Gebäudereinigungs-Betrieb: Aufträge gewinnen, Team und Material planen, Schichten fahren und dabei Kasse, Ruf und Betriebsklima im Gleichgewicht halten.`)}</p></section>
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Steuerung`)}</h3><ul className="list-disc space-y-1 pl-5"><li>{tr(`Karte „Nächster Schritt“ in der Übersicht zeigt, was jetzt sinnvoll ist.`)}</li><li>{tr(`Zeit läuft nur auf Knopfdruck (Schicht / Tag / Woche); bei Risiken warnt der Start-Wächter.`)}</li><li>{tr(`Spielstände: Autosave + {n} Slots, JSON-Export/-Import. Einstellungen: Schrift, Theme, Spielhilfe.`, { n: MANUAL_SLOT_COUNT })}</li></ul></section>
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Spielmodi`)}</h3><ul className="space-y-1">{Object.values(MODE_INFO).map((m) => <li key={m.label}><span aria-hidden>{m.icon}</span> <b>{m.label}</b> – {m.short}</li>)}{Object.values(QUESTS).map((q) => <li key={q.id}><span aria-hidden>{q.icon}</span> <b>{tr(q.title)}</b> – {trN(q.days, 'Tage')}, {trN(q.goals.length, 'Ziele')}</li>)}<li>🌱 <b>{tr(`Freie Wahl`)}</b> {tr(`– eigener Betrieb ohne Vorgaben.`)}</li></ul></section>
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Mechaniken`)}</h3><p>{tr(`Raum-Modell mit Vier-Farben-System (Kreuzkontamination), Tuch-/Zonenwechsel, Chemie-pH, Geräte & Verschleiß, Inventar-Markt mit Herstellern und Innovationen, Fuhrpark & Crews, Behörden, Betriebsrat, Steuern (Kleinunternehmer/Regel) und eine lebendige Konkurrenz.`)}</p></section>
        <p className="text-xs text-slate-500">{tr(`Version`)} {APP_VERSION} {tr(`· Spielstand wird lokal im Browser gespeichert.`)}</p>
      </div>
    </Dialog>
  );
}

const GLASS = 'border border-white/15 bg-[rgba(15,23,42,.7)] backdrop-blur-md';
const MENU: { id: string; icon: string; label: string; testid: string }[] = [
  { id: 'saves', icon: '💾', label: 'Laden / Spielstände', testid: 'title-saves' },
  { id: 'hall', icon: '🏛', label: 'Ruhmeshalle', testid: 'legacy-open' },
  { id: 'settings', icon: '⚙️', label: 'Einstellungen', testid: 'title-settings' },
  { id: 'help', icon: '❓', label: 'Hilfe & Info', testid: 'title-help' },
];

/** v1.72: Titelbildschirm mit Key Art (picture mobil/Desktop), Glas-Karten, Weiterspielen-Heldenkarte und 2×2-Menü. */
export default function TitleScreen() {
  const t = useT();
  const setScreen = useUiStore((s) => s.setScreen);
  const setDialog = useUiStore((s) => s.setDialog);
  const hasGame = useGameStore((s) => !!s.setup);
  const resetGame = useGameStore((s) => s.resetGame);
  const dialog = useUiStore((s) => s.dialog);
  const last = useMemo(latest, [hasGame, dialog]); // eslint-disable-line react-hooks/exhaustive-deps
  const cont = () => {
    if (!last) return;
    if (!hasGame) { const r = loadData(last.data); if (!r.ok) return; } else setScreen('game');
  };
  const [askNew, setAskNew] = useState(false);
  const begin = () => { setAskNew(false); if (hasGame) resetGame(); resetTransientState(); setScreen('game'); };
  const oldGame = (): GameData | null => (hasGame ? dataOf(useGameStore.getState()) : readSlots().auto?.data ?? null);
  const fresh = () => { const g = oldGame(); if (g?.setup && (hasGame || readSlots().slots.every(Boolean))) setAskNew(true); else begin(); };
  const modeLabel = last?.data.mode ? `${MODE_INFO[last.data.mode.id].icon} ${MODE_INFO[last.data.mode.id].label}` : '🌱 Freie Wahl';
  const founder = last?.data.setup?.founderName ?? last?.meta.company ?? '';
  const menuBtn = 'flex min-h-[64px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-center text-[0.8125rem] font-medium leading-tight text-[#f1f5f9] hover:bg-white/10 active:scale-[.98] ' + GLASS;
  return (
    <div className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-[#0f172a] text-[#f1f5f9] pb-safe">
      {askNew && oldGame()?.setup && <NewGameModal game={oldGame() as GameData} onProceed={begin} onCancel={() => setAskNew(false)} />}
      <picture className="pointer-events-none absolute inset-0 -z-20" aria-hidden>
        <source media="(min-width: 768px)" srcSet="/assets/title/hero_desktop.webp" />
        <img src="/assets/title/hero_mobile.webp" alt="" width={720} height={1280} decoding="async" {...{ fetchpriority: "high" }} className="h-full w-full object-cover object-top" data-testid="title-hero" />
      </picture>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent from-[18%] via-[#0f172a]/80 via-[48%] to-[#0f172a] to-[72%]" aria-hidden />
      <header className="relative z-10 flex items-center justify-end gap-2 px-3 pt-3">
        <LangSwitch pill />
        <SoundButton glass />
      </header>
      <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col px-4 pb-3 text-center">
        <div className="mt-1 flex flex-col items-center">
          <Emblem size={64} />
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white" style={{ textShadow: '0 2px 14px rgba(15,23,42,.85)' }}>{tr(`Clean-Master`)}</h1>
          <p className="mt-0.5 text-sm text-[#f1f5f9]" style={{ textShadow: '0 1px 8px rgba(15,23,42,.9)' }}>{t('Das Gebäudereinigungs-Business-Spiel')}</p>
          <span className="mt-1.5 rounded-full border border-white/20 bg-[rgba(15,23,42,.55)] px-2.5 py-0.5 text-[0.6875rem] text-[#e2e8f0] backdrop-blur-md" data-testid="title-version">v{APP_VERSION}</span>
        </div>
        <nav className="mt-auto flex flex-col gap-2.5 pt-5" aria-label={tr(`Hauptmenü`)}>
          {last && (
            <section className={`rounded-2xl p-3 text-left ${GLASS} !bg-[rgba(15,23,42,.78)]`} data-testid="title-summary" aria-label={tr(`Weiterspielen`)}>
              <div className="flex items-center gap-3">
                <CharacterAvatar seed={founder} name={founder} age={34} face={last.data.founderFace} role="OWNER" size={56} pin={false} label={founder} />
                <div className="min-w-0 flex-1">
                  <div className="break-words text-base font-bold leading-tight text-white">{last.meta.company}</div>
                  <div className="break-words text-xs text-[#cbd5e1]">{modeLabel} {tr(`· Tag`)} {last.meta.day} · <span className="text-[#94a3b8]">{/^Slot \d+$/.test(last.src) ? `${tr(`Slot`)} ${last.src.slice(5)}` : tr(last.src)}</span></div>
                  <div className={`text-lg font-bold tabular-nums ${last.meta.cash < 0 ? 'text-[#fb7185]' : 'text-[#34d399]'}`}>{eur(last.meta.cash)}</div>
                </div>
              </div>
              <button type="button" onClick={cont} className="mt-2.5 min-h-[48px] w-full rounded-xl bg-gradient-to-b from-[#34d399] to-[#059669] text-base font-bold text-white shadow-lg shadow-emerald-900/40 active:scale-[.98]" data-testid="title-continue">▶ {t('Weiterspielen')}</button>
            </section>
          )}
          <button type="button" onClick={fresh} data-testid="title-new" className={`min-h-[48px] w-full rounded-xl text-base font-bold active:scale-[.98] ${last ? `${GLASS} text-white hover:bg-white/10` : 'bg-gradient-to-b from-[#34d399] to-[#059669] text-white shadow-lg shadow-emerald-900/40'}`}>✨ {t('Neues Spiel')}</button>
          <div className="grid grid-cols-2 gap-2.5">
            {MENU.map((m) => m.id === 'hall'
              ? <LegacyHallButton key={m.id} className={menuBtn} custom={<><span className="text-xl" aria-hidden>{m.icon}</span><span>{tr(m.label)}</span></>} />
              : <button key={m.id} type="button" className={menuBtn} data-testid={m.testid} onClick={() => setDialog(m.id as 'saves' | 'settings' | 'help')}><span className="text-xl" aria-hidden>{m.icon}</span><span>{t(m.label)}</span></button>)}
          </div>
        </nav>
        <footer className="mt-3 space-y-1.5 pb-14 sm:pb-2">
          <p className="text-[0.6875rem] leading-snug text-[#cbd5e1]" data-testid="privacy-note">{t('🔒 Keine Datenspeicherung: Clean-Master läuft komplett in deinem Browser. Spielstände bleiben nur lokal auf deinem Gerät.')}</p>
          <LegalLinks hideFeedback className="[&_*]:!text-[#cbd5e1]" />
        </footer>
      </main>
    </div>
  );
}
