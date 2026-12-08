import { useState } from 'react';
import type { JobOffer, PricingPackageId } from '../types/game';
import { CHEMICAL_CATALOG, PRICING_PACKAGES, SERVICES, marketRate } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { estimateHours, SHIFT_LABEL, travelMinutes } from '../engine/simulation';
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
  const [brand, setBrand] = useState(offer.requiresRki ? 'ECOLAB_MED' : offer.requiresEco ? 'OEKOFROSCH' : 'KIEFER');
  const [msg, setMsg] = useState('');
  const emp = s.employees.find((e) => e.id === empId);
  const hours = estimateHours(offer, emp);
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
          <Badge>läuft noch {offer.expiresInDays} T</Badge>
        </div>
      </div>
      <div className="mt-1 text-xs text-slate-400">
        {offer.segment} · {offer.areaM2} m² · {offer.surface} · {offer.pollution} · {SHIFT_LABEL[offer.requiredShift]} ·{' '}
        {offer.frequencyPerWeek === 0 ? 'Einmalauftrag' : `${offer.frequencyPerWeek}×/Woche (${[0, 2, 4, 1, 3, 5].slice(0, offer.frequencyPerWeek).sort().map((d) => WEEKDAY_NAMES[d]).join(' ')})`} · Wegezeit {travelMinutes(s, offer.districtId)} min · Zahlungsziel {offer.paymentTermDays} T
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-5">
        <select className="rounded border border-slate-700 bg-slate-900 p-1" value={empId} onChange={(e) => setEmp(e.target.value)}>
          <option value="">Mitarbeiter…</option>
          {s.employees.map((e) => <option key={e.id} value={e.id}>{e.name} (Erschöpfung {Math.round(e.exhaustion)}%)</option>)}
        </select>
        <select className="rounded border border-slate-700 bg-slate-900 p-1" value={pkg} onChange={(e) => setPkg(e.target.value as PricingPackageId)}>
          {Object.entries(PRICING_PACKAGES).map(([k, v]) => <option key={k} value={k} disabled={!!v.urgentOnly !== offer.isUrgentNotdienst}>{v.label}</option>)}
        </select>
        <select className="rounded border border-slate-700 bg-slate-900 p-1" value={brand} onChange={(e) => setBrand(e.target.value)}>
          {CHEMICAL_CATALOG.map((c) => <option key={c.id} value={c.id}>{c.name}{c.ecoCertified ? ' 🌿' : ''}{c.disinfectionRki ? ' ✚' : ''}</option>)}
        </select>
        <label className="flex items-center gap-1">€/h <input type="number" step="0.5" value={rate} onChange={(e) => setRate(+e.target.value)} className="w-20 rounded border border-slate-700 bg-slate-900 p-1" /></label>
        <Btn disabled={!empId} onClick={() => { const r = s.submitBid({ offerId: offer.id, employeeId: empId, pricingPackage: pkg, hourlyRateNet: rate, brandId: brand as never }); if (!r.ok) setMsg(r.message); }}>Angebot abgeben</Btn>
      </div>
      <div className="mt-1 text-xs text-slate-500">Marktpreis {market.toFixed(2)} €/h · effektiv {eff.toFixed(2)} €/h · ca. {hours} h/Einsatz ≈ {eur(hours * eff)} netto · {pk.description}</div>
      {msg && <div className="mt-1 text-xs text-amber-400">{msg}</div>}
    </div>
  );
}

export default function AuftraegeView() {
  const s = useGameStore();
  return (
    <div className="space-y-4">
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
                <span>{c.offer.title} · {SERVICES[c.offer.serviceType].label} · {SHIFT_LABEL[c.offer.requiredShift]} {c.scheduledDays.length ? c.scheduledDays.map((d) => WEEKDAY_NAMES[d]).join(' ') : '(einmalig)'} · {e?.name ?? <span className="text-rose-400">kein MA!</span>}</span>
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
