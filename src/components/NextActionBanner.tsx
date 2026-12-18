import { useGameStore, useGameMemo } from '../store/useGameStore';
import { tr, useLang } from '../i18n';
import { requestAdvance } from './StartGuard';
import { useUiStore } from '../store/useUiStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { guideNext, stageOf, tabVisible, trafficLights, type Light, type TrafficLight, STAGE_TEXT } from '../engine/guide';
import { Btn } from './ui';
import Hint from './Hint';

/** „Was jetzt?“ – führt durch Auftrag → Mitarbeiter → Bereitschaft → Tag starten. */
export function NextActionBanner() { useLang();
  const s = useGameStore(); const setTab = useUiStore((u) => u.setTab); const goPlan = useUiStore((u) => u.goPlan);
  const g = useGameMemo(s, () => guideNext(s));
  const act = () => { if (g.start) requestAdvance(1); else if (g.sub) goPlan(g.sub); else if (g.tab) setTab(g.tab); };
  return (
    <section data-tour="now" aria-label="Was jetzt?" className="rounded-xl border border-sky-700 bg-gradient-to-br from-sky-950 to-slate-900 p-3 sm:p-4">
      {g.urgent && (
        <div className="mb-3 flex flex-col gap-2 rounded-lg border border-rose-700 bg-rose-950/60 p-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm"><b>{g.urgent.icon} {tr(`Dringend:`)} {tr(g.urgent.title)}</b><div className="text-xs text-rose-100/80">{tr(g.urgent.text)}</div></div>
          {g.urgent.tab && <Btn size="sm" tone="danger" onClick={() => setTab(g.urgent!.tab!)}>{tr(g.urgent.cta ?? 'Öffnen')} →</Btn>}
        </div>
      )}
      <ol className="mb-3 flex flex-wrap items-center gap-1.5 text-[0.6875rem]" aria-label="Schritte">
        {g.steps.map((st, i) => { const cur = st.id === g.current; return (
          <li key={st.id} aria-current={cur ? 'step' : undefined} className={`flex max-w-full items-center gap-1 rounded-full px-2 py-1 ring-1 ${st.done ? 'bg-emerald-950 text-emerald-300 ring-emerald-800' : cur ? 'bg-sky-600 text-white ring-sky-400' : 'bg-slate-900 text-slate-400 ring-slate-700'}`}>
            <span className="grid h-4 w-4 place-items-center rounded-full bg-black/30 text-[0.625rem] font-bold">{st.done ? '✓' : i + 1}</span>{tr(st.label)}
          </li>
        ); })}
      </ol>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-base font-bold sm:text-lg">👉 {tr(g.title)}<Hint title={tr(`Was jetzt?`)} text={tr(`Dein nächster sinnvoller Schritt. Folge den vier Schritten, dann läuft die Schicht von selbst.`)} /></h2><p className="text-sm text-slate-300">{tr(g.text)}</p></div>
        <Btn size="lg" onClick={act} disabled={!!s.gameOver} className="shrink-0">{tr(g.cta)}</Btn>
      </div>
      <button type="button" className="mt-2 text-xs text-sky-300 underline" onClick={() => useSettingsStore.getState().set({ tutorial: 'RUN', tutorialStep: 0 })}>{tr(`❓ Rundgang starten`)}</button>
    </section>
  );
}

const DOT: Record<Light, { ring: string; bg: string; sym: string; word: string }> = {
  green: { ring: 'border-emerald-700', bg: 'bg-emerald-950/50', sym: '✔', word: 'gut' },
  amber: { ring: 'border-amber-600', bg: 'bg-amber-950/40', sym: '▲', word: 'Achtung' },
  red: { ring: 'border-rose-600', bg: 'bg-rose-950/50', sym: '✖', word: 'kritisch' },
};
function Lamp({ icon, title, hint, l, onGo, disabled }: { icon: string; title: string; hint: string; l: TrafficLight; onGo: () => void; disabled?: boolean }) {
  const d = DOT[l.tone];
  return (
    <div onClick={() => { if (!disabled) onGo(); }} className={`flex min-h-[76px] cursor-pointer flex-col items-start gap-0.5 rounded-xl border p-2.5 text-left ${d.ring} ${d.bg} ${disabled ? 'cursor-default' : ''}`}>
      <div className="flex w-full items-center justify-between text-xs text-slate-300"><span><span role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled} onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onGo(); } }} aria-label={`${title}: ${tr(d.word)}, ${l.value}. ${tr(l.detail)}`}>{icon} {title}</span><Hint title={title} text={hint} /></span><span className="grid h-5 w-5 place-items-center rounded-full bg-black/30 text-[0.6875rem] font-bold">{d.sym}</span></div>
      <div className="text-lg font-bold leading-tight">{l.value.replace(/ Tage$/, " " + tr("Tage")).replace(/^bereit$/, tr("bereit")).replace(/^frei$/, tr("frei")).replace(/ Hinweis\(e\)$/, " " + tr("Hinweis(e)"))}</div>
      <div className="line-clamp-2 text-[0.6875rem] text-slate-400">{tr(l.detail)}</div>
    </div>
  );
}
/** Drei Ampeln: Geld (Runway), Kunden (Zufriedenheit), Bereitschaft (Rucksack/Fahrzeug). */
export function TrafficLights() { useLang();
  const s = useGameStore(); const setTab = useUiStore((u) => u.setTab); const goPlan = useUiStore((u) => u.goPlan);
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const t = useGameMemo(s, () => trafficLights(s));
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Ampeln">
      <Lamp icon="💶" title={tr(`Geld`)} l={t.money} hint={tr(`Wie viele Tage deine Kasse bei laufenden Kosten reicht. Tippen öffnet die Buchhaltung.`)} onGo={() => setTab('books')} disabled={!tabVisible('books', stage)} />
      <Lamp icon="🤝" title={tr(`Kunden`)} l={t.clients} hint={tr(`Zufriedenheit deines schwächsten Kunden. Unter 45 % droht der Verlust.`)} onGo={() => setTab('jobs')} />
      <Lamp icon="🎒" title={tr(`Bereit`)} l={t.ready} hint={tr(`Sind Personal, Chemie, Schlüssel und Fahrzeug für den nächsten Tag bereit? Tippen öffnet die Prüfung.`)} onGo={() => goPlan('pack')} />
    </div>
  );
}
export const StageNote = ({ stage }: { stage: 1 | 2 | 3 }) => stage < 3 ? <p className="text-[0.6875rem] text-slate-500">🔓 {STAGE_TEXT[stage]} {tr(`Weitere Bereiche schalten sich mit den Tagen frei (Einstellungen → Spielhilfe).`)}</p> : null;
