/**
 * v1.8 Rivalen gegen Partner: Fällt deine Qualität (schlechte Zufriedenheit, gescheiterte Schichten, niedriger Ruf), werben Konkurrenten
 * gezielt deine Partner ab (Subunternehmer-Firmen, Partner-Beziehungen) – mit besseren Konditionen. Du kannst nachbessern, das Gespräch
 * suchen oder den Partner ziehen lassen. Wöchentlicher Takt, Nachricht im B2B-Kanal. Rein auf Kopie.
 */
import type { GameData } from '../types/state';
import type { CompetitorFirm } from '../types/game';
import { liveCompetitors, pickRival } from './competitors';
import { activeWorldFirms, adjustRel, firmViews, relOf, stanceFor } from './world';
import { postMessage, channelOpen, type Message } from './commsCore';
import { book } from './ledger';
import { chance, clamp, type Rng } from './rng';
import { spendArea, areaCheck } from './spend';

export const RIVAL = { cooldown: 28, matchCost: 200, baseChance: 0.05, weaknessChance: 0.4, minDay: 28 } as const;

export interface Weakness { score: number; parts: { label: string; value: number }[] }
/** Wie angreifbar ist dein Betrieb? 0 (stabil) … 1 (sehr angreifbar). Gleiche Logik für Anzeige und Takt. */
export function playerWeakness(s: GameData): Weakness {
  const own = s.contracts.filter((c) => !c.subcontractedToPartner);
  const sat = own.length ? own.reduce((a, c) => a + c.satisfaction, 0) / own.length : 70;
  const fails = s.log.filter((l) => l.type === 'DANGER' && s.day - l.day <= 7).length;
  const parts = [
    { label: 'Kundenzufriedenheit', value: clamp((70 - sat) / 40, 0, 0.5) },
    { label: 'Gescheiterte/gestörte Schichten (7 Tage)', value: clamp(fails * 0.06, 0, 0.3) },
    { label: 'Reputation', value: clamp((50 - s.reputation) / 100, 0, 0.3) },
  ];
  return { score: Math.round(clamp(parts.reduce((a, p) => a + p.value, 0), 0, 1) * 100) / 100, parts };
}

/** Partner des Spielers: Firmen, die Verträge als Subunternehmer führen, und Firmen in Partner-Haltung. */
export function playerPartners(s: GameData): { id: string; name: string; viaContracts: number }[] {
  const out = new Map<string, { id: string; name: string; viaContracts: number }>();
  for (const c of s.contracts) if (c.subcontractedToPartner && c.partnerId) { const f = firmViews(s).find((x) => x.id === c.partnerId); if (f) out.set(f.id, { id: f.id, name: f.name, viaContracts: (out.get(f.id)?.viaContracts ?? 0) + 1 }); }
  for (const f of firmViews(s)) if (f.stance === 'PARTNER' && !f.owned && !f.acquiredBy && f.status !== 'INSOLVENT' && !out.has(f.id)) out.set(f.id, { id: f.id, name: f.name, viaContracts: 0 });
  return [...out.values()];
}

export function rivalWeekly(s: GameData, r: Rng) {
  s.world = s.world ?? { firms: [], rel: {}, founded: 0, lastAid: -99 };
  if (s.day < RIVAL.minDay || s.day - (s.world.lastRival ?? -99) < RIVAL.cooldown || !channelOpen(s, 'B2B')) return;
  if (s.comms.inbox.some((m) => m.kind === 'RIVAL_PARTNER')) return;
  const partners = playerPartners(s); if (!partners.length) return;
  const w = playerWeakness(s);
  if (!chance(r, RIVAL.baseChance + RIVAL.weaknessChance * w.score)) return;
  const rivals = [...liveCompetitors(s).filter((f) => !f.acquiredBy && !s.ownedFirms.includes(f.id)), ...activeWorldFirms(s).map((f) => ({ id: f.id, name: f.name } as Pick<CompetitorFirm, 'id' | 'name'>))].filter((f) => !partners.some((p) => p.id === f.id));
  if (!rivals.length) return;
  const rival = (() => { const base = pickRival(s, r); return rivals.find((f) => f.id === base.id) ?? rivals[Math.floor(r() * rivals.length)]; })();
  const target = partners[Math.floor(r() * partners.length)];
  const offer = 8 + Math.round(w.score * 10 + r() * 6);
  const m = postMessage(s, r, {
    channel: 'B2B', kind: 'RIVAL_PARTNER', icon: '🕵', from: rival.name, title: `${rival.name} wirbt Partner ${target.name}`,
    text: `${rival.name} lockt ${target.name} mit ${offer} % besseren Konditionen. ${w.score >= 0.35 ? 'Deine zuletzt schwächeren Ergebnisse helfen dem Rivalen.' : 'Dein Betrieb steht stabil – aber der Rivale probiert es trotzdem.'}`,
    actions: [
      { id: 'match', label: 'Nachbessern', hint: `−${RIVAL.matchCost} €, Beziehung +10`, tone: 'good' },
      { id: 'talk', label: 'Gespräch suchen', hint: 'kostenlos, Erfolg hängt von der Beziehung ab', tone: 'neutral' },
      { id: 'let', label: 'Ziehen lassen', hint: 'Partner wird neutral/Konkurrent; Sub-Verträge müssen neu besetzt werden', tone: 'bad' },
    ], expiresDay: s.day + 5, firmId: target.id, data: { rival: rival.id, rivalName: rival.name, offer }, go: 'market',
  });
  if (m) s.world.lastRival = s.day;
}

export function resolveRival(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  const pid = m.firmId ?? ''; const p = firmViews(s).find((f) => f.id === pid); const name = p?.name ?? 'Partner';
  const rivalId = String(m.data?.rival ?? '');
  const lose = () => {
    adjustRel(s, pid, -(relOf(s, pid) + 25 > 0 ? relOf(s, pid) + 25 : 10)); adjustRel(s, rivalId, 6);
    let freed = 0; for (const c of s.contracts) if (c.partnerId === pid && c.subcontractedToPartner) { c.subcontractedToPartner = false; c.partnerId = undefined; c.assignedEmployeeId = ''; c.partnerCutPercent = 0; c.satisfaction = clamp(c.satisfaction - 5, 0, 100); freed++; }
    s.reputation = clamp(s.reputation - (freed ? 0.5 : 0.2), 0, 100);
    return { ok: true, message: `${name} geht zu ${String(m.data?.rivalName ?? 'dem Rivalen')}.${freed ? ` ${freed} Vertrag/Verträge brauchen neues Personal (Aufträge-Tab).` : ''}` };
  };
  if (action === 'match') { spendArea(s, RIVAL.matchCost, 'B2B_COST', `Partner-Bonus ${name}`); adjustRel(s, pid, 10); return { ok: true, message: `${name} bleibt (Bonus ${RIVAL.matchCost} €, Beziehung +10).` }; }
  if (action === 'talk') { const p0 = 0.25 + clamp(relOf(s, pid), -50, 100) / 200; if (chance(r, p0)) { adjustRel(s, pid, 6); return { ok: true, message: `${name} bleibt – das Gespräch hat geholfen.` }; } return lose(); }
  return lose();
}
export const rivalDefault = 'let';
export const rivalAuto = 'match';
export const _stance = stanceFor;
