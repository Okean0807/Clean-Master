import type { GameData } from '../types/state';
import { liveCompetitors } from './competitors';
import { hasSubContract, signSubContract } from './subContract';
import { AID_COST, adjustRel, relOf } from './world';
import { areaCheck, spendArea } from './spend';
import { cloneData } from './clone';
import { clamp } from './rng';

/** v1.64: Rahmenvertrag verhandeln statt „0 €“-Klick; Aushilfe nur über einen konkreten, unterzeichneten Partner. */
export type DealFmt = 'SUB' | 'AID' | 'BOTH';
export interface DealOffer { cut: number; termDays: number; fmt: DealFmt }
export type DealResult = { kind: 'ACCEPT' | 'COUNTER' | 'REFUSE'; message: string; counter?: DealOffer; round: number; floor?: number };
export const AID_PARTNER_COOLDOWN = 12;
export const LOCK_DAYS = 7;
export const TERM_OPTIONS = [14, 30, 45] as const;

const firmOf = (s: GameData, id: string) => liveCompetitors(s).find((f) => f.id === id && f.canActAsSubcontractor && !f.acquiredBy);
/** Ruf, den der Partner vom Auftraggeber erwartet (größere/bessere Firma = mehr). */
export const partnerReqRep = (employees: number, reputation: number): number => Math.round(clamp(15 + reputation * 0.45 + Math.log2(Math.max(2, employees)) * 3, 20, 85));
const minDay = (employees: number): number => (employees >= 100 ? 60 : employees >= 20 ? 14 : 0);
export const dealCut = (s: GameData, id: string): number | undefined => s.partnerDeals?.[id]?.cut;
export const dealFmt = (s: GameData, id: string): DealFmt => (hasSubContract(s, id) ? (s.partnerDeals?.[id]?.fmt ?? 'BOTH') : 'SUB');
/** Mindest-Abzug, den der Partner akzeptiert (Zugeständnis wächst mit Beziehung/Ruf, sinkt bei langem Zahlungsziel/Mehr-Formaten). */
export function dealFloor(s: GameData, id: string, o: Pick<DealOffer, 'termDays' | 'fmt'>): number {
  const f = firmOf(s, id); if (!f) return 0;
  const req = partnerReqRep(f.employeesCount, f.reputation);
  const c = clamp((relOf(s, id) - 40) / 150 + (s.reputation - req) / 200 - (o.termDays - 14) / 250 - (o.fmt === 'BOTH' ? 0.04 : o.fmt === 'AID' ? -0.02 : 0), 0, 0.4);
  return Math.max(1, Math.round(f.subcontractorCutPercent * (1 - c)));
}
/** Verhandlung: round 1 = Erstangebot, round 2 = Antwort auf Gegenangebot. Mutiert nur `s` (Klon vom Store). */
export function negotiatePartner(s: GameData, id: string, o: DealOffer, round: 1 | 2): DealResult {
  const f = firmOf(s, id); const refuse = (m: string, pen = 0): DealResult => { if (pen) adjustRel(s, id, -pen); s.partnerLock = { ...(s.partnerLock ?? {}), [id]: s.day + LOCK_DAYS }; return { kind: 'REFUSE', message: m, round }; };
  if (!f) return { kind: 'REFUSE', message: 'Dieser Betrieb arbeitet nicht als Subunternehmer.', round };
  const lock = s.partnerLock?.[id] ?? 0; if (lock > s.day) return { kind: 'REFUSE', message: `${f.name} verhandelt erst in ${lock - s.day} Tagen wieder.`, round };
  const req = partnerReqRep(f.employeesCount, f.reputation);
  if (s.day < minDay(f.employeesCount)) return refuse(`${f.name}: „Wir kennen Ihr Unternehmen noch nicht – kommen Sie mit mehr Erfahrung wieder.“`);
  if (s.reputation < req - 10) return refuse(`${f.name}: „Ihr Ruf (${Math.round(s.reputation)} %) reicht uns nicht – wir erwarten mindestens ${req - 10} %.“`);
  if (relOf(s, id) < -10) return refuse(`${f.name}: „Unser Verhältnis ist zu schlecht für einen Vertrag.“`);
  const floor = dealFloor(s, id, o); const base = f.subcontractorCutPercent;
  if (o.cut >= floor || o.cut >= base) {
    const cut = Math.max(o.cut, floor);
    if (!hasSubContract(s, id)) { const r = signSubContract(s, id); if (!r.ok) return { kind: 'REFUSE', message: r.message, round }; }
    s.partnerDeals = { ...(s.partnerDeals ?? {}), [id]: { cut: Math.min(cut, base), termDays: o.termDays, fmt: o.fmt, day: s.day } }; adjustRel(s, id, 2);
    return { kind: 'ACCEPT', message: `${f.name}: Einigung – Partner-Abzug −${Math.min(cut, base)} %, Zahlungsziel ${o.termDays} Tage.`, round, floor };
  }
  if (o.cut < floor - 8) return refuse(`${f.name}: „Das ist Dumping auf unsere Kosten – so nicht.“`, 2);
  if (round === 2) return refuse(`${f.name}: „Auch das Gegenangebot reicht Ihnen nicht – dann lassen wir es.“`, 2);
  const counter: DealOffer = { cut: Math.min(base, floor + Math.round((base - floor) * 0.25)), termDays: Math.min(o.termDays, 30), fmt: o.fmt };
  return { kind: 'COUNTER', message: `${f.name}: Gegenangebot – Abzug −${counter.cut} %, Zahlungsziel ${counter.termDays} Tage.`, counter, round, floor };
}
/** Aushilfe-Preis nach Teamgröße (Basis 180 € bei 3 Mitarbeitern). */
export const aidCost = (s: Pick<GameData, 'employees'>): number => { const n = s.employees.filter((e) => e.employmentType !== 'INHABER').length; return Math.round(AID_COST * (0.7 + 0.1 * Math.min(8, Math.max(1, n)))); };
export const aidLeft = (s: GameData, id: string): number => Math.max(0, AID_PARTNER_COOLDOWN - (s.day - (s.partnerAid?.[id] ?? -99)));
/** Partner, die Aushilfe leisten dürfen (Vertrag aktiv, Format AID/BOTH). */
export const aidPartners = (s: GameData): { id: string; name: string; left: number }[] => liveCompetitors(s).filter((f) => f.canActAsSubcontractor && !f.acquiredBy && hasSubContract(s, f.id) && dealFmt(s, f.id) !== 'SUB' && relOf(s, f.id) >= -10).map((f) => ({ id: f.id, name: f.name, left: aidLeft(s, f.id) }));
/** Aushilfe anfragen: nur über einen konkreten unterzeichneten Partner; Abklingzeit je Partner. */
export function requestAid(data: GameData, firmId?: string): { state: GameData; ok: boolean; message: string } {
  const bail = (message: string) => ({ state: data, ok: false, message });
  const list = aidPartners(data); if (!list.length) return bail('Kein aktiver Partner mit Aushilfe-Vertrag – erst einen Rahmenvertrag verhandeln.');
  const pick = firmId ? list.find((x) => x.id === firmId) : list.filter((x) => x.left === 0).sort((a, b) => relOf(data, b.id) - relOf(data, a.id))[0];
  if (!pick) return bail('Dieser Partner leistet keine Aushilfe (Vertrag/Format).');
  if (pick.left > 0) return bail(`${pick.name}: nächste Aushilfe in ${pick.left} Tagen.`);
  const cost = aidCost(data); { const ae = areaCheck(data, cost); if (ae) return bail(ae); }
  if (!data.employees.some((e) => e.employmentType !== 'INHABER' && e.exhaustion >= 30)) return bail('Das Team ist nicht ausgelastet – keine Aushilfe nötig.');
  const s = cloneData(data); spendArea(s, cost, 'B2B_COST', `Aushilfe von ${pick.name}`);
  for (const e of s.employees) if (e.employmentType !== 'INHABER') e.exhaustion = clamp(e.exhaustion - 20, 0, 100);
  s.partnerAid = { ...(s.partnerAid ?? {}), [pick.id]: s.day }; adjustRel(s, pick.id, 4);
  return { state: s, ok: true, message: `${pick.name} springt ein (${cost} €): Erschöpfung −20 im Team, Beziehung +4.` };
}
