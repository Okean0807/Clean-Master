import { useState } from 'react';

/** Zahlenfeld ohne „klebrige Null“: hält den getippten Text (`draft`) selbst, erlaubt leeres Feld, Punkt und Komma, entfernt führende Nullen
 *  und gibt dem Elternteil bei leerem Feld `0` zurück. Nach dem Verlassen zeigt das Feld wieder den (vom Elternteil normalisierten) Wert. */
export const parseNum = (raw: string): number => { const t = raw.replace(',', '.'); if (t === '' || t === '.') return 0; const n = Number(t); return Number.isFinite(n) ? n : 0; };
export const cleanNumText = (raw: string): string | null => { if (!/^[0-9]*[.,]?[0-9]*$/.test(raw)) return null; return raw.replace(/^0+(?=\d)/, ''); };

type Props = { value: number; onChange: (n: number) => void; className?: string; disabled?: boolean; 'data-testid'?: string; 'aria-label'?: string; id?: string };
export default function NumInput({ value, onChange, className, disabled, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (Number.isFinite(value) ? String(value) : '');
  return (
    <input
      {...rest} type="text" inputMode="decimal" autoComplete="off" disabled={disabled} className={className} value={shown}
      onChange={(e) => { const c = cleanNumText(e.target.value); if (c === null) return; setDraft(c); onChange(parseNum(c)); }}
      onBlur={() => setDraft(null)}
    />
  );
}
