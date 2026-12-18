/**
 * v1.60 Einkauf von Kleinteilen über die 5 Kanäle (rein): gleiche Regeln wie `chemOrder.ts` (Staffel, Wochenangebot, Versand, Lieferverzug, Rechnungskauf),
 * aber Platz im eigenen Kleinteile-Regal (kein Chemielager). Buchung über `spendArea` (Journal = Kasse).
 */
import type { GameData } from '../types/state';
import { SUP_BY_ID, SUP_OFFER_BY_ID, type SupItem, type SupOffer } from '../data/suppliesCatalog';
import { SHOPS, shipDelay, shipFee, staffelPct, type ShopId } from '../data/chemShops';
import { CREDIT } from '../data/suppliers';
import { areaCheck, spendArea } from './spend';
import { iso } from './dynamics';
import { marketOf } from './marketFx';
import { pureId } from './rng';
import { repPrivate, starsOf } from './reputation2';
import { weekDealPct, type OrderLine, type OrderRes } from './chemOrder';
import { shelfFree, supX } from './suppliesCompat';

const r2 = (n: number): number => Math.round(n * 100) / 100;
export interface SupQuoteLine { offer: SupOffer; item: SupItem; qty: number; list: number; staffelPct: number; dealPct: number; total: number; units: number; vol: number }
export interface SupQuote { ok: boolean; reason?: string; lines: SupQuoteLine[]; subtotal: number; fee: number; total: number; vol: number; free: number; fits: boolean; saved: number; delay: number; fees: Partial<Record<ShopId, number>>; canCredit: boolean; affordable: boolean; shops: ShopId[] }

export function quoteSup(s: GameData, lines: OrderLine[]): SupQuote {
  const out: SupQuoteLine[] = []; const sub: Partial<Record<ShopId, number>> = {}; let reason: string | undefined;
  for (const l of lines) {
    const o = SUP_OFFER_BY_ID[l.offerId]; if (!o) { reason = 'Angebot nicht gefunden.'; continue; } const item = SUP_BY_ID[o.itemId]; const qty = Math.max(1, Math.floor(l.qty));
    const st = staffelPct(o.shop, qty); const dl = weekDealPct(s.day, o); const list = r2(o.price * qty); const total = r2(list * (1 - st) * (1 - dl)); const units = o.pack * qty;
    out.push({ offer: o, item, qty, list, staffelPct: st, dealPct: dl, total, units, vol: r2(units * item.vol) }); sub[o.shop] = r2((sub[o.shop] ?? 0) + total);
  }
  const shops = Object.keys(sub) as ShopId[]; const fees: Partial<Record<ShopId, number>> = {};
  for (const sh of shops) { fees[sh] = shipFee(sh, sub[sh]!); if (sub[sh]! < SHOPS[sh].minOrder) reason = `${SHOPS[sh].name}: Mindestbestellwert ${SHOPS[sh].minOrder} €.`; }
  const subtotal = r2(Object.values(sub).reduce((a, x) => a + (x ?? 0), 0)); const fee = r2(Object.values(fees).reduce((a, x) => a + (x ?? 0), 0)); const total = r2(subtotal + fee);
  const vol = r2(out.reduce((a, x) => a + x.vol, 0)); const free = shelfFree(s);
  const canCredit = shops.length === 1 && shops[0] === 'FACHGROSS' && (starsOf(repPrivate(s)) >= CREDIT.minStars || !!s.legacy?.includes('EINKAUF'));
  const delay = Math.max(0, ...shops.map((sh) => shipDelay(sh, iso(`${s.day}|${sh}|${lines.map((x) => x.offerId).join(',')}|sdl`))));
  return { ok: !reason && out.length > 0, reason, lines: out, subtotal, fee, total, vol, free, fits: vol <= free + 1e-9, saved: r2(out.reduce((a, x) => a + (x.list - x.total), 0)), delay, fees, canCredit, affordable: s.cash >= total, shops };
}
const deposit = (s: GameData, itemId: string, units: number): void => { const x = supX(s); x.stock = { ...x.stock, [itemId]: r2((x.stock?.[itemId] ?? 0) + units) }; };
export function buySupBatch(s: GameData, lines: OrderLine[], opts: { onCredit?: boolean } = {}): OrderRes {
  const q = quoteSup(s, lines); if (!q.ok) return { ok: false, message: q.reason ?? 'Nichts zu bestellen.' };
  if (!q.fits) return { ok: false, message: `Zu wenig Platz im Kleinteile-Regal: ${q.free.toFixed(1).replace('.', ',')} frei, benötigt ${q.vol.toFixed(1).replace('.', ',')}. Tipp: Lager ausbauen oder weniger bestellen.` };
  const credit = !!opts.onCredit && q.canCredit; if (opts.onCredit && !credit) return { ok: false, message: 'Kauf auf Rechnung nur beim Profi-Fachgroßhandel und ab 3,5 ★ (Privatreputation).' };
  if (!credit) { const e = areaCheck(s, q.total); if (e) return { ok: false, message: e }; }
  const names = q.lines.map((x) => `${x.qty}× ${x.item.name} (${x.offer.sizeLabel})`).join(', ');
  const label = `Kleinteile ${q.shops.map((sh) => SHOPS[sh].name).join(' + ')}: ${names.length > 90 ? `${q.lines.length} Positionen` : names}`;
  if (credit) {
    const m = (s.bazaar = { ...marketOf(s) }); const days = Math.round(CREDIT.days[0] + iso(`${s.day}|${lines[0].offerId}|scr`) * (CREDIT.days[1] - CREDIT.days[0]));
    m.credit = [...m.credit, { id: pureId('crd', `${s.day}|${lines[0].offerId}|s${m.credit.length}`, m.credit.map((x) => x.id)), amount: q.total, due: s.day + days, label, cat: 'CHEMICALS', capex: false, supplier: 'GROSS' }];
  } else spendArea(s, q.total, 'CHEMICALS', label, true);
  const x = supX(s); x.orders = (x.orders ?? 0) + 1; x.saved = r2((x.saved ?? 0) + q.saved); x.spent = { ...x.spent };
  for (const sh of q.shops) x.spent[sh] = r2((x.spent[sh] ?? 0) + q.lines.filter((l) => l.offer.shop === sh).reduce((a, l) => a + l.total, 0) + (q.fees[sh] ?? 0));
  if (q.delay > 0) {
    x.pending = [...(x.pending ?? [])];
    for (const l of q.lines) x.pending.push({ id: pureId('sxp', `${s.day}|${l.offer.id}|${x.pending.length}`, x.pending.map((p) => p.id)), day: s.day + q.delay, itemId: l.item.id, units: l.units, label: `${l.qty}× ${l.item.name}` });
    x.stock = { ...x.stock }; for (const l of q.lines) if (x.stock[l.item.id] === undefined) x.stock[l.item.id] = 0; // Artikel wird ab Bestellung „verfolgt“
  } else for (const l of q.lines) deposit(s, l.item.id, l.units);
  return { ok: true, message: `${credit ? 'Auf Rechnung bestellt' : 'Gekauft'}: ${names.length > 80 ? `${q.lines.length} Positionen` : names} · ${q.total.toFixed(2).replace('.', ',')} €${q.fee > 0 ? ` (Versand ${q.fee.toFixed(2).replace('.', ',')} €)` : ''}${q.delay > 0 ? ` · Lieferung in ${q.delay} Tag${q.delay > 1 ? 'en' : ''}` : ' · sofort im Regal'}.` };
}
export const buySup = (s: GameData, offerId: string, qty: number, opts: { onCredit?: boolean } = {}): OrderRes => buySupBatch(s, [{ offerId, qty }], opts);
/** Verzögerte Lieferungen einbuchen (täglich aus `nextDay`; ohne Bestellungen ein No-op). */
export function deliverSup(s: GameData, log: (type: 'INFO', text: string) => void): void {
  const x = s.supx; if (!x?.pending?.length) return; const due = x.pending.filter((p) => s.day >= p.day); if (!due.length) return;
  x.pending = x.pending.filter((p) => s.day < p.day);
  for (const p of due) { deposit(s, p.itemId, p.units); log('INFO', `📦 Lieferung eingetroffen: ${p.label}.`); }
}
