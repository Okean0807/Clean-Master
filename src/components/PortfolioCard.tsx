import { useGameStore } from '../store/useGameStore';
import { CONC_LIMIT, PORTFOLIO_GOALS, concentration } from '../engine/portfolio';
import type { GameData } from '../types/state';
import { Badge, Bar, Card } from './ui';
import { useT } from '../i18n';

/** Umsatzkonzentration + Meilensteine „2. / 3. Stammkunde“ (v1.51). */
export default function PortfolioCard() {
  const s = useGameStore() as unknown as GameData; const t = useT();
  const c = concentration(s);
  const tone = c.level === 'SOLO' || c.level === 'RISK' ? (c.level === 'SOLO' ? 'red' : 'amber') : c.level === 'OK' ? 'green' : 'slate';
  return (
    <Card title={`🧺 ${t('Kundenportfolio')}`} subtitle={t('Wie breit hängt dein Umsatz?')} tone={tone}>
      <div data-testid="portfolio-card" className="space-y-2 text-sm">
        {c.rows.length > 0 && <ul className="space-y-1" data-testid="conc-rows">
          {c.rows.slice(0, 5).map((r) => <li key={r.name}><Bar value={Math.round(r.share * 100)} tone={r.share > CONC_LIMIT ? 'rose' : 'sky'} label={`${r.name} · ${Math.round(r.share * 100)} %`} /></li>)}
        </ul>}
        <p data-testid={c.level === 'SOLO' || c.level === 'RISK' ? 'conc-warn' : 'conc-ok'} className={`text-xs ${c.level === 'SOLO' ? 'text-rose-300' : c.level === 'RISK' ? 'text-amber-300' : 'text-slate-300'}`}>{t(c.text)}</p>
        <ul className="grid gap-1.5 sm:grid-cols-3" data-testid="portfolio-goals">
          {PORTFOLIO_GOALS.map((g) => { const done = s.portfolio?.[g.id] !== undefined; return (
            <li key={g.id} className={`subcard p-2 text-xs ${done ? 'opacity-80' : ''}`}>
              <div className="font-semibold">{g.icon} {t(g.title)} {done && <Badge tone="green">✓</Badge>}</div>
              <div className="text-slate-400">{t(g.plain)}</div>
              <div className="text-slate-500">{t('Belohnung')}: {g.cash} € · ★ +{g.rep}</div>
            </li>); })}
        </ul>
      </div>
    </Card>
  );
}
