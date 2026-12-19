import { confirmThen } from './ConfirmModal';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { hygieneEligible, hygieneMarkup } from '../engine/market';
import { marketOf } from '../engine/marketFx';
import { specOf } from '../engine/specialization';
import { upsellCooldownLeft, upsellEligible, upsellOpen, upsellTpls } from '../engine/specializationOffers';
import { Badge, Btn, eur } from './ui';

/** v1.55: Stammkunden-Karte – Zusatzleistungen (Upsell) und Hygiene-Service (Papier/Handtücher/Seife mit Aufschlag) mit einem Tipp. */
export default function ClientExtras({ c }: { c: ActiveContract }) {
  const s = useGameStore(); const g = s as unknown as GameData; const t = useT();
  const hyg = hygieneEligible(c); const on = !!marketOf(g).hygiene[c.id]; const up = upsellEligible(c); if (!hyg && !up) return <div className="mt-2 text-[0.6875rem] text-slate-500" data-testid={`hygsvc-na-${c.id}`}>🧻 {t('Hygiene-Service: nur für Büro, Praxis, Pflege, Schule, Fitness und Handel.')}</div>;
  const open = upsellOpen(g, c.id); const left = upsellCooldownLeft(g, c.id); const opts = upsellTpls(c.offer.serviceType);
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid={`client-extras-${c.id}`}>
      {up && (
        <div data-testid={`upsell-${c.id}`}>
          <div className="mb-1 font-medium text-slate-200">🤝 {t('Zusatzleistungen')}</div>
          <div className="mb-1.5 flex flex-wrap gap-1">{opts.map((x) => <Badge key={x.id} tone="slate" title={t(x.note)}>{t(x.label.split(' (')[0])}</Badge>)}</div>
          {(() => { const r = specOf(g).upsellRes?.[c.id]; const st = open ? 'OPEN' : r?.st === 'OPEN' ? 'DECLINED' : r?.st; return st ? <div className="mb-1.5" data-testid={`upsell-status-${c.id}`}><Badge tone={st === 'ACCEPTED' ? 'green' : st === 'DECLINED' ? 'red' : 'amber'}>{st === 'OPEN' ? `⏳ ${t('Vorgeschlagen (Antwort offen)')}` : st === 'ACCEPTED' ? `✓ ${t('Angenommen')}` : `✗ ${t('Abgelehnt')}`}</Badge></div> : null; })()}
          {open ? <Badge tone="violet">{`📥 ${t('Angebot liegt vor – Büro → Angebote')}`}</Badge>
            : <Btn size="sm" tone="ghost" disabled={left > 0} data-testid={`upsell-ask-${c.id}`} onClick={() => confirmThen({ title: t('Upsell-Anfrage stellen?'), cost: `${t('Kosten')}: 0 €`, lines: [c.offer.clientName], effects: [`${t('Auswirkung auf die Kasse')}: ±0 € (${t('Mehrumsatz erst nach Zusage')})`, t('Der Kunde kann ablehnen – wiederholte Anfragen belasten die Zufriedenheit')], okLabel: t('Anfragen') }, () => { const r = s.askUpsell(c.id); useUiStore.getState().flash?.(r.message); })}>{left > 0 ? t('Wieder in {n} Tagen', { n: left }) : t('Zusatzleistung anfragen')}</Btn>}
        </div>
      )}
      {!hyg && <div className="text-[0.6875rem] text-slate-500" data-testid={`hygsvc-na-${c.id}`}>🧻 {t('Hygiene-Service: nur für Büro, Praxis, Pflege, Schule, Fitness und Handel.')}</div>}
      {hyg && (
        <div data-testid={`hygsvc-${c.id}`} className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1">🧻 <b>{t('Hygiene-Service')}</b> · {t('Papier, Handtücher, Seife liefern')} (+{Math.round(hygieneMarkup(c.id) * 100)} %)</span>
          <Btn size="sm" tone={on ? 'ghost' : 'primary'} data-testid={`hygsvc-toggle-${c.id}`} onClick={() => { const r = s.marketHygiene(c.id, !on); useUiStore.getState().flash?.(r.message); }}>{on ? t('Beenden') : t('Anbieten')}</Btn>
          {on && <Badge tone="green">{t('aktiv')}</Badge>}
        </div>
      )}
    </div>
  );
}
void eur;
