import { useState } from 'react';
import Dialog from './Dialog';
import { Sprite, buildingSprite } from './Sprite';
import { Badge } from './ui';
import { SERVICES } from '../data/catalog';
import type { HubTask } from '../engine/staffHub';
import { AppSelect } from './AppSelect';

const SEG: Record<string, string> = { PRIVAT: 'Privat', KLEINGEWERBE: 'Kleingewerbe', HAUSVERWALTUNG: 'Hausverwaltung', MITTELSTAND: 'Mittelstand', GROSSKONZERN: 'Konzern' };
/** v1.37: Soft-3D-Auswahl statt nativem <AppSelect>: Objektkarten mit Gebäude-Sprite, Leistung, Kundenart, Fläche, Auflagen. */
function TaskCard({ t, active, onPick }: { t: HubTask; active: boolean; onPick: () => void }) {
  const o = t.offer;
  return (
    <button type="button" onClick={onPick} aria-pressed={active} data-testid={`task-opt-${t.id}`} className={`subcard flex w-full items-center gap-3 p-2 text-left ${active ? 'ring-2 ring-sky-400' : ''}`}>
      <Sprite name={buildingSprite(o.serviceType, o.id, o.clientName)} size={48} fallback="🏢" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-100">{o.clientName}</span>
        <span className="block truncate text-xs text-slate-400">{SERVICES[o.serviceType]?.label ?? o.serviceType}</span>
        <span className="mt-1 flex flex-wrap gap-1">
          {t.contractId ? <Badge tone="green">Vertrag</Badge> : <Badge tone="violet">Angebot</Badge>}
          <Badge>{SEG[o.segment] ?? o.segment}</Badge><Badge>{o.areaM2} m²</Badge>
          {o.requiresRki && <Badge tone="amber">🧬 RKI</Badge>}{o.requiresHeightCert && <Badge tone="amber">🪜 Höhe</Badge>}
        </span>
      </span>
    </button>
  );
}
export default function TaskPicker({ tasks, value, onChange }: { tasks: HubTask[]; value: string | null; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const cur = tasks.find((t) => t.id === value) ?? null;
  return (
    <div data-testid="staff-task">
      <button type="button" onClick={() => setOpen(true)} data-testid="staff-task-open" className="field mt-1 flex min-h-[44px] w-full items-center justify-between gap-2 text-left">
        {cur ? <span className="flex min-w-0 items-center gap-2"><Sprite name={buildingSprite(cur.offer.serviceType, cur.offer.id, cur.offer.clientName)} size={28} fallback="🏢" /><span className="truncate">{cur.offer.title}</span></span> : <span className="text-slate-400">– keine (nur Team ansehen) –</span>}
        <span aria-hidden>▾</span>
      </button>
      {open && <Dialog title="Aufgabe wählen" onClose={() => setOpen(false)}>
        <div className="space-y-2" aria-label="Aufträge zur Auswahl">
          <button type="button" onClick={() => { onChange(null); setOpen(false); }} data-testid="task-opt-none" className="subcard w-full p-2 text-left text-sm text-slate-300">– keine (nur Team ansehen) –</button>
          {tasks.length === 0 && <p className="text-xs text-slate-400">Keine Verträge oder Angebote vorhanden.</p>}
          {tasks.map((t) => <TaskCard key={t.id} t={t} active={t.id === value} onPick={() => { onChange(t.id); setOpen(false); }} />)}
        </div>
      </Dialog>}
    </div>
  );
}
