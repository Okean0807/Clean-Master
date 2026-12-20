/**
 * v1.57 Marketing & Marke: Kampagnen mit messbarem ROI (Anfragen / Zuschläge / Umsatz), Markenbekanntheit 0–100 %.
 * Neuer Zustand `GameData.mkt` (getrennt vom alten Wochenwerbungs-Katalog `GameData.marketing`). Ohne `mkt` ändert sich nichts (Bot neutral).
 * Zufall nur über `iso`/Hash-Ströme; Anfragen tragen `mktSrc` (vor dem 24er-Limit und den `offers.length`-Schwellen geschützt, wie `tpl`).
 */
import type { JobOffer } from '../types/game';
import { distOf } from './cityBind';
import type { GameData } from '../types/state';
import { MKT, MKT_MAX_ACTIVE, MKT_ORDER, type MktId } from '../data/marketing';
import { SERVICE_TPLS } from '../data/catalogServices';
import { SPECS } from '../data/specializations';
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING', x: string) => void;
import { CHEMICAL_BY_ID } from '../data/catalog';
import { generateOffer } from './jobGenerator';
import { hashStr, mulberry32, clamp } from './rng';
import { iso } from './dynamics';
import { serviceStageOf } from './serviceReq';
import { areaCheck, spendArea, BOSS_LOCK } from './spend';
import { isAusbildungsbetrieb } from './ausbildung';
import { tplUnlocked, buildTplOffer as buildTpl } from "./specializationOffers";
import type { SpecId } from '../data/specializations';

export interface MktCampaign { id: string; def: MktId; startDay: number; endDay: number; /** Stadtteil-ID bzw. Profil-ID */ target?: string; spent: number; nextBill?: number }
export interface MktStat { leads: number; won: number; revenue: number; spent: number }
export interface MktState { active: MktCampaign[]; brand: number; stats: Partial<Record<MktId, MktStat>>; wraps: string[]; counted: string[]; siegel?: boolean; seq: number }

export const emptyMkt = (): MktState => ({ active: [], brand: 0, stats: {}, wraps: [], counted: [], seq: 0 });
export const mktOf = (s: { mkt?: MktState }): MktState => s.mkt ?? emptyMkt();
export const MKT_OPEN_LEADS_MAX = 6;
export const statOf = (m: MktState, id: MktId): MktStat => m.stats[id] ?? { leads: 0, won: 0, revenue: 0, spent: 0 };
export const brandOf = (s: { mkt?: MktState }): number => clamp(s.mkt?.brand ?? 0, 0, 100);
export const activeOf = (s: { mkt?: MktState }, id: MktId): MktCampaign[] => mktOf(s).active.filter((c) => c.def === id);
export const mktOpenLeads = (s: GameData): number => s.offers.filter((o) => o.mktSrc).length;
const roi = (st: MktStat): number | null => st.spent > 0 ? Math.round((st.revenue - st.spent) / st.spent * 100) : null;
export const mktRoi = roi;

export function mktLocked(s: GameData, id: MktId): string | null {
  if (s.boss) return BOSS_LOCK;
  if (s.guidance === 'VOLL') return null;
  const d = MKT[id]; return d.stage <= serviceStageOf(s) ? null : `„${d.label}“ wird mit wachsender Firma frei (Stufe ${d.stage}) – oder wähle „Alles sofort“.`;
}
export const hasOekoStock = (s: Pick<GameData, 'chemicals'>): boolean => s.chemicals.some((c) => c.litersRemaining > 0 && CHEMICAL_BY_ID[c.brandId]?.ecoCertified);
export const bestSatisfaction = (s: Pick<GameData, 'contracts'>): number => s.contracts.reduce((a, c) => Math.max(a, c.satisfaction), 0);
export function mktNeed(s: GameData, id: MktId): string | null {
  if (id === 'EMPF' && bestSatisfaction(s) < 80) return MKT.EMPF.need ?? null;
  if (id === 'SIEGEL' && !hasOekoStock(s) && !isAusbildungsbetrieb(s)) return MKT.SIEGEL.need ?? null;
  return null;
}
export const wrapCandidates = (s: GameData) => s.fleet.filter((v) => !mktOf(s).wraps.includes(v.id));
/** Kosten eines Starts (Folie/Siegel einmalig, Abos: erster Monat). */
export const mktCost = (id: MktId): number => MKT[id].cost;

export function canLaunch(s: GameData, id: MktId, target?: string): string | null {
  const d = MKT[id]; const lock = mktLocked(s, id); if (lock) return lock;
  if (!s.setup) return 'Kein Spiel.';
  const m = mktOf(s);
  if (id === 'SIEGEL' && m.siegel) return 'Das Siegel besitzt du bereits.';
  if (m.active.filter((c) => d.kind !== 'PER_VEHICLE' && c.def !== 'SIEGEL').length >= MKT_MAX_ACTIVE && id !== 'FOLIE' && id !== 'SIEGEL') return `Höchstens ${MKT_MAX_ACTIVE} Kampagnen gleichzeitig.`;
  if (d.kind === 'MONTHLY' && m.active.some((c) => c.def === id)) return 'Läuft bereits.';
  if (d.target === 'DISTRICT') { if (!target || !s.setup.districts.some((x) => x.id === target)) return 'Stadtteil wählen.'; if (m.active.some((c) => c.def === id && c.target === target)) return 'Dort läuft schon eine Aktion.'; }
  if (d.target === 'SPEC') { if (!target || !(target in SPECS)) return 'Profil wählen.'; if (m.active.some((c) => c.def === id)) return 'Läuft bereits.'; }
  if (d.target === 'VEHICLE') { if (!target || !s.fleet.some((v) => v.id === target)) return 'Fahrzeug wählen (Fuhrpark).'; if (m.wraps.includes(target)) return 'Dieses Fahrzeug ist schon beklebt.'; }
  const need = mktNeed(s, id); if (need) return need;
  return areaCheck(s, d.cost);
}
export function launchCampaign(s: GameData, id: MktId, target?: string): { ok: boolean; message: string } {
  const err = canLaunch(s, id, target); if (err) return { ok: false, message: err };
  const d = MKT[id]; const m: MktState = s.mkt ?? emptyMkt(); s.mkt = m;
  s.monthMarketing += d.cost; spendArea(s, d.cost, 'MARKETING', `${d.label}${target ? ` (${targetName(s, id, target)})` : ''}`);
  const st = { ...statOf(m, id) }; st.spent += d.cost; m.stats[id] = st;
  if (d.kind === 'PER_VEHICLE') { m.wraps = [...m.wraps, target!]; m.brand = clamp(m.brand + d.brand, 0, 100); }
  else if (id === 'SIEGEL') { m.siegel = true; m.brand = clamp(m.brand + d.brand, 0, 100); s.reputation = clamp(s.reputation + 2, 0, 100); }
  else { m.seq += 1; m.active = [...m.active, { id: `mk${m.seq}`, def: id, startDay: s.day, endDay: d.days ? s.day + d.days : 0, target, spent: d.cost, nextBill: d.kind === 'MONTHLY' ? s.day + 30 : undefined }]; }
  return { ok: true, message: `${d.label} gestartet (−${d.cost} €).` };
}
export function stopCampaign(s: GameData, campaignId: string): { ok: boolean; message: string } {
  const m = s.mkt; const c = m?.active.find((x) => x.id === campaignId); if (!m || !c) return { ok: false, message: 'Kampagne nicht gefunden.' };
  m.active = m.active.filter((x) => x.id !== campaignId); return { ok: true, message: `${MKT[c.def].label} beendet.` };
}
export function targetName(s: GameData, id: MktId, target: string): string {
  const d = MKT[id];
  if (d.target === 'DISTRICT') return distOf(s.setup, target)?.name ?? target;
  if (d.target === 'SPEC') return SPECS[target as SpecId]?.label ?? target;
  if (d.target === 'VEHICLE') { const v = s.fleet.find((x) => x.id === target); return v ? `${v.modelName}${v.plate ? ` ${v.plate}` : ''}` : target; }
  return target;
}

/** Bonus auf die Zuschlag-Chance (Anteil): Marke, SEO, Siegel (öffentlich), Kampagnen-Anfrage. Ohne `mkt` = 0. */
export function mktBid(s: Pick<GameData, 'mkt'>, o: Pick<JobOffer, 'mktBonus'>, publicTender: boolean): number {
  const m = s.mkt; if (!m) return 0;
  return brandOf(s) / 100 * 0.06 + (m.active.some((c) => c.def === 'SEO') ? MKT.SEO.bid : 0) + (m.siegel && publicTender ? MKT.SIEGEL.bid : 0) + (o.mktBonus ?? 0);
}
export function mktRevenue(s: Pick<GameData, 'mkt'>, src: string, amount: number): void {
  const m = s.mkt; if (!m || !(src in MKT)) return; const k = src as MktId; m.stats[k] = { ...statOf(m, k), revenue: statOf(m, k).revenue + amount };
}

const SEGS: Partial<Record<MktId, JobOffer['segment'][]>> = { FLYER: ['PRIVAT', 'KLEINGEWERBE'], EMPF: ['PRIVAT', 'KLEINGEWERBE', 'HAUSVERWALTUNG'], B2B: ['HAUSVERWALTUNG', 'MITTELSTAND', 'KLEINGEWERBE'] };
function makeLead(s: GameData, c: MktCampaign, seed: string): JobOffer | null {
  const d = MKT[c.def]; const districts = s.setup!.districts; let o: JobOffer | null = null;
  if (c.def === 'B2B' && c.target) {
    const pool = SERVICE_TPLS.filter((t) => t.spec === c.target && tplUnlocked(s, t) && t.fmt !== 'NOTDIENST');
    if (pool.length) { const t = pool[Math.floor(iso(`${seed}|t`) * pool.length)]; o = buildTpl(s, t, seed); }
  }
  if (!o) {
    const r = mulberry32(hashStr(seed)); o = generateOffer(r, districts, { segments: SEGS[c.def], day: s.day });
    o = { ...o, id: `job_mk_${(hashStr(seed) >>> 0).toString(36)}` };
  }
  if (c.def === 'FLYER' && c.target) o = { ...o, districtId: c.target };
  if (s.offers.some((x) => x.id === o!.id)) return null;
  return { ...o, mktSrc: c.def, mktBonus: d.bid, starter: undefined };
}


/** Täglicher Takt (aus `commsDaily`): Abo-Abrechnung, Ablauf, Anfragen, gewonnene Verträge zählen, wöchentliche Marke. */
export function marketingDaily(s: GameData, log: Log): void {
  const m = s.mkt; if (!m || !s.setup) return;
  // Fahrzeuge verkauft → Beklebung weg
  if (m.wraps.length) { const ids = new Set(s.fleet.map((v) => v.id)); const w = m.wraps.filter((x) => ids.has(x)); if (w.length !== m.wraps.length) m.wraps = w; }
  // Abos abrechnen / Läufe beenden
  for (const c of [...m.active]) {
    const d = MKT[c.def];
    if (c.endDay && s.day >= c.endDay) { m.active = m.active.filter((x) => x.id !== c.id); log('INFO', `Marketing abgelaufen: ${d.label}.`); continue; }
    if (c.nextBill !== undefined && s.day >= c.nextBill) {
      if (c.def === 'EMPF' && bestSatisfaction(s) < 80) { m.active = m.active.filter((x) => x.id !== c.id); log('INFO', 'Empfehlungsprogramm pausiert: keine zufriedenen Kunden mehr.'); continue; }
      if (areaCheck(s, d.cost)) { m.active = m.active.filter((x) => x.id !== c.id); log('WARNING', `${d.label}: Abo gekündigt (Kasse/Budget reicht nicht).`); continue; }
      s.monthMarketing += d.cost; spendArea(s, d.cost, 'MARKETING', `${d.label} (Monatsabo)`); c.spent += d.cost; c.nextBill = c.nextBill + 30;
      const st = statOf(m, c.def); m.stats[c.def] = { ...st, spent: st.spent + d.cost };
    }
  }
  // Anfragen
  if (mktOpenLeads(s) < MKT_OPEN_LEADS_MAX) for (const c of m.active) {
    const d = MKT[c.def]; const p = d.leadsPerWeek / 7 * (1 + brandOf(s) / 150);
    if (iso(`mkl|${c.id}|${s.day}`) >= p) continue;
    const o = makeLead(s, c, `mkl|${c.id}|${s.day}`); if (!o) continue;
    s.offers = [...s.offers, o]; const st = statOf(m, c.def); m.stats[c.def] = { ...st, leads: st.leads + 1 };
    log('INFO', `📣 Neue Anfrage durch ${d.label}: ${o.clientName}.`);
  }
  // gewonnene Verträge zählen
  for (const c of s.contracts) {
    const src = c.offer.mktSrc; if (!src || !(src in MKT) || m.counted.includes(c.id)) continue;
    m.counted.push(c.id); const k = src as MktId; const st = statOf(m, k); m.stats[k] = { ...st, won: st.won + 1 };
  }
  if (m.counted.length > 200) m.counted = m.counted.slice(-200);
  // Marke wöchentlich: Abklingen + Zuwachs
  if (s.day > 0 && s.day % 7 === 0) {
    let gain = m.wraps.length * 0.5 + (m.siegel ? 1 : 0);
    for (const c of m.active) gain += MKT[c.def].brand;
    m.brand = clamp(m.brand * 0.96 + gain, 0, 100);
    if (m.siegel && isFinite(s.reputation)) s.reputation = clamp(s.reputation + 0.05, 0, 100);
  }
}
export { MKT_ORDER };
