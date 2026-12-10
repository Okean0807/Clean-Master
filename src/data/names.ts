// v1.36.3: Vornamen-Pools MIT explizitem Geschlecht (Quelle für Generatoren und Porträts).
export type Sex = 'm' | 'f';
export const APPLICANT_FIRST: [string, Sex][] = [
  ['Anna', 'f'], ['Mehmet', 'm'], ['Olga', 'f'], ['Tomasz', 'm'], ['Fatima', 'f'], ['Jonas', 'm'], ['Elena', 'f'], ['Ahmad', 'm'],
  ['Sabine', 'f'], ['Dragan', 'm'], ['Lea', 'f'], ['Ivan', 'm'], ['Nadine', 'f'], ['Kemal', 'm'], ['Marta', 'f'], ['Paul', 'm'],
];
export const CONTACT_FIRST: [string, Sex][] = [
  ['Karin', 'f'], ['Thomas', 'm'], ['Selin', 'f'], ['Jürgen', 'm'], ['Natalia', 'f'], ['Markus', 'm'], ['Ayşe', 'f'], ['Peter', 'm'],
  ['Daniela', 'f'], ['Stefan', 'm'], ['Mirela', 'f'], ['Holger', 'm'], ['Birgit', 'f'], ['Önder', 'm'], ['Katja', 'f'], ['Rolf', 'm'],
];
/** Weitere Namen (Chef-/Test-/Altbestand), damit nichts auf den Hash fällt. */
const EXTRA: [string, Sex][] = [
  ['Oleg', 'm'], ['Marek', 'm'], ['Aylin', 'f'], ['Andreas', 'm'], ['Michael', 'm'], ['Jan', 'm'], ['Luca', 'm'], ['Nico', 'm'], ['Felix', 'm'], ['Max', 'm'], ['Tim', 'm'],
  ['Maria', 'f'], ['Julia', 'f'], ['Lena', 'f'], ['Sandra', 'f'], ['Petra', 'f'], ['Nina', 'f'], ['Sara', 'f'], ['Sarah', 'f'], ['Laura', 'f'], ['Lisa', 'f'], ['Eva', 'f'], ['Ines', 'f'], ['Melanie', 'f'], ['Katrin', 'f'],
];
export const NAME_SEX: Record<string, Sex> = Object.fromEntries([...APPLICANT_FIRST, ...CONTACT_FIRST, ...EXTRA].map(([n, s]) => [n.toLowerCase(), s]));
/** Anrede im Namen/Titel: Hr./Herr → m, Fr./Frau → f. */
export function salutationSex(name: string): Sex | undefined {
  const raw = name.trim();
  if (/^(fr\.?|frau)\s/i.test(raw)) return 'f';
  if (/^(hr\.?|herr)\s/i.test(raw)) return 'm';
  return undefined;
}
