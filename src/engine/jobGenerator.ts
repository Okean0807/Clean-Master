import type { CustomerSegment, District, JobOffer, ServiceType } from '../types/game';
import { CLIENT_NAMES, MEDICAL_CLIENT, SERVICES } from '../data/catalog';
import { chance, pick, randInt, uid, type Rng } from './rng';

export function generateOffer(r: Rng, districts: District[], opts: { segments?: CustomerSegment[] } = {}): JobOffer {
  const types = Object.keys(SERVICES) as ServiceType[];
  let serviceType = pick(r, types);
  let district = pick(r, districts);
  // Notdienst häufiger in Brennpunkten
  if (r() < district.notdienstFrequency * 0.08) serviceType = 'NOTDIENST_BIO';
  const def = SERVICES[serviceType];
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
    frequencyPerWeek: def.oneTime ? 0 : randInt(r, 1, segment === 'PRIVAT' ? 2 : 5),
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
