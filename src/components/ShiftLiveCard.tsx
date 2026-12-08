import { useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import type { LiveShiftPreview } from '../types/game';
import { CLOTH, buildShiftPreviews, roomMinutes } from '../engine/shiftVisualizer';
import { SHIFT_LABEL } from '../engine/simulation';
import { Badge, Btn, Card } from './ui';

const SPEEDS = [1, 3, 8] as const;

/** Live-Ansicht der anstehenden Schicht: Räume mit Wischtuch-Farbe, pH-Verträglichkeit und Prognose; jederzeit überspringbar. */
export default function ShiftLiveCard() {
  const s = useGameStore();
  const previews = useMemo(() => buildShiftPreviews(s), [s.day, s.shift, s.contracts, s.employees, s.chemicals, s.machines, s.teamClimate, s.weather]);
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0); // verstrichene Minuten (Simulationszeit)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(3);
  const done = useRef(false);
  const [lastForecast, setLastForecast] = useState<LiveShiftPreview[]>([]);
  const total = Math.max(1, ...previews.map((p) => p.rooms.reduce((a, r) => a + roomMinutes(r), 0)));

  useEffect(() => { setPlaying(false); setTick(0); done.current = false; }, [s.day, s.shift]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTick((t) => Math.min(total, t + speed)), 100);
    return () => clearInterval(id);
  }, [playing, speed, total]);
  const finished = tick >= total;
  useEffect(() => {
    if (playing && finished && !done.current) { done.current = true; setPlaying(false); }
  }, [playing, finished]);

  const finish = () => { setPlaying(false); setLastForecast(previews); s.advanceShifts(1); };

  return (
    <Card title={`🧽 Schicht live: ${SHIFT_LABEL[s.shift]}`} right={<span className="text-xs text-slate-500">{previews.length} Einsatz/Einsätze</span>}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Btn onClick={() => { if (finished) setTick(0); setPlaying((p) => !p); }} disabled={!!s.gameOver || previews.length === 0} tone="ghost">{playing ? '⏸ Pause' : finished ? '↺ Nochmal' : '▶ Ansehen'}</Btn>
        {SPEEDS.map((v) => <button key={v} onClick={() => setSpeed(v)} className={`rounded px-2 py-1 text-xs ${speed === v ? 'bg-sky-700' : 'bg-slate-800'}`}>{v}×</button>)}
        <Btn onClick={finish} disabled={!!s.gameOver}>{finished ? '✔ Schicht abschließen' : '⏭ Überspringen'}</Btn>
        <div className="ml-auto flex gap-2 text-xs">{(Object.keys(CLOTH) as (keyof typeof CLOTH)[]).map((k) => <span key={k} title={CLOTH[k].area} className="flex items-center gap-1"><i className={`inline-block h-3 w-3 rounded ${CLOTH[k].css}`} />{CLOTH[k].area}</span>)}</div>
      </div>
      {previews.length === 0 && <p className="text-sm text-slate-500">In dieser Schicht stehen keine Einsätze an.</p>}
      <div className="space-y-3">
        {previews.map((p) => {
          let t = tick;
          return (
            <div key={p.contractId} className="rounded border border-slate-800 bg-slate-950 p-2">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-sm"><b>{p.clientName}</b><span className="text-slate-400">{p.contractTitle} · {p.districtName} · {p.employeeName}</span><span className="ml-auto text-xs text-slate-500">{p.brandName} · pH {p.phGroup} · {p.totalMinutesBudget} min · Prognose gesamt <b className="text-slate-300">{p.forecastQuality} %</b></span></div>
              <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-5">
                {p.rooms.map((rm) => {
                  const m = roomMinutes(rm);
                  const prog = Math.max(0, Math.min(1, t / m)); t = Math.max(0, t - m);
                  const bad = rm.status === 'DAMAGED' || (rm.warningFlag ?? '').startsWith('pH') && rm.warningFlag!.includes('beschädigt');
                  return (
                    <div key={rm.id} className={`rounded border p-1.5 text-xs ${bad ? 'border-rose-700' : rm.warningFlag ? 'border-amber-700' : 'border-slate-800'}`}>
                      <div className="flex items-center gap-1"><i className={`inline-block h-2.5 w-2.5 rounded ${CLOTH[rm.clothColor].css}`} /><span className="font-medium">{rm.name}</span><span className="ml-auto text-slate-500">{rm.areaM2} m²</span></div>
                      <div className="my-1 h-1.5 overflow-hidden rounded bg-slate-800"><div className={`h-full ${bad ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${prog * 100}%` }} /></div>
                      <div className="flex items-center justify-between text-slate-400"><span>Prognose {rm.quality} %{(rm.riskPct ?? 0) > 0 && <span className={(rm.riskPct ?? 0) >= 20 ? 'text-rose-400' : 'text-amber-400'}> · Risiko {rm.riskPct} %</span>}</span>{prog >= 1 && <Badge tone={bad ? 'red' : 'green'}>{bad ? 'Schaden' : 'fertig'}</Badge>}</div>
                      {rm.warningFlag && <div className={bad ? 'text-rose-400' : 'text-amber-400'}>⚠ {rm.warningFlag}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {s.shiftResults.length > 0 && (
        <div className="mt-3 rounded border border-slate-700 bg-slate-950 p-2">
          <div className="mb-1 text-sm font-semibold">Ergebnis der letzten Schicht (tatsächlich)</div>
          {s.shiftResults.map((res) => {
            const fc = lastForecast.find((x) => x.contractId === res.contractId);
            return (
              <div key={res.contractId} className="mb-2 text-xs">
                <div className="flex flex-wrap gap-2"><b>{res.clientName}</b><span className="text-slate-400">{res.employeeName}</span><span className={res.quality < 50 ? 'text-rose-400' : 'text-emerald-400'}>Qualität {res.quality} %</span>{fc && <span className="text-slate-500">(Prognose {fc.forecastQuality} %)</span>}</div>
                <div className="mt-1 flex flex-wrap gap-1">{res.rooms.map((rm, i) => (
                  <span key={rm.name} className={`flex items-center gap-1 rounded border px-1.5 py-0.5 ${rm.damaged || rm.crossContaminated ? 'border-rose-700 text-rose-300' : 'border-slate-800 text-slate-300'}`}>
                    <i className={`inline-block h-2 w-2 rounded ${CLOTH[rm.color].css}`} />{rm.name} {rm.quality} %{fc && <span className="text-slate-500">/ {fc.rooms[i]?.quality} %</span>}{rm.damaged && ' · Schaden'}{rm.crossContaminated && ' · Kreuzkontamination'}
                  </span>))}</div>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">Prognose aus Mitarbeiterwerten, pH-Verträglichkeit je Raumoberfläche, Lagerbestand, Teamklima und Erschöpfung. Gleiche Formel wie die Simulation: ohne Zufall und Zwischenfall ist Prognose = Ergebnis. Zusätzlich wirken Zufall (±8) und die angezeigten Risiken je Raum.</p>
    </Card>
  );
}
