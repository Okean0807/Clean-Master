import type { District, DistrictClass } from '../types/game';
import { pick, randInt, shuffle, type Rng } from './rng';

const CLASS_META: Record<DistrictClass, { label: string; mult: number; complaint: number; notdienst: number; names: string[] }> = {
  LUXUS: { label: 'Luxus', mult: 1.35, complaint: 1.5, notdienst: 0.2, names: ['Elbhöhe', 'Villenviertel', 'Seeblick'] },
  GEHOBEN: { label: 'Gehoben', mult: 1.15, complaint: 1.2, notdienst: 0.3, names: ['Altstadt', 'Gartenstadt', 'Universitätsviertel'] },
  BUERGERLICH: { label: 'Bürgerlich', mult: 1.0, complaint: 1.0, notdienst: 0.5, names: ['Neustadt', 'Mitte', 'Lindenau'] },
  ARBEITER: { label: 'Arbeiterviertel', mult: 0.88, complaint: 0.8, notdienst: 0.8, names: ['Hafenviertel', 'Werksiedlung', 'Südstadt'] },
  BRENNPUNKT: { label: 'Brennpunkt', mult: 0.75, complaint: 0.6, notdienst: 1.4, names: ['Plattenbau-Ost', 'Block 7', 'Bahnhofsviertel'] },
};
export const DISTRICT_LABEL: Record<DistrictClass, string> = Object.fromEntries(
  Object.entries(CLASS_META).map(([k, v]) => [k, v.label]),
) as Record<DistrictClass, string>;

const CITY_NAMES = ['Neuhausen', 'Rheinfeld', 'Weserburg', 'Altmarkt', 'Elbstadt', 'Brunnental'];

export function generateCity(r: Rng) {
  const classes: DistrictClass[] = ['LUXUS', 'GEHOBEN', 'BUERGERLICH', 'BUERGERLICH', 'ARBEITER', 'BRENNPUNKT'];
  const used = new Set<string>();
  const districts: District[] = shuffle(r, classes).map((cls, i) => {
    const meta = CLASS_META[cls];
    let name = pick(r, meta.names);
    while (used.has(name)) name += ' II';
    used.add(name);
    return {
      id: `d${i}`,
      name,
      incomeClass: cls,
      priceMultiplier: Math.round(meta.mult * (0.95 + r() * 0.1) * 100) / 100,
      complaintSensitivity: meta.complaint,
      notdienstFrequency: meta.notdienst,
    };
  });
  const travelMatrix: Record<string, Record<string, number>> = {};
  districts.forEach((a) => (travelMatrix[a.id] = {}));
  for (let i = 0; i < districts.length; i++) {
    travelMatrix[districts[i].id][districts[i].id] = randInt(r, 3, 8);
    for (let j = i + 1; j < districts.length; j++) {
      const m = randInt(r, 8, 45);
      travelMatrix[districts[i].id][districts[j].id] = m;
      travelMatrix[districts[j].id][districts[i].id] = m;
    }
  }
  return { cityName: pick(r, CITY_NAMES), districts, travelMatrix };
}

/** v1.70.0: Klassen-Kennzahlen für gebundene Kartenstädte (kein RNG-Verbrauch). */
export const classMeta = (cls: DistrictClass): { mult: number; complaint: number; notdienst: number } => { const m = CLASS_META[cls]; return { mult: m.mult, complaint: m.complaint, notdienst: m.notdienst }; };
