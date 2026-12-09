/**
 * v1.8 Bewerbung: strukturierter Lebenslauf (Stationen, Zeugnisformeln, Zertifikate/Papiere, Wünsche).
 * Deterministisch aus Bewerber-ID/Werten; **keine** direkte Nennung verborgener negativer Merkmale – nur schwache, mehrdeutige Hinweise
 * (Zeugnissprache, Wechselgründe), die ein erfahrener Spieler deuten kann. Dazu ein paar harmlose „Rauschen“-Hinweise.
 */
import type { Applicant, EmployeeTrait } from '../types/game';
import { mulberry32 } from './rng';
import { hashStr } from './people';
import { TRAIT_LABEL } from './applicantGenerator';

export interface CvEntry { employer: string; role: string; fromYear: number; toYear: number; reason: string; world?: boolean }
export interface CvDoc { icon: string; label: string; kind: 'CERT' | 'LICENSE' | 'HEALTH' }
export interface Lebenslauf { entries: CvEntry[]; strengths: string[]; wish: string; docs: CvDoc[]; zeugnis: string[] }

const EMPLOYERS = ['Grossküche Zum Anker', 'Hotel Lindenhof', 'Klinikum-Servicegesellschaft', 'Supermarkt-Kette Frischland', 'Hausmeisterservice Nord', 'Gebäudeservice Rheinblick', 'Reinigungsdienst Sternchen', 'Logistikzentrum Süd', 'Schul-Catering Lernfit', 'Zeitarbeit Flexwerk'];
const ROLES = ['Reinigungskraft', 'Hilfskraft Reinigung', 'Zimmerfrau/-mann', 'Objektreiniger/in', 'Hausmeisterhelfer/in', 'Küchenhilfe', 'Kolonnenführer/in'];
const REASON_OK = ['Vertrag ausgelaufen', 'Umzug', 'bessere Arbeitszeiten gesucht', 'Weiterbildung', 'Betriebsschließung', 'Studienbeginn'];
const DOCS: Record<string, CvDoc> = {
  BASIS: { icon: '🧼', label: 'Sanitärminimum / Hygienebelehrung (§43 IfSG)', kind: 'HEALTH' }, RKI: { icon: '✚', label: 'RKI-Desinfektion (Sachkunde)', kind: 'CERT' },
  HOEHENARBEIT: { icon: '🪜', label: 'Höhenschein (Arbeiten in der Höhe)', kind: 'CERT' }, GRUNDREINIGUNG: { icon: '🧽', label: 'Grundreinigung / Bodenpflege', kind: 'CERT' },
  PSA_BIO: { icon: '🦺', label: 'PSA & Biologische Gefahren (Notdienst)', kind: 'CERT' }, CHEMIE: { icon: '🧪', label: 'Chemie & pH (Gefahrstoffe)', kind: 'CERT' },
  MASCHINEN: { icon: '⚙️', label: 'Maschinenführerschein', kind: 'CERT' }, KUNDEN: { icon: '🤝', label: 'Kundenservice', kind: 'CERT' },
};
/** Mehrdeutige Hinweise je verborgenem Merkmal (Zeugnissprache). Nie der Merkmalsname selbst. */
const HINTS: Partial<Record<EmployeeTrait, string[]>> = {
  SCHLAMPIG: ['Zeugnis: „Er/Sie war stets bemüht, den Anforderungen gerecht zu werden.“', 'Zeugnis: „Arbeitsergebnisse bedurften gelegentlich der Nachkontrolle.“'],
  NOERGELER: ['Wechselgrund: „unterschiedliche Auffassungen zur Arbeitsorganisation“', 'Zeugnis: „Hat sich aktiv in Teamdiskussionen eingebracht.“'],
  SCHLUESSEL_SCHUSSEL: ['Wechselgrund: „organisatorische Umstrukturierung der Objektschlüssel-Verwaltung“'],
  MORGENMUFFEL: ['Zeugnis: „War ab der zweiten Tageshälfte besonders leistungsstark.“', 'Wunsch: keine Frühschichten vor 7 Uhr'],
  CHEMIESKEPTIKER: ['Zeugnis: „Bevorzugt bewährte, milde Verfahren.“'],
  RUECKENPROBLEME: ['Wechselgrund: „Wunsch nach leichteren Tätigkeiten“'],
  GERUCHSEMPFINDLICH: ['Zeugnis: „Arbeitete am liebsten in gut belüfteten Objekten.“'],
  TECHNIK_MUFFEL: ['Zeugnis: „Schätzt klassische Handarbeit.“'],
  QUATSCHTASSE: ['Zeugnis: „War im Kollegenkreis sehr gesellig.“'],
  EINZELGAENGER: ['Zeugnis: „Arbeitete selbständig und mit wenig Abstimmungsbedarf.“'],
};
const NOISE = ['Zeugnis: „Zur vollen Zufriedenheit.“', 'Wechselgrund: „Arbeitsweg verkürzt“', 'Zeugnis: „Pünktlich und freundlich im Umgang.“'];

export function cvOf(a: Applicant, worldFirmNames: string[] = [], today = 0): Lebenslauf {
  const r = mulberry32(hashStr(`cv:${a.id}`));
  const pickOf = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const nEntries = Math.max(1, Math.min(4, 1 + a.jobHopsLastYear + (a.age > 40 ? 1 : 0)));
  const thisYear = 2026 + Math.floor(today / 360);
  const pool = [...EMPLOYERS, ...worldFirmNames];
  const entries: CvEntry[] = []; let year = thisYear;
  for (let i = 0; i < nEntries; i++) {
    const len = i === 0 && a.fromFirm ? 2 : 1 + Math.floor(r() * (a.jobHopsLastYear >= 2 ? 1.5 : 4));
    const first = i === 0 && a.fromFirm;
    const employer = first ? a.fromFirm! : pickOf(pool);
    entries.push({ employer, role: pickOf(ROLES), fromYear: year - len, toYear: year, reason: first ? 'Betrieb in Schwierigkeiten – Stelle weggefallen' : pickOf(REASON_OK), world: !!first || worldFirmNames.includes(employer) });
    year -= len;
  }
  const zeugnis: string[] = [];
  const hidden = a.hiddenTraits.filter((t) => (HINTS[t] ?? []).length);
  for (const t of hidden) if (r() < 0.6) zeugnis.push(pickOf(HINTS[t]!));
  if (r() < 0.3 || !zeugnis.length) zeugnis.push(pickOf(NOISE));
  // Wechselgründe der Stationen mit Hinweisen anreichern (ohne Merkmalsnamen)
  const reasonHints = zeugnis.filter((z) => z.startsWith('Wechselgrund'));
  reasonHints.forEach((z, i) => { if (entries[i + 1]) entries[i + 1].reason = z.replace('Wechselgrund: ', '').replace(/[„“]/g, ''); });
  const docs: CvDoc[] = a.certificates.map((c) => DOCS[c]).filter(Boolean);
  if (a.hasDrivingLicense) docs.unshift({ icon: '🚗', label: a.hasOwnCar ? 'Führerschein Klasse B · eigener PKW' : 'Führerschein Klasse B', kind: 'LICENSE' });
  const strengths = a.visibleTraits.map((t) => TRAIT_LABEL[t]);
  const shift = a.visibleTraits.includes('FRUEHAUFSTEHER') ? 'Frühschicht' : a.visibleTraits.includes('NACHTEULE') ? 'Spätschicht' : 'flexibel';
  const type = a.desiredType === 'VOLLZEIT' ? 'Vollzeit' : a.desiredType === 'TEILZEIT' ? 'Teilzeit' : 'Minijob';
  return { entries, strengths, wish: `${type} · ${shift} · ${a.desiredHourlyGross.toFixed(2)} €/h brutto`, docs, zeugnis };
}
