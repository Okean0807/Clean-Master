/**
 * Raum-Modell: gemeinsame, reine Berechnungsgrundlage für Simulation (`runVisit`) und Visualizer.
 * Jeder Einsatz besteht aus Räumen (4-Farben-System) mit eigener Oberfläche. Pro Raum gelten
 * pH-Verträglichkeit (`PH_COMPAT`), Schadensrisiko und – bei Küchen nach WC – Kreuzkontaminations-Risiko durch Tuchwechsel.
 * Der Visualizer zeigt exakt diese Werte (Prognose = Ergebnis ohne Zwischenfall, dazu Risiko in %).
 */
import type { ChemicalBrand, ClothColor, Employee, JobOffer, MachineItem, PhGroup, SurfaceType } from '../types/game';
import { PH_COMPAT, type PhCompat } from '../data/catalog';

export interface RoomTpl { name: string; share: number; color: ClothColor; surface?: SurfaceType; prio?: 1 | 2 | 3 } // ohne surface = Hauptoberfläche des Auftrags

export const DAMAGE_PENALTY = 45; // Qualitätsabzug im betroffenen Raum bei Oberflächenschaden
export const CROSS_PENALTY = 25; // … bei Kreuzkontamination

const R = (name: string, share: number, color: ClothColor, prio: 1 | 2 | 3, surface?: SurfaceType): RoomTpl => ({ name, share, color, prio, ...(surface ? { surface } : {}) });
const WC_ROOMS = (): RoomTpl[] => [R('WC', 0.12, 'ROT', 1, 'SANITAER_FLIESEN'), R('Waschbecken', 0.08, 'GELB', 1, 'SANITAER_FLIESEN')];
/** v1.41: Raumvorlagen der 17 neuen Auftragsarten (Anteile ergeben je 1,0). */
const NEW_ROOMS: Partial<Record<string, () => RoomTpl[]>> = {
  TIEFGARAGE: () => [R('Fahrgasse', 0.45, 'BLAU', 1), R('Stellplätze', 0.35, 'BLAU', 2), R('Rampe', 0.2, 'BLAU', 3)],
  ROLLLADEN: () => [R('Fensterfront', 0.4, 'BLAU', 1), R('Rollläden / Jalousien', 0.4, 'BLAU', 2), R('Wintergarten', 0.2, 'BLAU', 3)],
  FERIENWOHNUNG: () => [R('Wohnbereich', 0.35, 'BLAU', 1), R('Küche', 0.2, 'GRUEN', 2, 'SANITAER_FLIESEN'), R('Schlafzimmer', 0.25, 'BLAU', 2), ...WC_ROOMS()],
  MESSIE: () => [R('Wohnräume', 0.4, 'BLAU', 1), R('Küche', 0.25, 'GRUEN', 1, 'SANITAER_FLIESEN'), R('Flur', 0.15, 'BLAU', 3), ...WC_ROOMS()],
  SUPERMARKT: () => [R('Verkaufsfläche', 0.5, 'BLAU', 1), R('Kassenzone', 0.15, 'BLAU', 2), R('Lager / Rampe', 0.15, 'BLAU', 3), ...WC_ROOMS()],
  FITNESS: () => [R('Trainingsfläche', 0.4, 'BLAU', 1), R('Umkleiden', 0.2, 'BLAU', 2), R('Sauna / Dusche', 0.2, 'GELB', 1, 'SANITAER_FLIESEN'), ...WC_ROOMS()],
  AUTOHAUS: () => [R('Ausstellung', 0.4, 'BLAU', 2), R('Werkstatthalle', 0.4, 'BLAU', 1), R('Kundenbereich', 0.2, 'BLAU', 3)],
  KITA_SCHULE: () => [R('Gruppenräume', 0.4, 'BLAU', 1), R('Flure / Treppen', 0.2, 'BLAU', 3), R('Küche / Mensa', 0.15, 'GRUEN', 2, 'SANITAER_FLIESEN'), ...WC_ROOMS(), R('Turnhalle', 0.05, 'BLAU', 3)],
  PFLEGEHEIM: () => [R('Zimmer', 0.4, 'BLAU', 1), R('Gemeinschaftsräume', 0.2, 'BLAU', 2), R('Pflegebad / WC', 0.15, 'ROT', 1, 'SANITAER_FLIESEN'), R('Waschbecken', 0.1, 'GELB', 1, 'SANITAER_FLIESEN'), R('Küche', 0.15, 'GRUEN', 2, 'SANITAER_FLIESEN')],
  BEHOERDE: () => [R('Büros', 0.4, 'BLAU', 1), R('Bürgerservice', 0.2, 'BLAU', 2), R('Flure / Treppen', 0.2, 'BLAU', 3), ...WC_ROOMS()],
  GRAFFITI: () => [R('Fassadenfläche', 0.6, 'BLAU', 1), R('Sockel / Unterführung', 0.4, 'BLAU', 2)],
  BRAND_WASSER: () => [R('Hauptschadensraum', 0.45, 'BLAU', 1), R('Nebenräume', 0.3, 'BLAU', 2), R('Flur', 0.15, 'BLAU', 3), ...WC_ROOMS().slice(0, 1).map((r) => ({ ...r, share: 0.1 }))],
  SERVERRAUM: () => [R('Rack-Reihen', 0.45, 'BLAU', 1), R('Doppelboden', 0.35, 'BLAU', 1), R('Schleuse', 0.2, 'BLAU', 2)],
  REINRAUM: () => [R('Reinraum', 0.5, 'BLAU', 1), R('Schleuse', 0.2, 'BLAU', 1), R('Labor', 0.2, 'BLAU', 2), R('Waschbecken', 0.1, 'GELB', 1, 'SANITAER_FLIESEN')],
  EVENT_MESSE: () => [R('Hallenfläche', 0.5, 'BLAU', 1), R('Foyer', 0.2, 'BLAU', 2), R('Gastronomie', 0.1, 'GRUEN', 2, 'SANITAER_FLIESEN'), ...WC_ROOMS()],
  OEPNV: () => [R('Fahrgastraum', 0.5, 'BLAU', 1), R('Haltestange / Griffe', 0.2, 'BLAU', 1), R('Fahrerkabine', 0.2, 'BLAU', 2), R('Einstiege', 0.1, 'BLAU', 3)],
  DACHRINNE: () => [R('Dachrinnen', 0.4, 'BLAU', 1), R('Pflaster / Zufahrt', 0.4, 'BLAU', 2), R('Moos & Randbereiche', 0.2, 'BLAU', 3)],
};
export function roomTemplates(o: Pick<JobOffer, 'serviceType'>): RoomTpl[] {
  const t = o.serviceType;
  const nr = NEW_ROOMS[t]; if (nr) return nr();
  if (t === 'GLAS' || t === 'FASSADE_SOLAR') return [{ name: 'Fensterfront Nord', share: 0.4, color: 'BLAU', prio: 1 }, { name: 'Fensterfront Süd', share: 0.4, color: 'BLAU', prio: 2 }, { name: 'Eingangsportal', share: 0.2, color: 'BLAU', prio: 3 }];
  if (t === 'WINTERDIENST') return [{ name: 'Zufahrt', share: 0.5, color: 'BLAU', prio: 1 }, { name: 'Gehweg', share: 0.5, color: 'BLAU', prio: 2 }];
  if (t === 'PRAXIS_RKI' || t === 'NOTDIENST_BIO') return [{ name: 'Behandlungsraum', share: 0.4, color: 'BLAU', prio: 1 }, { name: 'Wartebereich', share: 0.2, color: 'BLAU', prio: 3 }, { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN', prio: 1 }, { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN', prio: 1 }, { name: 'Teeküche', share: 0.15, color: 'GRUEN', surface: 'SANITAER_FLIESEN', prio: 2 }];
  return [
    { name: 'Hauptfläche', share: 0.45, color: 'BLAU', prio: 1 },
    { name: 'Flur / Treppenhaus', share: 0.2, color: 'BLAU', prio: 3 },
    { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN', prio: 1 },
    { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN', prio: 2 },
    { name: 'Teeküche', share: 0.1, color: 'GRUEN', surface: 'SANITAER_FLIESEN', prio: 2 },
  ];
}

export interface RoomEval {
  name: string;
  share: number;
  color: ClothColor;
  surface: SurfaceType;
  compat: PhCompat;
  prio: 1 | 2 | 3; // 1 = Pflicht (Hygiene/Hauptfläche), 3 = zuerst verzichtbar
  qAdj: number; // BEST +4, RISK −8
  damageChance: number;
  crossChance: number;
  flag?: string;
}

import { PROTOCOLS, protocolOf, sensitivity } from './protocol';
/** v1.18: Reihenfolge der Räume im Einsatz (Spielerentscheidung). Unbekannte Namen werden ignoriert, fehlende hinten in Vorlagenreihenfolge ergänzt. */
export function orderRooms<T extends { name: string }>(tpl: T[], order?: string[]): T[] {
  if (!order?.length) return tpl;
  const idx = (n: string) => { const i = order.indexOf(n); return i < 0 ? 1e6 : i; };
  return tpl.map((t, i) => ({ t, i })).sort((a, b) => idx(a.t.name) - idx(b.t.name) || a.i - b.i).map((x) => x.t);
}
export const roomNames = (o: Pick<JobOffer, 'serviceType'>): string[] => roomTemplates(o).map((t) => t.name);
/** Hygiene-Reihenfolge: sauber → schmutzig (Grün/Küche, Blau, Gelb, dann Rot/WC zuletzt). Pflichträume bleiben bei Gleichstand vorn. */
export function hygieneOrder(o: Pick<JobOffer, 'serviceType'>): string[] {
  const rank: Record<ClothColor, number> = { GRUEN: 0, BLAU: 1, GELB: 2, ROT: 3 };
  return roomTemplates(o).map((t, i) => ({ t, i })).sort((a, b) => rank[a.t.color] - rank[b.t.color] || (a.t.prio ?? 2) - (b.t.prio ?? 2) || a.i - b.i).map((x) => x.t.name);
}
/** Pflicht zuerst (Priorität 1, dann 2, dann 3) – die Reihenfolge, die bei Zeitmangel nach Vorlage gilt. */
export function priorityOrder(o: Pick<JobOffer, 'serviceType'>): string[] {
  return roomTemplates(o).map((t, i) => ({ t, i })).sort((a, b) => (a.t.prio ?? 2) - (b.t.prio ?? 2) || a.i - b.i).map((x) => x.t.name);
}
export function evaluateRooms(p: { offer: JobOffer; phGroup: PhGroup; brand?: ChemicalBrand; machine?: MachineItem; emp?: Employee; crossMult?: number; order?: string[] }): RoomEval[] {
  const tpl = orderRooms(roomTemplates(p.offer), p.order);
  const total = tpl.reduce((a, t) => a + t.share, 0);
  const mainShare = tpl.filter((t) => !t.surface).reduce((a, t) => a + t.share, 0) / total || 1;
  const dmgMod = p.brand?.damageRiskModifier ?? 1;
  const aggressive = !!p.machine && (p.machine.category === 'SCRUBBER' || p.machine.category === 'PRESSURE_WASHER');
  const emp = p.emp;
  let cross = emp ? clampN((55 - emp.stats.sorgfalt) / 200 + emp.exhaustion / 500 + (emp.traits.includes('SCHLAMPIG') ? 0.1 : 0), 0, 0.35) : 0.05;
  if (emp?.traits.includes('PERFEKTIONIST')) cross *= 0.3;
  if (emp?.certificates.includes('RKI')) cross *= 0.6; // v1.7 Weiterbildung Hygiene
  const phSafe = emp?.certificates.includes('CHEMIE') ? 0.6 : 1; // v1.7 Weiterbildung Chemie & pH
  const machineSafe = !!emp?.certificates.includes('MASCHINEN');
  const hasRed = tpl.some((t) => t.color === 'ROT');
  cross = clampN(cross * (p.crossMult ?? 1), 0, 0.35); // v1.15: Mikrofaser/Doppeleimer senken das Kreuzkontaminations-Risiko
  const prot = protocolOf(p.offer); const sens = sensitivity(p.offer); // v1.9: Reinigungsprotokoll
  cross = prot === 'STRIKT' ? 0 : prot === 'SCHNELL' ? clampN(cross * PROTOCOLS.SCHNELL.crossMult + 0.03 * sens, 0, 0.5) : cross;
  return tpl.map((t, ti) => {
    const share = t.share / total;
    const surface = t.surface ?? p.offer.surface;
    const compat = PH_COMPAT[surface][p.phGroup];
    let dmg = compat === 'DAMAGE' ? 0.45 * dmgMod * phSafe : compat === 'RISK' ? 0.1 * dmgMod * phSafe : (surface === 'MARMOR_NATURSTEIN' || surface === 'PARKETT') ? 0.03 * dmgMod : 0;
    if (aggressive && (surface === 'PARKETT' || surface === 'MARMOR_NATURSTEIN')) dmg += (0.1 + (100 - p.machine!.condition) / 500) * (machineSafe ? 0.5 : 1);
    if (!t.surface) dmg = Math.min(0.95, dmg / mainShare * share); // Hauptflächen teilen sich das Risiko eines Einsatzes
    const redBefore = tpl.slice(0, ti).some((x) => x.color === 'ROT'); // v1.18: erst Küche, dann WC → kein Übertragungsrisiko
    const crossChance = t.color === 'GRUEN' && hasRed ? (redBefore ? cross : 0) : (prot === 'SCHNELL' && sens >= 0.5 && hasRed && t.color === 'BLAU' ? cross * 0.5 : 0);
    let flag: string | undefined;
    if (compat === 'DAMAGE') flag = `pH ${p.phGroup} beschädigt ${surface}!`;
    else if (compat === 'RISK') flag = `pH ${p.phGroup} riskant für ${surface}`;
    else if (crossChance >= 0.08) flag = `Tuchwechsel-Risiko (Rot → Grün) ${Math.round(crossChance * 100)} %`;
    return { name: t.name, share, color: t.color, surface, compat, prio: t.prio ?? 2, qAdj: compat === 'BEST' ? 4 : compat === 'RISK' ? -8 : 0, damageChance: Math.min(0.95, dmg), crossChance, flag };
  });
}

export interface RoomResult { name: string; color: ClothColor; surface: SurfaceType; quality: number; damaged: boolean; crossContaminated: boolean; skipped?: boolean }
export interface ShiftResult {
  contractId: string; clientName: string; title: string; employeeName: string; quality: number; rooms: RoomResult[];
  /** Zeitbudget des Einsatzes (h), benötigte Zeit (h) und nicht geschaffte Minuten. */
  budgetHours?: number; neededHours?: number; missedMinutes?: number; complaintRisk?: number;
  /** v1.34: Crew-Einsatz – Arbeitsstunden und Lohn je beteiligter Person */
  crew?: { name: string; hours: number; wage: number }[];
  /** v1.50: Faktoren der Qualität (Vorzeichen + Punkte) */
  checklist?: import('./qualityList').QualityFactor[];
}

// ---- v1.4: Zeitbudget je Einsatz ----
export const TIME = {
  tolerance: 0.2, // Kunde toleriert 20 % Überzug auf die Normaldauer
  baselineExhaustion: 40, // Das Budget geht von einem „normal müden“ Mitarbeiter aus; erst darüber hinaus fehlt Zeit
  maxHours: 24, // technische Obergrenze (keine Schichtlängen-Deckelung: große Objekte bleiben spielbar, das Balancing hängt daran)
  skippedQuality: 10, // übersprungener Raum gilt als ungereinigt
  complaintBase: 0.03, // Beschwerdechance bei Zeitmangel: base + übersprungener Anteil × factor
  complaintFactor: 0.5,
};

/** Zeitbudget (h) = Normaldauer + Toleranz (technisch gedeckelt). */
export function timeBudgetHours(normalHours: number): number {
  return Math.round(Math.min(normalHours * (1 + TIME.tolerance), TIME.maxHours) * 100) / 100;
}

export interface RoomTimePlan { skipped: boolean[]; minutes: number[]; missedMinutes: number; skippedShare: number; complaintRisk: number }

/**
 * Verteilt das Zeitbudget nach Priorität (1 = Pflicht zuerst, Gleichstand: Reihenfolge der Vorlage).
 * Ein Raum, dessen Zeit nicht mehr komplett ins Budget passt, wird `SKIPPED_TIME_OUT`; kleinere Räume dahinter können noch passen.
 */
export function planRoomTimes(rooms: { share: number; prio: number }[], neededHours: number, budgetHours: number, byOrder = false): RoomTimePlan {
  const minutes = rooms.map((r) => Math.max(1, Math.round(neededHours * 60 * r.share)));
  const budget = budgetHours * 60;
  const skipped = rooms.map(() => false);
  if (neededHours > budgetHours + 1e-9) {
    let used = 0;
    rooms.map((r, i) => ({ i, prio: byOrder ? 0 : r.prio })).sort((a, b) => a.prio - b.prio || a.i - b.i).forEach(({ i }) => { // v1.18: eigene Reihenfolge = der Spieler entscheidet, was zuerst drankommt
      if (used + minutes[i] <= budget + 0.5) used += minutes[i]; else skipped[i] = true;
    });
  }
  const skippedShare = rooms.reduce((a, r, i) => a + (skipped[i] ? r.share : 0), 0);
  const missedMinutes = minutes.reduce((a, m, i) => a + (skipped[i] ? m : 0), 0);
  const complaintRisk = skippedShare > 0 ? Math.min(0.95, TIME.complaintBase + skippedShare * TIME.complaintFactor) : 0;
  return { skipped, minutes, missedMinutes, skippedShare, complaintRisk };
}

/** Gewichtetes Gesamtergebnis aus Raumqualitäten (identisch für Prognose und Simulation). */
export function overallQuality(rooms: { share: number; quality: number }[]): number {
  return Math.round(clampN(rooms.reduce((a, r) => a + r.share * r.quality, 0), 5, 100));
}
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** v1.21: Live-Eingriff (siehe liveOrder.ts) – hier, damit Simulation/Visualizer ohne Zyklus darauf zugreifen. */
export const LIVE = { switchHours: 0.1, maxSwitches: 3 };
export const effOrder = (c: { liveOrder?: string[]; roomOrder?: string[] }): string[] | undefined => (c.liveOrder?.length ? c.liveOrder : c.roomOrder);
export const liveHours = (c: { liveSwitch?: number }): number => Math.round((c.liveSwitch ?? 0) * LIVE.switchHours * 10) / 10;
