import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { usePlanUi } from '../store/usePlanUi';
import { useT } from '../i18n';

/** v1.38: nach jedem neu angenommenen Auftrag (Angebote, Gegenangebote, Ausschreibung …) Schnellsprung „Im Kalender planen“. */
export default function PlanHintHost() {
  const t = useT(); const hint = usePlanUi((u) => u.hint); const setHint = usePlanUi((u) => u.setHint); const open = usePlanUi((u) => u.openPlanner); const setTab = useUiStore((u) => u.setTab); const screen = useUiStore((u) => u.screen); const plannerOpen = usePlanUi((u) => !!u.planner);
  const prev = useRef<{ ids: Set<string>; day: number } | null>(null);
  useEffect(() => {
    const snap = () => { const g = useGameStore.getState(); return { ids: new Set(g.contracts.map((c) => c.id)), day: g.day }; };
    prev.current = snap();
    return useGameStore.subscribe((g) => {
      const p = prev.current; const cur = { ids: new Set(g.contracts.map((c) => c.id)), day: g.day }; prev.current = cur;
      if (!p || !g.setup || p.day !== g.day) return; // Tageswechsel/Laden: kein Hinweis
      const fresh = g.contracts.filter((c) => !p.ids.has(c.id)); if (fresh.length < 1 || fresh.length > 2) return;
      const c = fresh[fresh.length - 1]; if (c.subcontractedToPartner) return;
      setHint({ contractId: c.id, title: c.offer.title });
    });
  }, [setHint]);
  useEffect(() => { if (!hint) return; const id = window.setTimeout(() => setHint(null), 14000); return () => window.clearTimeout(id); }, [hint, setHint]);
  if (!hint || screen === 'title' || plannerOpen) return null; // nie über dem Einsatz-Planer (verdeckte Fehlermeldung/Knöpfe)
  return (
    <div className="pointer-events-auto fixed inset-x-2 bottom-20 z-[65] mx-auto flex max-w-md items-center gap-2 rounded-xl border border-emerald-700 bg-slate-900 p-2.5 text-sm shadow-xl sm:bottom-4" role="status" data-testid="plan-hint">
      <span aria-hidden>✅</span><span className="min-w-0 flex-1 break-words text-xs leading-snug">{t('Auftrag angenommen')}: <b>{hint.title}</b></span>
      <button type="button" data-testid="plan-hint-go" className="min-h-[36px] shrink-0 rounded-lg bg-accent-600 px-3 text-xs font-semibold text-white" onClick={() => { setTab('cal'); open({ contractId: hint.contractId }); setHint(null); }}>📅 {t('Im Kalender planen')}</button>
      <button type="button" aria-label={t('Schließen')} className="min-h-[36px] shrink-0 px-1 text-slate-400" onClick={() => setHint(null)}>✕</button>
    </div>
  );
}
