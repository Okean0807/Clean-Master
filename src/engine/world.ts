/**
 * v1.7 Lebendiger Markt: neue Firmen entstehen (Profile: Dumping, Großobjekte, Spezial, unzuverlässig), geraten in Krisen und
 * gehen pleite. Daraus entstehen „heiße“ Aufträge (weniger Konkurrenz) und freie Fachkräfte. Jede Firma hat eine Beziehung zum
 * Spieler (Konkurrent · Neutral · Partner), die B2B-Angebote, Abwerbung und Reaktionen steuert.
 * Reine Funktionen auf einer Kopie; Katalog-Konkurrenz bleibt über `liveCompetitors` erreichbar.
 */
import { lgOf, lgRate } from '../data/tarifRtv';
import { modeMods, bossAllows } from './hardcore';
import { changeRole } from './career';
import { GROW, SIZE_INFO, applyGrowth, fleetOf, growChance, MERGER, canBuy, canBeTarget, applyMerger } from './growth';
import type { CompetitorFirm, Employee } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID } from '../data/catalog';
import { MINIJOB_LIMIT, plannedMonthlyPay } from './tenderEngine';
import { liveCompetitors } from './competitors';
import { book, areaNote, supplyNote } from './ledger';
import { cloneData } from './clone';
import { generateOffer } from './jobGenerator';
import { makeSpecialist } from './specialist';
import { cityMessage } from './union';
import { postMessage, channelOpen, type Message } from './commsCore';
import { PROFILE, TIER_REL, initialWorld, stanceOf, worldAsCompetitor, type FirmProfile, type Stance, type WorldFirm } from './worldTypes';
import { chance, clamp, pick, randInt, pureId, uid, type Rng } from './rng';
import { spendArea, areaCheck } from './spend';
import { insolvencyAftermath, livingStream, noteLeave, firmCount } from './livingWorld';

export const MAX_ACTIVE_FIRMS = 4;
export const MAX_FOUNDED = 8;
export const AID_COST = 180;
export const AID_COOLDOWN = 7;
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;

const NAME_A = ['Blitz', 'Klar', 'Glanz', 'Fix', 'Rein', 'Profi', 'Nordlicht', 'City', 'Top', 'Sauber'];
const NAME_B = ['Reinigung', 'Gebäudeservice', 'Clean', 'Facility', 'Dienste', 'Service'];
const NAME_C = ['GmbH', '& Söhne', 'UG', 'e.K.', '24'];

export const activeWorldFirms = (s: Pick<GameData, 'world'>) => (s.world?.firms ?? []).filter((f) => f.status !== 'INSOLVENT');
export const worldFirm = (s: Pick<GameData, 'world'>, id: string) => (s.world?.firms ?? []).find((f) => f.id === id);

/** Beziehung zu einer Firma (Katalog oder Welt). */
export function relOf(s: Pick<GameData, 'world' | 'ownedFirms' | 'market'>, id: string): number {
  if (s.ownedFirms.includes(id)) return 80;
  const v = s.world?.rel?.[id]; if (v !== undefined) return v;
  const w = worldFirm(s, id); if (w) return PROFILE[w.profile].rel;
  const c = liveCompetitors(s).find((f) => f.id === id);
  return c ? TIER_REL[c.tier] : 0;
}
export const stanceFor = (s: Pick<GameData, 'world' | 'ownedFirms' | 'market'>, id: string): Stance => stanceOf(relOf(s, id));
export function adjustRel(s: GameData, id: string, d: number) {
  s.world = s.world ?? initialWorld();
  s.world.rel[id] = clamp(Math.round(relOf(s, id) + d), -100, 100);
}

export interface FirmView {
  id: string; name: string; kind: 'CATALOG' | 'WORLD'; label: string; icon: string; reputation: number; priceMultiplier: number; employees: number;
  status: WorldFirm['status'] | 'AKTIV'; rel: number; stance: Stance; owned: boolean; acquiredBy?: string; text: string; since?: number;
}
/** Einheitliche Sicht auf alle Firmen am Markt (für Anzeige und Entscheidungen). */
export function firmViews(s: GameData): FirmView[] {
  const cat = liveCompetitors(s).map((f): FirmView => ({ id: f.id, name: f.name, kind: 'CATALOG', label: ({ DUMPING: 'Dumping', SUB_PARTNER: 'Subunternehmer', FAMILIENBETRIEB: 'Familienbetrieb', SPEZIALIST: 'Spezialist', KONZERN: 'Konzern' })[f.tier], icon: ({ DUMPING: '💸', SUB_PARTNER: '🤝', FAMILIENBETRIEB: '🏠', SPEZIALIST: '🔬', KONZERN: '🏢' })[f.tier], reputation: f.reputation, priceMultiplier: f.priceMultiplier, employees: f.employeesCount, status: 'AKTIV', rel: relOf(s, f.id), stance: stanceFor(s, f.id), owned: s.ownedFirms.includes(f.id), acquiredBy: f.acquiredBy, text: f.specialty }));
  const wld = (s.world?.firms ?? []).map((f): FirmView => ({ id: f.id, name: f.name, kind: 'WORLD', label: PROFILE[f.profile].label, icon: PROFILE[f.profile].icon, reputation: f.reputation, priceMultiplier: f.priceMultiplier, employees: f.employees, status: f.status, rel: relOf(s, f.id), stance: stanceFor(s, f.id), owned: false, acquiredBy: f.acquiredBy, text: PROFILE[f.profile].text, since: f.foundedDay }));
  return [...cat, ...wld];
}

// ---------- Erzeugung ----------
function newFirm(s: GameData, r: Rng): WorldFirm {
  const profile = pick(r, ['DUMPING', 'DUMPING', 'GROSSOBJEKTE', 'GROSSOBJEKTE', 'SPEZIAL', 'SPEZIAL', 'UNZUVERLAESSIG', 'UNZUVERLAESSIG'] as FirmProfile[]);
  const p = PROFILE[profile];
  const emp = profile === 'GROSSOBJEKTE' ? randInt(r, 10, 18) : profile === 'SPEZIAL' ? randInt(r, 3, 5) : randInt(r, 3, 6);
  s.world.founded += 1;
  return { id: `w_${uid('f', r)}`, name: `${pick(r, NAME_A)}-${pick(r, NAME_B)} ${pick(r, NAME_C)}`, profile, districtId: pick(r, s.setup!.districts).id, foundedDay: s.day, employees: emp,
    reputation: clamp(Math.round(p.rep + (r() - 0.5) * 12), 10, 90), priceMultiplier: Math.round((p.price + (r() - 0.5) * 0.06) * 100) / 100, health: randInt(r, 70, 90), status: 'AKTIV' };
}
const news = (s: GameData, r: Rng, icon: string, title: string, text: string, go?: Message['go'], firmId?: string) =>
  postMessage(s, r, { channel: 'MARKT', kind: 'NEWS', icon, from: 'Marktticker', title, text, actions: [], go, firmId });

/** Eine Firma gibt Aufträge ab: „heiße“ Anfragen (4 Tage, weniger Konkurrenz) und evtl. eine freie Fachkraft. */
export function releaseWork(s: GameData, r: Rng, firmName: string, hot: number, specialists: number, origin?: 'INSOLVENCY' | 'UNHAPPY') {
  let made = 0;
  for (let i = 0; i < hot; i++) {
    let o = generateOffer(r, s.setup!.districts);
    for (let t = 0; t < 4 && (o.isUrgentNotdienst || o.frequencyPerWeek === 0 || o.isSubcontractFromCorp); t++) o = generateOffer(r, s.setup!.districts);
    if (o.isUrgentNotdienst) continue;
    s.offers.push({ ...o, hotFrom: firmName, expiresInDays: origin ? 7 : 4, ...(origin ? { origin } : {}) }); made++;
  }
  for (let i = 0; i < specialists; i++) s.applicants.push(makeSpecialist(s, r, firmName));
  return made;
}

/** Täglicher Marktzug: Gründungen, Gesundheit der Firmen, Krisen, Insolvenzen, gelegentliche Probleme der Katalog-Konkurrenz. */
export function worldTick(s: GameData, r: Rng, log: Log) {
  s.world = s.world ?? initialWorld();
  if (!s.setup) return;
  const active = activeWorldFirms(s);
  if (s.day >= 8 && active.length < MAX_ACTIVE_FIRMS && s.world.founded < MAX_FOUNDED && firmCount(s) < 12 && chance(r, 0.03)) {
    const f = newFirm(s, r); s.world.firms.push(f);
    const d = s.setup.districts.find((x) => x.id === f.districtId)?.name ?? 'der Stadt';
    news(s, r, PROFILE[f.profile].icon, `Neue Firma: ${f.name}`, `${f.name} (${f.employees} MA) startet in ${d}. Profil: ${PROFILE[f.profile].label} – ${PROFILE[f.profile].text}`, 'market', f.id);
    log('INFO', `${PROFILE[f.profile].icon} Neu am Markt: ${f.name} (${PROFILE[f.profile].label}).`);
  }
  for (const f of s.world.firms) {
    if (f.status === 'INSOLVENT') continue;
    const drift = f.profile === 'UNZUVERLAESSIG' ? -0.5 + (r() - 0.5) * 5 : f.profile === 'DUMPING' ? -0.35 + (r() - 0.5) * 3 : f.profile === 'GROSSOBJEKTE' ? 0.1 + (r() - 0.5) * 2.4 : 0.2 + (r() - 0.5) * 2;
    f.health = clamp(f.health + drift, 0, 100);
    f.reputation = Math.round(clamp(f.reputation + (PROFILE[f.profile].rep - f.reputation) * 0.02 + (r() - 0.5), 5, 95));
    if (f.status === 'AKTIV' && f.health < 35) {
      f.status = 'KRISE'; const hot = releaseWork(s, r, f.name, randInt(r, 1, 2), chance(r, 0.4) ? 1 : 0);
      news(s, r, '⚠️', `Krise bei ${f.name}`, `${f.name} kommt ins Straucheln.${hot ? ` ${hot} Objekt(e) werden abgegeben – schnelle Anfragen im Aufträge-Tab (🔥).` : ''}`, 'offers', f.id);
      log('WARNING', `⚠️ ${f.name} ist in der Krise${hot ? ` – ${hot} heiße Anfrage(n)!` : '.'}`);
    } else if (f.status === 'KRISE' && f.health >= 55) { f.status = 'AKTIV'; news(s, r, '📈', `${f.name} erholt sich`, `${f.name} hat sich stabilisiert und ist wieder im Rennen.`, 'market', f.id); }
    if (f.health < 8) {
      f.status = 'INSOLVENT'; f.endDay = s.day;
      const hot = releaseWork(s, r, f.name, randInt(r, 2, 3), randInt(r, 1, 2), 'INSOLVENCY');
      insolvencyAftermath(s, livingStream(s, `ins${f.id}`), f, hot); // v1.43: Personal → Stadt-Pool, Autos → Autohändler
      news(s, r, '🏚', `${f.name} ist insolvent`, `Der Betrieb schließt. ${hot} heiße Anfrage(n) und freie Fachkräfte warten auf Aufträge/Personal.`, 'offers', f.id);
      log('WARNING', `🏚 ${f.name} ist insolvent – Aufträge und Fachkräfte werden frei.`);
      cityMessage(s, r, f.name);
    }
  }
  s.world.firms = s.world.firms.filter((f) => f.status !== 'INSOLVENT' || s.day - (f.endDay ?? 0) <= 45).slice(-12);
  // Probleme bei Katalog-Konkurrenz (keine Zustandsänderung außer Ruf)
  if (chance(r, 0.006)) {
    const pool = liveCompetitors(s).filter((f) => !s.ownedFirms.includes(f.id) && !f.acquiredBy && (f.tier === 'DUMPING' || f.tier === 'FAMILIENBETRIEB'));
    if (pool.length) {
      const f = pick(r, pool); const hot = releaseWork(s, r, f.name, 1, chance(r, 0.3) ? 1 : 0);
      s.market[f.id] = { ...(s.market[f.id] ?? { priceMultiplier: f.priceMultiplier, reputation: f.reputation, contractsCount: f.contractsCount, monthlyProfit: f.monthlyProfit, buyoutPrice: f.buyoutPrice, employeesCount: f.employeesCount, mood: 'NORMAL', grudge: 0 }), reputation: Math.max(5, f.reputation - 4) };
      news(s, r, '⚠️', `Probleme bei ${f.name}`, `${f.name} hat einen Großkunden verloren${hot ? ' – ein Objekt wird neu ausgeschrieben (🔥).' : '.'}`, 'offers', f.id);
    }
  }
}

/** Monatlich (v1.12): erfolgreiche Welt-Firmen wachsen; Überdehnung und Krisen lassen Firmen schrumpfen; Stufenwechsel erzeugen Marktmeldungen/Chancen. */
export function growthTick(s: GameData, r: Rng, log: Log) {
  if (!s.setup || !s.world) return;
  for (const f of s.world.firms) {
    if (f.status === 'KRISE' && f.employees > 3 && s.day - (f.lastShrink ?? -99) >= 30) { f.employees -= 1; f.lastShrink = s.day; continue; }
    if (!chance(r, growChance(f))) continue;
    const { from, to } = applyGrowth(f, randInt(r, 1, 2), randInt(r, GROW.strainMin, GROW.strainMax)); f.lastGrowth = s.day;
    if (f.health < GROW.overstretch && chance(r, 0.4)) { f.health = Math.max(0, f.health - 8); news(s, r, '⚖️', `${f.name} wächst zu schnell`, `${f.name} hat sich übernommen (${f.employees} MA, ${fleetOf(f)} Fahrzeuge) – Qualität und Liquidität wackeln.`, 'market', f.id); }
    if (from === to) continue;
    const d = s.setup.districts.find((x) => x.id === f.districtId)?.name ?? 'der Stadt'; const info = SIZE_INFO[to];
    if (relOf(s, f.id) >= 0) {
      const hot = releaseWork(s, r, f.name, 1, 0);
      news(s, r, info.icon, `${f.name}: jetzt ${info.label}`, `${f.name} wächst auf ${f.employees} MA und ${fleetOf(f)} Fahrzeuge. Gute Beziehung zahlt sich aus: ${hot ? 'Überlauf-Auftrag im Aufträge-Tab (🔥).' : 'Partnerschaft oder Subaufträge sind denkbar.'}`, hot ? 'jobs' : 'market', f.id);
    } else news(s, r, info.icon, `${f.name} expandiert in ${d}`, `${f.name} ist jetzt ${info.label} (${f.employees} MA, ${fleetOf(f)} Fahrzeuge) – mehr Konkurrenz um Aufträge, Tender und Personal in ${d}.`, 'market', f.id);
    log('INFO', `${info.icon} ${f.name} ist jetzt ${info.label} (${f.employees} MA).`);
  }
}

/** Monatlich (v1.13): starke Firmen übernehmen geschwächte (Alternative zur Insolvenz). Bündelt Marktanteil/Personal/Fuhrpark, gibt Chancen für den Spieler frei. */
export function mergerTick(s: GameData, r: Rng, log: Log) {
  if (!s.setup || !s.world || s.day < MERGER.minDay) return;
  const w = s.world; if ((w.mergers ?? 0) >= MERGER.maxPerGame || s.day - (w.lastMerger ?? -999) < MERGER.cooldown) return;
  const targets = w.firms.filter(canBeTarget); if (!targets.length) return;
  const target = targets.sort((a, b) => a.health - b.health)[0];
  if (!chance(r, target.status === 'KRISE' ? MERGER.pCrisis : MERGER.pSmall)) return;
  const buyers = w.firms.filter((f) => f.id !== target.id && canBuy(f)).sort((a, b) => Number(b.districtId === target.districtId) - Number(a.districtId === target.districtId) || b.health - a.health);
  const buyer = buyers[0]; if (!buyer) return;
  const dName = s.setup.districts.find((x) => x.id === buyer.districtId)?.name ?? 'der Stadt'; const rel = relOf(s, target.id);
  const { taken, released } = applyMerger(buyer, target, s.day); w.mergers = (w.mergers ?? 0) + 1; w.lastMerger = s.day;
  if (rel > (w.rel[buyer.id] ?? -999)) w.rel[buyer.id] = Math.round((rel + relOf(s, buyer.id)) / 2);
  const hot = releaseWork(s, r, `${target.name} (Umstrukturierung)`, 1 + (released > 1 ? 1 : 0), released > 0 && chance(r, 0.6) ? 1 : 0);
  const partner = relOf(s, buyer.id) >= 0;
  news(s, r, '🤝', `${buyer.name} übernimmt ${target.name}`, `${buyer.name} (jetzt ${buyer.employees} MA, ${fleetOf(buyer)} Fahrzeuge) übernimmt ${taken} MA von ${target.name}; ${released} Stellen entfallen. Starker Konkurrent in ${dName} – bei Tendern und Personal. Chance: ${hot ? `${hot} unzufriedene Kunden/Objekte im Aufträge-Tab (🔥)${released ? ' und freie Fachkräfte' : ''}` : 'Kunden wechseln'}.${partner ? ' Gute Beziehung: Subauftrag/Partnerschaft sind denkbar.' : ''}`, hot ? 'jobs' : 'market', buyer.id);
  log('INFO', `🤝 ${buyer.name} übernimmt ${target.name}.`);
}

/** Monatlich: Beziehungen driften zum Standard, Groll kühlt sie ab, Partnerverträge wärmen sie. */
export function updateRelations(s: GameData) {
  s.world = s.world ?? initialWorld();
  const ids = [...liveCompetitors(s).map((f) => f.id), ...activeWorldFirms(s).map((f) => f.id)];
  for (const id of ids) {
    if (s.ownedFirms.includes(id)) { s.world.rel[id] = 80; continue; }
    const base = worldFirm(s, id) ? PROFILE[worldFirm(s, id)!.profile].rel : TIER_REL[liveCompetitors(s).find((f) => f.id === id)!.tier];
    const cur = relOf(s, id);
    const grudge = s.market[id]?.grudge ?? 0;
    const partnerBonus = s.contracts.some((c) => c.partnerId === id) ? 3 : 0;
    s.world.rel[id] = clamp(Math.round(cur + (base - cur) * 0.12 - grudge * 4 + partnerBonus), -100, 100);
  }
}

// ---------- Abwerbung von Mitarbeitern ----------
const POACH_RAISE = 1.5;
function poacher(s: GameData, r: Rng): CompetitorFirm | undefined {
  const pool = [...liveCompetitors(s).filter((f) => !s.ownedFirms.includes(f.id) && !f.acquiredBy), ...activeWorldFirms(s).map(worldAsCompetitor)].filter((f) => stanceFor(s, f.id) !== 'PARTNER');
  if (!pool.length) return undefined;
  const w = pool.map((f) => 1 + 2 * (s.market[f.id]?.grudge ?? 0) + (stanceFor(s, f.id) === 'KONKURRENT' ? 2 : 0) + (f.employeesCount >= GROW.bigFrom ? 1 : 0)); // große Firmen werben häufiger ab
  let x = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i]; }
  return pool[0];
}
export const poachRisk = (e: Employee, day = 0) => !e.noPoach && (e.exhaustion >= 75 || e.morale < 45 || e.loyalty < 35 || (e.paidCourseDay !== undefined && day - e.paidCourseDay >= 30 && day - e.paidCourseDay <= 75 && e.hourlyGross < lgRate(lgOf(e)))); // v1.56: teurer Kurs + Lohn unter Tarif

/** Wöchentlich: Konkurrenten werben überlastete oder unzufriedene Mitarbeiter ab (höchstens einen pro Woche). */
export function weeklyPoach(s: GameData, r: Rng) {
  if (!channelOpen(s, 'B2B') || s.day < 14) return;
  const cands = s.employees.filter((e) => e.employmentType !== 'INHABER' && poachRisk(e, s.day) && !s.comms.inbox.some((m) => m.kind === 'EMP_POACH' && m.empId === e.id));
  if (!cands.length || !chance(r, Math.min(0.9, 0.35 * modeMods(s).poach))) return;
  const e = pick(r, cands); const f = poacher(s, r); if (!f) return;
  const why = e.exhaustion >= 75 ? 'Dauerbelastung' : e.morale < 45 ? 'schlechte Stimmung' : 'wenig Bindung';
  postMessage(s, r, { channel: 'B2B', kind: 'EMP_POACH', icon: '🎯', from: f.name, title: `${f.name} wirbt ${e.name.split(' ')[0]} ab`, text: `${f.name} lockt ${e.name} mit einem besseren Angebot (Auslöser: ${why}). Jetzt gegensteuern oder gehen lassen.`, empId: e.id, firmId: f.id, expiresDay: s.day + 4, go: 'staff',
    actions: [{ id: 'raise', label: `💶 +${POACH_RAISE.toFixed(2).replace('.', ',')} €/h`, hint: 'Treue +15 · Moral +5 · bleibt', tone: 'good' }, { id: 'bonus', label: '🎁 Prämie 300 €', hint: 'Treue +10 · bleibt mit ~80 %', tone: 'good' }, { id: 'course', label: '🎓 Kurs 180 €', hint: 'Treue +12 · +30 XP · bleibt mit ~85 %', tone: 'good' }, ...(e.role || e.employmentType === 'MINIJOB' ? [] : [{ id: 'role', label: '⭐ Senior-Rolle', hint: 'Mentor-Rolle, höherer Lohn · bleibt', tone: 'good' as const }]), { id: 'talk', label: '🗣 Gespräch & Auszeit', hint: 'Erschöpfung −20 · bleibt mit ~60 %', tone: 'neutral' }, { id: 'release', label: '🚪 Ziehen lassen', hint: 'Person geht · Klima −3', tone: 'bad' }] });
}
function removeEmployee(s: GameData, id: string) {
  s.employees = s.employees.filter((e) => e.id !== id);
  for (const c of s.contracts) if (c.assignedEmployeeId === id) c.assignedEmployeeId = '';
  s.training = (s.training ?? []).filter((t) => t.empId !== id);
}
export function resolvePoach(s: GameData, m: Message, action: string, r: Rng): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === m.empId);
  if (!e) return { ok: true, message: 'Die Person ist nicht mehr im Team.' };
  const f = m.firmId ? firmViews(s).find((x) => x.id === m.firmId) : undefined;
  const leave = () => { noteLeave(s, e.id, 'POACHED', m.firmId); removeEmployee(s, e.id); s.teamClimate = clamp(s.teamClimate - 3, 0, 100); if (m.firmId) adjustRel(s, m.firmId, -3); return { ok: true, message: `${e.name} wechselt zu ${f?.name ?? 'einer anderen Firma'}. Verträge neu besetzen!` }; };
  if (action === 'raise') { e.hourlyGross = Math.round((e.hourlyGross + POACH_RAISE) * 100) / 100; e.loyalty = clamp(e.loyalty + 15, 0, 100); e.morale = clamp(e.morale + 5, 0, 100); return { ok: true, message: `${e.name} bleibt: +${POACH_RAISE.toFixed(2)} €/h, Treue +15.` }; }
  // v1.27: weitere Gegenangebote (Prämie / Weiterbildung / Aufstieg) – alle über Journal `HR`, im Objektleiter-Modus gegen das Bereichsbudget
  if (action === 'bonus' || action === 'course') {
    const cost = action === 'bonus' ? 300 : 180; const b = bossAllows(s, cost);
    if (s.cash < cost || !b.ok) return { ok: false, message: !b.ok ? b.message : `Kasse reicht nicht (${cost} €).` };
    s.cash -= cost; book(s, 'HR', -cost, action === 'bonus' ? `Bleibeprämie ${e.name}` : `Weiterbildung zur Bindung ${e.name}`); areaNote(s, cost);
    if (action === 'course' && e.skills) { const top = (Object.entries(e.skills.xp) as [string, number][]).sort((a, b2) => b2[1] - a[1])[0]; if (top) (e.skills.xp as Record<string, number>)[top[0]] = top[1] + 30; }
    const stay = chance(r, action === 'bonus' ? 0.8 : 0.85);
    if (stay) { e.loyalty = clamp(e.loyalty + (action === 'bonus' ? 10 : 12), 0, 100); e.morale = clamp(e.morale + 4, 0, 100); return { ok: true, message: `${e.name} bleibt (${action === 'bonus' ? 'Bleibeprämie 300 €' : 'Weiterbildung 180 €'}).` }; }
    return leave();
  }
  if (action === 'role') { const res = changeRole(s, e.id, 'SENIOR'); if (!res.ok) return res; e.loyalty = clamp(e.loyalty + 12, 0, 100); e.morale = clamp(e.morale + 6, 0, 100); return { ok: true, message: `${e.name} bleibt als Senior: ${res.message}` }; }
  if (action === 'talk') {
    e.exhaustion = clamp(e.exhaustion - 20, 0, 100);
    if (chance(r, 0.35 + e.loyalty / 200 + e.morale / 400)) { e.loyalty = clamp(e.loyalty + 6, 0, 100); e.morale = clamp(e.morale + 8, 0, 100); return { ok: true, message: `${e.name} bleibt: Gespräch hat geholfen (Erschöpfung −20, Moral +8).` }; }
    return leave();
  }
  return leave();
}

// ---------- B2B ----------
/** Wöchentlich: Partner/neutrale Firmen melden sich (Aushilfe, Sammelbestellung, Geräte-Miete). Höchstens eine neue Anfrage pro Woche. */
export function b2bTick(s: GameData, r: Rng) {
  if (!channelOpen(s, 'B2B') || s.day < 10 || !chance(r, 0.4)) return;
  const pool = firmViews(s).filter((f) => !f.acquiredBy && f.status !== 'INSOLVENT' && !f.owned && f.stance !== 'KONKURRENT' && f.rel >= -10);
  if (!pool.length) return;
  const f = pick(r, pool.filter((x) => x.stance === 'PARTNER').length && chance(r, 0.6) ? pool.filter((x) => x.stance === 'PARTNER') : pool);
  const kind = pick(r, ['SUB_REQ', 'SUB_REQ', 'JOINT_BUY', 'JOINT_BUY', 'MACHINE_RENT'] as const);
  const open = (k: Message['kind']) => s.comms.inbox.some((m) => m.kind === k);
  if (open(kind)) return;
  if (kind === 'SUB_REQ') {
    const helper = pickHelper(s); if (!helper) return;
    const hours = randInt(r, 4, 6); const rate = randInt(r, 30, 36); const pay = hours * rate;
    postMessage(s, r, { channel: 'B2B', kind: 'SUB_REQ', icon: '🧹', from: f.name, title: `${f.name} braucht Hände`, text: `„Zwei Ausfälle bei uns: Kannst du einmal ${hours} Stunden aushelfen? Wir zahlen ${rate} €/h netto (${pay} €), Rechnung in 7 Tagen.“`, firmId: f.id, empId: helper.id, data: { hours, pay }, expiresDay: s.day + 3, go: 'staff',
      actions: [{ id: 'help', label: `🧹 ${helper.name.split(' ')[0]} hilft · +${pay} €`, hint: `${hours} h · Erschöpfung + · Beziehung +8`, tone: 'good' }, { id: 'decline', label: 'Absagen', hint: 'Beziehung −2', tone: 'neutral' }] });
  } else if (kind === 'JOINT_BUY') {
    const st = [...s.chemicals].sort((a, b) => a.litersRemaining - b.litersRemaining)[0]; if (!st) return;
    const b = CHEMICAL_BY_ID[st.brandId]; const cost = Math.round(b.pricePer10L * 3 * 0.85); const save = Math.round(b.pricePer10L * 3 * 0.15);
    postMessage(s, r, { channel: 'B2B', kind: 'JOINT_BUY', icon: '🧴', from: f.name, title: 'Gemeinsame Chemie-Bestellung', text: `„Wir bestellen eine Palette ${b.name}. Schließt du dich an? 30 L (${st.phGroup}) mit 15 % Mengenrabatt für ${cost} € (Ersparnis ${save} €).“`, firmId: f.id, data: { brand: st.brandId, ph: st.phGroup, cost }, expiresDay: s.day + 4, go: 'store',
      actions: [{ id: 'join', label: `🧴 Mitbestellen · ${cost} €`, hint: `+30 L ${st.phGroup} · spart ${save} € · Beziehung +6`, tone: 'good' }, { id: 'skip', label: 'Nicht jetzt', hint: 'keine Wirkung', tone: 'neutral' }] });
  } else {
    const m = s.machines.find((x) => !x.brokenDown && x.condition > 30 && !s.contracts.some((c) => c.assignedMachineId === x.id)); if (!m) return;
    const pay = Math.round(m.price * 0.025 / 5) * 5 + 40;
    postMessage(s, r, { channel: 'B2B', kind: 'MACHINE_RENT', icon: '🔌', from: f.name, title: `${f.name} leiht ${m.name}`, text: `„Unser Gerät ist in Reparatur – dürfen wir deine ${m.name} 3 Tage leihen? ${pay} € netto, Rechnung in 5 Tagen.“`, firmId: f.id, data: { machine: m.id, pay }, expiresDay: s.day + 3, go: 'store',
      actions: [{ id: 'rent', label: `💶 Vermieten · +${pay} €`, hint: 'Verschleiß −8 % · Beziehung +5', tone: 'good' }, { id: 'decline', label: 'Absagen', hint: 'Beziehung −1', tone: 'neutral' }] });
  }
  // Anerkennung durch Partner (kleiner Hinweis)
  if (chance(r, 0.15)) { const p = pool.find((x) => x.stance === 'PARTNER'); if (p) postMessage(s, r, { channel: 'B2B', kind: 'PEER', icon: '👍', from: p.name, title: 'Kollegen-Gruß', text: `„${p.name}: Die Zusammenarbeit mit dir läuft super – man spricht gut über deinen Betrieb in der Stadt.“`, actions: [], firmId: p.id }); }
}
/** Helfer für eine Aushilfe: wenig erschöpft, kein Kurs, genug Minijob-Spielraum. */
function pickHelper(s: GameData): Employee | undefined {
  return [...s.employees].filter((e) => e.exhaustion < 55 && !(s.training ?? []).some((t) => t.empId === e.id && t.endDay >= s.day) && (e.employmentType !== 'MINIJOB' || e.monthlyEarningsGross + 6 * e.hourlyGross < 560)).sort((a, b) => Number(a.id === 'founder') - Number(b.id === 'founder') || a.exhaustion - b.exhaustion)[0]; // Mitarbeiter zuerst, der Inhaber nur im Notfall
}
const vatOf = (s: GameData, net: number) => (s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.round(net * 0.19 * 100) / 100 : 0);

export function resolveB2b(s: GameData, m: Message, action: string): { ok: boolean; message: string } {
  const fid = m.firmId; const fname = firmViews(s).find((f) => f.id === fid)?.name ?? 'Partnerfirma';
  if (m.kind === 'SUB_REQ') {
    if (action !== 'help') { if (fid) adjustRel(s, fid, -2); return { ok: true, message: 'Abgesagt: Beziehung −2.' }; }
    const e = s.employees.find((x) => x.id === m.empId); if (!e || e.exhaustion >= 55) return { ok: false, message: 'Die Person ist inzwischen zu erschöpft.' };
    const hours = Number(m.data?.hours ?? 5); const pay = Number(m.data?.pay ?? 160);
    if (e.employmentType === 'MINIJOB' && Math.max(e.monthlyEarningsGross, plannedMonthlyPay(s, e)) + (e.monthlyBonus ?? 0) + hours * e.hourlyGross > MINIJOB_LIMIT) return { ok: false, message: `${e.name} ist Minijobber – die Grenze (${MINIJOB_LIMIT} €) würde überschritten.` }; // v1.29
    e.exhaustion = clamp(e.exhaustion + hours * 4, 0, 100);
    if (e.employmentType !== 'INHABER') { e.monthlyHoursWorked += hours; e.monthlyEarningsGross += hours * e.hourlyGross; }
    s.invoices.push({ id: pureId('b2b', `${fname}|${s.day}|${pay}`, s.invoices.map((x) => x.id)), clientName: fname, amountNet: pay, vatAmount: vatOf(s, pay), dueDay: s.day + 7, segment: 'KLEINGEWERBE', cat: 'B2B' });
    if (fid) adjustRel(s, fid, 8);
    return { ok: true, message: `${e.name} hilft ${fname} aus: ${pay} € netto in 7 Tagen, Beziehung +8.` };
  }
  if (m.kind === 'JOINT_BUY') {
    if (action !== 'join') return { ok: true, message: 'Nicht mitbestellt.' };
    const cost = Number(m.data?.cost ?? 0);
    if (s.cash < cost) return { ok: false, message: 'Nicht genug Geld.' };
    s.cash -= cost; supplyNote(s, cost); book(s, 'CHEMICALS', -cost, `Sammelbestellung mit ${fname}`);
    const st = s.chemicals.find((x) => x.brandId === m.data?.brand && x.phGroup === m.data?.ph);
    if (st) st.litersRemaining += 30; else s.chemicals.push({ brandId: m.data!.brand as never, phGroup: m.data!.ph as never, litersRemaining: 30 });
    if (fid) adjustRel(s, fid, 6);
    return { ok: true, message: `+30 L Chemie für ${cost} € (15 % Rabatt), Beziehung +6.` };
  }
  if (m.kind === 'MACHINE_RENT') {
    if (action !== 'rent') { if (fid) adjustRel(s, fid, -1); return { ok: true, message: 'Abgesagt.' }; }
    const mc = s.machines.find((x) => x.id === m.data?.machine); if (!mc || mc.brokenDown) return { ok: false, message: 'Gerät nicht mehr verfügbar.' };
    const pay = Number(m.data?.pay ?? 100);
    mc.condition = Math.max(5, Math.round((mc.condition - 8) * 10) / 10);
    s.invoices.push({ id: pureId('b2b', `${fname}|${s.day}|${pay}`, s.invoices.map((x) => x.id)), clientName: fname, amountNet: pay, vatAmount: vatOf(s, pay), dueDay: s.day + 5, segment: 'KLEINGEWERBE', cat: 'B2B' });
    if (fid) adjustRel(s, fid, 5);
    return { ok: true, message: `${mc.name} vermietet: ${pay} € netto in 5 Tagen, Verschleiß −8 %, Beziehung +5.` };
  }
  return { ok: false, message: 'Unbekannte Aktion.' };
}

/** Aushilfe anfragen (Spieler-Aktion): zahlt eine befreundete/neutrale Firma für Entlastung des Teams. */
export function requestAid(data: GameData): { state: GameData; ok: boolean; message: string } {
  const bail = (message: string) => ({ state: data, ok: false, message });
  if (data.day - (data.world?.lastAid ?? -99) < AID_COOLDOWN) return bail(`Nächste Anfrage in ${AID_COOLDOWN - (data.day - (data.world?.lastAid ?? -99))} Tagen möglich.`);
  { const ae = areaCheck(data, AID_COST); if (ae) return bail(ae); }
  const crew = data.employees.filter((e) => e.employmentType !== 'INHABER');
  if (!crew.some((e) => e.exhaustion >= 30)) return bail('Das Team ist nicht ausgelastet – keine Aushilfe nötig.');
  const f = firmViews(data).filter((x) => !x.acquiredBy && x.status !== 'INSOLVENT' && x.stance !== 'KONKURRENT').sort((a, b) => b.rel - a.rel)[0];
  if (!f) return bail('Keine befreundete Firma verfügbar.');
  const s = cloneData(data);
  spendArea(s, AID_COST, 'B2B_COST', `Aushilfe von ${f.name}`);
  for (const e of s.employees) if (e.employmentType !== 'INHABER') e.exhaustion = clamp(e.exhaustion - 20, 0, 100);
  s.world = s.world ?? initialWorld(); s.world.lastAid = s.day; adjustRel(s, f.id, 4);
  return { state: s, ok: true, message: `${f.name} springt ein (${AID_COST} €): Erschöpfung −20 im Team, Beziehung +4.` };
}
