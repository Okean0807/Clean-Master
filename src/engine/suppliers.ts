import { realStock } from './chemCompat';
import { outpostBonus } from './outposts';
/**
 * v1.8 Lieferanten-Markt: Hersteller von Profi-Chemie und Reinigungstechnik entwickeln sich weiter, konkurrieren und kooperieren.
 * Neue Rezeptur-Generationen (weniger Verbrauch) und neue Geräte-Modelle (schneller, leiser) erscheinen im Spielverlauf;
 * Preise schwanken, einzelne Positionen sind zeitweise knapp, Exklusiv-Angebote binden an einen Hersteller.
 * Wöchentlicher Takt (`suppliersWeekly`), Angebote als Nachrichten (B2B). Reine Funktionen auf einer Kopie.
 */
import { tierUse, type MarketState } from './marketFx';
import type { ChemicalBrandId, MachineItem } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID, CHEMICAL_CATALOG, MACHINE_CATALOG } from '../data/catalog';
import { postMessage, type Message } from './commsCore';
import { book } from './ledger';
import { clamp, pick, randInt, type Rng } from './rng';
import { isClosed, supplierFactor } from './livingSuppliers';

export type SupplierKind = 'CHEM' | 'MACHINE';
/** v1.37: lesbare Markennamen (statt IDs wie DREITURM_CLASSIC). */
const MACHINE_BRAND_NAMES: Record<string, string> = { KERCHER: 'Kerscher', SPRUTZ_EX: 'Sprutz-Ex', NILSFISK: 'Nilsfisk', HAKO_MAT: 'Hako-Mat', TASKI_PRO: 'Taski Pro', NUMMY: 'Nummy', UNGAR: 'Ungar', VERMOP: 'Vermop', DRYMASTER: 'DryMaster', CHEMOFORCE: 'ChemoForce', SCHNUR_TECH: 'Dr. Schnur' };
const CHEM_BRAND_NAMES: Record<string, string> = { DREITURM_CLASSIC: 'Dreiturm Classic', TANA_GREEN: 'Tana Green', CHEMO_FORCE: 'Chemo Force', DIVERSEY_MAX: 'Diversey Max' };
export const brandLabel = (id: string): string => MACHINE_BRAND_NAMES[id] ?? CHEM_BRAND_NAMES[id] ?? CHEMICAL_BY_ID[id as ChemicalBrandId]?.name ?? id.toLowerCase().split('_').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ');
export interface SupplierFirm { id: string; name: string; kind: SupplierKind; brands: string[]; innovation: number; health: number; partner?: string; since: number }
export interface Release { id: string; day: number; kind: SupplierKind; baseId: string; firmId: string; name: string; gen: number; note: string }
export interface SupplierNews { day: number; icon: string; text: string }
export interface ExclusiveDeal { firmId: string; until: number; discount: number }
export interface SupplierState {
  firms: SupplierFirm[]; priceIdx: Record<string, number>; shortage: Record<string, number>; releases: Release[];
  machines: MachineItem[]; chemGen: Record<string, number>; exclusive: ExclusiveDeal | null; news: SupplierNews[]; lastDeal: number;
}
export const MAX_CHEM_GEN = 3;
export const GEN_CHEM_SAVING = 0.08; // −8 % Verbrauch je Generation
export const EXCLUSIVE_OTHER_SURCHARGE = 0.1;

const FIRMS0: Omit<SupplierFirm, 'innovation' | 'health' | 'since'>[] = [
  { id: 'sf_kiehl', name: 'Kiehl-Werke AG', kind: 'CHEM', brands: ['KIEFER', 'DREITURM_CLASSIC', 'BLITZCLEAN'] },
  { id: 'sf_schnell', name: 'Dr. Schnell Chemie', kind: 'CHEM', brands: ['DR_SCHNUR', 'CHEMO_FORCE', 'BUZIL_PRO'] },
  { id: 'sf_frosch', name: 'Frosch & EcoLab Gruppe', kind: 'CHEM', brands: ['OEKOFROSCH', 'TANA_GREEN', 'ECOLAB_MED'] },
  { id: 'sf_diversity', name: 'Diversity Industrial', kind: 'CHEM', brands: ['DIVERSEY_MAX'] },
  { id: 'sf_kerscher', name: 'Kerscher Technik', kind: 'MACHINE', brands: ['KERCHER', 'SPRUTZ_EX'] },
  { id: 'sf_nilsfisk', name: 'Nilsfisk-Hako Maschinen', kind: 'MACHINE', brands: ['NILSFISK', 'HAKO_MAT'] },
  { id: 'sf_taski', name: 'Taski & Nummy Systems', kind: 'MACHINE', brands: ['TASKI_PRO', 'NUMMY'] },
  { id: 'sf_ungar', name: 'Ungar-Vermop Gerätebau', kind: 'MACHINE', brands: ['UNGAR', 'VERMOP'] },
];
export const initialSuppliers = (): SupplierState => ({
  firms: FIRMS0.map((f, i) => ({ ...f, innovation: 10 + i * 6, health: 70, since: 0 })), priceIdx: {}, shortage: {}, releases: [], machines: [], chemGen: {}, exclusive: null, news: [], lastDeal: -99,
});
export const suppliersOf = (s: Pick<GameData, 'suppliers'>): SupplierState => s.suppliers ?? initialSuppliers();
const MACHINE_BASE_BRAND = (m: MachineItem) => m.brand as string;

export const chemGenOf = (s: Pick<GameData, 'suppliers'>, brandId: string) => suppliersOf(s).chemGen[brandId] ?? 0;
/** Verbrauchsfaktor durch bessere Rezeptur (Generationen). */
export const chemUseFactor = (s: Pick<GameData, 'suppliers'> | undefined, brandId: string) => (s ? (1 - GEN_CHEM_SAVING * chemGenOf(s, brandId)) * tierUse(s as { bazaar?: MarketState }, brandId) : 1); // v1.54: × Preisstufe der Charge

export const allMachines = (s: Pick<GameData, 'suppliers'>): MachineItem[] => [...MACHINE_CATALOG, ...suppliersOf(s).machines];
export const machineById = (s: Pick<GameData, 'suppliers'>, id: string) => allMachines(s).find((m) => m.id === id);

/** Preis-Multiplikator (Marktindex × Exklusiv-Rabatt/Aufschlag). */
export function priceFactor(s: Pick<GameData, 'suppliers' | 'day'>, id: string, brandKey: string): number {
  const st = suppliersOf(s); let f = st.priceIdx[id] ?? 1;
  if (st.exclusive && st.exclusive.until > s.day) {
    const firm = st.firms.find((x) => x.id === st.exclusive!.firmId);
    const ownKind = firm?.kind; const mine = firm?.brands.includes(brandKey);
    const kindOfBrand = st.firms.find((x) => x.brands.includes(brandKey))?.kind;
    if (mine) f *= 1 - st.exclusive.discount; else if (kindOfBrand === ownKind) f *= 1 + EXCLUSIVE_OTHER_SURCHARGE;
  }
  return Math.round(f * 1000) / 1000;
}
export const isShort = (s: Pick<GameData, 'suppliers' | 'day'>, id: string) => (suppliersOf(s).shortage[id] ?? 0) > s.day;
export const chemPrice10L = (s: Pick<GameData, 'suppliers' | 'day' | 'liveSuppliers' | 'macroEconomy'>, brandId: string) => { const b = CHEMICAL_CATALOG.find((c) => c.id === brandId); return b ? Math.round(b.pricePer10L * (s.macroEconomy?.matIndex ?? 1) * priceFactor(s, brandId, brandId) * supplierFactor(s, 'CHEMICAL', brandId) * 100) / 100 : 0; };
/** v1.44: Liste ohne Anbieter-Aktion (für durchgestrichene Preise). */
export const chemListPrice10L = (s: Pick<GameData, 'suppliers' | 'day'>, brandId: string) => { const b = CHEMICAL_CATALOG.find((c) => c.id === brandId); return b ? Math.round(b.pricePer10L * priceFactor(s, brandId, brandId) * 100) / 100 : 0; };
export const chemClosed = (s: Pick<GameData, 'liveSuppliers'>, brandId: string) => isClosed(s, 'CHEMICAL', brandId);
export const machineClosed = (s: Pick<GameData, 'suppliers' | 'liveSuppliers'>, id: string) => { const m = machineById(s, id); return !!m && isClosed(s, 'MACHINE', m.brand as string); };
export const machinePrice = (s: Pick<GameData, 'suppliers' | 'day' | 'liveSuppliers'>, id: string) => { const m = machineById(s, id); return m ? Math.round(m.price * priceFactor(s, id.replace(/^new_/, '').replace(/_g\d+$/, ''), MACHINE_BASE_BRAND(m)) * supplierFactor(s, 'MACHINE', m.brand as string)) : 0; };
export const machineListPrice = (s: Pick<GameData, 'suppliers' | 'day'>, id: string) => { const m = machineById(s, id); return m ? Math.round(m.price * priceFactor(s, id.replace(/^new_/, '').replace(/_g\d+$/, ''), MACHINE_BASE_BRAND(m))) : 0; };

function news(st: SupplierState, day: number, icon: string, text: string) { st.news = [{ day, icon, text }, ...st.news].slice(0, 12); }

/** Neue Geräte-Generation aus einem Katalog-Gerät. */
export function nextGenMachine(base: MachineItem, gen: number): MachineItem {
  return {
    ...base, id: `new_${base.id}_g${gen}`, name: `${base.name} ${gen + 1}.0`, price: Math.round(base.price * (1 + 0.18 * gen)), speedFactor: Math.round(base.speedFactor * (1 + 0.1 * gen) * 100) / 100,
    noiseDb: Math.max(0, Math.round(base.noiseDb - 4 * gen)), weightKg: Math.round(base.weightKg * (1 - 0.06 * gen) * 10) / 10, batteryMinutes: base.batteryMinutes ? Math.round(base.batteryMinutes * (1 + 0.15 * gen)) : 0,
    maintenanceCostMonthly: Math.max(1, Math.round(base.maintenanceCostMonthly * (1 - 0.08 * gen))), condition: 100, brokenDown: false,
    description: `${base.description} · Neue Generation ${gen + 1}: schneller, leiser, leichter.`,
  };
}
const MACHINE_BASES = MACHINE_CATALOG.filter((m) => m.machineClass !== 'MANUAL');

export function suppliersWeekly(s: GameData, r: Rng) {
  const st = s.suppliers = s.suppliers ?? initialSuppliers();
  const ids = [...CHEMICAL_CATALOG.map((c) => c.id as string), ...MACHINE_CATALOG.map((m) => m.id)];
  // Preise: Random Walk mit Rückzug zur Mitte
  for (const id of ids) { const cur = st.priceIdx[id] ?? 1; st.priceIdx[id] = Math.round(clamp(cur + (1 - cur) * 0.12 + (r() - 0.5) * 0.06, 0.82, 1.35) * 1000) / 1000; }
  for (const f of st.firms) { f.health = clamp(f.health + (r() - 0.5) * 8 + (70 - f.health) * 0.05, 25, 100); }
  // Preiskampf / Kooperation zwischen Herstellern
  if (r() < 0.12) {
    const kind: SupplierKind = r() < 0.5 ? 'CHEM' : 'MACHINE'; const group = st.firms.filter((f) => f.kind === kind); const a = pick(r, group); const b = pick(r, group.filter((x) => x.id !== a.id));
    if (r() < 0.5) { a.partner = b.id; b.partner = a.id; for (const br of [...a.brands, ...b.brands]) for (const id of ids) if (id === br) st.priceIdx[id] = Math.max(0.82, (st.priceIdx[id] ?? 1) * 0.94); news(st, s.day, '🤝', `${a.name} und ${b.name} kooperieren – Einkaufspreise sinken leicht.`); }
    else { for (const id of ids) if (a.brands.includes(id)) st.priceIdx[id] = Math.max(0.82, (st.priceIdx[id] ?? 1) * 0.9); news(st, s.day, '⚔️', `Preiskampf: ${a.name} senkt Preise gegen ${b.name}.`); }
  }
  // Knappheit
  if (r() < 0.14) {
    const id = pick(r, ids); st.shortage[id] = s.day + randInt(r, 10, 21);
    const name = CHEMICAL_CATALOG.find((c) => c.id === id)?.name ?? MACHINE_CATALOG.find((m) => m.id === id)?.name ?? id;
    news(st, s.day, '📦', `Lieferengpass: „${name}“ ist knapp – vorerst nicht lieferbar.`); st.priceIdx[id] = Math.min(1.35, (st.priceIdx[id] ?? 1) * 1.1);
  }
  for (const [id, until] of Object.entries(st.shortage)) if (until <= s.day) delete st.shortage[id];
  // Innovation → Release
  for (const f of st.firms) {
    f.innovation += (2.4 + r() * 3.4) * (f.health / 70);
    if (f.innovation < 100 || s.day < 21) continue;
    f.innovation = r() * 15;
    if (f.kind === 'CHEM') {
      const open = f.brands.filter((b) => (st.chemGen[b] ?? 0) < MAX_CHEM_GEN); if (!open.length) continue;
      const brand = pick(r, open); const gen = (st.chemGen[brand] ?? 0) + 1; st.chemGen[brand] = gen; const nm = CHEMICAL_CATALOG.find((c) => c.id === brand)?.name ?? brand;
      const rel: Release = { id: `rel_${s.day}_${brand}`, day: s.day, kind: 'CHEM', baseId: brand, firmId: f.id, name: `${nm} – Rezeptur Gen ${gen}`, gen, note: `Konzentrat-Optimierung: −${Math.round(GEN_CHEM_SAVING * 100)} % Verbrauch je Generation (jetzt −${Math.round(GEN_CHEM_SAVING * gen * 100)} %).` };
      st.releases = [rel, ...st.releases].slice(0, 20); news(st, s.day, '🧪', `${f.name}: neue Rezeptur für ${nm} (Gen ${gen}) – ${rel.note}`);
    } else {
      const bases = MACHINE_BASES.filter((m) => f.brands.includes(m.brand)); if (!bases.length) continue;
      const base = pick(r, bases); const have = st.machines.filter((m) => m.id.startsWith(`new_${base.id}_g`)).length; if (have >= 2) continue;
      const gen = have + 1; const m = nextGenMachine(base, gen); st.machines.push(m);
      const rel: Release = { id: `rel_${s.day}_${base.id}`, day: s.day, kind: 'MACHINE', baseId: base.id, firmId: f.id, name: m.name, gen, note: `Tempo ×${m.speedFactor}, ${m.noiseDb} dB, ${m.weightKg} kg.` };
      st.releases = [rel, ...st.releases].slice(0, 20); news(st, s.day, '⚙️', `${f.name} stellt „${m.name}“ vor – ${rel.note}`);
    }
  }
  // Exklusiv-Angebot an den Spieler
  if (s.day >= 28 && s.day - st.lastDeal >= 35 && !st.exclusive && r() < 0.2 && !s.comms.inbox.some((m) => m.kind === 'SUP_DEAL')) {
    const f = pick(r, st.firms.filter((x) => x.kind === 'CHEM'));
    const disc = 0.1 + r() * 0.05;
    const msg = postMessage(s, r, { channel: 'B2B', kind: 'SUP_DEAL', icon: '🏭', from: f.name, title: 'Exklusiv-Liefervertrag', text: `${f.name} bietet −${Math.round(disc * 100)} % auf alle eigenen Marken für 8 Wochen – wenn du bei Konkurrenz-Marken ${Math.round(EXCLUSIVE_OTHER_SURCHARGE * 100)} % Aufschlag zahlst (Bindung).`, actions: [{ id: 'sign', label: 'Unterschreiben', hint: `−${Math.round(disc * 100)} % ${f.name}, +10 % andere Chemie`, tone: 'neutral' }, { id: 'decline', label: 'Ablehnen', hint: 'freier Einkauf', tone: 'neutral' }], expiresDay: s.day + 5, firmId: f.id, data: { discount: Math.round(disc * 1000) / 10 }, go: 'store' });
    if (msg) st.lastDeal = s.day;
  }
  if (st.exclusive && st.exclusive.until <= s.day) { st.exclusive = null; news(st, s.day, '📄', 'Dein Exklusiv-Liefervertrag ist ausgelaufen.'); }
}

export function resolveSupplier(s: GameData, m: Message, action: string): { ok: boolean; message: string } {
  const st = s.suppliers = s.suppliers ?? initialSuppliers();
  if (action === 'sign') { st.exclusive = { firmId: m.firmId ?? '', until: s.day + 56, discount: Number(m.data?.discount ?? 10) / 100 }; return { ok: true, message: `Exklusiv-Vertrag mit ${m.from} bis Tag ${st.exclusive.until + 1}.` }; }
  return { ok: true, message: 'Abgelehnt – du kaufst weiter frei ein.' };
}


// ---------- v1.12: Mengenrabatt & Lagerkapazität (Chemie) ----------
export const BULK_TIERS = [{ packs: 3, pct: 0.04 }, { packs: 6, pct: 0.08 }, { packs: 10, pct: 0.12 }, { packs: 20, pct: 0.16 }] as const;
export const bulkPct = (packs: number): number => BULK_TIERS.reduce((a, t) => (packs >= t.packs ? t.pct : a), 0);
export const nextBulkTier = (packs: number) => BULK_TIERS.find((t) => t.packs > packs) ?? null;
/** Lagerkapazität für Chemie (Liter): Standort + Regale/Gefahrstoffschrank. */
export const CHEM_CAP: Record<string, number> = { HOMEOFFICE_GARAGE: 120, GEWERBE_BOX: 260, LAGERHALLE_BUERO: 600 };
export const chemStorageCap = (s: Pick<GameData, 'setup'> & Partial<Pick<GameData, 'outposts'>>): number => outpostBonus(s).chem + (CHEM_CAP[s.setup?.hqPremiseType ?? 'HOMEOFFICE_GARAGE'] ?? 80) + ((s.setup?.hqUpgrades ?? []).includes('SCHWERLASTREGALE') ? 60 : 0) + ((s.setup?.hqUpgrades ?? []).includes('GEFAHRSTOFF_DOSIER') ? 60 : 0);
export const chemStock = (s: Pick<GameData, 'chemicals'> & Partial<Pick<GameData, 'chemx'>>): number => s.chemx?.rpe ? realStock({ chemicals: s.chemicals, chemx: s.chemx }) : s.chemicals.reduce((a, c) => a + c.litersRemaining, 0);
export interface ChemOrder {
  packs: number; liters: number; unitBase: number; unit: number; pct: number; total: number; saved: number; netAfterVat: number;
  next: { packs: number; pct: number; unit: number } | null; stock: number; cap: number; room: number; fitsStorage: boolean; affordable: boolean; short: boolean; closed: boolean;
}
/** Bestellung einer Position: Stufenrabatt auf den aktuellen Marktpreis (Index 0,82–1,35, Exklusivvertrag, Engpass). */
export function chemOrder(s: GameData, brandId: string, packs: number): ChemOrder {
  const n = Math.max(1, Math.floor(packs)); const unitBase = chemPrice10L(s, brandId); const pct = bulkPct(n);
  const unit = Math.round(unitBase * (1 - pct) * 100) / 100; const total = Math.round(unit * n * 100) / 100; const saved = Math.round((unitBase * n - total) * 100) / 100;
  const nt = nextBulkTier(n); const stock = Math.round(chemStock(s) * 10) / 10; const cap = chemStorageCap(s); const room = Math.max(0, cap - stock);
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? total * 0.19 / 1.19 : 0;
  return { packs: n, liters: n * 10, unitBase, unit, pct, total, saved, netAfterVat: Math.round((total - vat) * 100) / 100, next: nt ? { packs: nt.packs, pct: nt.pct, unit: Math.round(unitBase * (1 - nt.pct) * 100) / 100 } : null, stock, cap, room, fitsStorage: n * 10 <= room + 1e-6, affordable: s.cash >= total, short: isShort(s, brandId), closed: chemClosed(s, brandId) };
}

// ---------- v1.13: Mengenrabatt Geräte ----------
export const MACHINE_TIERS = [{ qty: 2, pct: 0.05 }, { qty: 3, pct: 0.08 }, { qty: 5, pct: 0.12 }] as const;
export const machineBulkPct = (qty: number): number => MACHINE_TIERS.reduce((a, t) => (qty >= t.qty ? t.pct : a), 0);
export const nextMachineTier = (qty: number) => MACHINE_TIERS.find((t) => t.qty > qty) ?? null;
/** Stellplätze für Geräte (Standort + Schwerlastregale). */
export const MACHINE_SLOTS: Record<string, number> = { HOMEOFFICE_GARAGE: 3, GEWERBE_BOX: 8, LAGERHALLE_BUERO: 24 };
export const machineSlots = (s: Pick<GameData, 'setup'> & Partial<Pick<GameData, 'outposts'>>): number => outpostBonus(s).machines + (MACHINE_SLOTS[s.setup?.hqPremiseType ?? 'HOMEOFFICE_GARAGE'] ?? 3) + ((s.setup?.hqUpgrades ?? []).includes('SCHWERLASTREGALE') ? 2 : 0);
export interface MachineOrder {
  id: string; qty: number; unitBase: number; unit: number; pct: number; total: number; saved: number; netAfterVat: number;
  next: { qty: number; pct: number; unit: number } | null; slots: number; used: number; freeSlots: number; fitsSlots: boolean; affordable: boolean; short: boolean; closed: boolean; needsTransporter: boolean; hasTransporter: boolean;
}
/** Bestellung von `qty` Geräten desselben Modells: Stufenrabatt auf den aktuellen Herstellerpreis (Index, Engpass, Exklusivvertrag). */
export function machineOrder(s: GameData, id: string, qty: number): MachineOrder {
  const n = Math.max(1, Math.floor(qty)); const unitBase = machinePrice(s, id); const pct = machineBulkPct(n);
  const unit = Math.round(unitBase * (1 - pct)); const total = unit * n; const saved = unitBase * n - total;
  const nt = nextMachineTier(n); const m = machineById(s, id); const used = s.machines.length; const slots = machineSlots(s); const freeSlots = Math.max(0, slots - used);
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? total * 0.19 / 1.19 : 0;
  return { id, qty: n, unitBase, unit, pct, total, saved, netAfterVat: Math.round(total - vat), next: nt ? { qty: nt.qty, pct: nt.pct, unit: Math.round(unitBase * (1 - nt.pct)) } : null, slots, used, freeSlots, fitsSlots: n <= freeSlots, affordable: s.cash >= total, short: isShort(s, id), closed: machineClosed(s, id), needsTransporter: !!m?.requiresTransporter, hasTransporter: s.fleet.some((v) => v.canCarryHeavyMachines) };
}
