import type { ActiveContract, CustomerSegment, PendingInvoice } from '../types/game';
import type { GameData } from '../types/state';
import { book } from './ledger';
import { nudgeRep, nudgeSeg } from './reputation2';
import { iso } from './dynamics';
import { liveCompetitor } from './competitors';

/**
 * v1.35: Rechtsdetails.
 *  - § 35a EStG: Rechnungen an Privatkunden trennen Arbeits- und Materialkosten (nur der Arbeitsanteil ist für den Kunden steuerlich absetzbar).
 *  - Kundenschutz-Klausel: als Subunternehmer eines Konzerns darf der Endkunde nicht direkt abgeworben werden (`DirectOffer`).
 *  - Scheinselbstständigkeit: zu viele Aufträge an denselben kleinen Subunternehmer erhöhen das Prüfrisiko.
 */
export const LEGAL = {
  materialShare: 0.12, // Anteil Materialkosten an der Privatrechnung
  s35aLoyalty: 1.5, s35aSat: 1, s35aRep: 0.05, s35aMaxCredit: 1200, s35aRate: 0.2, // § 35a Abs. 2: 20 % der Arbeitskosten, max. 1.200 €/Jahr
  clausePenalty: 2500, clauseRepBiz: 8, declineRepBiz: 1, offerEvery: 21, offerTtl: 6,
  schein: { perPartner: 3, share: 0.6, weekUp: 12, weekDown: 8, warnAt: 50, auditAt: 100, fine: 1500, repBiz: 4, resetTo: 40 },
};

export interface SchemeScore { partnerId: string; score: number; contracts: number; share: number }
export interface DirectOffer { id: string; contractId: string; clientName: string; day: number; expiresDay: number }
export interface LegalState {
  offers: DirectOffer[]; lastOffer: number; breaches: number; kept: number; fines: number;
  schein: Record<string, number>; warned: string[]; audits: number; lastNote?: string;
}
export const initialLegal = (): LegalState => ({ offers: [], lastOffer: -99, breaches: 0, kept: 0, fines: 0, schein: {}, warned: [], audits: 0 });

/** § 35a: Rechnung in Arbeits- und Materialkosten teilen (nur Privatkunden). */
export function invoiceSplit(amountNet: number, seg: CustomerSegment): { labor: number; material: number } | null {
  if (seg !== 'PRIVAT') return null;
  const material = Math.round(amountNet * LEGAL.materialShare * 100) / 100;
  return { labor: Math.round((amountNet - material) * 100) / 100, material };
}
/** Steuerlich absetzbarer Betrag für den Kunden (20 % der Arbeitskosten brutto, gedeckelt). */
export const s35aCredit = (inv: Pick<PendingInvoice, 'labor' | 'vatAmount'>): number => Math.min(LEGAL.s35aMaxCredit, Math.round(((inv.labor ?? 0) + (inv.vatAmount ?? 0)) * LEGAL.s35aRate * 100) / 100);
/** Wird nach dem Anlegen der Rechnung aufgerufen: ordnet Split zu, belohnt Loyalität. */
export function applyS35a(s: GameData, c: ActiveContract, inv: PendingInvoice): void {
  const sp = invoiceSplit(inv.amountNet, c.offer.segment); if (!sp) return;
  inv.labor = sp.labor; inv.material = sp.material; inv.s35a = true;
  c.clientLoyalty = Math.min(100, c.clientLoyalty + LEGAL.s35aLoyalty); c.satisfaction = Math.min(100, c.satisfaction + LEGAL.s35aSat);
  nudgeRep(s, 'PRIV', LEGAL.s35aRep);
}

// ---------------- Kundenschutz-Klausel ----------------
export const subContracts = (s: GameData): ActiveContract[] => s.contracts.filter((c) => c.offer.isSubcontractFromCorp);
export function legalOf(s: GameData): LegalState { return (s.legal ??= initialLegal()); }

/** Täglich: ab Tag 20 kann der Endkunde hinter einem Konzern-Sub-Auftrag einen Direktvertrag anbieten. */
export function legalTick(s: GameData, log: (t: 'INFO' | 'WARNING' | 'SUCCESS' | 'DANGER', x: string) => void): void {
  if (s.boss) return;
  const L = legalOf(s);
  L.offers = L.offers.filter((o) => {
    if (s.day < o.expiresDay) return s.contracts.some((c) => c.id === o.contractId);
    log('INFO', `📜 Das Direktangebot von ${o.clientName} ist verfallen (Kundenschutz-Klausel: nichts unternommen).`); return false;
  });
  const subs = subContracts(s);
  if (s.day >= 20 && subs.length && L.offers.length < 1 && s.day - L.lastOffer >= LEGAL.offerEvery && iso(`${s.day}|direct`) < 0.2) {
    const c = subs[Math.floor(iso(`${s.day}|dc`) * subs.length)];
    L.offers.push({ id: `dir_${s.day}_${c.id}`, contractId: c.id, clientName: c.offer.clientName.replace(' (Sub)', ''), day: s.day, expiresDay: s.day + LEGAL.offerTtl }); L.lastOffer = s.day;
    log('WARNING', `📜 Direktangebot: Der Endkunde hinter „${c.offer.title}“ möchte dich direkt beauftragen. Achtung: Kundenschutz-Klausel (Büro/Kunden → Recht).`);
  }
  weeklySchein(s, log);
}
export function answerDirect(s: GameData, id: string, takeIt: boolean): { ok: boolean; message: string } {
  const L = legalOf(s); const o = L.offers.find((x) => x.id === id); if (!o) return { ok: false, message: 'Angebot nicht mehr vorhanden.' };
  L.offers = L.offers.filter((x) => x.id !== id);
  if (!takeIt) { L.kept++; nudgeRep(s, 'BIZ', LEGAL.declineRepBiz); const c = s.contracts.find((x) => x.id === o.contractId); if (c) c.clientLoyalty = Math.min(100, c.clientLoyalty + 4); return { ok: true, message: `Abgelehnt – du hältst die Kundenschutz-Klausel ein. Gewerbe-Zuverlässigkeit +${LEGAL.declineRepBiz}, der Konzern vertraut dir mehr.` }; }
  L.breaches++; const pen = LEGAL.clausePenalty; L.fines += pen; s.cash -= pen; book(s, 'EVENTS', -pen, `Vertragsstrafe Kundenschutz-Klausel (${o.clientName})`);
  nudgeRep(s, 'BIZ', -LEGAL.clauseRepBiz);
  const c = s.contracts.find((x) => x.id === o.contractId); if (c) { s.contracts = s.contracts.filter((x) => x.id !== c.id); }
  return { ok: true, message: `Klausel verletzt: Vertragsstrafe ${pen} €, Gewerbe-Zuverlässigkeit −${LEGAL.clauseRepBiz}, der Konzern kündigt den Sub-Auftrag.` };
}

// ---------------- Scheinselbstständigkeit ----------------
export function schemeScores(s: GameData): SchemeScore[] {
  const own = s.contracts.length || 1; const byP = new Map<string, number>();
  for (const c of s.contracts) if (c.subcontractedToPartner && c.partnerId) byP.set(c.partnerId, (byP.get(c.partnerId) ?? 0) + 1);
  const L = s.legal?.schein ?? {};
  return [...byP.entries()].map(([partnerId, contracts]) => ({ partnerId, contracts, share: contracts / own, score: L[partnerId] ?? 0 }));
}
const overLimit = (x: SchemeScore) => x.contracts >= LEGAL.schein.perPartner || (x.contracts >= 2 && x.share >= LEGAL.schein.share);
function weeklySchein(s: GameData, log: (t: 'INFO' | 'WARNING' | 'SUCCESS' | 'DANGER', x: string) => void): void {
  if (s.day % 7 !== 0) return; const L = legalOf(s); const cur = schemeScores(s); const K = LEGAL.schein;
  for (const x of cur) {
    const prev = L.schein[x.partnerId] ?? 0; const next = overLimit(x) ? prev + K.weekUp : Math.max(0, prev - K.weekDown); L.schein[x.partnerId] = next;
    const name = liveCompetitor(s, x.partnerId)?.name ?? x.partnerId;
    if (next >= K.auditAt) {
      const fine = K.fine + 200 * x.contracts; L.audits++; L.fines += fine; s.cash -= fine; book(s, 'EVENTS', -fine, `Scheinselbstständigkeit: Prüfung Deutsche Rentenversicherung (${name})`);
      nudgeRep(s, 'BIZ', -K.repBiz); L.schein[x.partnerId] = K.resetTo; L.warned = L.warned.filter((w) => w !== x.partnerId);
      log('DANGER', `🏛 Statusfeststellung (Scheinselbstständigkeit): ${name} arbeitet fast nur für dich. Nachzahlung/Bußgeld ${fine} €, Gewerbe-Zuverlässigkeit −${K.repBiz}.`);
    } else if (next >= K.warnAt && !L.warned.includes(x.partnerId)) { L.warned.push(x.partnerId); log('WARNING', `⚠ Scheinselbstständigkeit: ${name} hat ${x.contracts} deiner Aufträge (${Math.round(x.share * 100)} %). Prüfrisiko steigt – Aufträge verteilen oder selbst fahren.`); }
  }
  for (const k of Object.keys(L.schein)) if (!cur.some((x) => x.partnerId === k)) { L.schein[k] = Math.max(0, L.schein[k] - K.weekDown); if (L.schein[k] <= 0) delete L.schein[k]; }
}
export const legalSegNudge = nudgeSeg;
