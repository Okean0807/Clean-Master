/**
 * v1.28 Taschenlampen-Kontrolle: anspruchsvolle Objekte lassen gelegentlich streng abnehmen (Ecken, Sockelleisten, Sanitär, Fugen).
 * Alles deterministisch über `iso(seed)` – der Spiel-RNG bleibt unberührt.
 * Bestanden: Ruf +0,9, Zufriedenheit +8, Treue +8. Durchgefallen: Zufriedenheit −16, Treue −10, Ruf −0,6, Beschwerde sehr wahrscheinlich.
 */
import { clientKey } from '../data/brandNames';
import { nudgeSeg } from './reputation2';
import { teamFx } from './teams';
import type { ActiveContract, JobOffer } from '../types/game';
import type { GameData } from '../types/state';
import type { RoomResult } from './roomModel';
import { iso } from './dynamics';

export const TORCH = { objectShare: 0.3, perVisit: 0.22, minRoom: 62, passRep: 0.3, passSat: 8, passLoyal: 8, failSat: 16, failLoyal: 10, failRep: 0.6, failComplaint: 0.6 };
/** Ist das Objekt „fordernd“ (kann mit Taschenlampe geprüft werden)? */
export function torchObject(o: Pick<JobOffer, 'clientName' | 'segment' | 'serviceType'>): boolean {
  const base = o.serviceType === 'PRAXIS_RKI' || o.segment === 'GROSSKONZERN' ? 0.55 : o.segment === 'PRIVAT' ? 0.1 : TORCH.objectShare;
  return iso(`${clientKey(o.clientName)}:TORCH`) < base;
}
export const torchDue = (c: Pick<ActiveContract, 'id' | 'offer'>, day: number, shift: string): boolean => torchObject(c.offer) && iso(`${c.id}:${day}:${shift}:torch`) < TORCH.perVisit;

export interface TorchResult { pass: boolean; weak: string[] }
export function torchCheck(rooms: RoomResult[], bonus = 0): TorchResult {
  const weak = rooms.filter((r) => r.skipped || r.damaged || r.crossContaminated || r.quality < TORCH.minRoom - bonus).map((r) => r.name);
  return { pass: weak.length === 0, weak };
}
/** Wendet das Ergebnis an (mutiert `s`/`c`). Gibt `null` zurück, wenn keine Kontrolle stattfindet. */
export function torchApply(s: GameData, c: ActiveContract, rooms: RoomResult[], complaint: (rr: () => number, cause: string) => void, log: (type: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void): TorchResult | null {
  if (!torchDue(c, s.day, s.shift)) return null;
  const exec = s.employees.find((e) => e.id === c.assignedEmployeeId); const res = torchCheck(rooms, exec ? teamFx(s, exec).torch : 0); const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  c.torch = { pass: (c.torch?.pass ?? 0) + (res.pass ? 1 : 0), fail: (c.torch?.fail ?? 0) + (res.pass ? 0 : 1), lastDay: s.day };
  if (res.pass) { nudgeSeg(s, c.offer.segment, 0.4); s.reputation = clamp(s.reputation + TORCH.passRep, 0, 100); c.satisfaction = Math.round(clamp(c.satisfaction + TORCH.passSat, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty + TORCH.passLoyal, 0, 100); log('SUCCESS', `🔦 ${c.offer.clientName}: Taschenlampen-Kontrolle bestanden – Ruf +${TORCH.passRep}, Vertrauen steigt.`); }
  else {
    nudgeSeg(s, c.offer.segment, -TORCH.failRep * 2); s.reputation = clamp(s.reputation - TORCH.failRep, 0, 100); c.satisfaction = Math.round(clamp(c.satisfaction - TORCH.failSat, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty - TORCH.failLoyal, 0, 100);
    log('DANGER', `🔦 ${c.offer.clientName}: Taschenlampen-Kontrolle durchgefallen (${res.weak.slice(0, 3).join(', ')}) – Zufriedenheit −${TORCH.failSat}.`);
    let i = 0; const rr = () => iso(`${c.id}:${s.day}:${s.shift}:tc${i++}`);
    if (rr() < TORCH.failComplaint) complaint(rr, `Taschenlampen-Kontrolle: ${res.weak[0] ?? 'Detailmängel'}`);
  }
  return res;
}
