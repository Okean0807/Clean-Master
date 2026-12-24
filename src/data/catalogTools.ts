/** v1.54 Großmarkt – Reinigungszubehör, Verbrauchsmaterial/PSA und Hygiene-Service-Artikel (Weiterverkauf an Büro/Praxis/Gastro). */
import type { MarketArticle, MarketTag, PackOpt, Tier } from './catalogChemie';
import { PACKS_ONE, TIER_INFO } from './catalogChemie';

type Row = { id: string; name: string; unit: string; prices: [number | null, number | null, number | null, number | null]; tags?: MarketTag[]; note?: string; packs?: PackOpt[]; eco?: boolean };
const T4: Tier[] = ['BUDGET', 'STANDARD', 'PROFI', 'OEKO'];
const expand = (cat: MarketArticle['cat'], group: string, rows: Row[]): MarketArticle[] => rows.flatMap((r) => T4.flatMap((t, i) => {
  const p = r.prices[i]; if (p == null) return [];
  const multi = r.prices.filter((x) => x != null).length > 1; // v1.62.3: gleicher Name in mehreren Preisstufen → Stufe im Namen (eindeutig)
  return [{ id: `${cat.toLowerCase()}_${r.id}_${t}`, cat, group, name: multi ? `${r.name} · ${TIER_INFO[t].label}` : r.name, tier: t, unitPrice: p, unit: r.unit, packs: r.packs ?? PACKS_ONE, tags: r.tags ?? [], eco: r.eco ?? t === 'OEKO', note: r.note } as MarketArticle];
}));
export const TOOL_GROUPS: Record<string, string> = { cloth: 'Tücher', mop: 'Mopps', pole: 'Halter & Stiele', bucket: 'Eimer & Vorfeucht', cart: 'Reinigungswagen', glass: 'Glas-Sets & Stangen', scraper: 'Schaber', pad: 'Maschinen-Pads', ladder: 'Leitern & Gerüste', acc: 'Zubehör' };
export const PSA_GROUPS: Record<string, string> = { bag: 'Müllbeutel', glove: 'Handschuhe', mask: 'Atemschutz', suit: 'Schutzanzüge', shoe: 'Sicherheitsschuhe', head: 'Kopf-/Augenschutz' };
export const HYG_GROUPS: Record<string, string> = { paper: 'Toilettenpapier', towel: 'Handtuchpapier', soap: 'Seife', disp: 'Spender' };
export const TOOLS: MarketArticle[] = [
  ...expand('TOOL', 'cloth', [
    { id: 'cloth_viskose', name: 'Tücher Viskose, 4 Farben (Set)', unit: 'Set', prices: [6, 12, null, null], note: 'Saugstark, aber fusselt.' },
    { id: 'cloth_mf', name: 'Mikrofasertücher 4 Farben (Set)', unit: 'Set', prices: [null, 14, 26, null], note: 'Rot / Gelb / Blau / Grün – Standard fürs 4-Farben-System.' },
    { id: 'cloth_ultra', name: 'Ultra-Mikrofaser 4 Farben (Set)', unit: 'Set', prices: [null, null, 36, 48], note: 'Hohe Dichte, 500 Wäschen, weniger Kreuzkontamination.', tags: ['OEKO'] },
    { id: 'cloth_rki', name: 'Einweg-Tücher RKI, 100er', unit: 'Pack', prices: [null, 9.5, 14, null], tags: ['RKI'], note: 'Hygienisch einmalig – für Praxis & Klinik.' },
  ]),
  ...expand('TOOL', 'mop', [
    { id: 'mop40', name: 'Wischmopp 40 cm', unit: 'Stück', prices: [4, 9, 16, 24] },
    { id: 'mop50', name: 'Wischmopp 50 cm', unit: 'Stück', prices: [5, 11, 19, 28] },
    { id: 'mop_rki', name: 'Einweg-Mopp RKI (10er)', unit: 'Pack', prices: [null, 12, 18, null], tags: ['RKI'] },
  ]),
  ...expand('TOOL', 'pole', [
    { id: 'holder', name: 'Mopphalter + Stiel', unit: 'Stück', prices: [8, 19, null, null] },
    { id: 'ergo', name: 'Ergo-Stiel (gelenkschonend)', unit: 'Stück', prices: [null, null, 38, 45], note: 'Weniger Ermüdung bei langen Touren (−3 %).' },
  ]),
  ...expand('TOOL', 'bucket', [
    { id: 'bucket', name: 'Eimer 12 l', unit: 'Stück', prices: [6, 12, null, null] },
    { id: 'dbucket', name: 'Doppelfahreimer', unit: 'Stück', prices: [null, 28, 55, null] },
    { id: 'presoak', name: 'Vorfeucht-System (Mopps vorgetränkt)', unit: 'Set', prices: [null, null, 95, 120], note: 'Dosiert genau – spart Chemie.' },
  ]),
  ...expand('TOOL', 'cart', [
    { id: 'cart_open', name: 'Reinigungswagen offen', unit: 'Stück', prices: [140, null, null, null] },
    { id: 'cart_std', name: 'Reinigungswagen mit Müllsack', unit: 'Stück', prices: [null, 380, null, null] },
    { id: 'cart_closed', name: 'Reinigungswagen geschlossen', unit: 'Stück', prices: [null, null, 1100, null], note: 'Abschließbar, Fachsystem.' },
    { id: 'cart_rki', name: 'Reinigungswagen geschlossen RKI', unit: 'Stück', prices: [null, null, null, 1800], tags: ['RKI', 'HACCP'], note: 'Getrennte Zonen, glatte Oberflächen.' },
  ]),
  ...expand('TOOL', 'glass', [
    { id: 'gset', name: 'Glas-Set Einwascher + Abzieher', unit: 'Set', prices: [12, 28, 55, null], tags: ['GLAS'] },
    { id: 'pole3', name: 'Teleskopstange Alu 3 m', unit: 'Stück', prices: [null, 35, null, null], tags: ['GLAS'] },
    { id: 'pole7', name: 'Teleskopstange Alu 7 m', unit: 'Stück', prices: [null, null, 120, null], tags: ['GLAS'] },
    { id: 'pole18', name: 'Teleskopstange Carbon 18 m', unit: 'Stück', prices: [null, null, null, 480], tags: ['GLAS', 'SOLAR'], eco: false },
  ]),
  ...expand('TOOL', 'scraper', [{ id: 'scrap', name: 'Schaber + Klingen', unit: 'Set', prices: [6, 14, 24, null], tags: ['BAU'] }]),
  ...expand('TOOL', 'pad', [
    { id: 'pads', name: 'Maschinenpads weiß/rot/grün/schwarz (Set)', unit: 'Set', prices: [22, 48, null, null], tags: ['BODEN'] },
    { id: 'diamond', name: 'Diamant-Pads (Set)', unit: 'Set', prices: [null, null, 140, null], tags: ['BODEN'], note: 'Für Stein/Beton – ersetzt Chemie.' },
  ]),
  ...expand('TOOL', 'ladder', [
    { id: 'ladder6', name: 'Anlegeleiter 6 m', unit: 'Stück', prices: [null, 220, null, null], tags: ['GLAS'] },
    { id: 'rollger', name: 'Rollgerüst (jährliche DGUV-Prüfung 65 €)', unit: 'Stück', prices: [null, null, 780, null], tags: ['GLAS', 'BAU'], note: 'Prüfung gehört jährlich in die Kasse.' },
  ]),
  ...expand('TOOL', 'acc', [
    { id: 'signs', name: 'Warnschilder „Achtung nass“ (24er)', unit: 'Set', prices: [null, 18, null, null] },
    { id: 'caddy', name: 'Putzmittel-Tragebox', unit: 'Stück', prices: [8, 16, null, null] },
  ]),
];
export const PSA: MarketArticle[] = [
  ...expand('PSA', 'bag', [
    { id: 'bag18', name: 'Müllbeutel 18 l (Rolle)', unit: 'Rolle', prices: [1.2, 2.2, null, null] },
    { id: 'bag120', name: 'Müllsack 120 l Typ 60 (25 Stk)', unit: 'Pack', prices: [4, 7, null, null] },
    { id: 'bag120p', name: 'Müllsack 120 l Typ 100 reißfest (25 Stk)', unit: 'Pack', prices: [null, null, 12, 15], eco: false },
  ]),
  ...expand('PSA', 'glove', [
    { id: 'nitril', name: 'Nitril-Handschuhe (100 Stk)', unit: 'Pack', prices: [6, 9, 14, null] },
    { id: 'chemgl', name: 'Chemikalienschutzhandschuhe EN 374', unit: 'Paar', prices: [4, 7, 12, null], tags: ['BAU'] },
  ]),
  ...expand('PSA', 'mask', [
    { id: 'ffp2', name: 'FFP2-Maske (20 Stk)', unit: 'Pack', prices: [14, 24, null, null], tags: ['RKI'] },
    { id: 'ffp3', name: 'FFP3-Maske (10 Stk)', unit: 'Pack', prices: [null, 18, 30, null], tags: ['RKI', 'TATORT'] },
    { id: 'a2p3', name: 'Halbmaske A2P3', unit: 'Stück', prices: [null, 45, 95, null], tags: ['BAU', 'TATORT'] },
  ]),
  ...expand('PSA', 'suit', [
    { id: 'suit56', name: 'Schutzanzug Typ 5/6', unit: 'Stück', prices: [4, 8, null, null], tags: ['BAU'] },
    { id: 'suit34', name: 'Chemikalienschutzanzug Typ 3/4', unit: 'Stück', prices: [null, 28, 55, null], tags: ['TATORT', 'BAU'] },
  ]),
  ...expand('PSA', 'shoe', [
    { id: 's1', name: 'Sicherheitsschuhe S1', unit: 'Paar', prices: [35, 60, null, null] },
    { id: 's3', name: 'Sicherheitsschuhe S3', unit: 'Paar', prices: [null, 60, 110, null], tags: ['BAU'] },
  ]),
  ...expand('PSA', 'head', [
    { id: 'goggle', name: 'Schutzbrille', unit: 'Stück', prices: [3, 9, null, null] },
    { id: 'helmet', name: 'Schutzhelm', unit: 'Stück', prices: [12, 28, null, null], tags: ['BAU'] },
    { id: 'vest', name: 'Warnweste', unit: 'Stück', prices: [4, 10, null, null] },
  ]),
];
/** Hygiene-Service: wird in die Objekte (Büro/Praxis/Gastro) geliefert und mit Aufschlag weiterberechnet. */
export const HYGIENE: MarketArticle[] = [
  ...expand('HYG', 'paper', [{ id: 'tp64', name: 'Toilettenpapier 2-lagig (64 Rollen)', unit: 'Karton', prices: [16, 24, 38, 42], note: 'Recycling-Variante in Öko.' }]),
  ...expand('HYG', 'towel', [{ id: 'towel', name: 'Falthandtücher Z-Falz (20×250)', unit: 'Karton', prices: [24, 36, 48, 52] }]),
  ...expand('HYG', 'soap', [{ id: 'soap', name: 'Seifen-Kartuschen 500 ml (12 Stk)', unit: 'Karton', prices: [14, 22, 34, 38], tags: ['RKI'] }]),
  ...expand('HYG', 'disp', [{ id: 'dispenser', name: 'Spender-Set (Papier + Seife)', unit: 'Set', prices: [null, 48, 120, 140] }]),
];
/** Markup auf Hygiene-Service-Ware (Spannbreite 25–45 %, je Objektart). */
export const HYG_MARKUP = { min: 0.25, max: 0.45 };
export const HYG_CORE = ['hyg_tp64', 'hyg_towel', 'hyg_soap']; // Präfix – eine Lieferung je Woche braucht je eine Einheit dieser Gruppen
