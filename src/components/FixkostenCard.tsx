import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { COST_GROUP_LABEL, monthlyCosts, type CostGroup } from '../engine/cashForecast';
import { ECON } from '../engine/simulation';
import type { GameData } from '../types/state';
import { Card, eur } from './ui';
import { tr, useT } from '../i18n';

const GROUPS: CostGroup[] = ['PERSONAL', 'FIX', 'VAR', 'CREDIT', 'PRIVATE', 'TAX'];

/** v1.63: Monatliche Kosten postenweise – dieselben Zahlen wie Kassenprognose und Monatsabschluss (`monthlyCosts`/`staticCosts`). */
export default function FixkostenCard() {
  const s = useGameStore() as unknown as GameData; const t = useT();
  const rows = useMemo(() => monthlyCosts(s), [s.day, s.employees, s.contracts, s.fleet, s.machines, s.debt, s.officeStaff, s.founder.monthlyPersonalDraw, s.lastReport]);
  const total = rows.reduce((a, r) => a + r.amount, 0); const draw = rows.find((r) => r.key === 'DRAW')?.amount ?? 0;
  const first = total - draw + Math.round(draw * ECON.firstMonthDraw);
  return (
    <Card title={`📋 ${t('Monatliche Kosten / Fixkosten')}`} subtitle={t('Jeder Posten einzeln – dieselbe Rechnung wie Kassenprognose und Monatsabschluss.')}>
      <div data-testid="fixkosten" className="space-y-2 text-xs">
        {GROUPS.map((g) => { const rs = rows.filter((r) => r.group === g); if (!rs.length) return null; const sum = rs.reduce((a, r) => a + r.amount, 0); return (
          <div key={g} className="subcard p-2" data-testid={`fk-group-${g}`}>
            <div className="mb-1 flex justify-between gap-2 font-semibold text-slate-200"><span>{t(COST_GROUP_LABEL[g])}</span><span className="whitespace-nowrap tabular-nums">{eur(sum)}</span></div>
            <ul className="space-y-0.5 text-slate-300">
              {rs.map((r) => <li key={r.key} data-testid={`fk-${r.key}`} className="flex justify-between gap-2"><span className="min-w-0">{t(r.label)}{r.note && <span className="block text-[0.6875rem] text-slate-500">{tr(r.note)}</span>}</span><span className="whitespace-nowrap tabular-nums">{eur(r.amount)}</span></li>)}
            </ul>
          </div>); })}
        <div className="flex justify-between gap-2 rounded-lg bg-slate-900 p-2 font-semibold" data-testid="fk-total"><span>{t('Summe pro Monat (ab 2. Monat)')}</span><span className="whitespace-nowrap tabular-nums">{eur(total)}</span></div>
        {draw > 0 && first !== total && <div className="text-[0.6875rem] text-slate-400" data-testid="fk-first">{t('1. Monat (Anlaufmonat, halbe Privatentnahme)')}: {eur(first)} → {t('ab 2. Monat')}: {eur(total)} ({t('Differenz')} {eur(total - first)})</div>}
      </div>
    </Card>
  );
}
