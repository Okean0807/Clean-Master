import { tr } from '../i18n';
import LadderCard from './LadderCard';
import { EmpBadges } from './EmpBadges';
import NumInput from './NumInput';
import { empSprite } from './Sprite';
/** v1.22 Mitarbeiter-Seite: Eignung für Aufgaben, Empfehlung, Gespräch, Gehalt, Prämie, Beförderung, Anleitung. */
import { useMemo, useState } from 'react';
import { stageOf, tabVisible } from '../engine/guide';
import { useSettingsStore } from '../store/useSettingsStore';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { SearchBar, FrustChip } from './Dynamics';
import { useStaffUi, type StaffFilter } from '../store/useStaffUi';
import { Avatar } from './Visuals';
import { SkillChips } from './SkillPanel';
import { StationLine } from './MarketNews';
import { Badge, Bar, Btn, Card, eur, type Tone } from './ui';
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { NEGATIVE_TRAITS } from '../engine/applicantGenerator';
import { bossLeft } from '../engine/hardcore';
import { CAREER, ROLE_INFO, ROLE_LIST, raiseDue, roleReqs, wageGap } from '../engine/career';
import TaskPicker from './TaskPicker';
import { AssignedJobs } from './AssignPicker';
import { HUB, TALK_INFO, assignCheck, bonusCheck, canMentor, fitFor, hubTasks, maxMentees, menteesOf, moodText, raisePreview, rankFor, recommend, relationsOf, talkCheck, type Fit, type TalkTopic } from '../engine/staffHub';
import { workingNow } from '../engine/crew';
import { absenceOf } from '../engine/staffOps';
import { ContractPanel, DevelopExtras, DisciplinePanel, TeamPanel, type Run } from './StaffOpsPanels';
import { AppSelect } from './AppSelect';

const FIT_TONE: Record<Fit['level'], Tone> = { GUT: 'green', OK: 'sky', SCHWACH: 'amber', BLOCKIERT: 'red' };
const FILTERS: { id: StaffFilter; label: string }[] = [{ id: 'ALL', label: 'Alle' }, { id: 'FIT', label: 'Passend' }, { id: 'FREE', label: 'Frei' }, { id: 'TIRED', label: 'Erschöpft' }, { id: 'WISH', label: 'Wünsche' }];

function Actions({ emp }: { emp: Employee }) {
  const s = useGameStore() as unknown as GameData & Record<string, (...a: never[]) => { message: string }>;
  const act = s as unknown as { talkToStaff: (id: string, t: TalkTopic) => { message: string }; giveRaise: (id: string, a?: number) => { message: string }; payBonus: (id: string, a: number) => { message: string }; setStaffRole: (id: string, r: Employee['role'] | null) => { message: string }; assignMentor: (id: string, m: string | null) => { message: string } };
  const [msg, setMsg] = useState(''); const [raise, setRaise] = useState(0.5); const [bonus, setBonus] = useState(100); const [tab, setTab] = useState<'talk' | 'develop' | 'contract' | 'discipline' | 'team'>('talk');
  const staffOp = useGameStore((x) => x.staffOp); const run: Run = (op, ...a) => setMsg(staffOp(op, ...a).message);
  const TABS: { id: typeof tab; label: string }[] = [{ id: 'talk', label: '💬 Gespräch & Geld' }, { id: 'contract', label: '📑 Vertrag & Zeit' }, { id: 'develop', label: '🎓 Entwickeln' }, { id: 'discipline', label: '⚖️ Disziplin' }, { id: 'team', label: '👥 Team' }];
  const crew = emp.employmentType !== 'INHABER'; const first = emp.name.split(' ')[0];
  const rp = raisePreview(s, emp, raise); const bErr = bonusCheck(s, emp, bonus); const gap = wageGap(emp);
  const mentees = menteesOf(s, emp.id); const mentor = emp.mentorId ? s.employees.find((x) => x.id === emp.mentorId) : undefined;
  const rels = relationsOf(s, emp.id).slice(0, 4);
  return (
    <div className="mt-3 space-y-3 border-t border-slate-800 pt-3 text-xs" data-testid={`actions-${emp.id}`}>
      <p className="text-slate-300">{`${tr('Stimmung')}: ${first} ${tr('ist')} ${moodText(emp).split(', ').map((x) => tr(x)).join(', ')}.${absenceOf(s, emp) ? ` (${tr('gerade abwesend')})` : ''}${emp.leavesDay !== undefined ? ` ${tr('Endet am Tag {n}.').replace('{n}', String(emp.leavesDay + 1))}` : ''}`}</p>
      {crew && <AssignedJobs empId={emp.id} />}
      {crew && <div className="flex flex-wrap gap-1" role="tablist" aria-label="Bereiche">{TABS.map((x) => <button key={x.id} role="tab" aria-selected={tab === x.id} data-testid={`tab-${x.id}`} onClick={() => setTab(x.id)} className={`rounded-full px-2.5 py-1 ring-1 ${tab === x.id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{x.label}</button>)}</div>}
      {crew && tab === 'talk' && <section aria-label="Gespräch">
        <b className="text-slate-100">💬 Sprechen</b>
        <div className="mt-1 flex flex-wrap gap-1.5">{(Object.keys(TALK_INFO) as TalkTopic[]).map((k) => { const err = talkCheck(s, emp, k); return <Btn key={k} size="sm" tone="ghost" disabled={!!err} title={err ?? TALK_INFO[k].plain} data-testid={`talk-${k}`} onClick={() => setMsg(act.talkToStaff(emp.id, k).message)}>{TALK_INFO[k].icon} {TALK_INFO[k].label}</Btn>; })}</div>
      </section>}
      {crew && tab === 'talk' && <section aria-label="Gehalt" data-testid="raise-box">
        <b className="text-slate-100">💶 Gehalt erhöhen</b> <span className="text-slate-400">jetzt {emp.hourlyGross.toFixed(2)} €/h{gap >= 0.1 ? ` · Fachprämie offen ${gap.toFixed(2)} €/h` : ''}</span>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">+ <NumInput value={raise} onChange={(n) => setRaise(Math.round(n * 10) / 10)} className="field !w-20 !py-1" aria-label="Erhöhung in Euro pro Stunde" data-testid="raise-input" /> €/h</label>
          <Btn size="sm" tone={raiseDue(emp) ? 'primary' : 'ghost'} disabled={!!rp.error} onClick={() => setMsg(act.giveRaise(emp.id, raise).message)} data-testid="raise-go">{tr('Erhöhen ({n} € Gebühr)').replace('{n}', String(CAREER.raiseFee))}</Btn>
          {gap >= 0.1 && <Btn size="sm" tone="ghost" onClick={() => setRaise(Math.min(3, Math.round(gap * 10) / 10 || 0.1))}>Fachprämie ({gap.toFixed(2)})</Btn>}
        </div>
        <p className="mt-1 text-slate-400">{rp.error ?? `Neu ${rp.newRate.toFixed(2)} €/h · ca. +${eur(rp.monthlyDelta)}/Monat inkl. Abgaben.`}</p>
        {rp.notes.map((n) => <p key={n} className="text-slate-500">• {n}</p>)}
      </section>}
      {crew && tab === 'talk' && <section aria-label="Prämie" data-testid="bonus-box">
        <b className="text-slate-100">🎁 Prämie zahlen</b> <span className="text-slate-400">einmalig, Journal „HR“{s.boss ? ` · Bereichsbudget frei ${eur(bossLeft(s))}` : ''}</span>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {[50, 100, 250].map((v) => <Btn key={v} size="sm" tone={bonus === v ? 'primary' : 'ghost'} onClick={() => setBonus(v)}>{v} €</Btn>)}
          <NumInput value={bonus} onChange={(n) => setBonus(Math.round(n))} className="field !w-24 !py-1" aria-label="Prämie in Euro" data-testid="bonus-input" />
          <Btn size="sm" disabled={!!bErr} onClick={() => setMsg(act.payBonus(emp.id, bonus).message)} data-testid="bonus-go">Auszahlen</Btn>
        </div>
        {bErr && <p className="mt-1 text-rose-300">{bErr}</p>}
      </section>}
      {crew && tab === 'contract' && <ContractPanel emp={emp} run={run} />}
      {crew && tab === 'develop' && <DevelopExtras emp={emp} run={run} />}
      {crew && tab === 'discipline' && <DisciplinePanel emp={emp} run={run} />}
      {crew && tab === 'team' && <TeamPanel emp={emp} run={run} />}
      {crew && tab === 'develop' && <section aria-label="Beförderung" data-testid="promote-box">
        <LadderCard emp={emp} />
        <b className="mt-2 block text-slate-100">⬆️ Befördern</b>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-3">
          {ROLE_LIST.map((r) => { const req = roleReqs(emp, r); const on = emp.role === r; return (
            <button key={r} disabled={!on && req.length > 0} onClick={() => setMsg(act.setStaffRole(emp.id, on ? null : r).message)} data-testid={`promote-${r}`} className={`rounded-lg p-2 text-left ring-1 disabled:opacity-50 ${on ? 'bg-amber-900/40 ring-amber-500' : 'bg-slate-900 ring-slate-700'}`}>
              <b className="text-slate-100">{ROLE_INFO[r].icon} {ROLE_INFO[r].label}</b>
              <div className="text-slate-400">{ROLE_INFO[r].effects[0]} · +{ROLE_INFO[r].premium.toFixed(2)} €/h</div>
              <div className={on ? 'text-amber-300' : req.length ? 'text-rose-300' : 'text-emerald-300'}>{on ? 'aktiv – antippen zum Abgeben' : req.length ? req[0] : `bereit · ${CAREER.roleFee} €`}</div>
            </button>); })}
        </div>
        {emp.role !== 'FOREMAN' && emp.employmentType !== 'INHABER' && <Btn size="sm" tone="ghost" className="mt-1.5" onClick={() => setMsg(act.setStaffRole(emp.id, 'FOREMAN').message)} data-testid="promote-vorarbeiter">Zum Vorarbeiter befördern (Rolle)</Btn>}
      </section>}
      {crew && tab === 'develop' && <section aria-label="Anleitung" data-testid="assign-box">
        <b className="text-slate-100">🎓 Anleitung & Unterstellung</b>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <label className="flex w-full min-w-0 items-center gap-1 text-slate-300 sm:w-auto">Unter:
            <AppSelect className="field !w-full min-w-0 !py-1 sm:!w-auto" value={emp.mentorId ?? ''} data-testid="mentor-select" onChange={(e) => setMsg(act.assignMentor(emp.id, e.target.value || null).message)}>
              <option value="">– keine –</option>
              {s.employees.filter((m) => m.id !== emp.id && m.employmentType !== 'INHABER').map((m) => { const err = canMentor(m) ?? assignCheck(s, emp.id, m.id); return <option key={m.id} value={m.id} disabled={!!err && m.id !== emp.mentorId}>{m.name}{err ? ' ✕' : ''}</option>; })}
            </AppSelect>
          </label>
          {s.employees.some((m) => m.id !== emp.id && m.employmentType !== 'INHABER' && canMentor(m)) && <span className="text-slate-500">✕ = noch nicht möglich (Senior/Brigadier oder Spezialist nötig, Platz frei)</span>}
          {mentor && <Badge tone="violet">🎓 {mentor.name.split(' ')[0]}</Badge>}
        </div>
        {(canMentor(emp) === null) && <p className="mt-1 text-slate-300">Betreut {mentees.length}/{maxMentees(emp)}: {mentees.length ? mentees.map((m) => m.name.split(' ')[0]).join(', ') : 'niemanden'}. Qualität +1 in gemeinsamen Schichten, Lernzuwachs wöchentlich.</p>}
        {rels.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{rels.map((r) => <Badge key={r.other.id} tone={r.bond >= 40 ? 'green' : r.bond <= -40 ? 'red' : 'slate'} title={`Bindung ${Math.round(r.bond)}`}>{r.bond >= 40 ? '🤝' : r.bond <= -40 ? '⚡' : '·'} {r.other.name.split(' ')[0]}: {r.label}</Badge>)}</div>}
      </section>}
      {msg && <p className="text-emerald-300" role="status" data-testid="staff-msg">{msg}</p>}
    </div>
  );
}

export default function MitarbeiterView() {
  const s = useGameStore() as unknown as GameData;
  const guidance = useSettingsStore((x) => x.guidance);
  const reassign = useGameStore((x) => x.reassignContract);
  const { task, setTask, filter, setFilter, open, setOpen } = useStaffUi();
  const tasks = useMemo(() => hubTasks(s), [s.contracts, s.offers]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = tasks.find((t) => t.id === task) ?? null;
  const [msg, setMsg] = useState(''); const [q, setQ] = useState('');
  const rec = cur ? recommend(s, cur.offer, { contractId: cur.contractId }) : null;
  const ranked = cur ? rankFor(s, cur.offer, { contractId: cur.contractId }) : s.employees.filter((e) => e.employmentType !== 'INHABER').map((emp) => ({ emp, fit: null as Fit | null }));
  const fits = new Map(ranked.map((r) => [r.emp.id, r.fit]));
  const list = ranked.map((r) => r.emp).filter((e) => {
    const f = fits.get(e.id) ?? null;
    if (filter === 'FIT') return !!f && !f.blocked && f.score >= 55;
    if (filter === 'FREE') return !workingNow(s, e.id) && !(f?.busy);
    if (filter === 'TIRED') return e.exhaustion >= 45;
    if (filter === 'WISH' && !(!!e.raiseWish || !!e.leaveWish || (e.grievance ?? 0) >= 3)) return false;
    const needle = q.trim().toLowerCase(); if (needle && !`${e.name} ${e.role ?? ''} ${e.employmentType} ${e.traits.filter((t) => e.revealedTraits.includes(t)).join(' ')}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const founder = s.employees.find((e) => e.id === 'founder');
  const setUi = useUiStore.getState;
  return (
    <div className="space-y-4" data-testid="mitarbeiter-view">
      <Card title="👥 Wer passt zu welcher Aufgabe?" subtitle="Wähle einen Auftrag – die Karten zeigen Eignung, Gründe und Warnungen aus Erfahrung, Neigung, Erschöpfung und Belegung.">
        <label className="block text-xs text-slate-400">Aufgabe
          <TaskPicker tasks={tasks} value={task} onChange={setTask} />
        </label>
        {cur && rec && (
          <div className="mt-3 rounded-lg bg-emerald-950/40 p-2.5 text-sm ring-1 ring-emerald-800" data-testid="staff-reco">
            <b className="text-emerald-300">⭐ Empfehlung</b>
            <p className="mt-0.5 text-slate-200">{rec.text}</p>
            {rec.alt && <p className="text-xs text-slate-400">Alternative: {rec.alt.emp.name} ({rec.alt.fit.score} %).</p>}
            {cur.contractId && rec.best && s.contracts.find((c) => c.id === cur.contractId)?.assignedEmployeeId !== rec.best.emp.id && (
              <Btn size="sm" className="mt-2" data-testid="reco-assign" onClick={() => setMsg(reassign(cur.contractId!, rec.best!.emp.id).message)}>{rec.best.emp.name.split(' ')[0]} einteilen</Btn>
            )}
          </div>
        )}
        {msg && <p className="mt-2 text-xs text-emerald-300" role="status">{msg}</p>}
        {founder && <p className="mt-2 text-xs text-slate-400" data-testid="staff-owner-note">👤 Inhaber: {founder.name} – nicht in der Zählung der Angestellten ({ranked.length}).</p>}
        <div className="mt-3"><SearchBar value={q} onChange={setQ} placeholder="Mitarbeiter suchen (Name, Rolle, Vertrag)" testid="staff-search" count={list.length} total={ranked.length} /></div>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter">
          {FILTERS.map((f) => <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`rounded-full px-3 py-1 text-xs ring-1 ${filter === f.id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{f.label}</button>)}
        </div>
      </Card>
      {list.length === 0 && <Card><p className="text-sm text-slate-400">Keine Person für diesen Filter. {s.employees.filter((e) => e.employmentType !== 'INHABER').length === 0 ? 'Noch niemand im Team.' : ''}</p>{s.employees.filter((e) => e.employmentType !== 'INHABER').length === 0 && (tabVisible('staff', stageOf(s.day, guidance)) ? <Btn size="sm" className="mt-2" data-testid="to-applicants" onClick={() => setUi().setTab('staff')}>Zu Bewerbungen</Btn> : <p className="mt-2 text-xs text-slate-500">Sobald du Personal einstellst, erscheinen hier alle Kadermaßnahmen (Gespräche, Gehalt, Kurse, Verträge …). Bewerber findest du ab Tag 2 im Personal-Tab.</p>)}</Card>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {list.map((e) => {
          const f = fits.get(e.id) ?? null; const isOpen = open === e.id; const mine = cur?.contractId && s.contracts.find((c) => c.id === cur.contractId)?.assignedEmployeeId === e.id;
          return (
            <section key={e.id} className="card min-w-0 p-3" data-testid={`staff-card-${e.id}`}>
              <div className="flex items-start gap-3">
                <Avatar role={empSprite(e)} gender={e.gender} name={e.name} size={52} age={e.age} exhaustion={e.exhaustion} morale={e.morale} revealed={e.revealedTraits.filter((t) => NEGATIVE_TRAITS.has(t))} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5"><b className="truncate text-slate-100">{e.name}</b>{e.role && <Badge tone="amber">{ROLE_INFO[e.role].icon}</Badge>}{workingNow(s, e.id) && <Badge tone="sky">im Einsatz</Badge>}{f && <Badge tone={FIT_TONE[f.level]} title="Eignung für die gewählte Aufgabe">{f.level === 'BLOCKIERT' ? '⛔ nicht möglich' : `Eignung ${f.score} %`}</Badge>}{mine && <Badge tone="green">📌 eingeteilt</Badge>}{absenceOf(s, e) && <Badge tone="amber">abwesend</Badge>}{e.leavesDay !== undefined && <Badge tone="red">endet Tag {e.leavesDay + 1}</Badge>}{e.leaveWish && <Badge tone="amber">🏖 Urlaubswunsch</Badge>}{e.discipline?.some((d) => d.kind === 'ABMAHNUNG' && d.valid) && <Badge tone="red">Abmahnung</Badge>}</div>
                  <div className="mt-1"><EmpBadges e={e} day={s.day} /></div>
                  <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-400">
                    <Bar value={100 - e.exhaustion} tone={e.exhaustion >= 70 ? 'rose' : e.exhaustion >= 45 ? 'amber' : 'emerald'} label="Frische" tip="Gegenstück zur Erschöpfung: Je niedriger, desto langsamer und fehleranfälliger arbeitet die Person. Ruhetage und Gespräche erholen." right={`${Math.round(100 - e.exhaustion)} %`} />
                    <Bar value={e.morale} tone={e.morale < 40 ? 'rose' : 'sky'} label="Moral" tip="Stimmung der Person. Niedrige Moral senkt Qualität und Treue und führt zu Kündigungen. Lob, Prämien und faire Einteilung heben sie." right={`${Math.round(e.morale)} %`} />
                  </div>
                </div>
              </div>
              {e.history && e.history.length > 0 && <StationLine history={e.history} />}
              <SkillChips emp={e} />
              <FrustChip emp={e} day={s.day} />
              {f && (f.reasons.length > 0 || f.warns.length > 0) && (
                <ul className="mt-2 space-y-0.5 text-xs" data-testid="fit-reasons">
                  {f.reasons.slice(0, 4).map((r) => <li key={r} className="text-emerald-300">{r}</li>)}
                  {f.warns.slice(0, 3).map((r) => <li key={r} className="text-rose-300">⚠ {r}</li>)}
                </ul>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {cur?.contractId && !mine && f && !f.blocked && <Btn size="sm" tone="ghost" onClick={() => setMsg(reassign(cur.contractId!, e.id).message)} data-testid={`assign-${e.id}`}>Für diesen Vertrag einteilen</Btn>}
                <Btn size="sm" tone="ghost" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : e.id)} data-testid={`open-${e.id}`}>{isOpen ? 'Zuklappen' : 'Verwalten & sprechen'}</Btn>
              </div>
              {isOpen && <Actions emp={e} />}
            </section>
          );
        })}
      </div>
      {founder && cur && <p className="text-xs text-slate-500">Du selbst (Gründer) passt mit {fitFor(s, founder, cur.offer, { contractId: cur.contractId }).score} % – Aufträge laufen aber über dein Team.</p>}
    </div>
  );
}
