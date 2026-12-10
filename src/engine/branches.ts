import type { GameData } from '../types/state';
import { book, capexNote } from './ledger';
import { repBiz, repPrivate } from './reputation2';
import { iso } from './dynamics';

/**
 * v1.35 „Ganz Deutschland“: Filialen in weiteren Städten.
 * Ehrlich: Filialen sind eine **abstrahierte Ebene** (kein zweites vollständiges Stadt-Spiel). Je Filiale gibt es Markt, Miete, Leitung und Personal;
 * die Monatsrechnung (Umsatz/Kosten) wird deterministisch aus Marktgröße, Auslastung und Reputation berechnet und über das Journal gebucht
 * (Journal = Kasse; Einmalposten im Monatsbericht). Die Heimatstadt bleibt die voll simulierte Stadt.
 */
export type CityId = 'HANNOVER' | 'HAMBURG' | 'BERLIN' | 'MUENCHEN' | 'KOELN';
export interface CityInfo { id: CityId; name: string; market: number; rent: number; wage: number; price: number; blurb: string }
export const CITIES: CityInfo[] = [
  { id: 'HANNOVER', name: 'Hannover', market: 0.85, rent: 900, wage: 0.97, price: 0.95, blurb: 'Mittelgroßer Markt, günstige Mieten' },
  { id: 'HAMBURG', name: 'Hamburg', market: 1.15, rent: 1500, wage: 1.05, price: 1.08, blurb: 'Viele Hausverwaltungen, Hafen-Gewerbe' },
  { id: 'BERLIN', name: 'Berlin', market: 1.35, rent: 1400, wage: 1.0, price: 1.0, blurb: 'Größter Markt, harter Preiskampf' },
  { id: 'MUENCHEN', name: 'München', market: 1.2, rent: 2200, wage: 1.15, price: 1.22, blurb: 'Hohe Preise, hohe Mieten und Löhne' },
  { id: 'KOELN', name: 'Köln', market: 1.0, rent: 1200, wage: 1.02, price: 1.02, blurb: 'Solider Markt, viel Mittelstand' },
];
export const cityOf = (id: string): CityInfo | undefined => CITIES.find((c) => c.id === id);

export const BRANCH = { minDay: 90, minDayGermany: 30, minRep: 55, minRepGermany: 45, minStaff: 3, maxBranches: 4, setup: 8000, reserve: 6000, manager: 3200, staffCost: 2300, hoursPerHead: 110, baseRate: 29, overhead: 0.04, maxStaff: 6, ramp: [0.5, 0.8, 1], closeMonths: 1 };

export interface Branch {
  id: string; cityId: CityId; openedDay: number; staff: number; months: number;
  lastRevenue: number; lastCost: number; lastProfit: number; utilization: number; rep: number;
  history: { day: number; revenue: number; cost: number; profit: number }[];
}
export interface GermanyState { mode: 'STADT' | 'DEUTSCHLAND'; active: 'HOME' | CityId; branches: Branch[]; lastTick: number; total: number }
export const initialGermany = (mode: 'STADT' | 'DEUTSCHLAND' = 'STADT'): GermanyState => ({ mode, active: 'HOME', branches: [], lastTick: -1, total: 0 });
export const germanyOf = (s: GameData): GermanyState => (s.germany ??= initialGermany());

export function openCheck(s: GameData, cityId: CityId): { ok: boolean; reason?: string; cost: number } {
  const g = germanyOf(s); const city = cityOf(cityId); const cost = BRANCH.setup;
  if (s.boss) return { ok: false, reason: 'Im Objektleiter-Modus nicht möglich.', cost };
  if (!city) return { ok: false, reason: 'Unbekannte Stadt.', cost };
  if (g.branches.some((b) => b.cityId === cityId)) return { ok: false, reason: 'Hier gibt es schon eine Filiale.', cost };
  if (s.setup?.cityName && city.name === s.setup.cityName) return { ok: false, reason: 'Das ist deine Heimatstadt.', cost };
  if (g.branches.length >= BRANCH.maxBranches) return { ok: false, reason: `Höchstens ${BRANCH.maxBranches} Filialen.`, cost };
  const de = g.mode === 'DEUTSCHLAND'; const minDay = de ? BRANCH.minDayGermany : BRANCH.minDay; const minRep = de ? BRANCH.minRepGermany : BRANCH.minRep;
  if (s.day < minDay) return { ok: false, reason: `Frühestens ab Tag ${minDay + 1}.`, cost };
  if (s.reputation < minRep) return { ok: false, reason: `Reputation ≥ ${minRep} nötig (aktuell ${Math.round(s.reputation)}).`, cost };
  if (s.employees.filter((e) => e.employmentType !== 'INHABER').length < BRANCH.minStaff) return { ok: false, reason: `Mindestens ${BRANCH.minStaff} Angestellte in der Heimatstadt.`, cost };
  if (s.cash < cost + BRANCH.reserve) return { ok: false, reason: `Kasse ≥ ${cost + BRANCH.reserve} € nötig (Gründung ${cost} € + Reserve).`, cost };
  return { ok: true, cost };
}
export function openBranch(s: GameData, cityId: CityId): { ok: boolean; message: string } {
  const chk = openCheck(s, cityId); if (!chk.ok) return { ok: false, message: chk.reason ?? 'Nicht möglich.' };
  const g = germanyOf(s); const city = cityOf(cityId)!;
  s.cash -= chk.cost; capexNote(s, chk.cost); book(s, 'ACQUISITIONS', -chk.cost, `Filiale ${city.name} (Gründung, Kaution, Ausstattung)`);
  g.branches.push({ id: `br_${cityId}`, cityId, openedDay: s.day, staff: 2, months: 0, lastRevenue: 0, lastCost: 0, lastProfit: 0, utilization: 0, rep: Math.round(repBiz(s) * 0.8), history: [] });
  return { ok: true, message: `Filiale ${city.name} eröffnet: Leitung + 2 Kräfte, Miete ${city.rent} €/Monat. Die ersten Monate laufen langsam an (50 % / 80 % Nachfrage).` };
}
export function hireBranchStaff(s: GameData, id: string): { ok: boolean; message: string } {
  const b = germanyOf(s).branches.find((x) => x.id === id); if (!b) return { ok: false, message: 'Filiale nicht gefunden.' };
  if (b.staff >= BRANCH.maxStaff) return { ok: false, message: `Höchstens ${BRANCH.maxStaff} Kräfte je Filiale.` };
  b.staff++; return { ok: true, message: `Zusätzliche Kraft in ${cityOf(b.cityId)?.name}: +${BRANCH.staffCost} €/Monat, mehr Kapazität.` };
}
export function closeBranch(s: GameData, id: string): { ok: boolean; message: string } {
  const g = germanyOf(s); const b = g.branches.find((x) => x.id === id); if (!b) return { ok: false, message: 'Filiale nicht gefunden.' };
  const city = cityOf(b.cityId)!; const fee = city.rent * BRANCH.closeMonths;
  s.cash -= fee; book(s, 'EVENTS', -fee, `Filiale ${city.name} geschlossen (Restmiete)`); g.branches = g.branches.filter((x) => x.id !== id); if (g.active === b.cityId) g.active = 'HOME';
  return { ok: true, message: `Filiale ${city.name} geschlossen (Restmiete ${fee} €).` };
}
export function setActiveCity(s: GameData, where: 'HOME' | CityId): void { const g = germanyOf(s); g.active = where === 'HOME' || g.branches.some((b) => b.cityId === where) ? where : 'HOME'; }

/** Monatsvorschau einer Filiale (rein; gleiche Formel wie `branchMonthly`). */
export function branchPreview(s: GameData, b: Branch, month = b.months): { revenue: number; cost: number; profit: number; hours: number; capacity: number; utilization: number; demand: number } {
  const city = cityOf(b.cityId)!; const ramp = BRANCH.ramp[Math.min(BRANCH.ramp.length - 1, month)];
  const demand = Math.round(city.market * 520 * (0.55 + repBiz(s) / 200 + repPrivate(s) / 400) * ramp * (1 + (iso(`${b.id}|${month}|var`) - 0.5) * 0.16));
  const capacity = b.staff * BRANCH.hoursPerHead; const hours = Math.min(demand, capacity);
  const revenue = Math.round(hours * BRANCH.baseRate * city.price);
  const cost = Math.round(city.rent + BRANCH.manager * 1.21 * city.wage + b.staff * BRANCH.staffCost * city.wage + revenue * BRANCH.overhead);
  return { revenue, cost, profit: revenue - cost, hours, capacity, utilization: capacity ? Math.round((hours / capacity) * 100) : 0, demand };
}
/** Alle 30 Tage (versetzt zum Monatsabschluss, Tag%30==15): bucht Umsatz und Kosten aller Filialen (Journal = Kasse). */
export function branchMonthly(s: GameData, log: (t: 'INFO' | 'WARNING' | 'SUCCESS', x: string) => void): void {
  const g = s.germany; if (!g || !g.branches.length || s.boss) return;
  if (s.day % 30 !== 15 || g.lastTick === s.day) return; g.lastTick = s.day;
  for (const b of g.branches) {
    const p = branchPreview(s, b); const city = cityOf(b.cityId)!;
    s.cash += p.revenue - p.cost; g.total += p.profit;
    if (p.revenue) book(s, 'BRANCH_REV', p.revenue, `Filiale ${city.name}: Umsatz (${p.hours} h)`);
    book(s, 'BRANCH_COST', -p.cost, `Filiale ${city.name}: Miete, Leitung, ${b.staff} Kräfte`);
    b.months++; b.lastRevenue = p.revenue; b.lastCost = p.cost; b.lastProfit = p.profit; b.utilization = p.utilization;
    b.rep = Math.round(Math.max(0, Math.min(100, b.rep + (p.utilization >= 60 ? 1 : -1) + (repBiz(s) - b.rep) / 20)));
    b.history = [...b.history, { day: s.day, revenue: p.revenue, cost: p.cost, profit: p.profit }].slice(-12);
    log(p.profit >= 0 ? 'SUCCESS' : 'WARNING', `🏙 Filiale ${city.name}: Umsatz ${p.revenue} €, Kosten ${p.cost} € → ${p.profit >= 0 ? '+' : ''}${p.profit} € (Auslastung ${p.utilization} %).`);
  }
}
export const branchesTotals = (s: GameData) => { const g = s.germany; const bs = g?.branches ?? []; return { count: bs.length, revenue: bs.reduce((a, b) => a + b.lastRevenue, 0), profit: bs.reduce((a, b) => a + b.lastProfit, 0), staff: bs.reduce((a, b) => a + b.staff, 0) }; };
