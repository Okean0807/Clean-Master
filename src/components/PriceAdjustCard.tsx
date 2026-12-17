import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { MARKET, PRICE_ARGS, canAskPrice, minWageOf, pricePreview, type PriceArg, type PriceStep } from '../engine/livingMarket';
import { fmtDate } from '../engine/realCalendar';
import Dialog from './Dialog';
import { Badge, Btn, eur } from './ui';

const STEP_LABEL: Record<PriceStep, string> = { 3: 'moderat', 5: 'Tarifausgleich', 8: 'ambitioniert', 10: 'Marktanpassung' };
const ARG_LABEL: Record<PriceArg, string> = { QUALITY: 'Stabil hohe Qualität', INFLATION: 'Gestiegene Tarife / Inflation', SERVICE: 'Erweiterter Service' };
const OUT_TONE = { ZUGESTIMMT: 'green', ANGENOMMEN: 'green', GEGENVORSCHLAG: 'amber', ABGELEHNT: 'red', VERFALLEN: 'slate' } as const;
const OUT_LABEL = { ZUGESTIMMT: 'Zugestimmt', ANGENOMMEN: 'Gegenvorschlag angenommen', GEGENVORSCHLAG: 'Gegenvorschlag', ABGELEHNT: 'Abgelehnt', VERFALLEN: 'Verfallen' } as const;

/** v1.45: Preisanpassung bei Bestandskunden – Anfrage (+3/+5/+8 %), Prognose, Zustimmung / Gegenvorschlag / Ablehnung. */
export default function PriceAdjustCard({ c }: { c: ActiveContract }) {
  const t = useT(); const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const [open, setOpen] = useState(false); const [step, setStep] = useState<PriceStep>(3); const [arg, setArg] = useState<PriceArg>('QUALITY'); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (c.offer.frequencyPerWeek <= 0) return null;
  const can = canAskPrice(s, c); const last = c.priceHistory?.[c.priceHistory.length - 1];
  const fresh = (s.macroEconomy?.lastIndexDay ?? -999) > (c.lastPriceAsk ?? -999) && !!s.macroEconomy?.lastIndexDay;
  const pv = pricePreview(s, c, step, arg);
  const send = () => { const r = s.requestPriceAdjust(c.id, step, arg); setMsg({ ok: r.ok, text: r.message }); };
  return (
    <div className="mt-2 rounded-lg border border-slate-700 bg-slate-900/40 p-2.5 text-sm" data-testid={`price-card-${c.id}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <b>💶 {t('Preisanpassung')}</b>
        {fresh && <Badge tone="amber" title={t('Der Branchenmindestlohn ist gestiegen – Kunden akzeptieren eine Anpassung jetzt eher.')}>📈 {t('Tarifausgleich fällig')}</Badge>}
        {last && <Badge tone={OUT_TONE[last.outcome]} title={`${fmtDate(last.day)}: ${last.oldRate.toFixed(2)} → ${last.newRate.toFixed(2)} €/h`}>{t(OUT_LABEL[last.outcome])}{last.pct ? ` +${last.pct} %` : ''}</Badge>}
        <div className="ml-auto"><Btn size="sm" tone="ghost" disabled={!can.ok} data-testid={`price-adjust-btn-${c.id}`} onClick={() => { setMsg(null); setOpen(true); }}>{t('Preisanpassung anfragen')}</Btn></div>
      </div>
      {!can.ok && can.reason && <div className="mt-1 text-xs text-slate-400">{t(can.reason.replace(/\d+/, '{n}'), { n: (can.reason.match(/\d+/) ?? ['0'])[0] })}</div>}
      {c.priceCounter && (
        <div className="mt-2 space-y-1 rounded-md border border-amber-700 bg-amber-950/30 p-2" data-testid={`price-counter-${c.id}`}>
          <div>🤝 {t('Gegenvorschlag: +{pct} % ({rate} €/h) – gültig bis {date}.', { pct: c.priceCounter.pct, rate: c.priceCounter.newRate.toFixed(2), date: fmtDate(c.priceCounter.expiresDay) })}</div>
          <div className="flex flex-wrap gap-1.5"><Btn size="sm" data-testid={`pa-counter-accept-${c.id}`} onClick={() => { const r = s.answerPriceCounter(c.id, true); setMsg({ ok: r.ok, text: r.message }); }}>{t('Annehmen')}</Btn><Btn size="sm" tone="ghost" data-testid={`pa-counter-decline-${c.id}`} onClick={() => { const r = s.answerPriceCounter(c.id, false); setMsg({ ok: r.ok, text: r.message }); }}>{t('Ablehnen')}</Btn></div>
        </div>
      )}
      {!open && msg && <div className={`mt-1 text-xs ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`} data-testid="pa-result">{t(msg.text)}</div>}
      {open && (
        <Dialog title={`💶 ${t('Preisanpassung')} – ${c.offer.clientName}`} onClose={() => setOpen(false)}>
          <div className="space-y-3 text-sm" data-testid="price-adjust-modal">
            <div className="text-xs text-slate-300">{t('Aktueller Satz')}: <b>{eur(c.agreedHourlyRateNet)}/h</b> · {t('Branchenmindestlohn')} {minWageOf(s).toFixed(2)} €/h</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="radiogroup" aria-label={t('Erhöhung')}>
              {MARKET.steps.map((p) => <button key={p} role="radio" aria-checked={step === p} data-testid={`pa-step-${p}`} onClick={() => { setStep(p); setMsg(null); }} className={`rounded-xl border p-2 text-center ${step === p ? 'border-sky-500 bg-sky-950/40' : 'border-slate-700'}`}><div className="text-lg font-bold">+{p} %</div><div className="text-[11px] text-slate-400">{t(STEP_LABEL[p])}</div></button>)}
            </div>
            <div role="radiogroup" aria-label={t('Begründung')} className="space-y-1" data-testid="pa-args">
              <div className="text-xs text-slate-400">{t('Begründung')}</div>
              {PRICE_ARGS.map((a) => <button key={a} role="radio" aria-checked={arg === a} data-testid={`pa-arg-${a}`} onClick={() => { setArg(a); setMsg(null); }} className={`block w-full rounded-lg border p-1.5 text-left text-xs ${arg === a ? 'border-sky-500 bg-sky-950/40' : 'border-slate-700'}`}>{t(ARG_LABEL[a])}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="pa-forecast">
              <div><div className="text-xs text-slate-400">{t('Neuer Satz')}</div><b>{pv.newRate.toFixed(2)} €/h</b></div>
              <div><div className="text-xs text-slate-400">{t('Mehrumsatz/Monat')}</div><b>+{eur(pv.extraMonth)}</b></div>
              <div><div className="text-xs text-slate-400">{t('Marge (grob)')}</div><b>{pv.oldMargin.toFixed(1)} → {pv.margin.toFixed(1)} %</b></div>
              <div><div className="text-xs text-slate-400">{t('Chance auf Zustimmung')}</div><b>{Math.round(pv.odds * 100)} %</b><div className="text-[11px] text-slate-400">{t('Gegenvorschlag')} ≈ {Math.round(pv.counter * 100)} %</div></div>
            </div>
            {step === 8 && <div className="text-xs text-amber-300">⚠ {t('Ambitionierte Forderung: bei niedriger Loyalität lehnt der Kunde ab – im Extremfall kündigt er.')}</div>}
            {msg && <div className={`rounded-lg border p-2 ${msg.ok ? 'border-emerald-700 text-emerald-200' : 'border-rose-700 text-rose-200'}`} data-testid="pa-result">{t(msg.text)}</div>}
            <div className="flex flex-wrap justify-end gap-2">{!msg && <Btn data-testid="pa-send" onClick={send}>{t('Preisanpassung anfragen')}</Btn>}<Btn tone="ghost" data-testid="pa-close" onClick={() => setOpen(false)}>{t('Schließen')}</Btn></div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
