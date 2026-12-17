import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { GOALS } from '../engine/goals';

const BG = { green: 'border-emerald-700 bg-emerald-950 text-emerald-100', amber: 'border-amber-700 bg-amber-950 text-amber-100', red: 'border-rose-700 bg-rose-950 text-rose-100', sky: 'border-sky-700 bg-sky-950 text-sky-100' } as const;
/** Kurze Rückmeldungen am Bildschirmrand; zeigt auch neu erreichte Mini-Ziele. */
export default function Toaster() {
  const toasts = useUiStore((u) => u.toasts); const dismiss = useUiStore((u) => u.dismissToast);
  const goals = useGameStore((s) => s.goals); const prev = useRef<string[] | null>(null);
  useEffect(() => {
    const keys = Object.keys(goals ?? {});
    if (prev.current) for (const k of keys.filter((x) => !prev.current!.includes(x))) { const g = GOALS.find((x) => x.id === k); if (g) useUiStore.getState().flash(`🎯 Ziel erreicht: ${g.title} – ${g.rewardText}`, 'green'); }
    prev.current = keys;
  }, [goals]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[12.5rem] z-[60] flex flex-col items-center gap-2 px-3 sm:top-16" aria-live="polite">
      {toasts.map((t) => (
        <button key={t.id} type="button" onClick={() => dismiss(t.id)} className={`pointer-events-auto w-full max-w-md break-words rounded-xl border px-3 py-2 text-left text-xs leading-snug shadow-lg sm:text-sm ${BG[t.tone]}`}>{t.text}</button>
      ))}
    </div>
  );
}
