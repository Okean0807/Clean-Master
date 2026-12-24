/** Reine Migration alter Spielstände (ohne Store-Import, damit auch `persist` sie nutzen kann). */
import { migrateGebinde } from '../engine/gebinde';
import { PRODUCT_BY_ID } from '../data/chemCatalog';
import { SUP_BY_ID } from '../data/suppliesCatalog';
import { SUP_PAD_SET, SUP_SPONGE_SET, type SupPending, type SupX } from '../engine/suppliesCompat';
import type { ChemPending, ChemX } from '../engine/chemCompat';
import { pruneOrphans } from '../engine/orphans';
import { ensureMacro, ensureDistrictRep, type DistrictRep, type MacroEconomy } from '../engine/livingMarket';
import { VEH_CLOTH_COLORS, VEH_GEAR_REFS, type VehGearItem } from '../engine/vehGear';
import { SKILLS, skillsForEmployee, ceilXp, skillPremium } from '../engine/skills';
import { ROLE_LIST } from '../engine/career';
import type { Employee, SkillState } from '../types/game';
import { legacyGoals } from '../engine/goals';
import { legacyPortfolio } from '../engine/portfolio';
import { initialTax, legacyTax } from '../engine/tax';
import { initialGear, ensureLadders } from '../engine/gear';
import { initialSuppliers } from '../engine/suppliers';
import { initialWorks } from '../engine/betriebsrat';
import { plateOf } from '../engine/fleetOps';
import type { GameData } from '../types/state';
import type { LoadItem, Loadout } from '../engine/loadout';
import { initialWorld } from '../engine/worldTypes';
import { initialComms } from '../engine/commsCore';
import { initialUnion } from '../engine/union';
import { initialCrew } from '../engine/crew';
import { ensureLiving } from '../engine/livingWorld';
import { ensureSuppliers } from '../engine/livingSuppliers';
import { normalizeSpec } from '../engine/specialization';
import { TPL_BY_ID } from '../data/catalogServices';
import { CHANNELS, type LaborState } from '../engine/laborMarket';
import { OUTPOST, type Outpost } from '../engine/outposts';
import { ANNUAL_KEEP, COST_KEYS, newAcc, type AnnualAcc, type AnnualReport, type AnnualState } from '../engine/annualReport';
import { QUESTS, type QuestId, type QuestState } from '../data/scenarios';
import { pickBonuses } from '../engine/prestige';
import type { ExitState } from '../engine/companyExit';
import type { MktState, MktStat } from '../engine/marketing';
import { MKT, type MktId } from '../data/marketing';
import { clampLg } from '../data/tarifRtv';

/** Ergänzt fehlende Felder (alte Spielstände) mit Standardwerten. */
const CH_IDS: string[] = ['PRUEFWELLE', 'PERSONALMANGEL', 'MATERIAL', 'SPITZE']; // v1.29: SPITZE (v1.28) nicht mehr verwerfen
import { allPlaces, migrateSetupToMap } from '../engine/cityBind';
import { pureId } from '../engine/rng';
import { migrateEcon } from './econ173';
import { renameLegacy } from '../data/brandNames';
export function migrateCore(raw0: Partial<GameData>, base: GameData): GameData {
  const raw = renameLegacy(raw0); // v1.73.2: alte Produkt-/Fahrzeug-/Kundennamen → fiktive Namen (IDs unverändert)
  const d = { ...base, ...raw } as GameData;
  d.founder = { ...base.founder, ...(raw.founder ?? {}) };
  for (const k of ['events', 'eventHistory', 'inspections', 'counters', 'ledger', 'shiftResults', 'employees', 'contracts', 'offers', 'invoices', 'zusatz', 'poaching', 'machines', 'chemicals', 'fleet', 'officeStaff', 'applicants', 'log'] as const) if (!Array.isArray(d[k])) (d as unknown as Record<string, unknown>)[k] = [];
  { // v1.72.1: Lager ohne Dubletten – gleiche Chemie (Marke+pH) zusammenführen (Liter summieren), doppelte Geräte-IDs eindeutig machen (nichts geht verloren)
    const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    const chem = new Map<string, (typeof d.chemicals)[number]>();
    for (const c of d.chemicals) { if (!c || !ok(c.litersRemaining)) continue; const k = `${c.brandId}|${c.phGroup}`; const ex = chem.get(k); if (ex) ex.litersRemaining = Math.round((ex.litersRemaining + c.litersRemaining) * 100) / 100; else chem.set(k, { ...c }); }
    d.chemicals = [...chem.values()];
    const seen = new Set<string>(d.machines.map((m) => m.id)); const used = new Set<string>();
    for (const m of d.machines) { if (used.has(m.id)) { m.id = pureId('mach', `dup|${m.id}|${used.size}`, [...seen]); seen.add(m.id); } used.add(m.id); }
  }
  if (d.setup && Array.isArray(d.setup.districts) && d.setup.districts.length) d.setup = migrateSetupToMap(d.setup); // v1.70.0: Kartenpaket (Hannover) + Umland, sanft
  if (!d.customers || typeof d.customers !== 'object') d.customers = {};
  if (!d.market || typeof d.market !== 'object') d.market = {};
  if (typeof d.monthTravelWages !== 'number') d.monthTravelWages = 0;
  if (d.routeMode !== 'MANUAL' && d.routeMode !== 'OPT') d.routeMode = 'AUTO';
  if (typeof d.monthTourSaveMin !== 'number') d.monthTourSaveMin = 0; if (typeof d.monthTourSaveEur !== 'number') d.monthTourSaveEur = 0;
  { // v1.55: Spezialisierungen/Vorlagen – alte Stände (v1.54) haben keine; ungültige Vorlagen-IDs werden entfernt
    const sp = normalizeSpec((d as { spec?: unknown }).spec); if (sp) (d as { spec?: unknown }).spec = sp; else delete (d as { spec?: unknown }).spec;
    for (const o of d.offers ?? []) if (o.tpl && !TPL_BY_ID[o.tpl]) { delete o.tpl; delete o.rateRef; delete o.upsell; }
    for (const c of d.contracts ?? []) if (c.plan && c.plan.fixedRate !== undefined && !(Number.isFinite(c.plan.fixedRate) && c.plan.fixedRate > 0)) c.plan = { ...c.plan, fixedRate: undefined }; // v1.73.1
    for (const c of d.contracts ?? []) { const o = c.offer; if (o.tpl && !TPL_BY_ID[o.tpl]) { delete o.tpl; delete o.rateRef; } delete o.upsell; }
  }
  { // v1.57: Stützpunkte & Marketing – alte Stände (v1.56) haben keine Felder; Werte klemmen, Verwaistes verwerfen
    const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    const raw = (d as { outposts?: unknown }).outposts;
    if (Array.isArray(raw)) {
      const ids = new Set(allPlaces(d.setup).map((x) => x.id)); const seen = new Set<string>();
      const list = raw.filter((o): o is Outpost => !!o && typeof o === 'object' && typeof (o as Outpost).districtId === 'string' && ids.has((o as Outpost).districtId) && ok((o as Outpost).rent) && !seen.has((o as Outpost).districtId) && !!seen.add((o as Outpost).districtId)).slice(0, OUTPOST.max)
        .map((o) => ({ ...o, id: o.id || `op_${o.districtId}`, openedDay: ok(o.openedDay) ? o.openedDay : 0, rent: Math.max(0, o.rent), deposit: ok(o.deposit) ? Math.max(0, o.deposit) : 0, managerId: typeof o.managerId === 'string' ? o.managerId : '' }));
      if (list.length) d.outposts = list; else delete d.outposts;
    } else delete d.outposts;
    for (const o of d.offers ?? []) if (o.mktSrc && o.mktSrc !== 'OUTPOST' && o.mktSrc !== 'UMLAND' && !(o.mktSrc in MKT)) { delete o.mktSrc; delete o.mktBonus; }
    const mk = (d as { mkt?: unknown }).mkt as Partial<MktState> | undefined;
    if (mk && typeof mk === 'object') {
      const fleetIds = new Set((d.fleet ?? []).map((v) => v.id)); const stats: MktState['stats'] = {};
      for (const [k, v] of Object.entries(mk.stats ?? {})) if (k in MKT && v && typeof v === 'object') { const x = v as Partial<MktStat>; stats[k as MktId] = { leads: ok(x.leads) ? Math.max(0, x.leads) : 0, won: ok(x.won) ? Math.max(0, x.won) : 0, revenue: ok(x.revenue) ? x.revenue : 0, spent: ok(x.spent) ? Math.max(0, x.spent) : 0 }; }
      d.mkt = {
        active: Array.isArray(mk.active) ? mk.active.filter((c) => c && MKT[c.def] && ok(c.startDay) && ok(c.endDay)).slice(0, 12).map((c) => ({ ...c, spent: ok(c.spent) ? c.spent : 0 })) : [],
        brand: ok(mk.brand) ? Math.min(100, Math.max(0, mk.brand)) : 0, stats, wraps: Array.isArray(mk.wraps) ? mk.wraps.filter((x) => fleetIds.has(x)) : [],
        counted: Array.isArray(mk.counted) ? mk.counted.filter((x) => typeof x === 'string').slice(-200) : [], siegel: mk.siegel === true ? true : undefined, seq: ok(mk.seq) ? mk.seq : 0,
      };
    } else delete d.mkt;
  }
  { // v1.58.1: Sondertilgungs-Zähler des Monats (Überleitung) – nur endlich und ≥ 0
    const ms = (d as { monthSonder?: unknown }).monthSonder; if (ms !== undefined) d.monthSonder = typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? Math.round(ms * 100) / 100 : 0;
  }
  { // v1.58: Jahresabschluss/Szenario/Prestige/Exit – alte Stände (v1.57) haben keine Felder; Werte klemmen, Verwaistes verwerfen
    const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    const an = (d as { annual?: unknown }).annual as Partial<AnnualState> | undefined;
    if (an && typeof an === 'object' && an.acc && typeof an.acc === 'object') {
      const a = an.acc as Partial<AnnualAcc>; const costs = { ...newAcc(d).costs }; for (const k of COST_KEYS) { const v = a.costs?.[k]; costs[k] = ok(v) ? Math.max(0, v) : 0; }
      const reports = (Array.isArray(an.reports) ? an.reports : []).filter((r): r is AnnualReport => !!r && typeof r === 'object' && ok((r as AnnualReport).year) && ok((r as AnnualReport).revenue) && ok((r as AnnualReport).profit) && /^[SABCD]$/.test(String((r as AnnualReport).rating))).slice(-ANNUAL_KEEP)
        .map((r) => ({ ...r, strong: Array.isArray(r.strong) ? r.strong : [], potential: Array.isArray(r.potential) ? r.potential : [], specs: Array.isArray(r.specs) ? r.specs : [], costs: { ...newAcc(d).costs, ...r.costs } }));
      d.annual = { acc: { startDay: ok(a.startDay) ? a.startDay : d.day, startCash: ok(a.startCash) ? a.startCash : Math.round(d.cash), months: ok(a.months) ? Math.max(0, Math.floor(a.months)) : 0, revenue: ok(a.revenue) ? Math.max(0, a.revenue) : 0, profit: ok(a.profit) ? a.profit : 0, costs,
        visits: ok(a.visits) ? Math.max(0, Math.floor(a.visits)) : 0, qSum: ok(a.qSum) ? Math.max(0, a.qSum) : 0, cashLow: ok(a.cashLow) ? a.cashLow : d.cash, cashHigh: ok(a.cashHigh) ? a.cashHigh : d.cash }, reports, seen: ok(an.seen) ? an.seen : undefined };
    } else delete d.annual;
    const qq = (d as { quest?: unknown }).quest as Partial<QuestState> | undefined;
    if (qq && typeof qq === 'object' && typeof qq.id === 'string' && qq.id in QUESTS && ok(qq.startDay) && ok(qq.deadline)) {
      d.quest = { id: qq.id as QuestId, startDay: qq.startDay, deadline: qq.deadline, status: qq.status === 'WON' || qq.status === 'LOST' ? qq.status : 'RUNNING', endDay: ok(qq.endDay) ? qq.endDay : undefined, reason: typeof qq.reason === 'string' ? qq.reason.slice(0, 80) : undefined,
        acknowledged: qq.acknowledged === true ? true : undefined, mq: ok(qq.mq) ? Math.min(100, Math.max(0, qq.mq)) : 0, mn: ok(qq.mn) ? Math.max(0, Math.floor(qq.mn)) : 0, niche: ok(qq.niche) ? Math.max(0, qq.niche) : 0 };
    } else delete d.quest;
    const lg = (d as { legacy?: unknown }).legacy; const lids = pickBonuses(lg, 2); if (lids.length) d.legacy = lids; else delete d.legacy;
    const ex = (d as { exit?: unknown }).exit as Partial<ExitState> | undefined;
    if (ex && typeof ex === 'object' && ok(ex.price) && ok(ex.day) && typeof ex.buyer === 'string') {
      const st = (ex.stats ?? {}) as Partial<ExitState['stats']>;
      d.exit = { day: ex.day, price: ex.price, net: ok(ex.net) ? ex.net : 0, buyer: ex.buyer.slice(0, 60), buyerId: typeof ex.buyerId === 'string' ? ex.buyerId.slice(0, 20) : 'markt', value: ok(ex.value) ? ex.value : ex.price, text: typeof ex.text === 'string' ? ex.text.slice(0, 300) : '',
        stats: { days: ok(st.days) ? st.days : d.day, staff: ok(st.staff) ? st.staff : 0, contracts: ok(st.contracts) ? st.contracts : 0, rating: typeof st.rating === 'string' ? st.rating.slice(0, 2) : '–', specs: Array.isArray(st.specs) ? st.specs.filter((x) => typeof x === 'string').slice(0, 3) : [], revenue: ok(st.revenue) ? st.revenue : 0 },
        acknowledged: ex.acknowledged === true ? true : undefined, continued: ex.continued === true ? true : undefined };
    } else delete d.exit;
  }
  { // v1.56: Arbeitsmarkt/Ausbildung/RTV – alte Stände (v1.55) haben keine neuen Felder; fehlerhafte Werte werden verworfen
    const num = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined);
    const lb = (d as { labor?: unknown }).labor as Partial<LaborState> | undefined;
    if (lb && typeof lb === 'object') {
      d.labor = { searches: Array.isArray(lb.searches) ? lb.searches.filter((x) => x && CHANNELS[x.channel] && Number.isFinite(x.readyDay)) : [], diffPay: lb.diffPay === true, phantom: lb.phantom && typeof lb.phantom === 'object' ? lb.phantom : {}, seq: num(lb.seq, 0, 1e9) ?? 0, warned: lb.warned && typeof lb.warned === 'object' ? lb.warned : undefined };
    } else delete d.labor;
    const FORMS = ['WERKSTUDENT', 'AZUBI', 'UMSCHUELER', 'PRAKTIKANT', 'ZEITARBEIT'];
    d.employees = d.employees.filter((e) => !(e.form === 'ZEITARBEIT' && e.tempDay === undefined));
    for (const e of d.employees) {
      if (e.form && !FORMS.includes(e.form)) delete e.form;
      const lg = num(e.lg, 1, 9); if (lg === undefined) delete e.lg; else e.lg = clampLg(Math.round(lg));
      if (e.certExp && typeof e.certExp === 'object') { for (const k of Object.keys(e.certExp)) if (!Number.isFinite((e.certExp as Record<string, number>)[k]) || !e.certificates.includes(k as never)) delete (e.certExp as Record<string, number>)[k]; } else delete e.certExp;
      if (e.azubi && (typeof e.azubi !== 'object' || !Number.isFinite(e.azubi.start))) delete e.azubi;
      if (e.azubi) { e.azubi.school = Array.isArray(e.azubi.school) ? e.azubi.school.filter((x) => Number.isInteger(x) && x >= 0 && x < 7) : []; e.azubi.pay = num(e.azubi.pay, 0, 5000) ?? 0; }
      if ((e.form === 'AZUBI' || e.form === 'UMSCHUELER' || e.form === 'PRAKTIKANT') && !e.azubi) delete e.form;
      if (e.subsidy && !(Number.isFinite(e.subsidy.until) && Number.isFinite(e.subsidy.pct))) delete e.subsidy;
      if (e.referral && !(Number.isFinite(e.referral.due) && Number.isFinite(e.referral.amount))) delete e.referral;
      if (e.tempDay !== undefined && !Number.isFinite(e.tempDay)) delete e.tempDay;
      if (e.paidCourseDay !== undefined && !Number.isFinite(e.paidCourseDay)) delete e.paidCourseDay;
    }
    for (const a of d.applicants) { if (a.lg !== undefined) { const v = num(a.lg, 1, 9); if (v === undefined) delete a.lg; else a.lg = clampLg(Math.round(v)); } if (a.subsidyPct !== undefined && num(a.subsidyPct, 0, 0.6) === undefined) delete a.subsidyPct; }
  }
  if (d.bazaar) { // v1.54: Großmarkt normalisieren
    const b = d.bazaar as unknown as Record<string, unknown>; const num = (k: string) => { if (typeof b[k] !== 'number' || !Number.isFinite(b[k] as number)) b[k] = 0; };
    for (const k of ['tierOf', 'stock', 'spent', 'hygiene', 'maintFree']) if (!b[k] || typeof b[k] !== 'object') b[k] = {};
    for (const k of ['offers', 'used', 'rentals', 'credit', 'log']) if (!Array.isArray(b[k])) b[k] = [];
    for (const k of ['week', 'rebateDay', 'hygRev', 'hygCount', 'hygWarnDay', 'liftUntil', 'canisters', 'saved']) num(k);
    const st = b.stock as Record<string, number>; for (const k of Object.keys(st)) if (!Number.isFinite(st[k]) || st[k] <= 0) delete st[k];
  }
  if (d.chemx !== undefined) { // v1.59: Chemie-Ökosystem normalisieren (nur optionale Felder; alte Lagerzeilen bleiben unverändert)
    const x = d.chemx as unknown as Record<string, unknown>; const fin = (v: unknown, lo = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, v) : 0);
    if (!x || typeof x !== 'object') d.chemx = {}; else {
      const sel = (x.sel && typeof x.sel === 'object' ? x.sel : {}) as Record<string, unknown>; const ns: Record<string, string> = {};
      for (const [k, v] of Object.entries(sel)) if (typeof v === 'string' && PRODUCT_BY_ID[v.split('@')[0]] && d.contracts.some((c) => c.id === k)) ns[k] = v;
      const rpe = (x.rpe && typeof x.rpe === 'object' ? x.rpe : {}) as Record<string, unknown>; const nr: Record<string, number> = {};
      for (const [k, v] of Object.entries(rpe)) if (typeof v === 'number' && Number.isFinite(v) && v > 0) nr[k] = v;
      const pend = Array.isArray(x.pending) ? (x.pending as ChemPending[]).filter((p) => p && Number.isFinite(p.day) && Number.isFinite(p.eq) && Number.isFinite(p.real) && typeof p.brand === 'string') : [];
      d.chemx = { sel: ns, rpe: nr, entsch: fin(x.entsch), pending: pend, spent: (x.spent && typeof x.spent === 'object' ? x.spent : {}) as ChemX['spent'], orders: fin(x.orders), saved: fin(x.saved), gran: (x.gran && typeof x.gran === 'object' ? x.gran : {}) as ChemX['gran'], pk: (x.pk && typeof x.pk === 'object' ? x.pk : {}) as ChemX['pk'] };
      migrateGebinde(d); // v1.65: Gebindegrößen je Lagerzeile ergänzen (Liter bleiben unverändert)
    }
  }
  if (d.supx !== undefined) { // v1.60: Kleinteile normalisieren (unbekannte Artikel/Verträge verwerfen, Zahlen klemmen)
    const x = d.supx as unknown as Record<string, unknown>; const fin = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
    if (!x || typeof x !== 'object') d.supx = undefined; else {
      const st: Record<string, number> = {}; for (const [k, v] of Object.entries((x.stock && typeof x.stock === 'object' ? x.stock : {}) as Record<string, unknown>)) if (SUP_BY_ID[k]) st[k] = Math.min(100000, fin(v));
      const sel: Record<string, { pad?: string; sponge?: string }> = {};
      for (const [k, v] of Object.entries((x.sel && typeof x.sel === 'object' ? x.sel : {}) as Record<string, { pad?: unknown; sponge?: unknown }>)) if (d.contracts.some((c) => c.id === k) && v && typeof v === 'object') { const e: { pad?: string; sponge?: string } = {}; if (typeof v.pad === 'string' && SUP_PAD_SET.has(v.pad)) e.pad = v.pad; if (typeof v.sponge === 'string' && SUP_SPONGE_SET.has(v.sponge)) e.sponge = v.sponge; if (e.pad || e.sponge) sel[k] = e; }
      const pend = Array.isArray(x.pending) ? (x.pending as SupPending[]).filter((p) => p && SUP_BY_ID[p.itemId] && Number.isFinite(p.day) && Number.isFinite(p.units) && p.units > 0) : [];
      d.supx = { stock: st, sel, pending: pend, spent: (x.spent && typeof x.spent === 'object' ? x.spent : {}) as SupX['spent'], orders: fin(x.orders), saved: fin(x.saved), used: fin(x.used) };
    }
  }
  if (d.maint && (typeof d.maint !== 'object' || typeof d.maint.warn !== 'object')) d.maint = undefined;
  for (const v of d.fleet) if (v.downUntil !== undefined && !Number.isFinite(v.downUntil)) v.downUntil = undefined;
  if (!Array.isArray(d.routeOrder)) d.routeOrder = [];
  if (d.packMode !== 'MANUAL') d.packMode = 'AUTO';
  if (!d.loadouts || typeof d.loadouts !== 'object') d.loadouts = {};
  { // v1.61: Beladung normalisieren (Altstände: Kombi-Leitern, doppelte Geräte, Dach ohne Träger, unbekannte Arten)
    const KINDS = new Set(['CHEM', 'CLOTH', 'PSA', 'KEY', 'TOOL', 'MACHINE', 'CART', 'GEAR', 'SUP']); const out: Record<string, Loadout> = {}; const seenUniq = new Set<string>();
    const rackOf = (id: string) => { const v = d.fleet.find((x) => x.id === id); return v && (v.upgrades ?? []).includes('DACHTRAEGER') ? v : undefined; };
    const clean = (l: unknown): Loadout => (Array.isArray(l) ? l : []).filter((x): x is LoadItem => !!x && typeof x === 'object' && KINDS.has((x as LoadItem).kind) && typeof (x as LoadItem).ref === 'string' && Number.isFinite((x as LoadItem).qty) && (x as LoadItem).qty > 0 && !((x as LoadItem).kind === 'SUP' && !SUP_BY_ID[(x as LoadItem).ref])).map((x) => ({ kind: x.kind, ref: x.ref, qty: Math.round(Math.min(x.qty, 9999) * 100) / 100 }));
    for (const [k, raw0] of Object.entries(d.loadouts as Record<string, unknown>)) {
      const i = k.indexOf(':'); const kind = k.slice(0, i); const id = k.slice(i + 1); let l = clean(raw0);
      if (kind === 'emp') { if (!d.employees.some((e) => e.id === id)) continue; }
      else if (kind === 'veh') {
        const v = d.fleet.find((x) => x.id === id); if (!v) continue;
        if (v.vehicleClass === 'KOMBI') { const longs = l.filter((x) => x.kind === 'GEAR' && (x.ref === 'LADDER' || x.ref === 'GUTTER')); l = l.filter((x) => !longs.includes(x)); if (rackOf(id) && longs.length) { const rk = `roof:${id}`; out[rk] = [...(out[rk] ?? []), ...longs.slice(0, 1)]; } }
      } else if (kind === 'roof') { if (!rackOf(id)) continue; l = l.filter((x) => x.kind === 'GEAR' && (x.ref === 'LADDER' || x.ref === 'GUTTER')); }
      else continue;
      out[k] = [...(out[k] ?? []), ...l].filter((x) => { if (x.kind !== 'MACHINE' && x.kind !== 'KEY') return true; const u = `${x.kind}|${x.ref}`; if (seenUniq.has(u)) return false; seenUniq.add(u); return true; });
    }
    d.loadouts = out;
  }
  if (typeof d.monthRouteMin !== 'number') d.monthRouteMin = 0;
  if (typeof d.teamClimate !== 'number') d.teamClimate = 60;
  d.world = { ...initialWorld(), ...(raw.world ?? {}) }; if (!Array.isArray(d.world.firms)) d.world.firms = []; if (!d.world.rel || typeof d.world.rel !== 'object') d.world.rel = {};
  d.comms = { ...initialComms(), ...(raw.comms ?? {}) }; if (!Array.isArray(d.comms.inbox)) d.comms.inbox = []; if (!Array.isArray(d.comms.history)) d.comms.history = [];
  if (!Array.isArray(d.training)) d.training = [];
  d.union = { ...initialUnion(), ...(raw.union ?? {}) };
  d.crew = { ...initialCrew(), ...(raw.crew ?? {}) }; if (!d.crew.bonds || typeof d.crew.bonds !== 'object') d.crew.bonds = {}; if (!Array.isArray(d.crew.swaps)) d.crew.swaps = []; if (!Array.isArray(d.crew.noted)) d.crew.noted = [];
  if (d.guidance !== 'EINSTEIGER' && d.guidance !== 'VOLL') d.guidance = 'AUTO';
  for (const e of d.employees) if (!Array.isArray(e.certificates)) e.certificates = ['BASIS'];
  // v1.29: Vorarbeiter ist nur noch eine Rolle (FOREMAN) – alter Beschäftigungstyp VORARBEITER → VOLLZEIT + Rolle (Lohn bleibt)
  for (const e of d.employees) if ((e.employmentType as string) === 'VORARBEITER') { e.employmentType = 'VOLLZEIT'; if (!e.role) e.role = 'FOREMAN'; }
  // v1.8: Crews, Hersteller-Markt, Betriebsrat, Historie, Verkauf, Gesicht
  if (!Array.isArray(d.crews)) d.crews = [];
  d.crews = d.crews.filter((c) => c && Array.isArray(c.memberIds)).map((c) => ({ ...c, memberIds: c.memberIds.filter((id) => d.employees.some((e) => e.id === id)), vehicleId: c.vehicleId && d.fleet.some((v) => v.id === c.vehicleId) ? c.vehicleId : null, driverId: c.driverId && d.employees.some((e) => e.id === c.driverId) ? c.driverId : null, name: typeof c.name === 'string' && c.name ? c.name.slice(0, 24) : 'Crew',
    leaderId: c.leaderId && c.memberIds.includes(c.leaderId) && d.employees.some((e) => e.id === c.leaderId) ? c.leaderId : null, sync: Number.isFinite(c.sync) ? Math.min(100, Math.max(0, Math.round(c.sync as number))) : 0, sig: typeof c.sig === 'string' ? c.sig : undefined, lead: typeof c.lead === 'string' ? c.lead : undefined }));
  d.contracts = (d.contracts ?? []).map((k) => (k.crewId !== undefined && !(d.crews.some((c) => c.id === k.crewId && c.memberIds.includes(k.assignedEmployeeId))) ? { ...k, crewId: undefined } : k));
  d.suppliers = { ...initialSuppliers(), ...(raw.suppliers ?? {}) };
  for (const k of ['firms', 'releases', 'machines', 'news'] as const) if (!Array.isArray(d.suppliers[k])) (d.suppliers as unknown as Record<string, unknown>)[k] = initialSuppliers()[k];
  for (const k of ['priceIdx', 'shortage', 'chemGen'] as const) if (!d.suppliers[k] || typeof d.suppliers[k] !== 'object') (d.suppliers as unknown as Record<string, unknown>)[k] = {};
  if (!d.suppliers.firms.length) d.suppliers.firms = initialSuppliers().firms;
  d.works = { ...initialWorks(), ...(raw.works ?? {}) }; if (!Array.isArray(d.works.members)) d.works.members = []; if (!Array.isArray(d.works.history)) d.works.history = [];
  if (!Array.isArray(d.history)) d.history = [];
  if (!d.sold) d.sold = null;
  if (!d.founderFace) d.founderFace = null;
  if (!Array.isArray(d.renewals)) d.renewals = []; // v1.9
  if (!raw.tax || typeof raw.tax !== 'object') d.tax = legacyTax(d); // v1.11: Steuerjahr aus Historie ableiten
  else d.tax = { ...initialTax(), ...raw.tax };
  if (!raw.portfolio || typeof raw.portfolio !== 'object') d.portfolio = legacyPortfolio(d); // v1.51: bereits erfüllte Meilensteine ohne Nachzahlung
  if (!raw.goals || typeof raw.goals !== 'object') d.goals = legacyGoals(d.day); // (Basis enthält schon {} → auf raw prüfen) // v1.10 (laufende Spiele ohne Nachzahlung)
  for (const v of d.fleet) { if (!Array.isArray(v.upgrades)) v.upgrades = []; if (!v.plate) v.plate = plateOf(v.id); if (typeof v.boughtDay !== 'number') v.boughtDay = d.day; }
  // v1.15: Inventar-Markt, Pakete (Kits)
  d.gear = { ...initialGear(d.day), ...(raw.gear ?? {}) }; if (!Array.isArray(d.gear.firms) || !d.gear.firms.length) d.gear.firms = initialGear(d.day).firms; if (!Array.isArray(d.gear.products) || !d.gear.products.length) d.gear.products = initialGear(d.day).products;
  ensureLadders(d.gear);
  for (const k of ['stock', 'wear'] as const) if (!d.gear[k] || typeof d.gear[k] !== 'object') d.gear[k] = {};
  for (const k of ['innovations', 'news'] as const) if (!Array.isArray(d.gear[k])) (d.gear as unknown as Record<string, unknown>)[k] = [];
  // v1.16: Rahmenverträge, Rückrufe, gesperrte/mangelhafte Produkte
  const g16 = d.gear!; if (!Array.isArray(g16.contracts)) g16.contracts = []; g16.contracts = g16.contracts.filter((c) => c && typeof c.productId === 'string' && g16.products.some((p) => p.id === c.productId)).map((c) => ({ ...c, packs: Math.max(1, Math.min(20, Number(c.packs) || 1)), every: Math.max(7, Math.min(56, Number(c.every) || 14)), nextDay: Number.isFinite(c.nextDay) ? c.nextDay : d.day + 7, fails: c.fails ?? 0, delivered: c.delivered ?? 0, spent: c.spent ?? 0, paused: !!c.paused })).slice(0, 4);
  if (!Array.isArray(g16.recalls)) g16.recalls = []; g16.recalls = g16.recalls.filter((r) => r && g16.products.some((p) => p.id === r.productId));
  if (!g16.banned || typeof g16.banned !== 'object') g16.banned = {}; for (const k of Object.keys(g16.banned)) if (!g16.products.some((p) => p.id === k)) delete g16.banned[k];
  g16.flagged = Array.isArray(g16.flagged) ? g16.flagged.filter((id) => g16.products.some((p) => p.id === id)) : [];
  // v1.20: Erfahrung/Anlagen/Rollen – deterministisch ergänzt, ungültige Werte bereinigt (keine Nachzahlungen)
  for (const e of d.employees) {
    const sk0 = e.skills as Partial<SkillState> | undefined; const valid = sk0 && sk0.xp && sk0.apt && SKILLS.every((id) => Number.isFinite(sk0.xp![id]) && [0, 1, 2].includes(sk0.apt![id] as number));
    if (!valid) e.skills = skillsForEmployee(e);
    else { const sk = e.skills!; for (const id of SKILLS) sk.xp[id] = Math.max(0, Math.min(ceilXp(sk.apt[id]), sk.xp[id])); sk.seen = Array.isArray(sk.seen) ? sk.seen.filter((id) => SKILLS.includes(id)) : []; if (!Number.isFinite(sk.paid)) sk.paid = skillPremium(sk); }
    if (e.role && !ROLE_LIST.includes(e.role)) e.role = undefined; if (e.employmentType === 'INHABER') { e.role = undefined; e.raiseWish = undefined; }
    if (e.raiseWish && !(Number.isFinite(e.raiseWish.day) && Number.isFinite(e.raiseWish.to))) e.raiseWish = undefined;
    e.contractLog = Array.isArray(e.contractLog) ? e.contractLog.filter((x) => x && Number.isFinite(x.day) && typeof x.text === 'string').slice(-8) : undefined;
    // v1.22: Anleitung/Gespräche/Prämien bereinigen
    if (e.employmentType === 'INHABER' || (e.mentorId && (e.mentorId === e.id || !d.employees.some((x) => x.id === e.mentorId)))) e.mentorId = undefined;
    for (const k of ['lastTalk', 'lastDeepTalk', 'lastBonusDay'] as const) if (e[k] !== undefined && !Number.isFinite(e[k])) e[k] = undefined;
    if (e.monthlyBonus !== undefined && !(Number.isFinite(e.monthlyBonus) && e.monthlyBonus >= 0)) e.monthlyBonus = 0;
  }
  // v1.23: Personalakte, Abwesenheit, Ziele, Benefits bereinigen (keine Nachzahlung)
  const nz = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  for (const e of d.employees) {
    if (e.hearing?.opinion) { const op = e.hearing.opinion; if (!['ZUSTIMMUNG', 'BEDENKEN', 'WIDERSPRUCH'].includes(op.stance) || !Array.isArray(op.reasons)) e.hearing = { ...e.hearing, opinion: undefined }; else e.hearing = { ...e.hearing, opinion: { ...op, score: Number.isFinite(op.score) ? op.score : 0, reasons: op.reasons.filter((r) => r && typeof r.text === 'string').slice(0, 8).map((r) => ({ text: r.text, weight: Number.isFinite(r.weight) ? r.weight : 0 })) } }; } // v1.34
    if (e.hearing && !(['ORDENTLICH', 'PROBEZEIT', 'FRISTLOS'].includes(e.hearing.kind) && nz(e.hearing.day))) e.hearing = undefined; // v1.30
    e.discipline = Array.isArray(e.discipline) ? e.discipline.filter((x) => x && nz(x.day) && ['ERMAHNUNG', 'ABMAHNUNG', 'FREISTELLUNG'].includes(x.kind) && typeof x.reason === 'string').map((x) => ({ ...x, valid: x.valid !== false })).slice(-10) : undefined;
    for (const k of ['focusUntil', 'suspendedFrom', 'suspendedUntil', 'leaveFrom', 'leaveUntil', 'lastLeaveDay', 'hoursCap', 'hoursCapMonth', 'licensePending', 'lastFeedback', 'praisedDay', 'leavesDay'] as const) if (e[k] !== undefined && !nz(e[k])) e[k] = undefined;
    if (e.employmentType === 'INHABER') { e.suspendedUntil = e.leaveUntil = e.leavesDay = e.goal = e.pairWith = e.homeOfferId = undefined; }
    if (e.leaveWish && !nz(e.leaveWish.day)) e.leaveWish = undefined;
    if (e.goal && !(nz(e.goal.until) && nz(e.goal.xp0) && nz(e.goal.target) && SKILLS.includes(e.goal.skill))) e.goal = undefined;
    if (e.pairWith && !(nz(e.pairWith.until) && d.employees.some((x) => x.id === e.pairWith!.mentorId) && e.pairWith.mentorId !== e.id)) e.pairWith = undefined;
    if (e.homeOfferId && !d.contracts.some((c) => c.offer.id === e.homeOfferId && c.assignedEmployeeId === e.id)) e.homeOfferId = undefined;
    if (e.perks && typeof e.perks === 'object') { if (e.perks.commuteNext !== undefined && !nz(e.perks.commuteNext)) e.perks.commuteNext = undefined; if (e.perks.voucherMonth !== undefined && !nz(e.perks.voucherMonth)) e.perks.voucherMonth = undefined; e.perks.gear = e.perks.gear === true ? true : undefined; } else e.perks = undefined;
    e.controls = Array.isArray(e.controls) ? e.controls.filter(nz).slice(-6) : undefined;
    if (e.leavesDay === undefined) e.leaveKind = undefined; else if (!['ORDENTLICH', 'PROBEZEIT', 'AUFHEBUNG'].includes(e.leaveKind as string)) e.leaveKind = 'ORDENTLICH';
  }
  if (d.crew && d.crew.apart !== undefined) d.crew.apart = Array.isArray(d.crew.apart) ? d.crew.apart.filter((k) => typeof k === 'string' && k.includes('|')) : undefined;
  for (const e of d.employees) { const m = e.mentorId ? d.employees.find((x) => x.id === e.mentorId) : undefined; if (m && m.mentorId === e.id) e.mentorId = undefined; }
  // v1.17: Betrugsversuche (alte Stände: leer; ungültige Einträge entfernt)
  if (d.fraud && typeof d.fraud === 'object') { const fr = d.fraud; fr.cases = Array.isArray(fr.cases) ? fr.cases.filter((c) => c && typeof c.id === 'string' && Number.isFinite(c.amount) && (c.status === 'OPEN' || c.status === 'DONE')).map((c) => ({ ...c, clues: Array.isArray(c.clues) ? c.clues : [] })) : []; for (const k of ['victims', 'saved', 'lost', 'reported'] as const) if (!Number.isFinite(fr[k])) fr[k] = 0; fr.trained = !!fr.trained; fr.insured = !!fr.insured; if (!fr.insured) fr.nextPremium = undefined; else if (!Number.isFinite(fr.nextPremium)) fr.nextPremium = d.day + 30; for (const k of ['refunded', 'premiums'] as const) if (!Number.isFinite(fr[k])) fr[k] = 0; if (!Number.isFinite(fr.lastCase)) fr.lastCase = -99; } else d.fraud = undefined;
  // v1.26: Dynamik – Kundenleben, Herausforderungen, Chronik, Stil, Frust, Nachbar-Leiter (alle optional; keine Nachzahlung)
  { const L = d.life; if (L && typeof L === 'object') { const n = (v: unknown, def: number) => (Number.isFinite(v) ? (v as number) : def); L.last = L.last && typeof L.last === 'object' ? Object.fromEntries(Object.entries(L.last).filter(([, v]) => Number.isFinite(v))) : {}; L.strikes = L.strikes && typeof L.strikes === 'object' ? Object.fromEntries(Object.entries(L.strikes).filter(([, v]) => Number.isFinite(v))) : {}; L.lastUrgent = n(L.lastUrgent, -99); for (const k of ['urgentDone', 'urgentFail', 'kept', 'lost', 'expanded', 'seq'] as const) L[k] = n(L[k], 0); } else d.life = undefined;
    const C = d.challenge; if (C && typeof C === 'object') { C.history = Array.isArray(C.history) ? C.history.filter((h) => h && CH_IDS.includes(h.id)).slice(-12) : []; C.lastEnd = Number.isFinite(C.lastEnd) ? C.lastEnd : 0; C.won = Number.isFinite(C.won) ? C.won : 0; C.lost = Number.isFinite(C.lost) ? C.lost : 0; if (C.current && !(CH_IDS.includes(C.current.id) && ['OFFER', 'RUN'].includes(C.current.status) && Number.isFinite(C.current.end) && Number.isFinite(C.current.offerUntil))) C.current = undefined; } else d.challenge = undefined;
    d.chronicle = Array.isArray(d.chronicle) ? d.chronicle.filter((x) => x && Number.isFinite(x.day) && typeof x.text === 'string' && ['GOOD', 'BAD', 'RISK', 'NEUTRAL'].includes(x.tone)).slice(-80) : undefined;
    d.summary = undefined; // wird beim nächsten Vorlauf neu berechnet
    if (d.style && !['MARGE', 'TEAM'].includes(d.style.id)) d.style = undefined;
    d.events = (d.events ?? []).filter((e) => e.kind !== 'LIFE' || ['EXPAND', 'RATE', 'GRUMBLE', 'URGENT'].includes(e.lifeKind as string));
    for (const e of d.employees) { if (e.frustration !== undefined) e.frustration = Number.isFinite(e.frustration) ? Math.min(100, Math.max(0, e.frustration)) : undefined; if (!e.lastUse || typeof e.lastUse !== 'object') e.lastUse = Object.fromEntries(SKILLS.map((id) => [id, d.day])) as Employee['lastUse']; if (e.bloomed !== undefined && !Number.isFinite(e.bloomed)) e.bloomed = undefined; }
    if (d.boss) { d.boss.peers = Array.isArray(d.boss.peers) ? d.boss.peers.filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.rel)).slice(0, 4) : undefined; if (!Number.isFinite(d.boss.aidDay)) d.boss.aidDay = undefined; if (!Number.isFinite(d.boss.lastPeer)) d.boss.lastPeer = undefined; } }
  // v1.18: eigene Raum-Reihenfolge nur als String-Liste behalten
  d.contracts = d.contracts.map((c) => (c.offer?.isUrgentNotdienst && c.pricingPackage !== 'NOTDIENST_EXPRESS' ? { ...c, pricingPackage: 'NOTDIENST_EXPRESS' as const } : c)); // v1.45.2: Notdienst-Verträge (früher BASIS) reparieren
  d.contracts = (d.contracts ?? []).map((c) => (c.roomOrder !== undefined && !(Array.isArray(c.roomOrder) && c.roomOrder.every((n) => typeof n === 'string')) ? { ...c, roomOrder: undefined } : c));
  { // v1.52: Lager-Schwellen, Rotation, Karriere-Anfragen, Zweitversuch bereinigen (alte Stände ohne diese Felder bleiben unberührt)
    const sr = d.stockRules as { auto?: unknown; chem?: Record<string, unknown>; cloth?: Record<string, unknown>; lastWarn?: unknown } | undefined;
    if (sr && typeof sr === 'object') { const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(500, v) : 0); const chem: Record<string, number> = {}; const cloth: Record<string, number> = {};
      for (const [k, v] of Object.entries(sr.chem ?? {})) if (/^[A-Z0-9_]+\|[A-Z]+$/.test(k) && num(v)) chem[k] = num(v);
      for (const [k, v] of Object.entries(sr.cloth ?? {})) if (['ROT', 'GELB', 'BLAU', 'GRUEN'].includes(k) && num(v)) cloth[k] = Math.round(num(v));
      d.stockRules = { auto: sr.auto === true, chem, cloth, lastWarn: typeof sr.lastWarn === 'number' ? sr.lastWarn : undefined }; } else d.stockRules = undefined;
    if (d.retryOffer && !(d.retryOffer.offer && Number.isFinite(d.retryOffer.prevRate) && Number.isFinite(d.retryOffer.day))) d.retryOffer = undefined;
    d.events = (d.events ?? []).filter((e) => e.kind !== 'CAREER' || (e.employeeId && d.employees.some((x) => x.id === e.employeeId)));
  }
  pruneOrphans(d); // v1.49: Zombie-Ereignisse/-Pläne beendeter Verträge aus alten Ständen entfernen
  if (!Array.isArray(d.kits)) d.kits = []; d.kits = d.kits.filter((k) => k && Array.isArray(k.machineIds)).map((k) => ({ ...k, vehicleId: k.vehicleId && d.fleet.some((v) => v.id === k.vehicleId) ? k.vehicleId : null, crewId: k.crewId && (d.crews ?? []).some((c) => c.id === k.crewId) ? k.crewId : null }));
  // v1.21: Fahrzeug-Inventar bereinigen (nur vorhandene Fahrzeuge, gültige Arten/Referenzen, Mengen 1–12), Live-Umplanung zurücksetzen, Konzernstufe
  if (d.vehGear && typeof d.vehGear === 'object') {
    const ids = new Set(d.fleet.map((v) => v.id)); const clean: Record<string, VehGearItem[]> = {};
    for (const [vid, list] of Object.entries(d.vehGear)) { if (!ids.has(vid) || !Array.isArray(list)) continue; const out: VehGearItem[] = []; for (const it of list) { if (!it || !['GEAR', 'CLOTH', 'PSA'].includes(it.kind) || typeof it.ref !== 'string' || !Number.isFinite(it.qty)) continue; if (it.kind === 'GEAR' && !VEH_GEAR_REFS.includes(it.ref as never)) continue; if (it.kind === 'CLOTH' && !VEH_CLOTH_COLORS.includes(it.ref as never)) continue; if (out.some((x) => x.kind === it.kind && x.ref === it.ref)) continue; out.push({ kind: it.kind, ref: it.kind === 'PSA' ? 'set' : it.ref, qty: Math.max(1, Math.min(12, Math.floor(it.qty))) }); } if (out.length) clean[vid] = out; }
    d.vehGear = clean;
  } else d.vehGear = {};
  { // v1.34: Verschleiß je Fahrzeug – nur gültige Schlüssel (veh|CAT[:COLOR] einer vorhandenen Fahrzeug-ID), Werte 0–1
    const vw = d.gear?.vehWear; if (d.gear) { const out: Record<string, number> = {}; if (vw && typeof vw === 'object') for (const [k, v] of Object.entries(vw)) { const m = /^[^|]+\|[A-Z_]+(:[A-Z_]+)?$/.test(k) && !!d.vehGear?.[k.split('|')[0]]; if (m && typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(0, Math.min(1, v)); } d.gear.vehWear = out; } }
  d.contracts = d.contracts.map((c) => { if (!c.liveOrder && c.liveSwitch === undefined && !c.micro) return c; const { liveOrder: _o, liveSwitch: _w, micro: _m, ...rest } = c; return rest as typeof c; });
  if (d.boss) { const lv = d.boss.level; if (lv !== undefined && ![1, 2, 3, 4, 5].includes(lv)) d.boss.level = 1; if ((d.boss.level ?? 1) >= 5) { d.boss.board = Number.isFinite(d.boss.board) ? Math.max(0, Math.min(100, d.boss.board!)) : 60; d.boss.branches = Number.isFinite(d.boss.branches) ? Math.max(0, Math.floor(d.boss.branches!)) : 0; } }
  // v1.29: Zahlen am Spielstand klemmen (NaN/Infinity überleben weder Speichern noch Laden), Taschenlampen-Zähler prüfen
  { const fin = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
    d.cash = fin(d.cash, 0); d.reputation = Math.min(100, Math.max(0, fin(d.reputation, 40))); d.debt = Math.max(0, fin(d.debt, 0)); d.monthSupplies = Math.max(0, fin(d.monthSupplies, 0));
    // v1.30: Bereichsbudget-Zähler getrennt von der GuV-Position (alte Stände: Objektleiter-Zähler stand in monthSupplies)
    // v1.53.1: Subunternehmer-Rahmenverträge; bestehende Partner-Aufträge (auch Ausschreibung) gelten als vertraglich gebunden
    { const ids = new Set<string>(Array.isArray(raw.subContracts) ? raw.subContracts.filter((x: unknown): x is string => typeof x === 'string') : []);
      for (const c of d.contracts ?? []) if (c.subcontractedToPartner && c.partnerId) ids.add(c.partnerId);
      d.subContracts = [...ids].slice(0, 20);
      // v1.64: verhandelte Verträge – nur für unterzeichnete Partner, Zahlen geklemmt
      const deals: NonNullable<typeof d.partnerDeals> = {}; for (const [k, v] of Object.entries((raw.partnerDeals ?? {}) as Record<string, { cut?: unknown; termDays?: unknown; fmt?: unknown; day?: unknown }>)) { if (!ids.has(k) || !v || typeof v !== 'object') continue; deals[k] = { cut: Math.min(60, Math.max(1, Math.round(fin(v.cut, 25)))), termDays: Math.min(60, Math.max(7, Math.round(fin(v.termDays, 30)))), fmt: v.fmt === 'AID' || v.fmt === 'BOTH' ? v.fmt : 'SUB', day: fin(v.day, 0) }; }
      d.partnerDeals = Object.keys(deals).length ? deals : undefined;
      const rec = (x: unknown): Record<string, number> | undefined => { const o: Record<string, number> = {}; for (const [k, v] of Object.entries((x ?? {}) as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) o[k] = v; return Object.keys(o).length ? o : undefined; };
      d.partnerAid = rec(raw.partnerAid); d.partnerLock = rec(raw.partnerLock); }
    d.offerGone = (d.offerGone ?? []).filter((g) => g && typeof g.id === 'string').slice(0, 8);
    d.soldListings = Array.isArray(raw.soldListings) ? raw.soldListings.filter((x: unknown) => typeof x === 'string').slice(-40) : [];
    d.areaSpent = typeof raw.areaSpent === 'number' && Number.isFinite(raw.areaSpent) ? Math.max(0, raw.areaSpent) : d.boss ? d.monthSupplies : 0;
    if (!d.boss) d.areaSpent = 0;
    d.monthCapex = typeof raw.monthCapex === 'number' && Number.isFinite(raw.monthCapex) ? Math.round(raw.monthCapex * 100) / 100 : 0;
    d.monthOne = raw.monthOne && typeof raw.monthOne === 'object' ? Object.fromEntries(Object.entries(raw.monthOne as Record<string, unknown>).filter(([, v]) => typeof v === 'number' && Number.isFinite(v as number))) as Record<string, number> : {};
    d.monthStartCash = typeof raw.monthStartCash === 'number' && Number.isFinite(raw.monthStartCash) ? raw.monthStartCash : d.lastReport?.cashAfter;
    for (const e of d.employees) { e.exhaustion = Math.min(100, Math.max(0, fin(e.exhaustion, 0))); e.morale = Math.min(100, Math.max(0, fin(e.morale, 60))); e.loyalty = Math.min(100, Math.max(0, fin(e.loyalty, 60))); e.monthlyEarningsGross = Math.max(0, fin(e.monthlyEarningsGross, 0)); e.monthlyHoursWorked = Math.max(0, fin(e.monthlyHoursWorked, 0)); e.hourlyGross = Math.max(0, fin(e.hourlyGross, 13)); if (e.monthlyBonus !== undefined) e.monthlyBonus = Math.max(0, fin(e.monthlyBonus, 0)); }
    for (const c of d.contracts) { c.satisfaction = Math.min(100, Math.max(0, fin(c.satisfaction, 70))); c.clientLoyalty = Math.min(100, Math.max(0, fin(c.clientLoyalty, 50))); if (c.torch !== undefined) { const tt = c.torch as Partial<NonNullable<typeof c.torch>>; c.torch = tt && typeof tt === 'object' ? { pass: Math.max(0, Math.floor(fin(tt.pass, 0))), fail: Math.max(0, Math.floor(fin(tt.fail, 0))), lastDay: fin(tt.lastDay, -99) } : undefined; } }
  }
  d.history = d.history ?? [];
  // v1.31: Qualifikation (alte Stände: aus hasAusbildung); Spielschritt = Tag → ein Stand mitten im Tag bleibt gültig (advanceDays beendet den Tag), ungültige Slots werden auf Tagesbeginn gesetzt
  if (d.setup && !d.setup.qualification) d.setup = { ...d.setup, qualification: d.setup.hasAusbildung === false ? 'OHNE' : 'GESELLE' };
  if (!['FRUEH', 'TAG', 'SPAET'].includes(d.shift)) d.shift = 'FRUEH';
  // v1.37: Rechtsform aus Steuerstatus, Deutsch-Stufe prüfen (alte Stände: Einzelunternehmen)
  if (d.setup) { const lf = d.setup.legalForm ?? (d.setup.taxStatus === 'REGELBESTEUERUNG' ? 'EU_REGEL' : 'EU_KU'); const gl = (['NATIVE', 'B2_C1', 'A2_B1'] as const).includes(d.setup.germanLevel) ? d.setup.germanLevel : 'B2_C1'; d.setup = { ...d.setup, legalForm: lf, germanLevel: gl }; }
  // v1.35: getrennte Reputation (alte Stände: Privat = Gewerbe = bisherige Reputation), Recht, Filialen
  { // v1.68.1: Reputations-Journal normalisieren (alt: fehlt → leer, Marke wird beim ersten Buchen gesetzt)
    const fin = (v: unknown, dflt = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);
    // v1.69.0: Objektlager – nur gültige Mengen; verwaiste Einträge (Vertrag weg) kehren ins Hauptlager zurück (siehe sweepObjectStock)
    if (d.objectStock && typeof d.objectStock === 'object') {
      const out: NonNullable<typeof d.objectStock> = {}; const fin = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
      for (const [id, o] of Object.entries(d.objectStock)) { if (!o || typeof o !== 'object') continue;
        const chem = Array.isArray(o.chem) ? o.chem.filter((c) => c && typeof c.brandId === 'string' && typeof c.phGroup === 'string' && fin(c.litersRemaining)).map((c) => ({ ...c, litersRemaining: Math.min(100000, Math.round(c.litersRemaining * 100) / 100) })) : [];
        const gear: Record<string, number> = {}; for (const [k, n] of Object.entries(o.gear && typeof o.gear === 'object' ? o.gear : {})) if (fin(n)) gear[k] = Math.min(100000, Math.floor(n as number));
        const machines = Array.isArray(o.machines) ? [...new Set(o.machines.filter((m): m is string => typeof m === 'string' && d.machines.some((x) => x.id === m)))] : [];
        if (chem.length || Object.keys(gear).length || machines.length) out[id] = { chem, gear, machines }; }
      d.objectStock = Object.keys(out).length ? out : undefined;
    } else if (d.objectStock !== undefined) d.objectStock = undefined;
    d.repLog = Array.isArray(d.repLog) ? d.repLog.filter((e) => e && typeof e.label === 'string').slice(0, 15).map((e) => ({ day: fin(e.day), label: String(e.label).slice(0, 80), ...(typeof e.arg === 'string' ? { arg: e.arg.slice(0, 80) } : {}), dStars: fin(e.dStars), dBiz: fin(e.dBiz) })) : [];
    if (d.repMark && !(Number.isFinite(d.repMark.r) && Number.isFinite(d.repMark.p) && Number.isFinite(d.repMark.b))) d.repMark = undefined;
    if (d.repStart && !(Number.isFinite(d.repStart.base) && Number.isFinite(d.repStart.qual) && Number.isFinite(d.repStart.priv) && Number.isFinite(d.repStart.biz))) d.repStart = undefined;
  }
  { const lim = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-40, Math.min(40, v)) : 0); d.repPrivOff = lim(d.repPrivOff); d.repBizOff = lim(d.repBizOff);
    const lg = d.legal; if (lg && typeof lg === 'object') { const n = (v: unknown, def = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : def); d.legal = { offers: Array.isArray(lg.offers) ? lg.offers.filter((o) => o && typeof o.id === 'string' && n(o.expiresDay, -1) >= 0) : [], lastOffer: n(lg.lastOffer, -99), breaches: n(lg.breaches), kept: n(lg.kept), fines: n(lg.fines), schein: lg.schein && typeof lg.schein === 'object' ? Object.fromEntries(Object.entries(lg.schein).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number> : {}, warned: Array.isArray(lg.warned) ? lg.warned.filter((x) => typeof x === 'string') : [], audits: n(lg.audits), lastNote: undefined }; } else d.legal = { offers: [], lastOffer: -99, breaches: 0, kept: 0, fines: 0, schein: {}, warned: [], audits: 0 };
    const gm = d.germany; const okCity = (id: unknown) => typeof id === 'string' && ['HANNOVER', 'HAMBURG', 'BERLIN', 'MUENCHEN', 'KOELN'].includes(id);
    if (gm && typeof gm === 'object') { const bs = (Array.isArray(gm.branches) ? gm.branches : []).filter((b) => b && okCity(b.cityId)); const seen = new Set<string>(); const clean = bs.filter((b) => !seen.has(b.cityId) && seen.add(b.cityId)).slice(0, 4).map((b) => ({ ...b, id: `br_${b.cityId}`, openedDay: Number.isFinite(b.openedDay) ? b.openedDay : 0, staff: Math.max(1, Math.min(6, Math.floor(Number(b.staff) || 2))), months: Math.max(0, Math.floor(Number(b.months) || 0)), lastRevenue: Number(b.lastRevenue) || 0, lastCost: Number(b.lastCost) || 0, lastProfit: Number(b.lastProfit) || 0, utilization: Number(b.utilization) || 0, rep: Math.max(0, Math.min(100, Number(b.rep) || 0)), history: Array.isArray(b.history) ? b.history.slice(-12) : [] }));
      d.germany = { mode: gm.mode === 'DEUTSCHLAND' ? 'DEUTSCHLAND' : 'STADT', active: gm.active !== 'HOME' && clean.some((b) => b.cityId === gm.active) ? gm.active : 'HOME', branches: clean, lastTick: Number.isFinite(gm.lastTick) ? gm.lastTick : -1, total: Number.isFinite(gm.total) ? gm.total : 0 }; }
    else d.germany = { mode: d.setup?.germanyMode ? 'DEUTSCHLAND' : 'STADT', active: 'HOME', branches: [], lastTick: -1, total: 0 }; }
  // v1.43: Lebendige Welt – Pool/Firmenzustand/Nachrichten bereinigen; alte Stände ohne Pool starten mit neuem Pool
  { const num = (v: unknown, def: number, lo = -1e9, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
    if (Array.isArray(raw.cityWorkers)) d.cityWorkers = raw.cityWorkers.filter((w) => w && typeof w.id === 'string' && w.stats && typeof w.stats === 'object').map((w) => ({ ...w, age: num(w.age, 30, 16, 80), wage: num(w.wage, 15, 8, 40), experienceMonths: num(w.experienceMonths, 0, 0, 600), satisfaction: num(w.satisfaction, 60, 0, 100), since: num(w.since, 0), traits: Array.isArray(w.traits) ? w.traits : [], certs: Array.isArray(w.certs) ? w.certs : ['BASIS'], workHistory: (Array.isArray(w.workHistory) ? w.workHistory : []).filter((x) => x && typeof x.firmName === 'string').map((x) => ({ firmName: x.firmName, months: num(x.months, 0, 0, 600), reasonLeft: x.reasonLeft })), employerId: typeof w.employerId === 'string' ? w.employerId : null }));
    else d.cityWorkers = undefined;
    if (raw.liveFirms && typeof raw.liveFirms === 'object') { const out: NonNullable<GameData['liveFirms']> = {}; for (const [k, v] of Object.entries(raw.liveFirms)) if (v && typeof v === 'object') out[k] = { ...v, cash: num(v.cash, 0), quality: num(v.quality, 50, 0, 100), climate: num(v.climate, 60, 0, 100), workerIds: Array.isArray(v.workerIds) ? v.workerIds.filter((x) => typeof x === 'string') : [], negWeeks: num(v.negWeeks, 0, 0, 999), overload: num(v.overload, 1, 0.3, 3), util: num(v.util, 0.8, 0.3, 1), lastDelta: num(v.lastDelta, 0), trend: v.trend ?? 'STABIL' }; d.liveFirms = out; } else d.liveFirms = undefined;
    d.marketNews = Array.isArray(raw.marketNews) ? raw.marketNews.filter((n) => n && typeof n.title === 'string').slice(0, 40) : [];
    d.insolvencyLots = Array.isArray(raw.insolvencyLots) ? raw.insolvencyLots.filter((o) => o && o.insolvency && typeof o.id === 'string') : [];
    if (!d.liveStaff || typeof d.liveStaff !== 'object') d.liveStaff = undefined;
    if (d.setup) ensureLiving(d); }
  // v1.44: lebende Lieferanten – ungültige Einträge entfernen, Zahlen klemmen, fehlende Anbieter ergänzen
  { const num = (v: unknown, def: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
    const ST = ['BOOMING', 'STABLE', 'DISCOUNT', 'LIQUIDATION', 'INSOLVENT']; const CAT = ['CHEMICAL', 'MACHINE', 'DEALER'];
    if (Array.isArray(raw.liveSuppliers)) {
      d.liveSuppliers = raw.liveSuppliers.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && CAT.includes(x.category) && Array.isArray(x.serves) && x.serves.length).map((x) => ({
        ...x, status: ST.includes(x.status) ? x.status : 'STABLE', weeklySales: num(x.weeklySales, 0, 0, 1e7), weekAcc: num(x.weekAcc, 0, 0, 1e7), priceFactor: num(x.priceFactor, 1, 0.5, 1.2), weeksLowDemand: num(x.weeksLowDemand, 0, 0, 99),
        liquidationWeeksLeft: num(x.liquidationWeeksLeft, 0, 0, 2), breakeven: num(x.breakeven, 10, 1, 1e6), discountPct: num(x.discountPct, 0.2, 0.1, 0.3), promoWeeksLeft: num(x.promoWeeksLeft, 0, 0, 4), reopenIn: num(x.reopenIn, 0, 0, 8), gen: num(x.gen, 0, 0, 99), isReplacement: !!x.isReplacement,
      }));
    } else d.liveSuppliers = undefined;
    if (d.setup) ensureSuppliers(d); }
  // v1.45: Stadtteil-Ruf, Makroökonomie, Preisanpassung (alte Stände: neutrale Werte, keine rückwirkende Indexierung)
  { const num = (v: unknown, def: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
    const dr: Record<string, DistrictRep> = {};
    if (raw.districtReputation && typeof raw.districtReputation === 'object') for (const [k, v] of Object.entries(raw.districtReputation as Record<string, Partial<DistrictRep>>)) if (v && typeof v === 'object') dr[k] = { rep: num(v.rep, 50, 0, 100), good: num(v.good, 0, 0, 999), bad: num(v.bad, 0, 0, 999), n: num(v.n, 0, 0, 999), qSum: num(v.qSum, 0, 0, 1e6), lastRec: typeof v.lastRec === 'number' && Number.isFinite(v.lastRec) ? v.lastRec : undefined };
    d.districtReputation = dr;
    const m = raw.macroEconomy as Partial<MacroEconomy> | undefined;
    if (m && typeof m === 'object') d.macroEconomy = { year: num(m.year, 2026, 2000, 2200), mindestlohn: num(m.mindestlohn, raw.econ ? 15 : 14, 8, 60), matIndex: num(m.matIndex, 1, 0.5, 5), rateIndex: num(m.rateIndex, 1, 0.5, 5), lastIndexDay: typeof m.lastIndexDay === 'number' && Number.isFinite(m.lastIndexDay) ? m.lastIndexDay : undefined, history: Array.isArray(m.history) ? m.history.filter((h) => h && Number.isFinite(h.year) && Number.isFinite(h.mindestlohn)).slice(-20) : [] };
    else d.macroEconomy = undefined;
    if (d.setup) { ensureMacro(d); ensureDistrictRep(d); }
    for (const c of d.contracts ?? []) {
      if (c.lastPriceAsk !== undefined && !Number.isFinite(c.lastPriceAsk)) c.lastPriceAsk = undefined;
      if (c.priceCounter && !(Number.isFinite(c.priceCounter.newRate) && Number.isFinite(c.priceCounter.expiresDay) && Number.isFinite(c.priceCounter.pct))) c.priceCounter = undefined;
      if (c.priceHistory && !Array.isArray(c.priceHistory)) c.priceHistory = undefined;
    } }
  migrateEcon(d, raw.econ, !!raw.macroEconomy); // v1.73.0
  return d;
}

