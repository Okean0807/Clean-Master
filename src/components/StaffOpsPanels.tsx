import { trN } from '../i18n';
import { tr, numLocale, nf } from '../i18n';
import NumInput from './NumInput';
import { Sprite } from './Sprite';
/** v1.23: Panels der Mitarbeiter-Karte – Entwickeln, Vertrag & Zeit, Disziplin & Trennung, Team & Feedback. */
import { useState } from 'react';
import { notify } from '../store/notify';
import { useGameStore } from '../store/useGameStore';
import { Badge, Btn } from './ui';
import { confirmThen } from './ConfirmModal';
import type { Employee, SkillId } from '../types/game';
import type { GameData } from '../types/state';
import { SKILLS, SKILL_INFO, ceilXp, ensureSkills } from '../engine/skills';
import { COURSES, TRAIN_HOURS_PER_DAY, bestStart, courseSpanLabel, trainingConflicts } from '../engine/training';
import { absenceOf, abmahnungen, conflictsOf, courseOptions, employmentPreview, evidence, goalCheck, homeContract, isApart, leaveCheck, licenseCheck, noticeDays, OPS, pairCheck, REASON_LABEL, severance, STANCE_LABEL, terminationOptions, type AbmahnReason, type EmpType, type StaffOpName, type StaffOpArgs } from '../engine/staffOps';
import { canMentor } from '../engine/staffHub';
import { workingNow } from '../engine/crew';
import { AppSelect } from './AppSelect';

export type Run = <K extends StaffOpName>(op: K, ...args: StaffOpArgs<K>) => void;
const eur = (n: number) => `${Math.round(n).toLocaleString(numLocale())} €`;
const H = ({ children }: { children: React.ReactNode }) => <b className="text-slate-100">{children}</b>;
const Sec = ({ label, testid, children }: { label: string; testid?: string; children: React.ReactNode }) => <section aria-label={label} data-testid={testid} className="space-y-1">{children}</section>;

/** 🎓 Entwickeln: Kurs, Hospitation, Entwicklungsziel, Führerschein. */
export function DevelopExtras({ emp, run }: { emp: Employee; run: Run }) {
  const s = useGameStore() as unknown as GameData; const [skill, setSkill] = useState<SkillId>('HYGIENE'); const [mentor, setMentor] = useState(''); const [days, setDays] = useState(14);
  const opts = courseOptions(s, emp); const mentors = s.employees.filter((m) => m.id !== emp.id && m.employmentType !== 'INHABER' && canMentor(m) === null);
  const sk = ensureSkills(emp); const gErr = goalCheck(s, emp.id, skill, days); const pErr = mentor ? pairCheck(s, emp.id, mentor) : 'Mentor wählen.'; const lErr = licenseCheck(s, emp.id);
  const goal = emp.goal; const pair = emp.pairWith;
  return (
    <>
      <Sec label="Weiterbilden" testid="course-box">
        <H>🎓 Weiterbilden lassen</H>
        <div className="flex flex-wrap gap-1.5">{opts.length === 0 ? <span className="text-slate-400">Alle Zertifikate vorhanden.</span> : opts.map((o) => <Btn key={o.id} size="sm" tone="ghost" disabled={!!o.err} title={o.err ?? `${o.days} Tage · ${COURSES[o.id].label}`} data-testid={`course-${o.id}`} onClick={() => { const c = COURSES[o.id]; const start = bestStart(s, emp.id, c.days); const clash = trainingConflicts(s, emp.id, start, c.days); const names = [...new Set(clash.map((x) => x.title))];
          confirmThen({ title: `🎓 ${tr(c.label)} – ${emp.name}`, cost: eur(c.cost), okLabel: tr('Kurs buchen'),
            lines: [`${tr('Zeitraum')}: ${courseSpanLabel(start, c.days)}`, `${tr('Kasse')}: ${eur(s.cash)} → ${eur(s.cash - c.cost)}`],
            effects: [`${emp.name.split(' ')[0]} ${tr('fällt an den Kurstagen aus')} (${c.days} ${tr('Tag(e)')}, ${c.days * TRAIN_HOURS_PER_DAY} ${tr('bezahlte Std.')}).`, clash.length ? `⚠ ${tr('Betroffene Einsätze')}: ${names.slice(0, 3).join(', ') || clash.length}` : tr('Kein Einsatz betroffen.'), tr('Rückgängig: bis zur nächsten Aktion / zum Tageswechsel.')] },
            () => { const r = useGameStore.getState().bookCourse(emp.id, o.id, start); notify(r.message, r.ok); }); }}>{COURSES[o.id].icon} {o.label} · {eur(o.cost)} · {o.days} T</Btn>)}</div>
        <p className="text-slate-500">Frühester freier Starttermin; während des Kurses fällt die Person aus. Kurs bringt Zertifikat, XP und erkennt Anlagen.</p>
      </Sec>
      <Sec label="Hospitation" testid="pair-box">
        <H>🤝 Einarbeitung / Hospitation</H>
        {pair && s.day <= pair.until ? <p className="text-violet-300">Läuft bei {s.employees.find((x) => x.id === pair.mentorId)?.name ?? '–'} bis Tag {pair.until + 1}.</p> : (
          <div className="flex flex-wrap items-center gap-2">
            <AppSelect className="field !w-full min-w-0 !py-1 sm:!w-auto" value={mentor} onChange={(e) => setMentor(e.target.value)} data-testid="pair-select" aria-label="Mentor"><option value="">– Mentor –</option>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</AppSelect>
            <AppSelect className="field !w-auto !py-1" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Tage">{[5, 7, 14].map((d) => <option key={d} value={d}>{trN(d, 'Tage')}</option>)}</AppSelect>
            <Btn size="sm" tone="ghost" disabled={!!pErr} title={pErr ?? ''} data-testid="pair-go" onClick={() => run('pair', emp.id, mentor, days)}>Starten</Btn>
          </div>)}
        <p className="text-slate-500">{pErr && !pair ? pErr : 'XP ×1,5 und Qualität +1,5 in gemeinsamen Schichten, Einsätze ~4 % länger.'}</p>
      </Sec>
      <Sec label="Entwicklungsziel" testid="goal-box">
        <H>🎯 Entwicklungsziel</H>
        {goal && s.day <= goal.until ? <p className="text-sky-300">{SKILL_INFO[goal.skill].icon} {SKILL_INFO[goal.skill].label}: +{Math.round((sk.xp[goal.skill] ?? 0) - goal.xp0)} / {goal.target} XP bis Tag {goal.until + 1}.</p> : (
          <div className="flex flex-wrap items-center gap-2">
            <AppSelect className="field !w-auto !py-1" value={skill} onChange={(e) => setSkill(e.target.value as SkillId)} data-testid="goal-skill" aria-label="Bereich">{SKILLS.map((id) => <option key={id} value={id}>{SKILL_INFO[id].icon} {SKILL_INFO[id].label} ({Math.round(sk.xp[id])}/{Math.round(ceilXp(sk.apt[id]))})</option>)}</AppSelect>
            <AppSelect className="field !w-auto !py-1" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Zeitraum">{[14, 28].map((d) => <option key={d} value={d}>{trN(d, 'Tage')}</option>)}</AppSelect>
            <Btn size="sm" tone="ghost" disabled={!!gErr} title={gErr ?? ''} data-testid="goal-go" onClick={() => run('goal', emp.id, skill, days)}>Ziel setzen</Btn>
          </div>)}
        <p className="text-slate-500">{gErr && !(goal && s.day <= goal.until) ? gErr : '+25 % Lernen im Bereich; nach Ablauf Bilanz: erreicht → Moral/Treue ↑, verfehlt → leichte Enttäuschung.'}</p>
      </Sec>
      {!emp.hasDrivingLicense && <Sec label="Führerschein" testid="license-box">
        <H>🚗 Führerschein-Zuschuss</H>
        <div className="flex flex-wrap items-center gap-2"><Btn size="sm" tone="ghost" disabled={!!lErr} title={lErr ?? ''} data-testid="license-go" onClick={() => run('license', emp.id)}>{eur(OPS.licenseCost)} zahlen</Btn><span className="text-slate-500">{emp.licensePending !== undefined ? `Prüfung ca. Tag ${emp.licensePending + 1}.` : lErr ?? `Schein nach ~${OPS.licenseDays} Tagen, Treue +8.`}</span></div>
      </Sec>}
    </>
  );
}

/** 📑 Vertrag & Zeit: Vertragsart, Kontingent, Urlaub, Stammobjekt, Benefits. */
export function ContractPanel({ emp, run }: { emp: Employee; run: Run }) {
  const s = useGameStore() as unknown as GameData; const [cap, setCap] = useState(emp.hoursCap ?? 100); const [lv, setLv] = useState(3); const [vch, setVch] = useState(30);
  const types: EmpType[] = ['MINIJOB', 'TEILZEIT', 'VOLLZEIT']; const ab = absenceOf(s, emp); const home = homeContract(s, emp);
  const mine = s.contracts.filter((c) => c.assignedEmployeeId === emp.id);
  const urlErr = leaveCheck(s, emp, 'URLAUB', lv), ausErr = leaveCheck(s, emp, 'AUSGLEICH', Math.min(3, lv));
  return (
    <>
      {<Sec label="Vertragsart" testid="employment-box">
        <H>📑 Beschäftigungsart</H> <Badge tone="slate">{emp.employmentType === 'VORARBEITER' ? 'Vorarbeiter' : emp.employmentType}</Badge>
        {emp.employmentType !== 'VORARBEITER' && <div className="flex flex-wrap gap-1.5">{types.map((t) => { const p = employmentPreview(s, emp, t); return <Btn key={t} size="sm" tone="ghost" disabled={!!p.error} title={p.error ?? p.notes.join(' ')} data-testid={`employment-${t}`} onClick={() => run('employment', emp.id, t)}>{t === 'MINIJOB' ? 'Minijob' : t === 'TEILZEIT' ? 'Teilzeit' : 'Vollzeit'}</Btn>; })}</div>}
        {emp.employmentType !== 'VORARBEITER' && <p className="text-slate-500">{types.filter((t) => t !== emp.employmentType).map((t) => { const p = employmentPreview(s, emp, t); return `${tr(t === 'MINIJOB' ? 'Minijob' : t === 'TEILZEIT' ? 'Teilzeit' : 'Vollzeit')}: ${tr(p.error ?? p.notes[0])}`; }).join(' · ')}</p>}
      </Sec>}
      {<Sec label="Stundenkontingent" testid="cap-box">
        <H>⏱ Stundenkontingent</H> <span className="text-slate-400">{emp.hoursCap ? tr('max. {a} h/Monat (bisher {b} h)').replace('{a}', String(emp.hoursCap)).replace('{b}', String(Math.round(emp.monthlyHoursWorked))) : tr('kein Limit')}</span>
        {emp.employmentType === 'MINIJOB' && (() => { const hh = cap > 0 ? cap : Math.round(emp.monthlyHoursWorked); const gross = hh * emp.hourlyGross; const over = gross > 603; return <div className={`rounded p-1.5 ${over ? 'bg-amber-950/50 text-amber-200' : 'bg-slate-900/60 text-slate-300'}`} data-testid="minijob-live">{`${hh} ${tr('h')} × ${nf(emp.hourlyGross, 2)} € = `}<b>{`${gross.toFixed(0)} €`}</b>{` / 603 € `}{over ? `⚠ ${tr('Quote liegt über dem Minijob-Limit – effektiv höchstens')} ${Math.floor(603 / emp.hourlyGross)} ${tr('h')}` : `✓ ${tr('im Limit')}`}</div>; })()}
        <div className="flex flex-wrap items-center gap-2"><NumInput value={cap} onChange={(n) => setCap(n)} className="field !w-20 !py-1" aria-label="Stunden pro Monat" data-testid="cap-input" /><Btn size="sm" tone="ghost" data-testid="cap-go" onClick={() => run('hoursCap', emp.id, cap)}>Setzen</Btn>{emp.hoursCap && <Btn size="sm" tone="ghost" onClick={() => run('hoursCap', emp.id, null)}>Aufheben</Btn>}</div>
      </Sec>}
      <Sec label="Urlaub" testid="leave-box">
        <H>🏖 Urlaub & Freizeitausgleich</H> {ab && <Badge tone="amber">gerade abwesend</Badge>}
        {emp.leaveWish && <div className="rounded bg-amber-950/40 p-1.5 text-amber-200">Urlaubswunsch (seit Tag {emp.leaveWish.day + 1}, erschöpft): <Btn size="sm" tone="ghost" data-testid="leave-yes" onClick={() => run('leaveWish', emp.id, true)}>3 Tage genehmigen</Btn> <Btn size="sm" tone="ghost" data-testid="leave-no" onClick={() => run('leaveWish', emp.id, false)}>Ablehnen</Btn></div>}
        <div className="flex flex-wrap items-center gap-2">
          <AppSelect className="field !w-auto !py-1" value={lv} onChange={(e) => setLv(Number(e.target.value))} aria-label="Tage">{[1, 2, 3, 5, 7, 10].map((d) => <option key={d} value={d}>{d} T</option>)}</AppSelect>
          <Btn size="sm" tone="ghost" disabled={!!urlErr} title={urlErr ?? ''} data-testid="leave-urlaub" onClick={() => run('leave', emp.id, 'URLAUB', lv)}>Urlaub ab morgen</Btn>
          <Btn size="sm" tone="ghost" disabled={!!ausErr} title={ausErr ?? ''} data-testid="leave-comp" onClick={() => run('leave', emp.id, 'AUSGLEICH', Math.min(3, lv))}>Freizeitausgleich</Btn>
        </div>
        <p className="text-slate-500">Senkt Erschöpfung, hebt Moral; Einsätze in der Zeit fallen aus. Freizeitausgleich braucht Mehrstunden (6 h je Tag).</p>
      </Sec>
      {<Sec label="Stammobjekt" testid="home-box">
        <H>🏠 Stammobjekt</H> {home ? <Badge tone="green">{home.offer.clientName}</Badge> : <span className="text-slate-400">keins</span>}
        <div className="flex flex-wrap gap-1.5">{(s.contracts.filter((c) => !c.subcontractedToPartner && c.offer.frequencyPerWeek > 0)).slice(0, 6).map((c) => <Btn key={c.id} size="sm" tone={emp.homeOfferId === c.offer.id ? 'primary' : 'ghost'} data-testid={`home-${c.id}`} onClick={() => run('home', emp.id, emp.homeOfferId === c.offer.id ? null : c.id)}>{c.offer.clientName}{c.assignedEmployeeId !== emp.id ? ' (übernehmen)' : ''}</Btn>)}</div>
        <p className="text-slate-500">Feste Zuteilung: Qualität +0,8 im Objekt, Treue +3. {`${mine.length} Objekt(e) aktuell.`}</p>
      </Sec>}
      <Sec label="Benefits" testid="perks-box">
        <H>🎁 Benefits & Bindung</H>
        <div className="flex flex-wrap items-center gap-1.5">
          <Btn size="sm" tone="ghost" data-testid="perk-commute" onClick={() => run('commute', emp.id, emp.perks?.commuteNext === undefined)}>{emp.perks?.commuteNext !== undefined ? '🚌 Zuschuss beenden' : `🚌 Fahrtkosten ${eur(OPS.commute)}/30 T`}</Btn>
          <Btn size="sm" tone="ghost" disabled={!!emp.perks?.gear} data-testid="perk-gear" onClick={() => run('workwear', emp.id)}>🧥 Arbeitskleidung {eur(OPS.gearCost)}</Btn>
          <Btn size="sm" tone="ghost" data-testid="perk-praise" onClick={() => run('praise', emp.id)}>🏅 Auszeichnen</Btn>
        </div>
        <div className="flex flex-wrap items-center gap-2"><NumInput value={vch} onChange={(n) => setVch(n)} className="field !w-20 !py-1" aria-label="Gutschein in Euro" data-testid="voucher-input" /><Btn size="sm" tone="ghost" data-testid="perk-voucher" onClick={() => run('voucher', emp.id, vch)}>🎟 Sachbezug-Gutschein</Btn><span className="text-slate-500">bis {OPS.voucherMax} €/Monat abgabenfrei</span></div>
      </Sec>
    </>
  );
}

/** ⚖️ Disziplin & Trennung. */
export function DisciplinePanel({ emp, run }: { emp: Employee; run: Run }) {
  const s = useGameStore() as unknown as GameData; const [reason, setReason] = useState<AbmahnReason>('BESCHWERDE'); const [days, setDays] = useState(3); const [why, setWhy] = useState('Prüfung eines Vorfalls');
  const ev = evidence(s, emp, reason); const terms = terminationOptions(s, emp); const warns = abmahnungen(s, emp);
  return (
    <>
      <Sec label="Personalakte" testid="file-box">
        <H><Sprite name="abmahnung" size={22} /> Personalakte</H> <Badge tone={warns >= 2 ? 'red' : warns ? 'amber' : 'slate'}>Abmahnungen {warns}</Badge>
        {(emp.discipline ?? []).length > 0 ? <ul className="list-disc pl-4 text-slate-400">{(emp.discipline ?? []).slice(-4).reverse().map((d, i) => <li key={i}>Tag {d.day + 1}: {d.kind === 'ERMAHNUNG' ? 'Ermahnung' : d.kind === 'ABMAHNUNG' ? (d.valid ? 'Abmahnung' : 'Abmahnung (unwirksam)') : 'Freistellung'} – {d.reason}</li>)}</ul> : <p className="text-slate-500">Keine Einträge.</p>}
      </Sec>
      <Sec label="Kritikgespräch" testid="warn-box">
        <H>🗣 Ermahnung / Abmahnung</H>
        <div className="flex flex-wrap items-center gap-2"><AppSelect className="field !w-full min-w-0 !py-1 sm:!w-auto" value={reason} onChange={(e) => setReason(e.target.value as AbmahnReason)} data-testid="warn-reason" aria-label="Grund">{(Object.keys(REASON_LABEL) as AbmahnReason[]).map((r) => <option key={r} value={r}>{REASON_LABEL[r]}</option>)}</AppSelect></div>
        <div className="flex flex-wrap gap-1.5"><Btn size="sm" tone="ghost" data-testid="warn-ermahnung" onClick={() => run('discipline', emp.id, 'ERMAHNUNG', reason)}>Ermahnung (mündlich)</Btn><Btn size="sm" tone={ev.valid ? 'primary' : 'ghost'} data-testid="warn-abmahnung" onClick={() => run('discipline', emp.id, 'ABMAHNUNG', reason)}>Abmahnung (schriftlich)</Btn></div>
        <p className={ev.valid ? 'text-emerald-300' : 'text-rose-300'}>{ev.valid ? `✔ Beleg: ${ev.proof}` : `⚠ ${ev.proof} Eine unbelegte Abmahnung ist unwirksam und kostet Vertrauen.`}</p>
      </Sec>
      <Sec label="Freistellung" testid="suspend-box">
        <H>⏸ Freistellung</H> {emp.suspendedUntil !== undefined && emp.suspendedUntil >= s.day && <Badge tone="amber">bis Tag {emp.suspendedUntil + 1}</Badge>}
        <div className="flex flex-wrap items-center gap-2"><AppSelect className="field !w-auto !py-1" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Tage">{[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} T</option>)}</AppSelect><input className="field !w-full min-w-0 !py-1 sm:!w-56" value={why} onChange={(e) => setWhy(e.target.value)} aria-label="Grund" /><Btn size="sm" tone="ghost" data-testid="suspend-go" onClick={() => run('suspend', emp.id, days, why)}>Ab morgen freistellen</Btn></div>
        <p className="text-slate-500">Bezahlt (Lohn läuft weiter); Einsätze fallen aus. Betriebsratsmitglieder sind geschützt.</p>
      </Sec>
      <Sec label="Beendigung" testid="term-box">
        <H>🚪 Arbeitsverhältnis beenden</H>
        {emp.leavesDay !== undefined && <Badge tone="red">endet Tag {emp.leavesDay + 1}</Badge>}
        <div className="grid gap-1.5 sm:grid-cols-2">{terms.map((o) => (
          <div key={o.kind} className={`rounded-lg p-2 ring-1 ${o.allowed ? 'bg-slate-900 ring-slate-700' : 'bg-slate-900/50 ring-slate-800 opacity-60'}`}>
            <div className="font-medium text-slate-100">{o.label}</div>
            <ul className="text-slate-400">{o.notes.map((n) => <li key={n}>• {n}</li>)}</ul>
            {o.status && <div className={`mt-1 rounded px-1.5 py-1 ${/Frist verstrichen|Kein belegter|zu spät/.test(o.status) ? 'bg-rose-950/50 text-rose-200' : 'bg-slate-800 text-slate-300'}`} data-testid={`term-status-${o.kind}`}>⚖️ {o.status}</div>}
            {o.opinion && <div className="mt-1 rounded bg-slate-800 px-1.5 py-1 text-slate-300" data-testid={`term-opinion-${o.kind}`}><b>{STANCE_LABEL[o.opinion.stance].icon} {STANCE_LABEL[o.opinion.stance].label}</b><ul>{o.opinion.reasons.slice(0, 4).map((r) => <li key={r.text}>{r.weight > 0 ? '▲' : '▽'} {r.text}</li>)}</ul></div>}
            {o.allowed && o.step === 'GO' && o.opinion && o.opinion.stance !== 'ZUSTIMMUNG' && o.kind !== 'AUFHEBUNG' && (
              <div className="mt-1 grid gap-1" data-testid={`term-choices-${o.kind}`}>
                <Btn size="sm" tone="ghost" data-testid={`term-choice-${o.kind}-WITHDRAW`} onClick={() => run('terminate', emp.id, o.kind, 'WITHDRAW')}>↩ Kündigung zurücknehmen (Treue +4, Moral +3)</Btn>
                <Btn size="sm" tone="ghost" data-testid={`term-choice-${o.kind}-SEVERANCE`} onClick={() => run('terminate', emp.id, o.kind, 'SEVERANCE')}>🤝 Aufhebungsvertrag anbieten (Abfindung)</Btn>
                {abmahnungen(s, emp) === 0 && <Btn size="sm" tone="ghost" data-testid={`term-choice-${o.kind}-WARN`} onClick={() => run('terminate', emp.id, o.kind, 'WARN')}>📝 Erst ermahnen statt kündigen</Btn>}
                <Btn size="sm" tone="warn" data-testid={`term-choice-${o.kind}-PROCEED`} onClick={() => confirmThen({ title: `Trotz ${STANCE_LABEL[o.opinion!.stance].label} kündigen?`, lines: [...o.notes, 'Vergleichskosten, Klima und Verhältnis zum Betriebsrat leiden.'], danger: true, okLabel: 'Trotzdem kündigen' }, () => run('terminate', emp.id, o.kind, 'PROCEED'))}>🚪 Trotzdem kündigen</Btn>
              </div>)}
            {o.allowed && o.step === 'GO' && o.opinion && o.opinion.stance !== 'ZUSTIMMUNG' && o.kind !== 'AUFHEBUNG' ? null : !o.allowed ? <div className="text-rose-300">{o.reason}</div> : <Btn size="sm" tone="ghost" className="mt-1" disabled={o.step === 'HEARING_WAIT'} data-testid={`term-${o.kind}`} onClick={() => confirmThen({ title: o.step === 'HEARING_START' ? `Betriebsrat anhören: ${o.label}?` : `${o.label}: ${emp.name}`, lines: [...o.notes, ...(o.step === 'HEARING_START' ? ['Die Kündigung selbst folgt erst nach der Anhörung.'] : [])], cost: o.cost ? eur(o.cost) : undefined, danger: o.kind !== 'AUFHEBUNG', okLabel: o.step === 'HEARING_START' ? 'Anhörung einleiten' : 'Kündigen' }, () => run('terminate', emp.id, o.kind))}>{o.step === 'HEARING_START' ? 'Anhörung einleiten' : o.step === 'HEARING_WAIT' ? 'Anhörung läuft …' : `Wählen${o.cost ? ` · ${eur(o.cost)}` : ''}`}</Btn>}
          </div>))}</div>
        <p className="text-slate-500">Frist ordentlich {noticeDays(emp)} T · Abfindung (Aufhebung) {eur(severance(emp))}.</p>
      </Sec>
    </>
  );
}

/** 👥 Team & Feedback: Konflikte, Objekt-Feedback, Stichprobe. */
export function TeamPanel({ emp, run }: { emp: Employee; run: Run }) {
  const s = useGameStore() as unknown as GameData; const conf = conflictsOf(s, emp.id); const mine = s.contracts.filter((c) => c.assignedEmployeeId === emp.id && !c.subcontractedToPartner); const [cid, setCid] = useState(mine[0]?.id ?? '');
  const poach = (s.comms?.inbox ?? []).filter((m) => m.kind === 'EMP_POACH' && m.empId === emp.id && m.actions.length > 0);
  const resolve = useGameStore((x) => x.resolveMessage);
  return (
    <>
      {poach.map((m) => <Sec key={m.id} label="Abwerbung" testid="poach-box"><H>📣 Abwerbeversuch</H><p className="text-amber-200">{m.text}</p><div className="flex flex-wrap gap-1.5">{m.actions.map((a) => <Btn key={a.id} size="sm" tone="ghost" title={a.hint} onClick={() => { const r = resolve(m.id, a.id); notify(r.message, r.ok); }}>{a.label}</Btn>)}</div></Sec>)}
      <Sec label="Konflikte" testid="conflict-box">
        <H>⚡ Konflikte</H>
        {conf.length === 0 ? <p className="text-slate-500">Keine Reibung bekannt.</p> : conf.map((c) => (
          <div key={c.other.id} className="flex flex-wrap items-center gap-1.5">
            <Badge tone="red">{c.other.name.split(' ')[0]}: Bindung {Math.round(c.bond)}</Badge>{isApart(s, emp.id, c.other.id) && <Badge tone="green">getrennt</Badge>}{c.shared && <Badge tone="amber">gleiche Schicht</Badge>}
            <Btn size="sm" tone="ghost" data-testid={`mediate-${c.other.id}`} onClick={() => run('mediate', emp.id, c.other.id)}>Mediation 120 €</Btn>
            <Btn size="sm" tone="ghost" data-testid={`separate-${c.other.id}`} onClick={() => run('separate', emp.id, c.other.id)}>Trennen</Btn>
          </div>))}
      </Sec>
      <Sec label="Objekt-Feedback" testid="feedback-box">
        <H>📋 Objekt-Feedback einholen</H>
        {mine.length === 0 ? <p className="text-slate-500">Keine Objekte zugeteilt.</p> : <div className="flex flex-wrap items-center gap-2"><AppSelect className="field !w-full min-w-0 !py-1 sm:!w-auto" value={cid} onChange={(e) => setCid(e.target.value)} data-testid="feedback-contract" aria-label="Objekt">{mine.map((c) => <option key={c.id} value={c.id}>{c.offer.clientName}</option>)}</AppSelect><Btn size="sm" tone="ghost" data-testid="feedback-go" onClick={() => run('feedback', emp.id, cid || mine[0].id)}>Fragen</Btn></div>}
        <p className="text-slate-500">Zeigt echte Probleme der Stelle (Zeit, Schlüssel, Gerät, Kunde). Bei wenig Vertrauen erzählt die Person nur das Offensichtliche.</p>
      </Sec>
      <Sec label="Stichprobe" testid="check-box">
        <H>🔎 Stichprobe / Kontrolle</H> <Badge tone="slate">{(emp.controls ?? []).filter((d) => s.day - d < OPS.controlWindow).length}× in 30 T</Badge>
        <div><Btn size="sm" tone="ghost" data-testid="check-go" onClick={() => run('check', emp.id)}>Arbeit & Meldungen prüfen</Btn></div>
        <p className="text-slate-500">Prüft Meldungen/Protokoll, kann Verdacht oder verborgene Eigenschaft aufdecken. Häufig = Misstrauen (Treue/Moral). {workingNow(s, emp.id) ? 'Gerade im Einsatz.' : ''}</p>
      </Sec>
    </>
  );
}
