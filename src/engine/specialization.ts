/**
 * v1.55 Spezialisierungen (Kern, leichtgewichtig – importiert nur Daten/Typen, damit tenderEngine/market ohne Zyklus darauf zugreifen).
 * Allrounder startet ohne Profil; bis zu 3 Profile, Stufe 1 bei Wahl, Stufe 2/3 durch erledigte Profil-Einsätze mit Qualität ≥ `GOOD_Q`.
 * Wirkung nur bei gewähltem Profil → ohne Wahl ist alles neutral (Wirtschafts-Bot und Balance unverändert).
 */
import type { JobOffer } from '../types/game';
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import type { MarketTag } from '../data/catalogChemie';
import { BASE_SPEC_W, GOOD_Q, LEVEL_VISITS, OFF_PROFILE_W, MAX_SPECS, LEGACY_SPEC, isFamId, famOfSpec, specSlotsFor, SPECS, SPEC_BID, SPEC_DISCOUNT, SPEC_OF, SPEC_ORDER, SPEC_SATISFACTION, type SpecId } from '../data/specializations';
import { TPL_BY_ID } from '../data/catalogServices';

export interface SpecState {
  chosen: SpecId[]; visits: Partial<Record<SpecId, number>>;
  /** Vertrags-ID → Tag des letzten Zusatzangebots (Upsell-Abklingzeit) */ lastUpsell: Record<string, number>;
  upsellOffered: number; upsellWon: number;
  /** v1.62.4: Vertrags-ID → Status der letzten Zusatzanfrage (nur Anzeige) */ upsellRes?: Record<string, { day: number; st: 'OPEN' | 'ACCEPTED' | 'DECLINED' }>;
  /** v1.73.1: Treppenhaus-Objekt → Tag der letzten Jahres-Grundreinigungs-Anfrage */ annualGr?: Record<string, number>;
}
export const emptySpec = (): SpecState => ({ chosen: [], visits: {}, lastUpsell: {}, upsellOffered: 0, upsellWon: 0 });
export const specOf = (s: { spec?: SpecState }): SpecState => s.spec ?? emptySpec();
type Res = { ok: boolean; message: string };

export const offerSpec = (o: Pick<JobOffer, 'serviceType' | 'tpl'>): SpecId => (o.tpl ? TPL_BY_ID[o.tpl]?.spec : undefined) ?? SPEC_OF[o.serviceType];
/** Stufe 0 (nicht gewählt) … 3. */
export function specLevel(s: { spec?: SpecState }, id: SpecId): 0 | 1 | 2 | 3 {
  const st = specOf(s); if (!st.chosen.includes(id)) return 0;
  const v = st.visits[id] ?? 0; return v >= LEVEL_VISITS[1] ? 3 : v >= LEVEL_VISITS[0] ? 2 : 1;
}
/** Fortschritt zur nächsten Stufe: { have, need } oder null bei Stufe 3. */
export function specProgress(s: { spec?: SpecState }, id: SpecId): { have: number; need: number; pct: number } | null {
  const lv = specLevel(s, id); if (lv === 0 || lv === 3) return null;
  const v = specOf(s).visits[id] ?? 0; const from = lv === 1 ? 0 : LEVEL_VISITS[0]; const to = LEVEL_VISITS[lv - 1];
  return { have: Math.round(v * 10) / 10, need: to, pct: Math.round(((v - from) / (to - from)) * 100) };
}
/** Plätze wachsen mit der Firmengröße (Köpfe inkl. Inhaber); alte Spielstände behalten ihre Wahl (`max ≥ chosen`). */
export const specSlots = (s: { spec?: SpecState; employees?: unknown[] }): { used: number; max: number } => { const used = specOf(s).chosen.length; return { used, max: Math.min(MAX_SPECS, Math.max(used, specSlotsFor((s.employees?.length ?? 0) + 1))) }; };
export function chooseSpec(s: GameData, id: SpecId): Res {
  if (!SPECS[id]) return { ok: false, message: 'Unbekannte Spezialisierung.' };
  const st = (s.spec = { ...specOf(s), chosen: [...specOf(s).chosen] });
  if (st.chosen.includes(id)) return { ok: false, message: 'Schon gewählt.' };
  const mx = specSlots(s).max; if (st.chosen.length >= mx) return { ok: false, message: `Höchstens ${mx} Spezialisierungen bei dieser Firmengröße – gib zuerst eine ab oder wachse.` };
  st.chosen.push(id); return { ok: true, message: `${SPECS[id].label} gewählt (Stufe 1).` };
}
/** Abgeben: Einsätze bleiben gutgeschrieben (Wiedereinstieg setzt Stufe anhand der Einsätze fort). */
export function dropSpec(s: GameData, id: SpecId): Res {
  const st = (s.spec = { ...specOf(s), chosen: specOf(s).chosen.filter((x) => x !== id) }); void st;
  return { ok: true, message: `${SPECS[id].label} abgegeben – Einsätze bleiben gutgeschrieben.` };
}
/** Bonus auf die Zuschlag-Wahrscheinlichkeit im eigenen Profil (+4/+8/+12 Pkt.). */
export const specBidBonus = (s: { spec?: SpecState }, o: Pick<JobOffer, 'serviceType' | 'tpl'>): number => SPEC_BID[specLevel(s, offerSpec(o))];
/** Rabatt (Anteil) beim Profil-Lieferanten auf passende Artikel; ohne Profil 0. */
export function specDiscount(s: { spec?: SpecState }, supplierId: string, tags: readonly MarketTag[], cat: string): number {
  let best = 0;
  for (const id of specOf(s).chosen) { const sp = SPECS[id]; if (sp.supplier !== supplierId) continue;
    const match = sp.tags.length ? sp.tags.some((t) => tags.includes(t)) : cat === 'HYG' || cat === 'TOOL';
    if (match) best = Math.max(best, SPEC_DISCOUNT[specLevel(s, id)]); }
  return best;
}
/** Anteil zusätzlicher Profil-Anfragen pro Woche (Summe der Stufen-Anteile). */
export const specLead = (s: { spec?: SpecState }): number => Math.min(0.6, specOf(s).chosen.reduce((a, id) => a + [0, 0.12, 0.2, 0.3][specLevel(s, id)], 0));

/** Nach einem Einsatz: Profil-Fortschritt + Kundenvertrauen. Gibt eine Log-Zeile bei Stufenaufstieg zurück. */
export function specVisit(s: GameData, c: ActiveContract, quality: number): string | null {
  const sp = offerSpec(c.offer); const lv = specLevel(s, sp); if (lv === 0) return null;
  c.satisfaction = Math.min(100, Math.round(c.satisfaction + SPEC_SATISFACTION[lv] * 0.5)); // Vertrauen in der Nische
  if (quality < GOOD_Q) return null;
  const st = (s.spec = { ...specOf(s), visits: { ...specOf(s).visits } }); st.visits[sp] = Math.round(((st.visits[sp] ?? 0) + (c.offer.tpl ? 1 : famOfSpec(sp) === 'UNTERHALT' ? BASE_SPEC_W : OFF_PROFILE_W)) * 100) / 100;
  const now = specLevel(s, sp); return now > lv ? `🎖 ${SPECS[sp].label}: Stufe ${now}! Mehr Profil-Anfragen, Zuschlag-Bonus +${SPEC_BID[now] * 100} Pkt.` : null;
}
/** Bereinigt geladene Daten (Migration): gültige IDs, ≤ 3 Profile, Zahlen ≥ 0. */
export function normalizeSpec(raw: unknown): SpecState | undefined {
  if (!raw || typeof raw !== 'object') return undefined; const r = raw as Partial<SpecState>;
  const mapId = (x: unknown): SpecId | null => SPEC_ORDER.includes(x as SpecId) ? (x as SpecId) : isFamId(x) ? LEGACY_SPEC[x] : null;
  const chosen = [...new Set((Array.isArray(r.chosen) ? r.chosen : []).map(mapId).filter((x): x is SpecId => !!x))].slice(0, MAX_SPECS);
  const visits: Partial<Record<SpecId, number>> = {}; for (const [k, v] of Object.entries((r.visits ?? {}) as Record<string, unknown>)) { const id = mapId(k); if (id && typeof v === 'number' && Number.isFinite(v) && v > 0) visits[id] = Math.round(((visits[id] ?? 0) + v) * 100) / 100; }
  const lastUpsell: Record<string, number> = {}; for (const [k, v] of Object.entries(r.lastUpsell ?? {})) if (typeof v === 'number' && Number.isFinite(v)) lastUpsell[k] = v;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const upsellRes: NonNullable<SpecState['upsellRes']> = {}; for (const [k, v] of Object.entries(r.upsellRes ?? {})) if (v && typeof v === 'object' && Number.isFinite((v as { day: number }).day) && ['OPEN', 'ACCEPTED', 'DECLINED'].includes((v as { st: string }).st)) upsellRes[k] = { day: (v as { day: number }).day, st: (v as { st: 'OPEN' }).st };
  const annualGr: Record<string, number> = {}; for (const [k, v] of Object.entries(r.annualGr ?? {})) if (typeof v === 'number' && Number.isFinite(v)) annualGr[k] = v;
  return { chosen, visits, lastUpsell, upsellOffered: n(r.upsellOffered), upsellWon: n(r.upsellWon), ...(Object.keys(upsellRes).length ? { upsellRes } : {}), ...(Object.keys(annualGr).length ? { annualGr } : {}) };
}
