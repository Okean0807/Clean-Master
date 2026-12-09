/**
 * v1.8 Gegenangebote bei Ausschreibungen: unterliegt der Spieler in Runde 3 knapp, bittet der Auftraggeber um Nachbesserung
 * (Preis, Service oder beides). Die Antwort wird gegen das Siegerangebot neu bewertet. Rein, ohne Mutation.
 */
import type { ActiveTenderSession, TenderBid } from '../types/game';
import type { GameData } from '../types/state';
import { scoreBids, type TenderResult } from './tenderEngine';
import { clamp, type Rng } from './rng';

export type TenderCounterChoice = 'PRICE' | 'SERVICE' | 'BOTH' | 'DECLINE';
export interface TenderCounter { gap: number; winnerId: string; winnerName: string; winnerScore: number; myScore: number; priceCutPct: number; qualityGain: number; note: string }
export const TENDER_COUNTER = { maxGap: 6, priceCutPct: 4, qualityService: 5, bothPrice: 2, bothQuality: 3 } as const;

/** Prüft nach Runde 3, ob ein Gegenangebot möglich ist (knapp unterlegen, nicht disqualifiziert). */
export function makeTenderCounter(bids: TenderBid[], r: Rng): TenderCounter | null {
  const me = bids.find((b) => b.competitorId === 'PLAYER'); if (!me || me.disqualifiedDumping) return null;
  const ranking = [...bids].sort((a, b) => b.totalScore - a.totalScore); const w = ranking[0];
  if (w.competitorId === 'PLAYER') return null;
  const gap = Math.round((w.totalScore - me.totalScore) * 10) / 10;
  if (gap <= 0 || gap > TENDER_COUNTER.maxGap) return null;
  const note = r() < 0.5 ? `Die Vergabestelle würde dir den Zuschlag geben, wenn du nachbesserst (Rückstand ${gap} Punkte).` : `Der Auftraggeber schätzt dein Angebot, aber ${w.firmName} liegt ${gap} Punkte vorn – er bittet um ein besseres Angebot.`;
  return { gap, winnerId: w.competitorId, winnerName: w.firmName, winnerScore: w.totalScore, myScore: me.totalScore, priceCutPct: TENDER_COUNTER.priceCutPct, qualityGain: TENDER_COUNTER.qualityService, note };
}

export const counterEffect = (c: TenderCounter, choice: TenderCounterChoice) =>
  choice === 'PRICE' ? { price: c.priceCutPct, quality: 0, deepClean: false } : choice === 'SERVICE' ? { price: 0, quality: c.qualityGain, deepClean: true } : choice === 'BOTH' ? { price: TENDER_COUNTER.bothPrice, quality: TENDER_COUNTER.bothQuality, deepClean: true } : { price: 0, quality: 0, deepClean: false };

/** Neubewertung nach der Antwort. Der Zuschlag geht an den Spieler, wenn sein neuer Wert den des bisherigen Siegers erreicht. */
export function answerTenderCounter(s: GameData, session: ActiveTenderSession, choice: TenderCounterChoice, _r: Rng): { session: ActiveTenderSession; result: TenderResult } {
  const c = session.counter; const me = session.bids.find((b) => b.competitorId === 'PLAYER');
  const winner = session.bids.find((b) => b.competitorId === c?.winnerId);
  if (!c || !me || !winner) return { session, result: { won: false, winner: winner ?? me!, message: 'Kein Gegenangebot offen.' } };
  if (choice === 'DECLINE') return { session: { ...session, counter: undefined }, result: { won: false, winner, message: `${winner.firmName} gewinnt (${winner.totalScore} Pkt. vs. deine ${me.totalScore}) – du hast das Gegenangebot abgelehnt.` } };
  const e = counterEffect(c, choice);
  const hourly = Math.round(me.hourlyRateNet * (1 - e.price / 100) * 100) / 100;
  const upd: TenderBid = { ...me, hourlyRateNet: hourly, visitTotalNet: Math.round(me.visitTotalNet * (1 - e.price / 100)), qualityScore: Math.round(clamp(me.qualityScore + e.quality, 5, 100)), note: 'Nachbesserung' };
  const scored = scoreBids(session.bids.map((b) => (b.competitorId === 'PLAYER' ? upd : b)), session.weighting);
  const nm = scored.find((b) => b.competitorId === 'PLAYER')!; const nw = scored.find((b) => b.competitorId === c.winnerId)!;
  const won = !nm.disqualifiedDumping && nm.totalScore >= nw.totalScore;
  const next: ActiveTenderSession = { ...session, bids: scored, counter: undefined, playerFreeDeepCleanAdded: session.playerFreeDeepCleanAdded || e.deepClean, playerHourlyRateNet: session.playerHourlyRateNet * (1 - e.price / 100) };
  return { session: next, result: { won, winner: won ? nm : nw, message: won ? `Zuschlag nach Nachbesserung! ${nm.totalScore} vs. ${nw.totalScore} Punkte.` : `Knapp daneben: ${nm.totalScore} vs. ${nw.totalScore} Punkte – ${nw.firmName} bekommt den Auftrag.` } };
}
