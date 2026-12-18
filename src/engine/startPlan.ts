import type { FounderSetup, ScenarioId } from '../types/game';
import { CAPITAL_TIERS, HQ_PREMISES, SCENARIOS } from '../data/catalog';
import { startingCash } from './scenarios';
import { BOSS_START, MODE_INFO, type ModeId } from './hardcore';
import { QUESTS, type QuestId } from '../data/scenarios';
import type { LegalForm } from './foundation';

export type StartKind = 'BOSS' | 'HARDCORE' | 'QUEST' | 'SCENARIO';
export interface StartPlanIn { scenarioId: ScenarioId; capitalTier: FounderSetup['capitalTier']; hqPremiseType: FounderSetup['hqPremiseType']; transport: FounderSetup['transport']; hqUpgrades: FounderSetup['hqUpgrades']; legalForm?: LegalForm; hard: boolean; modeId: ModeId; quest: QuestId | null }
export interface StartPlan { kind: StartKind; label: string; cash: number; debt: number; rent: number; monthlyRate: number; monthlyFixed: number }

/** v1.62: EIN Rechner für die Startlage (Wizard-Fußzeile, Bestätigung) – spiegelt `startGame` (Szenario/Hardcore/Quest). Genau ein aktiver Modus. */
export function startPlan(i: StartPlanIn): StartPlan {
  const boss = i.hard && i.modeId === 'OBJEKTLEITER';
  const scenarioId: ScenarioId = i.hard || i.quest ? 'FREIES_SPIEL' : i.scenarioId;
  const q = !i.hard && i.quest ? QUESTS[i.quest] : null;
  const tierKey = q?.start.capitalTier ?? i.capitalTier; const tier = CAPITAL_TIERS[tierKey];
  const prem = HQ_PREMISES[i.hqPremiseType];
  if (boss) return { kind: 'BOSS', label: MODE_INFO.OBJEKTLEITER.label, cash: BOSS_START.cash, debt: 0, rent: 0, monthlyRate: 0, monthlyFixed: 0 };
  let cash = startingCash({ scenarioId, capitalTier: tierKey, hqPremiseType: i.hqPremiseType, transport: i.transport, hqUpgrades: i.hqUpgrades, legalForm: i.legalForm });
  let debt: number = SCENARIOS[scenarioId].cashOverride ? 0 : tier.debt;
  let kind: StartKind = 'SCENARIO'; let label = SCENARIOS[scenarioId].label;
  if (i.hard) { kind = 'HARDCORE'; label = MODE_INFO[i.modeId].label; if (i.modeId === 'KALTSTART') { cash = Math.min(cash, 1700); debt = 0; } }
  else if (q) { kind = 'QUEST'; label = q.title; if (q.start.cash !== undefined) cash = q.start.cash; if (q.start.debt !== undefined) debt = q.start.debt; }
  const monthlyRate = debt > 0 ? Math.min(debt, tier.monthlyDebtService) : 0;
  return { kind, label, cash: Math.round(cash), debt, rent: prem.baseRent, monthlyRate, monthlyFixed: prem.baseRent + monthlyRate };
}
