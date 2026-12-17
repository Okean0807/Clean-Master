import { useGameStore } from '../store/useGameStore';
import { daySaving, tourCompare } from '../engine/routing';
import { useT } from '../i18n';
import { Btn, eur } from './ui';

/** v1.53: sichtbare Tour-Ersparnis (Minuten, Fahrtlohn, Kraftstoff) – im Kalender (Tag) und im Einsatz-Planer (Monat). */
export function TourSavingChip({ day, compact }: { day?: number; compact?: boolean }) {
  const t = useT(); const s = useGameStore(); const setMode = s.setRouteMode;
  const d = day ?? s.day; const sv = daySaving(s, d);
  const opt = (['FRUEH', 'TAG', 'SPAET'] as const).reduce((a, sh) => { const c = tourCompare(s, d, sh); return a + Math.max(0, c.manual.total - c.opt.total); }, 0);
  const stops = sv.stops;
  if (!compact && stops < 2) return null;
  const month = (s.monthTourSaveMin ?? 0);
  return (
    <div data-testid={compact ? 'pl-tour' : 'cal-tour-saving'} className={`rounded-lg p-2 text-xs ${sv.savedMin > 0 || month > 0 ? 'bg-emerald-500/10 text-emerald-200' : 'bg-slate-800 text-slate-300'}`}>
      {!compact && stops >= 2 && <div>🚐 {t('Touren des Tages')}: {sv.actualMin} min · {sv.savedMin > 0 ? <>{t('gespart')} <b>{sv.savedMin} min</b> ({t('Fahrtlohn')} {eur(sv.wage)}, {t('Kraftstoff')} {eur(sv.fuel)})</> : t('keine Ersparnis gegenüber unsortierter Reihenfolge')}</div>}
      {compact && <div>🚐 {t('Touren')}: {t('diesen Monat gespart')} <b>{month} min</b> · <b>{eur(s.monthTourSaveEur ?? 0)}</b> ({t('Fahrtlohn + Kraftstoff')})</div>}
      {opt > sv.savedMin && s.routeMode !== 'OPT' && <div className="mt-1"><Btn size="sm" data-testid={compact ? 'pl-tour-opt' : 'cal-tour-opt'} onClick={() => setMode('OPT')}>✨ {t('Tour optimieren')}</Btn></div>}
    </div>
  );
}
