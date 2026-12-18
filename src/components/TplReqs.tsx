import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useT } from '../i18n';
import type { JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import { SPECS } from '../data/specializations';
import { FMT_LABEL } from '../data/catalogServices';
import { tplLines, tplOf, tplReadiness, tplTags, TPL_PENALTY } from '../engine/specializationReady';
import { offerSpec, specLevel } from '../engine/specialization';
import { Badge, Bar, Btn } from './ui';
import type { ReqLine } from '../engine/serviceReq';

/** v1.55: Auftragsvorlage – Profil, Format, Tarifgruppe + Bereitschafts-Checkliste (Bestand/Miete) mit Direktsprung in den Großmarkt. */
export function TplBadges({ offer }: { offer: JobOffer }) {
  const t = useT(); const tpl = tplOf(offer); if (!tpl) return offer.upsell ? <Badge tone="violet" title={t('Zusatzauftrag eines Stammkunden – hohe Zusage-Chance.')}>{`🤝 ${t('Zusatzauftrag')}`}</Badge> : null;
  const sp = SPECS[offer.upsell ? tpl.spec : offerSpec(offer)];
  return (
    <span className="flex flex-wrap items-center gap-1" data-testid={`tpl-badges-${offer.id}`}>
      <Badge tone="sky" title={t(sp.short)}>{sp.icon} {t(sp.label)}</Badge>
      <Badge tone="slate" title={t('Format des Auftrags')}>{t(FMT_LABEL[tpl.fmt])}</Badge>
      {offer.upsell && <Badge tone="violet" title={t('Zusatzauftrag eines Stammkunden – hohe Zusage-Chance.')}>{`🤝 ${t('Zusatzauftrag')}`}</Badge>}
      {tplTags(tpl).slice(0, 4).map((x) => <Badge key={x} tone="amber" title={t('Benötigt: {x}', { x })}>{x}</Badge>)}
    </span>
  );
}
/** v1.57: Eine Bereitschafts-Liste: Vorlagen-Zeilen + Auftragsart-Ausstattung des Planers (ohne Doppelte, Abgleich über Bezeichnung/Kaufziel). */
export default function TplReqs({ offer, compact = false, extra = [], onBuyExtra }: { offer: JobOffer; compact?: boolean; extra?: ReqLine[]; onBuyExtra?: (l: ReqLine) => void }) {
  const s = useGameStore(); const g = s as unknown as GameData; const t = useT(); const goMarket = useUiStore((u) => u.goMarket); const goBuy = useUiStore((u) => u.goBuy);
  const tpl = tplOf(offer); if (!tpl) return null;
  const lines = tplLines(g, tpl); const norm = (x: string) => t(x).toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
  const catOf = (l: { icon: string; go: { gear?: string; cat?: string } }) => (l.icon === '🧴' ? 'chem' : l.go.gear || l.icon === '🦺' || l.icon === '🛒' ? 'gear' : 'tech');
  // Dublette = gleiche Bezeichnung/Kaufziel ODER gleiche Pflichtstufe + gleiche Kategorie (Vorlage nennt „RKI-Desinfektion“, Auftragsart ein konkretes Mittel)
  const more = extra.filter((x) => !lines.some((l) => l.go.gear === x.buyId || l.badge === x.buyId || norm(l.label) === norm(x.name) || norm(l.label).includes(norm(x.name)) || norm(x.name).includes(norm(l.label)) || (l.kind === x.kind && l.have === x.have && (x.buy === 'chem' || x.buy === 'tech') && catOf(l) === x.buy)));
  const miss = lines.filter((l) => l.kind === 'MUST' && !l.have).length + more.filter((l) => l.kind === 'MUST' && !l.have).length; const ready = tplReadiness(g, tpl); const lv = specLevel(g, tpl.spec);
  return (
    <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="tpl-reqs">
      <div className="flex flex-wrap items-center gap-1.5">
        <TplBadges offer={offer} />
        <Badge tone="slate" title={t('Entgeltgruppe nach RTV Gebäudereinigung – bestimmt den Mindest-Stundenlohn für diesen Auftrag.')}>{`LG ${tpl.tarifLg}`}</Badge>
        {lv > 0 && <Badge tone="green" title={t('Dein Profil: Bonus auf die Zuschlag-Chance.')}>{`★ ${t('Profil')} ${lv}`}</Badge>}
      </div>
      <p className="mt-1 text-slate-300">{t(tpl.note)}</p>
      {lines.length > 0 && (
        <>
          <div className="mt-1.5"><Bar value={ready} tone={ready >= 100 ? 'emerald' : ready >= 60 ? 'amber' : 'rose'} label={t('Bereitschaft')} right={`${ready} %`} /></div>
          {miss > 0 && <div className="mt-1 text-rose-300" data-testid="tpl-penalty">{tpl.strict ? t('Ohne diese Pflicht kein Angebot möglich (Nachweis-Ausschreibung).') : t('Pflicht fehlt: Qualität −{n} Punkte je fehlender Position.', { n: TPL_PENALTY })}</div>}
          {!compact && (
            <ul className="mt-1.5 space-y-1">{lines.map((l, i) => (
              <li key={i} className="flex flex-wrap items-center gap-1.5" data-testid={`tpl-line-${l.have ? 'ok' : l.kind === 'MUST' ? 'must' : 'rec'}`}>
                <Badge tone={l.have ? 'green' : l.kind === 'MUST' ? 'red' : 'amber'}>{l.have ? '✓' : l.kind === 'MUST' ? t('Pflicht') : t('Empfohlen')}</Badge>
                <span className="min-w-[9rem] flex-1 break-words">{l.icon} {t(l.label)}</span>
                {!l.have && <span className="ml-auto flex shrink-0 gap-1">
                  <Btn size="sm" tone="ghost" data-testid={`tpl-go-${l.badge}`} title={l.go.tab === 'used' ? t('Mieten / Gebraucht') : t('Im Großmarkt besorgen')} onClick={() => (l.go.gear ? goBuy('gear', l.go.gear) : goMarket(l.go))}>{l.go.tab === 'used' ? `🏪 ${t('Mieten')}` : `🏪 ${t('Besorgen')}`}</Btn>
                  {l.go.group && <Btn size="sm" tone="ghost" data-testid={`tpl-buy-${l.badge}`} onClick={() => goMarket({ cat: 'MACHINE', group: l.go.group, tab: 'catalog' })}>🛒 {t('Kaufen')}</Btn>}
                </span>}
              </li>))}
              {more.map((l, i) => (
                <li key={`x${i}`} className="flex flex-wrap items-center gap-1.5" data-testid={`pl-req-${l.kind}-${l.buyId}`}>
                  <Badge tone={l.have ? 'green' : l.kind === 'MUST' ? 'red' : 'amber'}>{l.have ? '✓' : l.kind === 'MUST' ? t('Pflicht') : t('Empfohlen')}</Badge>
                  <span className="min-w-[9rem] flex-1 break-words">{l.icon} {t(l.name)}</span>
                  {!l.have && onBuyExtra && <Btn size="sm" tone="ghost" data-testid={`pl-buy-${l.buyId}`} onClick={() => onBuyExtra(l)}>🛒 {t('Besorgen')}</Btn>}
                </li>))}</ul>
          )}
        </>
      )}
    </div>
  );
}
