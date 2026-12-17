/** v1.54 Großmarkt – 16 Maschinentypen (neu & gebraucht) + Tagesmiete. Jede Variante entsteht als echtes `MachineItem` auf Basis eines Kern-Geräts (Wartung/Passports bleiben gültig). */
import type { Tier, MarketTag } from './catalogChemie';

export interface MachineVariant { tier: Tier; name: string; priceF: number; speedF: number; noiseAdd: number; note?: string }
export interface MachineType {
  id: string; name: string; icon: string; base: string; tags: MarketTag[]; /** Tagesmiete (Mietpark) in € – 0 = nicht mietbar */ rentPerDay: number; variants: MachineVariant[]; note: string;
}
const V = (tier: Tier, name: string, priceF: number, speedF = 1, noiseAdd = 0, note?: string): MachineVariant => ({ tier, name, priceF, speedF, noiseAdd, note });
export const MACHINE_TYPES: MachineType[] = [
  { id: 'trockensauger', name: 'Trockensauger', icon: '🧹', base: 'm_nummy', tags: [], rentPerDay: 14, note: 'Alltagssauger.', variants: [V('BUDGET', 'Trockensauger Basis', 0.6, 0.9, 4), V('STANDARD', 'Trockensauger Gewerbe', 1), V('PROFI', 'Trockensauger Flüster ≤ 55 dB', 1.5, 1, -14, 'Leise – Büro und Nachtreinigung.')] },
  { id: 'nasstrocken', name: 'Nass-Trocken-Sauger', icon: '💧', base: 'm_aero_wetdry', tags: ['BAU'], rentPerDay: 22, note: 'Wasser und Staub.', variants: [V('BUDGET', 'Nass-Trocken Basis', 0.65, 0.9, 3), V('STANDARD', 'Nass-Trocken 50 l', 1), V('PROFI', 'Nass-Trocken 70 l Edelstahl', 1.45, 1.06)] },
  { id: 'bausauger', name: 'Bausauger Klasse M/H (HEPA)', icon: '🏗', base: 'm_cleanroom_h14', tags: ['BAU'], rentPerDay: 38, note: 'Feinstaub, Bauendreinigung.', variants: [V('STANDARD', 'Bausauger Klasse M', 0.6, 0.95, 6), V('PROFI', 'Bausauger Klasse H HEPA', 1)] },
  { id: 'rucksack', name: 'Rucksacksauger', icon: '🎒', base: 'm_taski_vac', tags: [], rentPerDay: 12, note: 'Treppenhäuser, Kino, Büro.', variants: [V('BUDGET', 'Rucksacksauger Basis', 0.6, 0.9), V('STANDARD', 'Rucksacksauger Pro', 1), V('PROFI', 'Rucksacksauger Akku', 1.4, 1.05, -6)] },
  { id: 'buerst', name: 'Bürstsauger', icon: '🪥', base: 'm_nummy', tags: ['BODEN'], rentPerDay: 16, note: 'Teppich/Hartboden.', variants: [V('STANDARD', 'Bürstsauger 35 cm', 1.15, 1.04), V('PROFI', 'Bürstsauger 45 cm', 1.6, 1.12)] },
  { id: 'extraktion', name: 'Sprühextraktionsgerät', icon: '🚿', base: 'm_ungar_extract', tags: ['BODEN'], rentPerDay: 42, note: 'Teppiche und Polster.', variants: [V('BUDGET', 'Extraktor Basis', 0.55, 0.88), V('STANDARD', 'Extraktor Gewerbe', 1), V('PROFI', 'Extraktor Heißwasser', 1.7, 1.12)] },
  { id: 'dampf', name: 'Dampfreiniger (bis 8 bar)', icon: '♨️', base: 'm_steam', tags: ['RKI', 'HACCP'], rentPerDay: 30, note: 'Chemiefrei, Sanitär und Küche.', variants: [V('BUDGET', 'Dampfer 4 bar', 0.6, 0.9), V('STANDARD', 'Dampfer 6 bar', 1), V('PROFI', 'Dampfer 8 bar', 1.55, 1.1)] },
  { id: 'einscheibe', name: 'Einscheibenmaschine', icon: '🌀', base: 'm_nilsfisk', tags: ['BODEN'], rentPerDay: 36, note: 'Grundreinigung und Polieren.', variants: [V('BUDGET', 'Einscheiber 43 cm', 0.35, 0.82, 4), V('STANDARD', 'Einscheiber 50 cm', 0.5, 0.92), V('PROFI', 'Einscheiber High-Speed', 0.85, 1.08)] },
  { id: 'scheuer_k', name: 'Scheuersaugmaschine kompakt (35–45 cm)', icon: '🧽', base: 'm_nilsfisk', tags: ['BODEN'], rentPerDay: 55, note: 'Kleine Flächen, wendig.', variants: [V('BUDGET', 'Scheuersauger 35 cm', 0.6, 0.9), V('STANDARD', 'Scheuersauger 43 cm', 0.85), V('PROFI', 'Scheuersauger 45 cm Akku', 1.25, 1.12, -3)] },
  { id: 'scheuer_a', name: 'Scheuersaugmaschine Aufsitz', icon: '🚜', base: 'm_hako', tags: ['BODEN'], rentPerDay: 120, note: 'Hallen und Supermärkte.', variants: [V('STANDARD', 'Aufsitz-Scheuersauger', 1), V('PROFI', 'Aufsitz Premium 90 cm', 1.4, 1.15)] },
  { id: 'hd_kalt', name: 'Hochdruckreiniger kalt', icon: '💦', base: 'm_sprutz', tags: ['BAU', 'SOLAR'], rentPerDay: 28, note: 'Außenflächen und Fassade.', variants: [V('BUDGET', 'HD kalt 130 bar', 0.55, 0.9), V('STANDARD', 'HD kalt 160 bar', 1), V('PROFI', 'HD kalt 200 bar', 1.45, 1.1)] },
  { id: 'hd_heiss', name: 'Hochdruckreiniger heiß', icon: '🔥', base: 'm_hds_hot', tags: ['BAU', 'TATORT'], rentPerDay: 70, note: 'Öl, Fett, Graffiti.', variants: [V('STANDARD', 'HD heiß 150 bar', 1), V('PROFI', 'HD heiß 200 bar Diesel', 1.4, 1.1)] },
  { id: 'osmose', name: 'Osmose-Reinwasseranlage (DI)', icon: '🪟', base: 'm_osmose', tags: ['GLAS', 'SOLAR'], rentPerDay: 48, note: 'Rückstandsfrei – Einbau im Van (DI-Tank).', variants: [V('BUDGET', 'Osmose-Rucksack 15 l', 0.5, 0.88), V('STANDARD', 'Osmose-Anlage 100 l', 1), V('PROFI', 'Osmose-Anlage 300 l + DI-Harz', 1.6, 1.1, 0, 'Fahrzeugeinbau (Van).')] },
  { id: 'kehr', name: 'Kehrmaschine', icon: '🧹', base: 'm_sweepmaster', tags: ['BAU'], rentPerDay: 65, note: 'Parkplätze, Höfe, Hallen.', variants: [V('STANDARD', 'Handkehrmaschine', 0.35, 0.8), V('PROFI', 'Aufsitz-Kehrmaschine', 1)] },
  { id: 'ozon', name: 'Ozon-Gerät / Bautrockner', icon: '🌫', base: 'm_ozonpro', tags: ['TATORT', 'BAU'], rentPerDay: 40, note: 'Geruch und Feuchte.', variants: [V('BUDGET', 'Bautrockner Basis', 0.6, 0.9), V('STANDARD', 'Ozon-Generator', 1), V('PROFI', 'Kombigerät Ozon + Trocknung', 1.5, 1.08)] },
  { id: 'winter', name: 'Wintertechnik (Streuwagen / Schneefräse / ATV)', icon: '❄️', base: 'm_sweepmaster', tags: ['WINTER'], rentPerDay: 58, note: 'Winterdienst-Maschinen.', variants: [V('BUDGET', 'Streuwagen', 0.22, 0.8, 0), V('STANDARD', 'Schneefräse 8 PS', 0.5, 0.95, 8), V('PROFI', 'ATV mit Räumschild', 1.8, 1.2, 6)] },
];
export const MACHINE_TYPE_BY_ID: Record<string, MachineType> = Object.fromEntries(MACHINE_TYPES.map((m) => [m.id, m]));
export const machineArticleId = (type: string, tier: Tier) => `mc_${type}_${tier}`;
/** Hubarbeitsbühne: nur Tagesmiete (kein Kauf). */
export const LIFT_RENT = { min: 160, max: 420, name: 'Hubarbeitsbühne', options: [{ id: 'lift_s', label: 'Scherenbühne 8 m', perDay: 160 }, { id: 'lift_m', label: 'Teleskop-Arbeitsbühne 14 m', perDay: 260 }, { id: 'lift_l', label: 'LKW-Bühne 24 m', perDay: 420 }] } as const;
/** Gebrauchtmarkt: Zustand 45–80 %, Preis −30…−60 % gegenüber Neu. */
export const USED = { condMin: 45, condMax: 80, discMin: 0.3, discMax: 0.6, perWeek: [3, 5] as [number, number] };
