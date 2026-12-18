/**
 * v1.60 Kleinteile & Zubehör (rein, nur Daten): ~50 Mini-Artikel in 4 Richtungen, verkauft in den 5 Handelskanälen aus `chemShops.ts`.
 * Mengen zählen in EINHEITEN (Stück/Paar/Rolle/Liter); ein Angebot ist eine Packung mit `pack` Einheiten.
 * `life` = wie viele Einsätze (à 250 m²) eine Einheit hält; `vol` = Platzbedarf im Kleinteile-Regal je Einheit.
 * Wirkung/Verbrauch: `engine/suppliesCompat.ts` (nur bei Spielern, die Kleinteile gekauft haben – sonst neutral).
 */
import type { SurfTag } from './chemCatalog';
import type { ShopId } from './chemShops';

export type SupDir = 'GLAS' | 'BODEN' | 'SANITAER' | 'DOSIER';
export const SUP_DIRS: SupDir[] = ['GLAS', 'BODEN', 'SANITAER', 'DOSIER'];
export const DIR_INFO: Record<SupDir, { icon: string; label: string }> = {
  GLAS: { icon: '🪟', label: 'Glas & Fassade' }, BODEN: { icon: '🧹', label: 'Böden & Maschinen' },
  SANITAER: { icon: '🚽', label: 'Sanitär & Küche' }, DOSIER: { icon: '🧴', label: 'Dosierung, Kennzeichnung & PSA' },
};
export interface SupOffer { id: string; itemId: string; shop: ShopId; pack: number; price: number; unitPrice: number; sizeLabel: string }
export interface SupItem {
  id: string; dir: SupDir; name: string; unit: string; life: number; vol: number; ok: SurfTag[]; bad: SurfTag[]; note: string; offers: SupOffer[];
}
const SHOP_KEY: Record<string, ShopId> = { D: 'DROGERIE', B: 'BAUMARKT', O: 'B2B_ONLINE', F: 'FACHGROSS', S: 'SPEZIAL' };
const r2 = (n: number): number => Math.round(n * 100) / 100;
type Row = [string, SupDir, string, string, number, number, SurfTag[], SurfTag[], string, string];
// [id, dir, name, unit, life (Einsätze je Einheit), vol, ok, bad, Angebote `Kanal:Einheiten je Packung:Preis`, Wirkung/Zweck]
const R: Row[] = [
  // ---------- Glas & Fassade ----------
  ['gummi', 'GLAS', 'Wischergummi (weich/hart)', 'Stk', 25, 0.05, ['GLAS'], [], 'B:1:2.9,O:10:22,F:25:49,S:5:17', 'Frische Gummis ziehen streifenfrei ab (+2 Qualität auf Glas); weich im Winter, hart im Sommer.'],
  ['glashobel', 'GLAS', 'Glashobel (Glasschaber)', 'Stk', 400, 0.2, ['GLAS'], ['ACRYL', 'PV'], 'B:1:9.9,O:1:8.9,F:1:14.5', 'Entfernt Farbe, Kleber und Bauschmutz – mit Klingen spürbar schneller nach dem Bau.'],
  ['klingen', 'GLAS', 'Ersatzklingen (25 Stück)', 'Klinge', 8, 0.01, ['GLAS'], ['ACRYL', 'PV'], 'B:25:5.9,O:25:4.4,F:100:15.8', 'Pflicht auf Baustellenglas, Farbe, Aufklebern: stumpfe Klingen zerkratzen das Glas.'],
  ['einwascher', 'GLAS', 'Einwascher-Bezug', 'Stk', 30, 0.1, ['GLAS'], [], 'B:1:11.9,O:5:33,F:10:64', 'Wechselbezug für den Einwascher – ein frischer Bezug nimmt Schmutz gleichmäßig auf.'],
  ['glastuch', 'GLAS', 'Glastücher (Waffel/Leder)', 'Stk', 60, 0.05, ['GLAS', 'CHROM'], [], 'D:1:3.5,B:2:7.9,O:10:29,F:10:34', 'Fusselfreies Nachpolieren von Glas, Spiegeln und Chrom.'],
  ['koecher', 'GLAS', 'Köcher & Gürtel (Glasprofi)', 'Set', 600, 0.5, ['GLAS'], [], 'B:1:24,F:1:34,S:1:39', 'Alles griffbereit am Gürtel: spart auf Schaufenstern und in der Höhe Wege (−0,1 h je 250 m²).'],
  ['harz', 'GLAS', 'Mischbettharz (Ionenaustauscher)', 'l', 3, 0.25, ['GLAS', 'PV'], [], 'O:5:92,F:5:79,S:25:299', 'Hält die Osmose-Anlage rein. Ist das Harz leer, hinterlässt das Wasser weiße Flecken (−12 Qualität).'],
  ['tds', 'GLAS', 'TDS-Messgerät (Wasserhärte)', 'Stk', 500, 0.05, [], [], 'B:1:14.9,O:1:11.9,F:1:19.9', 'Zeigt, wann das Harz erschöpft ist – warnt rechtzeitig, bevor Flecken entstehen.'],
  // ---------- Böden & Maschinen ----------
  ['pad_weiss', 'BODEN', 'Maschinenpad Weiß (Polieren)', 'Stk', 30, 0.15, ['MARMOR', 'PARKETT', 'PVC', 'LINO', 'FEINSTEIN'], [], 'B:1:8.9,S:1:9.9,O:5:29,F:5:35', 'Hochglanz-Politur ohne Abtrag; sicher auf allen Böden.'],
  ['pad_rot', 'BODEN', 'Maschinenpad Rot (Pflege/Spray)', 'Stk', 30, 0.15, ['PVC', 'LINO', 'PARKETT', 'FEINSTEIN', 'FLIESE'], [], 'B:1:6.9,O:5:22,F:5:26', 'Tägliche Pflegereinigung und Sprühpflege – Standardpad.'],
  ['pad_gruen', 'BODEN', 'Maschinenpad Grün/Blau (Intensiv)', 'Stk', 20, 0.15, ['PVC', 'LINO', 'FEINSTEIN', 'FLIESE', 'BETON'], ['MARMOR', 'ACRYL'], 'B:1:7.9,O:5:27,F:5:30', 'Intensivreinigung stark beanspruchter Böden. Auf Marmor und Hochglanz zu aggressiv.'],
  ['pad_schwarz', 'BODEN', 'Maschinenpad Schwarz (Stripper)', 'Stk', 12, 0.15, ['PVC'], ['ACRYL', 'MARMOR', 'LINO'], 'B:1:8.9,O:5:30,F:5:34', 'Entfernt alte Polymerschichten. Auf Glanz, Acryl, Marmor und Linoleum nie einsetzen (Kratzer).'],
  ['pad_melamin', 'BODEN', 'Melamin-Pad (Feinsteinzeug)', 'Stk', 20, 0.15, ['FEINSTEIN', 'FLIESE'], ['MARMOR', 'ACRYL'], 'S:1:18,O:2:30,F:2:34', 'Löst Fugenschleier und Gummiabrieb auf Feinsteinzeug ohne Chemie.'],
  ['pad_diamant', 'BODEN', 'Diamant-Pad (Marmor/Stein)', 'Stk', 120, 0.2, ['MARMOR', 'BETON', 'FEINSTEIN'], [], 'O:1:68,F:1:72,S:1:79', 'Restauriert und poliert Naturstein: Marmor wird wieder seidig statt stumpf.'],
  ['handpad', 'BODEN', 'Handpads mit Halter (weiß/blau/schwarz)', 'Set', 20, 0.1, ['PVC', 'FLIESE', 'KUNSTSTOFF'], [], 'D:3:4.9,B:3:5.9,O:20:29,F:20:34', 'Für Ecken, Treppen und Stellen, an die die Maschine nicht kommt.'],
  ['mopp', 'BODEN', 'Baumwoll-/Mikrofaser-Mopp 40/50 cm', 'Stk', 80, 0.15, ['PVC', 'LINO', 'FLIESE', 'PARKETT', 'MARMOR'], [], 'D:1:6.5,B:1:9.9,O:5:34,F:10:62', 'Wechselmopp fürs feuchte Wischen; waschbar, hält ca. 80 Einsätze.'],
  ['mopp_abr', 'BODEN', 'Abrasiv-Mopp', 'Stk', 40, 0.15, ['BETON', 'FEINSTEIN'], ['MARMOR', 'ACRYL', 'PARKETT'], 'B:1:13.9,O:2:21,F:2:23', 'Rauer Mopp für Beton und grobe Verschmutzung; kratzt auf Glanz und Naturstein.'],
  ['mopp_einweg', 'BODEN', 'Einweg-Mopp (RKI)', 'Stk', 1, 0.03, ['PVC', 'LINO', 'FLIESE'], [], 'O:50:36,F:50:42,S:50:47', 'Einmalmopp für Praxis und Klinik – kein Keimtransport zwischen Räumen (+2 Hygiene).'],
  ['klapphalter', 'BODEN', 'Klapphalter (flacher Mopphalter)', 'Stk', 500, 0.2, [], [], 'O:1:15.9,B:1:17.9,F:1:21.5', 'Flacher Halter für Wischmopps – schnelleres, ergonomisches Wischen.'],
  ['sauglippe', 'BODEN', 'Sauglippen (Wartungssatz Scheuersaugmaschine)', 'Satz', 70, 0.2, [], [], 'O:1:29,F:1:34,S:1:39', 'Frische Lippen ziehen den Boden trocken – ohne sie bleiben Schlieren und Wasser (Zeit +).'],
  ['vliesbeutel', 'BODEN', 'Vliesbeutel (Staubsauger, 5 l)', 'Stk', 4, 0.05, ['TEXTIL'], [], 'D:5:6.9,B:5:7.5,O:10:11.9,F:50:49', 'Standard-Staubbeutel; voll = Saugleistung weg.'],
  ['hepa', 'BODEN', 'HEPA-M/H-Beutel & Filter', 'Satz', 6, 0.1, ['TEXTIL'], [], 'O:3:42,F:1:19,S:1:25', 'Feinstaub-Filtration für Baustelle, Klinik und Reinraum (+2 Qualität).'],
  // ---------- Sanitär & Küche ----------
  ['mf_set', 'SANITAER', 'Mikrofaser 4-Farben-Set (Rot/Gelb/Blau/Grün)', 'Set', 100, 0.1, ['FLIESE', 'KUNSTSTOFF', 'EDELSTAHL', 'CHROM'], [], 'D:1:7.9,B:1:9.9,O:5:32,F:5:39', 'Rot WC · Gelb Sanitär · Blau Büro · Grün Küche/OP – keine Kreuzkontamination (+2 Hygiene).'],
  ['mf_pack', 'SANITAER', 'Mikrofaser-Pack Einzelfarbe (10 Stück)', 'Stk', 100, 0.05, ['FLIESE', 'KUNSTSTOFF', 'EDELSTAHL'], [], 'D:5:12,O:10:24,F:10:29', 'Nachschub in einer Farbe; für Betriebe mit hohem Tuchverbrauch (+1 Hygiene).'],
  ['vlies_eimer', 'SANITAER', 'Vliestuch-Spendereimer (Eimer + Rolle)', 'Rolle', 3, 0.3, ['FLIESE', 'KUNSTSTOFF', 'EDELSTAHL'], [], 'O:1:17.5,F:1:19.9,S:1:22,F:4:44', 'Trockenrolle mit Desinfektionsmittel getränkt – die RKI-Standardmethode (+3 Hygiene).'],
  ['lavette', 'SANITAER', 'Lavetten (Gastro-Tücher)', 'Stk', 40, 0.03, ['EDELSTAHL', 'KUNSTSTOFF'], [], 'D:5:5.9,B:5:6.9,O:25:19,F:50:34', 'Saugstarke Allzwecktücher für Großküche und Gastro.'],
  ['radierer', 'SANITAER', 'Schmutzradierer (Melaminschwamm)', 'Stk', 6, 0.03, ['KUNSTSTOFF', 'FLIESE', 'PVC'], ['ACRYL'], 'D:2:1.95,B:4:3.9,O:20:12.9,F:50:26', 'Radiert Streifen, Abrieb und Tape-Reste weg – auf Hochglanz matt, nicht anwenden.'],
  ['schwamm_w', 'SANITAER', 'Schwamm Weiß (kratzfrei)', 'Stk', 10, 0.03, ['ACRYL', 'KUNSTSTOFF', 'FLIESE', 'EDELSTAHL', 'CHROM'], [], 'D:3:2.5,B:5:4.2,O:20:13,F:50:24', 'Sicher auf Glanz, Acryl und Armaturen (+1 Qualität).'],
  ['schwamm_g', 'SANITAER', 'Scheuerschwamm Grün', 'Stk', 8, 0.03, ['FLIESE', 'EDELSTAHL', 'BETON'], ['ACRYL', 'KUNSTSTOFF', 'CHROM'], 'D:5:2.5,B:10:4.5,O:30:11.5,F:60:19', 'Scheuert fest sitzenden Schmutz – zerkratzt aber Glanz, Acryl und Chrom.'],
  ['fugenbuerste', 'SANITAER', 'Fugenbürste', 'Stk', 80, 0.03, ['FLIESE', 'FEINSTEIN'], [], 'D:1:2.5,B:1:3.9,F:5:16', 'Holt Schmutz und Schimmelansatz aus den Fugen.'],
  ['heizkoerper', 'SANITAER', 'Heizkörperbürste', 'Stk', 200, 0.1, [], [], 'O:1:6.5,B:1:7.9,F:1:9.5', 'Lange Borsten für die Lamellen zwischen den Heizkörperrippen.'],
  ['wc_set', 'SANITAER', 'WC-Bürsten-Set (rot)', 'Stk', 60, 0.15, ['FLIESE'], [], 'D:1:5.9,B:1:7.9,O:6:29,F:12:54', 'Eigene rote Bürste nur für WC – Teil des 4-Farben-Systems.'],
  ['grill', 'SANITAER', 'Edelstahlspirale (Grill & Backblech)', 'Stk', 8, 0.03, ['EDELSTAHL'], ['ACRYL', 'KUNSTSTOFF', 'CHROM'], 'D:3:2.9,B:3:3.5,O:20:14,F:50:26', 'Entfernt eingebrannte Fette auf Edelstahl; sonst zu hart.'],
  ['schaber', 'SANITAER', 'Ceranfeld- & Farbschaber', 'Stk', 300, 0.05, ['GLAS', 'EDELSTAHL'], ['ACRYL', 'CHROM'], 'O:1:5.9,B:1:6.9,F:1:9.5', 'Löst Verkrustungen auf Ceranfeld und Farbspritzer.'],
  // ---------- Dosierung, Kennzeichnung & PSA ----------
  ['kappe', 'DOSIER', 'Dosierkappe 20 ml', 'Stk', 500, 0.02, [], [], 'D:1:1.5,B:2:3,F:10:13', 'Genaues Abmessen statt „Pi mal Daumen“: spart ca. 15 % Chemie.'],
  ['hahn', 'DOSIER', 'Auslaufhahn für Kanister', 'Stk', 800, 0.05, [], [], 'O:1:3.5,B:1:4,F:1:4.9', 'Sauber und sparsam aus dem Kanister zapfen: ca. 18 % weniger Verbrauch.'],
  ['kanisterschl', 'DOSIER', 'Kanisterschlüssel', 'Stk', 1000, 0.02, [], [], 'O:1:2.9,B:1:3.5,F:1:3.9', 'Öffnet Kanister dosiert und tropffrei: ca. 10 % weniger Verbrauch.'],
  ['wanddos', 'DOSIER', 'Wand-Dosiersystem', 'Stk', 1000, 3, [], [], 'O:1:109,F:1:129,S:1:149', 'Fest montierte Dosierstation: bis zu 25 % weniger Chemie und immer richtig verdünnt.'],
  ['sprueh', 'DOSIER', 'Sprühflaschen (Schaumdüse, Farbringe)', 'Stk', 80, 0.1, [], [], 'D:1:2.5,B:2:5.9,O:10:24,F:10:29', 'Leere Flaschen mit Farbringen für umgefüllte Chemie – Pflicht zusammen mit Etiketten.'],
  ['etiketten', 'DOSIER', 'Sicherheits-Etiketten TRGS 510', 'Stk', 12, 0.01, [], [], 'O:100:12.9,S:50:14,F:100:16', 'Kennzeichnung umgefüllter Chemie – schützt bei der BG-BAU-Kontrolle (+2 Qualität).'],
  ['phstrips', 'DOSIER', 'pH-Teststreifen (100 Stück)', 'Streifen', 3, 0.01, [], [], 'O:100:6.5,F:100:7.9,D:100:8.9,B:100:9.9', 'Prüft Lösung/Boden vor dem Einsatz: mildert Fehlgriffe bei Chemie/Fläche um ca. 30 %.'],
  ['rutsch', 'DOSIER', 'Schild „Achtung Rutschgefahr“', 'Stk', 600, 0.3, [], [], 'O:1:7.5,D:1:8.9,F:1:9.9,B:1:11.9', 'Pflicht nach dem Wischen auf Publikumsflächen – weniger Unfälle und Haftung.'],
  ['abdeck', 'DOSIER', 'Malerkrepp + Abdeckfolie', 'Rolle', 3, 0.1, ['GLAS', 'PV'], [], 'B:1:7.5,O:5:28,F:5:32', 'Schützt Rahmen, Chrom und Boden vor Säurespritzern und Graffiti-Gel.'],
  ['greifer', 'DOSIER', 'Müllgreifer', 'Stk', 300, 0.15, [], [], 'O:1:7.9,B:1:9.9,F:1:12.5', 'Aufsammeln auf Parkplätzen, Garagen und im Außenbereich – ohne Bücken.'],
  ['kehr', 'DOSIER', 'Kehrschaufel mit Deckel (Set)', 'Stk', 300, 0.2, [], [], 'O:1:7.5,B:1:8.9,F:1:11.9', 'Staubfreies Aufnehmen und Tragen von Kehrgut.'],
  ['sack_klein', 'DOSIER', 'Müllsäcke 18–30 l', 'Stk', 1, 0.02, [], [], 'D:20:2.2,B:50:4.9,O:500:24,F:500:28', 'Standard-Beutel für Papierkörbe und Hygienebehälter.'],
  ['sack_gross', 'DOSIER', 'Müllsäcke 120 l LDPE / Bausäcke Typ 60/100', 'Stk', 2, 0.05, [], [], 'B:25:11.9,O:100:34,F:100:39', 'Reißfest für Bauschutt, Messie und Großabfall.'],
  ['ueberschuh', 'DOSIER', 'Einweg-Überschuhe', 'Paar', 1, 0.02, [], [], 'D:10:3.9,O:100:15,F:100:19', 'Kein Schmutz auf frisch gereinigten Böden – Standard bei Endreinigung und Klinik.'],
  ['hs_nitril', 'DOSIER', 'Handschuhe Nitril (100er-Box)', 'Paar', 1.5, 0.02, [], [], 'D:100:7.9,B:100:9.9,O:200:14,F:200:17', 'Alltagsschutz vor Reiniger und Keimen.'],
  ['hs_chem', 'DOSIER', 'Chemikalienschutzhandschuhe EN 374', 'Paar', 15, 0.05, [], [], 'B:1:5.9,S:1:9.9,F:6:27,O:12:42', 'Pflicht bei ätzenden Mitteln (GHS05) – ohne Handschuhe und Brille droht Verletzung und Ärger.'],
  ['maske_ffp2', 'DOSIER', 'Atemschutz FFP2', 'Stk', 2, 0.02, [], [], 'D:5:7.9,B:5:9.9,O:20:23,F:20:27', 'Schutz vor Staub und Schimmelsporen bei Bau und Messie.'],
  ['maske_ffp3', 'DOSIER', 'Atemschutz FFP3 / A2P3', 'Stk', 6, 0.03, [], [], 'B:1:7.5,F:1:9.9,S:1:11.9,O:10:59', 'Für Feinstaub, Asbestverdacht und Lösemittel/Gel-Dämpfe.'],
  ['brille', 'DOSIER', 'Schutzbrille', 'Stk', 300, 0.05, [], [], 'D:1:3.9,B:1:6.9,F:1:8.9', 'Spritzschutz für die Augen bei Säuren und Laugen.'],
  ['knie', 'DOSIER', 'Knieschoner', 'Paar', 500, 0.2, [], [], 'O:1:11.5,B:1:12.9,F:1:14.9', 'Weniger Ermüdung bei Arbeit in der Hocke (Endreinigung, Sanitär).'],
];
const mk = (r: Row): SupItem => {
  const id = r[0]; const offers = r[8].split(',').map((spec, i): SupOffer => {
    const [k, pk, pr] = spec.split(':'); const pack = +pk; const price = +pr;
    return { id: `${id}@${k}${i}`, itemId: id, shop: SHOP_KEY[k], pack, price, unitPrice: r2(price / pack), sizeLabel: `${String(pack).replace('.', ',')} ${r[3]}` };
  });
  return { id, dir: r[1], name: r[2], unit: r[3], life: r[4], vol: r[5], ok: r[6], bad: r[7], note: r[9], offers };
};
export const SUP_ITEMS: SupItem[] = R.map(mk);
export const SUP_BY_ID: Record<string, SupItem> = Object.fromEntries(SUP_ITEMS.map((i) => [i.id, i]));
export const SUP_OFFER_BY_ID: Record<string, SupOffer> = Object.fromEntries(SUP_ITEMS.flatMap((i) => i.offers.map((o) => [o.id, o])));
export const supShopsOf = (i: SupItem): ShopId[] => [...new Set(i.offers.map((o) => o.shop))];
/** Einsätze, die eine Packung hält (bei 250 m²). */
export const packVisits = (o: SupOffer): number => Math.round(o.pack * SUP_BY_ID[o.itemId].life * 10) / 10;
/** Kosten je Einsatz (bei 250 m²). */
export const costPerVisit = (o: SupOffer): number => Math.round((o.unitPrice / SUP_BY_ID[o.itemId].life) * 1000) / 1000;
/** Pad-/Schwamm-Auswahl im Planer. */
export const PAD_IDS = ['pad_weiss', 'pad_rot', 'pad_gruen', 'pad_schwarz', 'pad_melamin', 'pad_diamant'] as const;
export const SPONGE_IDS = ['schwamm_w', 'schwamm_g', 'radierer', 'grill'] as const;
