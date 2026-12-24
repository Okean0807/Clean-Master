/**
 * v1.44 Lebende Lieferanten: Chemie-Marken, Geräte-Hersteller und Autohändler leben von der Nachfrage der ganzen Stadt
 * (Spieler + alle Firmen aus `liveFirms`). Anhaltend schwache Nachfrage führt über Rabattaktion → Ausverkauf → Insolvenz;
 * nach 3–6 Wochen übernimmt ein neuer Anbieter die Nische (Neueröffnung −10 %). Pflicht-Ausstattung bleibt immer lieferbar.
 * Eigener Zufallsstrom (Hash aus Firma/Tag), Spiel-RNG unberührt. Reine Funktionen auf einem GameData-Klon.
 */
import { MACHINE_BRAND_NAMES } from '../data/brandNames';
import { CHEMICAL_BY_ID, CHEMICAL_CATALOG, MACHINE_CATALOG } from '../data/catalog';
import { SERVICE_REQ, SPECIAL_CHEM_IDS } from '../data/services2';
import type { GameData } from '../types/state';
import type { DealerOffer } from '../types/game';
import type { LiveSupplier, NewsKind, NewsLink, SupCategory, SupStatus, SupTier } from './livingTypes';
import { clamp, type Rng } from './rng';

export const SUP = {
  discountAfter: 4, liquidateAfter: 8, liquidationWeeks: 2, reopenMin: 3, reopenMax: 6, boomRatio: 1.8, saveRatio: 1.5,
  ema: 0.5, promoWeeks: 2, promoPct: 0.10, liqPct: 0.35, discountMin: 0.15, discountMax: 0.25, maxHeads: 12,
  chemPerHead: 36, machPerHead: 6, vehPrice: 5500, vehWeeks: 40,
  /** Break-even-Umsatz (€/Woche) je Kategorie und Preisklasse – ≈ 70 % des Gleichgewichts bei ~10 aktiven Firmen. */
  breakeven: { CHEMICAL: { BUDGET: 80, STANDARD: 315, PREMIUM: 400, SPECIAL: 60 }, MACHINE: { BUDGET: 18, STANDARD: 52, PREMIUM: 105, SPECIAL: 17 }, DEALER: { BUDGET: 500, STANDARD: 1130, PREMIUM: 1030, SPECIAL: 500 } } as Record<SupCategory, Record<SupTier, number>>,
} as const;

export const DEALER_TIERS = ['GEBRAUCHT', 'NUTZFAHRZEUG', 'LEASING_PRO'] as const;
const DEALER_NAME: Record<string, string> = { GEBRAUCHT: 'Auto-Basar Südstadt (Gebrauchtwagen)', NUTZFAHRZEUG: 'Nutzfahrzeug-Zentrum Nord', LEASING_PRO: 'FlexLease Gewerbepark & Transporter' };
const DEALER_TIER_OF: Record<string, SupTier> = { GEBRAUCHT: 'BUDGET', NUTZFAHRZEUG: 'STANDARD', LEASING_PRO: 'PREMIUM' };
const NEW_NAMES: Record<SupCategory, string[]> = {
  CHEMICAL: ['Klarwerk Chemie', 'NovaClean Labor', 'Reinhold & Söhne', 'Blankol', 'Purix Nord', 'AquaFlott', 'Sauberkeit Direkt', 'ChemTec Hannover', 'Glanzmeister Labor', 'Frischwerk'],
  MACHINE: ['Technikwerk Nord', 'Reinigungstechnik Lindner', 'MaschinenKontor', 'ProGerät Hannover', 'Kehrmaschinen Winter', 'CleanTech Bauer', 'Gerätebau Albrecht', 'SaugKraft GmbH'],
  DEALER: ['Autohaus Leinetal', 'Fahrzeughandel Mitte', 'Transporter-Börse Nord', 'Auto-Center Wülfel', 'Gewerbefuhrpark Hannover', 'Autohof Kronsberg'],
};
export const SUP_TIER_LABEL: Record<SupTier, string> = { BUDGET: 'Budget', STANDARD: 'Standard', PREMIUM: 'Premium', SPECIAL: 'Spezial' };
export const SUP_CAT_LABEL: Record<SupCategory, string> = { CHEMICAL: 'Chemie', MACHINE: 'Geräte', DEALER: 'Autohändler' };
export const SUP_TAB: Record<SupCategory, string> = { CHEMICAL: 'buy_chem', MACHINE: 'buy_tech', DEALER: 'buy_car' };

const terciles = (ids: { id: string; v: number }[]): Record<string, SupTier> => {
  const sorted = [...ids].sort((a, b) => a.v - b.v); const out: Record<string, SupTier> = {};
  sorted.forEach((x, i) => { out[x.id] = i < sorted.length / 3 ? 'BUDGET' : i < (2 * sorted.length) / 3 ? 'STANDARD' : 'PREMIUM'; });
  return out;
};
const SPECIAL_MACHINE_BRANDS = ['DRYMASTER', 'CHEMOFORCE', 'SCHNUR_TECH'];

/** Startzustand: je Chemie-Marke, je Geräte-Hersteller und je Händler-Stufe ein Anbieter. */
export function initialLiveSuppliers(): LiveSupplier[] {
  const out: LiveSupplier[] = [];
  const mk = (id: string, name: string, category: SupCategory, tier: SupTier, serves: string[]): LiveSupplier => { const breakeven = SUP.breakeven[category][tier]; return ({
    id, name, category, tier, status: 'STABLE', weeklySales: Math.round(breakeven * 1.3), weekAcc: 0, priceFactor: 1, weeksLowDemand: 0, liquidationWeeksLeft: 0,
    isReplacement: false, serves, breakeven, discountPct: 0.2, promoWeeksLeft: 0, reopenIn: 0, gen: 0,
  }); };
  const chemTier = terciles(CHEMICAL_CATALOG.filter((c) => !SPECIAL_CHEM_IDS.includes(c.id)).map((c) => ({ id: c.id, v: c.pricePer10L })));
  for (const c of CHEMICAL_CATALOG) { const special = SPECIAL_CHEM_IDS.includes(c.id); out.push(mk(`ls_c_${c.id}`, c.name, 'CHEMICAL', special ? 'SPECIAL' : chemTier[c.id], [c.id])); }
  const brands = [...new Set(MACHINE_CATALOG.map((m) => m.brand as string))];
  const avg = (b: string) => { const l = MACHINE_CATALOG.filter((m) => m.brand === b); return l.reduce((a, m) => a + m.price, 0) / l.length; };
  const mTier = terciles(brands.filter((b) => !SPECIAL_MACHINE_BRANDS.includes(b)).map((b) => ({ id: b, v: avg(b) })));
  for (const b of brands) { const special = SPECIAL_MACHINE_BRANDS.includes(b); out.push(mk(`ls_m_${b}`, MACHINE_BRAND_NAMES[b] ?? b, 'MACHINE', special ? 'SPECIAL' : mTier[b], [b])); }
  for (const d of DEALER_TIERS) out.push(mk(`ls_d_${d}`, DEALER_NAME[d], 'DEALER', DEALER_TIER_OF[d], [d]));
  return out;
}
export const suppliersList = (s: Pick<GameData, 'liveSuppliers'>): LiveSupplier[] => s.liveSuppliers ?? [];
export function ensureSuppliers(s: GameData): LiveSupplier[] {
  if (!Array.isArray(s.liveSuppliers) || !s.liveSuppliers.length) s.liveSuppliers = initialLiveSuppliers();
  else { // neue Katalog-Produkte in alten Ständen nachziehen
    const have = new Set(s.liveSuppliers.map((x) => x.id)); for (const x of initialLiveSuppliers()) if (!have.has(x.id) && !s.liveSuppliers.some((y) => y.category === x.category && y.serves.some((k) => x.serves.includes(k)))) s.liveSuppliers.push(x);
  }
  return s.liveSuppliers;
}

// ---------- Abfragen (UI + Preise) ----------
type SupHost = Pick<GameData, 'liveSuppliers'>;
export const supplierFor = (s: SupHost, category: SupCategory, key: string): LiveSupplier | undefined => suppliersList(s).find((x) => x.category === category && x.serves.includes(key));
export const isClosed = (s: SupHost, category: SupCategory, key: string): boolean => supplierFor(s, category, key)?.status === 'INSOLVENT';
/** Preisfaktor des Anbieters (1 ohne Eintrag oder bei Schließung). */
export const supplierFactor = (s: SupHost, category: SupCategory, key: string): number => { const x = supplierFor(s, category, key); return !x || x.status === 'INSOLVENT' ? 1 : x.priceFactor; };
export interface SupBadge { kind: 'DISCOUNT' | 'LIQUIDATION' | 'OPENING' | 'BOOMING'; pct: number; weeksLeft?: number; supplier: string }
export function supplierBadge(s: SupHost, category: SupCategory, key: string): SupBadge | null {
  const x = supplierFor(s, category, key); if (!x || x.status === 'INSOLVENT') return null; const pct = Math.round(Math.abs(1 - x.priceFactor) * 100);
  if (x.status === 'LIQUIDATION') return { kind: 'LIQUIDATION', pct, weeksLeft: x.liquidationWeeksLeft, supplier: x.name };
  if (x.promoWeeksLeft > 0 && x.priceFactor < 1 && x.status !== 'DISCOUNT') return { kind: 'OPENING', pct, weeksLeft: x.promoWeeksLeft, supplier: x.name };
  if (x.status === 'DISCOUNT') return { kind: 'DISCOUNT', pct, supplier: x.name };
  if (x.status === 'BOOMING' && x.priceFactor > 1.001) return { kind: 'BOOMING', pct, supplier: x.name };
  return null;
}
export const closedSuppliers = (s: SupHost, category?: SupCategory) => suppliersList(s).filter((x) => x.status === 'INSOLVENT' && (!category || x.category === category));
/** Verkaufte Menge (€) des Spielers – sofort, ohne auf den Wochentakt zu warten. */
export function addSale(list: LiveSupplier[] | undefined, category: SupCategory, key: string, amount: number): LiveSupplier[] {
  const base = list && list.length ? list : initialLiveSuppliers();
  return base.map((x) => x.category === category && x.serves.includes(key) && x.status !== 'INSOLVENT' ? { ...x, weekAcc: x.weekAcc + Math.max(0, amount) } : x);
}
/** Händler-Inserate mit Anbieter-Preisfaktor; geschlossene Händler verschwinden. */
export function dealerView(list: LiveSupplier[] | undefined, offers: DealerOffer[]): DealerOffer[] {
  if (!list?.length) return offers; const byTier = new Map(list.filter((x) => x.category === 'DEALER').map((x) => [x.serves[0], x]));
  return offers.flatMap((o) => {
    const x = byTier.get(o.dealerTier); if (!x) return [o]; if (x.status === 'INSOLVENT') return [];
    const named = x.isReplacement || x.name !== DEALER_NAME[o.dealerTier] ? { ...o, dealerName: x.name } : o; const f = x.priceFactor;
    if (Math.abs(f - 1) < 0.001 || o.insolvency) return named;
    const kind = x.status === 'LIQUIDATION' ? 'LIQUIDATION' : x.status === 'DISCOUNT' ? 'DISCOUNT' : x.status === 'BOOMING' ? 'BOOMING' : 'OPENING';
    return { ...named, buyPrice: Math.round(o.buyPrice * f), leaseDownPayment: Math.round(o.leaseDownPayment * f), monthlyLease: Math.round(o.monthlyLease * f), promo: { kind, pct: Math.round(Math.abs(1 - f) * 100), basePrice: o.buyPrice, weeksLeft: x.status === 'LIQUIDATION' ? x.liquidationWeeksLeft : x.promoWeeksLeft || undefined } as DealerOffer['promo'] };
  });
}
export const dealerOpen = (s: SupHost, tier: string) => !isClosed(s, 'DEALER', tier);

// ---------- Schutz kritischer Nischen ----------
const chemIdsOf = (x: LiveSupplier) => x.serves.filter((k) => !!CHEMICAL_BY_ID[k as keyof typeof CHEMICAL_BY_ID]);
const machineIdsOf = (x: LiveSupplier) => MACHINE_CATALOG.filter((m) => x.serves.includes(m.brand as string)).map((m) => m.id);
/** Darf der Anbieter schließen? Pflicht-Ausstattung, RKI, Öko, Basis-Chemie/-Technik und mindestens ein Autohändler müssen bleiben. */
export function canClose(s: SupHost, sup: LiveSupplier): boolean {
  const others = suppliersList(s).filter((x) => x.id !== sup.id && x.status !== 'INSOLVENT');
  if (sup.category === 'DEALER') return others.some((x) => x.category === 'DEALER');
  if (sup.category === 'CHEMICAL') {
    const oc = others.filter((x) => x.category === 'CHEMICAL'); const ids = chemIdsOf(sup);
    for (const id of ids) {
      const b = CHEMICAL_BY_ID[id as keyof typeof CHEMICAL_BY_ID];
      if (b.disinfectionRki && !oc.some((x) => chemIdsOf(x).some((k) => CHEMICAL_BY_ID[k as keyof typeof CHEMICAL_BY_ID].disinfectionRki))) return false;
      if (b.ecoCertified && !oc.some((x) => chemIdsOf(x).some((k) => CHEMICAL_BY_ID[k as keyof typeof CHEMICAL_BY_ID].ecoCertified))) return false;
      for (const sr of Object.values(SERVICE_REQ)) for (const rq of sr.must) if (rq.k === 'C' && rq.ids.includes(id) && !oc.some((x) => chemIdsOf(x).some((k) => rq.ids.includes(k)))) return false;
    }
    if (sup.tier !== 'SPECIAL' && oc.filter((x) => x.tier !== 'SPECIAL').length < 3) return false;
    return true;
  }
  const om = others.filter((x) => x.category === 'MACHINE'); const mine = machineIdsOf(sup);
  for (const sr of Object.values(SERVICE_REQ)) for (const rq of sr.must) if (rq.k === 'M' && rq.ids.some((i) => mine.includes(i)) && !om.some((x) => machineIdsOf(x).some((m) => rq.ids.includes(m)))) return false;
  return om.filter((x) => x.tier !== 'SPECIAL').length >= 4 || sup.tier === 'SPECIAL';
}

// ---------- Nachfrage der Firmen ----------
export interface FirmBuyer { id: string; employees: number; kind: 'CATALOG' | 'WORLD'; tier?: string; profile?: string; cash: number }
type Mix = Record<'BUDGET' | 'STANDARD' | 'PREMIUM' | 'SPECIAL', number>;
export const buyerClass = (f: FirmBuyer): 'BUDGET' | 'STANDARD' | 'PREMIUM' | 'SPECIAL' =>
  f.tier === 'DUMPING' || f.profile === 'DUMPING' || f.profile === 'UNZUVERLAESSIG' ? 'BUDGET'
  : f.tier === 'KONZERN' || f.profile === 'GROSSOBJEKTE' ? 'PREMIUM' : f.tier === 'SPEZIALIST' || f.profile === 'SPEZIAL' ? 'SPECIAL' : 'STANDARD';
const MIX: Record<'BUDGET' | 'STANDARD' | 'PREMIUM' | 'SPECIAL', Mix> = {
  BUDGET: { BUDGET: 0.85, STANDARD: 0.15, PREMIUM: 0, SPECIAL: 0 }, STANDARD: { BUDGET: 0.2, STANDARD: 0.6, PREMIUM: 0.2, SPECIAL: 0 },
  PREMIUM: { BUDGET: 0, STANDARD: 0.3, PREMIUM: 0.7, SPECIAL: 0 }, SPECIAL: { BUDGET: 0, STANDARD: 0.2, PREMIUM: 0.4, SPECIAL: 0.4 },
};
const DEALER_MIX: Record<'BUDGET' | 'STANDARD' | 'PREMIUM' | 'SPECIAL', Mix> = {
  BUDGET: { BUDGET: 0.8, STANDARD: 0.2, PREMIUM: 0, SPECIAL: 0 }, STANDARD: { BUDGET: 0.25, STANDARD: 0.6, PREMIUM: 0.15, SPECIAL: 0 },
  PREMIUM: { BUDGET: 0.1, STANDARD: 0.3, PREMIUM: 0.6, SPECIAL: 0 }, SPECIAL: { BUDGET: 0.1, STANDARD: 0.5, PREMIUM: 0.4, SPECIAL: 0 },
};
const weight = (x: LiveSupplier) => 1 / Math.pow(Math.max(0.5, x.priceFactor), 3);

/** Eine Firma kauft ein: Betrag je Preisklasse auf aktive Anbieter der Klasse verteilt (Preisvorteil lenkt Nachfrage). */
function spreadPurchase(list: LiveSupplier[], category: SupCategory, amount: number, mix: Mix, r: Rng) {
  const act = list.filter((x) => x.category === category && x.status !== 'INSOLVENT');
  for (const tier of ['BUDGET', 'STANDARD', 'PREMIUM', 'SPECIAL'] as const) {
    const part = amount * mix[tier]; if (part <= 0) continue;
    let pool = act.filter((x) => x.tier === tier);
    if (!pool.length) pool = act.filter((x) => x.tier === 'STANDARD' || (category !== 'DEALER' && x.tier !== 'SPECIAL')); // Nische leer → Ausweichen
    if (!pool.length) continue;
    const tw = pool.reduce((a, x) => a + weight(x), 0);
    for (const x of pool) x.weekAcc += part * (weight(x) / tw) * (0.85 + 0.3 * r());
  }
}
const factorOf = (x: LiveSupplier, ratio: number): number => {
  let f = 1;
  if (x.status === 'DISCOUNT') f = 1 - x.discountPct;
  else if (x.status === 'LIQUIDATION') f = 1 - SUP.liqPct;
  else if (x.status === 'BOOMING') f = 1 + 0.05 + 0.03 * clamp((ratio - SUP.boomRatio) / 1, 0, 1);
  if (x.promoWeeksLeft > 0) f = Math.min(f, 1 - SUP.promoPct);
  return Math.round(f * 1000) / 1000;
};

export type SupNews = (kind: NewsKind, icon: string, title: string, text: string, vars: Record<string, string | number>, links?: NewsLink[]) => void;
const pickName = (s: GameData, cat: SupCategory, r: Rng): string => {
  const used = new Set(suppliersList(s).map((x) => x.name)); const free = NEW_NAMES[cat].filter((n) => !used.has(n));
  return free.length ? free[Math.floor(r() * free.length)] : `${NEW_NAMES[cat][Math.floor(r() * NEW_NAMES[cat].length)]} ${s.day}`;
};
const goLink = (cat: SupCategory): NewsLink[] => [{ label: cat === 'DEALER' ? 'Zum Autohändler' : 'Zum Einkauf', tab: SUP_TAB[cat] }];

/** Wöchentlicher Takt: Firmen kaufen ein, Umsatz glätten, Status-Maschine, Schließung/Neueröffnung. */
export function supplierWeekly(s: GameData, r: Rng, firms: FirmBuyer[], news: SupNews) {
  const list = ensureSuppliers(s);
  // 1) Käufe aller aktiven Firmen
  for (const f of firms) {
    const heads = Math.min(SUP.maxHeads, Math.max(1, f.employees)); const cls = buyerClass(f); const health = f.cash < 0 ? 0.7 : 1; const mix = f.cash < 0 ? MIX.BUDGET : MIX[cls];
    spreadPurchase(list, 'CHEMICAL', heads * SUP.chemPerHead * health, mix, r);
    spreadPurchase(list, 'MACHINE', heads * SUP.machPerHead * health, mix, r);
    spreadPurchase(list, 'DEALER', Math.ceil(heads / 5) * SUP.vehPrice / SUP.vehWeeks * health, f.cash < 0 ? DEALER_MIX.BUDGET : DEALER_MIX[cls], r);
  }
  // 2) Status je Anbieter
  for (const x of list) {
    if (x.status === 'INSOLVENT') {
      x.reopenIn -= 1; x.weekAcc = 0;
      if (x.reopenIn <= 0) {
        const old = x.name; const nm = pickName(s, x.category, r);
        x.replacedName = old; x.name = nm; x.isReplacement = true; x.gen += 1; x.status = 'STABLE'; x.weeksLowDemand = 0; x.liquidationWeeksLeft = 0; x.weeklySales = Math.round(x.breakeven * 1.2); x.weekAcc = 0; x.promoWeeksLeft = SUP.promoWeeks; x.priceFactor = factorOf(x, 1); x.closedDay = undefined;
        news('SUP_NEW', '🆕', 'Neuer Anbieter am Markt: {name}', '{name} übernimmt die Nische von {old} – Neueröffnung −10 % für 2 Wochen.', { name: nm, old }, goLink(x.category));
      }
      continue;
    }
    x.weeklySales = Math.round((x.weeklySales * SUP.ema + x.weekAcc * (1 - SUP.ema)) * 10) / 10; x.weekAcc = 0;
    const ratio = x.weeklySales / x.breakeven; const low = ratio < 1; const prev = x.status;
    if (x.promoWeeksLeft > 0) x.promoWeeksLeft -= 1;
    if (x.status === 'LIQUIDATION') {
      x.liquidationWeeksLeft -= 1;
      if (ratio >= SUP.saveRatio) { x.status = 'STABLE'; x.weeksLowDemand = 0; x.liquidationWeeksLeft = 0; news('SUP_SAVED', '💚', '{name} saniert sich', 'Der Ausverkauf hat gewirkt: Die Nachfrage ist zurück, {name} bleibt am Markt und die Preise normalisieren sich.', { name: x.name }, goLink(x.category)); }
      else if (x.liquidationWeeksLeft <= 0) {
        if (canClose(s, x)) { x.status = 'INSOLVENT'; x.reopenIn = SUP.reopenMin + Math.floor(r() * (SUP.reopenMax - SUP.reopenMin + 1)); x.closedDay = s.day; x.priceFactor = 1; news('SUP_INSOLVENT', '🏚', '{name} hat Insolvenz angemeldet', 'Die Produkte von {name} sind nicht mehr bestellbar. Ein neuer Anbieter wird in 3–6 Wochen erwartet.', { name: x.name }, goLink(x.category)); continue; }
        x.status = 'DISCOUNT'; x.weeksLowDemand = SUP.discountAfter; x.liquidationWeeksLeft = 0; x.discountPct = SUP.discountMax;
        news('SUP_SAVED', '🛟', '{name} wird restrukturiert', '{name} liefert Pflicht-Ausstattung, die sonst niemand führt – der Betrieb wird gestützt und bleibt mit Rabattaktion am Markt.', { name: x.name }, goLink(x.category));
      }
    } else {
      x.weeksLowDemand = low ? x.weeksLowDemand + 1 : Math.max(0, x.weeksLowDemand - 2);
      if (x.weeksLowDemand >= SUP.liquidateAfter) { x.status = 'LIQUIDATION'; x.liquidationWeeksLeft = SUP.liquidationWeeks; news('SUP_LIQUIDATION', '🔥', '{name}: Ausverkauf −35 %', 'Letzte Chance: {name} räumt das Lager ({weeks} Wochen), danach droht die Insolvenz.', { name: x.name, weeks: SUP.liquidationWeeks }, goLink(x.category)); }
      else if (x.weeksLowDemand >= SUP.discountAfter) {
        if (x.status !== 'DISCOUNT') { x.discountPct = Math.round((SUP.discountMin + (SUP.discountMax - SUP.discountMin) * r()) * 100) / 100; news('SUP_DISCOUNT', '🏷', '{name}: Rabattaktion −{pct} %', 'Die Nachfrage ist seit {weeks} Wochen zu schwach – {name} senkt die Preise, um den Umsatz zu retten.', { name: x.name, pct: Math.round(x.discountPct * 100), weeks: x.weeksLowDemand }, goLink(x.category)); }
        x.status = 'DISCOUNT';
      } else if (x.status === 'DISCOUNT' && x.weeksLowDemand > 0) x.status = 'DISCOUNT';
      else if (x.status === 'DISCOUNT') x.status = 'STABLE';
      else if (ratio >= SUP.boomRatio) x.status = 'BOOMING';
      else if (x.status === 'BOOMING' && ratio < 1.4) x.status = 'STABLE';
    }
    x.priceFactor = factorOf(x, ratio); void prev;
  }
}

/** Kennzahlen für Tests/Bot. */
export function supplierSummary(s: GameData) {
  const l = suppliersList(s); const by = (st: SupStatus) => l.filter((x) => x.status === st).length;
  return { total: l.length, stable: by('STABLE'), booming: by('BOOMING'), discount: by('DISCOUNT'), liquidation: by('LIQUIDATION'), insolvent: by('INSOLVENT'), replacements: l.filter((x) => x.isReplacement).length };
}
