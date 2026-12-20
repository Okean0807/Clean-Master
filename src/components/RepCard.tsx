import { useGameStore } from '../store/useGameStore';
import { nf, tr, useT } from '../i18n';
import { Badge, Bar, Card } from './ui';
import { bidRepBonus, privFlowFactor, repBiz, repBreakdown, repPrivate, repStartOf, starsOf } from '../engine/reputation2';
import { brandOf } from '../engine/marketing';

const sgn = (v: number, d = 2) => `${v > 0.004 ? '+' : v < -0.004 ? '−' : '±'}${nf(Math.abs(v), d)}`;

/** v1.68.1: Firmenruf & Bewertung – die Zahl aus der Kopfzeile (★) mit Herkunft, Verlauf und Wirkung. Nur Anzeige. */
export default function RepCard() {
  const t = useT(); const g = useGameStore();
  const st = repStartOf(g); const bd = repBreakdown(g, st); const biz = Math.round(repBiz(g)); const brand = brandOf(g);
  const shown = starsOf(repPrivate(g)); const startShown = Math.round(bd.start * 10) / 10; const dShown = Math.round((shown - startShown) * 10) / 10;
  const log = (g.repLog ?? []).slice(0, 8); const pct = (v: number) => `${v >= 0 ? '+' : '−'}${nf(Math.abs(v) * 100, 1)} %`;
  const qualRow = st.qualId ? ({ MEISTER: 'Meister', GESELLE: 'Geselle', OHNE: 'Quereinsteiger' } as Record<string, string>)[st.qualId] : undefined;
  return (
    <div id="rep-card" data-testid="rep-card" className="rounded-2xl">
      <Card title={`⭐ ${t('Firmenruf & Bewertung')}`} subtitle={t('Woher die Zahl ★ in der Kopfzeile kommt und was sie bewirkt.')}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <div><div className="text-3xl font-extrabold text-amber-400" data-testid="rep-stars">★ {nf(shown, 1)}<span className="text-base font-semibold text-slate-400"> / {nf(5, 1)}</span></div><div className="text-[0.6875rem] text-slate-400">{t('Bewertung durch Privatkunden')}</div></div>
          <div><div className="text-lg font-bold" data-testid="rep-biz">{biz} %</div><div className="text-[0.6875rem] text-slate-400">{t('Gewerbe-Zuverlässigkeit')}</div></div>
          <div><div className="text-lg font-bold" data-testid="rep-brand">{brand} %</div><div className="text-[0.6875rem] text-slate-400">{t('Markenbekanntheit')}</div></div>
        </div>
        <div className="mt-2"><Bar value={Math.max(0, Math.min(100, ((shown - 1) / 4) * 100))} tone={shown >= 4 ? 'emerald' : shown >= 2.5 ? 'amber' : 'red'} label={`${nf(1, 1)} → ${nf(5, 1)} ★`} right={`★ ${nf(shown, 1)}`} /></div>
        <div className="mt-1 text-[0.6875rem] text-slate-400">{t('★ = Urteil der Kunden über deine Arbeit; % Markenbekanntheit = wie viele dich kennen – zwei getrennte Werte.')}</div>

        <div className="mt-3 text-sm font-semibold">{t('Woher kommt diese Zahl?')}</div>
        <ul className="mt-1 space-y-1 text-sm" data-testid="rep-breakdown">
          {bd.rows.map((r) => <li key={r.key} className="flex justify-between gap-2"><span className="min-w-0 break-words">{t(r.key)}{r.key === 'Qualifikation des Gründers' && qualRow ? ` (${t(qualRow)})` : ''}</span><b className="shrink-0 tabular-nums">{r.key === 'Basiswert neue Firma' ? `★ ${nf(r.stars, 2)}` : sgn(r.stars)}</b></li>)}
          <li className="flex justify-between gap-2 border-t border-slate-700 pt-1"><span>{t('Startwert')}</span><b className="tabular-nums">★ {nf(bd.start, 2)}</b></li>
          <li className="flex justify-between gap-2"><span>{t('Veränderung seit Start')}</span><b className="tabular-nums" data-testid="rep-delta">{sgn(bd.delta)} ★</b></li>
          <li className="flex justify-between gap-2 border-t border-slate-700 pt-1 font-bold"><span>{t('Aktuell')}</span><span className="tabular-nums" data-testid="rep-total">★ {nf(bd.total, 2)} ≈ ★ {nf(shown, 1)}</span></li>
        </ul>
        <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="rep-start-line">{t('Start: ★ {a} → jetzt ★ {b} ({d} ★)', { a: nf(startShown, 1), b: nf(shown, 1), d: sgn(dShown, 1) })}</div>

        <div className="mt-3 text-sm font-semibold">{t('Letzte Änderungen')}</div>
        {log.length === 0
          ? <div className="mt-1 text-xs text-slate-400" data-testid="rep-log-empty">{Math.abs(bd.delta) >= 0.01 ? t('Die Veränderung stammt aus früheren Ereignissen (vor der Aufzeichnung).') : t('Noch keine Änderungen – die ersten Einsätze und Bewertungen erscheinen hier.')}</div>
          : <ul className="mt-1 space-y-1" data-testid="rep-log">{log.map((e, i) => <li key={i} className="subcard flex items-center justify-between gap-2 p-1.5 text-xs"><span className="min-w-0 break-words">{t('Tag')} {e.day + 1} · {e.arg ? (e.label.includes('{t}') ? t(e.label, { t: e.arg }) : `${t(e.label)}: ${tr(e.arg)}`) : t(e.label)}</span><span className="shrink-0 text-right"><b className={e.dStars >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{e.dStars !== 0 ? `${sgn(e.dStars)} ★` : ''}</b>{Math.abs(e.dBiz) >= 0.1 && <span className="ml-1 text-slate-400">{sgn(e.dBiz, 1)} %</span>}</span></li>)}</ul>}

        <div className="mt-3 flex flex-wrap gap-1.5 text-xs" data-testid="rep-effects">
          <Badge tone="sky" title={t('Zuschlag-Chance bei Angeboten an Privatkunden')}>{t('Privat-Angebote')} {pct(bidRepBonus(g, 'PRIVAT'))}</Badge>
          <Badge tone="sky" title={t('Zuschlag-Chance bei Angeboten an Gewerbe/Hausverwaltungen und Ausschreibungen')}>{t('Gewerbe & Tender')} {pct(bidRepBonus(g, 'HAUSVERWALTUNG'))}</Badge>
          <Badge tone="green" title={t('Zulauf privater Anfragen')}>{t('Anfragen-Zulauf')} {Math.round(privFlowFactor(g) * 100)} %</Badge>
        </div>
      </Card>
    </div>);
}
