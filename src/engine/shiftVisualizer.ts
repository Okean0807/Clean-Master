/**
 * Schicht-Visualisierung: zerlegt jeden Einsatz der aktuellen Schicht in Räume mit 4-Farben-System
 * (ROT = WC/Urinal, GELB = Waschbecken/Duschen, BLAU = Büro/Flur/Glas, GRÜN = Küche/Lebensmittel)
 * und prognostiziert je Raum Qualität und Risiken (pH-Verträglichkeit, Lager, Gerät).
 * Rein und deterministisch (keine Zufallszahlen) – die echte Simulation läuft weiterhin in `advanceShift`.
 */
import type { ActiveContract, ClothColor, LiveShiftPreview, ObjectRoom, SurfaceType } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID, PH_COMPAT, SERVICES } from '../data/catalog';
import { chemLitersNeeded, estimateHours, travelMinutes, weekday } from './simulation';

export const CLOTH: Record<ClothColor, { label: string; area: string; css: string }> = {
  ROT: { label: 'Rot', area: 'WC / Urinal', css: 'bg-rose-500' },
  GELB: { label: 'Gelb', area: 'Waschbecken / Dusche', css: 'bg-yellow-400' },
  BLAU: { label: 'Blau', area: 'Büro / Flur / Glas', css: 'bg-sky-500' },
  GRUEN: { label: 'Grün', area: 'Küche / Lebensmittel', css: 'bg-emerald-500' },
};

interface RoomTpl { name: string; share: number; color: ClothColor; surface?: SurfaceType } // ohne surface = Hauptoberfläche des Auftrags

function templates(c: ActiveContract): RoomTpl[] {
  const t = c.offer.serviceType;
  if (t === 'GLAS' || t === 'FASSADE_SOLAR') return [{ name: 'Fensterfront Nord', share: 0.4, color: 'BLAU' }, { name: 'Fensterfront Süd', share: 0.4, color: 'BLAU' }, { name: 'Eingangsportal', share: 0.2, color: 'BLAU' }];
  if (t === 'WINTERDIENST') return [{ name: 'Zufahrt', share: 0.5, color: 'BLAU' }, { name: 'Gehweg', share: 0.5, color: 'BLAU' }];
  if (t === 'PRAXIS_RKI' || t === 'NOTDIENST_BIO') return [{ name: 'Behandlungsraum', share: 0.4, color: 'BLAU' }, { name: 'Wartebereich', share: 0.2, color: 'BLAU' }, { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN' }, { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN' }, { name: 'Teeküche', share: 0.15, color: 'GRUEN', surface: 'SANITAER_FLIESEN' }];
  return [
    { name: 'Hauptfläche', share: 0.45, color: 'BLAU' },
    { name: 'Flur / Treppenhaus', share: 0.2, color: 'BLAU' },
    { name: 'Teeküche', share: 0.1, color: 'GRUEN', surface: 'SANITAER_FLIESEN' },
    { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN' },
    { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN' },
  ];
}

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
  const hours = c.subcontractedToPartner || !emp ? c.estimatedHoursPerVisit : estimateHours(o, emp, machine);
  const total = Math.round((hours + travelMinutes(s, o.districtId) / 60) * 60);
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh)?.litersRemaining ?? 0;
  const chemShort = !c.subcontractedToPartner && stock < chemLitersNeeded(s, o, c.selectedBrand);
  const base = emp ? emp.stats.sorgfalt * 0.45 + emp.stats.chemieKompetenz * 0.2 + emp.stats.tempo * 0.1 + 25 - emp.exhaustion * 0.15 + (s.teamClimate - 50) * 0.08 : 60;
  const tpl = templates(c);
  const cleanMinutes = Math.max(1, total - Math.round(travelMinutes(s, o.districtId)));
  const rooms: ObjectRoom[] = tpl.map((t, i) => {
    const surface = t.surface ?? o.surface;
    const compat = PH_COMPAT[surface][c.selectedPh];
    let q = base + (compat === 'BEST' ? 4 : compat === 'RISK' ? -8 : compat === 'DAMAGE' ? -35 : 0);
    let flag: string | undefined;
    if (compat === 'DAMAGE') flag = `pH ${c.selectedPh} beschädigt ${surface}!`;
    else if (compat === 'RISK') flag = `pH ${c.selectedPh} riskant für ${surface}`;
    if (!flag && chemShort) { q -= 20; flag = 'Chemie reicht nicht'; }
    if (!flag && emp && t.color === 'ROT' && emp.stats.sorgfalt < 45) flag = 'Gefahr: Wischtuch-Verwechslung (Rot)';
    if (o.requiresRki && !brand?.disinfectionRki) { q -= 30; flag = flag ?? 'Kein RKI-Mittel'; }
    return {
      id: `${c.id}_r${i}`, name: t.name, areaM2: Math.round(o.areaM2 * t.share), surface, clothColor: t.color, progress: 0,
      quality: Math.round(Math.max(5, Math.min(100, q))), status: compat === 'DAMAGE' ? 'DAMAGED' : 'PENDING', warningFlag: flag,
    };
  });
  // Minutenbudget je Raum = Anteil an der reinen Reinigungszeit (Rest = Anfahrt)
  rooms.forEach((rm, i) => { rm.minutes = Math.max(1, Math.round(cleanMinutes * tpl[i].share)); });
  return {
    contractId: c.id, contractTitle: o.title, clientName: o.clientName, districtName: district, employeeName: c.subcontractedToPartner ? 'Subunternehmer' : emp?.name ?? 'kein Mitarbeiter',
    hasChemieSkeptiker: !!emp?.traits.includes('CHEMIESKEPTIKER'), brandName: brand?.name ?? c.selectedBrand, phGroup: c.selectedPh, totalMinutesBudget: total, rooms,
  };
}

export const buildShiftPreviews = (s: GameData): LiveShiftPreview[] => contractsInCurrentShift(s).map((c) => buildShiftPreview(s, c));
export const roomMinutes = (r: ObjectRoom): number => r.minutes ?? 5;
export const SERVICE_LABEL = (c: ActiveContract) => SERVICES[c.offer.serviceType].label;
