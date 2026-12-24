import { trN } from '../i18n';
import { useMemo, useState } from 'react';
import { distOf } from '../engine/cityBind';
import { useCityPlace } from './useCityPlace';
import { kmText } from '../engine/cityPlaces';
import { umlandFeeOf } from '../engine/angebot';
import { createPortal } from 'react-dom';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { useLeitUi } from '../store/useLeitUi';
import { usePlanUi } from '../store/usePlanUi';
import { useT, tr } from '../i18n';
import { wdShort } from '../i18n/weekday';
import { fmtClock } from '../engine/clock';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import { districtRepOf } from '../engine/livingMarket';
import { unitStateAt, type MapSlot } from '../engine/mapLive';
import { dueOn, isOneOff } from '../engine/dispatch';
import { baseTravelMin, carryOf, coverage, keyState, swapRows, visitForecast, type Where } from '../engine/objektInspektor';
import { gearLabel, objStockOf, OBJ_CHEM_STEP } from '../engine/objektlager';
import { labelOf } from '../engine/beladung';
import { gearUsed, gearStorageCap, gearOf } from '../engine/gear';
import { baseDistricts } from '../engine/outposts';
import { SERVICES } from '../data/catalog';
import { SURFACE_LABEL } from '../data/passports';
import { CHEMICAL_BY_ID, PRICING_PACKAGES } from '../data/catalog';
import { Badge, Bar, Btn, Card, Empty, eur } from './ui';
import { confirmThen } from './ConfirmModal';
import { notify } from '../store/notify';
import { closeMapFull } from '../store/navHistory';
import { useLeitData } from './LeitBar';
import { DispatchPanel, UnitCard, stateText } from './LeitPanels';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';

type T = (d: string, v?: Record<string, string | number>) => string;
const WHERE: Record<Where, { tone: 'green' | 'sky' | 'amber' | 'red' | 'slate'; text: string }> = {
  SITE: { tone: 'green', text: '✓ Am Objekt' }, CAR: { tone: 'sky', text: '✓ Im Auto' }, BACK: { tone: 'sky', text: '✓ Im Rucksack' }, STORE: { tone: 'amber', text: 'Im Lager (nicht eingeladen)' }, MISSING: { tone: 'red', text: '✗ Fehlt' },
};
const engMsg = (m: string, t: T): string => {
  let x = /^(.*) ist in diesem Slot schon bei „(.*)“ eingeteilt\.$/.exec(m); if (x) return tr('{n} ist in diesem Slot schon bei „{job}“ eingeteilt.', { n: x[1], job: x[2] });
  x = /^(.*) ist in dieser Schicht bereits verplant\.$/.exec(m); if (x) return tr('{n} ist in dieser Schicht bereits verplant.', { n: x[1] });
  x = /^(.*): (.*) übernimmt von (.*)\. Tour und Gepäck in der Planung prüfen\.$/.exec(m); if (x) return tr('{c}: {n} übernimmt von {o}. Tour und Gepäck in der Planung prüfen.', { c: x[1], n: x[2], o: x[3] });
  x = /^(.*): (.*) übernimmt\. Tour und Gepäck in der Planung prüfen\.$/.exec(m); if (x) return tr('{c}: {n} übernimmt. Tour und Gepäck in der Planung prüfen.', { c: x[1], n: x[2] });
  x = /^Für „(.*)“ gibt es keine freie Ersatzperson – (.*) bleibt dort\.$/.exec(m); if (x) return tr('Für „{job}“ gibt es keine freie Ersatzperson – {n} bleibt dort.', { job: x[1], n: x[2] });
  return t(m);
};
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => <div className="flex items-start justify-between gap-2 py-0.5 text-sm"><span className="shrink-0 text-slate-400">{k}</span><span className="min-w-0 text-right">{children}</span></div>;
const Sec = ({ title, children, testid }: { title: string; children: React.ReactNode; testid?: string }) => <section className="mt-3" data-testid={testid}><h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">{title}</h4>{children}</section>;

/* ─────────── Tab 1: Objekt ─────────── */
function TabObject({ c, s, t, day, minute, setTab }: { c: ActiveContract; s: GameData; t: T; day: number; minute: number; setTab: (x: 'staff' | 'mat' | 'alarm') => void }) {
  const o = c.offer; const d = distOf(s.setup, o.districtId); const cp = useCityPlace(s, `c:${c.id}`, o.districtId); const ks = keyState(s, c); const fc = visitForecast(s, c); const svc = SERVICES[o.serviceType]?.label ?? o.serviceType;
  const alarm = useLeitData().slots.find((x) => x.contractId === c.id && x.kind === 'alarm')?.alarm; const emergency = useMemo(() => (alarm ? swapRows(s, c.id, day, minute).filter((r) => !r.err && !r.isCurrent).slice(0, 3) : []), [alarm, s, c.id, day, minute]);
  const apply = (empId: string) => { const r = useGameStore.getState().emergencyAssign(c.id, one0(s, c, day), empId, false); notify(t(r.message), r.ok); };
  const flags: [boolean, string, 'red' | 'amber'][] = [[!!c.ending, 'läuft aus', 'amber'], [c.skipDay === day, 'heute abgesagt', 'amber'], [(c.hygieneMiss ?? 0) > 0, 'Hygiene-Vorfälle', 'red'], [(c.torch?.fail ?? 0) > 0, 'Taschenlampen-Kontrolle: Mängel', 'amber'], [c.satisfaction < 45, 'Kunde unzufrieden', 'red']];
  return (
    <div data-testid="insp-pane-obj">
      {alarm && <div className="mb-2 rounded-xl border border-rose-600 bg-rose-950/50 p-2" data-testid="insp-emergency"><div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-rose-200"><span className="animate-pulse">🚨</span>{t(alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')} · {t('Sofort entsenden')}</div>
        {emergency.length === 0 ? <div className="text-xs text-rose-200">{t('Niemand ist sofort verfügbar.')}</div> : <ul className="space-y-1">{emergency.map((r) => <li key={r.emp.id} className="flex items-center gap-2 rounded-lg bg-slate-900/70 p-1.5 text-sm"><div className="min-w-0 flex-1"><div className="truncate font-medium">{r.emp.name}</div><div className="text-[0.6875rem] text-slate-400">{r.etaMin === 0 ? t('0 min — im Stadtteil') : r.origin === 'base' ? t('{n} min — von der Basis', { n: r.etaMin }) : t('{n} min — unterwegs', { n: r.etaMin })} · {t('Frische')} {r.fresh} %</div></div>
          <Btn size="sm" data-testid={`insp-emg-${r.emp.id}`} onClick={() => apply(r.emp.id)}>{t('Einsetzen')}</Btn></li>)}</ul>}
        <button type="button" onClick={() => setTab('alarm')} className="mt-1 text-xs text-rose-200 underline">{t('Alle Kandidaten anzeigen')}</button></div>}
      <div className="flex flex-wrap items-center gap-1.5"><b className="text-base">{o.clientName || o.title}</b><Badge tone={c.customerStatus === 'VIP_PARTNER' ? 'violet' : c.customerStatus === 'STAMMKUNDE' ? 'green' : 'slate'}>{t(c.customerStatus === 'VIP_PARTNER' ? 'VIP-Partner' : c.customerStatus === 'STAMMKUNDE' ? 'Stammkunde' : 'Neukunde')}</Badge></div>
      <div className="text-xs text-slate-400">{t(svc)} · {o.title}</div>
      <Sec title={t('Lage & Fläche')}>
        <Row k={t(cp.suburb ? 'Gemeinde' : 'Stadtteil')}>{d?.name ?? '–'} · {cp.suburb ? <Badge tone="violet"><span data-testid="insp-umland">{t('Umland')}</span></Badge> : t(DISTRICT_LABEL[d?.incomeClass ?? 'BUERGERLICH'])}</Row>
        {cp.place && <Row k={t('Adresse')}><span data-testid="insp-address">📍 {cp.place.label}</span></Row>}
        <Row k={t('Anfahrt')}><span data-testid="insp-travel">🚐 {cp.km != null ? `${t('{km} km', { km: kmText(cp.km) })} · ` : ''}{t('{n} min', { n: baseTravelMin(s, c) })}</span></Row>
        {cp.suburb && <Row k={t('Anfahrtspauschale Umland')}><span data-testid="insp-umland-fee">+ {eur(umlandFeeOf(baseTravelMin(s, c)))}</span></Row>}
        <Row k={t('Fläche')}>{nfm(o.areaM2)} m²</Row>
        <Row k={t('Flächen')}>{t(SURFACE_LABEL[o.surface] ?? o.surface)}</Row>
        <Row k={t('Verschmutzung')}>{t(o.pollution === 'LEICHT' ? 'leicht' : o.pollution === 'STARK' ? 'stark' : 'mittel')}</Row>
      </Sec>
      <Sec title={t('Kunde')}>
        <Bar value={c.satisfaction} tone={c.satisfaction >= 70 ? 'green' : c.satisfaction >= 45 ? 'amber' : 'red'} label={t('Zufriedenheit')} right={`${Math.round(c.satisfaction)} %`} />
        <div className="mt-1" /><Bar value={c.clientLoyalty} tone="sky" label={t('Treue')} right={`${Math.round(c.clientLoyalty)} %`} />
        <Row k={t('Schlüssel')}><span data-testid="insp-key">🔑 {ks.kind === 'NONE' ? t('nicht erforderlich') : ks.kind === 'EMP' ? t('bei {n}', { n: ks.name }) : t('im Tresor der Basis')}</span></Row>
        {flags.some((f) => f[0]) ? <div className="mt-1 flex flex-wrap gap-1">{flags.filter((f) => f[0]).map((f) => <Badge key={f[1]} tone={f[2]}>{t(f[1])}</Badge>)}</div> : <div className="text-[0.6875rem] text-slate-500">{t('Keine offenen Beschwerden oder Vorfälle.')}</div>}
      </Sec>
      <Sec title={t('Vertrag')}>
        <Row k={t('Rhythmus')}>{o.frequencyPerWeek === 0 ? t('Einzelauftrag') : t('{n}×/Woche', { n: o.frequencyPerWeek })}</Row>
        <Row k={t('Abrechnung')}>{t(c.plan?.pricingMode === 'PER_SQM' ? 'Nach m²' : c.plan?.pricingMode === 'PER_PARTY' ? 'Preis pro Partei / Monat' : c.plan?.pricingMode === 'FLAT' ? 'Pauschal' : 'Nach Zeit')} · {t(PRICING_PACKAGES[c.pricingPackage]?.label ?? '')}</Row>
        <Row k={t('Preis je Einsatz')}><span data-testid="insp-price">{eur(fc.revenueNet)} {t('netto')}</span></Row>
        <Row k={t('Marge (Prognose ≈)')}><span className={fc.margin >= 0 ? 'text-emerald-300' : 'text-rose-300'} data-testid="insp-margin">{eur(fc.margin)} · {fc.marginPct} %</span></Row>
        <Row k={t('Zahlungsziel')}>{t('{n} Tage', { n: o.paymentTermDays })}</Row>
        {c.endDay !== undefined && <Row k={t('Vertragsende')}>{t('Tag {n}', { n: c.endDay + 1 })}</Row>}
      </Sec>
      <div className="mt-3 flex gap-2"><Btn size="sm" tone="ghost" data-testid="insp-goto-staff" onClick={() => setTab('staff')}>👷 {t('Personal & Zeit')}</Btn><Btn size="sm" tone="ghost" onClick={() => setTab('mat')}>🧴 {t('Material')}</Btn></div>
    </div>);
}
const nfm = (n: number) => Math.round(n).toLocaleString('de-DE');
const one0 = (s: GameData, c: ActiveContract, day: number): number => (isOneOff(c) ? c.plannedDay ?? s.day : day);

/* ─────────── Tab 2: Personal & Zeit (inkl. Wechsel) ─────────── */
function TabStaff({ c, s, t, day, minute }: { c: ActiveContract; s: GameData; t: T; day: number; minute: number }) {
  const { tls } = useLeitData(); const [mode, setMode] = useState<'DAY' | 'PERM'>(isOneOff(c) ? 'PERM' : 'DAY'); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const tl = tls.find((x) => x.stops.some((p) => p.contractId === c.id)); const stop = tl?.stops.find((p) => p.contractId === c.id); const st = tl ? unitStateAt(tl, minute) : null;
  const rows = useMemo(() => swapRows(s, c.id, day, minute), [s, c.id, day, minute]); const one = isOneOff(c); const carry = useMemo(() => carryOf(s, c, day), [s, c, day]);
  const cur = rows.find((r) => r.isCurrent); const dueDay = dueOn(s, c, day);
  const run = (empId: string, takeOver: boolean) => {
    const g = useGameStore.getState(); const tgt = one0(s, c, day);
    const r = mode === 'PERM' && !one ? g.reassignContract(c.id, empId) : g.emergencyAssign(c.id, tgt, empId, takeOver);
    const mt = engMsg(r.message, t); setMsg({ ok: r.ok, text: mt }); if (r.ok) notify(mt, true);
  };
  const pick = (r: (typeof rows)[number]) => { if (r.clash && mode === 'DAY') confirmThen({ title: t('Von anderem Einsatz abziehen?'), lines: [t('{n} ist gerade eingeplant ({job}). Der bisherige Einsatz wird, wenn möglich, an eine freie Ersatzperson übergeben.', { n: r.emp.name, job: r.busyWith ?? '' })], okLabel: t('Hierher abziehen') }, () => run(r.emp.id, true)); else run(r.emp.id, false); };
  return (
    <div data-testid="insp-pane-staff">
      <Sec title={t('Zeitplan')}>
        <div className="flex flex-wrap gap-1" data-testid="insp-days">{one ? <Badge tone="sky">{t('einmalig')} · {c.plannedDay !== undefined ? `${t('Tag {n}', { n: c.plannedDay + 1 })} (${wdShort(c.plannedDay % 7)})` : t('nächster freier Slot')}</Badge> : Array.from({ length: 7 }, (_, i) => <span key={i} className={`rounded-md px-1.5 py-0.5 text-xs ring-1 ${c.scheduledDays.includes(i) ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-900 text-slate-500 ring-slate-800'}`}>{wdShort(i)}</span>)}</div>
        <Row k={t('Slot')}>{t(c.offer.requiredShift === 'FRUEH' ? 'Früh' : c.offer.requiredShift === 'SPAET' ? 'Spät' : 'Tag')}{stop ? ` · ${fmtClock(stop.start)}–${fmtClock(stop.end)} · ${(Math.round((stop.end - stop.start) / 6) / 10).toLocaleString('de-DE')} h` : ` · ${c.estimatedHoursPerVisit.toLocaleString('de-DE')} h`}</Row>
        <Row k={t('Jetzt')}><span data-testid="insp-now">{st ? stateText(t, s, st) : dueDay ? t('Heute eingeplant') : t('Heute kein Einsatz')}</span></Row>
      </Sec>
      <Sec title={t('Eingeteilt')}>
        {cur ? <div className="subcard flex items-center gap-2 p-2 text-sm" data-testid="insp-current"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sky-700 text-xs font-bold text-white">{cur.emp.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}</span><div className="min-w-0 flex-1"><div className="truncate font-medium">{cur.emp.name}</div><div className="flex flex-wrap gap-1 text-[0.625rem]"><Badge tone={cur.fresh >= 60 ? 'green' : cur.fresh >= 35 ? 'amber' : 'red'}>{t('Frische')} {cur.fresh} %</Badge>{cur.rkiNeeded && <Badge tone={cur.hasRki ? 'green' : 'red'}>{cur.hasRki ? '✓ RKI' : '✗ RKI'}</Badge>}{cur.heightNeeded && <Badge tone={cur.hasHeight ? 'green' : 'red'}>{cur.hasHeight ? `✓ ${t('Höhe')}` : `✗ ${t('Höhe')}`}</Badge>}</div></div></div> : <div className="text-sm text-amber-300">{t('Niemand eingeteilt.')}</div>}
        <Row k={t('Fahrzeug')}>{carry.vehicle ? `🚐 ${carry.vehicle.modelName}` : t('zu Fuß / ÖPNV')}</Row>
      </Sec>
      <Sec title={t('Person wechseln')} testid="insp-swap">
        <div className="mb-1.5 flex gap-1.5" role="group" aria-label={t('Wechsel-Modus')}>
          <button type="button" data-testid="swap-mode-day" aria-pressed={mode === 'DAY'} disabled={one} onClick={() => setMode('DAY')} className={`min-h-[34px] flex-1 rounded-lg px-2 text-xs ring-1 ${mode === 'DAY' ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-900 text-slate-300 ring-slate-700'} ${one ? 'opacity-40' : ''}`}>{t('Nur dieser Tag')}</button>
          <button type="button" data-testid="swap-mode-perm" aria-pressed={mode === 'PERM'} onClick={() => setMode('PERM')} className={`min-h-[34px] flex-1 rounded-lg px-2 text-xs ring-1 ${mode === 'PERM' ? 'bg-sky-700 text-white ring-sky-400' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{t(one ? 'Direkt neu besetzen' : 'Dauerhaft')}</button></div>
        {mode === 'DAY' && !dueDay && <div className="mb-1 rounded-lg bg-amber-950/40 p-1.5 text-[0.6875rem] text-amber-200">{t('Am gewählten Tag ist hier kein Einsatz – wähle oben den passenden Wochentag.')}</div>}
        <ul className="space-y-1" data-testid="swap-list">{rows.map((r) => (
          <li key={r.emp.id} data-testid={`swap-${r.emp.id}`} className={`subcard flex items-center gap-2 p-2 text-sm ${r.err ? 'opacity-50' : ''}`}>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{r.emp.name}</div>
              <div className="text-[0.6875rem] text-slate-400">{r.etaMin === 0 ? t('0 min — im Stadtteil') : r.origin === 'base' ? t('{n} min — von der Basis', { n: r.etaMin }) : t('{n} min — unterwegs', { n: r.etaMin })}</div>
              <div className="mt-0.5 flex flex-wrap gap-1 text-[0.625rem]"><Badge tone={r.fresh >= 60 ? 'green' : r.fresh >= 35 ? 'amber' : 'red'}>{t('Frische')} {r.fresh} %</Badge>{r.rkiNeeded && <Badge tone={r.hasRki ? 'green' : 'red'}>{r.hasRki ? '✓ RKI' : `✗ ${t('kein RKI')}`}</Badge>}{r.heightNeeded && <Badge tone={r.hasHeight ? 'green' : 'red'}>{r.hasHeight ? `✓ ${t('Höhe')}` : `✗ ${t('kein Höhenschein')}`}</Badge>}{r.err ? <Badge tone="red">{t(r.err.replace(`${r.emp.name}: `, ''))}</Badge> : r.clash ? <Badge tone="amber">⚠ {t('Überschneidung')}{r.busyWith ? `: ${r.busyWith}` : ''}</Badge> : <Badge tone="green">{t('frei')}</Badge>}</div></div>
            {r.isCurrent ? <Badge tone="sky">{t('Gewählt')}</Badge> : <Btn size="sm" tone={r.clash ? 'ghost' : 'primary'} disabled={!!r.err} data-testid={`swap-do-${r.emp.id}`} onClick={() => pick(r)}>{t('Zuweisen')}</Btn>}
          </li>))}</ul>
        {msg && <div className={`mt-2 rounded-lg p-2 text-xs ${msg.ok ? 'bg-emerald-950/50 text-emerald-200' : 'bg-rose-950/60 text-rose-200'}`} data-testid="swap-msg">{msg.text}</div>}
      </Sec>
    </div>);
}

/* ─────────── Tab 3: Material & Technik ─────────── */
function TabMaterial({ c, s, t, day }: { c: ActiveContract; s: GameData; t: T; day: number }) {
  const move = useGameStore((g) => g.objectStockMove); const setTabUi = useUiStore((u) => u.setTab); const [add, setAdd] = useState(false);
  const o = objStockOf(s, c.id); const carry = useMemo(() => carryOf(s, c, day), [s, c, day]); const cov = useMemo(() => coverage(s, c, carry), [s, c, carry]);
  const act = (kind: 'CHEM' | 'GEAR' | 'MACHINE', ref: string, qty: number, dir: 'TO' | 'FROM') => { const r = move(c.id, kind, ref, qty, dir); if (!r.ok) notify(t(r.message), false); };
  const g = gearOf(s); const mainGear = Object.entries(g.stock).filter(([, n]) => n > 0); const freeMachines = s.machines.filter((m) => !Object.values(s.objectStock ?? {}).some((x) => x.machines.includes(m.id)));
  const loadList = (items: { kind: never; ref: string; qty: number }[], title: string, empty: string, testid: string) => (
    <div className="mt-1" data-testid={testid}><div className="text-[0.6875rem] font-semibold text-slate-300">{title}</div>{items.length === 0 ? <div className="text-[0.6875rem] text-slate-500">{empty}</div> : <ul className="flex flex-wrap gap-1">{items.map((it, i) => { const lb = labelOf(s, (it as unknown as { kind: 'CHEM' }).kind, it.ref); return <li key={i} className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[0.6875rem] ring-1 ring-slate-700">{lb.icon} {t(lb.label)}{it.qty !== 1 ? ` ×${Math.round(it.qty * 10) / 10}` : ''}</li>; })}</ul>}</div>);
  return (
    <div data-testid="insp-pane-mat">
      <Sec title={t('Auf dem Objekt (Objektlager)')} testid="insp-objlager">
        {!o ? <div className="text-xs text-slate-500" data-testid="objlager-empty">{t('Noch nichts im Objektlager. Bring Chemie, Inventar oder ein Gerät vom Lager hierher – der Einsatz verbraucht es zuerst.')}</div> : (
          <ul className="space-y-1" data-testid="objlager-list">
            {o.chem.map((x) => <li key={`${x.brandId}|${x.phGroup}`} className="subcard flex items-center gap-2 p-1.5 text-sm"><span className="min-w-0 flex-1 truncate">🧴 {CHEMICAL_BY_ID[x.brandId]?.name ?? x.brandId} ({x.phGroup}) · <b>{x.litersRemaining.toLocaleString('de-DE')} {t('L')}</b></span><Btn size="sm" tone="ghost" aria-label={t('Zurück ins Lager')} data-testid={`obj-chem-back-${x.brandId}`} onClick={() => act('CHEM', `${x.brandId}|${x.phGroup}`, 100000, 'FROM')}>↩ {t('Zurück')}</Btn></li>)}
            {Object.entries(o.gear).map(([k, n]) => <li key={k} className="subcard flex items-center gap-2 p-1.5 text-sm"><span className="min-w-0 flex-1 truncate">🧹 {gearLabel(s, k)} · <b>×{n}</b></span><Btn size="sm" tone="ghost" data-testid={`obj-gear-back-${k}`} onClick={() => act('GEAR', k, n, 'FROM')}>↩ {t('Zurück')}</Btn></li>)}
            {o.machines.map((id) => <li key={id} className="subcard flex items-center gap-2 p-1.5 text-sm"><span className="min-w-0 flex-1 truncate">⚙️ {s.machines.find((m) => m.id === id)?.name ?? id}</span><Btn size="sm" tone="ghost" data-testid={`obj-mach-back-${id}`} onClick={() => act('MACHINE', id, 1, 'FROM')}>↩ {t('Zurück')}</Btn></li>)}
          </ul>)}
        <Btn size="sm" className="mt-2" data-testid="objlager-add-toggle" onClick={() => setAdd(!add)}>{add ? '▴' : '+'} {t('Vom Lager hierher bringen')}</Btn>
        {add && <div className="mt-2 space-y-2 rounded-xl bg-slate-950/50 p-2" data-testid="objlager-add">
          <div className="text-[0.6875rem] font-semibold text-slate-300">🧴 {t('Chemie')}</div>
          {s.chemicals.filter((x) => x.litersRemaining > 0).length === 0 ? <div className="text-[0.6875rem] text-slate-500">{t('Kein Chemiebestand im Lager.')}</div> : s.chemicals.filter((x) => x.litersRemaining > 0).map((x) => <div key={`${x.brandId}|${x.phGroup}`} className="flex items-center gap-1.5 text-sm"><span className="min-w-0 flex-1 truncate">{CHEMICAL_BY_ID[x.brandId]?.name ?? x.brandId} ({x.phGroup}) · {x.litersRemaining.toLocaleString('de-DE')} {t('L')}</span><Btn size="sm" data-testid={`obj-chem-add-${x.brandId}`} onClick={() => act('CHEM', `${x.brandId}|${x.phGroup}`, OBJ_CHEM_STEP, 'TO')}>+{OBJ_CHEM_STEP} {t('L')}</Btn><Btn size="sm" tone="ghost" onClick={() => act('CHEM', `${x.brandId}|${x.phGroup}`, x.litersRemaining, 'TO')}>{t('alles')}</Btn></div>)}
          <div className="text-[0.6875rem] font-semibold text-slate-300">🧹 {t('Inventar')} <span className="font-normal text-slate-500">({gearUsed(s)}/{gearStorageCap(s)})</span></div>
          {mainGear.length === 0 ? <div className="text-[0.6875rem] text-slate-500">{t('Kein Inventar im Lager.')}</div> : mainGear.map(([k, n]) => <div key={k} className="flex items-center gap-1.5 text-sm"><span className="min-w-0 flex-1 truncate">{gearLabel(s, k)} · ×{n}</span><Btn size="sm" data-testid={`obj-gear-add-${k}`} onClick={() => act('GEAR', k, 1, 'TO')}>+1</Btn><Btn size="sm" tone="ghost" onClick={() => act('GEAR', k, n, 'TO')}>{t('alles')}</Btn></div>)}
          <div className="text-[0.6875rem] font-semibold text-slate-300">⚙️ {t('Geräte')}</div>
          {freeMachines.length === 0 ? <div className="text-[0.6875rem] text-slate-500">{t('Keine freien Geräte.')}</div> : freeMachines.map((m) => <div key={m.id} className="flex items-center gap-1.5 text-sm"><span className="min-w-0 flex-1 truncate">{m.name}</span><Btn size="sm" data-testid={`obj-mach-add-${m.id}`} onClick={() => act('MACHINE', m.id, 1, 'TO')}>+ {t('Stationieren')}</Btn></div>)}
        </div>}
      </Sec>
      <Sec title={t('Wird mitgebracht (Auto / Rucksack)')} testid="insp-carry">
        <div className="text-[0.6875rem] text-slate-400">{carry.vehicle ? `🚐 ${carry.vehicle.modelName}` : t('Kein Fahrzeug')} · {carry.emp ? `🎒 ${carry.emp.name}` : t('Niemand eingeteilt')}{carry.manual ? ` · ${t('manuelle Beladung')}` : ` · ${t('automatisch gepackt')}`}</div>
        {loadList(carry.car as never, t('Im Fahrzeug (inkl. Dachträger)'), t('Nichts im Fahrzeug.'), 'carry-car')}
        {loadList(carry.body as never, t('Im Rucksack'), t('Nichts im Rucksack.'), 'carry-body')}
      </Sec>
      <Sec title={t('Anforderungen (Pflicht & Empfohlen)')} testid="insp-reqs">
        <ul className="space-y-1">{cov.map((l, i) => <li key={i} className="subcard flex flex-wrap items-center gap-1.5 p-1.5 text-sm" data-testid="req-line"><span className="min-w-0 flex-1 truncate">{l.icon} {t(l.label)} {l.kind === 'MUST' ? <span className="text-[0.625rem] text-rose-300">{t('Pflicht')}</span> : <span className="text-[0.625rem] text-slate-500">{t('empfohlen')}</span>}</span><Badge tone={WHERE[l.where].tone}>{t(WHERE[l.where].text)}</Badge>{l.where === 'MISSING' && <Btn size="sm" data-testid="req-buy" onClick={() => { useUiStore.getState().setTab('buy_market' as never); void setTabUi; }}>{t('Einkaufen')}</Btn>}</li>)}</ul>
      </Sec>
    </div>);
}

/* ─────────── Objekt-Inspektor ─────────── */
export function ObjektInspektor({ contractId, startTab }: { contractId: string; startTab?: 'obj' | 'staff' | 'mat' }) {
  const t = useT(); const s = useGameStore(); const { day, minute, slots } = useLeitData(); const [tab, setTab] = useState<'obj' | 'staff' | 'mat' | 'alarm'>(startTab ?? 'obj');
  const c = s.contracts.find((x) => x.id === contractId); const alarm = slots.find((x) => x.contractId === contractId && x.kind === 'alarm');
  if (!c) return <Empty icon="🏢">{t('Dieses Objekt gibt es nicht mehr.')}</Empty>;
  const tabs: { id: typeof tab; label: string }[] = [{ id: 'obj', label: `📍 ${t('Objekt')}` }, { id: 'staff', label: `👷 ${t('Personal')}` }, { id: 'mat', label: `🧴 ${t('Materialien')}` }, ...(alarm ? [{ id: 'alarm' as const, label: `🚨 ${t('Notfall')}` }] : [])];
  return (
    <div data-testid="objekt-inspektor" data-contract={c.id}>
      <div role="tablist" className="sticky top-0 z-10 -mx-3 mb-2 grid gap-1 bg-slate-950 px-3 pb-1 pt-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} data-testid="insp-tabs">{tabs.map((x) => <button key={x.id} role="tab" type="button" aria-selected={tab === x.id} data-testid={`insp-tab-${x.id}`} onClick={() => setTab(x.id)} className={`min-h-[38px] min-w-0 truncate rounded-lg px-1 text-xs font-semibold ring-1 ${tab === x.id ? 'bg-accent-600 text-white ring-accent-500' : 'bg-slate-900 text-slate-300 ring-slate-700'}`}>{x.label}</button>)}</div>
      {tab === 'obj' && <TabObject c={c} s={s} t={t} day={day} minute={minute} setTab={setTab} />}
      {tab === 'staff' && <TabStaff c={c} s={s} t={t} day={day} minute={minute} />}
      {tab === 'mat' && <TabMaterial c={c} s={s} t={t} day={day} />}
      {tab === 'alarm' && alarm && <DispatchPanel key={alarm.key} sl={alarm} s={s} day={day} minute={minute} t={t} onClose={() => setTab('obj')} setTab={useUiStore.getState().setTab} />}
    </div>);
}

/* ─────────── Basis / Anfragen / Stadtteil ─────────── */
function BaseCard({ sl, s, t }: { sl: MapSlot; s: GameData; t: T }) {
  const setTab = useUiStore((u) => u.setTab); const d = distOf(s.setup, sl.districtId); const home = sl.districtId === s.hq?.hqDistrictId;
  const emps = s.employees; const free = emps.length; const cars = s.fleet.length; const cp = useCityPlace(s, sl.key, sl.districtId);
  return (
    <div data-testid="base-card"><div className="flex items-center gap-1.5"><b className="text-base">🏠 {t(sl.title)}</b><Badge tone="amber">{d?.name}</Badge>{cp.suburb && <Badge tone="violet">{t('Umland')}</Badge>}</div>
      {cp.place && <div className="text-xs text-slate-300" data-testid="base-address">📍 {cp.place.label}</div>}
      <div className="text-xs text-slate-400">{home ? t('Hier starten und enden alle Touren.') : t('Stützpunkt: kürzere Anfahrt und zusätzlicher Lagerplatz.')}</div>
      <Sec title={t('Lager')}>
        <Row k={t('Chemie')}>{Math.round(s.chemicals.reduce((a, x) => a + x.litersRemaining, 0)).toLocaleString('de-DE')} {t('L')} · {s.chemicals.filter((x) => x.litersRemaining > 0).length} {t('Sorten')}</Row>
        <Row k={t('Inventar')}>{gearUsed(s)} / {gearStorageCap(s)} {t('Plätze')}</Row>
        <Row k={t('Geräte')}>{s.machines.length}</Row>
      </Sec>
      <Sec title={t('Fuhrpark & Personal')}><Row k={t('Fahrzeuge an der Basis')}>🚐 {cars}</Row><Row k={t('Mitarbeiter')}>👤 {free}</Row>
        {s.fleet.length > 0 && <div className="flex flex-wrap gap-1">{s.fleet.map((v) => <Badge key={v.id}>🚐 {v.modelName}</Badge>)}</div>}</Sec>
      <div className="mt-3 flex flex-wrap gap-2"><Btn size="sm" data-testid="base-goto-lager" onClick={() => { useLeitUi.getState().setSel(null); closeMapFull(); setTab('st_chem'); }}>📦 {t('Zum Lager')}</Btn><Btn size="sm" tone="ghost" data-testid="base-goto-pack" onClick={() => { useLeitUi.getState().setSel(null); closeMapFull(); useUiStore.getState().goPlan('pack'); }}>🎒 {t('Beladung')}</Btn></div>
    </div>);
}
function OfferAddr({ s, t, id, district }: { s: GameData; t: T; id: string; district: string }) {
  const cp = useCityPlace(s, `o:${id}`, district);
  return <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[0.6875rem] text-slate-300">{cp.place && <span data-testid="offer-address">📍 {cp.place.label}{cp.km != null ? ` · ${t('{km} km', { km: kmText(cp.km) })}` : ''}</span>}{cp.suburb && <Badge tone="violet"><span data-testid="offer-umland">{t('Umland')}</span></Badge>}</div>;
}
function OffersCard({ sl, s, t }: { sl: MapSlot; s: GameData; t: T }) {
  const openOffer = useUiStore((u) => u.openOffer); const setTab = useUiStore((u) => u.setTab); const d = distOf(s.setup, sl.districtId)?.name ?? '';
  return (
    <div data-testid="offers-card"><b className="text-base">✉ {t('Offene Anfragen')} · {d}</b>
      <ul className="mt-2 space-y-1.5">{(sl.offerIds ?? []).map((id) => { const o = s.offers.find((x) => x.id === id); if (!o) return null; return (
        <li key={id} className="subcard p-2 text-sm"><div className="truncate font-medium">{o.clientName || o.title}</div>
          <div className="text-[0.6875rem] text-slate-400">{t(SERVICES[o.serviceType]?.label ?? o.serviceType)} · {nfm(o.areaM2)} m² · {t(o.frequencyPerWeek === 0 ? 'Einzelauftrag' : '{n}×/Woche', { n: o.frequencyPerWeek })}</div>
          <OfferAddr s={s} t={t} id={id} district={o.districtId} />
          <div className="mt-1 flex flex-wrap gap-1 text-[0.625rem]"><Badge>{t(o.requiredShift === 'FRUEH' ? 'Früh' : o.requiredShift === 'SPAET' ? 'Spät' : 'Tag')}</Badge>{o.requiresRki && <Badge tone="red">RKI</Badge>}{o.requiresEco && <Badge tone="green">Öko</Badge>}{o.requiresHeightCert && <Badge tone="amber">{t('Höhenschein')}</Badge>}</div>
          <Btn size="sm" className="mt-1.5" data-testid={`open-offer-${id}`} onClick={() => { closeMapFull(); setTab('offers'); openOffer(id); }}>{t('Angebot berechnen')}</Btn></li>); })}</ul></div>);
}
function DistrictSummary({ id, slots, s, t, onPick }: { id: string; slots: MapSlot[]; s: GameData; t: T; onPick: (k: string) => void }) {
  const d = distOf(s.setup, id); if (!d) return null;
  const rep = Math.round(districtRepOf(s, id)); const jobs = slots.filter((x) => x.kind === 'job' || x.kind === 'alarm'); const offers = s.offers.filter((o) => o.districtId === id).length;
  const rivals = (s.world?.firms ?? []).filter((f) => f.status !== 'INSOLVENT' && !f.acquiredBy && f.districtId === id).length;
  return (
    <div data-testid="district-card"><b className="text-base">📍 {d.name}{d.suburb ? <> <Badge tone="violet"><span data-testid="district-umland">{t('Umland')}</span></Badge></> : null}{id === s.hq?.hqDistrictId ? ` (${t('Firmensitz')})` : baseDistricts(s).includes(id) ? ` (${t('Stützpunkt')})` : ''}</b>
      <Sec title={t('Überblick')}><Row k={t('Einkommensklasse')}>{t(DISTRICT_LABEL[d.incomeClass])}</Row><Row k={t('Ruf im Stadtteil')}><b data-testid="district-rep">{rep}</b></Row><Row k={t('Unsere Objekte')}>{jobs.length}</Row><Row k={t('Offene Anfragen')}>{offers}</Row>{rivals > 0 && <Row k={t('Konkurrenten aktiv')}>{rivals}</Row>}</Sec>
      {slots.length === 0 ? <Empty icon="🏘">{t('Hier gibt es noch keine Objekte.')}</Empty> : <ul className="mt-2 space-y-1.5">{slots.map((sl) => <li key={sl.key}><button type="button" onClick={() => onPick(sl.key)} className={`subcard flex min-h-[40px] w-full items-center gap-2 p-2 text-left text-sm ${sl.kind === 'alarm' ? '!border-rose-600' : ''}`}><span className="min-w-0 flex-1 truncate">{sl.kind === 'offers' ? `✉ ${trN(sl.count ?? 0, 'Anfragen')}` : sl.kind === 'base' ? `🏠 ${t(sl.title)}` : sl.title}</span>{sl.alarm && <Badge tone="red">{t(sl.alarm === 'NOTDIENST' ? 'Notdienst' : 'Vertretung nötig')}</Badge>}</button></li>)}</ul>}
    </div>);
}

/* ─────────── Schublade (Bottom Sheet / Side Panel) ─────────── */
export function MapSheet() {
  const t = useT(); const s = useGameStore(); const u = useLeitUi(); const { day, minute, slots, tls } = useLeitData(); const setTab = useUiStore((x) => x.setTab); const sel = u.sel;
  const slotByKey = (k: string) => slots.find((x) => x.key === k); const pick = (k: string) => { const sl = slotByKey(k); if (sl) u.setSel(sl.kind === 'alarm' ? { t: 'dispatch', key: sl.key } : { t: 'slot', key: sl.key }); };
  if (!sel || typeof document === 'undefined') return null;
  let body: React.ReactNode = null; let title = '';
  if (sel.t === 'unit') { const tl = tls.find((x) => x.unit.id === sel.id); const st = tl ? unitStateAt(tl, minute) : null; const cid = st?.contractId ?? tl?.stops[0]?.contractId; title = tl?.unit.label ?? '';
    body = <div data-testid="unit-sheet"><UnitCard s={s} tl={tl} minute={minute} t={t} onClose={() => u.setSel(null)} />{cid && <Btn size="sm" className="mt-2" data-testid="unit-goto-obj" onClick={() => { const sl = slots.find((x) => x.contractId === cid); if (sl) pick(sl.key); }}>🏢 {t('Zum aktuellen Objekt')}</Btn>}</div>; }
  else if (sel.t === 'district') { title = distOf(s.setup, sel.id)?.name ?? ''; body = <DistrictSummary id={sel.id} slots={slots.filter((x) => x.districtId === sel.id)} s={s} t={t} onPick={pick} />; }
  else { const sl = slotByKey(sel.key); if (!sl) body = null; else { title = sl.title;
    if (sl.kind === 'base') body = <BaseCard sl={sl} s={s} t={t} />; else if (sl.kind === 'offers') body = <OffersCard sl={sl} s={s} t={t} />;
    else if (sl.contractId) body = <ObjektInspektor key={sl.contractId} contractId={sl.contractId} />;
    else if (sl.offerId) body = <DispatchPanel key={sl.key} sl={sl} s={s} day={day} minute={minute} t={t} onClose={() => u.setSel(null)} setTab={setTab} />; } }
  if (!body) return null;
  return createPortal(
    <aside data-testid="map-sheet" aria-label={t('Objekt-Details')} className="fixed inset-x-0 bottom-0 z-[65] flex h-[54dvh] flex-col rounded-t-2xl border border-slate-600 bg-slate-950/95 shadow-2xl backdrop-blur sm:inset-x-auto sm:right-0 sm:top-0 sm:h-[100dvh] sm:w-[380px] sm:rounded-none sm:rounded-l-2xl">
      <span className="mx-auto mt-1.5 h-1 w-10 shrink-0 rounded-full bg-slate-600 sm:hidden" aria-hidden />
      <div className="flex shrink-0 items-center gap-2 px-3 pt-1.5" data-testid="sheet-head"><div className="min-w-0 flex-1 truncate text-sm font-bold text-slate-100" data-testid="sheet-title">{t(title)}</div><button type="button" data-testid="sheet-close" aria-label={t('Schließen')} onClick={() => u.setSel(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-800 text-lg text-slate-200 ring-1 ring-slate-600">✕</button></div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6 pt-0" data-testid="map-sheet-body">{body}</div>
    </aside>, document.body);
}
export { Card };
