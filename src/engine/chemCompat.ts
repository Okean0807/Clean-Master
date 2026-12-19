/**
 * v1.59 Chemie-Verträglichkeit (rein): Produkt ↔ Oberfläche/Gerät/Nachweis. Wirkung nur, wenn der Spieler für einen Vertrag ein Produkt
 * gewählt hat (`GameData.chemx.sel`) – ohne Wahl neutral (Bot-neutral, v1.58-Spielstände unverändert).
 * Prognose = Ergebnis: `visitInputs` liefert die Wirkung an `runVisit` und `buildShiftPreview` (Qualität, Zeit, Schaden, Geräteverschleiß).
 */
import type { ActiveContract, ChemicalBrandId, JobOffer, MachineItem, PhGroup } from '../types/game';
import type { GameData } from '../types/state';
import { PRODUCT_BY_ID, type ChemProduct, type SurfTag, SURF_LABEL, GHS_INFO } from '../data/chemCatalog';
import type { ShopId } from '../data/chemShops';
import { SHOPS } from '../data/chemShops';

export interface ChemPending { id: string; day: number; brand: ChemicalBrandId; ph: PhGroup; eq: number; real: number; /** v1.65 Gebindegröße */ pack?: number; label: string; gran?: string }
export interface ChemX {
  /** Vertrags-ID → `produktId@KANAL` (gewähltes Produkt der Einsatzplanung) */ sel?: Record<string, string>;
  /** Echte Liter je Standard-Liter (Marke|pH) – Lagerplatz */ rpe?: Record<string, number>; /** Entschäumer-Bestand in Litern */ entsch?: number; /** v1.65: gekaufte Gebindegrößen je Marke|pH (neueste zuerst) */ pk?: Record<string, number[]>;
  pending?: ChemPending[]; spent?: Partial<Record<ShopId, number>>; orders?: number; saved?: number; /** Granulat-Bestand (kg) */ gran?: Record<string, number>;
}
export type CompatLevel = 'BLOCK' | 'WARN' | 'INFO';
/** `tpl`/`vars` = lokalisierbares Muster (UI: `t(tpl, vars)` mit übersetzten Werten); `text` = fertiger deutscher Satz. */
export interface CompatIssue { level: CompatLevel; code: string; text: string; tpl: string; vars: Record<string, string> }
const mk = (level: CompatLevel, code: string, tpl: string, vars: Record<string, string>): CompatIssue => ({ level, code, tpl, vars, text: tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '') });
export interface CompatFx { q: number; damage: number; hoursAdd: number; wear: number; complaint: number; foamUse: boolean; issues: CompatIssue[] }
export const NO_COMPAT: CompatFx = { q: 0, damage: 0, hoursAdd: 0, wear: 1, complaint: 1, foamUse: false, issues: [] };

/** Oberflächen-Merkmale eines Auftrags (aus Oberfläche, Auftragsart und Titel). */
export function surfaceTags(o: Pick<JobOffer, 'surface' | 'serviceType' | 'title'>): SurfTag[] {
  const t = new Set<SurfTag>(); const title = o.title.toLowerCase();
  ({ STANDARD_PVC: ['PVC'], MARMOR_NATURSTEIN: ['MARMOR'], PARKETT: ['PARKETT'], GLAS_METALL: ['GLAS'], SANITAER_FLIESEN: ['FLIESE', 'CHROM'], TEXTIL_POLSTER: ['TEXTIL'], INDUSTRIEBETON: ['BETON'] } as Record<string, SurfTag[]>)[o.surface]?.forEach((x) => t.add(x));
  if (o.serviceType === 'SERVERRAUM' || o.serviceType === 'REINRAUM') t.add('ESD');
  if (o.serviceType === 'FASSADE_SOLAR') { t.add('ALU'); if (/photovoltaik|solar/.test(title)) t.add('PV'); }
  if (o.serviceType === 'ROLLLADEN') t.add('ACRYL');
  if (/linoleum/.test(title)) t.add('LINO');
  if (/acryl|hochglanz|glanz/.test(title)) t.add('ACRYL');
  if (/feinsteinzeug/.test(title)) t.add('FEINSTEIN');
  if (/edelstahl|küche/.test(title) || o.serviceType === 'SUPERMARKT') t.add('EDELSTAHL');
  if (o.serviceType === 'MESSIE' || o.serviceType === 'HAUSHALT') t.add('KUNSTSTOFF');
  return [...t];
}
export const splitSel = (v: string | undefined): { p: ChemProduct; shop?: ShopId } | null => { if (!v) return null; const [id, sh] = v.split('@'); const p = PRODUCT_BY_ID[id]; return p ? { p, shop: sh as ShopId | undefined } : null; };
export const selOf = (s: Pick<GameData, 'chemx'>, contractId: string) => splitSel(s.chemx?.sel?.[contractId]);

const bigJob = (o: JobOffer): boolean => o.areaM2 >= 400 || o.segment === 'GROSSKONZERN' || o.serviceType === 'BEHOERDE' || !!o.requiresRki;
/** Verträglichkeitsprüfung eines Produkts für einen Auftrag (rein, für Planer-Warnungen und Wirkung). */
export function checkProduct(p: ChemProduct, o: JobOffer, ctx: { shop?: ShopId; machine?: Pick<MachineItem, 'category' | 'name'>; entsch?: number } = {}): CompatIssue[] {
  const out: CompatIssue[] = []; const tags = surfaceTags(o); const isStone = tags.includes('MARMOR');
  for (const tg of tags) if (p.bad.includes(tg)) {
    const why = p.phHi <= 2 && tg === 'MARMOR' ? 'Säure zerfrisst Kalkstein/Marmor (Schleier, Verlust des Glanzes)' : p.phLo >= 12 && tg === 'LINO' ? 'zu stark alkalisch – zerstört das Linoleum' : p.id === 'scheuermilch' && tg === 'ACRYL' ? 'Scheuerkörper zerkratzen den Glanz' : p.id === 'polymer' && tg === 'ESD' ? 'Polymerfilm isoliert – ESD-Ableitfähigkeit verloren' : 'ungeeignet';
    out.push(mk('BLOCK', `bad:${tg}`, '{p} auf {s}: {why}.', { p: p.name, s: SURF_LABEL[tg], why }));
  }
  if (tags.includes('ESD') && !p.ok.includes('ESD')) out.push(mk('WARN', 'esd', '{p} ist nicht ESD-geeignet – Ableitfähigkeit im Serverraum/Reinraum gefährdet.', { p: p.name }));
  if (isStone && p.phHi < 6 && !p.bad.includes('MARMOR')) out.push(mk('WARN', 'stone-acid', '{p} ist sauer – Naturstein nur mit säurefreiem Mittel.', { p: p.name }));
  if (o.requiresRki && !p.appr.includes('VAH')) out.push(mk('BLOCK', 'rki', '{p} ist nicht VAH/RKI-gelistet – für diesen Auftrag nicht zulässig.', { p: p.name }));
  if (o.requiresEco && !p.appr.includes('OEKO')) out.push(mk('WARN', 'eco', '{p} hat kein Öko-Siegel (EU-Ecolabel/C2C) – Auftrag verlangt Öko-Reinigung.', { p: p.name }));
  if ((/haccp|großküche/i.test(o.title) || o.serviceType === 'SUPERMARKT') && !p.appr.includes('HACCP')) out.push(mk('WARN', 'haccp', '{p} hat keinen IHO/HACCP-Nachweis – im Lebensmittelbereich nicht freigegeben.', { p: p.name }));
  const sh = ctx.shop ? SHOPS[ctx.shop] : null;
  if (sh && sh.bigPenalty > 0 && bigJob(o)) out.push(mk('WARN', 'retail', 'Ware aus {shop}: kein Profi-Nachweis – bei großen/öffentlichen Aufträgen wirkt das unprofessionell.', { shop: sh.name }));
  if (ctx.machine?.category === 'SCRUBBER' && p.foam !== 'SCHAUMARM' && !(ctx.entsch && ctx.entsch > 0.05)) out.push(mk('WARN', 'foam', '{p} schäumt – in der Scheuersaugmaschine nur mit Entschäumer (Tempo −, Verschleiß +).', { p: p.name }));
  if (p.ghs.some((g) => GHS_INFO[g].ppe)) out.push(mk('INFO', 'ppe', '{g}: Handschuhe & Schutzbrille tragen.', { g: p.ghs.filter((g) => GHS_INFO[g].ppe).join(' ') }));
  return out;
}
/** Wirkung für Einsatz/Prognose. Ohne gewähltes Produkt: neutral. */
export function compatFx(s: Pick<GameData, 'chemx'>, c: Pick<ActiveContract, 'id' | 'offer'>, machine?: Pick<MachineItem, 'category' | 'name'>): CompatFx {
  const sel = selOf(s, c.id); if (!sel) return NO_COMPAT;
  const issues = checkProduct(sel.p, c.offer, { shop: sel.shop, machine, entsch: s.chemx?.entsch });
  let q = 0, damage = 0, hoursAdd = 0, wear = 1, complaint = 1; let foamUse = false;
  for (const i of issues) {
    if (i.code.startsWith('bad:')) { q -= 26; damage += 0.2; complaint *= 1.5; }
    else if (i.code === 'rki') { q -= 30; complaint *= 1.4; } else if (i.code === 'esd') { q -= 12; damage += 0.1; }
    else if (i.code === 'stone-acid') { q -= 10; damage += 0.08; } else if (i.code === 'eco') q -= 8; else if (i.code === 'haccp') q -= 8;
    else if (i.code === 'retail') { q -= SHOPS[sel.shop!].bigPenalty; complaint *= 1.1; }
    else if (i.code === 'foam') { foamUse = true; hoursAdd += 0.15 * Math.max(0.5, (c.offer.areaM2 / 250)); wear *= 1.5; q -= 2; }
  }
  if (machine?.category === 'SCRUBBER' && sel.p.foam !== 'SCHAUMARM' && (s.chemx?.entsch ?? 0) > 0.05) foamUse = true; // Entschäumer wird verbraucht
  return { q, damage: Math.min(0.6, damage), hoursAdd: Math.round(hoursAdd * 100) / 100, wear, complaint, foamUse, issues };
}
/** Echte Liter im Lager (Standard-Liter × Liter je Standard-Liter) – zählt für den Lagerplatz. */
export const realStock = (s: Pick<GameData, 'chemicals' | 'chemx'>): number => Math.round(s.chemicals.reduce((a, c) => a + c.litersRemaining * (s.chemx?.rpe?.[`${c.brandId}|${c.phGroup}`] ?? 1), 0) * 10) / 10;
/** Produkt für einen Vertrag festlegen (setzt auch das Lagerpaar Marke/pH) bzw. Wahl aufheben. */
export function setContractProduct(s: GameData, contractId: string, key: string | null): { ok: boolean; message: string } {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  if (!key) { if (s.chemx?.sel) { const n = { ...s.chemx.sel }; delete n[contractId]; s.chemx = { ...s.chemx, sel: n }; } return { ok: true, message: 'Produktwahl aufgehoben – Standard-Chemie des Vertrags.' }; }
  const sp = splitSel(key); if (!sp || sp.p.granulate) return { ok: false, message: 'Produkt nicht wählbar.' };
  c.selectedBrand = sp.p.serves; c.selectedPh = sp.p.ph; s.chemx = { ...s.chemx, sel: { ...s.chemx?.sel, [contractId]: key } };
  const bad = checkProduct(sp.p, c.offer, { shop: sp.shop }).filter((i) => i.level === 'BLOCK');
  return { ok: true, message: `${sp.p.name} für „${c.offer.title}“ gewählt.${bad.length ? ` ⚠️ ${bad[0].text}` : ''}` };
}
