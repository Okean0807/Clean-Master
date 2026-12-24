import { trN } from '../i18n';
import { useMemo, useState, type ReactNode } from 'react';
import { HallOfFame } from './ModeCard';
import { tr } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import type { GameData } from '../types/state';
import { QUESTS, QUEST_ORDER, type QuestId } from '../data/scenarios';
import { questView } from '../engine/questEngine';
import { ANNUAL_KEEP, COST_KEYS, COST_LABEL, annualOf, type AnnualReport, type Rating } from '../engine/annualReport';
import { exitOffers, exitReady, exitValuation } from '../engine/companyExit';
import { BONUS, BONUS_IDS, legacySlots, prestigeReady, readLegacy, resetLegacy, setLegacyEnabled, setLegacyPrefer, type BonusId, type Legacy } from '../engine/prestige';
import { SPECS } from '../data/specializations';
import { askConfirm } from './ConfirmModal';
import { SONDER_STEPS, sondertilgungMax } from '../engine/debt';
import { CAPITAL_TIERS } from '../data/catalog';
import { notify } from '../store/notify';
import { Bar, Badge, Btn, Card, Empty, eur } from './ui';

const RATING_TONE: Record<Rating, string> = { S: 'text-amber-300', A: 'text-emerald-300', B: 'text-sky-300', C: 'text-amber-400', D: 'text-rose-300' };
const fmtV = (unit: string, v: number): string => (unit === 'eur' ? eur(v) : unit === 'stars' ? `${String(v).replace('.', ',')} ★` : unit === 'pct' ? `${Math.round(v)} %` : String(v));
const tip = (k: { key: string; v?: string }) => tr(k.key).replace('{v}', k.v ?? '');

/** Heute: Ziel-Fortschritt des laufenden Szenarios. */
export function QuestCard() {
  const s = useGameStore() as unknown as GameData; const v = questView(s); if (!v || v.q.acknowledged) return null; const d = QUESTS[v.q.id];
  const done = v.goals.filter((g) => g.done).length;
  return (
    <Card title={`${d.icon} ${tr(d.title)}`} subtitle={`${tr('Szenario')} · ${v.status === 'RUNNING' ? tr('noch {n} Tage').replace('{n}', String(v.daysLeft)) : v.status === 'WON' ? tr('geschafft') : tr('verfehlt')}`} right={<Badge tone={v.status === 'WON' ? 'green' : v.status === 'LOST' ? 'red' : v.daysLeft < 30 ? 'amber' : 'sky'}>{done}/{v.goals.length}</Badge>} className="text-sm" >
      <div data-testid="quest-card" className="space-y-1.5">
        <Bar value={Math.round(((v.q.deadline - s.day) < 0 ? 1 : (s.day - v.q.startDay) / (v.q.deadline - v.q.startDay)) * 100)} tone={v.daysLeft < 30 ? 'amber' : 'sky'} label={tr('Zeit')} right={`${tr('Tag')} ${s.day - v.q.startDay}/${d.days}`} />
        {v.goals.map((g) => (
          <div key={g.def.id} className="min-w-0">
            <div className="flex items-start justify-between gap-2 text-xs"><span className={g.done ? 'text-emerald-300' : 'text-slate-300'}>{g.done ? '✓' : '○'} {tr(g.def.label)}</span><span className="shrink-0 tabular-nums text-slate-400">{g.def.id === 'debt' ? eur(g.value) : fmtV(g.def.unit, g.value)} / {g.def.id === 'debt' ? '0 €' : fmtV(g.def.unit, g.def.target)}</span></div>
            <Bar value={g.pct} tone={g.done ? 'emerald' : 'sky'} />
          </div>
        ))}
        {d.hints && v.status === 'RUNNING' && <div className="rounded-lg border border-sky-800/60 bg-sky-950/30 p-2 text-[0.6875rem] text-sky-200" data-testid="quest-hints"><b>💡 {tr('So kommst du ans Ziel')}</b><ul className="mt-0.5 list-disc space-y-0.5 pl-4">{d.hints.map((h) => <li key={h}>{tr(h)}</li>)}</ul></div>}
      </div>
    </Card>
  );
}

/** Abschluss-Dialog Szenario (Sieg: Glückwunsch + Ruhmeshalle; Niederlage: ehrlich). */
export function QuestEndDialog() {
  const s = useGameStore() as unknown as GameData; const ack = useGameStore((x) => x.ackQuest); const setScreen = useUiStore((u) => u.setScreen);
  const v = questView(s); if (!v || v.q.acknowledged || v.status === 'RUNNING') return null; if (s.exit && !s.exit.acknowledged) return null; const d = QUESTS[v.q.id]; const won = v.status === 'WON';
  return (
    <div className="fixed inset-0 z-[86] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Szenario beendet')} data-testid="quest-end">
      <div className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border p-5 ${won ? 'border-emerald-600 bg-emerald-950' : 'border-rose-700 bg-rose-950'}`}>
        <div className="text-4xl" aria-hidden>{won ? '🏆' : '💔'}</div>
        <h2 className="mt-1 text-xl font-bold">{won ? tr('Szenario geschafft!') : tr('Szenario verfehlt')}</h2>
        <p className="mt-1 text-sm font-medium">{d.icon} {tr(d.title)}</p>
        <p className="mt-1 text-xs text-slate-300">{won ? tr('Alle Ziele erreicht. Dein Lauf kommt in die Ruhmeshalle.') : s.gameOver ? tr('Die Firma ist insolvent – die Ziele wurden nicht erreicht.') : tr('Die Frist ist abgelaufen, bevor alle Ziele erreicht waren.')}</p>
        <ul className="mt-3 space-y-1 text-xs">{v.goals.map((g) => <li key={g.def.id} className={g.done ? 'text-emerald-300' : 'text-rose-300'}>{g.done ? '✓' : '✗'} {tr(g.def.label)}: {g.def.id === 'debt' ? eur(g.value) : fmtV(g.def.unit, g.value)}</li>)}</ul>
        {won && <p className="mt-2 text-xs text-amber-300">+{d.points} {tr('Prestige-Punkte')}</p>}
        <div className="mt-4 flex flex-col gap-2">
          <Btn size="lg" onClick={() => ack()} data-testid="quest-end-ok">{won ? tr('Weiter im Endlosmodus') : tr('Weiterspielen')}</Btn>
          <Btn size="lg" tone="ghost" onClick={() => { ack(); setScreen('title'); }} data-testid="quest-end-title">{tr('Zum Hauptmenü')}</Btn>
        </div>
      </div>
    </div>
  );
}

function Money({ label, v, neg }: { label: string; v: number; neg?: boolean }) { return <div className="flex justify-between gap-2 text-xs"><span className="text-slate-300">{label}</span><span className={`tabular-nums ${neg ? 'text-rose-300' : ''}`}>{eur(v)}</span></div>; }
export function AnnualBody({ r }: { r: AnnualReport }) {
  const maxC = Math.max(1, ...COST_KEYS.map((k) => r.costs[k]));
  return (
    <div className="space-y-3" data-testid="annual-body">
      <div className="flex items-center gap-3"><div className={`text-5xl font-black ${RATING_TONE[r.rating]}`} aria-label={`${tr('Jahresnote')} ${r.rating}`}>{r.rating}</div><div className="min-w-0 text-xs text-slate-300">{tr('Jahr')} {r.year} · {tr('Tag')} {r.day}<br />{tr('Punkte')}: {String(r.score).replace('.', ',')}/10</div></div>
      <div className="subcard space-y-1 p-2.5"><div className="text-xs font-semibold">💶 {tr('Finanzen')}</div>
        <Money label={tr('Jahresumsatz')} v={r.revenue} /><Money label={tr('Jahresüberschuss')} v={r.profit} neg={r.profit < 0} />
        <div className="flex justify-between gap-2 text-xs"><span className="text-slate-300">{tr('Ø Marge')}</span><span>{String(r.marginPct).replace('.', ',')} %</span></div>
        <Money label={tr('Kasse Jahresanfang → Ende')} v={r.cashEnd} /><div className="text-[0.6875rem] text-slate-400">{eur(r.cashStart)} → {eur(r.cashEnd)} · {tr('Tief')} {eur(r.cashLow)} · {tr('Hoch')} {eur(r.cashHigh)}</div>
      </div>
      <div className="subcard space-y-1.5 p-2.5"><div className="text-xs font-semibold">📉 {tr('Kosten nach Bereichen')}</div>
        {COST_KEYS.map((k) => <div key={k}><div className="flex justify-between gap-2 text-xs"><span className="text-slate-300">{tr(COST_LABEL[k])}</span><span className="tabular-nums">{eur(r.costs[k])}</span></div><Bar value={Math.round((r.costs[k] / maxC) * 100)} tone="amber" /></div>)}
      </div>
      <div className="subcard grid grid-cols-2 gap-x-3 gap-y-1 p-2.5 text-xs"><div className="col-span-2 font-semibold">🛠 {tr('Betrieb')}</div>
        <span>{tr('Einsätze')}: <b>{r.visits}</b></span><span>{tr('Ø Qualität')}: <b>{r.avgQuality} %</b></span><span>{tr('Verträge')}: <b>{r.contracts}</b></span><span>{tr('Zufriedenheit')}: <b>{r.satisfaction} %</b></span>
        <span>{tr('Ruf')}: <b>{String(r.stars).replace('.', ',')} ★</b></span><span>{tr('Team')}: <b>{r.staff}</b></span><span>{tr('Azubis/Ausgelernte')}: <b>{r.trainees}/{r.graduates}</b></span><span>{tr('Stützpunkte')}: <b>{r.outposts}</b></span>
        <span>{tr('Markenbekanntheit')}: <b>{r.brand} %</b></span><span>{tr('Spezialisierungen')}: <b>{r.specs.length ? r.specs.map((x) => `${SPECS[x.id].icon}${x.level}`).join(' ') : '–'}</b></span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="subcard p-2.5"><div className="text-xs font-semibold text-emerald-300">💪 {tr('Was lief stark')}</div><ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-200">{r.strong.length ? r.strong.map((k, i) => <li key={i}>{tip(k)}</li>) : <li className="list-none text-slate-400">–</li>}</ul></div>
        <div className="subcard p-2.5"><div className="text-xs font-semibold text-amber-300">🎯 {tr('Wo liegt Potenzial')}</div><ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-200">{r.potential.length ? r.potential.map((k, i) => <li key={i}>{tip(k)}</li>) : <li className="list-none text-slate-400">–</li>}</ul></div>
      </div>
    </div>
  );
}
/** Dialog nach dem Jahreswechsel (einmal je Jahr). */
export function AnnualDialog() {
  const s = useGameStore() as unknown as GameData; const seen = useGameStore((x) => x.seenAnnual); const a = s.annual; const last = a?.reports[a.reports.length - 1];
  if (!a || !last || (a.seen ?? 0) >= last.year || s.gameOver) return null;
  return (
    <div className="fixed inset-0 z-[84] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Jahresabschluss')} data-testid="annual-dialog">
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-sky-700 bg-slate-900 p-4">
        <h2 className="text-lg font-bold">📊 {tr('Jahresabschluss')} {last.year}</h2>
        <AnnualBody r={last} />
        <div className="mt-3"><Btn size="lg" className="w-full" onClick={() => seen()} data-testid="annual-ok">{tr('Verstanden')}</Btn></div>
      </div>
    </div>
  );
}
/** Büro → Finanzen: Archiv der Jahresabschlüsse. */
export function AnnualArchiveCard() {
  const s = useGameStore() as unknown as GameData; const a = annualOf(s); const [open, setOpen] = useState<number | null>(null); const list = [...a.reports].reverse();
  return (
    <Card title={`📊 ${tr('Jahresabschlüsse')}`} subtitle={tr('Alle 12 Monatsabschlüsse (360 Tage) entsteht ein Jahresbericht – rein zur Auswertung, ohne Wirkung auf das Spiel.')}>
      <div data-testid="annual-archive" className="space-y-2">
        {!list.length && <Empty icon="📅">{tr('Der erste Jahresabschluss erscheint nach 12 Monatsabschlüssen.')} ({a.acc.months}/12)</Empty>}
        {list.map((r) => (
          <div key={r.year} className="subcard p-2.5">
            <button type="button" className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-sm" onClick={() => setOpen(open === r.year ? null : r.year)} aria-expanded={open === r.year}>
              <span className="min-w-0 truncate">{tr('Jahr')} {r.year} · {eur(r.revenue)} → <b className={r.profit < 0 ? 'text-rose-300' : 'text-emerald-300'}>{eur(r.profit)}</b></span><b className={`shrink-0 text-xl ${RATING_TONE[r.rating]}`}>{r.rating}</b>
            </button>
            {open === r.year && <div className="mt-2"><AnnualBody r={r} /></div>}
          </div>
        ))}
        {list.length > 0 && <div className="text-[0.6875rem] text-slate-500">{tr('Archiv: die letzten')} {ANNUAL_KEEP}</div>}
      </div>
    </Card>
  );
}

/** Büro → Finanzen: Unternehmenswert & Verkauf (transparente Formel + Käuferangebote). */
export function ExitCard() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const v = exitValuation(s); const rd = exitReady(s, v); const offers = exitOffers(s);
  const sell = async (id: string, name: string, price: number, net: number) => {
    const ok = await askConfirm({ title: `${tr('Firma verkaufen?')}`, lines: [`${name}: ${eur(price)}`, `${tr('Nach Darlehen und Steuer bleiben')} ${eur(net)}`], effects: [tr('Das Unternehmen geht an den Käufer – danach „Erfolgreicher Exit“'), tr('Nicht rückgängig zu machen')], danger: true, okLabel: tr('Endgültig verkaufen') });
    if (!ok) return; const r = s.sellFirm(id); if (!r.ok) notify(r.message, r.ok);
  };
  return (
    <Card title={`🏢 ${tr('Unternehmenswert & Verkauf')}`} subtitle={tr('Jahresgewinn × Multiplikator + Anlagenwert + Prämien. Käufer zahlen den Betriebswert; Darlehen und Steuer werden vom Erlös getilgt.')}>
      <div data-testid="exit-card" className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <div className={`text-2xl font-semibold ${v.equity < 0 ? "text-rose-400" : "text-emerald-300"}`} data-testid="exit-equity">{eur(v.equity)}</div>
          <div className="text-xs text-slate-400">{tr('Eigenkapitalwert')} = {tr('Betriebswert')} {eur(v.operating)} + {tr('Kasse')} {eur(v.cash)} − {tr('Darlehen')} {eur(v.debt)}</div>
          <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs"><b>{tr('Multiplikator')} ×{String(v.multiple).replace('.', ',')}</b> <span className="text-slate-400">(2,5 – 4,5)</span>
            <div className="mt-0.5 flex flex-wrap gap-x-3 text-slate-300">{v.drivers.map((d) => <span key={d.label}>{tr(d.label)} +{String(d.delta).replace('.', ',')}</span>)}</div></div>
          <ul className="mt-2 space-y-1 text-sm">{v.parts.filter((p) => p.value > 0 || p.label === 'Ertragswert').map((p) => <li key={p.label} className="flex justify-between gap-2" title={tr(p.hint ?? "")}><span className="min-w-0 text-slate-300">{tr(p.label)}</span><span className="shrink-0 tabular-nums">{eur(p.value)}</span></li>)}</ul>
          <div className="mt-1 text-[0.6875rem] text-slate-500">{tr(v.parts[0].hint ?? '')}</div>
          {v.months && v.months.length > 0 && <details className="mt-1 text-[0.6875rem] text-slate-400" data-testid="exit-year-detail"><summary className="cursor-pointer">{tr('Wie entsteht der Jahresgewinn?')}</summary><div className="mt-1">{tr('Summe der Monatsergebnisse')}: {v.months.map((m) => eur(m)).join(' + ')}{v.basis === 'HOCHRECHNUNG' ? ` → ${tr('Durchschnitt')} × 12` : ''} = {eur(v.yearProfit)}</div></details>}
        </div>
        <div className="space-y-2 min-w-0">
          {!rd.ok && <Bar value={rd.pct} label={tr('Verkaufsreife')} right={`${rd.pct} %`} tone="amber" />}
          {!rd.ok && <p className="text-xs text-amber-300" data-testid="exit-lock">{rd.why}</p>}
          {offers.map((o) => (
            <div key={o.id} className="subcard p-2.5 text-sm" data-testid={`exit-offer-${o.id}`}>
              <div className="flex justify-between gap-2"><b className="min-w-0">{o.icon} {o.name}</b><span className="shrink-0">{eur(o.price)}</span></div>
              {o.incoming && <Badge tone="violet">📨 {tr('Übernahmeangebot')}</Badge>}
              <div className="text-xs text-slate-400">{tr(o.pitch)}</div>
              <div className="text-xs text-slate-400">{tr('Nach Darlehen')} ({eur(o.debt)}) {tr('und Steuer')} ({eur(o.tax)}): <b className="text-slate-200">{eur(o.net)}</b></div>
              {o.ok ? <div className="mt-1.5"><Btn size="sm" tone="danger" onClick={() => void sell(o.id, o.name, o.price, o.net)} data-testid={`exit-sell-${o.id}`}>{tr('Verkaufsprozess starten')}</Btn></div> : <div className="mt-1 text-xs text-amber-300">🔒 {tr(o.reason)}</div>}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

/** „Erfolgreicher Exit“ – Abschlussbild nach dem Verkauf. */
export function ExitDialog() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const setScreen = useUiStore((u) => u.setScreen); const [hall, setHall] = useState(false);
  const e = s.exit; if (!e || e.acknowledged) return null;
  const toNew = () => { setLegacyPrefer(true); s.resetGame(); };
  return (
    <div className="fixed inset-0 z-[87] flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Erfolgreicher Exit')} data-testid="exit-dialog">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-emerald-600 bg-emerald-950 p-5">
        <div className="text-4xl" aria-hidden>🏁</div><h2 className="mt-1 text-xl font-bold">{tr('Erfolgreicher Exit')}</h2>
        <p className="mt-1 text-sm">{s.setup?.companyName} → <b>{e.buyer}</b></p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs"><div className="subcard p-2"><div className="text-slate-400">{tr('Kaufpreis')}</div><div className="text-lg font-semibold text-emerald-300">{eur(e.price)}</div></div><div className="subcard p-2"><div className="text-slate-400">{tr('Netto nach Darlehen & Steuer')}</div><div className="text-lg font-semibold">{eur(e.net)}</div></div></div>
        <ul className="mt-3 space-y-0.5 text-xs text-slate-200"><li>{tr('Laufzeit')}: {trN(e.stats.days, 'Tage')}</li><li>{tr('Team')}: {e.stats.staff} · {tr('Verträge')}: {e.stats.contracts} · {tr('Jahresumsatz')}: {eur(e.stats.revenue)}</li><li>{tr('Letzte Jahresnote')}: {e.stats.rating}</li>{e.stats.specs.length > 0 && <li>{tr('Spezialisierungen')}: {e.stats.specs.map((x) => tr(x)).join(', ')}</li>}</ul>
        <p className="mt-2 text-xs text-amber-300">🏛 {tr('Eintrag in der Ruhmeshalle gespeichert')}</p>
        <div className="mt-4 flex flex-col gap-2">
          <Btn size="lg" onClick={() => s.continueExit()} data-testid="exit-continue">{tr('Weiter im Endlosmodus')}</Btn>
          <Btn size="lg" tone="ghost" onClick={toNew} data-testid="exit-prestige">{tr('Neues Unternehmen mit Erfahrung (Prestige)')}</Btn>
          <Btn size="lg" tone="ghost" onClick={() => setHall(true)} data-testid="exit-hall">🏛 {tr('Ruhmeshalle')}</Btn>
          <Btn size="lg" tone="ghost" onClick={() => { s.ackExit(); setScreen('title'); }}>{tr('Zum Hauptmenü')}</Btn>
        </div>
      </div>
      {hall && <LegacyHallModal onClose={() => setHall(false)} />}
    </div>
  );
}

export function LegacyHallBody({ l, onChange }: { l: Legacy; onChange: () => void }) {
  const runs = [...l.runs].reverse();
  return (
    <div className="space-y-3" data-testid="legacy-body">
      <div className="flex flex-wrap items-center gap-2 text-xs"><Badge tone="amber">⭐ {l.points} {tr('Prestige-Punkte')}</Badge><Badge tone={l.enabled ? 'green' : 'slate'}>{l.enabled ? tr('Gründer-Erfahrung aktiv') : tr('Gründer-Erfahrung aus')}</Badge></div>
      {!runs.length && <Empty icon="🏛">{tr('Noch keine Einträge. Ein Exit oder ein gewonnenes Szenario schaltet die Ruhmeshalle frei.')}</Empty>}
      {runs.map((r, i) => (
        <div key={`${r.at}-${i}`} className="subcard p-2.5 text-xs" data-testid="legacy-run">
          <div className="flex items-start justify-between gap-2"><b className="min-w-0 break-words text-sm">{r.won ? '🏆' : '💔'} {r.company}</b><b className={`text-lg ${RATING_TONE[(r.grade as Rating) ?? 'C'] ?? ''}`}>{r.grade}</b></div>
          <div className="text-slate-400">{r.city || '–'} · {trN(r.days, 'Tage')} · {r.kind === 'EXIT' ? tr('Exit') : r.kind === 'SZENARIO' ? tr('Szenario') : tr('Ende')}</div>
          <div className="text-slate-300">{r.kind === 'EXIT' ? `${tr('Verkaufspreis')}: ${eur(r.value)} · ${tr(r.label)}` : `${tr(r.label)} · ${tr('Wert')}: ${eur(r.value)}`}{r.points > 0 && <span className="whitespace-nowrap"> · +{r.points} ⭐</span>}</div>
          {r.specs.length > 0 && <div className="text-slate-400">{r.specs.map((x) => tr(x)).join(' · ')}</div>}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Btn size="sm" tone="ghost" onClick={() => { setLegacyEnabled(!l.enabled); onChange(); }} data-testid="legacy-toggle">{l.enabled ? tr('Gründer-Erfahrung deaktivieren') : tr('Gründer-Erfahrung aktivieren')}</Btn>
        <Btn size="sm" tone="danger" onClick={async () => { if (await askConfirm({ title: tr('Ruhmeshalle zurücksetzen?'), effects: [tr('Alle Einträge und Prestige-Punkte werden gelöscht')], danger: true, okLabel: tr('Zurücksetzen') })) { resetLegacy(); onChange(); } }} data-testid="legacy-reset">{tr('Zurücksetzen')}</Btn>
      </div>
    </div>
  );
}
export function LegacyHallModal({ onClose }: { onClose: () => void }) {
  const [l, setL] = useState<Legacy>(() => readLegacy());
  return (
    <div className="fixed inset-0 z-[92] flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Ruhmeshalle')} data-testid="legacy-hall">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-700 bg-slate-900 p-4 text-left text-slate-100" /* v1.73.3: eigene Textfarbe – sonst erbt das Fenster das feste Hell des Titelbildschirms (weiß auf weiß in soft3d) */>
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-lg font-bold">🏛 {tr('Ruhmeshalle')}</h2><Btn size="sm" tone="ghost" onClick={onClose} data-testid="legacy-close">{tr('Schließen')}</Btn></div>
        <LegacyHallBody l={l} onChange={() => setL(readLegacy())} />
        <div className="mt-3"><HallOfFame /></div>
      </div>
    </div>
  );
}
/** Schaltfläche + Modal (Menü, Titelbildschirm). */
export function LegacyHallButton({ className = '', custom }: { className?: string; custom?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <>{custom ? <button type="button" className={className} onClick={() => setOpen(true)} data-testid="legacy-open">{custom}</button> : <Btn tone="ghost" className={className} onClick={() => setOpen(true)} data-testid="legacy-open">🏛 {tr('Ruhmeshalle')}</Btn>}{open && <LegacyHallModal onClose={() => setOpen(false)} />}</>;
}

/** Gründungsassistent: Spielform (Klassik/4 Szenarien) und optionale Gründer-Erfahrung. */
export function WizardQuest({ quest, onQuest }: { quest: QuestId | null; onQuest: (q: QuestId | null) => void }) {
  const d = quest ? QUESTS[quest] : null;
  return (
    <Card title={`🎯 ${tr('Spielform')}`} subtitle={tr('Klassik ist endlos. Szenarien haben Startlage, Ziele und Frist.')}>
      <div data-testid="wiz-quest" className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" aria-pressed={!quest} data-testid="quest-classic" onClick={() => onQuest(null)} className={`relative min-h-[48px] rounded-lg border p-2.5 text-left text-sm ${!quest ? 'border-emerald-500 bg-emerald-950/50' : 'border-slate-700'}`}>{!quest && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}<div className="pr-5 font-medium">♾ {tr('Klassik (Endlos)')}</div><div className="mt-0.5 text-xs text-slate-400">{tr('Freies Spiel ohne Frist')}</div></button>
          {QUEST_ORDER.map((id) => <button key={id} type="button" aria-pressed={quest === id} data-testid={`quest-${id}`} onClick={() => onQuest(id)} className={`relative min-h-[48px] rounded-lg border p-2.5 text-left text-sm ${quest === id ? 'border-emerald-500 bg-emerald-950/50' : 'border-slate-700'}`}>{quest === id && <span className="absolute right-2 top-2 text-emerald-400" aria-hidden>✓</span>}<div className="pr-5 font-medium">{QUESTS[id].icon} {tr(QUESTS[id].title)}</div><div className="mt-0.5 text-xs text-slate-400">{trN(QUESTS[id].days, 'Tage')}</div></button>)}
        </div>
        {d && <div className="subcard space-y-1.5 p-2.5 text-xs" data-testid="quest-detail">
          <p className="text-slate-300">{tr(d.story)}</p>
          <div className="font-semibold text-sky-300">{tr('Startlage')}</div><ul className="list-disc pl-4 text-slate-300">{d.start.text.map((x) => <li key={x}>{tr(x)}</li>)}</ul>
          <div className="font-semibold text-emerald-300">{tr('Ziele')} ({trN(d.days, 'Tage')})</div><ul className="list-disc pl-4 text-slate-200">{d.goals.map((g) => <li key={g.id}>{tr(g.label)}: <b>{g.id === 'debt' ? '0 €' : fmtV(g.unit, g.target)}</b></li>)}</ul>
          {d.hints && <><div className="font-semibold text-amber-300">💡 {tr('Tipps')}</div><ul className="list-disc pl-4 text-slate-300">{d.hints.map((h) => <li key={h}>{tr(h)}</li>)}</ul></>}
        </div>}
      </div>
    </Card>
  );
}
export function WizardLegacy({ picked, onPick, on, onOn }: { picked: BonusId[]; onPick: (b: BonusId[]) => void; on: boolean; onOn: (v: boolean) => void }) {
  const [l, setL] = useState<Legacy>(() => readLegacy()); const slots = legacySlots(l.points); const ready = prestigeReady(l);
  const toggle = (b: BonusId) => onPick(picked.includes(b) ? picked.filter((x) => x !== b) : picked.length >= slots ? [...picked.slice(1), b] : [...picked, b]);
  const refresh = () => { const n = readLegacy(); setL(n); if (!prestigeReady(n)) { onOn(false); onPick([]); } };
  const body = useMemo(() => BONUS_IDS, []);
  if (!l.enabled && !l.runs.length) return null;
  return (
    <Card title={`🏛 ${tr('Gründer-Erfahrung')}`} subtitle={tr('Optional: Boni aus früheren Erfolgen. Standardmäßig aus.')}>
      <div data-testid="wiz-legacy" className="space-y-2">
        <label className={`flex min-h-[44px] items-start gap-2.5 rounded-lg border border-slate-700 p-2.5 text-sm ${ready ? 'cursor-pointer' : 'opacity-60'}`}><input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-500" disabled={!ready} checked={on && ready} onChange={(e) => { onOn(e.target.checked); if (!e.target.checked) onPick([]); }} data-testid="wiz-legacy-on" /><span><b>{tr('Mit Gründer-Erfahrung starten')}</b><span className="block text-xs text-slate-400">{ready ? `${l.points} ⭐ · ${slots} ${tr('Bonus/Boni wählbar')}` : tr('Noch nicht verfügbar – ein Exit oder gewonnenes Szenario schaltet Boni frei.')}</span></span></label>
        {on && ready && <div className="grid gap-2 sm:grid-cols-2">{body.map((b) => <button key={b} type="button" aria-pressed={picked.includes(b)} data-testid={`legacy-${b}`} onClick={() => toggle(b)} className={`relative min-h-[48px] rounded-lg border p-2.5 text-left text-sm ${picked.includes(b) ? 'border-amber-500 bg-amber-950/40' : 'border-slate-700'}`}>{picked.includes(b) && <span className="absolute right-2 top-2 text-amber-400" aria-hidden>✓</span>}<div className="pr-5 font-medium">{BONUS[b].icon} {tr(BONUS[b].label)}</div><div className="mt-0.5 text-xs text-slate-400">{tr(BONUS[b].text)}</div></button>)}</div>}
        <div className="flex flex-wrap gap-2"><Btn size="sm" tone="ghost" onClick={() => { setLegacyEnabled(!l.enabled); refresh(); }} data-testid="wiz-legacy-disable">{l.enabled ? tr('Deaktivieren') : tr('Aktivieren')}</Btn><Btn size="sm" tone="ghost" onClick={async () => { if (await askConfirm({ title: tr('Ruhmeshalle zurücksetzen?'), effects: [tr('Alle Einträge und Prestige-Punkte werden gelöscht')], danger: true, okLabel: tr('Zurücksetzen') })) { resetLegacy(); refresh(); } }} data-testid="wiz-legacy-reset">{tr('Zurücksetzen')}</Btn></div>
      </div>
    </Card>
  );
}

/** v1.58.1 Büro → Finanzen: Darlehen & Sondertilgung (Teilbetrag 1.000 / 2.500 € / frei, „Vollständig tilgen“). */
export function DebtCard() {
  const s = useGameStore() as unknown as GameData & ReturnType<typeof useGameStore.getState>; const [amt, setAmt] = useState('');
  if (s.boss || !(s.debt > 0)) return null;
  const max = sondertilgungMax(s); const q = s.quest?.id === 'SANIERUNG' && s.quest.status === 'RUNNING';
  const pay = async (a: number, full = false) => {
    const ok = await askConfirm({ title: full ? tr('Darlehen vollständig tilgen?') : tr('Sondertilgung?'), lines: [`${eur(a)} ${tr('aus der Kasse')}`, `${tr('Restschuld danach')}: ${eur(Math.max(0, s.debt - a))}`], cost: `${eur(a)}`, effects: [tr('Spart Zinsen (0,4 % pro Monat) – die Kasse wird dünner'), tr('Nicht rückgängig zu machen')], okLabel: tr('Jetzt tilgen') });
    if (!ok) return; const r = s.repayDebt(a); notify(r.message, r.ok); if (r.ok) setAmt('');
  };
  const custom = Math.round(Number(amt.replace(',', '.')) || 0);
  return (
    <Card title={`🏦 ${tr('Darlehen & Sondertilgung')}`} subtitle={tr('Schulden vorzeitig zurückzahlen – spart Zinsen, kostet aber Liquidität.')} data-testid="debt-card">
      <div className="text-sm text-slate-300">{tr('Restschuld')}: <b className="text-slate-100" data-testid="debt-left">{eur(s.debt)}</b> · {tr('Kasse')} {eur(s.cash)} · {tr('Rate')} ≈ {eur(Math.min(s.debt, CAPITAL_TIERS[s.setup?.capitalTier ?? 'SPARER'].monthlyDebtService))}/{tr('Monat')}</div>
      {q && <div className="mt-1 text-xs text-emerald-300">🛠 {tr('Szenario „Sanierungsfall“: Ziel ist ein schuldenfreier Betrieb.')}</div>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {SONDER_STEPS.map((a) => <Btn key={a} size="sm" tone="ghost" disabled={a > max} onClick={() => void pay(a)} data-testid={`debt-pay-${a}`}>{eur(a)}</Btn>)}
        <input className="field w-28" inputMode="numeric" placeholder={tr('Betrag')} value={amt} onChange={(e) => setAmt(e.target.value)} aria-label={tr('Betrag')} data-testid="debt-amount" />
        <Btn size="sm" tone="ghost" disabled={custom <= 0 || custom > max} onClick={() => void pay(custom)} data-testid="debt-pay-custom">{tr('Tilgen')}</Btn>
        <Btn size="sm" tone="primary" disabled={s.cash < s.debt} onClick={() => void pay(Math.round(s.debt), true)} data-testid="debt-pay-full">{tr('Vollständig tilgen')}</Btn>
      </div>
      {s.cash < s.debt && <div className="mt-1 text-[0.6875rem] text-slate-500">{tr('Vollständig tilgen ist möglich, sobald die Kasse die Restschuld deckt.')}</div>}
    </Card>
  );
}
