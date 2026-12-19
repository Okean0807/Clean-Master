import type { ReactElement } from 'react';
import type { PackKind } from '../../data/chemCatalog';
import type { PhGroup } from '../../types/game';

/** v1.65: modulare Objekt-Icons (reines SVG, keine Assets) – Chemie-Gebinde mit pH-Farbe, Inventar, Pads, Geräte, Fahrzeuge, Kanal-Badges. */
const PH_COL: Record<PhGroup, string> = { SAUER: '#ef4444', NEUTRAL: '#22c55e', ALKALISCH: '#38bdf8' };
const CLOTH_COL: Record<string, string> = { ROT: '#ef4444', BLAU: '#3b82f6', GRUEN: '#22c55e', GELB: '#facc15' };
const PAD_COL: Record<string, string> = { WEISS: '#f1f5f9', ROT: '#ef4444', GRUEN: '#22c55e', BLAU: '#3b82f6', SCHWARZ: '#1e293b', MELAMIN: '#e2e8f0', DIAMANT: '#94a3b8' };
const S = { stroke: '#0f172a', strokeWidth: 1.2, strokeLinejoin: 'round' as const };
const Svg = ({ size, label, children }: { size: number; label: string; children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={label} className="shrink-0" data-testid="product-icon">{children}</svg>);

/** Chemie-Gebinde nach Art, eingefärbt nach pH-Gruppe. */
export function ChemIcon({ kind, ph, size = 34 }: { kind: PackKind; ph: PhGroup; size?: number }) {
  const c = PH_COL[ph];
  const body: Record<PackKind, ReactElement> = {
    SPRAY: <><rect x="13" y="16" width="14" height="20" rx="3" fill={c} {...S} /><rect x="16" y="9" width="8" height="7" fill="#94a3b8" {...S} /><path d="M24 11h7l-1 3h-6z" fill="#cbd5e1" {...S} /><rect x="15" y="21" width="10" height="8" rx="1" fill="#fff" opacity=".85" /></>,
    BOTTLE: <><path d="M16 9h8v5l4 4v17a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V18l4-4z" fill={c} {...S} /><rect x="16" y="6" width="8" height="4" rx="1" fill="#e2e8f0" {...S} /><rect x="15" y="22" width="10" height="8" rx="1" fill="#fff" opacity=".85" /></>,
    CANISTER: <><path d="M9 14h18l4 4v17a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill={c} {...S} /><path d="M12 14v-4a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3v4" fill="none" {...S} /><rect x="22" y="9" width="5" height="5" fill="#e2e8f0" {...S} /><rect x="13" y="21" width="14" height="10" rx="1" fill="#fff" opacity=".85" /></>,
    BUCKET: <><path d="M8 13h24l-3 23a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill={c} {...S} /><rect x="7" y="10" width="26" height="4" rx="1.5" fill="#e2e8f0" {...S} /><rect x="14" y="21" width="12" height="9" rx="1" fill="#fff" opacity=".85" /></>,
    SACK: <><path d="M11 9l-2 4v21a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3V13l-2-4z" fill="#d6c7a1" {...S} /><path d="M11 9h18l2 4H9z" fill="#b9a67a" {...S} /><rect x="14" y="19" width="12" height="9" rx="1" fill={c} opacity=".9" /></>,
  };
  return <Svg size={size} label={kind}>{body[kind]}</Svg>;
}
export type GearIconKind = 'SQUEEGEE' | 'SCRAPER' | 'BLADES' | 'MOPHEAD' | 'CLOTH' | 'BELT' | 'RESIN' | 'TDS' | 'BUCKET' | 'DBUCKET' | 'CART' | 'MOP' | 'BROOM' | 'LADDER' | 'PSA' | 'TBAR' | 'GENERIC';
/** Inventar-Symbole; `color` für Tücher (ROT/BLAU/GRUEN/GELB). */
export function GearIcon({ kind, color, size = 34 }: { kind: GearIconKind; color?: string; size?: number }) {
  const cc = CLOTH_COL[color ?? ''] ?? '#e2e8f0';
  const m: Record<GearIconKind, ReactElement> = {
    SQUEEGEE: <><rect x="6" y="9" width="28" height="6" rx="2" fill="#64748b" {...S} /><rect x="6" y="15" width="28" height="3" fill="#0f172a" /><rect x="18" y="18" width="4" height="18" rx="2" fill="#94a3b8" {...S} /></>,
    SCRAPER: <><path d="M5 12h22l3 5-3 5H5z" fill="#cbd5e1" {...S} /><rect x="27" y="15" width="11" height="4" rx="2" fill="#f59e0b" {...S} /></>,
    BLADES: <><rect x="8" y="10" width="24" height="5" fill="#cbd5e1" {...S} /><rect x="8" y="17" width="24" height="5" fill="#e2e8f0" {...S} /><rect x="8" y="24" width="24" height="5" fill="#cbd5e1" {...S} /><rect x="6" y="8" width="28" height="23" rx="2" fill="none" stroke="#f59e0b" strokeWidth="1.5" /></>,
    MOPHEAD: <><rect x="10" y="8" width="20" height="6" rx="2" fill="#94a3b8" {...S} /><path d="M11 14v20m4-20v22m4-22v23m4-23v22m4-22v20" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" /></>,
    CLOTH: <><path d="M7 12l22-3 5 20-22 4z" fill={cc} {...S} /><path d="M12 17l16-2M13 22l16-2M14 27l14-2" stroke="#fff" strokeOpacity=".5" strokeWidth="1" /></>,
    BELT: <><rect x="4" y="22" width="32" height="5" rx="2" fill="#78350f" {...S} /><rect x="17" y="20" width="6" height="9" rx="1" fill="#facc15" {...S} /><path d="M26 22l3-12 4 1-1 11z" fill="#475569" {...S} /><path d="M28 10l2-4m2 5l3-3" stroke="#cbd5e1" strokeWidth="1.6" /></>,
    RESIN: <><path d="M10 12h20v22a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2z" fill="#0ea5e9" {...S} /><rect x="9" y="8" width="22" height="5" rx="1.5" fill="#e2e8f0" {...S} /><path d="M14 20h12M14 25h12" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" /></>,
    TDS: <><rect x="14" y="4" width="12" height="32" rx="4" fill="#334155" {...S} /><rect x="16.5" y="9" width="7" height="6" rx="1" fill="#22d3ee" /><circle cx="20" cy="23" r="2.2" fill="#e2e8f0" /><rect x="18.5" y="35" width="3" height="4" fill="#94a3b8" /></>,
    BUCKET: <><path d="M9 14h22l-3 21a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z" fill="#f59e0b" {...S} /><path d="M9 14c3-9 19-9 22 0" fill="none" stroke="#94a3b8" strokeWidth="2" /><rect x="8" y="12" width="24" height="4" rx="1.5" fill="#fbbf24" {...S} /></>,
    DBUCKET: <><path d="M3 18h16l-2 17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#3b82f6" {...S} /><path d="M21 18h16l-2 17a2 2 0 0 1-2 2H25a2 2 0 0 1-2-2z" fill="#ef4444" {...S} /><rect x="2" y="16" width="18" height="3" rx="1" fill="#93c5fd" {...S} /><rect x="20" y="16" width="18" height="3" rx="1" fill="#fca5a5" {...S} /><path d="M20 16V6l8-2" fill="none" stroke="#94a3b8" strokeWidth="2" /></>,
    CART: <><path d="M4 8h5l3 17h20l3-12H11" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinejoin="round" /><rect x="13" y="13" width="18" height="9" rx="1.5" fill="#3b82f6" {...S} /><circle cx="15" cy="31" r="3" fill="#0f172a" /><circle cx="29" cy="31" r="3" fill="#0f172a" /></>,
    MOP: <><path d="M26 3L20 24" stroke="#a16207" strokeWidth="3" strokeLinecap="round" /><rect x="11" y="24" width="18" height="5" rx="2" fill="#94a3b8" {...S} /><path d="M12 29v8m4-8v9m4-9v9m4-9v9m3-9v7" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" /></>,
    BROOM: <><path d="M29 3L21 22" stroke="#a16207" strokeWidth="3" strokeLinecap="round" /><path d="M14 22h14l4 15H10z" fill="#ca8a04" {...S} /><path d="M15 28l-2 9m6-9l-1 9m6-9l1 9m5-9l2 9" stroke="#78350f" strokeWidth="1" /></>,
    LADDER: <><path d="M12 4l-4 33M28 4l4 33" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" /><path d="M11 12h18M10 20h20M9 28h22" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" /></>,
    PSA: <><rect x="6" y="14" width="28" height="22" rx="3" fill="#dc2626" {...S} /><path d="M15 14v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4" fill="none" {...S} /><path d="M20 19v12M14 25h12" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /></>,
    TBAR: <><rect x="6" y="6" width="28" height="5" rx="2.5" fill="#94a3b8" {...S} /><rect x="18" y="2" width="4" height="6" rx="1.5" fill="#64748b" /><rect x="6" y="12" width="28" height="14" rx="7" fill="#fde68a" {...S} /><path d="M10 16v6m4-6v6m4-6v6m4-6v6m4-6v6" stroke="#d97706" strokeWidth="1.2" strokeLinecap="round" /><path d="M20 26v10" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" /></>,
    GENERIC: <><rect x="8" y="10" width="24" height="24" rx="4" fill="#475569" {...S} /><path d="M14 22l5 5 8-10" stroke="#e2e8f0" strokeWidth="2.6" fill="none" strokeLinecap="round" /></>,
  };
  return <Svg size={size} label={kind}>{m[kind]}</Svg>;
}
/** Runde Maschinen-Pads in passender Farbe. */
export function PadIcon({ color, size = 34 }: { color: string; size?: number }) {
  const c = PAD_COL[color] ?? '#e2e8f0'; const dia = color === 'DIAMANT';
  return (<Svg size={size} label={`Pad ${color}`}><circle cx="20" cy="20" r="16" fill={c} {...S} /><circle cx="20" cy="20" r="6" fill="#0f172a" opacity=".35" />
    {dia ? <path d="M20 8l5 6-5 8-5-8z" fill="#e0f2fe" stroke="#475569" strokeWidth="1" /> : <path d="M20 6v6m0 16v6M6 20h6m16 0h6" stroke="#0f172a" strokeOpacity=".25" strokeWidth="1.6" />}</Svg>);
}
export type ApplianceKind = 'SCRUBBER' | 'VACUUM' | 'PRESSURE' | 'EXTRACTOR' | 'POLISHER' | 'STEAM' | 'GENERIC';
export function ApplianceIcon({ kind, size = 34 }: { kind: ApplianceKind; size?: number }) {
  const m: Record<ApplianceKind, ReactElement> = {
    SCRUBBER: <><rect x="8" y="12" width="24" height="16" rx="4" fill="#0ea5e9" {...S} /><path d="M28 12l4-8h4" fill="none" stroke="#94a3b8" strokeWidth="2.4" /><rect x="6" y="28" width="26" height="4" rx="2" fill="#1e293b" {...S} /><circle cx="12" cy="35" r="3" fill="#0f172a" /><circle cx="28" cy="35" r="3" fill="#0f172a" /></>,
    VACUUM: <><path d="M8 20a12 12 0 0 1 24 0v8H8z" fill="#ef4444" {...S} /><rect x="16" y="6" width="8" height="8" rx="2" fill="#94a3b8" {...S} /><circle cx="14" cy="33" r="3.2" fill="#0f172a" /><circle cx="28" cy="33" r="3.2" fill="#0f172a" /></>,
    PRESSURE: <><rect x="6" y="14" width="18" height="18" rx="3" fill="#f59e0b" {...S} /><path d="M24 20h8l4-8" fill="none" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" /><path d="M32 8l4 2m-3 2l5 1" stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="35" r="3" fill="#0f172a" /></>,
    EXTRACTOR: <><rect x="8" y="12" width="24" height="18" rx="3" fill="#22c55e" {...S} /><rect x="12" y="8" width="16" height="5" rx="1.5" fill="#e2e8f0" {...S} /><path d="M32 22l5 10" stroke="#94a3b8" strokeWidth="2.4" /><circle cx="14" cy="34" r="3" fill="#0f172a" /><circle cx="28" cy="34" r="3" fill="#0f172a" /></>,
    POLISHER: <><path d="M20 3v20" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" /><rect x="14" y="18" width="12" height="8" rx="2" fill="#a855f7" {...S} /><ellipse cx="20" cy="33" rx="14" ry="4" fill="#e2e8f0" {...S} /></>,
    STEAM: <><rect x="8" y="16" width="20" height="18" rx="4" fill="#f43f5e" {...S} /><path d="M28 22c6 0 8 4 8 10" fill="none" stroke="#94a3b8" strokeWidth="2.4" /><path d="M14 12c-2-2 2-3 0-6m6 6c-2-2 2-3 0-6" fill="none" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" /></>,
    GENERIC: <><rect x="8" y="12" width="24" height="20" rx="4" fill="#64748b" {...S} /><circle cx="20" cy="22" r="5" fill="#e2e8f0" /></>,
  };
  return <Svg size={size} label={kind}>{m[kind]}</Svg>;
}
export type CarKind = 'VAN' | 'CARGO' | 'PICKUP' | 'TRANSPORTER' | 'KOMBI';
export function CarIcon({ kind, size = 34 }: { kind: CarKind; size?: number }) {
  const w = <><circle cx="11" cy="31" r="3.6" fill="#0f172a" /><circle cx="29" cy="31" r="3.6" fill="#0f172a" /></>;
  const m: Record<CarKind, ReactElement> = {
    KOMBI: <><path d="M3 27l3-9 7-4h14l6 6 4 1v6z" fill="#3b82f6" {...S} /><path d="M13 16h12l4 5H10z" fill="#bae6fd" /></>,
    VAN: <><path d="M3 27V14h20l6 6h8v7z" fill="#22c55e" {...S} /><path d="M24 16l4 4h-4z" fill="#bae6fd" /></>,
    CARGO: <><path d="M3 27V9h22v6h6l6 6v6z" fill="#f59e0b" {...S} /><rect x="27" y="17" width="5" height="4" fill="#bae6fd" /></>,
    PICKUP: <><path d="M3 27v-8h18v-6h8l7 7v7z" fill="#ef4444" {...S} /><rect x="3" y="18" width="14" height="3" fill="#7f1d1d" /></>,
    TRANSPORTER: <><path d="M2 27V8h24l3 6h8v13z" fill="#8b5cf6" {...S} /><path d="M2 27h14" stroke="#e2e8f0" strokeWidth="3" /></>,
  };
  return <Svg size={size} label={kind}><>{m[kind]}{w}</></Svg>;
}
export type ChannelKey = 'DROGERIE' | 'BAUMARKT' | 'B2B_ONLINE' | 'FACHGROSS' | 'SPEZIAL' | 'GROSSMARKT';
const CH_META: Record<ChannelKey, [string, string]> = { DROGERIE: ['Drogerie', 'bg-pink-900/60 text-pink-200 ring-pink-500/50'], BAUMARKT: ['Baumarkt', 'bg-amber-900/60 text-amber-200 ring-amber-500/50'], B2B_ONLINE: ['B2B-Online', 'bg-sky-900/60 text-sky-200 ring-sky-500/50'], FACHGROSS: ['Fachhandel', 'bg-emerald-900/60 text-emerald-200 ring-emerald-500/50'], SPEZIAL: ['Spezialchemie', 'bg-violet-900/60 text-violet-200 ring-violet-500/50'], GROSSMARKT: ['Großmarkt', 'bg-slate-700 text-slate-100 ring-slate-500/50'] };
/** Einkaufskanal als Text-Badge (statt Emoji). */
export function ChannelBadge({ ch, label }: { ch: ChannelKey; label: string }) {
  return <span className={`inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[0.625rem] font-medium ring-1 ${CH_META[ch][1]}`} data-testid={`ch-${ch}`}>{label}</span>;
}
export const channelName = (ch: ChannelKey): string => CH_META[ch][0];
/** Gear-Produkt → Icon (nach Kategorie/Name). */
export function gearKindOf(cat: string, name: string): GearIconKind {
  const n = name.toLowerCase();
  if (/abzieher|gummilippe/.test(n)) return 'SQUEEGEE'; if (/klingen/.test(n)) return 'BLADES'; if (/schaber|scraper|spachtel/.test(n)) return 'SCRAPER';
  if (/leiter/.test(n)) return 'LADDER'; if (/doppel/.test(n)) return 'DBUCKET'; if (/eimer/.test(n)) return 'BUCKET'; if (/wagen|trolley/.test(n)) return 'CART';
  if (/besen|kehr|schaufel/.test(n)) return 'BROOM'; if (/mopp|wischbezug|wischgestell/.test(n)) return /bezug|kopf/.test(n) ? 'MOPHEAD' : 'MOP';
  if (/tuch|tücher|lappen|mikro/.test(n) || cat === 'CLOTH') return 'CLOTH'; if (/gürtel|köcher|holster/.test(n)) return 'BELT'; if (/harz/.test(n)) return 'RESIN'; if (/tds|leitwert|messgerät/.test(n)) return 'TDS';
  if (/psa|handschuh|schutz|kit/.test(n) || cat === 'PSA') return 'PSA'; return 'GENERIC';
}
/** Maschinen-Kategorie → Geräte-Silhouette. */
export const applianceKindOf = (cat: string): ApplianceKind => ({ VACUUM: 'VACUUM', SCRUBBER: 'SCRUBBER', EXTRACTOR: 'EXTRACTOR', WET_DRY: 'VACUUM', STEAM: 'STEAM', PRESSURE_WASHER: 'PRESSURE', HOT_PRESSURE: 'PRESSURE', POLISHER: 'POLISHER' } as Record<string, ApplianceKind>)[cat] ?? 'GENERIC';
