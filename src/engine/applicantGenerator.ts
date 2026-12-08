import type {
  Applicant, CertificateType, Employee, EmployeeStats, EmployeeTrait, EmploymentType, LanguageSkill, RecruitmentChannel,
} from '../types/game';
import { chance, clamp, pick, randInt, shuffle, uid, type Rng } from './rng';

/** Annahme: Branchen-Mindestlohn – an einer Stelle anpassbar. */
export const MIN_HOURLY_WAGE = 14;

const FIRST = ['Anna', 'Mehmet', 'Olga', 'Tomasz', 'Fatima', 'Jonas', 'Elena', 'Ahmad', 'Sabine', 'Dragan', 'Lea', 'Ivan', 'Nadine', 'Kemal', 'Marta', 'Paul'];
const LAST = ['Müller', 'Kaya', 'Ivanova', 'Nowak', 'Hassan', 'Schmidt', 'Popescu', 'Demir', 'Fischer', 'Kovač', 'Wagner', 'Yıldız'];
const STORIES = [
  'Arbeitete zuvor in einer Großküche.', 'Quereinsteiger aus dem Einzelhandel.', 'Seit 3 Jahren in der Gebäudereinigung.',
  'Zuletzt arbeitslos gemeldet, motiviert.', 'Studentin/Student, sucht Nebenjob.', 'Hat im Hotel Zimmer gereinigt.', 'Ex-Hausmeister mit Technikerfahrung.',
];
const POSITIVE: EmployeeTrait[] = ['PERFEKTIONIST', 'FRUEHAUFSTEHER', 'ANPACKER', 'KUNDENLIEBLING', 'ORGANISATIONSTALENT', 'CHEMIE_PROFI', 'MASCHINEN_FLUESSTERER', 'STAHL_MAGEN', 'NACHTEULE', 'SPRINGER_MENTALITAET'];
const NEGATIVE: EmployeeTrait[] = ['MORGENMUFFEL', 'SCHLAMPIG', 'CHEMIESKEPTIKER', 'RUECKENPROBLEME', 'EINZELGAENGER', 'GERUCHSEMPFINDLICH', 'TECHNIK_MUFFEL', 'QUATSCHTASSE', 'SCHLUESSEL_SCHUSSEL', 'NOERGELER'];

export const TRAIT_LABEL: Record<EmployeeTrait, string> = {
  PERFEKTIONIST: 'Perfektionist', FRUEHAUFSTEHER: 'Frühaufsteher', ANPACKER: 'Anpacker', KUNDENLIEBLING: 'Kundenliebling',
  ORGANISATIONSTALENT: 'Organisationstalent', CHEMIE_PROFI: 'Chemie-Profi', MASCHINEN_FLUESSTERER: 'Maschinenflüsterer',
  STAHL_MAGEN: 'Stahlmagen', NACHTEULE: 'Nachteule', SPRINGER_MENTALITAET: 'Springer-Mentalität', MORGENMUFFEL: 'Morgenmuffel',
  SCHLAMPIG: 'Schlampig', CHEMIESKEPTIKER: 'Chemieskeptiker', RUECKENPROBLEME: 'Rückenprobleme', EINZELGAENGER: 'Einzelgänger',
  GERUCHSEMPFINDLICH: 'Geruchsempfindlich', TECHNIK_MUFFEL: 'Technik-Muffel', QUATSCHTASSE: 'Quatschtasse',
  SCHLUESSEL_SCHUSSEL: 'Schlüssel-Schussel', NOERGELER: 'Nörgler',
};
export const NEGATIVE_TRAITS = new Set<EmployeeTrait>(NEGATIVE);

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

  // Familien-Dilemma: Eltern sind stabil & sorgfältig, fallen aber öfter aus; Ungebundene sind flexibel, aber öfter unzuverlässig.
  if (childrenCount > 0) {
    hiddenStats.sorgfalt = clamp(hiddenStats.sorgfalt + 10, 10, 98);
    hiddenStats.zuverlaessigkeit = clamp(hiddenStats.zuverlaessigkeit + 8, 10, 98);
    hiddenStats.stressresistenz = clamp(hiddenStats.stressresistenz - 6, 10, 98);
  } else if (chance(r, 0.55)) {
    hiddenStats.sorgfalt = clamp(hiddenStats.sorgfalt - 8, 10, 98);
    hiddenStats.zuverlaessigkeit = clamp(hiddenStats.zuverlaessigkeit - 10, 10, 98);
  }

  const traits = new Set<EmployeeTrait>();
  if (chance(r, 0.4 + quality * 0.3)) traits.add(pick(r, POSITIVE));
  if (chance(r, childrenCount > 0 ? 0.25 : 0.5)) traits.add(pick(r, NEGATIVE));
  if (traits.size === 0) traits.add(pick(r, r() < 0.5 ? POSITIVE : NEGATIVE));
  if (chance(r, 0.25)) traits.add(pick(r, POSITIVE));
  const hiddenTraits = [...traits];
  // Im Lebenslauf sieht man höchstens ein Merkmal – bevorzugt positive.
  const visibleTraits = shuffle(r, hiddenTraits).sort((a, b) => Number(NEGATIVE_TRAITS.has(a)) - Number(NEGATIVE_TRAITS.has(b))).slice(0, 1);

  const lang: LanguageSkill = pick(r, ['C2_MUTTERSPRACHE', 'B2_GUT', 'B2_GUT', 'A2_BASIS', 'KAUM_DEUTSCH'] as const);
  const certificates: CertificateType[] = ['BASIS'];
  if (chance(r, 0.15 + quality * 0.2)) certificates.push('RKI');
  if (chance(r, 0.08)) certificates.push('HOEHENARBEIT');
  if (chance(r, 0.12 + quality * 0.1)) certificates.push('GRUNDREINIGUNG');
  if (chance(r, 0.1)) certificates.push('PSA_BIO');

  const avg = Object.values(hiddenStats).reduce((a, b) => a + b, 0) / 8;
  const desiredHourlyGross = Math.round((MIN_HOURLY_WAGE + (avg - 40) * 0.07 + r() * 1.2) * 100) / 100;
  const name = `${pick(r, FIRST)} ${pick(r, LAST)}`;
  const age = randInt(r, 19, 58);
  const hasDrivingLicense = chance(r, 0.65);
  const jobHopsLastYear = chance(r, hiddenStats.zuverlaessigkeit < 45 ? 0.6 : 0.15) ? randInt(r, 2, 4) : randInt(r, 0, 1);

  return {
    id: uid('app', r), name, age, backgroundStory: pick(r, STORIES), languageLevel: lang,
    desiredType: pick(r, ['MINIJOB', 'TEILZEIT', 'VOLLZEIT', 'VOLLZEIT'] as const),
    desiredHourlyGross, hasDrivingLicense, hasOwnCar: hasDrivingLicense && chance(r, 0.5),
    hasFamily, childrenCount,
    familyNote: childrenCount > 0 ? `${childrenCount} Kind(er) – braucht verlässliche Schichten, fällt bei Krankheit der Kinder aus.` : hasFamily ? 'Verheiratet, keine Kinder.' : 'Ungebunden, flexibel einsetzbar.',
    certificates, resumeSummary: `${age} J., ${certificates.length} Zertifikat(e), ${jobHopsLastYear} Jobwechsel im letzten Jahr.`,
    coverLetterHint: avg > 62 ? 'Sorgfältig formuliertes Anschreiben.' : avg < 45 ? 'Anschreiben mit Fehlern.' : 'Standard-Anschreiben.',
    jobHopsLastYear, hiddenStats, hiddenTraits, visibleTraits, channel, createdDay: day,
  };
}

export function applicantToEmployee(a: Applicant, employmentType: Exclude<EmploymentType, 'INHABER'> = a.desiredType): Employee {
  return {
    id: uid('emp'), name: a.name, age: a.age, backgroundStory: a.backgroundStory, languageLevel: a.languageLevel,
    employmentType, hourlyGross: a.desiredHourlyGross, hasDrivingLicense: a.hasDrivingLicense, hasOwnCar: a.hasOwnCar,
    hasFamily: a.hasFamily, childrenCount: a.childrenCount, familyNote: a.familyNote, certificates: a.certificates,
    stats: a.hiddenStats, traits: a.hiddenTraits, revealedTraits: [...a.visibleTraits], shiftsWorked: 0, exhaustion: 0,
    morale: 70, loyalty: 50, monthlyHoursWorked: 0, monthlyEarningsGross: 0, warningsCount: 0,
  };
}

export function founderAsEmployee(name: string, hasAusbildung: boolean, hasExperience: boolean, germanGood: boolean): Employee {
  const b = 45 + (hasAusbildung ? 15 : 0) + (hasExperience ? 10 : 0);
  return {
    id: 'founder', name, age: 34, backgroundStory: 'Inhaber & Gründer', languageLevel: germanGood ? 'C2_MUTTERSPRACHE' : 'A2_BASIS',
    employmentType: 'INHABER', hourlyGross: 0, hasDrivingLicense: true, hasOwnCar: true, hasFamily: true, childrenCount: 1,
    familyNote: 'Familie wartet zu Hause.', certificates: hasAusbildung ? ['BASIS', 'GRUNDREINIGUNG'] : ['BASIS'],
    stats: { tempo: b, sorgfalt: b + 5, belastbarkeit: b, zuverlaessigkeit: b + 10, chemieKompetenz: b - (hasAusbildung ? 0 : 10), kundenumgang: b + (germanGood ? 5 : -15), technikAffinitaet: b, stressresistenz: b },
    traits: [], revealedTraits: [], shiftsWorked: 0, exhaustion: 0, morale: 80, loyalty: 100, monthlyHoursWorked: 0, monthlyEarningsGross: 0, warningsCount: 0,
  };
}
