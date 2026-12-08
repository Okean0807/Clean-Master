import type {
  ActiveContract, CustomerStatus, DailyLogEntry, Employee, JobOffer, ShiftType, WeatherType,
} from '../types/game';
import type { GameData, MonthReport } from '../types/state';
import { CAPITAL_TIERS, CHEMICAL_BY_ID, HQ_PREMISES, PRICING_PACKAGES, SERVICES, COMPETITORS } from '../data/catalog';
import { generateApplicant } from './applicantGenerator';
import { generateOffer } from './jobGenerator';
import { chance, clamp, pick, randInt, uid, type Rng } from './rng';

export const SHIFTS: ShiftType[] = ['FRUEH', 'TAG', 'SPAET'];
export const SHIFT_LABEL: Record<ShiftType, string> = { FRUEH: 'Frühschicht', TAG: 'Tagschicht', SPAET: 'Spätschicht' };
export const DAYS_PER_MONTH = 30;
export const weekday = (day: number) => day % 7;

const POLLUTION_MULT = { LEICHT: 0.8, MITTEL: 1, STARK: 1.4 } as const;
const STATUS_ORDER: CustomerStatus[] = ['NEUKUNDE', 'STAMMKUNDE', 'VIP_PARTNER'];

function addLog(s: GameData, type: DailyLogEntry['type'], text: string) {
  s.log = [{ day: s.day, type, text }, ...s.log].slice(0, 120);
}
export const officeBonus = (s: GameData, role: 'DISPOSITION' | 'BUCHHALTUNG' | 'VERTRIEB') =>
  s.officeStaff.filter((o) => o.role === role).reduce((a, o) => a + o.efficiencyBonus, 0);

const WEATHER: WeatherType[] = ['SONNE', 'SONNE', 'REGEN', 'SCHNEE_FROST', 'STURM_GLAETTE'];
export const randomWeather = (r: Rng, day: number): WeatherType => {
  const month = Math.floor(day / DAYS_PER_MONTH) % 12;
  if (month >= 5 && month <= 8) return chance(r, 0.2) ? 'REGEN' : 'SONNE';
  return pick(r, WEATHER);
};

/** Wegezeit in Minuten (Firmensitz → Objekt), inkl. Fahrzeug, Wetter und Disposition. */
export function travelMinutes(s: GameData, districtId: string): number {
  if (!s.setup || !s.hq) return 20;
  const base = s.setup.travelMatrix[s.hq.hqDistrictId]?.[districtId] ?? 20;
  const car = s.fleet.length > 0 ? 1 : 1.7;
  const weather = s.weather === 'SONNE' ? 1 : s.weather === 'REGEN' ? 1.15 : 1.4;
  return Math.round(base * car * weather * (1 - clamp(officeBonus(s, 'DISPOSITION'), 0, 0.4)));
}

export function estimateHours(offer: JobOffer, emp: Employee | undefined): number {
  const def = SERVICES[offer.serviceType];
  const speed = emp ? 0.6 + (emp.stats.tempo / 100) * 0.8 : 1;
  return Math.round(((offer.areaM2 / def.m2PerHour) * POLLUTION_MULT[offer.pollution] / speed) * 10) / 10;
}

function traitMod(emp: Employee, shift: ShiftType) {
  let q = 0;
  let t = 1;
  const has = (x: Employee['traits'][number]) => emp.traits.includes(x);
  if (has('PERFEKTIONIST')) { q += 8; t *= 1.1; }
  if (has('SCHLAMPIG')) q -= 12;
  if (has('ANPACKER')) t *= 0.9;
  if (has('FRUEHAUFSTEHER') && shift === 'FRUEH') q += 6;
  if (has('MORGENMUFFEL') && shift === 'FRUEH') q -= 8;
  if (has('NACHTEULE') && shift === 'SPAET') q += 6;
  return { q, t };
}

function upsertCustomer(s: GameData, c: ActiveContract, quality: number) {
  const o = c.offer;
  const rec = s.customers[o.clientName] ?? { name: o.clientName, segment: o.segment, status: 'NEUKUNDE' as CustomerStatus, jobsDone: 0, avgQuality: quality, lastJobDay: s.day };
  rec.jobsDone += 1;
  rec.avgQuality = Math.round((rec.avgQuality * 0.7 + quality * 0.3) * 10) / 10;
  rec.lastJobDay = s.day;
  const old = rec.status;
  if (rec.jobsDone >= 12 && rec.avgQuality >= 80) rec.status = 'VIP_PARTNER';
  else if (rec.jobsDone >= 3 && rec.avgQuality >= 60) rec.status = 'STAMMKUNDE';
  if (STATUS_ORDER.indexOf(rec.status) < STATUS_ORDER.indexOf(old)) rec.status = old;
  if (rec.status !== old) addLog(s, 'SUCCESS', `${o.clientName} ist jetzt ${rec.status === 'VIP_PARTNER' ? 'VIP-Partner' : 'Stammkunde'}!`);
  s.customers[o.clientName] = rec;
  s.contracts.forEach((x) => { if (x.offer.clientName === o.clientName) x.customerStatus = rec.status; });
  return rec;
}

function runVisit(s: GameData, c: ActiveContract, emp: Employee, r: Rng) {
  const o = c.offer;
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const pkg = PRICING_PACKAGES[c.pricingPackage];
  const { q: qMod, t: tMod } = traitMod(emp, o.requiredShift);

  const hours = Math.round(estimateHours(o, emp) * tMod * (1 + emp.exhaustion / 250) * (brand ? 1 / brand.speedFactor : 1) * 10) / 10;
  const travelH = travelMinutes(s, o.districtId) / 60;

  let quality = emp.stats.sorgfalt * 0.45 + emp.stats.chemieKompetenz * 0.2 + emp.stats.tempo * 0.1 + 25 + qMod + (r() - 0.5) * 16 - emp.exhaustion * 0.15;
  if (s.hq?.installedUpgrades.includes('GEWERBE_WAESCHEREI')) quality += 4;
  if (o.requiresEco && !brand?.ecoCertified) quality -= 22;
  if (o.requiresRki && !brand?.disinfectionRki) quality -= 30;
  if ((o.surface === 'MARMOR_NATURSTEIN' || o.surface === 'PARKETT') && brand && brand.damageRiskModifier > 1.2) {
    if (chance(r, 0.35)) { quality -= 35; addLog(s, 'DANGER', `Oberflächenschaden bei ${o.clientName}: ${brand.name} auf ${o.surface === 'PARKETT' ? 'Parkett' : 'Marmor'}!`); }
  }
  quality = Math.round(clamp(quality, 5, 100));

  const billedHours = pkg.fixedPrice ? c.estimatedHoursPerVisit : hours;
  let amount = billedHours * c.agreedHourlyRateNet;
  if (c.subcontractedToPartner) amount *= 1 - c.partnerCutPercent / 100;
  let deduction = 0;
  if (quality < 45) deduction = quality < 30 ? 0.5 : 0.25;
  amount = Math.round(amount * (1 - deduction) * 100) / 100;
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.round(amount * 0.19 * 100) / 100 : 0;
  let term = pkg.termDays;
  if (o.segment !== 'PRIVAT') term -= Math.round(officeBonus(s, 'BUCHHALTUNG') * 20);
  s.invoices.push({ id: uid('inv', r), clientName: o.clientName, amountNet: amount, vatAmount: vat, dueDay: s.day + Math.max(3, term), segment: o.segment });

  const paidHours = hours + travelH;
  const wage = emp.employmentType === 'INHABER' ? 0 : paidHours * emp.hourlyGross;
  emp.monthlyHoursWorked += paidHours;
  emp.monthlyEarningsGross += wage;
  emp.shiftsWorked += 1;
  emp.exhaustion = clamp(emp.exhaustion + hours * 4 - (emp.traits.includes('STAHL_MAGEN') ? 1 : 0), 0, 100);
  if (emp.shiftsWorked % 6 === 0) {
    const hidden = emp.traits.filter((t) => !emp.revealedTraits.includes(t));
    if (hidden.length) { emp.revealedTraits.push(hidden[0]); addLog(s, 'INFO', `${emp.name} zeigt eine neue Eigenschaft.`); }
  }

  c.satisfaction = Math.round(clamp(c.satisfaction * 0.7 + quality * 0.3, 0, 100));
  c.clientLoyalty = clamp(c.clientLoyalty + (quality >= 70 ? 2 + pkg.loyaltyBonus : quality < 45 ? -10 : 0), 0, 100);
  c.cleanVisitsStreak = quality >= 60 ? c.cleanVisitsStreak + 1 : 0;
  s.reputation = clamp(s.reputation + (quality >= 85 ? 0.4 : quality < 45 ? -1.2 : 0.05), 0, 100);

  const rec = upsertCustomer(s, c, quality);
  addLog(s, quality < 45 ? 'WARNING' : 'INFO', `${o.title}: Qualität ${quality}%, ${hours.toFixed(1)} h, Rechnung ${amount.toFixed(0)} € netto${deduction ? ` (−${deduction * 100}% Beanstandung)` : ''}.`);

  // Zusatzaufträge von Stammkunden
  if (rec.status !== 'NEUKUNDE' && s.zusatz.length < 6 && chance(r, rec.status === 'VIP_PARTNER' ? 0.25 : 0.1)) {
    const st = pick(r, ['TEPPICH_POLSTER', 'GLAS', 'SONDER_BODEN'] as const);
    const area = randInt(r, 4, 20) * 5;
    const hrs = Math.round((area / SERVICES[st].m2PerHour) * 10) / 10;
    s.zusatz.push({ id: uid('zus', r), contractId: c.id, clientName: o.clientName, customerStatus: rec.status, title: `${SERVICES[st].label} (Zusatz)`, serviceType: st, areaM2: area, payoutNet: Math.round(hrs * SERVICES[st].baseRate * (rec.status === 'VIP_PARTNER' ? 1.15 : 1.05)), hoursNeeded: hrs, createdDay: s.day });
    addLog(s, 'SUCCESS', `${o.clientName} fragt einen Zusatzauftrag an.`);
  }
}

function executeShift(s: GameData, r: Rng) {
  const busy = new Set<string>();
  const done: string[] = [];
  for (const c of s.contracts) {
    const o = c.offer;
    if (o.requiredShift !== s.shift) continue;
    const oneTime = o.frequencyPerWeek === 0;
    if (!oneTime && !c.scheduledDays.includes(weekday(s.day))) continue;
    const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
    if (!emp) { c.satisfaction -= 15; addLog(s, 'WARNING', `${o.title}: kein Mitarbeiter zugewiesen – Einsatz ausgefallen.`); continue; }
    if (busy.has(emp.id)) { c.satisfaction -= 8; addLog(s, 'WARNING', `${emp.name} ist doppelt verplant (${o.title} ausgefallen).`); continue; }
    if (emp.exhaustion >= 95) { c.satisfaction -= 8; addLog(s, 'WARNING', `${emp.name} ist erschöpft und meldet sich krank.`); continue; }
    if (emp.childrenCount > 0 && chance(r, 0.03 * emp.childrenCount)) { c.satisfaction -= 6; emp.morale = clamp(emp.morale - 3, 0, 100); addLog(s, 'WARNING', `${emp.name}: Familien-Notfall (Kind krank) – ${o.title} ausgefallen.`); continue; }
    busy.add(emp.id);
    runVisit(s, c, emp, r);
    if (oneTime) done.push(c.id);
  }
  s.contracts = s.contracts.filter((c) => !done.includes(c.id));
}

function nextDay(s: GameData, r: Rng) {
  s.day += 1;
  s.weather = randomWeather(r, s.day);
  for (const e of s.employees) {
    e.exhaustion = clamp(e.exhaustion - 18, 0, 100);
    if (e.exhaustion > 70) e.morale = clamp(e.morale - 2, 0, 100);
  }
  // Zahlungseingänge
  const due = s.invoices.filter((i) => i.dueDay <= s.day);
  if (due.length) {
    const net = due.reduce((a, i) => a + i.amountNet, 0);
    const vat = due.reduce((a, i) => a + i.vatAmount, 0);
    s.cash += net + vat; s.monthRevenue += net; s.vatLiability += vat;
    addLog(s, 'SUCCESS', `${due.length} Zahlung(en) eingegangen: ${(net + vat).toFixed(0)} €.`);
    s.invoices = s.invoices.filter((i) => i.dueDay > s.day);
  }
  // Angebote altern, neue kommen
  s.offers = s.offers.map((o) => ({ ...o, expiresInDays: o.expiresInDays - 1 })).filter((o) => o.expiresInDays > 0);
  if (s.setup && chance(r, 0.6)) s.offers.push(generateOffer(r, s.setup.districts));
  s.zusatz = s.zusatz.filter((z) => s.day - z.createdDay <= 10);

  // Abwerbeversuche verfallen -> Kunde weg
  const expired = s.poaching.filter((p) => s.day - p.createdDay > 4);
  for (const p of expired) {
    s.contracts = s.contracts.filter((c) => c.id !== p.contractId);
    s.reputation = clamp(s.reputation - 1, 0, 100);
    addLog(s, 'DANGER', `${p.clientName} wechselt zu ${p.competitorName}!`);
  }
  s.poaching = s.poaching.filter((p) => s.day - p.createdDay <= 4);

  if (weekday(s.day) === 0) nextWeek(s, r);
  if (s.day % DAYS_PER_MONTH === 0) monthlyClosing(s, r);
}

function nextWeek(s: GameData, r: Rng) {
  // Marketing
  const active = s.marketing.filter((m) => m.active);
  const cost = active.reduce((a, m) => a + m.weeklyCost, 0);
  if (cost) { s.cash -= cost; s.monthMarketing += cost; addLog(s, 'INFO', `Werbekosten: ${cost} €.`); }
  if (s.setup) for (const m of active) {
    for (let i = 0; i < m.extraOffersPerCycle; i++) s.offers.push(generateOffer(r, s.setup.districts, { segments: chance(r, m.privatReachBonus / (m.privatReachBonus + m.gewerbeReachBonus)) ? ['PRIVAT'] : ['KLEINGEWERBE', 'HAUSVERWALTUNG', 'MITTELSTAND'] }));
  }
  s.offers = s.offers.slice(-24);
  // Bewerber
  const fresh = Array.from({ length: randInt(r, 2, 4) }, () => generateApplicant(r, s.day));
  s.applicants = [...s.applicants.filter((a) => s.day - a.createdDay < 21), ...fresh].slice(-14);
  // Wochenzuwachs Vertragsalter + Abwerbung
  for (const c of s.contracts) {
    c.weeksActive += 1;
    const vipSafe = c.customerStatus === 'VIP_PARTNER' && c.satisfaction >= 75;
    const p = 0.3 * (1 - c.clientLoyalty / 100) * (c.satisfaction < 70 ? 1.5 : 0.5);
    if (!vipSafe && !s.poaching.some((x) => x.contractId === c.id) && chance(r, p)) {
      const comp = pick(r, COMPETITORS.filter((x) => x.tier !== 'KONZERN'));
      s.poaching.push({ id: uid('poach', r), contractId: c.id, clientName: c.offer.clientName, competitorName: comp.name, discountOfferedPercent: randInt(r, 8, 15), createdDay: s.day });
      addLog(s, 'WARNING', `${comp.name} wirbt ${c.offer.clientName} ab – reagiere im Aufträge-Tab!`);
    }
  }
}

export function monthlyClosing(s: GameData, r: Rng): MonthReport {
  const month = Math.round(s.day / DAYS_PER_MONTH);
  const lines: MonthReport['lines'] = [];
  const add = (label: string, amount: number) => { if (Math.abs(amount) > 0.5) lines.push({ label, amount: Math.round(amount) }); };

  add('Umsatz (eingegangen, netto)', s.monthRevenue);
  let wages = 0, social = 0;
  for (const e of s.employees) {
    wages += e.monthlyEarningsGross;
    social += e.monthlyEarningsGross * (e.employmentType === 'MINIJOB' ? 0.30 : 0.21);
    e.monthlyHoursWorked = 0; e.monthlyEarningsGross = 0;
  }
  const office = s.officeStaff.reduce((a, o) => a + o.monthlySalaryGross * 1.21, 0);
  const premise = s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent * (s.setup.districts.find((d) => d.id === s.hq!.hqDistrictId)?.priceMultiplier ?? 1) : 0;
  const lease = s.fleet.filter((v) => v.acquisitionType === 'LEASE').reduce((a, v) => a + v.monthlyLease, 0);
  const maint = s.fleet.reduce((a, v) => a + 25 + (v.acquisitionType === 'BUY' ? v.buyPrice * 0.004 : 0), 0);
  const fuel = s.fleet.reduce((a, v) => a + v.dailyFuel * 20, 0);
  const tier = s.setup ? CAPITAL_TIERS[s.setup.capitalTier] : CAPITAL_TIERS.SPARER;
  const repay = Math.min(s.debt, tier.monthlyDebtService);
  const interest = s.debt * 0.004;

  add('Löhne (brutto)', -wages); add('Sozialabgaben', -social); add('Büropersonal', -office);
  add('Miete', -premise); add('Leasing', -lease); add('Fahrzeug-Wartung', -maint); add('Kraftstoff', -fuel);
  add('Werbung', -s.monthMarketing); add('Kreditzinsen', -interest);

  const profitBeforeTax = s.monthRevenue - wages - social - office - premise - lease - maint - fuel - s.monthMarketing - interest;
  const incomeTax = Math.max(0, (profitBeforeTax - s.founder.monthlyPersonalDraw) * 0.2);
  add('Steuern (ESt/GewSt, Schätzung)', -incomeTax);
  const vatPay = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? s.vatLiability : 0;
  add('Umsatzsteuer-Zahllast', -vatPay);
  add('Kredittilgung', -repay);
  add('Privatentnahme', -s.founder.monthlyPersonalDraw);

  // Umsatz/Marketing wurden bereits (bzw. wöchentlich) verbucht; echte Barabflüsse hier:
  const outflow = wages + social + office + premise + lease + maint + fuel + interest + incomeTax + vatPay + repay + s.founder.monthlyPersonalDraw;
  s.cash -= outflow;
  s.debt = Math.max(0, s.debt - repay);

  // Privatleben
  const draw = s.founder.monthlyPersonalDraw;
  s.founder.stressLevel = clamp(s.founder.stressLevel + (draw < 1500 ? 8 : draw > 2000 ? -5 : 0) + (s.cash < 2000 ? 6 : -2), 0, 100);
  s.founder.familyHappiness = clamp(s.founder.familyHappiness + (draw >= 1500 ? 3 : -6), 0, 100);
  if (s.founder.stressLevel > 70 && chance(r, 0.4)) {
    const cost = randInt(r, 300, 900);
    s.cash -= cost; add('Privater Notfall (Auto/Familie)', -cost);
    addLog(s, 'WARNING', `Privater Notfall kostet ${cost} €.`);
  }

  const profit = Math.round(profitBeforeTax - incomeTax);
  const report: MonthReport = { month, lines, profit, cashAfter: Math.round(s.cash) };
  s.lastReport = report;
  addLog(s, profit >= 0 ? 'SUCCESS' : 'DANGER', `Monatsabschluss ${month}: Ergebnis ${profit} €, Kasse ${Math.round(s.cash)} €.`);
  s.monthRevenue = 0; s.monthMarketing = 0; s.vatLiability = 0;
  return report;
}

/** Schiebt die Simulation um genau eine Schicht weiter. Gibt neuen Zustand zurück (Eingabe bleibt unverändert). */
export function advanceShift(data: GameData, r: Rng = Math.random): GameData {
  if (data.gameOver || !data.setup) return data;
  const s = structuredClone(data) as GameData;
  executeShift(s, r);
  const i = SHIFTS.indexOf(s.shift);
  if (i === SHIFTS.length - 1) { s.shift = 'FRUEH'; nextDay(s, r); } else s.shift = SHIFTS[i + 1];
  if (s.cash < -10000) s.gameOver = 'Insolvenz: Dein Konto ist mehr als 10.000 € im Minus.';
  else if (s.founder.stressLevel >= 100) s.gameOver = 'Burnout: Du kannst nicht mehr.';
  return s;
}
