/**
 * v1.54 Großmarkt – Chemie-Katalog: 21 Produktgruppen × 4 Preisstufen (Budget / Standard / Profi / Premium-Öko).
 * Die Artikel liegen als eigene Schicht über dem Kern-Katalog (`CHEMICAL_CATALOG` bleibt unverändert): jede Gruppe „bedient“ eine
 * Basis-Marke (`serves`), gekaufte Liter gehen in das normale Chemie-Lager (Verbrauch, Passports, Mindestbestand funktionieren wie bisher).
 */
import type { ChemicalBrandId, PhGroup } from '../types/game';
import type { SeasonId } from '../engine/season';

export type Tier = 'BUDGET' | 'STANDARD' | 'PROFI' | 'OEKO';
export const TIERS: Tier[] = ['BUDGET', 'STANDARD', 'PROFI', 'OEKO'];
/** Tags für die spätere Spezialisierung (Etappe B) – sauber vergeben, hier nur Anzeige/Filter. */
export type MarketTag = 'RKI' | 'HACCP' | 'OEKO' | 'BAU' | 'GLAS' | 'SOLAR' | 'BODEN' | 'WINTER' | 'TATORT';
export const TIER_INFO: Record<Tier, { label: string; icon: string; use: number; q: number; complaint: number; hours: number; short: string }> = {
  BUDGET: { label: 'Budget', icon: '🪙', use: 1.35, q: -2, complaint: 1.15, hours: 1.03, short: 'billig pro Liter, braucht mehr (×1,35), Streifen/Beschwerden etwas häufiger' },
  STANDARD: { label: 'Standard', icon: '🧴', use: 1, q: 0, complaint: 1, hours: 1, short: 'Marktüblich – Referenz' },
  PROFI: { label: 'Profi', icon: '💼', use: 0.8, q: 1, complaint: 0.95, hours: 0.98, short: 'Konzentrat (×0,8), etwas schneller, weniger Beschwerden' },
  OEKO: { label: 'Premium / Öko', icon: '🌿', use: 0.7, q: 1.5, complaint: 0.9, hours: 1, short: 'Sparsamster Verbrauch (×0,7), Zertifikate, Qualitäts- und Rufbonus' },
};
export type ChemUnit = 'l' | 'Sack' | 'Set';
export interface ChemGroup {
  id: string; name: string; ph: string; phGroup: PhGroup; serves: ChemicalBrandId;
  /** Preisspanne je Einheit: Budget = min, Premium/Öko = max. */
  min: number; max: number; unit: ChemUnit;
  /** Verbrauch je 100 m² (Standard-Stufe) in Einheiten. */
  use100: number; tags: MarketTag[]; tiers?: Tier[]; shelfWeeks?: number; seasonal?: { season: SeasonId; pct: number; note: string }; note: string;
}
const G = (g: ChemGroup): ChemGroup => g;
export const CHEM_GROUPS: ChemGroup[] = [
  G({ id: 'allzweck', name: 'Allzweckreiniger', ph: 'pH 7–9', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 1.8, max: 16, unit: 'l', use100: 0.25, tags: [], note: 'Alltag für abwaschbare Flächen.' }),
  G({ id: 'wischpflege', name: 'Wischpflege', ph: 'pH 7–9', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 2.2, max: 15, unit: 'l', use100: 0.2, tags: ['BODEN'], note: 'Pflegefilm für Böden, spart Grundreinigungen.' }),
  G({ id: 'sanitaer', name: 'Sanitärreiniger täglich', ph: 'pH 1–3', phGroup: 'SAUER', serves: 'BUZIL_PRO', min: 2, max: 15, unit: 'l', use100: 0.3, tags: [], note: 'Kalk und Urinstein im Tagesgeschäft.' }),
  G({ id: 'sanitaer_grund', name: 'Sanitär-Grundreiniger / Urinsteinlöser', ph: 'pH 0–1', phGroup: 'SAUER', serves: 'BUZIL_PRO', min: 3, max: 22, unit: 'l', use100: 0.5, tags: [], note: 'Stark sauer – nur mit PSA, nie mit Chlor mischen.' }),
  G({ id: 'glas', name: 'Glas & Rahmen (inkl. Winter-Frostschutz)', ph: 'pH 7–9', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 1.6, max: 14, unit: 'l', use100: 0.15, tags: ['GLAS', 'WINTER'], seasonal: { season: 'WINTER', pct: 0.4, note: 'Frostschutz-Glasreiniger knapp' }, note: 'Streifenfrei; Winterware mit Frostschutz.' }),
  G({ id: 'fett', name: 'Industrie- & Fettlöser alkalisch', ph: 'pH 12–14', phGroup: 'ALKALISCH', serves: 'DR_SCHNUR', min: 2.2, max: 19, unit: 'l', use100: 0.4, tags: ['HACCP'], note: 'Küchen und Werkstatt; ab Profi mit HACCP-Konformität.' }),
  G({ id: 'grund', name: 'Grundreiniger / Stripper (inkl. pH 9 Linoleum)', ph: 'pH 9–13', phGroup: 'ALKALISCH', serves: 'CHEMO_FORCE', min: 3, max: 17, unit: 'l', use100: 1.2, tags: ['BODEN'], note: 'Entfernt alte Beschichtungen; Linoleum-Variante pH 9.' }),
  G({ id: 'beschichtung', name: 'Bodenbeschichtung (Polymer / PU-2K)', ph: 'pH 7–8', phGroup: 'NEUTRAL', serves: 'DIVERSEY_MAX', min: 6.5, max: 35, unit: 'l', use100: 1.6, tags: ['BODEN'], note: 'Schutzfilm; PU-2K hält Jahre.' }),
  G({ id: 'holz', name: 'Holz / Parkett / Stein / Kristallisator', ph: 'pH 6–9', phGroup: 'NEUTRAL', serves: 'DIVERSEY_MAX', min: 7, max: 55, unit: 'l', use100: 0.8, tags: ['BODEN'], note: 'Edle Böden – falsche Chemie macht Schäden.' }),
  G({ id: 'desinfektion', name: 'Flächendesinfektion VAH / RKI', ph: 'pH 6–8', phGroup: 'NEUTRAL', serves: 'ECOLAB_MED', min: 6.5, max: 34, unit: 'l', use100: 0.3, tags: ['RKI', 'HACCP'], tiers: ['STANDARD', 'PROFI', 'OEKO'], shelfWeeks: 26, note: 'Nur ab Standard (gelistet), begrenzte Haltbarkeit nach Anbruch.' }),
  G({ id: 'schnelldes', name: 'Schnelldesinfektion', ph: 'pH 6–8', phGroup: 'NEUTRAL', serves: 'ECOLAB_MED', min: 4, max: 24, unit: 'l', use100: 0.2, tags: ['RKI'], shelfWeeks: 30, note: 'Alkoholisch, trocknet rückstandsfrei.' }),
  G({ id: 'zement', name: 'Zementschleierentferner', ph: 'pH 0–2', phGroup: 'SAUER', serves: 'CHEMO_FORCE', min: 3.2, max: 18, unit: 'l', use100: 0.6, tags: ['BAU'], note: 'Bauendreinigung.' }),
  G({ id: 'teppich', name: 'Teppich- & Polsterreiniger', ph: 'pH 6–9', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 4.5, max: 38, unit: 'l', use100: 0.5, tags: ['BODEN'], note: 'Sprühextraktion und Shampoonierung.' }),
  G({ id: 'fleck', name: 'Fleckentferner-Set', ph: 'pH 5–10', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 6, max: 140, unit: 'Set', use100: 0.05, tags: ['TATORT'], note: 'Rot-/Kaffee-/Fett-/Tinten-Set für Spezialfälle.' }),
  G({ id: 'graffiti', name: 'Graffiti-Entferner & Anti-Graffiti', ph: 'pH 4–8', phGroup: 'NEUTRAL', serves: 'GRAFFITI_EX', min: 9, max: 55, unit: 'l', use100: 1, tags: ['BAU'], note: 'Entfernen und dauerhaft schützen.' }),
  G({ id: 'algen', name: 'Algen- / Moos- / Fassadenreiniger', ph: 'pH 8–11', phGroup: 'ALKALISCH', serves: 'DR_SCHNUR', min: 4, max: 30, unit: 'l', use100: 0.8, tags: ['SOLAR'], seasonal: { season: 'FRUEHLING', pct: 0.2, note: 'Fassadensaison' }, note: 'Fassade, Dach, Terrasse.' }),
  G({ id: 'solar', name: 'Solar- / PV-Reiniger', ph: 'pH 7–8', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 5, max: 32, unit: 'l', use100: 0.3, tags: ['SOLAR', 'GLAS'], seasonal: { season: 'FRUEHLING', pct: 0.2, note: 'PV-Saison' }, note: 'Rückstandsfrei, Reinwasser-tauglich.' }),
  G({ id: 'edelstahl', name: 'Edelstahl- & Metallreiniger', ph: 'pH 4–7', phGroup: 'SAUER', serves: 'KIEFER', min: 5, max: 35, unit: 'l', use100: 0.15, tags: ['HACCP'], note: 'Küchenflächen, Aufzüge, Handläufe.' }),
  G({ id: 'enzym', name: 'Enzym- / Geruchs- / Brandschadenreiniger', ph: 'pH 6–9', phGroup: 'NEUTRAL', serves: 'BIO_ENZYM', min: 6, max: 48, unit: 'l', use100: 0.4, tags: ['TATORT'], note: 'Geruch, Organik, Brandschaden.' }),
  G({ id: 'entschaeumer', name: 'Entschäumer', ph: 'pH 6–8', phGroup: 'NEUTRAL', serves: 'DIVERSEY_MAX', min: 4, max: 16, unit: 'l', use100: 0.02, tags: [], note: 'Schützt Saugmotoren und Tanksensoren der Scheuersauger (weniger Verschleiß).' }),
  G({ id: 'streusalz', name: 'Streusalz / Öko-Streugut (25-kg-Sack)', ph: '–', phGroup: 'NEUTRAL', serves: 'KIEFER', min: 5.5, max: 22, unit: 'Sack', use100: 0.32, tags: ['WINTER', 'OEKO'], seasonal: { season: 'WINTER', pct: 0.8, note: 'Streusalz im Winter knapp' }, note: 'Winterdienst; Öko-Streugut ohne Salz.' }),
];
export const CHEM_BY_GROUP: Record<string, ChemGroup> = Object.fromEntries(CHEM_GROUPS.map((g) => [g.id, g]));
/** Preisstufe → Anteil der Spanne (Budget 0 … Öko 1). */
const SPAN: Record<Tier, number> = { BUDGET: 0, STANDARD: 0.24, PROFI: 0.58, OEKO: 1 };
export interface PackOpt { qty: number; label: string; mult: number }
export const PACKS_L: PackOpt[] = [{ qty: 1, label: '1 l', mult: 1.18 }, { qty: 5, label: '5 l', mult: 1 }, { qty: 10, label: '10 l', mult: 0.94 }];
export const PACKS_ONE: PackOpt[] = [{ qty: 1, label: '1 Stück', mult: 1 }];
export interface MarketArticle {
  id: string; cat: 'CHEM' | 'TOOL' | 'PSA' | 'HYG' | 'MACHINE'; group: string; name: string; tier: Tier; /** Preis je Einheit (l / Sack / Stück) */ unitPrice: number; unit: string;
  packs: PackOpt[]; tags: MarketTag[]; eco?: boolean; note?: string;
}
export const chemArticleId = (group: string, tier: Tier) => `ch_${group}_${tier}`;
const round2 = (n: number) => Math.round(n * 100) / 100;
export function chemArticles(): MarketArticle[] {
  const out: MarketArticle[] = [];
  for (const g of CHEM_GROUPS) for (const t of g.tiers ?? TIERS) {
    out.push({ id: chemArticleId(g.id, t), cat: 'CHEM', group: g.id, name: `${g.name} · ${TIER_INFO[t].label}`, tier: t, unitPrice: round2(g.min + (g.max - g.min) * SPAN[t]), unit: g.unit, packs: g.unit === 'l' ? PACKS_L : PACKS_ONE, tags: t === 'OEKO' ? [...new Set<MarketTag>([...g.tags, 'OEKO'])] : g.tags, eco: t === 'OEKO', note: g.note });
  }
  return out;
}
/** Verbrauch je 100 m² und Kosten je 100 m² (Einheiten × Stufenfaktor × Preis). */
export const use100Of = (g: ChemGroup, t: Tier): number => round2(g.use100 * TIER_INFO[t].use * 1000) / 1000;
