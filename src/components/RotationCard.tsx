import { useGameStore } from '../store/useGameStore';
import { canRotate, rotationPlan, WD } from '../engine/rotation';
import { candidatesFor } from '../engine/dispatch';
import { notify } from '../store/notify';
import { Badge, Btn } from './ui';
import { useT } from '../i18n';
import { AppSelect } from './AppSelect';

const first = (n: string) => n.split(' ')[0];
const nextOn = (day: number, wd: number): number => { let d = day; while (((d % 7) + 7) % 7 !== wd) d++; return d; };

/** v1.52: Wochentags-Rotation je Vertrag. Standard: eine Stammkraft für alle Tage; ab 2 Einsatztagen je Wochentag eine andere Person. */
export default function RotationCard({ contractId }: { contractId: string }) {
  const s = useGameStore(); const t = useT(); const c = s.contracts.find((x) => x.id === contractId); if (!c) return null;
  const why = canRotate(c); if (why) return null;
  const rows = rotationPlan(s, c); const active = !!c.rotation && Object.keys(c.rotation).length > 0;
  return (
    <div className="subcard mt-2 space-y-1.5 p-2 text-xs" data-testid={`rot-${c.id}`}>
      <div className="flex flex-wrap items-center gap-2"><b className="text-slate-100">🔄 {t('Wochentags-Rotation')}</b>
        {active ? <Badge tone="amber" title={t('An einzelnen Wochentagen arbeitet eine andere Person als die Stammkraft.')}>{t('aktiv')}</Badge> : <Badge tone="slate">{t('Eine Stammkraft für alle Tage')}</Badge>}
        {active && <Btn size="sm" tone="ghost" data-testid={`rot-clear-${c.id}`} onClick={() => { const r = s.clearRotation(c.id); notify(r.message, r.ok); }}>{t('Rotation beenden')}</Btn>}</div>
      <div className="grid gap-1 sm:grid-cols-3">{rows.map((r) => {
        const cands = candidatesFor(s, c.id, nextOn(s.day, r.weekday));
        return (
          <label key={r.weekday} className="flex min-w-0 items-center gap-1 text-slate-300"><span className="w-6 shrink-0 font-semibold">{t(WD[r.weekday])}</span>
            <AppSelect className="field !w-full min-w-0 !py-1" value={r.empId} data-testid={`rot-${c.id}-${r.weekday}`} onChange={(e) => { const res = s.setRotation(c.id, r.weekday, e.target.value === c.assignedEmployeeId ? null : e.target.value); notify(res.message, res.ok); }}>
              {cands.map((x) => <option key={x.emp.id} value={x.emp.id} disabled={!!x.err && x.emp.id !== r.empId}>{first(x.emp.name)}{x.emp.id === c.assignedEmployeeId ? ` (${t('Stammkraft')})` : ''}{x.err && x.emp.id !== r.empId ? ' ✕' : ''}</option>)}
            </AppSelect></label>);
      })}</div>
      <p className="text-slate-500">{t('✕ = an diesem Tag nicht möglich (Zertifikat, Doppelbelegung, Minijob-Grenze, Abwesenheit).')}</p>
    </div>
  );
}
