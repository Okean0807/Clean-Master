/**
 * v1.59 Chemie-Ökosystem – die 5 Handelskanäle (rein, Daten + kleine Helfer).
 * Jeder Kanal hat eigene Liefer-/Preis-/Nachweis-Regeln; die Produkte stehen in `chemCatalog.ts`.
 * Architektur-Hinweis v1.60 (Kleinteile-Shop): weitere Kanäle/Reiter = neuer Eintrag in `SHOPS` + neue Artikelliste,
 * die Einkaufsseite (`ChemShopView`) arbeitet je Reiter mit `ShopId`.
 */
export type ShopId = 'DROGERIE' | 'BAUMARKT' | 'B2B_ONLINE' | 'FACHGROSS' | 'SPEZIAL';
export const SHOP_IDS: ShopId[] = ['DROGERIE', 'BAUMARKT', 'B2B_ONLINE', 'FACHGROSS', 'SPEZIAL'];
export interface ChemShop {
  id: ShopId; icon: string; name: string; short: string; sub: string; brands: string[];
  /** Standard-Konzentratanteil der Arbeitslösung (1 = gebrauchsfertig). */
  dil: number;
  /** Versandkosten unter `freeFrom` (0 = Abholung am selben Tag). */
  fee: number; freeFrom: number; /** mögliche Lieferverzögerung in Tagen (0 = sofort) */ delayMax: number; minOrder: number; openDay: number;
  /** Nachweise: VAH/RKI-Liste, HACCP/IHO, TRGS-510-Kennzeichnung. */
  proof: { vah: boolean; haccp: boolean; trgs: boolean };
  /** Qualitäts-Abzug bei großen/öffentlichen/hygienepflichtigen Kunden (Punkte). */
  bigPenalty: number; staffel: boolean; credit: boolean; note: string;
}
export const SHOPS: Record<ShopId, ChemShop> = {
  DROGERIE: { id: 'DROGERIE', short: 'Drogerie', icon: '🛍', name: 'Discounter & Drogerie', sub: 'Supermarkt · Discounter · Drogeriemarkt', brands: ['Frisch&Rein', 'Blitzeblank', 'SanitärAktiv', 'Ökolino'], dil: 0.5, fee: 0, freeFrom: 0, delayMax: 0, minOrder: 0, openDay: 0,
    proof: { vah: false, haccp: false, trgs: false }, bigPenalty: 9, staffel: false, credit: false, note: 'Flaschen 0,5–1 l, gleicher Tag, ab Tag 1, kein Mindestbestellwert. Verdünnung ≈ 1:1 – hoher Verbrauch, kein VAH/RKI/HACCP, kein TRGS-510-Etikett.' },
  BAUMARKT: { id: 'BAUMARKT', short: 'Baumarkt', icon: '🔨', name: 'Baumarkt', sub: 'Heimwerker- & Gartenmärkte', brands: ['HeimWerk Profi', 'BauProfi Plus', 'WerkHaus Chemie', 'BauGlanz'], dil: 0.2, fee: 0, freeFrom: 0, delayMax: 0, minOrder: 0, openDay: 0,
    proof: { vah: false, haccp: false, trgs: false }, bigPenalty: 5, staffel: false, credit: false, note: 'Flaschen/Kanister 0,5–5 l, gleicher Tag, ab Tag 1. Basis-Spezialchemie (Zementschleier, Schimmel, Stein, Fassade, Rost) – 30–50 % teurer als Profi-Großhandel.' },
  B2B_ONLINE: { id: 'B2B_ONLINE', short: 'B2B-Online', icon: '📦', name: 'Online-B2B-Discount', sub: 'CleanDiscount24', brands: ['CD24 Basic', 'CD24 Max', 'Budget-Line'], dil: 0.025, fee: 5.9, freeFrom: 60, delayMax: 2, minOrder: 15, openDay: 0,
    proof: { vah: false, haccp: false, trgs: true }, bigPenalty: 3, staffel: false, credit: false, note: 'Kanister 5–10 l, 1,80–5,50 €/l, Verdünnung 1:20–1:50, mehr Schaum, Versandkosten bei kleinen Bestellungen, 1–2 Tage Lieferverzug möglich.' },
  FACHGROSS: { id: 'FACHGROSS', short: 'Fachhandel', icon: '🏭', name: 'Profi-Fachgroßhandel', sub: 'Waldkraft · Dr. Klar · PurLab · HygiaMed · VeroClean · Naturkraft', brands: ['Waldkraft Pro', 'Dr. Klar', 'PurLab', 'HygiaMed', 'VeroClean', 'Naturkraft'], dil: 0.004, fee: 6.9, freeFrom: 150, delayMax: 1, minOrder: 0, openDay: 0,
    proof: { vah: true, haccp: true, trgs: true }, bigPenalty: 0, staffel: true, credit: true, note: '1-l-Flaschen mit Dosierer, 5/10-l-Kanister, Konzentrat 4–26 €/l, Verdünnung 0,25–1 %, schaumarm, VAH/RKI, IHO/HACCP, Ecolabel/C2C, Staffelpreise, Wochenangebote, Kauf auf Rechnung.' },
  SPEZIAL: { id: 'SPEZIAL', short: 'Spezialchemie', icon: '🧪', name: 'Spezialchemie-Fachshop', sub: 'Sporizide · Reinraum · Stein · Graffiti · ESD', brands: ['ChemSpezial', 'StoneLab', 'CleanRoom Tec', 'AntiTag'], dil: 0.02, fee: 7.9, freeFrom: 100, delayMax: 2, minOrder: 0, openDay: 0,
    proof: { vah: true, haccp: true, trgs: true }, bigPenalty: 0, staffel: false, credit: false, note: 'Gebinde 0,4–10 l/kg, 12–120 €: sporizide Desinfektion, steriles IPA, Marmor-Kristallisierer, Anti-Graffiti, ESD, Linoleum-Stripper, Entschäumer, Kaugummi-Eisspray.' },
};
export const STAFFEL: { packs: number; pct: number }[] = [{ packs: 3, pct: 0.05 }, { packs: 6, pct: 0.1 }, { packs: 10, pct: 0.15 }];
export const staffelPct = (shop: ShopId, packs: number): number => (SHOPS[shop].staffel ? STAFFEL.reduce((a, t) => (packs >= t.packs ? t.pct : a), 0) : 0);
/** Gebühr + Lieferverzug (deterministisch per Hash, kein Spiel-RNG). */
export const shipFee = (shop: ShopId, subtotal: number): number => { const sh = SHOPS[shop]; return sh.fee > 0 && subtotal < sh.freeFrom ? sh.fee : 0; };
export const shipDelay = (shop: ShopId, h: number): number => { const m = SHOPS[shop].delayMax; return m <= 0 ? 0 : Math.floor(h * (m + 1)); };
