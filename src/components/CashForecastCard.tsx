import { trN } from '../i18n';
import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { cashForecast, firstCashProblem } from '../engine/cashForecast';
import type { GameData } from '../types/state';
import { Badge, Card, eur } from './ui';
import { useT } from '../i18n';

/** Kassenprognose 30/60/90 Tage: erwartete Eingänge (offene Rechnungen + Verträge) gegen Ausgaben (v1.51). */
export default function CashForecastCard() {
  const s = useGameStore() as unknown as GameData; const t = useT();
  const f = useMemo(() => cashForecast(s), [s.day, s.cash, s.invoices, s.contracts, s.employees, s.debt]);
  const p = firstCashProblem(f);
  return (
    <Card title={`🔮 ${t('Kassenprognose')}`} subtitle={t('Erwartete Eingänge und Ausgaben – ohne Zufallsereignisse.')} tone={p?.gap ? 'red' : p?.low ? 'amber' : 'green'}>
      <div data-testid="cash-forecast" className="space-y-2">
        <div className="grid grid-cols-3 gap-2 text-center">
          {f.map((h) => (
            <div key={h.days} data-testid={`cf-${h.days}`} className={`subcard p-2 ${h.gap ? 'ring-1 ring-rose-500' : h.low ? 'ring-1 ring-amber-500' : ''}`}>
              <div className="text-[0.6875rem] uppercase text-slate-400">{t('in {n} Tagen', { n: h.days })}</div>
              <div className={`text-base font-bold ${h.balance < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{eur(h.balance)}</div>
              <div className="text-[0.6875rem] text-emerald-300">＋ {eur(h.inflow)}</div>
              <div className="text-[0.6875rem] text-rose-300">− {eur(h.outflow)}</div>
            </div>
          ))}
        </div>
        {p ? (
          <div data-testid="cf-warn" role="alert" className={`rounded-lg p-2 text-xs ${p.gap ? 'bg-rose-500/15 text-rose-200' : 'bg-amber-500/15 text-amber-200'}`}>
            {p.gap
              ? t('⚠ Die Kasse rutscht ab Tag {d} ins Minus (tiefster Stand {m}).', { d: p.minDay, m: eur(p.min) })
              : t('⚠ Die Kasse wird knapp: tiefster Stand {m} an Tag {d}.', { m: eur(p.min), d: p.minDay })}
            {p.main && <> {t('Größter Posten: {l} ({a}/Monat).', { l: t(p.main.label), a: eur(p.main.amount) })}</>}
          </div>
        ) : <Badge tone="green">{t('Kein Engpass in den nächsten 90 Tagen erwartet')}</Badge>}
        <ul className="grid grid-cols-2 gap-x-3 text-[0.6875rem] text-slate-400">
          {f[0].lines.slice(0, 8).map((l) => <li key={l.key} className="flex justify-between gap-2"><span>{t(l.label)}</span><span className="whitespace-nowrap">{eur(l.amount)}</span></li>)}
        </ul>
        <details className="text-[0.6875rem] text-slate-400" data-testid="cf-basis"><summary className="cursor-pointer">{t('Worauf basiert die Prognose?')}</summary>
          <p className="mt-1">{t('Eingänge: offene Rechnungen nach Fälligkeit + künftige Einsätze regelmäßiger Verträge (mit Zahlungsziel). Ausgaben: Löhne & Sozialabgaben, Büropersonal, Miete, Fixkosten, Kreditrate, Privatentnahme, laufende Kosten. Keine Zufallsereignisse.')}</p>
          <p className="mt-1" data-testid="cf-closings">{t('Monatsabschlüsse im Horizont')}: {f.map((h) => `${trN(h.days, 'Tage')}: ${h.closings.length}${h.closings.length ? ` (${t('Tag')} ${h.closings.map((d) => d + 1).join(', ')})` : ''}`).join(' · ')}. {t('Im ersten Monat wird nur die halbe Privatentnahme gebucht.')}</p>
          <p className="mt-1" data-testid="cf-term">{t('Zahlungsziel: Ein Einsatz wird erst nach dem Zahlungsziel kassenwirksam (Basis-Tarif 30 Tage). Im 30-Tage-Fenster zählen daher nur Zahlungen, die in den nächsten 30 Tagen fällig werden – bei wöchentlichen Verträgen oft nur ein Teil der Einsätze.')}</p></details>
      </div>
    </Card>
  );
}
