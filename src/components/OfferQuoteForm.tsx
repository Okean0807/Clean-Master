import NumInput from './NumInput';
import { distOf } from '../engine/cityBind';
import OfferTags from './MarketBadges';
import { rateIdx } from '../engine/livingMarket';
import { useEffect, useRef, useState } from 'react';
import { nf, tr, useT } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { useUiStore } from '../store/useUiStore';
import { hasSubContract } from '../engine/subContract';
import { baseRateFor, displayOf, keepDeviation, resolveEndNet, type PriceMode } from '../engine/priceCanon';
import { goStaff } from '../store/useStaffUi';
import { marginPlain } from '../engine/plain';
import type { BidPlan, ChemicalBrandId, JobOffer, PhGroup, PricingPackageId } from '../types/game';
import { liveCompetitors } from '../engine/competitors';
import { CHEMICAL_BY_ID, CHEMICAL_CATALOG, PH_COMPAT, PRICING_PACKAGES, SERVICES, marketRate, recommendedPh, shortFactorOf } from '../data/catalog';
import { DUMPING_FLOOR, discountNote, isPublicTender, tenderWeights } from '../engine/tenderEngine';
import { chemLitersNeeded, firmSubCut, officeBonus, travelMinutes } from '../engine/simulation';
import { invoiceTermDays } from '../engine/payTerms';
import { ChemPassportView } from './Passport';
import { ReqIcons, RoomScene } from './Visuals';
import { CERT_LABEL, relevantCerts } from '../engine/training';
import Hint from './Hint';
import { ANNUAL_TPL } from '../data/catalogServices';
import { PARTEI_REF, flatAfterOptions, fmtPts, isPartyOffer, quote, visitsPerMonth } from '../engine/angebot';
import { OPTION_IDS, SERVICE_OPTIONS, type ServiceOptionId } from '../engine/serviceOptions';
import { stageOf } from '../engine/stage';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { DEFAULT_PLAN, EXTRAS, SKILLS, SURFACE_LABEL, difficultyOf, heightRelevant } from '../engine/bidPlan';
import { SHIFT_LABEL } from '../engine/simulation';
import ReqList from './ReqList';
import TplReqs from './TplReqs';
import { Badge, Btn, Field, PackageBadge, eur, eur2, type Tone } from './ui';
import { AppSelect } from './AppSelect';

const SEG: Record<string, string> = { PRIVAT: 'Privat', KLEINGEWERBE: 'Kleingewerbe', HAUSVERWALTUNG: 'Hausverwaltung', MITTELSTAND: 'Mittelstand', GROSSKONZERN: 'Großkonzern' };
const COMPAT_TONE: Record<string, Tone> = { BEST: 'green', OK: 'slate', RISK: 'amber', DAMAGE: 'red' };
const PKG_SHORT_NAME: Record<PricingPackageId, string> = { BASIS: 'Basis', SKONTO: 'Skonto', FESTPREIS_KOMPLETT: 'Festpreis', RAHMENVERTRAG: 'Rahmen', NOTDIENST_EXPRESS: 'Express' };
const COMPAT_LABEL: Record<string, string> = { BEST: 'ideal', OK: 'ok', RISK: 'riskant', DAMAGE: 'beschädigt!' };
export interface BidResult { ok: boolean; message: string; contractId?: string; tender?: boolean }

/** v1.42: EIN Angebots-Formular für Büro → Angebote und Kalender (ohne Mitarbeiter-Namen: Personen, Qualifikation, Technik, Schwierigkeit, Zusagedauer). */
export default function OfferQuoteForm({ offer, embedded = false, onResult }: { offer: JobOffer; embedded?: boolean; onResult?: (r: BidResult) => void }) {
  const t = useT(); const s = useGameStore();
  const focus = useUiStore((u) => u.focusOffer); const setFocus = useUiStore((u) => u.setFocusOffer); const rowRef = useRef<HTMLDivElement>(null);
  const district = distOf(s.setup, offer.districtId)!;
  const market = marketRate(offer, district) * rateIdx(s);
  const xm = offer.isUrgentNotdienst ? PRICING_PACKAGES.NOTDIENST_EXPRESS.rateMult : 1; // v1.49: Notdienst – Eingabe = Endpreis (Express inklusive), Basissatz = Eingabe / xm
  const [open, setOpen] = useState(embedded);
  const [pkg, setPkg] = useState<PricingPackageId>(offer.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' : 'BASIS');
  const [start] = useState((): { mode: PriceMode; val: number } => { // v1.73.1: Treppenhaus startet mit „Preis pro Partei / Monat“ zum Marktpreis
    if (!isPartyOffer(offer)) return { mode: 'HOURLY', val: Math.round(market * xm * 100) / 100 };
    const m = quote(s as never, offer, { brandId: 'KIEFER', ph: 'NEUTRAL', rate: market, pkg: 'BASIS', options: [], plan: DEFAULT_PLAN });
    return { mode: 'PER_PARTY', val: displayOf('PER_PARTY', m.revenueNet, { areaM2: offer.areaM2, billedHours: m.hours, parteien: m.parteien, visits: visitsPerMonth(offer) }) };
  });
  const [mode, setMode] = useState<PriceMode>(start.mode); const [val, setVal] = useState(start.val); const [exact, setExact] = useState<number | null>(null);
  const [brand] = useState<ChemicalBrandId>(offer.requiresRki ? 'ECOLAB_MED' : offer.requiresEco ? 'OEKOFROSCH' : 'KIEFER');
  const [ph] = useState<PhGroup>(recommendedPh(offer.surface));
  const [machineId, setMachine] = useState(''); const [partnerId, setPartner] = useState('');
  const [qBonus, setQB] = useState(false); const [deep, setDeep] = useState(false);
  const [opts, setOpts] = useState<ServiceOptionId[]>([]); const [self, setSelf] = useState(false); const initCall = useRef(false);
  const [plan, setPlan] = useState<BidPlan>({ ...DEFAULT_PLAN, skill: offer.requiresRki || offer.requiresHeightCert ? 'FACHKRAFT' : 'HELFER' });
  const [msg, setMsg] = useState(''); const [done, setDone] = useState(false);
  const pub = isPublicTender(offer); const sub = !!offer.isSubcontractFromCorp;
  const pk = PRICING_PACKAGES[pkg]; const termDays = invoiceTermDays(offer.segment, pkg, officeBonus(s, 'BUCHHALTUNG')); const diff = difficultyOf(offer); const high = heightRelevant(offer);
  const qIn = (r: number) => ({ selfWork: self, empId: undefined, partnerId: partnerId || undefined, machineId: machineId || null, brandId: brand, ph, rate: r, pkg, options: opts, plan });
  const q0 = quote(s as never, offer, qIn(market)); // Bezug bei Marktpreis: Umsatz ist linear im Satz
  const marketFlat = q0.revenueNet; const marketSqm = offer.areaM2 > 0 ? marketFlat / offer.areaM2 : 0;
  const billedH = q0.effRate > 0 ? q0.revenueNet / q0.effRate : q0.hours; const visits = visitsPerMonth(offer); const basis = { areaM2: offer.areaM2, billedHours: billedH, parteien: q0.parteien, visits };
  const partyMode = isPartyOffer(offer); // v1.73.1: Treppenhaus – Preis je Partei und Monat ist die Standard-Abrechnung
  // v1.53.1: eine kanonische Summe (Endpreis netto) – alle drei Reiter zeigen/bearbeiten denselben Endpreis (inkl. Express-Zuschlag, Umfang)
  const endNet = Math.round(resolveEndNet(mode, val, exact, basis) * 100) / 100;
  const rate = baseRateFor(endNet, market, q0.revenueNet);
  const planOut0: BidPlan = { ...plan, pricingMode: mode, fixedNet: mode === 'HOURLY' ? undefined : endNet };
  const q = quote(s as never, offer, { ...qIn(rate), endNet });
  const planOut: BidPlan = q.passNet > 0 ? { ...planOut0, passAmt: q.passAmt } : { ...planOut0, pass: undefined };
  useEffect(() => { if (!initCall.current && q.callFee > 0) { initCall.current = true; setPlan((p) => ({ ...p, pass: { ...p.pass, call: true } })); } }, [q.callFee]); // v1.63: Pauschale/Mindestauftragswert standardmäßig an
  const firstPkg = useRef(true);
  const prevRef = useRef({ market: marketFlat, end: endNet }); // v1.62.5: Paketwechsel behält die eigene Abweichung vom Markt (Verhältnis) statt still zurückzusetzen
  useEffect(() => { if (firstPkg.current) { firstPkg.current = false; return; } const pv = prevRef.current; const ne = keepDeviation(pv.end, pv.market, marketFlat);
    if (ne !== null) { setExact(ne); setVal(displayOf(mode, ne, basis)); } else { setExact(null); setVal(displayOf(mode, q0.revenueNet, basis)); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pkg]);
  useEffect(() => { prevRef.current = { market: marketFlat, end: endNet }; });
  /* v1.63: Pauschal – Leistungsumfang ändert den Endpreis proportional (wie Zeit/m²) */
  const toggleOpt = (id: ServiceOptionId, on: boolean) => { const next = on ? [...opts, id] : opts.filter((x) => x !== id); if (mode === 'FLAT' || mode === 'PER_PARTY') { const ne = flatAfterOptions(endNet, opts, next); setExact(ne); setVal(displayOf(mode, ne, basis)); } setOpts(next); };
  const switchMode = (m: NonNullable<BidPlan['pricingMode']>) => { if (m === mode) return; setExact(endNet); setMode(m); setVal(displayOf(m, endNet, basis)); };
  const eff = q.effRate; const travel = travelMinutes(s, offer.districtId);
  const stock = s.chemicals.find((c) => c.brandId === brand && c.phGroup === ph)?.litersRemaining ?? 0;
  const need = chemLitersNeeded(s, offer, brand); const chemShort = !partnerId && stock < need;
  const compat = PH_COMPAT[offer.surface][ph]; const priceDelta = Math.round((q.revenueNet / Math.max(1, q0.revenueNet) - 1) * 100);
  const complex = stageOf(s.day, s.guidance) >= 3 && !offer.isUrgentNotdienst && !sub;
  const wd = [0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((d) => WEEKDAY_NAMES[d]).join(' ');
  const partner = partnerId ? liveCompetitors(s).find((f) => f.id === partnerId) : undefined;
  const winP = q.winProb; const vsPct = q.marketBase > 0 ? Math.round((q.effRate / q.marketBase - 1) * 100) : 0;
  useEffect(() => { if (focus === offer.id) { setOpen(true); rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); const id = window.setTimeout(() => setFocus(null), 4000); return () => window.clearTimeout(id); } }, [focus, offer.id, setFocus]);
  const submit = () => {
    const input = { offerId: offer.id, employeeId: '', pricingPackage: pkg, hourlyRateNet: rate, brandId: brand, phGroup: ph, machineId: partnerId ? null : machineId || null, partnerId: partnerId || undefined, qualityBonus: qBonus, freeDeepClean: deep, options: opts, plan: partnerId ? undefined : planOut };
    const r = pub ? s.startTender(input) : s.submitBid(input);
    setMsg(r.ok ? '' : r.message);
    const c = r.ok && !pub ? useGameStore.getState().contracts.find((x) => x.offer.id === offer.id) : undefined;
    if (!pub && (r.ok || r.message.startsWith('Absage'))) setDone(true);
    if (r.ok && !pub && !c && !embedded && r.message.includes('nachverhandeln')) window.scrollTo({ top: 0, behavior: 'smooth' });
    onResult?.({ ok: r.ok, message: r.message, contractId: c?.id, tender: pub && r.ok });
  };
  const promised = `${t('ca.')} ${nf(q.personHours, 1)} ${t('Std.')}${plan.persons > 1 && !partnerId ? ` (${t('bei {n} Pers.', { n: plan.persons })} = ${nf(q.onSiteHours, 2)} ${t('Std. vor Ort')})` : ''}`;
  return (
    <div ref={rowRef} id={`offer-${offer.id}`} data-testid={embedded ? 'offer-form-modal' : `offer-row-${offer.id}`} className={`${embedded ? '' : 'subcard p-3'} text-sm ${focus === offer.id ? 'ring-2 ring-sky-400' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <RoomScene type={offer.serviceType} size={64} />
        <div className="min-w-0 flex-1" />
        <div className="text-right"><div className="text-base font-bold text-emerald-400" data-testid="of-revenue">≈ {eur2(q.netTotal)}</div><div className="text-[0.6875rem] text-slate-400">{t('pro Einsatz')} · {nf(eff, 2)} €/h</div></div>
      </div>
      <div className="mt-1 space-y-0.5 break-words">
          <div className="font-semibold" data-testid="of-title">{offer.title}<Hint title={t('Anfrage')} text="Der Betrag ist der Umsatz pro Einsatz bei deinem Stundensatz. Davon gehen Lohn, Chemie und Fahrzeit ab." /></div>
          <div className="text-xs text-slate-400">{offer.clientName} · {t(SEG[offer.segment] ?? offer.segment)} · {district.name}{district.suburb ? ` · ${t('Umland')}` : ''} ({t(DISTRICT_LABEL[district.incomeClass])})</div>
          <div className="text-xs text-slate-400">{offer.tpl === ANNUAL_TPL.id ? t('Stufen, Geländer, Sockelleisten, Keller und Eingang') : tr(SERVICES[offer.serviceType].label)} · {t(SURFACE_LABEL[offer.surface])}</div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <ReqIcons offer={offer} ph={ph} />
        {pub && <Badge tone="sky" title="Öffentliche Ausschreibung: 3 Bieterrunden gegen Konkurrenten. Bewertet werden Preis, Qualität und Umwelt; Dumpingpreise unter 78 % Marktpreis scheiden aus.">🏛 {t('Ausschreibung · 3 Runden')}</Badge>}
        <OfferTags offer={offer} />
        {offer.hotFrom && <Badge tone="amber" title={`Frei geworden bei ${offer.hotFrom} – weniger Konkurrenz (Zuschlag-Chance +12 %)`}>🔥 {offer.hotFrom}</Badge>}{offer.origin && <span data-testid={`origin-${offer.origin}`}><Badge tone={offer.origin === 'INSOLVENCY' ? 'red' : 'amber'} title={tr(offer.origin === 'INSOLVENCY' ? 'Der bisherige Auftragnehmer ist insolvent – der Kunde sucht dringend Ersatz.' : 'Der Kunde hat den bisherigen Dienstleister wegen schlechter Qualität verlassen.')}>{tr(offer.origin === 'INSOLVENCY' ? 'Nachfolge nach Insolvenz' : 'Unzufrieden mit Voranbieter')}</Badge></span>}
        {relevantCerts(offer).map((c) => <Badge key={c} tone="slate">{CERT_LABEL[c].icon} {CERT_LABEL[c].label}</Badge>)}
        {sub && <Badge tone="violet" title="Ein größerer Betrieb gibt dir einen Teil seines Auftrags zum festen Stundensatz weiter – kein Verhandeln, dafür sichere Auslastung.">Konzern-Subauftrag · Festpreis</Badge>}
        {q.parteien > 0 && <span data-testid="of-parteien"><Badge tone="sky" title="Wohnparteien im Haus: Maßstab für den Treppenhaus-Preis (Richtwert 10–18 € je Partei und Monat).">🏢 {t('{n} Parteien', { n: q.parteien })}</Badge></span>}
        <Badge title="Zu reinigende Fläche. Mehr Fläche = mehr Stunden, mehr Chemie und mehr Umsatz pro Einsatz.">{offer.areaM2} m²</Badge>
        <Badge title="Vertragsrhythmus: wie oft pro Woche (und an welchen Tagen) gereinigt wird. „einmalig“ = ein einziger Einsatz.">{offer.frequencyPerWeek === 0 ? t('einmalig') : `${offer.frequencyPerWeek}×/${t('Woche')} (${wd})`} · {SHIFT_LABEL[offer.requiredShift ?? 'FRUEH']}</Badge>
        <Badge title="Anfahrtszeit mit dem Auto vom Firmensitz. Sie wird als Fahrtlohn bezahlt und kostet Kraftstoff – weite Wege schmälern den Gewinn.">🚗 {travel} min</Badge>
        <span data-testid="qf-term"><Badge title={termDays !== offer.paymentTermDays ? t('Zahlungsziel laut Vertrag: {n} Tage (Preis-Paket „{p}“, Buchhaltungs-Bonus eingerechnet). Der Kunde wünscht {w} Tage – maßgeblich ist dein Paket.', { n: termDays, p: tr(pk.label), w: offer.paymentTermDays }) : t('Zahlungsziel: So viele Tage nach der Rechnung zahlt der Kunde. Lange Ziele binden Liquidität.')} >💳 {termDays} {t('T')}</Badge></span>
        <Badge tone={offer.expiresInDays <= 2 ? 'amber' : 'slate'} title="Angebotsfrist: So lange wartet der Kunde auf deine Antwort. Danach geht der Auftrag an die Konkurrenz.">⏳ {t('noch {n} Tage', { n: offer.expiresInDays })}</Badge>
        <Badge tone={diff.tone} title="Schwierigkeitsfaktor: Verschmutzung und Zustand des Objekts. Er verlängert Zeit und Chemiebedarf – und steckt damit im Preis.">⚙️ {t('Schwierigkeit')}: {t(diff.label)}</Badge>
      </div>
      <ReqList serviceType={offer.serviceType} />
      <TplReqs offer={offer} compact={!open && !embedded} />
      {!embedded && <button className="mt-2 text-xs text-sky-400 underline-offset-2 hover:underline sm:hidden" onClick={() => setOpen((o) => !o)}>{open ? `${t('Angebot einklappen')} ▲` : `${t('Angebot konfigurieren')} ▼`}</button>}
      {!embedded && stageOf(s.day, s.guidance) >= 2 && s.employees.length > 1 && <button className="mt-2 ml-3 text-xs text-sky-400 underline-offset-2 hover:underline" data-testid={`offer-who-${offer.id}`} onClick={() => goStaff(`o:${offer.id}`)}>👥 {t('Wer passt dafür?')}</button>}
      {!done && <div className={`${open || embedded ? 'block' : 'hidden'} sm:block`} data-testid="quote-form">
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {stageOf(s.day, s.guidance) >= 2 && <Field label={t('Wer führt aus?')}><AppSelect className="field" value={partnerId} onChange={(e) => setPartner(e.target.value)} data-testid="qf-partner">
            <option value="">{t('Eigene Besetzung')}</option>
            {liveCompetitors(s).filter((f) => f.canActAsSubcontractor && !f.acquiredBy && hasSubContract(s, f.id)).map((f) => <option key={f.id} value={f.id}>Partner: {f.name} (−{firmSubCut(s, f.id)}%)</option>)}
          </AppSelect>
          {liveCompetitors(s).some((f) => f.canActAsSubcontractor && !f.acquiredBy && !hasSubContract(s, f.id)) && <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-700 bg-amber-950/40 p-1.5 text-xs text-amber-200" data-testid="qf-sub-locked">
            <span>🔒 {t('Noch kein Subunternehmer-Vertrag')}</span>
            <button type="button" className="underline" data-testid="qf-sub-sign" onClick={() => { useUiStore.getState().closeOffer(); useUiStore.getState().goAdmin('partner'); }}>{t('Vertrag abschließen →')}</button>
          </div>}</Field>}
          <Field label={t('Geplante Personen')}><AppSelect disabled={!!partnerId} className="field" value={plan.persons} onChange={(e) => setPlan({ ...plan, persons: +e.target.value as BidPlan['persons'] })} data-testid="qf-persons">
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} {n === 1 ? t('Person') : t('Personen')}</option>)}</AppSelect></Field>
          <Field label={t('Personal-Qualifikation')}><AppSelect disabled={!!partnerId} className="field" value={plan.skill} onChange={(e) => setPlan({ ...plan, skill: e.target.value as BidPlan['skill'] })} data-testid="qf-skill">
            {(Object.keys(SKILLS) as BidPlan['skill'][]).map((k) => <option key={k} value={k}>{t(SKILLS[k].label)}</option>)}</AppSelect></Field>
          <Field label={t('Maschineneinsatz')}><AppSelect disabled={!!partnerId} className="field" value={machineId} onChange={(e) => setMachine(e.target.value)} data-testid="qf-machine">
            <option value="">{t('Von Hand')}</option>
            {s.machines.map((m) => <option key={m.id} value={m.id}>{tr(m.name)} {m.suitableServices.includes(offer.serviceType) ? '✓' : '✗'} {m.brokenDown ? '(defekt)' : `${m.condition}%`}</option>)}
          </AppSelect></Field>
          {stageOf(s.day, s.guidance) >= 2 && <Field label={t('Zusatztechnik / Mietgeräte')}><AppSelect disabled={!!partnerId} className="field" value={plan.extra} onChange={(e) => setPlan({ ...plan, extra: e.target.value as BidPlan['extra'] })} data-testid="qf-extra">
            {(Object.keys(EXTRAS) as BidPlan['extra'][]).map((k) => <option key={k} value={k}>{t(EXTRAS[k].label)}{EXTRAS[k].rent ? ` · ${EXTRAS[k].rent} €/${t('Einsatz')}` : ''}</option>)}</AppSelect></Field>}
          <Field label={t('Preis-Paket')}><AppSelect className="field" value={pkg} onChange={(e) => setPkg(e.target.value as PricingPackageId)}>
            {Object.entries(PRICING_PACKAGES).map(([k, v]) => <option key={k} value={k} disabled={!!v.urgentOnly !== offer.isUrgentNotdienst}>{v.label}</option>)}
          </AppSelect></Field>
        </div>
        <div className="mt-2 rounded-lg bg-slate-900/60 p-2" data-testid="qf-pricing">
          <div className="mb-1 text-xs font-semibold text-slate-300">{t('Abrechnungsart')}</div>
          <div className="mb-2 flex flex-wrap gap-1" role="radiogroup">
            {([...(partyMode ? ['PER_PARTY'] as const : []), 'HOURLY', 'PER_SQM', 'FLAT'] as const).map((m) => <button key={m} type="button" role="radio" aria-checked={mode === m} disabled={sub} data-testid={`qf-mode-${m}`} onClick={() => switchMode(m)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ${mode === m ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-800 text-slate-300 ring-slate-600'}`}>{m === 'PER_PARTY' ? t('Preis pro Partei / Monat') : m === 'HOURLY' ? t('Nach Zeit') : m === 'PER_SQM' ? t('Nach m²') : t('Pauschal')}</button>)}
          </div>
          <Field label={mode === 'PER_PARTY' ? `${t('Preis pro Partei / Monat')} (€) – ${t('Markt')} ${nf(displayOf('PER_PARTY', marketFlat, basis), 2)} €` : `${mode === 'HOURLY' ? t('Endpreis netto') + ' (€/' + t('Std.') + ')' : mode === 'PER_SQM' ? t('Endpreis netto') + ' (€/m²)' : t('Endpreis netto') + ' (€)'} – ${mode === 'HOURLY' ? `${t('Markt')} ${nf(q0.effRate, 2)} €/${t('Std.')}` : mode === 'PER_SQM' ? `${t('Markt')} ${nf(marketSqm, 2)} €/m²` : `${t('Markt')} ${t('ca.')} ${Math.round(marketFlat)} €`}`}><div className="flex items-center gap-2"><NumInput disabled={sub} value={val} onChange={(v) => { setExact(null); setVal(v); }} className="field min-w-0 flex-1" data-testid="qf-rate" aria-label={t('Preis')} /><span className="shrink-0 whitespace-nowrap" data-testid="qf-delta"><Badge tone={priceDelta < -8 ? 'amber' : priceDelta > 8 ? 'sky' : 'slate'}>{priceDelta > 0 ? '+' : ''}{priceDelta} %</Badge></span></div></Field>
          <div className="mt-1 text-[0.6875rem] text-slate-300" data-testid="qf-endnet">{t('Endpreis netto')}: <b>{nf(q.revenueNet, 2)} € {t('pro Einsatz')}</b>{offer.frequencyPerWeek > 0 && <span className="ml-1 text-slate-400" data-testid="qf-month">· ≈ {Math.round(q.revenueNet * visits)} € / {t('Monat')}</span>}{pk.rateMult > 1 && <span className="ml-1 text-amber-300" data-testid="qf-express-note">· {t('inkl. Express-Zuschlag')} ×{nf(pk.rateMult, 1)}</span>}</div>
          {q.marketBase > 0 && <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="qf-vs-market">{t('Preis vs. Markt')}: {vsPct === 0 ? '0' : (vsPct > 0 ? '+' : '−') + nf(Math.abs(vsPct), 0)} % ({t('Marktsatz dieses Tarifs')} {nf(q.marketBase, 2)} €/{t('Std.')} · {t('Rabatt senkt Marge, erhöht die Zuschlag-Chance; Aufschlag umgekehrt')})</div>}
          {q.marketBase > 0 && pk.rateMult !== 1 && !offer.isUrgentNotdienst && <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="qf-basis-note">{t('Preis-Paket „{p}“: {d} % auf den Marktsatz – bereits im Marktsatz dieses Tarifs enthalten.', { p: tr(PKG_SHORT_NAME[pkg]), d: (pk.rateMult > 1 ? '+' : '−') + nf(Math.abs(Math.round((pk.rateMult - 1) * 100)), 0) })}</div>}
          {!partnerId && shortFactorOf(offer) > 1.02 && <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="qf-short-note">⏱ {t('Kurzeinsatz unter 2 h: Rüst- und Wegezeit sind im Marktsatz eingerechnet (+{n} %).', { n: Math.round((shortFactorOf(offer) - 1) * 100) })}</div>}
          {q.parteien > 0 && <div className="mt-1 text-[0.6875rem] text-slate-300" data-testid="qf-parteien">🏢 {t('{n} Parteien', { n: q.parteien })} · {offer.frequencyPerWeek > 0 ? `${t('Richtwert {a}–{b} € je Partei und Monat', { a: nf(PARTEI_REF.low * offer.frequencyPerWeek, 0), b: nf(PARTEI_REF.high * offer.frequencyPerWeek, 0) })} · ` : ''}{t('dein Preis')}: <b>{nf(q.perParty, 2)} € {offer.frequencyPerWeek > 0 ? t('je Partei und Monat') : t('je Partei und Einsatz')}</b></div>}
          {partyMode && <div className="mt-1 rounded-md bg-slate-950/50 p-1.5 text-xs tabular-nums text-slate-200" data-testid="qf-party-formula">{t('{n} Parteien × {p} € = {m} €/Monat', { n: q.parteien, p: nf(displayOf('PER_PARTY', q.revenueNet, basis), 2), m: nf(displayOf('PER_PARTY', q.revenueNet, basis) * q.parteien, 2) })}<br /><span className="text-slate-400">{t('÷ {v} Einsätze/Monat = {e} € pro Einsatz', { v: nf(visits, 2), e: nf(q.revenueNet, 2) })}</span></div>}
          {partyMode && <div className="mt-1 text-[0.6875rem] text-violet-300" data-testid="qf-annual-hint">🧽 {t('Solche Objekte bestellen einmal im Jahr eine lukrative Jahres-Grundreinigung (≈ 250–600 €).')}</div>}
          {mode !== 'HOURLY' && <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="qf-equiv">≈ {nf(q.personHours > 0 ? q.revenueNet / q.personHours : 0, 2)} €/{t('Std.')} · {nf(offer.areaM2 > 0 ? q.revenueNet / offer.areaM2 : 0, 2)} €/m²{` · ${t('Kunde zahlt genau diese Summe')}`}</div>}
        </div>
        {high && plan.extra === 'NONE' && !partnerId && <div className="mt-1 text-xs text-amber-300">🪜 {t('Arbeiten in der Höhe: Rollgerüst oder Hebebühne senken das Unfallrisiko und erhöhen die Zuschlag-Chance.')}</div>}
        {pub && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={qBonus} onChange={(e) => setQB(e.target.checked)} /> Qualitätsgarantie (+7 Qualität, −3 % Preis)</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Gratis-Grundreinigung (+6 Qualität, kostet Geld)</label>
            <span className="text-slate-500">Gewichtung Preis/Qualität/Eco {Object.values(tenderWeights(offer)).map((w) => Math.round(w * 100)).join('/')} · unter {Math.round(DUMPING_FLOOR * 100)} % Marktpreis = Ausschluss</span>
          </div>
        )}
        {complex && (
          <div className="mt-3 rounded-lg bg-slate-900/70 p-2.5">
            <div className="mb-1 text-xs font-semibold text-slate-300">🧾 {t('Leistungsumfang')} <span className="font-normal text-slate-500">– mehr Leistung = höherer Preis, mehr Zeit & Chemie, bessere Kundenbindung</span></div>
            <div className="grid gap-1 sm:grid-cols-2">
              {OPTION_IDS.map((id) => { const d = SERVICE_OPTIONS[id]; return (
                <label key={id} className="flex items-start gap-1.5 text-xs text-slate-300" title={tr(d.desc)}><input type="checkbox" className="mt-0.5" checked={opts.includes(id)} onChange={(e) => toggleOpt(id, e.target.checked)} /><span>{d.icon} {d.label} <span className="text-slate-500">{d.pricePct ? `+${Math.round(d.pricePct * 100)} % Preis` : ''}</span></span></label>); })}
            </div>
          </div>
        )}
        {!sub && !pub && !partnerId && (
          <div className="mt-2 rounded-lg bg-slate-900/60 p-2" data-testid="qf-pass">
            <div className="mb-1 text-xs font-semibold text-slate-300">🧾 {t('Nebenkosten weiterberechnen')} <span className="font-normal text-slate-500">({t('An Kunden berechnen')})</span></div>
            <ul className="space-y-1">
              {([['travel', 'Fahrtlohn', 'Anfahrt / Fahrtlohn', q.travelStaff], ['fuel', 'Kraftstoff', 'Fahrtkosten / Kraftstoff', q.fuel], ['chem', 'Chemie', 'Chemie & Material', q.chem], ...(q.callFee > 0 ? [['call', q.callKind === 'NOTDIENST' ? 'Notdienst-Pauschale' : q.callKind === 'MINDEST' ? 'Mindestsumme' : q.callKind === 'UMLAND' ? 'Anfahrtspauschale Umland' : 'Anfahrtspauschale', 'Einsatz-/Anfahrtspauschale', q.callFee] as const] : [])] as const).map(([k, lab, , amt]) => (
                <li key={k} className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <label className="flex min-w-0 items-center gap-1.5" title={t('An Kunden berechnen')}><input type="checkbox" className="shrink-0" data-testid={`qf-pass-${k}`} checked={!!plan.pass?.[k] || (k === 'call' && q.callKind === 'UMLAND')} disabled={k === 'call' && q.callKind === 'UMLAND'} onChange={(e) => setPlan({ ...plan, pass: { ...plan.pass, [k]: e.target.checked } })} /><span className="truncate">{t(lab)}</span></label>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap tabular-nums">{(plan.pass?.[k] || (k === 'call' && q.callKind === 'UMLAND')) && amt > 0 && <span data-testid={`qf-pass-badge-${k}`}><Badge tone="green">+{amt < 10 ? nf(amt, 2) : Math.round(amt)} € {t('in Rechnung')}</Badge></span>}<span>{amt < 10 ? eur2(amt) : eur(amt)}</span></span>
                </li>
              ))}
            </ul>
            {q.passNote && <div className="mt-1 text-[0.6875rem] text-slate-400" data-testid="qf-pass-note">{t(q.passNote)}</div>}
          </div>
        )}
        {/* Wirkung der Wahl */}
        <div className="mt-3 rounded-lg bg-slate-900 p-2.5 text-xs" data-testid="qf-promise">
          <div className="label">⏱ {t('Zugesagte Einsatzdauer')}</div>
          <div className="text-base font-bold" data-testid="qf-promised">{promised}</div>
          <div className="text-[0.6875rem] text-slate-500">{partnerId ? t('Der Partner führt aus.') : t('Das sagst du dem Kunden zu – wer wirklich kommt, entscheidest du nach dem Zuschlag im Kalender (Einsatz-Planer).')}</div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4" data-testid="od-estimate">
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">💶 {t('Umsatz/Einsatz')}</div><div className="text-base font-bold" data-testid="of-total">{eur2(q.netTotal)}</div><div className="text-[0.6875rem] text-slate-500">{nf(q.personHours, 1)} {t('Std.')} × {nf(eff, 2)} €/{t('Std.')}{q.passNet > 0 ? ` + ${eur2(q.passNet)} ${t('Nebenkosten')}` : ''}</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">📈 {t('Marge')}</div><div className={`text-base font-bold ${q.margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{q.margin >= 0 ? '+' : ''}{eur2(q.margin)}</div><div className="text-[0.6875rem] text-slate-500">{q.rent ? `${t('Mietkosten')} ${eur2(q.rent)} · ` : ''}{nf(q.marginPct, 1)} %</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">🧴 {t('Material')}</div><div className="text-base font-bold">{partnerId ? '–' : eur2(q.chem)}</div><div className="text-[0.6875rem] text-slate-500">{t('Standard-Richtwert')}</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">{winP !== null ? `🎯 ${t('Zuschlag-Chance')}` : '⭐ ' + t('Qualität')}</div>
            {winP !== null ? <div className={`text-base font-bold ${winP >= 0.6 ? 'text-emerald-400' : winP >= 0.35 ? 'text-amber-400' : 'text-rose-400'}`}>{Math.round(winP * 100)} %</div> : <div className="text-base font-bold">–</div>}
            <div className="text-[0.6875rem] text-slate-500">{winP !== null ? 'abhängig von Preis, Ruf, Vertrieb' : pub ? 'Punkte aus Preis, Qualität, Eco' : 'Festpreis – keine Konkurrenz'}</div></div>
        </div>
        {!partnerId && !sub && (
          <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid="qf-who">
            <div className="mb-1 font-semibold text-slate-300">👷 {t('Wer führt den Einsatz aus?')}</div>
            <div className="mb-1 flex flex-wrap gap-1" role="radiogroup">
              {([[false, 'Mit Mitarbeiter'], [true, 'Selbst durchführen (Alex): kein Fremdlohn']] as const).map(([v, lab]) => <button key={lab} type="button" role="radio" aria-checked={self === v} data-testid={v ? 'qf-who-self' : 'qf-who-staff'} onClick={() => setSelf(v)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ${self === v ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-800 text-slate-300 ring-slate-600'}`}>{t(lab)}</button>)}
            </div>
            <div className="text-[0.6875rem] text-slate-400" data-testid="qf-who-compare">{t('Mit Mitarbeiter: Marge {a}', { a: eur2(q.marginStaff) })} · {t('Selbst (Alex): Marge {a}', { a: eur2(q.marginSelf) })} — {t('Alex wird über die Privatentnahme bezahlt, nicht über den Lohn: Fremdlohn und Sozialabgaben entfallen, die Kasse bekommt die volle Marge.')}</div>
            <div className="mt-0.5 text-[0.6875rem] text-slate-500" data-testid="qf-wage-explain">{t('Lohn: ({h} h + {u} h Rüstzeit) × {w} €/h (inkl. Sozialabgaben)', { h: nf(q.hours, 2), u: nf(q.setupH, 2), w: nf(q.wageRate, 2) })} = {eur2(q.laborStaff)}</div>
          </div>
        )}
        {winP !== null && !pub && q.marketBase > 0 && discountNote(eff / q.marketBase) && (
          <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200" data-testid="qf-discount-note">⚠ {t(discountNote(eff / q.marketBase) as string)}</div>
        )}
        {complex && (
          <div className="mt-2 rounded-lg bg-slate-900/70 p-2.5 text-xs" aria-label={tr(`Angebotsrechnung`)}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-4">
              <div><span className="text-slate-400">{t('Netto')}</span> <b>{eur2(q.netTotal)}</b></div><div><span className="text-slate-400">{t('USt')}</span> {eur2(q.vat)}</div><div><span className="text-slate-400">{t('Brutto')}</span> <b>{eur2(q.gross)}</b></div>
              <div className="col-span-2 text-xs text-slate-300" data-testid="margin-plain">{winP !== null && !pub && q.marketBase > 0 && discountNote(eff / q.marketBase) && marginPlain(q.marginPct).tone === 'green' ? t('Marge vorhanden – aber Kampfpreis: der Zuschlag wird unsicherer.') : t(marginPlain(q.marginPct).text)}</div>
            </div>
            <ul className="mt-1.5 space-y-0.5">{q.lines.map((l, i) => <li key={i} className={`flex justify-between gap-2 ${l.kind === 'TOTAL' ? 'border-t border-slate-700 pt-0.5 font-semibold' : l.kind === 'COST' ? 'text-slate-400' : ''}`}><span>{l.params ? t(l.label, l.params) : tr(l.label)}</span><span>{eur2(l.value)}</span></li>)}</ul>
            {q.winParts.length > 0 && <div className="mt-1.5 text-slate-500">({q.winParts.map((w) => `${tr(w.label)} ${fmtPts(w.value)}`).join(' · ')})</div>}
            {q.rivals.length > 0 && <div className="mt-1 text-slate-400">{t('Konkurrenz (€/h)')}: {q.rivals.map((r) => `${r.name} ${nf(r.rate, 2)}`).join(' · ')}</div>}
          </div>
        )}
        {q.warnings.map((w, i) => <div key={i} className="mt-1 text-xs text-amber-400">⚠ {w}</div>)}
        {!partnerId && CHEMICAL_BY_ID[brand] && !embedded && <ChemPassportView brand={CHEMICAL_BY_ID[brand]} focus={ph} />}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-slate-500"><PackageBadge id={pkg} /> {pk.description}</div>
        {msg && <div className="mt-2 rounded-lg border border-amber-800 bg-amber-950/40 p-2 text-xs text-amber-300" data-testid="od-msg">{msg}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn data-testid="od-submit" disabled={pub && !!s.tender} onClick={submit}>{pub ? `🏛 ${t('Ausschreibung starten')}` : sub ? t('Sub-Auftrag annehmen') : t('Angebot abgeben')}</Btn>
          <Btn tone="ghost" data-testid={embedded ? 'od-decline' : `decline-${offer.id}`} onClick={() => { const r = useGameStore.getState().declineOffer(offer.id); notify(r.message, r.ok); if (r.ok && embedded) useUiStore.getState().closeOffer(); }}>🚫 {t('Anfrage ablehnen')}</Btn>
        </div>
      </div>}
    </div>
  );
}
