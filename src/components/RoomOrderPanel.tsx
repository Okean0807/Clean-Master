import { tr } from '../i18n';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { evaluateRooms, hygieneOrder, orderRooms, priorityOrder, roomNames, roomTemplates } from '../engine/roomModel';
import { CLOTH_ICON } from '../engine/loadout';
import { Badge, Btn } from './ui';

/** v1.18: Reihenfolge der Räume im Einsatz – Hygiene (sauber → schmutzig) gegen Pflichträume zuerst bei knapper Zeit. */
export default function RoomOrderPanel({ contractId }: { contractId: string }) {
  const s = useGameStore(useShallow((x) => ({ contracts: x.contracts, employees: x.employees, setRoomOrder: x.setRoomOrder })));
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return null;
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId); const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const names = roomNames(c.offer); if (names.length < 2) return null;
  const order = orderRooms(roomTemplates(c.offer), c.roomOrder).map((t) => t.name); const custom = !!c.roomOrder?.length;
  const tpl = roomTemplates(c.offer);
  const cross = (o?: string[]) => Math.round((1 - evaluateRooms({ offer: c.offer, phGroup: c.selectedPh, brand, emp, order: o }).reduce((a, r) => a * (1 - r.crossChance), 1)) * 100);
  const move = (i: number, d: -1 | 1) => { const o = [...order]; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; s.setRoomOrder(c.id, o); };
  const risk = cross(custom ? c.roomOrder : undefined);
  const presets: { id: string; label: string; apply: () => void; r: number }[] = [
    { id: 'std', label: 'Standard', apply: () => s.setRoomOrder(c.id, null), r: cross(undefined) },
    { id: 'hyg', label: '🧼 Hygiene: sauber → schmutzig', apply: () => s.setRoomOrder(c.id, hygieneOrder(c.offer)), r: cross(hygieneOrder(c.offer)) },
    { id: 'prio', label: '⏱ Pflicht zuerst', apply: () => s.setRoomOrder(c.id, priorityOrder(c.offer)), r: cross(priorityOrder(c.offer)) },
  ];
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-slate-900/60 p-2 text-xs" data-testid={`room-order-${c.id}`}>
      <div className="flex flex-wrap items-center gap-1"><b className="text-slate-200">🧭 Raum-Reihenfolge</b><Badge tone={risk === 0 ? 'green' : risk >= 15 ? 'red' : 'slate'}>{tr(`☣ Kreuzrisiko ${risk} %`)}</Badge>{custom && <Badge tone="sky">eigene Reihenfolge</Badge>}</div>
      <ol className="space-y-1" aria-label="Räume in Reihenfolge">
        {order.map((n, i) => { const t = tpl.find((x) => x.name === n)!; return (
          <li key={n} className="flex items-center justify-between gap-2 rounded bg-slate-800/70 px-2 py-1" data-testid="room-row">
            <span className="min-w-0 break-words">{i + 1}. {CLOTH_ICON[t.color]} {tr(n)} <span className="text-slate-500">· {tr(t.prio === 1 ? 'Pflicht' : t.prio === 3 ? 'verzichtbar' : 'wichtig')}</span></span>
            <span className="flex shrink-0 gap-1"><button type="button" aria-label={`${tr(n)} ${tr("nach oben")}`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded bg-slate-700 px-2 py-0.5 disabled:opacity-30">▲</button><button type="button" aria-label={`${tr(n)} ${tr("nach unten")}`} disabled={i === order.length - 1} onClick={() => move(i, 1)} className="rounded bg-slate-700 px-2 py-0.5 disabled:opacity-30">▼</button></span>
          </li>); })}
      </ol>
      <div className="flex flex-wrap gap-1.5">{presets.map((p) => <Btn key={p.id} size="sm" tone="ghost" onClick={p.apply} data-testid={`room-preset-${p.id}`}>{tr(p.label)} · ☣ {p.r} %</Btn>)}</div>
      <div className="text-slate-400">{tr(custom ? `Bei knapper Zeit entfällt zuerst: ${order[order.length - 1]} – die Reihenfolge ersetzt die Pflicht-Priorität.` : 'Ohne eigene Reihenfolge entscheidet bei Zeitmangel die Pflicht-Priorität; Küche nach WC birgt Übertragungsrisiko.')}</div>
    </div>
  );
}
