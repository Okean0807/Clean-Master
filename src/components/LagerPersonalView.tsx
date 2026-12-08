import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { NEGATIVE_TRAITS, TRAIT_LABEL } from '../engine/applicantGenerator';
import { Bar, Badge, Btn, Card, Term, eur } from './ui';
import type { EmployeeStats, EmploymentType } from '../types/game';
import { ECON } from '../engine/simulation';

const STAT_LABEL: Record<keyof EmployeeStats, string> = { tempo: 'Tempo', sorgfalt: 'Sorgfalt', belastbarkeit: 'Belastbarkeit', zuverlaessigkeit: 'Zuverlässigkeit', chemieKompetenz: 'Chemie', kundenumgang: 'Kundenumgang', technikAffinitaet: 'Technik', stressresistenz: 'Stressresistenz' };

export default function LagerPersonalView() {
  const s = useGameStore();
  const [types, setTypes] = useState<Record<string, Exclude<EmploymentType, 'INHABER' | 'VORARBEITER'>>>({});
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={`Bewerbungen (${s.applicants.length}) – nur Lebenslauf, kein Gespräch`}>
        <p className="mb-2 text-xs text-slate-500">Familie vs. Flexibilität: Eltern sind sorgfältig, fallen aber bei kranken Kindern aus; Ungebundene sind flexibel, aber öfter unzuverlässig. Versteckte Eigenschaften zeigen sich erst im Betrieb.</p>
        <div className="space-y-2">
          {s.applicants.map((a) => (
            <div key={a.id} className="rounded border border-slate-800 bg-slate-950 p-2 text-sm">
              <div className="flex justify-between"><b>{a.name}, {a.age}</b><span>{a.desiredType} · {a.desiredHourlyGross.toFixed(2)} €/h</span></div>
              <div className="text-xs text-slate-400">{a.backgroundStory} {a.resumeSummary} Deutsch: {a.languageLevel}. {a.hasDrivingLicense ? 'Führerschein' : 'kein Führerschein'}.</div>
              <div className="text-xs text-slate-400">👪 {a.familyNote} · ✉ {a.coverLetterHint}</div>
              <div className="mt-1 flex flex-wrap gap-1">{a.certificates.map((c) => <Badge key={c} tone="sky">{c}</Badge>)}{a.visibleTraits.map((t) => <Badge key={t} tone={NEGATIVE_TRAITS.has(t) ? 'red' : 'green'}>{TRAIT_LABEL[t]}</Badge>)}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2"><select className="rounded border border-slate-700 bg-slate-900 p-1 text-xs" value={types[a.id] ?? (a.desiredType === 'VORARBEITER' ? 'VOLLZEIT' : a.desiredType)} onChange={(e) => setTypes({ ...types, [a.id]: e.target.value as 'MINIJOB' | 'TEILZEIT' | 'VOLLZEIT' })}><option value="MINIJOB">Minijob (keine Garantie)</option><option value="TEILZEIT">Teilzeit ({ECON.guaranteedHours.TEILZEIT} h garantiert)</option><option value="VOLLZEIT">Vollzeit ({ECON.guaranteedHours.VOLLZEIT} h garantiert)</option></select><Btn onClick={() => { const r = s.hireApplicant(a.id, types[a.id]); if (!r.ok) alert(r.message); }}>Einstellen</Btn><Btn tone="ghost" onClick={() => s.rejectApplicant(a.id)}>Absagen</Btn></div>
            </div>
          ))}
          {s.applicants.length === 0 && <p className="text-sm text-slate-500">Neue Bewerbungen kommen jede Woche.</p>}
        </div>
      </Card>
      <Card title={`Team (${s.employees.length})`}>
        <div className="space-y-2">
          {s.employees.map((e) => (
            <div key={e.id} className="rounded border border-slate-800 bg-slate-950 p-2 text-sm">
              <div className="flex justify-between"><b>{e.name}</b><span>{e.employmentType === 'INHABER' ? 'Inhaber' : e.employmentType === 'VORARBEITER' ? '★ Vorarbeiter' : e.employmentType} · {e.hourlyGross ? `${e.hourlyGross.toFixed(2)} €/h` : '–'}</span></div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 py-1 text-xs">
                {(Object.keys(STAT_LABEL) as (keyof EmployeeStats)[]).map((k) => <div key={k}>{STAT_LABEL[k]} {e.stats[k]}<Bar value={e.stats[k]} tone="sky" /></div>)}
              </div>
              <div className="flex flex-wrap items-center gap-1 text-xs">
                Erschöpfung {Math.round(e.exhaustion)}% · Moral {Math.round(e.morale)}% · Schichten {e.shiftsWorked} · Monat {eur(e.monthlyEarningsGross)}
                {e.revealedTraits.map((t) => <Badge key={t} tone={NEGATIVE_TRAITS.has(t) ? 'red' : 'green'}>{TRAIT_LABEL[t]}</Badge>)}
                {e.traits.length > e.revealedTraits.length && <Badge>? verborgen</Badge>}
                {e.childrenCount > 0 && <Badge tone="amber">👪 {e.childrenCount} Kind(er)</Badge>}
              </div>
              {e.id !== 'founder' && <div className="mt-2 flex gap-2"><Btn tone="ghost" onClick={() => { const r = s.promoteEmployee(e.id); alert(r.message); }}>Zum <Term k="Vorarbeiter" /> befördern</Btn><Btn tone="danger" onClick={() => confirm(`${e.name} kündigen?`) && s.fireEmployee(e.id)}>Kündigen</Btn></div>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
