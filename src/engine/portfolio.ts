/** v1.51: Diversifikation – Umsatzkonzentration bei regelmäßigen Kunden, Mittelspiel-Ziele „2./3. Stammkunde“ und „Stabiles Portfolio“. Rein (außer `portfolioTick`). */
import type { GameData } from '../types/state';
import { book } from './ledger';
import { clamp } from './rng';

export type PortfolioId = 'two' | 'three' | 'stable';
export interface PortfolioMs { two?: number; three?: number; stable?: number }
export const CONC_LIMIT = 0.5;
export interface ClientShare { name: string; weekly: number; share: number }
export interface Concentration { reg: number; n: number; total: number; rows: ClientShare[]; top: ClientShare | null; level: 'NONE' | 'SOLO' | 'RISK' | 'OK'; stage: 0 | 1 | 2 | 3; text: string }

/** v1.62.5: EINE Definition „Stammkunde“ = regelmäßiger Kunde (laufender Vertrag mit Rhythmus) mit Status Stammkunde/VIP – gilt für Meilensteine und die Kundenliste. */
export const isRegularClient = (s: Pick<GameData, 'customers'>, name: string): boolean => { const st = s.customers[name]?.status; return st === 'STAMMKUNDE' || st === 'VIP_PARTNER'; };
export const regularClientCount = (s: GameData): number => clientShares(s).filter((r) => isRegularClient(s, r.name)).length;
/** Wöchentlicher Nettoumsatz je regulärem Kunden (Verträge mit Rhythmus, ohne Weitergabe an Partner). */
export function clientShares(s: GameData): ClientShare[] {
  const m = new Map<string, number>();
  for (const c of s.contracts) { if (c.offer.frequencyPerWeek <= 0 || c.ending || c.subcontractedToPartner) continue; m.set(c.offer.clientName, (m.get(c.offer.clientName) ?? 0) + c.agreedHourlyRateNet * c.estimatedHoursPerVisit * Math.max(1, c.scheduledDays.length || c.offer.frequencyPerWeek)); }
  const total = [...m.values()].reduce((a, v) => a + v, 0) || 1;
  return [...m.entries()].map(([name, weekly]) => ({ name, weekly: Math.round(weekly), share: weekly / total })).sort((a, b) => b.weekly - a.weekly);
}
export function concentration(s: GameData): Concentration {
  const rows = clientShares(s); const n = rows.length; const reg = rows.filter((r) => isRegularClient(s, r.name)).length; const top = rows[0] ?? null; const total = rows.reduce((a, r) => a + r.weekly, 0);
  if (n === 0) return { reg, n, total, rows, top, level: 'NONE', stage: 0, text: 'Noch kein regelmäßiger Kunde.' };
  if (n === 1) return { reg, n, total, rows, top, level: 'SOLO', stage: 1, text: 'Ein einziger Stammkunde = 100 % deines Umsatzes. Kündigt er, bricht alles weg – gewinne einen zweiten.' };
  if ((top?.share ?? 0) > CONC_LIMIT) return { reg, n, total, rows, top, level: 'RISK', stage: n >= 3 ? 3 : 2, text: `${top!.name} bringt ${Math.round(top!.share * 100)} % deines regelmäßigen Umsatzes – mehr als die Hälfte hängt an einem Kunden. Gewinne weitere Kunden, bis sein Anteil unter 50 % liegt.` };
  return { reg, n, total, rows, top, level: 'OK', stage: n >= 3 ? 3 : 2, text: n >= 3 ? 'Breites Portfolio: drei oder mehr Stammkunden, keiner über 50 % – Wachstumsphase.' : 'Stabil: zwei Stammkunden, keiner über 50 %. Der dritte macht dich krisenfest.' };
}
export const PORTFOLIO_GOALS: { id: PortfolioId; icon: string; title: string; plain: string; cash: number; rep: number; ok: (c: Concentration) => boolean }[] = [
  { id: 'two', icon: '2️⃣', title: '2. Stammkunde', plain: 'Zwei regelmäßige Kunden – dann hängst du nicht mehr an einem einzigen.', cash: 120, rep: 0.5, ok: (c) => c.reg >= 2 },
  { id: 'three', icon: '3️⃣', title: '3. Stammkunde', plain: 'Drei regelmäßige Kunden – das Fundament für Wachstum.', cash: 200, rep: 1, ok: (c) => c.reg >= 3 },
  { id: 'stable', icon: '🛡️', title: 'Stabiles Portfolio', plain: 'Mindestens zwei Stammkunden, der größte höchstens 50 % des Umsatzes.', cash: 250, rep: 1, ok: (c) => c.reg >= 2 && (c.top?.share ?? 1) <= CONC_LIMIT },
];
/** Alte Spielstände: bereits erfüllte Ziele gelten als erledigt, ohne Nachzahlung. */
export const legacyPortfolio = (s: GameData): PortfolioMs => { if (s.day < 8) return {}; const c = concentration(s); const o: PortfolioMs = {}; for (const g of PORTFOLIO_GOALS) if (g.ok(c)) o[g.id] = s.day; return o; };
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
/** Zahlt jede Vorsprungs-Belohnung einmalig aus (Journal `BONUS`). */
export function portfolioTick(s: GameData, log: Log): typeof PORTFOLIO_GOALS {
  if (s.day < 3 || s.boss) return []; s.portfolio = s.portfolio ?? {}; const c = concentration(s); const got: typeof PORTFOLIO_GOALS = [];
  for (const g of PORTFOLIO_GOALS) {
    if (s.portfolio[g.id] !== undefined || !g.ok(c)) continue;
    s.portfolio[g.id] = s.day; got.push(g); s.cash += g.cash; book(s, 'BONUS', g.cash, `Meilenstein: ${g.title}`); s.reputation = clamp(s.reputation + g.rep, 0, 100);
    log('SUCCESS', `🎯 Meilenstein: ${g.title} – +${g.cash} € und etwas Ansehen.`);
  }
  return got;
}
