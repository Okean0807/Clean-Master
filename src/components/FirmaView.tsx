import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { eligibility, validMembers, worksMonthlyCost, WORKS } from '../engine/betriebsrat';
import { SALE_MIN_DAY, histOf, saleOffers, valueFirm } from '../engine/valuation';
import { Avatar } from './Visuals';
import { CertBadges } from './Certs';
import FaceEditor from './FaceEditor';
import { Badge, Bar, Btn, Card, Empty, PageHeader, Stat, eur } from './ui';
import type { GameData } from '../types/state';
import { normalizeFace } from '../engine/people';

function Spark({ vals, label }: { vals: number[]; label: string }) {
  if (vals.length < 2) return <div className="text-xs text-slate-500">{label}: noch zu wenig Verlauf</div>;
  const mn = Math.min(...vals), mx = Math.max(...vals), w = 160, h = 36;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * w},${h - 3 - ((v - mn) / ((mx - mn) || 1)) * (h - 6)}`).join(' ');
  return <div><div className="text-xs text-slate-400">{label}</div><svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full max-w-[10rem]" role="img" aria-label={label}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-400" /></svg></div>;
}

export default function FirmaView() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const setTab = useUiStore((u) => u.setTab);
  const [edit, setEdit] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const setup = s.setup; const name = setup?.founderName ?? 'Gründer';
  const face = normalizeFace(s.founderFace, name, 34);
  const hist = histOf(s); const val = valueFirm(s); const el = eligibility(s); const w = s.works;
  const offers = saleOffers(s);
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const byType = (t: string) => staff.filter((e) => e.employmentType === t).length;
  const certs = Array.from(new Set(s.employees.flatMap((e) => e.certificates)));
  const members = validMembers(s);
  return (
    <div>
      <PageHeader title="🏢 Meine Firma" hint="Überblick über Profil, Team, Fuhrpark, Betriebsrat und Firmenwert.">{setup?.companyName ?? 'Reinigungsbetrieb'} · Tag {s.day}</PageHeader>
      {s.sold && <Card tone="green" title="🏁 Firma verkauft">{s.sold.text}</Card>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="👤 Profil" right={<Btn size="sm" tone="ghost" onClick={() => setEdit(!edit)}>{edit ? 'Fertig' : 'Aussehen ändern'}</Btn>}>
          {edit ? <FaceEditor name={name} face={s.founderFace} onChange={s.setFounderFace} /> : (
            <div className="flex items-center gap-3"><Avatar name={name} face={face} neutral size={72} age={34} /><div><div className="text-lg font-semibold">{name}</div><div className="text-sm text-slate-400">Inhaber · {setup?.companyName}</div><div className="mt-1 flex flex-wrap gap-1"><Badge tone="sky">⭐ Ruf {Math.round(s.reputation)} %</Badge><Badge>{s.contracts.length} Verträge</Badge><Badge>{staff.length} Personen</Badge></div></div></div>
          )}
        </Card>
        <Card title="📈 Entwicklung">
          <div className="grid grid-cols-2 gap-3"><Spark vals={hist.map((h) => h.revenue)} label="Umsatz/Monat" /><Spark vals={hist.map((h) => h.profit)} label="Gewinn/Monat" /><Spark vals={hist.map((h) => h.reputation)} label="Ruf" /><Spark vals={hist.map((h) => h.staff)} label="Team" /></div>
          {!hist.length && <Empty icon="📅">Nach dem ersten Monatsabschluss erscheint hier der Verlauf.</Empty>}
        </Card>
        <Card title="👥 Team & Fuhrpark">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Vollzeit" value={byType('VOLLZEIT')} /><Stat label="Teilzeit" value={byType('TEILZEIT')} /><Stat label="Minijob" value={byType('MINIJOB')} /><Stat label="Büro" value={s.officeStaff?.length ?? 0} /></div>
          <div className="mt-3 flex flex-wrap gap-1">{s.fleet.length ? s.fleet.map((v) => <Badge key={v.id} tone={v.acquisitionType === 'LEASE' ? 'violet' : 'slate'}>🚐 {v.modelName.slice(0, 22)}</Badge>) : <span className="text-sm text-slate-400">Kein Fahrzeug.</span>}</div>
          <div className="mt-2 text-xs text-slate-400">Aktive Zertifikate:</div><div className="mt-1 flex flex-wrap gap-1">{certs.length ? <CertBadges certs={certs} /> : <span className="text-sm text-slate-500">noch keine</span>}</div>
          <div className="mt-3"><Btn size="sm" tone="ghost" onClick={() => setTab('fleet')}>🚐 Zum Fuhrpark</Btn></div>
        </Card>
        <Card title="🗳 Betriebsrat" subtitle="Ab 5 Wahlberechtigten (davon 3 wählbar) kann die Belegschaft einen Betriebsrat gründen.">
          <div className="mb-2 flex flex-wrap gap-1"><Badge tone={w.status === 'AKTIV' ? 'green' : w.status === 'KEINER' ? 'slate' : 'amber'}>{w.status === 'AKTIV' ? 'Betriebsrat aktiv' : w.status === 'WAHL' ? `Wahl am Tag ${w.electionDay}` : w.status === 'INITIATIVE' ? 'Initiative läuft' : 'Kein Betriebsrat'}</Badge><Badge tone={el.ok ? 'green' : 'amber'}>{el.voters} Wahlber. · {el.eligible} wählbar</Badge></div>
          {!el.ok && <ul className="mb-2 list-disc pl-5 text-xs text-slate-400">{el.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
          {w.status === 'AKTIV' && <div className="text-sm"><div className="flex flex-wrap gap-2">{members.map((id) => { const e = s.employees.find((x) => x.id === id); return e ? <span key={id} className="flex items-center gap-1 text-xs"><Avatar name={e.name} size={24} age={e.age} exhaustion={e.exhaustion} morale={e.morale} />{e.name.split(' ')[0]}</span> : null; })}</div>
            <p className="mt-2 text-xs text-slate-400">Kosten {eur(worksMonthlyCost(s))}/Monat (Freistellung {WORKS.hoursPerMember} Std. je Mitglied + Sachkosten). Wirkt auf Kündigungen (×{WORKS.quitFactor}), Streikrisiko und Überstunden; Kündigungen kosten Abfindung.</p></div>}
          {w.history.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-slate-400">{w.history.slice(-4).reverse().map((h, i) => <li key={i}>Tag {h.day}: {h.text}</li>)}</ul>}
          <div className="mt-2"><Btn size="sm" tone="ghost" onClick={() => setTab('comms')}>📨 Nachrichten</Btn></div>
        </Card>
        <Card title="💰 Firmenwert & Verkauf" subtitle="Strategischer Exit – beendet das Spiel mit Endbilanz." className="lg:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-2xl font-semibold text-emerald-300">{eur(val.total)}</div>
              <div className="text-xs text-slate-400">Ø Umsatz {eur(val.avgRevenue)} · Ø Gewinn {eur(val.avgProfit)} · Marge {val.marginPct} % · Faktor ×{val.multiple}</div>
              <ul className="mt-2 space-y-1 text-sm">{val.parts.map((p) => <li key={p.label} className="flex justify-between gap-2" title={p.hint}><span className="text-slate-300">{p.label}</span><span className={p.value < 0 ? 'text-rose-300' : ''}>{eur(p.value)}</span></li>)}</ul>
            </div>
            <div className="space-y-2">
              {s.day < SALE_MIN_DAY && <Bar value={(s.day / SALE_MIN_DAY) * 100} label="Verkaufsreife" right={`Tag ${s.day}/${SALE_MIN_DAY}`} />}
              {offers.map((o) => (
                <div key={o.id} className="subcard p-2.5 text-sm">
                  <div className="flex justify-between gap-2"><b>{o.icon} {o.name}</b><span>{eur(o.price)}</span></div>
                  <div className="text-xs text-slate-400">{o.pitch}</div>
                  <div className="text-xs text-slate-400">Nach Darlehen ({eur(o.debt)}) und Steuer ({eur(o.tax)}): <b className="text-slate-200">{eur(o.net)}</b></div>
                  {o.ok ? (confirmId === o.id ? <div className="mt-1.5 flex gap-2"><Btn size="sm" tone="danger" onClick={() => { const r = s.sellFirm(o.id); if (!r.ok) alert(r.message); setConfirmId(null); }}>Endgültig verkaufen</Btn><Btn size="sm" tone="ghost" onClick={() => setConfirmId(null)}>Abbrechen</Btn></div> : <div className="mt-1.5"><Btn size="sm" onClick={() => setConfirmId(o.id)}>Angebot annehmen</Btn></div>) : <div className="mt-1 text-xs text-amber-300">{o.reason}</div>}
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
