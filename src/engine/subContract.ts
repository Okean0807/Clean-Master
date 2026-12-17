import type { GameData } from '../types/state';
import { liveCompetitors } from './competitors';
import { firmSubCut } from './simulation';

/** v1.53.1: Subunternehmer-Rahmenvertrag – Partner sind erst nach Unterschrift wählbar. */
export const subContractIds = (s: Pick<GameData, 'subContracts'>): string[] => s.subContracts ?? [];
export const hasSubContract = (s: Pick<GameData, 'subContracts'>, firmId: string): boolean => subContractIds(s).includes(firmId);

/** Alle möglichen Partner (Firmen, die als Subunternehmer arbeiten) mit Vertragsstatus. */
export function subPartners(s: GameData): { id: string; name: string; cut: number; signed: boolean }[] {
  return liveCompetitors(s).filter((f) => f.canActAsSubcontractor && !f.acquiredBy).map((f) => ({ id: f.id, name: f.name, cut: firmSubCut(s, f.id), signed: hasSubContract(s, f.id) }));
}

/** Unterzeichnet den Rahmenvertrag (kostenlos, jederzeit kündbar). Rein: mutiert nur den übergebenen Klon. */
export function signSubContract(s: GameData, firmId: string): { ok: boolean; message: string } {
  const f = liveCompetitors(s).find((x) => x.id === firmId);
  if (!f || !f.canActAsSubcontractor || f.acquiredBy) return { ok: false, message: 'Dieser Betrieb arbeitet nicht als Subunternehmer.' };
  if (hasSubContract(s, firmId)) return { ok: false, message: 'Mit diesem Partner besteht schon ein Vertrag.' };
  s.subContracts = [...subContractIds(s), firmId];
  return { ok: true, message: `Subunternehmer-Rahmenvertrag mit ${f.name} unterzeichnet – Partner jetzt im Angebot wählbar.` };
}

/** Kündigung: nur ohne laufende Aufträge beim Partner. */
export function cancelSubContract(s: GameData, firmId: string): { ok: boolean; message: string } {
  if (!hasSubContract(s, firmId)) return { ok: false, message: 'Kein Vertrag vorhanden.' };
  if (s.contracts.some((c) => c.subcontractedToPartner && c.partnerId === firmId)) return { ok: false, message: 'Es laufen noch Aufträge über diesen Partner.' };
  s.subContracts = subContractIds(s).filter((x) => x !== firmId);
  return { ok: true, message: 'Rahmenvertrag gekündigt.' };
}
