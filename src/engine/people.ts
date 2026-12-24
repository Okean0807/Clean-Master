/**
 * v1.8 Personen: deterministische Gesichter (Gründer, Team, Kandidaten, Kunden), Ansprechpartner der Kunden, kurze Biografien/Sprüche.
 * Alles rein und aus einem Seed (Name/ID) abgeleitet → alte Spielstände bekommen ohne Migration Gesichter.
 */
import { clientKey } from '../data/brandNames';
import type { CustomerSegment } from '../types/game';
import { mulberry32 } from './rng';
import { PORTRAIT_BY_ID } from '../data/portraitCatalog';
import { CONTACT_FIRST, salutationSex } from '../data/names';

export interface FaceSpec {
  skin: number; hairStyle: number; hairColor: number; eyes: number; brows: number; mouth: number;
  glasses: number; beard: number; outfit: number; accessory: number; head: number; age: number;
  /** v1.71: vom Spieler gewähltes Porträt (Katalog-ID, nur Gründer). */
  portrait?: string;
}
export const FACE_OPTIONS = {
  skin: ['#f5d7c3', '#eac09f', '#d9a577', '#b9825a', '#8d5a3b', '#5f3b27'],
  hairColor: ['#1b1b1b', '#3b2a20', '#6b4423', '#a9743a', '#d8b46a', '#9a9a9a', '#c0472f'],
  hairStyle: ['Kurz', 'Seitenscheitel', 'Lang', 'Dutt', 'Locken', 'Glatze', 'Kappe'],
  glasses: ['Keine', 'Rund', 'Eckig'],
  beard: ['Keiner', 'Stoppeln', 'Vollbart'],
  outfit: ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b'],
  outfitName: ['Himmelblau', 'Grün', 'Gelb', 'Violett', 'Rot', 'Grau'],
  accessory: ['Keins', 'Ohrring', 'Headset', 'Namensschild'],
  eyes: 3, brows: 3, mouth: 3, head: 3,
} as const;

export const hashStr = (s: string): number => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length)];

/** Gesicht aus Seed; Alter bestimmt graue Haare, Glatze/Bart-Wahrscheinlichkeit. */
export function faceFrom(seed: string, age = 35): FaceSpec {
  const r = mulberry32(hashStr(`face:${seed}`));
  const old = age >= 50, mid = age >= 40;
  const hairStyle = r() < (old ? 0.2 : mid ? 0.08 : 0.03) ? 5 : Math.floor(r() * 5.99 * (r() < 0.12 ? 1.17 : 1)) % 7;
  return {
    skin: Math.floor(r() * FACE_OPTIONS.skin.length), hairStyle, hairColor: old ? (r() < 0.7 ? 5 : Math.floor(r() * 5)) : mid && r() < 0.3 ? 5 : Math.floor(r() * 5.99) % 7,
    eyes: Math.floor(r() * 3), brows: Math.floor(r() * 3), mouth: Math.floor(r() * 3), head: Math.floor(r() * 3),
    glasses: r() < (old ? 0.5 : 0.25) ? 1 + Math.floor(r() * 2) : 0, beard: hairStyle === 2 || hairStyle === 3 ? 0 : r() < 0.28 ? 1 + Math.floor(r() * 2) : 0,
    outfit: Math.floor(r() * 6), accessory: Math.floor(r() * 4), age,
  };
}
/** Wertet ein Gesicht aus (zufällige Variation oder gespeicherte Anpassung). */
export function normalizeFace(f: Partial<FaceSpec> | null | undefined, seed: string, age = 35): FaceSpec {
  const base = faceFrom(seed, age); const o = { ...base, ...(f ?? {}) } as FaceSpec;
  const clampIdx = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.round(Number.isFinite(v) ? v : 0)));
  o.skin = clampIdx(o.skin, FACE_OPTIONS.skin.length); o.hairColor = clampIdx(o.hairColor, FACE_OPTIONS.hairColor.length); o.hairStyle = clampIdx(o.hairStyle, FACE_OPTIONS.hairStyle.length);
  o.glasses = clampIdx(o.glasses, 3); o.beard = clampIdx(o.beard, 3); o.outfit = clampIdx(o.outfit, 6); o.accessory = clampIdx(o.accessory, 4);
  if (o.portrait !== undefined && !PORTRAIT_BY_ID[o.portrait]) delete o.portrait;
  o.eyes = clampIdx(o.eyes, 3); o.brows = clampIdx(o.brows, 3); o.mouth = clampIdx(o.mouth, 3); o.head = clampIdx(o.head, 3);
  return o;
}

// ---------- Kunden-Ansprechpartner ----------
const LAST = ['Berger', 'Köhler', 'Yilmaz', 'Hartmann', 'Lindner', 'Vogel', 'Brandt', 'Schreiber', 'Kuhn', 'Arslan', 'Roth', 'Winter'];
const ROLE: Record<CustomerSegment, string[]> = {
  PRIVAT: ['Hausherr/in', 'Mieter/in', 'Eigentümer/in'], KLEINGEWERBE: ['Inhaber/in', 'Geschäftsführung', 'Praxismanagement'],
  HAUSVERWALTUNG: ['Objektbetreuer/in', 'Hausverwalter/in', 'Eigentümervertretung'], MITTELSTAND: ['Facility-Manager/in', 'Einkauf', 'Büroleitung'], GROSSKONZERN: ['Strategischer Einkauf', 'Facility Management', 'Vergabestelle'],
};
const QUIRK = ['achtet auf pünktliche Schichten', 'schreibt gern lange E-Mails', 'will jeden Monat eine Rückmeldung', 'hängt sehr an Sauberkeit im Eingang', 'verhandelt hart, bleibt aber fair', 'liebt klare Preise ohne Überraschungen', 'hat wenig Zeit – ruft nur bei Problemen an', 'lobt gern, wenn alles stimmt'];
export interface Contact { gender: 'm' | 'f'; name: string; role: string; quirk: string; age: number; face: FaceSpec }
export function contactOf(clientName: string, segment: CustomerSegment): Contact {
  const r = mulberry32(hashStr(`contact:${clientKey(clientName)}`));
  const age = 28 + Math.floor(r() * 36);
  const sal = salutationSex(clientName); // „Hr. Weber“ → Ansprechpartner ist ein Mann
  const pool = sal ? CONTACT_FIRST.filter((x) => x[1] === sal) : CONTACT_FIRST;
  const [first, gender] = pick(r, pool);
  return { gender, name: `${first} ${pick(r, LAST)}`, role: pick(r, ROLE[segment]), quirk: pick(r, QUIRK), age, face: faceFrom(`client:${clientKey(clientName)}`, age) };
}

// ---------- Biografie & Sprüche ----------
const HOBBY = ['Laufen am Morgen', 'Gärtnern auf dem Balkon', 'Fußball im Verein', 'Kochen für die Familie', 'Angeln am Wochenende', 'Hörbücher unterwegs', 'Modellbau', 'Tanzkurs am Dienstag', 'Radtouren', 'Schach online'];
const ORIGIN = ['aus dem Nachbarviertel', 'zugezogen vor zwei Jahren', 'seit der Kindheit in der Stadt', 'pendelt aus dem Umland', 'kam über eine Empfehlung'];
const QUOTE: Record<string, string[]> = {
  GLUECKLICH: ['„Heute läuft es richtig gut.“', '„Das Team ist klasse!“', '„Gern mehr Objekte wie dieses.“'],
  FIT: ['„Alles im grünen Bereich.“', '„Bereit für die nächste Schicht.“'],
  MUEDE: ['„Ein freier Tag wäre schön …“', '„Langsam spüre ich den Rücken.“'],
  UEBERLASTET: ['„Das ist zu viel auf einmal.“', '„So kann ich nicht weiter.“'],
  FRUSTRIERT: ['„Ich fühle mich nicht gesehen.“', '„Das hatten wir anders besprochen.“'],
};
export const quoteOf = (seed: string, mood: string) => { const a = QUOTE[mood] ?? QUOTE.FIT; return a[hashStr(`q:${seed}:${mood}`) % a.length]; };
