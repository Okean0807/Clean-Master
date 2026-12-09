import type {
  ActiveContract, ChemicalBrand, CustomerStatus, DailyLogEntry, Employee, JobOffer, MachineItem, ShiftType, WeatherType,
} from '../types/game';
import type { GameData, MonthReport } from '../types/state';
import { CAPITAL_TIERS, CHEM_LITERS_PER_M2, CHEMICAL_BY_ID, HQ_PREMISES, PH_COMPAT, PRICING_PACKAGES, SERVICES } from '../data/catalog';
import { generateApplicant } from './applicantGenerator';
import { scenarioGoal } from './scenarios';
import { generateOffer } from './jobGenerator';
import { DAMAGE_PENALTY, CROSS_PENALTY, TIME, evaluateRooms, overallQuality, planRoomTimes, timeBudgetHours, type RoomResult } from './roomModel';
import { chance, clamp, pick, randInt, uid, type Rng } from './rng';
import { liveCompetitor, marketPressure, pickRival, updateCompetitors } from './competitors';
import { createComplaint, expireEvents, maybeDialogue, maybeInspection, runDueInspections } from './events';

export const SHIFTS: ShiftType[] = ['FRUEH', 'TAG', 'SPAET'];
export const SHIFT_LABEL: Record<ShiftType, string> = { FRUEH: 'Frühschicht', TAG: 'Tagschicht', SPAET: 'Spätschicht' };
export const DAYS_PER_MONTH = 30;

/** Ökonomie-Parameter an einer Stelle (Balancing). */
export const ECON = {
  setupHoursPerVisit: 0.25, // bezahlte, nicht abrechenbare Rüstzeit je Einsatz
  guaranteedHours: { INHABER: 0, MINIJOB: 0, TEILZEIT: 60, VOLLZEIT: 140, VORARBEITER: 140 } as Record<Employee['employmentType'], number>, // bezahlte Monatsstunden, auch ohne Auslastung
  socialRate: 0.21, // Arbeitgeberanteil SV
  leaveRate: 0.1, // Urlaub, Krankheit, Feiertage
  minijobRate: 0.3, // Pauschalabgaben
  insuranceFixed: 90, // Betriebshaftpflicht etc. / Monat
  bookkeepingFixed: 150, // Steuerberater / Monat (entfällt mit Buchhaltungskraft)
  bgRate: 0.02, // Berufsgenossenschaft auf Bruttolohn
  repGainDamping: 100, // Ruf-Zuwachs sinkt linear mit Ruf: gain × (1 − rep/damping)
};
export const weekday = (day: number) => day % 7;

const POLLUTION_MULT = { LEICHT: 0.8, MITTEL: 1, STARK: 1.4 } as const;
const STATUS_ORDER: CustomerStatus[] = ['NEUKUNDE', 'STAMMKUNDE', 'VIP_PARTNER'];

/** Tiefe Kopie nur der Spieldaten – ignoriert Funktionen (z. B. Store-Aktionen), die structuredClone sprengen würden. */
export function cloneData(d: GameData): GameData {
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) if (typeof v !== 'function') plain[k] = v;
  return structuredClone(plain) as unknown as GameData;
}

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

/** Gerät beschleunigt nur passende Leistungen voll; unpassende Geräte bringen kaum Vorteil. */
export function machineSpeed(m: MachineItem | undefined, offer: JobOffer): number {
  if (!m || m.brokenDown) return 1;
  const fit = m.suitableServices.includes(offer.serviceType);
  const wear = 0.75 + 0.25 * (m.condition / 100);
  return fit ? Math.max(1, m.speedFactor * wear) : 1.05;
}

export function estimateHours(offer: JobOffer, emp: Employee | undefined, machine?: MachineItem): number {
  const def = SERVICES[offer.serviceType];
  const speed = emp ? 0.6 + (emp.stats.tempo / 100) * 0.8 : 1;
  const raw = ((offer.areaM2 / def.m2PerHour) * POLLUTION_MULT[offer.pollution]) / speed / machineSpeed(machine, offer);
  return Math.round(raw * 10) / 10;
}

/** Konzentrat-Bedarf (Liter) für einen Einsatz. */
export function chemLitersNeeded(s: Pick<GameData, 'hq'>, offer: JobOffer, brandId: ActiveContract['selectedBrand']): number {
  const brand = CHEMICAL_BY_ID[brandId];
  const dosing = s.hq?.installedUpgrades.includes('GEFAHRSTOFF_DOSIER') ? 0.8 : 1;
  const l = offer.areaM2 * CHEM_LITERS_PER_M2 * POLLUTION_MULT[offer.pollution] * (100 / (brand?.dilutionRatio ?? 100)) * dosing;
  return Math.max(0.1, Math.round(l * 100) / 100);
}

export const firmSubCut = (s: Pick<GameData, 'ownedFirms' | 'market'>, firmId: string): number => {
  const f = liveCompetitor(s, firmId);
  if (!f) return 0;
  return s.ownedFirms.includes(firmId) ? 10 : f.subcontractorCutPercent;
};

/** Deterministischer Teil der Einsatzqualität (ohne Zufall) – Grundlage für Simulation und Visualizer-Prognose. */
export function baseQuality(s: Pick<GameData, 'hq' | 'teamClimate'>, o: JobOffer, emp: Employee, brand: ChemicalBrand | undefined, qMod: number): number {
  let q = emp.stats.sorgfalt * 0.45 + emp.stats.chemieKompetenz * 0.2 + emp.stats.tempo * 0.1 + 25 + qMod - emp.exhaustion * 0.15;
  if (s.hq?.installedUpgrades.includes('GEWERBE_WAESCHEREI')) q += 4;
  q += (s.teamClimate - 50) * 0.08;
  if (o.requiresEco && !brand?.ecoCertified) q -= 22;
  if (o.requiresRki && !brand?.disinfectionRki) q -= 30;
  if (o.isUrgentNotdienst && !emp.certificates.includes('PSA_BIO')) q -= 10;
  return q;
}

/** Tatsächliche Einsatzdauer (h) ohne Chemie-Engpass: Tempo, Erschöpfung, Eigenschaften, Marke, Gerät. Gemeinsam für Simulation und Visualizer. */
export function visitHours(s: Pick<GameData, 'hq'>, o: JobOffer, emp: Employee, machine: MachineItem | undefined, brand: ChemicalBrand | undefined): number {
  let hours = Math.round(estimateHours(o, emp, machine) * traitMod(emp, o.requiredShift).t * (1 + emp.exhaustion / 250) * (brand ? 1 / brand.speedFactor : 1) * 10) / 10;
  if (emp.traits.includes('TECHNIK_MUFFEL') && machine) hours = Math.round(hours * 1.1 * 10) / 10;
  if (s.hq?.installedUpgrades.includes('SCHWERLASTREGALE')) hours = Math.round(hours * 0.96 * 10) / 10;
  return hours;
}
/** Normaldauer: normal müder Mitarbeiter (Erschöpfung 40), intaktes Gerät, volle Chemie – Grundlage des Zeitbudgets (nur vorübergehende Störungen führen zu Zeitmangel). */
export function normalVisitHours(s: Pick<GameData, 'hq' | 'machines'>, c: ActiveContract, emp: Employee): number {
  const m = c.assignedMachineId ? s.machines.find((x) => x.id === c.assignedMachineId) : undefined;
  return visitHours(s, c.offer, { ...emp, exhaustion: TIME.baselineExhaustion }, m ? { ...m, brokenDown: false } : undefined, CHEMICAL_BY_ID[c.selectedBrand]);
}
export const visitBudgetHours = (s: GameData, c: ActiveContract, emp: Employee): number => timeBudgetHours(normalVisitHours(s, c, emp));

export function traitMod(emp: Employee, shift: ShiftType) {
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

interface VisitCtx {
  busyMachines: Set<string>;
}

function bookInvoice(s: GameData, c: ActiveContract, amountGross: number, quality: number, r: Rng) {
  const o = c.offer;
  const deduction = quality < 45 ? (quality < 30 ? 0.5 : 0.25) : 0;
  const amount = Math.round(amountGross * (1 - deduction) * 100) / 100;
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? Math.round(amount * 0.19 * 100) / 100 : 0;
  let term = PRICING_PACKAGES[c.pricingPackage].termDays;
  if (o.segment !== 'PRIVAT') term -= Math.round(officeBonus(s, 'BUCHHALTUNG') * 20);
  s.invoices.push({ id: uid('inv', r), clientName: o.clientName, amountNet: amount, vatAmount: vat, dueDay: s.day + Math.max(3, term), segment: o.segment });
  return { amount, deduction };
}

function afterVisit(s: GameData, c: ActiveContract, quality: number, r: Rng, timeout?: { skippedShare: number; complaintRisk: number; rooms: string[] }) {
  const o = c.offer;
  const pkg = PRICING_PACKAGES[c.pricingPackage];
  c.satisfaction = Math.round(clamp(c.satisfaction * 0.7 + quality * 0.3, 0, 100));
  c.clientLoyalty = clamp(c.clientLoyalty + (quality >= 70 ? 2 + pkg.loyaltyBonus : quality < 45 ? -10 : 0), 0, 100);
  c.cleanVisitsStreak = quality >= 60 ? c.cleanVisitsStreak + 1 : 0;
  const repDelta = quality >= 85 ? 0.4 : quality >= 70 ? 0.15 : quality < 45 ? -0.8 : 0;
  s.reputation = clamp(s.reputation + (repDelta > 0 ? repDelta * Math.max(0, 1 - s.reputation / ECON.repGainDamping) * 1.6 : repDelta), 0, 100);
  const rec = upsertCustomer(s, c, quality);
  if (timeout) { c.satisfaction = Math.round(clamp(c.satisfaction - timeout.skippedShare * 12, 0, 100)); c.clientLoyalty = clamp(c.clientLoyalty - Math.round(timeout.skippedShare * 12), 0, 100); }
  const timeoutComplaint = !!timeout && chance(r, timeout.complaintRisk);
  if ((quality < 50 && chance(r, quality < 30 ? 0.6 : 0.3)) || timeoutComplaint) createComplaint(s, c, quality, r, (t, x) => addLog(s, t, x), timeoutComplaint && timeout ? `Zeitmangel: nicht gereinigt wurden ${timeout.rooms.join(', ')}` : undefined);
  if (rec.status !== 'NEUKUNDE' && s.zusatz.length < 6 && chance(r, rec.status === 'VIP_PARTNER' ? 0.25 : 0.1)) {
    const st = pick(r, ['TEPPICH_POLSTER', 'GLAS', 'SONDER_BODEN'] as const);
    const area = randInt(r, 4, 20) * 5;
    const hrs = Math.round((area / SERVICES[st].m2PerHour) * 10) / 10;
    s.zusatz.push({ id: uid('zus', r), contractId: c.id, clientName: o.clientName, customerStatus: rec.status, title: `${SERVICES[st].label} (Zusatz)`, serviceType: st, areaM2: area, payoutNet: Math.round(hrs * SERVICES[st].baseRate * (rec.status === 'VIP_PARTNER' ? 1.15 : 1.05)), hoursNeeded: hrs, createdDay: s.day });
    addLog(s, 'SUCCESS', `${o.clientName} fragt einen Zusatzauftrag an.`);
  }
}

/** Einsatz durch einen Subunternehmer (Konkurrent als Partner): kein Lohn, keine Chemie, Qualität = Ruf des Partners. */
function runPartnerVisit(s: GameData, c: ActiveContract, r: Rng) {
  const o = c.offer;
  const partner = liveCompetitor(s, c.partnerId ?? '');
  if (!partner) { c.satisfaction -= 10; addLog(s, 'WARNING', `${o.title}: Partner nicht verfügbar.`); return; }
  const quality = Math.round(clamp(partner.reputation * 0.8 + 10 + (r() - 0.5) * 20, 5, 100));
  const hours = estimateHours(o, undefined);
  const gross = (PRICING_PACKAGES[c.pricingPackage].fixedPrice ? c.estimatedHoursPerVisit : hours) * c.agreedHourlyRateNet * (1 - c.partnerCutPercent / 100);
  const { amount, deduction } = bookInvoice(s, c, gross, quality, r);
  addLog(s, quality < 45 ? 'WARNING' : 'INFO', `${o.title} (Partner ${partner.name}): Qualität ${quality}%, Rechnung ${amount.toFixed(0)} € netto${deduction ? ` (−${deduction * 100}% Beanstandung)` : ''}.`);
  afterVisit(s, c, quality, r);
}

function runVisit(s: GameData, c: ActiveContract, emp: Employee, r: Rng, ctx: VisitCtx) {
  const o = c.offer;
  const brand = CHEMICAL_BY_ID[c.selectedBrand];
  const pkg = PRICING_PACKAGES[c.pricingPackage];
  const { q: qMod } = traitMod(emp, o.requiredShift);

  // ---- Gerät ----
  let machine = c.assignedMachineId ? s.machines.find((m) => m.id === c.assignedMachineId) : undefined;
  let machineNote = '';
  if (machine) {
    if (ctx.busyMachines.has(machine.id)) { machineNote = `${machine.name} ist anderweitig im Einsatz`; machine = undefined; }
    else if (machine.brokenDown) { machineNote = `${machine.name} ist defekt`; machine = undefined; }
    else ctx.busyMachines.add(machine.id);
  } else if (c.assignedMachineId) machineNote = 'zugewiesenes Gerät nicht mehr vorhanden';
  if (machineNote) addLog(s, 'WARNING', `${o.title}: ${machineNote} – Einsatz von Hand.`);

  let hours = visitHours(s, o, emp, machine, brand);
  const travelH = travelMinutes(s, o.districtId) / 60;

  const baseQ = baseQuality(s, o, emp, brand, qMod) + (r() - 0.5) * 16;
  let chemPenalty = 0;
  let visitPenalty = 0;

  // ---- Chemie-Lager ----
  const need = chemLitersNeeded(s, o, c.selectedBrand);
  const stock = s.chemicals.find((x) => x.brandId === c.selectedBrand && x.phGroup === c.selectedPh);
  const have = stock?.litersRemaining ?? 0;
  if (have >= need) {
    stock!.litersRemaining = Math.round((have - need) * 100) / 100;
    if (stock!.litersRemaining < need * 3) addLog(s, 'WARNING', `Lager knapp: ${brand?.name} (${c.selectedPh}) nur noch ${stock!.litersRemaining.toFixed(1)} L.`);
  } else {
    // Teilmenge / Leerstand: Qualität und Tempo leiden
    const share = need > 0 ? have / need : 0;
    if (stock) stock.litersRemaining = 0;
    chemPenalty = 30 * (1 - share);
    hours = Math.round(hours * (1 + 0.3 * (1 - share)) * 10) / 10;
    addLog(s, 'DANGER', `${o.title}: Chemie leer (${brand?.name}, ${c.selectedPh})! Nachbestellen im Lager-Tab.`);
  }

  // ---- Räume: pH-Verträglichkeit & Oberflächenrisiko je Raum (gemeinsames Modell mit dem Visualizer) ----
  const roomEvals = evaluateRooms({ offer: o, phGroup: c.selectedPh, brand, machine, emp });

  // ---- Geräte-Verschleiß & Risiken ----
  if (machine) {
    const careful = emp.traits.includes('MASCHINEN_FLUESSTERER') ? 0.5 : emp.traits.includes('TECHNIK_MUFFEL') ? 1.5 : 1;
    machine.condition = clamp(Math.round((machine.condition - (1.5 + r() * 1.5) * careful) * 10) / 10, 0, 100);
    const breakChance = machine.condition < 40 ? (40 - machine.condition) / 150 : 0;
    if (chance(r, breakChance)) { machine.brokenDown = true; visitPenalty += 5; addLog(s, 'DANGER', `${machine.name} ist ausgefallen (Zustand ${machine.condition}%)! Reparatur im Lager-Tab.`); }
    else if (machine.condition < 25) addLog(s, 'WARNING', `${machine.name}: Zustand nur noch ${machine.condition}% – bald Ausfall.`);
  }
  // ---- Zeitbudget: Pflichträume zuerst, Rest bei Zeitmangel SKIPPED_TIME_OUT ----
  const budgetHours = visitBudgetHours(s, c, emp);
  const plan = planRoomTimes(roomEvals, hours, budgetHours);
  const roomResults: RoomResult[] = roomEvals.map((re, i) => {
    if (plan.skipped[i]) return { name: re.name, color: re.color, surface: re.surface, quality: TIME.skippedQuality, damaged: false, crossContaminated: false, skipped: true };
    let q = baseQ + re.qAdj - chemPenalty - visitPenalty;
    const damaged = re.damageChance > 0 && chance(r, re.damageChance);
    const crossContaminated = re.crossChance > 0 && chance(r, re.crossChance);
    if (damaged) { q -= DAMAGE_PENALTY; addLog(s, 'DANGER', `Oberflächenschaden bei ${o.clientName} (${re.name}): ${re.surface} (pH ${c.selectedPh}${machine ? `, ${machine.name}` : ''})!`); }
    if (crossContaminated) { q -= CROSS_PENALTY; addLog(s, 'DANGER', `Kreuzkontamination bei ${o.clientName} (${re.name}): rotes Tuch in der Küche – Tuchwechsel vergessen!`); }
    return { name: re.name, color: re.color, surface: re.surface, quality: Math.round(clamp(q, 5, 100)), damaged, crossContaminated };
  });
  const quality = overallQuality(roomEvals.map((re, i) => ({ share: re.share, quality: roomResults[i].quality })));
  const skippedNames = roomResults.filter((x) => x.skipped).map((x) => x.name);
  const workedHours = Math.round((hours - plan.missedMinutes / 60) * 10) / 10;
  s.shiftResults.push({ contractId: c.id, clientName: o.clientName, title: o.title, employeeName: emp.name, quality, rooms: roomResults, budgetHours, neededHours: hours, missedMinutes: plan.missedMinutes, complaintRisk: Math.round(plan.complaintRisk * 100) });
  if (skippedNames.length) addLog(s, 'WARNING', `⏱ ${o.title}: Zeit reicht nicht (${hours.toFixed(1)} h nötig, ${budgetHours.toFixed(1)} h Budget) – nicht gereinigt: ${skippedNames.join(', ')}.`);

  const billedHours = pkg.fixedPrice ? c.estimatedHoursPerVisit : workedHours;
  const { amount, deduction } = bookInvoice(s, c, billedHours * c.agreedHourlyRateNet, quality, r);

  const paidHours = workedHours + travelH + ECON.setupHoursPerVisit;
  const wage = emp.employmentType === 'INHABER' ? 0 : paidHours * emp.hourlyGross;
  emp.monthlyHoursWorked += paidHours;
  emp.monthlyEarningsGross += wage;
  emp.shiftsWorked += 1;
  emp.exhaustion = clamp(emp.exhaustion + workedHours * 4 - (emp.traits.includes('STAHL_MAGEN') ? 1 : 0), 0, 100);
  if (emp.shiftsWorked % 6 === 0) {
    const hidden = emp.traits.filter((t) => !emp.revealedTraits.includes(t));
    if (hidden.length) { emp.revealedTraits.push(hidden[0]); addLog(s, 'INFO', `${emp.name} zeigt eine neue Eigenschaft.`); }
  }
  addLog(s, quality < 45 ? 'WARNING' : 'INFO', `${o.title}: Qualität ${quality}%, ${workedHours.toFixed(1)} h${machine ? ` (${machine.name})` : ''}, Rechnung ${amount.toFixed(0)} € netto${deduction ? ` (−${deduction * 100}% Beanstandung)` : ''}.`);
  afterVisit(s, c, quality, r, plan.skippedShare > 0 ? { skippedShare: plan.skippedShare, complaintRisk: plan.complaintRisk, rooms: skippedNames } : undefined);
}

function executeShift(s: GameData, r: Rng) {
  s.shiftResults = [];
  const busy = new Set<string>();
  const ctx: VisitCtx = { busyMachines: new Set() };
  const done: string[] = [];
  for (const c of s.contracts) {
    const o = c.offer;
    if (o.requiredShift !== s.shift) continue;
    const oneTime = o.frequencyPerWeek === 0;
    if (!oneTime && !c.scheduledDays.includes(weekday(s.day))) continue;
    if (c.subcontractedToPartner) {
      runPartnerVisit(s, c, r);
      if (oneTime) done.push(c.id);
      continue;
    }
    const emp = s.employees.find((e) => e.id === c.assignedEmployeeId);
    if (!emp) { c.satisfaction -= 15; addLog(s, 'WARNING', `${o.title}: kein Mitarbeiter zugewiesen – Einsatz ausgefallen.`); continue; }
    if (busy.has(emp.id)) { c.satisfaction -= 8; addLog(s, 'WARNING', `${emp.name} ist doppelt verplant (${o.title} ausgefallen).`); continue; }
    if (emp.exhaustion >= 95) { c.satisfaction -= 8; addLog(s, 'WARNING', `${emp.name} ist erschöpft und meldet sich krank.`); continue; }
    if (emp.childrenCount > 0 && chance(r, 0.03 * emp.childrenCount)) { c.satisfaction -= 6; emp.morale = clamp(emp.morale - 3, 0, 100); addLog(s, 'WARNING', `${emp.name}: Familien-Notfall (Kind krank) – ${o.title} ausgefallen.`); continue; }
    busy.add(emp.id);
    runVisit(s, c, emp, r, ctx);
    if (oneTime) done.push(c.id);
  }
  s.contracts = s.contracts.filter((c) => !done.includes(c.id));
}

function nextDay(s: GameData, r: Rng) {
  s.day += 1;
  // v1.4: unbeantwortete Gegenangebote verfallen – der Kunde zieht sich zurück
  const lapsed = (s.counters ?? []).filter((x) => x.expiresDay <= s.day);
  if (lapsed.length) { s.counters = s.counters.filter((x) => x.expiresDay > s.day); lapsed.forEach((x) => addLog(s, 'WARNING', `🤝 ${x.clientName} springt ab: Du hast nicht auf sein Gegenangebot geantwortet.`)); }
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
  expireEvents(s, r);
  runDueInspections(s, r, (t, x) => addLog(s, t, x));
  maybeDialogue(s, r, (t, x) => addLog(s, t, x));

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
  maybeInspection(s, r, (t, x) => addLog(s, t, x));
  // Kündigungen bei dauerhaft schlechter Stimmung
  for (const e of [...s.employees]) {
    if (e.employmentType !== 'INHABER' && e.loyalty < 15 && e.morale < 25 && chance(r, 0.35)) {
      s.employees = s.employees.filter((x) => x.id !== e.id);
      for (const c of s.contracts) if (c.assignedEmployeeId === e.id) c.assignedEmployeeId = '';
      s.teamClimate = clamp(s.teamClimate - 6, 0, 100);
      addLog(s, 'DANGER', `${e.name} hat gekündigt (Moral und Treue am Boden)! Verträge neu besetzen.`);
    }
  }
  // Wochenzuwachs Vertragsalter + Abwerbung
  for (const c of s.contracts) {
    c.weeksActive += 1;
    const vipSafe = c.customerStatus === 'VIP_PARTNER' && c.satisfaction >= 75;
    const p = 0.3 * (1 + marketPressure(s)) * (1 - c.clientLoyalty / 100) * (c.satisfaction < 70 ? 1.5 : 0.5);
    if (!vipSafe && !s.poaching.some((x) => x.contractId === c.id) && chance(r, p)) {
      const comp = pickRival(s, r);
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
  let wages = 0, social = 0, idle = 0;
  for (const e of s.employees) {
    const guaranteed = ECON.guaranteedHours[e.employmentType];
    const idleHours = Math.max(0, guaranteed - e.monthlyHoursWorked);
    const idleCost = idleHours * e.hourlyGross;
    idle += idleCost;
    const gross = e.monthlyEarningsGross + idleCost;
    wages += gross;
    social += gross * (e.employmentType === 'MINIJOB' ? ECON.minijobRate : ECON.socialRate + ECON.leaveRate);
    e.monthlyHoursWorked = 0; e.monthlyEarningsGross = 0;
  }
  const insurance = ECON.insuranceFixed + (s.officeStaff.some((o) => o.role === 'BUCHHALTUNG') ? 0 : ECON.bookkeepingFixed) + wages * ECON.bgRate;
  const office = s.officeStaff.reduce((a, o) => a + o.monthlySalaryGross * 1.21, 0);
  const premise = s.hq && s.setup ? HQ_PREMISES[s.hq.premiseType].baseRent * (s.setup.districts.find((d) => d.id === s.hq!.hqDistrictId)?.priceMultiplier ?? 1) : 0;
  const lease = s.fleet.filter((v) => v.acquisitionType === 'LEASE').reduce((a, v) => a + v.monthlyLease, 0);
  const maint = s.fleet.reduce((a, v) => a + 25 + (v.acquisitionType === 'BUY' ? v.buyPrice * 0.004 : 0), 0);
  const fuel = s.fleet.reduce((a, v) => a + v.dailyFuel * 20, 0);
  const machineMaint = s.machines.reduce((a, m) => a + m.maintenanceCostMonthly, 0);
  const holdings = s.ownedFirms.reduce((a, id) => a + (liveCompetitor(s, id)?.monthlyProfit ?? 0) * 0.5, 0);
  const tier = s.setup ? CAPITAL_TIERS[s.setup.capitalTier] : CAPITAL_TIERS.SPARER;
  const repay = Math.min(s.debt, tier.monthlyDebtService);
  const interest = s.debt * 0.004;

  add('Löhne (Einsatzstunden)', -(wages - idle)); add('Leerlauf (Garantiestunden)', -idle); add('Sozialabgaben & Urlaub', -social); add('Versicherung, BG & Steuerberater', -insurance); add('Büropersonal', -office);
  add('Miete', -premise); add('Leasing', -lease); add('Fahrzeug-Wartung', -maint); add('Kraftstoff', -fuel);
  add('Werbung', -s.monthMarketing); add('Kreditzinsen', -interest);
  add('Chemie & Reparaturen', -s.monthSupplies); add('Geräte-Wartung', -machineMaint); add('Beteiligungen (Gewinnanteil)', holdings);

  const profitBeforeTax = s.monthRevenue + holdings - wages - social - insurance - office - premise - lease - maint - fuel - machineMaint - s.monthSupplies - s.monthMarketing - interest;
  const incomeTax = Math.max(0, (profitBeforeTax - s.founder.monthlyPersonalDraw) * 0.2);
  add('Steuern (ESt/GewSt, Schätzung)', -incomeTax);
  const vatPay = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? s.vatLiability : 0;
  add('Umsatzsteuer-Zahllast', -vatPay);
  add('Kredittilgung', -repay);
  add('Privatentnahme', -s.founder.monthlyPersonalDraw);

  // Umsatz/Marketing wurden bereits (bzw. wöchentlich) verbucht; echte Barabflüsse hier:
  const outflow = wages + social + insurance + office + premise + lease + maint + fuel + machineMaint - holdings + interest + incomeTax + vatPay + repay + s.founder.monthlyPersonalDraw;
  s.cash -= outflow;
  s.debt = Math.max(0, s.debt - repay);

  // Betriebsklima & Markt
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER');
  if (crew.length) s.teamClimate = clamp(s.teamClimate + (crew.reduce((a, e) => a + e.morale, 0) / crew.length - s.teamClimate) * 0.15, 0, 100);
  updateCompetitors(s, r, (t, x) => addLog(s, t, x));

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
  s.monthRevenue = 0; s.monthMarketing = 0; s.monthSupplies = 0; s.vatLiability = 0;
  return report;
}

/** Schiebt die Simulation um genau eine Schicht weiter. Gibt neuen Zustand zurück (Eingabe bleibt unverändert). */
export function advanceShift(data: GameData, r: Rng = Math.random): GameData {
  if (data.gameOver || !data.setup) return data;
  const s = cloneData(data);
  executeShift(s, r);
  const i = SHIFTS.indexOf(s.shift);
  if (i === SHIFTS.length - 1) { s.shift = 'FRUEH'; nextDay(s, r); } else s.shift = SHIFTS[i + 1];
  if (!s.victory) {
    const g = scenarioGoal(s);
    if (g?.done) { s.victory = `Ziel erreicht: ${g.title}!`; addLog(s, 'SUCCESS', `🏆 ${s.victory} Du kannst weiterspielen.`); }
  }
  if (s.cash < -10000) s.gameOver = 'Insolvenz: Dein Konto ist mehr als 10.000 € im Minus.';
  else if (s.founder.stressLevel >= 100) s.gameOver = 'Burnout: Du kannst nicht mehr.';
  return s;
}
