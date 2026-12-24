import { trN } from '../i18n';
import { StationLine } from './MarketNews';
import { useState } from 'react';
import { notify } from '../store/notify';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { NEGATIVE_TRAITS, TRAIT_LABEL } from '../engine/applicantGenerator';
import { Bar, Badge, Btn, Card, Empty, PageHeader, Term, eur, pct } from './ui';
import type { EmployeeStats, EmploymentType } from '../types/game';
import { ECON } from '../engine/simulation';
import { hirePreview, hireMismatch } from '../engine/hirePreview';
import { confirmThen } from './ConfirmModal';
import type { GameData } from '../types/state';
import { CertBadges } from './Certs';
import { Avatar } from './Visuals';
import { empSprite } from './Sprite';
import { cvOf } from '../engine/resume';
import Hint from './Hint';
import { useT, tr, nf } from '../i18n';
import { langLabel } from '../i18n/langLabel';
import { ApplicantSkills, SkillPanel } from './SkillPanel';
import { goStaff, useStaffUi } from '../store/useStaffUi';
import TarifUebersicht from './TarifUebersicht';
import ArbeitsmarktPanel from './ArbeitsmarktPanel';
import { EmpBadges } from './EmpBadges';
import { lgRate, lgOf } from '../data/tarifRtv';
import { AppSelect } from './AppSelect';

const STAT_LABEL: Record<keyof EmployeeStats, string> = { tempo: 'Tempo', sorgfalt: 'Sorgfalt', belastbarkeit: 'Belastbarkeit', zuverlaessigkeit: 'Zuverlässigkeit', chemieKompetenz: 'Chemie', kundenumgang: 'Kundenumgang', technikAffinitaet: 'Technik', stressresistenz: 'Stressresistenz' };
const TYPE_LABEL: Record<EmploymentType, string> = { INHABER: 'Inhaber', MINIJOB: 'Minijob', TEILZEIT: 'Teilzeit', VOLLZEIT: 'Vollzeit', VORARBEITER: '★ Vorarbeiter' };

export default function LagerPersonalView() {
  const tt = useT();
  const s = useGameStore(useShallow((x) => ({ applicants: x.applicants, day: x.day, employees: x.employees, hireApplicant: x.hireApplicant, rejectApplicant: x.rejectApplicant, world: x.world })));
  const [types, setTypes] = useState<Record<string, Exclude<EmploymentType, 'INHABER' | 'VORARBEITER'> | 'WERKSTUDENT'>>({});
  const apps = s.applicants.filter((a) => !a.track);
  const crew = s.employees;
  return (
    <div>
      <PageHeader title="👷 Bewerbungen & Markt" hint="Mitarbeiter einstellen und Verträgen zuweisen. Jeder kostet Lohn, auch wenn er gerade nichts zu tun hat.">Eingestellte Kräfte kosten Garantiestunden, auch ohne Auslastung. Weise sie Verträgen zu (Kunden → Verträge oder Büro → Kalender) und achte auf Erschöpfung und Moral.</PageHeader>
      <TarifUebersicht />
      <div className="mb-4"><ArbeitsmarktPanel /></div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={`Bewerbungen (${apps.length})`} subtitle="Nur Lebenslauf, kein Gespräch – versteckte Eigenschaften zeigen sich erst im Betrieb.">
          <p className="mb-3 rounded-lg bg-slate-950 p-2 text-xs text-slate-400">🔎 {tr('Im Lebenslauf siehst du nur')} <b>{tr('positive Eigenschaften')}</b>. {tr('Schwächen zeigen sich erst im Betrieb – bei Stress, Überlastung, Kontrollen oder Fehlern mit Chemie und Oberflächen.')} 👪 {tr('Familie und Kinder sind reine Lebensumstände (seltene Betreuungs-Ausfälle, Schichtwünsche) und sagen nichts über Qualität oder Tempo.')}</p>
          <div className="space-y-2.5">
            {apps.map((a) => {
              const t = types[a.id] ?? (a.desiredType === 'VORARBEITER' ? 'VOLLZEIT' : a.desiredType);
              const tCore = (t === 'WERKSTUDENT' ? 'TEILZEIT' : t) as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT';
              return (
                <div key={a.id} className="subcard p-3 text-sm">
                  <div className="flex items-start gap-3">
                    <Avatar role="avatar_neuling" gender={a.gender} name={a.name} neutral age={a.age} />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2"><b className="min-w-0 break-words">{a.name}, {a.age}</b><span className="min-w-0 break-words text-xs text-slate-300">{tr('wünscht')} {tr(TYPE_LABEL[a.desiredType])} · {nf(a.desiredHourlyGross, 2)} €/h</span></div>
                      <div className="mt-0.5 text-xs text-slate-400">{a.backgroundStory} {a.resumeSummary}</div>
                      <div data-testid={`app-station-${a.id}`}><StationLine history={a.history} fallback={(() => { const e0 = cvOf(a, s.world.firms.map((f) => f.name), s.day).entries[0]; return e0 ? { employer: e0.employer, reason: e0.reason } : undefined; })()} /></div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge title={tt('Deutschkenntnisse des Bewerbers (GER-Niveau).')}>🗣 {langLabel(a.languageLevel, tt)}</Badge>{(() => { const lgA = a.lg ?? lgOf({ certificates: a.certificates, employmentType: a.desiredType, shiftsWorked: 0 }); return <span data-testid={`app-lg-${a.id}`}><Badge tone="violet" title={tt('Entgeltgruppe nach RTV Gebäudereinigung – bestimmt den Mindest-Stundenlohn für diesen Auftrag.')}>{`LG ${lgA} · ${nf(lgRate(lgA), 2)} €`}</Badge></span>; })()}
                    <Badge tone="slate">{tt(TYPE_LABEL[a.desiredType])}</Badge>
                    {a.tierLabel && <Badge tone="sky">{tt(a.tierLabel)}</Badge>}
                    {a.subsidyPct ? <Badge tone="green" title={tt('Eingliederungszuschuss der Arbeitsagentur: übernimmt einen Teil des Lohns für 6 Monate.')}>{`💶 ${tt('Eingliederungszuschuss')} ${Math.round(a.subsidyPct * 100)} %`}</Badge> : null}
                    {a.referral ? <Badge tone="green" title={tt('Empfehlung aus dem Team – Prämie wird nach 3 Monaten fällig.')}>{`🤝 ${tt('Empfehlung')} · ${eur(a.referral)}`}</Badge> : null}
                    <Badge tone={a.hasDrivingLicense ? 'green' : 'slate'}>{a.hasDrivingLicense ? '🚗 Führerschein' : 'kein Führerschein'}</Badge>
                    {a.hasFamily && <Badge tone="slate" title={a.familyNote}>👪 {a.childrenCount > 0 ? `${a.childrenCount} Kind(er)` : 'Familie'}</Badge>}
                    <CertBadges certs={a.certificates} />{a.fromFirm && <Badge tone="amber" title="Fachkraft aus einer Firma in Schwierigkeiten – nur kurz verfügbar">🧑‍🔧 frei von {a.fromFirm}</Badge>}{a.qualLabel && <Badge tone="violet" title={tt('Qualifikation aus dem Stadt-Arbeitsmarkt')}>{tt(a.qualLabel)}</Badge>}
                    {a.visibleTraits.filter((tr) => !NEGATIVE_TRAITS.has(tr)).map((tr) => <Badge key={tr} tone="green">✓ {TRAIT_LABEL[tr]}</Badge>)}
                  </div>
                  <ApplicantSkills a={a} />
                  <details className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs text-slate-300">
                    <summary className="cursor-pointer text-sky-400">📄 Lebenslauf & Unterlagen</summary>
                    {(() => { const cv = cvOf(a, s.world.firms.map((f) => f.name), s.day); return (<div className="mt-1.5 space-y-1.5">
                      <ul className="space-y-0.5">{cv.entries.map((e, i) => <li key={i}>{e.fromYear}–{e.toYear}: <b>{e.employer}</b>{e.world ? ' 🏢' : ''} · {tt(e.role)} <span className="text-slate-500">({tt(e.reason)})</span></li>)}{!cv.entries.length && <li className="text-slate-500">Berufseinsteiger/in</li>}</ul>
                      <div>Stärken: {cv.strengths.join(', ') || '–'} · Wunsch: {cv.wish}</div>
                      <div className="flex flex-wrap gap-1">{cv.docs.map((d, i) => <Badge key={i} tone={d.kind === 'LICENSE' ? 'sky' : 'green'}>{d.icon} {d.label}</Badge>)}</div>
                      {cv.zeugnis.length > 0 && <div className="italic text-slate-400">{cv.zeugnis.map((z) => <div key={z}>{tr(z)}</div>)}</div>}
                    </div>); })()}
                  </details>
                  <div className="mt-1 text-xs text-slate-500">{a.familyNote} · ✉ {a.coverLetterHint}</div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                    <AppSelect aria-label="Anstellungsart" className="field" value={t} onChange={(e) => setTypes({ ...types, [a.id]: e.target.value as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT' | 'WERKSTUDENT' })}>
                      <option value="MINIJOB">Minijob – keine Garantie, max. 603 €</option>
                      <option value="TEILZEIT">Teilzeit – {ECON.guaranteedHours.TEILZEIT} h/Monat garantiert</option>
                      <option value="VOLLZEIT">Vollzeit – {ECON.guaranteedHours.VOLLZEIT} h/Monat garantiert</option>
                      <option value="WERKSTUDENT">{tt('Werkstudent – max. 20 h/Woche, geringe Sozialabgaben')}</option>
                    </AppSelect>
                    {(() => { const mm = hireMismatch(a, tCore); return mm.level === 'NONE' ? null : <div role="alert" data-testid={`hire-mismatch-${a.id}`} className={`mt-1.5 rounded-lg border p-2 text-xs ${mm.level === 'STRONG' ? 'border-rose-700 bg-rose-950/60 text-rose-100' : 'border-amber-700 bg-amber-950/60 text-amber-100'}`}>⚠ {tr('Abweichung vom Wunsch')}: {tr(mm.text)} {tr('Start-Moral')} {mm.morale}{mm.loyalty ? `, ${tr('Treue')} ${mm.loyalty}` : ''}.</div>; })()}
                    <Btn data-testid={`hire-app-${a.id}`} onClick={() => { const tsel = types[a.id] ?? a.desiredType; const ty = (tsel === 'WERKSTUDENT' ? 'TEILZEIT' : tsel) as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT'; const hp = hirePreview(useGameStore.getState() as unknown as GameData, a, ty);
                      confirmThen({ title: `${a.name} einstellen?`, lines: [`Anstellung: ${ty === 'MINIJOB' ? 'Minijob' : ty === 'TEILZEIT' ? 'Teilzeit' : 'Vollzeit'}.`, ...hp.lines], cost: hp.minijob ? `Minijob: keine garantierten Fixkosten. Höchstens ${eur(hp.gross)} Lohn + ${eur(hp.social)} Pauschalabgaben pro Monat (Obergrenze ${eur(hp.monthly)}) – nur für geleistete Einsätze.` : `${eur(hp.monthly)} Fixkosten pro Monat (Lohn ${eur(hp.gross)} + Abgaben ${eur(hp.social)}).`, effects: [...(hp.mismatch.level !== 'NONE' ? [`⚠ ${tr('Abweichung vom Wunsch')}: ${tr(hp.mismatch.text)} ${tr('Start-Moral')} ${hp.mismatch.morale}${hp.mismatch.loyalty ? `, ${tr('Treue')} ${hp.mismatch.loyalty}` : ''}.`] : []), `Kasse heute ${eur(hp.cash)} → nach einem Monat Fixkosten ca. ${eur(hp.cashAfterMonth)}.`, 'Du kannst die Einstellung heute noch rückgängig machen, solange nichts anderes passiert ist.'], okLabel: 'Einstellen' },
                        () => { const r = s.hireApplicant(a.id, ty, tsel === 'WERKSTUDENT' ? 'WERKSTUDENT' : undefined); notify(r.message, r.ok); }); }}>Einstellen</Btn>
                    <Btn tone="ghost" onClick={() => s.rejectApplicant(a.id)}>Absagen</Btn>
                  </div>
                  <div className="mt-1 text-[0.6875rem] text-slate-500">{t === 'MINIJOB' ? '💶 Minijob: keine Garantiestunden, Lohn nur für geleistete Einsätze (Grenze 603 €/Monat).' : tr(`💶 ≈ ${eur(a.desiredHourlyGross * ECON.guaranteedHours[tCore] * (1 + ECON.socialRate + ECON.leaveRate))} Fixkosten/Monat durch Garantiestunden`)}</div>
                </div>
              );
            })}
            {s.applicants.length === 0 && <Empty icon="📬">Neue Bewerbungen kommen jede Woche.</Empty>}
          </div>
        </Card>

        <Card title={`Team (${crew.filter((e) => e.employmentType !== 'INHABER').length} Angestellte + Inhaber)`} subtitle="Gespräche, Gehalt, Kurse, Verträge und Kündigungen findest du im Mitarbeiter-Center.">
          <ul className="space-y-1.5">
            {crew.map((e) => (
              <li key={e.id} className="subcard flex items-center justify-between gap-2 p-2 text-sm" data-testid={`roster-${e.id}`}>
                <Avatar role={empSprite(e)} gender={e.gender} name={e.name} age={e.age} exhaustion={e.exhaustion} morale={e.morale} size={40} /><div className="min-w-0 flex-1"><div className="truncate font-medium">{e.name}</div><div className="text-xs text-slate-400">{trN(e.shiftsWorked, 'Schichten')} · Moral {Math.round(e.morale)} %</div><div className="mt-0.5"><EmpBadges e={e} day={s.day} /></div></div>
                <Btn size="sm" tone="ghost" onClick={() => { useStaffUi.getState().setOpen(e.id); goStaff(); }} data-testid={`manage-${e.id}`}>👥 Verwalten</Btn>
              </li>
            ))}
            {crew.length === 0 && <Empty icon="👷">Noch niemand im Team – stelle jemanden aus den Bewerbungen ein.</Empty>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
