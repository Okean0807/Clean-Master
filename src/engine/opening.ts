/** v1.62: Eröffnungsbuchungen – das Journal erklärt das Startkapital (Summe = Kasse an Tag 1). Rein, ohne RNG. */
import type { FounderSetup } from '../types/game';
import { CAPITAL_TIERS, HQ_PREMISES, HQ_UPGRADES, SCENARIOS } from '../data/catalog';
import { LEGAL, type LegalForm } from './foundation';
import { TRANSPORT_OPTIONS } from './scenarios';

export interface OpeningLine { label: string; amount: number }

/** Zerlegt das Startguthaben in Eigenkapital, Startdarlehen, Kaution, Auto, Module, Gründungskosten; Rest = „Szenario-/Modus-Startlage“. */
export function openingLines(setup: FounderSetup & { legalForm?: LegalForm }, finalCash: number): OpeningLine[] {
  const sc = SCENARIOS[setup.scenarioId]; const tier = CAPITAL_TIERS[setup.capitalTier];
  const base = sc.cashOverride ?? tier.cash; const debt = sc.cashOverride ? 0 : tier.debt;
  const deposit = HQ_PREMISES[setup.hqPremiseType].baseRent * 2 * (setup.legacy?.includes('BANKVERTRAUEN') ? 0.8 : 1);
  const car = TRANSPORT_OPTIONS[setup.transport ?? 'PRIVAT_KOMBI'].cost;
  const modules = (setup.hqUpgrades ?? []).reduce((a, u) => a + HQ_UPGRADES[u].cost, 0);
  const legal = setup.legalForm ? LEGAL[setup.legalForm].startCost : 0;
  const rows: OpeningLine[] = [
    { label: 'Eigenkapital (Ersparnisse)', amount: base - debt }, { label: 'Startdarlehen (Auszahlung)', amount: debt },
    { label: 'Mietkaution Standort', amount: -deposit }, { label: 'Startfahrzeug', amount: -car }, { label: 'Standort-Module', amount: -modules }, { label: 'Gründungskosten (Rechtsform)', amount: -legal },
  ].map((x) => ({ ...x, amount: Math.round(x.amount * 100) / 100 })).filter((x) => x.amount !== 0);
  const sum = rows.reduce((a, x) => a + x.amount, 0); const rest = Math.round((finalCash - sum) * 100) / 100;
  if (rest !== 0) rows.push({ label: 'Modus-/Szenario-Startlage (Anpassung)', amount: rest });
  return rows;
}
