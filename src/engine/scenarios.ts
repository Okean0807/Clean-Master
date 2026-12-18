import { LEGAL, type LegalForm } from './foundation';
import type { FounderSetup } from '../types/game';
import type { GameData } from '../types/state';
import { CAPITAL_TIERS, CAR_DEALER_OFFERS, HQ_PREMISES, HQ_UPGRADES, SCENARIOS } from '../data/catalog';

export const TRANSPORT_OPTIONS = {
  OEPNV: { label: 'Kein Auto (ÖPNV)', hint: 'Keine Kosten, aber Wegezeit ×1,7', cost: 0 },
  PRIVAT_KOMBI: { label: 'Privat-Kombi', hint: 'Vorhanden, Zustand 60 %, keine Rampe', cost: 0 },
  GEBRAUCHT_KOMBI: { label: 'Gebrauchter Opel Astra Caravan', hint: 'Zustand 74 %, 3.200 €', cost: CAR_DEALER_OFFERS[0].buyPrice },
} as const;

/** Startkasse nach Kaution, Fahrzeug und Modulen. Gleiche Formel im Wizard und im Store. */
export function startingCash(setup: Pick<FounderSetup, 'scenarioId' | 'capitalTier' | 'hqPremiseType' | 'transport' | 'hqUpgrades' | 'legacy'> & { legalForm?: LegalForm }): number {
  const base = SCENARIOS[setup.scenarioId].cashOverride ?? CAPITAL_TIERS[setup.capitalTier].cash;
  const deposit = HQ_PREMISES[setup.hqPremiseType].baseRent * 2 * (setup.legacy?.includes('BANKVERTRAUEN') ? 0.8 : 1); // v1.58: Bankvertrauen −20 % Kaution
  const car = TRANSPORT_OPTIONS[setup.transport ?? 'PRIVAT_KOMBI'].cost;
  const modules = (setup.hqUpgrades ?? []).reduce((a, u) => a + HQ_UPGRADES[u].cost, 0);
  const legal = setup.legalForm ? LEGAL[setup.legalForm].startCost : 0; // v1.37: Gründungskosten (UG/GmbH)
  return base - deposit - car - modules - legal;
}

export interface ScenarioGoal { title: string; description: string; progress: number; done: boolean }

/** Szenario-Ziele (rein, aus dem Spielzustand berechnet). `null` im freien Spiel. */
export function scenarioGoal(s: GameData): ScenarioGoal | null {
  if (!s.setup) return null;
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  switch (s.setup.scenarioId) {
    case 'CASHFLOW_KRISE': {
      const p = clamp01(s.day / 90);
      return { title: 'Überlebe 90 Tage', description: 'Erreiche Tag 90 mit mindestens 0 € Kasse – trotz Zahlungszielen und Fixkosten.', progress: p, done: s.day >= 90 && s.cash >= 0 };
    }
    case 'SPARSTART_1500': {
      const cash = clamp01(s.cash / 10000);
      const con = clamp01(s.contracts.length / 5);
      return { title: 'Vom Sparstart zum Polster', description: '10.000 € Kasse und 5 laufende Verträge.', progress: (cash + con) / 2, done: s.cash >= 10000 && s.contracts.length >= 5 };
    }
    case 'KONZERN_AUFSTIEG': {
      const rep = clamp01(s.reputation / 85);
      const corp = s.contracts.some((c) => c.offer.segment === 'GROSSKONZERN' && !c.offer.isSubcontractFromCorp && c.weeksActive >= 4);
      return { title: 'Konzern-Aufstieg', description: 'Reputation ≥ 85 und ein eigener Konzern-Vertrag, der seit ≥ 4 Wochen läuft.', progress: (rep + (corp ? 1 : 0)) / 2, done: s.reputation >= 85 && corp };
    }
    default:
      return null;
  }
}
