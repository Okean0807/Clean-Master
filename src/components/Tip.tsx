import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../i18n';

/** v1.31: Tap-to-Explain. Tippen öffnet eine kleine Karte (Titel + 1–2 Sätze), zweites Tippen, Tippen daneben, Esc oder Scrollen schließt sie.
 *  Die Karte wird per Portal am <body> gezeichnet und an den Bildschirmrand geklemmt (kein Abschneiden bei 390 px). Nur eine Karte gleichzeitig. */
const OPEN_EVT = 'cm-tip-open';
export default function Tip({ title, text, children, className = '', inline = true }: { title?: string; text: string; children: ReactNode; className?: string; inline?: boolean }) {
  const tl = useT(); title = title ? tl(title) : title; text = tl(text);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null); const pop = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; arrow: number } | null>(null);
  const id = useRef(Math.random().toString(36).slice(2));
  const [tick, setTick] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onOther = (e: Event) => { if ((e as CustomEvent).detail !== id.current) setOpen(false); };
    const onDown = (e: PointerEvent) => { const t = e.target as Node; if (ref.current?.contains(t) || pop.current?.contains(t)) return; setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener(OPEN_EVT, onOther); document.addEventListener('pointerdown', onDown, true); document.addEventListener('keydown', onKey);
    const t0 = Date.now(); const onScroll = () => { if (Date.now() - t0 > 400) setOpen(false); };
    window.addEventListener('scroll', onScroll, true); window.addEventListener('resize', close);
    return () => { window.removeEventListener(OPEN_EVT, onOther); document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', close); };
  }, [open, close]);
  useLayoutEffect(() => {
    if (!open || !ref.current) { setPos(null); return; }
    const r = ref.current.getBoundingClientRect(); const vw = window.innerWidth; const vh = window.innerHeight;
    const w = Math.min(280, vw - 16); const h = pop.current?.offsetHeight ?? 90;
    let left = r.left + r.width / 2 - w / 2; left = Math.max(8, Math.min(vw - w - 8, left));
    let top = r.bottom + 8; if (top + h > vh - 8) top = Math.max(8, r.top - h - 8);
    setPos({ left, top, arrow: Math.max(12, Math.min(w - 12, r.left + r.width / 2 - left)) });
    // v1.33: Höhe erst nach dem Rendern bekannt – einmal nachmessen, damit die Karte (am unteren Rand) den Auslöser nicht überdeckt
    if (tick < 2 && (!pop.current || pop.current.offsetHeight !== h)) setTick((x) => x + 1);
  }, [open, text, tick]);
  useEffect(() => { if (!open) setTick(0); }, [open]);
  const toggle = (e: React.SyntheticEvent) => { e.stopPropagation(); e.preventDefault(); if (!open) window.dispatchEvent(new CustomEvent(OPEN_EVT, { detail: id.current })); setOpen((o) => !o); };
  const w = Math.min(280, (typeof window === 'undefined' ? 390 : window.innerWidth) - 16);
  return (
    <>
      <span ref={ref} role="button" tabIndex={0} aria-expanded={open} aria-label={`${tl('Erklärung')}${title ? `: ${tl(title)}` : ''}`} data-tip={title ?? ''} onClick={toggle} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggle(e); }} className={`${inline ? 'inline-flex max-w-full' : 'flex'} cursor-help ${className}`}>{children}</span>
      {open && createPortal(
        <div ref={pop} role="tooltip" data-testid="tip-pop" style={{ position: 'fixed', left: pos?.left ?? 8, top: pos?.top ?? -999, width: w, visibility: pos ? 'visible' : 'hidden' }} onClick={close} className="z-[80] rounded-xl border border-sky-700 bg-slate-900 p-2.5 text-sm text-slate-100 shadow-2xl">
          {title && <div className="mb-0.5 text-xs font-bold text-sky-300">{title}</div>}<div className="text-[0.8125rem] leading-snug">{text}</div>
        </div>, document.body)}
    </>
  );
}
