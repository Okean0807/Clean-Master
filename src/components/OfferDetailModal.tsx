import { useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { usePlanUi } from '../store/usePlanUi';
import { useT, tr } from '../i18n';
import Dialog from './Dialog';
import ReqList from './ReqList';
import { ReqIcons, RoomScene } from './Visuals';
import { Badge, Btn, Field, StatusBadge, eur } from './ui';
import { PRICING_PACKAGES, SERVICES, marketRate, recommendedPh } from '../data/catalog';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { SHIFT_LABEL, ECON, estimateHours, travelMinutes } from '../engine/simulation';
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
  const district = s.setup!.districts.find((x) => x.id === offer.districtId);
  const wd = [0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((x) => WEEKDAY_NAMES[x]).join(' ');
  return (
    <div className="space-y-2 text-sm" data-testid="offer-facts">
      <div className="flex items-start gap-2"><RoomScene type={offer.serviceType} size={56} />
        <div className="min-w-0 flex-1"><div className="font-semibold">{offer.title}</div>
          <div className="text-xs text-slate-400">{offer.clientName} · {t(SEG[offer.segment] ?? offer.segment)}</div>
          <div className="text-xs text-slate-400">{district ? `${district.name} (${t(DISTRICT_LABEL[district.incomeClass])})` : '–'}</div></div></div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-400">{t('Auftragsart')}</dt><dd>{tr(SERVICES[offer.serviceType].label)}</dd>
        <dt className="text-slate-400">{t('Fläche')}</dt><dd>{offer.areaM2} m² · {offer.surface}</dd>
        <dt className="text-slate-400">{t('Rhythmus / Slot')}</dt><dd>{offer.frequencyPerWeek === 0 ? t('einmalig') : `${offer.frequencyPerWeek}×/${t('Woche')} (${wd})`} · {SHIFT_LABEL[offer.requiredShift ?? 'FRUEH']}</dd>
        <dt className="text-slate-400">{t('Frist')}</dt><dd>{t('noch {n} Tage', { n: offer.expiresInDays })}</dd>
        <dt className="text-slate-400">{t('Zahlungsziel')}</dt><dd>{offer.paymentTermDays} {t('Tage')}</dd>
        {rate !== undefined && <><dt className="text-slate-400">{t('Stundensatz')}</dt><dd>{rate.toFixed(2)} €/h</dd></>}
      </dl>
      <div className="flex flex-wrap items-center gap-1"><ReqIcons offer={offer} ph={recommendedPh(offer.surface)} />
        {relevantCerts(offer).map((c) => <Badge key={c}>{CERT_LABEL[c].icon} {CERT_LABEL[c].label}</Badge>)}
        {isPublicTender(offer) && <Badge tone="sky">🏛 {t('Ausschreibung · 3 Runden')}</Badge>}
        {offer.hotFrom && <Badge tone="amber">🔥 {offer.hotFrom}</Badge>}</div>
    </div>
  );
}

function OfferBody({ offer, onClose }: { offer: JobOffer; onClose: () => void }) {
  const t = useT(); const s = useGameStore(); const setTab = useUiStore((u) => u.setTab); const setFocus = useUiStore((u) => u.setFocusOffer); const open = usePlanUi((u) => u.openPlanner);
  const district = s.setup!.districts.find((x) => x.id === offer.districtId);
  const market = marketRate(offer, district);
  const pub = isPublicTender(offer); const sub = !!offer.isSubcontractFromCorp;
  const [empId, setEmp] = useState(''); const [rate, setRate] = useState(market);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [signed, setSigned] = useState<string | null>(null); const [done, setDone] = useState(false);
  const pkg = offer.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' as const : 'BASIS' as const;
  const brand: ChemicalBrandId = offer.requiresRki ? 'ECOLAB_MED' : offer.requiresEco ? 'OEKOFROSCH' : 'KIEFER';
  const emp = s.employees.find((e) => e.id === empId);
  const hours = estimateHours(offer, emp, undefined);
  const eff = sub ? market : rate * PRICING_PACKAGES[pkg].rateMult;
  const revenue = hours * eff;
  const wage = emp && emp.employmentType !== 'INHABER' ? (hours + travelMinutes(s, offer.districtId) / 60 + ECON.setupHoursPerVisit) * emp.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate) : 0;
  const margin = revenue - wage; const winP = !pub && !sub ? quickBidWinProbability(s, offer, eff, undefined) : null;
  const submit = () => {
    const input = { offerId: offer.id, employeeId: empId, pricingPackage: pkg, hourlyRateNet: rate, brandId: brand, phGroup: recommendedPh(offer.surface), machineId: null, qualityBonus: false, freeDeepClean: false, options: [] };
    const r = pub ? s.startTender(input) : s.submitBid(input);
    setMsg({ ok: r.ok, text: r.message }); if (!pub && (r.ok || r.message.startsWith('Absage'))) setDone(true);
    if (r.ok && !pub) { const c = useGameStore.getState().contracts.find((x) => x.offer.id === offer.id); if (c) setSigned(c.id); }
  };
  return (
    <Dialog title={t('Auftragsdetails & Angebot')} onClose={onClose}>
      <div className="space-y-3 p-3" data-testid="offer-detail">
        <Facts offer={offer} />
        <ReqList serviceType={offer.serviceType} />
        {!signed && !done && <>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t('Mitarbeiter')}><select className="field" value={empId} onChange={(e) => setEmp(e.target.value)} data-testid="od-emp"><option value="">{t('Bitte wählen…')}</option>{s.employees.map((e) => <option key={e.id} value={e.id}>{e.name} · {t('erschöpft')} {Math.round(e.exhaustion)}%</option>)}</select></Field>
            <Field label={`${t('Stundensatz netto')} (${t('Markt')} ${market.toFixed(2)} €)`}><input disabled={sub} type="number" step="0.5" className="field" value={rate} onChange={(e) => setRate(+e.target.value)} data-testid="od-rate" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs" data-testid="od-estimate">
            <div className="subcard p-2"><div className="label">💶 {t('Umsatz/Einsatz')}</div><b>≈ {eur(revenue)}</b></div>
            <div className="subcard p-2"><div className="label">📈 {t('Marge')}</div><b className={!emp ? 'text-slate-500' : margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{emp ? eur(margin) : '–'}</b></div>
            <div className="subcard p-2"><div className="label">🎯 {t('Zuschlag-Chance')}</div><b>{winP !== null ? `${Math.round(winP * 100)} %` : '–'}</b></div>
          </div>
        </>}
        {msg && <div role="status" data-testid="od-msg" className={`rounded-lg border p-2 text-xs ${msg.ok ? 'border-emerald-800 bg-emerald-950/40 text-emerald-200' : 'border-amber-800 bg-amber-950/40 text-amber-200'}`}>{msg.text}</div>}
        <div className="flex flex-wrap gap-2">
          {!signed && !done && <Btn data-testid="od-submit" disabled={!empId || (pub && !!s.tender)} onClick={submit}>{pub ? `🏛 ${t('Ausschreibung starten')}` : sub ? t('Sub-Auftrag annehmen') : t('Angebot erstellen / abgeben')}</Btn>}
          {signed && <Btn data-testid="od-plan" onClick={() => { onClose(); setTab('cal'); open({ contractId: signed }); }}>📅 {t('Im Kalender einplanen')}</Btn>}
          {!signed && !done && <Btn tone="ghost" data-testid="od-open-tab" onClick={() => { setFocus(offer.id); onClose(); setTab('offers'); }}>{t('Im Angebote-Tab öffnen')}</Btn>}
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
        <ReqList serviceType={o.serviceType} />
        <div className="flex flex-wrap gap-2">
          <Btn data-testid="cd-plan" onClick={() => { onClose(); setTab('cal'); open({ contractId: c.id }); }}>📅 {t('Im Kalender einplanen')}</Btn>
          <Btn tone="ghost" onClick={() => { onClose(); setTab('jobs'); }}>{t('Zu Kunden & Verträgen')}</Btn>
          <Btn tone="ghost" onClick={onClose}>{t('Schließen')}</Btn>
        </div>
      </div>
    </Dialog>
  );
}
