/**
 * v1.10: Mini-Ziele für den Einstieg – kleine, verständliche Aufgaben mit sichtbarer Belohnung.
 * Fortschritt wird aus dem echten Zustand berechnet (rein); `goalsTick` zahlt Belohnungen einmalig aus.
 */
import type { GameData } from '../types/state';
import { book } from './ledger';
import { readiness } from './guide';
import { clamp } from './rng';

export type GoalId = 'FIRST_CLEAN' | 'PAID' | 'TEAM' | 'PACKED' | 'GOOD_SHIFT';
export interface GoalReward { rep?: number; cash?: number; chem?: number }
export interface GoalDef { id: GoalId; icon: string; title: string; plain: string; max: number; reward: GoalReward; rewardText: string; progress: (s: GameData) => number }

const bestStreak = (s: GameData) => Math.max(0, ...s.contracts.map((c) => c.cleanVisitsStreak));
const paidSeen = (s: GameData) => s.ledger.some((l) => (l.cat === 'REV_INVOICE' || l.cat === 'REV_SOFORT') && l.amount > 0);
export const GOALS: GoalDef[] = [
  { id: 'FIRST_CLEAN', icon: '✨', title: 'Sauberer Start', plain: 'Putze bei deinem ersten Kunden dreimal hintereinander so gut, dass es keinen Ärger gibt.', max: 3, reward: { rep: 1.5, cash: 100 }, rewardText: '+100 € und etwas Ansehen', progress: (s) => bestStreak(s) },
  { id: 'PAID', icon: '💶', title: 'Das erste Geld', plain: 'Eine Rechnung wird bezahlt – dann weißt du, dass das Geschäft läuft.', max: 1, reward: { cash: 50 }, rewardText: '+50 € Starthilfe', progress: (s) => (paidSeen(s) ? 1 : 0) },
  { id: 'PACKED', icon: '🎒', title: 'Gut gepackt', plain: 'Alles dabei: Schlüssel, Chemie, Tücher – die Ampel für die nächste Schicht steht auf grün.', max: 1, reward: { chem: 10 }, rewardText: '+10 L Reiniger fürs Lager', progress: (s) => { const r = readiness(s); return r.stops > 0 && r.level === 'OK' ? 1 : 0; } },
  { id: 'TEAM', icon: '🤝', title: 'Verstärkung', plain: 'Du musst nicht alles allein schaffen: stelle deine erste Hilfskraft ein.', max: 1, reward: { rep: 0.5, cash: 75 }, rewardText: '+75 € für die Einarbeitung', progress: (s) => (s.employees.some((e) => e.employmentType !== 'INHABER') ? 1 : 0) },
  { id: 'GOOD_SHIFT', icon: '🏅', title: 'Starke Schicht', plain: 'Zwei Einsätze in einer Schicht – beide mit guter Qualität (70 % oder mehr).', max: 2, reward: { rep: 1, cash: 150 }, rewardText: '+150 € und Ansehen', progress: (s) => { const good = s.shiftResults.filter((x) => x.quality >= 70); return s.shiftResults.length >= 2 && good.length === s.shiftResults.length ? good.length : 0; } },
];
export const goalDone = (s: Pick<GameData, 'goals'>, id: GoalId) => (s.goals ?? {})[id] !== undefined;
export const goalProgress = (s: GameData, g: GoalDef) => (goalDone(s, g.id) ? g.max : Math.min(g.max, g.progress(s)));
export const openGoals = (s: GameData) => GOALS.filter((g) => !goalDone(s, g.id));
/** Für alte Spielstände: bereits laufende Spiele bekommen keine Nachzahlung. */
export const legacyGoals = (day: number): Record<string, number> => (day >= 8 ? Object.fromEntries(GOALS.map((g) => [g.id, day])) : {});

type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
/** Prüft Ziele; zahlt Belohnung (Journal `BONUS`) einmalig aus. Gibt die neu erreichten Ziele zurück. */
export function goalsTick(s: GameData, log: Log): GoalDef[] {
  s.goals = s.goals ?? {}; const got: GoalDef[] = [];
  for (const g of GOALS) {
    if (goalDone(s, g.id) || g.progress(s) < g.max) continue;
    s.goals[g.id] = s.day; got.push(g);
    if (g.reward.cash) { s.cash += g.reward.cash; book(s, 'BONUS', g.reward.cash, `Ziel erreicht: ${g.title}`); }
    if (g.reward.rep) s.reputation = clamp(s.reputation + g.reward.rep, 0, 100);
    if (g.reward.chem) { const st = s.chemicals.find((c) => c.phGroup === 'NEUTRAL') ?? s.chemicals[0]; if (st) st.litersRemaining = Math.round((st.litersRemaining + g.reward.chem) * 100) / 100; }
    log('SUCCESS', `🎯 Ziel erreicht: ${g.title} – ${g.rewardText}.`);
  }
  return got;
}
