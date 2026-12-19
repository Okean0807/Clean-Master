import { useShallow } from 'zustand/react/shallow';
import { escalationOf } from '../engine/escalation';
import { useGameStore } from '../store/useGameStore';
import { notify } from '../store/notify';
import { AUTHORITY_LABEL, type PendingEvent } from '../engine/events';
import EventLog from './EventLog';
import MarketNews from './MarketNews';
import { subNeeds } from '../engine/dispatch';
import { usePlanUi } from '../store/usePlanUi';
import { useUiStore } from '../store/useUiStore';
import { fmtClock } from '../engine/clock';
import { useT, useLang, numLocale } from '../i18n';
import { localizeEngine } from '../engine/incText';
import { Badge, Bar, Btn, Card, Empty, Impact, PageHeader, RiskBadge, pct, toneEdge, type Tone } from './ui';

const KIND = { CRISIS: { icon: '🚨', label: 'Betriebskrise', tone: 'red' as Tone }, CAREER: { icon: '🙋', label: 'Personal-Anliegen', tone: 'violet' as Tone }, INCIDENT: { icon: '⏱', label: 'Zwischenfall', tone: 'amber' as Tone }, COMPLAINT: { icon: '📣', label: 'Kundenbeschwerde', tone: 'amber' as Tone }, INSPECTION: { icon: '🏛', label: 'Behörde', tone: 'red' as Tone }, DIALOGUE: { icon: '💬', label: 'Team-Gespräch', tone: 'sky' as Tone }, BOSS: { icon: '🧑‍💼', label: 'Chef & Zentrale', tone: 'violet' as Tone }, EPISODE: { icon: '🧽', label: 'Unterwegs', tone: 'green' as Tone }, LIFE: { icon: '🤝', label: 'Kunden & Eilaufträge', tone: 'sky' as Tone } };
const NEGATIVE = new Set(['DECLINE', 'REJECT', 'STALL', 'PUSH', 'REFUSE', 'IGNORE', 'BLAME']);

export default function EreignisseView() {
  const t = useT(); const lang = useLang(); const L = (x: string) => t(localizeEngine(lang, x)); const sFull = useGameStore();
  const s = useGameStore(useShallow((x) => ({ events: x.events, day: x.day, employees: x.employees, eventHistory: x.eventHistory, inspections: x.inspections, resolveEvent: x.resolveEvent, teamClimate: x.teamClimate })));
  const act = (e: PendingEvent, optionId: string) => { const r = s.resolveEvent(e.id, optionId); if (!r.ok) notify(r.message, r.ok); };
  const events = [...s.events].sort((a, b) => a.expiresDay - b.expiresDay);
  return (
    <div>
      <PageHeader title="⚖️ Ereignisse & Entscheidungen" hint="Beschwerden, Kontrollen und Gespräche. Antwortest du nicht rechtzeitig, passiert die schlechteste Option.">Jede Entscheidung hat Folgen für Kasse 💶, Ruf ⭐ und Team 👥. Unbeantwortete Ereignisse laufen ab – dann greift die schlechteste Reaktion.</PageHeader>
      <MarketNews />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {events.length === 0 && <Card><Empty icon="✅">Keine offenen Ereignisse. Beschwerden, Behördenkontrollen und Mitarbeitergespräche erscheinen hier.</Empty></Card>}
          {events.map((e) => {
            const left = Math.max(0, e.expiresDay - s.day);
            const urgent = left <= 2; const esc = escalationOf(e, left);
            const k = KIND[e.kind];
            return (
              <Card key={e.id} tone={urgent ? 'red' : k.tone} className="overflow-hidden">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-lg" aria-hidden>{k.icon}</span><h2 className="mr-1 text-[0.9375rem] font-semibold">{L(e.title)}</h2>
                  <Badge tone={k.tone}>{e.kind === 'COMPLAINT' ? `${k.label} · ${e.severity?.toLowerCase()}` : e.kind === 'INSPECTION' ? `${AUTHORITY_LABEL[e.authority!]}${e.phase === 'NOTICE' ? ' · Vorwarnung' : e.followUp ? ' · Nachkontrolle' : ''}` : t(k.label)}</Badge>
                  {e.kind === 'INSPECTION' && e.risk && <RiskBadge level={e.risk} />}
                  <Badge tone={urgent ? 'red' : 'slate'}>{left === 0 ? t('Frist: läuft heute ab') : t('Frist: {n} Tage', { n: left })}</Badge>
                </div>
                <p className="mb-2 text-sm text-slate-300">{L(e.text)}</p>
                <div data-testid={`esc-${e.id}`} role={urgent ? 'alert' : undefined} className={`mb-2 rounded-lg p-2 text-xs ${urgent ? 'bg-rose-500/15 text-rose-200' : 'bg-slate-800 text-slate-300'}`}>{urgent ? '⚠ ' : '⏳ '}{t(esc)}</div>
                {e.kind === 'INSPECTION' && (
                  <div className="mb-3 rounded-lg bg-slate-950 p-2.5 text-xs text-slate-300">
                    {e.violations && e.violations.length > 0 ? <><div className="mb-1 font-medium text-amber-300">Mögliche Beanstandungen · Bußgeld ca. {(e.amount ?? 0).toLocaleString(numLocale())} €</div><ul className="ml-4 list-disc space-y-0.5">{e.violations.map((v) => <li key={v}>{v}</li>)}</ul></> : <span className="text-emerald-300">Dein Betrieb ist aktuell in Ordnung – keine Beanstandung zu erwarten.</span>}
                    {e.phase === 'NOTICE' && <div className="mt-1.5 text-amber-400">Geprüft wird der Zustand am Prüftermin – behebe Mängel bis dahin (Lager, Geräte, Verträge, Personal).</div>}
                  </div>
                )}
                {e.kind === 'INCIDENT' && e.atMin !== undefined && <div className="mb-2 text-xs text-slate-400" data-testid={`inc-time-${e.id}`}>⏱ {fmtClock(e.atMin)}</div>}
                {e.kind === 'INCIDENT' && (e.incident === 'SICK' || e.incident === 'SICK_EXT' || e.incident === 'ACCIDENT') && e.employeeId && (() => { const need = subNeeds(sFull, sFull.day, 14).find((n) => n.emp.id === e.employeeId); return need ? <Btn className="mb-2 w-full justify-start" data-testid={`sub-go-${e.id}`} onClick={() => { useUiStore.getState().setTab('cal'); usePlanUi.getState().setSubFor({ contractId: need.contract.id, day: need.day }); }}>🔁 {t('Vertretung zuweisen')}</Btn> : <div className="mb-2 text-xs text-emerald-400">{t('Alle Einsätze sind bereits vertreten.')}</div>; })()}
                <div className="grid gap-2 sm:grid-cols-2">
                  {e.options.map((o) => (
                    <div key={o.id} className="subcard flex flex-col gap-1.5 p-2">
                      <Btn onClick={() => act(e, o.id)} tone={NEGATIVE.has(o.id) ? 'ghost' : 'primary'} className="w-full justify-start text-left">{L(o.label)}</Btn>
                      <Impact text={L(o.hint)} />
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
          {s.inspections.length > 0 && (
            <Card title="📅 Anstehende Kontrollen" subtitle="Zum Termin zählt der dann aktuelle Zustand deines Betriebs.">
              <ul className="space-y-1.5 text-sm">{s.inspections.map((x) => <li key={x.id} className="subcard flex flex-wrap items-center gap-2 p-2"><b>{AUTHORITY_LABEL[x.authority]}</b>{x.followUp && <Badge tone="red">Nachkontrolle</Badge>}{x.prepared && <Badge tone="green">vorbereitet</Badge>}<span className="ml-auto text-slate-400">Tag {x.dueDay + 1} · in {Math.max(0, x.dueDay - s.day)} T</span></li>)}</ul>
            </Card>
          )}
          <EventLog />
          <Card title="Verlauf der Entscheidungen">
            {s.eventHistory.length === 0 ? <Empty icon="🗒">Noch keine Entscheidungen getroffen.</Empty> : (
              <ul className="space-y-1.5 text-sm">{s.eventHistory.map((h, i) => <li key={i} className="subcard p-2"><div><span className="mr-1 text-slate-500">T{h.day + 1}</span><b>{L(h.title)}</b></div><div className="text-xs text-slate-400">{L(h.choice)}</div><div className="mt-1"><Impact text={L(h.effect)} /></div></li>)}</ul>
            )}
          </Card>
        </div>
        <Card title="👥 Betriebsklima" className="h-fit" subtitle="Beeinflusst die Arbeitsqualität (±4 Punkte) und Kündigungen.">
          <Bar label="Teamklima" right={`${Math.round(s.teamClimate)} %`} value={s.teamClimate} tone={pct(s.teamClimate, 60, 40)} />
          <p className="mt-2 text-xs text-slate-500">Nähert sich monatlich der durchschnittlichen Moral. Bei sehr niedriger Moral und Treue kündigen Mitarbeiter.</p>
          <ul className="mt-3 space-y-3 text-sm">
            {s.employees.filter((e) => e.employmentType !== 'INHABER').map((e) => (
              <li key={e.id} className={`border-l-4 pl-2 ${toneEdge(pct(e.morale, 60, 35))}`}><div className="flex justify-between gap-2"><span className="truncate font-medium">{e.name}</span><span className="shrink-0 text-xs text-slate-400">Treue {Math.round(e.loyalty)}</span></div><Bar value={e.morale} tone={pct(e.morale, 60, 35)} label="Moral" right={`${Math.round(e.morale)} %`} /></li>
            ))}
            {s.employees.length <= 1 && <li><Empty icon="🧑‍🤝‍🧑">Noch kein Personal.</Empty></li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
