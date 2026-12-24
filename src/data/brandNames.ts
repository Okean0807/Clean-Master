/**
 * v1.73.2 (Marken-Audit): fiktive Herstellernamen + Umbenennung alter Spielstände.
 * Interne IDs (z. B. in `ChemicalBrandId`, Maschinen-IDs) bleiben aus Kompatibilitätsgründen unverändert und werden nie angezeigt.
 */
export const MACHINE_BRAND_NAMES: Record<string, string> = {
  KERCHER: 'KraftStrahl', SPRUTZ_EX: 'Sprutz-Ex', NILSFISK: 'NordSaug', HAKO_MAT: 'KehrWerk', TASKI_PRO: 'SilentPro', NUMMY: 'KugelFix',
  UNGAR: 'KlarSicht', VERMOP: 'WischWerk', DRYMASTER: 'TrockenWerk', CHEMOFORCE: 'ChemoForce', SCHNUR_TECH: 'Dr. Klar Technik',
};

/** Früher angezeigte Namen → neue fiktive Namen. NUR für `renameLegacy` (alte Spielstände); nirgends anzeigen. Reihenfolge egal, längste Treffer zuerst. */
export const LEGACY_NAMES: readonly (readonly [string, string])[] = [
  // Chemie
  ['Kiefer Allzweck', 'Waldkraft Allzweck'], ['Kiefer Pro', 'Waldkraft Pro'], ['Dr. Schnur Power', 'Dr. Klar Power'], ['Dr. Schnur AquaDes Sauna & Kalk', 'Dr. Klar AquaDes Sauna & Kalk'],
  ['Ökofrosch Natur', 'GrünBlatt Natur'], ['Buzzil Pro', 'PurLab Pro'], ['EcoLab Med', 'HygiaMed'], ['Diversity Max', 'VeroClean Max'], ['Diversey Max', 'VeroClean Max'],
  ['Dreiturm Classic', 'Altmeister Classic'], ['Tonia Green', 'Naturkraft Profi'], ['Tana Green', 'Naturkraft Profi'],
  ['Buzill Graffiti-Ex & Fassadenschutz', 'PurLab Graffiti-Ex & Fassadenschutz'], ['Buzill Industrie-Öl- & Rußlöser', 'PurLab Industrie-Öl- & Rußlöser'], ['Diversey ESD-Antistatik-Spezial', 'VeroClean ESD-Antistatik-Spezial'],
  // Handelsmarken der Chemie-Kanäle
  ['Domestic', 'SanitärAktiv'], ['Obi-Profi', 'HeimWerk Profi'], ['Bauhaus Pro', 'BauProfi Plus'], ['Hornbach Chemie', 'WerkHaus Chemie'], ['Sonax Bau', 'BauGlanz'],
  ['Dr. Schnur', 'Dr. Klar'], ['Buzill', 'PurLab'], ['Buzil', 'PurLab'], ['Ecolab', 'HygiaMed'], ['Diversey', 'VeroClean'], ['Tana', 'Naturkraft'],
  ['Aldi · Lidl · dm · Rossmann', 'Supermarkt · Discounter · Drogeriemarkt'], ['Obi · Bauhaus · Hornbach', 'Heimwerker- & Gartenmärkte'], ['Kiehl · Dr. Schnell · Buzil · Ecolab · Diversey · Tana', 'Waldkraft · Dr. Klar · PurLab · HygiaMed · VeroClean · Naturkraft'],
  // Geräte
  ['Vermop Wischsystem', 'WischWerk Wischsystem'], ['Kerscher Haushaltssauger', 'KraftStrahl Haushaltssauger'], ['Nummy Gewerbesauger', 'KugelFix Gewerbesauger'], ['Taski Rucksacksauger', 'SilentPro Rucksacksauger'],
  ['Nilsfisk Scheuersaugmaschine', 'NordSaug Scheuersaugmaschine'], ['Hako-Mat Aufsitzer', 'KehrWerk Aufsitzer'], ['Ungar Sprühextraktor', 'KlarSicht Sprühextraktor'], ['Kerscher Dampfreiniger', 'KraftStrahl Dampfreiniger'],
  ['Hako-Mat Sweepmaster', 'KehrWerk Hallenkehrer'], ['Kercher Pro HDS Hot', 'KraftStrahl Pro Heißwasser'], ['Nilsfisk Aero Wet/Dry 50', 'NordSaug Nass/Trocken 50'], ['DryMaster Pro', 'TrockenWerk Pro'],
  ['Nilsfisk CleanRoom H14', 'NordSaug Reinraum H14'], ['Taski-Pro Whisper Akku', 'SilentPro Flüster-Akku'], ['Dr. Schnur FoamJet', 'Dr. Klar SchaumJet'],
  // Hersteller / Lieferanten
  ['Kiehl-Werke AG', 'Waldkraft-Werke AG'], ['Dr. Schnell Chemie', 'Dr. Klar Chemie'], ['Frosch & EcoLab Gruppe', 'GrünBlatt & HygiaMed Gruppe'], ['Diversity Industrial', 'VeroClean Industrial'], ['Kerscher Technik', 'KraftStrahl Technik'],
  ['Nilsfisk-Hako Maschinen', 'NordSaug-KehrWerk Maschinen'], ['Taski & Nummy Systems', 'SilentPro & KugelFix Systems'], ['Ungar-Vermop Gerätebau', 'KlarSicht-WischWerk Gerätebau'],
  ['Kercher Pro', 'KraftStrahl Pro'], ['Kerscher', 'KraftStrahl'], ['Kercher', 'KraftStrahl'], ['Sprutz Ex', 'Sprutz-Ex'], ['Nilsfisk', 'NordSaug'], ['Hako-Mat', 'KehrWerk'], ['Hako Mat', 'KehrWerk'],
  ['Taski-Pro', 'SilentPro'], ['Taski Pro', 'SilentPro'], ['Taski', 'SilentPro'], ['Nummy', 'KugelFix'], ['Ungar', 'KlarSicht'], ['Vermop', 'WischWerk'], ['DryMaster', 'TrockenWerk'], ['Drymaster', 'TrockenWerk'],
  ['Schnur Tech', 'Dr. Klar Technik'], ['Chemoforce', 'ChemoForce'],
  // Fahrzeuge
  ['Gebrauchter Opel Astra Caravan (165.000 km)', 'Gebrauchter Mittelklasse-Kombi (165.000 km)'], ['Gebrauchter Opel Astra Caravan', 'Gebrauchter Mittelklasse-Kombi'], ['VW Caddy Cargo Maxi (Neuwagen)', 'Hochdachkombi Cargo (Neuwagen)'],
  ['Mercedes Sprinter 314 CDI mit Auffahrrampe', 'Großtransporter 3,5 t mit Auffahrrampe'], ['Skoda Octavia Combi', 'Familien-Kombi'], ['Opel Astra Caravan', 'Mittelklasse-Kombi'], ['Ford Focus Turnier', 'Kompakt-Kombi'], ['Seat Leon ST', 'Sport-Kombi'],
  ['VW Caddy Maxi', 'Hochdachkombi Lang'], ['Renault Kangoo Rapid', 'Hochdachkombi Kurz'], ['Citroën Berlingo Kasten', 'Kompakt-Kastenwagen'], ['Fiat Doblò Cargo', 'Stadt-Kastenwagen'],
  ['Mercedes Sprinter mit Rampe', 'Großtransporter Lang mit Rampe'], ['VW Crafter mit Rampe', 'Großtransporter Hochdach mit Rampe'], ['Iveco Daily mit Rampe', 'Großtransporter Schwer mit Rampe'], ['Ford Transit mit Rampe', 'Großtransporter Standard mit Rampe'],
  ['Kastenwagen (Caddy)', 'Kastenwagen'], ['Housekeeping-Wechsel-Caddy', 'Housekeeping-Wechselwagen'], ['Housekeeping-Caddy', 'Housekeeping-Wagen'], ['Wechsel-Caddy', 'Wechselwagen'], ['Putzmittel-Caddy', 'Putzmittel-Tragebox'], ['Caddy', 'Kastenwagen'],
  // Leistungen, Kunden, Portale, Werbung
  ['Ferienwohnung / Airbnb-Wechselreinigung', 'Kurzzeit- & Ferienwohnung-Wechselreinigung'], ['Ferienwohnung / Airbnb', 'Ferien- & Kurzzeitwohnung'], ['Airbnb-Vermieterin Fr. Jung', 'Kurzzeitvermietung Fr. Jung'],
  ['Kita Kunterbunt (Träger AWO)', 'Kita Kunterbunt (freier Träger)'], ['Caritas-Seniorenstift', 'Marienhof-Seniorenstift'], ['Pharmahandel Merz', 'Pharmahandel Weserland'], ['Pharma Merz Produktion', 'Pharma Weserland Produktion'],
  ['Online-Jobportale (Indeed / StepStone)', 'Online-Jobportale'], ['Internet & Social Media Ads (Instagram / Facebook / Google)', 'Internet- & Social-Media-Anzeigen'], ['Lokales SEO & Google-Profil', 'Lokales SEO & Firmenprofil'],
];

const RX = new RegExp(`(?<![\\p{L}\\d_])(?:${[...LEGACY_NAMES].map(([a]) => a).sort((a, b) => b.length - a.length).map((a) => a.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')})(?![\\p{L}\\d_])`, 'gu');
const MAP = new Map(LEGACY_NAMES);
export const renameText = (t: string): string => t.replace(RX, (m) => MAP.get(m) ?? m);

/** Vom Spieler selbst vergebene bzw. echte Personennamen nicht anfassen. */
const KEEP = new Set(['companyName', 'founderName', 'founder', 'crews', 'employees', 'applicants', 'cityWorkers']);
/** Alte Spielstände: gespeicherte Anzeigenamen (Geräte, Fahrzeuge, Kunden inkl. Schlüssel, Protokoll …) auf fiktive Namen umstellen. Kopiert nur Geändertes; IDs bleiben. */
export function renameLegacy<T>(v: T): T {
  if (typeof v === 'string') return renameText(v) as T;
  if (Array.isArray(v)) { let ch = false; const out = v.map((x: unknown) => { const y = renameLegacy(x); if (y !== x) ch = true; return y; }); return (ch ? out : v) as T; }
  if (!v || typeof v !== 'object') return v;
  const src = v as Record<string, unknown>; const out: Record<string, unknown> = {}; let ch = false;
  for (const [k, x] of Object.entries(src)) {
    if (k === 'parodyOf') { ch = true; continue; } // entfallenes Katalogfeld
    const nk = renameText(k); const key = nk !== k && nk in src ? k : nk; const y = KEEP.has(k) ? x : renameLegacy(x);
    if (key !== k || y !== x) ch = true; out[key] = y;
  }
  return (ch ? out : v) as T;
}

/** Umbenannte Kunden (v1.73.2): Hash-Schlüssel (Ansprechpartner, Objekt-Charakter, Taschenlampen-Kontrolle) bleiben die alten,
 *  damit laufende Spielstände und die Balance exakt gleich bleiben. Nur für Hashes verwenden, nie anzeigen. */
const CLIENT_HASH_KEYS: Record<string, string> = {
  'Kurzzeitvermietung Fr. Jung': 'Airbnb-Vermieterin Fr. Jung', 'Kita Kunterbunt (freier Träger)': 'Kita Kunterbunt (Träger AWO)', 'Marienhof-Seniorenstift': 'Caritas-Seniorenstift',
  'Pharmahandel Weserland': 'Pharmahandel Merz', 'Pharma Weserland Produktion': 'Pharma Merz Produktion',
};
export const clientKey = (name: string): string => CLIENT_HASH_KEYS[name] ?? name;
