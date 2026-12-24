import { trN } from '../i18n';
import OfferTags from './MarketBadges';
import { distOf } from '../engine/cityBind';
import { useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { usePlanUi } from '../store/usePlanUi';
import { useT, tr, nf } from '../i18n';
import Dialog from './Dialog';
import ReqList from './ReqList';
import TplReqs from './TplReqs';
import OfferQuoteForm, { type BidResult } from './OfferQuoteForm';
import { ReqIcons, RoomScene } from './Visuals';
import { Badge, Btn, Field, StatusBadge, eur } from './ui';
import { SERVICES, recommendedPh } from '../data/catalog';
import { SURFACE_LABEL, SKILLS, EXTRAS } from '../engine/bidPlan';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { SHIFT_LABEL, ECON, estimateHours, officeBonus, travelMinutes } from '../engine/simulation';
import { invoiceTermDays } from '../engine/payTerms';
import { isPublicTender, quickBidWinProbability } from '../engine/tenderEngine';
import { relevantCerts, CERT_LABEL } from '../engine/training';
import type { ChemicalBrandId, JobOffer } from '../types/game';

const SEG: Record<string, string> = { PRIVAT: 'Privat', KLEINGEWERBE: 'Kleingewerbe', HAUSVERWALTUNG: 'Hausverwaltung', MITTELSTAND: 'Mittelstand', GROSSKONZERN: 'Großkonzern' };

/** v1.41.2: „Auftragsdetails & Angebot“ – Kalender-Detailansicht für offene Angebote und angenommene Aufträge. */
export default function OfferDetailModal() {
  const d = useUiStore((u) => u.offerDetail); const close = useUiStore((u) => u.closeOffer);
  const s = useGameStore(); const snap = useRef<JobOffer | null>(null);
  if (!d || !s.setup) { snap.current = null; return null; }
  if (d.kind === 'offer') {
    const o = s.offers.find((x) => x.id === d.id); if (o) snap.current = o;
    // nach Abgabe verschwindet das Angebot aus der Liste – Ergebnis und „Einplanen“ bleiben sichtbar
    const show = o ?? (snap.current?.id === d.id ? snap.current : null);
    if (show) return <OfferBody key={d.id} offer={show} onClose={close} />;
  }
  if (d.kind === 'contract') { const c = s.contracts.find((x) => x.id === d.id); if (c) return <ContractBody id={c.id} onClose={close} />; }
  return <GoneBody onClose={close} />;
}

function GoneBody({ onClose }: { onClose: () => void }) {
  const t = useT();
  return <Dialog title={t('Auftragsdetails & Angebot')} onClose={onClose}><div className="p-4 text-sm text-slate-300" data-testid="offer-gone">{t('Dieser Auftrag ist nicht mehr verfügbar (Frist abgelaufen oder vergeben).')}</div></Dialog>;
}

function Facts({ offer, rate }: { offer: JobOffer; rate?: number }) {
  const t = useT(); const s = useGameStore();
  const district = distOf(s.setup, offer.districtId);
  const wd = [0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((x) => WEEKDAY_NAMES[x]).join(' ');
  return (
    <div className="space-y-2 text-sm" data-testid="offer-facts">
      <div className="flex items-start gap-2"><RoomScene type={offer.serviceType} size={56} />
        <div className="min-w-0 flex-1"><div className="font-semibold">{offer.title}</div>
          <div className="text-xs text-slate-400">{offer.clientName} · {t(SEG[offer.segment] ?? offer.segment)}</div>
          <div className="text-xs text-slate-400">{district ? `${district.name} (${t(DISTRICT_LABEL[district.incomeClass])})` : '–'}{district?.suburb && <> <Badge tone="violet"><span data-testid="offer-umland">{t('Umland')}</span></Badge></>}</div></div></div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-400">{t('Auftragsart')}</dt><dd>{tr(SERVICES[offer.serviceType].label)}</dd>
        <dt className="text-slate-400">{t('Fläche')}</dt><dd>{offer.areaM2} m² · {t(SURFACE_LABEL[offer.surface])}</dd>
        <dt className="text-slate-400">{t('Rhythmus / Slot')}</dt><dd>{offer.frequencyPerWeek === 0 ? t('einmalig') : `${offer.frequencyPerWeek}×/${t('Woche')} (${wd})`} · {SHIFT_LABEL[offer.requiredShift ?? 'FRUEH']}</dd>
        <dt className="text-slate-400">{t('Frist')}</dt><dd>{t('noch {n} Tage', { n: offer.expiresInDays })}</dd>
        <dt className="text-slate-400">{t('Zahlungsziel')}</dt><dd>{trN(invoiceTermDays(offer.segment, 'BASIS', officeBonus(s, 'BUCHHALTUNG')), 'Tage')} <span className="text-slate-500">({t('Tarif Basis; je Preis-Paket anders')})</span></dd>
        {rate !== undefined && <><dt className="text-slate-400">{t('Stundensatz')}</dt><dd>{nf(rate, 2)} €/h</dd></>}
      </dl>
      <div className="flex flex-wrap items-center gap-1"><ReqIcons offer={offer} ph={recommendedPh(offer.surface)} />
        {relevantCerts(offer).map((c) => <Badge key={c}>{CERT_LABEL[c].icon} {CERT_LABEL[c].label}</Badge>)}
        {isPublicTender(offer) && <Badge tone="sky">🏛 {t('Ausschreibung · 3 Runden')}</Badge>}
        <button type="button" className="min-h-[34px] rounded-full bg-slate-800 px-2.5 text-xs text-sky-200 ring-1 ring-slate-700" data-testid="offer-chem-besorgen" onClick={() => { useUiStore.getState().closeOffer(); useUiStore.getState().goChem({ contractId: offer.id }); }}>🧭 {t('Chemie besorgen')}</button>
        <OfferTags offer={offer} />
        {offer.hotFrom && <Badge tone="amber">🔥 {offer.hotFrom}</Badge>}{offer.origin && <Badge tone={offer.origin === 'INSOLVENCY' ? 'red' : 'amber'}>{tr(offer.origin === 'INSOLVENCY' ? 'Nachfolge nach Insolvenz' : 'Unzufrieden mit Voranbieter')}</Badge>}</div>
    </div>
  );
}

function OfferBody({ offer, onClose }: { offer: JobOffer; onClose: () => void }) {
  const t = useT(); const setTab = useUiStore((u) => u.setTab); const setFocus = useUiStore((u) => u.setFocusOffer); const open = usePlanUi((u) => u.openPlanner);
  const [res, setRes] = useState<BidResult | null>(null);
  return (
    <Dialog title={t('Auftragsdetails & Angebot')} onClose={onClose} wide>
      <div className="space-y-3 p-3" data-testid="offer-detail">
        <OfferQuoteForm offer={offer} embedded onResult={setRes} />
        {res && <div role="status" data-testid="od-result" className={`rounded-lg border p-2 text-xs ${res.ok ? 'border-emerald-800 bg-emerald-950/40 text-emerald-200' : 'border-amber-800 bg-amber-950/40 text-amber-200'}`}>{res.message}</div>}
        <div className="flex flex-wrap gap-2">
          {res?.contractId && <Btn data-testid="od-plan" onClick={() => { onClose(); setTab('cal'); open({ contractId: res.contractId! }); }}>📅 {t('Im Kalender einplanen')}</Btn>}
          {!res?.ok && <Btn tone="ghost" data-testid="od-open-tab" onClick={() => { setFocus(offer.id); onClose(); setTab('offers'); }}>{t('Im Angebote-Tab öffnen')}</Btn>}
          <Btn tone="ghost" onClick={onClose}>{t('Schließen')}</Btn>
        </div>
      </div>
    </Dialog>
  );
}

function ContractBody({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT(); const s = useGameStore(); const setTab = useUiStore((u) => u.setTab); const open = usePlanUi((u) => u.openPlanner);
  const c = s.contracts.find((x) => x.id === id)!; const o = c.offer;
  const who = c.subcontractedToPartner ? t('Partner') : s.employees.find((e) => e.id === c.assignedEmployeeId)?.name;
  return (
    <Dialog title={t('Auftragsdetails & Angebot')} onClose={onClose}>
      <div className="space-y-3 p-3" data-testid="contract-detail">
        <Facts offer={o} rate={c.agreedHourlyRateNet} />
        <div className="flex flex-wrap items-center gap-1.5 text-xs"><StatusBadge status={c.customerStatus} /><Badge>👷 {who ?? t('niemand zugewiesen')}</Badge><Badge>{c.scheduledDays.length ? c.scheduledDays.map((x) => WEEKDAY_NAMES[x]).join(' ') : t('einmalig')}</Badge><Badge>≈ {eur(c.estimatedHoursPerVisit * c.agreedHourlyRateNet)} / {t('Einsatz')}</Badge></div>
        {c.plan && <div className="rounded-lg bg-slate-900/70 p-2 text-xs" data-testid="cd-plan-info">⏱ {t('Kalkulation')}: {c.plan.persons} {t('Pers.')} · {t(SKILLS[c.plan.skill].label)}{c.plan.extra !== 'NONE' ? ` · ${t(EXTRAS[c.plan.extra].label)}` : ''}{c.plan.promisedHours ? ` · ${t('zugesagt')} ${nf(c.plan.promisedHours, 1)} ${t('Std.')}` : ''}</div>}
        <ReqList serviceType={o.serviceType} />
        <TplReqs offer={o} />
        <div className="flex flex-wrap gap-2">
          <Btn data-testid="cd-plan" onClick={() => { onClose(); setTab('cal'); open({ contractId: c.id }); }}>📅 {t('Im Kalender einplanen')}</Btn>
          <Btn tone="ghost" onClick={() => { onClose(); setTab('jobs'); }}>{t('Zu Kunden & Verträgen')}</Btn>
          <Btn tone="ghost" onClick={onClose}>{t('Schließen')}</Btn>
        </div>
      </div>
    </Dialog>
  );
}
