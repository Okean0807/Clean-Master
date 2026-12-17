/** v1.51: Kundenbindung als Prozess – erst Kündigungsgefahr mit Frist und Rettungsoptionen, erst bei Ignorieren die Kündigung. */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { clamp } from './rng';
import { iso } from './dynamics';
import { spendArea, areaCheck } from './spend';

export const CHURN = { warnBelow: 38, saveAt: 52, days: 10, endNotice: 7 } as const;
export type RescueId = 'REDO' | 'GESTURE' | 'FOCUS';
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const regular = (c: ActiveContract) => c.offer.frequencyPerWeek > 0 && !c.ending && !c.subcontractedToPartner;

export interface RescueOpt { id: RescueId; label: string; hint: string; cost: number; chance: number; gain: number }
export function rescueOptions(s: GameData, c: ActiveContract): RescueOpt[] {
  const visit = Math.round(c.agreedHourlyRateNet * c.estimatedHoursPerVisit);
  return [
    { id: 'REDO', label: 'Nacharbeit anbieten', hint: 'Kostenlose Nachreinigung der Beanstandungen.', cost: Math.round(visit * 0.7), chance: 0.75, gain: 14 },
    { id: 'GESTURE', label: 'Loyalitätsgeste (Gutschrift)', hint: 'Gutschrift auf die nächste Rechnung – sicher, aber teurer.', cost: Math.round(visit * 1.5), chance: 1, gain: 10 },
    { id: 'FOCUS', label: 'Qualität nächster Einsatz', hint: 'Du sicherst persönliche Aufmerksamkeit zu (kostet Kraft, kein Geld).', cost: 0, chance: 0.6, gain: 6 },
  ];
}
export const churnDaysLeft = (s: GameData, c: ActiveContract) => Math.max(0, (c.churn?.expiresDay ?? s.day) - s.day);
/** Rettungsversuch (rein auf Klon aufzurufen). */
export function rescueContract(s: GameData, contractId: string, id: RescueId): { ok: boolean; message: string } {
  const c = s.contracts.find((x) => x.id === contractId); if (!c?.churn) return { ok: false, message: 'Hier droht keine Kündigung.' };
  const o = rescueOptions(s, c).find((x) => x.id === id)!; if (c.churn.tries >= 2) return { ok: false, message: 'Mehr als zwei Rettungsversuche bringen nichts.' };
  if (o.cost > 0) { const g = areaCheck(s, o.cost); if (g) return { ok: false, message: g }; spendArea(s, o.cost, 'EVENTS', `Kundenrettung ${c.offer.clientName}: ${o.label}`); }
  else { const f = s.employees.find((e) => e.employmentType === 'INHABER'); if (f) f.exhaustion = clamp(f.exhaustion + 10, 0, 100); }
  c.churn.tries += 1; const win = iso(`rescue|${c.id}|${s.day}|${c.churn.tries}`) < o.chance;
  if (win) { c.satisfaction = clamp(c.satisfaction + o.gain, 0, 100); c.clientLoyalty = clamp(c.clientLoyalty + (id === 'GESTURE' ? 8 : 3), 0, 100); } else c.satisfaction = clamp(c.satisfaction + 2, 0, 100);
  if (c.satisfaction >= CHURN.saveAt) { c.churn = undefined; return { ok: true, message: `${c.offer.clientName} bleibt – die Beziehung ist gerettet.` }; }
  return { ok: true, message: win ? `${c.offer.clientName}: Zufriedenheit steigt auf ${Math.round(c.satisfaction)} % – noch nicht sicher, Frist läuft.` : `${c.offer.clientName} ist nicht überzeugt (Zufriedenheit ${Math.round(c.satisfaction)} %).` };
}
/** Täglich: Warnung → Frist → Kündigung. */
export function churnTick(s: GameData, log: Log): void {
  for (const c of s.contracts) {
    if (!regular(c)) { if (c.churn && c.ending) c.churn = undefined; continue; }
    if (c.churn) {
      if (c.satisfaction >= CHURN.saveAt) { c.churn = undefined; log('SUCCESS', `✅ ${c.offer.clientName}: die Stimmung hat sich erholt – Kündigungsgefahr gebannt.`); }
      else if (s.day >= c.churn.expiresDay) { c.churn = undefined; c.ending = true; c.endDay = s.day + CHURN.endNotice; log('DANGER', `🚪 ${c.offer.clientName} kündigt den Vertrag (Frist ungenutzt). Ende in ${CHURN.endNotice} Tagen.`); }
    } else if (c.satisfaction < CHURN.warnBelow && c.weeksActive >= 2) {
      c.churn = { since: s.day, expiresDay: s.day + CHURN.days, tries: 0 };
      log('WARNING', `⚠ ${c.offer.clientName} ist unzufrieden (${Math.round(c.satisfaction)} %) – Kündigungsgefahr! Du hast ${CHURN.days} Tage Zeit, den Vertrag zu retten (Kunden-Tab).`);
    }
  }
}
