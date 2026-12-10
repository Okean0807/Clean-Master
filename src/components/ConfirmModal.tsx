import { create } from 'zustand';
import { Btn } from './ui';

export interface ConfirmReq { title: string; lines?: string[]; cost?: string; effects?: string[]; danger?: boolean; okLabel?: string }
interface St { req: (ConfirmReq & { resolve: (v: boolean) => void }) | null }
const useConfirm = create<St>(() => ({ req: null }));

/** v1.27: einheitliche Rückfrage mit Kosten-/Folgen-Vorschau (ersetzt window.confirm). */
export function askConfirm(req: ConfirmReq): Promise<boolean> {
  return new Promise((resolve) => { useConfirm.getState().req?.resolve(false); useConfirm.setState({ req: { ...req, resolve } }); });
}
/** Hilfsfunktion: Aktion nur nach Bestätigung ausführen. */
export function confirmThen(req: ConfirmReq, fn: () => void) { void askConfirm(req).then((ok) => { if (ok) fn(); }); }

export function ConfirmHost() {
  const req = useConfirm((x) => x.req);
  if (!req) return null;
  const close = (v: boolean) => { req.resolve(v); useConfirm.setState({ req: null }); };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={req.title} data-testid="confirm-modal" onClick={() => close(false)}>
      <div className="card max-h-[85vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-100">{req.title}</h2>
        {req.lines?.map((l, i) => <p key={i} className="mt-1.5 text-sm text-slate-300">{l}</p>)}
        {req.cost && <div className="mt-2 rounded-lg border border-amber-800 bg-amber-950/30 p-2 text-sm text-amber-200" data-testid="confirm-cost">💶 {req.cost}</div>}
        {req.effects && req.effects.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-slate-300" data-testid="confirm-effects">{req.effects.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        <div className="mt-3 flex gap-2"><Btn tone={req.danger ? 'danger' : 'primary'} data-testid="confirm-ok" onClick={() => close(true)}>{req.okLabel ?? 'Bestätigen'}</Btn><Btn tone="ghost" data-testid="confirm-cancel" onClick={() => close(false)}>Abbrechen</Btn></div>
      </div>
    </div>
  );
}
