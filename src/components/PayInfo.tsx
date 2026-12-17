import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { Badge, Btn, eur } from './ui';
import { planPay, offerLg, laborOf } from '../engine/laborMarket';
import { lgOf, lgRate } from '../data/tarifRtv';
import { useT } from '../i18n';
import type { JobOffer, ShiftType } from '../types/game';
import type { GameData } from '../types/state';

/** v1.56: Einsatz-Planer – Entgeltgruppe (LG), RTV-Zuschläge und Phantomlohn-Warnung je gewählter Person (gleiche Formel wie die Abrechnung). */
export default function PayInfo({ offer, sel, hours, day, slot }: { offer: JobOffer; sel: string[]; hours: number; day: number; slot: ShiftType }) {
  const t = useT(); const s = useGameStore(); const need = offerLg(offer);
  if (need === undefined) return null;
  const o = { ...offer, requiredShift: slot };
  const rows = sel.map((id) => s.employees.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && e.employmentType !== 'INHABER').map((e) => ({ e, p: planPay(s as unknown as GameData, o, e, hours, hours, day) }));
  const diffOn = laborOf(s).diffPay;
  return (
    <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="pl-pay">
      <div className="mb-1 flex flex-wrap items-center gap-1.5"><span className="label">{t('Tarif & Zuschläge (RTV)')}</span><Badge tone="slate" title={t('Entgeltgruppe nach RTV Gebäudereinigung – bestimmt den Mindest-Stundenlohn für diesen Auftrag.')}>{`LG ${need} · ${lgRate(need).toFixed(2)} €/h`}</Badge></div>
      {rows.length === 0 && <div className="text-slate-500">{t('Wähle eine Person, um Zuschläge zu sehen.')}</div>}
      <ul className="space-y-1.5">{rows.map(({ e, p }) => (
        <li key={e.id} data-testid={`pl-pay-${e.id}`} className="rounded-md bg-slate-800/60 p-1.5">
          <div className="flex flex-wrap items-center gap-1.5"><b className="truncate">{e.name.split(' ')[0]}</b><Badge tone={lgOf(e) >= need ? 'green' : 'amber'}>{`LG ${lgOf(e)}`}</Badge>{p && p.euro > 0 && <Badge tone="violet" title={t('Zuschläge nach RTV: Nacht +30 %, Sonn-/Feiertag +80 %, Überstunden +25 %, Gefahr +10–25 %')}>{`+${eur(p.euro)}`}</Badge>}</div>
          {p && p.euro > 0 && <div className="mt-0.5 text-slate-400">{[p.night > 0 && `${t('Nacht')} ${eur(p.night)}`, p.sunday > 0 && `${t('Sonntag')} ${eur(p.sunday)}`, p.overtime > 0 && `${t('Überstunden')} ${eur(p.overtime)}`, p.hazard > 0 && `${t('Gefahr/PSA')} ${eur(p.hazard)}`, p.diff > 0 && `${t('Differenzlohn')} ${eur(p.diff)}`].filter(Boolean).join(' · ')}</div>}
          {p?.gap ? (
            <div role="alert" className="mt-1 rounded-md border border-amber-800 bg-amber-950/50 p-1.5 text-amber-200" data-testid={`pl-phantom-${e.id}`}>
              ⚠ {t('Phantomlohn-Risiko: Der Auftrag verlangt LG {n}, {name} ist LG {m} (Lücke {g} €/h).', { n: need, name: e.name.split(' ')[0], m: lgOf(e), g: p.gap.toFixed(2) })}
              <div className="mt-1 flex flex-wrap gap-1.5">
                {!diffOn && <Btn size="sm" tone="ghost" data-testid="pl-diffpay" onClick={() => { s.setDiffPay(true); notify(t('Differenzlohn wird je Einsatz gezahlt.'), true); }}>{t('Differenzlohn zahlen')}</Btn>}
                <Btn size="sm" tone="ghost" data-testid={`pl-raise-${e.id}`} onClick={() => { const r = s.raiseLg(e.id, need); notify(r.message, r.ok); }}>{t('LG erhöhen')}</Btn>
              </div>
            </div>
          ) : null}
        </li>))}
      </ul>
    </div>
  );
}
