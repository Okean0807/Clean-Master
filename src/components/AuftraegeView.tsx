import { useState } from 'react';
import type { ChemicalBrandId, JobOffer, PhGroup, PricingPackageId } from '../types/game';
import { liveCompetitors } from '../engine/competitors';
import { CHEMICAL_CATALOG, PH_COMPAT, PRICING_PACKAGES, SERVICES, marketRate, recommendedPh } from '../data/catalog';
import { DUMPING_FLOOR, isPublicTender, tenderWeights } from '../engine/tenderEngine';
import { useGameStore } from '../store/useGameStore';
import { chemLitersNeeded, estimateHours, firmSubCut, SHIFT_LABEL, travelMinutes } from '../engine/simulation';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';
import { Badge, Btn, Card, Term, eur } from './ui';

function OfferRow({ offer }: { offer: JobOffer }) {
  const s = useGameStore();
  const district = s.setup!.districts.find((d) => d.id === offer.districtId)!;
  const market = marketRate(offer, district);
  const [empId, setEmp] = useState('');
  const [pkg, setPkg] = useState<PricingPackageId>(offer.isUrgentNotdienst ? 'NOTDIENST_EXPRESS' : 'BASIS');
  const [rate, setRate] = useState(market);
  const [brand, setBrand] = useState<ChemicalBrandId>(offer.requiresRki ? 'ECOLAB_MED' : offer.requiresEco ? 'OEKOFROSCH' : 'KIEFER');
  const [ph, setPh] = useState<PhGroup>(recommendedPh(offer.surface));
  const [machineId, setMachine] = useState('');
  const [partnerId, setPartner] = useState('');
  const [qBonus, setQB] = useState(false);
  const [deep, setDeep] = useState(false);
  const [msg, setMsg] = useState('');
  const emp = s.employees.find((e) => e.id === empId);
  const machine = s.machines.find((m) => m.id === machineId);
  const hours = estimateHours(offer, partnerId ? undefined : emp, partnerId ? undefined : machine);
  const pub = isPublicTender(offer);
  const sub = !!offer.isSubcontractFromCorp;
  const stock = s.chemicals.find((c) => c.brandId === brand && c.phGroup === ph)?.litersRemaining ?? 0;
  const need = chemLitersNeeded(s, offer, brand);
  const compat = PH_COMPAT[offer.surface][ph];
  const input = { offerId: offer.id, employeeId: partnerId ? '' : empId, pricingPackage: pkg, hourlyRateNet: rate, brandId: brand, phGroup: ph, machineId: partnerId ? null : machineId || null, partnerId: partnerId || undefined, qualityBonus: qBonus, freeDeepClean: deep };
  const pk = PRICING_PACKAGES[pkg];
  const eff = rate * pk.rateMult * (offer.isUrgentNotdienst ? 1 : 1);

  return (
    <div className="rounded border border-slate-800 bg-slate-950 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-medium">{offer.title}</div>
        <div className="flex gap-1">
          <Badge tone="sky">{district.name} ({DISTRICT_LABEL[district.incomeClass]})</Badge>
          {offer.isUrgentNotdienst && <Badge tone="red">Notdienst</Badge>}
          {offer.requiresEco && <Badge tone="green">Eco</Badge>}
          {offer.requiresRki && <Badge tone="amber">RKI</Badge>}
          {offer.requiresHeightCert && <Badge tone="amber">Höhenschein</Badge>}
          {offer.maxNoiseDb !== undefined && <Badge tone="amber">≤ {offer.maxNoiseDb} dB</Badge>}
          {pub && <Badge tone="sky">Ausschreibung (3 Runden)</Badge>}
          {sub && <Badge tone="amber">Sub-Auftrag Konzern (Festpreis)</Badge>}
          <Badge>läuft noch {offer.expiresInDays} T</Badge>
        </div>
      </div>
      <div className="mt-1 text-xs text-slate-400">
        {offer.segment} · {offer.areaM2} m² · {offer.surface} · {offer.pollution} · {SHIFT_LABEL[offer.requiredShift]} ·{' '}
        {offer.frequencyPerWeek === 0 ? 'Einmalauftrag' : `${offer.frequencyPerWeek}×/Woche (${[0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((d) => WEEKDAY_NAMES[d]).join(' ')})`} · Wegezeit {travelMinutes(s, offer.districtId)} min · Zahlungsziel {offer.paymentTermDays} T
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-4">
        <select className="rounded border border-slate-700 bg-slate-900 p-1" value={partnerId} onChange={(e) => setPartner(e.target.value)}>
          <option value="">Eigener Mitarbeiter</option>
          {liveCompetitors(s).filter((f) => f.canActAsSubcontractor && !f.acquiredBy).map((f) => <option key={f.id} value={f.id}>Subunternehmer: {f.name} (−{firmSubCut(s, f.id)}%)</option>)}
        </select>
        <select disabled={!!partnerId} className="rounded border border-slate-700 bg-slate-900 p-1 disabled:opacity-40" value={empId} onChange={(e) => setEmp(e.target.value)}>
          <option value="">Mitarbeiter…</option>
          {s.employees.map((e) => <option key={e.id} value={e.id}>{e.name} (Erschöpfung {Math.round(e.exhaustion)}%)</option>)}
        </select>
        <select disabled={!!partnerId} className="rounded border border-slate-700 bg-slate-900 p-1 disabled:opacity-40" value={machineId} onChange={(e) => setMachine(e.target.value)}>
          <option value="">Kein Gerät (von Hand)</option>
          {s.machines.map((m) => <option key={m.id} value={m.id}>{m.name} {m.suitableServices.includes(offer.serviceType) ? '✓' : '✗'} {m.brokenDown ? '(defekt)' : `${m.condition}%`}</option>)}
        </select>
        <select className="rounded border border-slate-700 bg-slate-900 p-1" value={pkg} onChange={(e) => setPkg(e.target.value as PricingPackageId)}>
          {Object.entries(PRICING_PACKAGES).map(([k, v]) => <option key={k} value={k} disabled={!!v.urgentOnly !== offer.isUrgentNotdienst}>{v.label}</option>)}
        </select>
        <select disabled={!!partnerId} className="rounded border border-slate-700 bg-slate-900 p-1 disabled:opacity-40" value={brand} onChange={(e) => setBrand(e.target.value as ChemicalBrandId)}>
          {CHEMICAL_CATALOG.map((c) => <option key={c.id} value={c.id}>{c.name}{c.ecoCertified ? ' 🌿' : ''}{c.disinfectionRki ? ' ✚' : ''}</option>)}
        </select>
        <select disabled={!!partnerId} className="rounded border border-slate-700 bg-slate-900 p-1 disabled:opacity-40" value={ph} onChange={(e) => setPh(e.target.value as PhGroup)}>
          {(['SAUER', 'NEUTRAL', 'ALKALISCH'] as PhGroup[]).map((p) => <option key={p} value={p}>pH {p} ({PH_COMPAT[offer.surface][p]})</option>)}
        </select>
        <label className="flex items-center gap-1">€/h <input disabled={sub} type="number" step="0.5" value={rate} onChange={(e) => setRate(+e.target.value)} className="w-20 rounded border border-slate-700 bg-slate-900 p-1 disabled:opacity-40" /></label>
        {pub ? <Btn disabled={(!empId && !partnerId) || !!s.tender} onClick={() => { const r = s.startTender(input); if (!r.ok) setMsg(r.message); }}>Ausschreibung starten</Btn>
          : <Btn disabled={!empId && !partnerId} onClick={() => { const r = s.submitBid(input); if (!r.ok) setMsg(r.message); }}>{sub ? 'Sub-Auftrag annehmen' : 'Angebot abgeben'}</Btn>}
      </div>
      {pub && (
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-300">
          <label><input type="checkbox" checked={qBonus} onChange={(e) => setQB(e.target.checked)} /> Qualitätsgarantie (+7 Qualität, −3 % Preis)</label>
          <label><input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Gratis-Grundreinigung zum Start (+6 Qualität, kostet Geld)</label>
          <span>Gewichtung P/Q/Eco: {Object.values(tenderWeights(offer)).map((w) => Math.round(w * 100)).join('/')} · unter {Math.round(DUMPING_FLOOR * 100)} % Marktpreis = Ausschluss</span>
        </div>
      )}
      <div className="mt-1 text-xs text-slate-500">Marktpreis {market.toFixed(2)} €/h · effektiv {eff.toFixed(2)} €/h · ca. {hours} h/Einsatz ≈ {eur(hours * eff)} netto · Chemie {need} L (Lager {stock.toFixed(1)} L){stock < need && !partnerId ? ' ⚠ reicht nicht' : ''}{compat === 'DAMAGE' ? ' · ⚠ pH beschädigt diese Oberfläche!' : compat === 'RISK' ? ' · pH riskant' : ''} · {pk.description}</div>
      {msg && <div className="mt-1 text-xs text-amber-400">{msg}</div>}
    </div>
  );
}


function TenderPanel() {
  const s = useGameStore();
  const t = s.tender;
  const [rate, setRate] = useState<number | null>(null);
  if (!t) return null;
  const me = t.bids.find((b) => b.competitorId === 'PLAYER');
  const cur = rate ?? t.playerHourlyRateNet;
  const sorted = [...t.bids].sort((a, b) => b.totalScore - a.totalScore);
  return (
    <Card title={`🏛 Ausschreibung: ${t.offer.title} — Runde ${t.round}/3`} right={<Badge tone="sky">Gewichtung Preis {Math.round(t.weighting.priceWeight * 100)}% · Qualität {Math.round(t.weighting.qualityWeight * 100)}% · Eco {Math.round(t.weighting.ecoWeight * 100)}%</Badge>}>
      <table className="w-full text-sm"><thead><tr className="text-left text-slate-400"><th>#</th><th>Bieter</th><th>€/h</th><th>Einsatz</th><th>Qualität</th><th>Eco</th><th>Punkte</th><th>Hinweis</th></tr></thead><tbody>
        {sorted.map((b, i) => <tr key={b.competitorId} className={`border-t border-slate-800 ${b.competitorId === 'PLAYER' ? 'bg-emerald-950/40' : ''} ${b.disqualifiedDumping ? 'text-slate-500 line-through' : ''}`}><td>{i + 1}</td><td>{b.firmName}</td><td>{b.hourlyRateNet.toFixed(2)}</td><td>{eur(b.visitTotalNet)}</td><td>{b.qualityScore}</td><td>{b.ecoScore}</td><td><b>{b.totalScore}</b></td><td className="text-xs no-underline">{b.note}</td></tr>)}
      </tbody></table>
      {me && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label>Neuer Stundensatz <input type="number" step="0.5" value={cur} onChange={(e) => setRate(+e.target.value)} className="ml-1 w-24 rounded border border-slate-700 bg-slate-900 p-1" /></label>
          <Btn onClick={() => { const r = s.advanceTender({ hourlyRateNet: cur }); setRate(null); alert(r.message); }}>{t.round === 2 ? 'Finale Runde 3 → Entscheidung' : `Weiter zu Runde ${t.round + 1}`}</Btn>
          <Btn tone="ghost" onClick={s.abortTender}>Zurückziehen</Btn>
          <span className="text-xs text-slate-500">Konkurrenten senken Preise; der schwächste scheidet nach Runde 1 und 2 aus.</span>
        </div>
      )}
    </Card>
  );
}

export default function AuftraegeView() {
  const s = useGameStore();
  return (
    <div className="space-y-4">
      <TenderPanel />
      {s.poaching.length > 0 && (
        <Card title="⚠ Abwerbeversuche (Stammkunden-Schutz)">
          {s.poaching.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 py-2 text-sm first:border-0">
              <span>{p.competitorName} bietet {p.clientName} −{p.discountOfferedPercent}% an. Noch {4 - (s.day - p.createdDay)} Tage.</span>
              <span className="flex gap-2"><Btn onClick={() => s.respondPoaching(p.id, true)}>Preis anpassen (−{p.discountOfferedPercent}%)</Btn><Btn tone="danger" onClick={() => s.respondPoaching(p.id, false)}>Gehen lassen</Btn></span>
            </div>
          ))}
        </Card>
      )}
      {s.zusatz.length > 0 && (
        <Card title="Zusatzaufträge von Stammkunden">
          {s.zusatz.map((z) => (
            <div key={z.id} className="flex items-center justify-between border-t border-slate-800 py-2 text-sm first:border-0">
              <span>{z.clientName} ({z.customerStatus === 'VIP_PARTNER' ? 'VIP' : 'Stammkunde'}): {z.title}, {z.areaM2} m², ~{z.hoursNeeded} h → <b>{eur(z.payoutNet)}</b></span>
              <Btn onClick={() => { const r = s.acceptZusatz(z.id); if (!r.ok) alert(r.message); }}>Annehmen</Btn>
            </div>
          ))}
        </Card>
      )}
      <Card title={`Laufende Verträge (${s.contracts.length})`}>
        {s.contracts.length === 0 && <p className="text-sm text-slate-500">Noch keine Verträge.</p>}
        <div className="space-y-1">
          {s.contracts.map((c) => {
            const e = s.employees.find((x) => x.id === c.assignedEmployeeId);
            return (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 py-1.5 text-sm first:border-0">
                <span>{c.offer.title} · {SERVICES[c.offer.serviceType].label} · {SHIFT_LABEL[c.offer.requiredShift]} {c.scheduledDays.length ? c.scheduledDays.map((d) => WEEKDAY_NAMES[d]).join(' ') : '(einmalig)'} · {c.subcontractedToPartner ? `Partner: ${liveCompetitors(s).find((f) => f.id === c.partnerId)?.name}` : e?.name ?? <span className="text-rose-400">kein MA!</span>}</span>
                <span className="flex items-center gap-2"><Badge tone={c.satisfaction >= 70 ? 'green' : c.satisfaction >= 50 ? 'amber' : 'red'}>Zufriedenheit {c.satisfaction}%</Badge><Badge>{c.customerStatus}</Badge><span className="text-slate-400">{c.agreedHourlyRateNet.toFixed(2)} €/h</span><Btn tone="ghost" onClick={() => s.cancelContract(c.id)}>Kündigen</Btn></span>
              </div>
            );
          })}
        </div>
      </Card>
      <Card title={`Offene Anfragen (${s.offers.length})`} right={<span className="text-xs text-slate-500"><Term k="Notdienst" /> verlangt Express-Tarif</span>}>
        <div className="space-y-2">{s.offers.map((o) => <OfferRow key={o.id} offer={o} />)}{s.offers.length === 0 && <p className="text-sm text-slate-500">Keine Anfragen – schalte Werbung im Büro-PC.</p>}</div>
      </Card>
    </div>
  );
}
