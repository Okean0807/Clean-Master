import type { CustomerSegment } from '../types/game';
import type { GameData } from '../types/state';
import { QUALS, qualOf } from './qualification';
import { trustOffsets } from './foundation';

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

/* ───────── v1.68.1: nachvollziehbare Reputation (Journal + Aufschlüsselung) – ohne Einfluss auf Balance/RNG ───────── */
export interface RepEntry { day: number; label: string; arg?: string; dStars: number; dBiz: number }
export interface RepSnap { r: number; p: number; b: number }
export interface RepStart { base: number; qual: number; qualId?: string; priv: number; biz: number }
export const REP_LOG_MAX = 15;
export const repSnap = (s: Pick<GameData, 'reputation'> & { repPrivOff?: number; repBizOff?: number }): RepSnap => ({ r: s.reputation, p: s.repPrivOff ?? 0, b: s.repBizOff ?? 0 });
const round2 = (v: number) => Math.round(v * 100) / 100;
/** Präzise Sterne (ohne Rundung auf 1 Stelle). */
export const starsExact = (rep: number): number => 1 + (clamp(rep, 0, 100) / 100) * 4;
/**
 * Änderung seit der letzten Marke als Eintrag ins Journal (neueste zuerst, max. 15; gleicher Tag + Grund werden zusammengefasst).
 * Ohne Marke (älterer Spielstand) wird nur die Marke gesetzt. Rührt Reputation/RNG nicht an.
 */
export function repCommit(s: GameData, label: string, arg?: string): void {
  const now = repSnap(s); const m = s.repMark; s.repMark = now; if (!m) return;
  const dStars = round2(starsExact(clamp(now.r + now.p, 0, 100)) - starsExact(clamp(m.r + m.p, 0, 100)));
  const dBiz = round2(clamp(now.r + now.b, 0, 100) - clamp(m.r + m.b, 0, 100));
  if (Math.abs(dStars) < 0.01 && Math.abs(dBiz) < 0.1) return;
  const log = s.repLog ?? []; const top = log[0];
  if (top && top.day === s.day && top.label === label && top.arg === arg) { log[0] = { ...top, dStars: round2(top.dStars + dStars), dBiz: round2(top.dBiz + dBiz) }; s.repLog = log; return; }
  s.repLog = [{ day: s.day, label, ...(arg ? { arg } : {}), dStars, dBiz }, ...log].slice(0, REP_LOG_MAX);
}
/** Startwerte: gespeichert (neue Partien) oder deterministisch aus dem Gründungs-Setup abgeleitet (ältere Spielstände, Basis 40). */
export function repStartOf(s: GameData): RepStart {
  if (s.repStart) return s.repStart; if (!s.setup) return { base: 40, qual: 0, priv: 0, biz: 0 };
  const q = QUALS[qualOf(s.setup)]; const t = trustOffsets(s.setup); return { base: 40, qual: q.repDelta, qualId: q.id, priv: t.priv, biz: t.biz };
}
export interface RepRow { key: string; stars: number }
/** Aufschlüsselung der Privatkunden-Sterne: Basis + Qualifikation + Vertrauen + Veränderung = aktuelle Sterne (2 Nachkommastellen, summiert exakt). */
export function repBreakdown(s: GameData, st: RepStart): { rows: RepRow[]; total: number; start: number; delta: number; shown: number } {
  const base = round2(starsExact(st.base)); const qual = round2(starsExact(st.base + st.qual) - starsExact(st.base));
  const trust = round2(starsExact(st.base + st.qual + st.priv) - starsExact(st.base + st.qual));
  const start = round2(base + qual + trust); const total = round2(starsExact(repPrivate(s))); const delta = round2(total - start);
  return { rows: [{ key: 'Basiswert neue Firma', stars: base }, { key: 'Qualifikation des Gründers', stars: qual }, { key: 'Startvertrauen Privatkunden', stars: trust }], total, start, delta, shown: starsOf(repPrivate(s)) };
}
