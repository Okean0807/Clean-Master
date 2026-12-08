import { useGameStore } from '../store/useGameStore';
import { SHIFT_LABEL, DAYS_PER_MONTH, weekday } from '../engine/simulation';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { scenarioGoal } from '../engine/scenarios';
import ShiftLiveCard from './ShiftLiveCard';
import { Bar, Btn, Card, Term, eur } from './ui';

const WEATHER = { SONNE: '☀️ Sonne', REGEN: '🌧 Regen', SCHNEE_FROST: '❄️ Schnee/Frost', STURM_GLAETTE: '🌪 Sturm/Glätte' } as const;
const LOGCOLOR = { INFO: 'text-slate-300', SUCCESS: 'text-emerald-400', WARNING: 'text-amber-400', DANGER: 'text-rose-400' } as const;

export default function DashboardView() {
  const s = useGameStore();
  const monthDay = s.day % DAYS_PER_MONTH;
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const customers = Object.values(s.customers);
  const goal = scenarioGoal(s);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card title={`Tag ${s.day + 1} · ${WEEKDAY_NAMES[weekday(s.day)]} · ${SHIFT_LABEL[s.shift]}`} right={<span className="text-sm text-slate-400">{WEATHER[s.weather]} · Monatsabschluss in {DAYS_PER_MONTH - monthDay} Tagen</span>}>
          <div className="mb-3 flex flex-wrap gap-2">
            <Btn onClick={() => s.advanceShifts(1)} disabled={!!s.gameOver}>▶ Nächste Schicht</Btn>
            <Btn onClick={() => s.advanceShifts(3)} disabled={!!s.gameOver} tone="ghost">⏩ 1 Tag</Btn>
            <Btn onClick={() => s.advanceShifts(21)} disabled={!!s.gameOver} tone="ghost">⏭ 1 Woche</Btn>
            <Btn onClick={() => { const r = s.takeBreak(); if (!r.ok) alert(r.message); }} disabled={!!s.gameOver} tone="ghost">🌴 Auszeit (1 Tag)</Btn>
          </div>
          {s.gameOver && <div className="rounded border border-rose-700 bg-rose-950 p-3 text-rose-200">Game Over – {s.gameOver} <Btn tone="danger" className="ml-3" onClick={s.resetGame}>Neu starten</Btn></div>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Kasse" value={eur(s.cash)} bad={s.cash < 0} />
            <Kpi label="Offene Rechnungen" value={eur(pending)} />
            <Kpi label="Schulden" value={eur(s.debt)} />
            <Kpi label="Reputation" value={`${Math.round(s.reputation)} %`} />
          </div>
        </Card>

        {!s.gameOver && <ShiftLiveCard />}

        {s.events.length > 0 && <div className="rounded border border-amber-700 bg-amber-950 p-3 text-sm text-amber-200">⚖️ {s.events.length} offene Entscheidung(en) im Tab „Ereignisse“ – unbeantwortet laufen sie mit der schlechtesten Reaktion ab.</div>}

        {goal && (
          <Card title={`🎯 Szenario-Ziel: ${goal.title}`} right={goal.done ? <span className="text-sm text-emerald-400">erreicht ✔</span> : undefined}>
            <p className="mb-2 text-sm text-slate-300">{goal.description}</p>
            <Bar value={goal.progress * 100} tone={goal.done ? 'emerald' : 'sky'} />
            {s.victory && <p className="mt-2 text-sm text-emerald-400">🏆 {s.victory} Du kannst weiterspielen.</p>}
          </Card>
        )}

        <Card title="Gründer-Privatleben">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="text-sm"><div className="mb-1 flex justify-between"><span><Term k="Privatentnahme" /></span><b>{eur(s.founder.monthlyPersonalDraw)}</b></div>
              <input type="range" min={1100} max={2400} step={50} value={s.founder.monthlyPersonalDraw} onChange={(e) => s.setDraw(+e.target.value)} className="w-full" />
              <div className="text-xs text-slate-500">Unter 1.500 € steigt der Stress.</div></div>
            <div className="text-sm"><div className="mb-1">Stress {Math.round(s.founder.stressLevel)} %</div><Bar value={s.founder.stressLevel} tone={s.founder.stressLevel > 70 ? 'rose' : 'amber'} /></div>
            <div className="text-sm"><div className="mb-1">Familie {Math.round(s.founder.familyHappiness)} %</div><Bar value={s.founder.familyHappiness} tone="sky" /></div>
          </div>
        </Card>

        {s.lastReport && (
          <Card title={<>Letzter <Term k="Monatsabschluss" /> (Monat {s.lastReport.month})</>}>
            <table className="w-full text-sm"><tbody>
              {s.lastReport.lines.map((l) => <tr key={l.label} className="border-t border-slate-800"><td className="py-0.5">{l.label}</td><td className={`text-right ${l.amount < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{eur(l.amount)}</td></tr>)}
              <tr className="border-t-2 border-slate-600 font-semibold"><td>Ergebnis</td><td className="text-right">{eur(s.lastReport.profit)}</td></tr>
            </tbody></table>
          </Card>
        )}

        <Card title={`Kundenstamm (${customers.length})`}>
          {customers.length === 0 ? <p className="text-sm text-slate-500">Noch keine Kunden bedient.</p> : (
            <table className="w-full text-sm"><thead><tr className="text-left text-slate-400"><th>Kunde</th><th>Status</th><th>Aufträge</th><th>Ø Qualität</th></tr></thead><tbody>
              {customers.sort((a, b) => b.jobsDone - a.jobsDone).map((c) => <tr key={c.name} className="border-t border-slate-800"><td>{c.name}</td><td>{c.status === 'VIP_PARTNER' ? '⭐ VIP-Partner' : c.status === 'STAMMKUNDE' ? 'Stammkunde' : 'Neukunde'}</td><td>{c.jobsDone}</td><td>{c.avgQuality}%</td></tr>)}
            </tbody></table>
          )}
        </Card>
      </div>

      <Card title="Ereignisprotokoll">
        <ul className="max-h-[70vh] space-y-1 overflow-y-auto text-sm">
          {s.log.map((l, i) => <li key={i} className={LOGCOLOR[l.type]}><span className="mr-1 text-slate-600">T{l.day + 1}</span>{l.text}</li>)}
        </ul>
      </Card>
    </div>
  );
}

function Kpi({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return <div className="rounded bg-slate-950 p-2"><div className="text-xs text-slate-400">{label}</div><div className={`text-lg font-semibold ${bad ? 'text-rose-400' : ''}`}>{value}</div></div>;
}
