import { trN } from '../i18n';
import { clientKey } from '../data/brandNames';
import { tr } from '../i18n';
import { regularClientCount } from '../engine/portfolio';
import ClientExtras from './ClientExtras';
import QualityChecklist from './QualityChecklist';
import { clientOutfit } from '../engine/avatar';
import { Sprite, buildingSprite } from './Sprite';
import { SearchBar, SiteChips, FilterChips } from './Dynamics';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { contactOf, quoteOf } from '../engine/people';
import { crewOfEmployee } from '../engine/fleetOps';
import { assignVehicles } from '../engine/fleetOps';
import { ContractAssign } from './AssignPicker';
import RotationCard from './RotationCard';
import RenewalCard from './RenewalCard';
import PriceAdjustCard from './PriceAdjustCard';
import RescueCard from './RescueCard';
import PortfolioCard from './PortfolioCard';
import ProtocolPanel from './ProtocolPanel';
import RoomOrderPanel from './RoomOrderPanel';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/stage';
import { Avatar, ReqIcons, RoomScene } from './Visuals';
import { useUiStore } from '../store/useUiStore';
import { Badge, Bar, Btn, Card, Empty, PageHeader, StatusBadge, eur, pct } from './ui';
import { SERVICE_OPTIONS } from '../engine/serviceOptions';
import type { GameData } from '../types/state';
import { WEEKDAY_NAMES } from '../engine/jobGenerator';

export default function KundenView() {
  const s = useGameStore() as unknown as GameData;
  const setTab = useUiStore((u) => u.setTab);
  const allNames = Array.from(new Set([...s.contracts.map((c) => c.offer.clientName), ...Object.keys(s.customers)])).sort();
  const [sel, setSel] = useState<string | null>(null); const [kq, setKq] = useState(''); const [kf, setKf] = useState<'ALL' | 'ACTIVE' | 'ENDED' | 'RENEW'>('ALL');
  const byChip = (n: string) => kf === 'ALL' || (kf === 'ACTIVE' ? s.contracts.some((c) => c.offer.clientName === n) : kf === 'ENDED' ? !s.contracts.some((c) => c.offer.clientName === n) : (s.renewals ?? []).some((x) => x.clientName === n));
  const names = allNames.filter((n) => byChip(n) && (!kq.trim() || n.toLowerCase().includes(kq.trim().toLowerCase())));
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const cur = names.includes(sel ?? '') ? (sel as string) : names[0] ?? null;
  const contracts = s.contracts.filter((c) => c.offer.clientName === cur);
  const rec = cur ? s.customers[cur] : undefined;
  const seg = contracts[0]?.offer.segment ?? rec?.segment ?? 'GEWERBE';
  const contact = cur ? contactOf(cur, seg) : null;
  const invs = s.invoices.filter((i) => i.clientName === cur);
  const evs = s.events.filter((e) => e.clientName === cur);
  const hist = s.eventHistory.filter((h) => (h as unknown as { clientName?: string }).clientName === cur).slice(0, 5);
  const results = s.shiftResults.filter((r) => r.clientName === cur);
  const sat = contracts.length ? contracts.reduce((a, c) => a + c.satisfaction, 0) / contracts.length : rec?.avgQuality ?? 0;
  const loy = contracts.length ? contracts.reduce((a, c) => a + c.clientLoyalty, 0) / contracts.length : 0;
  return (
    <div>
      <PageHeader title="🤝 Kunden" hint="Alle Auftraggeber mit Ansprechpartner, Vertragsdaten und Verlauf.">{tr(`${names.length} Kunden · ${s.contracts.length} aktive Verträge`)} · <span data-testid="regular-count">{tr(`${regularClientCount(s)} Stammkunden`)}</span></PageHeader>
      {s.contracts.length > 0 && <div className="mb-3"><PortfolioCard /></div>}
      {!names.length ? <Empty icon="🤝">Noch keine Kunden – nimm einen Auftrag an.</Empty> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="min-w-0 space-y-2"><SearchBar value={kq} onChange={setKq} placeholder="Kunden suchen" testid="client-search" count={names.length} total={allNames.length} /><FilterChips value={kf} onChange={setKf} testid="client-filter" options={[['ALL', 'Alle'], ['ACTIVE', 'Aktiv'], ['ENDED', 'Beendet'], ['RENEW', 'Verlängerung']] as const} />
          <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible" role="list" aria-label="Kundenliste">
            {names.map((n) => { const r = s.customers[n]; const active = s.contracts.some((c) => c.offer.clientName === n); const c = contactOf(n, s.contracts.find((x) => x.offer.clientName === n)?.offer.segment ?? r?.segment ?? 'GEWERBE'); return (
              <button key={n} role="listitem" onClick={() => setSel(n)} className={`subcard flex min-w-[12rem] items-center gap-2 p-2 text-left lg:min-w-0 ${n === cur ? 'ring-2 ring-accent-500' : ''}`}>
                <Avatar name={c.name} title={c.name} seed={`client:${clientKey(n)}`} age={c.age} neutral outfit={clientOutfit(s.contracts.find((x) => x.offer.clientName === n)?.offer.serviceType, s.contracts.find((x) => x.offer.clientName === n)?.offer.segment ?? r?.segment)} size={38} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{n}</span><span className="block truncate text-xs text-slate-400">{(s.renewals ?? []).some((x) => x.clientName === n) ? '📄 Verlängerung · ' : ''}{active ? 'aktiv' : 'beendet'}{r ? ` · ${r.jobsDone} Einsätze` : ''}</span></span>
              </button>); })}
          </div></div>
          {cur && contact && (
            <div className="min-w-0 space-y-4">
              <Card title={cur} right={rec ? <StatusBadge status={rec.status} /> : undefined}>
                <div className="flex items-start gap-3">
                  <Avatar name={contact.name} gender={contact.gender} title={cur} seed={`client:${clientKey(cur)}`} age={contact.age} neutral satisfaction={contracts.length ? sat : undefined} outfit={clientOutfit(contracts[0]?.offer.serviceType, seg)} size={72} />
                  <div className="min-w-0"><div className="font-medium">{contact.name}</div><div className="text-sm text-slate-400">{contact.role} · {contact.age} J.</div><div className="mt-1 text-sm italic text-slate-300">{tr(quoteOf(contact.name, sat >= 70 ? 'FIT' : sat >= 45 ? 'TIRED' : 'STRESSED'))}</div><div className="text-xs text-slate-500">{tr(contact.quirk)}</div></div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3"><Bar value={sat} tone={pct(sat, 70, 45) === 'green' ? 'emerald' : pct(sat, 70, 45) === 'amber' ? 'amber' : 'rose'} label="Zufriedenheit" tip="So entsteht die Zufriedenheit: 70 % bisheriger Wert + 30 % Qualität des letzten Einsatzes (+1,5 Service-Bonus). Abzüge: übersprungene Räume/Verspätung (Pünktlichkeit), Beschwerden, zu hoher Preis. Deshalb springt der Wert nach einem guten Einsatz nur schrittweise – z. B. Qualität 79 hebt 66 % auf ca. 70 %." right={`${Math.round(sat)} %`} /><Bar value={loy} tone="sky" label="Treue" right={`${Math.round(loy)} %`} /></div>
                {rec && <div className="mt-2 flex flex-wrap gap-1"><Badge>{trN(rec.jobsDone, 'Einsätze')}</Badge><Badge tone="sky">Ø Qualität {Math.round(rec.avgQuality)} %</Badge>{Number.isFinite(rec.lastJobDay) && <Badge>{tr(`zuletzt Tag ${rec.lastJobDay + 1}`)}</Badge>}</div>}
              </Card>
              {results.length > 0 && <Card title="Letzter Einsatz – Qualitätsfaktoren">{results.map((r) => <div key={r.contractId} className="text-sm"><b>{r.employeeName}</b> · Qualität {r.quality} %<QualityChecklist list={r.checklist} id={`k-${r.contractId}`} /></div>)}</Card>}
              {contracts.map((c) => {
                const e = s.employees.find((x) => x.id === c.assignedEmployeeId); const cr = e ? crewOfEmployee(s, e.id) : null; const veh = assignVehicles(s, [c]).get(c.id) ?? null;
                const hours = c.estimatedHoursPerVisit * c.scheduledDays.length; const rev = Math.round(c.agreedHourlyRateNet * hours);
                const wage = e ? Math.round((e.hourlyGross ?? 0) * 1.25 * hours) : 0;
                return (
                  <Card key={c.id} title={c.offer.title} subtitle={`${c.offer.areaM2} m² · ${c.offer.frequencyPerWeek}×/Woche · ${c.scheduledDays.length ? c.scheduledDays.map((d) => tr(WEEKDAY_NAMES[d])).join(' ') : 'einmalig'}`}>
                    <div className="flex items-start gap-3"><Sprite name={buildingSprite(c.offer.serviceType, c.id, c.offer.clientName)} size={76} fallback="🏢" /><div className="space-y-1"><SiteChips offer={c.offer} torch={c.torch} /><ReqIcons offer={c.offer} ph={c.selectedPh} />{(c.offer.options ?? []).length > 0 && <div className="flex flex-wrap gap-1">{(c.offer.options ?? []).map((o) => <Badge key={o} tone="violet">{SERVICE_OPTIONS[o as keyof typeof SERVICE_OPTIONS]?.label ?? o}</Badge>)}</div>}</div></div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4"><div><div className="text-xs text-slate-400">Satz netto</div>{eur(c.agreedHourlyRateNet)}/h</div><div><div className="text-xs text-slate-400">Umsatz/Woche</div>{eur(rev)}</div><div><div className="text-xs text-slate-400">Lohn/Woche</div>{eur(wage)}</div><div><div className="text-xs text-slate-400">Marge (grob)</div><span className={rev - wage < 0 ? 'text-rose-300' : ''}>{rev ? Math.round(((rev - wage) / rev) * 100) : 0} %</span></div></div>
                    <div className="mt-2 flex flex-wrap gap-1"><Badge>👷 {e?.name ?? '—'}</Badge>{cr && <Badge tone="green">👥 {cr.name}</Badge>}{veh && <Badge tone="sky">🚐 {veh.modelName.slice(0, 20)}</Badge>}</div>
                    <ContractAssign contractId={c.id} />
                    <RotationCard contractId={c.id} />
                    <RescueCard c={c} />
                    <RenewalCard c={c} />
                    <PriceAdjustCard c={c} />
            <ClientExtras c={c} />
                    {stage >= 3 && !c.subcontractedToPartner && <ProtocolPanel contractId={c.id} />}
                    {stage >= 3 && !c.subcontractedToPartner && <RoomOrderPanel contractId={c.id} />}
                  </Card>);
              })}
              {!contracts.length && <Card><Empty icon="📁">Kein aktiver Vertrag mit diesem Kunden.</Empty></Card>}
              <Card title="⚠ Vorfälle & Qualität">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400"><span>{invs.length ? tr(`${invs.length} offene Rechnung(en) · ${eur(invs.reduce((x, i) => x + i.amountNet + i.vatAmount, 0))}`) : 'Keine offenen Rechnungen.'}</span>{invs.length > 0 && <Btn size="sm" tone="ghost" onClick={() => setTab('books')} data-testid="to-books">🧾 In Finanzen ansehen</Btn>}</div>
                {evs.map((e) => <div key={e.id} className="mt-2 rounded bg-amber-950/40 p-2 text-sm text-amber-200">⚠ {e.title} (bis Tag {e.expiresDay + 1})</div>)}
                {hist.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-slate-400">{hist.map((h, i) => <li key={i}>{(h as unknown as { text?: string; title?: string }).title ?? (h as unknown as { text?: string }).text ?? 'Ereignis'}</li>)}</ul>}
                {results.length > 0 && <div className="mt-2 text-xs text-slate-400">Letzter Tag: {results.map((r) => `${r.title} ${Math.round(r.quality)} %`).join(' · ')}</div>}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
