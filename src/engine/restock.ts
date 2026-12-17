/**
 * v1.52 Lager-Schwellen & Auto-Nachkauf: Mindestbestand je Chemie (Marke + pH) und je Tuchfarbe, optional automatische Nachbestellung
 * der Standard-Packung (10 L bzw. 1 Tuch-Packung des günstigsten Herstellers), solange die Kasse eine Reserve behält.
 * Gleiche Buchungswege wie der manuelle Einkauf (Journal `CHEMICALS`/`GEAR`, Sachaufwand, Bereichsbudget) – Journal = Kasse.
 */
import type { ChemicalBrandId, ClothColor, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { chemOrder, chemClosed, isShort } from './suppliers';
import { addSale } from './livingSuppliers';
import { book, supplyNote } from './ledger';
import { bossAllows } from './hardcore';
import { buyGear, gearOf, gearOrder, gearPackPrice, CLOTH_COLORS, countOf } from './gear';

export interface StockRules { auto: boolean; /** Mindestbestand in Litern, Schlüssel `Marke|pH` */ chem: Record<string, number>; /** Mindestbestand in Tüchern je Farbe */ cloth: Partial<Record<ClothColor, number>>; lastWarn?: number }
export const RESTOCK = { reserve: 300, maxPacks: 3, warnEvery: 7, clothPack: 1 };
export const ruleKey = (brand: string, ph: string): string => `${brand}|${ph}`;
export const rulesOf = (s: Pick<GameData, 'stockRules'>): StockRules => s.stockRules ?? { auto: false, chem: {}, cloth: {} };
type R = { ok: boolean; message: string };

/** Direktkauf Chemie (auch für „Direkt nachkaufen“ im Planer). */
export function buyChem(s: GameData, brandId: ChemicalBrandId, ph: PhGroup, packs: number, tag = ''): R & { cost: number } {
  const brand = CHEMICAL_BY_ID[brandId]; const n = Math.max(1, Math.floor(packs));
  if (!brand) return { ok: false, message: 'Unbekanntes Mittel.', cost: 0 };
  if (chemClosed(s, brandId)) return { ok: false, message: `${brand.name}: Der Anbieter ist insolvent – derzeit nicht bestellbar.`, cost: 0 };
  if (isShort(s, brandId)) return { ok: false, message: `${brand.name} ist derzeit nicht lieferbar (Lieferengpass).`, cost: 0 };
  const od = chemOrder(s, brandId, n); const g = bossAllows(s, od.total); if (!g.ok) return { ok: false, message: g.message, cost: 0 };
  if (!od.fitsStorage) return { ok: false, message: `Zu wenig Lagerplatz: ${od.room.toFixed(0)} L frei (Kapazität ${od.cap} L).`, cost: 0 };
  if (s.cash < od.total) return { ok: false, message: 'Nicht genug Geld.', cost: 0 };
  const liters = n * 10; const has = s.chemicals.some((c) => c.brandId === brandId && c.phGroup === ph);
  s.liveSuppliers = addSale(s.liveSuppliers, 'CHEMICAL', brandId, od.total); s.cash -= od.total; supplyNote(s, od.total);
  book(s, 'CHEMICALS', -od.total, `${tag}Chemie ${brand.name} ${n}×10 L${od.pct ? ` (−${Math.round(od.pct * 100)} % Mengenrabatt)` : ''}`);
  s.chemicals = has ? s.chemicals.map((c) => (c.brandId === brandId && c.phGroup === ph ? { ...c, litersRemaining: Math.round((c.litersRemaining + liters) * 100) / 100 } : c)) : [...s.chemicals, { brandId, phGroup: ph, litersRemaining: liters }];
  return { ok: true, message: `${liters} L ${brand.name} (${ph}) für ${od.total.toFixed(2).replace('.', ',')} € gekauft.`, cost: od.total };
}
/** Packungen, damit der Bedarf doppelt gedeckt ist (Ampel „OK“), mindestens 1. */
export function packsToCover(stock: number, need: number): number { return Math.max(1, Math.ceil((need * 2 - stock) / 10)); }
export interface QuickBuy { brandId: ChemicalBrandId; ph: PhGroup; packs: number; cost: number; canBuy: boolean; why?: string }
/** Vorschlag „Direkt nachkaufen“ für fehlende Chemie eines Einsatzes. */
export function quickChemBuy(s: GameData, brandId: ChemicalBrandId, ph: PhGroup, need: number, stock: number): QuickBuy {
  const packs = Math.min(10, packsToCover(stock, need)); const od = chemOrder(s, brandId, packs);
  const why = od.closed ? 'Anbieter insolvent' : od.short ? 'Lieferengpass' : !od.fitsStorage ? 'Lager voll' : !od.affordable ? 'Zu wenig Geld' : bossAllows(s, od.total).ok ? undefined : 'Bereichsbudget';
  return { brandId, ph, packs, cost: od.total, canBuy: !why, why };
}

const clothProduct = (s: GameData) => gearOf(s).products.filter((p) => p.cat === 'CLOTH' && !gearOf(s).banned?.[p.id]).sort((a, b) => gearPackPrice(s, a.id) - gearPackPrice(s, b.id))[0];
export function setRule(s: GameData, kind: 'chem' | 'cloth', key: string, min: number): R {
  if (!Number.isFinite(min) || min < 0 || min > 500) return { ok: false, message: 'Schwelle zwischen 0 und 500.' };
  const r = (s.stockRules ??= { auto: false, chem: {}, cloth: {} }); const v = Math.round(min * 10) / 10;
  if (kind === 'chem') { if (v > 0) r.chem[key] = v; else delete r.chem[key]; } else { if (v > 0) r.cloth[key as ClothColor] = Math.round(v); else delete r.cloth[key as ClothColor]; }
  return { ok: true, message: v > 0 ? `Schwelle ${v} ${kind === 'chem' ? 'L' : 'Stück'} gesetzt.` : 'Schwelle entfernt.' };
}
export function setAutoRestock(s: GameData, on: boolean): R { (s.stockRules ??= { auto: false, chem: {}, cloth: {} }).auto = on; return { ok: true, message: on ? 'Auto-Nachkauf aktiv – unter der Schwelle wird die Standard-Packung nachbestellt.' : 'Auto-Nachkauf aus.' }; }

/** Täglich: unter der Schwelle → Standard-Packung nachkaufen (Kasse behält Reserve). Gibt Anzahl der Käufe zurück. */
export function restockTick(s: GameData, log: (t: 'INFO' | 'WARNING', x: string) => void): number {
  const r = s.stockRules; if (!r?.auto) return 0; let bought = 0; const warn = (x: string) => { if (s.day - (r.lastWarn ?? -99) >= RESTOCK.warnEvery) { r.lastWarn = s.day; log('WARNING', x); } };
  for (const [key, min] of Object.entries(r.chem)) {
    const [brandId, ph] = key.split('|') as [ChemicalBrandId, PhGroup]; const brand = CHEMICAL_BY_ID[brandId]; if (!brand) continue;
    const stock = s.chemicals.find((c) => c.brandId === brandId && c.phGroup === ph)?.litersRemaining ?? 0; if (stock >= min) continue;
    let packs = 0; while (stock + packs * 10 < min && packs < RESTOCK.maxPacks) packs++; packs = Math.max(1, packs);
    const od = chemOrder(s, brandId, packs);
    if (s.cash - od.total < RESTOCK.reserve) { warn(`🛒 Auto-Nachkauf ${brand.name} (${ph}) übersprungen: Kasse reicht nicht (Reserve ${RESTOCK.reserve} €).`); continue; }
    const res = buyChem(s, brandId, ph, packs, 'Auto-Nachkauf: ');
    if (res.ok) { bought++; log('INFO', `🛒 Auto-Nachkauf: ${packs * 10} L ${brand.name} (${ph}) für ${res.cost.toFixed(2).replace('.', ',')} € – Bestand war ${stock.toFixed(1).replace('.', ',')} L (Schwelle ${min} L).`); } else warn(`🛒 Auto-Nachkauf ${brand.name} (${ph}) nicht möglich: ${res.message}`);
  }
  for (const col of CLOTH_COLORS) {
    const min = r.cloth[col]; if (!min) continue; const p = clothProduct(s); if (!p) continue; const have = countOf(s, p.id, col); if (have >= min) continue;
    const o = gearOrder(s, p.id, RESTOCK.clothPack);
    if (!o.ok) { warn(`🛒 Auto-Nachkauf Tücher ${col}: ${o.reason ?? 'nicht möglich'}`); continue; }
    if (s.cash - o.total < RESTOCK.reserve) { warn(`🛒 Auto-Nachkauf Tücher ${col} übersprungen: Kasse reicht nicht (Reserve ${RESTOCK.reserve} €).`); continue; }
    if (!bossAllows(s, o.total).ok) { warn(`🛒 Auto-Nachkauf Tücher ${col}: Bereichsbudget erschöpft.`); continue; }
    const res = buyGear(s, p.id, RESTOCK.clothPack, col, (cat, amount, label) => book(s, cat, amount, `Auto-Nachkauf: ${label}`));
    if (res.ok) { bought++; log('INFO', `🛒 Auto-Nachkauf: Tücher ${col} (${o.pieces} Stück) für ${o.total.toFixed(2).replace('.', ',')} € – Bestand war ${have} (Schwelle ${min}).`); } else warn(`🛒 Auto-Nachkauf Tücher ${col}: ${res.message}`);
  }
  return bought;
}
