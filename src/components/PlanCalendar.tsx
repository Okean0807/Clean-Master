import { useState } from 'react';
import type { GameData } from '../types/state';
import { visitsOn } from '../engine/calendar';
import { dateOf, WD_SHORT } from '../engine/realCalendar';
import { SLOT_ORDER, SLOT_ICON } from '../engine/dispatch';
import { useT } from '../i18n';

const TONE = ['bg-emerald-500', 'bg-amber-400', 'bg-rose-500'] as const;
/** v1.64: kompakter Termin-Kalender (Mo–So, 2 Wochen sichtbar, blätterbar) mit Früh/Tag/Spät-Auslastung je Tag. Tage außerhalb der Frist sind gedimmt. */
export default function PlanCalendar({ s, today, last, value, onPick, skipId }: { s: GameData; today: number; last: number; value: number; onPick: (d: number) => void; skipId?: string }) {
  const t = useT(); const wd0 = today % 7; const [page, setPage] = useState(0); const start = today - wd0 + page * 14;
  const crew = Math.max(1, s.employees.filter((e) => e.employmentType !== 'INHABER').length);
  const load = (d: number, k: string) => { const n = visitsOn(s, d).filter((c) => c.id !== skipId && c.offer.requiredShift === k).length; return n === 0 ? 0 : n < crew ? 1 : 2; };
  const days = Array.from({ length: 14 }, (_, i) => start + i); const r0 = dateOf(start); const r1 = dateOf(start + 13);
  return (
    <div data-testid="pl-cal" className="select-none">
      <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
        <button type="button" className="min-h-[32px] rounded-lg bg-slate-800 px-2.5 disabled:opacity-30" disabled={page === 0} aria-label={t('Vorherige Wochen')} data-testid="pl-cal-prev" onClick={() => setPage(page - 1)}>‹</button>
        <span data-testid="pl-cal-range">{`${String(r0.d).padStart(2, '0')}.${String(r0.m + 1).padStart(2, '0')}. – ${String(r1.d).padStart(2, '0')}.${String(r1.m + 1).padStart(2, '0')}.`}</span>
        <button type="button" className="min-h-[32px] rounded-lg bg-slate-800 px-2.5 disabled:opacity-30" disabled={start + 14 > last} aria-label={t('Nächste Wochen')} data-testid="pl-cal-next" onClick={() => setPage(page + 1)}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[0.625rem] text-slate-500">{WD_SHORT.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const ok = d >= today && d <= last; const on = d === value; const r = dateOf(d);
          return (
            <button key={d} type="button" disabled={!ok} aria-pressed={on} data-testid={`pl-cal-${d}`} data-ok={ok ? '1' : '0'} onClick={() => onPick(d)}
              className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-0.5 py-1 text-xs ring-1 ${on ? 'bg-sky-700 text-white ring-sky-400' : ok ? 'bg-slate-800 text-slate-100 ring-slate-700' : 'bg-slate-900/40 text-slate-600 ring-slate-800 opacity-50'}`}>
              <span className="leading-none">{r.d}{d === today ? '•' : ''}</span>
              <span className="mt-1 flex gap-0.5" aria-hidden>{SLOT_ORDER.map((k) => <i key={k} title={`${SLOT_ICON[k]}`} className={`h-1.5 w-1.5 rounded-full ${ok ? TONE[load(d, k)] : 'bg-slate-700'}`} />)}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.625rem] text-slate-400"><span>{SLOT_ORDER.map((k) => SLOT_ICON[k]).join(' ')} = {t('Früh · Tag · Spät')}</span><span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />{t('frei')}</span><span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />{t('teilweise')}</span><span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-rose-500" />{t('voll')}</span></div>
    </div>
  );
}
