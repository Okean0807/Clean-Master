/**
 * v1.52 Wochentags-Rotation: regelmäßige Verträge mit ≥ 2 Einsatztagen pro Woche können je Wochentag eine andere Person bekommen
 * (z. B. Mo/Mi Person A, Fr Person B). Standard bleibt „eine Stammkraft für alle Tage“. Dazu ein kompakter Risiko-Check für Vertretungen.
 */
import type { ActiveContract, Employee } from '../types/game';
import type { GameData } from '../types/state';
import { candidatesFor, estimateFor, workerOn } from './dispatch';
import { validateAssignment, MINIJOB_LIMIT, plannedMonthlyPay } from './tenderEngine';
import { fitFor } from './staffHub';
import { rotationId, plannedId } from './rotationCore';

export { rotationId, plannedId };
type R = { ok: boolean; message: string };
const bad = (message: string): R => ({ ok: false, message });
export const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
/** Rotation ist nur für regelmäßige Verträge mit mehreren Einsatztagen möglich. */
export const canRotate = (c: ActiveContract): string | null => c.subcontractedToPartner ? 'Der Auftrag läuft über eine Partner-Firma.' : c.offer.frequencyPerWeek < 2 || c.scheduledDays.length < 2 ? 'Rotation braucht mindestens 2 Einsatztage pro Woche.' : null;
export interface RotRow { weekday: number; label: string; empId: string; name: string; rotated: boolean }
export function rotationPlan(s: GameData, c: ActiveContract): RotRow[] {
  return [...c.scheduledDays].sort((a, b) => a - b).map((d) => { const id = c.rotation?.[d] || c.assignedEmployeeId; const e = s.employees.find((x) => x.id === id); return { weekday: d, label: WD[d] ?? String(d), empId: id, name: e?.name ?? '– niemand –', rotated: !!c.rotation?.[d] && c.rotation[d] !== c.assignedEmployeeId }; });
}
const nextOn = (s: GameData, wd: number): number => { let d = s.day; while (((d % 7) + 7) % 7 !== wd) d++; return d; };
/** Person für einen Wochentag setzen (`null` = zurück zur Stammkraft). */
export function setRotation(s: GameData, contractId: string, weekday: number, empId: string | null): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  const why = canRotate(c); if (why) return bad(why);
  if (!c.scheduledDays.includes(weekday)) return bad('An diesem Wochentag ist kein Einsatz geplant.');
  if (empId === null || empId === c.assignedEmployeeId) { if (c.rotation) { delete c.rotation[weekday]; if (!Object.keys(c.rotation).length) delete c.rotation; } return { ok: true, message: `${WD[weekday]}: wieder die Stammkraft.` }; }
  const cand = candidatesFor(s, contractId, nextOn(s, weekday)).find((x) => x.emp.id === empId); if (!cand) return bad('Person nicht gefunden.');
  if (cand.err) return bad(cand.err);
  const next = { ...(c.rotation ?? {}), [weekday]: empId };
  const days = c.scheduledDays.filter((d) => (next[d] || c.assignedEmployeeId) === empId);
  const s2 = { ...s, contracts: s.contracts.filter((x) => x.id !== c.id) } as GameData;
  const err = validateAssignment(s2, c.offer, { employeeId: empId, machineId: c.assignedMachineId, brandId: c.selectedBrand, pricingPackage: c.pricingPackage, scheduledDays: days });
  if (err) return bad(err);
  c.rotation = next;
  return { ok: true, message: `${WD[weekday]}: ${cand.emp.name} übernimmt (Rotation, jede Woche).` };
}
export function clearRotation(s: GameData, contractId: string): R {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return bad('Vertrag nicht gefunden.');
  delete c.rotation; return { ok: true, message: 'Eine Stammkraft für alle Tage.' };
}

// ---------- Vertretungs-Risiko (kompakt) ----------
export interface SubRisk { level: 'OK' | 'WARN' | 'BLOCK'; notes: string[] }
/** Risiken, wenn `emp` an `day` bei `c` einspringt: Zertifikate, Eignung, Minijob-Grenze (603 €), Erschöpfung. */
export function subRisk(s: GameData, c: ActiveContract, emp: Employee, day: number): SubRisk {
  const notes: string[] = []; let level: SubRisk['level'] = 'OK'; const up = (l: SubRisk['level']) => { if (l === 'BLOCK' || (l === 'WARN' && level === 'OK')) level = l; };
  const o = c.offer;
  if (o.requiresRki && !emp.certificates.includes('RKI')) { notes.push('RKI-Zertifikat fehlt'); up('BLOCK'); }
  if (o.requiresHeightCert && !emp.certificates.includes('HOEHENARBEIT')) { notes.push('Höhenschein fehlt'); up('BLOCK'); }
  const fit = fitFor(s, emp, o, { contractId: c.id });
  if (fit.blocked) { notes.push(fit.warns[0] ?? 'Nicht geeignet'); up('BLOCK'); } else if (fit.score < 45) { notes.push(`Eignung niedrig (${Math.round(fit.score)})`); up('WARN'); } else if (fit.warns.length) { notes.push(fit.warns[0]); up('WARN'); }
  if (emp.employmentType === 'MINIJOB') {
    const pay = estimateFor(s, c, emp, 1) * emp.hourlyGross; const base = Math.max(emp.monthlyEarningsGross + (emp.monthlyBonus ?? 0), plannedMonthlyPay(s, emp) + (emp.monthlyBonus ?? 0));
    const after = base + pay; const left = Math.round(MINIJOB_LIMIT - after);
    if (after > MINIJOB_LIMIT) { notes.push(`Minijob-Grenze ${MINIJOB_LIMIT} € überschritten (${-left} € zu viel)`); up('WARN'); } else if (after >= MINIJOB_LIMIT * 0.85) { notes.push(`Minijob: nur noch ${left} € Spielraum`); up('WARN'); }
  }
  if (emp.exhaustion >= 70) { notes.push(`erschöpft (${Math.round(emp.exhaustion)} %)`); up('WARN'); }
  const other = workerOn(s, c, day); if (other && other.id === emp.id) notes.push('ist bereits Stammkraft an diesem Tag');
  return { level, notes };
}
