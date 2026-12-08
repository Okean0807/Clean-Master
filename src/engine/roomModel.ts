/**
 * Raum-Modell: gemeinsame, reine Berechnungsgrundlage für Simulation (`runVisit`) und Visualizer.
 * Jeder Einsatz besteht aus Räumen (4-Farben-System) mit eigener Oberfläche. Pro Raum gelten
 * pH-Verträglichkeit (`PH_COMPAT`), Schadensrisiko und – bei Küchen nach WC – Kreuzkontaminations-Risiko durch Tuchwechsel.
 * Der Visualizer zeigt exakt diese Werte (Prognose = Ergebnis ohne Zwischenfall, dazu Risiko in %).
 */
import type { ChemicalBrand, ClothColor, Employee, JobOffer, MachineItem, PhGroup, SurfaceType } from '../types/game';
import { PH_COMPAT, type PhCompat } from '../data/catalog';

export interface RoomTpl { name: string; share: number; color: ClothColor; surface?: SurfaceType } // ohne surface = Hauptoberfläche des Auftrags

export const DAMAGE_PENALTY = 45; // Qualitätsabzug im betroffenen Raum bei Oberflächenschaden
export const CROSS_PENALTY = 25; // … bei Kreuzkontamination

export function roomTemplates(o: Pick<JobOffer, 'serviceType'>): RoomTpl[] {
  const t = o.serviceType;
  if (t === 'GLAS' || t === 'FASSADE_SOLAR') return [{ name: 'Fensterfront Nord', share: 0.4, color: 'BLAU' }, { name: 'Fensterfront Süd', share: 0.4, color: 'BLAU' }, { name: 'Eingangsportal', share: 0.2, color: 'BLAU' }];
  if (t === 'WINTERDIENST') return [{ name: 'Zufahrt', share: 0.5, color: 'BLAU' }, { name: 'Gehweg', share: 0.5, color: 'BLAU' }];
  if (t === 'PRAXIS_RKI' || t === 'NOTDIENST_BIO') return [{ name: 'Behandlungsraum', share: 0.4, color: 'BLAU' }, { name: 'Wartebereich', share: 0.2, color: 'BLAU' }, { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN' }, { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN' }, { name: 'Teeküche', share: 0.15, color: 'GRUEN', surface: 'SANITAER_FLIESEN' }];
  return [
    { name: 'Hauptfläche', share: 0.45, color: 'BLAU' },
    { name: 'Flur / Treppenhaus', share: 0.2, color: 'BLAU' },
    { name: 'WC', share: 0.15, color: 'ROT', surface: 'SANITAER_FLIESEN' },
    { name: 'Waschbecken', share: 0.1, color: 'GELB', surface: 'SANITAER_FLIESEN' },
    { name: 'Teeküche', share: 0.1, color: 'GRUEN', surface: 'SANITAER_FLIESEN' },
  ];
}

export interface RoomEval {
  name: string;
  share: number;
  color: ClothColor;
  surface: SurfaceType;
  compat: PhCompat;
  qAdj: number; // BEST +4, RISK −8
  damageChance: number;
  crossChance: number;
  flag?: string;
}

export function evaluateRooms(p: { offer: JobOffer; phGroup: PhGroup; brand?: ChemicalBrand; machine?: MachineItem; emp?: Employee }): RoomEval[] {
  const tpl = roomTemplates(p.offer);
  const total = tpl.reduce((a, t) => a + t.share, 0);
  const mainShare = tpl.filter((t) => !t.surface).reduce((a, t) => a + t.share, 0) / total || 1;
  const dmgMod = p.brand?.damageRiskModifier ?? 1;
  const aggressive = !!p.machine && (p.machine.category === 'SCRUBBER' || p.machine.category === 'PRESSURE_WASHER');
  const emp = p.emp;
  let cross = emp ? clampN((55 - emp.stats.sorgfalt) / 200 + emp.exhaustion / 500 + (emp.traits.includes('SCHLAMPIG') ? 0.1 : 0), 0, 0.35) : 0.05;
  if (emp?.traits.includes('PERFEKTIONIST')) cross *= 0.3;
  const hasRed = tpl.some((t) => t.color === 'ROT');
  return tpl.map((t) => {
    const share = t.share / total;
    const surface = t.surface ?? p.offer.surface;
    const compat = PH_COMPAT[surface][p.phGroup];
    let dmg = compat === 'DAMAGE' ? 0.45 * dmgMod : compat === 'RISK' ? 0.1 * dmgMod : (surface === 'MARMOR_NATURSTEIN' || surface === 'PARKETT') ? 0.03 * dmgMod : 0;
    if (aggressive && (surface === 'PARKETT' || surface === 'MARMOR_NATURSTEIN')) dmg += 0.1 + (100 - p.machine!.condition) / 500;
    if (!t.surface) dmg = Math.min(0.95, dmg / mainShare * share); // Hauptflächen teilen sich das Risiko eines Einsatzes
    const crossChance = t.color === 'GRUEN' && hasRed ? cross : 0;
    let flag: string | undefined;
    if (compat === 'DAMAGE') flag = `pH ${p.phGroup} beschädigt ${surface}!`;
    else if (compat === 'RISK') flag = `pH ${p.phGroup} riskant für ${surface}`;
    else if (crossChance >= 0.08) flag = `Tuchwechsel-Risiko (Rot → Grün) ${Math.round(crossChance * 100)} %`;
    return { name: t.name, share, color: t.color, surface, compat, qAdj: compat === 'BEST' ? 4 : compat === 'RISK' ? -8 : 0, damageChance: Math.min(0.95, dmg), crossChance, flag };
  });
}

export interface RoomResult { name: string; color: ClothColor; surface: SurfaceType; quality: number; damaged: boolean; crossContaminated: boolean }
export interface ShiftResult { contractId: string; clientName: string; title: string; employeeName: string; quality: number; rooms: RoomResult[] }

/** Gewichtetes Gesamtergebnis aus Raumqualitäten (identisch für Prognose und Simulation). */
export function overallQuality(rooms: { share: number; quality: number }[]): number {
  return Math.round(clampN(rooms.reduce((a, r) => a + r.share * r.quality, 0), 5, 100));
}
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
