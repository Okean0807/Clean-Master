import { useT, numLocale, nf } from '../i18n';
import { LG_TABLE, SURCHARGE, MIDIJOB, FULLTIME } from '../data/tarifRtv';
import { Badge } from './ui';

/** v1.57: einklappbare Tarif-Übersicht (RTV Gebäudereinigung): Lohngruppen LG 1–9 und Zuschläge. Mobil: Karten statt Tabelle. */
export default function TarifUebersicht() {
  const t = useT(); const pct = (x: number) => `+${Math.round(x * 100)} %`;
  const fmt = (n: number) => `${nf(n, 2).replace('.', ',')} €`;
  return (
    <details className="subcard mb-3 p-2.5" data-testid="tarif-overview">
      <summary className="min-h-[40px] cursor-pointer select-none py-1.5 text-sm font-semibold" data-testid="tarif-summary">📋 {t('Tarif-Übersicht (LG 1–9)')}</summary>
      <p className="mb-1.5 text-[0.6875rem] text-slate-400">{t('Mindest-Stundenlohn je Lohngruppe nach RTV Gebäudereinigung (vereinfacht). Die Lohngruppe richtet sich nach Auftragsart und Qualifikation.')}</p>
      <ul className="space-y-1" data-testid="tarif-lg">
        {LG_TABLE.map((l) => <li key={l.lg} className="flex flex-wrap items-center gap-1.5 text-xs" data-testid={`tarif-lg-${l.lg}`}><Badge tone="slate">{l.label}</Badge><b className="tabular-nums">{fmt(l.rate)}</b><span className="min-w-[9rem] flex-1 break-words text-slate-300">{t(l.who)}</span></li>)}
      </ul>
      <div className="label mb-1 mt-2">{t('RTV-Zuschläge')}</div>
      <div className="flex flex-wrap gap-1.5 text-xs" data-testid="tarif-surcharge">
        <Badge tone="violet" title={t('Nachtarbeit')}>{`🌙 ${t('Nacht')} ${pct(SURCHARGE.night)}`}</Badge>
        <Badge tone="amber" title={t('Sonntagsarbeit')}>{`☀ ${t('Sonntag')} ${pct(SURCHARGE.sunday)}`}</Badge>
        <Badge tone="sky" title={t('Überstunden ab der 9. Tagesstunde')}>{`⏱ ${t('Überstunden')} ${pct(SURCHARGE.overtime)}`}</Badge>
        <Badge tone="red" title={t('Gefahr-/Schmutzzulage, z. B. PSA')}>{`🦺 ${t('PSA/Gefahr')} ${pct(SURCHARGE.hazardMin)}–${Math.round(SURCHARGE.hazardMax * 100)} %`}</Badge>
      </div>
      <p className="mt-1.5 text-[0.6875rem] text-slate-400">{t('Vollzeit: {w} h/Woche. Midijob: {a}–{b} € brutto/Monat – der Arbeitgeber zahlt den vollen Satz, die Beschäftigten behalten mehr Netto (bessere Stimmung).', { w: FULLTIME.weekly, a: MIDIJOB.min, b: MIDIJOB.max.toLocaleString(numLocale()) })}</p>
    </details>
  );
}
