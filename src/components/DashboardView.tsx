import Tip from './Tip';
import { RepPair } from './V135';
import { useT, tr } from '../i18n';
import { repBiz, repPrivate, starsOf } from '../engine/reputation2';
import { WEATHER_HELP } from '../engine/explain';
import { ModeCard } from './ModeCard';
import { QuestCard } from './V158';
import { notify } from '../store/notify';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import { requestAdvance } from './StartGuard';
import GoalsCard from './GoalsCard';
import MarketNews from './MarketNews';
import { useUiStore } from '../store/useUiStore';
import { DAYS_PER_MONTH, weekday } from '../engine/simulation';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { scenarioGoal } from '../engine/scenarios';
import { nextActions, runway } from '../engine/insights';
import { NextActionBanner, StageNote, TrafficLights } from './NextActionBanner';
import { stageOf } from '../engine/guide';
import { useSettingsStore } from '../store/useSettingsStore';
import Hint from './Hint';
import { SummaryCard, SeasonCard, ChallengeCard, RetroCard } from './Dynamics';
import { Bar, Btn, Card, Empty, StatusBadge, Stat, Term, eur, pct, type Tone } from './ui';

const WEATHER = { SONNE: '☀️ Sonne', REGEN: '🌧 Regen', SCHNEE_FROST: '❄️ Schnee/Frost', STURM_GLAETTE: '🌪 Sturm/Glätte' } as const;
const LOGCOLOR = { INFO: 'text-slate-300', SUCCESS: 'text-emerald-400', WARNING: 'text-amber-400', DANGER: 'text-rose-400' } as const;
const ACTION_BG: Record<'red' | 'amber' | 'sky' | 'green', string> = { red: 'border-rose-800 bg-rose-950/60', amber: 'border-amber-800 bg-amber-950/50', sky: 'border-sky-800 bg-sky-950/50', green: 'border-emerald-800 bg-emerald-950/40' };

export default function DashboardView() {
  const s = useGameStore();
  const t = useT();
  const setTab = useUiStore((u) => u.setTab);
  const monthDay = s.day % DAYS_PER_MONTH;
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const customers = Object.values(s.customers).sort((a, b) => b.jobsDone - a.jobsDone);
  const clientTotal = new Set([...s.contracts.map((c) => c.offer.clientName), ...Object.keys(s.customers)]).size; // gleiche Quelle wie KundenView
  const goal = scenarioGoal(s);
  const rw = runway(s);
  const actions = useGameMemo(s, () => nextActions(s));
  const rwTone: Tone = rw.level === 'OK' ? 'green' : rw.level === 'WARN' ? 'amber' : 'red';
  const climate = Math.round(s.teamClimate);
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const controls = (
    <div data-tour="start" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Btn size="lg" className="col-span-2 sm:col-span-1" onClick={() => requestAdvance(1)} disabled={!!s.gameOver}>▶ Nächster Tag</Btn>
      <Btn onClick={() => requestAdvance(3)} disabled={!!s.gameOver} tone="ghost" title="Drei Tage – stoppt bei neuen Ereignissen">⏩ 3 Tage</Btn>
      <Btn onClick={() => requestAdvance(7)} disabled={!!s.gameOver} tone="ghost" title="Eine Woche – stoppt bei Ereignissen">⏭ 1 Woche</Btn>
      <Btn onClick={() => { const r = s.takeBreak(); if (!r.ok) notify(r.message, r.ok); }} disabled={!!s.gameOver} tone="ghost" title="Stress −15 %, kostet einen Tag Arbeitszeit">🌴 Auszeit</Btn>
    </div>
  );

  return (
    <div className="space-y-4">
      {s.gameOver && <div className={`rounded-xl border p-4 ${s.sold ? 'border-emerald-700 bg-emerald-950 text-emerald-200' : 'border-rose-700 bg-rose-950 text-rose-200'}`}>{s.sold ? 'Verkauft' : 'Game Over'} – {s.gameOver} <Btn tone="danger" className="ml-3" onClick={s.resetGame}>Neu starten</Btn></div>}

      <ModeCard />
      <QuestCard />
      <NextActionBanner />
      <div data-tour="lights"><TrafficLights /></div>
      <div data-tour="goals"><GoalsCard /></div>
      <SummaryCard />
      <MarketNews compact />
      <ChallengeCard />
      {s.gameOver && <RetroCard defaultOpen />}
      {stage < 2 && <Card title="⏱ Zeit steuern">{controls}<div className="mt-2"><StageNote stage={stage} /></div></Card>}

      {stage >= 2 && <SeasonCard stage={stage} />}

      {/* Kennzahlen */}
      {stage >= 2 && <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat icon="💶" label="Kasse" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : s.cash < 2000 ? 'amber' : 'green'} sub={`${t('offene Rechnungen')} ${eur(pending)}${s.debt ? ` · ${t('Schulden')} ${eur(s.debt)}` : ''}`} />
        <Stat icon="🛟" label="Runway" value={`${rw.days} ${tr('Tage')}`} tone={rwTone} hint="So lange reicht die Kasse bei laufenden Fixkosten ohne neue Einnahmen (offene Rechnungen zu 80 % gezählt)." sub={`Kosten ca. ${eur(rw.costs)}/Monat`}>
          <Bar value={Math.min(100, (rw.days / 90) * 100)} tone={rwTone} />
        </Stat>
        <Stat icon="📅" label="Tag" value={`Tag ${s.day + 1}`} sub={<>{WEEKDAY_NAMES[weekday(s.day)]} · <Tip title={`Wetter: ${WEATHER[s.weather]}`} text={WEATHER_HELP[s.weather]?.text ?? 'Das Wetter beeinflusst Fahrzeit, Schmutz und Ausfälle.'}><span>{WEATHER[s.weather]}</span></Tip></>}>
          <Bar value={(monthDay / DAYS_PER_MONTH) * 100} tone="sky" label={<><Term k="Monatsabschluss" /></>} right={`in ${DAYS_PER_MONTH - monthDay} T`} height="h-1.5" />
        </Stat>
        <Stat icon="⭐" label={t('Reputation')} value={`★ ${starsOf(repPrivate(s)).toFixed(1)} · ${Math.round(repBiz(s))} %`} tone={pct(s.reputation, 70, 40)} sub={s.reputation >= 70 ? t('Top-Ruf: bessere Zuschläge') : s.reputation >= 40 ? t('solide – weiter liefern') : t('schwach – Qualität sichern')}>
          <RepPair s={s} />
        </Stat>
        <Stat className="col-span-2 md:col-span-1" icon="👥" label="Klima im Team" value={`${climate} %`} tone={pct(climate, 60, 40)} sub={climate >= 60 ? 'gut: Qualität +' : climate >= 40 ? 'neutral' : 'schlecht: Qualität −, Kündigungen'}>
          <Bar value={climate} tone={pct(climate, 60, 40)} />
        </Stat>
      </div>}

      {/* Nächster Schritt + Zeitsteuerung */}
      {stage >= 2 && <Card title="👉 Weitere Hinweise" subtitle="Das Wichtigste jetzt – danach lässt du die Zeit weiterlaufen.">
        <div className="space-y-2">
          {actions.slice(0, 3).map((a) => (
            <div key={a.id} className={`flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${ACTION_BG[a.tone]}`}>
              <div className="flex gap-2.5"><span className="text-xl leading-none" aria-hidden>{a.icon}</span><div><div className="text-sm font-semibold">{t(a.title)}</div><div className="text-xs text-slate-300">{t(a.text)}</div></div></div>
              {a.tab && <Btn size="sm" tone={a.tone === 'red' ? 'danger' : 'primary'} onClick={() => setTab(a.tab!)} className="shrink-0 self-start sm:self-center">{t(a.cta ?? 'Öffnen')} →</Btn>}
            </div>
          ))}
        </div>
        <div className="mt-3">{controls}</div>
        <p className="mt-2 text-[0.6875rem] text-slate-500">Mehrtägige Vorläufe halten automatisch an, wenn du reagieren musst (Ereignis, Abwerbung, Zusatzauftrag, Alarm).</p>
      </Card>}

      {!s.gameOver && <Card title="🧹 Tagesablauf ansehen" subtitle="Live-Ablauf, Raumreihenfolge ändern und Ergebnis des Tages findest du im Bereich Kunden."><Btn size="sm" onClick={() => setTab('jobs')} data-testid="to-shift">Zur Schicht</Btn></Card>}

      <div className="grid gap-4 lg:grid-cols-3">
        {stage >= 2 ? <div className="space-y-4 lg:col-span-2">
          {goal && (
            <Card title={`🎯 Szenario-Ziel: ${goal.title}`} tone={goal.done ? 'green' : 'sky'} right={goal.done ? <span className="text-sm text-emerald-400">erreicht ✔</span> : <span className="text-xs text-slate-400">{Math.round(goal.progress * 100)} %</span>}>
              <p className="mb-2 text-sm text-slate-300">{goal.description}</p>
              <Bar value={goal.progress * 100} tone={goal.done ? 'green' : 'sky'} />
              {s.victory && <p className="mt-2 text-sm text-emerald-400">🏆 {s.victory} Du kannst weiterspielen.</p>}
            </Card>
          )}



          <Card title={`🤝 Kunden: ${clientTotal}`} subtitle="Verträge, Angebote und Reklamationen findest du im Bereich Kunden." right={<Btn size="sm" tone="ghost" onClick={() => setTab('jobs')} data-testid="to-kunden">Zu Kunden</Btn>}>
            <div className="text-xs text-slate-400">{customers.filter((c) => c.status === 'NEUKUNDE').length} Neu · {customers.filter((c) => c.status === 'STAMMKUNDE').length} Stamm · {customers.filter((c) => c.status === 'VIP_PARTNER').length} VIP</div>
          </Card>
        </div> : <div className="lg:col-span-2"><details className="card p-3 text-sm"><summary className="cursor-pointer">Mehr Kennzahlen anzeigen</summary><div className="mt-2 grid grid-cols-2 gap-2"><Stat icon="💶" label="Kasse" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : 'green'} /><Stat icon="⭐" label="Reputation" value={`${Math.round(s.reputation)} %`} tone={pct(s.reputation, 70, 40)} /></div></details></div>}

        <Card title="Ereignisprotokoll" className="h-fit">
          <ul className="space-y-1.5 md:max-h-[60vh] md:overflow-y-auto md:pr-1 text-[0.8125rem] leading-snug">
            {s.log.map((l, i) => <li key={i} className={LOGCOLOR[l.type]}><span className="mr-1 text-slate-600">T{l.day + 1}</span>{l.text}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}
