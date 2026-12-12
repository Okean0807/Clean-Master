import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import { fmtDate } from '../engine/realCalendar';
import { REASON_LABEL, TREND_LABEL, type LeaveReason } from '../engine/livingTypes';
import { lastStation, liveInfo, QUAL_LABEL } from '../engine/livingWorld';
import { Badge, Btn, Card, Empty } from './ui';

const KIND_TONE = { INSOLVENCY: 'red', STARTUP: 'green', FOREMAN_LEFT: 'amber', CLIENTS_LOST: 'amber', HIRE: 'sky', RETIRE: 'slate', RECOVERY: 'green', SUP_DISCOUNT: 'amber', SUP_LIQUIDATION: 'red', SUP_INSOLVENT: 'red', SUP_NEW: 'green', SUP_SAVED: 'sky', NEW_BIZ: 'green', BIZ_CLOSED: 'amber', RECOMMENDATION: 'green', TARIFF: 'red' } as const;

/** v1.43: Marktnachrichten – Insolvenzen, Gründungen, Abgänge, Kundenverluste (mit Sprungmarken zu Aufträgen/Personal/Autos). */
export default function MarketNews({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const news = useGameStore((s) => s.marketNews) ?? []; const setTab = useUiStore((u) => u.setTab);
  const tv = (v?: Record<string, string | number>) => v ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? t(x) : x])) : undefined;
  const list = compact ? news.slice(0, 3) : news.slice(0, 12);
  return (
    <Card className="mb-4" title={`📰 ${t('Marktnachrichten')}`} subtitle={t('Was in der Stadt passiert: Firmen kommen, gehen und geben Aufträge, Personal und Autos frei.')}>
      <div data-testid="market-news" className="space-y-2">
        {list.map((n) => (
          <div key={n.id} className="subcard p-2.5 text-sm" data-testid={`news-${n.kind}`}>
            <div className="flex flex-wrap items-center gap-1.5"><span>{n.icon}</span><b className="min-w-0 break-words">{t(n.title, tv(n.vars))}</b><Badge tone={KIND_TONE[n.kind]}>{fmtDate(n.day)}</Badge></div>
            <div className="mt-1 text-xs text-slate-300">{t(n.text, tv(n.vars))}</div>
            {!!n.links?.length && <div className="mt-1.5 flex flex-wrap gap-1.5">{n.links.map((l) => <Btn key={l.tab + l.label} size="sm" tone="ghost" data-testid={`news-go-${l.tab}`} onClick={() => setTab(l.tab as never)}>{t(l.label)} →</Btn>)}</div>}
          </div>
        ))}
        {!list.length && <Empty icon="📰">{t('Noch ruhig am Markt – Nachrichten erscheinen, sobald sich etwas bewegt.')}</Empty>}
        {compact && news.length > 3 && <div className="text-xs text-slate-500">{news.length - 3} {t('ältere Meldungen unter Büro → Ereignisse')}</div>}
      </div>
    </Card>
  );
}

/** Letzte Station als Klartext (Bewerber-/Mitarbeiterkarte). */
export function StationLine({ history, fallback }: { history?: ReadonlyArray<{ firmName: string; months: number; reasonLeft: string }>; fallback?: { employer: string; reason: string } }) {
  const t = useT(); const st = lastStation(history);
  const text = st ? `${t('Zuletzt')}: ${st.firmName} (${st.months} ${t('Mon.')}) · ${t('Grund')}: ${t(REASON_LABEL[st.reasonLeft as LeaveReason] ?? st.reasonLeft)}` : fallback ? `${t('Zuletzt')}: ${fallback.employer} · ${t('Grund')}: ${t(fallback.reason)}` : t('Berufseinsteiger');
  return <div className="mt-1 text-xs text-slate-400" data-testid="station-line">🧾 {text}</div>;
}

/** Live-Status einer KI-Firma: Trend, Personal aus dem Stadt-Pool, Gründer. */
export function FirmLive({ id }: { id: string }) {
  const t = useT(); const lf0 = useGameStore((s) => s.liveFirms); const cw = useGameStore((s) => s.cityWorkers);
  const info = liveInfo({ liveFirms: lf0, cityWorkers: cw }, id); if (!info) return null;
  const { lf, staff } = info; const tr = TREND_LABEL[lf.trend];
  return (
    <div className="mt-1.5 rounded-lg bg-slate-900/50 p-2 text-xs" data-testid={`firm-live-${id}`}>
      <div className="flex flex-wrap items-center gap-1"><span data-testid={`firm-trend-${id}`}><Badge tone={tr.tone}>{tr.icon} {t(tr.label)}</Badge></span>{lf.founderName && <Badge tone="violet" title={t('Gegründet von einem ehemaligen Vorarbeiter')}>🧑‍🔧 {t('Gründer')}: {lf.founderName}</Badge>}<Badge tone="slate">{t('Qualität')} {Math.round(lf.quality)} %</Badge><Badge tone="slate">{t('Klima')} {Math.round(lf.climate)} %</Badge>{lf.overload > 1.1 && <Badge tone="red" title={t('Mehr Aufträge als Personal – Qualität und Klima sinken.')}>{t('überlastet')}</Badge>}</div>
      <div className="mt-1 text-slate-300">{t('Bekannte Mitarbeiter')} ({staff.length}): {staff.slice(0, 5).map((w) => `${w.name} (${t(QUAL_LABEL[w.qual])})`).join(', ') || '–'}</div>
    </div>
  );
}
