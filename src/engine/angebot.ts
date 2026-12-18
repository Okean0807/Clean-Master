/**
 * v1.8 Angebots-Rechner: Checkliste (Leistungsoptionen) → Stunden, Chemie, Zuschläge → Netto/USt/Brutto, Selbstkosten
 * (Lohn inkl. Sozialabgaben, Fahrt, Chemie, Kraftstoff), prognostizierte Marge und Zuschlag-Wahrscheinlichkeit.
 * Grundlage: aktuelle Marktpreise (Katalog × Konkurrenz-/Lieferantenindex). Rein, ohne Mutation.
 */
import { rateIdx, matIdx } from './livingMarket';
import { districtPressure } from './growth';
import { taxFit, limitStatus, isKU } from './tax';
import { SKILLS, EXTRAS, crewCoord, planWin, difficultyOf } from './bidPlan';
import type { BidPlan, ChemicalBrandId, JobOffer, PhGroup, PricingPackageId } from '../types/game';
import type { GameData } from '../types/state';
import { CHEMICAL_BY_ID, PRICING_PACKAGES, marketRate } from '../data/catalog';
import { ECON, chemLitersNeeded, estimateHours, firmSubCut, travelMinutes } from './simulation';
import { SERVICE_OPTIONS, optionPriceFactor, withOptions, type ServiceOptionId } from './serviceOptions';
import { liveCompetitors } from './competitors';
import { activeWorldFirms } from './world';
import { quickBidWinProbability } from './tenderEngine';
import { chemPrice10L } from './suppliers';
import { ROUTE } from './routing';
import { clamp } from './rng';

export const VAT_RATE = 0.19;
const regular0 = (o: JobOffer): boolean => o.frequencyPerWeek > 0 && !o.isUrgentNotdienst;
export interface QuoteInput { empId?: string; partnerId?: string; machineId?: string | null; brandId: ChemicalBrandId; ph: PhGroup; rate: number; pkg: PricingPackageId; options: ServiceOptionId[]; plan?: BidPlan; /** v1.53.1: kanonischer Endpreis netto (Formular) – überschreibt den aus dem Satz gerechneten Umsatz exakt */ endNet?: number }
export interface QuoteLine { label: string; value: number; kind: 'REV' | 'COST' | 'TOTAL' }
export interface RivalRate { name: string; rate: number }
export interface Quote {
  offer: JobOffer; hours: number; market: number; marketScoped: number; effRate: number; revenueNet: number; vat: number; gross: number;
  labor: number; travel: number; chem: number; fuel: number; partnerCut: number; costTotal: number; margin: number; marginPct: number;
  personHours: number; onSiteHours: number; rent: number; difficulty: number;
  /** v1.46: weiterberechnete Nebenkosten (netto) und Gesamt-Netto (Leistung + Nebenkosten) */
  passNet: number; netTotal: number; passAmt: { travel: number; fuel: number; chem: number }; passNote: string;
  winProb: number | null; winParts: { label: string; value: number }[]; rivals: RivalRate[]; lines: QuoteLine[]; warnings: string[]; chemLiters: number;
}

/** Erwartete Stundensätze der stärksten Konkurrenz (Katalog + Weltfirmen) für den Leistungsumfang. */
export function rivalRates(s: GameData, offer: JobOffer, scopePct: number): RivalRate[] {
  const market = marketRate(offer, s.setup?.districts.find((d) => d.id === offer.districtId)) * rateIdx(s);
  const cat = liveCompetitors(s).filter((f) => !f.acquiredBy && !s.ownedFirms.includes(f.id)).map((f) => ({ name: f.tier === 'DUMPING' ? `${f.name} (Dumping)` : f.name, rate: market * f.priceMultiplier * (1 + scopePct * (f.tier === 'SPEZIALIST' || f.tier === 'KONZERN' ? 1 : f.tier === 'DUMPING' ? 0.4 : 0.7)) }));
  const wld = activeWorldFirms(s).map((f) => ({ name: f.name, rate: market * f.priceMultiplier * (1 + scopePct * 0.7) }));
  return [...cat, ...wld].map((x) => ({ ...x, rate: Math.round(x.rate * 100) / 100 })).sort((a, b) => a.rate - b.rate).slice(0, 3);
}

const SENS: Record<string, number> = { PRIVAT: 0.9, KLEINGEWERBE: 0.6, HAUSVERWALTUNG: 0.5, MITTELSTAND: 0.35, GROSSKONZERN: 0.25 };

export function quote(s: GameData, offer0: JobOffer, i: QuoteInput): Quote {
  const offer = withOptions(offer0, i.options);
  const district = s.setup?.districts.find((d) => d.id === offer.districtId);
  const market = marketRate(offer, district) * rateIdx(s);
  const scope = optionPriceFactor(i.options); const pk = PRICING_PACKAGES[i.pkg];
  const emp = i.partnerId ? undefined : s.employees.find((e) => e.id === i.empId);
  const machine = i.partnerId ? undefined : s.machines.find((m) => m.id === i.machineId);
  const plan = i.partnerId ? undefined : i.plan;
  const hours = plan ? Math.round((estimateHours(offer, undefined, machine) / SKILLS[plan.skill].speed) * 10) / 10 : estimateHours(offer, emp, machine);
  const onSite = plan ? Math.round((hours / (plan.persons * crewCoord(plan.persons))) * 100) / 100 : hours;
  const sub = !!offer.isSubcontractFromCorp;
  const baseRate = sub ? market * (1 - (liveCompetitors(s).find((f) => f.id === 'c7')?.subcontractorCutPercent ?? 35) / 100) : i.rate * pk.rateMult;
  const effRate0 = Math.round(baseRate * (sub ? 1 : scope) * 100) / 100;
  const billedHours = pk.fixedPrice ? estimateHours(offer, undefined) : hours;
  const exact = i.endNet != null && i.endNet > 0 && !sub && !pk.fixedPrice && billedHours > 0 ? Math.round(i.endNet * 100) / 100 : undefined;
  const revenueNet = exact ?? billedHours * effRate0;
  const effRate = exact ? Math.round((exact / billedHours) * 100) / 100 : effRate0;
  const partnerCut = i.partnerId ? revenueNet * (firmSubCut(s, i.partnerId) / 100) : 0;
  const trav = travelMinutes(s, offer.districtId) / 60;
  const wageF = plan ? SKILLS[plan.skill].wage * (1 + ECON.socialRate + ECON.leaveRate) : emp && emp.employmentType !== 'INHABER' ? emp.hourlyGross * (1 + ECON.socialRate + ECON.leaveRate) : 0;
  const np = plan ? plan.persons : 1;
  const labor = i.partnerId ? 0 : (hours + ECON.setupHoursPerVisit * np) * wageF;
  const travel = i.partnerId ? 0 : trav * np * wageF;
  const rent = plan ? EXTRAS[plan.extra].rent : 0;
  const chemLiters = i.partnerId ? 0 : chemLitersNeeded(s, offer, i.brandId);
  const chem = chemLiters * ((CHEMICAL_BY_ID[i.brandId] ? chemPrice10L(s, i.brandId) : 24) / 10);
  const fuel = i.partnerId || !s.fleet.length ? 0 : trav * 60 * 2 * ROUTE.fuelPerMin * matIdx(s);
  const costTotal = labor + travel + chem + fuel + partnerCut + rent;
  // v1.46: Nebenkosten einzeln weiterberechnen (zum Selbstkostenpreis, nur eigene Besetzung, keine Konzern-Subaufträge)
  const pf = !i.partnerId && !sub ? plan?.pass : undefined;
  const passAmt = { travel: pf?.travel ? Math.round(travel * 100) / 100 : 0, fuel: pf?.fuel ? Math.round(fuel * 100) / 100 : 0, chem: pf?.chem ? Math.round(chem * 100) / 100 : 0 };
  const passNet = Math.round((passAmt.travel + passAmt.fuel + passAmt.chem) * 100) / 100;
  const netTotal = revenueNet + passNet;
  const vat = s.setup?.taxStatus === 'REGELBESTEUERUNG' ? netTotal * VAT_RATE : 0;
  const margin = netTotal - costTotal;
  const lines: QuoteLine[] = [
    { label: `Leistung ${billedHours.toFixed(1)} h × ${effRate.toFixed(2)} €/h`, value: revenueNet, kind: 'REV' },
    ...(passNet ? [{ label: 'Nebenkosten (weiterberechnet)', value: passNet, kind: 'REV' as const }] : []),
    { label: `Umsatzsteuer ${s.setup?.taxStatus === 'REGELBESTEUERUNG' ? '19 %' : '(Kleinunternehmer: keine)'}`, value: vat, kind: 'REV' },
    { label: 'Lohn inkl. Sozialabgaben & Rüstzeit', value: -labor, kind: 'COST' }, { label: 'Fahrtlohn', value: -travel, kind: 'COST' },
    { label: `Chemie ${chemLiters.toFixed(1)} L`, value: -chem, kind: 'COST' }, { label: 'Kraftstoff', value: -fuel, kind: 'COST' },
    ...(rent ? [{ label: `Mietkosten ${EXTRAS[plan!.extra].label}`, value: -rent, kind: 'COST' as const }] : []),
    ...(partnerCut ? [{ label: 'Partner-Abzug', value: -partnerCut, kind: 'COST' as const }] : []),
    { label: 'Prognostizierte Marge/Einsatz', value: margin, kind: 'TOTAL' },
  ];
  const warnings: string[] = [];
  const brand = CHEMICAL_BY_ID[i.brandId];
  if (i.options.includes('ECO') && !brand?.ecoCertified) warnings.push('Eco-Option gewählt, aber das Mittel ist nicht eco-zertifiziert.');
  if (i.options.includes('DESINFEKTION') && !brand?.disinfectionRki) warnings.push('Desinfektion ohne RKI-Mittel: Qualität leidet (−30).');
  if (machine && offer.maxNoiseDb !== undefined && machine.noiseDb > offer.maxNoiseDb) warnings.push(`${machine.name} ist zu laut (${machine.noiseDb} dB > ${offer.maxNoiseDb} dB).`);
  if (isKU(s) && limitStatus(s).level !== 'OK') warnings.push(limitStatus(s).text);
  if (!pk.fixedPrice && margin < 0) warnings.push('Negative Marge – der Auftrag kostet Geld.');
  // Zuschlag-Wahrscheinlichkeit
  const scopePct = scope - 1;
  const rivals = rivalRates(s, offer, scopePct).filter((r) => !(r.name.endsWith('(Dumping)') && (s.day <= 3 || offer.starter))); // v1.62.1: Dumper sind selten – nicht auf Einsteiger-Aufträgen/Tag 1–3
  let passNote = ''; let passPen = 0;
  if (passNet > 0 && revenueNet > 0) {
    const share = passNet / revenueNet; const regular = offer.frequencyPerWeek > 0 && !offer.isUrgentNotdienst;
    if (regular) { passPen = -Math.min(0.25, 0.7 * share); passNote = 'Regelmäßige Reinigung: Kunden erwarten einen Preis „alles inklusive“ – separate Nebenkosten schrecken ab.'; }
    else { passPen = -Math.min(0.04, 0.12 * share) * (hours <= 3 ? 0.6 : 1); passNote = 'Einzelauftrag/Notdienst: Anfahrt und Material auf der Rechnung sind üblich – kaum Nachteil, solange der Stundensatz marktüblich bleibt.'; }
    passPen = Math.round(passPen * 100) / 100;
  }
  let winProb: number | null = null; const winParts: Quote['winParts'] = [];
  if (!sub && !offer.isSubcontractFromCorp) {
    const partner = i.partnerId ? liveCompetitors(s).find((f) => f.id === i.partnerId) : undefined;
    const base = quickBidWinProbability(s, offer, effRate / scope, partner); const tf = taxFit(s, offer.segment); const dp = districtPressure(s, offer.districtId); winParts.push({ label: 'Preis vs. Markt, Ruf, Vertrieb', value: Math.round((base - tf - dp) * 100) / 100 }); if (dp) winParts.push({ label: 'Große Konkurrenz im Stadtteil', value: dp }); if (tf) winParts.push({ label: tf > 0 ? 'Preis ohne USt wirkt günstiger (Privatkunde)' : offer.segment === 'PRIVAT' ? 'Brutto-Preis inkl. USt (Privatkunde)' : 'Kunde kann keine Vorsteuer ziehen', value: tf });
    const fit = clamp(i.options.reduce((a, id) => a + 0.05 * (SERVICE_OPTIONS[id]?.fit(offer) ?? 0), 0), 0, 0.15); if (fit) winParts.push({ label: 'Leistungsumfang passt zum Kunden', value: fit });
    const over = -(SENS[offer.segment] ?? 0.5) * Math.max(0, scopePct - 0.2) * 0.8; if (over < -0.001) winParts.push({ label: 'Zu viele Extras für die Zielgruppe', value: Math.round(over * 100) / 100 });
    const low = rivals[0]?.rate; const rv = low && effRate > low * 1.05 ? -Math.min(0.12, (effRate / low - 1.05) * 0.8) : 0; if (rv) winParts.push({ label: `Konkurrenz günstiger (${rivals[0].name})`, value: Math.round(rv * 100) / 100 });
    if (passPen) winParts.push({ label: regular0(offer) ? 'Nebenkosten extra (Kunde erwartet Komplettpreis)' : 'Nebenkosten auf der Rechnung', value: passPen });
    const pw = planWin(offer, plan); if (pw) winParts.push({ label: 'Fachkraft / Zusatztechnik', value: Math.round(pw * 100) / 100 });
    winProb = clamp(base + fit + over + rv + pw + passPen, 0.02, 0.95);
  }
  return { offer, hours, personHours: hours, onSiteHours: onSite, rent, difficulty: difficultyOf(offer).mult, market, marketScoped: Math.round(market * scope * 100) / 100, effRate, revenueNet: Math.round(revenueNet * 100) / 100, vat: Math.round(vat * 100) / 100, gross: Math.round((netTotal + vat) * 100) / 100, passNet, netTotal: Math.round(netTotal * 100) / 100, passAmt, passNote, labor, travel, chem, fuel, partnerCut, costTotal, margin: Math.round(margin * 100) / 100, marginPct: netTotal > 0 ? Math.round((margin / netTotal) * 1000) / 10 : 0, winProb, winParts, rivals, lines, warnings, chemLiters };
}
