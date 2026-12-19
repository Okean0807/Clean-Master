import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import { Btn, Badge, eur } from './ui';

const key = (m: NonNullable<GameData['summary']>) => `${m.fromDay}-${m.toDay}-${m.shifts}-${Math.round(m.cash)}`;

/** v1.27: kompakte Tagesbilanz nach einem ganzen Tag  – Einnahmen/Ausgaben, XP, Anlagen, Signale. */
export default function DaySummaryModal() {
  const m = useGameStore((s) => (s as unknown as GameData).summary); const screen = useUiStore((u) => u.screen);
  const seen = useRef<string | null>(m ? key(m) : null); const [open, setOpen] = useState(false);
  useEffect(() => { if (!m) return; const k = key(m); if (k === seen.current) return; seen.current = k; if (screen === 'game' && m.toDay > m.fromDay) setOpen(true); }, [m, screen]);
  if (!open || !m || screen !== 'game') return null;
  const close = () => setOpen(false);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr(`Tagesbilanz`)} data-testid="day-summary" onClick={close}>
      <div className="card max-h-[85vh] w-full max-w-md space-y-2 overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">📊 {m.title}</h2><Badge tone={m.cash >= 0 ? 'green' : 'red'}>{m.cash >= 0 ? '+' : ''}{eur(m.cash)}</Badge></div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs" data-testid="day-cash-math"><div className="subcard p-2"><div className="text-slate-400">{tr(`Einnahmen`)}</div><b className="text-emerald-300">{eur(m.income)}</b></div><div className="subcard p-2"><div className="text-slate-400">{tr(`Ausgaben`)}</div><b className="text-rose-300">{eur(m.expense)}</b></div><div className="subcard p-2"><div className="text-slate-400">{tr(`Netto (Kasse)`)}</div><b>{m.cash >= 0 ? '+' : ''}{eur(m.cash)}</b></div></div>
        {m.billed !== undefined && <div className="subcard space-y-0.5 p-2 text-xs" data-testid="day-billing"><div className="flex justify-between gap-2"><span>{tr(`🧾 Heute geleistet / in Rechnung gestellt`)}</span><b>{eur(m.billed)}</b></div><div className="flex justify-between gap-2"><span>{tr(`💶 Heute bezahlt (Kasse)`)}</span><b>{eur(m.paid ?? 0)}</b></div><div className="flex justify-between gap-2"><span>{tr(`⏳ Offene Forderungen (`)}{m.openCount ?? 0})</span><b>{eur(m.open ?? 0)}</b></div><p className="text-slate-400">{tr(`Rechnungen werden erst zum Zahlungsziel bezahlt – bis dahin steht der Umsatz unter „Offene Forderungen“, nicht in der Kasse.`)}</p></div>}
        {m.xp.length > 0 && <p className="text-xs"><b>{tr(`🧠 Erfahrung:`)}</b> {m.xp.map((x) => `${tr(x.name)} ${tr(x.text)}${x.helper ? ' · ' + tr('Helfer im Einsatz') : ''}`).join(' · ')}</p>}
        {m.levelUps.length > 0 && <p className="text-xs text-emerald-300">⬆ {m.levelUps.map((x) => tr(x)).join(' · ')}</p>}
        {m.revealed.length > 0 && <p className="text-xs text-sky-300">{tr(`🔎 Entdeckt:`)} {m.revealed.join(' · ')}</p>}
        {m.objects.length > 0 && <p className="text-xs text-slate-300"><b>{tr(`Objekte:`)}</b> {m.objects.map((o) => `${o.title} ${o.from}→${o.to} %${o.why ? ` (${o.why.split(' · ').map((w) => tr(w)).join(' · ')})` : ''}`).join(' · ')}</p>}
        {m.signals.length > 0 && <div className="flex flex-wrap gap-1.5">{m.signals.map((x, i) => <Badge key={i} tone="amber">{x}</Badge>)}</div>}
        <Btn data-testid="day-summary-close" onClick={close}>{tr(`Weiter`)}</Btn>
      </div>
    </div>
  );
}
