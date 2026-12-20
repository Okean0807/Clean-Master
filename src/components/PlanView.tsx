import { tr, nf } from '../i18n';
import { wdList, wdShort } from '../i18n/weekday';
import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore, useGameMemo } from '../store/useGameStore';
import { SHIFTS, DAYS_PER_MONTH, ECON } from '../engine/simulation';
import { SERVICES } from '../data/catalog';
import { MINIJOB_LIMIT } from '../engine/tenderEngine';
import { CityDiorama } from './CityDiorama';
import LiveLeitstand from './LiveLeitstand';
import { conflicts, districtLayout, weekGrid } from '../engine/routing';
import type { ActiveContract, ShiftType } from '../types/game';
import { Badge, Bar, Btn, Card, Empty, PageHeader, eur } from './ui';
import { RoomScene } from './Visuals';
import Hint from './Hint';
import { useUiStore } from '../store/useUiStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { planSubsFor, stageOf } from '../engine/guide';
import BueroView from './BueroView';

type Sub = 'map' | 'week' | 'month' | 'pack';
const short = (c: ActiveContract) => c.offer.title.length > 22 ? c.offer.title.slice(0, 21) + '…' : c.offer.title;

function statusOf(c: ActiveContract, hasEmp: boolean): { tone: 'red' | 'amber' | 'green' | 'violet' | 'slate'; label: string; fill: string } {
  if (c.subcontractedToPartner) return { tone: 'violet', label: 'Partner', fill: '#8b5cf6' };
  if (!hasEmp) return { tone: 'slate', label: 'Kein Mitarbeiter', fill: '#64748b' };
  if (c.offer.isUrgentNotdienst) return { tone: 'red', label: 'Notdienst', fill: '#f43f5e' };
  if (c.satisfaction < 50) return { tone: 'amber', label: 'Kunde unzufrieden', fill: '#f59e0b' };
  return { tone: 'green', label: 'läuft', fill: '#10b981' };
}

function MapPanel() {
  const s = useGameStore();
  const setTab = useUiStore((u) => u.setTab);
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<'map' | 'dio'>('map');
  const baseLayout = useMemo(() => districtLayout(s), [s.setup, s.hq, s.outposts]);
  // Diorama-Layout: Stadtteile weiter auseinander (Kacheln überlappen nicht)
  const layout = useMemo(() => baseLayout.map((l) => l.isHq ? l : ({ ...l, x: Math.max(13, Math.min(87, 50 + (l.x - 50) * 1.3)), y: Math.max(11, Math.min(89, 50 + (l.y - 50) * 1.28)) })), [baseLayout]);
  const byDistrict = (id: string) => s.contracts.filter((c) => c.offer.districtId === id);
  const emp = (id: string) => s.employees.find((e) => e.id === id);
  const selD = sel ? layout.find((l) => l.id === sel) : null;
  const tabBtn = (id: 'map' | 'dio', label: string) => <button type="button" data-testid={`view-${id}`} aria-pressed={view === id} onClick={() => setView(id)} className={`min-h-[34px] rounded-md px-3 text-xs ring-1 ${view === id ? 'bg-slate-700 text-white ring-slate-500' : 'bg-slate-900 text-slate-300 ring-slate-800'}`}>{label}</button>;
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5" data-testid="view-switch">{tabBtn('map', `🗺 ${tr('Stadtplan')}`)}{tabBtn('dio', `🏙 ${tr('Diorama')}`)}</div>
      {view === 'map' && <LiveLeitstand />}
      {view === 'dio' && (
        <Card title={`🏙 ${tr('Diorama')}`} subtitle={tr('Stadtteile, Objekte und Fahrzeuge als Szene.')}>
          <CityDiorama layout={layout} contracts={s.contracts} fleet={s.fleet} premise={s.hq?.premiseType ?? 'HOMEOFFICE_GARAGE'} selected={sel} onSelect={(id) => setSel(id === sel ? null : id)} onHq={() => setTab('st_chem')} onContract={(c) => setSel(c.offer.districtId)} statusOf={(c) => statusOf(c, !!emp(c.assignedEmployeeId))} vehicleFor={(c) => { const cr = (s.crews ?? []).find((x) => x.id === c.crewId); return cr?.vehicleId ? s.fleet.find((v) => v.id === cr.vehicleId) : undefined; }} />
        </Card>
      )}
      {selD && view === 'dio' && (
        <Card title={`📍 ${selD.name}${selD.isHq ? ' (Firmensitz)' : ''}`} right={<Btn size="sm" tone="ghost" onClick={() => setSel(null)}>Schließen</Btn>}>
          {byDistrict(selD.id).length === 0 ? <Empty icon="🏘">Hier gibt es noch keine Objekte.</Empty> : (
            <ul className="space-y-1.5">{byDistrict(selD.id).map((c) => { const e = emp(c.assignedEmployeeId); const st = statusOf(c, !!e); return (
              <li key={c.id} className="subcard p-2 text-sm"><div className="flex flex-wrap items-center justify-between gap-1"><span className="flex min-w-0 items-center gap-2"><RoomScene type={c.offer.serviceType} size={36} /><b className="truncate">{c.offer.title}</b></span><Badge tone={st.tone}>{st.label}</Badge></div>
                <div className="mt-1 flex flex-wrap gap-1 text-[0.6875rem] text-slate-400"><Badge>{tr(SERVICES[c.offer.serviceType].label)}</Badge><Badge>{c.offer.frequencyPerWeek ? c.scheduledDays.map((d) => wdShort(d)).join('/') : 'einmalig'}</Badge><Badge tone="sky">👷 {c.subcontractedToPartner ? 'Partner' : e?.name ?? '–'}</Badge><Badge>😊 {Math.round(c.satisfaction)} %</Badge></div></li>
            ); })}</ul>
          )}
        </Card>
      )}
    </div>
  );
}

function WeekPanel() {
  const s = useGameStore();
  const grid = useGameMemo(s, () => weekGrid(s));
  const emp = (id: string) => s.employees.find((e) => e.id === id);
  const est = (e: (typeof s.employees)[number]) => {
    const cs = s.contracts.filter((c) => c.assignedEmployeeId === e.id && !c.subcontractedToPartner);
    const hours = cs.reduce((a, c) => a + (c.offer.frequencyPerWeek === 0 ? 1 : c.scheduledDays.length * DAYS_PER_MONTH / 7) * (c.estimatedHoursPerVisit + 0.3), 0);
    return { hours, gross: hours * e.hourlyGross, n: cs.length };
  };
  const staff = s.employees.filter((e) => e.employmentType !== 'INHABER' || true);
  return (
    <div className="space-y-3">
      <Card title="📅 Wochenplan" subtitle="Alle Einsätze je Tag. Rot = Mitarbeiter doppelt verplant (Einsatz fällt aus).">
        {s.contracts.length === 0 ? <Empty icon="🗓">Noch keine Aufträge – nimm im Büro unter „Angebote“ Anfragen an.</Empty> : (
          <div className="grid gap-2 sm:grid-cols-7">
            {wdList().map((d, i) => (
              <div key={d} className={`rounded-lg border p-1.5 ${i === s.day % 7 ? 'border-sky-600 bg-sky-950/20' : 'border-slate-800 bg-slate-950/40'}`}>
                <div className="mb-1 text-center text-xs font-bold">{d}{i === s.day % 7 && <span className="ml-1 text-sky-300">heute</span>}</div>
                {SHIFTS.every((sh) => grid[i][sh].length === 0) && <div className="text-center text-[0.625rem] text-slate-600">–</div>}
                {SHIFTS.map((sh) => { const cell = grid[i][sh]; if (!cell.length) return null; const bad = conflicts(cell); return (
                  <div key={sh} className="mb-1 rounded border border-slate-800/80 p-1">
                    {cell.length === 0 ? <div className="text-[0.625rem] text-slate-600">–</div> : cell.map((c) => <div key={c.id} title={c.offer.title} className={`mt-0.5 truncate rounded px-1 py-0.5 text-[0.625rem] ${bad.has(c.assignedEmployeeId) ? 'bg-rose-900/60 text-rose-100' : c.offer.isUrgentNotdienst ? 'bg-amber-900/50 text-amber-100' : 'bg-slate-800 text-slate-200'}`}>{short(c)}<span className="text-slate-400"> · {emp(c.assignedEmployeeId)?.name.split(' ')[0] ?? '–'}</span></div>)}
                  </div>); })}
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="⏱ Stundenlimits" subtitle={`Geschätzte Monatsstunden und Verdienst je Mitarbeiter. Minijob-Grenze ${eur(MINIJOB_LIMIT)}.`}>
        <ul className="space-y-2">
          {staff.map((e) => { const x = est(e); const mini = e.employmentType === 'MINIJOB'; const over = mini && x.gross > MINIJOB_LIMIT; return (
            <li key={e.id} className="subcard p-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-1"><b>{e.name}</b><span className="flex gap-1"><Badge>{e.employmentType}</Badge>{over && <Badge tone="red">⚠ über Minijob-Grenze</Badge>}</span></div>
              <Bar value={mini ? Math.min(100, (x.gross / MINIJOB_LIMIT) * 100) : Math.min(100, (x.hours / 160) * 100)} tone={over ? 'red' : mini && x.gross > MINIJOB_LIMIT * 0.85 ? 'amber' : 'green'} label={mini ? `${eur(x.gross)} von ${eur(MINIJOB_LIMIT)}/Monat` : `${x.hours.toFixed(0)} h/Monat (Richtwert 160 h)`} right={`${x.n} Objekt(e)`} />
              {over && <div className="mt-0.5 rounded bg-amber-950/50 p-1.5 text-[0.6875rem] text-amber-200" data-testid="minijob-math">{tr('Rechnung: {h} h × {r} €/h = {g} € > {l} € Grenze. Als Minijob höchstens {m} h/Monat ({c} €, Abgaben pauschal {p} %). Mit {h} h wird es ein Midijob/Teilzeit (Arbeitgeberlast ca. {a} %) – Vertragsart ändern oder Stunden kürzen.', { h: x.hours.toFixed(0), r: nf(e.hourlyGross, 2), g: Math.round(x.gross), l: MINIJOB_LIMIT, m: Math.floor(MINIJOB_LIMIT / Math.max(1, e.hourlyGross)), c: Math.round(Math.floor(MINIJOB_LIMIT / Math.max(1, e.hourlyGross)) * e.hourlyGross), p: Math.round(ECON.minijobRate * 100), a: Math.round((ECON.socialRate + ECON.leaveRate) * 100) })}</div>}
              {mini && <div className="mt-0.5 text-[0.6875rem] text-slate-500">Bisher im Monat: {eur(e.monthlyEarningsGross)} · {e.monthlyHoursWorked.toFixed(0)} h</div>}
            </li>
          ); })}
        </ul>
      </Card>
    </div>
  );
}

function MonthPanel() {
  const s = useGameStore(useShallow((x) => ({ contracts: x.contracts, day: x.day, employees: x.employees, invoices: x.invoices })));
  const start = s.day - (s.day % DAYS_PER_MONTH); const [pick, setPick] = useState(s.day);
  const days = Array.from({ length: DAYS_PER_MONTH }, (_, i) => start + i);
  const visits = (d: number) => s.contracts.filter((c) => !c.subcontractedToPartner && (c.offer.frequencyPerWeek === 0 ? d === s.day : c.scheduledDays.includes(d % 7)));
  const due = (d: number) => s.invoices.filter((i) => i.dueDay === d).reduce((a, i) => a + i.amountNet + i.vatAmount, 0);
  const max = Math.max(1, ...days.map((d) => visits(d).length));
  const list = visits(pick);
  return (
    <div className="space-y-3">
      <Card title="🗓 Monatsplan" subtitle={`Tag ${start + 1}–${start + DAYS_PER_MONTH} · Monatsabschluss nach Tag ${start + DAYS_PER_MONTH} (in ${DAYS_PER_MONTH - (s.day % DAYS_PER_MONTH)} Tagen).`}>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
          {days.map((d) => { const n = visits(d).length; const past = d < s.day; const inc = due(d); return (
            <button key={d} aria-pressed={pick === d} onClick={() => setPick(d)} className={`relative min-h-[52px] rounded-lg border p-1 text-left text-[0.6875rem] ${pick === d ? 'border-sky-400' : d === s.day ? 'border-sky-700' : 'border-slate-800'} ${past ? 'opacity-50' : ''}`} style={{ background: `rgba(16,185,129,${(n / max) * 0.35})` }}>
              <div className="flex justify-between"><b>{d + 1}</b><span className="text-slate-400">{wdShort(d % 7)}</span></div>
              <div>{n} Eins.</div>{inc > 0 && <div className="text-emerald-300">+{Math.round(inc)}</div>}
            </button>
          ); })}
        </div>
        <div className="mt-1 text-[0.6875rem] text-slate-500">Grün = Auslastung · „+ €“ = erwartete Zahlungseingänge · einmalige Aufträge nur heute.</div>
      </Card>
      <Card title={`${tr('Tag')} ${pick + 1} (${wdShort(pick)})`} right={due(pick) > 0 ? <Badge tone="green">+{eur(due(pick))} erwartet</Badge> : undefined}>
        {list.length === 0 ? <Empty icon="🛋">Keine Einsätze.</Empty> : SHIFTS.map((sh) => { const cs = list.filter((c) => c.offer.requiredShift === sh); if (!cs.length) return null; const bad = conflicts(cs); return (
          <div key={sh} className="mb-2"><ul className="space-y-1">{cs.map((c) => <li key={c.id} className={`subcard flex items-center justify-between gap-2 p-2 text-sm ${bad.has(c.assignedEmployeeId) ? '!border-rose-700' : ''}`}><span className="truncate">{c.offer.title}</span><span className="shrink-0 text-xs text-slate-400">{s.employees.find((e) => e.id === c.assignedEmployeeId)?.name ?? '–'}{bad.has(c.assignedEmployeeId) && ' ⚠'}</span></li>)}</ul></div>
        ); })}
      </Card>
    </div>
  );
}

export default function PlanView() {
  const stage = stageOf(useGameStore((g) => g.day), useSettingsStore((x) => x.guidance));
  const allowed = planSubsFor(stage);
  const storeSub = useUiStore((u) => u.planSub); const goPlan = useUiStore((u) => u.goPlan);
  const sub: Sub = allowed.includes(storeSub) ? storeSub : 'map';
  const setSub = (x: Sub) => goPlan(x);
  const tabs: { id: Sub; label: string }[] = ([{ id: 'map', label: '🗺 Stadtplan & Tour' }, { id: 'week', label: '📅 Woche' }, { id: 'month', label: '🗓 Monat' }] as { id: Sub; label: string }[]).filter((t) => allowed.includes(t.id));
  return (
    <div>
      <PageHeader title="🗺 Stadtplan" hint="Deine Basis, Objekte, Stadtteile, Anfragen und Routen. Das Gepäck prüfst du im Lager unter „Beladung“.">Basis ausbauen, Objekte und Routen sehen; Wochen- und Monatsplan ab Stufe 3.</PageHeader>
      <div role="tablist" className="mb-3 flex flex-wrap gap-1.5">{tabs.map((t) => <button key={t.id} role="tab" aria-selected={sub === t.id} onClick={() => setSub(t.id)} className={`min-h-[40px] rounded-lg px-3 text-sm ring-1 ${sub === t.id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{t.label}</button>)}</div>
      {sub === 'map' && <MapPanel />}{sub === 'week' && <WeekPanel />}{sub === 'month' && <MonthPanel />}
      {sub === 'map' && <div className="mt-4"><BueroView part="hq" /></div>}
    </div>
  );
}
