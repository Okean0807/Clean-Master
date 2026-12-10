// v1.36.2: deterministischer Porträt-Generator (Soft-3D). Rein, ohne Spiel-RNG.
import type { FaceSpec } from './people';
import { hashStr, mulberry32 } from './rng';

export type Gender = 'F' | 'M';
export type AgeBand = 'YOUNG' | 'MID' | 'SENIOR';
export type OutfitKind = 'CLEANER' | 'HEADSET' | 'SHIRT' | 'COAT' | 'JACKET' | 'VEST' | 'CASUAL';
export type PortraitRole = 'OWNER' | 'LEADER' | 'SKILLED' | 'NEWBIE' | 'DISPATCH' | 'ACCOUNTING' | 'SALES';
export type FaceMood = 'HAPPY' | 'NEUTRAL' | 'TIRED';

const FEMALE = new Set(['anna', 'olga', 'fatima', 'elena', 'sabine', 'lea', 'nadine', 'marta', 'karin', 'selin', 'natalia', 'ayşe', 'daniela', 'mirela', 'birgit', 'katja', 'katrin', 'melanie', 'maria', 'julia', 'lena', 'sandra', 'petra', 'nina', 'sara', 'sarah', 'laura', 'lisa', 'eva', 'ines']);
const MALE = new Set(['mehmet', 'tomasz', 'jonas', 'ahmad', 'dragan', 'ivan', 'kemal', 'paul', 'thomas', 'jürgen', 'markus', 'peter', 'stefan', 'holger', 'önder', 'rolf', 'andreas', 'michael', 'jan', 'luca', 'nico', 'felix', 'max', 'tim']);
/** Geschlecht aus Anrede („Hr./Fr.“) oder Vorname; sonst deterministisch per Hash. */
export function genderOf(name: string, seed = name): Gender {
  const raw = name.trim();
  if (/^(fr\.?|frau)\s/i.test(raw)) return 'F';
  if (/^(hr\.?|herr)\s/i.test(raw)) return 'M';
  const first = raw.replace(/^(fr\.?|hr\.?|frau|herr|dr\.?)\s+/i, '').split(/\s+/)[0]?.toLowerCase() ?? '';
  if (FEMALE.has(first)) return 'F';
  if (MALE.has(first)) return 'M';
  if (/(a|e|ie|ine|ette|ia)$/.test(first) && !/(jonas|luca|nico|andrea?s)$/.test(first) && first.length > 2) return 'F';
  if (first.length > 2 && /(us|er|an|el|ik|as|ek|im|ar|ed|ef|en|on|ob)$/.test(first)) return 'M';
  return hashStr(`g:${seed}`) % 2 ? 'F' : 'M';
}
export const ageBand = (age: number): AgeBand => (age >= 50 ? 'SENIOR' : age >= 36 ? 'MID' : 'YOUNG');

export const SKIN_TONES: [string, string][] = [['#fde3d0', '#f1bf9f'], ['#f6d3b8', '#e3a97f'], ['#ecbf98', '#d1935f'], ['#d9a678', '#b9784a'], ['#c08a5e', '#97613a'], ['#a06d46', '#7a4a2a'], ['#80522f', '#5e3720'], ['#5f3b27', '#432616']];
export const HAIR_COLORS = ['#1c1a1a', '#3a2a20', '#5c3b22', '#8a5a2b', '#b98a45', '#d9bb77', '#b4442b', '#7a7a80'];
export const OUTFIT_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b', '#0ea5e9', '#14b8a6'];
export const MALE_HAIR = 10, FEMALE_HAIR = 10;

export interface PortraitSpec {
  gender: Gender; band: AgeBand; skin: number; head: number; hairStyle: number; hairColor: number; gray: boolean;
  beard: number; glasses: number; eyeColor: number; outfitKind: OutfitKind; outfitColor: number; role?: PortraitRole;
  brows: number; nose: number; lips: number; mood: FaceMood; key: string;
}
export interface PortraitInput {
  seed: string; name: string; age?: number; face?: FaceSpec | null; outfit?: OutfitKind; role?: PortraitRole; mood?: FaceMood;
}
export function portraitOf(i: PortraitInput): PortraitSpec {
  const age = i.age ?? 35; const gender = genderOf(i.name, i.seed); const band = ageBand(age);
  const r = mulberry32(hashStr(`portrait:${i.seed}`)); const n = (m: number) => Math.floor(r() * m);
  const f = i.face;
  const skin = f ? Math.min(7, Math.round((f.skin / 5) * 7)) : [0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7][n(11)];
  const nHair = gender === 'F' ? FEMALE_HAIR : MALE_HAIR;
  let hairStyle = f ? (f.hairStyle * 3 + n(3)) % nHair : n(nHair);
  if (gender === 'M' && band === 'SENIOR' && r() < 0.28) hairStyle = 5; // lichtes Haar
  const gray = band === 'SENIOR' ? r() < 0.8 : band === 'MID' && r() < 0.18;
  const hairColor = f ? f.hairColor % 8 : n(8);
  const beard = gender === 'M' && hairStyle !== 8 ? (f ? f.beard : r() < 0.4 ? 1 + n(3) : 0) : 0;
  const glasses = f ? f.glasses : r() < (band === 'SENIOR' ? 0.5 : 0.22) ? 1 + n(2) : 0;
  const outfitKind: OutfitKind = i.outfit ?? 'CLEANER';
  return { gender, band, skin, head: f ? f.head : n(3), hairStyle, hairColor, gray, beard, glasses, eyeColor: n(4), outfitKind, outfitColor: f ? f.outfit : n(8), role: i.role, brows: n(3), nose: n(3), lips: n(3), mood: i.mood ?? 'NEUTRAL', key: `${gender}${band}${skin}${hairStyle}${hairColor}${beard}${glasses}${outfitKind}` };
}
/** Kunden-Kleidung nach Objekttyp/Segment. */
export function clientOutfit(serviceType?: string, segment?: string): OutfitKind {
  switch (serviceType) {
    case 'PRAXIS_RKI': case 'NOTDIENST_BIO': return 'COAT';
    case 'BAUEND': case 'SONDER_BODEN': case 'WINTERDIENST': return 'VEST';
    case 'UNTERHALT': case 'GLAS': case 'FASSADE_SOLAR': return 'JACKET';
    case 'TREPPENHAUS': case 'HAUSHALT': case 'WOHNUNGSEND': case 'TEPPICH_POLSTER': return segment === 'GEWERBE' ? 'SHIRT' : 'CASUAL';
    default: return segment === 'PRIVAT' ? 'CASUAL' : 'SHIRT';
  }
}
/** Rolle aus dem Sprite-Namen (Rückwärtskompatibilität der Aufrufer). */
export function roleFromSprite(s?: string): PortraitRole | undefined {
  return ({ avatar_inhaber: 'OWNER', avatar_vorarbeiter: 'LEADER', avatar_fachkraft: 'SKILLED', avatar_neuling: 'NEWBIE', avatar_disposition: 'DISPATCH' } as Record<string, PortraitRole>)[s ?? ''];
}
export const moodFromValues = (v: { exhaustion?: number; morale?: number; satisfaction?: number }): FaceMood => {
  if (v.satisfaction !== undefined) return v.satisfaction >= 70 ? 'HAPPY' : v.satisfaction >= 45 ? 'NEUTRAL' : 'TIRED';
  const ex = v.exhaustion ?? 0, mo = v.morale ?? 70;
  return ex >= 60 || mo < 40 ? 'TIRED' : mo >= 75 && ex < 40 ? 'HAPPY' : 'NEUTRAL';
};
