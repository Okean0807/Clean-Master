import { trN } from '../i18n';
import { TourSavingChip } from './TourSaving';
import TplReqs from './TplReqs';
import ChemPick, { txWarn } from './ChemPick';
import SupPick from './SupPick';
import PlanLoad from './PlanLoad';
import { tplLines, tplOf } from '../engine/specializationReady';
import PayInfo from './PayInfo';
import { SKILLS, EXTRAS } from '../engine/bidPlan';
import { useUiStore } from '../store/useUiStore';
import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { usePlanUi } from '../store/usePlanUi';
import { notify } from '../store/notify';
import Dialog from './Dialog';
import { Badge, Bar, Btn, eur } from './ui';
import { CertBadges } from './Certs';
import { Avatar } from './Visuals';
import { useT, nf } from '../i18n';
import { minijobForecast } from '../engine/minijobForecast';
import PlanCalendar from './PlanCalendar';
import type { GameData } from '../types/state';
import { SLOT_ICON, SLOT_LABEL, SLOT_ORDER, WD, absenceOn, candidatesFor, equipmentFor, estimateFor, promisedFor, isOneOff, ONEOFF_HORIZON } from '../engine/dispatch';
import { fmtShort } from '../engine/realCalendar';
import type { ShiftType } from '../types/game';
import { AppSelect } from './AppSelect';

/** Einsatz-Planer (Soft-3D-Blatt): Slot, Tage/Termin, mehrere Personen, Ausstattung & Fahrzeug – alles ohne den Kalender zu verlassen. */
export default function EinsatzPlaner() {
  const t = useT(); const target = usePlanUi((u) => u.planner); const close = usePlanUi((u) => u.closePlanner);
  const s = useGameStore();
  const c = s.contracts.find((x) => x.id === target?.contractId);
  if (!target || !c) return null;
  return <PlanerBody key={c.id} cid={c.id} preset={target} onClose={close} t={t} s={s} />;
}

function PlanerBody({ cid, preset, onClose, t, s }: { cid: string; preset: { day?: number; slot?: ShiftType }; onClose: () => void; t: (d: string, v?: Record<string, string | number>) => string; s: ReturnType<typeof useGameStore.getState> }) {
  const c = s.contracts.find((x) => x.id === cid)!; const one = isOneOff(c); const urgent = c.offer.isUrgentNotdienst;
  const [slot, setSlot] = useState<ShiftType>(preset.slot ?? c.offer.requiredShift);
  const initDays = useMemo(() => { const d = [...c.scheduledDays]; if (preset.day !== undefined && !one && !d.includes(preset.day % 7) && d.length < c.offer.frequencyPerWeek) d.push(preset.day % 7); return d.sort((a, b) => a - b); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [days, setDays] = useState<number[]>(initDays);
  const [planErr, setPlanErr] = useState<string | null>(null);
  const [date, setDate] = useState<number>(preset.day !== undefined && one ? preset.day : c.plannedDay ?? s.day);
  const [sel, setSel] = useState<string[]>(() => { const ids = c.crewId ? (s.crews ?? []).find((x) => x.id === c.crewId)?.memberIds ?? [] : []; const first = c.assignedEmployeeId; return first ? [first, ...ids.filter((i) => i !== first)] : ids; });
  const refDay = one ? date : (() => { for (let i = 0; i < 7; i++) if (days.includes((s.day + i) % 7)) return s.day + i; return s.day; })();
  const cands = candidatesFor(s, cid, refDay);
  const selKey = sel.join(',');
  useEffect(() => { setPlanErr(null); }, [slot, date, selKey, days.join(',')]);
  const toggleEmp = (id: string, err: string | null) => { if (err && !sel.includes(id)) { setPlanErr(err); return; } setSel((v) => (v.includes(id) ? v.filter((x) => x !== id) : v.length >= 4 ? v : [...v, id])); };
  const toggleDay = (d: number) => setDays((v) => (v.includes(d) ? v.filter((x) => x !== d) : v.length >= c.offer.frequencyPerWeek ? v : [...v, d].sort((a, b) => a - b)));
  const lead = s.employees.find((e) => e.id === sel[0]);
  const hrs = estimateFor(s, c, lead, Math.max(1, sel.length));
  const eq = equipmentFor(s, c);
  const merged = (() => { const tp = tplOf(c.offer); return !!tp && tplLines(s, tp).length > 0; })(); // v1.57: eine Bereitschafts-Liste (Vorlage + Auftragsart)
  const warns = eq.warnings.filter((w) => !w.startsWith('Pflicht fehlt:') && !w.startsWith('🧪') && !(merged && /^Kein RKI-Desinfektionsmittel/.test(w))); const tpm = tplOf(c.offer); const mustMissing = eq.reqs.some((l) => l.kind === 'MUST' && !l.have) || (!!tpm && tplLines(s, tpm).some((l) => l.kind === 'MUST' && !l.have));
  const pr = promisedFor(s, c); const actPH = hrs * Math.max(1, sel.length);
  const save = () => { const r = s.planContract({ contractId: cid, slot, days: one ? undefined : days, plannedDay: one ? date : undefined, employeeIds: sel }); if (r.ok) { setPlanErr(null); notify(r.message, true); onClose(); } else setPlanErr(r.message); };
  const complete = one || days.length === c.offer.frequencyPerWeek;
  return (
    <Dialog title={`${t('Einsatz-Planer')} · ${c.offer.title}`} onClose={onClose} wide>
      <div className="space-y-3" data-testid="planner">
        <div className="flex flex-wrap items-center gap-1.5 text-xs"><Badge tone="slate">{c.offer.clientName}</Badge><Badge tone="sky">{one ? t('Einzelauftrag') : t('Vertrag')}{!one ? ` · ${c.offer.frequencyPerWeek}×/${t('Woche')}` : ''}</Badge>{urgent && <Badge tone="red">🚨 {t('Notdienst')}</Badge>}{c.offer.requiresRki && <Badge tone="violet">RKI</Badge>}<span className="text-slate-400">{c.offer.areaM2} m²</span></div>

        <section className="subcard p-2.5"><div className="label mb-1">{t('Zeitfenster')}</div>
          <div className="flex gap-1.5" role="radiogroup" aria-label={t('Zeitfenster')}>{SLOT_ORDER.map((k) => <button key={k} type="button" role="radio" aria-checked={slot === k} data-testid={`pl-slot-${k}`} onClick={() => setSlot(k)} className={`min-h-[40px] flex-1 rounded-lg px-2 text-sm ring-1 ${slot === k ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-200 ring-slate-700'}`}>{SLOT_ICON[k]} {t(SLOT_LABEL[k])}</button>)}</div>
        </section>

        <section className="subcard p-2.5">
          {one ? (<>
            <div className="label mb-1">{t('Termin')} <span className="font-normal text-slate-500">({urgent ? t('Notdienst: heute oder morgen') : t('Frist: bis {n} Tage im Voraus', { n: ONEOFF_HORIZON })})</span></div>
            <PlanCalendar s={s as unknown as GameData} today={s.day} last={urgent ? s.day + 1 : s.day + ONEOFF_HORIZON} value={date} onPick={setDate} skipId={cid} />
            <p className="mt-1 text-xs text-slate-300" data-testid="pl-date">{t('Gewählt')}: {fmtShort(date)} · {t('Tag')} {date + 1}{date === s.day ? ` (${t('heute')})` : ''}</p>
          </>) : (<>
            <div className="mb-1 flex items-center justify-between"><div className="label">{t('Einsatztage pro Woche')}</div><Badge tone={complete ? 'green' : 'amber'}><span data-testid="pl-days-count">{t('{a}/{b} Tage gewählt', { a: days.length, b: c.offer.frequencyPerWeek })}</span></Badge></div>
            <div className="grid grid-cols-7 gap-1">{WD.map((w, d) => <button key={w} type="button" aria-pressed={days.includes(d)} data-testid={`pl-day-${d}`} onClick={() => toggleDay(d)} className={`min-h-[40px] rounded-lg text-sm ring-1 ${days.includes(d) ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-800 text-slate-200 ring-slate-700'}`}>{w}</button>)}</div>
          </>)}
        </section>

        <section className="subcard p-2.5"><div className="label mb-1">{t('Anfahrt & Touren')}</div><TourSavingChip compact /></section>

        <section className="subcard p-2.5"><div className="mb-1 flex items-center justify-between"><div className="label">{t('Personal')} <span className="font-normal text-slate-500">({t('erste Auswahl = ausführend')})</span></div><Badge tone="sky"><span data-testid="pl-hours" className="whitespace-nowrap">{t('ca. {h} h', { h: nf(hrs,1) }).replace(/ /g, '\u00A0')}{sel.length >= 2 ? ` · ${trN(sel.length, 'Personen')}` : ''}</span></Badge></div>
          {pr && c.plan && <div className={`mb-2 rounded-lg border p-2 text-xs ${!sel.length ? 'border-slate-700' : hrs <= pr.onSite * 1.03 ? 'border-emerald-800 bg-emerald-950/30' : 'border-rose-800 bg-rose-950/30'}`} data-testid="pl-promise">
            <div className="font-semibold">⏱ {t('Zugesagt im Angebot')}: {nf(pr.personHours,1)} {t('Std.')} · {c.plan.persons} {t('Pers.')} → {nf(pr.onSite,2)} {t('Std. vor Ort')} <span className="font-normal text-slate-400">({t(SKILLS[c.plan.skill].label)}{c.plan.extra !== 'NONE' ? ` · ${t(EXTRAS[c.plan.extra].label)}` : ''})</span></div>
            {sel.length > 0 ? <div className="mt-0.5" data-testid="pl-promise-cmp">{t('Deine Besetzung')}: {sel.length} {t('Pers.')} → {nf(hrs,2)} {t('Std. vor Ort')} · {nf(actPH,1)} {t('Lohnstunden')} {hrs <= pr.onSite * 1.03 ? `✅ ${t('schafft die Zusage')}${actPH < pr.personHours - 0.05 ? ` – ${t('spart')} ${nf(pr.personHours - actPH, 1)} ${t('Lohnstunden')}` : ''}` : `⚠ ${t('Verzugs- und Beschwerderisiko')}: +${nf(hrs - pr.onSite, 2)} ${t('Std.')}`}</div> : <div className="mt-0.5 text-slate-400">{t('Wähle Personal – du entscheidest, ob mehr oder weniger Leute kommen als kalkuliert.')}</div>}
          </div>}
          <ul className="space-y-1.5">{cands.map((x) => { const on = sel.includes(x.emp.id); const idx = sel.indexOf(x.emp.id); const fresh = Math.round(100 - x.emp.exhaustion); return (
            <li key={x.emp.id}><button type="button" aria-pressed={on} data-testid={`pl-emp-${x.emp.id}`} onClick={() => toggleEmp(x.emp.id, x.err)} className={`flex w-full items-center gap-2 rounded-lg p-1.5 text-left text-sm ring-1 ${on ? 'bg-sky-900/60 ring-sky-400' : x.err ? 'bg-slate-900 opacity-70 ring-slate-800' : 'bg-slate-800 ring-slate-700'}`}>
              <Avatar name={x.emp.name} gender={x.emp.gender} age={x.emp.age} exhaustion={x.emp.exhaustion} morale={x.emp.morale} size={34} personRole={x.isFounder ? 'OWNER' : undefined} />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.isFounder ? `${t('Ich')} (${x.emp.name.split(' ')[0]})` : x.emp.name}{on && <span className="ml-1 !text-white font-semibold">{idx === 0 ? `★ ${t('ausführend')}` : `#${idx + 1}`}</span>}</span>
                <span className={`flex flex-wrap items-center gap-1 text-[0.6875rem] ${on ? '!text-white opacity-90' : 'text-slate-400'}`}><span>{t('Frische')} {fresh} %</span><span>· {t('Eignung')} {Math.round(x.score)}</span>{x.load > 0 && <span>· {x.load}× {t('an diesem Tag')}</span>}<CertBadges certs={x.emp.certificates} plain /></span></span>
              {x.err ? <Badge tone="red">{x.absent ? t(x.absent) : '⚠'}</Badge> : on ? <Badge tone="green">✓</Badge> : null}
            </button></li>); })}</ul>
          {sel.map((id) => { const e = s.employees.find((x) => x.id === id); const f = e ? minijobForecast(s, e, c, sel.length, one ? undefined : days.length) : null; if (!e || !f) return null; const tone = f.level === 'OVER' ? 'border-rose-600 bg-rose-950/60 text-rose-100' : f.level === 'WARN' ? 'border-amber-600 bg-amber-950/60 text-amber-100' : 'border-emerald-800 bg-emerald-950/40 text-emerald-100';
            return <div key={id} data-testid={`pl-minijob-${id}`} data-level={f.level} role={f.level === 'OK' ? undefined : 'alert'} className={`mt-2 rounded-lg border p-2 text-xs ${tone}`}>
              <div className="flex flex-wrap items-center justify-between gap-1"><b>{f.level === 'OVER' ? '⛔' : f.level === 'WARN' ? '⚠' : '✅'} {t('Minijob-Prognose')}: {e.name.split(' ')[0]}</b><span data-testid={`pl-minijob-left-${id}`}>{f.left >= 0 ? `${t('noch')} ${f.left.toFixed(0)} €` : `${t('über Grenze')} ${(-f.left).toFixed(0)} €`}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-900"><div className={`h-full ${f.level === 'OVER' ? 'bg-rose-500' : f.level === 'WARN' ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, Math.round(f.pct * 100))}%` }} /></div>
              <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5"><span>{t('Schon verdient / eingeplant')}: {Math.max(f.earned, f.others).toFixed(0)} €</span><span>{t('Dieser Einsatz')}: +{f.thisVisit.toFixed(0)} € {f.visits > 1 ? `(${nf(f.visits,1)}×/${t('Monat')} = +${f.thisMonth.toFixed(0)} €)` : ''}</span><span>{t('Prognose Monat')}: {f.projected.toFixed(0)} €</span><span>{t('Grenze')}: {f.limit} €</span></div>
              <p className="mt-1">{t(f.text, { n: f.n })}</p></div>; })}
          {sel.some((id) => { const e = s.employees.find((x) => x.id === id); return e && (one ? absenceOn(s, e, date) : false); }) && <p className="mt-1 text-xs text-rose-300">{t('Mindestens eine Person ist an diesem Tag abwesend.')}</p>}
        </section>

        <section className="subcard p-2.5" data-testid="pl-equip"><div className="mb-1 flex flex-wrap items-center justify-between gap-1"><div className="label">{t('Ausstattung & Fahrzeug')}</div>
          <Btn size="sm" tone="ghost" data-testid="pl-kit" onClick={() => { const r = s.assignRecommendedKit(cid); notify(r.message, r.ok); }}>📦 {t('Empfohlenes Set aus Lager zuweisen')}</Btn></div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div><div className="text-[0.6875rem] text-slate-400">{t('Gerät')}</div>
              <AppSelect className="field w-full" value={eq.machineId ?? ''} data-testid="pl-machine" aria-label={t('Gerät')} onChange={(e) => { const r = s.setContractMachine(cid, e.target.value || null); if (!r.ok) notify(r.message, false); }}>
                <option value="">{t('— kein Gerät (Handarbeit) —')}</option>{eq.machines.map((m) => <option key={m.id} value={m.id} disabled={!m.ok && m.id !== eq.machineId}>{m.name}{m.why ? ` (${t(m.why)})` : ''}</option>)}</AppSelect></div>
            <div><div className="text-[0.6875rem] text-slate-400">{t('Fahrzeug')}</div><div className="min-h-[40px] rounded-lg bg-slate-800 px-2.5 py-2 text-sm ring-1 ring-slate-700">🚐 {eq.vehicle?.name ?? t('keins')}</div></div>
          </div>
          <div className="mt-2"><Bar label={`${t('Chemie')}: ${eq.chem.name}`} right={`${nf(eq.chem.stock,1)} / ${nf(eq.chem.need,1)} l`} value={eq.chem.need > 0 ? Math.min(100, (eq.chem.stock / eq.chem.need) * 100) : 100} tone={eq.chem.stock >= eq.chem.need ? 'emerald' : 'rose'} />
            {eq.chem.buy && <div className="mt-1 flex flex-wrap items-center gap-2"><Btn size="sm" tone="warn" disabled={!eq.chem.buy.canBuy} data-testid="pl-buy-chem" onClick={() => { const b = eq.chem.buy!; const r = s.buyChemDirect(b.brandId, b.ph, b.packs); notify(r.message, r.ok); }}>🛒 {t('Direkt nachkaufen')} ({eur(eq.chem.buy.cost)})</Btn><span className="text-[0.6875rem] text-slate-400">{eq.chem.buy.packs}×10 L{eq.chem.buy.why ? ` · ${t(eq.chem.buy.why)}` : ''}</span></div>}</div>
          <ChemPick c={c} issues={eq.chemIssues ?? []} sel={eq.chemSel} onClose={onClose} />
          <SupPick c={c} onClose={onClose} />
          <PlanLoad c={c} onClose={onClose} />
          <TplReqs offer={c.offer} extra={merged ? eq.reqs : []} onBuyExtra={(l) => { onClose(); useUiStore.getState().goBuy(l.buy, l.buyId); }} />
          <PayInfo offer={c.offer} sel={sel} hours={hrs} day={refDay} slot={slot} />
          {!merged && eq.reqs.length > 0 && <div className="mt-2 rounded-lg bg-slate-800/60 p-2 ring-1 ring-slate-700" data-testid="pl-reqs"><div className="label mb-1">{t('Pflicht & Empfohlen für diese Auftragsart')}</div>
            <ul className="space-y-1">{eq.reqs.map((l, i) => <li key={i} className="flex flex-wrap items-center gap-1.5 text-xs" data-testid={`pl-req-${l.kind}-${l.buyId}`}>
              <Badge tone={l.have ? 'green' : l.kind === 'MUST' ? 'red' : 'amber'}>{l.have ? '✓' : l.kind === 'MUST' ? t('Pflicht') : t('Empfohlen')}</Badge>
              <span className="min-w-[9rem] flex-1 break-words">{l.icon} {t(l.name)}</span>
              {!l.have && <Btn size="sm" tone="ghost" data-testid={`pl-buy-${l.buyId}`} onClick={() => { onClose(); useUiStore.getState().goBuy(l.buy, l.buyId); }}>🛒 {t('Besorgen')}</Btn>}
            </li>)}</ul></div>}
          {warns.length > 0 ? <ul className="mt-2 space-y-1" data-testid="pl-warn">{warns.map((w, i) => <li key={i} className="rounded-lg border border-amber-800 bg-amber-950/40 p-1.5 text-xs text-amber-200">⚠ {txWarn(t, w)}</li>)}</ul> : mustMissing ? null : <p className="mt-2 text-xs text-emerald-300" data-testid="pl-ready">✅ {t('Ausstattung vollständig.')}</p>}
        </section>

        <div className="sticky bottom-0 -mx-1 bg-slate-900 px-1 py-1.5">
          {planErr && <div role="alert" data-testid="pl-error" className="mb-1.5 rounded-lg border border-amber-700 bg-amber-950 p-2 text-sm text-amber-100">⚠ {t(planErr)}</div>}
          <div className="flex gap-2"><Btn className="flex-1" disabled={!sel.length || !complete} onClick={save} data-testid="pl-save">✔ {t('Einplanen')}</Btn><Btn tone="ghost" onClick={onClose}>{t('Schließen')}</Btn></div></div>
        <p className="text-[0.6875rem] text-slate-500">{t('Gespeichert wird direkt am Vertrag – Kunden, Mitarbeiter, Lager und Stadtplan/Tour zeigen denselben Stand.')}</p>
      </div>
    </Dialog>
  );
}
