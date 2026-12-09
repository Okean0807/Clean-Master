import { BossPanel } from './ModeCard';
import { useState } from 'react';
import SteuerCard from './SteuerCard';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { worksWishers, WISH, eligibility, validMembers, worksMonthlyCost, worksActions, activeAgreements, meetingActive, WORKS } from '../engine/betriebsrat';
import { SALE_MIN_DAY, histOf, saleOffers, valueFirm } from '../engine/valuation';
import { stageOf } from '../engine/stage';
import { SkillPanel } from './SkillPanel';
import { useSettingsStore } from '../store/useSettingsStore';
import { Avatar } from './Visuals';
import { CertBadges } from './Certs';
import FaceEditor from './FaceEditor';
import { worksPlain } from '../engine/plain';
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
  const [brMsg, setBrMsg] = useState('');
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const setup = s.setup; const name = setup?.founderName ?? 'Gründer';
  const face = normalizeFace(s.founderFace, name, 34);
  const hist = histOf(s); const val = valueFirm(s); const el = eligibility(s); const w = s.works; const wish = worksWishers(s);
  const offers = saleOffers(s);
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const byType = (t: string) => staff.filter((e) => e.employmentType === t).length;
  const certs = Array.from(new Set(s.employees.flatMap((e) => e.certificates)));
  const members = validMembers(s);
  return (
    <div>
      <PageHeader title="🏢 Meine Firma" hint="Überblick über Profil, Team, Fuhrpark, Betriebsrat und Firmenwert.">{setup?.companyName ?? 'Reinigungsbetrieb'} · Tag {s.day}</PageHeader>
      {s.sold && <Card tone="green" title="🏁 Firma verkauft">{s.sold.text}</Card>}
      {s.boss && <div className="mb-4"><BossPanel /></div>}
      {!s.boss && <div className="mb-4"><SteuerCard compact /></div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="👤 Profil" right={<Btn size="sm" tone="ghost" onClick={() => setEdit(!edit)}>{edit ? 'Fertig' : 'Aussehen ändern'}</Btn>}>
          {edit ? <FaceEditor name={name} face={s.founderFace} onChange={s.setFounderFace} /> : (
            <div className="flex items-center gap-3"><Avatar name={name} face={face} neutral size={72} age={34} /><div><div className="text-lg font-semibold">{name}</div><div className="text-sm text-slate-400">Inhaber · {setup?.companyName}</div><div className="mt-1 flex flex-wrap gap-1"><Badge tone="sky">⭐ Ruf {Math.round(s.reputation)} %</Badge><Badge>{s.contracts.length} Verträge</Badge><Badge>{staff.length} Personen</Badge></div></div></div>
          )}
          {s.employees.find((e) => e.id === 'founder') && !edit && <SkillPanel emp={s.employees.find((e) => e.id === 'founder')!} />}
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
        {stage >= 3 && <Card title="🗳 Betriebsrat" subtitle="Ab 5 Wahlberechtigten (davon 3 wählbar) kann die Belegschaft einen Betriebsrat gründen." className="lg:col-span-2">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <Badge tone={w.status === 'AKTIV' ? 'green' : w.status === 'KEINER' && !el.ok ? 'slate' : 'amber'}>{w.status === 'AKTIV' ? 'Betriebsrat aktiv' : w.status === 'WAHL' ? `Wahl am Tag ${(w.electionDay ?? 0) + 1} – Vorbereitung` : w.status === 'INITIATIVE' ? 'Initiative läuft' : el.ok ? 'Bedingungen erfüllt' : 'Nicht erforderlich'}</Badge>
            <Badge tone={el.voters >= WORKS.voterMin ? 'green' : 'amber'}>👥 {el.voters}/{WORKS.voterMin} Wahlberechtigte</Badge><Badge tone={el.eligible >= WORKS.eligibleMin ? 'green' : 'amber'}>🧑‍💼 {el.eligible}/{WORKS.eligibleMin} Wählbare</Badge>
            {w.status === 'AKTIV' && <Badge tone="sky">💶 {eur(worksMonthlyCost(s))}/Monat</Badge>}{meetingActive(s) && <Badge tone="green">Sitzung wirkt bis Tag {w.meetingUntil}</Badge>}
          </div>
          {!el.ok && w.status === 'KEINER' && <ul className="mb-2 list-disc pl-5 text-xs text-slate-400">{el.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
          {w.status !== 'AKTIV' && <div className="mb-2 rounded-lg bg-slate-900/60 p-2" data-testid="works-wish">
            <div className="flex flex-wrap items-center gap-1.5"><Badge tone={wish.length >= WISH.min ? 'green' : 'slate'}>🙋 {wish.length}/{WISH.min} wünschen es sich</Badge><span className="text-xs text-slate-300">{worksPlain(wish.length, WISH.min)}</span></div>
            {wish.length > 0 && <div className="mt-2 flex flex-wrap gap-3">{wish.map(({ emp, reasons }) => <span key={emp.id} className="flex items-center gap-1.5 text-xs text-slate-300"><Avatar name={emp.name} size={30} age={emp.age} exhaustion={emp.exhaustion} morale={emp.morale} /><span>{emp.name}<br /><span className="text-slate-500">{reasons.join(', ')}</span></span></span>)}</div>}
            <p className="mt-1.5 text-[11px] text-slate-500">Ein Betriebsrat entsteht nicht aus heiterem Himmel: Erst wenn mehrere Beschäftigte wegen Dauer-Müdigkeit, schlechter Stimmung oder Überstunden unzufrieden sind, kommt der Wunsch auf.</p>
          </div>}
          {w.status === 'WAHL' && <div className="mb-2 rounded-lg bg-sky-950/40 p-2 text-xs text-sky-200">🗳 Der Wahltermin steht im Kalender (Tag {(w.electionDay ?? 0) + 1}). {w.supported ? 'Du unterstützt die Wahl.' : 'Du kannst den Wahlvorstand unterstützen.'}</div>}
          {w.status === 'AKTIV' && <div className="mb-2"><div className="text-xs text-slate-400">Mitglieder (genießen Kündigungsschutz – ein Rauswurf kostet dich viel Ruf und Geld)</div><div className="mt-1 flex flex-wrap gap-3">{members.map((id) => { const e = s.employees.find((x) => x.id === id); return e ? <span key={id} className="flex items-center gap-1.5 text-xs"><Avatar name={e.name} size={32} age={e.age} exhaustion={e.exhaustion} morale={e.morale} />{e.name}</span> : null; })}</div></div>}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {worksActions(s).map((a) => (
              <div key={a.id} className="subcard p-2.5 text-sm"><div className="font-medium">{a.label}</div><div className="text-xs text-slate-400">{a.hint}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2"><Btn size="sm" disabled={!a.enabled} onClick={() => { const r = s.worksAction(a.id); setBrMsg(r.message); useUiStore.getState().flash(r.message, r.ok ? 'green' : 'amber'); }}>{a.cost ? `${eur(a.cost)} · ` : ''}Durchführen</Btn>{!a.enabled && a.reason && <span className="text-[0.6875rem] text-amber-300">{a.reason}</span>}</div></div>
            ))}
          </div>
          {brMsg && <div role="status" className="mt-2 text-xs text-emerald-300">{brMsg}</div>}
          {activeAgreements(s).length > 0 && <div className="mt-3"><div className="text-xs text-slate-400">Aktive Vereinbarungen</div><ul className="mt-1 space-y-0.5 text-sm">{activeAgreements(s).map((a, i) => <li key={i}>📝 {a.text} <span className="text-xs text-slate-500">(seit Tag {a.day}, bis Tag {a.until})</span></li>)}</ul></div>}
          <div className="mt-3"><div className="text-xs text-slate-400">Entscheidungs-Historie</div>{w.history.length ? <ul className="mt-1 space-y-0.5 text-xs text-slate-300">{w.history.slice(0, 8).map((h, i) => <li key={i}><span className="text-slate-500">Tag {h.day}:</span> {h.text}</li>)}</ul> : <div className="text-xs text-slate-500">Noch keine Beschlüsse.</div>}</div>
          <div className="mt-2 text-xs text-slate-500">Wirkung: Kündigungen ×{WORKS.quitFactor}, Streikrisiko sinkt, Kündigungen kosten Abfindung. <button className="text-sky-400 underline" onClick={() => setTab('comms')}>📨 Nachrichten</button></div>
        </Card>}
        {!s.boss && <Card title="💰 Firmenwert & Verkauf" subtitle="Strategischer Exit – beendet das Spiel mit Endbilanz." className="lg:col-span-2">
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
        </Card>}
      </div>
    </div>
  );
}
