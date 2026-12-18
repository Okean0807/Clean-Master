import { tr } from '../i18n';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { assignError, fitFor, rankFor } from '../engine/staffHub';
import type { GameData } from '../types/state';
import { crewList } from '../engine/fleetOps';
import { crewCheck } from '../engine/teamAssign';
import { RANK_INFO, hierarchy } from '../engine/teams';
import Tip from './Tip';
import { Badge, Btn } from './ui';

/** v1.31: Zuweisung direkt am Vertrag. Zeigt, wer eingeteilt ist (oder eine klare Warnung), und öffnet mit einem Klick eine Auswahl mit Eignung, Frische und Minijob-/Regel-Prüfung. */
export function ContractAssign({ contractId }: { contractId: string }) {
  const s = useGameStore() as unknown as GameData; const act = useGameStore.getState; const flash = useUiStore((u) => u.flash);
  const [open, setOpen] = useState(false);
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return null;
  const emp = s.employees.find((x) => x.id === c.assignedEmployeeId);
  const partner = c.subcontractedToPartner;
  const ranked = open ? rankFor(s, c.offer, { contractId: c.id, includeFounder: true }) : [];
  const run = (r: { ok: boolean; message: string }) => flash(r.message, r.ok ? 'green' : 'amber');
  return (
    <div className={`mt-2 rounded-lg p-2 ring-1 ${emp || partner ? 'bg-slate-950/60 ring-slate-800' : 'bg-amber-950/40 ring-amber-700'}`} data-testid={`assign-${c.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        {partner ? <span>🤝 Läuft über Partner-Firma</span>
          : emp ? <span>👷 <b>{emp.name}</b> <Badge tone="sky" title="So gut passt die Person aktuell zu diesem Auftrag (Erfahrung, Neigung, Erschöpfung, Zertifikate).">Eignung {fitFor(s, emp, c.offer, { contractId: c.id }).score} %</Badge>{c.crewId && crewList(s).some((x) => x.id === c.crewId && x.memberIds.includes(emp.id)) && <Tip title="Crew-Auftrag" text="Dieser Auftrag gehört einer ganzen Crew. Ausführend ist diese Person; Eingespieltheit und Hierarchie der Crew wirken auf Tempo und Qualität."><Badge tone="green">🧑‍🤝‍🧑 {crewList(s).find((x) => x.id === c.crewId)?.name} · 🤝 {Math.round(crewList(s).find((x) => x.id === c.crewId)?.sync ?? 0)} %</Badge></Tip>}</span>
          : <span className="font-medium text-amber-300" data-testid={`assign-none-${c.id}`}>⚠ Niemand zugewiesen – der Einsatz fällt aus!</span>}
        {emp && !partner && <Btn size="sm" tone="ghost" data-testid={`unassign-${c.id}`} onClick={() => run(act().unassignContract(c.id))}>Entfernen</Btn>}
      </div>
      {!partner && <Btn size="lg" tone={emp ? 'ghost' : 'primary'} className="mt-2 w-full" data-testid={`assign-open-${c.id}`} onClick={() => setOpen((o) => !o)}>👥 {tr(open ? 'Auswahl schließen' : emp ? 'Anderen Mitarbeiter zuweisen' : 'Mitarbeiter zuweisen')}</Btn>}
      {open && (
        <ul className="mt-2 space-y-1.5" aria-label="Mitarbeiter-Auswahl">
          {crewList(s).length > 0 && (
            <li className="rounded-lg bg-slate-950/50 p-2 ring-1 ring-sky-900" data-testid={`crew-pick-${c.id}`}>
              <div className="text-xs font-semibold text-sky-300">🧑‍🤝‍🧑 Ganze Crew einteilen <span className="font-normal text-slate-400">– für große Objekte: alle verfügbaren Mitglieder arbeiten mit (kürzere Dauer), jede Person wird bezahlt (Minijob-Grenze wird je Person geprüft)</span></div>
              <ul className="mt-1.5 space-y-1.5">{crewList(s).map((cr) => { const chk = crewCheck(s, cr, c.id); const okN = chk.filter((m) => !m.err).length; const h = hierarchy(s, cr);
                return (<li key={cr.id} className="subcard p-2 text-xs" data-testid={`crew-opt-${c.id}-${cr.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 flex-1"><b className="text-sm text-slate-100">{cr.name}</b> <Tip title="Eingespieltheit" text="Wächst mit jedem gemeinsamen Arbeitstag bei gleicher Besetzung und verbessert Tempo, Qualität und Ermüdung."><Badge tone={(cr.sync ?? 0) >= 60 ? 'green' : 'amber'}>🤝 {Math.round(cr.sync ?? 0)} %</Badge></Tip> {h.needsLeader && <Tip title="Teamleiter fehlt" text="Ab 3 Personen ohne Leiter: Koordinationsabzug (Dauer +4 %, Qualität −1,5)."><Badge tone="red">⚠ Leiter fehlt</Badge></Tip>}</span>
                    <Btn size="sm" disabled={!okN || cr.memberIds.length === 0} data-testid={`crew-assign-${c.id}-${cr.id}`} onClick={() => { run(act().assignCrewToContract(c.id, cr.id)); setOpen(false); }}>Crew zuweisen</Btn></div>
                  <div className="mt-1 flex flex-wrap gap-1">{chk.map((m) => <Badge key={m.emp.id} tone={m.err ? 'red' : m.fit >= 65 ? 'green' : 'amber'} title={m.err ?? `${RANK_INFO[m.rank].label}: Eignung ${m.fit} %${m.emp.employmentType === 'MINIJOB' ? ' · Minijob ≤ 603 € geprüft' : ''}`}>{RANK_INFO[m.rank].icon} {m.emp.name.split(' ')[0]} {m.err ? '✕' : `${m.fit} %`}</Badge>)}</div>
                  {chk.some((m) => m.err && !m.current) && <div className="mt-0.5 text-rose-300">{chk.find((m) => m.err)?.err}</div>}
                  {cr.memberIds.length === 0 && <div className="mt-0.5 text-slate-400">Noch keine Mitglieder (Mitarbeiter → Teams).</div>}
                </li>); })}</ul>
            </li>)}
          {ranked.length === 0 && <li className="text-xs text-slate-400">Noch kein Team – stelle zuerst jemanden ein (Mitarbeiter → Bewerbungen).</li>}
          {ranked.map(({ emp: e, fit }) => {
            const err = e.id === c.assignedEmployeeId ? 'Bereits eingeteilt.' : (fit.blocked ? fit.warns[0] ?? 'Nicht verfügbar.' : assignError(s, c.id, e.id));
            return (
              <li key={e.id} className="subcard flex flex-wrap items-center justify-between gap-2 p-2 text-xs" data-testid={`cand-${c.id}-${e.id}`}>
                <span className="min-w-0 flex-1"><b className="text-sm text-slate-100">{e.name}</b>
                  <span className="mt-0.5 flex flex-wrap gap-1">
                    <Badge tone={fit.score >= 65 ? 'green' : fit.score >= 45 ? 'amber' : 'red'} title="Eignung für genau diesen Auftrag: Erfahrung, Neigung, Zertifikate, Erschöpfung, Doppelbelegung.">Eignung {fit.score} %</Badge>
                    <Badge tone={e.exhaustion >= 70 ? 'red' : e.exhaustion >= 45 ? 'amber' : 'green'} title="Erschöpfung: Je höher, desto langsamer und fehleranfälliger. Ab 70 % drohen Fehler und Krankmeldungen.">😓 {Math.round(e.exhaustion)} %</Badge>
                    {e.employmentType === 'MINIJOB' && <Badge tone={err && /603|Minijob/.test(err) ? 'red' : 'slate'} title="Minijob: Der Monatsverdienst darf 603 € nicht überschreiten.">Minijob ≤ 603 €</Badge>}
                  </span>
                  {err && <span className="mt-0.5 block text-rose-300">{err}</span>}
                </span>
                <Btn size="sm" disabled={!!err} data-testid={`assign-do-${c.id}-${e.id}`} onClick={() => { run(act().reassignContract(c.id, e.id)); setOpen(false); }}>Zuweisen</Btn>
              </li>);
          })}
        </ul>
      )}
    </div>
  );
}

/** v1.31: Im Mitarbeiter-Profil – welche Aufträge hat die Person, und ein Klick zum Zuweisen/Lösen. */
export function AssignedJobs({ empId }: { empId: string }) {
  const s = useGameStore() as unknown as GameData; const act = useGameStore.getState; const flash = useUiStore((u) => u.flash);
  const [open, setOpen] = useState(false);
  const emp = s.employees.find((x) => x.id === empId); if (!emp) return null;
  const mine = s.contracts.filter((c) => c.assignedEmployeeId === empId);
  const others = s.contracts.filter((c) => c.assignedEmployeeId !== empId && !c.subcontractedToPartner);
  const run = (r: { ok: boolean; message: string }) => flash(r.message, r.ok ? 'green' : 'amber');
  return (
    <section aria-label="Zugewiesene Aufträge" data-testid={`jobs-${empId}`} className="rounded-lg bg-slate-950/60 p-2 ring-1 ring-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-slate-100">{`📋 ${tr('Zugewiesene Aufträge')} (${mine.length})`}</b>
        <Btn size="sm" data-testid={`job-add-${empId}`} onClick={() => setOpen((o) => !o)}>{open ? 'Schließen' : '＋ Auftrag zuweisen'}</Btn></div>
      {mine.length === 0 ? <p className="mt-1 text-slate-400">Noch keinem Auftrag zugeteilt.</p> : (
        <ul className="mt-1 space-y-1">{mine.map((c) => <li key={c.id} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate">{c.offer.title}</span><Btn size="sm" tone="ghost" data-testid={`job-drop-${empId}-${c.id}`} onClick={() => run(act().unassignContract(c.id))}>Lösen</Btn></li>)}</ul>)}
      {open && (
        <ul className="mt-2 space-y-1.5" aria-label="Aufträge zur Auswahl">
          {others.length === 0 && <li className="text-slate-400">Keine weiteren aktiven Aufträge.</li>}
          {others.map((c) => { const err = assignError(s, c.id, empId); const f = fitFor(s, emp, c.offer, { contractId: c.id }); const cur = s.employees.find((x) => x.id === c.assignedEmployeeId);
            return (<li key={c.id} className="subcard flex flex-wrap items-center justify-between gap-2 p-2"><span className="min-w-0 flex-1"><span className="block truncate text-slate-100">{c.offer.title}</span><span className="text-slate-400">{cur ? `aktuell ${cur.name.split(' ')[0]}` : 'noch niemand'} · <Badge tone={f.score >= 65 ? 'green' : f.score >= 45 ? 'amber' : 'red'} title="Eignung dieser Person für genau diesen Auftrag.">Eignung {f.score} %</Badge></span>{err && <span className="block text-rose-300">{err}</span>}</span>
              <Btn size="sm" disabled={!!err} data-testid={`job-do-${empId}-${c.id}`} onClick={() => { run(act().reassignContract(c.id, empId)); setOpen(false); }}>Zuweisen</Btn></li>); })}
        </ul>)}
    </section>
  );
}
