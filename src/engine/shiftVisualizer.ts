/**
 * Schicht-Visualisierung: zeigt je Einsatz die Räume des gemeinsamen Raum-Modells (`roomModel.ts`).
 * Die Prognose (Qualität ohne Zwischenfall) nutzt dieselbe Formel wie `runVisit`; zusätzlich je Raum das Risiko
 * für Oberflächenschaden/Kreuzkontamination. Ohne Zufallseinfluss und ohne Zwischenfall ist Prognose = Ergebnis.
 */
import { visitPay } from './laborMarket';
import { distOf } from './cityBind';
import { plannedId } from './rotationCore';
import { activeSwap } from './crew';
import { oneOffReady } from './planDue';
import { gearProfile, gearLackFor, withGearLack, wearGear, wornCats } from './gear';
import { needsPsa, holderKey, consume } from './loadout';
import { smallManual, consumeCarriedSup, roofKey } from './carLoad';
import { hasCert, trainingOf } from './training';
import { absentOf, ABSENCE_LABEL } from './absence';
import { cloneData } from './clone';
import { objBorrow, objSettle } from './objektlager';
import type { ActiveContract, ClothColor, LiveShiftPreview, ObjectRoom } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { crewPlan, unavailableWhy } from './crewVisit';
import { SHIFTS, setupHoursOf, baseQuality, traitMod, travelMinutes, visitBudgetHours, visitHours, visitInputs, weekday } from './simulation';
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
  return s.contracts.filter((c) => c.offer.requiredShift === s.shift && (c.offer.frequencyPerWeek === 0 ? oneOffReady(c, s.day) : c.scheduledDays.includes(weekday(s.day))));
}

/** `commit` (nur auf einem Klon!): wendet die deterministischen Folgen des Einsatzes an (Chemie, Erschöpfung, Inventarverschleiß, Gerätezustand als Erwartungswert, Gepäck) – Grundlage des sequentiellen Tagesprognose. */
export function buildShiftPreview(s: GameData, c: ActiveContract, commit = false): LiveShiftPreview {
  // v1.69.0: Objektlager wie in runVisit berücksichtigen (ohne Objektlager unverändert); Ansicht ohne `commit` arbeitet auf einem Klon
  if (!s.objectStock?.[c.id]) return buildShiftPreviewCore(s, c, commit);
  if (commit) { const bw = objBorrow(s, c.id); try { return buildShiftPreviewCore(s, c, commit); } finally { objSettle(s, bw); } }
  const d = cloneData(s); objBorrow(d, c.id); return buildShiftPreviewCore(d, d.contracts.find((x) => x.id === c.id) ?? c, false);
}
function buildShiftPreviewCore(s: GameData, c: ActiveContract, commit: boolean): LiveShiftPreview {
  const o = c.offer;
  const emp = activeSwap(s, c) ?? s.employees.find((e) => e.id === plannedId(c, s.day)) ?? s.employees.find((e) => e.id === c.assignedEmployeeId);
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const district = distOf(s.setup, o.districtId)?.name ?? '–';
  const partner = c.subcontractedToPartner || !emp;
  // v1.33: Ausfallgründe wie im Schichtlauf (deterministisch): Kurs, Abwesenheit, Erschöpfung ≥ 95 → Einsatz fällt aus
  const outage = !partner && emp ? (c.skipDay === s.day ? 'abgesagt' : trainingOf(s, emp.id, s.day) ? 'im Kurs' : absentOf(emp, s.day) ? ABSENCE_LABEL[absentOf(emp, s.day)!] : emp.exhaustion >= 95 ? 'erschöpft (meldet sich krank)' : undefined) : undefined;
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
  // v1.34: Personen, die in dieser Schicht schon arbeiten (inkl. Crew-Mitglieder früherer Einsätze) – wie `busy` in executeShift
  const grpsAll = groupTours(s); const legH = (x: ActiveContract) => { const g = grpsAll.find((q) => q.tour.order.some((y) => y.id === x.id)); return (g ? g.tour.legs[g.tour.order.findIndex((y) => y.id === x.id)] : travelMinutes(s, x.offer.districtId)) / 60; };
  const busyEmp = new Set<string>();
  for (const prev of grpsAll.flatMap((g) => g.tour.order)) { // Reihenfolge wie in executeShift (Touren je Fahrzeug/Crew)
    if (prev.id === c.id) break; const pe = s.employees.find((e) => e.id === prev.assignedEmployeeId); if (!pe || prev.subcontractedToPartner || unavailableWhy(s, pe, new Set()) || busyEmp.has(pe.id)) continue;
    busyEmp.add(pe.id); const pb = CHEMICAL_BY_ID[prev.selectedBrand]; const pp = crewPlan(s, prev, pe, busyEmp, (e) => visitHours(s, prev.offer, e, undefined, pb), legH(prev), setupHoursOf(prev.offer, s.machines.find((m) => m.id === prev.assignedMachineId && !m.brokenDown))); if (pp && pp.members.length > 1) pp.members.forEach((m) => busyEmp.add(m.id));
  }
  const parallel = contractsInCurrentShift(s).filter((x) => !x.subcontractedToPartner && !!x.assignedEmployeeId);
  const lack = !partner ? gearLackFor(s, c, parallel, needsPsa) : new Set<never>(); if (!partner) for (const k of wornCats(s, tourVeh0?.id)) (lack as Set<string>).add(k); const sv = withGearLack(s, lack); // v1.30: wie runVisit
  const inp = !partner && emp ? visitInputs(s, c, emp, { busy, veh: tourVeh0 }) : null;
  const machine = inp ? inp.machine : c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId && !m.brokenDown) : undefined;
  const need = inp ? inp.need : 0;
  const stock = inp ? inp.have : 0;
  const chemShare = need > 0 ? Math.min(1, Math.min(stock, need * (inp?.gear.chemShare ?? 1)) / need) : 1;
  let hours = partner || !emp || !inp ? c.estimatedHoursPerVisit : visitHours(sv, o, emp, machine, brand);
  if (!partner && inp) hours = Math.round((hours * (1 + (1 - hoursFactor(sv, o.serviceType)) * inp.gearShare) + inp.gearHours + liveHours(c) + microHours(c, hours)) * 10) / 10;
  const setupH = setupHoursOf(o, machine);
  const cp = !partner && emp ? crewPlan(s, c, emp, busyEmp, (e) => visitHours(s, o, e, undefined, brand), legH(c), setupH) : null; const team = cp && cp.members.length > 1 ? cp : null;
  if (team) hours = Math.round(hours * team.factor * 10) / 10; // v1.34: Crew-Einsatz (wie runVisit)
  if (!partner && need > 0 && chemShare < 1) hours = Math.round(hours * (1 + 0.3 * (1 - chemShare)) * 10) / 10; // wie in runVisit
  const grp = groupTours(s).find((g) => g.tour.order.some((x) => x.id === c.id)); const travel = grp ? grp.tour.legs[grp.tour.order.findIndex((x) => x.id === c.id)] : travelMinutes(s, o.districtId); // v1.33: Tour-Fahrzeit wie in runVisit (inkl. Organisationstalent)
  const budgetHours = emp && !partner ? (team ? Math.round(visitBudgetHours(s, c, emp) * team.factor * 10) / 10 : visitBudgetHours(s, c, emp)) : hours;
  const total = Math.round(Math.min(hours, partner ? hours : budgetHours) * 60 + travel);
  const chemPenalty = partner || need <= 0 ? 0 : 30 * (1 - chemShare);
  const evals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp: partner ? undefined : emp, crossMult: gearProfile(sv).crossMult * (inp ? inp.fx.cross : 1), order: effOrder(c) });
  if (inp) for (const re of evals) { if (inp.gear.clothsMissing.includes(re.color)) { re.crossChance = Math.max(re.crossChance, 0.35); re.qAdj -= 5; } if (inp.gearDamage > 0 && re.damageChance >= 0) re.damageChance += inp.gearDamage; }
  applyMicro(evals, c); // v1.28
  const base = emp && !partner ? baseQuality(sv, o, emp, brand, traitMod(emp, o.requiredShift).q) + (inp?.compat.q ?? 0) + (inp?.sup.q ?? 0) : 60;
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
  if (commit && inp && emp && !partner && !outage) { // v1.33: Folgen für die nachfolgenden Einsätze desselben Tages (wie runVisit)
    const worked = Math.round((hours - plan.missedMinutes / 60) * 10) / 10; const tv = tourVeh0;
    const stk = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh); const used = Math.min(inp.have, need * inp.gear.chemShare);
    if (stk) stk.litersRemaining = Math.round((inp.have - used) * 100) / 100;
    const fatBase = (1 - (1 - gearProfile(sv).fatigueMult) * (1 - inp.gearShare)) * kitF * microFatigue(c) * seasonFx(s, o.serviceType).fatigue;
    for (const m of team ? team.members : [emp]) { // v1.34: jede Person (Erschöpfung, Stunden, Lohn – damit Minijob-Prüfung/Folgeeinsätze stimmen)
      m.exhaustion = Math.min(100, Math.max(0, m.exhaustion + worked * 4 * fatBase * (m.id === emp.id ? inp.fx.fatigue : skillFx(s, m, o).fatigue) - (m.traits.includes('STAHL_MAGEN') ? 1 : 0)));
      const ph = worked + travel / 60 + setupH; m.monthlyHoursWorked += ph; if (m.employmentType !== 'INHABER') { m.monthlyEarningsGross += ph * m.hourlyGross; if (o.tpl) m.monthlyEarningsGross += visitPay(s, o, m, worked, ph, s.day).euro; } m.shiftsWorked += 1; // v1.56: RTV-Zuschläge wie im Ergebnis
    }
    if (machine) { const m = s.machines.find((x) => x.id === machine.id); if (m) m.condition = Math.max(0, Math.round((m.condition - 2.25 * (emp.traits.includes('MASCHINEN_FLUESSTERER') ? 0.5 : emp.traits.includes('TECHNIK_MUFFEL') ? 1.5 : 1) * (hasCert(emp, 'MASCHINEN') ? 0.7 : 1) * kitW) * 10) / 10); }
    wearGear(s, inp.needs.colors, needsPsa(c), o.serviceType === 'GLAS' || o.serviceType === 'FASSADE_SOLAR', [...inp.gear.gearMissing, ...lack], tourVeh0?.id, o.serviceType);
    if (inp.manual) { const fromBody = Math.min(used, inp.body.filter((x) => x.kind === 'CHEM' && x.ref === inp.needs.chemRef).reduce((a, x) => a + x.qty, 0)); s.loadouts[holderKey('emp', emp.id)] = consume(inp.body, inp.needs, { chem: fromBody }); if (tv) s.loadouts[holderKey('veh', tv.id)] = consume(s.loadouts[holderKey('veh', tv.id)] ?? [], { ...inp.needs, colors: [] }, { chem: used - fromBody }); }
    if (inp.manual && smallManual(s)) consumeCarriedSup(s, holderKey('emp', emp.id), tv ? [holderKey('veh', tv.id), roofKey(tv.id)] : [], inp.sup.use);
  }
  return {
    crew: team ? { members: team.members.map((m) => { const w = Math.round((hours - plan.missedMinutes / 60) * 10) / 10; return { name: m.name, hours: w, wage: m.employmentType === 'INHABER' ? 0 : Math.round((w + legH(c) + setupH) * m.hourlyGross * 100) / 100 }; }), coord: team.coord, excluded: team.excluded.map((x) => ({ name: x.emp.name, why: x.why })) } : undefined,
    outage, gearWorn: partner ? [] : wornCats(s, tourVeh0?.id) as string[], gearLack: [...lack].filter((k) => partner || !wornCats(s, tourVeh0?.id).includes(k as never)) as string[], torchObject: torchObject(o), torchToday: !partner && torchDue(c, s.day, s.shift), microFatigueMult: partner ? 1 : microFatigue(c), kitFatigueMult: kitF, kitWearMult: kitW,
    contractId: c.id, contractTitle: o.title, clientName: o.clientName, districtName: district, employeeName: c.subcontractedToPartner ? 'Subunternehmer' : emp?.name ?? 'kein Mitarbeiter',
    hasChemieSkeptiker: !!emp?.traits.includes('CHEMIESKEPTIKER'), brandName: brand?.name ?? c.selectedBrand, phGroup: c.selectedPh, totalMinutesBudget: total, forecastQuality: forecast, rooms,
    neededHours: hours, budgetHours, missedMinutes: plan.missedMinutes, complaintRiskPct: Math.round(plan.complaintRisk * 100),
  };
}

export const buildShiftPreviews = (s: GameData): LiveShiftPreview[] => contractsInCurrentShift(s).map((c) => buildShiftPreview(s, c));
/** v1.31: Vorschau für den ganzen restlichen Tag (alle noch offenen internen Slots nacheinander). */
export function buildDayPreviews(s: GameData): LiveShiftPreview[] {
  const cur = cloneData(s); const out: LiveShiftPreview[] = [];
  for (const sh of SHIFTS.slice(SHIFTS.indexOf(s.shift))) {
    cur.shift = sh;
    for (const c of contractsInCurrentShift(cur)) out.push(buildShiftPreview(cur, c, true));
  }
  return out;
}
export const roomMinutes = (r: ObjectRoom): number => r.minutes ?? 5;
