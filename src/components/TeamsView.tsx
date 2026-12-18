import { empSprite } from './Sprite';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import { crewList, MAX_CREW_SIZE, type FleetCrew } from '../engine/fleetOps';
import { RANK_INFO, hierarchy, rankOf, syncOf, teamStats } from '../engine/teams';
import { crewCheck } from '../engine/teamAssign';
import { Avatar } from './Visuals';
import Tip from './Tip';
import { Badge, Bar, Btn, Card, Empty, PageHeader } from './ui';
import { AppSelect } from './AppSelect';

const SYNC_TIP = 'Eingespieltheit: wächst mit jedem gemeinsamen Arbeitstag bei gleicher Besetzung (+3…5 %/Tag). Umbesetzung oder Leiterwechsel kostet einen Teil. Wirkt auf Tempo (≤ −6 % Zeit), Sorgfalt (≤ +2,5 Qualität), Ermüdung (≤ −8 %) und Kreuzkontamination.';

function CrewAssign({ c }: { c: FleetCrew }) {
  const s = useGameStore() as unknown as GameData; const act = useGameStore.getState; const flash = useUiStore((u) => u.flash);
  const [open, setOpen] = useState(false);
  const mine = s.contracts.filter((k) => k.crewId === c.id && c.memberIds.includes(k.assignedEmployeeId));
  const others = s.contracts.filter((k) => !mine.includes(k) && !k.subcontractedToPartner);
  const run = (r: { ok: boolean; message: string }) => flash(r.message, r.ok ? 'green' : 'amber');
  return (
    <div className="mt-2 rounded-lg bg-slate-950/60 p-2 ring-1 ring-slate-800" data-testid={`crew-jobs-${c.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><b>📋 Aufträge der Crew ({mine.length})</b>
        <Btn size="sm" disabled={!c.memberIds.length} data-testid={`crew-add-${c.id}`} onClick={() => setOpen((o) => !o)}>{open ? 'Schließen' : '＋ Auftrag zuweisen'}</Btn></div>
      {mine.length === 0 ? <p className="mt-1 text-xs text-slate-400">Noch kein Auftrag – große Objekte (Büro, Praxis, Bauendreinigung, Konzern) eignen sich für eine Crew.</p> : (
        <ul className="mt-1 space-y-1 text-xs">{mine.map((k) => <li key={k.id} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate">{k.offer.title} <span className="text-slate-500">· ausführend {s.employees.find((e) => e.id === k.assignedEmployeeId)?.name}</span></span>
          <Btn size="sm" tone="ghost" data-testid={`crew-drop-${c.id}-${k.id}`} onClick={() => run(act().unassignContract(k.id))}>Lösen</Btn></li>)}</ul>)}
      {open && (
        <ul className="mt-2 space-y-1.5" aria-label="Aufträge zur Auswahl">
          {others.length === 0 && <li className="text-xs text-slate-400">Keine weiteren aktiven Aufträge.</li>}
          {others.map((k) => { const chk = crewCheck(s, c, k.id); const okN = chk.filter((m) => !m.err).length;
            return (<li key={k.id} className="subcard min-w-0 p-2 text-xs" data-testid={`crew-cand-${c.id}-${k.id}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 flex-1 truncate text-slate-100">{k.offer.title}</span>
                <Btn size="sm" disabled={!okN} data-testid={`crew-do-${c.id}-${k.id}`} onClick={() => { run(act().assignCrewToContract(k.id, c.id)); setOpen(false); }}>Crew zuweisen</Btn></div>
              <div className="mt-1 flex flex-wrap gap-1">{chk.map((m) => <Badge key={m.emp.id} tone={m.err ? 'red' : m.fit >= 65 ? 'green' : 'amber'} title={m.err ?? `Eignung ${m.fit} % – kann den Einsatz übernehmen.`}>{RANK_INFO[m.rank].icon} {m.emp.name.split(' ')[0]} {m.err ? '✕' : `${m.fit} %`}</Badge>)}</div>
              {chk.some((m) => m.err) && <div className="mt-0.5 text-rose-300">{chk.find((m) => m.err)?.err}</div>}
            </li>); })}
        </ul>)}
    </div>
  );
}

function CrewCard({ c }: { c: FleetCrew }) {
  const s = useGameStore() as unknown as GameData; const act = useGameStore.getState; const flash = useUiStore((u) => u.flash);
  const [nm, setNm] = useState(c.name); const [edit, setEdit] = useState(false);
  const run = (r: { ok: boolean; message: string }) => flash(r.message, r.ok ? 'green' : 'amber');
  const st = teamStats(s, c); const h = hierarchy(s, c); const sync = syncOf(c);
  const free = s.employees.filter((e) => !crewList(s).some((x) => x.memberIds.includes(e.id)));
  return (
    <div className="subcard min-w-0 p-3 text-sm" data-testid={`team-${c.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {edit ? <span className="flex gap-1"><input className="field w-40" aria-label="Crew-Name" data-testid={`team-name-${c.id}`} value={nm} onChange={(e) => setNm(e.target.value)} /><Btn size="sm" data-testid={`team-save-${c.id}`} onClick={() => { run(act().renameCrew(c.id, nm)); setEdit(false); }}>OK</Btn></span>
          : <b className="text-base">🧑‍🤝‍🧑 {c.name} <button aria-label="Umbenennen" className="ml-1 text-xs text-slate-400 hover:text-sky-300" data-testid={`team-rename-${c.id}`} onClick={() => setEdit(true)}>✎</button></b>}
        <Btn size="sm" tone="ghost" onClick={() => { act().deleteCrew(c.id); flash('Crew aufgelöst.', 'green'); }}>Auflösen</Btn>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" data-testid={`team-stats-${c.id}`}>
        <Badge tone="slate" title="Durchschnittliches Tempo der Mitglieder.">⚡ Tempo {st.tempo}</Badge>
        <Badge tone="slate" title="Durchschnittliche Sorgfalt der Mitglieder.">🧽 Sorgfalt {st.care}</Badge>
        <Badge tone={st.rki ? 'green' : 'slate'} title="Mindestens eine Person mit RKI-Zertifikat (Praxis/Hygiene-Aufträge).">🧬 RKI {st.rki ? '✓' : '–'}</Badge>
        <Badge tone={st.height ? 'green' : 'slate'} title="Mindestens eine Person mit Höhenarbeit-Zertifikat (Glas/Fassade).">🪜 Höhe {st.height ? '✓' : '–'}</Badge>
        <Badge tone={st.exhaustion >= 70 ? 'red' : st.exhaustion >= 45 ? 'amber' : 'green'} title="Durchschnittliche Erschöpfung der Crew.">😓 {st.exhaustion} %</Badge>
      </div>
      <div className="mt-2" data-testid={`team-sync-${c.id}`}>
        <Tip title="Eingespieltheit" text={SYNC_TIP}><span className="text-xs font-medium text-slate-200">🤝 Eingespieltheit {sync} %</span></Tip>
        <Bar value={sync} tone={sync >= 60 ? 'emerald' : sync >= 30 ? 'amber' : 'rose'} tip={SYNC_TIP} />
        <div className="text-[11px] text-slate-400">{c.memberIds.length < 2 ? 'Ab 2 Personen wächst die Eingespieltheit.' : `Wirkung: ${st.hoursPct} % schneller · +${st.qBonus} Qualität`}</div>
      </div>
      {h.needsLeader && <div className="mt-2 rounded-md bg-amber-950/50 p-2 text-xs text-amber-200 ring-1 ring-amber-700" data-testid={`team-needs-leader-${c.id}`}><Tip title="Teamleiter fehlt" text="Ab 3 Personen braucht ein Team einen Leiter: ohne ihn ist die Abstimmung schlechter (Dauer +4 %, Qualität −1,5). Ernenne ein Mitglied mit ⭐."><span>⚠ Ab 3 Personen fehlt ein Teamleiter – Koordinationsabzug (Dauer +4 %, Qualität −1,5).</span></Tip></div>}
      <ul className="mt-2 space-y-1.5" aria-label={`Mitglieder ${c.name}`}>
        {c.memberIds.map((id) => { const e = s.employees.find((x) => x.id === id); if (!e) return null; const rk = rankOf(s, c, e); const info = RANK_INFO[rk];
          return (<li key={id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/60 p-1.5" data-testid={`team-m-${c.id}-${id}`}>
            <span className="flex min-w-0 items-center gap-2"><Avatar role={empSprite(e)} gender={e.gender} name={e.name} size={30} age={e.age} exhaustion={e.exhaustion} morale={e.morale} />
              <span className="min-w-0"><span className="block truncate text-slate-100">{e.name}</span>
                <span className="flex flex-wrap gap-1"><Tip title={info.label} text={info.tip}><Badge tone={rk === 'LEADER' ? 'amber' : rk === 'SKILLED' ? 'sky' : 'slate'}>{info.icon} {info.label}</Badge></Tip>
                  {e.revealedTraits.includes('EINZELGAENGER') && <Tip title="Einzelgänger" text="Arbeitet allein am besten (+1 Qualität solo). Im Team ab 3 Personen sinkt die Stimmung und die Eingespieltheit wächst nur halb so schnell."><Badge tone="slate">🐺 Einzelgänger</Badge></Tip>}
                  {e.revealedTraits.includes('NOERGELER') && <Tip title="Nörgler" text="Drückt Stimmung und Eingespieltheit der Kollegen. Teamleiter fängt 60 % auf; allein arbeiten oder Gespräch hilft."><Badge tone="red">😒 Nörgler</Badge></Tip>}</span></span></span>
            <span className="flex shrink-0 gap-1">
              <Btn size="sm" tone={rk === 'LEADER' ? 'primary' : 'ghost'} aria-label={rk === 'LEADER' ? 'Leitung abgeben' : `${e.name} zum Teamleiter`} title="Teamleiter festlegen" data-testid={`team-lead-${c.id}-${id}`} onClick={() => run(act().setCrewLeader(c.id, rk === 'LEADER' ? null : id))}>⭐</Btn>
              <Btn size="sm" tone="ghost" aria-label={`${e.name} entfernen`} data-testid={`team-rm-${c.id}-${id}`} onClick={() => run(act().setCrewMember(c.id, id, false))}>✕</Btn></span>
          </li>); })}
      </ul>
      {st.notes.length > 0 && <ul className="mt-2 space-y-0.5 text-xs" data-testid={`team-chem-${c.id}`}>{st.notes.map((n, i) => <li key={i} className={n.good ? 'text-emerald-300' : 'text-amber-300'}>{n.good ? '💚' : '⚠'} {n.text}</li>)}</ul>}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <AppSelect aria-label="Mitglied hinzufügen" data-testid={`team-add-${c.id}`} className="field" value="" disabled={c.memberIds.length >= MAX_CREW_SIZE} onChange={(e) => e.target.value && run(act().setCrewMember(c.id, e.target.value, true))}>
          <option value="">{c.memberIds.length >= MAX_CREW_SIZE ? `Voll (${MAX_CREW_SIZE})` : '+ Mitglied…'}</option>{free.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</AppSelect>
        <AppSelect aria-label="Fahrzeug der Crew" className="field" value={c.vehicleId ?? ''} onChange={(e) => run(act().setCrewVehicle(c.id, e.target.value || null))}>
          <option value="">Kein Fahrzeug</option>{s.fleet.map((v) => <option key={v.id} value={v.id}>{v.modelName.slice(0, 24)}</option>)}</AppSelect>
      </div>
      <CrewAssign c={c} />
    </div>
  );
}

/** v1.32: Mitarbeiter → Teams/Kolonnen: Hierarchie, Eingespieltheit, Charakter-Chemie, Zuweisung an Aufträge. */
export function TeamsView() {
  const s = useGameStore() as unknown as GameData; const act = useGameStore.getState; const flash = useUiStore((u) => u.flash);
  const [name, setName] = useState(''); const crews = crewList(s);
  return (
    <div className="space-y-4" data-testid="teams-view">
      <PageHeader title="🧑‍🤝‍🧑 Teams & Kolonnen" hint="Feste Teams arbeiten mit der Zeit besser zusammen. Mit Teamleiter, Fachkräften und Neulingen – und passenden Charakteren." />
      <Card title={`Kolonnen (${crews.length}/6)`} subtitle="Je Team max. 4 Personen. Ein Mitarbeiter gehört zu höchstens einem Team. Fahrzeug-Zuordnung auch unter Lager → Fuhrpark.">
        <div className="mb-3 flex gap-2"><input className="field max-w-xs" placeholder="Name (z. B. Kolonne Nord)" aria-label="Name der neuen Kolonne" data-testid="team-new-name" value={name} onChange={(e) => setName(e.target.value)} />
          <Btn size="sm" data-testid="team-new" onClick={() => { const r = act().createCrew(name); flash(r.message, r.ok ? 'green' : 'amber'); setName(''); }}>＋ Neue Kolonne</Btn></div>
        {!crews.length && <Empty icon="🧑‍🤝‍🧑">Noch kein Team. Lege eine Kolonne an und füge 2–4 Mitarbeiter hinzu – die Eingespieltheit wächst mit jedem gemeinsamen Arbeitstag.</Empty>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{crews.map((c) => <CrewCard key={c.id} c={c} />)}</div>
      </Card>
    </div>
  );
}
