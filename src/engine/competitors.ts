/**
 * Konkurrenz-Dynamik (Schicht 1): Der Katalog `COMPETITORS` bleibt die unveränderliche Basis,
 * `GameData.market` hält nur die Abweichungen (Preis, Ruf, Aufträge, Stimmung).
 * Alle Engine-Module lesen Konkurrenten ausschließlich über `liveCompetitors(s)`.
 */
import type { CompetitorFirm } from '../types/game';
import type { GameData } from '../types/state';
import { COMPETITORS } from '../data/catalog';
import { chance, clamp, pick, randInt, type Rng } from './rng';
import { TIER_REL, worldAsCompetitor } from './worldTypes';

export type MarketMood = 'AGGRESSIV' | 'NORMAL' | 'ZURUECKHALTEND';
export interface CompetitorLive {
  priceMultiplier: number;
  reputation: number;
  contractsCount: number;
  monthlyProfit: number;
  buyoutPrice: number;
  employeesCount: number;
  mood: MarketMood;
  grudge: number; // Groll gegen den Spieler 0–3, sinkt monatlich um 1
  acquiredBy?: string;
}
export type MarketState = Record<string, CompetitorLive>;

export function liveCompetitors(s: Pick<GameData, 'market'>): CompetitorFirm[] {
  const m = s.market ?? {};
  return COMPETITORS.map((f) => (m[f.id] ? { ...f, ...m[f.id] } : f));
}
/** Aktive Firmen der dynamischen Stadt (v1.7) in Konkurrenten-Form – als Bieter in Ausschreibungen. */
export const worldCompetitors = (s: Partial<Pick<GameData, 'world'>>): CompetitorFirm[] => (s.world?.firms ?? []).filter((f) => f.status !== 'INSOLVENT').map(worldAsCompetitor);
export const liveCompetitor = (s: Pick<GameData, 'market'> & Partial<Pick<GameData, 'world'>>, id: string): CompetitorFirm | undefined =>
  liveCompetitors(s).find((f) => f.id === id) ?? (s.world?.firms ?? []).filter((f) => f.id === id).map(worldAsCompetitor)[0];

const active = (s: Pick<GameData, 'market' | 'ownedFirms'>) => liveCompetitors(s).filter((f) => !s.ownedFirms.includes(f.id) && !f.acquiredBy && f.tier !== 'KONZERN');

/** Abwerbe-Druck: Anteil aggressiver Konkurrenten plus Groll gegen den Spieler (0–1+). */
export function marketPressure(s: Pick<GameData, 'market' | 'ownedFirms'>): number {
  const firms = active(s);
  const m = s.market ?? {};
  if (!firms.length) return 0;
  return firms.filter((f) => m[f.id]?.mood === 'AGGRESSIV').length / firms.length + firms.reduce((a, f) => a + (m[f.id]?.grudge ?? 0), 0) / (firms.length * 6);
}

/** Wer wirbt ab? Konkurrenten mit Groll werden bevorzugt. */
export function pickRival(s: Pick<GameData, 'market' | 'ownedFirms'> & Partial<Pick<GameData, 'world'>>, r: Rng): CompetitorFirm {
  const firms = [...active(s), ...worldCompetitors(s)];
  const weights = firms.map((f) => 1 + 3 * (s.market?.[f.id]?.grudge ?? 0) + ((s.world?.rel?.[f.id] ?? (f.id.startsWith('w_') ? 0 : TIER_REL[f.tier])) <= -25 ? 2 : 0)); // v1.7: Konkurrenz-Beziehung erhöht das Abwerbe-Gewicht
  let x = r() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < firms.length; i++) { x -= weights[i]; if (x <= 0) return firms[i]; }
  return pick(r, firms.length ? firms : liveCompetitors(s));
}

const liveOf = (s: Pick<GameData, 'market'>, base: CompetitorFirm): CompetitorLive =>
  (s.market[base.id] ??= { priceMultiplier: base.priceMultiplier, reputation: base.reputation, contractsCount: base.contractsCount, monthlyProfit: base.monthlyProfit, buyoutPrice: base.buyoutPrice, employeesCount: base.employeesCount, mood: 'NORMAL', grudge: 0 });

export type PlayerMove = { kind: 'QUICK_WIN' | 'TENDER_WIN' | 'TENDER_LOSS'; rate: number; market: number; rivalIds?: string[]; winnerId?: string };

/** Konkurrenten reagieren auf Schritte des Spielers: Preisunterbietung, gewonnene/verlorene Tender. */
export function reactToPlayer(s: Pick<GameData, 'market' | 'ownedFirms'> & Partial<Pick<GameData, 'world'>>, m: PlayerMove, log: (type: 'INFO' | 'WARNING', text: string) => void) {
  s.market = s.market ?? {};
  const live = (id: string) => (COMPETITORS.find((c) => c.id === id) ?? liveCompetitor(s, id))!;
  const cheap = m.rate < m.market * 0.92 && m.kind !== 'TENDER_LOSS';
  if (cheap) {
    const names: string[] = [];
    for (const f of COMPETITORS.filter((c) => ['DUMPING', 'FAMILIENBETRIEB', 'SUB_PARTNER'].includes(c.tier) && !s.ownedFirms.includes(c.id) && !liveCompetitor(s, c.id)?.acquiredBy)) {
      const cur = liveOf(s, f);
      cur.grudge = Math.min(3, cur.grudge + 1);
      if (!names.length || cur.grudge >= 2) { cur.priceMultiplier = Math.round(Math.max(f.priceMultiplier * 0.88, cur.priceMultiplier - 0.02) * 100) / 100; if (names.length < 2) names.push(f.name); }
      cur.mood = 'AGGRESSIV';
    }
    if (names.length) log('WARNING', `Konkurrenz reagiert auf deine Niedrigpreise: ${names.join(' & ')} senken ihre Preise und werben aggressiver.`);
  }
  if (m.kind === 'TENDER_WIN' && m.rivalIds?.length) {
    const rival = m.rivalIds[0];
    if (rival && !s.ownedFirms.includes(rival)) { const cur = liveOf(s, live(rival)); cur.grudge = Math.min(3, cur.grudge + 2); cur.mood = 'AGGRESSIV'; log('INFO', `${live(rival).name} nimmt den verlorenen Tender persönlich – mehr Abwerbeversuche zu erwarten.`); }
  }
  if (m.kind === 'TENDER_LOSS' && m.winnerId && m.winnerId !== 'PLAYER' && !s.ownedFirms.includes(m.winnerId)) {
    const cur = liveOf(s, live(m.winnerId));
    cur.contractsCount += 1; cur.reputation = Math.min(95, cur.reputation + 1); cur.priceMultiplier = Math.round(Math.min(live(m.winnerId).priceMultiplier * 1.12, cur.priceMultiplier + 0.01) * 100) / 100;
    log('INFO', `${live(m.winnerId).name} festigt mit dem gewonnenen Tender seine Position.`);
  }
}

/** Konkurrenten-M&A: ein deutlich stärkerer Betrieb übernimmt einen schwächeren (max. 3 pro Spiel). */
function aiTakeover(s: GameData, r: Rng, log: (type: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void) {
  const all = liveCompetitors(s);
  if (all.filter((f) => f.acquiredBy).length >= 3 || !chance(r, 0.07)) return;
  const free = all.filter((f) => !s.ownedFirms.includes(f.id) && !f.acquiredBy);
  const targets = free.filter((f) => f.tier !== 'KONZERN');
  const pairs = targets.flatMap((t) => free.filter((b) => b.id !== t.id && b.monthlyProfit >= t.monthlyProfit * 1.5 && b.employeesCount >= t.employeesCount).map((b) => ({ t, b })));
  if (!pairs.length) return;
  const { t, b } = pick(r, pairs);
  const tl = s.market[t.id], bl = s.market[b.id];
  if (!tl || !bl) return;
  tl.acquiredBy = b.id;
  const w = t.contractsCount / (t.contractsCount + b.contractsCount);
  bl.employeesCount += t.employeesCount;
  bl.contractsCount += Math.round(t.contractsCount * 0.7);
  bl.reputation = Math.round(bl.reputation * (1 - w) + t.reputation * w);
  bl.monthlyProfit += Math.round(t.monthlyProfit * 0.6);
  bl.buyoutPrice = Math.round((bl.buyoutPrice + t.buyoutPrice * 0.5) / 500) * 500;
  let note = '';
  for (const c of s.contracts) if (c.partnerId === t.id) {
    if (b.canActAsSubcontractor) { c.partnerId = b.id; c.partnerCutPercent = b.subcontractorCutPercent; note = ` Dein Partnervertrag geht auf ${b.name} über.`; }
    else { c.subcontractedToPartner = false; c.partnerId = undefined; c.partnerCutPercent = 0; c.assignedEmployeeId = ''; note = ' Dein Partnervertrag entfällt – Auftrag neu besetzen!'; }
  }
  log(note ? 'WARNING' : 'INFO', `Markt-Übernahme: ${b.name} kauft ${t.name} (${t.employeesCount} MA, ${t.contractsCount} Objekte).${note}`);
}

/** Monatlicher Marktzug: Preise, Ruf und Auftragsbestand der Konkurrenten bewegen sich; reagiert auf den Ruf des Spielers. */
export function updateCompetitors(s: GameData, r: Rng, log: (type: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void) {
  s.market = s.market ?? {};
  for (const base of COMPETITORS) {
    if (s.ownedFirms.includes(base.id) || s.market[base.id]?.acquiredBy) continue;
    const cur = liveOf(s, base);
    cur.grudge = Math.max(0, cur.grudge - 1);
    const prevMood = cur.mood;
    // Stimmung: Dumping-Firmen und Konkurrenz zu einem starken Spieler werden aggressiv
    const strongPlayer = s.reputation >= 65 && base.tier !== 'KONZERN';
    cur.mood = cur.grudge > 0 && chance(r, 0.7) ? 'AGGRESSIV' : chance(r, strongPlayer ? 0.35 : 0.15) ? 'AGGRESSIV' : chance(r, 0.25) ? 'ZURUECKHALTEND' : 'NORMAL';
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
    if (cur.mood === 'AGGRESSIV' && prevMood !== 'AGGRESSIV' && base.tier !== 'KONZERN') log('WARNING', `${base.name} startet eine Preisoffensive (Preisfaktor ${cur.priceMultiplier.toFixed(2)}).`);
  }
  aiTakeover(s, r, log);
  // Kleine Marktnachricht
  if (chance(r, 0.25)) {
    const f = liveCompetitors(s)[randInt(r, 0, COMPETITORS.length - 1)];
    if (!s.ownedFirms.includes(f.id) && !f.acquiredBy) log('INFO', `Markt: ${f.name} betreut jetzt ${f.contractsCount} Objekte (Ruf ${f.reputation}).`);
  }
}
