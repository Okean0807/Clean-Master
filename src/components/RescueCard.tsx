import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { CHURN, churnDaysLeft, rescueOptions } from '../engine/retention';
import { Badge, Btn, eur } from './ui';
import { useT } from '../i18n';

/** Kündigungsgefahr: Warnung mit Frist und Rettungsoptionen (v1.51). */
export default function RescueCard({ c }: { c: ActiveContract }) {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const t = useT();
  if (!c.churn) return null;
  const left = churnDaysLeft(s, c); const opts = rescueOptions(s, c); const done = c.churn.tries >= 2;
  return (
    <div data-testid={`churn-${c.id}`} role="alert" className="mt-2 rounded-lg border border-rose-500/50 bg-rose-500/10 p-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="red">⚠ {t('Kündigungsgefahr')}</Badge>
        <Badge tone={left <= 3 ? 'red' : 'amber'}>{t('Frist: {n} Tage', { n: left })}</Badge>
        <span className="text-slate-300">{t('Zufriedenheit {p} % (Ziel ab {g} %)', { p: Math.round(c.satisfaction), g: CHURN.saveAt })}</span>
      </div>
      <p className="mt-1 text-rose-200">{t('Der Kunde ist unzufrieden. Reagierst du nicht bis zum Fristende, kündigt er mit {d} Tagen Frist.', { d: CHURN.endNotice })}</p>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
        {opts.map((o) => (
          <Btn key={o.id} size="sm" tone="ghost" disabled={done} data-testid={`rescue-${c.id}-${o.id}`} onClick={() => { const r = s.rescueClient(c.id, o.id); useUiStore.getState().flash(r.message, r.ok ? 'green' : 'amber'); }}>
            <span className="block text-left"><b>{t(o.label)}</b><br /><span className="text-slate-400">{o.cost ? eur(o.cost) : t('kostenlos')} · {Math.round(o.chance * 100)} %</span></span>
          </Btn>
        ))}
      </div>
      {done && <p className="mt-1 text-slate-400">{t('Beide Rettungsversuche sind verbraucht.')}</p>}
    </div>
  );
}
