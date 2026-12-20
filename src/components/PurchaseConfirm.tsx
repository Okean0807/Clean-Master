import { create } from 'zustand';
import { sfx } from '../engine/audio';
import { Btn, eur } from './ui';
import { tr, numLocale } from '../i18n';
import { useGameStore } from '../store/useGameStore';

/** Beträge mit Cent, wenn nötig – damit Anzeige und Abbuchung exakt übereinstimmen (z. B. Chemie à 38,72 €). */
const money = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? eur(n) : `${n.toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`);
export interface PurchaseReq { name: string; category: string; qty: string; total: number; discount?: string; note?: string }
interface St { req: (PurchaseReq & { resolve: (v: boolean) => void }) | null }
const usePurchase = create<St>(() => ({ req: null }));

/** v1.42: einheitliche Kaufbestätigung für alle Einkaufs-Reiter – gebucht wird erst nach „Kauf bestätigen“. */
export function askPurchase(req: PurchaseReq): Promise<boolean> {
  return new Promise((resolve) => { usePurchase.getState().req?.resolve(false); usePurchase.setState({ req: { ...req, resolve } }); });
}
export function purchaseThen(req: PurchaseReq, fn: () => void) { void askPurchase(req).then((ok) => { if (ok) { fn(); sfx('cash'); } }); }

export function PurchaseHost() {
  const req = usePurchase((x) => x.req);
  const cash = useGameStore((x) => x.cash);
  if (!req) return null;
  const after = cash - req.total;
  const low = after < 1500;
  const close = (v: boolean) => { req.resolve(v); usePurchase.setState({ req: null }); };
  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Kauf bestätigen')} data-testid="purchase-modal" onClick={() => close(false)}>
      <div className="card max-h-[85vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-100">🛒 {tr('Kauf bestätigen')}</h2>
        <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-sm">
          <div className="font-medium text-slate-100" data-testid="purchase-name">{req.name}</div>
          <div className="text-xs text-slate-400">{tr('Kategorie')}: {req.category}</div>
          <div className="mt-1 text-xs text-slate-300">{tr('Menge')}: <b data-testid="purchase-qty">{req.qty}</b></div>
          {req.discount && <div className="text-xs text-emerald-300">{req.discount}</div>}
          {req.note && <div className="text-xs text-slate-400">{req.note}</div>}
        </div>
        <div className="mt-2 flex items-center justify-between text-sm"><span className="text-slate-300">{tr('Gesamtkosten')}</span><b className="text-amber-200" data-testid="purchase-total">{money(req.total)}</b></div>
        <div className="mt-1 rounded-lg border border-slate-700 p-2 text-sm" data-testid="purchase-balance">
          <span className="text-slate-400">{tr('Kontostand')}: </span>{tr('vorher')} <b>{money(cash)}</b> → {tr('nachher')} <b className={low ? 'text-rose-300' : 'text-emerald-300'}>{money(after)}</b>
        </div>
        {low && <div className="mt-1 text-xs text-amber-300" data-testid="purchase-warn">⚠ {tr('Danach bleibt wenig Geld für Löhne und Miete übrig.')}</div>}
        <div className="mt-3 flex gap-2"><Btn data-testid="purchase-ok" onClick={() => close(true)}>{tr('Kauf bestätigen')}</Btn><Btn tone="ghost" data-testid="purchase-cancel" onClick={() => close(false)}>{tr('Abbrechen')}</Btn></div>
      </div>
    </div>
  );
}
