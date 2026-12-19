import { useState } from 'react';
import { cleanNumText } from './NumInput';

/** v1.65: Mengen-Stepper `− [N] +` (Schritt 1, freie Eingabe, keine künstliche Obergrenze – nur Kasse/Platz begrenzen). */
export default function QtyStepper({ value, onChange, min = 1, max, label, testid }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; testid?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.max(min, Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.floor(n) || min));
  const btn = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-base font-semibold text-slate-200 ring-1 ring-slate-700 active:bg-slate-700 disabled:opacity-40';
  return (<span className="inline-flex shrink-0 items-center gap-1" data-testid={testid} role="group" aria-label={label}>
    <button type="button" className={btn} aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(clamp(value - 1))} data-testid={testid ? `${testid}-minus` : undefined}>−</button>
    <input type="text" inputMode="numeric" autoComplete="off" aria-label={label} className="field !h-8 !w-11 !px-1 text-center" value={draft ?? String(value)} data-testid={testid ? `${testid}-input` : undefined}
      onChange={(e) => { const c = cleanNumText(e.target.value.replace(/[.,]/g, '')); if (c === null) return; setDraft(c); if (c !== '') onChange(clamp(Number(c))); }} onBlur={() => setDraft(null)} />
    <button type="button" className={btn} aria-label={`${label} +`} disabled={max !== undefined && value >= max} onClick={() => onChange(clamp(value + 1))} data-testid={testid ? `${testid}-plus` : undefined}>+</button>
  </span>);
}
