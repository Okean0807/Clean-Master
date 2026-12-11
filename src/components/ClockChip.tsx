import { useEffect, useRef, useState } from 'react';
import { useClockStore } from '../store/useClockStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { CLOCK_LABEL, CLOCK_MODES, CLOCK_SHORT, fmtClock, slotAt } from '../engine/clock';
import { SLOT_LABEL } from '../engine/dispatch';
import { useT } from '../i18n';

/** v1.39: Spielzeit + Geschwindigkeit in der TopBar (kompakt, Popover mit allen Modi). */
export default function ClockChip() {
  const t = useT(); const mode = useClockStore((c) => c.mode); const minute = useClockStore((c) => c.minute);
  const setMode = useClockStore((c) => c.setMode); const toggle = useClockStore((c) => c.toggle);
  const autoPause = useSettingsStore((s) => s.autoPause); const setSet = useSettingsStore((s) => s.set);
  const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return; const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc); return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const run = mode !== 'PAUSE';
  return (
    <div ref={box} className="relative shrink-0" data-testid="clock">
      <div className="flex items-center overflow-hidden rounded-xl bg-slate-900 text-sm font-bold ring-1 ring-inset ring-slate-700">
        <button type="button" data-testid="clock-toggle" onClick={toggle} aria-label={run ? t('Pause') : t('Uhr starten')} title={run ? t('Pause') : t('Uhr starten')} className="min-h-[36px] px-2 text-slate-200 hover:bg-slate-800">{run ? '⏸' : '▶'}</button>
        <button type="button" data-testid="clock-time" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" title={t('Zeitsteuerung')} className="min-h-[36px] whitespace-nowrap px-1.5 tabular-nums text-sky-300 hover:bg-slate-800">{fmtClock(minute)}<span className="ml-1 text-[0.625rem] font-semibold text-slate-400">{CLOCK_SHORT[String(mode)]}</span></button>
      </div>
      {open && (
        <div role="dialog" aria-label={t('Zeitsteuerung')} data-testid="clock-popover" className="absolute right-0 z-50 mt-1 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-sm shadow-xl">
          <div className="label mb-0.5">{t('Zeitsteuerung')}</div>
          <p className="mb-1.5 text-[0.6875rem] text-slate-400">{t('Slot')}: {t(SLOT_LABEL[slotAt(minute)])} · 05:00–22:00 · {t('1 Spielstunde =')}</p>
          <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label={t('Geschwindigkeit')}>
            {CLOCK_MODES.map((m) => <button key={String(m)} type="button" role="radio" aria-checked={mode === m} data-testid={`clock-mode-${m}`} onClick={() => { setMode(m); setOpen(false); }} className={`min-h-[36px] rounded-lg px-2 text-xs ring-1 ${mode === m ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-950 text-slate-300 ring-slate-700 hover:bg-slate-800'}`}>{t(CLOCK_LABEL[String(m)])}</button>)}
          </div>
          <label className="mt-2 flex min-h-[32px] items-center gap-2 text-xs text-slate-300"><input type="checkbox" data-testid="clock-autopause" checked={autoPause} onChange={(e) => setSet({ autoPause: e.target.checked })} />{t('Auto-Pause bei Ereignissen')}</label>
          <p className="mt-1 text-[0.6875rem] text-slate-500">{t('▶ Tag beendet den Tag sofort.')}</p>
        </div>
      )}
    </div>
  );
}
