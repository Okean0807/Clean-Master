import type { CustomerSegment } from '../types/game';
import type { GameData } from '../types/state';

/**
 * v1.35: Getrennte Reputation. `GameData.reputation` bleibt der gemeinsame Basiswert (Ziele/Hall of Fame/Altlogik).
 * Privatkunden und Gewerbe weichen davon per Offset ab: ohne Offsets sind beide = `reputation` (Verhalten wie vor v1.35).
 * Privatkunden: Sterne 1,0–5,0 (Mundpropaganda, Zulauf privater Anfragen, Abschlusschance).
 * Gewerbe/Hausverwaltung: Zuverlässigkeitsindex 0–100 % (B2B-Angebote, Tender; fällt bei Ausfällen, Kontroll-Durchfall, Bußgeldern).
 */
export const REP2 = { maxOff: 40, perStar: 25 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const isPrivSeg = (seg: CustomerSegment) => seg === 'PRIVAT';
export const repPrivate = (s: Pick<GameData, 'reputation'> & { repPrivOff?: number }): number => clamp(s.reputation + (s.repPrivOff ?? 0), 0, 100);
export const repBiz = (s: Pick<GameData, 'reputation'> & { repBizOff?: number }): number => clamp(s.reputation + (s.repBizOff ?? 0), 0, 100);
/** Sterne 1,0–5,0 (eine Nachkommastelle). */
export const starsOf = (rep: number): number => Math.round((1 + (clamp(rep, 0, 100) / 100) * 4) * 10) / 10;
export const repFor = (s: GameData, seg: CustomerSegment): number => (isPrivSeg(seg) ? repPrivate(s) : repBiz(s));
/** Ändert nur die Offsets (nicht den Basiswert) – gezielte Folgen für eine Kundengruppe. */
export function nudgeRep(s: GameData, who: 'PRIV' | 'BIZ', delta: number): void {
  const k = who === 'PRIV' ? 'repPrivOff' : 'repBizOff';
  s[k] = Math.round(clamp((s[k] ?? 0) + delta, -REP2.maxOff, REP2.maxOff) * 100) / 100;
}
export const nudgeSeg = (s: GameData, seg: CustomerSegment, delta: number) => nudgeRep(s, isPrivSeg(seg) ? 'PRIV' : 'BIZ', delta);
/** Gute/schlechte Einsätze wirken auf die jeweilige Gruppe (±0,15 je 100 Qualitätspunkte Abstand zu 70). */
export const visitRep = (s: GameData, seg: CustomerSegment, quality: number) => nudgeSeg(s, seg, ((quality - 70) / 100) * 0.15);
/** Zulauf privater Anfragen: Wahrscheinlichkeit, dass eine private Anfrage bleibt (≤ 1) bzw. zusätzlich entsteht (> 1 → Bonus). */
export const privFlowFactor = (s: GameData): number => clamp(1 + (repPrivate(s) - s.reputation) / 60, 0.3, 1.3);
/** Abschlusschance-Bonus je Segment (neutral ohne Offsets). */
export const bidRepBonus = (s: GameData, seg: CustomerSegment): number => (repFor(s, seg) - 40) / 200;
/** Text für Tips. */
export const repText = (s: GameData) => ({ priv: starsOf(repPrivate(s)), biz: Math.round(repBiz(s)) });
