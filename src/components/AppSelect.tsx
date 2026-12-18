import { Children, Fragment, isValidElement, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../i18n';

/** v1.60.1: einheitliche Auswahl statt nativem Select-Element (Android-Systemdialog). Drop-in: gleiche <option>/<optgroup>-Kinder, onChange bekommt { target: { value } }. */
export type AppSelectChange = { target: { value: string }; currentTarget: { value: string } };
type Opt = { value: string; label: string; disabled: boolean };
type Grp = { label: string | null; opts: Opt[] };

const text = (n: ReactNode): string => {
  if (n == null || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(text).join('');
  if (isValidElement(n)) return text((n.props as { children?: ReactNode }).children);
  return '';
};

function parse(children: ReactNode): Grp[] {
  const groups: Grp[] = [];
  let loose: Grp | null = null;
  const walk = (nodes: ReactNode) => {
    Children.forEach(nodes, (ch) => {
      if (!isValidElement(ch)) return;
      const el = ch as ReactElement<{ value?: string | number; disabled?: boolean; label?: string; children?: ReactNode }>;
      if (el.type === Fragment) { walk(el.props.children); return; }
      if (el.type === 'optgroup') {
        const opts: Opt[] = [];
        Children.forEach(el.props.children, (o) => {
          if (isValidElement(o) && o.type === 'option') { const p = (o as ReactElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>).props; const lb = text(p.children); opts.push({ value: p.value !== undefined ? String(p.value) : lb, label: lb, disabled: !!p.disabled }); }
        });
        groups.push({ label: el.props.label ?? '', opts }); loose = null; return;
      }
      if (el.type === 'option') {
        const lb = text(el.props.children);
        if (!loose) { loose = { label: null, opts: [] }; groups.push(loose); }
        loose.opts.push({ value: el.props.value !== undefined ? String(el.props.value) : lb, label: lb, disabled: !!el.props.disabled });
      }
    });
  };
  walk(children);
  return groups;
}

export function AppSelect({ value, onChange, children, className = '', disabled, id, title, placeholder, 'data-testid': testId, 'aria-label': ariaLabel }: {
  value: string | number; onChange?: (e: AppSelectChange) => void; children?: ReactNode; className?: string; disabled?: boolean; id?: string; title?: string; placeholder?: string; 'data-testid'?: string; 'aria-label'?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [act, setAct] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);
  const trigRef = useRef<HTMLButtonElement>(null);
  const groups = useMemo(() => parse(children), [children]);
  const all = useMemo(() => groups.flatMap((g) => g.opts), [groups]);
  const cur = String(value);
  const sel = all.find((o) => o.value === cur);
  const searchable = all.length > 10;
  const nq = q.trim().toLowerCase();
  const shown = useMemo(() => groups
    .map((g) => ({ label: g.label, opts: g.opts.filter((o) => !nq || t(o.label).toLowerCase().includes(nq) || (g.label ? t(g.label).toLowerCase().includes(nq) : false)) }))
    .filter((g) => g.opts.length > 0), [groups, nq, t]);
  const flat = useMemo(() => shown.flatMap((g) => g.opts), [shown]);

  const close = () => { setOpen(false); setQ(''); trigRef.current?.focus(); };
  const pick = (o: Opt) => { if (o.disabled) return; setOpen(false); setQ(''); if (o.value !== cur) onChange?.({ target: { value: o.value }, currentTarget: { value: o.value } }); };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); }
    };
    window.addEventListener('keydown', key, true);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setAct(flat.findIndex((o) => o.value === cur));
    const id = window.setTimeout(() => listRef.current?.querySelector('[data-sel="1"]')?.scrollIntoView({ block: 'center' }), 30);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const nav = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1; let i = act;
      for (let n = 0; n < flat.length; n++) { i = (i + d + flat.length) % flat.length; if (!flat[i].disabled) break; }
      setAct(i); listRef.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && act >= 0 && flat[act]) { e.preventDefault(); pick(flat[act]); }
  };

  const shownLabel = sel ? t(sel.label) : (placeholder ? t(placeholder) : '');
  let idx = -1;
  return (
    <>
      <button ref={trigRef} type="button" id={id} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel ? t(ariaLabel) : shownLabel ? undefined : t(placeholder ?? 'Auswählen')} title={title} disabled={disabled} data-testid={testId} data-value={cur}
        className={`${/\bfield\b/.test(className) ? '' : 'field '}${className} flex items-center justify-between gap-1.5 !text-left`} onClick={() => setOpen(true)}>
        <span className="min-w-0 flex-1 truncate">{shownLabel || '\u00A0'}</span>
        <span aria-hidden className="shrink-0 text-[10px] opacity-60">▾</span>
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center" data-testid="appsel-root">
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px]" data-testid="appsel-backdrop" onClick={close} />
          <div role="dialog" aria-modal="true" aria-label={ariaLabel ? t(ariaLabel) : t('Auswahl')} onKeyDown={nav}
            className="card relative flex max-h-[78vh] w-full flex-col !rounded-b-none overflow-hidden sm:max-h-[70vh] sm:max-w-md sm:!rounded-b-[18px]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <div className="flex items-center gap-2 border-b border-slate-700/40 px-3 py-2.5">
              <div className="min-w-0 flex-1 truncate text-sm font-semibold">{ariaLabel ? t(ariaLabel) : t('Auswahl')}</div>
              <button type="button" aria-label={t('Schließen')} data-testid="appsel-close" className="field !w-9 !min-h-0 !p-0 !py-1 text-center !text-base leading-none" onClick={close}>✕</button>
            </div>
            {searchable && (
              <div className="border-b border-slate-700/40 px-3 py-2">
                <input autoFocus className="field !w-full" type="search" value={q} onChange={(e) => { setQ(e.target.value); setAct(0); }} placeholder={`🔍 ${t('Suchen …')}`} aria-label={t('Suchen …')} data-testid="appsel-search" />
              </div>
            )}
            <div ref={listRef} role="listbox" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2" data-testid="appsel-list">
              {shown.length === 0 && <div className="px-3 py-6 text-center text-sm text-slate-400">{t('Keine Treffer')}</div>}
              {shown.map((g, gi) => (
                <div key={gi} role={g.label !== null ? 'group' : undefined} aria-label={g.label ? t(g.label) : undefined}>
                  {g.label ? <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400" data-testid="appsel-group">{t(g.label)}</div> : null}
                  {g.opts.map((o) => {
                    idx++; const on = o.value === cur; const i = idx;
                    return (
                      <button key={`${gi}-${o.value}-${i}`} type="button" role="option" aria-selected={on} aria-disabled={o.disabled || undefined} data-sel={on ? '1' : undefined} data-i={i} data-value={o.value} data-testid="appsel-opt"
                        disabled={o.disabled} onClick={() => pick(o)}
                        className={`my-0.5 flex min-h-[44px] w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${on ? 'border-accent-500 bg-accent-500/15 font-semibold' : i === act ? 'border-accent-500/40 bg-accent-500/10' : 'border-transparent hover:bg-accent-500/10'}`}>
                        <span className="min-w-0 flex-1 break-words">{t(o.label) || '\u00A0'}</span>
                        {on && <span aria-hidden className="shrink-0 font-bold text-accent-500">✓</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}

export default AppSelect;
