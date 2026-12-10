import { useMemo, useState } from 'react';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { DAYS_PER_MONTH } from '../engine/simulation';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { KIND_LABEL, calendarEvents, dayCard, worstRisk, type CalEvent, type CalTone } from '../engine/calendar';
import { Badge, Btn, Card, Empty, PageHeader, eur } from './ui';
import Hint from './Hint';
import { RoomScene } from './Visuals';

const TONE: Record<CalTone, string> = { green: 'bg-emerald-900/60 text-emerald-200', red: 'bg-rose-900/60 text-rose-200', amber: 'bg-amber-900/60 text-amber-200', sky: 'bg-sky-900/60 text-sky-200', violet: 'bg-violet-900/60 text-violet-200', slate: 'bg-slate-800 text-slate-300' };
const RISK_RING = { HOCH: 'ring-2 ring-rose-500', WARN: 'ring-2 ring-amber-500', INFO: '' } as const;

function Cell({ day, events, today, selected, risk, onPick }: { day: number; events: CalEvent[]; today: boolean; selected: boolean; risk: 'INFO' | 'WARN' | 'HOCH' | null; onPick: () => void }) {
  const shown = events.filter((e) => e.kind !== 'STAFF' || events.length < 4).slice(0, 5);
  return (
    <button type="button" onClick={onPick} aria-pressed={selected} aria-label={`Tag ${day + 1}, ${WEEKDAY_NAMES[day % 7]}, ${events.length} Ereignisse`} className={`flex min-h-[64px] flex-col rounded-lg border p-1 text-left ${selected ? 'border-sky-400 bg-slate-800' : today ? 'border-sky-700 bg-slate-900' : 'border-slate-800 bg-slate-950/50'} ${risk ? RISK_RING[risk] : ''}`}>
      <div className="flex items-center justify-between text-[0.6875rem]"><b>{day + 1}</b><span className="text-slate-500">{WEEKDAY_NAMES[day % 7]}</span></div>
      <div className="mt-0.5 flex flex-wrap gap-0.5">{shown.map((e) => <span key={e.id} title={e.label} className={`grid h-5 min-w-[20px] place-items-center rounded px-0.5 text-[0.6875rem] ${TONE[e.tone]}`}>{e.icon}</span>)}{events.length > shown.length && <span className="text-[0.625rem] text-slate-500">+{events.length - shown.length}</span>}</div>
    </button>
  );
}

export default function CalendarView() {
  const s = useGameStore(); const setTab = useUiStore((u) => u.setTab);
  const [mode, setMode] = useState<'week' | 'month'>('week');
  const [offset, setOffset] = useState(0); // Wochen bzw. Monate relativ zu heute
  const [pick, setPick] = useState(s.day);
  const span = mode === 'week' ? 7 : DAYS_PER_MONTH;
  const base = mode === 'week' ? s.day - (s.day % 7) : s.day - (s.day % DAYS_PER_MONTH);
  const start = Math.max(0, base + offset * span); const end = start + span - 1;
  const events = useMemo(() => calendarEvents(s, start, end), [s.day, s.shift, s.invoices, s.contracts, s.events, s.offers, s.inspections, s.counters, s.employees, s.packMode, start, end]);
  const byDay = (d: number) => events.filter((e) => e.day === d);
  const card = useMemo(() => dayCard(s, pick), [s.day, s.shift, s.invoices, s.contracts, s.events, s.offers, s.employees, s.chemicals, s.machines, s.fleet, s.loadouts, s.packMode, s.ledger, pick]);
  const days = Array.from({ length: span }, (_, i) => start + i);
  const risks = useGameMemo(s, () => { const m = new Map<number, ReturnType<typeof worstRisk>>(); for (let d = Math.max(s.day, start); d <= end; d++) m.set(d, worstRisk(dayCard(s, d).risks)); return m; }, [start, end]); // v1.30: nicht je Render und Zelle neu
  const go = (d: number) => { if (d >= 0) setOffset(d); };
  const legend = (['INCOME', 'MONTH_END', 'URGENT', 'TENDER', 'INSPECTION', 'STAFF', 'SHIFTS'] as const);
  const sample: Record<string, string> = { INCOME: '💶', MONTH_END: '📕', URGENT: '⚖️', TENDER: '🏛', INSPECTION: '🔍', STAFF: '👪', SHIFTS: '🧹' };
  return (
    <div className="space-y-3">
      <PageHeader title="Kalender">Zahlungen, Abschluss, Fristen und Einsätze auf einen Blick. Tippe einen Tag für die Tageskarte.</PageHeader>
      <Card title={<>📆 {mode === 'week' ? 'Woche' : 'Monat'}<Hint title="Kalender" text="Farbige Symbole zeigen, was an dem Tag passiert. Ein roter oder gelber Rahmen heißt: dort droht ein Problem." /></>}
        right={<div className="flex flex-wrap gap-1.5">
          <Btn size="sm" tone="ghost" disabled={start <= 0} onClick={() => go(offset - 1)} aria-label="Zurück">◀</Btn>
          <Btn size="sm" tone="ghost" onClick={() => { go(0); setPick(s.day); }}>Heute</Btn>
          <Btn size="sm" tone="ghost" onClick={() => go(offset + 1)} aria-label="Weiter">▶</Btn>
          {(['week', 'month'] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setOffset(0); }} className={`min-h-[32px] rounded-lg px-2.5 text-xs ring-1 ${mode === m ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-950 text-slate-300 ring-slate-700'}`}>{m === 'week' ? 'Woche' : 'Monat'}</button>)}
        </div>}
        subtitle={`Tag ${start + 1} – ${end + 1}`}>
        <div className={`grid gap-1.5 ${mode === 'week' ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-5 sm:grid-cols-10'}`}>
          {days.map((d) => { const ev = byDay(d); const risk = d >= s.day ? (risks.get(d) ?? null) : null; return <Cell key={d} day={d} events={ev} today={d === s.day} selected={d === pick} risk={risk === 'INFO' ? null : risk} onPick={() => setPick(d)} />; })}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">{legend.map((k) => <Badge key={k}>{sample[k]} {KIND_LABEL[k]}</Badge>)}</div>
      </Card>

      <Card title={`🗒 Tageskarte · Tag ${pick + 1} (${WEEKDAY_NAMES[pick % 7]})`} tone={card.risks.some((r) => r.level === 'HOCH') ? 'red' : card.risks.some((r) => r.level === 'WARN') ? 'amber' : undefined}
        right={<Badge tone={card.today ? 'sky' : card.past ? 'slate' : 'green'}>{card.today ? 'heute' : card.past ? 'Rückblick' : `in ${pick - s.day} T`}</Badge>}>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="subcard p-2"><div className="label">Einsätze</div><b className="text-base">{card.past ? '–' : card.visits.length}</b></div>
          <div className="subcard p-2"><div className="label">{card.past ? 'Einnahmen' : 'Erwartet ein'}</div><b className="text-base text-emerald-300">{eur(card.income)}</b>{!card.past && card.billing > 0 && <div className="text-[0.625rem] text-slate-500">+ {eur(card.billing)} fakturiert</div>}</div>
          <div className="subcard p-2"><div className="label">{card.past ? 'Ausgaben' : 'Erwartet aus'}</div><b className="text-base text-rose-300">{eur(card.expense)}</b></div>
        </div>
        {!card.past && card.visits.length > 0 && (
          <div className="mt-2"><div className="label">Objekte &amp; Personal</div>
            <ul className="space-y-1.5">{card.visits.map((v) => <li key={v.contract.id} className="subcard flex items-center gap-2 p-1.5 text-sm"><RoomScene type={v.contract.offer.serviceType} size={40} /><div className="min-w-0 flex-1"><div className="truncate font-medium">{v.contract.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{v.shiftLabel} · 👷 {v.empName}</div></div></li>)}</ul>
          </div>
        )}
        {!card.past && card.visits.length === 0 && <div className="mt-2"><Empty icon="🛋">Keine Einsätze an diesem Tag.</Empty></div>}
        {card.risks.length > 0 && (
          <div className="mt-2"><div className="label">Risiken &amp; Hinweise</div>
            <ul className="space-y-1">{card.risks.map((r, i) => <li key={i} className={`flex items-center justify-between gap-2 rounded-lg border p-2 text-sm ${r.level === 'HOCH' ? 'border-rose-800 bg-rose-950/40' : r.level === 'WARN' ? 'border-amber-800 bg-amber-950/30' : 'border-slate-800 bg-slate-900/50'}`}><span>{r.level === 'HOCH' ? '🔴' : r.level === 'WARN' ? '🟡' : 'ℹ️'} {r.text}</span>{r.tab && <Btn size="sm" tone="ghost" onClick={() => setTab(r.tab!)}>Öffnen</Btn>}</li>)}</ul>
          </div>
        )}
        {card.events.filter((e) => e.kind !== 'SHIFTS' && e.kind !== 'STAFF').length > 0 && (
          <div className="mt-2"><div className="label">Ereignisse</div>
            <ul className="space-y-1">{card.events.filter((e) => e.kind !== 'SHIFTS' && e.kind !== 'STAFF').map((e) => <li key={e.id} className="flex items-center justify-between gap-2 text-sm"><span className={`rounded px-1.5 py-0.5 ${TONE[e.tone]}`}>{e.icon} {e.label}</span>{e.amount !== undefined && <b className={e.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{e.amount >= 0 ? '+' : ''}{eur(e.amount)}</b>}</li>)}</ul>
          </div>
        )}
        {card.past && card.income === 0 && card.expense === 0 && <Empty icon="📜">Für diesen Tag gibt es keine Buchungen im Journal.</Empty>}
      </Card>
    </div>
  );
}
