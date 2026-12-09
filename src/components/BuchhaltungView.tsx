import { BossBudget } from './ModeCard';
import { useMemo, useState } from 'react';
import SteuerCard from './SteuerCard';
import { useGameStore } from '../store/useGameStore';
import { LEDGER_CATS, PERIOD_LABEL, filterLedger, summarizeLedger, type LedgerPeriod } from '../engine/ledger';
import { runway } from '../engine/insights';
import { SHIFT_LABEL } from '../engine/simulation';
import { Badge, Bar, Btn, Card, Empty, PageHeader, Stat, eur } from './ui';

const PERIODS: LedgerPeriod[] = ['SHIFT', 'DAY', 'WEEK', 'MONTH', 'LAST_MONTH', 'ALL'];
const money = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** Buchhaltung: Einnahmen & Ausgaben als Journal, nach Kategorie und Zeitraum filterbar; dazu Liquidität und Runway. */
export default function BuchhaltungView() {
  const s = useGameStore();
  const [period, setPeriod] = useState<LedgerPeriod>('WEEK');
  const [limit, setLimit] = useState(40);
  const [catFilter, setCatFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const entries = useMemo(() => filterLedger(s, period), [s.ledger, s.day, s.shift, period]);
  const sum = useMemo(() => summarizeLedger(entries), [entries]);
  const rw = runway(s);
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const incomeCats = sum.byCat.filter((x) => x.amount > 0);
  const expenseCats = sum.byCat.filter((x) => x.amount < 0);
  const maxIn = Math.max(1, ...incomeCats.map((x) => x.amount));
  const maxOut = Math.max(1, ...expenseCats.map((x) => -x.amount));
  const list = [...entries].reverse().filter((e) => catFilter === 'ALL' || (catFilter === 'IN') === e.amount > 0);

  if (s.boss) return <BossBudget />;
  return (
    <div className="space-y-4">
      <PageHeader title="📒 Buchhaltung" hint="Zeigt jeden Euro, der rein- oder rausgeht. So siehst du, wo dein Geld bleibt.">Jeder Euro, der ein- oder ausgeht, steht hier im Journal – nach Kategorie und Zeitraum. Offene Rechnungen sind noch kein Geld auf dem Konto.</PageHeader>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat icon="💶" label="Liquidität (Kasse)" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : 'green'} sub={s.debt > 0 ? `Schulden ${eur(s.debt)}` : 'schuldenfrei'} />
        <Stat icon="🧾" label="Offene Rechnungen" value={eur(pending)} tone="sky" sub={`${s.invoices.length} Posten, noch nicht eingegangen`} />
        <Stat icon="🛟" label="Runway" value={`${rw.days} Tage`} tone={rw.level === 'OK' ? 'green' : rw.level === 'WARN' ? 'amber' : 'red'} sub={`Fixkosten ≈ ${eur(rw.costs)}/Monat`}>
          <Bar value={Math.min(100, (rw.days / 90) * 100)} tone={rw.level === 'OK' ? 'emerald' : rw.level === 'WARN' ? 'amber' : 'rose'} />
        </Stat>
        <Stat icon="📆" label="Monat" value={`Tag ${(s.day % 30) + 1}/30`} sub={s.lastReport ? `Letzter Abschluss: ${s.lastReport.profit >= 0 ? '+' : ''}${eur(s.lastReport.profit)}` : 'Noch kein Abschluss'} tone={s.lastReport && s.lastReport.profit < 0 ? 'red' : 'slate'} />
      </div>

      <SteuerCard />
      <Card title="Zeitraum" right={<Badge tone="slate">{entries.length} Buchungen</Badge>}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Zeitraum">
          {PERIODS.map((p) => <button key={p} onClick={() => { setPeriod(p); setLimit(40); }} className={`min-h-[40px] rounded-lg px-3 text-sm ring-1 ${period === p ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{PERIOD_LABEL[p]}</button>)}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="Einnahmen" value={money(sum.income)} tone="green" />
          <Stat label="Ausgaben" value={money(sum.expense)} tone="red" />
          <Stat label="Saldo" value={money(sum.net)} tone={sum.net >= 0 ? 'green' : 'red'} />
        </div>
        <p className="mt-2 text-[0.6875rem] text-slate-500">Lohn, Sozialabgaben, Miete, Steuern & Co. werden im Monatsabschluss (alle 30 Tage) gebucht – in kurzen Zeiträumen siehst du daher vor allem Rechnungseingänge, Einkäufe und Werbung.</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="💚 Einnahmen nach Kategorie">
          {incomeCats.length === 0 && <Empty icon="🪙">Keine Einnahmen in diesem Zeitraum.</Empty>}
          <div className="space-y-2">{incomeCats.map((x) => <Bar key={x.cat} tone="emerald" value={(x.amount / maxIn) * 100} label={`${LEDGER_CATS[x.cat].icon} ${LEDGER_CATS[x.cat].label}`} right={money(x.amount)} />)}</div>
        </Card>
        <Card title="❤️ Ausgaben nach Kategorie">
          {expenseCats.length === 0 && <Empty icon="🧘">Keine Ausgaben in diesem Zeitraum.</Empty>}
          <div className="space-y-2">{expenseCats.map((x) => <Bar key={x.cat} tone="rose" value={(-x.amount / maxOut) * 100} label={`${LEDGER_CATS[x.cat].icon} ${LEDGER_CATS[x.cat].label}`} right={money(x.amount)} />)}</div>
        </Card>
      </div>

      <Card title="📜 Journal" right={
        <div className="flex gap-1" role="group" aria-label="Filter">{([['ALL', 'Alle'], ['IN', 'Einnahmen'], ['OUT', 'Ausgaben']] as const).map(([k, l]) => <button key={k} onClick={() => setCatFilter(k)} className={`min-h-[36px] rounded-lg px-2.5 text-xs ring-1 ${catFilter === k ? 'bg-sky-700 text-white ring-sky-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{l}</button>)}</div>}>
        {list.length === 0 && <Empty icon="📭">Noch keine Buchungen. Spiele eine Schicht oder kaufe etwas ein.</Empty>}
        <ul className="divide-y divide-slate-800">
          {list.slice(0, limit).map((e, i) => (
            <li key={`${e.tick}-${e.cat}-${e.label}-${i}`} className="flex items-center gap-2 py-2 text-sm">
              <span className="w-6 shrink-0 text-center text-lg" aria-hidden>{LEDGER_CATS[e.cat].icon}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{e.label}</span><span className="block text-[0.6875rem] text-slate-500">Tag {e.day + 1} · {SHIFT_LABEL[e.shift]} · {LEDGER_CATS[e.cat].label}</span></span>
              <span className={`shrink-0 font-mono text-sm font-semibold ${e.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(e.amount)}</span>
            </li>
          ))}
        </ul>
        {list.length > limit && <div className="mt-2 text-center"><Btn tone="ghost" size="sm" onClick={() => setLimit((l) => l + 60)}>Mehr anzeigen ({list.length - limit})</Btn></div>}
      </Card>

      {s.lastReport && (
        <Card title={`🗓 Monatsabschluss ${s.lastReport.month}`} subtitle="Kennzahlen des letzten Abschlusses (inkl. bereits während des Monats gebuchter Posten)">
          <ul className="divide-y divide-slate-800 text-sm">{s.lastReport.lines.map((l) => <li key={l.label} className="flex justify-between gap-2 py-1.5"><span className="text-slate-300">{l.label}</span><span className={`font-mono ${l.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(l.amount)}</span></li>)}</ul>
          <div className="mt-2 flex justify-between border-t border-slate-700 pt-2 text-sm font-semibold"><span>Ergebnis</span><span className={s.lastReport.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{money(s.lastReport.profit)}</span></div>
        </Card>
      )}
    </div>
  );
}
