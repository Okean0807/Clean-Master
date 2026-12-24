import { trN } from '../i18n';
import { FRAUD, KIND_INFO, fraudOf, openFraud, fraudOptions, checkAccuracy, type FraudChoice } from '../engine/fraud';
import type { GameData } from '../types/state';
import { BossBudget } from './ModeCard';
import { useMemo, useState } from 'react';
import SteuerCard from './SteuerCard';
import CashForecastCard from './CashForecastCard';
import FixkostenCard from './FixkostenCard';
import PortfolioCard from './PortfolioCard';
import { useGameStore } from '../store/useGameStore';
import { SearchBar } from './Dynamics';
import { LEDGER_CATS, PERIOD_LABEL, filterLedger, summarizeLedger, type LedgerPeriod } from '../engine/ledger';
import { runway } from '../engine/insights';
import { Badge, Bar, Btn, Card, Empty, PageHeader, Stat, eur } from './ui';
import { useT, tr, nf, numLocale } from '../i18n';
import { DevelopmentCard } from './FinanzExtras';
import { AnnualArchiveCard, DebtCard, ExitCard } from './V158';

const PERIODS: LedgerPeriod[] = ['DAY', 'WEEK', 'MONTH', 'LAST_MONTH', 'ALL'];
const money = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** Buchhaltung: Einnahmen & Ausgaben als Journal, nach Kategorie und Zeitraum filterbar; dazu Liquidität und Runway. */
const CASHFLOW_ONLY = /^(Kredittilgung|Sondertilgung|Privatentnahme)/;
export default function BuchhaltungView() {
  const s = useGameStore(); const t = useT();
  const [period, setPeriod] = useState<LedgerPeriod>('WEEK');
  const [limit, setLimit] = useState(40);
  const [showAllInv, setShowAllInv] = useState(false);
  const [catFilter, setCatFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL'); const [q, setQ] = useState('');
  const entries = useMemo(() => filterLedger(s, period), [s.ledger, s.day, s.shift, period]);
  const sum = useMemo(() => summarizeLedger(entries), [entries]);
  const rw = runway(s);
  const pending = s.invoices.reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const incomeCats = sum.byCat.filter((x) => x.amount > 0);
  const expenseCats = sum.byCat.filter((x) => x.amount < 0);
  const maxIn = Math.max(1, ...incomeCats.map((x) => x.amount));
  const maxOut = Math.max(1, ...expenseCats.map((x) => -x.amount));
  const needle = q.trim().toLowerCase();
  const list = [...entries].reverse().filter((e) => (catFilter === 'ALL' || (catFilter === 'IN') === e.amount > 0) && (!needle || `${e.label} ${LEDGER_CATS[e.cat].label}`.toLowerCase().includes(needle)));

  if (s.boss) return <BossBudget />;
  return (
    <div className="space-y-4">
      <PageHeader title="📒 Buchhaltung" hint="Zeigt jeden Euro, der rein- oder rausgeht. So siehst du, wo dein Geld bleibt.">Jeder Euro, der ein- oder ausgeht, steht hier im Journal – nach Kategorie und Zeitraum. Offene Rechnungen sind noch kein Geld auf dem Konto.</PageHeader>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat icon="💶" label="Liquidität (Kasse)" value={eur(s.cash)} tone={s.cash < 0 ? 'red' : 'green'} sub={s.debt > 0 ? `Schulden ${eur(s.debt)}` : 'schuldenfrei'} />
        <Stat icon="🧾" label="Offene Rechnungen" value={eur(pending)} tone="sky" sub={`${s.invoices.length} Posten, noch nicht eingegangen`} />
        <Stat icon="🛟" label="Runway" value={`${trN(rw.days, 'Tage')}`} tone={rw.level === 'OK' ? 'green' : rw.level === 'WARN' ? 'amber' : 'red'} sub={`Fixkosten ≈ ${eur(rw.costs)}/Monat`}>
          <Bar tip="Runway: Wie viele Tage die Kasse bei den aktuellen Kosten reicht. Unter 10 Tagen wird es kritisch – Rechnungen eintreiben, Ausgaben bremsen." label="Reichweite der Kasse" value={Math.min(100, (rw.days / 90) * 100)} tone={rw.level === 'OK' ? 'emerald' : rw.level === 'WARN' ? 'amber' : 'rose'} />
        </Stat>
        <Stat icon="📆" label="Monat" value={`Tag ${(s.day % 30) + 1}/30`} sub={s.lastReport ? `Letzter Abschluss: ${s.lastReport.profit >= 0 ? '+' : ''}${eur(s.lastReport.profit)}` : 'Noch kein Abschluss'} tone={s.lastReport && s.lastReport.profit < 0 ? 'red' : 'slate'} />
      </div>

      {s.invoices.length > 0 && <Card title={`🧾 Offene Rechnungen (${s.invoices.length})`} subtitle="Nach Kunde. Zahlungsaufschub-Bitten und Betrugsfälle stehen weiter unten.">
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2" data-testid="open-invoices">{[...s.invoices].sort((a, b) => a.dueDay - b.dueDay).slice(0, showAllInv ? 9999 : 12).map((i) => <li key={i.id} className="subcard p-2"><div className="flex justify-between gap-2"><span className="min-w-0 truncate">{i.clientName} · fällig Tag {i.dueDay + 1}{i.dueDay < s.day ? ' (überfällig)' : ''}</span><b className="shrink-0">{eur(i.amountNet + i.vatAmount)}</b></div>{i.calc && (i.calc.promised !== i.calc.billed || i.calc.deductionPct > 0) ? <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[0.6875rem] text-slate-400" data-testid={`inv-calc-${i.id}`}><span>{t('Endpreis')} {eur(i.calc.promised)}</span><span>→ {i.calc.hoursPromised !== undefined ? `${t('Ist-Zeit')} ${nf(i.calc.hoursBilled ?? 0, 1)}/${nf(i.calc.hoursPromised, 1)} ${t('Std.')} ` : ''}{eur(i.calc.billed)}</span>{i.calc.deductionPct > 0 && <span>→ −{i.calc.deductionPct} % {t('Beanstandung')}</span>}<span>= {eur(i.amountNet)}</span></div> : null}{i.extras?.length ? <div className="mt-0.5 space-y-0.5 text-[0.6875rem] text-slate-400" data-testid={`inv-extras-${i.id}`}><div className="flex justify-between gap-2"><span>{t('Leistung')}</span><span>{eur(i.amountNet - i.extras.reduce((a, x) => a + x.amount, 0))}</span></div>{i.extras.map((x) => <div key={x.key} className="flex justify-between gap-2"><span>{t(x.label)}</span><span>{eur(x.amount)}</span></div>)}</div> : null}</li>)}</ul>
        {s.invoices.length > 12 && <div className="mt-2 text-center"><Btn tone="ghost" size="sm" onClick={() => setShowAllInv((v) => !v)} data-testid="inv-showall">{showAllInv ? 'Weniger anzeigen' : `Alle anzeigen (${s.invoices.length})`}</Btn></div>}
      </Card>}
      <FixkostenCard />
      <CashForecastCard />
      <PortfolioCard />
      <SteuerCard />
      <FraudCard />
      <DevelopmentCard />
      <AnnualArchiveCard />
      <DebtCard />
      <ExitCard />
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
        <div className="mb-2"><SearchBar value={q} onChange={setQ} placeholder="Buchungen suchen (Text, Kategorie)" testid="ledger-search" count={list.length} total={entries.length} /></div>
        {(() => { const op = s.ledger.filter((e) => e.cat === 'OPENING'); if (!op.length) return null; const pos = op.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0); const neg = op.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0);
          return <div className="mb-2 rounded-lg bg-slate-800/60 p-2 text-xs text-slate-300" data-testid="opening-sum">{tr('Eröffnungsbilanz: Startkapital')} <b>{eur(pos)}</b> {tr('(Eigenkapital + Darlehen)')} · {tr('Startkosten')} <b>{eur(neg)}</b> = {tr('Startkasse')} <b>{eur(pos + neg)}</b></div>; })()}
        {list.length === 0 && <Empty icon="📭">Noch keine Buchungen. Spiele einen Tag oder kaufe etwas ein.</Empty>}
        <ul className="divide-y divide-slate-800">
          {list.slice(0, limit).map((e, i) => (
            <li key={`${e.tick}-${e.cat}-${e.label}-${i}`} className="flex items-center gap-2 py-2 text-sm">
              <span className="w-6 shrink-0 text-center text-lg" aria-hidden>{LEDGER_CATS[e.cat].icon}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{e.label}</span><span className="block text-[0.6875rem] text-slate-500">Tag {e.day + 1} · {LEDGER_CATS[e.cat].label}</span></span>
              <span className={`shrink-0 font-mono text-sm font-semibold ${e.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(e.amount)}</span>
            </li>
          ))}
        </ul>
        {list.length > limit && <div className="mt-2 text-center"><Btn tone="ghost" size="sm" onClick={() => setLimit((l) => l + 60)}>Mehr anzeigen ({list.length - limit})</Btn></div>}
      </Card>

      {s.lastReport && (
        <Card title={`🗓 Monatsabschluss ${s.lastReport.month}`} subtitle="Kennzahlen des letzten Abschlusses (inkl. bereits während des Monats gebuchter Posten)">
          <ul className="divide-y divide-slate-800 text-sm">{s.lastReport.lines.filter((l) => !CASHFLOW_ONLY.test(l.label)).map((l) => <li key={l.label} className="flex justify-between gap-2 py-1.5"><span className="text-slate-300">{l.label}</span><span className={`font-mono ${l.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(l.amount)}</span></li>)}</ul>
          <div className="mt-2 flex justify-between border-t border-slate-700 pt-2 text-sm font-semibold"><span>Betriebsergebnis (ohne Tilgung &amp; Privatentnahme)</span><span className={s.lastReport.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{money(s.lastReport.profit)}</span></div>
          {s.lastReport.recon && (
            <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-sm" data-testid="month-recon">
              <div className="mb-1 text-xs font-semibold text-slate-400">Cashflow: Betriebsergebnis − Tilgung − Privatentnahme ± Sonstiges = Änderung der Kasse</div>
              <div className="flex justify-between gap-2 py-0.5"><span className="text-slate-400">Kasse am Monatsanfang</span><span className="font-mono">{money(s.lastReport.recon.startCash)}</span></div>
              <div className="flex justify-between gap-2 py-0.5"><span className="text-slate-300">Betriebsergebnis</span><span className={`font-mono ${s.lastReport.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(s.lastReport.profit)}</span></div>
              {s.lastReport.recon.items.map((x) => <div key={x.label} className="flex justify-between gap-2 py-0.5"><span className="text-slate-400">{x.label}</span><span className={`font-mono ${x.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(x.amount)}</span></div>)}
              <div className="mt-1 flex justify-between gap-2 border-t border-slate-700 pt-1 font-semibold"><span>Kasse nach Abschluss</span><span className="font-mono">{money(s.lastReport.recon.endCash)}</span></div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/** v1.17: Betrugsversuche – Hinweise sind nur Indizien; ehrliche Folgen je Antwort. */
export function FraudCard() {
  const s = useGameStore() as unknown as GameData & { answerFraud: (id: string, c: FraudChoice) => { message: string }; trainFraud: () => { message: string }; buyFraudInsurance: () => { message: string }; cancelFraudInsurance: () => { message: string } };
  const [msg, setMsg] = useState('');
  const f = fraudOf(s); const open = openFraud(s); const done = f.cases.filter((c) => c.status === 'DONE').slice(-4).reverse();
  if (!open.length && !done.length && !f.trained && s.day < FRAUD.fromDay) return null;
  const say = (r: { message: string }) => setMsg(r.message);
  return (
    <Card title="🕵️ Betrugsversuche" subtitle="Nicht jede Forderung ist echt – und nicht jede verdächtige ist Betrug." tone={open.length ? 'amber' : 'slate'} right={<Badge tone="slate">{tr(`${eur(f.saved)} gespart · ${eur(f.lost)} verloren`)}</Badge>}>
      <div className="space-y-3" data-testid="fraud">
        {open.map((c) => (
          <div key={c.id} className="subcard p-3" data-testid={`fraud-${c.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-medium">{KIND_INFO[c.kind].icon} {c.title} · {eur(c.amount)}</div><Badge tone={c.expiresDay - s.day <= 1 ? 'red' : 'amber'}>bis Tag {c.expiresDay + 1}</Badge></div>
            <p className="mt-1 text-xs text-slate-300">{c.text}</p>
            <ul className="mt-1 list-disc pl-4 text-xs text-amber-200">{c.clues.length ? c.clues.map((x) => <li key={x}>{x}</li>) : <li className="text-slate-400">Auf den ersten Blick nichts Auffälliges.</li>}</ul>
            {c.checked && <div className="mt-1 text-xs font-medium text-sky-300" data-testid="fraud-verdict">🔎 Prüfung: {c.verdict === 'BETRUG' ? 'sieht nach Betrug aus' : 'scheint echt zu sein'} ({Math.round(checkAccuracy(s) * 100)} % Trefferquote)</div>}
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">{fraudOptions(s, c).map((o) => <button key={o.id} disabled={o.id === 'CHECK' && c.checked} onClick={() => say(s.answerFraud(c.id, o.id))} className="rounded-lg bg-slate-800 p-2 text-left text-xs hover:bg-slate-700 disabled:opacity-40" data-testid={`fraud-${o.id}`}><b className="text-slate-100">{o.label}</b><div className="text-slate-400">{o.hint}</div></button>)}</div>
          </div>
        ))}
        {!open.length && <p className="text-xs text-slate-400">Aktuell keine verdächtige Forderung. Bei Rechnungen mit neuer IBAN, Druck oder Drohung: erst prüfen.</p>}
        {done.length > 0 && <ul className="space-y-0.5 text-xs text-slate-400">{done.map((c) => <li key={c.id}>Tag {c.day + 1}: {c.result}</li>)}</ul>}
        {!f.trained && s.day >= FRAUD.fromDay && <Btn size="sm" tone="ghost" onClick={() => say(s.trainFraud())} data-testid="fraud-train">{tr(`🎓 Betrugs-Schulung (${FRAUD.trainCost} €): Prüfungen kostenlos, bessere Trefferquote`)}</Btn>}
        {s.day >= FRAUD.fromDay && (
          <div className="subcard p-3 text-xs" data-testid="fraud-insurance">
            <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-slate-100">🛡️ Betrugsversicherung</b><Badge tone={f.insured ? 'green' : 'slate'}>{f.insured ? `aktiv · nächster Beitrag Tag ${(f.nextPremium ?? 0) + 1}` : 'nicht versichert'}</Badge></div>
            <p className="mt-1 text-slate-400">{tr(`${FRAUD.premium} € alle ${FRAUD.premiumEvery} Tage. Erstattet ${Math.round(FRAUD.cover * 100)} % des Schadens über ${FRAUD.deductible} € Selbstbeteiligung – nur bei vorher geprüften Fällen und nicht bei Mitarbeiter-Betrug. Bisher erstattet: ${eur(f.refunded ?? 0)}.`)}</p>
            <div className="mt-2">{f.insured ? <Btn size="sm" tone="ghost" onClick={() => say(s.cancelFraudInsurance())} data-testid="fraud-ins-cancel">Kündigen</Btn> : <Btn size="sm" tone="ghost" onClick={() => say(s.buyFraudInsurance())} data-testid="fraud-ins-buy">Abschließen ({FRAUD.premium} €)</Btn>}</div>
          </div>
        )}
        {msg && <p className="text-xs text-emerald-300" role="status">{msg}</p>}
      </div>
    </Card>
  );
}
