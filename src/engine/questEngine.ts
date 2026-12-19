/**
 * v1.58 Szenario-Auswertung (rein): Startlage anwenden, Ziele/Fortschritt berechnen, Sieg/Niederlage prüfen.
 * Ohne `s.quest` (Klassik/Endlos) passiert nichts → Bot/Fuzz unberührt.
 */
import type { GameData } from '../types/state';
import type { ActiveContract } from '../types/game';
import { QUESTS, type QuestGoalDef, type QuestId, type QuestState } from '../data/scenarios';
import { specLevel, offerSpec } from './specialization';
import { famOfSpec } from '../data/specializations';
import { repPrivate, starsOf } from './reputation2';
import { outpostsOf } from './outposts';
import { isAusbildungsbetrieb } from './ausbildung';
import { exitValuation } from './companyExit';
const addLog = (s: GameData, type: 'SUCCESS' | 'DANGER', text: string) => { s.log = [{ day: s.day, type, text }, ...s.log].slice(0, 120); };

export const questDef = (s: Pick<GameData, 'quest'>) => (s.quest ? QUESTS[s.quest.id] : null);
export interface GoalView { def: QuestGoalDef; value: number; done: boolean; pct: number }
const certCount = (s: GameData): number => s.employees.filter((e) => e.certificates.includes('IPAF') || e.certificates.includes('HOEHENARBEIT')).length;
const medContracts = (s: GameData): ActiveContract[] => s.contracts.filter((c) => famOfSpec(offerSpec(c.offer)) === 'MEDIZIN');
export function goalValue(s: GameData, id: QuestId, g: string): number {
  const q = s.quest;
  switch (`${id}.${g}`) {
    case 'SANIERUNG.debt': return Math.round(s.debt);
    case 'SANIERUNG.stars': return starsOf(repPrivate(s));
    case 'SANIERUNG.cash': return Math.round(s.cash);
    case 'RKI_PIONIER.spec': return specLevel(s, 'MEDIZIN_RKI');
    case 'RKI_PIONIER.contracts': return medContracts(s).length;
    case 'RKI_PIONIER.quality': return (q?.mn ?? 0) >= 6 ? Math.round(q?.mq ?? 0) : 0;
    case 'GLAS_PROFI.spec': return Math.max(specLevel(s, 'GLAS'), specLevel(s, 'FASSADE'), specLevel(s, 'SOLAR')) as 0 | 1 | 2 | 3;
    case 'GLAS_PROFI.osmose': return s.machines.some((m) => m.category === 'OSMOSE') ? 1 : 0;
    case 'GLAS_PROFI.cert': return certCount(s);
    case 'GLAS_PROFI.niche': return Math.round(q?.niche ?? 0);
    case 'AUSBILDER.staff': return s.employees.filter((e) => e.employmentType !== 'INHABER').length;
    case 'AUSBILDER.branch': return outpostsOf(s).length;
    case 'AUSBILDER.azubi': return isAusbildungsbetrieb(s) ? 1 : 0;
    case 'AUSBILDER.value': return exitValuation(s).equity;
    default: return 0;
  }
}
export function goalsOf(s: GameData): GoalView[] {
  const q = s.quest; if (!q) return [];
  return QUESTS[q.id].goals.map((def) => {
    const value = goalValue(s, q.id, def.id); const done = def.id === 'debt' ? value <= 0 : value >= def.target;
    const pct = def.id === 'debt' ? Math.round(Math.min(1, 1 - value / Math.max(1, QUESTS.SANIERUNG.start.debt ?? 1)) * 100) : Math.round(Math.min(1, Math.max(0, value / def.target)) * 100);
    return { def, value, done, pct };
  });
}
/** Anzeige-Status: Insolvenz/Spielende zählt als Niederlage, auch bevor der nächste Tick läuft. */
export function questView(s: GameData): { q: QuestState; status: QuestState['status']; goals: GoalView[]; daysLeft: number } | null {
  const q = s.quest; if (!q) return null; let status = q.status; if (status === 'RUNNING' && s.gameOver && !s.exit) status = 'LOST';
  return { q, status, goals: goalsOf(s), daysLeft: Math.max(0, q.deadline - s.day) };
}
/** Startlage (nach `startGame`): Kasse/Schulden/Ruf/Fahrzeug, Problemverträge werden nicht erzeugt, sondern als Ruf-/Schuldenlast abgebildet. */
export function startQuest(s: GameData, id: QuestId): void {
  const d = QUESTS[id]; const st = d.start; s.quest = { id, startDay: s.day, deadline: s.day + d.days, status: 'RUNNING', mq: 0, mn: 0, niche: 0 };
  if (st.cash !== undefined) s.cash = st.cash; if (st.debt !== undefined) s.debt = st.debt;
  if (st.reputation !== undefined) s.reputation = st.reputation;
  if (st.carCondition !== undefined) for (const v of s.fleet) v.condition = Math.min(v.condition, st.carCondition);
  if (id === 'SANIERUNG') { s.repPrivOff = (s.repPrivOff ?? 0) - 5; }
  if (st.spec) { const sp = s.spec ?? { chosen: [], visits: {}, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 }; s.spec = { ...sp, chosen: [...new Set([...sp.chosen, st.spec as never])] as never }; }
}
/** Einsatz abgeschlossen: Nischen-Qualität (gleitend) für Szenario „RKI-Pionier“. */
export function questVisit(s: GameData, c: ActiveContract, quality: number): void {
  const q = s.quest; if (!q || q.status !== 'RUNNING') return;
  if (q.id === 'RKI_PIONIER' && famOfSpec(offerSpec(c.offer)) === 'MEDIZIN') { const n = (q.mn ?? 0) + 1; q.mn = n; q.mq = n === 1 ? quality : (q.mq ?? quality) * 0.88 + quality * 0.12; }
}
export function questRevenue(s: GameData, c: Pick<ActiveContract, 'offer'>, amount: number): void {
  const q = s.quest; if (!q || q.status !== 'RUNNING' || q.id !== 'GLAS_PROFI') return; if (famOfSpec(offerSpec(c.offer)) === 'GLAS_FASSADE') q.niche = (q.niche ?? 0) + amount;
}
/** Tagestakt: Sieg, wenn alle Ziele erfüllt; Niederlage nach Frist. */
export function questDaily(s: GameData): void {
  const q = s.quest; if (!q || q.status !== 'RUNNING') return;
  const gs = goalsOf(s);
  if (gs.length && gs.every((g) => g.done)) { q.status = 'WON'; q.endDay = s.day; addLog(s, 'SUCCESS', `🎯 Szenario geschafft: ${QUESTS[q.id].title} (Tag ${s.day - q.startDay} von ${QUESTS[q.id].days}).`); return; }
  if (s.day >= q.deadline) { q.status = 'LOST'; q.endDay = s.day; q.reason = 'Frist abgelaufen'; addLog(s, 'DANGER', `⏳ Szenario verfehlt: ${QUESTS[q.id].title} – Frist abgelaufen.`); }
}
