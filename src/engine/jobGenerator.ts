import type { CustomerSegment, District, JobOffer, ServiceType } from '../types/game';
import { CLIENT_NAMES, MEDICAL_CLIENT, SERVICES } from '../data/catalog';
import { isNewService, SERVICE_CLIENTS, SERVICE_META, SERVICE_SEASONS, NEW_SERVICE_IDS, type NewService } from '../data/services2';
import { seasonOf } from './season';
import { chance, pick, randInt, uid, type Rng } from './rng';

/** `unlocked`: freigeschaltete neue Auftragsarten (v1.41); ohne Angabe nur die 12 klassischen (alter Zufallsstrom, Balancing unverändert). */
export interface GenOpts { segments?: CustomerSegment[]; unlocked?: NewService[]; day?: number; force?: ServiceType }
/** v1.47: Einsteiger-Auftrag für Tag 1 – kleine Privatwohnung, regelmäßig, weder Ausschreibung noch Konzern-Sub. */
export function generateStarterOffer(r: Rng, districts: District[], kind: 'HAUSHALT' | 'WOHNUNGSEND' = 'HAUSHALT'): JobOffer {
  const def = SERVICES[kind]; const district = districts.find((d) => d.incomeClass !== 'BRENNPUNKT') ?? districts[0];
  const clientName = pick(r, CLIENT_NAMES.PRIVAT); const areaM2 = Math.round(randInt(r, 45, 70) / 5) * 5;
  return {
    id: uid('job', r), starter: true, title: `${def.label} – ${clientName}`, clientName, segment: 'PRIVAT', serviceType: kind, districtId: district.id, areaM2,
    surface: pick(r, def.surfaces), pollution: 'LEICHT', requiredShift: 'TAG', frequencyPerWeek: def.oneTime ? 0 : 1,
    isUrgentNotdienst: false, requiresEco: false, requiresRki: false, requiresHeightCert: false, paymentTermDays: 7, expiresInDays: 14,
  };
}
export function generateOffer(r: Rng, districts: District[], opts: GenOpts = {}): JobOffer {
  const types = (Object.keys(SERVICES) as ServiceType[]).filter((t) => !isNewService(t));
  let serviceType: ServiceType = opts.force ?? pick(r, types); // v1.53: Saison-Nachfrage erzwingt die Art (ohne Opt unverändert)
  if (!opts.force && opts.unlocked?.length && r() < Math.min(0.45, 0.07 * opts.unlocked.length)) {
    // Saisonale Leistungen kommen außerhalb ihrer Saison nur selten (Neuziehung)
    let cand = pick(r, opts.unlocked); const se = opts.day ? SERVICE_SEASONS[cand] : undefined;
    if (se && !se.includes(seasonOf(opts.day!)) && r() < 0.65) cand = pick(r, opts.unlocked.filter((x) => !SERVICE_SEASONS[x]).length ? opts.unlocked.filter((x) => !SERVICE_SEASONS[x]) : opts.unlocked);
    serviceType = cand;
  }
  let district = pick(r, districts);
  // Notdienst häufiger in Brennpunkten
  if (r() < district.notdienstFrequency * 0.08 && !opts.force) serviceType = 'NOTDIENST_BIO';
  const def = SERVICES[serviceType];
  if (isNewService(serviceType)) return generateNew(r, districts, serviceType, opts);
  const segPool = opts.segments?.filter((s) => def.segments.includes(s));
  const segment = pick(r, segPool && segPool.length ? segPool : def.segments);
  if (segment === 'GROSSKONZERN' || segment === 'MITTELSTAND') {
    const rich = districts.filter((d) => d.incomeClass !== 'BRENNPUNKT');
    if (district.incomeClass === 'BRENNPUNKT' && rich.length) district = pick(r, rich);
  }
  const areaM2 = Math.round(randInt(r, def.areaRange[0], def.areaRange[1]) / 5) * 5;
  const subFromCorp = !def.urgent && !def.oneTime && chance(r, 0.07) && !def.rki;
  const clientName = subFromCorp ? 'EuroFacility Group (Sub)' : pick(r, def.rki ? (CLIENT_NAMES[segment].filter((n) => MEDICAL_CLIENT.test(n)).length ? CLIENT_NAMES[segment].filter((n) => MEDICAL_CLIENT.test(n)) : CLIENT_NAMES[segment]) : CLIENT_NAMES[segment].filter((n) => !MEDICAL_CLIENT.test(n) || segment === 'PRIVAT'));
  const eco = chance(r, segment === 'GROSSKONZERN' ? 0.5 : 0.12);
  return {
    id: uid('job', r),
    title: `${def.label} – ${clientName}`,
    clientName, segment: subFromCorp ? 'GROSSKONZERN' : segment, serviceType, districtId: district.id, areaM2,
    surface: pick(r, def.surfaces),
    pollution: def.urgent ? 'STARK' : pick(r, ['LEICHT', 'MITTEL', 'MITTEL', 'STARK'] as const),
    requiredShift: pick(r, def.shifts),
    frequencyPerWeek: def.oneTime ? 0 : randInt(r, 1, segment === 'PRIVAT' || serviceType === 'TREPPENHAUS' ? 2 : 5),
    isUrgentNotdienst: !!def.urgent,
    requiresEco: eco,
    requiresRki: !!def.rki,
    requiresHeightCert: serviceType === 'FASSADE_SOLAR',
    maxNoiseDb: serviceType === 'PRAXIS_RKI' ? 65 : segment === 'GROSSKONZERN' && def.shifts.includes('FRUEH') ? 70 : undefined,
    isSubcontractFromCorp: subFromCorp || undefined,
    paymentTermDays: segment === 'GROSSKONZERN' ? 45 : segment === 'PRIVAT' ? 7 : 30,
    expiresInDays: def.urgent ? 2 : randInt(r, 6, 14),
  };
}

export const WEEKDAY_NAMES = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const defaultScheduleDays = (freq: number): number[] => [0, 2, 4, 1, 3, 5].slice(0, Math.max(freq, 0)).sort();

/** v1.41: neue Auftragsarten – Kunde, Segment und Parameter strikt aus `SERVICE_CLIENTS`/`SERVICE_META`. */
function generateNew(r: Rng, districts: District[], serviceType: NewService, opts: GenOpts): JobOffer {
  const def = SERVICES[serviceType]; const meta = SERVICE_META[serviceType];
  const pool = SERVICE_CLIENTS[serviceType]; const fit = opts.segments?.length ? pool.filter((c) => opts.segments!.includes(c.seg)) : pool;
  const cl = pick(r, fit.length ? fit : pool); const segment = cl.seg;
  let district = pick(r, districts);
  if (segment === 'GROSSKONZERN' || segment === 'MITTELSTAND') { const rich = districts.filter((d) => d.incomeClass !== 'BRENNPUNKT'); if (district.incomeClass === 'BRENNPUNKT' && rich.length) district = pick(r, rich); }
  const areaM2 = Math.round(randInt(r, def.areaRange[0], def.areaRange[1]) / 5) * 5;
  const freq = def.oneTime ? 0 : meta.freq ? randInt(r, meta.freq[0], meta.freq[1]) : randInt(r, 1, 3);
  const shift = meta.weekend && serviceType === 'FERIENWOHNUNG' ? 'TAG' : pick(r, def.shifts);
  return {
    id: uid('job', r), title: `${def.label} – ${cl.n}`, clientName: cl.n, segment, serviceType, districtId: district.id, areaM2,
    surface: pick(r, def.surfaces), pollution: pick(r, serviceType === 'MESSIE' || serviceType === 'BRAND_WASSER' ? ['STARK'] as const : ['LEICHT', 'MITTEL', 'MITTEL', 'STARK'] as const),
    requiredShift: shift, frequencyPerWeek: freq, isUrgentNotdienst: false,
    requiresEco: !!meta.eco, requiresRki: !!def.rki, requiresHeightCert: !!meta.height, maxNoiseDb: meta.noiseDb,
    paymentTermDays: meta.payDays ?? (segment === 'GROSSKONZERN' ? 45 : segment === 'PRIVAT' ? 7 : 30),
    expiresInDays: serviceType === 'GRAFFITI' ? 4 : randInt(r, 6, 14),
  };
}
