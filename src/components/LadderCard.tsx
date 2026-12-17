import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { useGameStore } from '../store/useGameStore';
import { LADDER, STEP_LABEL, STEP_PLAIN, promotePreview, stepOf } from '../engine/ladder';
import { Badge, Btn, eur } from './ui';
import { askConfirm } from './ConfirmModal';
import { notify } from '../store/notify';
import { useT } from '../i18n';

/** v1.52: Karriere-Leiter eines Mitarbeiters – aktuelle Stufe, nächste Stufe, neue laufende Kosten, Bestätigung (mit Rückgängig). */
export default function LadderCard({ emp }: { emp: Employee }) {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const t = useT();
  const cur = stepOf(emp); if (!cur) return null; const p = promotePreview(s, emp); const ci = LADDER.indexOf(cur);
  const go = async () => {
    if (!p) return;
    const ok = await askConfirm({ title: `${emp.name}: ${t(STEP_LABEL[p.from])} → ${t(STEP_LABEL[p.to])}`, lines: [t(STEP_PLAIN[p.to])], cost: `${p.monthlyDelta >= 0 ? '+' : '−'}${eur(Math.abs(p.monthlyDelta))} ${t('pro Monat (laufende Kosten)')} · ${eur(p.fee)} ${t('Vertragsänderung')}`, effects: p.notes, okLabel: t('Befördern') });
    if (ok) { const r = s.promoteStaff(emp.id); notify(r.message, r.ok); }
  };
  return (
    <div className="subcard space-y-1.5 p-2" data-testid={`ladder-${emp.id}`}>
      <b className="text-slate-100">🪜 {t('Karriere-Leiter')}</b>
      <div className="flex flex-wrap items-center gap-1" data-testid="ladder-steps">
        {LADDER.map((st, i) => <Badge key={st} tone={i === ci ? 'amber' : i < ci ? 'green' : 'slate'} title={t(STEP_PLAIN[st])}>{i < ci ? '✓ ' : ''}{t(STEP_LABEL[st])}</Badge>)}
      </div>
      <p className="text-xs text-slate-300">{t(STEP_PLAIN[cur])}</p>
      {p ? <>
        <p className="text-xs text-slate-300" data-testid="ladder-next">{t('Nächste Stufe')}: <b>{t(STEP_LABEL[p.to])}</b> · {p.monthlyDelta >= 0 ? '+' : '−'}{eur(Math.abs(p.monthlyDelta))} {t('pro Monat')}</p>
        {p.error ? <p className="text-xs text-rose-300" data-testid="ladder-block">{t(p.error)}</p> : <p className="text-xs text-emerald-300">{t('Bereit zur Beförderung')}</p>}
        <Btn size="sm" disabled={!!p.error} onClick={go} data-testid={`ladder-go-${emp.id}`}>⬆️ {t('Zur nächsten Stufe')}</Btn>
      </> : <p className="text-xs text-emerald-300">{t('Oberste Stufe erreicht.')}</p>}
    </div>
  );
}
