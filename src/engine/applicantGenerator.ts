import { QUALS, type QualId } from './qualification';
import type {
  Applicant, CertificateType, Employee, EmployeeStats, EmployeeTrait, EmploymentType, LanguageSkill, RecruitmentChannel,
} from '../types/game';
import { skillsOfApplicant, initSkills } from './skills';
import { APPLICANT_FIRST } from '../data/names';
import { chance, clamp, pick, randInt, shuffle, uid, type Rng } from './rng';

/** Annahme: Branchen-Mindestlohn – an einer Stelle anpassbar. */
export const MIN_HOURLY_WAGE = 15; // v1.73.0: Branchenmindestlohn 2026 = LG 1 (vorher 14)

const LAST = ['Müller', 'Kaya', 'Ivanova', 'Nowak', 'Hassan', 'Schmidt', 'Popescu', 'Demir', 'Fischer', 'Kovač', 'Wagner', 'Yıldız'];
const STORIES = [
  'Arbeitete zuvor in einer Großküche.', 'Quereinsteiger aus dem Einzelhandel.', 'Seit 3 Jahren in der Gebäudereinigung.',
  'Zuletzt arbeitslos gemeldet, motiviert.', 'Studentin/Student, sucht Nebenjob.', 'Hat im Hotel Zimmer gereinigt.', 'Ex-Hausmeister mit Technikerfahrung.',
];
export const POSITIVE_POOL: EmployeeTrait[] = ['PERFEKTIONIST', 'FRUEHAUFSTEHER', 'ANPACKER', 'KUNDENLIEBLING', 'ORGANISATIONSTALENT', 'CHEMIE_PROFI', 'MASCHINEN_FLUESSTERER', 'STAHL_MAGEN', 'NACHTEULE', 'SPRINGER_MENTALITAET'];
export const NEGATIVE_POOL: EmployeeTrait[] = ['MORGENMUFFEL', 'SCHLAMPIG', 'CHEMIESKEPTIKER', 'RUECKENPROBLEME', 'EINZELGAENGER', 'GERUCHSEMPFINDLICH', 'TECHNIK_MUFFEL', 'QUATSCHTASSE', 'SCHLUESSEL_SCHUSSEL', 'NOERGELER'];

export const TRAIT_LABEL: Record<EmployeeTrait, string> = {
  PERFEKTIONIST: 'Perfektionist', FRUEHAUFSTEHER: 'Frühaufsteher', ANPACKER: 'Anpacker', KUNDENLIEBLING: 'Kundenliebling',
  ORGANISATIONSTALENT: 'Organisationstalent', CHEMIE_PROFI: 'Chemie-Profi', MASCHINEN_FLUESSTERER: 'Maschinenflüsterer',
  STAHL_MAGEN: 'Stahlmagen', NACHTEULE: 'Nachteule', SPRINGER_MENTALITAET: 'Springer-Mentalität', MORGENMUFFEL: 'Morgenmuffel',
  SCHLAMPIG: 'Schlampig', CHEMIESKEPTIKER: 'Chemieskeptiker', RUECKENPROBLEME: 'Rückenprobleme', EINZELGAENGER: 'Einzelgänger',
  GERUCHSEMPFINDLICH: 'Geruchsempfindlich', TECHNIK_MUFFEL: 'Technik-Muffel', QUATSCHTASSE: 'Quatschtasse',
  SCHLUESSEL_SCHUSSEL: 'Schlüssel-Schussel', NOERGELER: 'Nörgler',
};
export const NEGATIVE_TRAITS = new Set<EmployeeTrait>(NEGATIVE_POOL);

const stat = (r: Rng, base: number) => clamp(Math.round(base + (r() - 0.5) * 50), 10, 98);

export function generateApplicant(r: Rng, day: number, channel: RecruitmentChannel = 'KLEINANZEIGEN'): Applicant {
  const quality = r(); // verborgene Gesamtqualität
  const base = 35 + quality * 35;
  const hasFamily = chance(r, 0.45);
  const childrenCount = hasFamily && chance(r, 0.75) ? randInt(r, 1, 3) : 0;

  const hiddenStats: EmployeeStats = {
    tempo: stat(r, base), sorgfalt: stat(r, base), belastbarkeit: stat(r, base), zuverlaessigkeit: stat(r, base),
    chemieKompetenz: stat(r, base - 5), kundenumgang: stat(r, base), technikAffinitaet: stat(r, base - 5), stressresistenz: stat(r, base),
  };

  // Familie/Kinder sind reine Lebensumstände (seltene Betreuungs-Ausfälle, Schichtwunsch) – sie machen niemanden besser oder schlechter.
  // Charakter: 2–3 positive Merkmale (im Lebenslauf sichtbar) + 0–2 verborgene negative Merkmale, die sich erst im Betrieb zeigen.
  const conflicts: Partial<Record<EmployeeTrait, EmployeeTrait[]>> = { SCHLAMPIG: ['PERFEKTIONIST'], MORGENMUFFEL: ['FRUEHAUFSTEHER'], TECHNIK_MUFFEL: ['MASCHINEN_FLUESSTERER'], CHEMIESKEPTIKER: ['CHEMIE_PROFI'], RUECKENPROBLEME: ['STAHL_MAGEN', 'ANPACKER'] };
  const positives = shuffle(r, POSITIVE_POOL).slice(0, chance(r, 0.45) ? 3 : 2);
  const negatives: EmployeeTrait[] = [];
  for (const p of [0.7 - quality * 0.3, 0.15]) {
    if (!chance(r, p)) continue;
    const opts = NEGATIVE_POOL.filter((n) => !negatives.includes(n) && !(conflicts[n] ?? []).some((c) => positives.includes(c)));
    if (opts.length) negatives.push(pick(r, opts));
  }
  const hiddenTraits = [...positives, ...negatives];
  const visibleTraits = positives; // nur positive Merkmale sind im Lebenslauf sichtbar

  const lang: LanguageSkill = pick(r, ['C2_MUTTERSPRACHE', 'B2_GUT', 'B2_GUT', 'A2_BASIS', 'KAUM_DEUTSCH'] as const);
  const certificates: CertificateType[] = ['BASIS'];
  if (chance(r, 0.15 + quality * 0.2)) certificates.push('RKI');
  if (chance(r, 0.08)) certificates.push('HOEHENARBEIT');
  if (chance(r, 0.12 + quality * 0.1)) certificates.push('GRUNDREINIGUNG');
  if (chance(r, 0.1)) certificates.push('PSA_BIO');

  const avg = Object.values(hiddenStats).reduce((a, b) => a + b, 0) / 8;
  const desiredHourlyGross = Math.round((MIN_HOURLY_WAGE + (avg - 40) * 0.07 + r() * 1.2) * 100) / 100;
  const [first, gender] = pick(r, APPLICANT_FIRST);
  const name = `${first} ${pick(r, LAST)}`;
  const age = randInt(r, 19, 58);
  const hasDrivingLicense = chance(r, 0.65);
  const jobHopsLastYear = chance(r, hiddenStats.zuverlaessigkeit < 45 ? 0.6 : 0.15) ? randInt(r, 2, 4) : randInt(r, 0, 1);

  return {
    id: uid('app', r), name, gender, age, backgroundStory: pick(r, STORIES), languageLevel: lang,
    desiredType: pick(r, ['MINIJOB', 'TEILZEIT', 'VOLLZEIT', 'VOLLZEIT'] as const),
    desiredHourlyGross, hasDrivingLicense, hasOwnCar: hasDrivingLicense && chance(r, 0.5),
    hasFamily, childrenCount,
    familyNote: childrenCount > 0 ? `${childrenCount} Kind(er) – wünscht feste Betreuungszeiten (lieber Früh-/Tagschicht), selten Ausfälle bei kranken Kindern.` : hasFamily ? 'Verheiratet, keine Kinder.' : 'Ungebunden – keine Schichtwünsche aus der Familie.',
    certificates, resumeSummary: `${age} J., ${certificates.length} Zertifikat(e), ${jobHopsLastYear} Jobwechsel im letzten Jahr.`,
    coverLetterHint: avg > 62 ? 'Sorgfältig formuliertes Anschreiben.' : avg < 45 ? 'Anschreiben mit Fehlern.' : 'Standard-Anschreiben.',
    jobHopsLastYear, hiddenStats, hiddenTraits, visibleTraits, channel, createdDay: day,
  };
}

export function applicantToEmployee(a: Applicant, employmentType: Exclude<EmploymentType, 'INHABER'> = a.desiredType): Employee {
  return {
    id: `emp_${a.id.replace(/^app_/, '')}`, name: a.name, gender: a.gender, age: a.age, backgroundStory: a.backgroundStory, languageLevel: a.languageLevel,
    employmentType, hourlyGross: a.desiredHourlyGross, hasDrivingLicense: a.hasDrivingLicense, hasOwnCar: a.hasOwnCar,
    hasFamily: a.hasFamily, childrenCount: a.childrenCount, familyNote: a.familyNote, certificates: a.certificates,
    stats: a.hiddenStats, traits: a.hiddenTraits, revealedTraits: [...a.visibleTraits], shiftsWorked: 0, exhaustion: 0,
    morale: 70, loyalty: 50, monthlyHoursWorked: 0, monthlyEarningsGross: 0, warningsCount: 0,
    skills: skillsOfApplicant(a), // v1.20: Anlagen + Start-Erfahrung (deterministisch aus der Bewerber-ID)
  };
}

export function founderAsEmployee(name: string, hasAusbildung0: boolean, hasExperience: boolean, germanGood: boolean, qual: QualId = hasAusbildung0 ? 'GESELLE' : 'OHNE', native = false): Employee {
  const Q = QUALS[qual]; const hasAusbildung = qual !== 'OHNE';
  const b = 45 + (hasAusbildung ? 15 : 0) + (hasExperience ? 10 : 0) + Q.statBonus;
  return {
    id: 'founder', name, age: 34, backgroundStory: 'Inhaber & Gründer', languageLevel: germanGood || native ? 'C2_MUTTERSPRACHE' : 'A2_BASIS',
    employmentType: 'INHABER', hourlyGross: 0, hasDrivingLicense: true, hasOwnCar: true, hasFamily: true, childrenCount: 1,
    familyNote: 'Familie wartet zu Hause.', certificates: [...Q.certs],
    stats: { tempo: b, sorgfalt: b + 5, belastbarkeit: b, zuverlaessigkeit: b + 10, chemieKompetenz: b - (hasAusbildung ? 0 : 10), kundenumgang: b + (native ? 8 : germanGood ? 5 : -15), technikAffinitaet: b, stressresistenz: b },
    traits: [], revealedTraits: [], shiftsWorked: 0, exhaustion: 0, morale: 80, loyalty: 100, monthlyHoursWorked: 0, monthlyEarningsGross: 0, warningsCount: 0,
    skills: initSkills({ seed: `founder:${name}`, founder: true, age: 34, certs: [...Q.certs], stats: { tempo: b, sorgfalt: b + 5, belastbarkeit: b, zuverlaessigkeit: b + 10, chemieKompetenz: b - (hasAusbildung ? 0 : 10), kundenumgang: b + (native ? 8 : germanGood ? 5 : -15), technikAffinitaet: b, stressresistenz: b }, traits: [], bonus: { HYGIENE: (hasAusbildung ? 30 : 0) + (Q.xp.HYGIENE ?? 0), DEEP: (hasAusbildung ? 25 : 0) + (Q.xp.DEEP ?? 0), GLASS: Q.xp.GLASS ?? 0, OFFICE: hasExperience ? 35 : 0, LOGISTICS: hasExperience ? 15 : 0, COMM: native ? 25 : germanGood ? 15 : 0 } }),
  };
}
