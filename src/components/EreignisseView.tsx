import { useGameStore } from '../store/useGameStore';
import { AUTHORITY_LABEL, type PendingEvent } from '../engine/events';
import { Badge, Bar, Btn, Card } from './ui';

const KIND = { COMPLAINT: { icon: '📣', tone: 'amber' }, INSPECTION: { icon: '🏛', tone: 'red' }, DIALOGUE: { icon: '💬', tone: 'sky' } } as const;

export default function EreignisseView() {
  const s = useGameStore();
  const act = (e: PendingEvent, optionId: string) => { const r = s.resolveEvent(e.id, optionId); if (!r.ok) alert(r.message); };
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card title={`Offene Entscheidungen (${s.events.length})`} right={<span className="text-xs text-slate-500">Unbeantwortet = schlechteste Standard-Reaktion</span>}>
          {s.events.length === 0 && <p className="text-sm text-slate-500">Keine offenen Ereignisse. Beschwerden, Behördenkontrollen und Mitarbeitergespräche erscheinen hier.</p>}
          <div className="space-y-3">
            {s.events.map((e) => (
              <div key={e.id} className="rounded border border-slate-700 bg-slate-950 p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{KIND[e.kind].icon} {e.title}</span>
                  <Badge tone={KIND[e.kind].tone}>{e.kind === 'COMPLAINT' ? `Beschwerde · ${e.severity}` : e.kind === 'INSPECTION' ? `${AUTHORITY_LABEL[e.authority!]}${e.phase === 'NOTICE' ? ' · Vorwarnung' : e.followUp ? ' · Nachkontrolle' : ''}` : 'Personal'}</Badge>{e.kind === 'INSPECTION' && e.risk && <Badge tone={e.risk === 'HOCH' ? 'red' : e.risk === 'MITTEL' ? 'amber' : 'green'}>Risiko {e.risk}</Badge>}
                  <span className="ml-auto text-xs text-slate-500">noch {Math.max(0, e.expiresDay - s.day)} Tag(e)</span>
                </div>
                <p className="mb-2 text-sm text-slate-300">{e.text}</p>
                {e.kind === 'INSPECTION' && (
                  <div className="mb-2 rounded bg-slate-900 p-2 text-xs text-slate-400">
                    {e.violations && e.violations.length > 0 ? <>Mögliche Beanstandungen (Bußgeld ca. {(e.amount ?? 0).toLocaleString('de-DE')} €):<ul className="ml-4 list-disc">{e.violations.map((v) => <li key={v}>{v}</li>)}</ul></> : 'Dein Betrieb ist aktuell in Ordnung – keine Beanstandung zu erwarten.'}
                    {e.phase === 'NOTICE' && <div className="mt-1 text-amber-400">Geprüft wird der Zustand am Prüftermin – behebe Mängel bis dahin (Lager, Geräte, Verträge, Personal).</div>}{''}
                  </div>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {e.options.map((o) => (
                    <div key={o.id} className="rounded bg-slate-900 p-2">
                      <Btn onClick={() => act(e, o.id)} tone={o.id === 'REJECT' || o.id === 'STALL' || o.id === 'PUSH' || o.id === 'REFUSE' || o.id === 'IGNORE' ? 'danger' : 'primary'}>{o.label}</Btn>
                      <div className="mt-1 text-xs text-slate-500">{o.hint}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
        {s.inspections.length > 0 && (
          <Card title="Anstehende Kontrollen">
            <ul className="space-y-1 text-sm">{s.inspections.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-2 border-t border-slate-800 py-1"><b>{AUTHORITY_LABEL[x.authority]}</b>{x.followUp && <Badge tone="red">Nachkontrolle</Badge>}{x.prepared && <Badge tone="green">vorbereitet</Badge>}<span className="ml-auto text-slate-400">Tag {x.dueDay + 1} (in {Math.max(0, x.dueDay - s.day)} Tagen)</span></li>)}</ul>
          </Card>
        )}
        <Card title="Verlauf der Entscheidungen">
          {s.eventHistory.length === 0 ? <p className="text-sm text-slate-500">Noch keine Entscheidungen getroffen.</p> : (
            <ul className="space-y-1 text-sm">{s.eventHistory.map((h, i) => <li key={i} className="border-t border-slate-800 py-1"><span className="mr-1 text-slate-600">T{h.day + 1}</span><b>{h.title}</b> – {h.choice} <span className="text-slate-400">→ {h.effect}</span></li>)}</ul>
          )}
        </Card>
      </div>
      <Card title="Betriebsklima">
        <div className="mb-1 text-sm">Teamklima {Math.round(s.teamClimate)} %</div>
        <Bar value={s.teamClimate} tone={s.teamClimate < 40 ? 'rose' : s.teamClimate < 60 ? 'amber' : 'emerald'} />
        <p className="mt-2 text-xs text-slate-500">Das Klima verschiebt die Arbeitsqualität (±4 Punkte) und nähert sich monatlich der durchschnittlichen Moral. Bei sehr niedriger Moral und Treue kündigen Mitarbeiter.</p>
        <ul className="mt-3 space-y-2 text-sm">
          {s.employees.filter((e) => e.employmentType !== 'INHABER').map((e) => (
            <li key={e.id}><div className="flex justify-between"><span>{e.name}</span><span className="text-xs text-slate-400">Moral {Math.round(e.morale)} · Treue {Math.round(e.loyalty)}</span></div><Bar value={e.morale} tone={e.morale < 35 ? 'rose' : 'sky'} /></li>
          ))}
          {s.employees.length <= 1 && <li className="text-xs text-slate-500">Noch kein Personal.</li>}
        </ul>
      </Card>
    </div>
  );
}
