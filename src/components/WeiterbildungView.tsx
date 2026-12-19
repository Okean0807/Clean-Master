import { empSprite } from './Sprite';
import { useState } from 'react';
import { notify } from '../store/notify';
import { useGameStore } from '../store/useGameStore';
import { COURSE_LIST, CERT_LABEL, TRAIN_HOURS_PER_DAY, courseAdvice, hasCert, trainingConflicts, validateCourse, bestStart, courseLocked, certDaysLeft, REFRESH_WARN, type Course } from '../engine/training';
import { COURSE_CATS } from '../data/catalogCourses';
import type { GameData } from '../types/state';
import { Avatar } from './Visuals';
import { CertBadges } from './Certs';
import { EmpBadges } from './EmpBadges';
import { Badge, Btn, Card, Empty, Impact, PageHeader, eur } from './ui';
import Hint from './Hint';
import { confirmThen } from './ConfirmModal';
import { courseDayLabel, courseSpanLabel } from '../engine/training';
import { useT } from '../i18n';
import { AppSelect } from './AppSelect';

function CourseCard({ c, empId }: { c: Course; empId: string }) {
  const s = useGameStore();
  const emp = s.employees.find((e) => e.id === empId);
  const t = useT();
  const [pick, setPick] = useState<number | null>(null); // v1.62.4: absoluter Starttag, lokal je Kurskarte
  const auto = emp ? bestStart(s, emp.id, c.days) : s.day + 1;
  const start = pick !== null && pick >= auto ? pick : auto; const offset = start - auto;
  const err = emp ? validateCourse(s, emp.id, c.id, start) : 'Bitte Mitarbeiter wählen.';
  const clash = emp ? trainingConflicts(s, emp.id, start, c.days) : [];
  const left = emp ? certDaysLeft(emp, c.cert, s.day) : Infinity; const has = hasCert(emp, c.cert) && !(c.refresh > 0 && left <= REFRESH_WARN); const lock = courseLocked(s as unknown as GameData, c); const renew = hasCert(emp, c.cert) && !has;
  return (
    <Card title={<span className="flex flex-wrap items-center gap-1.5">{c.icon} {t(c.label)}<Badge tone="violet">{c.days} Tag{c.days > 1 ? 'e' : ''}</Badge><Badge tone="slate">{eur(c.cost)}</Badge>{c.refresh > 0 && <Badge tone="sky" title={t('Auffrischung nötig: Zertifikat läuft nach dieser Zeit ab.')}>{`⏳ ${c.refresh >= 360 ? `${Math.round(c.refresh / 360)} ${t('Jahr(e)')}` : `${c.refresh} ${t('Tage')}`}`}</Badge>}{lock && <Badge tone="slate">🔒</Badge>}</span>} subtitle={t(c.teaser)} tone={has ? 'green' : undefined}>
      <ul className="mb-2 space-y-0.5 text-xs text-slate-300">{c.effects.map((e) => <li key={e}>✓ {t(e)}</li>)}</ul>
      <div className="mb-2 text-[0.6875rem] text-slate-500">Dazu bezahlte Kursstunden: {c.days * TRAIN_HOURS_PER_DAY} h · Die Person fällt an den Kurstagen aus.</div>
      {has ? <Badge tone="green">✓ {emp?.name.split(' ')[0]} hat das Zertifikat{c.refresh > 0 && Number.isFinite(left) ? ` · ${left} ${t('Tage')}` : ''}</Badge> : lock ? <div className="text-xs text-slate-500" data-testid={`course-lock-${c.id}`}>🔒 {t(lock)}</div> : (
        <>
          {renew && <div className="mb-2 rounded-lg bg-amber-950/50 p-2 text-xs text-amber-200" data-testid={`course-renew-${c.id}`}>⏳ {t('Zertifikat läuft in {n} Tagen ab – jetzt auffrischen.', { n: Math.max(0, left) })}</div>}
          <label className="label">Start<Hint title="Startzeit" text="Der Vorschlag wählt den Tag mit den wenigsten Einsatz-Kollisionen. Mit „später“ verschiebst du ihn." /></label>
          <div className="mb-2 flex items-center gap-2">
            <Btn size="sm" tone="ghost" disabled={offset <= 0} onClick={() => setPick(start - 1)} aria-label="Früher">◀</Btn>
            <span className="min-w-[7rem] text-center text-sm font-medium" data-testid="course-start">{t('ab')} {courseDayLabel(start)}<span className="block text-xs font-normal text-slate-400" data-testid="course-start-rel">{start === s.day + 1 ? t('morgen (frühester Start)') : start === s.day + 2 ? t('übermorgen') : t('in {n} Tagen', { n: start - s.day })} · {t('heute ist Tag {n}', { n: s.day + 1 })}</span></span>
            <Btn size="sm" tone="ghost" disabled={offset >= 6} onClick={() => setPick(start + 1)} aria-label="Später">▶</Btn>
          </div>
          {clash.length > 0 && <div className="mb-2 rounded-lg bg-amber-950/50 p-2 text-xs text-amber-200">⚠ {t('{n} Einsatz/Einsätze fallen in die Kurszeit:').replace('{n}', String(clash.length))} {[...new Set(clash.map((x) => x.title))].slice(0, 2).join(', ')}. {t('Vorher neu besetzen!')}</div>}
          <Btn className="w-full" disabled={!!err} data-testid={`course-book-${c.id}`} onClick={() => {
            const names = [...new Set(clash.map((x) => x.title))];
            confirmThen({ title: `🎓 ${t(c.label)} – ${emp?.name ?? ''}`, cost: eur(c.cost), okLabel: t('Kurs buchen'),
              lines: [`${t('Zeitraum')}: ${courseSpanLabel(start, c.days)}`, `${t('Kasse')}: ${eur(s.cash)} → ${eur(s.cash - c.cost)}`],
              effects: [`${emp?.name.split(' ')[0] ?? ''} ${t('fällt an den Kurstagen aus')} (${c.days} ${t('Tag(e)')}, ${c.days * TRAIN_HOURS_PER_DAY} ${t('bezahlte Std.')}).`, clash.length ? `⚠ ${t('Betroffene Einsätze')}: ${names.slice(0, 3).join(', ') || clash.length}` : t('Kein Einsatz betroffen.'), t('Rückgängig: bis zur nächsten Aktion / zum Tageswechsel.')] },
              () => { const r = s.bookCourse(empId, c.id, start); setPick(null); notify(r.message, r.ok); });
          }}>{renew ? `🔁 ${t('Auffrischen')}` : '🎓 Buchen'} · {eur(c.cost)}</Btn>
          {err && emp && <div className="mt-1 text-xs text-slate-500">{err}</div>}
        </>
      )}
    </Card>
  );
}

export default function WeiterbildungView() {
  const s = useGameStore();
  const [empId, setEmpId] = useState(s.employees[0]?.id ?? '');
  const emp = s.employees.find((e) => e.id === empId) ?? s.employees[0];
  const tt = useT();
  const advice = emp ? courseAdvice(s, emp) : [];
  const sessions = [...(s.training ?? [])].sort((a, b) => a.startDay - b.startDay);
  return (
    <div>
      <PageHeader title="🎓 Weiterbildung" hint="Kurse geben Zertifikate: weniger Fehler, mehr Tempo, neue Aufträge. Während des Kurses fällt die Person aus.">Zertifikate senken Risiken im Einsatz, öffnen Aufträge (RKI, Höhenarbeit) und stärken deine Gebote in Ausschreibungen.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Wer soll lernen?">
            <div className="mb-3 flex items-center gap-3">
              {emp && <Avatar role={empSprite(emp)} gender={emp.gender} name={emp.name} exhaustion={emp.exhaustion} morale={emp.morale} revealed={[]} />}
              <AppSelect aria-label="Mitarbeiter wählen" className="field max-w-xs" value={emp?.id ?? ''} onChange={(e) => setEmpId(e.target.value)}>{s.employees.map((e) => <option key={e.id} value={e.id}>{e.name}{e.id === 'founder' ? ' (' + tt('du') + ')' : ''}</option>)}</AppSelect>
            </div>
            {emp && emp.employmentType !== 'INHABER' && <div className="mb-1"><EmpBadges e={emp} day={s.day} /></div>}
            {emp && <div className="flex flex-wrap gap-1"><CertBadges certs={emp.certificates} />{emp.certificates.filter((c) => c !== 'BASIS').length === 0 && <span className="text-xs text-slate-500">Noch keine Zusatz-Zertifikate.</span>}</div>}
            {advice.length > 0 && <div className="mt-2 rounded-lg bg-sky-950/40 p-2 text-xs text-sky-200">💡 Empfohlen: {advice.slice(0, 2).map((a) => `${CERT_LABEL[COURSE_LIST.find((c) => c.id === a.courseId)!.cert].label} (${a.reason})`).join(' · ')}</div>}
          </Card>
          {COURSE_CATS.map((cat) => { const list = COURSE_LIST.filter((c) => c.cat === cat.id); return list.length === 0 ? null : (
            <section key={cat.id} data-testid={`course-cat-${cat.id}`}><h3 className="mb-2 text-sm font-semibold text-slate-200">{cat.icon} {tt(cat.label)} <span className="text-xs font-normal text-slate-500">({list.length})</span></h3>
              <div className="grid gap-3 sm:grid-cols-2">{list.map((c) => <CourseCard key={c.id} c={c} empId={emp?.id ?? ''} />)}</div></section>); })}
        </div>
        <div className="space-y-4">
          <Card title={`Gebuchte Kurse (${sessions.length})`}>
            {sessions.length === 0 && <Empty icon="📚">Keine Kurse gebucht.</Empty>}
            <ul className="space-y-2">
              {sessions.map((t) => {
                const c = COURSE_LIST.find((x) => x.id === t.courseId)!; const e = s.employees.find((x) => x.id === t.empId);
                const running = t.startDay <= s.day;
                return (
                  <li key={t.id} className="subcard p-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-1"><b>{c.icon} {c.label}</b><Badge tone={running ? 'amber' : 'violet'}>{running ? 'läuft' : 'gebucht'}</Badge></div>
                    <div className="text-xs text-slate-400">{e?.name} · {courseSpanLabel(t.startDay, t.endDay - t.startDay + 1)}</div>
                    {!running && <div className="mt-1 flex items-center justify-between gap-2"><Impact text="Storno −50 % Gebühr" /><Btn size="sm" tone="ghost" onClick={() => { const r = s.cancelCourse(t.id); notify(r.message, r.ok); }}>Stornieren</Btn></div>}
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card title="Team im Überblick">
            <ul className="space-y-2">{s.employees.map((e) => <li key={e.id} className="flex items-start gap-2 text-xs"><Avatar role={empSprite(e)} gender={e.gender} name={e.name} exhaustion={e.exhaustion} morale={e.morale} revealed={[]} size={30} /><div className="min-w-0"><b>{e.name.split(' ')[0]}</b><div className="flex flex-wrap gap-1"><CertBadges certs={e.certificates} /></div></div></li>)}</ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
