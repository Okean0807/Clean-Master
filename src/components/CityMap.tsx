import { tr } from '../i18n';
import { useGameStore } from '../store/useGameStore';
import { districtRepOf, repLevel } from '../engine/livingMarket';

const REP_FILL = { WARM: '#15803d', NEUTRAL: '#334155', KALT: '#b91c1c' } as const;
export const repTip = (rep: number) => rep >= 75 ? 'Guter Ruf: Empfehlungen bringen warme Aufträge.' : rep < 35 ? 'Schwacher Ruf: Zuschlag-Chance −15 %.' : 'Neutraler Ruf im Stadtteil.';
import { spriteUrl, Sprite, buildingSprite, vehicleSprite, type SpriteName } from './Sprite';
import { Badge, Bar, Btn, Card, Empty } from './ui';
import { SERVICES } from '../data/catalog';
import { DISTRICT_LABEL } from '../engine/cityGenerator';
import type { ActiveContract, District, FleetVehicle } from '../types/game';

export interface MapDistrict { id: string; name: string; x: number; y: number; isHq: boolean; isBranch?: boolean }
export interface StatusInfo { tone: 'red' | 'amber' | 'green' | 'violet' | 'slate'; label: string; fill: string }
const HQ_BY_PREMISE: Record<string, SpriteName> = { HOMEOFFICE_GARAGE: 'hq_1_garage', GEWERBE_BOX: 'hq_2_gewerbebox', LAGERHALLE_BUERO: 'hq_3_lagerhalle' };
/** Kartenfarben unabhängig vom Theme (gemalte Karte): nie schwarze Flächen. */
const TINT: Record<string, { fill: string; stroke: string }> = {
  LUXUS: { fill: '#e9ddf7', stroke: '#a78bda' }, GEHOBEN: { fill: '#d9e8fb', stroke: '#7aa7e6' }, BUERGERLICH: { fill: '#dcf0dc', stroke: '#74b87a' },
  ARBEITER: { fill: '#fbecc9', stroke: '#e0b24a' }, BRENNPUNKT: { fill: '#f9dcdc', stroke: '#e07a7a' },
};
const riverY = (x: number) => 86 + 5 * Math.sin(x / 11) - x * 0.1;
const BG_SPRITES: SpriteName[] = ['bldg_wohnhaus', 'bldg_villa', 'bldg_buerogebaeude', 'bldg_supermarkt', 'bldg_arztpraxis', 'bldg_industrie', 'bldg_treppenhaus', 'bldg_wohnhaus'];
const hash2 = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >> 13)) * 1274126177) >>> 0; return (h ^ (h >> 16)) >>> 0; };
const PARKS: [number, number, number, number][] = [[6, 8, 14, 10], [82, 80, 14, 12], [3, 62, 12, 12], [84, 4, 12, 10], [38, 2, 10, 6]];
/** Hintergrund-Gebäude (Straßenblöcke), die nicht unter Kacheln/Parks/Fluss liegen. */
function bgSpots(tiles: { x: number; y: number; w: number; h: number }[]) {
  const out: { x: number; y: number; k: SpriteName }[] = [];
  for (const cx of [20, 40, 60, 80]) for (const cy of [20, 40, 60, 80]) for (const [ox, oy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    const x = cx + ox, y = cy + oy; const hv = hash2(x, y);
    if (hv % 7 === 0) continue;
    if (Math.abs(y - riverY(x)) < 6.5) continue;
    if (PARKS.some(([px, py, pw, ph]) => x > px - 4 && x < px + pw + 4 && y > py - 4 && y < py + ph + 4)) continue;
    if (tiles.some((t) => x > t.x - 4 && x < t.x + t.w + 4 && y > t.y - 4 && y < t.y + t.h + 4)) continue;
    out.push({ x, y, k: BG_SPRITES[hv % BG_SPRITES.length] });
  }
  return out;
}
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

/** Ebene 1: Stadtplan mit Straßen, Stadtteil-Kacheln (Anzahl + Status), Firmensitz und Tour. */
export function CityMapL1({ layout, districts, contracts, offersIn, premise, tourPath, tourStops, selected, onOpen, statusOf }: {
  layout: MapDistrict[]; districts: District[]; contracts: ActiveContract[]; offersIn: (id: string) => number; premise: string;
  tourPath: { x: number; y: number }[]; tourStops: { x: number; y: number }[]; selected: string | null; onOpen: (id: string) => void; statusOf: (c: ActiveContract) => StatusInfo;
}) {
  const dRep = useGameStore((x) => x.districtReputation);
  const hq = layout.find((l) => l.isHq);
  const TW = 25, TH = 16;
  const tiles = layout.map((l) => ({ x: Math.max(1, Math.min(99 - TW, l.x - TW / 2)), y: Math.max(1, Math.min(99 - TH, l.y - TH / 2)), w: TW, h: TH }));
  const bg = bgSpots(tiles);
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label="Stadtplan mit Stadtteilen, Straßen und Firmensitz" data-testid="city-map" className="aspect-square w-full max-h-[72vh] rounded-xl border border-slate-300 bg-[#e6eedc] sm:aspect-[4/3]" preserveAspectRatio="xMidYMid meet">
      <rect width="100" height="100" fill="#e6eedc" />
      {/* Fluss mit Uferlinie */}
      {(() => { const pts = Array.from({ length: 19 }, (_, i) => { const x = -2 + i * 6; return `${x},${riverY(x)}`; }).join(' '); return <g data-testid="map-river"><polyline points={pts} fill="none" stroke="#b9dcb0" strokeWidth="8.2" strokeLinejoin="round" /><polyline points={pts} fill="none" stroke="#7fc2ec" strokeWidth="6" strokeLinejoin="round" /><polyline points={pts} fill="none" stroke="#a9dcf7" strokeWidth="2" strokeLinejoin="round" opacity=".8" /></g>; })()}
      {/* Straßennetz: feines Raster + Ring + Hauptstraßen zum Firmensitz */}
      {[10, 30, 50, 70, 90].map((v) => <g key={v}><line x1={v} y1="0" x2={v} y2="100" stroke="#fff" strokeWidth="1.4" opacity=".7" /><line x1="0" y1={v} x2="100" y2={v} stroke="#fff" strokeWidth="1.4" opacity=".7" /></g>)}
      <ellipse cx="50" cy="50" rx="36" ry="32" fill="none" stroke="#c9d3df" strokeWidth="3.4" /><ellipse cx="50" cy="50" rx="36" ry="32" fill="none" stroke="#fff" strokeWidth="2.2" />
      {hq && layout.filter((l) => !l.isHq).map((l) => <g key={l.id}><line x1={hq.x} y1={hq.y} x2={l.x} y2={l.y} stroke="#c9d3df" strokeWidth="3.2" strokeLinecap="round" /><line x1={hq.x} y1={hq.y} x2={l.x} y2={l.y} stroke="#fff" strokeWidth="2" strokeLinecap="round" /></g>)}
      {/* Parks mit Bäumen */}
      {PARKS.map(([x, y, w, h], i) => <g key={i} data-testid="map-park"><rect x={x} y={y} width={w} height={h} rx="3" fill="#cfe5c3" stroke="#a8cf97" strokeWidth=".5" />{Array.from({ length: 5 }, (_, k) => <g key={k}><circle cx={x + 2.5 + ((k * 37) % (w - 4))} cy={y + 2.5 + ((k * 53) % (h - 4))} r="1.9" fill="#6fae63" /><circle cx={x + 2.1 + ((k * 37) % (w - 4))} cy={y + 2 + ((k * 53) % (h - 4))} r=".8" fill="#9bd18c" /></g>)}</g>)}
      {bg.map((b, i) => <image key={i} href={spriteUrl(b.k)} x={b.x - 3.6} y={b.y - 5} width="7.2" height="7.2" opacity=".92" />)}
      {tourPath.length > 1 && <polyline points={tourPath.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#2563eb" strokeWidth="1.1" strokeDasharray="2.4 1.4" strokeLinecap="round" opacity=".9" />}
      {layout.map((l) => {
        const d = districts.find((x) => x.id === l.id); const cs = contracts.filter((c) => c.offer.districtId === l.id); const off = offersIn(l.id); const rep = Math.round(districtRepOf({ districtReputation: dRep }, l.id));
        const tint = l.isHq ? { fill: '#fff1c9', stroke: '#e8a21b' } : l.isBranch ? { fill: '#ffe9d2', stroke: '#ea580c' } : TINT[d?.incomeClass ?? 'BUERGERLICH'];
        const ti = layout.indexOf(l); const { x, y, w, h } = tiles[ti];
        return (
          <g key={l.id} onClick={() => onOpen(l.id)} className="cursor-pointer" role="button" tabIndex={0} aria-label={`${l.name}: ${cs.length} Objekte${l.isHq ? ', Firmensitz' : l.isBranch ? ', Stützpunkt' : ''}`} data-testid={`map-d-${l.id}`} onKeyDown={(e) => e.key === 'Enter' && onOpen(l.id)}>
            <rect x={x} y={y + 0.8} width={w} height={h} rx="2.4" fill="#0f172a" opacity=".12" />
            <rect x={x} y={y} width={w} height={h} rx="2.4" fill={tint.fill} stroke={selected === l.id ? '#1d4ed8' : tint.stroke} strokeWidth={selected === l.id ? 1.2 : 0.7} />
            {l.isHq && <image href={spriteUrl(HQ_BY_PREMISE[premise] ?? "hq_1_garage")} x={x + w - 12} y={y + 1} width="9.5" height="9.5" />}
            {l.isBranch && <g data-testid={`map-br-${l.id}`}><circle cx={x + 0.4} cy={y + 0.4} r="2.7" fill="#ea580c" stroke="#fff" strokeWidth=".45" /><text x={x + 0.4} y={y + 1.6} textAnchor="middle" fontSize="3.2">🏢</text><title>{tr('Stützpunkt')}</title></g>}
            <text x={x + 1.6} y={y + 5.6} fontSize="3.5" fontWeight="800" fill="#0f172a" stroke="#fff" strokeWidth=".9" paintOrder="stroke" data-testid={`map-lbl-${l.id}`}>{cut(l.name, l.isHq ? 13 : 15)}</text>
            <text x={x + 1.6} y={y + 9} fontSize="2.6" fill="#334155">{d ? DISTRICT_LABEL[d.incomeClass] : ''}</text>
            <text x={x + 1.6} y={y + 12.3} fontSize="3" fontWeight="700" fill="#0f172a">{cs.length} {cs.length === 1 ? 'Objekt' : 'Objekte'}</text>
            <text x={x + w - 1.6} y={y + 14.9} textAnchor="end" fontSize="2.8" fontWeight="800" fill={REP_FILL[repLevel(rep)]} data-testid={`rep-${l.id}`}>{tr('Ruf')} {rep}<title>{tr(repTip(rep))}</title></text>
            <g>{cs.slice(0, 5).map((c, i) => <circle key={c.id} cx={x + 2.4 + i * 2.5} cy={y + 14.3} r="0.95" fill={statusOf(c).fill} stroke="#fff" strokeWidth=".3" />)}</g>
            {off > 0 && <g><circle cx={x + w - 0.5} cy={y + 0.5} r="2.7" fill="#f59e0b" stroke="#fff" strokeWidth=".4" /><text x={x + w - 0.5} y={y + 1.5} textAnchor="middle" fontSize="2.8" fontWeight="700" fill="#fff">{off}</text><title>{off} offene Anfrage(n)</title></g>}
          </g>
        );
      })}
      {tourStops.map((p, i) => <g key={i}><circle cx={p.x + 9} cy={p.y - 7} r="2.1" fill="#2563eb" stroke="#fff" strokeWidth=".4" /><text x={p.x + 9} y={p.y - 6.1} textAnchor="middle" fontSize="2.4" fontWeight="700" fill="#fff">{i + 1}</text></g>)}
    </svg>
  );
}

const cleanTone = (v: number) => (v >= 70 ? 'emerald' : v >= 50 ? 'amber' : 'rose');
/** Ebene 2: Stadtteil-Detail mit Straßen/Blöcken, Kundengebäuden (Sprites), Status und geparkten Fahrzeugen. */
export function DistrictDetail({ district, isHq, premise, contracts, fleet, parkedFor, offers, onBack, onOpenObject, statusOf, empName }: {
  district: District & { x?: number }; isHq: boolean; premise: string; contracts: ActiveContract[]; fleet: FleetVehicle[]; parkedFor: (c: ActiveContract) => FleetVehicle | undefined;
  offers: number; onBack: () => void; onOpenObject: (c: ActiveContract) => void; statusOf: (c: ActiveContract) => StatusInfo; empName: (c: ActiveContract) => string;
}) {
  const cols = 3; const rows = Math.max(1, Math.ceil(Math.max(contracts.length, 1) / cols)); const BW = 30, BH = 28; const W = cols * BW + 10, H = rows * BH + 22;
  const repV = useGameStore((x) => districtRepOf(x, district.id));
  const tint = TINT[district.incomeClass] ?? TINT.BUERGERLICH;
  const parked: FleetVehicle[] = isHq ? fleet : [...new Map(contracts.map((c) => [parkedFor(c)?.id, parkedFor(c)] as const)).values()].filter((v): v is FleetVehicle => !!v);
  return (
    <div className="space-y-3" data-testid="district-detail">
      <Card title={`📍 ${district.name}${isHq ? ' · Firmensitz' : ''}`} subtitle={`${DISTRICT_LABEL[district.incomeClass]} · ${contracts.length} Objekte${offers ? ` · ${offers} offene Anfrage(n)` : ''}`}
        right={<Btn size="sm" tone="ghost" onClick={onBack} data-testid="l2-back">← Stadtplan</Btn>}>
        <div className="mb-2 flex flex-wrap gap-1.5" data-testid="l2-rep"><Badge tone={repLevel(repV) === 'WARM' ? 'green' : repLevel(repV) === 'KALT' ? 'red' : 'slate'} title={tr(repTip(repV))}>🗣️ {tr('Stadtteil-Ruf')} {Math.round(repV)}</Badge></div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Stadtteil ${district.name}: Straßen, Blöcke und Kundenobjekte`} className="mx-auto block max-h-[440px] w-full rounded-xl border border-slate-300 bg-[#e6eedc]" data-testid="district-map">
          <rect width={W} height={H} fill="#e6eedc" />
          {Array.from({ length: cols + 1 }, (_, i) => <rect key={`v${i}`} x={5 + i * BW - 2.2} y="0" width="4.4" height={H} fill="#fff" opacity=".9" />)}
          {Array.from({ length: rows + 1 }, (_, j) => <rect key={`h${j}`} x="0" y={6 + j * BH - 2.2} width={W} height="4.4" fill="#fff" opacity=".9" />)}
          {Array.from({ length: rows + 1 }, (_, j) => <text key={`t${j}`} x="7" y={6 + j * BH + 0.9} fontSize="2.3" fill="#94a3b8">{['Hauptstraße', 'Gartenweg', 'Lindenallee', 'Bahnhofstraße', 'Ringstraße'][j % 5]}</text>)}
          {Array.from({ length: cols * rows }, (_, k) => { const cx = k % cols, cy = Math.floor(k / cols); return <rect key={k} x={5 + cx * BW + 3} y={6 + cy * BH + 3} width={BW - 6} height={BH - 6} rx="2.2" fill={tint.fill} stroke={tint.stroke} strokeWidth=".5" />; })}
          {contracts.map((c, k) => { const cx = k % cols, cy = Math.floor(k / cols); const st = statusOf(c); const x = 5 + cx * BW, y = 6 + cy * BH;
            return (<g key={c.id} className="cursor-pointer" onClick={() => onOpenObject(c)} role="button" tabIndex={0} aria-label={`${c.offer.title}: ${st.label}`} data-testid={`l2-b-${c.id}`} onKeyDown={(e) => e.key === 'Enter' && onOpenObject(c)}>
              <image href={spriteUrl(buildingSprite(c.offer.serviceType, c.id, c.offer.clientName))} x={x + BW / 2 - 8} y={y + 2.5} width="16" height="16" />
              <text x={x + BW / 2} y={y + BH - 7.6} textAnchor="middle" fontSize="2.5" fontWeight="700" fill="#1e293b">{cut(c.offer.clientName, 17)}</text>
              <rect x={x + 5} y={y + BH - 6.2} width={BW - 10} height="2.6" rx="1.3" fill="#fff" stroke="#cbd5e1" strokeWidth=".3" />
              <rect x={x + 5} y={y + BH - 6.2} width={(BW - 10) * Math.max(0.05, c.satisfaction / 100)} height="2.6" rx="1.3" fill={st.fill} />
              <circle cx={x + BW - 6} cy={y + 6} r="1.6" fill={st.fill} stroke="#fff" strokeWidth=".4" />
            </g>); })}
          {contracts.length === 0 && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="4" fill="#64748b">Noch keine Kundenobjekte in diesem Stadtteil</text>}
          {isHq && <image href={spriteUrl(HQ_BY_PREMISE[premise] ?? 'hq_1_garage')} x={W - 24} y={H - 21} width="20" height="20" />}
        </svg>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.6875rem]" data-testid="parked">
          <span className="label">🅿 Geparkt:</span>
          {parked.length === 0 ? <span className="text-slate-500">{isHq ? 'kein Fahrzeug' : 'aktuell kein Fahrzeug vor Ort'}</span> : parked.map((v) => <span key={v.id} className="inline-flex items-center gap-1 rounded-lg bg-slate-800/60 px-1.5 py-0.5"><Sprite name={vehicleSprite(v.modelName + v.vehicleClass)} size={28} />{cut(v.modelName, 18)}</span>)}
        </div>
      </Card>
      {contracts.length === 0 ? <Empty icon="🏘">Hier gibt es noch keine Objekte. Über „Angebote“ kannst du Aufträge in diesem Stadtteil gewinnen.</Empty> : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{contracts.map((c) => { const st = statusOf(c); return (
          <li key={c.id} className="subcard p-2 text-sm" data-testid={`l2-card-${c.id}`}>
            <div className="flex items-center gap-2"><Sprite name={buildingSprite(c.offer.serviceType, c.id, c.offer.clientName)} size={44} fallback="🏢" /><div className="min-w-0 flex-1"><b className="block truncate">{c.offer.title}</b><span className="block truncate text-xs text-slate-400">{tr(SERVICES[c.offer.serviceType].label)} · {c.offer.areaM2} m² · {empName(c)}</span></div><Badge tone={st.tone}>{st.label}</Badge></div>
            <div className="mt-1.5"><Bar value={c.satisfaction} tone={cleanTone(c.satisfaction)} label="Sauberkeit / Zufriedenheit" right={`${Math.round(c.satisfaction)} %`} /></div>
            <div className="mt-1.5"><Btn size="sm" onClick={() => onOpenObject(c)} data-testid={`l2-open-${c.id}`}>Objektkarte öffnen</Btn></div>
          </li>); })}</ul>
      )}
    </div>
  );
}
