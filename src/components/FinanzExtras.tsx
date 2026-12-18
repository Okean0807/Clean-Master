import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { SALE_MIN_DAY, histOf, saleOffers, valueFirm } from '../engine/valuation';
import type { GameData } from '../types/state';
import { Bar, Btn, Card, Empty, Term, eur } from './ui';

function Spark({ vals, label }: { vals: number[]; label: string }) {
  if (vals.length < 2) return <div className="text-xs text-slate-500">{label}: noch zu wenig Verlauf</div>;
  const mn = Math.min(...vals), mx = Math.max(...vals), w = 160, h = 36;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * w},${h - 3 - ((v - mn) / ((mx - mn) || 1)) * (h - 6)}`).join(' ');
  return <div><div className="text-xs text-slate-400">{label}</div><svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full max-w-[10rem]" role="img" aria-label={label}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-400" /></svg></div>;
}

/** Finanzen: Verlauf der Kennzahlen (nach Monatsabschlüssen). */
export function DevelopmentCard() {
  const s = useGameStore() as unknown as GameData; const hist = histOf(s);
  return (
    <Card title="📈 Entwicklung">
          <div className="grid grid-cols-2 gap-3"><Spark vals={hist.map((h) => h.revenue)} label="Umsatz/Monat" /><Spark vals={hist.map((h) => h.profit)} label="Gewinn/Monat" /><Spark vals={hist.map((h) => h.reputation)} label="Ruf" /><Spark vals={hist.map((h) => h.staff)} label="Team" /></div>
          {!hist.length && <Empty icon="📅">Nach dem ersten Monatsabschluss erscheint hier der Verlauf.</Empty>}
    </Card>
  );
}

/** Finanzen: Firmenwert und Verkauf (nur normaler Modus). */
export function FirmWorthCard() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const val = valueFirm(s); const offers = saleOffers(s);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <Card title="💰 Firmenwert & Verkauf" subtitle="Strategischer Exit – beendet das Spiel mit Endbilanz." >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-2xl font-semibold text-emerald-300">{eur(val.total)}</div>
              <div className="text-xs text-slate-400">Ø Umsatz {eur(val.avgRevenue)} · Ø Gewinn {eur(val.avgProfit)} · Marge {val.marginPct} % · Faktor ×{val.multiple}</div>
              <ul className="mt-2 space-y-1 text-sm">{val.parts.map((p) => <li key={p.label} className="flex justify-between gap-2" title={p.hint}><span className="text-slate-300">{p.label}</span><span className={p.value < 0 ? 'text-rose-300' : ''}>{eur(p.value)}</span></li>)}</ul>
            </div>
            <div className="space-y-2">
              {s.day < SALE_MIN_DAY && <Bar value={(s.day / SALE_MIN_DAY) * 100} label="Verkaufsreife" right={`Tag ${s.day + 1}/${SALE_MIN_DAY}`} />}
              {offers.map((o) => (
                <div key={o.id} className="subcard p-2.5 text-sm">
                  <div className="flex justify-between gap-2"><b>{o.icon} {o.name}</b><span>{eur(o.price)}</span></div>
                  <div className="text-xs text-slate-400">{o.pitch}</div>
                  <div className="text-xs text-slate-400">Nach Darlehen ({eur(o.debt)}) und Steuer ({eur(o.tax)}): <b className="text-slate-200">{eur(o.net)}</b></div>
                  {o.ok ? (confirmId === o.id ? <div className="mt-1.5 flex gap-2"><Btn size="sm" tone="danger" onClick={() => { const r = s.sellFirm(o.id); if (!r.ok) notify(r.message, r.ok); setConfirmId(null); }}>Endgültig verkaufen</Btn><Btn size="sm" tone="ghost" onClick={() => setConfirmId(null)}>Abbrechen</Btn></div> : <div className="mt-1.5"><Btn size="sm" onClick={() => confirmThen({ title: `Firma an ${o.name} verkaufen?`, cost: `Netto-Erlös ${eur(o.net)} (Preis ${eur(o.price)} − Darlehen ${eur(o.debt)} − Steuer ${eur(o.tax)})`, effects: ['Das Spiel endet mit dem Verkauf', 'Nicht rückgängig zu machen'], danger: true, okLabel: 'Endgültig verkaufen' }, () => { const r = s.sellFirm(o.id); if (!r.ok) notify(r.message, r.ok); })}>Angebot annehmen</Btn></div>) : <div className="mt-1 text-xs text-amber-300">{o.reason}</div>}
                </div>
              ))}
            </div>
          </div>
        </Card>
  );
}
