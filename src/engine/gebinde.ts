/**
 * v1.65 Gebinde-Verwaltung (rein): Chemie wird in echten Gebinden geführt. `chemx.pk[Marke|pH]` merkt die gekauften Gebindegrößen;
 * die Zusammensetzung (volle Gebinde + angebrochenes) ergibt sich aus der echten Literzahl – Verbrauch zieht damit automatisch erst das
 * angebrochene Gebinde leer, dann wird das nächste geöffnet. Ohne Käufe ändert sich nichts (bot-neutral, Liter bleiben unverändert).
 */
import type { GameData } from '../types/state';
import { CHEM_PRODUCTS, LEGACY_PRODUCT, PRODUCT_BY_ID, packKind, type PackKind } from '../data/chemCatalog';
import { chemStorageCap } from './suppliers';
import { gearStorageCap, gearUsed } from './gear';
import { machineSlots } from './suppliers';

const r1 = (n: number): number => Math.round(n * 10) / 10;
export const stockKey = (brand: string, ph: string): string => `${brand}|${ph}`;
/** Übliche Gebindegröße für alte Bestände (v1.64-Zahlen ohne Gebinde): 10 l, sonst die häufigste Packung des typischen Produkts. */
export function defaultSize(brand: string, ph: string): number {
  const p = PRODUCT_BY_ID[LEGACY_PRODUCT[stockKey(brand, ph)] ?? ''] ?? CHEM_PRODUCTS.find((x) => x.serves === brand && x.ph === ph && !x.granulate);
  if (!p) return 10; const packs = p.offers.map((o) => o.pack); return packs.includes(10) ? 10 : packs.includes(5) ? 5 : packs.includes(1) ? 1 : (packs[0] ?? 10);
}
export const sizesOf = (s: Pick<GameData, 'chemx'>, brand: string, ph: string): number[] => {
  const l = s.chemx?.pk?.[stockKey(brand, ph)]; return l && l.length ? [...l].sort((a, b) => b - a) : [defaultSize(brand, ph)];
};
/** Gekaufte Gebindegröße merken (max. 3 verschiedene). */
export function noteSize(s: GameData, brand: string, ph: string, size: number): void {
  const x = (s.chemx ??= {}); const k = stockKey(brand, ph); const cur = x.pk?.[k] ?? []; if (cur.includes(size)) return;
  x.pk = { ...x.pk, [k]: [size, ...cur].slice(0, 3) };
}
export interface GebindeSet { real: number; parts: { size: number; n: number; kind: PackKind }[]; open?: { size: number; l: number; kind: PackKind }; containers: number }
/** Zerlegt `real` Liter in volle Gebinde (große Größen zuerst) und ein angebrochenes Gebinde der kleinsten Größe. */
export function gebindeOf(real: number, sizes: number[]): GebindeSet {
  const sz = [...sizes].sort((a, b) => b - a); let rem = Math.max(0, real); const parts: GebindeSet['parts'] = []; let open: GebindeSet['open'];
  sz.forEach((size, i) => {
    const last = i === sz.length - 1; const n = Math.floor(rem / size + 1e-9);
    if (n > 0) { parts.push({ size, n, kind: packKind(size, 'l') }); rem = r1(rem - n * size); }
    if (last && rem > 0.04) open = { size, l: r1(rem), kind: packKind(size, 'l') };
  });
  return { real: r1(real), parts, open, containers: parts.reduce((a, p) => a + p.n, 0) + (open ? 1 : 0) };
}
export const realOf = (s: Pick<GameData, 'chemx'>, brand: string, ph: string, std: number): number => r1(std * (s.chemx?.rpe?.[stockKey(brand, ph)] ?? 1));
export function gebindeFor(s: GameData, brand: string, ph: string, std: number): GebindeSet { return gebindeOf(realOf(s, brand, ph, std), sizesOf(s, brand, ph)); }
const num = (n: number): string => String(r1(n)).replace('.', ',');
/** „2 × 10 l Kanister + 1 × 10 l (9,9 l offen)“ – Texte deutsch, Anzeige per `tr()`. */
export function gebindeText(g: GebindeSet, label: (k: PackKind) => string): string {
  const a = g.parts.map((p) => `${p.n} × ${num(p.size)} l ${label(p.kind)}`); if (g.open) a.push(`1 × ${num(g.open.size)} l (${num(g.open.l)} l offen)`);
  return a.join(' + ') || '–';
}
/** Migration: alte Lagerzeilen ohne Gebindegrößen bekommen die übliche Größe (Liter unverändert). */
export function migrateGebinde(d: GameData): void {
  const x = (d.chemx ??= {}); const pk: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(x.pk ?? {})) if (Array.isArray(v)) { const l = v.filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0).slice(0, 3); if (l.length) pk[k] = l; }
  for (const c of d.chemicals) { const k = stockKey(c.brandId, c.phGroup); if (!pk[k]) pk[k] = [defaultSize(c.brandId, c.phGroup)]; }
  x.pk = pk;
}
/* ───────── Lager-Zonen (TRGS 510 / GefStoffV) ───────── */
export type Zone = 'CHEM' | 'GEAR' | 'TECH';
export const PREMISE_LABEL: Record<string, { name: string; m2: number }> = { HOMEOFFICE_GARAGE: { name: 'Garage/Keller', m2: 24 }, GEWERBE_BOX: { name: 'Gewerbe-Box', m2: 60 }, LAGERHALLE_BUERO: { name: 'Lagerhalle', m2: 180 } };
export interface ZoneInfo { base: string; m2: number; chem: { used: number; cap: number; containers: number; acid: number; alk: number }; gear: { used: number; cap: number }; tech: { used: number; cap: number } }
export function zoneInfo(s: GameData): ZoneInfo {
  const pr = PREMISE_LABEL[s.setup?.hqPremiseType ?? 'HOMEOFFICE_GARAGE'] ?? PREMISE_LABEL.HOMEOFFICE_GARAGE; let containers = 0; let acid = 0; let alk = 0;
  for (const c of s.chemicals) { const g = gebindeFor(s, c.brandId, c.phGroup, c.litersRemaining); containers += g.containers; if (c.phGroup === 'SAUER') acid += g.containers; if (c.phGroup === 'ALKALISCH') alk += g.containers; }
  const used = r1(s.chemicals.reduce((a, c) => a + realOf(s, c.brandId, c.phGroup, c.litersRemaining), 0));
  return { base: pr.name, m2: pr.m2, chem: { used, cap: chemStorageCap(s), containers, acid, alk }, gear: { used: gearUsed(s), cap: gearStorageCap(s) }, tech: { used: s.machines.length, cap: machineSlots(s) } };
}
