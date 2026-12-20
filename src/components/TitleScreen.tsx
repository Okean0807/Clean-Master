import { SoundButton } from './AudioUi';
import { QUESTS } from '../data/scenarios';
import { LegacyHallButton } from './V158';
import { useT } from '../i18n';
import { tr } from '../i18n';
import { LangSwitch } from './V135';
import NewGameModal from './NewGameModal';
import { resetTransientState } from '../store/freshGame';
import { HallOfFame } from './ModeCard';
import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { APP_VERSION } from '../data/appVersion';
import { dataOf, loadData, metaOf, readSlots, type SaveMeta } from '../store/saves';
import { MODE_INFO } from '../engine/hardcore';
import type { GameData } from '../types/state';
import Dialog from './Dialog';
import { LegalLinks } from './LegalModal';
import { Btn, eur } from './ui';

/** Hintergrund: Stadtsilhouette, Reinigungswagen, Blasen – reines SVG, folgt dem Theme über currentColor/CSS-Variablen. */
function Scene() {
  return (
    <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] w-full text-accent-500" viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="ts-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0.18" /><stop offset="1" stopColor="currentColor" stopOpacity="0.02" /></linearGradient></defs>
      <g fill="url(#ts-fade)" stroke="currentColor" strokeOpacity="0.35">
        {[[20, 150, 60], [90, 100, 70], [170, 130, 50], [230, 70, 80], [320, 120, 60], [390, 90, 70], [470, 140, 55], [535, 60, 85], [630, 110, 60], [700, 135, 70]].map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={300 - y} rx="3" />)}
      </g>
      <g fill="currentColor" fillOpacity="0.35">
        {[[40, 170], [55, 190], [110, 125], [125, 150], [250, 95], [270, 120], [555, 85], [575, 110], [650, 135], [720, 160]].map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="10" rx="1" />)}
      </g>
      <g stroke="currentColor" strokeOpacity="0.5" fill="none" strokeWidth="2">
        <circle cx="130" cy="60" r="10" /><circle cx="155" cy="35" r="6" /><circle cx="640" cy="50" r="12" /><circle cx="670" cy="75" r="5" /><circle cx="400" cy="40" r="8" />
      </g>
      <rect x="0" y="262" width="800" height="38" fill="currentColor" fillOpacity="0.12" />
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
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Steuerung`)}</h3><ul className="list-disc space-y-1 pl-5"><li>{tr(`Karte „Nächster Schritt“ in der Übersicht zeigt, was jetzt sinnvoll ist.`)}</li><li>{tr(`Zeit läuft nur auf Knopfdruck (Schicht / Tag / Woche); bei Risiken warnt der Start-Wächter.`)}</li><li>{tr(`Spielstände: Autosave + 4 Slots, JSON-Export/-Import. Einstellungen: Schrift, Theme, Spielhilfe.`)}</li></ul></section>
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Spielmodi`)}</h3><ul className="space-y-1">{Object.values(MODE_INFO).map((m) => <li key={m.label}><span aria-hidden>{m.icon}</span> <b>{m.label}</b> – {m.short}</li>)}{Object.values(QUESTS).map((q) => <li key={q.id}><span aria-hidden>{q.icon}</span> <b>{tr(q.title)}</b> – {q.days} {tr(`Tage`)}, {q.goals.length} {tr(`Ziele`)}</li>)}<li>🌱 <b>{tr(`Freie Wahl`)}</b> {tr(`– eigener Betrieb ohne Vorgaben.`)}</li></ul></section>
        <section><h3 className="mb-1 font-semibold text-slate-100">{tr(`Mechaniken`)}</h3><p>{tr(`Raum-Modell mit Vier-Farben-System (Kreuzkontamination), Tuch-/Zonenwechsel, Chemie-pH, Geräte & Verschleiß, Inventar-Markt mit Herstellern und Innovationen, Fuhrpark & Crews, Behörden, Betriebsrat, Steuern (Kleinunternehmer/Regel) und eine lebendige Konkurrenz.`)}</p></section>
        <p className="text-xs text-slate-500">{tr(`Version`)} {APP_VERSION} {tr(`· Spielstand wird lokal im Browser gespeichert.`)}</p>
      </div>
    </Dialog>
  );
}

/** Klassischer Startbildschirm: Weiterspielen, Neues Spiel, Laden, Einstellungen, Hilfe. */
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
  const fresh = () => { if (hasGame) setAskNew(true); else begin(); };
  const modeLabel = last?.data.mode ? `${MODE_INFO[last.data.mode.id].icon} ${MODE_INFO[last.data.mode.id].label}` : '🌱 Freie Wahl';
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-safe">
      {askNew && <NewGameModal game={dataOf(useGameStore.getState())} onProceed={begin} onCancel={() => setAskNew(false)} />}
      <Scene />
      <main className="relative z-10 w-full max-w-sm text-center">
        <div className="absolute right-3 top-3"><SoundButton /></div><div className="text-6xl" aria-hidden>🧹</div>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{tr(`Clean-Master`)}</h1>
        <p className="mt-1 text-sm text-slate-400">{t('Das Gebäudereinigungs-Business-Spiel')} · v{APP_VERSION}</p>
        <nav className="mt-8 flex flex-col gap-2.5" aria-label={tr(`Hauptmenü`)}>
          {last && (
            <div>
              <Btn size="lg" onClick={cont} className="w-full" data-testid="title-continue">▶ {t('Weiterspielen')}</Btn>
              <div className="mt-1.5 rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs text-slate-400" data-testid="title-summary">
                <b className="text-slate-200">{last.meta.company}</b> · {modeLabel} {tr(`· Tag`)} {last.meta.day} · <span className={last.meta.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}>{eur(last.meta.cash)}</span> <span className="text-slate-500">({last.src})</span>
              </div>
            </div>
          )}
          <Btn size="lg" tone={last ? 'ghost' : 'primary'} onClick={fresh} className="w-full" data-testid="title-new">✨ {t('Neues Spiel')}</Btn>
          <Btn size="lg" tone="ghost" onClick={() => setDialog('saves')} className="w-full" data-testid="title-saves">💾 {t('Laden / Spielstände')}</Btn>
          <LegacyHallButton className="w-full !min-h-[48px] !text-base" />
          <Btn size="lg" tone="ghost" onClick={() => setDialog('settings')} className="w-full" data-testid="title-settings">⚙️ {t('Einstellungen')}</Btn>
          <Btn size="lg" tone="ghost" onClick={() => setDialog('help')} className="w-full" data-testid="title-help">❓ {t('Hilfe & Info')}</Btn>
          <LangSwitch compact />
          <HallOfFame />
          <p className="rounded-lg bg-slate-900/60 px-3 py-2 text-[11px] leading-snug text-slate-400 break-words" data-testid="privacy-note">{t('🔒 Keine Datenspeicherung: Clean-Master läuft komplett in deinem Browser. Es gibt kein Konto, kein Tracking und keine Analyse — Spielstände bleiben nur lokal auf deinem Gerät. Bei mir kommt nichts an.')}</p>
          <LegalLinks className="pt-2" />
        </nav>
      </main>
    </div>
  );
}
