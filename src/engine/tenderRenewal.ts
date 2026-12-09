/**
 * v1.11: Verlängerung öffentlicher Ausschreibungen. Die Vergabestelle schreibt vor Vertragsende neu aus (14 Tage Vorlauf),
 * Konkurrenz bietet mit. Das Gegenangebot enthält Satz, Preisgleitklausel (Indexierung), Leistungsoptionen (SLA/Eco),
 * Nachweise (Zertifikate) und Tariftreue. Rein, ohne Mutation.
 */
import type { ActiveContract, CertificateType } from '../types/game';
import type { GameData } from '../types/state';
import { MIN_HOURLY_WAGE } from './applicantGenerator';
import { rivalRates, type RivalRate } from './angebot';
import { relevantCerts, hasCert, CERT_LABEL } from './training';
import { TARIFF_STEP } from './union';
import { isPublicTender } from './tenderEngine';
import { clamp } from './rng';

export const PUBLIC = { leadDays: 14, baseP: 0.8, indexExpect: 2, indexMax: 6, indexPeriod: 90, termMax: 360, tariffAbove: 0.6, certMiss: 0.12, proofMiss: 0.1 } as const;
export interface PublicCheck {
  certs: { cert: CertificateType; label: string; have: boolean }[]; tariff: { min: number; wage: number; ok: boolean };
  eco: { needed: boolean; ok: boolean }; sla: boolean; rivals: RivalRate[];
}
export interface PublicCounterExtras { indexPct?: number; proof?: boolean }
export const isPublicContract = (c: Pick<ActiveContract, 'offer'>) => isPublicTender(c.offer);

export function publicCheck(s: GameData, c: ActiveContract, options: readonly string[] = c.offer.options ?? []): PublicCheck {
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
  const certs = relevantCerts(c.offer).map((cert) => ({ cert, label: CERT_LABEL[cert]?.label ?? cert, have: hasCert(emp, cert) }));
  const min = Math.round((MIN_HOURLY_WAGE + PUBLIC.tariffAbove + (s.union?.tariffSteps ?? 0) * TARIFF_STEP) * 100) / 100;
  const wage = emp && emp.employmentType !== 'INHABER' ? emp.hourlyGross : min; // Inhaber/Partner/ohne MA: gilt als tariftreu
  const needEco = !!c.offer.requiresEco;
  return { certs, tariff: { min, wage, ok: wage >= min }, eco: { needed: needEco, ok: !needEco || options.includes('ECO') }, sla: options.includes('NOTDIENST_BEREIT'), rivals: rivalRates(s, c.offer, 0) };
}

/** Zusätzliche Faktoren (als Anteil, 0.05 = 5 Punkte) für die Zuschlagswahrscheinlichkeit der Neuausschreibung. */
export function publicParts(s: GameData, c: ActiveContract, cnt: PublicCounterExtras & { options: readonly string[]; baseRate: number }): { label: string; value: number }[] {
  const chk = publicCheck(s, c, cnt.options); const out: { label: string; value: number }[] = [];
  const missing = chk.certs.filter((x) => !x.have).length;
  if (missing) out.push({ label: `Fehlende Zertifikate (${missing})`, value: -PUBLIC.certMiss * missing });
  if (chk.certs.length && !missing && cnt.proof !== false) out.push({ label: 'Nachweise vollständig', value: 0.04 });
  if (cnt.proof === false && chk.certs.length) out.push({ label: 'Keine Nachweise eingereicht', value: -PUBLIC.proofMiss });
  if (!chk.tariff.ok) out.push({ label: 'Tariftreue verletzt', value: -0.1 });
  if (!chk.eco.ok) out.push({ label: 'Pflicht-Eco fehlt', value: -0.15 });
  if (chk.sla) out.push({ label: 'SLA / Rufbereitschaft', value: 0.05 });
  const idx = cnt.indexPct ?? 0; const d = idx - PUBLIC.indexExpect;
  if (d !== 0) out.push({ label: `Indexierung ${idx} %/Jahr`, value: d > 0 ? -0.04 * d : 0.012 * -d });
  const best = chk.rivals[0]?.rate; if (best) { const r = cnt.baseRate / best; out.push({ label: `vs. bestes Rivalen-Gebot (${chk.rivals[0].name})`, value: r > 1 ? -clamp((r - 1) * 2.5, 0, 0.3) : clamp((1 - r) * 1.2, 0, 0.1) }); }
  return out;
}
