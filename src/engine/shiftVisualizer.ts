/**
 * Schicht-Visualisierung: zeigt je Einsatz die Räume des gemeinsamen Raum-Modells (`roomModel.ts`).
 * Die Prognose (Qualität ohne Zwischenfall) nutzt dieselbe Formel wie `runVisit`; zusätzlich je Raum das Risiko
 * für Oberflächenschaden/Kreuzkontamination. Ohne Zufallseinfluss und ohne Zwischenfall ist Prognose = Ergebnis.
 */
import { gearProfile, gearLackFor, withGearLack } from './gear';
import { needsPsa } from './loadout';
import type { ActiveContract, ClothColor, LiveShiftPreview, ObjectRoom } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { SHIFTS, baseQuality, traitMod, travelMinutes, visitBudgetHours, visitHours, visitInputs, weekday } from './simulation';
import { hoursFactor } from './gear';
import { seasonFx } from './season';
import { skillFx } from './skills';
import { torchDue, torchObject } from './torch';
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
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const district = s.setup?.districts.find((d) => d.id === o.districtId)?.name ?? '–';
  const partner = c.subcontractedToPartner || !emp;
  // v1.29: gleiche Vorbereitung wie runVisit (Gerät-Konflikt, Fach-Chemie, Gepäck, Fehlteile); Zufall (Schlüssel vergessen) nicht prognostizierbar
  const tourVeh0 = groupTours(s).find((g) => g.tour.order.some((x) => x.id === c.id))?.vehicle ?? null;
  const busy = new Set<string>();
  for (const prev of contractsInCurrentShift(s)) {
    if (prev.id === c.id) break;
    const pe = s.employees.find((e) => e.id === prev.assignedEmployeeId);
    if (!pe || prev.subcontractedToPartner || !prev.assignedMachineId) continue;
    const pm = s.machines.find((m) => m.id === prev.assignedMachineId);
    if (pm && !pm.brokenDown && !busy.has(pm.id)) busy.add(pm.id);
  }
  const parallel = contractsInCurrentShift(s).filter((x) => !x.subcontractedToPartner && !!x.assignedEmployeeId);
  const lack = !partner ? gearLackFor(s, c, parallel, needsPsa) : new Set<never>(); const sv = withGearLack(s, lack); // v1.30: wie runVisit
  const inp = !partner && emp ? visitInputs(s, c, emp, { busy, veh: tourVeh0 }) : null;
  const machine = inp ? inp.machine : c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId && !m.brokenDown) : undefined;
  const need = inp ? inp.need : 0;
  const stock = inp ? inp.have : 0;
  const chemShare = need > 0 ? Math.min(1, Math.min(stock, need * (inp?.gear.chemShare ?? 1)) / need) : 1;
  let hours = partner || !emp || !inp ? c.estimatedHoursPerVisit : visitHours(sv, o, emp, machine, brand);
  if (!partner && inp) hours = Math.round((hours * (1 + (1 - hoursFactor(sv, o.serviceType)) * inp.gearShare) + inp.gearHours + liveHours(c) + microHours(c, hours)) * 10) / 10;
  if (!partner && need > 0 && chemShare < 1) hours = Math.round(hours * (1 + 0.3 * (1 - chemShare)) * 10) / 10; // wie in runVisit
  const travel = travelMinutes(s, o.districtId);
  const budgetHours = emp && !partner ? visitBudgetHours(s, c, emp) : hours;
  const total = Math.round(Math.min(hours, partner ? hours : budgetHours) * 60 + travel);
  const chemPenalty = partner || need <= 0 ? 0 : 30 * (1 - chemShare);
  const evals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp: partner ? undefined : emp, crossMult: gearProfile(sv).crossMult * (inp ? inp.fx.cross : 1), order: effOrder(c) });
  if (inp) for (const re of evals) { if (inp.gear.clothsMissing.includes(re.color)) { re.crossChance = Math.max(re.crossChance, 0.35); re.qAdj -= 5; } if (inp.gearDamage > 0 && re.damageChance >= 0) re.damageChance += inp.gearDamage; }
  applyMicro(evals, c); // v1.28
  const base = emp && !partner ? baseQuality(sv, o, emp, brand, traitMod(emp, o.requiredShift).q) : 60;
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
  const tourVeh = tourVeh0;
  const kitF = partner ? 1 : kitFatigue(s, machine?.id ?? c.assignedMachineId ?? undefined, tourVeh?.id);
  const kitW = partner ? 1 : kitWear(s, machine?.id ?? c.assignedMachineId ?? undefined, tourVeh?.id);
  return {
    gearLack: [...lack] as string[], torchObject: torchObject(o), torchToday: !partner && torchDue(c, s.day, s.shift), microFatigueMult: partner ? 1 : microFatigue(c), kitFatigueMult: kitF, kitWearMult: kitW,
    contractId: c.id, contractTitle: o.title, clientName: o.clientName, districtName: district, employeeName: c.subcontractedToPartner ? 'Subunternehmer' : emp?.name ?? 'kein Mitarbeiter',
    hasChemieSkeptiker: !!emp?.traits.includes('CHEMIESKEPTIKER'), brandName: brand?.name ?? c.selectedBrand, phGroup: c.selectedPh, totalMinutesBudget: total, forecastQuality: forecast, rooms,
    neededHours: hours, budgetHours, missedMinutes: plan.missedMinutes, complaintRiskPct: Math.round(plan.complaintRisk * 100),
  };
}

export const buildShiftPreviews = (s: GameData): LiveShiftPreview[] => contractsInCurrentShift(s).map((c) => buildShiftPreview(s, c));
/** v1.31: Vorschau für den ganzen restlichen Tag (alle noch offenen internen Slots nacheinander). */
export const buildDayPreviews = (s: GameData): LiveShiftPreview[] => SHIFTS.slice(SHIFTS.indexOf(s.shift)).flatMap((sh) => buildShiftPreviews(sh === s.shift ? s : { ...s, shift: sh }));
export const roomMinutes = (r: ObjectRoom): number => r.minutes ?? 5;
