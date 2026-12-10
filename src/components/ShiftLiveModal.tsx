import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LiveShiftPreview } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { CLOTH, roomMinutes } from '../engine/shiftVisualizer';
import { Badge, Btn, pct, toneText } from './ui';
import { RoomScene } from './Visuals';

const SPEEDS = [1, 3, 8] as const;

/**
 * v1.34: Optionaler Live-Blick in den Einsatz. Zeigt je Einsatz die Räume nacheinander (aktueller Raum, Fortschritt, Tuchfarbe, Risiko)
 * und die Crew. Reine Ansicht auf die Prognose (`buildDayPreviews`) – sie ändert nichts und blockiert den Tageswechsel nicht.
 */
export default function ShiftLiveModal({ previews, onClose, onFinish }: { previews: LiveShiftPreview[]; onClose: () => void; onFinish: () => void }) {
  const contracts = useGameStore((s) => s.contracts);
  const [idx, setIdx] = useState(0);
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(3);
  const p = previews[Math.min(idx, previews.length - 1)];
  const total = useMemo(() => (p ? Math.max(1, p.rooms.reduce((a, r) => a + (r.status === 'SKIPPED_TIME_OUT' ? 0 : roomMinutes(r)), 0)) : 1), [p]);
  useEffect(() => { if (!playing) return; const id = setInterval(() => setTick((t) => Math.min(total, t + speed)), 100); return () => clearInterval(id); }, [playing, speed, total]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  if (!p) return null;
  const finished = tick >= total; const last = idx >= previews.length - 1;
  const type = contracts.find((c) => c.id === p.contractId)?.offer.serviceType;
  let rest = tick; let current = -1;
  const rows = p.rooms.map((rm, i) => { if (rm.status === 'SKIPPED_TIME_OUT') return { rm, prog: 0, skipped: true }; const m = roomMinutes(rm); const prog = Math.max(0, Math.min(1, rest / m)); if (prog > 0 && prog < 1) current = i; rest = Math.max(0, rest - m); return { rm, prog, skipped: false }; });
  const next = () => { if (last) return; setIdx(idx + 1); setTick(0); setPlaying(true); };
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-2 sm:items-center" role="dialog" aria-modal="true" aria-label="Live-Ansicht Einsatz" data-testid="shift-live-modal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-3 shadow-2xl">
        <div className="mb-2 flex items-center gap-2">
          {type && <RoomScene type={type} size={64} />}
          <div className="min-w-0 flex-1"><div className="truncate font-semibold">{p.clientName}</div><div className="truncate text-xs text-slate-400">{p.contractTitle} · {p.districtName}</div></div>
          <Badge>{idx + 1}/{previews.length}</Badge>
          <button className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:bg-slate-800" onClick={onClose} aria-label="Schließen" data-testid="live-close">✕</button>
        </div>
        <div className="mb-2 text-xs text-slate-300" data-testid="live-crew">{p.crew ? <>👥 {p.crew.members.map((m) => m.name.split(' ')[0]).join(', ')} <span className="text-slate-500">(Koordination {Math.round(p.crew.coord * 100)} %)</span></> : <>🧑 {p.employeeName}</>}</div>
        {p.outage && <div className="mb-2 rounded border border-rose-700 bg-rose-950/40 p-2 text-xs text-rose-200">⛔ Fällt voraussichtlich aus: {p.employeeName} ist {p.outage}.</div>}
        <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-sky-500" style={{ width: `${(tick / total) * 100}%` }} data-testid="live-progress" /></div>
        <div className="space-y-1.5">
          {rows.map(({ rm, prog, skipped }, i) => {
            const risk = rm.riskPct ?? 0; const bad = risk >= 25 || (rm.warningFlag ?? '').includes('beschädigt');
            return (
              <div key={rm.id} className={`rounded-lg border p-1.5 text-xs ${i === current ? 'border-sky-500 bg-sky-950/30' : skipped ? 'border-dashed border-rose-700 opacity-80' : 'border-slate-800'}`} data-testid={`live-room-${i}`}>
                <div className="flex items-center gap-1.5"><i className={`inline-block h-2.5 w-2.5 shrink-0 rounded ${CLOTH[rm.clothColor].css}`} /><span className={`truncate font-medium ${skipped ? 'line-through' : ''}`}>{rm.name}</span>{i === current && <Badge tone="sky">🧽 gerade</Badge>}<span className="ml-auto shrink-0 text-slate-500">{rm.areaM2} m²</span></div>
                {skipped ? <div className="text-rose-300">⏱ aus Zeitmangel übersprungen</div> : <>
                  <div className="my-1 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className={`h-full ${bad ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${prog * 100}%` }} /></div>
                  <div className="flex items-center justify-between text-slate-400"><span className={toneText(pct(rm.quality, 70, 50))}>{prog >= 1 ? `✔ ${rm.quality} %` : `Prognose ${rm.quality} %`}</span>{risk > 0 && <span className={risk >= 20 ? 'text-rose-400' : 'text-amber-400'}>Risiko {risk} %</span>}</div>
                  {rm.warningFlag && <div className={bad ? 'text-rose-400' : 'text-amber-400'}>⚠ {rm.warningFlag}</div>}</>}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn tone="ghost" onClick={() => { if (finished) setTick(0); setPlaying((v) => !v); }} data-testid="live-play">{playing && !finished ? '⏸ Pause' : finished ? '↺ Nochmal' : '▶ Weiter'}</Btn>
          <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-700" role="group" aria-label="Tempo">{SPEEDS.map((v) => <button key={v} onClick={() => setSpeed(v)} className={`min-h-[40px] px-3 text-xs ${speed === v ? 'bg-sky-700 text-white' : 'bg-slate-900 text-slate-300'}`}>{v}×</button>)}</div>
          <Btn tone="ghost" onClick={() => setTick(total)} data-testid="live-skip">⏭ Überspringen</Btn>
          {!last && <Btn tone="ghost" onClick={next} data-testid="live-next">Nächster Einsatz ▶</Btn>}
          <Btn className="ml-auto" onClick={onFinish} data-testid="live-finish">✔ Tag abschließen</Btn>
        </div>
        <p className="mt-2 text-[0.6875rem] text-slate-500">Reine Ansicht der Prognose – nichts wird verändert, bis du den Tag abschließt. Zufallsereignisse sind nicht vorhersehbar.</p>
      </div>
    </div>, document.body);
}
