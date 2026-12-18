/**
 * v1.60 Kleinteile-Berater (rein): Aufgabe (dieselben 12 wie im Chemie-Berater) → nötige Kleinteile + 3 Sets
 * 🟡 Budget-Start (Drogerie/Baumarkt, kleine Packung) · 🟢 Empfehlung (bester Stückpreis, ~30 Einsätze) · 🔵 Profi (Fachhandel, ~60 Einsätze + Zusatzartikel).
 */
import type { GameData } from '../types/state';
import { SUP_BY_ID, type SupItem, type SupOffer } from '../data/suppliesCatalog';
import { SHOPS, type ShopId } from '../data/chemShops';
import type { OrderLine } from './chemOrder';
import { quoteSup, type SupQuote } from './suppliesOrder';
import { isTracked, supNeeds, supStock, visitsLeft } from './suppliesCompat';
import { selOf } from './chemCompat';
import type { TierKey } from './chemAdvisor';

export const SUP_TASKS: Record<string, { items: string[]; pro: string[] }> = {
  wohnung: { items: ['sack_klein', 'mf_set', 'schwamm_w', 'wc_set', 'fugenbuerste', 'hs_nitril', 'kappe'], pro: ['radierer', 'sprueh', 'etiketten'] },
  buero: { items: ['mopp', 'mf_set', 'glastuch', 'sack_klein', 'kappe', 'hs_nitril'], pro: ['vliesbeutel', 'pad_diamant', 'sprueh', 'etiketten'] },
  praxis: { items: ['mopp_einweg', 'vlies_eimer', 'mf_set', 'hs_nitril', 'ueberschuh', 'maske_ffp2'], pro: ['hs_chem', 'brille', 'hepa', 'etiketten'] },
  lino: { items: ['pad_gruen', 'pad_weiss', 'sauglippe', 'mopp', 'hs_chem', 'brille', 'abdeck', 'rutsch'], pro: ['phstrips', 'wanddos'] },
  bau: { items: ['klingen', 'glashobel', 'pad_melamin', 'sack_gross', 'ueberschuh', 'maske_ffp3', 'hepa', 'abdeck', 'hs_chem', 'brille'], pro: ['knie', 'vliesbeutel', 'kehr'] },
  winter: { items: ['gummi', 'einwascher', 'glastuch', 'koecher', 'hs_nitril'], pro: ['klingen', 'glashobel', 'tds'] },
  kueche: { items: ['lavette', 'mf_set', 'schwamm_w', 'grill', 'schaber', 'hs_chem', 'kappe'], pro: ['wanddos', 'sprueh', 'etiketten', 'radierer'] },
  teppich: { items: ['vliesbeutel', 'hs_nitril', 'kappe', 'sprueh'], pro: ['phstrips', 'maske_ffp2'] },
  solar: { items: ['gummi', 'einwascher', 'harz', 'tds', 'koecher', 'hs_nitril'], pro: ['glashobel', 'klingen'] },
  graffiti: { items: ['schaber', 'klingen', 'abdeck', 'hs_chem', 'brille', 'maske_ffp3', 'sack_gross'], pro: ['knie'] },
  reinraum: { items: ['mopp_einweg', 'vlies_eimer', 'mf_pack', 'hepa', 'ueberschuh', 'hs_nitril'], pro: ['maske_ffp2', 'etiketten', 'phstrips'] },
  garage: { items: ['kehr', 'greifer', 'sack_gross', 'rutsch', 'hs_chem', 'brille', 'knie'], pro: ['pad_gruen', 'wanddos'] },
};
const SHOPS_BY_TIER: Record<TierKey, ShopId[]> = { BUDGET: ['DROGERIE', 'BAUMARKT'], EMPFEHLUNG: ['DROGERIE', 'BAUMARKT', 'B2B_ONLINE', 'FACHGROSS', 'SPEZIAL'], PROFI: ['FACHGROSS', 'SPEZIAL', 'B2B_ONLINE'] };
const TARGET: Record<TierKey, number> = { BUDGET: 10, EMPFEHLUNG: 30, PROFI: 60 };
/** Passende Packung und Menge je Stufe (Ziel: Einsätze, die der Satz hält). */
export function pickSupOffer(it: SupItem, tier: TierKey, excl: ShopId[] = []): { offer: SupOffer; qty: number } {
  const target = TARGET[tier]; const avail = it.offers.filter((o) => !excl.includes(o.shop)); const base = avail.length ? avail : it.offers; const pool = (list: ShopId[]) => base.filter((o) => list.includes(o.shop));
  const need = Math.max(1, Math.ceil(target / it.life)); // Einheiten
  let offer: SupOffer;
  if (tier === 'BUDGET') { const b = pool(SHOPS_BY_TIER.BUDGET); offer = [...(b.length ? b : base)].sort((x, y) => x.price - y.price)[0]; }
  else { const p = pool(SHOPS_BY_TIER[tier]); const list = p.length ? p : base; const sane = list.filter((o) => o.pack <= Math.max(need * 2, 2)); offer = [...(sane.length ? sane : list)].sort((x, y) => x.unitPrice - y.unitPrice || x.price - y.price)[0]; }
  return { offer, qty: Math.min(10, Math.max(1, Math.ceil(need / offer.pack))) };
}
/** „Schon genug“: ≥ 15 Einsätze Vorrat. */
export const hasEnoughSup = (s: GameData, id: string): boolean => visitsLeft(s, id) >= 15;
export interface SupLine { item: SupItem; offer: SupOffer; qty: number; skip: boolean; total: number }
export interface SupBundle { tier: TierKey; taskId: string; lines: SupLine[]; order: OrderLine[]; quote: SupQuote; skipped: number; visits: number }
export function supBundlesFor(s: GameData, taskId: string): SupBundle[] {
  const t = SUP_TASKS[taskId]; if (!t) return [];
  return (['BUDGET', 'EMPFEHLUNG', 'PROFI'] as TierKey[]).map((tier) => {
    const ids = tier === 'PROFI' ? [...t.items, ...t.pro] : t.items;
    const build = (excl: ShopId[]): SupLine[] => ids.map((id) => { const item = SUP_BY_ID[id]; const { offer, qty } = pickSupOffer(item, tier, excl); return { item, offer, qty, skip: hasEnoughSup(s, id), total: Math.round(offer.price * qty * 100) / 100 }; });
    let lines = build([]); const excl: ShopId[] = []; // Kanäle unter Mindestbestellwert (B2B 15 €) ausschließen → andere Kanäle
    for (let k = 0; k < 3; k++) { const sub: Partial<Record<ShopId, number>> = {}; for (const l of lines) if (!l.skip) sub[l.offer.shop] = (sub[l.offer.shop] ?? 0) + l.total; const low = (Object.keys(sub) as ShopId[]).filter((sh) => sub[sh]! < SHOPS[sh].minOrder && !excl.includes(sh)); if (!low.length) break; excl.push(...low); lines = build(excl); }
    const order = lines.filter((l) => !l.skip).map((l) => ({ offerId: l.offer.id, qty: l.qty }));
    return { tier, taskId, lines, order, quote: quoteSup(s, order), skipped: lines.filter((l) => l.skip).length, visits: TARGET[tier] };
  });
}
/** Katalog-Badges. */
export type SupBadge = 'CONTRACTS' | 'NEW' | 'EMPTY';
export function supBadges(s: GameData, it: SupItem): SupBadge[] {
  const out: SupBadge[] = [];
  if (s.contracts.some((c) => supNeeds(c.offer, undefined, undefined, !!selOf(s, c.id)?.p.ghs.includes('GHS05')).some((u) => u.id === it.id) || s.contracts.some((cc) => { const m = s.machines.find((x) => x.id === cc.assignedMachineId); return supNeeds(cc.offer, m, s.supx?.sel?.[cc.id], false).some((u) => u.id === it.id); }))) out.push('CONTRACTS');
  if (it.life <= 400 && ['sack_klein', 'hs_nitril', 'mf_set', 'schwamm_w', 'kappe', 'mopp', 'sprueh'].includes(it.id)) out.push('NEW');
  if (isTracked(s, it.id) && supStock(s, it.id) <= 0.04) out.push('EMPTY');
  return out;
}
