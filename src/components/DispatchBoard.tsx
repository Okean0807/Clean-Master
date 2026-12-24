import { trN } from '../i18n';
import { Fragment, useMemo, useState } from 'react';
import { distOf } from '../engine/cityBind';
import { useGameStore } from '../store/useGameStore';
import { usePlanUi } from '../store/usePlanUi';
import { useUiStore } from '../store/useUiStore';
import { marketRate } from '../data/catalog';
import { estimateHours } from '../engine/simulation';
import { notify } from '../store/notify';
import Dialog from './Dialog';
import { Badge, Btn, Card, Empty } from './ui';
import { Avatar } from './Visuals';
import { useT } from '../i18n';
import { SLOT_ICON, SLOT_LABEL, SLOT_ORDER, WD, MAX_FOUNDER_LEAVE, absenceOn, candidatesFor, dueOn, equipmentFor, isOneOff, openItems, subNeeds, workerOn } from '../engine/dispatch';
import { subRisk } from '../engine/rotation';
import { fmtShort, holidayOfDay } from '../engine/realCalendar';
import type { GameData } from '../types/state';
import { AppSelect } from './AppSelect';

type T = (d: string, v?: Record<string, string | number>) => string;
const first = (n: string) => n.split(' ')[0];

/** Zähler dringender Aktionen im Kalender: fehlende Vertretungen (nächste 14 Tage) + dringende offene Aufträge. */
export function urgentCount(s: GameData): number { return subNeeds(s).length + openItems(s).filter((x) => x.urgent).length; }

/** Obere Leiste: Offen / Einplanen, Urlaub eintragen, Vertretungsbedarf. */
export function DispatchTop() {
  const t = useT(); const s = useGameStore(); const open = usePlanUi((u) => u.openPlanner); const setLeave = usePlanUi((u) => u.setLeaveOpen); const setSubFor = usePlanUi((u) => u.setSubFor); const openContract = useUiStore((u) => u.openContract);
  const items = openItems(s); const needs = subNeeds(s); const urgent = urgentCount(s);
  const f = s.employees.find((e) => e.employmentType === 'INHABER'); const fl = f && f.leaveUntil !== undefined && f.leaveUntil >= s.day ? f : null;
  return (
    <Card title={<>🗂 {t('Einsatzplan & Disposition')}</>} tone={urgent ? 'amber' : undefined}
      right={<div className="flex flex-wrap items-center gap-1.5"><Badge tone={urgent ? 'red' : 'green'}><span data-testid="cal-urgent">{urgent ? `⚠ ${urgent} ${t('dringend')}` : `✓ ${t('alles besetzt')}`}</span></Badge><Btn size="sm" tone="ghost" onClick={() => setLeave(true)} data-testid="leave-open">🌴 {t('Urlaub eintragen')}</Btn></div>}
      subtitle={fl ? `🌴 ${t('Mein Urlaub')}: ${t('Tag')} ${(fl.leaveFrom ?? 0) + 1}–${fl.leaveUntil! + 1}` : t('Tippe einen Auftrag, Tag oder Slot zum Einplanen.')}>
      <div className="mb-1 flex items-center justify-between"><div className="label">{t('Offen / Einplanen')}</div><Badge tone={items.length ? 'amber' : 'green'}><span data-testid="open-count">{items.length}</span></Badge></div>
      {items.length === 0 ? <p className="text-xs text-slate-400" data-testid="open-empty">✅ {t('Alle angenommenen Aufträge sind eingeplant.')}</p> : (
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" data-testid="open-list">{items.map((x) => (
          <li key={x.contract.id} className="subcard flex items-center gap-2 p-1.5 text-sm"><button type="button" data-testid={`open-info-${x.contract.id}`} onClick={() => openContract(x.contract.id)} className="min-w-0 flex-1 cursor-pointer text-left hover:underline" aria-label={t('Auftragsdetails & Angebot')}><div className="truncate font-medium">{x.contract.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{x.contract.offer.clientName} · {isOneOff(x.contract) ? t('Einzelauftrag') : t('Vertrag')} · {x.reasons.map((r) => t(r.replace(/^Tage (\d+)\/(\d+)$/, 'Tage $1/$2'))).join(' · ')}</div></button>
            <Btn size="sm" data-testid={`open-plan-${x.contract.id}`} onClick={() => open({ contractId: x.contract.id })}>{t('Einplanen')}</Btn></li>))}</ul>)}
      {needs.length > 0 && <div className="mt-2" data-testid="sub-list"><div className="label mb-1">⚠️ {t('Vertretung nötig')}</div><ul className="space-y-1">{needs.slice(0, 6).map((n) => (
        <li key={`${n.contract.id}_${n.day}`} className="flex items-center gap-2 rounded-lg border border-rose-800 bg-rose-950/40 p-1.5 text-xs"><span className="min-w-0 flex-1 truncate">{fmtShort(n.day)} · {n.contract.offer.title} · {first(n.emp.name)}: {t(n.why)}</span><Btn size="sm" tone="warn" data-testid={`sub-assign-${n.contract.id}-${n.day}`} onClick={() => setSubFor({ contractId: n.contract.id, day: n.day })}>{t('Vertretung zuweisen')}</Btn></li>))}</ul></div>}
    </Card>
  );
}

/** Wochenplan mit Zeitfenstern (Früh/Tag/Abend) und Abwesenheitszeile. */
export function WeekSlots({ start, pick, onPick, offers = [] }: { start: number; pick: number; onPick: (d: number) => void; offers?: { id: string; day: number; offerId?: string; label: string }[] }) {
  const t = useT(); const openOffer = useUiStore((u) => u.openOffer); const s = useGameStore(); const open = usePlanUi((u) => u.openPlanner); const setSlotPick = usePlanUi((u) => u.setSlotPick); const setSubFor = usePlanUi((u) => u.setSubFor);
  const days = Array.from({ length: 7 }, (_, i) => start + i);
  const warnById = useMemo(() => { const m = new Map<string, number>(); for (const c of s.contracts) m.set(c.id, c.subcontractedToPartner ? 0 : equipmentFor(s, c).warnings.length); return m; }, [s.contracts, s.machines, s.chemicals, s.fleet, s.vehGear, s.gear, s.employees, s.day]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="overflow-x-auto" data-testid="cal-week-slots">
      <div className="grid min-w-[620px] grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-1 text-xs">
        <span />{days.map((d) => <button type="button" key={d} onClick={() => onPick(d)} data-testid={`wk-day-${d}`} className={`rounded-lg px-1 py-1 text-center font-semibold ${d === s.day ? 'bg-sky-700 text-white' : 'bg-slate-800 text-slate-300'} ${pick === d ? 'ring-2 ring-sky-300' : ''}`}>{WD[d % 7]} {fmtShort(d).split(' ')[1]}{holidayOfDay(d) && <span title={holidayOfDay(d) ?? ''} className="ml-0.5 text-rose-300">●</span>}</button>)}
        <div className="px-1 py-1 text-[0.6875rem] text-slate-400">📥<br />{t('Angebote')}</div>
        {days.map((d) => { const os = offers.filter((e) => e.day === d && e.offerId); return (
          <div key={`o${d}`} className="min-h-[28px] space-y-0.5 rounded-lg bg-sky-950/30 p-0.5" data-testid={`wk-offers-${d}`}>{os.map((e) => <button key={e.id} type="button" data-testid={`wk-offer-${e.offerId}`} title={e.label} onClick={() => openOffer(e.offerId!)} className="block w-full truncate rounded bg-sky-800/70 px-1 text-left text-[0.625rem] text-sky-50 ring-1 ring-sky-500">📥 {e.label.replace(/^Angebot: ?/, '')}</button>)}</div>); })}
        <div className="px-1 py-1 text-[0.6875rem] text-slate-400">🌴</div>
        {days.map((d) => { const ab = s.employees.map((e) => ({ e, a: absenceOn(s, e, d) })).filter((x) => x.a); return (
          <div key={d} className="min-h-[28px] space-y-0.5 rounded-lg bg-slate-900/60 p-0.5" data-testid={`abs-${d}`}>{ab.map(({ e, a }) => <span key={e.id} title={`${e.name}: ${a!.label}`} className={`block truncate rounded px-1 text-[0.625rem] ${a!.kind === 'ARBEITSUNFALL' ? 'bg-orange-800/80 text-orange-50 ring-1 ring-orange-400' : a!.kind === 'KRANK' ? 'bg-rose-900/70 text-rose-100' : a!.kind === 'URLAUB' ? 'bg-amber-900/70 text-amber-100' : 'bg-slate-700 text-slate-200'}`}>{a!.kind === 'ARBEITSUNFALL' ? '🩹' : a!.kind === 'KRANK' ? '🤒' : a!.kind === 'URLAUB' ? '🌴' : a!.kind === 'KURS' ? '🎓' : '⛔'} {e.employmentType === 'INHABER' ? t('Ich') : first(e.name)}</span>)}</div>); })}
        {SLOT_ORDER.map((slot) => (<Fragment key={slot}>
          <div key={`l${slot}`} className="px-1 py-1 text-[0.6875rem] leading-tight text-slate-300">{SLOT_ICON[slot]}<br />{t(SLOT_LABEL[slot])}</div>
          {days.map((d) => { const cs = s.contracts.filter((c) => c.offer.requiredShift === slot && dueOn(s, c, d)); const past = d < s.day || (d === s.day && SLOT_ORDER.indexOf(slot) < SLOT_ORDER.indexOf(s.shift)); /* v1.62.5: Vergangenes ist nicht mehr planbar */ return (
            <div key={`${slot}${d}`} role={cs.length ? 'group' : 'button'} tabIndex={cs.length || past ? undefined : 0} aria-disabled={past || undefined} aria-label={`${t('Tag')} ${d + 1} · ${t(SLOT_LABEL[slot])}${past ? ` · ${t('vorbei')}` : ''}`} data-testid={`slot-${d}-${slot}`} data-past={past ? '1' : undefined} onClick={past ? undefined : () => setSlotPick({ day: d, slot })} onKeyDown={past ? undefined : (e) => e.key === 'Enter' && setSlotPick({ day: d, slot })} className={`min-h-[56px] space-y-1 rounded-lg border p-0.5 ${past ? 'cursor-default border-solid border-slate-800 bg-slate-900/50 opacity-50' : `cursor-pointer border-dashed ${d === s.day ? 'border-sky-600' : 'border-slate-700'}`}`}>
              {cs.map((c) => { const w = workerOn(s, c, d); const need = !!w && !!absenceOn(s, w, d); const sub = !!c.subs?.[d]; const warn = (warnById.get(c.id) ?? 0) > 0; return (
                <button key={c.id} type="button" disabled={past} data-testid={`slot-chip-${c.id}-${d}`} onClick={(e) => { e.stopPropagation(); if (need && d >= s.day) setSubFor({ contractId: c.id, day: d }); else open({ contractId: c.id, day: d, slot }); }} className={`block w-full rounded-md px-1 py-0.5 text-left text-[0.6875rem] leading-tight ring-1 ${need ? 'bg-rose-900/70 text-rose-50 ring-rose-500' : sub ? 'bg-violet-900/60 text-violet-100 ring-violet-500' : 'bg-sky-900/60 text-sky-50 ring-sky-700'}`}>
                  <span className="block truncate font-medium">{c.offer.title}</span><span className="block truncate opacity-80">{w ? first(w.name) : past ? '—' : t('offen')}{c.crewId ? ' +' : ''}{warn && !past ? <span title={t('Ausstattung/Fahrzeug prüfen (siehe Bereitschaft)')}> ⚠</span> : ''}</span>{need && <span className="block font-bold text-rose-200" data-testid={`need-${c.id}-${d}`}>⚠️ {t('Vertretung nötig')}</span>}{sub && !need && <span className="block opacity-80">↔ {t('Vertretung')}</span>}
                </button>); })}
            </div>); })}
        </Fragment>))}
      </div>
    </div>
  );
}

/** Auswahl beim Tippen auf einen leeren Slot. */
export function SlotPicker() {
  const t = useT(); const s = useGameStore(); const sp = usePlanUi((u) => u.slotPick); const setSp = usePlanUi((u) => u.setSlotPick); const open = usePlanUi((u) => u.openPlanner);
  if (!sp) return null; const items = openItems(s);
  return (
    <Dialog title={`${fmtShort(sp.day)} · ${t(SLOT_LABEL[sp.slot])}`} onClose={() => setSp(null)}>
      <div className="space-y-2" data-testid="slot-picker"><div className="label">{t('Offene Aufträge hier einplanen')}</div>
        {items.length === 0 ? <Empty icon="✅">{t('Keine offenen Aufträge. Tippe einen bestehenden Einsatz im Raster, um ihn zu ändern.')}</Empty> : items.map((x) => <button key={x.contract.id} type="button" data-testid={`slotpick-${x.contract.id}`} className="subcard flex w-full items-center justify-between gap-2 p-2 text-left text-sm" onClick={() => { setSp(null); open({ contractId: x.contract.id, day: sp.day, slot: sp.slot }); }}><span className="truncate">{x.contract.offer.title}</span><Badge tone="amber">{t('Einplanen')}</Badge></button>)}
        {s.contracts.filter((c) => !c.subcontractedToPartner && !openItems(s).some((o) => o.contract.id === c.id)).length > 0 && <><div className="label mt-2">{t('Bestehenden Auftrag hierher verschieben')}</div>{s.contracts.filter((c) => !c.subcontractedToPartner && !items.some((o) => o.contract.id === c.id)).map((c) => <button key={c.id} type="button" className="subcard flex w-full items-center justify-between gap-2 p-2 text-left text-sm" onClick={() => { setSp(null); open({ contractId: c.id, day: sp.day, slot: sp.slot }); }}><span className="truncate">{c.offer.title}</span><span className="text-xs text-slate-400">{t(SLOT_LABEL[c.offer.requiredShift])}</span></button>)}</>}
      </div>
    </Dialog>
  );
}

/** Vertretung: sortierte Liste verfügbarer Personen für genau diesen Tag. */
export function SubSheet() {
  const t = useT(); const s = useGameStore(); const sf = usePlanUi((u) => u.subFor); const setSf = usePlanUi((u) => u.setSubFor);
  if (!sf) return null; const c = s.contracts.find((x) => x.id === sf.contractId); if (!c) return null;
  const cur = workerOn(s, c, sf.day); const cands = candidatesFor(s, c.id, sf.day, c.subs?.[sf.day] ? [] : [c.assignedEmployeeId]);
  const pick = (id: string | null) => { const r = s.setSubstitute(c.id, sf.day, id); notify(r.message, r.ok); if (r.ok) setSf(null); };
  return (
    <Dialog title={`${t('Vertretung zuweisen')} · ${fmtShort(sf.day)}`} onClose={() => setSf(null)}>
      <div className="space-y-2" data-testid="sub-sheet"><p className="text-sm text-slate-300">{c.offer.title} · {t(SLOT_LABEL[c.offer.requiredShift])} · {cur ? `${first(cur.name)}: ${cur ? t(absenceOn(s, cur, sf.day)?.label ?? 'verfügbar') : ''}` : ''}</p>
        <p className="text-[0.6875rem] text-slate-500">{t('Gilt nur für diesen Tag – der Wochenplan des Vertrags bleibt, Inventar und Route bleiben erhalten.')}</p>
        <ul className="space-y-1.5">{cands.map((x) => (
          <li key={x.emp.id} className="subcard flex items-center gap-2 p-1.5 text-sm"><Avatar name={x.emp.name} gender={x.emp.gender} age={x.emp.age} exhaustion={x.emp.exhaustion} morale={x.emp.morale} size={32} personRole={x.isFounder ? 'OWNER' : undefined} />
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{x.isFounder ? `${t('Ich')} (${first(x.emp.name)})` : x.emp.name}</div>{!x.err && (() => { const rk = subRisk(s, c, x.emp, sf.day); return rk.notes.length ? <div className={`text-[0.6875rem] ${rk.level === 'BLOCK' ? 'text-rose-300' : 'text-amber-300'}`} data-testid={`sub-risk-${x.emp.id}`}>{rk.level === 'BLOCK' ? '⛔' : '⚠'} {rk.notes.map((n) => t(n)).join(' · ')}</div> : <div className="text-[0.6875rem] text-emerald-300" data-testid={`sub-risk-${x.emp.id}`}>✓ {t('Zertifikat, Eignung und Minijob-Grenze passen')}</div>; })()}<div className="truncate text-[0.6875rem] text-slate-400">{x.err ? t(x.err.replace(/^[^:]+: /, '')) : `${t('Eignung')} ${Math.round(x.score)} · ${t('Frische')} ${Math.round(100 - x.emp.exhaustion)} % · ${x.load}× ${t('an diesem Tag')}`}</div></div>
            <Btn size="sm" disabled={!!x.err} data-testid={`sub-pick-${x.emp.id}`} onClick={() => pick(x.emp.id)}>{t('Einsetzen')}</Btn></li>))}</ul>
        {c.subs?.[sf.day] && <Btn tone="ghost" onClick={() => pick(null)}>{t('Vertretung entfernen')}</Btn>}
      </div>
    </Dialog>
  );
}

/** Urlaub eintragen (eigener Urlaub oder Mitarbeiter). */
export function LeaveDialog() {
  const t = useT(); const s = useGameStore(); const openL = usePlanUi((u) => u.leaveOpen); const setLeave = usePlanUi((u) => u.setLeaveOpen);
  const founder = s.employees.find((e) => e.employmentType === 'INHABER'); const [who, setWho] = useState(founder?.id ?? ''); const [from, setFrom] = useState(s.day + 1); const [days, setDays] = useState(3);
  if (!openL) return null; const isF = who === founder?.id;
  const save = () => { const r = isF ? s.founderLeave(from, days) : s.staffOp('leave', who, 'URLAUB', days); notify(r.message, r.ok); if (r.ok) setLeave(false); };
  return (
    <Dialog title={`🌴 ${t('Urlaub eintragen')}`} onClose={() => setLeave(false)}>
      <div className="space-y-2" data-testid="leave-dialog">
        <label className="block text-xs text-slate-400">{t('Person')}<AppSelect className="field mt-0.5 w-full" value={who} onChange={(e) => setWho(e.target.value)} data-testid="fl-who">{s.employees.map((e) => <option key={e.id} value={e.id}>{e.employmentType === 'INHABER' ? `${t('Ich')} (${e.name})` : e.name}</option>)}</AppSelect></label>
        {isF && <label className="block text-xs text-slate-400">{t('Beginn')}<AppSelect className="field mt-0.5 w-full" value={from} onChange={(e) => setFrom(Number(e.target.value))} data-testid="fl-from">{Array.from({ length: 60 }, (_, i) => s.day + 1 + i).map((d) => <option key={d} value={d}>{fmtShort(d)} · {t('Tag')} {d + 1}</option>)}</AppSelect></label>}
        {!isF && <p className="text-xs text-slate-400">{t('Mitarbeiter-Urlaub beginnt morgen.')}</p>}
        <label className="block text-xs text-slate-400">{t('Dauer (Tage)')}: <b className="text-slate-200" data-testid="fl-days-label">{days}</b><input type="range" min={1} max={MAX_FOUNDER_LEAVE} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full" data-testid="fl-days" /></label>
        <p className="text-xs text-slate-400">{isF ? t('Im Urlaub kannst du nicht selbst putzen, erholst dich aber täglich zusätzlich. Das Team arbeitet weiter; wo du eingeplant bist, brauchst du eine Vertretung.') : t('Wo die Person eingeplant ist, brauchst du eine Vertretung.')}</p>
        <div className="flex gap-2"><Btn className="flex-1" onClick={save} data-testid="fl-save">{t('Urlaub speichern')}</Btn>{isF && founder?.leaveUntil !== undefined && (founder.leaveFrom ?? 0) > s.day && <Btn tone="ghost" onClick={() => { const r = s.cancelFounderLeave(); notify(r.message, r.ok); }}>{t('Stornieren')}</Btn>}</div>
      </div>
    </Dialog>
  );
}

/** v1.41.2: alle verfügbaren Angebote (nach Frist sortiert), jedes ein Button → Details & Angebot. */
export function OpenOffersPanel() {
  const t = useT(); const s = useGameStore(); const openOffer = useUiStore((u) => u.openOffer);
  const list = [...s.offers].sort((a, b) => a.expiresInDays - b.expiresInDays);
  return (
    <Card title={<>📥 {t('Verfügbare Angebote')}</>} subtitle={t('Tippe einen Auftrag für Details und um ein Angebot abzugeben.')} right={<Badge tone={list.length ? 'sky' : 'slate'}><span data-testid="offers-count">{list.length}</span></Badge>}>
      {list.length === 0 ? <p className="text-xs text-slate-400" data-testid="offers-empty">{t('Keine offenen Anfragen.')}</p> : (
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" data-testid="offers-list">{list.slice(0, 12).map((o) => {
          const d = distOf(s.setup, o.districtId); const est = estimateHours(o, undefined, undefined) * marketRate(o, d);
          return (<li key={o.id}><button type="button" data-testid={`offer-open-${o.id}`} onClick={() => openOffer(o.id)} className="subcard flex min-h-[48px] w-full cursor-pointer items-center gap-2 p-2 text-left text-sm hover:ring-1 hover:ring-sky-400 active:bg-slate-800">
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{o.isUrgentNotdienst ? '🚨 ' : ''}{o.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{o.clientName} · {o.areaM2} m² · ≈ {Math.round(est)} € · ⏳ {trN(o.expiresInDays, 'Tage')}</div></div><span aria-hidden className="text-slate-400">›</span></button></li>);
        })}</ul>)}
    </Card>
  );
}
