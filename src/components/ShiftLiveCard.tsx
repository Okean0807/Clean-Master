import { trN } from '../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { nf, tr } from '../i18n';
import { requestAdvance } from './StartGuard';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import type { LiveShiftPreview } from '../types/game';
import { CLOTH, buildDayPreviews, roomMinutes } from '../engine/shiftVisualizer';
import { Badge, Btn, Card, Empty, pct, toneText } from './ui';
import LiveOrderPanel from './LiveOrderPanel';
import ShiftLiveModal from './ShiftLiveModal';
import QualityChecklist from './QualityChecklist';

const SPEEDS = [1, 3, 8] as const;

/** Live-Ansicht der anstehenden Schicht: Räume mit Wischtuch-Farbe, pH-Verträglichkeit, Prognose und Risiko; jederzeit überspringbar. */
export default function ShiftLiveCard() {
  const s = useGameStore();
  const previews = useGameMemo(s, () => buildDayPreviews(s)); // v1.30: alle Felder (Inventar, Fahrzeuge, Kits …) wirken in die Prognose
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0); // verstrichene Minuten (Simulationszeit)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(3);
  const [modal, setModal] = useState(false);
  const done = useRef(false);
  const [lastForecast, setLastForecast] = useState<LiveShiftPreview[]>([]);
  const total = Math.max(1, ...previews.map((p) => p.rooms.reduce((a, r) => a + roomMinutes(r), 0)));

  useEffect(() => { setPlaying(false); setTick(0); done.current = false; }, [s.day]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTick((t) => Math.min(total, t + speed)), 100);
    return () => clearInterval(id);
  }, [playing, speed, total]);
  const finished = tick >= total;
  useEffect(() => { if (playing && finished && !done.current) { done.current = true; setPlaying(false); } }, [playing, finished]);

  const finish = () => { setPlaying(false); setLastForecast(previews); requestAdvance(1); };

  return (
    <Card title={`🧽 Tagesablauf · Tag ${s.day + 1}`} subtitle="Sieh vor dem Tag, wo Risiken liegen – oder starte direkt." right={<Badge tone={previews.length ? 'sky' : 'slate'}>{trN(previews.length, 'Einsätze')}</Badge>}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Btn onClick={() => { if (finished) setTick(0); setPlaying((p) => !p); }} disabled={!!s.gameOver || previews.length === 0} tone="ghost">{playing ? '⏸ Pause' : finished ? '↺ Nochmal' : '▶ Ansehen'}</Btn>
        <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-700" role="group" aria-label="Tempo">{SPEEDS.map((v) => <button key={v} onClick={() => setSpeed(v)} className={`min-h-[40px] px-3 text-xs ${speed === v ? 'bg-sky-700 text-white' : 'bg-slate-900 text-slate-300'}`}>{v}×</button>)}</div>
        <Btn tone="ghost" onClick={() => setModal(true)} disabled={!!s.gameOver || previews.length === 0} data-testid="live-open">🎬 Live ansehen</Btn>
        <Btn onClick={finish} disabled={!!s.gameOver} className="flex-1 sm:flex-none">{finished ? '✔ Tag abschließen' : '⏭ Tag starten'}</Btn>
      </div>
      <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-slate-400" aria-label={tr('Wischtuch-Farben')}>{(Object.keys(CLOTH) as (keyof typeof CLOTH)[]).map((k) => <span key={k} className="flex items-center gap-1"><i className={`inline-block h-3 w-3 rounded ${CLOTH[k].css}`} />{CLOTH[k].label}: {CLOTH[k].area}</span>)}</div>

      {previews.length === 0 && <Empty icon="😴">Heute stehen keine Einsätze an. Mit „Tag starten“ geht es zum nächsten Tag.</Empty>}
      <div className="space-y-3">
        {previews.map((p) => {
          let t = tick;
          return (
            <div key={p.contractId} className="subcard p-2.5">
              <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <b>{p.clientName}</b><span className="text-xs text-slate-400">{p.contractTitle} · {p.districtName} · {p.employeeName}</span>
                <span className="ml-auto flex flex-wrap items-center gap-1.5 text-xs"><Badge>{p.brandName} · pH {p.phGroup}</Badge><Badge>{p.totalMinutesBudget} min</Badge>{(p.missedMinutes ?? 0) > 0 && <Badge tone="red">⏱ Zeit knapp</Badge>}<Badge tone={pct(p.forecastQuality ?? 0, 70, 50)}>Prognose {p.forecastQuality} %</Badge></span>
              </div>
              {(p.missedMinutes ?? 0) > 0 && (
                <div className="mb-2 rounded-lg border border-rose-800 bg-rose-950/30 p-2 text-xs text-rose-200" role="alert">
                  ⏱ <b>Zeitmangel:</b> {nf(p.neededHours ?? 0, 1)} h nötig, nur {nf(p.budgetHours ?? 0, 1)} h Budget → {p.rooms.filter((x) => x.status === 'SKIPPED_TIME_OUT').map((x) => x.name).join(', ')} {p.rooms.filter((x) => x.status === 'SKIPPED_TIME_OUT').length > 1 ? 'werden' : 'wird'} nicht gereinigt. Qualität ↓ (Prognose {p.forecastQuality} %), Beschwerdechance ca. {p.complaintRiskPct} %. Tipp: schnelleres Gerät/ausgeruhter Mitarbeiter, Chemie auffüllen oder Angebot realistischer kalkulieren.
                </div>
              )}
              {p.crew && <div className="mb-1 rounded border border-sky-600/40 bg-sky-950/30 p-1.5 text-xs text-sky-100" data-testid="crew-visit">👥 Ganze Crew im Einsatz ({trN(p.crew.members.length, 'Personen')}, Koordination {Math.round(p.crew.coord * 100)} %): {p.crew.members.map((m) => `${m.name.split(' ')[0]} ${nf(m.hours, 1)} h · ${m.wage.toFixed(0)} €`).join(' · ')}{p.crew.excluded.length > 0 && <span className="text-amber-300"> — nicht dabei: {p.crew.excluded.map((x) => `${x.name.split(' ')[0]} (${x.why})`).join(', ')}</span>}</div>}
              {p.outage && <div className="mb-1 rounded border border-rose-600/50 bg-rose-950/40 p-1.5 text-xs text-rose-200" data-testid="outage-hint">⛔ Dieser Einsatz fällt voraussichtlich aus: {p.employeeName} ist {p.outage}. Neu besetzen oder Pause einplanen.</div>}
              {!!p.gearWorn?.length && <div className="mb-1 text-xs text-amber-300" data-testid="gear-worn">🔧 Inventar im Fahrzeug verschlissen: {p.gearWorn.join(', ')} – ohne Bonus, bis es gewartet oder ersetzt wird (Lager → Fuhrpark).</div>}
              {!!p.gearLack?.length && <div className="mb-1 text-xs text-amber-300" data-testid="gear-lack">🧰 Inventar anderweitig im Einsatz: {p.gearLack.join(', ')} – dieser Einsatz arbeitet ohne deren Bonus.</div>}
              {p.torchToday && <div className="mb-1 text-xs font-bold text-rose-300" data-testid="torch-today">🔦 Heute Kontrolle! Dieser Einsatz wird mit der Taschenlampe geprüft.</div>}
              {p.torchObject && <div className="mb-2 text-xs text-amber-300" data-testid="torch-hint">🔦 Strenger Kunde: Taschenlampen-Kontrolle möglich – Ecken, Sockelleisten, Sanitär und Fugen müssen sitzen (jeder Raum ≥ 62 %). Bestehen: Ruf +0,3; Durchfallen: Zufriedenheit −16.</div>}
              {(p.kitFatigueMult ?? 1) < 1 && <div className="mb-2 text-xs text-emerald-300" data-testid="kit-forecast">🎁 Geräte-Paket im Fahrzeug: Ermüdung {Math.round(((p.kitFatigueMult ?? 1) - 1) * 100)} %, Geräteverschleiß {Math.round(((p.kitWearMult ?? 1) - 1) * 100)} %</div>}
              <LiveOrderPanel p={p} tick={tick} />
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
                {p.rooms.map((rm) => {
                  if (rm.status === 'SKIPPED_TIME_OUT') return (
                    <div key={rm.id} className="rounded-lg border border-dashed border-rose-700 bg-rose-950/20 p-1.5 text-xs opacity-90">
                      <div className="flex items-center gap-1"><i className={`inline-block h-2.5 w-2.5 shrink-0 rounded ${CLOTH[rm.clothColor].css}`} /><span className="truncate font-medium line-through">{rm.name}</span><span className="ml-auto shrink-0 text-slate-500">{rm.areaM2} m²</span></div>
                      <div className="mt-1 flex items-center justify-between"><Badge tone="red">⏱ übersprungen</Badge><span className="text-rose-400">{rm.quality} %</span></div>
                    </div>
                  );
                  const m = roomMinutes(rm);
                  const prog = Math.max(0, Math.min(1, t / m)); t = Math.max(0, t - m);
                  const risk = rm.riskPct ?? 0;
                  const bad = risk >= 25 || (rm.warningFlag ?? '').includes('beschädigt');
                  return (
                    <div key={rm.id} className={`rounded-lg border p-1.5 text-xs ${bad ? 'border-rose-700 bg-rose-950/30' : rm.warningFlag ? 'border-amber-700 bg-amber-950/20' : 'border-slate-800'}`}>
                      <div className="flex items-center gap-1"><i className={`inline-block h-2.5 w-2.5 shrink-0 rounded ${CLOTH[rm.clothColor].css}`} /><span className="truncate font-medium">{rm.name}</span><span className="ml-auto shrink-0 text-slate-500">{rm.areaM2} m²</span></div>
                      <div className="my-1 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className={`h-full ${bad ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${prog * 100}%` }} /></div>
                      <div className="flex items-center justify-between gap-1 text-slate-400"><span className={toneText(pct(rm.quality, 70, 50))}>{rm.quality} %</span>{risk > 0 && <span className={risk >= 20 ? 'text-rose-400' : 'text-amber-400'}>Risiko {risk} %</span>}{prog >= 1 && <Badge tone={bad ? 'red' : 'green'}>{bad ? '!' : '✓'}</Badge>}</div>
                      {rm.warningFlag && <div className={`mt-0.5 leading-tight ${bad ? 'text-rose-400' : 'text-amber-400'}`}>⚠ {rm.warningFlag}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {modal && <ShiftLiveModal previews={previews} onClose={() => setModal(false)} onFinish={() => { setModal(false); finish(); }} />}
      {s.shiftResults.length > 0 && (
        <div className="mt-3 rounded-lg border border-slate-700 bg-slate-950 p-2.5">
          <div className="mb-1.5 text-sm font-semibold">Ergebnis des letzten Tages <span className="text-xs font-normal text-slate-500">(tatsächlich / Prognose)</span></div>
          {s.shiftResults.map((res) => {
            const fc = lastForecast.find((x) => x.contractId === res.contractId);
            return (
              <div key={res.contractId} className="mb-2 text-xs last:mb-0">
                <div className="flex flex-wrap items-center gap-2"><b>{res.clientName}</b><span className="text-slate-400">{res.employeeName}</span><Badge tone={pct(res.quality, 70, 50)}>Qualität {res.quality} %</Badge>{fc && <span className="text-slate-500">Prognose {fc.forecastQuality} %</span>}{(res.missedMinutes ?? 0) > 0 && <Badge tone="red">⏱ {res.missedMinutes} min nicht geschafft</Badge>}</div>
                {(res.missedMinutes ?? 0) > 0 && <div className="mt-1 text-rose-300">Zeit: {nf(res.neededHours ?? 0, 1)} h nötig / {nf(res.budgetHours ?? 0, 1)} h Budget · Beschwerdechance {res.complaintRisk} % · Zufriedenheit & Treue sinken.</div>}
                <div className="mt-1 flex flex-wrap gap-1">{res.rooms.map((rm, i) => (
                  <span key={rm.name} className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 ${rm.skipped ? 'border-dashed border-rose-700 text-rose-300' : rm.damaged || rm.crossContaminated ? 'border-rose-700 text-rose-300' : 'border-slate-800 text-slate-300'}`}>
                    <i className={`inline-block h-2 w-2 rounded ${CLOTH[rm.color].css}`} />{rm.name} {rm.quality} %{fc && <span className="text-slate-500">/ {fc.rooms[i]?.quality} %</span>}{rm.skipped && ' · ⏱ nicht gereinigt'}{rm.damaged && ' · Schaden'}{rm.crossContaminated && ' · Kreuzkontamination'}
                  </span>))}</div>
                <QualityChecklist list={res.checklist} id={res.contractId} />
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-2 text-[0.6875rem] text-slate-500">Prognose = gleiche Formel wie die Simulation: ohne Zufall und Zwischenfall ist Prognose = Ergebnis. Zusätzlich wirken Zufall (±8) und die angezeigten Risiken je Raum.</p>
    </Card>
  );
}
