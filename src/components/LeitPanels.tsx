import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUiStore, type TabId } from '../store/useUiStore';
import { usePlanUi } from '../store/usePlanUi';
import { Badge, Btn, Card, Empty } from './ui';
import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { fmtClock, DAY_START } from '../engine/clock';
import { dispatchCandidates, emergencyKit, unitStateAt, type MapSlot, type Timeline, type UnitState } from '../engine/mapLive';
import type { GameData } from '../types/state';

type T = (d: string, v?: Record<string, string | number>) => string;

export function stateText(t: (d: string, v?: Record<string, string | number>) => string, s: GameData, st: UnitState): string {
  const name = (id?: string) => s.contracts.find((c) => c.id === id)?.offer.title ?? '';
  if (st.status === 'driving') return t('Unterwegs · {n} min', { n: st.minutesLeft });
  if (st.status === 'returning') return t('Rückfahrt · {n} min', { n: st.minutesLeft });
  if (st.status === 'working') return t('Reinigt: {name} · {p} %', { name: name(st.contractId), p: st.progress });
  if (st.status === 'waiting') return t('Pause · {n} min', { n: st.minutesLeft });
  return t('Frei an der Basis');
}

const Close = ({ onClose, t }: { onClose: () => void; t: (d: string) => string }) => <Btn size="sm" tone="ghost" onClick={onClose} data-testid="panel-close" aria-label={t('Schließen')}>✕</Btn>;

export function UnitCard({ s, tl, minute, t, onClose }: { s: GameData; tl?: Timeline; minute: number; t: T; onClose: () => void }) {
  const move = useGameStore((g) => g.moveStop);
  if (!tl) return null; const st = unitStateAt(tl, minute);
  return (
    <Card title={`${tl.unit.crewId ? '🚐' : '👤'} ${tl.unit.label}`} right={<Close onClose={onClose} t={t} />} tone="sky">
      <div className="flex flex-wrap items-center gap-1.5 text-sm" data-testid="unit-card"><Badge tone={st.status === 'working' ? 'green' : st.status === 'idle' ? 'slate' : 'sky'}>{stateText(t, s, st)}</Badge>{tl.unit.vehicle && <Badge>🚐 {tl.unit.vehicle}</Badge>}</div>
      <ol className="mt-2 space-y-1.5">
        {tl.stops.map((p, i) => { const c = s.contracts.find((x) => x.id === p.contractId); if (!c) return null; const sameSlotPrev = i > 0 && tl.stops[i - 1].slot === p.slot; const sameSlotNext = i < tl.stops.length - 1 && tl.stops[i + 1].slot === p.slot;
          return (<li key={p.contractId} className="subcard flex items-center gap-2 p-2 text-sm"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-600 text-xs font-bold text-white">{i + 1}</span>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.offer.title}</div><div className="truncate text-[0.6875rem] text-slate-400">{fmtClock(p.start)}–{fmtClock(p.end)} · {s.setup?.districts.find((d) => d.id === p.districtId)?.name}</div></div>
            {(sameSlotPrev || sameSlotNext) && <div className="flex gap-1"><Btn size="sm" tone="ghost" aria-label={t('Früher')} disabled={!sameSlotPrev} data-testid={`stop-up-${i}`} onClick={() => move(p.contractId, -1)}>▲</Btn><Btn size="sm" tone="ghost" aria-label={t('Später')} disabled={!sameSlotNext} data-testid={`stop-down-${i}`} onClick={() => move(p.contractId, 1)}>▼</Btn></div>}</li>); })}
        <li className="px-2 text-[0.6875rem] text-slate-500">↩ {t('Rückfahrt zur Basis')}: {fmtClock(tl.segs[tl.segs.length - 1]?.t0 ?? DAY_START)}–{fmtClock(tl.segs[tl.segs.length - 1]?.t1 ?? DAY_START)}</li>
      </ol>
    </Card>);
}

export function SlotCard({ sl, s, day, t, onClose, setTab }: { sl?: MapSlot; s: GameData; day: number; t: T; onClose: () => void; setTab: (x: TabId) => void }) {
  const openOffer = useUiStore((u) => u.openOffer); const openPlanner = usePlanUi((u) => u.openPlanner);
  if (!sl) return null; const c = sl.contractId ? s.contracts.find((x) => x.id === sl.contractId) : undefined; const d = s.setup?.districts.find((x) => x.id === sl.districtId)?.name ?? '';
  if (sl.kind === 'offers') return (
    <Card title={`✉ ${t('Offene Anfragen')} · ${d}`} right={<Close onClose={onClose} t={t} />} tone="amber"><ul className="space-y-1.5">{(sl.offerIds ?? []).map((id) => { const o = s.offers.find((x) => x.id === id); if (!o) return null; return <li key={id} className="subcard flex items-center gap-2 p-2 text-sm"><span className="min-w-0 flex-1 truncate">{o.title}</span><Btn size="sm" data-testid={`open-offer-${id}`} onClick={() => { setTab('offers'); openOffer(id); }}>{t('Angebot öffnen')}</Btn></li>; })}</ul></Card>);
  if (sl.kind === 'base') return <Card title={`🏠 ${t(sl.title)} · ${d}`} right={<Close onClose={onClose} t={t} />}><div className="text-sm text-slate-300">{t('Hier starten und enden alle Touren.')}</div></Card>;
  if (!c) return null;
  return (
    <Card title={`🏢 ${c.offer.title}`} subtitle={`${c.offer.clientName} · ${d}`} right={<Close onClose={onClose} t={t} />}>
      <div className="flex flex-wrap gap-1.5 text-xs"><Badge tone={sl.hot ? 'green' : 'slate'}>{sl.hot ? t('Einsatz am gewählten Tag') : t('Heute kein Einsatz')}</Badge>{sl.partner && <Badge tone="violet">{t('Partner')}</Badge>}<Badge>{Math.round(c.satisfaction)} %</Badge></div>
      <div className="mt-2"><Btn size="sm" data-testid="open-planner" onClick={() => { openPlanner({ contractId: c.id, day }); setTab('cal'); }}>{t('Im Planer öffnen')}</Btn></div>
    </Card>);
}

export function DistrictCard({ id, slots, s, t, onPick, onClose }: { id: string; slots: MapSlot[]; s: GameData; t: T; onPick: (k: string) => void; onClose: () => void }) {
  const d = s.setup?.districts.find((x) => x.id === id); if (!d) return null;
  return (
    <div data-testid="district-card"><Card title={`📍 ${d.name}${id === s.hq?.hqDistrictId ? ` (${t('Firmensitz')})` : ''}`} right={<Close onClose={onClose} t={t} />}>
      {slots.length === 0 ? <Empty icon="🏘">{t('Hier gibt es noch keine Objekte.')}</Empty> : <ul className="space-y-1.5">{slots.map((sl) => <li key={sl.key}><button type="button" onClick={() => onPick(sl.key)} className={`subcard flex min-h-[40px] w-full items-center gap-2 p-2 text-left text-sm ${sl.kind === 'alarm' ? '!border-rose-600' : ''}`}><span className="min-w-0 flex-1 truncate">{sl.kind === 'offers' ? `✉ ${sl.count} ${t('Anfragen')}` : sl.kind === 'base' ? `🏠 ${t(sl.title)}` : sl.title}</span>{sl.alarm && <Badge tone="red">{t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}</Badge>}</button></li>)}</ul>}
    </Card></div>);
}

export function DispatchPanel({ sl, s, day, minute, t, onClose, setTab }: { sl?: MapSlot; s: GameData; day: number; minute: number; t: T; onClose: () => void; setTab: (x: TabId) => void }) {
  const [msg, setMsg] = useState<string | null>(null); const openOffer = useUiStore((u) => u.openOffer);
  const cands = useMemo(() => (sl ? dispatchCandidates(s, { contractId: sl.contractId, districtId: sl.districtId, day, minute }) : []), [sl, s, day, minute]);
  if (!sl) return null; const kit = emergencyKit(s); const dn = s.setup?.districts.find((x) => x.id === sl.districtId)?.name ?? '';
  const apply = (empId: string, takeOver: boolean) => {
    if (!sl.contractId) return;
    const r = useGameStore.getState().emergencyAssign(sl.contractId, day, empId, takeOver);
    if (r.ok) { notify(t(r.message), true); setMsg(null); onClose(); } else setMsg(t(r.message));
  };
  const etaText = (c: (typeof cands)[number]) => c.etaMin === 0 ? t('{n} min — schon im Stadtteil', { n: 0 }) : c.origin === 'base' ? t('{n} min — von der Basis', { n: c.etaMin }) : t('{n} min — aus {d}', { n: c.etaMin, d: s.setup?.districts.find((x) => x.id === c.fromDistrict)?.name ?? '' });
  return (
    <Card title={`🚨 ${t('Sofort entsenden')} · ${sl.title}`} subtitle={`${dn} · ${t(sl.alarm === 'VERTRETUNG' ? 'Vertretung nötig' : 'Notdienst')}`} right={<Close onClose={onClose} t={t} />} tone="red">
      <div className="mb-2 flex flex-wrap gap-1.5 text-[0.6875rem]" data-testid="kit"><Badge tone={kit.psa > 0 ? 'green' : 'amber'}>🦺 PSA {kit.psa > 0 ? `✓ ${kit.psa}` : '✗'}</Badge><Badge tone={kit.chemL > 0 ? 'green' : 'amber'}>🧪 {t('Chemie')} {kit.chemL} l</Badge></div>
      {sl.offerId && <div className="mb-2 rounded-lg bg-amber-500/10 p-2 text-xs text-amber-200">{t('Diese Notdienst-Anfrage ist noch nicht angenommen. Nimm sie zuerst an, danach kannst du hier eine Person entsenden.')}<div className="mt-1.5"><Btn size="sm" data-testid="open-nd-offer" onClick={() => { setTab('offers'); openOffer(sl.offerId!); }}>{t('Angebot öffnen')}</Btn></div></div>}
      <ul className="space-y-1.5" data-testid="dispatch-list">
        {cands.map((c) => (
          <li key={c.emp.id} className={`subcard flex flex-wrap items-center gap-2 p-2 text-sm ${c.err && !/schon bei/.test(c.err) ? 'opacity-50' : ''}`} data-testid={`cand-${c.emp.id}`}>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.emp.name}</div><div className="text-[0.6875rem] text-slate-400" data-testid="cand-eta">{etaText(c)}</div>
              <div className="mt-0.5 flex flex-wrap gap-1 text-[0.625rem]"><Badge tone={c.fresh >= 60 ? 'green' : c.fresh >= 35 ? 'amber' : 'red'}>{t('Frische')} {c.fresh} %</Badge>{c.err && !/schon bei/.test(c.err) ? <Badge tone="red">{t(c.err)}</Badge> : c.free ? <Badge tone="green">{t('frei')}</Badge> : <Badge tone="amber">{t('im Einsatz')}</Badge>}</div></div>
            {sl.contractId && (!c.err || /schon bei/.test(c.err ?? '')) && (c.free && !c.err
              ? <Btn size="sm" data-testid={`dispatch-${c.emp.id}`} onClick={() => apply(c.emp.id, false)}>{t('Einsetzen')}</Btn>
              : <Btn size="sm" tone="ghost" data-testid={`dispatch-${c.emp.id}`} onClick={() => confirmThen({ title: t('Von anderem Einsatz abziehen?'), lines: [t('{n} ist gerade eingeplant ({job}). Der bisherige Einsatz wird, wenn möglich, an eine freie Ersatzperson übergeben.', { n: c.emp.name, job: c.busyWith ?? '' })], okLabel: t('Hierher abziehen') }, () => apply(c.emp.id, true))}>{t('Hierher abziehen')}</Btn>)}
          </li>))}
      </ul>
      {msg && <div className="mt-2 rounded-lg bg-rose-950/60 p-2 text-xs text-rose-200" data-testid="dispatch-msg">{msg}</div>}
    </Card>);
}
