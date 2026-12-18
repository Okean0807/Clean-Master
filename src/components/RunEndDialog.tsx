import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import { buildRetro } from '../engine/retro';
import { Btn, Badge, eur } from './ui';
import { confirmThen } from './ConfirmModal';

/** v1.28: Abschluss des Laufs (Verkauf/Ruhestand, Insolvenz/Entlassung, Karrieregipfel) mit lebendigem Rückblick. Szenario-Sieg/-Niederlage zeigt weiter `ModeEndDialog`. */
export default function RunEndDialog() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const setScreen = useUiStore((u) => u.setScreen);
  const [closed, setClosed] = useState<string | null>(null);
  const modeOpen = !!s.mode && (s.mode.status === 'WON' || s.mode.status === 'LOST') && !s.mode.acknowledged;
  if (s.exit && !s.exit.acknowledged) return null; // v1.58: „Erfolgreicher Exit“ hat Vorrang
  const ended = !!s.sold || !!s.gameOver || !!s.career?.final; if (!ended || modeOpen) return null;
  const sig = `${s.sold ? 'S' : ''}${s.gameOver ?? ''}${s.career?.final ? 'F' : ''}`; if (closed === sig) return null;
  const r = buildRetro(s); const good = r.kind === 'ERFOLG';
  const cause = s.sold ? 'Firma verkauft – Ruhestand' : s.career?.final ? 'Karrieregipfel erreicht' : (s.gameOver ?? 'Lauf beendet');
  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Ende des Laufs" data-testid="run-end">
      <div className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 ${good ? 'border-emerald-600 bg-emerald-950' : 'border-rose-700 bg-rose-950'}`}>
        <div className="text-4xl" aria-hidden>{good ? '🏆' : '💥'}</div>
        <h2 className="mt-1 text-xl font-bold">{r.title}</h2>
        <p className="mt-1 text-sm">{cause}</p>
        <p className="mt-1 text-xs text-slate-300">Tag {s.day + 1} · Ruf {Math.round(s.reputation)} % · Kasse {eur(s.cash)}</p>
        <div className="mt-3 space-y-1 text-sm" data-testid="run-end-story">{r.story.map((t, i) => <p key={i}>{t}</p>)}</div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="subcard p-2"><b>💰 Hauptquellen</b>{r.income.length ? r.income.map((x) => <div key={x.label}>{x.icon} {x.label}: {eur(x.amount)} ({x.share} %)</div>) : <div className="text-slate-400">Keine Daten</div>}</div>
          <div className="subcard p-2"><b>📉 Größte Lasten</b>{r.costs.length ? r.costs.map((x) => <div key={x.label}>{x.icon} {x.label}: {eur(x.amount)}</div>) : <div className="text-slate-400">Keine Daten</div>}</div>
          <div className="subcard p-2"><b>⭐ Stützen</b>{r.pillars.length ? r.pillars.map((x) => <div key={x.name}>{x.name} <span className="text-slate-400">· {x.text}</span></div>) : <div className="text-slate-400">Allein gearbeitet</div>}</div>
          <div className="subcard p-2"><b>⚠️ Riskanteste Entscheidungen</b>{r.risks.length ? r.risks.map((x, i) => <div key={i}>Tag {x.day + 1}: {x.text}</div>) : <div className="text-slate-400">Keine auffälligen</div>}</div>
        </div>
        {r.lessons.length > 0 && <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-slate-200">{r.lessons.slice(0, 3).map((l, i) => <li key={i}>{l}</li>)}</ul>}
        <div className="mt-4 flex flex-col gap-2">
          <Btn size="lg" onClick={() => { setClosed(sig); setScreen('title'); }} data-testid="run-end-hall">🏛 Zur Hall of Fame</Btn>
          <Btn size="lg" tone="ghost" onClick={() => confirmThen({ title: 'Neues Spiel starten?', effects: ['Der Endstand wird verworfen (vorher speichern)'], okLabel: 'Neu beginnen' }, () => { s.resetGame(); setClosed(null); })} data-testid="run-end-new">✨ Neues Spiel</Btn>
          <Btn size="lg" tone="ghost" onClick={() => setClosed(sig)} data-testid="run-end-close">Schließen</Btn>
        </div>
        {!good && <div className="mt-2"><Badge tone="red">Lauf beendet</Badge></div>}
      </div>
    </div>
  );
}
