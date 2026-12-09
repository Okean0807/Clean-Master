import { ModeCard } from './ModeCard';
import { useGameStore } from '../store/useGameStore';
import { requestAdvance } from './StartGuard';
import GoalsCard from './GoalsCard';
import { useUiStore } from '../store/useUiStore';
import { SHIFT_LABEL, DAYS_PER_MONTH, weekday } from '../engine/simulation';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { scenarioGoal } from '../engine/scenarios';
import { nextActions, runway } from '../engine/insights';
import ShiftLiveCard from './ShiftLiveCard';
import { NextActionBanner, StageNote, TrafficLights } from './NextActionBanner';
import { stageOf } from '../engine/guide';
import { useSettingsStore } from '../store/useSettingsStore';
import Hint from './Hint';
import { Bar, Btn, Card, Empty, StatusBadge, Stat, Term, eur, pct, type Tone } from './ui';

const WEATHER = { SONNE: '☀️ Sonne', REGEN: '🌧 Regen', SCHNEE_FROST: '❄️ Schnee/Frost', STURM_GLAETTE: '🌪 Sturm/Glätte' } as const;
const LOGCOLOR = { INFO: 'text-slate-300', SUCCESS: 'text-emerald-400', WARNING: 'text-amber-400', DANGER: 'text-rose-400' } as const;
const ACTION_BG: Record<'red' | 'amber' | 'sky' | 'green', string> = { red: 'border-rose-800 bg-rose-950/60', amber: 'border-amber-800 bg-amber-950/50', sky: 'border-sky-800 bg-sky-950/50', green: 'border-emerald-800 bg-emerald-950/40' };

export default function DashboardView() {
  const s = useGameStore();
  const setTab = useUiStore((u) => u.setTab);
  const monthDay = s.day % DAYS_PER_MONTH;
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const customers = Object.values(s.customers).sort((a, b) => b.jobsDone - a.jobsDone);
  const goal = scenarioGoal(s);
  const rw = runway(s);
  const actions = nextActions(s);
  const rwTone: Tone = rw.level === 'OK' ? 'green' : rw.level === 'WARN' ? 'amber' : 'red';
  const climate = Math.round(s.teamClimate);
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const controls = (
    <div data-tour="start" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Btn size="lg" className="col-span-2 sm:col-span-1" onClick={() => requestAdvance(1)} disabled={!!s.gameOver}>▶ Nächste Schicht</Btn>
      <Btn onClick={() => requestAdvance(3)} disabled={!!s.gameOver} tone="ghost" title="Drei Schichten – stoppt bei neuen Ereignissen">⏩ 1 Tag</Btn>
      <Btn onClick={() => requestAdvance(21)} disabled={!!s.gameOver} tone="ghost" title="Eine Woche – stoppt bei Ereignissen">⏭ 1 Woche</Btn>
      <Btn onClick={() => { const r = s.takeBreak(); if (!r.ok) alert(r.message); }} disabled={!!s.gameOver} tone="ghost" title="Stress −15 %, kostet einen Tag Arbeitszeit">🌴 Auszeit</Btn>
    </div>
  );

  return (
    <div className="space-y-4">
      {s.gameOver && <div className={`rounded-xl border p-4 ${s.sold ? 'border-emerald-700 bg-emerald-950 text-emerald-200' : 'border-rose-700 bg-rose-950 text-rose-200'}`}>{s.sold ? 'Verkauft' : 'Game Over'} – {s.gameOver} <Btn tone="danger" className="ml-3" onClick={s.resetGame}>Neu starten</Btn></div>}

      <ModeCard />
      <NextActionBanner />
      <div data-tour="lights"><TrafficLights /></div>
      <div data-tour="goals"><GoalsCard /></div>
      {stage < 2 && <Card title="⏱ Zeit steuern">{controls}<div className="mt-2"><StageNote stage={stage} /></div></Card>}

      {/* Kennzahlen */}
      {stage >= 2 && <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat icon="💶" label="Kasse" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : s.cash < 2000 ? 'amber' : 'green'} sub={`offene Rechnungen ${eur(pending)}${s.debt ? ` · Schulden ${eur(s.debt)}` : ''}`} />
        <Stat icon="🛟" label="Runway" value={`${rw.days} Tage`} tone={rwTone} hint="So lange reicht die Kasse bei laufenden Fixkosten ohne neue Einnahmen (offene Rechnungen zu 80 % gezählt)." sub={`Kosten ca. ${eur(rw.costs)}/Monat`}>
          <Bar value={Math.min(100, (rw.days / 90) * 100)} tone={rwTone} />
        </Stat>
        <Stat icon="📅" label="Tag & Schicht" value={`Tag ${s.day + 1}`} sub={`${WEEKDAY_NAMES[weekday(s.day)]} · ${SHIFT_LABEL[s.shift]} · ${WEATHER[s.weather]}`}>
          <Bar value={(monthDay / DAYS_PER_MONTH) * 100} tone="sky" label={<><Term k="Monatsabschluss" /></>} right={`in ${DAYS_PER_MONTH - monthDay} T`} height="h-1.5" />
        </Stat>
        <Stat icon="⭐" label="Reputation" value={`${Math.round(s.reputation)} %`} tone={pct(s.reputation, 70, 40)} sub={s.reputation >= 70 ? 'Top-Ruf: bessere Zuschläge' : s.reputation >= 40 ? 'solide – weiter liefern' : 'schwach – Qualität sichern'}>
          <Bar value={s.reputation} tone={pct(s.reputation, 70, 40)} />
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
              <div className="flex gap-2.5"><span className="text-xl leading-none" aria-hidden>{a.icon}</span><div><div className="text-sm font-semibold">{a.title}</div><div className="text-xs text-slate-300">{a.text}</div></div></div>
              {a.tab && <Btn size="sm" tone={a.tone === 'red' ? 'danger' : 'primary'} onClick={() => setTab(a.tab!)} className="shrink-0 self-start sm:self-center">{a.cta ?? 'Öffnen'} →</Btn>}
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Btn size="lg" className="col-span-2 sm:col-span-1" onClick={() => requestAdvance(1)} disabled={!!s.gameOver}>▶ Nächste Schicht</Btn>
          <Btn onClick={() => requestAdvance(3)} disabled={!!s.gameOver} tone="ghost" title="Drei Schichten – stoppt bei neuen Ereignissen">⏩ 1 Tag</Btn>
          <Btn onClick={() => requestAdvance(21)} disabled={!!s.gameOver} tone="ghost" title="Eine Woche – stoppt bei Ereignissen">⏭ 1 Woche</Btn>
          <Btn onClick={() => { const r = s.takeBreak(); if (!r.ok) alert(r.message); }} disabled={!!s.gameOver} tone="ghost" title="Stress −15 %, kostet einen Tag Arbeitszeit">🌴 Auszeit</Btn>
        </div>
        <p className="mt-2 text-[0.6875rem] text-slate-500">Mehrtägige Vorläufe halten automatisch an, wenn du reagieren musst (Ereignis, Abwerbung, Zusatzauftrag, Alarm).</p>
      </Card>}

      {!s.gameOver && <ShiftLiveCard />}

      <div className="grid gap-4 lg:grid-cols-3">
        {stage >= 2 ? <div className="space-y-4 lg:col-span-2">
          {goal && (
            <Card title={`🎯 Szenario-Ziel: ${goal.title}`} tone={goal.done ? 'green' : 'sky'} right={goal.done ? <span className="text-sm text-emerald-400">erreicht ✔</span> : <span className="text-xs text-slate-400">{Math.round(goal.progress * 100)} %</span>}>
              <p className="mb-2 text-sm text-slate-300">{goal.description}</p>
              <Bar value={goal.progress * 100} tone={goal.done ? 'green' : 'sky'} />
              {s.victory && <p className="mt-2 text-sm text-emerald-400">🏆 {s.victory} Du kannst weiterspielen.</p>}
            </Card>
          )}

          <Card title="🏠 Gründer-Privatleben" subtitle="Mehr Entnahme = weniger Stress, aber weniger Kasse.">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1 flex justify-between text-sm"><span><Term k="Privatentnahme" /></span><b>{eur(s.founder.monthlyPersonalDraw)}</b></div>
                <input aria-label="Privatentnahme" type="range" min={1100} max={2400} step={50} value={s.founder.monthlyPersonalDraw} onChange={(e) => s.setDraw(+e.target.value)} className="h-8 w-full accent-emerald-500" />
                <div className="text-xs text-slate-500">Unter 1.500 € steigt der Stress, über 2.000 € sinkt er.</div>
              </div>
              <Bar label="Stress" right={`${Math.round(s.founder.stressLevel)} %`} value={s.founder.stressLevel} tone={s.founder.stressLevel > 70 ? 'red' : s.founder.stressLevel > 40 ? 'amber' : 'green'} />
              <Bar label="Familie" right={`${Math.round(s.founder.familyHappiness)} %`} value={s.founder.familyHappiness} tone="sky" />
            </div>
          </Card>

          {s.lastReport && (
            <Card title={<>Letzter <Term k="Monatsabschluss" /> · Monat {s.lastReport.month}</>} right={<span className={`text-sm font-bold ${s.lastReport.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{s.lastReport.profit >= 0 ? '+' : ''}{eur(s.lastReport.profit)}</span>}>
              <ul className="divide-y divide-slate-800 text-sm">
                {s.lastReport.lines.map((l) => <li key={l.label} className="flex justify-between gap-3 py-1"><span className="text-slate-300">{l.label}</span><span className={`shrink-0 tabular-nums ${l.amount < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{eur(l.amount)}</span></li>)}
                <li className="flex justify-between gap-3 py-1.5 font-semibold"><span>Ergebnis</span><span className="tabular-nums">{eur(s.lastReport.profit)}</span></li>
              </ul>
            </Card>
          )}

          <Card title={`Kundenstamm (${customers.length})`} subtitle="Zufriedene Kunden werden Stamm- und VIP-Kunden und bringen Zusatzaufträge.">
            {customers.length === 0 ? <Empty icon="🤝">Noch keine Kunden bedient.</Empty> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {customers.map((c) => (
                  <li key={c.name} className="subcard flex items-center justify-between gap-2 p-2.5 text-sm">
                    <div className="min-w-0"><div className="truncate font-medium">{c.name}</div><div className="text-xs text-slate-400">{c.jobsDone} Aufträge · Ø Qualität {c.avgQuality}%</div></div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div> : <div className="lg:col-span-2"><details className="card p-3 text-sm"><summary className="cursor-pointer">Mehr Kennzahlen anzeigen</summary><div className="mt-2 grid grid-cols-2 gap-2"><Stat icon="💶" label="Kasse" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : 'green'} /><Stat icon="⭐" label="Reputation" value={`${Math.round(s.reputation)} %`} tone={pct(s.reputation, 70, 40)} /></div></details></div>}

        <Card title="Ereignisprotokoll" className="h-fit">
          <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-1 text-[0.8125rem] leading-snug">
            {s.log.map((l, i) => <li key={i} className={LOGCOLOR[l.type]}><span className="mr-1 text-slate-600">T{l.day + 1}</span>{l.text}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}
