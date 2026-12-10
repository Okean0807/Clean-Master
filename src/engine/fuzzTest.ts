/**
 * v1.29: Store-Fuzzer (`npm run test:fuzz`): zufällige Store-Aktionen + Schichten (freies Spiel und Objektleiter),
 * Invarianten nach jedem Schritt: Journal = Kasse, keine NaN/Infinity, Minijob ≤ 603 €, im Objektleiter-Modus keine Ausgabe
 * ohne Bereichsbudget. Exit-Code 1 bei Verstößen. Umgebung: FUZZ_SEEDS (8), FUZZ_DAYS (90).
 */
import './nodeShim';
declare const process: { env: Record<string, string | undefined>; exit: (c: number) => never };
import { useGameStore } from '../store/useGameStore';
import { generateCity } from './cityGenerator';
import { mulberry32 } from './rng';
import { LEDGER_MAX } from './ledger';
import { MINIJOB_LIMIT } from './tenderEngine';
import { BUNDLES } from './bundles';
import { dealerStock } from './fleetOps';
import { marketRate, recommendedPh, MARKETING_CATALOG, OFFICE_STAFF_CANDIDATES, CHEMICAL_CATALOG, MACHINE_CATALOG, HQ_UPGRADES } from '../data/catalog';
import { BUNDLES as _B } from './bundles';
import { migrateData } from '../store/saves';
void _B;

async function runOne(SEED: number, MODE: string, DAYS: number) {
const R = mulberry32(SEED); Math.random = mulberry32(SEED * 7 + 3);
const pick = <T,>(a: readonly T[]): T | undefined => (a.length ? a[Math.floor(R() * a.length)] : undefined);
const st = () => useGameStore.getState() as any;
const sumL = (l: any[]) => l.reduce((a, e) => a + e.amount, 0);
const issues = new Map<string, number>(); const note = (k: string) => issues.set(k, (issues.get(k) ?? 0) + 1);
const bad = (v: unknown, p = ''): string | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? null : `${p}=${v}`;
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { const r = bad(x, `${p}.${k}`); if (r) return r; }
  return null;
};
const emp = () => pick(st().employees.filter((e: any) => e.employmentType !== 'INHABER')) as any;
const anyEmp = () => pick(st().employees) as any;
const con = () => pick(st().contracts) as any;
const ACTIONS: Record<string, () => unknown> = {
  hire: () => { const a = pick(st().applicants) as any; return a && st().hireApplicant(a.id, pick(['MINIJOB', 'TEILZEIT', 'VOLLZEIT'])); },
  bid: () => { const o = pick(st().offers) as any; const e = anyEmp(); return o && e && st().submitBid({ offerId: o.id, employeeId: e.id, pricingPackage: pick(['BASIS', 'SKONTO', 'FESTPREIS_KOMPLETT', 'RAHMENVERTRAG']), hourlyRateNet: marketRate(o, st().setup.districts.find((d: any) => d.id === o.districtId)) * (0.85 + R() * 0.2), brandId: o.requiresRki ? 'ECOLAB_MED' : pick(CHEMICAL_CATALOG)!.id, phGroup: recommendedPh(o.surfaceType ?? o.surface ?? 'FLIESEN'), machineId: null }); },
  counter: () => { const c = pick(st().counters ?? []) as any; return c && st().resolveCounter(c.id, pick(['ACCEPT', 'COMPROMISE', 'REJECT'])); },
  chem: () => { const c = pick(CHEMICAL_CATALOG)!; return st().buyChemicals(c.id, pick(['SAUER', 'NEUTRAL', 'ALKALISCH']) as any, 1 + Math.floor(R() * 6)); },
  machine: () => st().buyMachine(pick(MACHINE_CATALOG)!.id, 1 + Math.floor(R() * 3)),
  repair: () => { const m = pick(st().machines) as any; return m && st().repairMachine(m.id); },
  sellMachine: () => { const m = pick(st().machines) as any; return m && st().sellMachine(m.id); },
  cancelContract: () => { if (R() < 0.3) { const c = con(); if (c) st().cancelContract(c.contractId ?? c.id); } },
  zusatz: () => { const z = pick(st().zusatz ?? st().extraOffers ?? []) as any; return z && st().acceptZusatz(z.id); },
  poach: () => { const p = pick(st().poaching ?? st().poachRequests ?? []) as any; if (p) st().respondPoaching(p.id, R() < 0.5); },
  marketing: () => st().toggleMarketing(pick(MARKETING_CATALOG)!.id),
  office: () => st().hireOffice(pick(OFFICE_STAFF_CANDIDATES)!.id),
  dismissOffice: () => { const o = pick(st().officeStaff ?? []) as any; if (o && R() < 0.3) st().dismissOffice(o.id); },
  vehicle: () => { const o = pick(dealerStock(st().day)); return o && st().acquireVehicle(o, R() < 0.5 ? 'BUY' : 'LEASE'); },
  sellVehicle: () => { const v = pick(st().fleet) as any; if (v && R() < 0.3) return st().sellVehicle(v.id); },
  upgradeVehicle: () => { const v = pick(st().fleet) as any; return v && st().upgradeVehicle(v.id, pick(['REGALE', 'LADEBODEN', 'WARTUNG', 'SPARPAKET'])); },
  service: () => { const v = pick(st().fleet) as any; return v && st().serviceVehicle(v.id); },
  hq: () => st().installUpgrade(pick(Object.keys(HQ_UPGRADES))),
  draw: () => st().setDraw(1100 + Math.round(R() * (SURVIVE ? 200 : 1300))),
  takeBreak: () => st().takeBreak(),
  bundle: () => st().buyBundle(pick(BUNDLES)!.id),
  gear: () => { const p = pick(st().gear?.products ?? []) as any; return p && st().buyGear(p.id, 1 + Math.floor(R() * 4), p.cat === 'CLOTH' ? pick(['ROT', 'GELB', 'BLAU', 'GRUEN']) : undefined); },
  kit: () => { const k = pick(st().kits ?? []) as any; const v = pick(st().fleet) as any; return k && st().assignKit(k.id, v?.id ?? null); },
  vehGear: () => { const v = pick(st().fleet) as any; return v && (R() < 0.5 ? st().fillVehGear(v.id) : st().clearVehGear(v.id)); },
  supply: () => { const p = pick(st().gear?.products ?? []) as any; return p && st().subscribeGear(p.id, 1 + Math.floor(R() * 3), 7 + Math.floor(R() * 20), p.cat === 'CLOTH' ? 'BLAU' : undefined, R() < 0.5); },
  cancelSupply: () => { const c = pick(st().gear?.contracts ?? []) as any; return c && st().cancelSupply(c.id); },
  recall: () => { const r = pick((st().gear?.recalls ?? []).filter((x: any) => !x.choice)) as any; return r && st().resolveRecall(r.id, pick(['REPLACE', 'RETURN', 'WRITEOFF', 'BAN', 'USE'])); },
  fraud: () => { const c = pick((st().fraud?.cases ?? []).filter((x: any) => !x.done && !x.result)) as any; return c && st().answerFraud(c.id, pick(['PAY', 'CHECK', 'REPORT', 'IGNORE'])); },
  trainFraud: () => st().trainFraud(),
  insurance: () => (R() < 0.7 ? st().buyFraudInsurance() : st().cancelFraudInsurance()),
  raise: () => { const e = emp(); return e && st().giveRaise(e.id, 0.2 + R()); },
  role: () => { const e = emp(); return e && st().setStaffRole(e.id, pick(['SENIOR', 'QUALITY', 'FOREMAN', null] as any)); },
  talk: () => { const e = emp(); return e && st().talkToStaff(e.id, pick(['MOOD', 'ENCOURAGE', 'SCHEDULE', 'DEEP'])); },
  bonus: () => { const e = emp(); return e && st().payBonus(e.id, 25 + Math.round(R() * 475)); },
  mentor: () => { const e = emp(); const m = emp(); return e && st().assignMentor(e.id, m?.id ?? null); },
  reassign: () => { const c = con(); const e = anyEmp(); return c && e && st().reassignContract(c.contractId ?? c.id, e.id); },
  course: () => { const e = anyEmp(); return e && st().bookCourse(e.id, pick(['CHEMIE', 'HYGIENE', 'HOEHE', 'MASCHINEN', 'KUNDEN', 'PSA']), st().day + 1); },
  cancelCourse: () => { const t = pick(st().training ?? []) as any; return t && st().cancelCourse(t.id); },
  staffOp: () => {
    const e = emp(); const e2 = emp(); if (!e) return; const op = pick(['pair', 'goal', 'license', 'discipline', 'suspend', 'terminate', 'employment', 'hoursCap', 'leave', 'leaveWish', 'home', 'commute', 'voucher', 'workwear', 'praise', 'mediate', 'separate', 'feedback', 'check', 'course'])!;
    const a: Record<string, unknown[]> = {
      pair: [e.id, e2?.id], goal: [e.id, pick(['HYGIENE', 'OFFICE', 'GLASS', 'DEEP', 'LOGISTICS', 'COMM']), pick([14, 30])], license: [e.id], discipline: [e.id, pick(['ERMAHNUNG', 'ABMAHNUNG']), pick(['BESCHWERDE', 'PROTOKOLL', 'STUNDEN', 'SONSTIGES'])],
      suspend: [e.id, 1 + Math.floor(R() * 5), 'Fuzz'], terminate: [e.id, pick(['ORDENTLICH', 'PROBEZEIT', 'FRISTLOS', 'AUFHEBUNG'])], employment: [e.id, pick(['MINIJOB', 'TEILZEIT', 'VOLLZEIT'])], hoursCap: [e.id, pick([0, 40, 80, 120])],
      leave: [e.id, pick(['URLAUB', 'AUSGLEICH']), 1 + Math.floor(R() * 3)], leaveWish: [e.id, R() < 0.5], home: [e.id, (con() as any)?.id ?? null], commute: [e.id, R() < 0.7], voucher: [e.id, pick([20, 44, 50])], workwear: [e.id], praise: [e.id], mediate: [e.id, e2?.id], separate: [e.id, e2?.id], feedback: [e.id, (con() as any)?.id], check: [e.id], course: [e.id, pick(['CHEMIE', 'HYGIENE', 'KUNDEN'])],
    };
    (globalThis as any).__op = op + JSON.stringify(a[op]); return st().staffOp(op, ...(a[op] ?? [e.id]));
  },
  crew: () => (R() < 0.5 ? st().createCrew('Fuzz') : (() => { const c = pick(st().crews ?? []) as any; const e = anyEmp(); const v = pick(st().fleet) as any; if (c && e) st().setCrewMember(c.id, e.id, R() < 0.7); if (c && v) st().setCrewVehicle(c.id, v.id); if (c && e && R() < 0.4) st().setCrewLeader(c.id, R() < 0.8 ? e.id : null); if (c && R() < 0.3) st().renameCrew(c.id, `Fuzz ${Math.floor(R() * 99)}`); const k = pick(st().contracts) as any; if (c && k && R() < 0.5) st().assignCrewToContract(k.id, c.id); })()),
  protocol: () => { const c = con(); return c && st().setProtocol(c.contractId ?? c.id, pick(['STRIKT', 'STANDARD', 'SCHNELL'])); },
  cloth: () => { const c = con(); return c && st().setClothPlan(c.contractId ?? c.id, pick(['WASCHEN', 'NACHKAUFEN', null] as any)); },
  micro: () => { const c = con(); return c && st().microAct(c.contractId ?? c.id, 'x', pick(['TEMPO', 'CARE', 'FOCUS']), 0); },
  event: () => { const ev = pick((st().events ?? []).filter((x: any) => !x.resolved)) as any; const o = ev && pick(ev.options ?? []) as any; return o && st().resolveEvent(ev.id, o.id); },
  msg: () => { const m = pick((st().comms?.inbox ?? []).filter((x: any) => x.actions?.length && !x.answered)) as any; const a = m && pick(m.actions) as any; return a && st().resolveMessage(m.id, a.id); },
  renewal: () => { const r = pick(st().renewals ?? []) as any; return r && st().answerRenewal(r.id, pick(['ACCEPT', 'DECLINE'])); },
  tax: () => st().switchTax(pick(['KLEINUNTERNEHMER', 'REGELBESTEUERUNG'])),
  works: () => st().worksAction(pick(['START', 'SUPPORT', 'MEETING', 'AGREE_OVERTIME', 'AGREE_SCHEDULE'])),
  challenge: () => (R() < 0.7 ? st().acceptChallenge() : st().skipChallenge()),
  peer: () => { const p = pick(st().peers?.list ?? st().peers ?? []) as any; return p?.id && st().askPeer(p.id); },
  aid: () => st().requestAid(),
  pack: () => st().packAuto(), topUp: () => st().topUpLoad(),
  acquire: () => { const f = pick(st().world?.firms ?? []) as any; return f && st().acquireFirm(f.id); },
  buyFirm: () => { const f = pick(st().market ? Object.keys(st().market) : []) as any; return f && st().buyFirm(f); },
  sellFirm: () => { if (R() < 0.05) { const f = pick(st().world?.firms ?? []) as any; return f && st().sellFirm(f.id); } },
};
// Aktionen, die im Objektleiter-Modus gesperrt sein müssen (Firmenfinanzen)
const BOSS_FORBIDDEN = new Set(['tax', 'draw', 'acquire', 'buyFirm', 'sellFirm']);

const setup = { scenarioId: 'FREIES_SPIEL' as const, companyName: 'Fuzz GmbH', founderName: 'F', hasAusbildung: true, hasExperience: true, capitalTier: 'KREDIT' as const, germanLevel: 'B2_C1' as const, taxStatus: 'KLEINUNTERNEHMER' as const, hqDistrictId: 'd0', hqPremiseType: 'GEWERBE_BOX' as const, transport: 'GEBRAUCHT_KOMBI' as const, hqUpgrades: ['BESPRECHUNG_PC' as const], ...generateCity(mulberry32(SEED)) };
st().startGame(setup as any, MODE || undefined);
useGameStore.setState({ guidance: 'VOLL' } as any);
let cash0 = st().cash - sumL(st().ledger ?? []);
const stats = { act: 0, ok: 0, fail: 0, thrown: 0 } as Record<string, number>; const okBy: Record<string, number> = {};
const check = (ctx: string, before: any) => {
  const s = st();
  if ((s.ledger?.length ?? 0) >= LEDGER_MAX - 5) { cash0 = s.cash - sumL(s.ledger); return; }
  const diff = s.cash - cash0 - sumL(s.ledger ?? []);
  if (Math.abs(diff) > 0.05) { note(`LEDGER ${ctx}: Δ=${diff.toFixed(2)}`); cash0 = s.cash - sumL(s.ledger); }
  const b = bad({ ...s, ...Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v === 'function').map(([k]) => [k, 0])) }); if (b) { note(`NAN ${ctx}: ${b.slice(0, 120)}`); if (!(globalThis as any).__nan) { (globalThis as any).__nan = 1; console.error('FIRST NAN', ctx, (globalThis as any).__op, b); } }
  for (const e of s.employees) if (e.employmentType === 'MINIJOB' && e.monthlyEarningsGross + (e.monthlyBonus ?? 0) > MINIJOB_LIMIT + 0.5) { note(`MINIJOB>603 ${ctx}`); if (!(globalThis as any).__mj) { (globalThis as any).__mj = 1; const b0 = before?.employees.find((x: any) => x.id === e.id); console.error('FIRST MJ', ctx, (globalThis as any).__op, e.name, b0?.employmentType, b0?.monthlyEarningsGross, '->', e.monthlyEarningsGross, e.monthlyBonus, e.hourlyGross, e.monthlyHoursWorked); } }
  if (before && s.boss && before.boss && !ctx.startsWith('shift')) {
    const dc = before.cash - s.cash; const ds = (s.areaSpent ?? 0) - (before.areaSpent ?? 0);
    if (dc > 0.5 && ds + 0.5 < dc) note(`BOSS-LEAK ${ctx}: Kasse −${dc.toFixed(0)}, Budget +${ds.toFixed(0)} [${(s.ledger ?? []).slice(-2).map((x: any) => x.cat).join(',')}]`);
    if (BOSS_FORBIDDEN.has(ctx) && JSON.stringify(before.ledger) !== JSON.stringify(s.ledger)) note(`BOSS-FORBIDDEN ${ctx} hat gebucht`);
  }
};
// v1.30: Überlebensstrategie im freien Spiel – damit die Läufe eine reife Firma (90+ Tage) erreichen und die Invarianten dort prüfen.
const SURVIVE = !MODE && process.env.FUZZ_SURVIVE !== '0';
const RISKY = new Set(['sellFirm', 'cancelContract', 'sellMachine', 'sellVehicle', 'dismissOffice', 'acquire', 'buyFirm', 'tax']);
const SPEND = /machine|vehicle|bundle|hq|office|marketing|gear|supply|acquire|buyFirm|bonus|raise|course|upgrade|service|repair|trainFraud|insurance|aid|chem|staffOp|crew|role|talk|mentor/;
const names = [...Object.keys(ACTIONS).filter((k) => !(SURVIVE && RISKY.has(k))), 'bid', 'bid', 'bid', 'bid', 'bid', 'hire'];
let lastMonth = 0;
for (let day = 0; day < DAYS && !st().gameOver; day++) {
  for (let i = 0; i < 6; i++) {
    const n = pick(names)!; const before = st(); stats.act++; if (st().cash < 4000 && /machine|vehicle|bundle|hq|office|marketing|gear|supply|acquire|buyFirm/.test(n)) continue;
    if (SURVIVE && ((st().cash < 12000 && SPEND.test(n)) || (n === 'hire' && st().contracts.length < 2 * st().employees.length) || /vehicle|office|hq|bundle|upgradeVehicle/.test(n))) continue;
    try { const res: any = ACTIONS[n](); if (res && typeof res === 'object' && 'ok' in res) { res.ok ? (stats.ok++, okBy[n] = (okBy[n] ?? 0) + 1) : stats.fail++; } } catch (e) { stats.thrown++; note(`THROW ${n}: ${(e as Error).message.slice(0, 100)}`); }
    check(n, before);
  }
  for (let k = 0; k < 1; k++) { const before = st(); try { st().advanceDays(1); } catch (e) { note(`THROW shift: ${(e as Error).message.slice(0, 120)}`); } check('shift', before); }
  { const lr = st().lastReport; if (lr && lr.month !== lastMonth) { lastMonth = lr.month; const rs = lr.recon?.items.find((x: any) => x.label.startsWith('Rundung'))?.amount ?? 0; if (Math.abs(rs) > 2) note(`RECON Monat ${lr.month}: Rest ${rs} € (Ergebnis → Kasse)`); } } // v1.30
}
// Migration: aktueller Stand roh durch migrateData
try { const raw = JSON.parse(JSON.stringify(st())); const m = migrateData(raw); const b = bad(m); if (b) note(`MIGRATE NaN ${b}`); } catch (e) { note(`MIGRATE THROW ${(e as Error).message}`); }
if (process.env.FUZZ_DEBUG) { const m = new Map<string, number>(); for (const e of st().ledger ?? []) m.set(e.cat, (m.get(e.cat) ?? 0) + e.amount); console.log('   Journal:', [...m.entries()].sort((x, y) => x[1] - y[1]).slice(0, 8).map(([k, v]) => `${k} ${Math.round(v)}`).join(' | ')); }
if (SURVIVE && st().day < DAYS) note(`SURVIVAL: Spielende bei Tag ${st().day} (Ziel ${DAYS})`);
return { seed: SEED, mode: MODE || 'FREI', day: st().day, cash: Math.round(st().cash), gameOver: st().gameOver ?? null, ok: stats.ok, fail: stats.fail, issues: Object.fromEntries(issues) as Record<string, number> };
}

const SEEDS = Number(process.env.FUZZ_SEEDS ?? 8); const DAYS = Number(process.env.FUZZ_DAYS ?? 90);
let failed = 0;
for (const mode of ['', 'OBJEKTLEITER']) for (let sd = 1; sd <= SEEDS; sd++) {
  const r = await runOne(sd, mode, DAYS); const n = Object.keys(r.issues).length; failed += n;
  console.log(`${n ? '✗' : '✓'} ${r.mode.padEnd(12)} Seed ${sd}  Tag ${r.day}  Kasse ${r.cash}  Aktionen ok/fehl ${r.ok}/${r.fail}${r.gameOver ? '  (Spielende)' : ''}${n ? '\n    ' + Object.entries(r.issues).slice(0, 6).map(([k, v]) => `${k} ×${v}`).join('\n    ') : ''}`);
}
if (failed) { console.error(`FUZZ FEHLGESCHLAGEN: ${failed} Verstoßarten`); process.exit(1); }
console.log('FUZZ OK');

