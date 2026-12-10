import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { assignError, fitFor, rankFor } from '../engine/staffHub';
import type { GameData } from '../types/state';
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
          : emp ? <span>👷 <b>{emp.name}</b> <Badge tone="sky" title="So gut passt die Person aktuell zu diesem Auftrag (Erfahrung, Neigung, Erschöpfung, Zertifikate).">Eignung {fitFor(s, emp, c.offer, { contractId: c.id }).score} %</Badge></span>
          : <span className="font-medium text-amber-300" data-testid={`assign-none-${c.id}`}>⚠ Niemand zugewiesen – der Einsatz fällt aus!</span>}
        {emp && !partner && <Btn size="sm" tone="ghost" data-testid={`unassign-${c.id}`} onClick={() => run(act().unassignContract(c.id))}>Entfernen</Btn>}
      </div>
      {!partner && <Btn size="lg" tone={emp ? 'ghost' : 'primary'} className="mt-2 w-full" data-testid={`assign-open-${c.id}`} onClick={() => setOpen((o) => !o)}>👥 {open ? 'Auswahl schließen' : emp ? 'Anderen Mitarbeiter zuweisen' : 'Mitarbeiter zuweisen'}</Btn>}
      {open && (
        <ul className="mt-2 space-y-1.5" aria-label="Mitarbeiter-Auswahl">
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
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-slate-100">📋 Zugewiesene Aufträge ({mine.length})</b>
        <Btn size="sm" data-testid={`job-add-${empId}`} onClick={() => setOpen((o) => !o)}>{open ? 'Schließen' : '＋ Auftrag zuweisen'}</Btn></div>
      {mine.length === 0 ? <p className="mt-1 text-slate-400">Noch keinem Auftrag zugeteilt.</p> : (
        <ul className="mt-1 space-y-1">{mine.map((c) => <li key={c.id} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate">{c.offer.clientName} – {c.offer.title}</span><Btn size="sm" tone="ghost" data-testid={`job-drop-${empId}-${c.id}`} onClick={() => run(act().unassignContract(c.id))}>Lösen</Btn></li>)}</ul>)}
      {open && (
        <ul className="mt-2 space-y-1.5" aria-label="Aufträge zur Auswahl">
          {others.length === 0 && <li className="text-slate-400">Keine weiteren aktiven Aufträge.</li>}
          {others.map((c) => { const err = assignError(s, c.id, empId); const f = fitFor(s, emp, c.offer, { contractId: c.id }); const cur = s.employees.find((x) => x.id === c.assignedEmployeeId);
            return (<li key={c.id} className="subcard flex flex-wrap items-center justify-between gap-2 p-2"><span className="min-w-0 flex-1"><span className="block truncate text-slate-100">{c.offer.clientName} – {c.offer.title}</span><span className="text-slate-400">{cur ? `aktuell ${cur.name.split(' ')[0]}` : 'noch niemand'} · <Badge tone={f.score >= 65 ? 'green' : f.score >= 45 ? 'amber' : 'red'} title="Eignung dieser Person für genau diesen Auftrag.">Eignung {f.score} %</Badge></span>{err && <span className="block text-rose-300">{err}</span>}</span>
              <Btn size="sm" disabled={!!err} data-testid={`job-do-${empId}-${c.id}`} onClick={() => { run(act().reassignContract(c.id, empId)); setOpen(false); }}>Zuweisen</Btn></li>); })}
        </ul>)}
    </section>
  );
}
