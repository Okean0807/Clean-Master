import { useGameStore } from '../store/useGameStore';
import { tr } from '../i18n';
import { useUiStore } from '../store/useUiStore';
import { startRisks, type StartRisk } from '../engine/startGuard';
import { Btn } from './ui';

/** Zentrale Startfunktion: prüft vor jedem Tageswechsel auf kritische Risiken (v1.10). */
export function requestAdvance(n: number) {
  const st = useGameStore.getState(); if (st.gameOver) return;
  const ig = useUiStore.getState().ignored; const risks = startRisks(st).filter((r) => !(ig.day === st.day && ig.ids.includes(r.id))); // bewusst bestätigte Risiken nerven am selben Tag nicht erneut
  if (!risks.length) { st.advanceDays(n); return; }
  useUiStore.getState().setGuard({ n, risks });
}

function applyFix(r: StartRisk) {
  const st = useGameStore.getState(); const ui = useUiStore.getState(); const fx = r.fix; if (!fx) return;
  if (fx.id === 'PACK') { const res = st.packAuto(); ui.flash(res.message, res.ok ? 'green' : 'amber'); }
  else if (fx.id === 'GEAR_SERVICE' && fx.arg) { const res = st.serviceVehGear(fx.arg); ui.flash(res.message, res.ok ? 'green' : 'amber'); }
  else if (fx.id === 'SERVICE' && fx.arg) { const res = st.serviceVehicle(fx.arg); ui.flash(res.message, res.ok ? 'green' : 'red'); }
  else { ui.setGuard(null); if (fx.id === 'GO_PLAN') ui.goPlan('pack'); else ui.setTab(fx.id === 'GO_STAFF' ? 'crew' : fx.id === 'GO_BUY_TECH' ? 'buy_tech' : fx.id === 'GO_BUY_CHEM' ? 'buy_chem' : fx.id === 'GO_BUY_GEAR' ? 'buy_gear' : fx.id === 'GO_BUY_CAR' ? 'buy_car' : fx.id === 'GO_FLEET' ? 'fleet' : fx.id === 'GO_EVENTS' ? 'events' : fx.id === 'GO_JOBS' ? 'jobs' : 'books'); return; }
  const g = ui.guard; if (g) ui.setGuard({ ...g, risks: startRisks(useGameStore.getState()) });
}

export default function StartGuardDialog() {
  const g = useUiStore((u) => u.guard); const setGuard = useUiStore((u) => u.setGuard);
  useGameStore((s) => s.cash); // Re-Render nach Reparaturen
  if (!g) return null;
  const go = () => { useUiStore.setState({ ignored: { day: useGameStore.getState().day, ids: g.risks.map((r) => r.id) } }); setGuard(null); useGameStore.getState().advanceDays(g.n); };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr(`Warnung vor dem Start`)}>
      <div className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-amber-700 bg-slate-900 p-4 shadow-xl">
        <div className="text-lg font-semibold text-amber-300">{tr(`✋ Moment – so besser nicht losfahren`)}</div>
        {g.risks.length === 0 ? (
          <p className="rounded-lg bg-emerald-950/60 p-3 text-sm text-emerald-200">{tr(`✅ Alles behoben – du kannst starten.`)}</p>
        ) : (
          <ul className="space-y-2">
            {g.risks.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-xl border border-rose-900 bg-rose-950/40 p-3 text-sm text-slate-100 sm:flex-row sm:items-center sm:justify-between">
                <span><span className="mr-1">{r.icon}</span>{r.text}</span>
                {r.fix && <Btn size="sm" tone="ghost" onClick={() => applyFix(r)}>{r.fix.label}</Btn>}
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Btn tone="ghost" onClick={() => setGuard(null)}>{tr(`Abbrechen`)}</Btn>
          <Btn tone={g.risks.length ? 'danger' : 'primary'} onClick={go}>{g.risks.length ? 'Trotzdem starten' : '▶ Starten'}</Btn>
        </div>
      </div>
    </div>
  );
}
