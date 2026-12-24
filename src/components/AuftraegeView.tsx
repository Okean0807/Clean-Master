import { trN } from '../i18n';
import NumInput from './NumInput';
import { tr, nf } from '../i18n';
import { confirmThen } from './ConfirmModal';
import { useShallow } from 'zustand/react/shallow';
import { notify } from '../store/notify';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useUiStore } from '../store/useUiStore';
import { SearchBar, SiteChips } from './Dynamics';
import { marginPlain } from '../engine/plain';
import type { ChemicalBrandId, JobOffer, PhGroup, PricingPackageId } from '../types/game';
import { liveCompetitors } from '../engine/competitors';
import { CHEMICAL_CATALOG, PH_COMPAT, PRICING_PACKAGES, SERVICES, marketRate, recommendedPh } from '../data/catalog';
import { DUMPING_FLOOR, isPublicTender, quickBidWinProbability, tenderWeights } from '../engine/tenderEngine';
import ShiftLiveCard from './ShiftLiveCard';
import { useGameStore } from '../store/useGameStore';
import { ECON, chemLitersNeeded, estimateHours, firmSubCut, travelMinutes, visitHours } from '../engine/simulation';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { ChemPassportView } from './Passport';
import { ReqIcons, RoomScene } from './Visuals';
import { CERT_LABEL, hasCert, relevantCerts } from '../engine/training';
import Hint from './Hint';
import { quote } from '../engine/angebot';
import { OPTION_IDS, SERVICE_OPTIONS, type ServiceOptionId } from '../engine/serviceOptions';
import { stageOf } from '../engine/stage';
import { goStaff } from '../store/useStaffUi';
import { counterEffect } from '../engine/tenderCounter';
import { TIME, timeBudgetHours } from '../engine/roomModel';
import { KIND_LABEL, counterOptions, type CounterOffer } from '../engine/counterOffers';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import OfferQuoteForm from './OfferQuoteForm';
import { SPECS, SPEC_ORDER } from '../data/specializations';
import { OFFER_FILTERS, OFFER_SORTS, TAG_FILTERS, specMatches, tagMatches, type SpecFilter, offerCounts, offerMatches, offerMarginPct, offerSearch, sortOffers, type OfferFilter, type OfferSort } from '../engine/offerFilter';
import { FilterChips } from './Dynamics';
import { useT } from '../i18n';
import { Badge, Btn, Card, Empty, Field, PackageBadge, PageHeader, StatusBadge, Term, eur, eur2, pct, type Tone } from './ui';
import { quote as quoteOffer } from '../engine/angebot';

const SEG: Record<string, string> = { PRIVAT: 'Privat', KLEINGEWERBE: 'Kleingewerbe', HAUSVERWALTUNG: 'Hausverwaltung', MITTELSTAND: 'Mittelstand', GROSSKONZERN: 'Großkonzern' };
const COMPAT_TONE: Record<string, Tone> = { BEST: 'green', OK: 'slate', RISK: 'amber', DAMAGE: 'red' };
const COMPAT_LABEL: Record<string, string> = { BEST: 'ideal', OK: 'ok', RISK: 'riskant', DAMAGE: 'beschädigt!' };

function OfferRow({ offer }: { offer: JobOffer }) { return <OfferQuoteForm offer={offer} />; }

function CounterCard({ co, onResult }: { co: CounterOffer; onResult: (r: { ok: boolean; message: string }) => void }) {
  const s = useGameStore(useShallow((x) => ({ day: x.day, resolveCounter: x.resolveCounter })));
  const full = useGameStore();
  // v1.63: Marge je Antwort (Endpreis = Gegenpreis × zugesagte Stunden)
  const qIn = { brandId: co.assignment.brandId, ph: co.assignment.phGroup, rate: co.market, pkg: co.assignment.pricingPackage, options: [] as never[], plan: co.assignment.plan, partnerId: co.assignment.partnerId, machineId: co.assignment.machineId, empId: co.assignment.employeeId || undefined };
  const hrs = co.kind === 'PRICE' ? quoteOffer(full as never, co.offer, qIn).hours : 0;
  const marginAt = (rate: number): number | null => co.kind === 'PRICE' && hrs > 0 ? quoteOffer(full as never, co.offer, { ...qIn, endNet: rate * hrs }).margin : null;
  const left = Math.max(0, co.expiresDay - s.day);
  const tone: Tone = left <= 1 ? 'red' : 'amber';
  return (
    <div className="subcard p-3 text-sm">
      <div className="flex flex-wrap items-center gap-1.5"><b>{co.clientName}</b><Badge tone="violet">{tr(co.nego ? '🤝 Nachverhandlung' : KIND_LABEL[co.kind])}</Badge><Badge tone={tone}>⏳ noch {left} T</Badge><Badge title={tr('Verhandlungsbereitschaft des Kunden (Ruf, Stammkunde, Vertrieb)')}>{tr('Flexibilität {n} %', { n: Math.round(co.flex * 100) })}</Badge></div>
      <div className="mt-0.5 text-xs text-slate-400">{co.offer.title}</div>
      <p className="mt-2 text-slate-200">{tr(co.text)}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {counterOptions(co).map((o) => (
          <div key={o.choice} className="rounded-lg bg-slate-900 p-2">
            <div className="text-xs font-semibold">{tr(o.label)}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge tone={o.successPct >= 90 ? 'green' : o.successPct >= 60 ? 'amber' : 'red'} title="Chance, dass der Kunde unterschreibt">🎯 {o.successPct} %</Badge>
              <Badge tone={o.marginDeltaPct < 0 || o.terms.cost > 0 ? 'amber' : 'green'}>💶 {tr(o.terms.label)}</Badge>
              <Badge>{nf(o.terms.rate, 2)} €/h</Badge>
              {marginAt(o.terms.rate) !== null && <span data-testid={`co-margin-${o.choice}`}><Badge tone={(marginAt(o.terms.rate) ?? 0) >= 0 ? 'green' : 'red'} title="Prognostizierte Marge pro Einsatz bei diesem Preis">📈 {(marginAt(o.terms.rate) ?? 0) >= 0 ? '+' : ''}{eur2(marginAt(o.terms.rate) ?? 0)}</Badge></span>}
            </div>
            <div className="mt-1 text-[0.6875rem] text-slate-500">{tr(o.hint)}</div>
            <Btn size="sm" tone={o.choice === 'REJECT' ? 'ghost' : 'primary'} className="mt-2 w-full" onClick={() => onResult(s.resolveCounter(co.id, o.choice))}>{tr(o.label)}</Btn>
          </div>
        ))}
      </div>
    </div>
  );
}

function TenderPanel() {
  const s = useGameStore(useShallow((x) => ({ abortTender: x.abortTender, advanceTender: x.advanceTender, answerTenderCounter: x.answerTenderCounter, tender: x.tender })));
  const t = s.tender;
  const [rate, setRate] = useState<number | null>(null);
  if (!t) return null;
  const me = t.bids.find((b) => b.competitorId === 'PLAYER');
  const cur = rate ?? t.playerHourlyRateNet;
  const sorted = [...t.bids].sort((a, b) => b.totalScore - a.totalScore);
  return (
    <Card tone="sky" title={`🏛 Ausschreibung: ${t.offer.title}`} subtitle={`Runde ${t.round} von 3 · der schwächste Bieter scheidet nach Runde 1 und 2 aus`} right={<Badge tone="sky">Preis {Math.round(t.weighting.priceWeight * 100)}% · Qualität {Math.round(t.weighting.qualityWeight * 100)}% · Eco {Math.round(t.weighting.ecoWeight * 100)}%</Badge>}>
      <ol className="space-y-1.5">
        {sorted.map((b, i) => (
          <li key={b.competitorId} className={`subcard flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-sm ${b.competitorId === 'PLAYER' ? 'ring-1 ring-emerald-600' : ''} ${b.disqualifiedDumping ? 'opacity-50' : ''}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800'}`}>{i + 1}</span>
            <span className={`min-w-[8rem] flex-1 font-medium ${b.disqualifiedDumping ? 'line-through' : ''}`}>{b.firmName}</span>
            <span className="text-xs text-slate-400">{nf(b.hourlyRateNet, 2)} €/h · {eur(b.visitTotalNet)} · Q {b.qualityScore} · Eco {b.ecoScore}</span>
            <b className="w-14 text-right text-base">{b.totalScore}</b>
            {b.note && <span className="w-full text-xs text-amber-400">{b.note}</span>}
          </li>
        ))}
      </ol>
      {t.counter && (
        <div className="mt-3 rounded-lg border border-violet-700 bg-violet-950/40 p-3 text-sm">
          <b>🤝 Gegenangebot:</b> Du liegst nur {t.counter.gap} Punkte hinter {t.counter.winnerName}. {t.counter.note}
          <div className="mt-2 grid gap-2 sm:grid-cols-4">
            {(['PRICE', 'SERVICE', 'BOTH', 'DECLINE'] as const).map((c) => { const e = counterEffect(t.counter!, c); return <Btn key={c} size="sm" tone={c === 'DECLINE' ? 'ghost' : 'primary'} onClick={() => { const r = s.answerTenderCounter(c); notify(r.message, r.ok); }}>{c === 'PRICE' ? `Preis −${e.price} %` : c === 'SERVICE' ? `Service +${e.quality} Q` : c === 'BOTH' ? `Beides (−${e.price} %, +${e.quality} Q)` : 'Ablehnen'}</Btn>; })}
          </div>
        </div>
      )}
      {me && !t.counter && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Neuer Stundensatz"><NumInput value={cur} onChange={(n) => setRate(n)} className="field w-28" /></Field>
          <Btn onClick={() => { const r = s.advanceTender({ hourlyRateNet: cur }); setRate(null); notify(r.message, r.ok); }}>{t.round === 2 ? 'Finale Runde 3 → Entscheidung' : `Weiter zu Runde ${t.round + 1}`}</Btn>
          <Btn tone="ghost" onClick={s.abortTender}>Zurückziehen</Btn>
        </div>
      )}
    </Card>
  );
}

export default function AuftraegeView({ part }: { part: 'contracts' | 'offers' }) {
  const s = useGameStore();
  const [counterRes, setCounterRes] = useState<{ ok: boolean; message: string } | null>(null);
  const [cq, setCq] = useState(''); const [cf, setCf] = useState<'ALL' | 'RISK' | 'OPEN' | 'VIP'>('ALL');
  const needle = cq.trim().toLowerCase(); const tt = useT(); const [of, setOf] = useState<OfferFilter>('ALL'); const [sf, setSf] = useState<SpecFilter>('ALL'); const [tg, setTg] = useState('ALL'); const [oq, setOq] = useState(''); const [os, setOs] = useState<OfferSort>('EXPIRY');
  const margins = useMemo(() => Object.fromEntries(s.offers.map((o) => [o.id, offerMarginPct(s, o)])) as Record<string, number>, [s.offers, s.day, s.employees, s.chemicals, s.machines]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownOffers = useMemo(() => sortOffers(s.offers.filter((o) => offerMatches(of, o) && specMatches(sf, o) && tagMatches(tg, o) && offerSearch(s, o, oq)), os, margins), [s.offers, of, sf, tg, oq, os, margins]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownContracts = s.contracts.filter((c) => (!needle || `${c.offer.title} ${c.offer.clientName} ${tr(SERVICES[c.offer.serviceType].label)}`.toLowerCase().includes(needle))
    && (cf === 'ALL' || (cf === 'RISK' && (c.satisfaction < 60 || c.clientLoyalty < 40)) || (cf === 'OPEN' && !c.subcontractedToPartner && !s.employees.some((e) => e.id === c.assignedEmployeeId)) || (cf === 'VIP' && c.customerStatus !== 'NEUKUNDE')));
  return (
    <div className="space-y-4">
      <PageHeader title={part === 'offers' ? '📣 Angebote & Ausschreibungen' : '📋 Verträge & Tagesablauf'} hint={part === 'offers' ? 'Hier nimmst du Kundenanfragen an. Wähle eine Anfrage, weise jemanden zu und gib ein Angebot ab.' : 'Laufende Verträge, Schicht-Steuerung, Raum-Reihenfolge und Live-Umplanung.'}>So gehst du vor: 1) Anfrage wählen, 2) Mitarbeiter, Mittel und Preis festlegen – die Kacheln zeigen Marge, Zeit, Chemie und Chancen, 3) abgeben.</PageHeader>
      {part === 'contracts' && !s.gameOver && <ShiftLiveCard />}
      {part === 'offers' && <TenderPanel />}
      {part === 'offers' && counterRes && (
        <div role="status" className={`flex items-start justify-between gap-2 rounded-lg border p-2.5 text-sm ${counterRes.ok ? 'border-emerald-800 bg-emerald-950/40 text-emerald-200' : 'border-rose-800 bg-rose-950/40 text-rose-200'}`}>
          <span>{counterRes.ok ? '✅' : '❌'} {counterRes.message}</span><button className="text-xs text-slate-400 underline" onClick={() => setCounterRes(null)}>schließen</button>
        </div>
      )}
      {part === 'offers' && s.lastReject && s.lastReject.day >= s.day - 3 && (
        <div role="status" className="space-y-1 rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-100" data-testid="reject-card">
          <div className="flex items-start justify-between gap-2"><b className="break-words">❌ {tt('Absage')}: {s.lastReject.clientName} <span className="text-xs font-normal text-rose-300">({s.lastReject.winPct} % {tt('Chance')})</span></b></div>
          {(() => { const ro = s.retryOffer; if (!ro || ro.offer.clientName !== s.lastReject.clientName) return null; const left = ro.offer.expiresInDays - (s.day - ro.day); if (left < 1) return null; return <div className="flex flex-wrap items-center gap-2 pt-1"><Btn size="sm" tone="warn" data-testid="reoffer-btn" onClick={() => { const r = s.reOffer(); notify(r.message, r.ok); }}>🔁 {tt('Erneut anbieten')}</Btn><span className="text-xs text-rose-200">{tt('Einmalig möglich, Frist noch')} {left} {tt('Tage')} · {tt('Der Kunde ist skeptisch: komm ihm preislich entgegen (≥ 3 % unter')} {nf(ro.prevRate, 2)} €/h).</span></div>; })()}
          <ul className="list-disc space-y-0.5 pl-5 text-xs">{s.lastReject.reasons.map((r, i) => <li key={i} className="break-words">{r}</li>)}</ul>
          <p className="text-xs text-rose-200">💡 {tt('Empfohlener Bereich')}: <b>{nf(s.lastReject.rangeMin, 2)}–{nf(s.lastReject.rangeMax, 2)} €/h</b> ({tt('Markt')} {nf(s.lastReject.market, 2)} €/h)</p>
        </div>
      )}
      {part === 'offers' && (s.offerGone ?? []).length > 0 && (
        <details className="card p-3 text-xs" data-testid="offer-gone"><summary className="cursor-pointer text-slate-300">📭 {tt('Zuletzt entfernte Anfragen')} ({(s.offerGone ?? []).length})</summary>
          <ul className="mt-2 space-y-1">{(s.offerGone ?? []).map((g) => <li key={g.id} className="break-words"><b>{g.clientName}</b> · {tt('Tag')} {g.day + 1}: {g.reason === 'EXPIRED' ? tt('Frist abgelaufen') : g.reason === 'LOST' ? tt('Absage') : g.reason === 'WON' ? tt('Zuschlag') : g.reason === 'DECLINED' ? tt('Abgelehnt') : tt('Ausschreibung')} – <span className="text-slate-400">{tt(g.note)}</span>{g.reason === 'DECLINED' && g.offer && g.day === s.day && <button className="ml-2 text-sky-400 underline" data-testid={`restore-${g.id}`} onClick={() => { const r = useGameStore.getState().restoreOffer(g.id); notify(r.message, r.ok); }}>↩ {tt('Rückgängig')}</button>}</li>)}</ul>
        </details>
      )}
      {part === 'offers' && (s.counters ?? []).length > 0 && (
        <Card tone="violet" title={`🤝 ${tt('Gegenangebote ({n})', { n: s.counters.length })}`} subtitle={tt('Der Kunde verhandelt nach. Ohne Antwort springt er nach 3 Tagen ab.')}>
          <div className="space-y-2.5">{s.counters.map((co) => <CounterCard key={co.id} co={co} onResult={setCounterRes} />)}</div>
        </Card>
      )}
      {part === 'offers' && s.poaching.length > 0 && (
        <Card tone="red" title="🎯 Abwerbeversuche" subtitle="Reagiere schnell – sonst wechselt der Kunde und dein Ruf sinkt.">
          {s.poaching.map((p) => (
            <div key={p.id} className="subcard mb-2 flex flex-col gap-2 p-2.5 text-sm last:mb-0 sm:flex-row sm:items-center sm:justify-between">
              <span><b>{p.competitorName}</b> bietet <b>{p.clientName}</b> −{p.discountOfferedPercent}% an · noch {trN(Math.max(0, 4 - (s.day - p.createdDay)), 'Tage')}</span>
              <span className="flex gap-2"><Btn size="sm" onClick={() => s.respondPoaching(p.id, true)}>Preis anpassen (−{p.discountOfferedPercent}%)</Btn><Btn size="sm" tone="danger" onClick={() => s.respondPoaching(p.id, false)}>Gehen lassen</Btn></span>
            </div>
          ))}
        </Card>
      )}
      {part === 'offers' && s.zusatz.length > 0 && (
        <Card tone="green" title="💡 Zusatzaufträge von Stammkunden" subtitle="Zusatzgeschäft ohne Konkurrenz – nimmt aber Mitarbeiterzeit.">
          {s.zusatz.map((z) => (
            <div key={z.id} className="subcard mb-2 flex flex-col gap-2 p-2.5 text-sm last:mb-0 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex flex-wrap items-center gap-1.5"><b>{z.clientName}</b><StatusBadge status={z.customerStatus} />{z.title} · {z.areaM2} m² · ~{z.hoursNeeded} h → <b className="text-emerald-400">{eur(z.payoutNet)}</b></span>
              <Btn size="sm" onClick={() => { const r = s.acceptZusatz(z.id); if (!r.ok) notify(r.message, r.ok); }}>Annehmen</Btn>
            </div>
          ))}
        </Card>
      )}
      {part === 'contracts' && <Card title={`Laufende Verträge (${s.contracts.length})`}>
        {s.contracts.length === 0 && <Empty icon="📋">Noch keine Verträge – nimm im Büro unter „Angebote“ deine erste Anfrage an.</Empty>}
        {s.contracts.length > 3 && <div className="mb-2 space-y-1.5"><SearchBar value={cq} onChange={setCq} placeholder="Objekte suchen (Kunde, Leistung)" testid="contract-search" count={shownContracts.length} total={s.contracts.length} /><div className="flex flex-wrap gap-1.5" role="group" aria-label="Objektfilter">{([['ALL', 'Alle'], ['RISK', 'Risiko'], ['OPEN', 'Unbesetzt'], ['VIP', 'VIP/Stamm']] as const).map(([id, l]) => <button key={id} type="button" aria-pressed={cf === id} data-testid={`contract-filter-${id}`} onClick={() => setCf(id)} className={`rounded-full px-3 py-1 text-xs ring-1 ${cf === id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{l}</button>)}</div></div>}
        <div className="grid gap-2 lg:grid-cols-2">
          {shownContracts.map((c) => {
            const e = s.employees.find((x) => x.id === c.assignedEmployeeId);
            const who = c.subcontractedToPartner ? `Partner ${liveCompetitors(s).find((f) => f.id === c.partnerId)?.name ?? ''}` : e?.name;
            return (
              <div key={c.id} className="subcard p-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-1"><span className="font-medium">{c.offer.title}</span><span className="text-slate-300">{nf(c.agreedHourlyRateNet, 2)} €/h</span></div>
                <div className="mt-0.5 text-xs text-slate-400">{tr(SERVICES[c.offer.serviceType].label)} · {c.scheduledDays.length ? c.scheduledDays.map((d) => WEEKDAY_NAMES[d]).join(' ') : 'einmalig'} · {who ?? <span className="text-rose-400">kein Mitarbeiter!</span>}</div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone={pct(c.satisfaction, 70, 50)} title="Zufriedenheit des Kunden">😊 {c.satisfaction}%</Badge><StatusBadge status={c.customerStatus} /><PackageBadge id={c.pricingPackage} /><SiteChips offer={c.offer} />
                  {!who && <Badge tone="red">⚠ besetzen</Badge>}
                  {stageOf(s.day, s.guidance) >= 2 && s.employees.length > 1 && <Btn size="sm" tone="ghost" className="ml-auto" data-testid={`who-fits-${c.id}`} onClick={() => goStaff(`c:${c.id}`)}>👥 Wer passt?</Btn>}
                  <Btn size="sm" tone="ghost" className={stageOf(s.day, s.guidance) >= 2 && s.employees.length > 1 ? '' : 'ml-auto'} onClick={() => confirmThen({ title: `Vertrag „${c.offer.title}“ kündigen?`, cost: 'Entgangener Umsatz: ca. ' + eur(c.agreedHourlyRateNet * c.estimatedHoursPerVisit * Math.max(1, c.offer.frequencyPerWeek) * 4.3) + ' pro Monat', effects: ['Ruf −0,5', 'Kunde und Objekt gehen verloren', 'Zugewiesener Mitarbeiter wird frei'], danger: true, okLabel: 'Vertrag kündigen' }, () => s.cancelContract(c.id))}>Kündigen</Btn>
                </div>
              </div>
            );
          })}
        </div>
      </Card>}
      {part === 'offers' && <Card title={`Offene Anfragen (${s.offers.length})`} right={<span className="text-xs text-slate-400"><Term k="Notdienst" /> = Express-Tarif nötig</span>}>
        <div className="mb-2"><FilterChips testid="offer-filter" value={of} onChange={setOf} options={OFFER_FILTERS.map(([k, l]) => [k, `${tt(l)} (${offerCounts(s.offers)[k]})`] as const)} /></div>
        {s.offers.some((o) => o.tpl) && <div className="mb-2 space-y-1.5" data-testid="offer-spec-tools"><FilterChips testid="offer-spec-filter" value={sf} onChange={setSf} options={[['ALL' as SpecFilter, tt('Alle Profile')] as const, ...SPEC_ORDER.filter((id) => s.offers.some((o) => o.tpl && specMatches(id, o))).map((id) => [id as SpecFilter, `${SPECS[id].icon} ${tt(SPECS[id].label).split(/[ ,]/)[0]}`] as const), ...(s.offers.some((o) => o.upsell) ? [['UPSELL' as SpecFilter, `🤝 ${tt('Zusatz')}`] as const] : [])]} /><FilterChips testid="offer-tag-filter" value={tg} onChange={setTg} options={[['ALL', tt('Alle Anforderungen')] as const, ...TAG_FILTERS.filter((x) => s.offers.some((o) => tagMatches(x, o))).map((x) => [x, x] as const)]} /></div>}
        {s.offers.length > 1 && <div className="mb-2 space-y-1.5" data-testid="offer-tools"><SearchBar value={oq} onChange={setOq} placeholder={tt('Anfragen suchen (Kunde, Stadtteil, Art)')} testid="offer-search" count={shownOffers.length} total={s.offers.length} /><div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"><span>{tt('Sortieren')}:</span><FilterChips testid="offer-sort" value={os} onChange={setOs} options={OFFER_SORTS.map(([k, l]) => [k, tt(l)] as const)} /></div></div>}
        <div data-tour="offers" className="space-y-2.5">{shownOffers.map((o) => <OfferRow key={o.id} offer={o} />)}{s.offers.length > 0 && shownOffers.length === 0 && <Empty icon="🔎">{tt('Keine Anfragen in dieser Gruppe.')}</Empty>}{s.offers.length === 0 && <Empty icon="📣">Keine Anfragen – schalte Werbung im Büro-PC (Büro → Verwaltung).</Empty>}</div>
      </Card>}
    </div>
  );
}
