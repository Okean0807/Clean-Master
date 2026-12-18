/**
 * v1.60 Kleinteile (rein): Bestand, Verbrauch je Einsatz, Verträglichkeit und Wirkung.
 * Neutral, solange der Spieler nichts gekauft hat (`GameData.supx` fehlt) – der Bot ändert sich nicht.
 * Mangel-Strafen gelten nur für „verfolgte“ Artikel (schon einmal gekauft, jetzt leer); Warnungen erscheinen immer im Planer.
 * Prognose = Ergebnis: `visitInputs` liefert `sup` an `runVisit` (Verbrauch, Qualität) und `buildShiftPreview` (Qualität, Zeit).
 */
import type { ActiveContract, JobOffer, MachineItem } from '../types/game';
import type { GameData } from '../types/state';
import { SUP_BY_ID, PAD_IDS, SPONGE_IDS } from '../data/suppliesCatalog';
import { SURF_LABEL, type SurfTag } from '../data/chemCatalog';
import type { ShopId } from '../data/chemShops';
import { selOf, surfaceTags, type CompatIssue } from './chemCompat';
import { chemStorageCap } from './suppliers';

export interface SupPending { id: string; day: number; itemId: string; units: number; label: string }
export interface SupX {
  /** Bestand in Einheiten je Artikel (Schlüssel vorhanden = „verfolgt“) */ stock?: Record<string, number>;
  /** Vertrags-ID → gewähltes Pad/Schwamm */ sel?: Record<string, { pad?: string; sponge?: string }>;
  pending?: SupPending[]; spent?: Partial<Record<ShopId, number>>; orders?: number; saved?: number; /** verbrauchte Einheiten (Statistik) */ used?: number;
}
const r2 = (n: number): number => Math.round(n * 100) / 100;
export const supX = (s: GameData): SupX => (s.supx ??= {});
export const supStock = (s: Pick<GameData, 'supx'>, id: string): number => s.supx?.stock?.[id] ?? 0;
export const isTracked = (s: Pick<GameData, 'supx'>, id: string): boolean => s.supx?.stock?.[id] !== undefined;
const has = (s: Pick<GameData, 'supx'>, id: string): boolean => supStock(s, id) > 0.04;
/** Kleinteile-Regal: Kapazität wächst mit dem Chemielager (Platz in Fach-Einheiten). */
export const shelfCap = (s: GameData): number => Math.round(60 + chemStorageCap(s) * 0.4);
export const shelfUsed = (s: Pick<GameData, 'supx'>): number => {
  const x = s.supx; if (!x) return 0; let v = 0;
  for (const [id, n] of Object.entries(x.stock ?? {})) v += n * (SUP_BY_ID[id]?.vol ?? 0.1);
  for (const p of x.pending ?? []) v += p.units * (SUP_BY_ID[p.itemId]?.vol ?? 0.1);
  return r2(v);
};
export const shelfFree = (s: GameData): number => Math.max(0, r2(shelfCap(s) - shelfUsed(s)));
/** Einsätze (à 250 m²), die der Bestand noch reicht. */
export const visitsLeft = (s: Pick<GameData, 'supx'>, id: string): number => Math.round(supStock(s, id) * (SUP_BY_ID[id]?.life ?? 1) * 10) / 10;

const mk = (level: CompatIssue['level'], code: string, tpl: string, vars: Record<string, string>): CompatIssue => ({ level, code, tpl, vars, text: tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '') });
export interface SupUse { id: string; n: number }
export interface SupFx { q: number; hoursAdd: number; damage: number; chem: number; use: SupUse[]; issues: CompatIssue[]; hyg: number }
export const NO_SUP: SupFx = { q: 0, hoursAdd: 0, damage: 0, chem: 1, use: [], issues: [], hyg: 0 };

const GLASS_SVC = new Set(['ROLLLADEN', 'FASSADE_SOLAR', 'DACHRINNE', 'GLAS']);
const BAU_SVC = new Set(['BAUEND', 'WOHNUNGSEND']);
const BIO_SVC = new Set(['MESSIE', 'NOTDIENST_BIO', 'BRAND_WASSER']);
const SAN_SVC = new Set(['HAUSHALT', 'TREPPENHAUS', 'KITA_SCHULE', 'BEHOERDE', 'FERIENWOHNUNG', 'FITNESS', 'PRAXIS_RKI', 'PFLEGEHEIM', 'SUPERMARKT']);
export interface JobKind { glass: boolean; bau: boolean; floor: boolean; textile: boolean; san: boolean; rki: boolean; bio: boolean }
export function jobKind(o: Pick<JobOffer, 'serviceType' | 'surface' | 'title' | 'requiresRki'>): JobKind {
  const glass = o.surface === 'GLAS_METALL' || GLASS_SVC.has(o.serviceType); const bau = BAU_SVC.has(o.serviceType) || /baustelle|bau|farbe|kleber/i.test(o.title);
  const textile = o.surface === 'TEXTIL_POLSTER' || o.serviceType === 'TEPPICH_POLSTER';
  return { glass, bau, textile, floor: !glass && !textile, san: SAN_SVC.has(o.serviceType) || o.surface === 'SANITAER_FLIESEN', rki: !!o.requiresRki || o.serviceType === 'PRAXIS_RKI' || o.serviceType === 'REINRAUM', bio: BIO_SVC.has(o.serviceType) };
}
const areaK = (o: Pick<JobOffer, 'areaM2'>): number => Math.min(4, Math.max(0.4, o.areaM2 / 250));
/** Verbrauch je Einsatz (Einheiten) – rein aus Auftrag/Gerät/Auswahl. */
export function supNeeds(o: JobOffer, machine: Pick<MachineItem, 'category'> | undefined, sel: { pad?: string; sponge?: string } | undefined, ghs05: boolean): SupUse[] {
  const k = areaK(o); const kd = jobKind(o); const out: SupUse[] = []; const add = (id: string, mult = 1) => out.push({ id, n: r2((k * mult) / SUP_BY_ID[id].life * 1000) / 1000 });
  add('sack_klein'); add('hs_nitril');
  if (kd.glass) { add('gummi'); add('einwascher'); add('glastuch'); if (machine?.category === 'OSMOSE') add('harz'); if (kd.bau) { add('klingen'); add('glashobel'); } }
  if (kd.floor) {
    if (machine && machine.category !== 'MANUAL_SYSTEM' && machine.category !== 'VACUUM') { if (sel?.pad) add(sel.pad); if (machine.category === 'SCRUBBER') add('sauglippe'); } else if (kd.rki) { add('mopp_einweg'); } else add('mopp');
    if (kd.rki) { add('vlies_eimer'); add('mf_set'); }
  }
  if (kd.bau || kd.rki) add('hepa', 0.3); else if (kd.textile) add('vliesbeutel');
  if (kd.san) { add('mf_set'); if (sel?.sponge) add(sel.sponge); }
  if (kd.bau) { add('sack_gross'); add('ueberschuh'); add('maske_ffp2'); }
  if (kd.bio) { add('maske_ffp3'); add('sack_gross'); }
  if (ghs05) { add('hs_chem'); }
  return out.filter((u, i, a) => a.findIndex((x) => x.id === u.id) === i);
}
const DOSE: [string, number][] = [['wanddos', 0.25], ['hahn', 0.18], ['kappe', 0.15], ['kanisterschl', 0.1]];
/** Beste Dosier-Hilfe im Bestand (stapelt nicht): Faktor auf den Chemieverbrauch. */
export const dosingFactor = (s: Pick<GameData, 'supx'>): number => { for (const [id, v] of DOSE) if (has(s, id)) return 1 - v; return 1; };

/** Wirkung für Einsatz/Prognose. Ohne Kleinteile-Bestand: neutral. `chemQ` = Qualitäts-Abzug der Chemie-Verträglichkeit (für pH-Streifen). */
export function supFx(s: Pick<GameData, 'supx' | 'chemx'>, c: Pick<ActiveContract, 'id' | 'offer'>, machine: Pick<MachineItem, 'category'> | undefined, chemQ: number): SupFx {
  if (!s.supx) return NO_SUP;
  const o = c.offer; const kd = jobKind(o); const k = areaK(o); const sel = s.supx.sel?.[c.id]; const prod = selOf(s, c.id);
  const ghs05 = !!prod?.p.ghs.includes('GHS05'); const tags = surfaceTags(o);
  const use = supNeeds(o, machine, sel, ghs05); const issues: CompatIssue[] = [];
  let q = 0; let hoursAdd = 0; let damage = 0; let hyg = 0;
  const name = (id: string) => SUP_BY_ID[id].name;
  // Positive Ausstattung
  const chem = dosingFactor(s);
  if (kd.san || kd.rki) { if (has(s, 'mf_set')) hyg += 2; else if (has(s, 'mf_pack')) hyg += 1; if (kd.rki && has(s, 'vlies_eimer')) hyg += 3; if (kd.rki && has(s, 'mopp_einweg')) hyg += 2; if (kd.san && has(s, 'wc_set')) hyg += 1; }
  q += Math.min(6, hyg);
  if (kd.glass) { if (has(s, 'gummi')) q += 2; if (has(s, 'koecher')) hoursAdd -= 0.1 * k; if (kd.bau && has(s, 'glashobel') && has(s, 'klingen')) hoursAdd -= 0.3 * k; }
  if (kd.bau && !kd.glass && has(s, 'pad_melamin') && tags.includes('FEINSTEIN')) q += 2;
  if ((has(s, 'hepa')) && (kd.bau || kd.rki || kd.textile)) q += 2;
  if (has(s, 'etiketten') && has(s, 'sprueh')) q += 2;
  // Pad / Schwamm (Auswahl im Planer)
  const padIt = sel?.pad && has(s, sel.pad) ? SUP_BY_ID[sel.pad] : undefined;
  if (padIt && machine && kd.floor) {
    const badT = tags.filter((t) => padIt.bad.includes(t)); const okT = tags.some((t) => padIt.ok.includes(t));
    if (badT.length) { q -= 14; damage += 0.12; issues.push(mk('WARN', 'pad-bad', '{p} auf {s}: Kratzer-Risiko – anderes Pad wählen.', { p: padIt.name, s: SURF_LABEL[badT[0]] })); }
    else if (okT) q += 2;
  } else if (sel?.pad && !has(s, sel.pad) && machine && kd.floor) issues.push(mk('WARN', 'pad-none', '{p} nicht im Lager – ohne Pad leidet die Reinigungswirkung.', { p: name(sel.pad) }));
  const spIt = sel?.sponge && has(s, sel.sponge) ? SUP_BY_ID[sel.sponge] : undefined;
  if (spIt && (kd.san || kd.floor)) {
    const badT = tags.filter((t) => spIt.bad.includes(t));
    if (badT.length) { q -= 10; damage += 0.1; issues.push(mk('WARN', 'sponge-bad', '{p} auf {s}: zerkratzt die Oberfläche.', { p: spIt.name, s: SURF_LABEL[badT[0]] })); }
    else if (spIt.id === 'schwamm_w') q += 1;
  }
  // Osmose-Harz
  if (machine?.category === 'OSMOSE') {
    if (isTracked(s, 'harz') && !has(s, 'harz')) { q -= 12; issues.push(mk('WARN', 'resin-out', 'Mischbettharz leer: Osmose-Wasser hinterlässt weiße Flecken (−12 Qualität).', {})); }
    else if (!isTracked(s, 'harz')) issues.push(mk('INFO', 'resin-untracked', 'Osmose braucht Mischbettharz – ohne Vorrat droht Fleckenbildung (jetzt im Kleinteile-Shop besorgen).', {}));
    else { q += 2; if (has(s, 'tds') && visitsLeft(s, 'harz') < 6) issues.push(mk('WARN', 'resin-low', 'TDS-Warnung: Harz reicht nur noch für wenige Einsätze.', {})); }
  }
  // PSA bei GHS05
  if (ghs05 && !(has(s, 'hs_chem') && has(s, 'brille'))) {
    issues.push(mk('WARN', 'ppe-missing', 'GHS05 ohne Chemikalienhandschuhe (EN 374) und Schutzbrille – Verletzungs- und Kontrollrisiko.', {}));
    if (isTracked(s, 'hs_chem') || isTracked(s, 'brille')) q -= 3;
  }
  // Mangel verfolgter Verbrauchsartikel
  let shortage = 0;
  for (const u of use) if (isTracked(s, u.id) && !has(s, u.id) && SUP_BY_ID[u.id].life <= 100 && u.id !== 'harz' && !(u.id === 'hs_chem' && ghs05)) { shortage++; hoursAdd += 0.12 * k; if (shortage <= 3) issues.push(mk('WARN', `out:${u.id}`, '{p} aufgebraucht – Nachschub fehlt (langsamer, Qualität −).', { p: name(u.id) })); }
  q -= Math.min(6, shortage * 2);
  // pH-Streifen mildern Fehlgriffe der Chemie
  if (chemQ < 0 && has(s, 'phstrips')) { q += Math.ceil(-chemQ * 0.3); use.push({ id: 'phstrips', n: r2(1 / SUP_BY_ID.phstrips.life * 1000) / 1000 }); }
  return { q, hoursAdd: Math.max(-0.6, r2(hoursAdd)), damage: Math.min(0.4, damage), chem, use, issues, hyg };
}
/** Verbrauch buchen (nur vorhandene Artikel; keine Neuanlage). */
export function consumeSup(s: GameData, use: SupUse[]): void {
  const st = s.supx?.stock; if (!st) return;
  for (const u of use) if (st[u.id] !== undefined) { const before = st[u.id]; st[u.id] = Math.max(0, r2(before - u.n)); s.supx!.used = r2((s.supx!.used ?? 0) + (before - st[u.id])); }
}
export const SUP_PAD_SET = new Set<string>(PAD_IDS); export const SUP_SPONGE_SET = new Set<string>(SPONGE_IDS);
/** Pad/Schwamm für einen Vertrag wählen (leer = keine Wahl). */
export function setSupSel(s: GameData, contractId: string, patch: { pad?: string | null; sponge?: string | null }): { ok: boolean; message: string } {
  if (!s.contracts.some((c) => c.id === contractId)) return { ok: false, message: 'Vertrag nicht gefunden.' };
  const cur = { ...s.supx?.sel?.[contractId] };
  if (patch.pad !== undefined) { if (patch.pad && !SUP_PAD_SET.has(patch.pad)) return { ok: false, message: 'Pad nicht wählbar.' }; if (patch.pad) cur.pad = patch.pad; else delete cur.pad; }
  if (patch.sponge !== undefined) { if (patch.sponge && !SUP_SPONGE_SET.has(patch.sponge)) return { ok: false, message: 'Schwamm nicht wählbar.' }; if (patch.sponge) cur.sponge = patch.sponge; else delete cur.sponge; }
  const sel = { ...s.supx?.sel, [contractId]: cur }; if (!cur.pad && !cur.sponge) delete sel[contractId];
  s.supx = { ...s.supx, sel }; return { ok: true, message: 'Auswahl gespeichert.' };
}
export const TAG_LABEL = (t: SurfTag): string => SURF_LABEL[t];
