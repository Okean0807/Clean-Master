import { tr } from '../i18n';
import { confirmThen } from './ConfirmModal';
import { useShallow } from 'zustand/react/shallow';
import { notify } from '../store/notify';
import { useEffect, useRef, useState } from 'react';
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
import ReqList from './ReqList';
import { OFFER_FILTERS, offerCounts, offerMatches, type OfferFilter } from '../engine/offerFilter';
import { FilterChips } from './Dynamics';
import { useT } from '../i18n';
import { Badge, Btn, Card, Empty, Field, PackageBadge, PageHeader, StatusBadge, Term, eur, pct, type Tone } from './ui';

const SEG: Record<string, string> = { PRIVAT: 'Privat', KLEINGEWERBE: 'Kleingewerbe', HAUSVERWALTUNG: 'Hausverwaltung', MITTELSTAND: 'Mittelstand', GROSSKONZERN: 'Großkonzern' };
const COMPAT_TONE: Record<string, Tone> = { BEST: 'green', OK: 'slate', RISK: 'amber', DAMAGE: 'red' };
const COMPAT_LABEL: Record<string, string> = { BEST: 'ideal', OK: 'ok', RISK: 'riskant', DAMAGE: 'beschädigt!' };

function OfferRow({ offer }: { offer: JobOffer }) {
  const s = useGameStore();
  const district = s.setup!.districts.find((d) => d.id === offer.districtId)!;
  const market = marketRate(offer, district);
  const focus = useUiStore((u) => u.focusOffer); const setFocus = useUiStore((u) => u.setFocusOffer); const rowRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [empId, setEmp] = useState('');
  const [pkg, setPkg] = useState<PricingPackageId>(offer.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' : 'BASIS');
  const [rate, setRate] = useState(market);
  const [brand, setBrand] = useState<ChemicalBrandId>(offer.requiresRki ? 'ECOLAB_MED' : offer.requiresEco ? 'OEKOFROSCH' : 'KIEFER');
  const [ph, setPh] = useState<PhGroup>(recommendedPh(offer.surface));
  const [machineId, setMachine] = useState('');
  const [partnerId, setPartner] = useState('');
  const [qBonus, setQB] = useState(false);
  const [deep, setDeep] = useState(false);
  const [opts, setOpts] = useState<ServiceOptionId[]>([]);
  const [msg, setMsg] = useState('');
  const emp = s.employees.find((e) => e.id === empId);
  const machine = s.machines.find((m) => m.id === machineId);
  const hours = estimateHours(offer, partnerId ? undefined : emp, partnerId ? undefined : machine);
  const pub = isPublicTender(offer);
  const sub = !!offer.isSubcontractFromCorp;
  const stock = s.chemicals.find((c) => c.brandId === brand && c.phGroup === ph)?.litersRemaining ?? 0;
  const need = chemLitersNeeded(s, offer, brand);
  const compat = PH_COMPAT[offer.surface][ph];
  const input = { offerId: offer.id, employeeId: partnerId ? '' : empId, pricingPackage: pkg, hourlyRateNet: rate, brandId: brand, phGroup: ph, machineId: partnerId ? null : machineId || null, partnerId: partnerId || undefined, qualityBonus: qBonus, freeDeepClean: deep, options: opts };
  const complex = stageOf(s.day, s.guidance) >= 3 && !offer.isUrgentNotdienst && !sub;
  const q = complex && (empId || partnerId) ? quote(s as never, offer, { empId, partnerId: partnerId || undefined, machineId: machineId || null, brandId: brand, ph, rate, pkg, options: opts }) : null;
  const pk = PRICING_PACKAGES[pkg];
  const eff = sub ? rate : rate * pk.rateMult;
  const partner = partnerId ? liveCompetitors(s).find((f) => f.id === partnerId) : undefined;
  const travel = travelMinutes(s, offer.districtId);
  const revenue = (pk.fixedPrice ? estimateHours(offer, undefined) : hours) * eff * (partner ? 1 - firmSubCut(s, partner.id) / 100 : 1);
  const wage = !partner && emp && emp.employmentType !== 'INHABER' ? (hours + travel / 60 + ECON.setupHoursPerVisit) * emp.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate) : 0;
  const margin = revenue - wage;
  const winP = !pub && !sub ? quickBidWinProbability(s, offer, eff, partner) : null;
  const ready = !!empId || !!partnerId;
  const chemShort = !partnerId && stock < need;
  const priceDelta = Math.round((rate / market - 1) * 100);
  const realHours = !partnerId && emp ? visitHours(s, offer, emp, machine, CHEMICAL_BY_ID[brand]) * (!chemShort || need <= 0 ? 1 : 1 + 0.3 * (1 - stock / need)) : null;
  const normalH = !partnerId && emp ? visitHours(s, offer, { ...emp, exhaustion: TIME.baselineExhaustion }, machine, CHEMICAL_BY_ID[brand]) : hours;
  const budgetH = timeBudgetHours(normalH);
  const timeTight = realHours !== null && realHours > budgetH + 1e-9;
  const wd = [0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((d) => WEEKDAY_NAMES[d]).join(' ');

  useEffect(() => { if (focus === offer.id) { setOpen(true); rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); const id = window.setTimeout(() => setFocus(null), 4000); return () => window.clearTimeout(id); } }, [focus, offer.id, setFocus]);
  return (
    <div ref={rowRef} id={`offer-${offer.id}`} data-testid={`offer-row-${offer.id}`} className={`subcard p-3 text-sm ${focus === offer.id ? 'ring-2 ring-sky-400' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <RoomScene type={offer.serviceType} size={64} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{offer.title}<Hint title="Anfrage" text="Der Betrag ist der Umsatz pro Einsatz bei deinem Stundensatz. Davon gehen Lohn, Chemie und Fahrzeit ab." /></div>
          <div className="text-xs text-slate-400">{SEG[offer.segment] ?? offer.segment} · {tr(SERVICES[offer.serviceType].label)} · {district.name} ({DISTRICT_LABEL[district.incomeClass]})</div>
        </div>
        <div className="text-right"><div className="text-base font-bold text-emerald-400">≈ {eur(hours * eff)}</div><div className="text-[0.6875rem] text-slate-400">pro Einsatz · {eff.toFixed(2)} €/h</div></div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <ReqIcons offer={offer} ph={ph} />
        {pub && <Badge tone="sky" title="Öffentliche Ausschreibung: 3 Bieterrunden gegen Konkurrenten. Bewertet werden Preis, Qualität und Umwelt; Dumpingpreise unter 78 % Marktpreis scheiden aus.">🏛 Ausschreibung · 3 Runden</Badge>}
        {offer.hotFrom && <Badge tone="amber" title={`Frei geworden bei ${offer.hotFrom} – weniger Konkurrenz (Zuschlag-Chance +12 %)`}>🔥 heiß · frei von {offer.hotFrom}</Badge>}
        {relevantCerts(offer).map((c) => <Badge key={c} tone={hasCert(emp, c) ? 'green' : 'slate'} title={hasCert(emp, c) ? 'Zugewiesene Person hat das Zertifikat' : 'Hilft bei diesem Auftrag – Kurs im Tab Weiterbildung'}>{CERT_LABEL[c].icon} {CERT_LABEL[c].label}{hasCert(emp, c) ? ' ✓' : ''}</Badge>)}
        {sub && <Badge tone="violet" title="Ein größerer Betrieb gibt dir einen Teil seines Auftrags zum festen Stundensatz weiter – kein Verhandeln, dafür sichere Auslastung.">Konzern-Subauftrag · Festpreis</Badge>}
        <Badge title="Zu reinigende Fläche. Mehr Fläche = mehr Stunden, mehr Chemie und mehr Umsatz pro Einsatz.">{offer.areaM2} m²</Badge>
        <Badge title="Vertragsrhythmus: wie oft pro Woche (und an welchen Tagen) gereinigt wird. „einmalig“ = ein einziger Einsatz.">{offer.frequencyPerWeek === 0 ? 'einmalig' : `${offer.frequencyPerWeek}×/Woche (${wd})`}</Badge>
        <Badge title="Anfahrtszeit mit dem Auto vom Firmensitz. Sie wird als Fahrtlohn bezahlt und kostet Kraftstoff – weite Wege schmälern den Gewinn.">🚗 {travel} min</Badge><Badge title="Zahlungsziel: So viele Tage nach der Rechnung zahlt der Kunde. Lange Ziele binden Liquidität.">💳 {offer.paymentTermDays} T</Badge>
        <Badge tone={offer.expiresInDays <= 2 ? 'amber' : 'slate'} title="Angebotsfrist: So lange wartet der Kunde auf deine Antwort. Danach geht der Auftrag an die Konkurrenz.">⏳ noch {offer.expiresInDays} T</Badge>
      </div>

      <ReqList serviceType={offer.serviceType} />
      {stageOf(s.day, s.guidance) >= 2 && s.employees.length > 1 && <button className="mt-2 mr-3 text-xs text-sky-400 underline-offset-2 hover:underline" data-testid={`offer-who-${offer.id}`} onClick={() => goStaff(`o:${offer.id}`)}>👥 Wer passt dafür?</button>}
      {stageOf(s.day, s.guidance) >= 2 && s.employees.length > 1 && <span className="mt-1 block text-[0.6875rem] text-slate-500">Nur eine Vorschau der passenden Kandidaten – zugewiesen wird erst nach der Vertragsunterschrift (Kunden → Mitarbeiter zuweisen).</span>}
      <button className="mt-2 text-xs text-sky-400 underline-offset-2 hover:underline sm:hidden" onClick={() => setOpen((o) => !o)}>{open ? 'Angebot einklappen ▲' : 'Angebot konfigurieren ▼'}</button>
      <div className={`${open ? 'block' : 'hidden'} sm:block`}>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Wer führt aus?"><select className="field" value={partnerId} onChange={(e) => setPartner(e.target.value)}>
            <option value="">Eigener Mitarbeiter</option>
            {liveCompetitors(s).filter((f) => f.canActAsSubcontractor && !f.acquiredBy).map((f) => <option key={f.id} value={f.id}>Partner: {f.name} (−{firmSubCut(s, f.id)}%)</option>)}
          </select></Field>
          <Field label="Mitarbeiter"><select disabled={!!partnerId} className="field" value={empId} onChange={(e) => setEmp(e.target.value)}>
            <option value="">Bitte wählen…</option>
            {s.employees.map((e) => <option key={e.id} value={e.id}>{e.name} · erschöpft {Math.round(e.exhaustion)}%</option>)}
          </select></Field>
          <Field label="Gerät"><select disabled={!!partnerId} className="field" value={machineId} onChange={(e) => setMachine(e.target.value)}>
            <option value="">Von Hand</option>
            {s.machines.map((m) => <option key={m.id} value={m.id}>{m.name} {m.suitableServices.includes(offer.serviceType) ? '✓' : '✗'} {m.brokenDown ? '(defekt)' : `${m.condition}%`}</option>)}
          </select></Field>
          <Field label="Preis-Paket"><select className="field" value={pkg} onChange={(e) => setPkg(e.target.value as PricingPackageId)}>
            {Object.entries(PRICING_PACKAGES).map(([k, v]) => <option key={k} value={k} disabled={!!v.urgentOnly !== offer.isUrgentNotdienst}>{v.label}</option>)}
          </select></Field>
          <Field label="Reinigungsmittel"><select disabled={!!partnerId} className="field" value={brand} onChange={(e) => setBrand(e.target.value as ChemicalBrandId)}>
            {CHEMICAL_CATALOG.map((c) => <option key={c.id} value={c.id}>{c.name}{c.ecoCertified ? ' 🌿' : ''}{c.disinfectionRki ? ' ✚' : ''}</option>)}
          </select></Field>
          <Field label="pH-Wert (Oberfläche)"><select disabled={!!partnerId} className="field" value={ph} onChange={(e) => setPh(e.target.value as PhGroup)}>
            {(['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((p) => <option key={p} value={p}>pH {p} – {COMPAT_LABEL[PH_COMPAT[offer.surface][p]]}</option>)}
          </select></Field>
          <Field label={`Stundensatz netto (Markt ${market.toFixed(2)} €)`}><div className="flex items-center gap-2"><input disabled={sub} type="number" step="0.5" value={rate} onChange={(e) => setRate(+e.target.value)} className="field" /><Badge tone={priceDelta < -8 ? 'amber' : priceDelta > 8 ? 'sky' : 'slate'}>{priceDelta > 0 ? '+' : ''}{priceDelta} %</Badge></div></Field>
          <div className="flex items-end">
            {pub ? <Btn className="w-full" disabled={!ready || !!s.tender} onClick={() => { const r = s.startTender(input); if (!r.ok) setMsg(r.message); }}>🏛 Ausschreibung starten</Btn>
              : <Btn className="w-full" disabled={!ready} onClick={() => { const r = s.submitBid(input); if (!r.ok) setMsg(r.message); else if (r.message.includes('nachverhandeln')) window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{sub ? 'Sub-Auftrag annehmen' : 'Angebot abgeben'}</Btn>}
          </div>
        </div>
        {pub && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={qBonus} onChange={(e) => setQB(e.target.checked)} /> Qualitätsgarantie (+7 Qualität, −3 % Preis)</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Gratis-Grundreinigung (+6 Qualität, kostet Geld)</label>
            <span className="text-slate-500">Gewichtung Preis/Qualität/Eco {Object.values(tenderWeights(offer)).map((w) => Math.round(w * 100)).join('/')} · unter {Math.round(DUMPING_FLOOR * 100)} % Marktpreis = Ausschluss</span>
          </div>
        )}

        {complex && (
          <div className="mt-3 rounded-lg bg-slate-900/70 p-2.5">
            <div className="mb-1 text-xs font-semibold text-slate-300">🧾 Leistungsumfang <span className="font-normal text-slate-500">– mehr Leistung = höherer Preis, mehr Zeit & Chemie, bessere Kundenbindung</span></div>
            <div className="grid gap-1 sm:grid-cols-2">
              {OPTION_IDS.map((id) => { const d = SERVICE_OPTIONS[id]; return (
                <label key={id} className="flex items-start gap-1.5 text-xs text-slate-300" title={d.desc}><input type="checkbox" className="mt-0.5" checked={opts.includes(id)} onChange={(e) => setOpts(e.target.checked ? [...opts, id] : opts.filter((x) => x !== id))} /><span>{d.icon} {d.label} <span className="text-slate-500">{d.pricePct ? `+${Math.round(d.pricePct * 100)} % Preis` : ''}</span></span></label>); })}
            </div>
          </div>
        )}
        {q && (
          <div className="mt-2 rounded-lg bg-slate-900/70 p-2.5 text-xs" aria-label="Angebotsrechnung">
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-4">
              <div><span className="text-slate-400">Netto</span> <b>{eur(q.revenueNet)}</b></div><div><span className="text-slate-400">USt</span> {eur(q.vat)}</div><div><span className="text-slate-400">Brutto</span> <b>{eur(q.gross)}</b></div>
              <div><span className="text-slate-400">Prognose-Marge</span> <b className={q.margin < 0 ? 'text-rose-400' : 'text-emerald-400'}>{eur(q.margin)} ({q.marginPct} %)</b></div>
              <div className="col-span-2 text-xs text-slate-300" data-testid="margin-plain">{marginPlain(q.marginPct).text}</div>
            </div>
            <ul className="mt-1.5 space-y-0.5">{q.lines.map((l, i) => <li key={i} className={`flex justify-between gap-2 ${l.kind === 'TOTAL' ? 'border-t border-slate-700 pt-0.5 font-semibold' : l.kind === 'COST' ? 'text-slate-400' : ''}`}><span>{l.label}</span><span>{eur(l.value)}</span></li>)}</ul>
            {q.winProb !== null && <div className="mt-1.5">🎯 Zuschlag-Chance <b>{Math.round(q.winProb * 100)} %</b>{q.winParts.length > 0 && <span className="text-slate-500"> ({q.winParts.map((w) => `${w.label} ${w.value > 0 ? '+' : ''}${w.value}`).join(' · ')})</span>}</div>}
            {q.rivals.length > 0 && <div className="mt-1 text-slate-400">Konkurrenz (€/h): {q.rivals.map((r) => `${r.name} ${r.rate.toFixed(2)}`).join(' · ')}</div>}
            {q.warnings.map((w, i) => <div key={i} className="mt-0.5 text-amber-400">⚠ {w}</div>)}
          </div>
        )}

        {/* Wirkung der Wahl */}
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">💶 Marge/Einsatz</div><div className={`text-base font-bold ${!ready ? 'text-slate-500' : margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{ready ? `${margin >= 0 ? '+' : ''}${eur(margin)}` : '–'}</div><div className="text-[0.6875rem] text-slate-500">Erlös {eur(revenue)} − Lohn {eur(wage)}</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">⏱ Zeit</div><div className={`text-base font-bold ${timeTight ? 'text-rose-400' : ''}`}>{hours} h</div><div className="text-[0.6875rem] text-slate-500">+ {travel} min Anfahrt · Budget {budgetH.toFixed(1)} h (+{Math.round(TIME.tolerance * 100)} %)</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">🧴 Chemie</div><div className={`text-base font-bold ${chemShort ? 'text-rose-400' : ''}`}>{partnerId ? '–' : `${need} L`}</div><div className="text-[0.6875rem] text-slate-500">{partnerId ? 'Partner liefert' : `Lager ${stock.toFixed(1)} L${chemShort ? ' – reicht nicht' : ''}`}</div></div>
          <div className="rounded-lg bg-slate-900 p-2"><div className="text-[0.625rem] uppercase text-slate-400">{winP !== null ? '🎯 Zuschlag-Chance' : '⭐ Qualität/pH'}</div>
            {winP !== null ? <div className={`text-base font-bold ${winP >= 0.6 ? 'text-emerald-400' : winP >= 0.35 ? 'text-amber-400' : 'text-rose-400'}`}>{Math.round(winP * 100)} %</div> : <div className="text-base font-bold"><Badge tone={COMPAT_TONE[compat]}>pH {COMPAT_LABEL[compat]}</Badge></div>}
            <div className="text-[0.6875rem] text-slate-500">{winP !== null ? 'abhängig von Preis, Ruf, Vertrieb' : pub ? 'Punkte aus Preis, Qualität, Eco' : 'Festpreis – keine Konkurrenz'}</div></div>
        </div>
        {timeTight && <div className="mt-2 text-xs text-rose-300">⏱ Mit {emp?.name} (Erschöpfung {Math.round(emp?.exhaustion ?? 0)} %{chemShort ? ', knappe Chemie' : ''}) braucht der Einsatz ca. {realHours?.toFixed(1)} h, das Budget beträgt aber nur {budgetH.toFixed(1)} h – Nebenräume würden übersprungen (Qualität ↓, Beschwerderisiko).</div>}
        {(compat === 'DAMAGE' || compat === 'RISK') && <div className="mt-2 text-xs text-amber-400">⚠ pH {ph} ist für {offer.surface} {compat === 'DAMAGE' ? 'schädlich – hohes Schadensrisiko!' : 'riskant – Qualität −8, Schadensrisiko steigt.'}</div>}
        {!partnerId && CHEMICAL_BY_ID[brand] && <ChemPassportView brand={CHEMICAL_BY_ID[brand]} focus={ph} />}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-slate-500"><PackageBadge id={pkg} /> {pk.description}</div>
        {msg && <div className="mt-2 rounded-lg border border-amber-800 bg-amber-950/40 p-2 text-xs text-amber-300">{msg}</div>}
      </div>
    </div>
  );
}

function CounterCard({ co, onResult }: { co: CounterOffer; onResult: (r: { ok: boolean; message: string }) => void }) {
  const s = useGameStore(useShallow((x) => ({ day: x.day, resolveCounter: x.resolveCounter })));
  const left = Math.max(0, co.expiresDay - s.day);
  const tone: Tone = left <= 1 ? 'red' : 'amber';
  return (
    <div className="subcard p-3 text-sm">
      <div className="flex flex-wrap items-center gap-1.5"><b>{co.clientName}</b><Badge tone="violet">{KIND_LABEL[co.kind]}</Badge><Badge tone={tone}>⏳ noch {left} T</Badge><Badge title="Verhandlungsbereitschaft des Kunden (Ruf, Stammkunde, Vertrieb)">Flexibilität {Math.round(co.flex * 100)} %</Badge></div>
      <div className="mt-0.5 text-xs text-slate-400">{co.offer.title}</div>
      <p className="mt-2 text-slate-200">{co.text}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {counterOptions(co).map((o) => (
          <div key={o.choice} className="rounded-lg bg-slate-900 p-2">
            <div className="text-xs font-semibold">{o.label}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge tone={o.successPct >= 90 ? 'green' : o.successPct >= 60 ? 'amber' : 'red'} title="Chance, dass der Kunde unterschreibt">🎯 {o.successPct} %</Badge>
              <Badge tone={o.marginDeltaPct < 0 || o.terms.cost > 0 ? 'amber' : 'green'}>💶 {o.terms.label}</Badge>
              <Badge>{o.terms.rate.toFixed(2)} €/h</Badge>
            </div>
            <div className="mt-1 text-[0.6875rem] text-slate-500">{o.hint}</div>
            <Btn size="sm" tone={o.choice === 'REJECT' ? 'ghost' : 'primary'} className="mt-2 w-full" onClick={() => onResult(s.resolveCounter(co.id, o.choice))}>{o.label}</Btn>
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
            <span className="text-xs text-slate-400">{b.hourlyRateNet.toFixed(2)} €/h · {eur(b.visitTotalNet)} · Q {b.qualityScore} · Eco {b.ecoScore}</span>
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
          <Field label="Neuer Stundensatz"><input type="number" step="0.5" value={cur} onChange={(e) => setRate(+e.target.value)} className="field w-28" /></Field>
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
  const needle = cq.trim().toLowerCase(); const tt = useT(); const [of, setOf] = useState<OfferFilter>('ALL');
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
      {part === 'offers' && (s.counters ?? []).length > 0 && (
        <Card tone="violet" title={`🤝 Gegenangebote (${s.counters.length})`} subtitle="Der Kunde verhandelt nach. Ohne Antwort springt er nach 3 Tagen ab.">
          <div className="space-y-2.5">{s.counters.map((co) => <CounterCard key={co.id} co={co} onResult={setCounterRes} />)}</div>
        </Card>
      )}
      {part === 'offers' && s.poaching.length > 0 && (
        <Card tone="red" title="🎯 Abwerbeversuche" subtitle="Reagiere schnell – sonst wechselt der Kunde und dein Ruf sinkt.">
          {s.poaching.map((p) => (
            <div key={p.id} className="subcard mb-2 flex flex-col gap-2 p-2.5 text-sm last:mb-0 sm:flex-row sm:items-center sm:justify-between">
              <span><b>{p.competitorName}</b> bietet <b>{p.clientName}</b> −{p.discountOfferedPercent}% an · noch {Math.max(0, 4 - (s.day - p.createdDay))} Tage</span>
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
                <div className="flex flex-wrap items-center justify-between gap-1"><span className="font-medium">{c.offer.title}</span><span className="text-slate-300">{c.agreedHourlyRateNet.toFixed(2)} €/h</span></div>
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
        <div data-tour="offers" className="space-y-2.5">{s.offers.filter((o) => offerMatches(of, o)).map((o) => <OfferRow key={o.id} offer={o} />)}{s.offers.length > 0 && !s.offers.some((o) => offerMatches(of, o)) && <Empty icon="🔎">{tt('Keine Anfragen in dieser Gruppe.')}</Empty>}{s.offers.length === 0 && <Empty icon="📣">Keine Anfragen – schalte Werbung im Büro-PC (Büro → Verwaltung).</Empty>}</div>
      </Card>}
    </div>
  );
}
