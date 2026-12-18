/**
 * v1.57 Stützpunkte / Filialen im Stadtgebiet (max. 2). Nicht zu verwechseln mit `branches.ts` (v1.35 „Ganz Deutschland“, abstrahierte Städte-Filialen).
 * Wirkung: nächste Basis für Anfahrt/Rückfahrt (`routing.ts`), mehr Chemie-/Inventar-/Geräteplätze, mehr Anfragen aus dem Umkreis, Monatsmiete.
 * Ohne Stützpunkt ändert sich nichts (Bot neutral). Zufall nur über `iso`.
 */
import type { Employee } from '../types/game';
import type { GameData } from '../types/state';
import { HQ_PREMISES } from '../data/catalog';
import { book, capexNote } from './ledger';
import { qualOf } from './qualification';
import { serviceStageOf } from './serviceReq';
import { areaCheck } from './spend';
import { chemStock, chemStorageCap, machineSlots } from './suppliers';
import { gearUsed, gearStorageCap } from './gear';
import { generateOffer } from './jobGenerator';
import { hashStr, mulberry32 } from './rng';
import { iso } from './dynamics';
import { BOSS_LOCK } from './spend';

export interface Outpost { id: string; districtId: string; openedDay: number; managerId: string; rent: number; deposit: number }
export const OUTPOST = { max: 2, stage: 3 as const, setup: 2500, rentBase: 640, depositMonths: 2, chem: 150, gear: 40, machines: 6, lead: 0.12, minDay: 30 };

export const outpostsOf = (s: { outposts?: Outpost[] }): Outpost[] => s.outposts ?? [];
export const outpostBonus = (s: { outposts?: Outpost[] }) => { const n = outpostsOf(s).length; return { chem: n * OUTPOST.chem, gear: n * OUTPOST.gear, machines: n * OUTPOST.machines }; };
export const outpostRent = (s: { outposts?: Outpost[] }): number => outpostsOf(s).reduce((a, o) => a + o.rent, 0);
export const baseDistricts = (s: Pick<GameData, 'hq' | 'outposts'>): string[] => (s.hq ? [s.hq.hqDistrictId, ...outpostsOf(s).map((o) => o.districtId)] : []);

/** Nächste Basis (Sitz oder Stützpunkt) zu einem Stadtteil, nach Fahrzeit-Matrix. */
export function nearestBase(s: Pick<GameData, 'hq' | 'outposts' | 'setup'>, to: string): string {
  const hq = s.hq?.hqDistrictId ?? ''; const list = baseDistricts(s); if (list.length < 2 || !s.setup) return hq;
  let best = hq; let bt = s.setup.travelMatrix[hq]?.[to] ?? (hq === to ? 0 : 20);
  for (const b of list.slice(1)) { const t = b === to ? 0 : s.setup.travelMatrix[b]?.[to] ?? 20; if (t < bt) { bt = t; best = b; } }
  return best;
}

export const managerOk = (e: Employee): boolean => e.employmentType !== 'INHABER' && e.form !== 'ZEITARBEIT' && e.form !== 'AZUBI' && e.form !== 'PRAKTIKANT' && e.form !== 'UMSCHUELER' && (e.certificates.includes('OBJEKTLEITER') || e.role === 'MANAGER');
export function managerCandidates(s: GameData): Employee[] {
  const used = new Set(outpostsOf(s).map((o) => o.managerId));
  const list = s.employees.filter((e) => managerOk(e) && !used.has(e.id));
  const f = s.employees.find((e) => e.id === 'founder'); if (f && qualOf(s.setup) === 'MEISTER' && !used.has('founder')) list.push(f);
  return list;
}
export function outpostLocked(s: GameData): string | null {
  if (s.boss) return BOSS_LOCK;
  if (s.guidance === 'VOLL') return null;
  if (serviceStageOf(s) >= OUTPOST.stage) return null;
  return `Stützpunkte werden mit wachsender Firma frei (Stufe ${OUTPOST.stage}) – oder wähle „Alles sofort“.`;
}
export const outpostRentFor = (s: GameData, districtId: string): number => Math.round(OUTPOST.rentBase * (s.setup?.districts.find((d) => d.id === districtId)?.priceMultiplier ?? 1));
export const outpostCosts = (s: GameData, districtId: string) => { const rent = outpostRentFor(s, districtId); const deposit = Math.round(rent * OUTPOST.depositMonths * (s.legacy?.includes('BANKVERTRAUEN') ? 0.8 : 1)); /* v1.58 */ return { rent, deposit, setup: OUTPOST.setup, total: deposit + OUTPOST.setup }; };

export function canOpenOutpost(s: GameData, districtId: string, managerId: string): string | null {
  const lock = outpostLocked(s); if (lock) return lock;
  if (!s.setup || !s.hq) return 'Kein Spiel.';
  if (outpostsOf(s).length >= OUTPOST.max) return `Höchstens ${OUTPOST.max} Stützpunkte.`;
  if (!s.setup.districts.some((d) => d.id === districtId)) return 'Unbekannter Stadtteil.';
  if (baseDistricts(s).includes(districtId)) return 'In diesem Stadtteil gibt es schon eine Basis.';
  if (!managerCandidates(s).some((e) => e.id === managerId)) return 'Leitung: Objektleiter (Weiterbildung) oder Inhaber mit Meistertitel nötig.';
  const c = outpostCosts(s, districtId); return areaCheck(s, c.total);
}
export function openOutpost(s: GameData, districtId: string, managerId: string): { ok: boolean; message: string } {
  const err = canOpenOutpost(s, districtId, managerId); if (err) return { ok: false, message: err };
  const c = outpostCosts(s, districtId); const d = s.setup!.districts.find((x) => x.id === districtId)!;
  s.cash -= c.total; s.monthCapex = (s.monthCapex ?? 0) + c.total; book(s, 'MODULES', -c.total, `Stützpunkt ${d.name}: Kaution ${c.deposit} € + Einrichtung ${c.setup} €`); capexNote(s, 0);
  s.outposts = [...outpostsOf(s), { id: `op_${districtId}`, districtId, openedDay: s.day, managerId, rent: c.rent, deposit: c.deposit }];
  return { ok: true, message: `🏢 Stützpunkt ${d.name} eröffnet (Miete ${c.rent} €/Monat, +${OUTPOST.chem} l Chemie, +${OUTPOST.gear} Inventar-Slots, +${OUTPOST.machines} Geräteplätze).` };
}
/** Passen Lager/Inventar/Geräte nach dem Schließen noch in den Rest? (keine Technik geht verloren) */
export function closeFits(s: GameData, id: string): { chem: boolean; gear: boolean; machines: boolean } {
  const rest = { setup: s.setup, outposts: outpostsOf(s).filter((o) => o.id !== id) };
  return { chem: chemStock(s) <= chemStorageCap(rest), gear: gearUsed(s) <= gearStorageCap(rest), machines: s.machines.length <= machineSlots(rest) };
}
/** Wöchentlich (montags): zusätzliche Anfrage aus dem Umkreis eines Stützpunkts (Hash-Zufall, `mktSrc: 'OUTPOST'` → nicht in Schwellen/Limits). */
export function outpostWeekly(s: GameData): void {
  if (!s.setup || !outpostsOf(s).length || s.offers.filter((o) => o.mktSrc === 'OUTPOST').length >= 3) return;
  const wk = Math.floor(s.day / 7);
  for (const o of outpostsOf(s)) {
    if (iso(`opl|${o.id}|${wk}`) >= OUTPOST.lead * 3) continue;
    const cs = outpostCatchment(s, o); if (!cs.length) continue; const did = cs[Math.floor(iso(`opd|${o.id}|${wk}`) * cs.length)];
    const r = mulberry32(hashStr(`opo|${o.id}|${wk}`)); const gen = generateOffer(r, s.setup.districts, { day: s.day });
    s.offers = [...s.offers, { ...gen, id: `job_op_${(hashStr(`opo|${o.id}|${wk}`) >>> 0).toString(36)}`, districtId: did, mktSrc: 'OUTPOST', starter: undefined }];
  }
}
export function closeOutpost(s: GameData, id: string, fits: { chem: boolean; gear: boolean; machines: boolean }): { ok: boolean; message: string } {
  const o = outpostsOf(s).find((x) => x.id === id); if (!o) return { ok: false, message: 'Stützpunkt nicht gefunden.' };
  if (!fits.machines) return { ok: false, message: 'Zu viele Geräte für den Hauptstandort – erst Geräte verkaufen.' };
  if (!fits.chem) return { ok: false, message: 'Zu viel Chemie im Lager für den Hauptstandort – erst verbrauchen oder umlagern.' };
  if (!fits.gear) return { ok: false, message: 'Zu viel Inventar für den Hauptstandort – erst abbauen.' };
  const d = s.setup?.districts.find((x) => x.id === o.districtId);
  s.outposts = outpostsOf(s).filter((x) => x.id !== id); 
  s.cash += o.deposit; book(s, 'BONUS', o.deposit, `Kaution zurück: Stützpunkt ${d?.name ?? ''}`);
  return { ok: true, message: `Stützpunkt ${d?.name ?? ''} geschlossen – Kaution ${o.deposit} € zurück.` };
}
/** Mehr Anfragen aus Umkreis: Stadtteile, die der Stützpunkt näher bedient als der Sitz (bis 15 Min.). */
export const outpostCatchment = (s: GameData, o: Outpost): string[] => (s.setup?.districts ?? []).filter((d) => d.id !== s.hq?.hqDistrictId && (d.id === o.districtId || (s.setup!.travelMatrix[o.districtId]?.[d.id] ?? 99) <= 15)).map((d) => d.id);

/** Prognose: eingesparte Fahrminuten je Woche gegenüber „nur Sitz“ (für Anzeige). */
export function weeklySavingMin(s: GameData): number {
  if (!outpostsOf(s).length || !s.setup || !s.hq) return 0;
  const hq = s.hq.hqDistrictId; let sum = 0;
  for (const c of s.contracts) { if (c.subcontractedToPartner || c.offer.frequencyPerWeek <= 0) continue; const to = c.offer.districtId; const a = s.setup.travelMatrix[hq]?.[to] ?? 20; const b = s.setup.travelMatrix[nearestBase(s, to)]?.[to] ?? (nearestBase(s, to) === to ? 0 : 20); sum += Math.max(0, a - b) * 2 * c.offer.frequencyPerWeek; }
  return Math.round(sum);
}
export const premiseRentOf = (s: GameData) => (s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent : 0);
