/** v1.20 Entwicklung: Erfahrung je Bereich, Anlagen (Potenzial), Spezialisierung, Gehalt & Position. Stufe 1 kompakt, ab Stufe 2 voller Block. */
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { stageOf } from '../engine/stage';
import { Bar, Badge, Btn, eur } from './ui';
import type { Applicant, Employee, SkillId } from '../types/game';
import { APT_LABEL, LEVEL_XP, SKILLS, SKILL_INFO, ceilXp, levelOf, realization, skillsOfApplicant, specsOf, SPEC_LEVEL } from '../engine/skills';
import { CAREER, ROLE_INFO, ROLE_LIST, raiseDue, roleReqs, wageGap } from '../engine/career';
import type { GameData } from '../types/state';

const aptTone = (a: number) => (a === 2 ? 'green' : a === 1 ? 'sky' : 'slate') as 'green' | 'sky' | 'slate';
const stars = (a: number) => '★'.repeat(a + 1) + '☆'.repeat(2 - a);

/** Kompakte Zeile: Neigung, Spezialisierung, Entfaltung. */
export function SkillChips({ emp }: { emp: Employee }) {
  const sk = emp.skills; if (!sk) return null;
  const best = [...SKILLS].filter((id) => sk.seen.includes(id)).sort((a, b) => sk.apt[b] - sk.apt[a] || sk.xp[b] - sk.xp[a])[0];
  const specs = specsOf(emp); const real = Math.round(Math.max(...SKILLS.map((id) => realization(sk, id))) * 100);
  return (
    <div className="mt-2 flex flex-wrap gap-1" data-testid="skill-chips">
      {best ? <Badge tone={aptTone(sk.apt[best])} title={`Anlage: ${APT_LABEL[sk.apt[best]]}`}>🎯 Neigung {SKILL_INFO[best].icon} {SKILL_INFO[best].label.split(' ')[0]} {stars(sk.apt[best])}</Badge> : <Badge title="Zeigt sich mit der Praxis">❓ Neigung noch unbekannt</Badge>}
      <Badge tone={specs.length ? 'violet' : 'slate'} title="Ab Stufe 3 in einem Bereich">🏅 {specs.length ? specs.map((id) => SKILL_INFO[id].spec).join(', ') : 'Spezialisierung: noch keine'}</Badge>
      <Badge tone="slate" title="Wie viel vom erreichbaren Potenzial schon entfaltet ist">🌱 Entfaltung {real} %</Badge>
      {emp.role && <Badge tone="amber">{ROLE_INFO[emp.role].icon} {ROLE_INFO[emp.role].label.split(' ')[0]}</Badge>}
      {emp.raiseWish && <Badge tone="amber">💶 Gehaltswunsch</Badge>}
    </div>
  );
}

function SkillRow({ emp, id }: { emp: Employee; id: SkillId }) {
  const sk = emp.skills!; const xp = sk.xp[id]; const L = levelOf(xp); const next = LEVEL_XP[Math.min(5, L + 1)]; const seen = sk.seen.includes(id); const cap = ceilXp(sk.apt[id]);
  const prog = L >= 5 ? 100 : ((xp - LEVEL_XP[L]) / (next - LEVEL_XP[L])) * 100;
  return (
    <div className="text-xs" data-testid={`skill-${id}`}>
      <div className="mb-0.5 flex flex-wrap items-center justify-between gap-1">
        <span className="text-slate-200">{SKILL_INFO[id].icon} {SKILL_INFO[id].label}</span>
        <span className="flex items-center gap-1">
          {L >= SPEC_LEVEL && <Badge tone="violet" title={SKILL_INFO[id].effects.join(' · ')}>🏅 {SKILL_INFO[id].spec}</Badge>}
          {seen ? <Badge tone={aptTone(sk.apt[id])} title={`Obergrenze: Stufe ${levelOf(cap)}`}>{stars(sk.apt[id])} {APT_LABEL[sk.apt[id]]}</Badge> : <Badge title="Wird mit Praxis oder Kurs sichtbar">❓ verborgen</Badge>}
        </span>
      </div>
      <Bar value={prog} tone={L >= SPEC_LEVEL ? 'violet' : 'sky'} right={`Stufe ${L}${L >= 5 ? ' (max)' : ''}`} />
      {seen && <div className="mt-0.5 text-[11px] text-slate-400">Entfaltung {Math.round(realization(sk, id) * 100)} % von Stufe {levelOf(cap)}</div>}
    </div>
  );
}

/** Voller Block (Stufe 2–3): Bereiche, Spezialisierungen, Lohn & Position, Vertragshistorie. */
export function SkillPanel({ emp }: { emp: Employee }) {
  const s = useGameStore() as unknown as GameData & { giveRaise: (id: string, a?: number) => { message: string }; setStaffRole: (id: string, r: Employee['role'] | null) => { message: string } };
  const stage = stageOf(s.day, useSettingsStore((x) => x.guidance)); const [msg, setMsg] = useState('');
  const sk = emp.skills; if (!sk) return null;
  const crew = emp.employmentType !== 'INHABER'; const gap = wageGap(emp);
  if (stage < 2) return <SkillChips emp={emp} />;
  return (
    <div className="mt-3 rounded-lg bg-slate-900/60 p-2.5" data-testid={`skillpanel-${emp.id}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1"><b className="text-sm text-slate-100">🌱 Entwicklung</b><SkillChips emp={emp} /></div>
      <div className="grid gap-2 sm:grid-cols-2">{SKILLS.map((id) => <SkillRow key={id} emp={emp} id={id} />)}</div>
      {crew && (
        <div className="mt-3 space-y-2 text-xs" data-testid="career">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={raiseDue(emp) ? 'amber' : 'slate'}>💶 {emp.hourlyGross.toFixed(2)} €/h</Badge>
            <span className="text-slate-400">{gap >= 0.1 ? `Fachprämie offen: ${gap.toFixed(2)} €/h${emp.raiseWish ? ` · Wunsch seit Tag ${emp.raiseWish.day + 1}` : ''}` : 'Lohn passt zur Erfahrung.'}</span>
            <Btn size="sm" tone={raiseDue(emp) ? 'primary' : 'ghost'} disabled={gap < 0.1} onClick={() => setMsg(s.giveRaise(emp.id).message)} data-testid="raise-btn">Gehalt anpassen ({CAREER.raiseFee} €)</Btn>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {ROLE_LIST.map((r) => { const req = roleReqs(emp, r); const on = emp.role === r; return (
              <button key={r} disabled={!on && req.length > 0} onClick={() => setMsg(s.setStaffRole(emp.id, on ? null : r).message)} data-testid={`role-${r}`} className={`rounded-lg p-2 text-left ring-1 disabled:opacity-50 ${on ? 'bg-amber-900/40 ring-amber-500' : 'bg-slate-800 ring-slate-700 hover:bg-slate-700'}`}>
                <b className="text-slate-100">{ROLE_INFO[r].icon} {ROLE_INFO[r].label}</b>
                <div className="text-slate-400">{ROLE_INFO[r].effects[0]} · +{ROLE_INFO[r].premium.toFixed(2)} €/h</div>
                <div className={on ? 'text-amber-300' : req.length ? 'text-rose-300' : 'text-emerald-300'}>{on ? 'aktiv – antippen zum Abgeben' : req.length ? req[0] : `bereit · ${CAREER.roleFee} € Vertragsänderung`}</div>
              </button>
            ); })}
          </div>
          {(emp.contractLog ?? []).length > 0 && <ul className="list-disc pl-4 text-slate-400" data-testid="contract-log">{(emp.contractLog ?? []).slice(-3).reverse().map((x, i) => <li key={i}>Tag {x.day + 1}: {x.text}</li>)}</ul>}
          <div className="text-slate-500">Monatsverdienst bisher {eur(emp.monthlyEarningsGross)} brutto.</div>
        </div>
      )}
      {msg && <p className="mt-2 text-xs text-emerald-300" role="status">{msg}</p>}
    </div>
  );
}

/** Bewerber: erkannte Neigungen und Vorerfahrung (verborgene Anlagen bleiben unsichtbar). */
export function ApplicantSkills({ a }: { a: Applicant }) {
  const stage = stageOf(useGameStore((x) => x.day), useSettingsStore((x) => x.guidance));
  const sk = skillsOfApplicant(a); const seen = SKILLS.filter((id) => sk.seen.includes(id)); const hidden = SKILLS.length - seen.length;
  const exp = [...SKILLS].sort((x, y) => sk.xp[y] - sk.xp[x]).filter((id) => levelOf(sk.xp[id]) >= 1).slice(0, stage >= 2 ? 3 : 1);
  return (
    <div className="mt-2 flex flex-wrap gap-1" data-testid="applicant-skills">
      {seen.map((id) => <Badge key={id} tone={aptTone(sk.apt[id])} title={`Anlage: ${APT_LABEL[sk.apt[id]]}`}>🎯 {SKILL_INFO[id].icon} {stage >= 2 ? `${SKILL_INFO[id].label.split(' ')[0]} ${stars(sk.apt[id])}` : APT_LABEL[sk.apt[id]]}</Badge>)}
      {hidden > 0 && <Badge title="Weitere Anlagen zeigen sich erst mit Praxis und Kursen">❓ {stage >= 2 ? `${hidden} Anlagen verborgen` : 'Mehr Neigungen verborgen'}</Badge>}
      {exp.map((id) => <Badge key={id} tone="slate" title="Aus Lebenslauf und Zertifikaten">📋 Erfahrung {SKILL_INFO[id].icon} Stufe {levelOf(sk.xp[id])}</Badge>)}
    </div>
  );
}
