import type { Applicant, CertificateType } from '../types/game';
import type { GameData } from '../types/state';
import { generateApplicant } from './applicantGenerator';
import { clamp, shuffle, type Rng } from './rng';

const BONUS_CERTS: CertificateType[] = ['RKI', 'HOEHENARBEIT', 'CHEMIE', 'MASCHINEN', 'KUNDEN'];
/** Fachkraft, die bei einer Firma in Schwierigkeiten frei wurde: etwas bessere Werte, zwei Zusatz-Zertifikate; nur 7 Tage verfügbar. */
export function makeSpecialist(s: Pick<GameData, 'day'>, r: Rng, firmName: string): Applicant {
  const a = generateApplicant(r, s.day, 'EMPFEHLUNG');
  const hs = { ...a.hiddenStats };
  for (const k of Object.keys(hs) as (keyof typeof hs)[]) hs[k] = clamp(hs[k] + 8, 0, 100);
  const extra = shuffle(r, BONUS_CERTS.filter((c) => !a.certificates.includes(c))).slice(0, 2);
  return {
    ...a, hiddenStats: hs, certificates: [...a.certificates, ...extra], fromFirm: firmName,
    desiredHourlyGross: Math.round((a.desiredHourlyGross + 0.6) * 100) / 100,
    backgroundStory: `Bis vor Kurzem bei ${firmName} – dort läuft es nicht mehr. Sucht schnell eine neue Stelle.`,
    resumeSummary: `Fachkraft aus ${firmName}: ${a.certificates.length + extra.length} Zertifikat(e).`,
    createdDay: s.day - 14, // läuft nach 7 Tagen ab (Bewerber verfallen nach 21)
  };
}
