import { useState } from 'react';
import { useT } from '../i18n';

/** „?“-Knopf mit einzeiligem Klartext. Öffnet eine Karte am unteren Rand (mobil und Desktop gleich, kein Überlauf). */
export default function Hint({ text, title }: { text: string; title?: string }) {
  const [open, setOpen] = useState(false); const tl = useT(); title = title ? tl(title) : title; text = tl(text);
  return (
    <>
      <span role="button" tabIndex={0} aria-label={`${tl('Hilfe')}${title ? `: ${title}` : ''}`} aria-expanded={open} onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen((o) => !o); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); setOpen((o) => !o); } }} className="ml-1 inline-grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-700 align-middle text-[0.6875rem] font-bold leading-none cursor-pointer text-slate-100 hover:bg-slate-600">?</span>
      {open && (
        <div role="tooltip" onClick={() => setOpen(false)} className="fixed inset-x-3 bottom-20 z-[60] mx-auto max-w-md cursor-pointer rounded-xl border border-sky-700 bg-slate-900 p-3 text-sm text-slate-100 shadow-2xl md:bottom-6">
          {title && <div className="mb-0.5 text-xs font-bold text-sky-300">{title}</div>}{text}<div className="mt-1 text-[0.625rem] text-slate-500">{tl('Tippen zum Schließen')}</div>
        </div>
      )}
    </>
  );
}
