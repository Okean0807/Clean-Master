import type { QualityFactor } from '../engine/qualityList';
import { worstFactor } from '../engine/qualityList';
import { useT } from '../i18n';

const SIGN = { PLUS: '+', MINUS: '−', OK: 'OK' } as const;
const CLS = { PLUS: 'bg-emerald-900/60 text-emerald-200', MINUS: 'bg-rose-900/60 text-rose-200', OK: 'bg-slate-800 text-slate-300' } as const;

/** v1.50: Faktoren der Einsatzqualität mit Vorzeichen und „Was tun“. */
export default function QualityChecklist({ list, id }: { list?: QualityFactor[]; id: string }) {
  const t = useT();
  if (!list || !list.length) return null;
  const worst = worstFactor(list);
  return (
    <div className="mt-1.5 rounded-md border border-slate-800 p-1.5" data-testid={`quality-checklist-${id}`}>
      <div className="mb-1 text-[0.6875rem] font-semibold text-slate-300">{t('Warum diese Qualität?')}</div>
      <ul className="space-y-0.5">
        {list.map((f) => (
          <li key={f.id} data-testid={`qf-${f.id}`} data-state={f.state} className="flex items-start gap-1.5 text-[0.6875rem]">
            <span className={`mt-px shrink-0 rounded px-1 font-semibold ${CLS[f.state]}`}>{SIGN[f.state]}{f.state !== 'OK' && f.impact ? ` ${Math.abs(Math.round(f.impact))}` : ''}</span>
            <span className="min-w-0"><span className="mr-1">{f.icon}</span><b>{t(f.label)}</b> · <span className="text-slate-400">{t(f.note)}</span>{f.state === 'MINUS' && f.fix && <span className="block text-amber-300">→ {t(f.fix)}</span>}</span>
          </li>))}
      </ul>
      {worst && <div className="mt-1 text-[0.6875rem] text-amber-300" data-testid="qf-worst">{t('Größter Abzug')}: {t(worst.label)}{worst.fix ? ` → ${t(worst.fix)}` : ''}</div>}
    </div>
  );
}
