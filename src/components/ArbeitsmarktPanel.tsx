import { trN } from '../i18n';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { Badge, Btn, Card, eur } from './ui';
import { CHANNEL_LIST, ZEIT, channelLocked, laborOf, shortage, tomorrowContracts, zeitRate, teamMorale } from '../engine/laborMarket';
import { confirmThen } from './ConfirmModal';
import { useT, nf } from '../i18n';
import type { GameData } from '../types/state';

/** v1.56: Arbeitsmarkt – 5 Suchkanäle (BA, Portale, Mitarbeiter werben, Headhunting, Zeitarbeit) + Fachkräftemangel. */
export default function ArbeitsmarktPanel() {
  const t = useT(); const s = useGameStore(useShallow((x) => x as unknown as GameData & { startSearch: typeof x.startSearch; bookZeitarbeit: typeof x.bookZeitarbeit }));
  const L = laborOf(s); const sh = shortage(s); const tom = tomorrowContracts(s); const rate = zeitRate(s);
  return (
    <Card title={`🧭 ${t('Arbeitsmarkt')}`} subtitle={t('Suche Personal über fünf Kanäle – günstig & langsam oder teuer & schnell.')}>
      {sh > 0 && <div className="mb-2 rounded-lg bg-amber-950/40 p-2 text-xs text-amber-200" data-testid="labor-shortage">⚠ {t('Fachkräftemangel: Kandidaten fordern aktuell ca. +{n} % über Tarif.', { n: Math.round(sh * 100) })}</div>}
      <div className="space-y-2" data-testid="labor-channels">
        {CHANNEL_LIST.map((c) => {
          const lock = channelLocked(s, c.stage); const run = L.searches.find((x) => x.channel === c.id && !x.track);
          return (
            <div key={c.id} className="subcard p-2.5 text-sm" data-testid={`ch-${c.id}`}>
              <div className="flex flex-wrap items-center justify-between gap-1"><b>{c.icon} {t(c.label)}</b>{run ? <Badge tone="amber">{t('läuft')} · {t('bis Tag')} {run.readyDay}</Badge> : lock ? <Badge tone="slate">🔒 {t('später')}</Badge> : null}</div>
              <div className="mt-0.5 text-xs text-slate-400">{t(c.short)}</div>
              {lock ? <div className="mt-1 text-[0.6875rem] text-slate-500">{t(lock)}</div> : !run && (
                <div className="mt-2 flex flex-wrap gap-1.5">{c.tiers.map((ti, i) => (
                  <Btn key={i} size="sm" tone="ghost" data-testid={`ch-${c.id}-${i}`} onClick={() => confirmThen({ title: `${c.icon} ${t(c.label)}`, cost: c.id === 'MA_WERBEN' ? t('Prämie {x} erst nach 3 Monaten', { x: eur(ti.cost) }) : eur(ti.cost), okLabel: t('Suche starten'), lines: [`${t(ti.label)}`, `${t('Dauer')}: ${c.wait[0]}–${trN(c.wait[1], 'Tage')}`, ...(c.id !== 'MA_WERBEN' && ti.cost > 0 ? [`${t('Kasse')}: ${eur(s.cash)} → ${eur(s.cash - ti.cost)}`] : [])], effects: [] }, () => { const r = s.startSearch(c.id, i); notify(r.message, r.ok); })}>{t(ti.label)}{ti.cost > 0 && c.id !== 'MA_WERBEN' ? ` · ${eur(ti.cost)}` : ''}</Btn>))}
                </div>
              )}
              {c.id === 'MA_WERBEN' && !lock && <div className="mt-1 text-[0.6875rem] text-slate-500">{t('Team-Moral')}: {Math.round(teamMorale(s))} % ({t('nötig ≥ 70 %')})</div>}
            </div>
          );
        })}
        {(() => { const lock = channelLocked(s, ZEIT.stage); return (
          <div className="subcard p-2.5 text-sm" data-testid="ch-ZEIT">
            <div className="flex flex-wrap items-center justify-between gap-1"><b>⏱ {t('Zeitarbeit')}</b>{lock && <Badge tone="slate">🔒 {t('später')}</Badge>}</div>
            <div className="mt-0.5 text-xs text-slate-400">{t('Ab morgen verfügbar · {a}–{b} €/h · deckt Krankheit & Urlaub, frisst aber Marge.', { a: ZEIT.rateMin, b: ZEIT.rateMax })}</div>
            {lock ? <div className="mt-1 text-[0.6875rem] text-slate-500">{t(lock)}</div> : tom.length === 0 ? <div className="mt-1 text-xs text-slate-500">{t('Für morgen ist kein Einsatz ohne Vertretung geplant.')}</div> : (
              <ul className="mt-1.5 space-y-1">{tom.slice(0, 4).map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-1.5 text-xs"><span className="min-w-[9rem] flex-1 break-words">{c.offer.title}</span>
                  <Btn size="sm" tone="ghost" data-testid={`zeit-${c.id}`} onClick={() => confirmThen({ title: `⏱ ${t('Zeitarbeit')} – ${c.offer.title}`, cost: `${nf(rate, 2)} €/h`, okLabel: t('Buchen'), lines: [`${t('Mindestabnahme')}: ${ZEIT.minHours} h`], effects: [] }, () => { const r = s.bookZeitarbeit(c.id); notify(r.message, r.ok); })}>{rate.toFixed(0)} €/h · {t('Buchen')}</Btn></li>))}</ul>
            )}
          </div>); })()}
      </div>
    </Card>
  );
}
