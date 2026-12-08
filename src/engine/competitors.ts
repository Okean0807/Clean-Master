/**
 * Konkurrenz-Dynamik (Schicht 1): Der Katalog `COMPETITORS` bleibt die unveränderliche Basis,
 * `GameData.market` hält nur die Abweichungen (Preis, Ruf, Aufträge, Stimmung).
 * Alle Engine-Module lesen Konkurrenten ausschließlich über `liveCompetitors(s)`.
 */
import type { CompetitorFirm } from '../types/game';
import type { GameData } from '../types/state';
import { COMPETITORS } from '../data/catalog';
import { chance, clamp, randInt, type Rng } from './rng';

export type MarketMood = 'AGGRESSIV' | 'NORMAL' | 'ZURUECKHALTEND';
export interface CompetitorLive {
  priceMultiplier: number;
  reputation: number;
  contractsCount: number;
  monthlyProfit: number;
  buyoutPrice: number;
  mood: MarketMood;
}
export type MarketState = Record<string, CompetitorLive>;

export function liveCompetitors(s: Pick<GameData, 'market'>): CompetitorFirm[] {
  const m = s.market ?? {};
  return COMPETITORS.map((f) => (m[f.id] ? { ...f, ...m[f.id] } : f));
}
export const liveCompetitor = (s: Pick<GameData, 'market'>, id: string): CompetitorFirm | undefined => liveCompetitors(s).find((f) => f.id === id);

/** Anteil aggressiver Konkurrenten (0–1) – erhöht die Abwerbe-Wahrscheinlichkeit. */
export function marketPressure(s: Pick<GameData, 'market' | 'ownedFirms'>): number {
  const firms = liveCompetitors(s).filter((f) => !s.ownedFirms.includes(f.id) && f.tier !== 'KONZERN');
  const m = s.market ?? {};
  return firms.length ? firms.filter((f) => m[f.id]?.mood === 'AGGRESSIV').length / firms.length : 0;
}

/** Monatlicher Marktzug: Preise, Ruf und Auftragsbestand der Konkurrenten bewegen sich; reagiert auf den Ruf des Spielers. */
export function updateCompetitors(s: GameData, r: Rng, log: (type: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void) {
  s.market = s.market ?? {};
  for (const base of COMPETITORS) {
    if (s.ownedFirms.includes(base.id)) continue;
    const cur: CompetitorLive = s.market[base.id] ?? { priceMultiplier: base.priceMultiplier, reputation: base.reputation, contractsCount: base.contractsCount, monthlyProfit: base.monthlyProfit, buyoutPrice: base.buyoutPrice, mood: 'NORMAL' };
    const prevMood = cur.mood;
    // Stimmung: Dumping-Firmen und Konkurrenz zu einem starken Spieler werden aggressiv
    const strongPlayer = s.reputation >= 65 && base.tier !== 'KONZERN';
    cur.mood = chance(r, strongPlayer ? 0.35 : 0.15) ? 'AGGRESSIV' : chance(r, 0.25) ? 'ZURUECKHALTEND' : 'NORMAL';
    const drift = cur.mood === 'AGGRESSIV' ? -0.035 : cur.mood === 'ZURUECKHALTEND' ? 0.025 : (r() - 0.5) * 0.03;
    cur.priceMultiplier = Math.round(clamp(cur.priceMultiplier + drift + (base.priceMultiplier - cur.priceMultiplier) * 0.15, base.priceMultiplier * 0.88, base.priceMultiplier * 1.12) * 100) / 100;
    // Ruf: Zufallsbewegung; Dumping-Firmen fallen gelegentlich durch Skandale
    let repDelta = (r() - 0.5) * 3;
    if (base.tier === 'DUMPING' && chance(r, 0.1)) { repDelta -= 6; log('INFO', `Marktgerücht: ${base.name} gerät wegen Beschwerden in die Kritik.`); }
    if (base.tier === 'SPEZIALIST' && chance(r, 0.1)) repDelta += 3;
    cur.reputation = Math.round(clamp(cur.reputation + repDelta + (base.reputation - cur.reputation) * 0.1, 5, 95));
    // Aufträge folgen Ruf und Preis; Gewinn und Kaufpreis folgen den Aufträgen
    const ratio = clamp(cur.contractsCount / base.contractsCount + (cur.reputation - base.reputation) / 400 - (cur.priceMultiplier - base.priceMultiplier) * 0.3 + (r() - 0.5) * 0.08, 0.6, 1.5);
    cur.contractsCount = Math.max(1, Math.round(base.contractsCount * ratio));
    cur.monthlyProfit = Math.round(base.monthlyProfit * ratio * (cur.reputation / base.reputation) ** 0.5);
    cur.buyoutPrice = Math.round((base.buyoutPrice * (cur.monthlyProfit / base.monthlyProfit)) / 500) * 500;
    s.market[base.id] = cur;
    if (cur.mood === 'AGGRESSIV' && prevMood !== 'AGGRESSIV' && base.tier !== 'KONZERN') log('WARNING', `${base.name} startet eine Preisoffensive (Preisfaktor ${cur.priceMultiplier.toFixed(2)}).`);
  }
  // Kleine Marktnachricht
  if (chance(r, 0.25)) {
    const f = liveCompetitors(s)[randInt(r, 0, COMPETITORS.length - 1)];
    if (!s.ownedFirms.includes(f.id)) log('INFO', `Markt: ${f.name} betreut jetzt ${f.contractsCount} Objekte (Ruf ${f.reputation}).`);
  }
}
