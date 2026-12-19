/**
 * v1.59 Einkauf über die 5 Kanäle (rein auf geklontem GameData): Preis (Staffel, Wochenangebot), Versand je Kanal, Lieferverzug (Hash),
 * Lagerplatz in ECHTEN Litern, Buchung über `spendArea` (Journal = Kasse). Ohne Käufe bleibt alles neutral.
 */
import type { GameData } from '../types/state';
import { OFFER_BY_ID, PRODUCT_BY_ID, type ChemOffer, type ChemProduct } from '../data/chemCatalog';
import { SHOPS, shipDelay, shipFee, staffelPct, type ShopId } from '../data/chemShops';
import { CREDIT } from '../data/suppliers';
import { areaCheck, spendArea } from './spend';
import { chemStorageCap } from './suppliers';
import { realStock, type ChemX } from './chemCompat';
import { iso } from './dynamics';
import { noteSize, defaultSize } from './gebinde';
import { marketOf } from './marketFx';
import { pureId } from './rng';
import { repPrivate, starsOf } from './reputation2';

const r2 = (n: number): number => Math.round(n * 100) / 100;
export type OrderRes = { ok: boolean; message: string };
export interface OrderLine { offerId: string; qty: number }
export interface QuoteLine { offer: ChemOffer; product: ChemProduct; qty: number; list: number; staffelPct: number; dealPct: number; total: number; realL: number; eqL: number }
export interface ChemQuote {
  ok: boolean; reason?: string; lines: QuoteLine[]; subtotal: number; fee: number; total: number; realL: number; free: number; fits: boolean; saved: number; delay: number;
  fees: Partial<Record<ShopId, number>>; canCredit: boolean; affordable: boolean; shops: ShopId[];
}
/** Wochenangebot des Fachgroßhandels (−15 %), deterministisch je Woche und Artikel. */
export const weekDealPct = (day: number, o: Pick<ChemOffer, 'id' | 'shop'>): number => o.shop === 'FACHGROSS' && iso(`wk|${Math.floor(day / 7)}|${o.id}`) < 0.1 ? 0.15 : 0;
export const chemX = (s: GameData): ChemX => (s.chemx ??= {});
const pendingReal = (s: Pick<GameData, 'chemx'>): number => (s.chemx?.pending ?? []).reduce((a, p) => a + p.real, 0);
export const chemFree = (s: GameData): number => Math.max(0, r2(chemStorageCap(s) - realStock(s) - pendingReal(s)));

export function quoteChem(s: GameData, lines: OrderLine[]): ChemQuote {
  const out: QuoteLine[] = []; const sub: Partial<Record<ShopId, number>> = {}; let reason: string | undefined;
  for (const l of lines) {
    const o = OFFER_BY_ID[l.offerId]; if (!o) { reason = 'Angebot nicht gefunden.'; continue; } const p = PRODUCT_BY_ID[o.productId]; const qty = Math.max(1, Math.floor(l.qty));
    if (s.day < SHOPS[o.shop].openDay) { reason = `${SHOPS[o.shop].name} ist noch nicht verfügbar.`; continue; }
    const st = staffelPct(o.shop, qty); const dl = weekDealPct(s.day, o); const list = r2(o.price * qty); const total = r2(list * (1 - st) * (1 - dl));
    out.push({ offer: o, product: p, qty, list, staffelPct: st, dealPct: dl, total, realL: p.granulate ? 0 : r2(o.pack * qty), eqL: r2(o.eq * qty) }); sub[o.shop] = r2((sub[o.shop] ?? 0) + total);
  }
  const shops = Object.keys(sub) as ShopId[]; const fees: Partial<Record<ShopId, number>> = {};
  for (const sh of shops) { fees[sh] = shipFee(sh, sub[sh]!); if (sub[sh]! < SHOPS[sh].minOrder) reason = `${SHOPS[sh].name}: Mindestbestellwert ${SHOPS[sh].minOrder} €.`; }
  const subtotal = r2(Object.values(sub).reduce((a, x) => a + (x ?? 0), 0)); const fee = r2(Object.values(fees).reduce((a, x) => a + (x ?? 0), 0));
  const realL = r2(out.reduce((a, x) => a + x.realL, 0)); const free = chemFree(s); const fits = realL <= free + 1e-9;
  const canCredit = shops.length === 1 && shops[0] === 'FACHGROSS' && (starsOf(repPrivate(s)) >= CREDIT.minStars || !!s.legacy?.includes('EINKAUF'));
  const total = r2(subtotal + fee);
  const delay = Math.max(0, ...shops.map((sh) => shipDelay(sh, iso(`${s.day}|${sh}|${lines.map((x) => x.offerId).join(',')}|dl`))));
  const saved = r2(out.reduce((a, x) => a + (x.list - x.total), 0));
  return { ok: !reason && out.length > 0, reason, lines: out, subtotal, fee, total, realL, free, fits, saved, delay, fees, canCredit, affordable: s.cash >= total, shops };
}
function deposit(s: GameData, p: ChemProduct, o: ChemOffer, qty: number): void {
  if (p.granulate) { const x = chemX(s); x.gran = { ...x.gran, [p.granulate.stockId]: r2((x.gran?.[p.granulate.stockId] ?? 0) + o.pack * qty) }; return; }
  const eq = r2(o.eq * qty); const real = o.pack * qty; const key = `${p.serves}|${p.ph}`; const ex = s.chemicals.find((c) => c.brandId === p.serves && c.phGroup === p.ph);
  const L0 = ex?.litersRemaining ?? 0; const rpe0 = chemX(s).rpe?.[key] ?? 1; const L1 = L0 + eq;
  chemX(s).rpe = { ...chemX(s).rpe, [key]: L1 > 0 ? Math.max(0.01, (L0 * rpe0 + real) / L1) : 1 };
  s.chemicals = ex ? s.chemicals.map((c) => (c === ex ? { ...c, litersRemaining: r2(c.litersRemaining + eq) } : c)) : [...s.chemicals, { brandId: p.serves, phGroup: p.ph, litersRemaining: eq }];
  noteSize(s, p.serves, p.ph, o.pack); if (p.id === 'entschaeumer') chemX(s).entsch = r2((chemX(s).entsch ?? 0) + real);
}
/** Mehrere Positionen bestellen (Versand je Kanal einmal). */
export function buyChemBatch(s: GameData, lines: OrderLine[], opts: { onCredit?: boolean } = {}): OrderRes {
  const q = quoteChem(s, lines); if (!q.ok) return { ok: false, message: q.reason ?? 'Nichts zu bestellen.' };
  if (!q.fits) return { ok: false, message: `Zu wenig Lagerplatz: ${q.free.toFixed(1).replace('.', ',')} l frei, benötigt ${q.realL.toFixed(1).replace('.', ',')} l. Tipp: Lager ausbauen oder weniger bestellen.` };
  const credit = !!opts.onCredit && q.canCredit; if (opts.onCredit && !credit) return { ok: false, message: 'Kauf auf Rechnung nur beim Profi-Fachgroßhandel und ab 3,5 ★ (Privatreputation).' };
  if (!credit) { const e = areaCheck(s, q.total); if (e) return { ok: false, message: e }; }
  const names = q.lines.map((x) => `${x.qty}× ${x.product.name} (${x.offer.sizeLabel})`).join(', ');
  const label = `Chemie ${q.shops.map((sh) => SHOPS[sh].name).join(' + ')}: ${names.length > 90 ? `${q.lines.length} Positionen` : names}`;
  if (credit) {
    const m = (s.bazaar = { ...marketOf(s) }); const days = Math.round(CREDIT.days[0] + iso(`${s.day}|${lines[0].offerId}|cr`) * (CREDIT.days[1] - CREDIT.days[0]));
    m.credit = [...m.credit, { id: pureId('crd', `${s.day}|${lines[0].offerId}|${m.credit.length}`, m.credit.map((x) => x.id)), amount: q.total, due: s.day + days, label, cat: 'CHEMICALS', capex: false, supplier: 'GROSS' }];
  } else spendArea(s, q.total, 'CHEMICALS', label, true);
  const x = chemX(s); x.orders = (x.orders ?? 0) + 1; x.saved = r2((x.saved ?? 0) + q.saved); x.spent = { ...x.spent };
  for (const sh of q.shops) x.spent[sh] = r2((x.spent[sh] ?? 0) + q.lines.filter((l) => l.offer.shop === sh).reduce((a, l) => a + l.total, 0) + (q.fees[sh] ?? 0));
  if (q.delay > 0) {
    x.pending = [...(x.pending ?? [])];
    for (const l of q.lines) x.pending.push({ id: pureId('cxp', `${s.day}|${l.offer.id}|${x.pending.length}`, x.pending.map((p) => p.id)), day: s.day + q.delay, brand: l.product.serves, ph: l.product.ph, eq: l.eqL, real: l.realL, pack: l.offer.pack, label: `${l.qty}× ${l.product.name}`, gran: l.product.granulate ? `${l.product.id}|${l.offer.id}|${l.qty}` : undefined });
  } else for (const l of q.lines) deposit(s, l.product, l.offer, l.qty);
  return { ok: true, message: `${credit ? 'Auf Rechnung bestellt' : 'Gekauft'}: ${names.length > 80 ? `${q.lines.length} Positionen` : names} · ${q.total.toFixed(2).replace('.', ',')} €${q.fee > 0 ? ` (Versand ${q.fee.toFixed(2).replace('.', ',')} €)` : ''}${q.delay > 0 ? ` · Lieferung in ${q.delay} Tag${q.delay > 1 ? 'en' : ''}` : ' · sofort im Lager'}.` };
}
export const buyChem = (s: GameData, offerId: string, qty: number, opts: { onCredit?: boolean } = {}): OrderRes => buyChemBatch(s, [{ offerId, qty }], opts);
/** Verzögerte Lieferungen einbuchen (täglich aus `nextDay`; ohne Bestellungen ein No-op). */
export function deliverChem(s: GameData, log: (type: 'INFO', text: string) => void): void {
  const x = s.chemx; if (!x?.pending?.length) return; const due = x.pending.filter((p) => s.day >= p.day); if (!due.length) return;
  x.pending = x.pending.filter((p) => s.day < p.day);
  for (const p of due) {
    if (p.gran) { const [pid, oid, qty] = p.gran.split('|'); const pr = PRODUCT_BY_ID[pid]; const of = OFFER_BY_ID[oid]; if (pr && of) deposit(s, pr, of, +qty); }
    else { const prod = Object.values(PRODUCT_BY_ID).find((q) => q.serves === p.brand && q.ph === p.ph && !q.granulate)!; const pk = p.eq > 0 ? p.real / p.eq : 1; const ex = s.chemicals.find((c) => c.brandId === p.brand && c.phGroup === p.ph); const key = `${p.brand}|${p.ph}`; const L0 = ex?.litersRemaining ?? 0; const rpe0 = x.rpe?.[key] ?? 1; const L1 = L0 + p.eq;
      x.rpe = { ...x.rpe, [key]: L1 > 0 ? Math.max(0.01, (L0 * rpe0 + p.real) / L1) : pk }; void prod;
      s.chemicals = ex ? s.chemicals.map((c) => (c === ex ? { ...c, litersRemaining: r2(c.litersRemaining + p.eq) } : c)) : [...s.chemicals, { brandId: p.brand, phGroup: p.ph, litersRemaining: p.eq }];
      noteSize(s, p.brand, p.ph, p.pack ?? defaultSize(p.brand, p.ph));
      if (/Entschäumer/.test(p.label)) x.entsch = r2((x.entsch ?? 0) + p.real); }
    log('INFO', `📦 Lieferung eingetroffen: ${p.label}.`);
  }
}
