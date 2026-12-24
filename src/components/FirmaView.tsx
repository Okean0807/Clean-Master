import { trN } from '../i18n';
import { QUALS, qualOf } from '../engine/qualification';
import { BossPanel } from './ModeCard';
import { PeerCard, RetroCard } from './Dynamics';
import { STYLE_INFO } from '../engine/style';
import { useState } from 'react';
import SteuerCard from './SteuerCard';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { worksWishers, WISH, eligibility, validMembers, worksMonthlyCost, worksActions, activeAgreements, meetingActive, WORKS } from '../engine/betriebsrat';
import { stageOf } from '../engine/stage';
import { SkillPanel } from './SkillPanel';
import { useSettingsStore } from '../store/useSettingsStore';
import { Avatar } from './Visuals';
import { CertBadges } from './Certs';
import FaceEditor from './FaceEditor';
import { worksPlain } from '../engine/plain';
import { Badge, Bar, Btn, Card, Empty, PageHeader, Stat, Term, eur } from './ui';
import type { GameData } from '../types/state';
import { normalizeFace } from '../engine/people';

export default function FirmaView() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const setTab = useUiStore((u) => u.setTab);
  const [edit, setEdit] = useState(false);
  const [brMsg, setBrMsg] = useState('');
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance));
  const setup = s.setup; const name = setup?.founderName ?? 'Gründer';
  const face = normalizeFace(s.founderFace, name, 34);
  const el = eligibility(s); const w = s.works; const wish = worksWishers(s);
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const byType = (t: string) => staff.filter((e) => e.employmentType === t).length;
  const certs = Array.from(new Set(s.employees.flatMap((e) => e.certificates)));
  const members = validMembers(s);
  return (
    <div>
      <PageHeader title="🏢 Meine Firma" hint="Profil, Privatleben des Gründers, Team-Überblick und Betriebsrat. Geld und Verkauf findest du in Finanzen.">{setup?.companyName ?? 'Reinigungsbetrieb'} · Tag {s.day + 1}</PageHeader>
      {s.sold && <Card tone="green" title="🏁 Firma verkauft">{s.sold.text}</Card>}
      {s.boss && <div className="mb-4 space-y-4"><BossPanel /><PeerCard /></div>}
      <div className="mb-4 space-y-2">{s.style && !s.boss && <p className="text-xs"><Badge tone="violet" title={STYLE_INFO[s.style.id].short}>{STYLE_INFO[s.style.id].icon} Führungsstil: {STYLE_INFO[s.style.id].label}</Badge></p>}<RetroCard /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="👤 Profil" right={<Btn size="sm" tone="ghost" onClick={() => setEdit(!edit)}>{edit ? 'Fertig' : 'Aussehen ändern'}</Btn>}>
          {edit ? <FaceEditor name={name} face={s.founderFace} onChange={s.setFounderFace} /> : (
            <div className="flex items-center gap-3"><Avatar name={name} face={face} neutral size={72} age={34} personRole="OWNER" /><div><div className="text-lg font-semibold">{name}</div><div className="text-sm text-slate-400">Inhaber · {setup?.companyName}</div><div className="mt-1 flex flex-wrap gap-1"><Badge tone="sky">⭐ Ruf {Math.round(s.reputation)} %</Badge><Badge>{trN(s.contracts.length, 'Verträge')}</Badge><Badge>{trN(staff.length, 'Personen')}</Badge></div></div></div>
          )}
          {setup && !edit && (() => { const q = QUALS[qualOf(setup)]; const fe = s.employees.find((e) => e.id === 'founder'); return (
            <div className="mt-2 rounded-lg bg-slate-950/60 p-2 text-xs ring-1 ring-slate-800" data-testid="founder-qual">
              <b className="text-slate-100">{q.icon} Qualifikation: {q.label}</b>
              <div className="mt-1 flex flex-wrap gap-1">{(fe?.certificates ?? q.certs).map((c) => <Badge key={c} tone="green" title={`Zertifikat ${c}: schaltet passende Aufträge frei und stärkt Gebote.`}>{c}</Badge>)}{q.repDelta !== 0 && <Badge tone={q.repDelta > 0 ? 'green' : 'amber'} title="Start-Ruf gegenüber dem Normalwert.">Start-Ruf {q.repDelta > 0 ? '+' : ''}{q.repDelta}</Badge>}{q.statBonus > 0 && <Badge tone="sky" title="Alle Basiswerte des Gründers zu Beginn.">Werte +{q.statBonus}</Badge>}</div>
              <ul className="mt-1 space-y-0.5">{q.pros.map((x) => <li key={x} className="text-emerald-300">＋ {x}</li>)}{q.cons.map((x) => <li key={x} className="text-rose-300">－ {x}</li>)}</ul>
              {qualOf(setup) === 'OHNE' && <p className="mt-1 text-slate-400">Tipp: Kurse im Bereich Mitarbeiter → Weiterbildung holen Zertifikate nach.</p>}
            </div>); })()}
          {s.employees.find((e) => e.id === 'founder') && !edit && <SkillPanel emp={s.employees.find((e) => e.id === 'founder')!} />}
        </Card>
        {!s.boss && <Card title="🏠 Gründer-Privatleben" subtitle="Mehr Entnahme = weniger Stress, aber weniger Kasse.">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1 flex justify-between text-sm"><span><Term k="Privatentnahme" /></span><b>{eur(s.founder.monthlyPersonalDraw)}</b></div>
                <input aria-label="Privatentnahme" type="range" min={1100} max={2400} step={50} value={s.founder.monthlyPersonalDraw} onChange={(e) => s.setDraw(+e.target.value)} className="h-8 w-full accent-emerald-500" />
                <div className="text-xs text-slate-500">Unter 1.500 € steigt der Stress, über 2.000 € sinkt er.</div>
              </div>
              <Bar label="Stress" right={`${Math.round(s.founder.stressLevel)} %`} value={s.founder.stressLevel} tone={s.founder.stressLevel > 70 ? 'red' : s.founder.stressLevel > 40 ? 'amber' : 'green'} />
              <Bar label="Familie" right={`${Math.round(s.founder.familyHappiness)} %`} value={s.founder.familyHappiness} tone="sky" />
            </div>
          </Card>}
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
          {activeAgreements(s).length > 0 && <div className="mt-3"><div className="text-xs text-slate-400">Aktive Vereinbarungen</div><ul className="mt-1 space-y-0.5 text-sm">{activeAgreements(s).map((a, i) => <li key={i}>📝 {a.text} <span className="text-xs text-slate-500">(seit Tag {a.day + 1}, bis Tag {a.until + 1})</span></li>)}</ul></div>}
          <div className="mt-3"><div className="text-xs text-slate-400">Entscheidungs-Historie</div>{w.history.length ? <ul className="mt-1 space-y-0.5 text-xs text-slate-300">{w.history.slice(0, 8).map((h, i) => <li key={i}><span className="text-slate-500">Tag {h.day + 1}:</span> {h.text}</li>)}</ul> : <div className="text-xs text-slate-500">Noch keine Beschlüsse.</div>}</div>
          <div className="mt-2 text-xs text-slate-500">Wirkung: Kündigungen ×{WORKS.quitFactor}, Streikrisiko sinkt, Kündigungen kosten Abfindung. <button className="text-sky-400 underline" onClick={() => setTab('comms')}>📨 Nachrichten</button></div>
        </Card>}
      </div>
    </div>
  );
}
