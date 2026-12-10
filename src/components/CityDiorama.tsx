import { useRef, useState } from 'react';
import type { ActiveContract, FleetVehicle } from '../types/game';
import { Sprite, buildingSprite, vehicleSprite } from './Sprite';
import type { SpriteName } from './Sprite';

export interface DioLayout { id: string; name: string; x: number; y: number; isHq: boolean }
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };

/** Isometrische Projektion (Karte 0–100 → Bildschirm). */
const W = 1000, H = 640;
const iso = (x: number, y: number) => ({ left: W / 2 + (x - y) * 6.2, top: 60 + (x + y) * 3.1 });

/** Lebendes 2.5D-Diorama: Straßen, Grünblöcke, Stützpunkt + Fuhrpark, Kundenobjekte je Stadtteil. Reine Ansicht. */
export function CityDiorama({ layout, contracts, fleet, premise, selected, onSelect, onHq, onContract, statusOf }: {
  layout: DioLayout[]; contracts: ActiveContract[]; fleet: FleetVehicle[]; premise: string; selected: string | null;
  onSelect: (id: string) => void; onHq: () => void; onContract: (c: ActiveContract) => void;
  statusOf: (c: ActiveContract) => { fill: string; label: string };
}) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; ox: number; oy: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => { drag.current = { px: e.clientX, py: e.clientY, ox: off.x, oy: off.y, moved: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (d.moved) setOff({ x: Math.max(-300, Math.min(300, d.ox + dx)), y: Math.max(-200, Math.min(200, d.oy + dy)) });
  };
  const up = () => { window.setTimeout(() => { drag.current = null; }, 0); };
  const guard = (fn: () => void) => () => { if (!drag.current?.moved) fn(); };
  const hq = layout.find((l) => l.isHq);
  return (
    <div className="diorama relative w-full touch-none select-none overflow-hidden rounded-xl" style={{ height: 'min(70vh, 460px)' }} data-testid="city-diorama"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
      <div className="absolute left-1/2 top-1/2" style={{ width: W, height: H, transform: `translate(calc(-50% + ${off.x}px), calc(-50% + ${off.y}px)) scale(${typeof window !== 'undefined' && window.innerWidth < 640 ? 0.55 : 0.9})`, transition: drag.current?.moved ? 'none' : 'transform .15s' }}>
        <svg width={W} height={H} className="absolute inset-0" aria-hidden>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => { const a = iso(i * 10, 0), b = iso(i * 10, 100), c = iso(0, i * 10), d = iso(100, i * 10); return (
            <g key={i}><line x1={a.left} y1={a.top} x2={b.left} y2={b.top} stroke="#cbd5e1" strokeWidth="9" opacity=".55" /><line x1={c.left} y1={c.top} x2={d.left} y2={d.top} stroke="#cbd5e1" strokeWidth="9" opacity=".55" /></g>); })}
          {[1, 3, 5, 7, 9].flatMap((i) => [2, 4, 6, 8].map((j) => { const p = [iso(i * 10 + 1, j * 10 + 1), iso(i * 10 + 9, j * 10 + 1), iso(i * 10 + 9, j * 10 + 9), iso(i * 10 + 1, j * 10 + 9)]; return <polygon key={`${i}-${j}`} points={p.map((q) => `${q.left},${q.top}`).join(' ')} fill="#cfe8c9" opacity=".7" />; }))}
        </svg>
        {layout.map((l) => {
          const p = iso(l.x, l.y); const cs = contracts.filter((c) => c.offer.districtId === l.id);
          return (
            <div key={l.id} className="absolute" style={{ left: p.left, top: p.top, transform: 'translate(-50%,-50%)', zIndex: Math.round(p.top) }}>
              {l.isHq ? (
                <button data-testid="dio-hq" onClick={guard(onHq)} className="flex flex-col items-center" aria-label="Firmensitz – zum Lager">
                  <Sprite name={HQ_BY_PREMISE[premise] ?? 'hq_1_garage'} size={112} fallback="🏢" />
                  <span className="flex -space-x-2">{fleet.slice(0, 5).map((v) => <Sprite key={v.id} name={vehicleSprite(v.modelName + v.vehicleClass)} size={44} />)}</span>
                </button>
              ) : (
                <button data-testid={`dio-d-${l.id}`} onClick={guard(() => onSelect(l.id))} className={`rounded-lg px-1 ${selected === l.id ? 'ring-2 ring-sky-400' : ''}`} aria-label={`${l.name}: ${cs.length} Objekte`}>
                  <span className="block text-center text-[10px] font-semibold text-slate-300">{l.name}</span>
                </button>
              )}
              {!l.isHq && (
                <div className="mt-1 flex max-w-[200px] flex-wrap justify-center gap-1">
                  {cs.slice(0, 4).map((c) => { const st = statusOf(c); return (
                    <button key={c.id} data-testid={`dio-b-${c.id}`} onClick={guard(() => onContract(c))} className="relative" title={`${c.offer.title} · ${st.label}`} aria-label={`${c.offer.title}: ${st.label}`}>
                      <Sprite name={buildingSprite(c.offer.serviceType, c.id)} size={58} fallback="🏢" />
                      <span className="absolute -right-1 -top-1 rounded-full px-1 text-[9px] font-bold text-white shadow" style={{ background: st.fill }}>{Math.round(c.satisfaction)}</span>
                    </button>); })}
                  {cs.length > 4 && <span className="self-center text-[10px] text-slate-400">+{cs.length - 4}</span>}
                </div>
              )}
            </div>
          );
        })}
        {!hq && <div className="absolute inset-0 grid place-items-center text-sm text-slate-400">Kein Sitz gewählt</div>}
      </div>
      <div className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-slate-400">↔ ziehen zum Verschieben</div>
    </div>
  );
}
