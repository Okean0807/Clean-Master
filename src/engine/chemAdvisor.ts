/**
 * v1.59 Chemie-Berater (rein): Aufgabe → benötigte Produkte, Begründung und 3 fertige Sets
 * 🟡 Budget-Start (Drogerie/Baumarkt) · 🟢 Empfehlung (ausgewogenes Konzentrat) · 🔵 Profi/Öko-Maximum.
 */
import type { GameData } from '../types/state';
import type { JobOffer, ServiceType } from '../types/game';
import { PRODUCT_BY_ID, type ChemOffer, type ChemProduct } from '../data/chemCatalog';
import type { ShopId } from '../data/chemShops';
import { checkProduct, surfaceTags, type CompatIssue } from './chemCompat';
import { quoteChem, type ChemQuote, type OrderLine } from './chemOrder';
import { chemStorageCap } from './suppliers';

export type TierKey = 'BUDGET' | 'EMPFEHLUNG' | 'PROFI';
export const TIER_META: Record<TierKey, { icon: string; label: string; sub: string }> = {
  BUDGET: { icon: '🟡', label: 'Budget-Start', sub: 'Drogerie/Baumarkt – sofort, aber teurer pro 100 m²' },
  EMPFEHLUNG: { icon: '🟢', label: 'Empfehlung', sub: 'Ausgewogenes Konzentrat – gute Kosten, volle Eignung' },
  PROFI: { icon: '🔵', label: 'Profi / Öko', sub: 'Fachhandel mit Nachweisen (VAH, HACCP, Öko)' },
};
export interface AdvTask { id: string; icon: string; label: string; svc: ServiceType[]; products: string[]; why: Record<string, string> }
const T = (id: string, icon: string, label: string, svc: ServiceType[], products: string[], why: Record<string, string>): AdvTask => ({ id, icon, label, svc, products, why });
export const ADV_TASKS: AdvTask[] = [
  T('wohnung', '🏠', 'Wohnung / Sanitär', ['HAUSHALT', 'FERIENWOHNUNG', 'TREPPENHAUS'], ['allzweck', 'san_unterhalt', 'glas_konz', 'entkalker'], { allzweck: 'Fliesen, Möbel, Böden – pH 8–10, schonend.', san_unterhalt: 'Kalk und Seifenreste (pH 2,5–4) – nur auf säurefesten Flächen.', glas_konz: 'Streifenfrei auf Fenstern und Spiegeln.', entkalker: 'Kalk an Armaturen und in der Küche.' }),
  T('buero', '🏢', 'Büro mit Marmor', ['BEHOERDE', 'KITA_SCHULE', 'EVENT_MESSE'], ['neutral', 'naturstein', 'tensidfrei', 'kunststoff'], { neutral: 'pH 7 – schont Marmor und Parkett.', naturstein: 'Säurefrei und imprägnierend: Marmor bleibt matt-seidig statt stumpf.', tensidfrei: 'Rückstandsfrei für Glas und Tischplatten.', kunststoff: 'Büromöbel und Tastaturen antistatisch.' }),
  T('praxis', '🩺', 'Zahnarztpraxis (RKI)', ['PRAXIS_RKI', 'PFLEGEHEIM'], ['vah_flaechen', 'schnelldes', 'san_unterhalt', 'sporizid'], { vah_flaechen: 'VAH/RKI-gelistet – Pflicht für Behandlungsräume.', schnelldes: 'Schnelle Zwischendesinfektion (1 min), rückstandsfrei.', san_unterhalt: 'Sanitär täglich, in Praxen nach Plan.', sporizid: 'Für Ausbrüche (C. difficile) – nur nach Anordnung.' }),
  T('lino', '🧽', 'Grundreinigung Linoleum/PVC', ['SONDER_BODEN'], ['lino_grund', 'polymer', 'automat', 'entschaeumer'], { lino_grund: 'pH ≤ 9,5 – ein PVC-Stripper (pH 13) würde Linoleum zerstören.', polymer: 'Schutzfilm nach der Grundreinigung.', automat: 'Schaumarm für die Scheuersaugmaschine.', entschaeumer: 'Bricht Schaum im Tank (Tempo, Verschleiß).' }),
  T('bau', '🏗', 'Nach der Baustelle', ['BAUEND', 'WOHNUNGSEND'], ['zement', 'kleber', 'allzweck', 'feinsteinzeug'], { zement: 'Säure (pH 0,5–1) löst Zementschleier – nie auf Marmor/Alu/Chrom.', kleber: 'Klebereste, Etiketten und Silikon.', allzweck: 'Feinreinigung aller abwaschbaren Flächen.', feinsteinzeug: 'Fugenschleier und Fett auf Feinsteinzeug.' }),
  T('winter', '❄️', 'Schaufenster im Winter', ['ROLLLADEN', 'GLAS'], ['glas_konz', 'frost', 'tensidfrei'], { glas_konz: 'Einwascher-Konzentrat, günstig und streifenfrei.', frost: 'Frostschutz bis −15 °C – sonst friert das Wasser am Fenster.', tensidfrei: 'Ohne Tensidfilm für klare Scheiben.' }),
  T('kueche', '🍳', 'Großküche / Hotel (HACCP)', ['SUPERMARKT', 'AUTOHAUS'], ['haccp_fett', 'des_kueche', 'kombi', 'entkalker', 'edelstahl'], { haccp_fett: 'Parfümfrei, IHO/HACCP – keine Geruchs-/Rückstandsübertragung.', des_kueche: 'Desinfizierend (IHO/DVG) für Arbeitsflächen.', kombi: 'Kombidämpfer und Klarspüler.', entkalker: 'Kalk in Küche und Kaffeemaschinen.', edelstahl: 'Edelstahl pflegen, lebensmittelsicher.' }),
  T('teppich', '🛋', 'Teppich & Polster', ['TEPPICH_POLSTER'], ['teppich', 'entschaeumer', 'enzym'], { teppich: 'Schaumarm für Sprühextraktion.', entschaeumer: 'Verhindert Schaum im Schmutzwassertank.', enzym: 'Baut Gerüche (Haustier, Nässe) ab.' }),
  T('solar', '☀️', 'Solar & Fassade', ['FASSADE_SOLAR', 'DACHRINNE'], ['pv', 'algen', 'glas_konz', 'frost'], { pv: 'Filmfrei auf Solarmodulen – kein Ertragsverlust.', algen: 'Algen und Moos auf Putz und Pflaster.', glas_konz: 'Glasflächen und Rahmen.', frost: 'Nur bei Frost.' }),
  T('graffiti', '🎨', 'Graffiti-Entfernung', ['GRAFFITI'], ['graffiti', 'algen'], { graffiti: 'Gel löst Farbe, Opferschicht schützt die Wand danach.', algen: 'Fassade nach der Entfernung nachreinigen.' }),
  T('reinraum', '🖥', 'Serverraum & Reinraum (ESD)', ['SERVERRAUM', 'REINRAUM'], ['esd', 'reinraum_ipa', 'vah_flaechen'], { esd: 'Erhält die Ableitfähigkeit – nie Polymerfilm auf ESD-Böden.', reinraum_ipa: 'IPA 70 %, partikelarm, steril.', vah_flaechen: 'Desinfektion nach Plan.' }),
  T('garage', '🏭', 'Halle, Garage & Winterdienst', ['TIEFGARAGE', 'WINTERDIENST', 'BRAND_WASSER', 'MESSIE', 'NOTDIENST_BIO', 'OEPNV'], ['oel_russ', 'oelbinder', 'streusalz_oeko', 'enzym'], { oel_russ: 'Öl, Fett und Ruß (pH 13,5) – nie auf Alu/Lack.', oelbinder: 'Bindet Öl sofort.', streusalz_oeko: 'Winterdienst, Öko-Granulat schont Pflaster.', enzym: 'Geruchskiller für Nässeschäden und Messie.' }),
];
export const TASK_BY_ID: Record<string, AdvTask> = Object.fromEntries(ADV_TASKS.map((t) => [t.id, t]));
/** Aufgabe zu einem Auftrag (Auftragsart → erste passende, sonst Büro). */
export const taskForOffer = (o: Pick<JobOffer, 'serviceType' | 'surface' | 'title'>): AdvTask => {
  if (/linoleum/i.test(o.title)) return TASK_BY_ID.lino; if (/marmor|naturstein/i.test(o.title) || o.surface === 'MARMOR_NATURSTEIN') return TASK_BY_ID.buero;
  return ADV_TASKS.find((t) => t.svc.includes(o.serviceType)) ?? TASK_BY_ID.buero;
};
const SHOPS_BY_TIER: Record<TierKey, ShopId[]> = { BUDGET: ['DROGERIE', 'BAUMARKT'], EMPFEHLUNG: ['B2B_ONLINE', 'FACHGROSS', 'SPEZIAL'], PROFI: ['FACHGROSS', 'SPEZIAL'] };
/** Passendes Angebot je Stufe: Budget = kleinste Packung der Drogerie/Baumarkt, Empfehlung = bestes Preis je 100 m², Profi = Nachweise/Öko, größte Eignung. */
export function pickOffer(p: ChemProduct, tier: TierKey, small = false): ChemOffer {
  /* v1.65: kleine Betriebe (Garage/Keller, kleine Aufträge) bekommen handliche Gebinde (0,75/1/2 l, notfalls 5 l) statt 10-l-Kanister. */
  const pool = (list: ShopId[]) => { const all = p.offers.filter((o) => list.includes(o.shop)); if (!small) return all; const sm = all.filter((o) => o.pack <= 2); if (sm.length) return sm; const mid = all.filter((o) => o.pack <= 5); return mid.length ? mid : all; };
  if (tier === 'BUDGET') { const b = pool(SHOPS_BY_TIER.BUDGET); if (b.length) return [...b].sort((x, y) => x.price - y.price)[0]; }
  if (tier === 'EMPFEHLUNG') { const e = pool(SHOPS_BY_TIER.EMPFEHLUNG); if (e.length) return [...e].sort((x, y) => x.cost100 - y.cost100 || x.price - y.price)[0]; }
  const pr = pool(SHOPS_BY_TIER.PROFI); if (pr.length) return [...pr].sort((x, y) => (small ? x.cost100 - y.cost100 : y.pack - x.pack || x.cost100 - y.cost100))[0];
  return [...p.offers].sort((x, y) => x.cost100 - y.cost100)[0];
}
const owned = (s: GameData, p: ChemProduct): number => p.granulate ? (s.chemx?.gran?.[p.granulate.stockId] ?? 0) : (s.chemicals.find((c) => c.brandId === p.serves && c.phGroup === p.ph)?.litersRemaining ?? 0);
/** „Schon genug im Lager“: ≥ 3 Standard-Liter (≈ 600 m²) bzw. 5 kg Granulat. */
export const hasEnough = (s: GameData, p: ChemProduct): boolean => owned(s, p) >= (p.granulate ? 5 : 3);
export interface Bundle { fit: boolean; small: boolean; tier: TierKey; task: AdvTask; lines: { product: ChemProduct; offer: ChemOffer; skip: boolean; why: string; issues: CompatIssue[] }[]; order: OrderLine[]; quote: ChemQuote; cost100: number; skipped: number }
/** 3 Sets für eine Aufgabe (optional mit Auftrag: Eignung wird gegen Oberfläche/Nachweise geprüft). */
/** Bodenempfindliche Oberflächen → schonendes Produkt statt Universalreiniger (Parkett/Holz, Marmor). */
export function smartProducts(task: AdvTask, offer?: JobOffer): string[] {
  const tags = offer ? surfaceTags(offer) : []; let ids = [...task.products];
  if (task.id === 'wohnung' || task.id === 'buero') {
    if (tags.includes('PARKETT')) ids = ids.map((id) => (id === 'allzweck' ? 'neutral' : id)).concat(ids.includes('parkett') ? [] : ['parkett']);
    if (tags.includes('MARMOR')) ids = ids.map((id) => (id === 'allzweck' ? 'neutral' : id)).concat(ids.includes('naturstein') ? [] : ['naturstein']);
  }
  return [...new Set(ids)];
}
const SPECIFIC_AREA = new Set<string>(['SANITARY', 'KITCHEN']);
/** 3 Sets für eine Aufgabe (optional mit Auftrag: Eignung wird gegen Oberfläche/Nachweise geprüft). */
export function bundlesFor(s: GameData, taskId: string, offer?: JobOffer): Bundle[] {
  const task = TASK_BY_ID[taskId]; if (!task) return [];
  const small = chemStorageCap(s) <= 150 || (!!offer && offer.areaM2 < 200); const ids = smartProducts(task, offer);
  return (['BUDGET', 'EMPFEHLUNG', 'PROFI'] as TierKey[]).map((tier) => {
    const prods = ids.map((id) => PRODUCT_BY_ID[id]);
    const lines = prods.map((product) => {
      const o = pickOffer(product, tier, small); const skip = hasEnough(s, product);
      let issues = offer ? checkProduct(product, offer, { shop: o.shop }).filter((i) => i.level !== 'INFO') : [];
      /* Sanitär-/Küchenmittel wirken nur im Nassbereich: Boden-Hinweise entfallen, wenn ein eigenes Bodenmittel im Set die Fläche abdeckt. */
      if (SPECIFIC_AREA.has(product.cat)) issues = issues.filter((i) => { const tg = i.code.startsWith('bad:') ? i.code.slice(4) : ''; return !tg || !['PARKETT', 'MARMOR', 'LINO'].includes(tg) || !prods.some((q) => q !== product && !SPECIFIC_AREA.has(q.cat) && q.ok.includes(tg as never) && !q.bad.includes(tg as never)); });
      return { product, offer: o, skip, why: task.why[product.id] ?? product.note, issues };
    });
    const order = lines.filter((l) => !l.skip).map((l) => ({ offerId: l.offer.id, qty: 1 }));
    return { tier, task, small, fit: lines.every((l) => l.issues.length === 0), lines, order, quote: quoteChem(s, order.length ? order : []), cost100: Math.round(lines.reduce((a, l) => a + l.offer.cost100, 0) * 100) / 100, skipped: lines.filter((l) => l.skip).length };
  });
}
/** Ampel-Badges für den Katalog. */
export type BadgeKey = 'CONTRACTS' | 'SAFE' | 'GHS' | 'BEST';
export function badgesFor(s: GameData, p: ChemProduct): BadgeKey[] {
  const out: BadgeKey[] = [];
  if (s.contracts.some((c) => p.svc.includes(c.offer.serviceType) && checkProduct(p, c.offer).every((i) => i.level !== 'BLOCK'))) out.push('CONTRACTS');
  if (!p.ghs.some((g) => g === 'GHS05') && p.phLo >= 6 && p.phHi <= 10 && !p.bad.length) out.push('SAFE');
  if (p.ghs.includes('GHS05') || p.bad.includes('MARMOR')) out.push('GHS');
  const peers = p.cat; void peers; return out;
}
export const isBestPrice = (p: ChemProduct, o: ChemOffer): boolean => o.cost100 <= Math.min(...p.offers.map((x) => x.cost100)) + 1e-9;
export { surfaceTags };
