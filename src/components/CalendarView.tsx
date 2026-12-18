import { TourSavingChip } from './TourSaving';
import { useMemo, useState } from 'react';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { DAYS_PER_MONTH } from '../engine/simulation';
import { dateOf, fmtDate, fmtShort, holidayOfDay, holidayOf, monthGrid, monthLabel, realSeason, REAL_SEASON_LABEL, WD_SHORT, MONTH_NAMES, dayOfDate, daysInMonth } from '../engine/realCalendar';
import { nextVisitOf } from '../engine/guide';
import { KIND_LABEL, calendarEvents, dayCard, worstRisk, type CalEvent, type CalTone } from '../engine/calendar';
import { Badge, Btn, Card, Empty, PageHeader, eur } from './ui';
import { tr } from '../i18n';
import Hint from './Hint';
import { RoomScene } from './Visuals';
import { DispatchTop, WeekSlots, SlotPicker, SubSheet, LeaveDialog } from './DispatchBoard';
import EinsatzPlaner from './EinsatzPlaner';
import OfferDetailModal from './OfferDetailModal';
import { OpenOffersPanel } from './DispatchBoard';

const TONE: Record<CalTone, string> = { green: 'bg-emerald-900/60 text-emerald-200', red: 'bg-rose-900/60 text-rose-200', amber: 'bg-amber-900/60 text-amber-200', sky: 'bg-sky-900/60 text-sky-200', violet: 'bg-violet-900/60 text-violet-200', slate: 'bg-slate-800 text-slate-300' };
const RISK_RING = { HOCH: 'ring-2 ring-rose-500', WARN: 'ring-2 ring-amber-500', INFO: '' } as const;

function Cell({ day, events, today, selected, risk, onPick }: { day: number; events: CalEvent[]; today: boolean; selected: boolean; risk: 'INFO' | 'WARN' | 'HOCH' | null; onPick: () => void }) {
  const shown = events.filter((e) => e.kind !== 'STAFF' || events.length < 4).slice(0, 5);
  return (
    <button type="button" onClick={onPick} aria-pressed={selected} aria-label={`${fmtDate(day)}, Tag ${day + 1}, ${WD_SHORT[day % 7]}, ${events.length} Ereignisse`} className={`flex min-h-[64px] flex-col rounded-lg border p-1 text-left ${selected ? 'border-sky-400 bg-slate-800' : today ? 'border-sky-700 bg-slate-900' : 'border-slate-800 bg-slate-950/50'} ${risk ? RISK_RING[risk] : ''}`}>
      <div className="flex items-center justify-between text-[0.6875rem]"><b>{dateOf(day).d}{holidayOfDay(day) && <span title={holidayOfDay(day) ?? ''} className="ml-0.5 text-rose-400">●</span>}</b><span className="text-slate-500">{WD_SHORT[day % 7]}</span></div>
      <div className="mt-0.5 flex flex-wrap gap-0.5">{shown.map((e) => <span key={e.id} title={e.label} className={`grid h-5 min-w-[20px] place-items-center rounded px-0.5 text-[0.6875rem] ${TONE[e.tone]}`}>{e.icon}</span>)}{events.length > shown.length && <span className="text-[0.625rem] text-slate-500">+{events.length - shown.length}</span>}</div>
    </button>
  );
}

export default function CalendarView() {
  const s = useGameStore(); const setTab = useUiStore((u) => u.setTab); const openOffer = useUiStore((u) => u.openOffer); const openContract = useUiStore((u) => u.openContract);
  const [mode, setMode] = useState<'week' | 'month' | 'year'>('week');
  const t0 = dateOf(s.day); const [ym, setYm] = useState({ y: t0.y, m: t0.m });
  const [offset, setOffset] = useState(0); // Wochen bzw. Monate relativ zu heute
  const [pick, setPick] = useState(s.day);
  const span = mode === 'week' ? 7 : daysInMonth(ym.y, ym.m);
  const base = s.day - (s.day % 7);
  const start = mode === 'week' ? Math.max(0, base + offset * 7) : Math.max(0, dayOfDate(ym.y, ym.m, 1)); const end = mode === 'week' ? start + 6 : dayOfDate(ym.y, ym.m, span);
  const stepMonth = (k: number) => setYm((v) => { const n = v.y * 12 + v.m + k; return { y: Math.floor(n / 12), m: n % 12 }; });
  const stepYear = (k: number) => setYm((v) => ({ y: v.y + k, m: v.m }));
  const events = useMemo(() => calendarEvents(s, start, end), [s.day, s.shift, s.invoices, s.contracts, s.events, s.offers, s.inspections, s.counters, s.employees, s.packMode, start, end]);
  const yStart = Math.max(0, dayOfDate(ym.y, 0, 1)); const yEnd = dayOfDate(ym.y, 11, 31);
  const yearEv = useMemo(() => (mode === 'year' ? calendarEvents(s, yStart, yEnd) : []), [mode, s.day, s.contracts, s.offers, s.employees, s.invoices, yStart, yEnd]); // eslint-disable-line react-hooks/exhaustive-deps
  const weekOffers = useMemo(() => { const ev = events.filter((e) => e.offerId); const seen = new Set(ev.map((e) => e.offerId)); const extra = s.day >= start && s.day <= end ? s.offers.filter((o) => !seen.has(o.id)).map((o) => ({ id: `wk_${o.id}`, day: s.day, kind: 'OFFER' as const, icon: '📥', label: `${tr('Angebot')}: ${o.clientName} (${tr('bis')} ${fmtShort(s.day + (o.expiresInDays ?? 0))})`, tone: 'sky' as never, offerId: o.id })) : []; return [...ev, ...extra]; }, [events, s.offers, s.day, start, end]); // eslint-disable-line react-hooks/exhaustive-deps
  const byDay = (d: number) => events.filter((e) => e.day === d);
  const card = useMemo(() => dayCard(s, pick), [s.day, s.shift, s.invoices, s.contracts, s.events, s.offers, s.employees, s.chemicals, s.machines, s.fleet, s.loadouts, s.packMode, s.ledger, pick]);
  const days = Array.from({ length: mode === 'week' ? 7 : 0 }, (_, i) => start + i);
  const cells = mode === 'month' ? monthGrid(ym.y, ym.m) : [];
  const risks = useGameMemo(s, () => { const m = new Map<number, ReturnType<typeof worstRisk>>(); for (let d = Math.max(s.day, start); d <= end; d++) m.set(d, worstRisk(dayCard(s, d).risks)); return m; }, [start, end]); // v1.30: nicht je Render und Zelle neu
  const go = (d: number) => { if (d >= 0) setOffset(d); };
  const legend = (['INCOME', 'MONTH_END', 'URGENT', 'TENDER', 'INSPECTION', 'STAFF', 'SHIFTS', 'ABSENCE', 'SUB', 'OFFER'] as const);
  const sample: Record<string, string> = { INCOME: '💶', MONTH_END: '📕', URGENT: '⚖️', TENDER: '🏛', INSPECTION: '🔍', STAFF: '👪', SHIFTS: '🧹', ABSENCE: '🌴', SUB: '⚠️', OFFER: '📥' };
  return (
    <div className="space-y-3">
      <PageHeader title="Kalender">Einsatzplan & Disposition: Aufträge einplanen, Personal, Inventar, Urlaub und Vertretung – alles hier. Tippe einen Tag für die Tageskarte.</PageHeader>
      {(() => { const nv = nextVisitOf(s, 14, s.day); return nv ? <div className="rounded-lg bg-slate-800/60 p-2 text-sm text-slate-200" data-testid="cal-next-visit">📍 {tr('Nächster Einsatz')}: <b>{tr(nv.label)}</b> · {nv.title}</div> : null; })()}
      <DispatchTop />
      <OpenOffersPanel />
      <Card title={<>📆 {mode === 'week' ? 'Woche' : mode === 'month' ? monthLabel(ym.y, ym.m) : `Jahr ${ym.y}`}<Hint title="Kalender" text="Echter Kalender (Start Januar 2026): echte Monatslängen, Wochentage und Feiertage. Farbige Symbole zeigen, was an dem Tag passiert. Ein roter oder gelber Rahmen heißt: dort droht ein Problem." /></>}
        right={<div className="flex flex-wrap gap-1.5">
          <Btn size="sm" tone="ghost" disabled={mode === 'week' && start <= 0} onClick={() => (mode === 'week' ? go(offset - 1) : mode === 'month' ? stepMonth(-1) : stepYear(-1))} aria-label="Zurück" data-testid="cal-prev">◀</Btn>
          <Btn size="sm" tone="ghost" onClick={() => { setOffset(0); setYm({ y: t0.y, m: t0.m }); setPick(s.day); }}>Heute</Btn>
          <Btn size="sm" tone="ghost" onClick={() => (mode === 'week' ? go(offset + 1) : mode === 'month' ? stepMonth(1) : stepYear(1))} aria-label="Weiter" data-testid="cal-next">▶</Btn>
          {(['week', 'month', 'year'] as const).map((m) => <button key={m} aria-pressed={mode === m} data-testid={`cal-mode-${m}`} onClick={() => { setMode(m); setOffset(0); }} className={`min-h-[32px] rounded-lg px-2.5 text-xs ring-1 ${mode === m ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-950 text-slate-300 ring-slate-700'}`}>{m === 'week' ? 'Woche' : m === 'month' ? 'Monat' : 'Jahr'}</button>)}
        </div>}
        subtitle={mode === 'year' ? `${REAL_SEASON_LABEL[realSeason(ym.m)]} · 12 Monate` : `${fmtShort(start)} – ${fmtShort(end)} · ${REAL_SEASON_LABEL[realSeason(dateOf(start).m)]}`}>
        {mode === 'week' && <WeekSlots start={start} pick={pick} onPick={setPick} offers={weekOffers} />}
        {mode === 'month' && <div data-testid="cal-month">
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[0.6875rem] text-slate-500">{WD_SHORT.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => d === null ? <span key={`n${i}`} /> : d < 0 ? <span key={`p${i}`} className="min-h-[56px] rounded-lg border border-transparent p-1 text-[0.6875rem] text-slate-700">{dateOf(d).d}</span> : (() => { const ev = byDay(d); const risk = d >= s.day ? (risks.get(d) ?? null) : null; return <Cell key={`d${d}`} day={d} events={ev} today={d === s.day} selected={d === pick} risk={risk === 'INFO' ? null : risk} onPick={() => setPick(d)} />; })())}
          </div>
        </div>}
        {mode === 'year' && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="cal-year">
          {MONTH_NAMES.map((name, m) => { const cur = ym.y === t0.y && m === t0.m; const g = monthGrid(ym.y, m); const hol = Array.from({ length: daysInMonth(ym.y, m) }, (_, i) => holidayOf(ym.y, m, i + 1)).filter(Boolean).length;
            return <button key={name} type="button" data-testid={`cal-m-${m}`} onClick={() => { setYm({ y: ym.y, m }); setMode('month'); }} className={`subcard p-2 text-left ${cur ? 'ring-2 ring-sky-400' : ''}`}>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold"><span>{name}</span><span className="text-[0.625rem] text-slate-500">{REAL_SEASON_LABEL[realSeason(m)].split(' ')[0]}{hol > 0 ? ` · ${hol} Ft.` : ''}</span></div>
              {(() => { const a = dayOfDate(ym.y, m, 1), b = dayOfDate(ym.y, m, daysInMonth(ym.y, m)); const ev = yearEv.filter((e) => e.day >= a && e.day <= b); const nOff = new Set(ev.filter((e) => e.offerId).map((e) => e.offerId)).size; const nVis = ev.filter((e) => e.kind === 'SHIFTS').length; const nAbs = ev.filter((e) => e.kind === 'ABSENCE').length; const nPay = ev.filter((e) => e.kind === 'INCOME').length;
                return <div className="mb-1 flex flex-wrap gap-1 text-[0.625rem]" data-testid={`cal-ind-${m}`}>{nOff > 0 && <span className="rounded bg-sky-900/70 px-1 text-sky-100" title="Neue Angebote">📥 {nOff}</span>}{nVis > 0 && <span className="rounded bg-emerald-900/70 px-1 text-emerald-100" title="Einsätze">🧹 {nVis}</span>}{nAbs > 0 && <span className="rounded bg-amber-900/70 px-1 text-amber-100" title="Urlaub / Krank / Unfall">🌴 {nAbs}</span>}{nPay > 0 && <span className="rounded bg-slate-700 px-1 text-slate-100" title="Zahlungseingänge">💶 {nPay}</span>}{!nOff && !nVis && !nAbs && !nPay && <span className="text-slate-600">–</span>}</div>; })()}
              <div className="grid grid-cols-7 gap-px text-center text-[0.5625rem] leading-4">{g.map((d, i) => d === null ? <span key={`n${i}`} /> : <span key={`d${i}`} className={`rounded ${d === s.day ? 'bg-sky-500 font-bold text-white' : holidayOfDay(d) ? 'text-rose-400' : d < s.day ? 'text-slate-600' : 'text-slate-300'}`}>{dateOf(d).d}</span>)}</div>
            </button>; })}
        </div>}
        <div className="mt-2 flex flex-wrap gap-1.5">{legend.map((k) => <Badge key={k}>{sample[k]} {KIND_LABEL[k]}</Badge>)}</div>
      </Card>

      <Card title={`🗒 Tageskarte · ${fmtDate(pick)} (Tag ${pick + 1})${holidayOfDay(pick) ? ' · ' + holidayOfDay(pick) : ''}`} tone={card.risks.some((r) => r.level === 'HOCH') ? 'red' : card.risks.some((r) => r.level === 'WARN') ? 'amber' : undefined}
        right={<Badge tone={card.today ? 'sky' : card.past ? 'slate' : 'green'}>{card.today ? 'heute' : card.past ? 'Rückblick' : `in ${pick - s.day} T`}</Badge>}>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="subcard p-2"><div className="label">Einsätze</div><b className="text-base">{card.past ? '–' : card.visits.length}</b></div>
          <div className="subcard p-2"><div className="label">{card.past ? 'Einnahmen' : 'Erwartet ein'}</div><b className="text-base text-emerald-300">{eur(card.income)}</b>{!card.past && card.billing > 0 && <div className="text-[0.625rem] text-slate-500">+ {eur(card.billing)} fakturiert</div>}</div>
          <div className="subcard p-2"><div className="label">{card.past ? 'Ausgaben' : 'Erwartet aus'}</div><b className="text-base text-rose-300">{eur(card.expense)}</b></div>
        </div>
        {!card.past && card.visits.length > 0 && (
          <div className="mt-2"><div className="label">Objekte &amp; Personal</div>
            <ul className="space-y-1.5">{card.visits.map((v) => <li key={v.contract.id} role="button" tabIndex={0} data-testid={`visit-${v.contract.id}`} onClick={() => openContract(v.contract.id)} onKeyDown={(e) => e.key === 'Enter' && openContract(v.contract.id)} className="subcard flex cursor-pointer items-center gap-2 p-1.5 text-sm hover:ring-1 hover:ring-sky-400 active:bg-slate-800"><RoomScene type={v.contract.offer.serviceType} size={40} /><div className="min-w-0 flex-1"><div className="truncate font-medium">{v.contract.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{v.shiftLabel} · 👷 {v.team.length > 1 ? tr('Team') + ` (${v.team.length})` : v.empName}</div>{v.team.length > 1 && <div className="flex flex-wrap gap-1 pt-0.5" data-testid={`visit-team-${v.contract.id}`}>{v.team.map((m) => <Badge key={m.id} tone={m.role === 'LEAD' ? 'sky' : 'slate'} title={m.role === 'LEAD' ? tr('Ausführende/r: leitet den Einsatz') : tr('Helfer/in: arbeitet mit, bekommt Lohn und Erfahrung')}>{m.role === 'LEAD' ? '⭐ ' : '🤝 '}{m.name.split(' ')[0]}</Badge>)}</div>}</div></li>)}</ul>
          </div>
        )}
        {!card.past && card.visits.length > 1 && <div className="mt-2"><TourSavingChip day={pick} /></div>}
        {!card.past && card.visits.length === 0 && (() => {
          const done = (s.ledger ?? []).filter((e) => e.day === pick && e.cat.startsWith('REV_') && e.amount > 0); const sum = done.reduce((a, e) => a + e.amount, 0);
          return done.length > 0 && pick === s.day
            ? <div className="mt-2 rounded-lg bg-emerald-500/10 p-2 text-sm text-emerald-200" data-testid="cal-done-today">✅ {tr('Heute bereits erledigt')}: {done.length} {tr('Einnahme(n)')} · {eur(sum)}</div>
            : <div className="mt-2"><Empty icon="🛋">Keine Einsätze an diesem Tag.</Empty></div>;
        })()}
        {card.risks.length > 0 && (
          <div className="mt-2"><div className="label">Risiken &amp; Hinweise</div>
            <ul className="space-y-1">{card.risks.map((r, i) => <li key={i} className={`flex items-center justify-between gap-2 rounded-lg border p-2 text-sm ${r.level === 'HOCH' ? 'border-rose-800 bg-rose-950/40' : r.level === 'WARN' ? 'border-amber-800 bg-amber-950/30' : 'border-slate-800 bg-slate-900/50'}`}><span>{r.level === 'HOCH' ? '🔴' : r.level === 'WARN' ? '🟡' : 'ℹ️'} {r.text}</span>{r.tab && <Btn size="sm" tone="ghost" onClick={() => setTab(r.tab!)}>Öffnen</Btn>}</li>)}</ul>
          </div>
        )}
        {card.events.filter((e) => e.kind !== 'SHIFTS' && e.kind !== 'STAFF').length > 0 && (
          <div className="mt-2"><div className="label">Ereignisse</div>
            <ul className="space-y-1">{card.events.filter((e) => e.kind !== 'SHIFTS' && e.kind !== 'STAFF').map((e) => <li key={e.id} className="flex items-center justify-between gap-2 text-sm">{e.offerId ? <button type="button" data-testid={`cal-offer-${e.offerId}`} onClick={() => openOffer(e.offerId!)} className={`flex min-h-[36px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1 text-left hover:ring-1 hover:ring-sky-400 active:brightness-125 ${TONE[e.tone]}`}><span className="min-w-0 break-words">{e.icon} {e.label}</span><span aria-hidden>›</span></button> : <span className={`rounded px-1.5 py-0.5 ${TONE[e.tone]}`}>{e.icon} {e.label}</span>}{e.amount !== undefined && <b className={e.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{e.amount >= 0 ? '+' : ''}{eur(e.amount)}</b>}</li>)}</ul>
          </div>
        )}
        {card.past && card.income === 0 && card.expense === 0 && <Empty icon="📜">Für diesen Tag gibt es keine Buchungen im Journal.</Empty>}
      </Card>
      <EinsatzPlaner /><OfferDetailModal /><SlotPicker /><SubSheet /><LeaveDialog />
    </div>
  );
}
