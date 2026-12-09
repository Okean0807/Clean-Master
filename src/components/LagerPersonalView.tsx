import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { NEGATIVE_TRAITS, TRAIT_LABEL } from '../engine/applicantGenerator';
import { Bar, Badge, Btn, Card, Empty, PageHeader, Term, eur, pct } from './ui';
import type { EmployeeStats, EmploymentType } from '../types/game';
import { ECON } from '../engine/simulation';
import { CertBadges } from './Certs';
import { Avatar } from './Visuals';
import { cvOf } from '../engine/resume';
import Hint from './Hint';
import { ApplicantSkills, SkillPanel } from './SkillPanel';

const STAT_LABEL: Record<keyof EmployeeStats, string> = { tempo: 'Tempo', sorgfalt: 'Sorgfalt', belastbarkeit: 'Belastbarkeit', zuverlaessigkeit: 'Zuverlässigkeit', chemieKompetenz: 'Chemie', kundenumgang: 'Kundenumgang', technikAffinitaet: 'Technik', stressresistenz: 'Stressresistenz' };
const TYPE_LABEL: Record<EmploymentType, string> = { INHABER: 'Inhaber', MINIJOB: 'Minijob', TEILZEIT: 'Teilzeit', VOLLZEIT: 'Vollzeit', VORARBEITER: '★ Vorarbeiter' };

export default function LagerPersonalView() {
  const s = useGameStore();
  const [types, setTypes] = useState<Record<string, Exclude<EmploymentType, 'INHABER' | 'VORARBEITER'>>>({});
  const crew = s.employees;
  return (
    <div>
      <PageHeader title="👷 Personal" hint="Mitarbeiter einstellen und Verträgen zuweisen. Jeder kostet Lohn, auch wenn er gerade nichts zu tun hat.">Eingestellte Kräfte kosten Garantiestunden, auch ohne Auslastung. Weise sie Verträgen zu (Tab „Aufträge“) und achte auf Erschöpfung und Moral.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Bewerbungen (${s.applicants.length})`} subtitle="Nur Lebenslauf, kein Gespräch – versteckte Eigenschaften zeigen sich erst im Betrieb.">
          <p className="mb-3 rounded-lg bg-slate-950 p-2 text-xs text-slate-400">🔎 Im Lebenslauf siehst du nur <b>positive Eigenschaften</b>. Schwächen zeigen sich erst im Betrieb – bei Stress, Überlastung, Kontrollen oder Fehlern mit Chemie und Oberflächen. 👪 Familie und Kinder sind reine Lebensumstände (seltene Betreuungs-Ausfälle, Schichtwünsche) und sagen nichts über Qualität oder Tempo.</p>
          <div className="space-y-2.5">
            {s.applicants.map((a) => {
              const t = types[a.id] ?? (a.desiredType === 'VORARBEITER' ? 'VOLLZEIT' : a.desiredType);
              return (
                <div key={a.id} className="subcard p-3 text-sm">
                  <div className="flex items-start gap-3">
                    <Avatar name={a.name} neutral age={a.age} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2"><b>{a.name}, {a.age}</b><span className="text-xs text-slate-300">wünscht {TYPE_LABEL[a.desiredType]} · {a.desiredHourlyGross.toFixed(2)} €/h</span></div>
                      <div className="mt-0.5 text-xs text-slate-400">{a.backgroundStory} {a.resumeSummary}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge>🗣 Deutsch {a.languageLevel}</Badge><Badge tone={a.hasDrivingLicense ? 'green' : 'slate'}>{a.hasDrivingLicense ? '🚗 Führerschein' : 'kein Führerschein'}</Badge>
                    {a.hasFamily && <Badge tone="slate" title={a.familyNote}>👪 {a.childrenCount > 0 ? `${a.childrenCount} Kind(er)` : 'Familie'}</Badge>}
                    <CertBadges certs={a.certificates} />{a.fromFirm && <Badge tone="amber" title="Fachkraft aus einer Firma in Schwierigkeiten – nur kurz verfügbar">🧑‍🔧 frei von {a.fromFirm}</Badge>}
                    {a.visibleTraits.filter((tr) => !NEGATIVE_TRAITS.has(tr)).map((tr) => <Badge key={tr} tone="green">✓ {TRAIT_LABEL[tr]}</Badge>)}
                  </div>
                  <ApplicantSkills a={a} />
                  <details className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs text-slate-300">
                    <summary className="cursor-pointer text-sky-400">📄 Lebenslauf & Unterlagen</summary>
                    {(() => { const cv = cvOf(a, s.world.firms.map((f) => f.name), s.day); return (<div className="mt-1.5 space-y-1.5">
                      <ul className="space-y-0.5">{cv.entries.map((e, i) => <li key={i}>{e.fromYear}–{e.toYear}: <b>{e.employer}</b>{e.world ? ' 🏢' : ''} · {e.role} <span className="text-slate-500">({e.reason})</span></li>)}{!cv.entries.length && <li className="text-slate-500">Berufseinsteiger/in</li>}</ul>
                      <div>Stärken: {cv.strengths.join(', ') || '–'} · Wunsch: {cv.wish}</div>
                      <div className="flex flex-wrap gap-1">{cv.docs.map((d, i) => <Badge key={i} tone={d.kind === 'LICENSE' ? 'sky' : 'green'}>{d.icon} {d.label}</Badge>)}</div>
                      {cv.zeugnis.length > 0 && <div className="italic text-slate-400">Zeugnis: „{cv.zeugnis.join(' ')}“</div>}
                    </div>); })()}
                  </details>
                  <div className="mt-1 text-xs text-slate-500">{a.familyNote} · ✉ {a.coverLetterHint}</div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                    <select aria-label="Anstellungsart" className="field" value={t} onChange={(e) => setTypes({ ...types, [a.id]: e.target.value as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT' })}>
                      <option value="MINIJOB">Minijob – keine Garantie, max. 603 €</option>
                      <option value="TEILZEIT">Teilzeit – {ECON.guaranteedHours.TEILZEIT} h/Monat garantiert</option>
                      <option value="VOLLZEIT">Vollzeit – {ECON.guaranteedHours.VOLLZEIT} h/Monat garantiert</option>
                    </select>
                    <Btn onClick={() => { const r = s.hireApplicant(a.id, types[a.id]); if (!r.ok) alert(r.message); }}>Einstellen</Btn>
                    <Btn tone="ghost" onClick={() => s.rejectApplicant(a.id)}>Absagen</Btn>
                  </div>
                  <div className="mt-1 text-[0.6875rem] text-slate-500">💶 ≈ {eur(a.desiredHourlyGross * ECON.guaranteedHours[t] * (t === 'MINIJOB' ? 0 : 1 + ECON.socialRate + ECON.leaveRate))} Fixkosten/Monat durch Garantiestunden</div>
                </div>
              );
            })}
            {s.applicants.length === 0 && <Empty icon="📬">Neue Bewerbungen kommen jede Woche.</Empty>}
          </div>
        </Card>

        <Card title={`Team (${crew.length})`}>
          <div className="space-y-2.5">
            {crew.map((e) => (
              <div key={e.id} className="subcard p-3 text-sm">
                <div className="flex items-start gap-3">
                  <Avatar name={e.name} age={e.age} exhaustion={e.exhaustion} morale={e.morale} revealed={e.revealedTraits.filter((t) => NEGATIVE_TRAITS.has(t))} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2"><b>{e.name}</b><span className="text-xs text-slate-300">{TYPE_LABEL[e.employmentType]}{e.hourlyGross ? ` · ${e.hourlyGross.toFixed(2)} €/h` : ''}</span></div>
                    <div className="text-xs text-slate-400">{e.shiftsWorked} Schichten · Monat {eur(e.monthlyEarningsGross)} brutto</div>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <Bar label={<>Erschöpfung<Hint title="Erschöpfung" text="Steigt mit jeder Arbeitsstunde, sinkt über Nacht. Ab ca. 85 % wird das Gesicht rot, die Qualität sinkt; ab 95 % meldet sich die Person krank." /></>} right={`${Math.round(e.exhaustion)}%`} value={e.exhaustion} tone={e.exhaustion > 70 ? 'red' : e.exhaustion > 40 ? 'amber' : 'green'} />
                  <Bar label="Moral" right={`${Math.round(e.morale)}%`} value={e.morale} tone={pct(e.morale, 60, 35)} />
                  <Bar label="Treue" right={`${Math.round(e.loyalty)}%`} value={e.loyalty} tone={pct(e.loyalty, 60, 30)} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {e.revealedTraits.map((t) => <Badge key={t} tone={NEGATIVE_TRAITS.has(t) ? 'red' : 'green'}>{TRAIT_LABEL[t]}</Badge>)}
                  {e.traits.length > e.revealedTraits.length && <Badge title="Zeigt sich mit der Zeit im Betrieb">❓ verborgene Eigenschaft</Badge>}
                  {e.childrenCount > 0 && <Badge tone="slate" title="Lebensumstand – keine Auswirkung auf Qualität oder Tempo">👪 {e.childrenCount} Kind(er)</Badge>}
                  <CertBadges certs={e.certificates} />
                  {(s.training ?? []).filter((t) => t.empId === e.id).map((t) => <Badge key={t.id} tone="violet">{t.startDay <= s.day ? `📚 im Kurs bis Tag ${t.endDay + 1}` : `📅 Kurs ab Tag ${t.startDay + 1}`}</Badge>)}
                  {e.warningsCount > 0 && <Badge tone="red">Abmahnungen {e.warningsCount}</Badge>}
                </div>
                <SkillPanel emp={e} />
                <details className="mt-2 text-xs"><summary className="cursor-pointer text-sky-400">Fähigkeiten anzeigen</summary>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">{(Object.keys(STAT_LABEL) as (keyof EmployeeStats)[]).map((k) => <Bar key={k} label={STAT_LABEL[k]} right={e.stats[k]} value={e.stats[k]} tone="sky" height="h-1.5" />)}</div>
                </details>
                {e.id !== 'founder' && <div className="mt-3 flex flex-wrap gap-2"><Btn size="sm" tone="ghost" onClick={() => { const r = s.promoteEmployee(e.id); alert(r.message); }}>Zum <Term k="Vorarbeiter" /> befördern</Btn><Btn size="sm" tone="danger" onClick={() => confirm(`${e.name} kündigen?`) && s.fireEmployee(e.id)}>Kündigen</Btn></div>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
