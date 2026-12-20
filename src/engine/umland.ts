import type { JobOffer, ServiceType } from '../types/game';
import type { GameData } from '../types/state';
import { generateOffer } from './jobGenerator';
import { hashStr, mulberry32 } from './rng';
import { iso } from './dynamics';

/**
 * v1.70.0 Umland-Aufträge (Logistikhalle, Messe-Pavillon, Landhaus-Villa, Autohaus, Gewerbepark). Wöchentlich, Hash-Zufall, `mktSrc: 'UMLAND'`
 * (vor Limit/Schwellen geschützt wie `tpl`). Ohne Kartenpaket/Umland (Bot, fiktive Stadt) passiert nichts → bot-neutral.
 */
export const UMLAND = { minDay: 21, minContracts: 3, maxOpen: 2, chance: 0.55 } as const;
interface Arche { id: string; label: string; type: ServiceType; names: string[] }
const ARCHE: Arche[] = [
  { id: 'LOGISTIK', label: 'Logistikzentrum', type: 'UNTERHALT', names: ['Logistikzentrum {z}', 'Lagerlogistik {z} GmbH', 'Cargo-Hub {z}'] },
  { id: 'MESSE', label: 'Messe-Pavillon', type: 'GLAS', names: ['Messe-Pavillon {z}', 'Ausstellungshalle {z}', 'Kongress-Pavillon {z}'] },
  { id: 'VILLA', label: 'Landhaus-Villa', type: 'SONDER_BODEN', names: ['Landhaus-Villa {z}', 'Gutshaus {z}', 'Villa am Park {z}'] },
  { id: 'AUTOHAUS', label: 'Autohaus', type: 'FASSADE_SOLAR', names: ['Autohaus {z}', 'Motorwelt {z}', 'Fahrzeugcenter {z}'] },
  { id: 'GEWERBE', label: 'Gewerbepark', type: 'BAUEND', names: ['Gewerbepark {z}', 'Industriehof {z}', 'Technologiepark {z}'] },
];
export const umlandOpen = (s: GameData): number => s.offers.filter((o) => o.mktSrc === 'UMLAND').length;
export function umlandWeekly(s: GameData): void {
  const subs = s.setup?.suburbs; if (!s.setup || !subs?.length) return;
  if (s.day < UMLAND.minDay || s.contracts.length < UMLAND.minContracts || umlandOpen(s) >= UMLAND.maxOpen) return;
  const wk = Math.floor(s.day / 7); if (iso(`uml|${wk}`) >= UMLAND.chance) return;
  const sub = subs[Math.floor(iso(`umd|${wk}`) * subs.length) % subs.length]; const a = ARCHE[Math.floor(iso(`uma|${wk}`) * ARCHE.length) % ARCHE.length];
  const r = mulberry32(hashStr(`umo|${wk}`)); const gen = generateOffer(r, [sub], { day: s.day, force: a.type });
  const short = sub.name.split(/[ /]/)[0]; const client = a.names[Math.floor(iso(`umn|${wk}`) * a.names.length) % a.names.length].replace('{z}', short);
  const o: JobOffer = { ...gen, id: `job_um_${(hashStr(`umo|${wk}`) >>> 0).toString(36)}`, districtId: sub.id, clientName: client, title: `${a.label} – ${client}`, mktSrc: 'UMLAND', starter: undefined, isUrgentNotdienst: false };
  s.offers = [...s.offers, o];
}
