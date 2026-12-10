/**
 * Schicht-Visualisierung: zeigt je Einsatz die Räume des gemeinsamen Raum-Modells (`roomModel.ts`).
 * Die Prognose (Qualität ohne Zwischenfall) nutzt dieselbe Formel wie `runVisit`; zusätzlich je Raum das Risiko
 * für Oberflächenschaden/Kreuzkontamination. Ohne Zufallseinfluss und ohne Zwischenfall ist Prognose = Ergebnis.
 */
import { gearProfile } from './gear';
import type { ActiveContract, ClothColor, LiveShiftPreview, ObjectRoom } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { baseQuality, chemLitersNeeded, traitMod, travelMinutes, visitBudgetHours, visitHours, weekday } from './simulation';
import { seasonFx } from './season';
import { skillFx } from './skills';
import { torchObject } from './torch';
import { kitFatigue, kitWear } from './kits';
import { applyMicro, microFatigue, microHours } from './micro';
import { groupTours } from './routing';
import { TIME, effOrder, liveHours, evaluateRooms, overallQuality, planRoomTimes } from './roomModel';

export const CLOTH: Record<ClothColor, { label: string; area: string; css: string }> = {
  ROT: { label: 'Rot', area: 'WC / Urinal', css: 'bg-rose-500' },
  GELB: { label: 'Gelb', area: 'Waschbecken / Dusche', css: 'bg-yellow-400' },
  BLAU: { label: 'Blau', area: 'Büro / Flur / Glas', css: 'bg-sky-500' },
  GRUEN: { label: 'Grün', area: 'Küche / Lebensmittel', css: 'bg-emerald-500' },
};

/** Welche Verträge laufen in der aktuellen Schicht? (spiegelt die Auswahl in `executeShift`) */
export function contractsInCurrentShift(s: GameData): ActiveContract[] {
  return s.contracts.filter((c) => c.offer.requiredShift === s.shift && (c.offer.frequencyPerWeek === 0 || c.scheduledDays.includes(weekday(s.day))));
}

export function buildShiftPreview(s: GameData, c: ActiveContract): LiveShiftPreview {
  const o = c.offer;
  const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
  const machine = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId && !m.brokenDown) : undefined;
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const district = s.setup?.districts.find((d) => d.id === o.districtId)?.name ?? '–';
  const partner = c.subcontractedToPartner || !emp;
  const need = chemLitersNeeded(s, o, c.selectedBrand) * seasonFx(s, o.serviceType).chem; // wie in runVisit (Saison)
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 0;
  const chemShare = need > 0 ? Math.min(1, stock / need) : 1;
  let hours = partner || !emp ? c.estimatedHoursPerVisit : visitHours(s, o, emp, machine, brand);
  if (!partner) hours = Math.round((hours + liveHours(c) + microHours(c, hours)) * 10) / 10; // v1.21: Umdisponieren (vor Chemie-Zuschlag wie in runVisit)
  if (!partner && need > 0 && chemShare < 1) hours = Math.round(hours * (1 + 0.3 * (1 - chemShare)) * 10) / 10; // wie in runVisit
  const travel = travelMinutes(s, o.districtId);
  const budgetHours = emp && !partner ? visitBudgetHours(s, c, emp) : hours;
  const total = Math.round(Math.min(hours, partner ? hours : budgetHours) * 60 + travel);
  const chemPenalty = partner || need <= 0 ? 0 : 30 * (1 - Math.min(1, stock / need));
  const evals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp: partner ? undefined : emp, crossMult: gearProfile(s).crossMult * (partner ? 1 : skillFx(s, emp, o).cross), order: effOrder(c) });
  applyMicro(evals, c); // v1.28
  const base = emp && !partner ? baseQuality(s, o, emp, brand, traitMod(emp, o.requiredShift).q) : 60;
  const plan = partner ? planRoomTimes(evals, 0, 1) : planRoomTimes(evals, hours, budgetHours, !!effOrder(c)?.length);
  const rooms: ObjectRoom[] = evals.map((re, i) => {
    const skip = plan.skipped[i];
    const flag = skip ? 'Zeit reicht nicht – wird übersprungen' : chemPenalty > 0 && !re.flag ? 'Chemie reicht nicht' : re.flag;
    const risk = skip ? 0 : 1 - (1 - re.damageChance) * (1 - re.crossChance);
    return {
      id: `${c.id}_r${i}`, name: re.name, areaM2: Math.round(o.areaM2 * re.share), surface: re.surface, clothColor: re.color, progress: 0,
      quality: skip ? TIME.skippedQuality : Math.round(Math.min(100, Math.max(5, base + re.qAdj - chemPenalty))), status: skip ? 'SKIPPED_TIME_OUT' : 'PENDING', warningFlag: flag,
      minutes: skip ? 0 : plan.minutes[i], riskPct: Math.round(risk * 100),
    };
  });
  const forecast = overallQuality(evals.map((re, i) => ({ share: re.share, quality: rooms[i].quality })));
  // v1.27: Paket-Bonus (Kits) auf dem Tourfahrzeug – gleiche Quelle wie runVisit
  const tourVeh = groupTours(s).find((g) => g.tour.order.some((x) => x.id === c.id))?.vehicle ?? null;
  const kitF = partner ? 1 : kitFatigue(s, machine?.id ?? c.assignedMachineId ?? undefined, tourVeh?.id);
  const kitW = partner ? 1 : kitWear(s, machine?.id ?? c.assignedMachineId ?? undefined, tourVeh?.id);
  return {
    torchObject: torchObject(o), microFatigueMult: partner ? 1 : microFatigue(c), kitFatigueMult: kitF, kitWearMult: kitW,
    contractId: c.id, contractTitle: o.title, clientName: o.clientName, districtName: district, employeeName: c.subcontractedToPartner ? 'Subunternehmer' : emp?.name ?? 'kein Mitarbeiter',
    hasChemieSkeptiker: !!emp?.traits.includes('CHEMIESKEPTIKER'), brandName: brand?.name ?? c.selectedBrand, phGroup: c.selectedPh, totalMinutesBudget: total, forecastQuality: forecast, rooms,
    neededHours: hours, budgetHours, missedMinutes: plan.missedMinutes, complaintRiskPct: Math.round(plan.complaintRisk * 100),
  };
}

export const buildShiftPreviews = (s: GameData): LiveShiftPreview[] => contractsInCurrentShift(s).map((c) => buildShiftPreview(s, c));
export const roomMinutes = (r: ObjectRoom): number => r.minutes ?? 5;
