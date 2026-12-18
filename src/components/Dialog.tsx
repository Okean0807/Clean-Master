import { useEffect, useRef, type ReactNode } from 'react';

/** Einfacher modaler Dialog (Esc/Klick daneben schließt, scrollbar, mobil als Bottom-Sheet). */
export default function Dialog({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  const downOnBackdrop = useRef(false); // v1.62.1: erst beim Loslassen schließen – sonst „klickt“ der Tipp durch auf das Element darunter (z. B. Hall of Fame)
  useEffect(() => { document.body.classList.add('dialog-open'); return () => document.body.classList.remove('dialog-open'); }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onPointerDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }} onClick={(e) => { if (downOnBackdrop.current && e.target === e.currentTarget) { e.stopPropagation(); e.preventDefault(); onClose(); } downOnBackdrop.current = false; }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-slate-700 bg-slate-900 shadow-2xl sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'}`}>
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3"><h2 className="text-base font-bold">{title}</h2><button onClick={onClose} aria-label="Schließen" className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700">✕</button></div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
