import { outpostBonus } from './outposts';
/**
 * v1.15 Inventar-Markt: Mikrofaser (4 Farben), Mopps, Eimer, Wagen, Besen, Abzieher, PSA von 5+ Herstellern.
 * - Markt lebt: Preisindex je Firma, Aktionen, neue Hersteller, Innovationen (wöchentlich, deterministisch aus dem Tag – verändert den Spiel-RNG nicht).
 * - Wirkung: `gearProfile(s)` (Tempo, Ermüdung, Kreuzkontamination, Qualität) wirkt in `visitHours`, `evaluateRooms`, `baseQuality`, `runVisit`.
 *   Ohne Inventar im Lager gilt die alte Basis-Ausstattung (Profil neutral) – Balancing der früheren Versionen bleibt erhalten.
 * - Einkauf: Mengenrabatt, Lager-/Transportprüfung, Vorsteuer (nur Regelbesteuerung), Journal-Kategorie GEAR (Journal = Kasse).
 */
import { marketQBonus, marketFatigue, type MarketState } from './marketFx';
import type { ClothColor } from '../types/game';
import type { GameData } from '../types/state';
import { mulberry32, clamp } from './rng';
import { book, supplyNote } from './ledger';
import { spendArea, areaCheck } from './spend';

export type SpecialCat = 'ROLLO' | 'GUTTER' | 'ESD' | 'CLEANROOM' | 'HEAVYPSA' | 'OILKIT' | 'HOUSEKEEP' | 'EVENTSET';
export type GearCat = 'CLOTH' | 'MOP' | 'BUCKET' | 'CART' | 'BROOM' | 'SQUEEGEE' | 'LADDER' | 'PSA' | SpecialCat;
export type FirmProfile = 'BUDGET' | 'ERGO' | 'ECO' | 'GLAS' | 'PRO' | 'SPEZIAL';
export const SPECIAL_CATS: SpecialCat[] = ['ROLLO', 'GUTTER', 'ESD', 'CLEANROOM', 'HEAVYPSA', 'OILKIT', 'HOUSEKEEP', 'EVENTSET'];
export const isSpecialCat = (c: string): c is SpecialCat => (SPECIAL_CATS as string[]).includes(c);
export const GEAR_CATS: Record<GearCat, { label: string; icon: string; basic: string }> = {
  CLOTH: { label: 'Mikrofasertücher', icon: '🧽', basic: 'Tücher in 4 Farben für den Zonenwechsel' },
  MOP: { label: 'Mopps & Wischsysteme', icon: '🧹', basic: 'Wischen schneller und gleichmäßiger' },
  BUCKET: { label: 'Eimer & Doppeleimer', icon: '🪣', basic: 'Sauberes/schmutziges Wasser trennen' },
  CART: { label: 'Reinigungswagen', icon: '🛒', basic: 'Alles dabei, weniger Laufwege' },
  BROOM: { label: 'Besen & Stiele', icon: '🪥', basic: 'Außen-, Hallen- und Innenbesen' },
  SQUEEGEE: { label: 'Abzieher & Glas', icon: '🪟', basic: 'Streifenfreies Glas, Fassade' },
  LADDER: { label: 'Leitern & Tritte', icon: '🪜', basic: 'Stehleiter/Anlegeleiter für Glas, Fassade und Höhe' },
  PSA: { label: 'Schutzausrüstung (PSA)', icon: '🦺', basic: 'Handschuhe, Schutzanzug, Brille' },
  ROLLO: { label: 'Rollladen-Set', icon: '🪟', basic: 'Lamellenbürsten und Jalousienreiniger für Rollläden und Wintergarten' },
  GUTTER: { label: 'Dachrinnen-Set + PSAgA', icon: '🧗', basic: 'Teleskop-Dachrinnenreiniger mit Auffanggurt (PSAgA) für Höhenarbeit' },
  ESD: { label: 'ESD-Antistatik-Kit', icon: '⚡', basic: 'Ableitfähige Tücher, Handschuhe und Erdungsband für Serverräume' },
  CLEANROOM: { label: 'Reinraum-Einweg-System', icon: '🧪', basic: 'Overall, Haube, Überschuhe und Wischbezüge für den Reinraum' },
  HEAVYPSA: { label: 'Schwerlast-PSA-Kit', icon: '🦺', basic: 'Kat. III Schutzanzug, Vollmaske mit Filter, Stiefel und Chemikalienhandschuhe' },
  OILKIT: { label: 'Ölbinder- & Schaber-Set', icon: '🛢️', basic: 'Ölbindemittel, Werkstattschaber und Auffangwanne' },
  HOUSEKEEP: { label: 'Housekeeping-Caddy', icon: '🧺', basic: 'Wechsel-Caddy mit Bettwäsche-Fach und Müllsack – schneller Gästewechsel' },
  EVENTSET: { label: 'Event-Großflächen-Set', icon: '🎪', basic: '120-cm-Mopp mit Sammelständer für Hallen, Messen, Busse und Bahnen' },
};
export const CLOTH_COLORS: ClothColor[] = ['ROT', 'GELB', 'BLAU', 'GRUEN'];
export const CLOTH_LABEL: Record<ClothColor, string> = { ROT: '🟥 Rot (WC)', GELB: '🟨 Gelb (Waschbecken)', BLAU: '🟦 Blau (Büro/Glas)', GRUEN: '🟩 Grün (Küche)' };

export interface GearProduct {
  id: string; firm: string; cat: GearCat; name: string; text: string;
  pack: number; price: number;            // Packungsgröße (Stück) und Listenpreis je Packung (brutto, Basis-Index 1,0)
  tier: 1 | 2 | 3;                         // Güteklasse (Basis/Profi/Premium)
  durability: number;                      // Einsätze je Stück bis Verschleiß
  slots: number;                           // Lagerplatz je Stück
  heavy?: boolean;                         // braucht ein Fahrzeug (Kombi reicht nicht)
  // Wirkungen (neutral = 1 bzw. 0)
  hoursMult?: number; fatigueMult?: number; crossMult?: number; qBonus?: number; glassMult?: number;
  density?: number; eco?: boolean; antibac?: boolean; innovation?: string; sector: string;
}
export interface GearFirm { id: string; name: string; profile: FirmProfile; text: string; priceIdx: number; promoPct: number; promoUntil: number; opened: number; quality: number }
export interface GearNews { day: number; text: string }
export interface GearState {
  firms: GearFirm[]; products: GearProduct[]; stock: Record<string, number>; wear: Record<string, number>;
  innovations: string[]; news: GearNews[]; lastTick: number; spent: number;
  /** v1.16: Rahmenverträge (Abos), Chargen-Rückrufe, gesperrte/weiter genutzte Produkte. */
  contracts?: SupplyContract[]; recalls?: Recall[]; banned?: Record<string, number>; flagged?: string[]; lastRecall?: number;
  /** v1.34: Verschleiß des auf einem Fahrzeug eingesetzten Inventars (Schlüssel `fahrzeug|MOP` bzw. `fahrzeug|CLOTH:ROT`; 0 neu … 1 verbraucht). */
  vehWear?: Record<string, number>;
}
/** v1.34: ab diesem Verschleiß (0–1) bringt ein Gerät auf dem Fahrzeug keinen Bonus mehr, bis es gewartet/ersetzt wird. */
export const WORN_AT = 0.8;
export const vehWearKey = (vehId: string, cat: string, color?: string) => `${vehId}|${cat}${color ? ':' + color : ''}`;
export interface SupplyContract { id: string; productId: string; color?: ClothColor; packs: number; every: number; nextDay: number; startDay: number; paused: boolean; fails: number; delivered: number; spent: number; note?: string; /** v1.18: Preisbindung (Stückpreis je Pack, gültig bis Tag) und Anzahl Lieferverzüge */ lockUnit?: number; lockUntil?: number; delays?: number }
export const SUPPLY = { discount: 0.06, minEvery: 7, maxEvery: 56, maxContracts: 4, maxFails: 3, maxPacks: 20, lockDays: 84, delayChance: 0.08, shortageDelay: 0.12, delayMax: 3 };
const hashStr = (a: string): number => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a.charCodeAt(i), 16777619); return h >>> 0; };
export type RecallReason = 'DEFEKT' | 'NORM';
export type RecallChoice = 'REPLACE' | 'RETURN' | 'WRITEOFF' | 'BAN' | 'USE';
export interface Recall { id: string; day: number; productId: string; firmId: string; batch: string; reason: RecallReason; expiresDay: number; units: number; value: number; status: 'OPEN' | 'DONE'; choice?: RecallChoice; result?: string; banUntil?: number }

/* ───────────── Kataloggrundlage ───────────── */
interface Tpl { cat: GearCat; key: string; name: string; pack: number; price: number; durability: number; slots: number; heavy?: boolean; base: Partial<GearProduct>; sector: string; text: string }
const TPL: Tpl[] = [
  { cat: 'CLOTH', key: 'mf', name: 'Mikrofasertuch', pack: 10, price: 14, durability: 40, slots: 0.1, base: { crossMult: 0.97, qBonus: 0.4, density: 280 }, sector: 'Alle Flächen', text: 'Mikrofaser in der Zonenfarbe – das Rückgrat des Tuchwechsels.' },
  { cat: 'MOP', key: 'mop', name: 'Mopp-System', pack: 2, price: 28, durability: 60, slots: 1, base: { hoursMult: 0.98 }, sector: 'Böden, Büro/Flur', text: 'Flachmopp mit Halter; schnelleres, gleichmäßigeres Wischen.' },
  { cat: 'BUCKET', key: 'eim', name: 'Doppeleimer', pack: 1, price: 36, durability: 150, slots: 2, base: { hoursMult: 0.99, crossMult: 0.98 }, sector: 'Böden, Sanitär', text: 'Zwei Kammern: frisches und schmutziges Wasser getrennt.' },
  { cat: 'CART', key: 'cart', name: 'Reinigungswagen', pack: 1, price: 210, durability: 400, slots: 8, heavy: true, base: { hoursMult: 0.97, fatigueMult: 0.96 }, sector: 'Objekte ab Büro-Größe', text: 'Serviceswagen mit Pressen, Fächern und Müllsack.' },
  { cat: 'BROOM', key: 'bes', name: 'Besen-Set', pack: 2, price: 22, durability: 90, slots: 1, base: { hoursMult: 0.995, fatigueMult: 0.99 }, sector: 'Außen, Treppenhaus, Halle', text: 'Innen-/Außenbesen mit Teleskopstiel und Kehrblech.' },
  { cat: 'SQUEEGEE', key: 'abz', name: 'Fensterabzieher', pack: 2, price: 30, durability: 80, slots: 0.5, base: { glassMult: 0.93 }, sector: 'Glas, Fassade', text: 'Abzieher + Einwascher für streifenfreies Glas.' },
  { cat: 'LADDER', key: 'lei', name: 'Stufen-Mehrzweckleiter', pack: 1, price: 95, durability: 500, slots: 4, base: { glassMult: 0.97, fatigueMult: 0.99 }, sector: 'Glas, Fassade, Höhe', text: 'Standsichere Leiter mit Normprüfung: Glas, Fassade und hohe Räume ohne Improvisieren.' },
  { cat: 'PSA', key: 'psa', name: 'PSA-Set', pack: 5, price: 40, durability: 12, slots: 0.4, base: { fatigueMult: 0.99, qBonus: 0.3 }, sector: 'RKI, Notdienst, Höhe', text: 'Handschuhe, Einwegschutzanzug, Brille – geschützt arbeitet es sich ruhiger.' },
];
const SPECIAL_TPL: Tpl[] = [
  { cat: 'ROLLO', key: 'rollo', name: 'Rollladen- & Jalousien-Set', pack: 1, price: 84, durability: 120, slots: 1.5, base: {}, sector: 'Rollläden, Wintergarten', text: 'Lamellenbürsten, Jalousienreiniger und Teleskopstiel.' },
  { cat: 'GUTTER', key: 'gutter', name: 'Dachrinnen-Teleskopset + PSAgA', pack: 1, price: 290, durability: 300, slots: 3, base: {}, sector: 'Dachrinnen, Höhenarbeit', text: 'Teleskop-Dachrinnenreiniger mit Auffanggurt (PSAgA): senkt das Risiko eines Leitersturzes.' },
  { cat: 'ESD', key: 'esd', name: 'ESD-Antistatik-Kit', pack: 1, price: 155, durability: 120, slots: 1, base: {}, sector: 'Serverraum, Rechenzentrum', text: 'Ableitfähige Tücher, ESD-Handschuhe und Erdungsband. Pflicht für Serverräume.' },
  { cat: 'CLEANROOM', key: 'cleanroom', name: 'Reinraum-Einweg-System', pack: 10, price: 120, durability: 6, slots: 0.5, base: {}, sector: 'Reinraum, Labor', text: 'Einweg-Overalls, Hauben, Überschuhe und Wischbezüge. Pflicht für Reinräume.' },
  { cat: 'HEAVYPSA', key: 'heavypsa', name: 'Schwerlast-PSA-Kit (Kat. III + Vollmaske)', pack: 1, price: 320, durability: 60, slots: 2, base: {}, sector: 'Messie, Brand- & Wasserschaden', text: 'Schutzanzug Kat. III, Vollmaske mit Filter und Stiefel. Senkt Unfall- und Ausfallrisiko.' },
  { cat: 'OILKIT', key: 'oilkit', name: 'Ölbindemittel- & Werkstattschaber-Set', pack: 2, price: 62, durability: 25, slots: 2, base: {}, sector: 'Tiefgarage, Kfz-Werkstatt', text: 'Ölbinder, Schaber und Auffangwanne.' },
  { cat: 'HOUSEKEEP', key: 'housekeep', name: 'Housekeeping-Wechsel-Caddy', pack: 1, price: 135, durability: 400, slots: 3, base: { hoursMult: 0.93 }, sector: 'Ferienwohnung / Airbnb', text: 'Wechsel-Caddy für Bettwäsche, Bad und Müll – der Gästewechsel geht schneller.' },
  { cat: 'EVENTSET', key: 'eventset', name: 'Event-Großflächen-Set (120 cm Mopp + Sammelständer)', pack: 1, price: 175, durability: 150, slots: 4, base: { hoursMult: 0.92 }, sector: 'Event, Messe, ÖPNV', text: '120-cm-Breitmopp mit Sammelständer für große Flächen.' },
];
const SPECIAL_CATSET = new Set<string>(SPECIAL_CATS);
const PROFILE_MOD: Record<FirmProfile, { priceK: number; durK: number; tier: 1 | 2 | 3; mult: (t: GearCat) => Partial<GearProduct> }> = {
  BUDGET: { priceK: 0.7, durK: 0.7, tier: 1, mult: () => ({}) },
  PRO: { priceK: 1.0, durK: 1.0, tier: 2, mult: () => ({}) },
  ERGO: { priceK: 1.3, durK: 1.1, tier: 3, mult: (t) => (t === 'CART' || t === 'BROOM' || t === 'MOP' ? { fatigueMult: 0.9, hoursMult: 0.97 } : {}) },
  ECO: { priceK: 1.2, durK: 1.3, tier: 2, mult: (t) => ({ eco: true, ...(t === 'CLOTH' ? { qBonus: 0.8 } : {}) }) },
  GLAS: { priceK: 1.25, durK: 1.15, tier: 3, mult: (t) => (t === 'SQUEEGEE' ? { glassMult: 0.85 } : t === 'BROOM' ? { hoursMult: 0.99 } : {}) },
  SPEZIAL: { priceK: 1, durK: 1, tier: 2, mult: () => ({}) },
};
export const PROFILE_LABEL: Record<FirmProfile, string> = { SPEZIAL: 'Spezialausrüstung', BUDGET: 'Preisbrecher', PRO: 'Allrounder', ERGO: 'Ergonomie', ECO: 'Öko-Material', GLAS: 'Glas & Fassade' };
const START_FIRMS: Omit<GearFirm, 'priceIdx' | 'promoPct' | 'promoUntil' | 'opened'>[] = [
  { id: 'f_budget', name: 'DiscountPutz GmbH', profile: 'BUDGET', text: 'Billig und einfach – hält nicht ewig.', quality: 0.7 },
  { id: 'f_pro', name: 'Reinwerk Bedarf', profile: 'PRO', text: 'Solide Gewerbeausstattung zum fairen Preis.', quality: 1 },
  { id: 'f_ergo', name: 'ErgoClean Systems', profile: 'ERGO', text: 'Leichte, ergonomische Geräte – weniger Müdigkeit.', quality: 1.15 },
  { id: 'f_eco', name: 'GrünFaser Naturprodukte', profile: 'ECO', text: 'Langlebige, nachhaltige Materialien mit Umweltsiegel.', quality: 1.1 },
  { id: 'f_glas', name: 'KlarSicht Fassadentechnik', profile: 'GLAS', text: 'Spezialausrüstung für Glas und Fassade.', quality: 1.15 },
  { id: 'f_spez', name: 'SpezialTechnik Bedarf', profile: 'SPEZIAL', text: 'Schutz- und Spezialsets für Sonderaufträge: ESD, Reinraum, Schwerlast-PSA, Dachrinne, Event.', quality: 1 },
];
function makeProducts(f: Pick<GearFirm, 'id' | 'profile' | 'quality'>): GearProduct[] {
  const m = PROFILE_MOD[f.profile];
  return (f.profile === 'SPEZIAL' ? SPECIAL_TPL : TPL).map((t) => {
    const ex = m.mult(t.cat);
    const base = { ...t.base, ...ex };
    // Stärke der Wirkung skaliert mit der Güteklasse (Basis schwächer, Premium stärker)
    const k = f.profile === 'BUDGET' ? 0.5 : f.profile === 'PRO' ? 1 : 1.2;
    const scale = (v: number | undefined) => (v === undefined ? undefined : Math.round((1 - (1 - v) * k) * 1000) / 1000);
    return {
      id: `${f.id}:${t.key}`, firm: f.id, cat: t.cat, name: t.name, text: t.text, pack: t.pack, price: Math.round(t.price * m.priceK * 100) / 100, tier: m.tier,
      durability: Math.round(t.durability * m.durK), slots: t.slots, heavy: t.heavy, sector: t.sector, eco: !!base.eco, density: base.density ? Math.round(base.density * (0.8 + f.quality * 0.25)) : undefined,
      hoursMult: scale(base.hoursMult), fatigueMult: scale(base.fatigueMult), crossMult: scale(base.crossMult), glassMult: scale(base.glassMult), qBonus: base.qBonus !== undefined ? Math.round(base.qBonus * k * 100) / 100 : undefined,
    } as GearProduct;
  });
}
export function initialGear(day = 0): GearState {
  const firms: GearFirm[] = START_FIRMS.map((f) => ({ ...f, priceIdx: 1, promoPct: 0, promoUntil: 0, opened: day }));
  return { firms, products: firms.flatMap(makeProducts), stock: {}, wear: {}, innovations: [], news: [], lastTick: day, spent: 0 };
}
/** v1.25: ältere Spielstände ohne Leitern – fehlende Leiter-Produkte je Hersteller ergänzen. */
export function ensureLadders(g: GearState): void {
  // v1.41: Spezialhersteller für Sonderaufträge nachrüsten (alte Spielstände)
  if (!g.firms.some((f) => f.profile === 'SPEZIAL')) { const sf = START_FIRMS.find((f) => f.profile === 'SPEZIAL')!; const nf: GearFirm = { ...sf, priceIdx: 1, promoPct: 0, promoUntil: 0, opened: g.lastTick }; g.firms.push(nf); }
  for (const f of g.firms.filter((x) => x.profile === 'SPEZIAL')) for (const p of makeProducts(f)) if (!g.products.some((q) => q.id === p.id)) g.products.push(p);
  for (const f of g.firms) if (!g.products.some((p) => p.firm === f.id && p.cat === 'LADDER')) { const lp = makeProducts(f).find((p) => p.cat === 'LADDER'); if (lp) g.products.push(lp); }
}
export const gearOf = (s: Pick<GameData, 'gear'>): GearState => s.gear ?? initialGear(0);

/* ───────────── Innovationen ───────────── */
export interface Innovation { id: string; label: string; cat: GearCat; minDay: number; apply: Partial<GearProduct>; text: string }
export const INNOVATIONS: Innovation[] = [
  { id: 'ANTIBAK', label: 'Antibakterielle Mikrofaser', cat: 'CLOTH', minDay: 25, apply: { durability: 70, crossMult: 0.9, qBonus: 1.2, antibac: true, density: 340 }, text: 'Silberionen-Fasern: Haltbarkeit ×1,75, deutlich weniger Keimübertragung.' },
  { id: 'ERGOSTIEL', label: 'Ergonomischer Teleskopstiel', cat: 'BROOM', minDay: 35, apply: { fatigueMult: 0.9, hoursMult: 0.98, durability: 140 }, text: 'Leichtes Carbon-Gestänge – spürbar weniger Ermüdung.' },
  { id: 'TOUCHLESS', label: 'Berührungslose Auswringpresse', cat: 'BUCKET', minDay: 45, apply: { hoursMult: 0.95, crossMult: 0.9, fatigueMult: 0.95, durability: 220 }, text: 'Hände bleiben sauber, schneller gewrungen, weniger Rückenbelastung.' },
  { id: 'AKKU_WAGEN', label: 'Smart-Wagen mit Fächern', cat: 'CART', minDay: 60, apply: { hoursMult: 0.94, fatigueMult: 0.92, durability: 500 }, text: 'Modulare Fächer, Chemie-Dosierung eingebaut – weniger Laufwege.' },
  { id: 'MOP_PRO', label: 'Mikrofaser-Mopp mit Tasche', cat: 'MOP', minDay: 40, apply: { hoursMult: 0.94, durability: 100, qBonus: 0.8 }, text: 'Taschen-Mopp: schneller und hygienischer Wechsel.' },
  { id: 'GLAS_PRO', label: 'Teleskop-Glasreinigung', cat: 'SQUEEGEE', minDay: 55, apply: { glassMult: 0.8, durability: 120 }, text: 'Reinwasser-Teleskop: Glas und Fassade bis 8 m ohne Leiter.' },
];
const NEW_FIRM_NAMES: { name: string; profile: FirmProfile; text: string }[] = [
  { name: 'NovaFaser Start-up', profile: 'ECO', text: 'Junge Firma mit recyceltem Mikrofaser-Garn.' },
  { name: 'FixClean Direkt', profile: 'BUDGET', text: 'Online-Discounter mit Aktionspreisen.' },
  { name: 'TopStiel Manufaktur', profile: 'ERGO', text: 'Familienbetrieb für leichte Stiele und Wagen.' },
  { name: 'GlasKönig Profi', profile: 'GLAS', text: 'Fassadenzubehör aus Süddeutschland.' },
  { name: 'Allround 24', profile: 'PRO', text: 'Vollsortimenter mit Express-Lieferung.' },
];
export const MAX_FIRMS = 8;

/** Wöchentlicher Markt-Tick (aus `nextDay`): Preisbewegung, Aktionen, neue Hersteller, Innovationen. Eigener Zufallsstrom → Spiel-RNG unverändert. */
export function gearTick(s: GameData, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void, stage = 3): void {
  const g = (s.gear ??= initialGear(s.day));
  if (s.day < g.lastTick + 7) return;
  g.lastTick = s.day; const r = mulberry32(7919 * (s.day + 3));
  for (const f of g.firms) {
    f.priceIdx = clamp(f.priceIdx + (r() - 0.5) * 0.06 + (1 - f.priceIdx) * 0.08, 0.82, 1.3);
    if (f.promoUntil <= s.day) f.promoPct = 0;
    if (f.promoPct === 0 && r() < 0.14) { f.promoPct = 0.08 + Math.round(r() * 12) / 100; f.promoUntil = s.day + 5 + Math.floor(r() * 6); g.news.unshift({ day: s.day, text: `🏷 ${f.name}: Aktion −${Math.round(f.promoPct * 100)} % bis Tag ${f.promoUntil + 1}.` }); }
  }
  // Wettbewerb innerhalb eines Profils drückt die Preise (je weiterer Firma −3 %)
  for (const f of g.firms) { const same = g.firms.filter((x) => x.profile === f.profile).length - 1; if (same > 0) f.priceIdx = clamp(f.priceIdx - 0.02 * same, 0.82, 1.3); }
  if (s.day >= 20 && g.firms.length < MAX_FIRMS && r() < 0.07) {
    const used = new Set(g.firms.map((f) => f.name)); const cand = NEW_FIRM_NAMES.filter((x) => !used.has(x.name));
    if (cand.length) {
      const c = cand[Math.floor(r() * cand.length)]; const nf: GearFirm = { id: `f_${g.firms.length}_${s.day}`, name: c.name, profile: c.profile, text: c.text, priceIdx: 0.9, promoPct: 0.15, promoUntil: s.day + 10, opened: s.day, quality: 1 };
      g.firms.push(nf); g.products.push(...makeProducts(nf)); const t = `🆕 Neuer Hersteller: ${nf.name} (${PROFILE_LABEL[nf.profile]}) eröffnet mit Eröffnungsrabatt −15 %.`; g.news.unshift({ day: s.day, text: t }); log('INFO', t);
    }
  }
  const open = INNOVATIONS.filter((i) => s.day >= i.minDay && !g.innovations.includes(i.id));
  if (open.length && r() < 0.18) {
    const inn = open[Math.floor(r() * open.length)]; const cands = g.firms.filter((f) => f.profile !== 'BUDGET' && f.profile !== 'SPEZIAL'); const f = cands[Math.floor(r() * cands.length)] ?? g.firms[0];
    const base = g.products.find((p) => p.firm === f.id && p.cat === inn.cat); const t0 = TPL.find((t) => t.cat === inn.cat)!;
    g.products.push({ ...(base ?? makeProducts(f)[0]), id: `${f.id}:${inn.id}`, name: inn.label, text: inn.text, price: Math.round(t0.price * PROFILE_MOD[f.profile].priceK * 1.45 * 100) / 100, tier: 3, innovation: inn.id, sector: t0.cat === 'CLOTH' ? 'Hygiene, RKI' : base?.sector ?? '', ...inn.apply, eco: base?.eco, heavy: base?.heavy } as GearProduct);
    g.innovations.push(inn.id); const t = `💡 Innovation bei ${f.name}: ${inn.label} – ${inn.text}`; g.news.unshift({ day: s.day, text: t }); log('SUCCESS', t);
  }
  g.news = g.news.slice(0, 12);
  recallTick(s, log, stage); // v1.16: eigener Zufallsstrom
}

/* ───────────── Preise, Bestellung ───────────── */
export const GEAR_TIERS = [{ from: 3, pct: 0.05 }, { from: 6, pct: 0.09 }, { from: 12, pct: 0.14 }];
export const gearDiscount = (packs: number) => [...GEAR_TIERS].reverse().find((t) => packs >= t.from)?.pct ?? 0;
export const nextGearTier = (packs: number) => GEAR_TIERS.find((t) => t.from > packs) ?? null;
export const productOf = (s: Pick<GameData, 'gear'>, id: string) => gearOf(s).products.find((p) => p.id === id);
export const firmOf = (s: Pick<GameData, 'gear'>, id: string) => gearOf(s).firms.find((f) => f.id === id);
/** Aktueller Packungspreis: Listenpreis × Preisindex × (1 − Aktion). */
export function gearPackPrice(s: Pick<GameData, 'gear'>, id: string): number {
  const p = productOf(s, id); const f = p && firmOf(s, p.firm); if (!p || !f) return 0;
  return Math.round(p.price * f.priceIdx * (1 - f.promoPct) * 100) / 100;
}
const GEAR_CAP: Record<string, number> = { HOMEOFFICE_GARAGE: 25, GEWERBE_BOX: 60, LAGERHALLE_BUERO: 160 };
export const gearStorageCap = (s: Pick<GameData, 'setup'> & Partial<Pick<GameData, 'outposts'>>): number => outpostBonus(s).gear + (GEAR_CAP[s.setup?.hqPremiseType ?? 'HOMEOFFICE_GARAGE'] ?? 25) + ((s.setup?.hqUpgrades ?? []).includes('SCHWERLASTREGALE') ? 25 : 0);
export const gearUsed = (s: Pick<GameData, 'gear'>): number => { const g = gearOf(s); let u = 0; for (const [k, n] of Object.entries(g.stock)) { const p = g.products.find((x) => x.id === k.split('|')[0]); if (p) u += n * p.slots; } return Math.round(u * 10) / 10; };
export const stockKey = (id: string, color?: ClothColor) => (color ? `${id}|${color}` : id);
export const countOf = (s: Pick<GameData, 'gear'>, id: string, color?: ClothColor) => gearOf(s).stock[stockKey(id, color)] ?? 0;

export interface GearOrder {
  ok: boolean; reason?: string; packs: number; pieces: number; list: number; total: number; saved: number; pct: number; net: number; unit: number;
  slotsNeeded: number; slotsFree: number; needsVehicle: boolean; hasVehicle: boolean; nextTier: { from: number; pct: number } | null;
}
export function gearOrder(s: GameData, id: string, packs: number): GearOrder {
  const p = productOf(s, id); const n = Math.max(0, Math.floor(packs));
  const empty: GearOrder = { ok: false, packs: n, pieces: 0, list: 0, total: 0, saved: 0, pct: 0, net: 0, unit: 0, slotsNeeded: 0, slotsFree: 0, needsVehicle: false, hasVehicle: true, nextTier: null };
  if (!p || n < 1) return { ...empty, reason: 'Menge wählen.' };
  const unit = gearPackPrice(s, id); const pct = gearDiscount(n); const list = Math.round(unit * n * 100) / 100; const total = Math.round(list * (1 - pct) * 100) / 100;
  const pieces = n * p.pack; const slotsNeeded = Math.round(pieces * p.slots * 10) / 10; const slotsFree = Math.max(0, Math.round((gearStorageCap(s) - gearUsed(s)) * 10) / 10);
  const hasVehicle = s.fleet.some((v) => v.canCarryHeavyMachines || v.vehicleClass !== 'KOMBI'); const needsVehicle = !!p.heavy;
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? total * 0.19 / 1.19 : 0;
  const o: GearOrder = { ok: true, packs: n, pieces, list, total, saved: Math.round((list - total) * 100) / 100, pct, net: Math.round((total - vat) * 100) / 100, unit, slotsNeeded, slotsFree, needsVehicle, hasVehicle, nextTier: nextGearTier(n) };
  if (slotsNeeded > slotsFree + 1e-9) return { ...o, ok: false, reason: `Lager: nur ${slotsFree} Platz frei, ${slotsNeeded} nötig.` };
  if (needsVehicle && !hasVehicle) return { ...o, ok: false, reason: 'Wagen brauchen ein Fahrzeug (Kastenwagen/Transporter) für den Transport.' };
  if (s.cash < total) return { ...o, ok: false, reason: `Kasse reicht nicht (${Math.round(total)} € nötig).` };
  return o;
}

/** Kauf (rein): bucht Journal GEAR, Lager, Verbrauchsmaterial-Monatssumme. */
export function buyGear(s: GameData, id: string, packs: number, color?: ClothColor, ledger?: (cat: 'GEAR', amount: number, label: string) => void): { ok: boolean; message: string } {
  const p = productOf(s, id); if (!p) return { ok: false, message: 'Unbekanntes Produkt.' };
  if (p.cat === 'CLOTH' && !color) return { ok: false, message: 'Farbe wählen.' };
  const o = gearOrder(s, id, packs); if (!o.ok) return { ok: false, message: o.reason ?? 'Nicht bestellbar.' };
  const g = (s.gear ??= initialGear(s.day)); const k = stockKey(id, p.cat === 'CLOTH' ? color : undefined);
  s.cash -= o.total; supplyNote(s, o.total); g.spent += o.total; g.stock[k] = (g.stock[k] ?? 0) + o.pieces;
  const f = firmOf(s, p.firm); ledger?.('GEAR', -o.total, `${p.name}${color ? ` ${color}` : ''} ×${o.packs}${o.pct ? ` (−${Math.round(o.pct * 100)} %)` : ''} – ${f?.name ?? ''}`);
  return { ok: true, message: `${o.pieces}× ${p.name}${color ? ` (${CLOTH_LABEL[color]})` : ''} für ${Math.round(o.total)} € gekauft${o.saved > 0 ? ` – du sparst ${Math.round(o.saved)} €` : ''}.` };
}

/* ───────────── Wirkung ───────────── */
export interface GearProfile { hoursMult: number; fatigueMult: number; crossMult: number; qBonus: number; glassMult: number; active: { id: string; name: string; cat: GearCat }[] }
const NEUTRAL: GearProfile = { hoursMult: 1, fatigueMult: 1, crossMult: 1, qBonus: 0, glassMult: 1, active: [] };
const score = (p: GearProduct) => (1 - (p.hoursMult ?? 1)) * 3 + (1 - (p.fatigueMult ?? 1)) * 2 + (1 - (p.crossMult ?? 1)) * 2 + (p.qBonus ?? 0) * 0.1 + (1 - (p.glassMult ?? 1)) * 2 + p.durability / 5000;
/** Bestes Produkt je Kategorie im Lager (Tücher: je Farbe separat bestes Produkt). */
export function bestIn(g: GearState, cat: GearCat, color?: ClothColor): GearProduct | undefined {
  return g.products.filter((p) => p.cat === cat && !g.banned?.[p.id] && (g.stock[stockKey(p.id, cat === 'CLOTH' ? color : undefined)] ?? 0) >= 1).sort((a, b) => score(b) - score(a))[0];
}
export function gearProfile(s: Pick<GameData, 'gear'> & { gearLack?: ReadonlySet<string> }): GearProfile {
  const mx = s as { bazaar?: MarketState; chemicals?: { brandId: string; litersRemaining: number }[] }; const mq = marketQBonus(mx); const mf = marketFatigue(mx); // v1.54: Preisstufe der Chemie / Ergo-Stiel
  const g = s.gear; if (!g || !Object.keys(g.stock).length) return mq || mf !== 1 ? { ...NEUTRAL, qBonus: mq, fatigueMult: mf } : NEUTRAL;
  const lack = s.gearLack;
  const out: GearProfile = { hoursMult: 1, fatigueMult: 1, crossMult: 1, qBonus: 0, glassMult: 1, active: [] };
  const take = (p: GearProduct | undefined, cat?: GearCat) => { if (!p || (cat && lack?.has(cat))) return; out.hoursMult *= p.hoursMult ?? 1; out.fatigueMult *= p.fatigueMult ?? 1; out.qBonus += p.qBonus ?? 0; out.glassMult *= p.glassMult ?? 1; out.active.push({ id: p.id, name: p.name, cat: p.cat }); };
  for (const cat of ['MOP', 'BUCKET', 'CART', 'BROOM', 'SQUEEGEE', 'LADDER', 'PSA'] as GearCat[]) take(bestIn(g, cat), cat);
  // Tücher: Mittel über die 4 Farben (fehlende Farbe = neutral); Qualität (Dichte) wirkt gedeckelt
  let cross = 0; let q = 0;
  for (const c of CLOTH_COLORS) { const p = bestIn(g, 'CLOTH', c); cross += p?.crossMult ?? 1; q += p?.qBonus ?? 0; if (p && !out.active.some((a) => a.id === p.id)) out.active.push({ id: p.id, name: p.name, cat: 'CLOTH' }); }
  out.crossMult = Math.round(cross / 4 * 1000) / 1000; out.qBonus = Math.round(Math.min(3, out.qBonus + q / 4) * 100) / 100; if (mq) out.qBonus = Math.round(Math.min(3.5, out.qBonus + mq) * 100) / 100; out.fatigueMult *= mf;
  const bad = out.active.filter((a) => g.flagged?.includes(a.id)).length; if (bad) out.qBonus = Math.round((out.qBonus - 2 * bad) * 100) / 100; // v1.16: mangelhafte Charge weiter genutzt
  out.hoursMult = Math.round(Math.max(0.85, out.hoursMult) * 1000) / 1000; out.fatigueMult = Math.round(Math.max(0.8, out.fatigueMult) * 1000) / 1000; out.glassMult = Math.round(Math.max(0.75, out.glassMult) * 1000) / 1000;
  return out;
}
/** Einsatzdauer-Faktor (Glas/Fassade zusätzlich Abzieher). */
export const hoursFactor = (s: Pick<GameData, 'gear'> & { gearLack?: ReadonlySet<string> }, serviceType: string): number => { const p = gearProfile(s); return p.hoursMult * (serviceType === 'GLAS' || serviceType === 'FASSADE_SOLAR' ? p.glassMult : 1) * specialHours(s, serviceType); };
/** v1.41: Housekeeping-Caddy (Ferienwohnung) und Event-Set (Event/ÖPNV) beschleunigen nur ihre Auftragsarten. */
export function specialHours(s: Pick<GameData, 'gear'> & { gearLack?: ReadonlySet<string> }, serviceType: string): number {
  const g = s.gear; if (!g || !Object.keys(g.stock).length) return 1;
  const cat: SpecialCat | null = serviceType === 'FERIENWOHNUNG' ? 'HOUSEKEEP' : serviceType === 'EVENT_MESSE' || serviceType === 'OEPNV' ? 'EVENTSET' : null;
  if (!cat || s.gearLack?.has(cat)) return 1; const p = bestIn(g, cat); return p?.hoursMult ?? 1;
}

/**
 * v1.30: Mehrere Bereiche/Crews arbeiten in einer Schicht gleichzeitig. Ein Inventarstück (bestes Produkt der Kategorie) kann nur
 * einen Einsatz beschleunigen: Stückzahl < gleichzeitige Einsätze ⇒ die Einsätze mit niedrigster Priorität arbeiten ohne den Bonus
 * dieser Kategorie. Priorität: Glas/Fassade zuerst (Leiter/Abzieher gehören dorthin), sonst größere Fläche, dann ID. Rein/deterministisch.
 */
export const SHARED_CATS = ['MOP', 'BUCKET', 'CART', 'BROOM', 'SQUEEGEE', 'LADDER', 'PSA'] as GearCat[];
type ParCtr = { id: string; offer: { serviceType: string; areaM2: number } };
const isGlass = (c: ParCtr) => c.offer.serviceType === 'GLAS' || c.offer.serviceType === 'FASSADE_SOLAR';
export function gearUsers(cat: GearCat, parallel: ParCtr[], usesPsa: (c: never) => boolean): ParCtr[] {
  const us = parallel.filter((c) => (cat === 'SQUEEGEE' || cat === 'LADDER' ? isGlass(c) : cat === 'PSA' ? usesPsa(c as never) : true));
  return us.sort((a, b) => Number(isGlass(b)) - Number(isGlass(a)) || b.offer.areaM2 - a.offer.areaM2 || a.id.localeCompare(b.id));
}
export function gearUnits(g: GearState | undefined, cat: GearCat): number { const p = g ? bestIn(g, cat) : undefined; return p && g ? g.stock[stockKey(p.id)] ?? 0 : 0; }
export function gearLackFor(s: Pick<GameData, 'gear'>, c: ParCtr, parallel: ParCtr[], usesPsa: (c: never) => boolean): ReadonlySet<GearCat> {
  const out = new Set<GearCat>(); const g = s.gear; if (!g || !Object.keys(g.stock).length) return out;
  for (const cat of SHARED_CATS) { const users = gearUsers(cat, [...parallel], usesPsa); const i = users.findIndex((x) => x.id === c.id); if (i >= 0 && i >= gearUnits(g, cat)) out.add(cat); }
  return out;
}
/** Engpässe der Schicht (für Start-Check): Kategorie, Stückzahl, Bedarf. */
export function gearShortages(s: Pick<GameData, 'gear'>, parallel: ParCtr[], usesPsa: (c: never) => boolean): { cat: GearCat; units: number; need: number }[] {
  const g = s.gear; if (!g || !Object.keys(g.stock).length) return [];
  const out: { cat: GearCat; units: number; need: number }[] = [];
  for (const cat of SHARED_CATS) { if (!bestIn(g, cat)) continue; const need = gearUsers(cat, [...parallel], usesPsa).length; const units = gearUnits(g, cat); if (need > units) out.push({ cat, units, need }); }
  return out;
}
/** Lesesicht auf den Zustand mit Inventar-Engpass (nur für reine Lese-Funktionen wie `visitHours`/`baseQuality`). */
export const withGearLack = <T extends object>(s: T, lack: ReadonlySet<string>): T & { gearLack: ReadonlySet<string> } => (lack.size ? Object.create(s, { gearLack: { value: lack } }) : s) as T & { gearLack: ReadonlySet<string> };

/** Verschleiß nach einem Einsatz: je aktive Kategorie 1/Haltbarkeit eines Stücks; ist es verbraucht, sinkt der Bestand. Tücher je genutzter Farbe. */
export function wearGear(s: GameData, colors: ClothColor[], usesPsa: boolean, glass: boolean, skip: string[] = [], vehId?: string | null, serviceType?: string): number {
  const g = s.gear; if (!g || !Object.keys(g.stock).length) return 0; let used = 0;
  const vlist = vehId ? s.vehGear?.[vehId] ?? [] : [];
  // v1.34: Ist das Teil diesem Fahrzeug zugeordnet, nutzt es sich dort ab (eigener Zustand je Fahrzeug) – sonst wie bisher im Lagerpool.
  const onVeh = (cat: GearCat, color?: ClothColor) => !!vehId && vlist.some((x) => (x.kind === 'CLOTH' ? cat === 'CLOTH' && x.ref === color : x.kind === 'PSA' ? cat === 'PSA' : x.ref === cat));
  const wearOne = (p: GearProduct, color?: ClothColor, k = 1) => {
    const key = stockKey(p.id, color);
    if (onVeh(p.cat, color)) { const vk = vehWearKey(vehId!, p.cat, color); const w = ((g.vehWear ??= {})[vk] ?? 0) + k / Math.max(1, p.durability); g.vehWear[vk] = w; if (w >= 1 && (g.stock[key] ?? 0) > 0) { g.vehWear[vk] = w - 1; g.stock[key] -= 1; used++; if ((g.stock[key] ?? 0) <= 0) delete g.stock[key]; } return; }
    g.wear[key] = (g.wear[key] ?? 0) + k / Math.max(1, p.durability);
    while (g.wear[key] >= 1 && (g.stock[key] ?? 0) > 0) { g.wear[key] -= 1; g.stock[key] -= 1; used++; }
    if ((g.stock[key] ?? 0) <= 0) { delete g.stock[key]; delete g.wear[key]; }
  };
  for (const cat of ['MOP', 'BUCKET', 'CART', 'BROOM'] as GearCat[]) { const p = skip.includes(cat) ? undefined : bestIn(g, cat); if (p) wearOne(p); }
  if (glass && !skip.includes('SQUEEGEE')) { const p = bestIn(g, 'SQUEEGEE'); if (p) wearOne(p); }
  if (glass && !skip.includes('LADDER')) { const p = bestIn(g, 'LADDER'); if (p) wearOne(p); }
  if (usesPsa) { const p = bestIn(g, 'PSA'); if (p) wearOne(p); }
  for (const c of colors) { const p = bestIn(g, 'CLOTH', c); if (p) wearOne(p, c); }
  if (serviceType) for (const cat of specialCatsFor(serviceType)) { const p = skip.includes(cat) ? undefined : bestIn(g, cat); if (p) wearOne(p); } // v1.41
  return used;
}
/** v1.34: Kategorien, deren Gerät auf dem Fahrzeug verschlissen ist (≥ `WORN_AT`) – sie zählen im Einsatz wie „nicht dabei“ (kein Bonus, kein weiterer Verschleiß). */
export function wornCats(s: Pick<GameData, 'gear' | 'vehGear'>, vehId: string | null | undefined): GearCat[] {
  const w = s.gear?.vehWear; if (!vehId || !w) return [];
  return (['MOP', 'BUCKET', 'BROOM', 'CART', 'SQUEEGEE', 'LADDER'] as GearCat[]).filter((c) => (s.vehGear?.[vehId] ?? []).some((x) => x.kind === 'GEAR' && x.ref === c) && (w[vehWearKey(vehId, c)] ?? 0) >= WORN_AT);
}
/** Stage 1: Basis-Ansicht – nur die Produkte des Allrounders, ohne Markennamen/Kennwerte. */
export const basicProducts = (s: GameData) => gearOf(s).products.filter((p) => p.firm === 'f_pro' && !p.innovation);

import { isNewService, SERVICE_REQ } from '../data/services2';
/** v1.41: Spezialsets (Pflicht + empfohlen), die zu einer Auftragsart gehören. */
export function specialCatsFor(serviceType: string): SpecialCat[] {
  if (!isNewService(serviceType)) return []; const r = SERVICE_REQ[serviceType];
  return [...r.must, ...r.rec].filter((q) => q.k === 'G').flatMap((q) => q.ids).filter((x): x is SpecialCat => SPECIAL_CATSET.has(x));
}
/* ───────────── v1.16: Inventar im Rucksack-Modell ───────────── */
/** Inventar-Kategorien, die für einen Einsatz mitzunehmen sind (nur, was im Lager vorhanden und nicht gesperrt ist). */
export function needsGear(s: Pick<GameData, 'gear'>, serviceType: string): string[] {
  const g = s.gear; if (!g || !Object.keys(g.stock).length) return [];
  const cats: GearCat[] = ['MOP', 'BUCKET', 'BROOM', 'CART']; if (serviceType === 'GLAS' || serviceType === 'FASSADE_SOLAR') cats.push('SQUEEGEE', 'LADDER');
  cats.push(...specialCatsFor(serviceType));
  return cats.filter((c) => !!bestIn(g, c));
}

/* ───────────── v1.16: Rahmenverträge / Abos ───────────── */
export const supplyOf = (s: Pick<GameData, 'gear'>): SupplyContract[] => s.gear?.contracts ?? [];
export interface SupplyQuote { ok: boolean; reason?: string; unit: number; perDelivery: number; perMonth: number; saved: number; pct: number; pieces: number }
/** Preis je Lieferung inkl. Mengenstaffel und Rahmenvertrags-Rabatt (−6 %). */
export function supplyQuote(s: GameData, productId: string, packs: number, every: number): SupplyQuote {
  const o = gearOrder({ ...s, cash: 1e12, gear: { ...gearOf(s), stock: {} } } as GameData, productId, packs); const fails = (r: string): SupplyQuote => ({ ok: false, reason: r, unit: o.unit, perDelivery: 0, perMonth: 0, saved: 0, pct: 0, pieces: o.pieces });
  if (!productOf(s, productId)) return fails('Unbekanntes Produkt.');
  if (packs < 1 || packs > SUPPLY.maxPacks) return fails(`Menge 1–${SUPPLY.maxPacks} Packs.`);
  if (every < SUPPLY.minEvery || every > SUPPLY.maxEvery) return fails(`Intervall ${SUPPLY.minEvery}–${SUPPLY.maxEvery} Tage.`);
  const per = Math.round(o.total * (1 - SUPPLY.discount) * 100) / 100; const pct = 1 - (1 - o.pct) * (1 - SUPPLY.discount);
  return { ok: true, unit: o.unit, perDelivery: per, perMonth: Math.round(per * 30 / every * 100) / 100, saved: Math.round((o.unit * packs - per) * 100) / 100, pct, pieces: o.pieces };
}
export function addSupply(s: GameData, productId: string, packs: number, every: number, color?: ClothColor, id = `sup_${s.day}_${(s.gear?.contracts?.length ?? 0) + 1}`, lock = false): { ok: boolean; message: string } {
  const p = productOf(s, productId); const g = (s.gear ??= initialGear(s.day)); g.contracts ??= [];
  if (!p) return { ok: false, message: 'Unbekanntes Produkt.' };
  if (p.cat === 'CLOTH' && !color) return { ok: false, message: 'Farbe wählen.' };
  if (g.contracts.length >= SUPPLY.maxContracts) return { ok: false, message: `Höchstens ${SUPPLY.maxContracts} Rahmenverträge.` };
  if (g.contracts.some((c) => c.productId === productId && c.color === color)) return { ok: false, message: 'Für dieses Produkt gibt es schon einen Rahmenvertrag.' };
  const q = supplyQuote(s, productId, packs, every); if (!q.ok) return { ok: false, message: q.reason ?? 'Ungültig.' };
  g.contracts.push({ id, productId, color: p.cat === 'CLOTH' ? color : undefined, packs, every, nextDay: s.day + every, startDay: s.day, paused: false, fails: 0, delivered: 0, spent: 0, ...(lock ? { lockUnit: gearPackPrice(s, productId), lockUntil: s.day + SUPPLY.lockDays } : {}) });
  return { ok: true, message: `Rahmenvertrag: ${packs}× ${p.name} alle ${every} Tage (${Math.round(q.perDelivery)} € je Lieferung, −${Math.round(q.pct * 100)} %)${lock ? `, Preis gebunden bis Tag ${s.day + SUPPLY.lockDays + 1}` : ''}.` };
}
export function updateSupply(s: GameData, id: string, patch: { packs?: number; every?: number; paused?: boolean }): { ok: boolean; message: string } {
  const c = s.gear?.contracts?.find((x) => x.id === id); if (!c) return { ok: false, message: 'Rahmenvertrag nicht gefunden.' };
  const packs = patch.packs ?? c.packs, every = patch.every ?? c.every; const q = supplyQuote(s, c.productId, packs, every); if (!q.ok) return { ok: false, message: q.reason ?? 'Ungültig.' };
  c.packs = packs; if (every !== c.every) { c.every = every; c.nextDay = Math.max(s.day + 1, Math.min(c.nextDay, s.day + every)); }
  if (patch.paused !== undefined) { c.paused = patch.paused; if (!c.paused) { c.fails = 0; c.note = undefined; c.nextDay = Math.max(c.nextDay, s.day + 1); } }
  return { ok: true, message: c.paused ? 'Rahmenvertrag pausiert.' : 'Rahmenvertrag aktiv.' };
}
export function cancelSupply(s: GameData, id: string): { ok: boolean; message: string } {
  const g = s.gear; const n = g?.contracts?.length ?? 0; if (!g?.contracts) return { ok: false, message: 'Rahmenvertrag nicht gefunden.' };
  g.contracts = g.contracts.filter((c) => c.id !== id); return g.contracts.length < n ? { ok: true, message: 'Rahmenvertrag gekündigt (jederzeit ohne Gebühr).' } : { ok: false, message: 'Rahmenvertrag nicht gefunden.' };
}
/** Täglich: fällige Lieferungen. Prüft Lager, Kasse, Bereichsbudget (Objektleiter, über `allow`); nach 3 Fehlversuchen wird pausiert. Kein Zufall. */
export function supplyTick(s: GameData, allow: (cost: number) => boolean, log: (t: 'INFO' | 'WARNING', x: string) => void): void {
  const g = s.gear; if (!g?.contracts?.length) return;
  for (const c of g.contracts) {
    if (c.paused || c.nextDay > s.day) continue;
    const p = productOf(s, c.productId); if (!p) { c.paused = true; c.note = 'Produkt nicht mehr im Sortiment'; continue; }
    const fail = (why: string) => { c.fails++; c.note = why; c.nextDay = s.day + 1; log('WARNING', `📦 Rahmenvertrag ${p.name}: Lieferung nicht möglich – ${why}.`); if (c.fails >= SUPPLY.maxFails) { c.paused = true; log('WARNING', `📦 Rahmenvertrag ${p.name} nach ${SUPPLY.maxFails} Fehlversuchen pausiert.`); } };
    if (g.banned?.[p.id]) { fail('Charge gesperrt'); continue; }
    // v1.18: Lieferverzug (isolierter Zufall; nie zweimal hintereinander) – bei Engpass (hoher Preisindex) wahrscheinlicher
    if (!c.note?.startsWith('Lieferverzug')) { const f = firmOf(s, p.firm); const rr = mulberry32(hashStr(`${c.id}|${s.day}`)); rr(); rr(); const pd = SUPPLY.delayChance + ((f?.priceIdx ?? 1) >= 1.2 ? SUPPLY.shortageDelay : 0); if (rr() < pd) { const d = 1 + Math.floor(rr() * SUPPLY.delayMax); c.nextDay = s.day + d; c.delays = (c.delays ?? 0) + 1; c.note = `Lieferverzug ${d} Tag${d > 1 ? 'e' : ''}`; log('WARNING', `📦 Rahmenvertrag ${p.name}: Lieferverzug – neuer Termin Tag ${c.nextDay + 1}.`); continue; } }
    const o = gearOrder(s, c.productId, c.packs); if (!o.ok && !/Kasse/.test(o.reason ?? '')) { fail(o.reason ?? 'nicht bestellbar'); continue; }
    if (c.lockUnit && c.lockUntil !== undefined && s.day > c.lockUntil) { c.lockUnit = undefined; c.lockUntil = undefined; }
    const ratio = c.lockUnit && o.unit > 0 ? c.lockUnit / o.unit : 1; // Preisbindung: gebundener Stückpreis statt Tagespreis
    const total = Math.round(o.total * ratio * (1 - SUPPLY.discount) * 100) / 100;
    if (s.cash < total) { fail(`Kasse reicht nicht (${Math.round(total)} € nötig)`); continue; }
    if (!allow(total)) { fail('Bereichsbudget erschöpft'); continue; }
    const k = stockKey(c.productId, p.cat === 'CLOTH' ? c.color : undefined);
    s.cash -= total; supplyNote(s, total); g.spent += total; g.stock[k] = (g.stock[k] ?? 0) + o.pieces; c.delivered += 1; c.spent += total; c.fails = 0; c.note = undefined; c.nextDay = s.day + c.every;
    book(s, 'GEAR', -total, `Rahmenvertrag ${p.name}${c.color ? ` ${c.color}` : ''} ×${c.packs} (−${Math.round((1 - (1 - o.pct) * (1 - SUPPLY.discount)) * 100)} %${ratio !== 1 ? `, Preisbindung ${ratio < 1 ? 'spart' : 'kostet'} ${Math.abs(Math.round((1 - ratio) * 100))} %` : ''})`);
  }
}

/* ───────────── v1.16: Chargen-Rückrufe ───────────── */
export const RECALL_DAYS = 6; export const RECALL_BAN_DAYS = 10; export const RECALL = { fromDay: 25, chance: 0.05, maxOpen: 2, cooldown: 21 };
export const openRecalls = (s: Pick<GameData, 'gear'>): Recall[] => (s.gear?.recalls ?? []).filter((r) => r.status === 'OPEN');
const removeStock = (g: GearState, productId: string) => { let n = 0; for (const k of Object.keys(g.stock)) if (k === productId || k.startsWith(`${productId}|`)) { n += g.stock[k]; delete g.stock[k]; delete g.wear[k]; } return n; };
export const stockOfProduct = (s: Pick<GameData, 'gear'>, productId: string): number => Object.entries(gearOf(s).stock).filter(([k]) => k === productId || k.startsWith(`${productId}|`)).reduce((a, [, n]) => a + n, 0);
export interface RecallOption { id: RecallChoice; label: string; hint: string; cost: number; refund: number }
/** Handlungsoptionen mit ehrlichen Folgen (Kasse/Ruf/Nutzung). */
export function recallOptions(s: GameData, r: Recall): RecallOption[] {
  const fee = r.reason === 'DEFEKT' ? 20 : Math.round(r.value * 0.15);
  return [
    { id: 'REPLACE', label: r.reason === 'DEFEKT' ? 'Ersatz liefern lassen' : 'Auf konforme Version umtauschen', hint: `${r.units} Stück neu · Bearbeitungsgebühr ${fee} € · sofort wieder nutzbar`, cost: fee, refund: 0 },
    { id: 'RETURN', label: 'Zurückgeben & erstatten lassen', hint: `Erstattung ${r.reason === 'DEFEKT' ? 100 : 80} % (${Math.round(r.value * (r.reason === 'DEFEKT' ? 1 : 0.8))} €) · Bestand weg`, cost: 0, refund: Math.round(r.value * (r.reason === 'DEFEKT' ? 1 : 0.8)) },
    { id: 'WRITEOFF', label: 'Entsorgen / abschreiben', hint: 'Bestand weg · keine Erstattung · kein Reputationsrisiko', cost: 0, refund: 0 },
    { id: 'BAN', label: `Sperren & prüfen (${RECALL_BAN_DAYS} Tage)`, hint: r.reason === 'NORM' ? 'Nicht nutzen, bis die Prüfung durch ist – meist wird die Charge freigegeben' : 'Nicht nutzen; die Prüfung bestätigt den Mangel meist, Rückgabe mit 70 % Erstattung', cost: 0, refund: 0 },
    { id: 'USE', label: 'Trotzdem weiter nutzen', hint: r.reason === 'DEFEKT' ? 'Qualität −2, Ruf −1,5 – riskant' : 'Bußgeld 150 € und Ruf −1', cost: 0, refund: 0 },
  ];
}
/** Löst einen Rückruf auf (rein auf `s`, Journal über `book`). `forced` = unbeantwortet (schlechteste Folge: Zwangsabschreibung + Ruf). */
export function resolveRecall(s: GameData, id: string, choice: RecallChoice, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void, forced = false): { ok: boolean; message: string } {
  const g = s.gear; const r = g?.recalls?.find((x) => x.id === id); if (!g || !r || r.status !== 'OPEN') return { ok: false, message: 'Rückruf nicht (mehr) offen.' };
  const p = productOf(s, r.productId); const name = p?.name ?? 'Produkt'; let msg = '';
  const opt = recallOptions(s, r).find((o) => o.id === choice)!;
  const done = (text: string) => { r.status = 'DONE'; r.choice = choice; r.result = text; msg = text; };
  if (forced) { removeStock(g, r.productId); delete g.banned?.[r.productId]; s.reputation = clamp(s.reputation - 1, 0, 100); done(`Frist verstrichen: ${name} (${r.batch}) behördlich eingezogen und entsorgt, Ruf −1.`); log('WARNING', `📢 ${msg}`); return { ok: true, message: msg }; }
  switch (choice) {
    case 'REPLACE': if (s.cash < opt.cost) return { ok: false, message: `Kasse reicht nicht für die Gebühr (${opt.cost} €).` }; s.cash -= opt.cost; supplyNote(s, opt.cost); if (opt.cost) book(s, 'GEAR', -opt.cost, `Rückruf ${name}: Ersatz-Gebühr`); delete g.banned?.[r.productId]; done(`${name}: ${r.units} Stück ersetzt (Gebühr ${opt.cost} €).`); break;
    case 'RETURN': removeStock(g, r.productId); if (opt.refund) { s.cash += opt.refund; supplyNote(s, -opt.refund); book(s, 'GEAR_REFUND', opt.refund, `Rückruf ${name}: Erstattung`); } delete g.banned?.[r.productId]; done(`${name}: zurückgegeben, ${opt.refund} € erstattet.`); break;
    case 'WRITEOFF': removeStock(g, r.productId); delete g.banned?.[r.productId]; done(`${name}: ${r.units} Stück entsorgt (kein Ersatz).`); break;
    case 'BAN': g.banned ??= {}; r.banUntil = s.day + RECALL_BAN_DAYS; g.banned[r.productId] = r.banUntil; r.expiresDay = r.banUntil; r.choice = 'BAN'; r.result = `Gesperrt bis Tag ${r.banUntil + 1} – Prüfung läuft.`; msg = r.result; log('INFO', `📢 ${name} (${r.batch}) gesperrt – Prüfung läuft ${RECALL_BAN_DAYS} Tage.`); return { ok: true, message: msg };
    case 'USE': g.flagged ??= []; if (r.reason === 'DEFEKT') { if (!g.flagged.includes(r.productId)) g.flagged.push(r.productId); s.reputation = clamp(s.reputation - 1.5, 0, 100); } else { spendArea(s, 150, 'EVENTS', `Bußgeld: Rückruf-Charge ${name} weiter genutzt`); s.reputation = clamp(s.reputation - 1, 0, 100); } done(r.reason === 'DEFEKT' ? `${name}: mangelhafte Charge bleibt im Einsatz (Qualität −2, Ruf −1,5).` : `${name}: Weiternutzung trotz Normänderung – Bußgeld 150 €, Ruf −1.`); break;
  }
  log(choice === 'USE' ? 'WARNING' : 'INFO', `📢 Rückruf ${name}: ${msg}`); return { ok: true, message: msg };
}
/** Wöchentlich (aus gearTick): neue Rückrufe, Sperr-Ende, Fristablauf, Dauerwirkung mangelhafter Chargen. Eigener Zufallsstrom. */
export function recallTick(s: GameData, log: (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void, stage: number): void {
  const g = s.gear; if (!g) return; g.recalls ??= []; const r = mulberry32(104729 * (s.day + 5));
  // Sperre abgelaufen → Prüfungsergebnis
  for (const rc of g.recalls) if (rc.status === 'OPEN' && rc.choice === 'BAN' && rc.banUntil !== undefined && s.day >= rc.banUntil) {
    const p = productOf(s, rc.productId); const name = p?.name ?? 'Produkt'; delete g.banned?.[rc.productId];
    if (rc.reason === 'NORM') { rc.status = 'DONE'; rc.result = `${name}: Prüfung bestanden, Charge freigegeben.`; log('SUCCESS', `📢 ${rc.result}`); }
    else { const refund = Math.round(rc.value * 0.7); removeStock(g, rc.productId); s.cash += refund; supplyNote(s, -refund); book(s, 'GEAR_REFUND', refund, `Rückruf ${name}: Erstattung nach Prüfung`); rc.status = 'DONE'; rc.result = `${name}: Mangel bestätigt, ${refund} € erstattet (70 %).`; log('WARNING', `📢 ${rc.result}`); }
  }
  // Fristablauf (unbeantwortet = schlechteste Folge)
  for (const rc of g.recalls) if (rc.status === 'OPEN' && rc.choice !== 'BAN' && s.day >= rc.expiresDay) resolveRecall(s, rc.id, 'WRITEOFF', log, true);
  // Dauerwirkung: mangelhafte Charge im Einsatz
  for (const id of [...(g.flagged ?? [])]) { if (stockOfProduct(s, id) <= 0) g.flagged = g.flagged!.filter((x) => x !== id); else s.reputation = clamp(s.reputation - 0.3, 0, 100); }
  g.recalls = g.recalls.filter((x) => x.status === 'OPEN' || s.day - x.day <= 90).slice(-12);
  // neuer Rückruf
  if (s.day < RECALL.fromDay || openRecalls(s).length >= RECALL.maxOpen || s.day - (g.lastRecall ?? -99) < RECALL.cooldown || r() >= RECALL.chance) return;
  const cand = g.products.filter((p) => stockOfProduct(s, p.id) > 0 && !g.banned?.[p.id] && !g.recalls!.some((x) => x.status === 'OPEN' && x.productId === p.id)).sort((a, b) => a.id.localeCompare(b.id)); if (!cand.length) return;
  const p = cand[Math.floor(r() * cand.length)]; const units = stockOfProduct(s, p.id); const reason: RecallReason = r() < 0.65 ? 'DEFEKT' : 'NORM';
  const rc: Recall = { id: `rc_${s.day}_${p.id}`, day: s.day, productId: p.id, firmId: p.firm, batch: `Charge ${String.fromCharCode(65 + Math.floor(r() * 26))}${s.day}`, reason, expiresDay: s.day + RECALL_DAYS, units, value: Math.round(units / p.pack * gearPackPrice(s, p.id) * 100) / 100, status: 'OPEN' };
  g.recalls.push(rc); g.lastRecall = s.day; const f = firmOf(s, p.firm);
  const why = reason === 'DEFEKT' ? 'wegen Fertigungsfehlern' : 'wegen geänderter Sicherheitsnormen';
  if (stage <= 1) { // Einsteiger: Hersteller regelt es kostenlos
    rc.status = 'DONE'; rc.choice = 'REPLACE'; rc.result = `${p.name}: ${f?.name ?? 'Hersteller'} ersetzt die Charge kostenlos.`; log('INFO', `📢 Rückruf ${why}: ${rc.result}`); return;
  }
  const t = `📢 Rückruf: ${f?.name ?? 'Hersteller'} ruft ${p.name} (${rc.batch}) ${why} zurück – ${units} Stück bei dir. Entscheide bis Tag ${rc.expiresDay + 1} (Inventar-Tab).`; g.news.unshift({ day: s.day, text: t }); log('WARNING', t);
}
