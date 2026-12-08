/**
 * Schicht-Visualisierung: zeigt je Einsatz die Räume des gemeinsamen Raum-Modells (`roomModel.ts`).
 * Die Prognose (Qualität ohne Zwischenfall) nutzt dieselbe Formel wie `runVisit`; zusätzlich je Raum das Risiko
 * für Oberflächenschaden/Kreuzkontamination. Ohne Zufallseinfluss und ohne Zwischenfall ist Prognose = Ergebnis.
 */
import type { ActiveContract, ClothColor, LiveShiftPreview, ObjectRoom } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { baseQuality, chemLitersNeeded, estimateHours, traitMod, travelMinutes, weekday } from './simulation';
import { evaluateRooms, overallQuality } from './roomModel';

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
  const hours = partner ? c.estimatedHoursPerVisit : estimateHours(o, emp, machine);
  const travel = travelMinutes(s, o.districtId);
  const total = Math.round(hours * 60 + travel);
  const need = chemLitersNeeded(s, o, c.selectedBrand);
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 0;
  const chemPenalty = partner || need <= 0 ? 0 : 30 * (1 - Math.min(1, stock / need));
  const evals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp: partner ? undefined : emp });
  const base = emp && !partner ? baseQuality(s, o, emp, brand, traitMod(emp, o.requiredShift).q) : 60;
  const rooms: ObjectRoom[] = evals.map((re, i) => {
    const flag = chemPenalty > 0 && !re.flag ? 'Chemie reicht nicht' : re.flag;
    const risk = 1 - (1 - re.damageChance) * (1 - re.crossChance);
    return {
      id: `${c.id}_r${i}`, name: re.name, areaM2: Math.round(o.areaM2 * re.share), surface: re.surface, clothColor: re.color, progress: 0,
      quality: Math.round(Math.min(100, Math.max(5, base + re.qAdj - chemPenalty))), status: 'PENDING', warningFlag: flag,
      minutes: Math.max(1, Math.round(hours * 60 * re.share)), riskPct: Math.round(risk * 100),
    };
  });
  const forecast = overallQuality(evals.map((re, i) => ({ share: re.share, quality: rooms[i].quality })));
  return {
    contractId: c.id, contractTitle: o.title, clientName: o.clientName, districtName: district, employeeName: c.subcontractedToPartner ? 'Subunternehmer' : emp?.name ?? 'kein Mitarbeiter',
    hasChemieSkeptiker: !!emp?.traits.includes('CHEMIESKEPTIKER'), brandName: brand?.name ?? c.selectedBrand, phGroup: c.selectedPh, totalMinutesBudget: total, forecastQuality: forecast, rooms,
  };
}

export const buildShiftPreviews = (s: GameData): LiveShiftPreview[] => contractsInCurrentShift(s).map((c) => buildShiftPreview(s, c));
export const roomMinutes = (r: ObjectRoom): number => r.minutes ?? 5;
