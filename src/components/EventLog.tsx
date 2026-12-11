import { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { Card, Empty } from './ui';
import { FilterChips } from './Dynamics';
import { fmtDate } from '../engine/realCalendar';
import { useT, useLang } from '../i18n';
import { localizeEngine } from '../engine/incText';

// v1.37.1: chronologisches Ereignisprotokoll mit Kategorie-Filter, Tagesmarken und verstellbarer Höhe.
import { LOG_DEFAULT, LOG_KEY, LOG_MAX, LOG_SIZES, clampLogH, parseLogH } from '../engine/logView';
type Cat = 'ALL' | 'SUCCESS' | 'INFO' | 'WARNING' | 'DANGER' | 'DECISION';
const ICON: Record<string, string> = { SUCCESS: '✅', INFO: 'ℹ️', WARNING: '⚠️', DANGER: '🚨', DECISION: '⚖️' };
const COLOR: Record<string, string> = { SUCCESS: 'border-emerald-500', INFO: 'border-sky-500', WARNING: 'border-amber-500', DANGER: 'border-red-500', DECISION: 'border-violet-500' };

function loadLogH(): number { try { return parseLogH(localStorage.getItem(LOG_KEY)); } catch { return LOG_DEFAULT; } }
const saveLogH = (h: number) => { try { localStorage.setItem(LOG_KEY, String(h)); } catch { /* ignore */ } };

export default function EventLog() {
  const t = useT(); const lang = useLang(); const L = (x: string) => localizeEngine(lang, x);
  const { log, history } = useGameStore(useShallow((x) => ({ log: x.log, history: x.eventHistory })));
  const [cat, setCat] = useState<Cat>('ALL');
  const [h, setH] = useState<number>(loadLogH);
  const drag = useRef<{ y: number; h: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => saveLogH(h), [h]);

  const rows = useMemo(() => {
    const all = [
      ...log.map((e, i) => ({ day: e.day, cat: e.type as Cat, text: L(e.text), k: `l${i}` })),
      ...history.map((e, i) => ({ day: e.day, cat: 'DECISION' as Cat, text: `${L(e.title)} → ${L(e.choice)}${e.effect ? ` (${L(e.effect)})` : ''}`, k: `h${i}` })),
    ];
    const f = cat === 'ALL' ? all : all.filter((r) => r.cat === cat);
    return f.sort((a, b) => b.day - a.day);
  }, [log, history, cat]);
  const groups = useMemo(() => {
    const g: { day: number; items: typeof rows }[] = [];
    for (const r of rows) { const last = g[g.length - 1]; if (last && last.day === r.day) last.items.push(r); else g.push({ day: r.day, items: [r] }); }
    return g;
  }, [rows]);

  const curH = () => box.current?.getBoundingClientRect().height ?? (h || 340);
  const onDown = (e: React.PointerEvent) => { drag.current = { y: e.clientY, h: curH() }; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetische/abgelaufene Pointer */ } e.preventDefault(); };
  const onMove = (e: React.PointerEvent) => { if (drag.current) setH(clampLogH(drag.current.h + (e.clientY - drag.current.y))); };
  const onUp = () => { drag.current = null; };
  const step = (dir: 1 | -1) => { const base = h === 0 ? LOG_MAX : h; const sizes = LOG_SIZES.map((x) => x[1]).filter((v) => v > 0); const next = dir > 0 ? sizes.find((v) => v > base + 4) ?? 0 : [...sizes].reverse().find((v) => v < base - 4) ?? sizes[0]; setH(next); };
  const active = LOG_SIZES.find((x) => x[1] === h)?.[0];

  return (
    <Card title={t('📜 Ereignisprotokoll')} subtitle={t('Chronik der Firma – neueste oben.')}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2" data-testid="evlog-head">
        <FilterChips<Cat> value={cat} onChange={setCat} testid="evlog-cat" options={[['ALL', t('Alle')], ['DANGER', '🚨'], ['WARNING', '⚠️'], ['SUCCESS', '✅'], ['INFO', 'ℹ️'], ['DECISION', '⚖️']]} />
        <div className="flex items-center gap-1" role="group" aria-label={t('Höhe')}>
          <button type="button" className="min-h-[32px] min-w-[32px] rounded-lg bg-slate-800 text-sm ring-1 ring-slate-700" onClick={() => step(-1)} data-testid="evlog-minus" aria-label={t('Kleiner')}>−</button>
          {LOG_SIZES.map(([k, v]) => <button key={k} type="button" onClick={() => setH(v)} data-testid={`evlog-size-${k}`} className={`min-h-[32px] rounded-lg px-2 text-xs ring-1 ${active === k ? 'bg-sky-700 text-white ring-sky-500' : 'bg-slate-800 text-slate-300 ring-slate-700'}`}>{k === 'S' ? t('Kompakt') : k === 'M' ? t('Mittel') : k === 'L' ? t('Groß') : t('Alles')}</button>)}
          <button type="button" className="min-h-[32px] min-w-[32px] rounded-lg bg-slate-800 text-sm ring-1 ring-slate-700" onClick={() => step(1)} data-testid="evlog-plus" aria-label={t('Größer')}>+</button>
        </div>
      </div>
      <div ref={box} data-testid="evlog-box" data-h={h} className="overflow-y-auto rounded-lg bg-slate-950 p-2 ring-1 ring-slate-800" style={h ? { height: h } : undefined}>
        {groups.length === 0 ? <Empty icon="🗒">{t('Noch keine Einträge.')}</Empty> : groups.map((g) => (
          <div key={g.day} className="mb-2 last:mb-0">
            <div className="sticky top-0 z-[1] mb-1 flex items-center gap-2 bg-slate-950/95 py-0.5 text-[11px] font-semibold text-slate-400"><span>{t('Tag')} {g.day + 1}</span><span className="font-normal text-slate-500">{fmtDate(g.day)}</span><span className="h-px flex-1 bg-slate-800" /></div>
            <ul className="space-y-1">{g.items.map((r) => <li key={r.k} className={`border-l-4 ${COLOR[r.cat]} rounded-r bg-slate-900/60 px-2 py-1 text-xs text-slate-200`}><span className="mr-1" aria-hidden>{ICON[r.cat]}</span>{r.text}</li>)}</ul>
          </div>
        ))}
      </div>
      <div role="separator" aria-orientation="horizontal" aria-label={t('Höhe ziehen')} data-testid="evlog-handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        className="mt-1 flex h-5 cursor-ns-resize touch-none items-center justify-center rounded-md hover:bg-slate-800/60"><span className="h-1 w-12 rounded-full bg-slate-500" /></div>
    </Card>
  );
}
