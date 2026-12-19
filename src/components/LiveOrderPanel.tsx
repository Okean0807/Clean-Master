import { useState } from 'react';
import { tr } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import type { LiveShiftPreview } from '../types/game';
import { LIVE, liveAdvice, previewReorder } from '../engine/liveOrder';
import { roomMinutes } from '../engine/shiftVisualizer';
import { Badge, Btn } from './ui';
import { MICRO, microOf, microUsedInShift, type MicroMode } from '../engine/micro';

/** v1.21: Live-Eingriff in die Raum-Reihenfolge der laufenden Schicht (nur offene Räume, Wirkung sofort in Prognose). */
export default function LiveOrderPanel({ p, tick }: { p: LiveShiftPreview; tick: number }) {
  const s = useGameStore(); const [open, setOpen] = useState(false);
  const c = s.contracts.find((x) => x.id === p.contractId); if (!c || c.subcontractedToPartner) return null;
  const flash = (m: string) => useUiStore.getState().flash?.(m);
  let cum = 0; let done = 0;
  for (const r of p.rooms) { if (r.status === 'SKIPPED_TIME_OUT') break; cum += roomMinutes(r); if (cum <= tick) done++; else break; }
  const names = p.rooms.map((r) => r.name); const rest = names.slice(done); const used = c.liveSwitch ?? 0;
  const advice = liveAdvice(s as unknown as GameData, c);
  const mUsed = microUsedInShift(s as unknown as GameData);
  const micro = (room: string, mode: MicroMode | null) => flash(s.microAct(c.id, room, mode, done).message);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d; if (j < 0 || j >= rest.length) return; const next = [...rest]; [next[i], next[j]] = [next[j], next[i]];
    const pv = previewReorder(s as unknown as GameData, c, done, next); if (!pv.check.ok) { flash(pv.check.reason ?? 'Nicht möglich.'); return; }
    const res = s.liveReorder(c.id, done, next); flash(res.message);
  };
  return (
    <div className="mb-2 rounded-lg border border-slate-700 bg-slate-950/60 p-2 text-xs" data-testid={`live-order-${c.id}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Btn tone="ghost" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="live-open">🔀 Eingreifen</Btn>
        <Badge tone={used ? 'amber' : 'slate'}>{used}/{LIVE.maxSwitches} Umplanungen · +{LIVE.switchHours * 60} min je Wechsel</Badge>
        <Badge tone={mUsed ? 'amber' : 'slate'}>⚡ {mUsed}/{MICRO.maxPerShift} Mikro-Eingriffe</Badge>
        {advice.length > 0 && <Badge tone="amber">💡 {advice.length} Hinweis{advice.length > 1 ? 'e' : ''}</Badge>}
      </div>
      {open && (
        <div className="mt-2 space-y-1.5">
          {advice.map((a, i) => <div key={i} className="rounded border border-amber-800 bg-amber-950/20 p-1.5 text-amber-200">💡 {a.text}</div>)}
          <div className="text-slate-400">Fertig: {done} von {names.length} Räumen. Nur offene Räume lassen sich umordnen.</div>
          <ol className="space-y-1">
            {names.map((n, i) => {
              const isOpen = i >= done; const k = i - done;
              return (
                <li key={n} className={`flex items-center gap-1.5 rounded border px-1.5 py-1 ${isOpen ? 'border-slate-700' : 'border-slate-800 opacity-60'}`}>
                  <span className="w-4 text-slate-500">{i + 1}.</span><span className="min-w-0 flex-1 truncate">{n}{!isOpen && ' ✔'}</span>
                  {isOpen && <>
                    {(['TEMPO', 'CARE', 'FOCUS'] as MicroMode[]).map((m) => { const on = microOf(c).find((x) => x.room === n)?.mode === m; return <button key={m} className={`min-h-[32px] min-w-[32px] rounded px-1 ${on ? 'bg-sky-700 text-white' : 'bg-slate-800'}`} title={MICRO.mode[m].hint} aria-pressed={on} aria-label={`${tr(n)}: ${tr(MICRO.mode[m].label)}`} data-testid={`micro-${m}-${i}`} onClick={() => micro(n, on ? null : m)}>{MICRO.mode[m].icon}</button>; })}
                    <button className="min-h-[32px] min-w-[32px] rounded bg-slate-800 disabled:opacity-30" disabled={k === 0} onClick={() => move(k, -1)} aria-label={`${tr(n)} ${tr("nach oben")}`}>▲</button>
                    <button className="min-h-[32px] min-w-[32px] rounded bg-slate-800 disabled:opacity-30" disabled={k === rest.length - 1} onClick={() => move(k, 1)} aria-label={`${tr(n)} ${tr("nach unten")}`}>▼</button>
                  </>}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap items-center gap-2 text-slate-400">
            <span>Prognose: <b className="text-slate-200">{p.forecastQuality} %</b> · {p.missedMinutes ? `⏱ ${p.missedMinutes} min zu knapp` : 'Zeit reicht'} · Erschöpfung ×{(p.microFatigueMult ?? 1).toFixed(2)}</span>
            {used > 0 && <Btn size="sm" tone="ghost" onClick={() => flash(s.liveReset(c.id).message)}>↺ Zurücksetzen</Btn>}
          </div>
        </div>
      )}
    </div>
  );
}
