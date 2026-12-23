/**
 * v1.55 Auftragsvorlagen: wöchentliche Profil-Anfragen (Hash-Strom, Spiel-RNG unberührt), Freischaltung, Saison-Gewichtung und
 * Upsell (Zusatzaufträge bei Stammkunden). Der Wirtschafts-Bot ignoriert `tpl`/`upsell`-Angebote → Balance unberührt.
 */
import type { JobOffer, ServiceType } from '../types/game';
import type { GameData } from '../types/state';
import { SERVICES } from '../data/catalog';
import { ANNUAL_TPL, SERVICE_TPLS, TPL_BY_ID, type ServiceTpl } from '../data/catalogServices';
import { SPEC_OF } from '../data/specializations';
import { seasonOf, type SeasonId } from './season';
import { iso } from './dynamics';
import { hashStr, mulberry32, pick, randInt } from './rng';
import { serviceStageOf } from './serviceReq';
import { tplLines, tplMissing } from './specializationReady';
import { specLead, specOf } from './specialization';

/** Vorlage erscheint, wenn: „Alles sofort“, Profil gewählt, Firmenstufe reicht, oder passende Profil-Ausstattung (Pflichtposition) vorhanden ist. */
export function tplUnlocked(s: GameData, tpl: ServiceTpl): boolean {
  if (s.guidance === 'VOLL') return true;
  if (specOf(s).chosen.includes(tpl.spec)) return true;
  if (tpl.stage <= serviceStageOf(s)) return true;
  const have = tplLines(s, tpl).filter((l) => l.kind === 'MUST' && l.have).length;
  return tpl.must.length > 0 && have === tpl.must.length && s.day >= 10;
}
/** Saison-Gewicht einer Vorlage: in Saison ×3, sonst ×0,4; Profil ×2,5. */
export const tplWeight = (s: GameData, tpl: ServiceTpl, se: SeasonId = seasonOf(s.day)): number => (tpl.seasons.includes(se) ? 3 : 0.4) * (specOf(s).chosen.includes(tpl.spec) ? 2.5 : 1);
export function buildTplOffer(s: GameData, tpl: ServiceTpl, seed: string): JobOffer {
  const r = mulberry32(hashStr(seed)); const def = SERVICES[tpl.type]; const districts = s.setup!.districts;
  const segment = pick(r, tpl.segs); const clientName = pick(r, tpl.clients);
  let district = pick(r, districts);
  if (segment === 'GROSSKONZERN' || segment === 'MITTELSTAND') { const rich = districts.filter((d) => d.incomeClass !== 'BRENNPUNKT'); if (district.incomeClass === 'BRENNPUNKT' && rich.length) district = pick(r, rich); }
  const areaM2 = Math.round(randInt(r, tpl.area[0], tpl.area[1]) / 5) * 5;
  const regular = tpl.fmt === 'REGULAR' || tpl.fmt === 'TENDER' && !!tpl.freq;
  const urgent = tpl.fmt === 'NOTDIENST';
  return {
    id: `job_tpl_${(hashStr(seed) >>> 0).toString(36)}`, title: `${tpl.label} – ${clientName}`, clientName, segment, serviceType: tpl.type, districtId: district.id, areaM2,
    surface: tpl.surface ?? pick(r, def.surfaces), pollution: tpl.pollution ?? pick(r, ['LEICHT', 'MITTEL', 'MITTEL', 'STARK'] as const),
    requiredShift: pick(r, def.shifts), frequencyPerWeek: regular && tpl.freq ? randInt(r, tpl.freq[0], tpl.freq[1]) : 0, isUrgentNotdienst: urgent,
    requiresEco: tpl.must.some((m) => m.k === 'C' && m.tag === 'OEKO'), requiresRki: tpl.must.some((m) => m.k === 'C' && m.tag === 'RKI'), requiresHeightCert: !!tpl.height,
    maxNoiseDb: tpl.fam === 'MEDIZIN' ? 62 : undefined,
    paymentTermDays: tpl.id === 'u_office_tender' ? 55 : segment === 'GROSSKONZERN' ? 45 : segment === 'PRIVAT' ? 7 : 30,
    expiresInDays: urgent ? 2 : tpl.fmt === 'TENDER' ? 12 : randInt(r, 6, 14), tpl: tpl.id, rateRef: tpl.rate,
  };
}
const openTpl = (s: GameData) => s.offers.filter((o) => o.tpl && !o.upsell).length;
/** Wöchentlich 0–2 Profil-Anfragen. Ohne Profil seltener (Allrounder sieht Nischen, aber weniger); jedes Profil erhöht Anzahl und Chance. */
export function weeklyTplOffers(s: GameData): JobOffer[] {
  if (!s.setup) return [];
  const week = Math.floor(s.day / 7); const lead = specLead(s); const chosen = specOf(s).chosen.length > 0;
  if (s.day < 8 || openTpl(s) >= (chosen ? 5 : 3)) return [];
  const pool = SERVICE_TPLS.filter((t) => tplUnlocked(s, t)); if (!pool.length) return [];
  const out: JobOffer[] = []; const n = (iso(`tpl|${week}`) < 0.4 + lead ? 1 : 0) + (chosen && iso(`tpl2|${week}`) < lead ? 1 : 0);
  const taken = new Set<string>();
  for (let k = 0; k < n; k++) {
    const w = pool.filter((t) => !taken.has(t.id)).map((t) => ({ t, w: tplWeight(s, t) })); const tot = w.reduce((a, x) => a + x.w, 0); if (!tot) break;
    let x = iso(`tplp|${week}|${k}`) * tot; let tpl = w[w.length - 1].t; for (const e of w) { x -= e.w; if (x <= 0) { tpl = e.t; break; } }
    taken.add(tpl.id); out.push(buildTplOffer(s, tpl, `tpl|${tpl.id}|${week}|${k}`));
  }
  return out;
}
/** Was ist in dieser Saison gefragt? (Anzeige) – Vorlagen der aktuellen Saison, Profil zuerst. */
export const seasonTpls = (s: GameData): ServiceTpl[] => SERVICE_TPLS.filter((t) => t.seasons.includes(seasonOf(s.day)) && t.seasons.length < 4).sort((a, b) => tplWeight(s, b) - tplWeight(s, a)).slice(0, 6);

// ---------- Upsell ----------
export const UPSELL_COOLDOWN = 28; export const UPSELL_WIN = 0.3;
/** Welche Zusatzleistungen passen zu einer Leistungsart des Stammkunden (Vorlagen-IDs). */
const UPSELL: Partial<Record<ServiceType, string[]>> = {
  UNTERHALT: ['f_pvc', 'f_teppich', 'g_wintergarten'], BEHOERDE: ['f_pvc', 'f_teppich'], KITA_SCHULE: ['f_pvc', 'f_teppich'], SUPERMARKT: ['f_pvc', 'g_wintergarten'], FITNESS: ['f_pvc', 'f_teppich'],
  PRAXIS_RKI: ['f_pvc', 'f_teppich', 'g_wintergarten'], PFLEGEHEIM: ['f_pvc', 'f_teppich'], TREPPENHAUS: ['f_stein', 'g_wintergarten'], FERIENWOHNUNG: ['f_teppich', 'g_wintergarten'], AUTOHAUS: ['f_pvc', 'g_wintergarten'], HAUSHALT: ['f_teppich', 'g_wintergarten'],
};
export const upsellTpls = (type: ServiceType): ServiceTpl[] => (UPSELL[type] ?? []).map((id) => TPL_BY_ID[id]).filter(Boolean);
export const upsellEligible = (c: GameData['contracts'][number]): boolean => c.offer.frequencyPerWeek > 0 && !c.ending && (UPSELL[c.offer.serviceType]?.length ?? 0) > 0 && !c.offer.isSubcontractFromCorp;
const upsellOffer = (c: GameData['contracts'][number], tpl: ServiceTpl, key: string): JobOffer => {
  const r = mulberry32(hashStr(key)); const area = Math.min(tpl.area[1], Math.max(tpl.area[0], Math.round(c.offer.areaM2 * 0.5 / 5) * 5));
  return {
    id: `job_ups_${(hashStr(key) >>> 0).toString(36)}`, title: `${tpl.label} – ${c.offer.clientName} (Zusatzauftrag)`, clientName: c.offer.clientName, segment: c.offer.segment, serviceType: tpl.type,
    districtId: c.offer.districtId, areaM2: area, surface: tpl.surface ?? c.offer.surface, pollution: 'MITTEL', requiredShift: pick(r, SERVICES[tpl.type].shifts), frequencyPerWeek: 0,
    isUrgentNotdienst: false, requiresEco: c.offer.requiresEco, requiresRki: false, requiresHeightCert: !!tpl.height, paymentTermDays: c.offer.paymentTermDays, expiresInDays: 10, tpl: tpl.id, rateRef: tpl.rate, upsell: c.id,
  };
};
const pushUpsell = (s: GameData, c: GameData['contracts'][number], key: string): ServiceTpl => {
  const list = upsellTpls(c.offer.serviceType); const tpl = list[Math.floor(iso(`upst|${key}`) * list.length) % list.length]; const st = specOf(s);
  s.offers.push(upsellOffer(c, tpl, key)); s.spec = { ...st, lastUpsell: { ...st.lastUpsell, [c.id]: s.day }, upsellOffered: st.upsellOffered + 1, upsellRes: { ...(st.upsellRes ?? {}), [c.id]: { day: s.day, st: 'OPEN' } } }; return tpl;
};
export const upsellOpen = (s: Pick<GameData, 'offers'>, contractId: string): JobOffer | undefined => s.offers.find((o) => o.upsell === contractId);
export const upsellCooldownLeft = (s: GameData, contractId: string): number => Math.max(0, UPSELL_COOLDOWN - (s.day - (specOf(s).lastUpsell[contractId] ?? -99)));
/** Wöchentlich: höchstens ein neues Zusatzangebot (max. 2 offen), Abklingzeit je Vertrag. Stammkunden öfter. */
export function upsellTick(s: GameData): string | null {
  if (!s.setup || s.day < 14 || s.offers.filter((o) => o.upsell).length >= 2) return null; const week = Math.floor(s.day / 7);
  const cands = s.contracts.filter((c) => upsellEligible(c) && upsellCooldownLeft(s, c.id) === 0 && c.satisfaction >= 55 && !upsellOpen(s, c.id));
  if (!cands.length) return null;
  const c = cands[Math.floor(iso(`ups|${week}`) * cands.length) % cands.length]; const rec = s.customers[c.offer.clientName];
  const p = 0.12 + (rec?.status === 'VIP_PARTNER' ? 0.12 : rec?.status === 'STAMMKUNDE' ? 0.06 : 0) + (c.satisfaction >= 80 ? 0.05 : 0);
  if (iso(`upsp|${week}|${c.id}`) >= p) return null;
  const tpl = pushUpsell(s, c, `ups|${c.id}|${week}`);
  return `🤝 Zusatzauftrag: ${c.offer.clientName} fragt „${tpl.label}“ an – hohe Zusage-Chance (Stammkunde).`;
}
/** Spieler fragt aktiv nach Zusatzleistungen: Erfolg hängt von Zufriedenheit/Status ab (Hash), Abklingzeit gilt in jedem Fall. */
export function askUpsell(s: GameData, contractId: string): { ok: boolean; message: string } {
  const c = s.contracts.find((x) => x.id === contractId); if (!c) return { ok: false, message: 'Vertrag nicht gefunden.' };
  if (!upsellEligible(c)) return { ok: false, message: 'Für diese Leistung gibt es keine passende Zusatzleistung.' };
  if (upsellOpen(s, c.id)) return { ok: false, message: 'Es liegt schon ein Zusatzangebot dieses Kunden vor (Büro → Angebote).' };
  const left = upsellCooldownLeft(s, c.id); if (left > 0) return { ok: false, message: `Der Kunde wurde gerade angesprochen – in ${left} Tagen wieder.` };
  const rec = s.customers[c.offer.clientName]; const p = Math.min(0.85, 0.3 + (c.satisfaction - 55) / 100 + (rec?.status === 'VIP_PARTNER' ? 0.15 : rec?.status === 'STAMMKUNDE' ? 0.08 : 0));
  if (iso(`upsa|${s.day}|${c.id}`) >= p) { const st = specOf(s); s.spec = { ...st, lastUpsell: { ...st.lastUpsell, [c.id]: s.day - UPSELL_COOLDOWN + 14 }, upsellRes: { ...(st.upsellRes ?? {}), [c.id]: { day: s.day, st: 'DECLINED' } } }; return { ok: true, message: `${c.offer.clientName} hat aktuell keinen Bedarf – frag in 14 Tagen erneut.` }; }
  const tpl = pushUpsell(s, c, `upsa|${c.id}|${s.day}`); return { ok: true, message: `${c.offer.clientName} interessiert sich für „${tpl.label}“ – Angebot unter Büro → Angebote.` };
}

// ---------- v1.73.1: Jahres-Grundreinigung Treppenhaus ----------
export const ANNUAL = { period: 360, loyalDays: 105, loyalty: 60, lateDays: 300, minSat: 50 } as const;
type Con = GameData['contracts'][number];
export const isStairContract = (c: Con): boolean => c.offer.serviceType === 'TREPPENHAUS' && c.offer.frequencyPerWeek > 0 && !c.offer.isSubcontractFromCorp;
/** Schlüssel je Objekt (nicht je Vertrag): auch nach Neuabschluss höchstens 1× in 360 Tagen. */
export const annualKey = (o: Pick<JobOffer, 'clientName' | 'districtId' | 'areaM2'>): string => `${o.clientName}|${o.districtId}|${o.areaM2}`;
/** Tage bis zur frühestmöglichen Anfrage: treue Kunden nach 105 Tagen, sonst nach 300 Tagen Vertragslaufzeit; danach alle 360 Tage. */
export function annualDaysLeft(s: GameData, c: Con): number {
  const last = specOf(s).annualGr?.[annualKey(c.offer)];
  if (last !== undefined) return Math.max(0, ANNUAL.period - (s.day - last));
  return Math.max(0, (c.clientLoyalty >= ANNUAL.loyalty ? ANNUAL.loyalDays : ANNUAL.lateDays) - c.weeksActive * 7);
}
/** Behandelte Fläche: Stufen/Podeste/Sockel ≈ halbe Treppenhausfläche + 65 m² Keller, Geländer und Eingang. */
export const annualArea = (areaM2: number): number => Math.min(ANNUAL_TPL.area[1], Math.max(ANNUAL_TPL.area[0], Math.round((areaM2 * 0.5 + 65) / 5) * 5));
export const annualOffer = (s: Pick<GameData, 'day'>, c: Con): JobOffer => ({
  id: `job_jgr_${(hashStr(`${annualKey(c.offer)}|${s.day}`) >>> 0).toString(36)}`, title: `${ANNUAL_TPL.label} – ${c.offer.clientName}`, clientName: c.offer.clientName, segment: c.offer.segment, serviceType: ANNUAL_TPL.type,
  districtId: c.offer.districtId, areaM2: annualArea(c.offer.areaM2), surface: c.offer.surface, pollution: 'STARK', requiredShift: 'TAG', frequencyPerWeek: 0, isUrgentNotdienst: false, requiresEco: c.offer.requiresEco, requiresRki: false,
  paymentTermDays: c.offer.paymentTermDays, expiresInDays: 14, tpl: ANNUAL_TPL.id, rateRef: ANNUAL_TPL.rate, upsell: c.id,
});
/** Wöchentlich: höchstens eine Anfrage; Objekte mit der längsten Laufzeit zuerst. Ohne Zufall. */
export function annualTick(s: GameData): string | null {
  if (!s.setup) return null;
  const c = s.contracts.filter((x) => isStairContract(x) && !x.ending && x.satisfaction >= ANNUAL.minSat && annualDaysLeft(s, x) === 0 && !upsellOpen(s, x.id)).sort((a, b) => b.weeksActive - a.weeksActive || (a.id < b.id ? -1 : 1))[0];
  if (!c) return null; const st = specOf(s); s.offers.push(annualOffer(s, c));
  s.spec = { ...st, annualGr: { ...(st.annualGr ?? {}), [annualKey(c.offer)]: s.day }, upsellOffered: st.upsellOffered + 1, upsellRes: { ...(st.upsellRes ?? {}), [c.id]: { day: s.day, st: 'OPEN' } } };
  return `🧽 ${c.offer.clientName} bestellt die Jahres-Grundreinigung für das Treppenhaus – Angebot unter Büro → Angebote (hohe Zusage-Chance).`;
}
export const specOfType = (t: ServiceType) => SPEC_OF[t];
export { tplMissing };
