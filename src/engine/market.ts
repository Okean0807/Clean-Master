/**
 * v1.54 Großmarkt (Etappe A): Artikelkatalog (Chemie, Zubehör, PSA, Hygiene, Maschinen, Fahrzeuge), 5 Lieferanten und lebendige Marktlogik.
 * Alles läuft auf einem geklonten `GameData` (Store ruft `cloneData` → Funktion → `set`), Geld nur über `spendArea` (Journal = Kasse).
 * Zufall = Hash (`iso`), Spiel-RNG bleibt unberührt. Ohne Käufe im Großmarkt bleibt jede Wirkung neutral (Bot/Balance unverändert).
 */
import { CHEM_BY_GROUP, TIER_INFO, TIERS, chemArticles, use100Of, type MarketArticle, type Tier } from '../data/catalogChemie';
import { TOOLS, PSA, HYGIENE, HYG_MARKUP } from '../data/catalogTools';
import { MACHINE_TYPES, MACHINE_TYPE_BY_ID, USED, LIFT_RENT, machineArticleId } from '../data/catalogMachines';
import { MARKET_VEHICLES, VEHICLE_BY_ID } from '../data/catalogFleet';
import { SUPPLIER_BY_ID, STAFFEL, DEPOSIT_PCT, CREDIT, SUPPLIERS, type MSupplierId, type MarketCat } from '../data/suppliers';
import { MACHINE_CATALOG, CHEMICAL_BY_ID } from '../data/catalog';
import type { FleetVehicle, MachineItem } from '../types/game';
import type { GameData, } from '../types/state';
import { emptyMarket, marketOf, type MarketState } from './marketFx';
import { iso } from './dynamics';
import { specDiscount } from './specialization';
import { seasonOf, coldWave } from './season';
import { spendArea, areaCheck } from './spend';
import { book, capexNote } from './ledger';
import { chemStorageCap, chemStock, machineSlots } from './suppliers';
import { gearStorageCap } from './gear';
import { pureId } from './rng';
import { addSale } from './livingSuppliers';
import { repPrivate, starsOf } from './reputation2';
import { plateOf } from './fleetOps';

export { MARKET_VEHICLES, VEHICLE_BY_ID, SUPPLIERS, TIERS, TIER_INFO };
const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------- Katalog ----------
function machineArticles(): MarketArticle[] {
  return MACHINE_TYPES.flatMap((t) => { const base = MACHINE_CATALOG.find((m) => m.id === t.base); if (!base) return []; return t.variants.map((v) => ({ id: machineArticleId(t.id, v.tier), cat: 'MACHINE' as const, group: t.id, name: v.name, tier: v.tier, unitPrice: Math.round(base.price * v.priceF), unit: 'Stück', packs: [{ qty: 1, label: '1 Stück', mult: 1 }], tags: t.tags, note: v.note ?? t.note })); });
}
export const ARTICLES: MarketArticle[] = [...chemArticles(), ...TOOLS, ...PSA, ...HYGIENE, ...machineArticles()];
export const ARTICLE_BY_ID: Record<string, MarketArticle> = Object.fromEntries(ARTICLES.map((a) => [a.id, a]));
export const CAT_LABEL: Record<MarketCat, string> = { CHEM: 'Chemie', TOOL: 'Zubehör', PSA: 'PSA & Verbrauch', HYG: 'Hygiene-Service', MACHINE: 'Technik' };
export const groupLabel = (a: MarketArticle): string => a.cat === 'CHEM' ? CHEM_BY_GROUP[a.group]?.name ?? a.group : a.cat === 'MACHINE' ? MACHINE_TYPE_BY_ID[a.group]?.name ?? a.group : a.group;
/** Welche Lieferanten führen den Artikel? */
export const suppliersFor = (a: MarketArticle): MSupplierId[] => SUPPLIERS.filter((x) => x.cats.includes(a.cat) && x.tiers.includes(a.tier) && (a.cat !== 'MACHINE' || x.newMachines)).map((x) => x.id);
const SLOT: Record<string, number> = { cart: 4, ladder: 3, glass: 1, bag: 0.5, glove: 0.5, mask: 0.5, suit: 0.5, head: 0.5, shoe: 0.5, paper: 1, towel: 1, soap: 1, disp: 1 };
const slotsOf = (a: MarketArticle) => SLOT[a.group] ?? 1;

// ---------- Preise & Dynamik ----------
const weekOf = (day: number) => Math.floor(day / 7);
/** Saisonaufschlag + Krankheitswelle (Desinfektion/FFP). */
export function seasonPct(s: Pick<GameData, 'day'>, a: MarketArticle): { pct: number; note: string } {
  const g = a.cat === 'CHEM' ? CHEM_BY_GROUP[a.group] : undefined;
  let pct = 0; const notes: string[] = [];
  if (g?.seasonal && seasonOf(s.day) === g.seasonal.season) { pct += g.seasonal.pct; notes.push(g.seasonal.note); }
  if (coldWave(s.day) && (a.group === 'desinfektion' || a.group === 'schnelldes' || a.group === 'mask')) { pct += 0.3; notes.push('Erkältungswelle: Desinfektion/FFP2 gefragt'); }
  return { pct, note: notes.join(' · ') };
}
export const offerPct = (m: MarketState, id: string): number => m.offers.find((o) => o.id === id)?.pct ?? 0;
/** CleanDiscount24: Artikel zeitweise nicht lieferbar (2–3 Tage, Hash je Woche). */
export function outageLeft(day: number, supplier: MSupplierId, id: string): number {
  const sup = SUPPLIER_BY_ID[supplier]; if (!sup.outage) return 0; const wk = weekOf(day);
  if (iso(`${wk}|${supplier}|${id}|out`) >= sup.outage) return 0;
  const start = wk * 7 + Math.floor(iso(`${wk}|${id}|st`) * 5); const len = 2 + Math.floor(iso(`${wk}|${id}|len`) * 2);
  return day >= start && day < start + len ? start + len - day : 0;
}
export const staffelPct = (qty: number): number => STAFFEL.find((x) => qty >= x.from)?.pct ?? 0;
const itemClosed = (): boolean => false;
export interface MarketQuote {
  ok: boolean; reason?: string; article: MarketArticle; supplier: MSupplierId; packIdx: number; qty: number; units: number; unitEff: number; list: number; seasonPct: number; seasonNote: string; offerPct: number; staffelPct: number; depositPct: number; shipFee: number; subtotal: number; staffelAmt: number; depositAmt: number; total: number; saved: number;
  per100: number | null; use100: number | null; storage: { need: number; free: number; cap: number; unit: string; fits: boolean }; canCredit: boolean; outage: number;
}
export interface BuyOpts { onCredit?: boolean; returnCans?: boolean }
export function quoteMarket(s: GameData, supplierId: MSupplierId, articleId: string, packIdx: number, qty: number, opts: BuyOpts = {}): MarketQuote {
  const a = ARTICLE_BY_ID[articleId]; const sup = SUPPLIER_BY_ID[supplierId]; const m = marketOf(s); const n = Math.max(0, Math.floor(qty));
  const pack = a?.packs[Math.min(Math.max(0, packIdx), (a?.packs.length ?? 1) - 1)];
  const empty = { article: a, supplier: supplierId, packIdx, qty: n, units: 0, unitEff: 0, list: 0, seasonPct: 0, seasonNote: '', offerPct: 0, staffelPct: 0, depositPct: 0, shipFee: 0, subtotal: 0, staffelAmt: 0, depositAmt: 0, total: 0, saved: 0, per100: null, use100: null, storage: { need: 0, free: 0, cap: 0, unit: '', fits: true }, canCredit: false, outage: 0 } as Omit<MarketQuote, 'ok'>;
  if (!a || !sup || !pack) return { ...empty, ok: false, reason: 'Unbekannter Artikel.' };
  if (!suppliersFor(a).includes(supplierId)) return { ...empty, ok: false, reason: `${sup.name} führt diesen Artikel nicht.` };
  if (n < 1) return { ...empty, ok: false, reason: 'Menge wählen.' };
  if (itemClosed()) return { ...empty, ok: false, reason: 'Nicht lieferbar.' };
  const outage = outageLeft(s.day, supplierId, articleId);
  const se = seasonPct(s, a); const off = offerPct(m, articleId);
  const units = n * pack.qty;
  const spd = specDiscount(s, supplierId, a.tags, a.cat) + (s.legacy?.includes('EINKAUF') && s.day <= 120 ? 0.05 : 0); // v1.58: Einkaufs-Kontakte // v1.55: Profil-Lieferant der Spezialisierung
  const unitEff = a.unitPrice * pack.mult * sup.priceMult * (1 + se.pct) * (1 - off) * (1 - spd);
  const list = r2(a.unitPrice * pack.mult * units);
  const stf = sup.staffel ? staffelPct(n) : 0;
  const dep = opts.returnCans && sup.deposit && m.canisters >= n && a.cat === 'CHEM' && a.unit === 'l' ? DEPOSIT_PCT : 0;
  let goods = unitEff * units * (1 - stf) * (1 - dep); goods = r2(goods);
  const ship = sup.ship && goods < sup.ship.below ? sup.ship.fee : 0;
  const subtotal = r2(unitEff * units); const staffelAmt = r2(subtotal * stf); const depositAmt = r2(subtotal - staffelAmt - goods);
  const total = r2(goods + ship); const saved = Math.max(0, r2(list - goods));
  let storage = { need: 0, free: 0, cap: 0, unit: '', fits: true };
  if (a.cat === 'CHEM' && a.unit === 'l') { const cap = chemStorageCap(s); const free = Math.max(0, cap - chemStock(s)); storage = { need: units, free, cap, unit: 'l', fits: units <= free + 1e-9 }; }
  else if (a.cat === 'MACHINE') { const cap = machineSlots(s); const free = Math.max(0, cap - s.machines.length); storage = { need: units, free, cap, unit: 'Stellplätze', fits: units <= free }; }
  else { const cap = gearStorageCap(s); const used = marketUsed(s); const need = r2(slotsOf(a) * units); storage = { need, free: Math.max(0, r2(cap - used)), cap, unit: 'Slots', fits: need <= cap - used + 1e-9 }; }
  const g = a.cat === 'CHEM' ? CHEM_BY_GROUP[a.group] : undefined;
  const per100 = g ? r2(a.unitPrice * pack.mult * sup.priceMult * (1 + se.pct) * (1 - off) * (1 - spd) * (1 - stf) * use100Of(g, a.tier)) : null;
  const canCredit = !!sup.credit && (starsOf(repPrivate(s)) >= CREDIT.minStars || !!s.legacy?.includes('EINKAUF'));
  return { ...empty, ok: true, units, unitEff: r2(unitEff), list, seasonPct: se.pct, seasonNote: se.note, offerPct: off, staffelPct: stf, depositPct: dep, shipFee: ship, subtotal, staffelAmt, depositAmt, total, saved, per100, use100: g ? use100Of(g, a.tier) : null, storage, canCredit, outage };
}
/** Slots, die Zubehör/PSA/Hygiene im gemeinsamen Inventar-Lager belegen. */
export const marketUsed = (s: Pick<GameData, 'bazaar'>): number => r2(Object.entries(marketOf(s).stock).reduce((acc, [id, n]) => acc + (ARTICLE_BY_ID[id] ? slotsOf(ARTICLE_BY_ID[id]) * n : 0), 0));

// ---------- Kauf ----------
type Res = { ok: boolean; message: string };
const ok = (message: string): Res => ({ ok: true, message }); const fail = (message: string): Res => ({ ok: false, message });
const mkMachine = (s: GameData, base: MachineItem, name: string, price: number, speedF: number, noise: number, cond: number, key: string): MachineItem => ({ ...base, id: pureId('mach', `${s.day}|${key}|${s.machines.length}`, s.machines.map((x) => x.id)), name, price, speedFactor: r2(base.speedFactor * speedF), noiseDb: Math.max(40, base.noiseDb + noise), condition: cond, brokenDown: false });
export function buyMarket(s: GameData, supplierId: MSupplierId, articleId: string, packIdx: number, qty: number, opts: BuyOpts = {}): Res {
  const q = quoteMarket(s, supplierId, articleId, packIdx, qty, opts); const sup = SUPPLIER_BY_ID[supplierId]; const a = q.article;
  if (!q.ok) return fail(q.reason ?? 'Nicht möglich.');
  if (q.outage) return fail(`${a.name}: bei ${sup.name} aktuell nicht lieferbar (noch ${q.outage} Tag${q.outage > 1 ? 'e' : ''}).`);
  if (!q.storage.fits) return fail(`Zu wenig Lagerplatz: ${q.storage.free.toFixed(q.storage.unit === 'l' ? 0 : 1)} ${q.storage.unit} frei, benötigt ${q.storage.need}.${q.storage.unit === 'l' ? ' Tipp: Lager ausbauen (Stadtplan → Ausbau: Regale, Gefahrstoffschrank), größeren Standort mieten oder einen Stützpunkt eröffnen.' : ''}`);
  const credit = !!opts.onCredit && q.canCredit;
  if (opts.onCredit && !credit) return fail('Kauf auf Rechnung nur beim Großhandel und ab 3,5 ★ (Privatreputation).');
  if (!credit) { const e = areaCheck(s, q.total); if (e) return fail(e); }
  const m = (s.bazaar = { ...marketOf(s) });
  const cat = a.cat === 'CHEM' ? 'CHEMICALS' as const : a.cat === 'MACHINE' ? 'MACHINES' as const : 'GEAR' as const;
  const label = `Großmarkt ${sup.name}: ${q.units}× ${a.name}${q.staffelPct ? ` (−${Math.round(q.staffelPct * 100)} % Staffel)` : ''}${q.offerPct ? ` (Aktion −${Math.round(q.offerPct * 100)} %)` : ''}`;
  if (credit) { const days = Math.round(CREDIT.days[0] + iso(`${s.day}|${articleId}|cr`) * (CREDIT.days[1] - CREDIT.days[0])); m.credit = [...m.credit, { id: pureId('crd', `${s.day}|${articleId}|${m.credit.length}`, m.credit.map((x) => x.id)), amount: q.total, due: s.day + days, label, cat, capex: a.cat === 'MACHINE', supplier: supplierId }]; }
  else { spendArea(s, q.total, cat, label, a.cat !== 'MACHINE'); if (a.cat === 'MACHINE') capexNote(s, q.total); }
  m.spent = { ...m.spent, [supplierId]: r2((m.spent[supplierId] ?? 0) + q.total) }; m.saved = r2((m.saved ?? 0) + q.saved);
  if (a.cat === 'CHEM') {
    const g = CHEM_BY_GROUP[a.group];
    if (a.unit === 'l') {
      const ex = s.chemicals.find((c) => c.brandId === g.serves && c.phGroup === g.phGroup);
      s.chemicals = ex ? s.chemicals.map((c) => (c === ex ? { ...c, litersRemaining: r2(c.litersRemaining + q.units) } : c)) : [...s.chemicals, { brandId: g.serves, phGroup: g.phGroup, litersRemaining: q.units }];
      m.tierOf = { ...m.tierOf, [g.serves]: a.tier };
      m.canisters = Math.max(0, m.canisters - (q.depositPct ? q.qty : 0)) + (sup.deposit ? q.qty : 0);
    } else m.stock = { ...m.stock, [a.id]: (m.stock[a.id] ?? 0) + q.units };
    s.liveSuppliers = addSale(s.liveSuppliers, 'CHEMICAL', g.serves, q.total);
  } else if (a.cat === 'MACHINE') {
    const t = MACHINE_TYPE_BY_ID[a.group]; const v = t.variants.find((x) => x.tier === a.tier)!; const base = MACHINE_CATALOG.find((x) => x.id === t.base)!;
    const made: MachineItem[] = []; for (let i = 0; i < q.units; i++) made.push(mkMachine({ ...s, machines: [...s.machines, ...made] }, base, v.name, a.unitPrice, v.speedF, v.noiseAdd, 100, `${articleId}|${i}`));
    s.machines = [...s.machines, ...made];
    if (sup.freeMaint) m.maintFree = { ...m.maintFree, ...Object.fromEntries(made.map((x) => [x.id, s.day + 360])) };
    s.liveSuppliers = addSale(s.liveSuppliers, 'MACHINE', base.brand as string, q.total);
  } else m.stock = { ...m.stock, [a.id]: r2((m.stock[a.id] ?? 0) + q.units) };
  return ok(`${q.units}× ${a.name} ${credit ? 'auf Rechnung bestellt' : 'gekauft'} (${q.total.toFixed(2).replace('.', ',')} €).`);
}
export function buyUsed(s: GameData, usedId: string): Res {
  const m0 = marketOf(s); const u = m0.used.find((x) => x.id === usedId); if (!u) return fail('Das Gerät ist nicht mehr im Angebot.');
  if (s.machines.length >= machineSlots(s)) return fail('Kein Stellplatz frei – verkaufe ein Gerät oder erweitere das Lager.');
  const e = areaCheck(s, u.price); if (e) return fail(e);
  const t = MACHINE_TYPE_BY_ID[u.type]; const base = MACHINE_CATALOG.find((x) => x.id === t.base)!; const v = t.variants.find((x) => x.tier === u.tier)!;
  const newPrice = Math.round(base.price * v.priceF);
  spendArea(s, u.price, 'MACHINES', `Maschinen-Börse: ${u.name} (gebraucht, ${u.cond} %)`, false); capexNote(s, u.price);
  s.machines = [...s.machines, mkMachine(s, base, `${u.name} (gebraucht)`, newPrice, v.speedF, v.noiseAdd, u.cond, `used|${u.id}`)];
  s.bazaar = { ...m0, used: m0.used.filter((x) => x.id !== usedId), spent: { ...m0.spent, BOERSE: r2((m0.spent.BOERSE ?? 0) + u.price) } };
  return ok(`${u.name} gebraucht gekauft (Zustand ${u.cond} %).`);
}
export const RENT_TIER_MULT: Record<Tier, number> = { BUDGET: 0.8, STANDARD: 1, PROFI: 1.25, OEKO: 1.4 };
export const rentPrice = (typeId: string, tier: Tier, days: number): number => { const t = MACHINE_TYPE_BY_ID[typeId]; return t ? r2(t.rentPerDay * RENT_TIER_MULT[tier] * days * (days >= 7 ? 0.85 : 1)) : 0; };
export function rentMachine(s: GameData, typeId: string, tier: Tier, days: number): Res {
  const t = MACHINE_TYPE_BY_ID[typeId]; const v = t?.variants.find((x) => x.tier === tier) ?? t?.variants[0]; const d = Math.min(30, Math.max(1, Math.floor(days)));
  if (!t || !v) return fail('Unbekanntes Gerät.');
  if (s.machines.length >= machineSlots(s)) return fail('Kein Stellplatz frei.');
  const fee = rentPrice(typeId, v.tier, d); const e = areaCheck(s, fee); if (e) return fail(e);
  const base = MACHINE_CATALOG.find((x) => x.id === t.base)!; const m = (s.bazaar = { ...marketOf(s) });
  const mach = mkMachine(s, base, `${v.name} (Miete)`, Math.round(base.price * v.priceF), v.speedF, v.noiseAdd, 90, `rent|${typeId}|${d}`);
  spendArea(s, fee, 'LEASING', `Mietpark: ${v.name} ${d} Tag${d > 1 ? 'e' : ''}`, true);
  s.machines = [...s.machines, mach];
  m.rentals = [...m.rentals, { id: mach.id, kind: 'MACHINE', name: v.name, from: s.day, until: s.day + d, perDay: r2(fee / d), machineId: mach.id }];
  return ok(`${v.name} gemietet bis Tag ${s.day + d} (${fee.toFixed(2).replace('.', ',')} €).`);
}
export function rentLift(s: GameData, optId: string, days: number): Res {
  const o = LIFT_RENT.options.find((x) => x.id === optId); const d = Math.min(14, Math.max(1, Math.floor(days))); if (!o) return fail('Unbekannte Bühne.');
  const fee = r2(o.perDay * d); const e = areaCheck(s, fee); if (e) return fail(e);
  const m = (s.bazaar = { ...marketOf(s) });
  spendArea(s, fee, 'LEASING', `Mietpark: ${o.label} ${d} Tag${d > 1 ? 'e' : ''}`, true);
  m.liftUntil = Math.max(m.liftUntil, s.day) + d; m.rentals = [...m.rentals, { id: pureId('rent', `${s.day}|${optId}|${m.rentals.length}`, m.rentals.map((x) => x.id)), kind: 'LIFT', name: o.label, from: s.day, until: m.liftUntil, perDay: o.perDay }];
  return ok(`${o.label}: Hebebühnen-Miete pro Einsatz entfällt bis Tag ${m.liftUntil}.`);
}
export function buyMarketVehicle(s: GameData, vid: string, mode: 'NEW' | 'USED' | 'LEASE'): Res {
  const v = VEHICLE_BY_ID[vid]; if (!v) return fail('Unbekanntes Fahrzeug.');
  if (vid === 'v_privat' && s.fleet.some((x) => x.dealerName === 'Eigenes Auto')) return fail('Dein Privat-PKW steht schon im Fuhrpark.');
  const cost = vid === 'v_privat' ? 0 : mode === 'LEASE' ? v.leaseDown : mode === 'NEW' ? v.newPrice : v.usedPrice;
  const e = areaCheck(s, cost); if (e) return fail(e);
  if (cost > 0) { spendArea(s, cost, 'VEHICLES', `${mode === 'LEASE' ? 'Leasing-Anzahlung' : 'Fahrzeugkauf'} ${v.name}${mode === 'USED' ? ' (gebraucht)' : ''}`, false); capexNote(s, cost); }
  const car: FleetVehicle = { id: pureId('veh', `${s.day}|${vid}|${s.fleet.length}`, s.fleet.map((x) => x.id)), dealerName: vid === 'v_privat' ? 'Eigenes Auto' : 'Großmarkt Fuhrpark', modelName: v.name + (mode === 'USED' ? ' (gebraucht)' : ''), vehicleClass: v.vehicleClass, canCarryHeavyMachines: v.heavy, acquisitionType: mode === 'LEASE' ? 'LEASE' : 'BUY', buyPrice: mode === 'NEW' ? v.newPrice : v.usedPrice, monthlyLease: mode === 'LEASE' ? v.lease : 0, dailyFuel: v.fuelPerDay, condition: mode === 'USED' ? 72 : 100, boughtDay: s.day, mileageKm: mode === 'USED' ? 68000 : 0 };
  car.plate = plateOf(car.id); s.fleet = [...s.fleet, car];
  if (v.osmose && !s.machines.some((x) => x.category === 'OSMOSE' && x.name.includes('Van'))) { const base = MACHINE_CATALOG.find((x) => x.id === 'm_osmose')!; if (s.machines.length < machineSlots(s) + 1) s.machines = [...s.machines, mkMachine(s, base, 'Osmose-Anlage im Van (DI-Tank)', 0, 1.1, 0, 100, `van|${car.id}`)]; }
  return ok(`${v.name} ${mode === 'LEASE' ? 'geleast' : 'gekauft'}.`);
}

// ---------- Hygiene-Service ----------
export const HYGIENE_TYPES = ['UNTERHALT', 'PRAXIS_RKI', 'BEHOERDE', 'PFLEGEHEIM', 'KITA_SCHULE', 'FITNESS', 'SUPERMARKT'];
export const hygieneEligible = (c: { offer: { serviceType: string; segment: string; frequencyPerWeek: number } }): boolean => HYGIENE_TYPES.includes(c.offer.serviceType) && c.offer.frequencyPerWeek > 0;
export const hygieneMarkup = (contractId: string): number => r2(HYG_MARKUP.min + iso(`hyg|${contractId}`) * (HYG_MARKUP.max - HYG_MARKUP.min));
export const hygieneShare = (areaM2: number): number => Math.round(Math.min(1, Math.max(0.2, areaM2 / 300)) * 20) / 20;
const HYG_GROUPS = ['hyg_tp64_', 'hyg_towel_', 'hyg_soap_'];
const takeFrom = (m: MarketState, prefix: string, share: number): number | null => {
  for (const t of TIERS) { const id = prefix + t; if ((m.stock[id] ?? 0) >= share - 1e-9) { m.stock = { ...m.stock, [id]: r2(m.stock[id] - share) }; return (ARTICLE_BY_ID[id]?.unitPrice ?? 0) * share; } }
  return null;
};
export function setHygiene(s: GameData, contractId: string, on: boolean): Res {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return fail('Vertrag nicht gefunden.');
  if (on && !hygieneEligible(c)) return fail('Hygiene-Service gibt es für Büro, Praxis, Pflege, Schule, Fitness und Handel.');
  const m = (s.bazaar = { ...marketOf(s) }); m.hygiene = { ...m.hygiene, [contractId]: on };
  return ok(on ? `Hygiene-Service für ${c.offer.clientName} aktiv (Aufschlag ${Math.round(hygieneMarkup(contractId) * 100)} %).` : 'Hygiene-Service beendet.');
}
function hygieneTick(s: GameData, log: (t: 'INFO' | 'WARNING', x: string) => void): void {
  const m = s.bazaar; if (!m) return; const ids = Object.keys(m.hygiene).filter((k) => m.hygiene[k]); if (!ids.length) return;
  const nm = { ...m, stock: { ...m.stock } }; let rev = 0; let n = 0;
  for (const id of ids) {
    const c = s.contracts.find((x) => x.id === id); if (!c) { delete nm.hygiene[id]; continue; }
    const share = hygieneShare(c.offer.areaM2); const tmp: MarketState = { ...nm, stock: { ...nm.stock } }; let cost = 0; let okAll = true;
    for (const p of HYG_GROUPS) { const x = takeFrom(tmp, p, share); if (x == null) { okAll = false; break; } cost += x; }
    if (!okAll) { if (s.day - (m.hygWarnDay ?? 0) >= 14) { nm.hygWarnDay = s.day; log('WARNING', `Hygiene-Service ${c.offer.clientName}: Papier/Handtücher/Seife im Lager aufgebraucht – Lieferung fällt aus (Großmarkt → Hygiene-Service).`); } continue; }
    nm.stock = tmp.stock; const net = r2(cost * (1 + hygieneMarkup(id))); rev += net; n++;
    const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? r2(net * 0.19) : 0;
    s.invoices.push({ id: pureId('inv', `hyg|${s.day}|${id}`, s.invoices.map((x) => x.id)), clientName: c.offer.clientName, amountNet: net, vatAmount: vat, dueDay: s.day + 14, segment: c.offer.segment, cat: 'ZUSATZ', extras: [{ key: 'chem', label: 'Hygiene-Service (Papier, Handtücher, Seife)', amount: net }] });
  }
  nm.hygRev = r2(nm.hygRev + rev); nm.hygCount += n; s.bazaar = nm;
}

// ---------- Tick (täglich in nextDay) ----------
export function marketTick(s: GameData, log: (t: 'INFO' | 'WARNING' | 'SUCCESS', x: string) => void): void {
  const m0 = s.bazaar; if (!m0 && s.day % 7 !== 0) return; // nichts kaufen = nichts tun (Bot/Altstände unverändert)
  if (!m0) return; const m = (s.bazaar = { ...m0 });
  const wk = weekOf(s.day);
  if (m.week !== wk) { // Wochenwechsel: Wochenangebote + Gebrauchtmarkt
    m.week = wk;
    const pool = ARTICLES.filter((a) => a.cat !== 'MACHINE'); const cnt = 2 + Math.floor(iso(`off|${wk}`) * 2); const seen = new Set<string>(); const offers: { id: string; pct: number }[] = [];
    for (let i = 0; offers.length < cnt && i < 40; i++) { const a = pool[Math.floor(iso(`offp|${wk}|${i}`) * pool.length)]; if (seen.has(a.id)) continue; seen.add(a.id); offers.push({ id: a.id, pct: r2(0.15 + iso(`offv|${wk}|${a.id}`) * 0.15) }); }
    m.offers = offers; m.used = usedPool(wk);
  }
  const due = m.credit.filter((c) => s.day >= c.due); // Kauf auf Rechnung: fällig
  if (due.length) { for (const c of due) { spendArea(s, c.amount, c.cat, `${c.label} (Rechnung beglichen)`, !c.capex); if (c.capex) capexNote(s, c.amount); } m.credit = m.credit.filter((c) => s.day < c.due); log('INFO', `Großhandel: ${due.length} Rechnung(en) beglichen (${r2(due.reduce((a, c) => a + c.amount, 0)).toFixed(2).replace('.', ',')} €).`); }
  const gone = m.rentals.filter((r) => r.kind === 'MACHINE' && s.day > r.until); // Miete abgelaufen: Gerät geht zurück
  if (gone.length) { const ids = new Set(gone.map((r) => r.machineId)); s.machines = s.machines.filter((x) => !ids.has(x.id)); s.contracts = s.contracts.map((c) => (c.assignedMachineId && ids.has(c.assignedMachineId) ? { ...c, assignedMachineId: null } : c)); m.rentals = m.rentals.filter((r) => !(r.kind === 'MACHINE' && s.day > r.until)); log('INFO', `Mietpark: ${gone.map((r) => r.name).join(', ')} zurückgegeben.`); }
  m.rentals = m.rentals.filter((r) => s.day <= r.until + 3);
  if (s.day - m.rebateDay >= 360 && s.day >= 360) { // Jahresrückvergütung ProfiTech
    m.rebateDay = s.day; const sp = m.spent.PROFITECH ?? 0; const reb = r2(sp * (SUPPLIER_BY_ID.PROFITECH.rebate ?? 0));
    if (reb > 0) { s.cash += reb; book(s, 'GEAR_REFUND', reb, 'ProfiTech Jahresrückvergütung'); log('SUCCESS', `ProfiTech Jahresrückvergütung: ${reb.toFixed(2).replace('.', ',')} €.`); }
    m.spent = { ...m.spent, PROFITECH: 0 };
  }
  if (s.day % 7 === 3) hygieneTick(s, (t, x) => log(t === 'WARNING' ? 'WARNING' : 'INFO', x));
}
const NAMES_USED = (t: string, tier: Tier) => MACHINE_TYPE_BY_ID[t].variants.find((v) => v.tier === tier)!;
export function usedPool(wk: number) {
  const n = USED.perWeek[0] + Math.floor(iso(`used|${wk}`) * (USED.perWeek[1] - USED.perWeek[0] + 1)); const out: MarketState['used'] = [];
  for (let i = 0; i < n; i++) {
    const t = MACHINE_TYPES[Math.floor(iso(`ut|${wk}|${i}`) * MACHINE_TYPES.length)]; const v = t.variants[Math.floor(iso(`uv|${wk}|${i}`) * t.variants.length)]; const base = MACHINE_CATALOG.find((x) => x.id === t.base); if (!base) continue;
    const cond = Math.round(USED.condMin + iso(`uc|${wk}|${i}`) * (USED.condMax - USED.condMin)); const disc = USED.discMin + (USED.discMax - USED.discMin) * (1 - (cond - USED.condMin) / (USED.condMax - USED.condMin)) * 0.5 + iso(`ud|${wk}|${i}`) * (USED.discMax - USED.discMin) * 0.5;
    out.push({ id: `used_${wk}_${i}`, type: t.id, tier: v.tier, name: NAMES_USED(t.id, v.tier).name, price: Math.round(base.price * v.priceF * (1 - Math.min(USED.discMax, Math.max(USED.discMin, disc)))), cond, week: wk });
  }
  return out;
}
/** Ein Aufruf bei erstem Öffnen des Großmarkts: Wochenangebote/Gebrauchtmarkt anlegen (damit die Ansicht nie leer ist). */
export function ensureMarket(s: GameData): void {
  const m = s.bazaar ?? emptyMarket(); const wk = weekOf(s.day); if (m.week === wk && s.bazaar) return;
  s.bazaar = m; marketTick(s, () => undefined);
}
/** Preis-/Aufwandsvergleich für Produktkarten: je Stufe Literpreis, Verbrauch/100 m² und Kosten/100 m². */
export function tierTable(s: GameData, group: string, supplier?: MSupplierId): { tier: Tier; id: string; pricePerUnit: number; use100: number; cost100: number; eff: (typeof TIER_INFO)[Tier] }[] {
  const g = CHEM_BY_GROUP[group]; if (!g) return [];
  return (g.tiers ?? TIERS).map((t) => { const a = ARTICLE_BY_ID[`ch_${group}_${t}`]; const sp = supplier ? SUPPLIER_BY_ID[supplier].priceMult : 1; const se = seasonPct(s, a).pct; const p = r2(a.unitPrice * sp * (1 + se) * (1 - offerPct(marketOf(s), a.id))); return { tier: t, id: a.id, pricePerUnit: p, use100: use100Of(g, t), cost100: r2(p * use100Of(g, t)), eff: TIER_INFO[t] }; });
}
export { CHEMICAL_BY_ID };
