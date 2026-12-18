import { useGameStore } from '../store/useGameStore';
import { tr } from '../i18n';
import { GOALS, goalProgress, goalDone } from '../engine/goals';
import { Bar, Card } from './ui';

/** Mini-Ziele für den Einstieg: kleine Aufgaben mit sichtbarer Belohnung. Verschwindet, wenn alles erledigt ist. */
export default function GoalsCard() {
  const s = useGameStore();
  const open = GOALS.filter((g) => !goalDone(s, g.id));
  if (!open.length) return null;
  const done = GOALS.length - open.length;
  return (
    <Card title={tr(`🎯 Deine ersten Ziele`)} subtitle={tr('{done}/{n} geschafft – jedes Ziel bringt eine Belohnung', { done, n: GOALS.length })} tone="sky">
      <ul className="space-y-3">
        {open.map((g) => {
          const p = goalProgress(s, g);
          return (
            <li key={g.id} className="rounded-xl bg-slate-900/60 p-3" data-testid="goal">
              <div className="flex items-start justify-between gap-2">
                <div><span className="mr-1">{g.icon}</span><b className="text-slate-100">{tr(g.title)}</b><p className="mt-0.5 text-sm text-slate-300">{tr(g.plain)}</p></div>
                <span className="shrink-0 rounded-full bg-emerald-900/60 px-2 py-0.5 text-xs text-emerald-200">🎁 {tr(g.rewardText)}</span>
              </div>
              <div className="mt-2"><Bar value={(p / g.max) * 100} tone="sky" label={`${p}/${g.max}`} /></div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
