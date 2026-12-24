import { trN } from '../i18n';
import { tr } from '../i18n';
import { distOf } from '../engine/cityBind';
import { askConfirm, confirmThen } from './ConfirmModal';
import { concernRows } from '../engine/concern';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { MODE_INFO, LEVELS, OWN_START, bossLevel, evaluateMode, bossLimit, bossLeft, careerScore, careerGrade, type FinishChoice } from '../engine/hardcore';
import { useState } from 'react';
import { readHall, exportHallCode, importHallCode, filterHall, trimHall, hallKey, HALL_KINDS, HALL_KIND_LABEL, type HallEntry, type HallKind } from '../store/hall';
import { cachedFor, fetchOnline, readConfig, saveConfig } from '../store/hallOnline';
import type { GameData } from '../types/state';
import { Badge, Bar, Btn, Card, eur } from './ui';
import { StylePicker, RetroCard } from './Dynamics';
import type { StyleId } from '../engine/style';

/** Fortschritt zum Ziel des aktiven Szenarios (Dashboard). */
export function ModeCard() {
  const s = useGameStore() as unknown as GameData;
  const m = s.mode; if (!m || (m.status !== 'RUN' && m.status !== 'WON')) return null;
  const ev = evaluateMode(s); if (!ev) return null; const info = MODE_INFO[m.id];
  const total = ev.rows.length ? ev.rows.reduce((a, r) => a + r.ratio, 0) / ev.rows.length : 0;
  return (
    <Card title={<span data-testid="mode-card">{info.icon} Szenario: {info.label}</span>} tone={m.status === 'WON' ? 'green' : 'amber'} right={<Badge tone="slate">Tag {Math.max(0, s.day - m.startDay) + 1}</Badge>} subtitle={info.goal}>
      <Bar value={Math.round(total * 100)} label="Fortschritt zum Ziel" right={`${Math.round(total * 100)} %`} />
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {ev.rows.map((r) => (
          <li key={r.label} className="subcard p-2 text-xs">
            <div className="flex items-center justify-between gap-2"><span className="min-w-0 break-words">{r.done ? '✅' : '⬜'} {r.label}</span><span className="shrink-0 text-slate-400">{r.now} / {r.target}</span></div>
            <Bar value={Math.round(r.ratio * 100)} height="h-1" tone={r.done ? 'emerald' : 'sky'} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-rose-300">⚠ Niederlage: {info.lose}</p>
    </Card>
  );
}

/** Abschlussbildschirm bei Sieg/Niederlage eines Szenarios. */
export function ModeEndDialog() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>;
  const [style, setStyle] = useState<StyleId | null>(null);
  const m = s.mode; if (!m || (m.status !== 'WON' && m.status !== 'LOST') || m.acknowledged) return null;
  const info = MODE_INFO[m.id]; const won = m.status === 'WON'; const boss = s.boss;
  const needStyle = won && !!boss; const go = (c: FinishChoice) => { const r = s.finishMode(c, (c === 'PROMOTION' || c === 'OWN') ? style ?? undefined : undefined); useUiStore.getState().flash?.(r.message); };
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label={won ? 'Szenario gewonnen' : 'Szenario verloren'} data-testid="mode-end">
      <div className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 ${won ? 'border-emerald-600 bg-emerald-950' : 'border-rose-700 bg-rose-950'}`}>
        <div className="text-4xl" aria-hidden>{won ? '🏆' : '💥'}</div>
        <h2 className="mt-1 text-xl font-bold">{won ? 'Sieg' : 'Niederlage'} · {info.icon} {info.label}</h2>
        <p className="mt-2 text-sm">{won ? info.goal : m.reason}</p>
        <p className="mt-1 text-xs text-slate-300">Tag {m.endDay ?? s.day} · Ruf {Math.round(s.reputation)} % · Kasse {eur(s.cash)}{boss ? ` · Vertrauen ${Math.round(boss.trust)} % · Prämien ${eur(boss.bonus)}` : ''}</p>
        <div className="mt-4 flex flex-col gap-2">
          {won && boss && <CareerSummary s={s} />}
          {needStyle && <StylePicker value={style} onChange={setStyle} />}
          <RetroCard defaultOpen={!won} />
          {won && boss && bossLevel(s) < 5 && <Btn size="lg" disabled={!style} onClick={() => go('PROMOTION')} data-testid="promote">📈 Beförderung zum {LEVELS[(bossLevel(s) + 1) as 2 | 3 | 4 | 5].title} annehmen</Btn>}
          {won && boss && bossLevel(s) === 4 && <Btn size="lg" onClick={() => go('REGION')} data-testid="end-region">👑 Region dauerhaft leiten (Prämien laufen weiter)</Btn>}
          {won && boss && <Btn size="lg" tone="ghost" disabled={!style} onClick={() => go('OWN')} data-testid="end-own">🚀 Eigene Firma eröffnen ({eur(boss.bonus + OWN_START[bossLevel(s)])} Startkapital{OWN_START[bossLevel(s)] ? `, davon ${eur(OWN_START[bossLevel(s)])} Startpaket` : ''})</Btn>}
          {won && boss && bossLevel(s) === 4 && <Btn size="lg" tone="ghost" onClick={() => go('HALL')} data-testid="end-hall">🏛 Hall of Fame: Karriere abschließen (Prämien auszahlen)</Btn>}
          {won && boss && bossLevel(s) >= 5 && <>
            <Btn size="lg" onClick={() => go('BOARD')} data-testid="end-board">🏢 Vorstandssitz übernehmen (Wochenprämie 200 €, Prüfung läuft weiter)</Btn>
            <Btn size="lg" tone="ghost" onClick={() => go('BUYOUT')} data-testid="end-buyout">💼 Konzernanteil kaufen: eigene Firma mit {eur(boss.bonus + OWN_START[5] + Math.round((boss.board ?? 60) * 50))}</Btn>
            <Btn size="lg" tone="ghost" onClick={() => go('LEGEND')} data-testid="end-legend">🌟 Branchenlegende: Prämien auszahlen, frei weiterspielen</Btn>
          </>}
          <Btn size="lg" tone={won && boss ? 'ghost' : 'primary'} onClick={() => go('FREE')}>▶ In freier Spielweise weiterspielen</Btn>
          <Btn size="lg" tone="ghost" onClick={() => confirmThen({ title: 'Neu beginnen?', effects: ['Der aktuelle Stand geht verloren (vorher speichern)'], danger: true, okLabel: 'Neu beginnen' }, () => s.resetGame())}>↺ Neu beginnen</Btn>
        </div>
      </div>
    </div>
  );
}

/** v1.16: Karriere-Bilanz (Stufen, Zahlen, Note) – im Abschlussdialog und in der Firma-Seite. */
export function CareerSummary({ s }: { s: GameData }) {
  const b = s.boss; const entries = s.career?.entries ?? []; if (!b && !entries.length) return null;
  const lv = b ? bossLevel(s) : 1; const live = [...entries, ...(b && !entries.some((x) => x.level === lv && x.won) ? [{ level: lv, title: LEVELS[lv].title, day: s.day, trust: Math.round(b.trust), rep: Math.round(s.reputation), contracts: s.contracts.length, crew: s.employees.filter((e) => e.employmentType !== 'INHABER').length, bonus: Math.round(b.bonus), won: false }] : [])];
  const score = careerScore(entries, b?.bonus ?? 0, b?.trust ?? 0, s.reputation); const grade = careerGrade(score); const fin = s.career?.final;
  return (
    <div className="subcard p-3 text-xs" data-testid="career-summary">
      <div className="flex items-center justify-between gap-2"><b className="text-sm">🎓 Karriere-Bilanz</b><span className="rounded bg-slate-800 px-2 py-0.5 font-bold" data-testid="career-grade">Note {fin?.grade ?? grade} · {fin?.score ?? score} Pkt.</span></div>
      <ul className="mt-2 space-y-1">
        {live.map((e, i) => <li key={i} className="flex flex-wrap justify-between gap-x-2"><span>{e.won ? '✅' : '▶'} {LEVELS[e.level].icon} {e.title}</span><span className="text-slate-400">Tag {e.day + 1} · Vertrauen {e.trust} % · Ruf {e.rep} % · {trN(e.contracts, 'Objekte')} · Team {e.crew} · Prämien {eur(e.bonus)}</span></li>)}
      </ul>
      {fin && <p className="mt-2 text-emerald-300">Abschluss: {fin.choice === 'REGION' ? 'Region dauerhaft geleitet' : fin.choice === 'HALL' ? 'Hall of Fame' : fin.choice === 'BOARD' ? 'Vorstandssitz' : fin.choice === 'BUYOUT' ? 'Konzernanteil gekauft' : fin.choice === 'LEGEND' ? 'Branchenlegende' : 'Eigene Firma'} an Tag {fin.day + 1}.</p>}
    </div>
  );
}

/** v1.16/v1.21: Bestenliste (lokal, optional online) mit Kategorien, Cache-Fallback und Code-Austausch. */
export function HallOfFame() {
  const [tick, setTick] = useState(0); const [open, setOpen] = useState(false); const [code, setCode] = useState(''); const [msg, setMsg] = useState('');
  const [kind, setKind] = useState<HallKind | 'ALL'>('ALL'); const [cfgOpen, setCfgOpen] = useState(false); const [busy, setBusy] = useState(false);
  const [net, setNet] = useState<{ status: string; message: string } | null>(null);
  const cfg = readConfig(); const [endpoint, setEndpoint] = useState(cfg.endpoint); const [secret, setSecret] = useState(cfg.secret);
  void tick;
  const local = readHall(); const cached = cachedFor(kind);
  const list = filterHall(trimHall([...local, ...cached.filter((c) => !local.some((l) => hallKey(l) === hallKey(c)))]), kind);
  const origin = (h: HallEntry) => (local.some((l) => hallKey(l) === hallKey(h)) ? 'lokal' : 'online');
  const load = async () => {
    setBusy(true); const kinds: HallKind[] = kind === 'ALL' ? HALL_KINDS : [kind]; let last: { status: string; message: string } = { status: 'OFFLINE', message: '' };
    for (const k of kinds) { const r = await fetchOnline(k); last = r.status === 'ONLINE' || last.status !== 'ONLINE' ? { status: r.status, message: r.message } : last; }
    setNet(last); setBusy(false); setTick((x) => x + 1);
  };
  const statusBadge = net ? (net.status === 'ONLINE' ? '🟢 Online' : net.status === 'CACHE' ? '🟡 Cache' : net.status === 'ERROR' ? '🔴 Fehler' : '⚪ Offline') : cfg.endpoint ? '⚪ Anbieter eingestellt' : '⚪ Nur lokal';
  return (
    <div className="subcard p-3 text-xs text-slate-200" data-testid="hall-of-fame">
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">🏛 Hall of Fame</b>
        <span className="flex flex-wrap gap-1"><span className="rounded bg-slate-800 px-2 py-1 text-slate-300" data-testid="hall-status">{statusBadge}</span>
          <button type="button" className="rounded bg-slate-800 px-2 py-1 text-slate-100 ring-1 ring-slate-600 disabled:text-slate-400" data-testid="hall-online" disabled={busy} onClick={load}>{busy ? '…' : '🌐 Online laden'}</button>
          <button type="button" className="rounded bg-slate-800 px-2 py-1 text-slate-100 ring-1 ring-slate-600 disabled:text-slate-400" data-testid="hall-copy" disabled={!local.length} title={!local.length ? tr('Teilen nicht möglich: noch keine abgeschlossene Partie in der Hall of Fame (und kein Online-Anbieter nötig – der Code wird lokal erzeugt).') : undefined} onClick={() => { const c = exportHallCode(local); setCode(c); setOpen(true); navigator.clipboard?.writeText(c).then(() => setMsg('Code kopiert – zum Teilen einfügen.')).catch(() => setMsg('Code unten markieren und kopieren.')); }}>📋 Teilen</button>
          <button type="button" className="rounded bg-slate-800 px-2 py-1 text-slate-100 ring-1 ring-slate-600 disabled:text-slate-400" data-testid="hall-toggle" onClick={() => setOpen((o) => !o)}>📥 Importieren</button>
          <button type="button" className="rounded bg-slate-800 px-2 py-1 text-slate-100 ring-1 ring-slate-600 disabled:text-slate-400" data-testid="hall-cfg" aria-expanded={cfgOpen} onClick={() => setCfgOpen((o) => !o)}>⚙️ Anbieter</button></span></div>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Kategorie">{(['ALL', ...HALL_KINDS] as const).map((k) => <button key={k} type="button" data-testid={`hall-kind-${k}`} aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-[32px] rounded-full px-2.5 py-0.5 ring-1 ${kind === k ? 'btn-solid font-semibold ring-transparent' : 'ring-slate-700 text-slate-300'}`}>{k === 'ALL' ? 'Alle' : HALL_KIND_LABEL[k]}</button>)}</div>
      {list.length > 0 ? <ul className="mt-2 space-y-0.5" data-testid="hall-list">{list.slice(0, 8).map((h, i) => <li key={hallKey(h) + i} className="flex justify-between gap-2"><span className="min-w-0 break-words">{i + 1}. {h.company} · Note {h.grade} <span className="text-slate-400">({HALL_KIND_LABEL[h.kind]}{origin(h) === 'online' ? ' · online' : ''})</span></span><span className="shrink-0 text-slate-400">{h.score} Pkt. · Tag {h.day + 1}</span></li>)}</ul> : <p className="mt-2 text-slate-400">Noch keine Einträge{kind === 'ALL' ? '' : ` in „${HALL_KIND_LABEL[kind]}“`} – gewinne ein Szenario, schließe eine Karriere ab oder verkaufe die Firma.</p>}
      {!local.length && <p className="mt-1 text-slate-400" data-testid="hall-share-why">{tr('Teilen nicht möglich: noch keine abgeschlossene Partie in der Hall of Fame.')}</p>}
      {net && <p className={`mt-1 ${net.status === 'ONLINE' ? 'text-emerald-300' : 'text-amber-300'}`} role="status" data-testid="hall-net">{net.message}</p>}
      {cfgOpen && <div className="mt-2 space-y-1 rounded border border-slate-700 p-2" data-testid="hall-cfg-box">
        <p className="text-slate-400">Optionaler Online-Anbieter (HTTPS). Ohne Eintrag bleibt alles lokal – es gibt dann keinen Netzwerkzugriff. Antworten werden per Prüfsumme (HMAC) geprüft und bereinigt; Timeout 4 s, danach lokaler Cache.</p>
        <input className="field w-full" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://…/hall" aria-label="Endpunkt" data-testid="hall-endpoint" />
        <input className="field w-full" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Gemeinsamer Schlüssel (optional)" aria-label="Schlüssel" data-testid="hall-secret" />
        <button type="button" className="btn-solid rounded px-2 py-1 font-semibold" data-testid="hall-cfg-save" onClick={() => { const r = saveConfig({ endpoint, secret }); setMsg(r.message); setNet(null); setTick((x) => x + 1); }}>Speichern</button></div>}
      {open && <div className="mt-2 space-y-1"><input className="field w-full" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CMHOF1.…" aria-label="Hall-of-Fame-Code" data-testid="hall-code" /><button type="button" className="btn-solid rounded px-2 py-1 font-semibold" data-testid="hall-import" onClick={() => { const r = importHallCode(code); setMsg(r.message); if (r.ok) { setTick((x) => x + 1); setCode(''); } }}>Einfügen</button></div>}
      {msg && <p className="mt-1 text-emerald-300" role="status">{msg}</p>}
    </div>
  );
}

/** Objektleiter: Profil der Zentrale, Chef, KPI, Vertrauen, Budget und Prämien (Firma-Seite). */
export function BossPanel() {
  const s = useGameStore() as unknown as GameData;
  const b = s.boss; if (!b) return null;
  const limit = bossLimit(s); const left = bossLeft(s); const spent = s.areaSpent ?? 0; const m = s.mode;
  const cond = m ? evaluateMode(s) : null;
  const canOwn = !!cond?.won;
  const tone = b.trust >= 65 ? 'emerald' : b.trust >= 35 ? 'amber' : 'rose';
  return (
    <div className="space-y-4" data-testid="boss-panel">
      <Card title={`${LEVELS[bossLevel(s)].icon} ${LEVELS[bossLevel(s)].title} · ${b.company}`} subtitle={`Dein Chef: ${b.bossName} · Stufe ${bossLevel(s)}/5 ${LEVELS[bossLevel(s)].title}`} tone="sky">
        <Bar value={Math.round(b.trust)} tone={tone} label="Vertrauen des Chefs" right={`${Math.round(b.trust)} %`} />
        <p className="mt-2 text-sm text-slate-300">{b.note}</p>
        {b.kpi.length > 0 && <ul className="mt-2 space-y-0.5 text-xs" aria-label="KPI der letzten Wochenprüfung">{b.kpi.map((k) => <li key={k.label} className={k.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{k.delta >= 0 ? '▲' : '▼'} {k.label} ({k.delta >= 0 ? '+' : ''}{k.delta})</li>)}</ul>}
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="subcard p-2"><div className="text-xs text-slate-400">Bereichsbudget (Chemie/Reparatur/Geräte)</div><b>{eur(spent)}</b> von {eur(limit)}<Bar value={Math.min(100, Math.round((spent / Math.max(1, limit)) * 100))} tone={left <= 0 ? 'rose' : 'emerald'} height="h-1.5" /></div>
          <div className="subcard p-2"><div className="text-xs text-slate-400">Vorgemerkte Prämien</div><b>{eur(b.bonus)}</b><div className="text-xs text-slate-500">{b.reviews} Wochenprüfungen</div></div>
        </div>
        <p className="mt-2 text-xs text-slate-400">Keine Firmenkasse, kein Verkauf, keine Kredite, keine Steuerwahl – Fixkosten, Miete und Gehalt trägt die Zentrale. Überschreitest du das Budget oder reißt du Normen, sinkt das Vertrauen.</p>
        {bossLevel(s) >= 4 && b.focus && <div className="subcard mt-3 p-2 text-xs" data-testid="focus-districts"><b>🗺 Fokus-Stadtteile (Endspiel)</b><ul className="mt-1 flex flex-wrap gap-1.5">{b.focus.map((d) => { const has = s.contracts.some((c) => c.offer.districtId === d); return <li key={d} className={`rounded px-2 py-0.5 ${has ? 'bg-emerald-900 text-emerald-200' : 'bg-rose-950 text-rose-200'}`}>{has ? '✅' : '⬜'} {distOf(s.setup, d)?.name ?? d}</li>; })}</ul><p className="mt-1 text-slate-400">Aufträge von oben kommen bevorzugt in noch nicht abgedeckten Fokus-Stadtteilen.</p></div>}
        {bossLevel(s) >= 5 && <div className="subcard mt-3 p-2 text-xs" data-testid="concern-panel"><b>🏢 Konzern-Kennzahlen (Vorstand)</b><ul className="mt-1 space-y-0.5">{concernRows(s).map((x) => <li key={x.label} className={`flex justify-between gap-2 ${x.done ? 'text-emerald-300' : 'text-slate-300'}`}><span>{x.done ? '✔' : '○'} {x.label}</span><span>{x.have} / {x.need}</span></li>)}</ul><p className="mt-1 text-slate-500">Vorstand und Betriebsrat ziehen in verschiedene Richtungen: Ergebnis und Betriebsfrieden müssen beide stimmen. Niederlassungen integrierst du über Konzern-Entscheidungen im Ereignisse-Tab.</p></div>}
        {b.seat && <p className="mt-2 text-xs text-emerald-300">🏢 Du sitzt im Vorstand – Wochenprämie 200 €.</p>}
        {b.region && <p className="mt-2 text-xs text-emerald-300">👑 Du leitest die Region dauerhaft – Wochenprüfung und Prämien laufen weiter.</p>}
        {(s.career?.entries.length ?? 0) > 0 && <div className="mt-3"><CareerSummary s={s} /></div>}
        {canOwn && <div className="mt-3"><Btn onClick={() => { const r = (useGameStore.getState() as unknown as { finishMode: (c: 'OWN') => { message: string } }).finishMode('OWN'); useUiStore.getState().flash?.(r.message); }}>🚀 Eigenes Geschäft eröffnen</Btn></div>}
        {!canOwn && <p className="mt-2 text-xs text-slate-500">Eigenes Geschäft öffnet sich, sobald die Siegbedingung erfüllt ist (60 Tage, Vertrauen ≥ 65 %, Ruf ≥ 60).</p>}
      </Card>
    </div>
  );
}

/** Objektleiter: statt voller Firmenbuchhaltung – Bereichsbudget, Arbeitsstunden, Prämien und KPI. */
export function BossBudget() {
  const s = useGameStore() as unknown as GameData;
  const b = s.boss; if (!b) return null;
  const limit = bossLimit(s); const spent = s.areaSpent ?? 0;
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const recent = s.ledger.filter((e) => (e.cat === 'CHEMICALS' || e.cat === 'MACHINES') && e.amount < 0).slice(-8).reverse();
  return (
    <div className="space-y-4" data-testid="boss-budget">
      <Card title="🧾 Bereichsbudget" subtitle={`${b.company} · Monat läuft bis zum Monatsabschluss`} tone="sky">
        <Bar value={Math.min(100, Math.round((spent / Math.max(1, limit)) * 100))} tone={spent > limit * 0.9 ? 'rose' : 'emerald'} label="Chemie, Reparaturen, Geräte" right={`${eur(spent)} / ${eur(limit)}`} />
        <p className="mt-2 text-xs text-slate-400">Bereichskasse (Einnahmen aus deinen Objekten abzüglich Lohn, Fahrt, Kraftstoff): <b>{eur(s.cash)}</b>. Fixkosten, Miete, Steuern und dein Gehalt trägt die Zentrale.</p>
      </Card>
      <Card title="⏱ Arbeitsstunden & Normen">
        <ul className="space-y-1 text-sm">
          {crew.map((e) => <li key={e.id} className="flex justify-between gap-2"><span>{e.name} <span className="text-xs text-slate-500">({e.employmentType})</span></span><span className="text-slate-300">{Math.round(e.monthlyHoursWorked)} h · {eur(e.monthlyEarningsGross)}{e.employmentType === 'MINIJOB' && e.monthlyEarningsGross > 540 ? ' ⚠ nahe Minijob-Grenze' : ''}</span></li>)}
          {!crew.length && <li className="text-slate-500">Noch kein Team.</li>}
        </ul>
      </Card>
      <Card title="⭐ KPI & Prämien">
        <div className="text-sm">Vertrauen <b>{Math.round(b.trust)} %</b> · Prämien vorgemerkt <b>{eur(b.bonus)}</b> · Ruf <b>{Math.round(s.reputation)} %</b></div>
        <ul className="mt-2 space-y-0.5 text-xs">{b.kpi.map((k) => <li key={k.label} className={k.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{k.delta >= 0 ? '▲' : '▼'} {k.label} ({k.delta >= 0 ? '+' : ''}{k.delta})</li>)}{!b.kpi.length && <li className="text-slate-500">Die erste Wochenprüfung steht noch aus.</li>}</ul>
      </Card>
      {recent.length > 0 && <Card title="📦 Letzte Bestellungen"><ul className="space-y-0.5 text-xs text-slate-300">{recent.map((e, i) => <li key={i} className="flex justify-between gap-2"><span className="min-w-0 break-words">Tag {e.day + 1}: {e.label ?? e.cat}</span><span>{eur(-e.amount)}</span></li>)}</ul></Card>}
    </div>
  );
}
