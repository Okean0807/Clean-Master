/**
 * v1.59 Chemie-Katalog: 42 Profil-Produkte + 2 Granulate, je Produkt Angebote in den 5 Kanälen (`chemShops.ts`).
 * Rein (Daten + Rechenhelfer). Gekaufte Liter landen im normalen Chemie-Lager (`ChemicalStock`, Paar `serves`) – umgerechnet in
 * „Standard-Liter“ (`eq`): 1 eq-l reicht für ≈ 200 m² (Referenz Allzweckreiniger 1:100). Echte Literzahl wird separat geführt (Lagerplatz).
 * Ehrliche Kosten: Arbeitslösung je 100 m² (`sol100`) × Konzentratanteil × Literpreis.
 */
import type { ChemicalBrandId, PhGroup, ServiceType } from '../types/game';
import { SHOPS, SHOP_IDS, type ShopId } from './chemShops';

export type ChemCat = 'DAILY' | 'SANITARY' | 'MEDICAL' | 'KITCHEN' | 'FLOOR' | 'GLASS' | 'BAU';
export const CHEM_CATS: ChemCat[] = ['DAILY', 'SANITARY', 'MEDICAL', 'KITCHEN', 'FLOOR', 'GLASS', 'BAU'];
export const CAT_INFO: Record<ChemCat, { icon: string; label: string }> = {
  DAILY: { icon: '🧼', label: 'Unterhalt' }, SANITARY: { icon: '🚽', label: 'Sanitär' }, MEDICAL: { icon: '🩺', label: 'Medizin & Reinraum' }, KITCHEN: { icon: '🍳', label: 'Küche & Hotel' },
  FLOOR: { icon: '🧽', label: 'Boden & Stein' }, GLASS: { icon: '🪟', label: 'Glas & Fassade' }, BAU: { icon: '🏗', label: 'Bau & Industrie' },
};
export type SpecKey = 'UNTERHALT' | 'MEDIZIN' | 'GLAS_FASSADE' | 'BAU' | 'BODEN' | 'GASTRO_IND' | 'SPEZIAL';
export type SurfTag = 'MARMOR' | 'LINO' | 'PARKETT' | 'CHROM' | 'ACRYL' | 'ALU' | 'FEINSTEIN' | 'PV' | 'ESD' | 'PVC' | 'TEXTIL' | 'EDELSTAHL' | 'KUNSTSTOFF' | 'FLIESE' | 'BETON' | 'GLAS' | 'LACK';
export const SURF_LABEL: Record<SurfTag, string> = {
  MARMOR: 'Marmor/Kalkstein', LINO: 'Linoleum', PARKETT: 'Parkett/Holz', CHROM: 'Chrom/Armaturen', ACRYL: 'Acryl/Glanzflächen', ALU: 'Aluminium', FEINSTEIN: 'Feinsteinzeug', PV: 'Photovoltaik',
  ESD: 'ESD-Boden/Serverraum', PVC: 'PVC/Vinyl', TEXTIL: 'Teppich/Polster', EDELSTAHL: 'Edelstahl', KUNSTSTOFF: 'Kunststoff/Möbel', FLIESE: 'Fliesen/Sanitär', BETON: 'Beton/Pflaster', GLAS: 'Glas', LACK: 'Lack/Oberflächen',
};
export type Foam = 'SCHAUMARM' | 'NORMAL' | 'AKTIV';
export type Ghs = 'GHS02' | 'GHS05' | 'GHS07' | 'GHS09';
export type Approval = 'VAH' | 'HACCP' | 'OEKO' | 'C2C';
export const GHS_INFO: Record<Ghs, { icon: string; label: string; ppe: boolean }> = {
  GHS02: { icon: '🔥', label: 'GHS02 entzündbar', ppe: false }, GHS05: { icon: '🧪', label: 'GHS05 ätzend – Handschuhe & Brille (PSA)', ppe: true },
  GHS07: { icon: '⚠️', label: 'GHS07 reizend', ppe: false }, GHS09: { icon: '🐟', label: 'GHS09 umweltgefährlich', ppe: false },
};
export interface ChemProduct {
  id: string; name: string; cat: ChemCat; phLo: number; phHi: number; /** Konzentratanteil bei Profi-/Spezialware (Fachgroßhandel/Fachshop) */ dilPct: number; rtu: boolean; foam: Foam; ghs: Ghs[]; contact: number;
  appr: Approval[]; ok: SurfTag[]; bad: SurfTag[]; specs: SpecKey[]; svc: ServiceType[]; serves: ChemicalBrandId; ph: PhGroup; sol100: number; note: string; offers: ChemOffer[];
  /** Zusatz: wirkt nur im Winter / nur Lager (Granulat). */
  granulate?: { stockId: string };
}
export interface ChemOffer {
  id: string; productId: string; shop: ShopId; brand: string; pack: number; unit: 'l' | 'kg'; price: number; share: number; fmt: 'RTU' | 'KONZ'; foam: Foam;
  perL: number; yieldL: number; cost100: number; /** Standard-Liter (eq) je Packung */ eq: number; sizeLabel: string;
  /** v1.65: eindeutiger Artikelname (Marke + Zweck + pH-Gruppe) und Gebindeart */ title: string; kind: PackKind;
}
export type PackKind = 'SPRAY' | 'BOTTLE' | 'CANISTER' | 'BUCKET' | 'SACK';
/** Gebindeart nach Größe: Sprühflasche ≤ 0,75 l · Flasche ≤ 2 l · Kanister 5–10 l · Eimer/Sack darüber. */
export const packKind = (pack: number, unit: 'l' | 'kg'): PackKind => (unit === 'kg' ? 'SACK' : pack <= 0.75 ? 'SPRAY' : pack <= 2 ? 'BOTTLE' : pack <= 10 ? 'CANISTER' : 'BUCKET');
export const PACK_LABEL: Record<PackKind, string> = { SPRAY: 'Sprühflasche', BOTTLE: 'Flasche', CANISTER: 'Kanister', BUCKET: 'Eimer', SACK: 'Sack' };
/** Hersteller je Kanal: Baumarkt-Haushalts-/Bodenreiniger tragen keine Bau-Spezialmarke („BauGlanz“ nur für Bau/Fassade/Glas). */
const brandPool = (shop: ShopId, cat: ChemCat): string[] => { const b = SHOPS[shop].brands; return shop === 'BAUMARKT' && cat !== 'BAU' && cat !== 'GLASS' ? b.filter((x) => x !== 'BauGlanz') : b; };
const PH_WORD: Record<PhGroup, string> = { SAUER: 'sauer', NEUTRAL: 'neutral', ALKALISCH: 'alkalisch' };
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const r2 = (n: number): number => Math.round(n * 100) / 100;
const FOAMS: Foam[] = ['SCHAUMARM', 'NORMAL', 'AKTIV'];
const bump = (f: Foam, by: number): Foam => FOAMS[Math.min(2, FOAMS.indexOf(f) + by)];
const SHOP_KEY: Record<string, ShopId> = { D: 'DROGERIE', B: 'BAUMARKT', O: 'B2B_ONLINE', F: 'FACHGROSS', S: 'SPEZIAL' };
const fmtPack = (p: number, u: string): string => `${String(p).replace('.', ',')} ${u}`;
function mkOffer(p: Omit<ChemProduct, 'offers'>, spec: string, i: number): ChemOffer {
  const [k, pk, pr] = spec.split(':'); const shop = SHOP_KEY[k]; const sh = SHOPS[shop]; const pack = +pk; const price = +pr;
  const spray = !p.granulate && (shop === 'DROGERIE' || shop === 'BAUMARKT') && pack <= 0.75; /* v1.65: kleine Sprühflasche = gebrauchsfertig (RTU) */
  const share = p.rtu || spray ? 1 : shop === 'FACHGROSS' || shop === 'SPEZIAL' ? p.dilPct / 100 : sh.dil; const sol = spray && !p.rtu ? Math.min(p.sol100, 1.5) : p.sol100;
  const foam = shop === 'B2B_ONLINE' ? bump(p.foam, 1) : shop === 'DROGERIE' || shop === 'BAUMARKT' ? (p.foam === 'SCHAUMARM' ? 'NORMAL' : p.foam) : p.foam;
  const perL = r2(price / pack); const unit = p.granulate ? 'kg' as const : 'l' as const;
  const cost100 = p.granulate ? r2(perL * 3) : r2(sol * share * perL);
  const eq = p.granulate ? pack : Math.round(pack * (0.5 / (sol * share)) * 100) / 100;
  const pool = brandPool(shop, p.cat); const brand = pool[Math.floor(hash(p.id + shop) * pool.length)]; const kind = packKind(pack, unit);
  const title = `${brand} ${p.name}${p.ph !== 'NEUTRAL' || p.cat === 'SANITARY' ? ` (${PH_WORD[p.ph]})` : ''}`;
  return { id: `${p.id}@${k}${i}`, productId: p.id, shop, brand, title, kind, pack, unit, price, share, fmt: share >= 1 ? 'RTU' : 'KONZ', foam,
    perL, yieldL: r2(pack / share), cost100, eq, sizeLabel: fmtPack(pack, unit) };
}
type Row = [string, string, ChemCat, number, number, number, boolean, Foam, Ghs[], number, Approval[], SurfTag[], SurfTag[], SpecKey[], ServiceType[], ChemicalBrandId, PhGroup, number, string, string];
const U: ServiceType[] = ['HAUSHALT', 'TREPPENHAUS', 'KITA_SCHULE', 'BEHOERDE', 'FERIENWOHNUNG', 'EVENT_MESSE', 'OEPNV', 'SUPERMARKT', 'FITNESS'];
const MED: ServiceType[] = ['PRAXIS_RKI', 'PFLEGEHEIM', 'REINRAUM'];
const SAN: ServiceType[] = ['HAUSHALT', 'TREPPENHAUS', 'KITA_SCHULE', 'BEHOERDE', 'FERIENWOHNUNG', 'FITNESS', 'PRAXIS_RKI', 'PFLEGEHEIM'];
const KIT: ServiceType[] = ['SUPERMARKT', 'FERIENWOHNUNG', 'AUTOHAUS'];
const FLO: ServiceType[] = ['SONDER_BODEN', 'BEHOERDE', 'SUPERMARKT', 'KITA_SCHULE', 'AUTOHAUS'];
const GLS: ServiceType[] = ['ROLLLADEN', 'FASSADE_SOLAR', 'DACHRINNE', 'GLAS'];
const BAUS: ServiceType[] = ['BAUEND', 'WOHNUNGSEND', 'BRAND_WASSER', 'AUTOHAUS', 'TIEFGARAGE', 'MESSIE'];
const A = 'UNTERHALT' as SpecKey, M = 'MEDIZIN' as SpecKey, G = 'GLAS_FASSADE' as SpecKey, B = 'BAU' as SpecKey, F = 'BODEN' as SpecKey, K = 'GASTRO_IND' as SpecKey, S = 'SPEZIAL' as SpecKey;
// [id, name, cat, phLo, phHi, dilPct, rtu, foam, ghs, contact, appr, ok, bad, specs, svc, brand, ph, sol100, note, offers]
const ROWS: Row[] = [
  ['allzweck', 'Allzweckreiniger', 'DAILY', 8, 10, 0.4, false, 'NORMAL', [], 0, [], ['PVC', 'FLIESE', 'KUNSTSTOFF', 'LACK', 'EDELSTAHL'], [], [A, K], U, 'KIEFER', 'NEUTRAL', 5, 'Alltag für abwaschbare Flächen.', 'D:1:1.15,D:0.75:1.35,B:2:7.9,O:10:18,F:5:36,F:10:64'],
  ['neutral', 'Neutralreiniger pH 7', 'DAILY', 6.5, 7.5, 0.5, false, 'SCHAUMARM', [], 0, [], ['MARMOR', 'PARKETT', 'LINO', 'FEINSTEIN', 'PVC', 'FLIESE'], [], [A, F], U, 'KIEFER', 'NEUTRAL', 5, 'Schonend für empfindliche Böden.', 'B:1:6.4,O:10:24,F:5:44,F:10:78'],
  ['glanz', 'Alkohol-/Glanzreiniger', 'DAILY', 7, 9, 0, true, 'SCHAUMARM', ['GHS02'], 0, [], ['GLAS', 'EDELSTAHL', 'KUNSTSTOFF', 'LACK', 'CHROM'], ['ACRYL'], [A], U, 'KIEFER', 'NEUTRAL', 1.5, 'Streifenfrei auf Glas und Chrom; Alkohol kann Acryl anlösen.', 'D:0.75:1.8,B:1:4.9,O:5:19.5,F:5:34'],
  ['tensidfrei', 'Tensidfreier Reiniger', 'DAILY', 8, 9, 0.5, false, 'SCHAUMARM', [], 0, ['OEKO'], ['GLAS', 'PV', 'EDELSTAHL', 'KUNSTSTOFF', 'LACK'], [], [A, G], U, 'OEKOFROSCH', 'NEUTRAL', 5, 'Ohne Rückstände, ideal für Glas, PV und Kitas.', 'B:1:8.9,F:5:44,F:10:79'],
  ['kunststoff', 'Kunststoff- & Büromöbelreiniger', 'DAILY', 7.5, 9, 0, true, 'SCHAUMARM', [], 0, [], ['KUNSTSTOFF', 'LACK', 'EDELSTAHL'], [], [A], U, 'KIEFER', 'NEUTRAL', 1.5, 'Antistatische Pflege für Möbel und Geräte.', 'D:0.5:1.6,B:0.75:4.2,F:1:11'],
  ['edelstahl', 'Edelstahlreiniger & -pflege', 'DAILY', 6, 8, 0, true, 'SCHAUMARM', [], 0, ['HACCP'], ['EDELSTAHL', 'CHROM', 'ALU'], [], [A, K], [...U, 'SUPERMARKT'], 'KIEFER', 'NEUTRAL', 1.5, 'Fingerabdrücke weg, lebensmittelsichere Pflege.', 'D:0.4:2.4,B:0.5:6.9,F:1:15.5,F:5:62'],
  ['duft', 'Duftreiniger / Geruchsneutralisierer', 'DAILY', 7, 8.5, 0.5, false, 'NORMAL', [], 0, [], ['PVC', 'FLIESE', 'KUNSTSTOFF'], [], [A], U, 'KIEFER', 'NEUTRAL', 5, 'Frischer Duft; nicht in der Küche/Hygiene.', 'D:1:1.9,B:1:5.5,O:5:14,F:10:58'],
  ['san_unterhalt', 'Sanitär-Unterhaltsreiniger', 'SANITARY', 2.5, 4, 1, false, 'NORMAL', ['GHS07'], 5, [], ['FLIESE', 'KUNSTSTOFF', 'FEINSTEIN'], ['MARMOR', 'PARKETT'], [A, M], SAN, 'BUZIL_PRO', 'SAUER', 5, 'Kalk und Seifenreste täglich lösen.', 'D:0.75:1.55,B:1:4.4,O:10:26,F:1:9.5,F:10:72'],
  ['wc_gel', 'WC-Kraftgel & Urinsteinlöser', 'SANITARY', 0.5, 1.5, 5, false, 'NORMAL', ['GHS05', 'GHS07'], 10, [], ['FLIESE'], ['MARMOR', 'CHROM', 'ALU', 'ACRYL', 'PARKETT', 'LINO', 'BETON'], [A, M], SAN, 'BUZIL_PRO', 'SAUER', 2, 'Stark sauer – Urinstein, nur mit PSA und nie auf Stein/Chrom.', 'D:0.75:1.4,B:1:4.2,O:5:15.5,F:1:11.5,F:5:48'],
  ['schimmel', 'Schimmelentferner (Chlor/Alkali)', 'SANITARY', 12, 13, 0, true, 'NORMAL', ['GHS05', 'GHS09'], 15, [], ['FLIESE', 'BETON'], ['MARMOR', 'ALU', 'PARKETT', 'TEXTIL', 'CHROM'], [A, B], SAN, 'DR_SCHNUR', 'ALKALISCH', 2, 'Chlor/Alkali gegen Schimmel – nie mit Säure mischen.', 'D:0.75:2.4,B:1:7.9,F:5:49,S:1:16'],
  ['abfluss', 'Rohr- & Abflussreiniger', 'SANITARY', 13.5, 14, 0, true, 'NORMAL', ['GHS05'], 30, [], ['FLIESE'], ['ALU', 'CHROM', 'ACRYL', 'PARKETT', 'MARMOR'], [A], SAN, 'CHEMO_FORCE', 'ALKALISCH', 1, 'Löst Verstopfungen – ätzend.', 'D:1:3.2,B:1:6.9,F:5:41'],
  ['scheuermilch', 'Scheuermilch (abrasiv)', 'SANITARY', 8, 10, 0, true, 'NORMAL', [], 0, [], ['FLIESE', 'BETON'], ['ACRYL', 'CHROM', 'KUNSTSTOFF', 'LACK', 'MARMOR', 'PARKETT', 'EDELSTAHL'], [A], SAN, 'DREITURM_CLASSIC', 'ALKALISCH', 1.5, 'Scheuert hartnäckig – zerkratzt Glanz und Acryl.', 'D:0.5:1.1,B:0.75:2.9,F:5:21'],
  ['vah_flaechen', 'VAH/RKI Flächendesinfektion (Konzentrat)', 'MEDICAL', 6, 8, 0.5, false, 'SCHAUMARM', ['GHS07'], 15, ['VAH', 'HACCP'], ['PVC', 'LINO', 'FLIESE', 'EDELSTAHL', 'KUNSTSTOFF'], [], [M, K], MED, 'ECOLAB_MED', 'NEUTRAL', 5, 'Listenmittel für Praxis, Pflege und Küche.', 'F:5:84,F:10:150,S:1:22'],
  ['schnelldes', 'Alkoholische Schnelldesinfektion (RTU)', 'MEDICAL', 7, 7, 0, true, 'SCHAUMARM', ['GHS02', 'GHS07'], 1, ['VAH', 'HACCP'], ['EDELSTAHL', 'KUNSTSTOFF', 'GLAS', 'PVC'], ['ACRYL'], [M], MED, 'ECOLAB_MED', 'NEUTRAL', 1.5, 'Trocknet rückstandsfrei in 1 Minute; Acryl bekommt Spannungsrisse.', 'F:1:14.5,F:5:62,S:5:68'],
  ['sporizid', 'Sporizide Desinfektion', 'MEDICAL', 4, 5, 1.5, false, 'SCHAUMARM', ['GHS05', 'GHS07'], 15, ['VAH'], ['PVC', 'LINO', 'FLIESE', 'EDELSTAHL'], ['MARMOR', 'ALU', 'TEXTIL', 'CHROM'], [M], MED, 'ECOLAB_MED', 'SAUER', 3, 'Gegen Sporen (C. difficile) – Peressigsäure-Basis.', 'S:0.5:58,S:1:96'],
  ['reinraum_ipa', 'Steriler Reinraum-Reiniger (IPA 70 %)', 'MEDICAL', 7, 7, 0, true, 'SCHAUMARM', ['GHS02', 'GHS07'], 1, ['VAH'], ['ESD', 'EDELSTAHL', 'KUNSTSTOFF', 'GLAS'], ['ACRYL', 'LACK'], [M, S], ['REINRAUM', 'SERVERRAUM'], 'ECOLAB_MED', 'NEUTRAL', 1, 'Steril filtriert, partikelarm.', 'S:0.5:22,S:1:34'],
  ['haccp_fett', 'HACCP Küchen-Fettlöser (parfümfrei)', 'KITCHEN', 12, 12.5, 1, false, 'SCHAUMARM', ['GHS05'], 10, ['HACCP'], ['EDELSTAHL', 'FLIESE', 'BETON'], ['ALU', 'PARKETT', 'LINO'], [K], KIT, 'DR_SCHNUR', 'ALKALISCH', 5, 'Geruchs- und rückstandsfrei – für Lebensmittelbereiche.', 'O:10:34,F:5:49,F:10:89'],
  ['backofen', 'Grill- & Backofen-Krustenbrecher', 'KITCHEN', 13.5, 14, 0, true, 'NORMAL', ['GHS05'], 20, [], ['EDELSTAHL'], ['ALU', 'LACK', 'KUNSTSTOFF', 'CHROM', 'PARKETT'], [K], KIT, 'CHEMO_FORCE', 'ALKALISCH', 1, 'Gel gegen eingebrannte Krusten.', 'D:0.5:3.2,B:0.75:6.5,F:1:13.5,F:5:58'],
  ['kombi', 'Kombidämpfer-Reiniger & Klarspüler', 'KITCHEN', 11.5, 12.5, 2, false, 'SCHAUMARM', ['GHS05'], 5, ['HACCP'], ['EDELSTAHL'], ['ALU'], [K], KIT, 'DR_SCHNUR', 'ALKALISCH', 3, 'Für Kombidämpfer und Spülmaschinen.', 'F:5:52,F:10:98'],
  ['entkalker', 'Gewerbe-Entkalker', 'KITCHEN', 1.5, 2, 5, false, 'NORMAL', ['GHS05'], 15, [], ['EDELSTAHL', 'FLIESE'], ['MARMOR', 'ALU', 'CHROM', 'PARKETT'], [K, A], KIT, 'BUZIL_PRO', 'SAUER', 3, 'Kalk in Küche, Kaffeemaschinen, Duschen.', 'D:0.75:1.6,B:1:5.6,O:10:29,F:5:34,F:10:62'],
  ['des_kueche', 'Desinfizierender Küchenreiniger (IHO/DVG)', 'KITCHEN', 10, 10.5, 1, false, 'SCHAUMARM', ['GHS05'], 5, ['VAH', 'HACCP'], ['EDELSTAHL', 'FLIESE', 'PVC'], ['ALU'], [K, M], KIT, 'ECOLAB_MED', 'ALKALISCH', 5, 'Reinigt und desinfiziert in einem Gang.', 'F:5:68,F:10:128,S:1:19'],
  ['wischpflege', 'Wischpflege', 'FLOOR', 7.5, 8.5, 0.5, false, 'NORMAL', [], 0, [], ['PVC', 'LINO', 'PARKETT', 'FEINSTEIN', 'FLIESE'], [], [F, A], FLO, 'KIEFER', 'NEUTRAL', 5, 'Pflegefilm – spart Grundreinigungen.', 'D:1:2.1,B:1:6.2,O:10:28,F:5:46,F:10:84'],
  ['automat', 'Automatenreiniger (schaumarm)', 'FLOOR', 8.5, 9.5, 0.7, false, 'SCHAUMARM', [], 0, [], ['PVC', 'LINO', 'FEINSTEIN', 'FLIESE', 'BETON'], [], [F, K], FLO, 'DREITURM_CLASSIC', 'NEUTRAL', 5, 'Für Scheuersaugmaschinen – kaum Schaum im Tank.', 'O:10:21,F:5:41,F:10:72'],
  ['stripper', 'PVC-Grundreiniger / Stripper', 'FLOOR', 12.5, 13.5, 10, false, 'NORMAL', ['GHS05'], 15, [], ['PVC', 'FEINSTEIN', 'BETON'], ['LINO', 'PARKETT', 'ALU', 'MARMOR', 'ACRYL', 'TEXTIL'], [F], ['SONDER_BODEN', 'SUPERMARKT', 'AUTOHAUS'], 'CHEMO_FORCE', 'ALKALISCH', 10, 'Entfernt alte Beschichtung – stark alkalisch.', 'B:5:21,O:10:38,F:5:62,F:10:112'],
  ['lino_grund', 'Linoleum-Grundreiniger (pH ≤ 9,5)', 'FLOOR', 9, 9.5, 5, false, 'SCHAUMARM', ['GHS07'], 10, [], ['LINO', 'PVC'], ['PARKETT'], [F], ['SONDER_BODEN', 'KITA_SCHULE', 'BEHOERDE'], 'DIVERSEY_MAX', 'ALKALISCH', 10, 'Greift Linoleum nicht an (Leinöl bleibt intakt).', 'F:5:68,S:5:79'],
  ['polymer', 'Polymer-Dispersion & Porenfüller', 'FLOOR', 7.5, 8.5, 0, true, 'NORMAL', [], 0, [], ['PVC', 'LINO', 'FEINSTEIN'], ['ESD', 'MARMOR'], [F], ['SONDER_BODEN', 'SUPERMARKT'], 'DIVERSEY_MAX', 'NEUTRAL', 1.6, 'Schutzfilm – isoliert ESD-Böden!', 'B:5:42,F:5:78,F:10:140,S:5:66'],
  ['parkett', 'Parkett-/Holzbodenseife & Pflegeöl', 'FLOOR', 7, 8.5, 2, false, 'NORMAL', [], 0, [], ['PARKETT'], ['FEINSTEIN'], [F], ['SONDER_BODEN', 'HAUSHALT'], 'DIVERSEY_MAX', 'NEUTRAL', 3, 'Nährt Holz; nicht auf Fliesen.', 'D:0.75:3.9,B:1:8.9,F:5:55,S:1:16'],
  ['feinsteinzeug', 'Feinsteinzeug-Intensivreiniger', 'FLOOR', 10.5, 11.5, 3, false, 'NORMAL', ['GHS05'], 10, [], ['FEINSTEIN', 'FLIESE', 'BETON'], ['MARMOR', 'PARKETT', 'ALU'], [F, B], FLO, 'DR_SCHNUR', 'ALKALISCH', 5, 'Löst Fugenschleier und Fett auf Feinsteinzeug.', 'B:1:8.5,O:10:31,F:5:44,S:1:13'],
  ['naturstein', 'Naturstein-Reiniger (säurefrei) & Imprägnierung', 'FLOOR', 7, 8.5, 1, false, 'SCHAUMARM', [], 0, [], ['MARMOR', 'FEINSTEIN', 'FLIESE', 'BETON'], [], [F, A], ['SONDER_BODEN', 'BEHOERDE', 'HAUSHALT'], 'DIVERSEY_MAX', 'NEUTRAL', 5, 'Säurefrei – schützt Marmor und Kalkstein.', 'B:1:11.9,F:5:68,S:1:19.5,S:5:84'],
  ['kristallisierer', 'Marmor-Kristallisierer', 'FLOOR', 3, 4, 0, true, 'NORMAL', ['GHS07'], 20, [], ['MARMOR'], ['ACRYL', 'LINO', 'PARKETT', 'TEXTIL', 'PVC'], [F], ['SONDER_BODEN'], 'DIVERSEY_MAX', 'NEUTRAL', 0.8, 'Spiegelglanz auf Marmor – nur auf Kalkstein/Marmor.', 'S:1:48,S:2:84'],
  ['teppich', 'Teppich-Sprühextraktionsreiniger + Detacheur', 'FLOOR', 8, 8, 0.8, false, 'SCHAUMARM', [], 0, [], ['TEXTIL'], [], [F], ['TEPPICH_POLSTER', 'FERIENWOHNUNG'], 'KIEFER', 'NEUTRAL', 5, 'Für Extraktionsgeräte; Detacheur gegen Flecken.', 'O:10:39,F:5:51,F:10:92,S:0.5:15'],
  ['entschaeumer', 'Entschäumer', 'FLOOR', 7, 7, 0.1, false, 'SCHAUMARM', [], 0, [], ['PVC', 'LINO', 'FEINSTEIN', 'FLIESE', 'BETON', 'MARMOR'], [], [F, K], FLO, 'KIEFER', 'NEUTRAL', 5, 'Bricht Schaum im Schmutzwassertank.', 'F:1:16,S:1:19'],
  ['glas_konz', 'Glasreiniger-Konzentrat (Einwascher)', 'GLASS', 7, 9, 0.5, false, 'SCHAUMARM', [], 0, [], ['GLAS', 'PV', 'CHROM', 'KUNSTSTOFF', 'EDELSTAHL', 'ALU'], [], [G], GLS, 'KIEFER', 'NEUTRAL', 5, 'Streifenfrei, auch für Einwascher und Abzieher.', 'D:0.75:1.4,B:1:3.8,O:5:12,F:1:9,F:5:34'],
  ['frost', 'Glas-Frostschutz-Zusatz (bis −15 °C)', 'GLASS', 7, 8, 20, false, 'SCHAUMARM', ['GHS02'], 0, [], ['GLAS', 'PV'], ['ACRYL'], [G], GLS, 'KIEFER', 'NEUTRAL', 5, 'Verhindert Einfrieren im Winter.', 'B:5:14.5,O:10:21,F:5:22'],
  ['pv', 'Photovoltaik-/Solar-Spezialreiniger', 'GLASS', 7, 7.5, 1, false, 'SCHAUMARM', [], 0, ['OEKO'], ['PV', 'GLAS'], [], [G], ['FASSADE_SOLAR'], 'OEKOFROSCH', 'NEUTRAL', 5, 'Hinterlässt keinen Film auf Solarmodulen.', 'F:5:56,F:10:96,S:5:64'],
  ['algen', 'Algen-, Moos- & Fassadenreiniger', 'GLASS', 10, 12, 5, false, 'NORMAL', ['GHS07', 'GHS09'], 20, [], ['BETON', 'FLIESE'], ['ALU', 'PV', 'LACK', 'MARMOR'], [G], ['DACHRINNE', 'FASSADE_SOLAR'], 'DR_SCHNUR', 'ALKALISCH', 5, 'Algen und Moos von Pflaster und Putz.', 'B:2:12.9,B:5:24.9,O:10:34,F:5:44,F:10:79'],
  ['graffiti', 'Graffiti-Entferner (Gel) + Opferschicht', 'GLASS', 9, 11, 0, true, 'NORMAL', ['GHS07', 'GHS09'], 20, [], ['BETON', 'FEINSTEIN'], ['LACK', 'KUNSTSTOFF', 'ALU', 'ACRYL'], [G, S], ['GRAFFITI'], 'GRAFFITI_EX', 'ALKALISCH', 1.2, 'Gel löst Farbe; Opferschicht schützt die Wand danach.', 'B:1:16.9,S:2:58,S:5:118'],
  ['zement', 'Zementschleier-Entferner', 'BAU', 0.5, 1, 5, false, 'NORMAL', ['GHS05'], 15, [], ['FEINSTEIN', 'FLIESE'], ['MARMOR', 'PARKETT', 'LINO', 'ALU', 'CHROM', 'KUNSTSTOFF', 'ACRYL'], [B], ['BAUEND', 'WOHNUNGSEND'], 'CHEMO_FORCE', 'SAUER', 5, 'Löst Zement- und Fugenschleier nach dem Bau.', 'B:1:6.9,B:5:21.9,O:10:24,F:5:38,F:10:68'],
  ['kleber', 'Kleber-, Etiketten- & Silikonentferner', 'BAU', 7, 9, 0, true, 'NORMAL', ['GHS02', 'GHS07'], 5, [], ['FLIESE', 'GLAS', 'EDELSTAHL', 'BETON'], ['ACRYL', 'KUNSTSTOFF', 'LACK', 'PARKETT', 'TEXTIL'], [B, K], BAUS, 'CHEMO_FORCE', 'NEUTRAL', 1, 'Lösemittelbasis gegen Klebereste.', 'D:0.25:3.9,B:0.5:6.4,F:1:17,S:1:24'],
  ['oel_russ', 'Industrie-Öl-, Fett- & Rußlöser', 'BAU', 13, 13.5, 8, false, 'NORMAL', ['GHS05'], 15, [], ['BETON', 'EDELSTAHL'], ['ALU', 'LACK', 'PARKETT', 'LINO', 'ESD', 'KUNSTSTOFF'], [K, S], BAUS, 'OEL_RUSS', 'ALKALISCH', 5, 'Öl, Fett und Ruß auf Beton und Stahl.', 'B:5:23.9,O:10:36,F:5:54,F:10:96'],
  ['enzym', 'Bio-Enzym-Geruchskiller', 'BAU', 7, 8, 3, false, 'SCHAUMARM', [], 0, ['OEKO'], ['PVC', 'TEXTIL', 'FLIESE', 'MARMOR', 'BETON'], [], [S], ['MESSIE', 'NOTDIENST_BIO', 'BRAND_WASSER'], 'BIO_ENZYM', 'NEUTRAL', 5, 'Baut Gerüche biologisch ab.', 'B:1:9.9,O:5:26,F:5:62,S:1:19'],
  ['esd', 'ESD-Antistatik-Reiniger', 'BAU', 7, 7.5, 2, false, 'SCHAUMARM', [], 0, [], ['ESD', 'PVC', 'KUNSTSTOFF'], [], [S, M], ['SERVERRAUM', 'REINRAUM'], 'ESD_SPEZIAL', 'NEUTRAL', 5, 'Hält die Ableitfähigkeit des ESD-Bodens.', 'S:1:28,S:5:98,F:5:89'],
];
const GRAN: Row[] = [
  ['streusalz_oeko', 'Streusalz / Öko-Granulat', 'BAU', 7, 7, 0, true, 'NORMAL', [], 0, [], [], [], [S], ['WINTERDIENST'], 'KIEFER', 'NEUTRAL', 1, 'Winterdienst; Öko-Granulat schont Pflaster und Grün.', 'B:25:14.9,F:25:12.5'],
  ['oelbinder', 'Ölbindemittel-Granulat', 'BAU', 7, 7, 0, true, 'NORMAL', [], 0, [], [], [], [S, B], ['TIEFGARAGE', 'AUTOHAUS', 'BRAND_WASSER'], 'KIEFER', 'NEUTRAL', 1, 'Bindet Öl und Flüssigkeiten in Garagen und Hallen.', 'B:10:11.9,F:20:16.5'],
];
const build = (r: Row, gran: boolean): ChemProduct => {
  const base = { id: r[0], name: r[1], cat: r[2], phLo: r[3], phHi: r[4], dilPct: r[5], rtu: r[6], foam: r[7], ghs: r[8], contact: r[9], appr: r[10], ok: r[11], bad: r[12], specs: r[13], svc: r[14], serves: r[15], ph: r[16], sol100: r[17], note: r[18], ...(gran ? { granulate: { stockId: `cx_${r[0]}` } } : {}) };
  return { ...base, offers: r[19].split(',').map((o, i) => mkOffer(base, o, i)) };
};
export const CHEM_PRODUCTS: ChemProduct[] = [...ROWS.map((r) => build(r, false)), ...GRAN.map((r) => build(r, true))];
export const PRODUCT_BY_ID: Record<string, ChemProduct> = Object.fromEntries(CHEM_PRODUCTS.map((p) => [p.id, p]));
export const OFFER_BY_ID: Record<string, ChemOffer> = Object.fromEntries(CHEM_PRODUCTS.flatMap((p) => p.offers.map((o) => [o.id, o])));
export const productsOfShop = (shop: ShopId): ChemProduct[] => CHEM_PRODUCTS.filter((p) => p.offers.some((o) => o.shop === shop));
export const shopsOf = (p: ChemProduct): ShopId[] => SHOP_IDS.filter((sh) => p.offers.some((o) => o.shop === sh));
export const phKind = (p: ChemProduct): PhGroup => { const m = (p.phLo + p.phHi) / 2; return m < 6 ? 'SAUER' : m > 9 ? 'ALKALISCH' : 'NEUTRAL'; };
/** Günstigster Preis je 100 m² über alle Kanäle. */
export const bestOffer = (p: ChemProduct, by: 'cost100' | 'price' = 'cost100', shops?: ShopId[]): ChemOffer | undefined => p.offers.filter((o) => !shops || shops.includes(o.shop)).sort((a, b) => a[by] - b[by])[0];
/** Alte (v1.58-)Lagerzeilen (Marke+pH) → typisches Produkt – nur für Anzeige „Bestand“. */
export const LEGACY_PRODUCT: Record<string, string> = Object.fromEntries(CHEM_PRODUCTS.filter((p) => !p.granulate).map((p) => [`${p.serves}|${p.ph}`, p.id]).reverse());
