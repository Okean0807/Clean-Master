import { useMemo, useRef, useState } from 'react';
import { nf } from '../i18n';
import type { ActiveContract, FleetVehicle } from '../types/game';
import { Sprite, buildingSprite, vehicleSprite } from './Sprite';
import type { SpriteName } from './Sprite';

export interface DioLayout { id: string; name: string; x: number; y: number; isHq: boolean; isBranch?: boolean }
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };
const BG: SpriteName[] = ['bldg_wohnhaus', 'bldg_villa', 'bldg_buerogebaeude', 'bldg_supermarkt', 'bldg_arztpraxis', 'bldg_industrie', 'bldg_treppenhaus', 'bldg_wohnhaus', 'bldg_buerogebaeude'];

/** Isometrische Projektion (Karte 0–100 → Bildschirm). */
const W = 1080, H = 640;
const iso = (x: number, y: number) => ({ left: W / 2 + (x - y) * 5.4, top: 46 + (x + y) * 2.7 });
const pt = (x: number, y: number) => { const p = iso(x, y); return `${nf(p.left, 1)},${nf(p.top, 1)}`; };
const poly = (pts: [number, number][]) => pts.map(([x, y]) => pt(x, y)).join(' ');
const hash2 = (a: number, b: number) => { let h = (Math.round(a * 10) * 374761393 + Math.round(b * 10) * 668265263) >>> 0; h = ((h ^ (h >> 13)) * 1274126177) >>> 0; return (h ^ (h >> 16)) >>> 0; };
/** Fluss quer durch die Stadt (Weltkoordinaten). */
const riverY = (x: number) => 72 + 6 * Math.sin(x / 13) - x * 0.12;
const PARK_BLOCKS = new Set(['1,1', '7,0', '0,6', '8,8', '4,0', '3,4']);

/** Lebendes 2.5D-Diorama: Straßennetz mit Kreuzungen, Parks, Fluss, bewohnte Blöcke, Kundenobjekte mit Status und geparkten Crew-Fahrzeugen. Reine Ansicht. */
export function CityDiorama({ layout, contracts, fleet, premise, selected, onSelect, onHq, onContract, statusOf, vehicleFor }: {
  layout: DioLayout[]; contracts: ActiveContract[]; fleet: FleetVehicle[]; premise: string; selected: string | null;
  onSelect: (id: string) => void; onHq: () => void; onContract: (c: ActiveContract) => void;
  statusOf: (c: ActiveContract) => { fill: string; label: string }; vehicleFor?: (c: ActiveContract) => FleetVehicle | undefined;
}) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; ox: number; oy: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => { drag.current = { px: e.clientX, py: e.clientY, ox: off.x, oy: off.y, moved: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (d.moved) setOff({ x: Math.max(-320, Math.min(320, d.ox + dx)), y: Math.max(-200, Math.min(200, d.oy + dy)) });
  };
  const up = () => { window.setTimeout(() => { drag.current = null; }, 0); };
  const guard = (fn: () => void) => () => { if (!drag.current?.moved) fn(); };
  const hq = layout.find((l) => l.isHq);
  const sc = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.6 : 0.9;
  const lbl = 13 / sc; // Beschriftung bleibt ~13 px groß, egal wie stark die Welt skaliert ist

  // Hintergrund: Blöcke (Straßen bei 0,10,…,100), Parks, Gebäude – nur wo keine Kunden-/Sitz-Cluster liegen.
  const blocks = useMemo(() => {
    const out: { i: number; j: number; park: boolean; houses: { x: number; y: number; k: SpriteName; z: number }[] }[] = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const cx = i * 10 + 5, cy = j * 10 + 5;
      const river = Math.abs(cy - riverY(cx)) < 7;
      const park = PARK_BLOCKS.has(`${i},${j}`) && !river;
      const houses: { x: number; y: number; k: SpriteName; z: number }[] = [];
      if (!park && !river) {
        const hv = hash2(i, j);
        for (const [ox, oy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) {
          const x = cx + ox, y = cy + oy; const h2 = hash2(x, y);
          if (h2 % 6 === 0) continue;
          if (layout.some((l) => Math.hypot(l.x - x, (l.y - y) * 1.0) < (l.isHq ? 9 : 8.5))) continue;
          houses.push({ x, y, k: BG[(h2 + hv) % BG.length], z: Math.round(iso(x, y).top) });
        }
      }
      out.push({ i, j, park, houses });
    }
    return out;
  }, [layout]);
  const riverPts: [number, number][] = Array.from({ length: 27 }, (_, k) => { const x = -4 + k * 4.2; return [x, riverY(x)]; });
  const vehAt = (c: ActiveContract) => vehicleFor?.(c) ?? undefined;

  return (
    <div className="diorama relative w-full touch-none select-none overflow-hidden rounded-xl" style={{ height: 'min(70vh, 480px)' }} data-testid="city-diorama"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
      <div className="absolute left-1/2 top-1/2" style={{ width: W, height: H, transform: `translate(calc(-50% + ${off.x}px), calc(-50% + ${off.y}px)) scale(${sc})`, transition: drag.current?.moved ? 'none' : 'transform .15s' }}>
        <svg width={W} height={H} className="absolute inset-0" aria-hidden>
          <defs>
            <linearGradient id="dio-ground" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9efe0" /><stop offset="1" stopColor="#d5dfc9" /></linearGradient>
            <linearGradient id="dio-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fd6f5" /><stop offset="1" stopColor="#6fb6e3" /></linearGradient>
          </defs>
          {/* Sockel (Diorama-Platte) */}
          <polygon points={poly([[-3, 103], [103, 103], [103, 106], [-3, 106]])} fill="#8a9a7c" opacity="0" />
          <polygon points={`${pt(-3, 103)} ${pt(103, 103)} ${iso(103, 103).left},${iso(103, 103).top + 16} ${iso(-3, 103).left},${iso(-3, 103).top + 16}`} fill="#8d9a85" />
          <polygon points={`${pt(103, 103)} ${pt(103, -3)} ${iso(103, -3).left},${iso(103, -3).top + 16} ${iso(103, 103).left},${iso(103, 103).top + 16}`} fill="#a9b4a1" />
          <polygon points={poly([[-3, -3], [103, -3], [103, 103], [-3, 103]])} fill="url(#dio-ground)" stroke="#b9c6ad" strokeWidth="1.5" />
          {/* Fluss */}
          <polyline points={riverPts.map(([x, y]) => pt(x, y)).join(' ')} fill="none" stroke="#bcd9a8" strokeWidth="46" strokeLinejoin="round" />
          <polyline points={riverPts.map(([x, y]) => pt(x, y)).join(' ')} fill="none" stroke="url(#dio-water)" strokeWidth="36" strokeLinejoin="round" data-testid="dio-river" />
          <polyline points={riverPts.map(([x, y]) => pt(x, y)).join(' ')} fill="none" stroke="#d6efff" strokeWidth="5" strokeLinejoin="round" opacity=".7" strokeDasharray="14 18" />
          {/* Blöcke: Bürgersteig + Grundfläche oder Park */}
          {blocks.map(({ i, j, park }) => {
            const x0 = i * 10 + 1.4, x1 = i * 10 + 8.6, y0 = j * 10 + 1.4, y1 = j * 10 + 8.6; const cx = i * 10 + 5, cy = j * 10 + 5;
            if (Math.abs(cy - riverY(cx)) < 7) return null;
            return (
              <g key={`${i}-${j}`}>
                <polygon points={poly([[x0 - 0.5, y0 - 0.5], [x1 + 0.5, y0 - 0.5], [x1 + 0.5, y1 + 0.5], [x0 - 0.5, y1 + 0.5]])} fill="#f2f3ef" stroke="#cfd5c8" strokeWidth="1" />
                <polygon points={poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])} fill={park ? '#b9dc9f' : '#e4e8dc'} stroke={park ? '#8dbf72' : '#c6cdbb'} strokeWidth="1" data-testid={park ? 'dio-park' : undefined} />
                {park && [[-2, -1.5], [2.3, -2], [0, 1], [-2.4, 2.2], [2.6, 2.4]].map(([ox, oy], k) => { const p = iso(cx + ox, cy + oy); return <g key={k}><ellipse cx={p.left} cy={p.top + 6} rx="9" ry="4" fill="#000" opacity=".12" /><rect x={p.left - 1.5} y={p.top - 2} width="3" height="9" fill="#8a5a2b" /><circle cx={p.left} cy={p.top - 8} r="11" fill="#5fa65a" /><circle cx={p.left - 3} cy={p.top - 11} r="5" fill="#8fd183" /></g>; })}
              </g>
            );
          })}
          {/* Straßen (Asphalt) + Mittellinie + Kreuzungen */}
          {Array.from({ length: 11 }, (_, i) => i * 10).map((v) => (
            <g key={v}>
              <polyline points={`${pt(v, -3)} ${pt(v, 103)}`} stroke="#9aa3ad" strokeWidth="13" fill="none" strokeLinecap="butt" />
              <polyline points={`${pt(-3, v)} ${pt(103, v)}`} stroke="#9aa3ad" strokeWidth="13" fill="none" strokeLinecap="butt" />
              <polyline points={`${pt(v, -3)} ${pt(v, 103)}`} stroke="#fff" strokeWidth="1.4" strokeDasharray="9 9" fill="none" opacity=".75" />
              <polyline points={`${pt(-3, v)} ${pt(103, v)}`} stroke="#fff" strokeWidth="1.4" strokeDasharray="9 9" fill="none" opacity=".75" />
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((a) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((b) => { const p = iso(a * 10, b * 10); return <polygon key={`${a}-${b}`} points={`${p.left - 12},${p.top} ${p.left},${p.top - 6.5} ${p.left + 12},${p.top} ${p.left},${p.top + 6.5}`} fill="#8e98a3" stroke="#fff" strokeWidth=".8" opacity=".95" />; }))}
        </svg>
        {/* Hintergrund-Gebäude (nach Tiefe sortiert, gedämpft) */}
        {blocks.flatMap((b) => b.houses).map((h) => { const p = iso(h.x, h.y); return (
          <div key={`${h.x}-${h.y}`} className="pointer-events-none absolute" style={{ left: p.left, top: p.top, transform: 'translate(-50%,-78%)', zIndex: h.z, opacity: 0.94 }}><Sprite name={h.k} size={50} fallback="🏠" /></div>); })}
        {layout.map((l) => {
          const p = iso(l.x, l.y); const cs = contracts.filter((c) => c.offer.districtId === l.id);
          return (
            <div key={l.id} className="absolute" style={{ left: p.left, top: p.top, transform: 'translate(-50%,-50%)', zIndex: Math.round(p.top) + 400 }}>
              {l.isHq ? (
                <button data-testid="dio-hq" onClick={guard(onHq)} className="flex flex-col items-center" aria-label="Firmensitz – zum Lager">
                  <span className="mb-0.5 rounded-full px-2 py-0.5 font-bold shadow ring-2 ring-white" style={{ fontSize: lbl * 0.8, background: '#fbbf24', color: '#1e293b' }}>★ {l.name}</span>
                  <Sprite name={HQ_BY_PREMISE[premise] ?? 'hq_1_garage'} size={118} fallback="🏢" />
                  <span className="-mt-1 flex -space-x-2" data-testid="dio-fleet">{fleet.slice(0, 5).map((v) => <Sprite key={v.id} name={vehicleSprite(v.modelName + v.vehicleClass)} size={44} />)}</span>
                </button>
              ) : (
                <button data-testid={`dio-d-${l.id}`} onClick={guard(() => onSelect(l.id))} className={`mb-1 block rounded-full px-2.5 py-0.5 font-extrabold shadow-md ring-2 ${selected === l.id ? 'ring-sky-500' : 'ring-slate-300'}`} style={{ fontSize: lbl, background: '#ffffff', color: '#0f172a' }} aria-label={`${l.name}: ${cs.length} Objekte`}>
                  {l.name}{cs.length > 0 && <span className="ml-1.5 rounded-full px-1.5" style={{ fontSize: lbl * 0.8, background: '#1e293b', color: '#fff' }}>{cs.length}</span>}
                </button>
              )}
              {!l.isHq && (
                <div className="mt-1 flex max-w-[250px] flex-wrap items-end justify-center gap-x-2 gap-y-1">
                  {cs.slice(0, 4).map((c) => { const st = statusOf(c); const v = vehAt(c); return (
                    <button key={c.id} data-testid={`dio-b-${c.id}`} onClick={guard(() => onContract(c))} className="relative flex flex-col items-center" title={`${c.offer.title} · ${st.label}`} aria-label={`${c.offer.title}: ${st.label}`}>
                      <span className="absolute bottom-1 left-1/2 h-3 w-14 -translate-x-1/2 rounded-full opacity-70 blur-[1px]" style={{ background: st.fill }} aria-hidden />
                      <span style={{ filter: `drop-shadow(0 0 4px ${st.fill})` }}><Sprite name={buildingSprite(c.offer.serviceType, c.id, c.offer.clientName)} size={66} fallback="🏢" /></span>
                      <span className="absolute -right-1.5 -top-1.5 rounded-full px-1.5 py-px text-[10px] font-bold text-white shadow ring-2 ring-white" style={{ background: st.fill }}>{Math.round(c.satisfaction)}</span>
                      {v && <span className="absolute -bottom-2 -left-3" data-testid={`dio-v-${c.id}`}><Sprite name={vehicleSprite(v.modelName + v.vehicleClass)} size={34} /></span>}
                    </button>); })}
                  {cs.length > 4 && <span className="self-center rounded px-1 text-[11px] font-semibold" style={{ background: '#fffc', color: '#334155' }}>+{cs.length - 4}</span>}
                </div>
              )}
            </div>
          );
        })}
        {!hq && <div className="absolute inset-0 grid place-items-center text-sm text-slate-500">Kein Sitz gewählt</div>}
      </div>
      <div className="pointer-events-none absolute bottom-1 right-2 rounded px-1.5 text-[10px]" style={{ background: '#ffffffb3', color: '#475569' }}>↔ ziehen zum Verschieben</div>
    </div>
  );
}
