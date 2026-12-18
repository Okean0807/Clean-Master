/**
 * v1.58 Unternehmenswert & Exit. Transparente Formel (ersetzt die Anzeige des alten Firmenwerts; `valuation.ts` bleibt für Historie/Tests):
 *   Ertragswert = Jahresgewinn × Multiplikator (2,5 … 4,5: Ruf, Stabilität der Verträge, Kundenstreuung)
 *   + Anlagenwert (Fuhrpark, Geräte, Chemie-Lager) + Prämien (Spezialisierung, Ausbildungsbetrieb, Stützpunkte, Marke)
 *   Eigenkapitalwert = Betriebswert + Kasse − Darlehen. Käufer zahlen den Betriebswert × Faktor; Darlehen und Steuer werden vom Erlös getilgt.
 * Alles deterministisch (Hash-Wochenschwankung), ohne Spiel-RNG. Ohne Verkauf keine Wirkung (Bot-neutral).
 */
import type { GameData } from '../types/state';
import { SPEC_ORDER, SPECS, type SpecId } from '../data/specializations';
import { book } from './ledger';
import { cloneData } from './clone';
import { resaleValue } from './fleetOps';
import { clamp } from './rng';
import { startingCash } from './scenarios';
import { histOf, VALUE, type ValuePart } from './valuation';
import { specLevel } from './specialization';
import { isAusbildungsbetrieb } from './ausbildung';
import { outpostsOf } from './outposts';
import { brandOf } from './marketing';
import { serviceStageOf } from './serviceReq';

export const EXIT = { minDay: 180, minValue: 50000, minStage: 3, multMin: 2.5, multMax: 4.5, specPerLevel: 2500, ausbildung: 6000, perOutpost: 4000, brandMax: 8000, premiumFullProfit: 6000, tax: VALUE.taxRate } as const;
export interface ExitStats { days: number; staff: number; contracts: number; rating: string; specs: string[]; revenue: number }
export interface ExitState { day: number; price: number; net: number; buyer: string; buyerId: string; value: number; text: string; stats: ExitStats; acknowledged?: boolean; continued?: boolean }
export interface ExitValuation { parts: ValuePart[]; multiple: number; drivers: { label: string; delta: number }[]; yearProfit: number; basis: 'JAHR' | 'HOCHRECHNUNG' | 'KEINE'; operating: number; equity: number; cash: number; debt: number; months?: number[] }

export function exitValuation(s: GameData): ExitValuation {
  const h = histOf(s).slice(-12);
  const basis: ExitValuation['basis'] = h.length >= 12 ? 'JAHR' : h.length >= 1 ? 'HOCHRECHNUNG' : 'KEINE';
  const yearProfit = Math.round(h.length ? (h.reduce((a, x) => a + x.profit, 0) / h.length) * 12 : 0);
  // Multiplikator: Basis 2,5 + Ruf (0…0,8) + Stabilität (0…0,6) + Streuung (0…0,6)
  const rep = Math.round(clamp(s.reputation / 100, 0, 1) * 0.8 * 100) / 100;
  const n = s.contracts.length;
  const stable = n ? s.contracts.filter((c) => c.clientLoyalty >= 55 && c.satisfaction >= 60).length / n : 0; const stab = Math.round(stable * 0.6 * 100) / 100;
  const val = (c: GameData['contracts'][number]) => c.estimatedHoursPerVisit * c.agreedHourlyRateNet * Math.max(1, c.offer.frequencyPerWeek);
  const tot = s.contracts.reduce((a, c) => a + val(c), 0); const top = tot > 0 ? Math.max(...s.contracts.map(val)) / tot : 1;
  const div = n >= 2 ? Math.round(clamp((1 - top) / 0.8, 0, 1) * 0.6 * 100) / 100 : 0;
  const multiple = Math.round(clamp(EXIT.multMin + rep + stab + div, EXIT.multMin, EXIT.multMax) * 100) / 100;
  const drivers = [{ label: 'Basis', delta: EXIT.multMin }, { label: 'Ruf', delta: rep }, { label: 'Stabile Verträge', delta: stab }, { label: 'Kundenstreuung', delta: div }];
  const earnings = Math.round(Math.max(0, yearProfit) * multiple);
  const fleet = Math.round(s.fleet.reduce((a, v) => a + resaleValue(v, s.day), 0));
  const machines = Math.round(s.machines.reduce((a, m) => a + m.price * VALUE.machineFactor * (m.condition / 100), 0));
  const chem = Math.round(s.chemicals.reduce((a, c) => a + c.litersRemaining * VALUE.chemPerLiter, 0));
  // v1.58.1: Prämien nur für ertragsstarke Firmen – ab Jahresgewinn `EXIT.premiumFullProfit` voll, darunter anteilig, bei Verlust 0.
  const pf = clamp(yearProfit / EXIT.premiumFullProfit, 0, 1); const sc = (x: number) => Math.round(x * pf);
  const specLv = SPEC_ORDER.reduce((a, id) => a + specLevel(s, id), 0); const specP = sc(specLv * EXIT.specPerLevel);
  const ausb = sc(isAusbildungsbetrieb(s) ? EXIT.ausbildung : 0); const out = sc(outpostsOf(s).length * EXIT.perOutpost); const brand = sc((brandOf(s) / 100) * EXIT.brandMax);
  const parts: ValuePart[] = [
    { label: 'Ertragswert', value: earnings, hint: `Jahresgewinn ${yearProfit.toLocaleString('de-DE')} € (${basis === 'JAHR' ? 'letzte 12 Monate' : basis === 'HOCHRECHNUNG' ? `Hochrechnung aus ${h.length} Monat(en)` : 'noch kein Abschluss'}) × ${String(multiple).replace('.', ',')}` },
    { label: 'Fuhrpark', value: fleet, hint: 'Zeitwert gekaufter Fahrzeuge (Leasing = 0)' },
    { label: 'Geräte', value: machines, hint: `${s.machines.length} Gerät(e) nach Zustand` },
    { label: 'Chemie-Lager', value: chem, hint: 'Vorrat zum Einkaufswert' },
    { label: 'Prämie Spezialisierung', value: specP, hint: `Summe der Stufen: ${specLv} × ${EXIT.specPerLevel.toLocaleString('de-DE')} €${pf < 1 ? ` · nur ${Math.round(pf * 100)} % (Prämien zählen erst bei Gewinn)` : ''}` },
    { label: 'Prämie Ausbildungsbetrieb', value: ausb, hint: 'Anerkannter Ausbildungsbetrieb (Azubi im Team)' },
    { label: 'Prämie Stützpunkte', value: out, hint: `${outpostsOf(s).length} geöffnet` },
    { label: 'Prämie Marke', value: brand, hint: `Markenbekanntheit ${Math.round(brandOf(s))} %` },
  ];
  const operating = parts.reduce((a, p) => a + p.value, 0);
  return { parts, multiple, drivers, yearProfit, basis, operating, equity: Math.round(operating + s.cash - s.debt), cash: Math.round(s.cash), debt: Math.round(s.debt), months: h.map((x) => Math.round(x.profit)) };
}

/** Reife: ab Firmenstufe 3 (höchste) oder 180 Tagen UND Betriebswert ≥ 50.000 €; bei „Alles sofort“ immer. */
export function exitReady(s: GameData, v: ExitValuation = exitValuation(s)): { ok: boolean; why: string; pct: number } {
  if (s.exit) return { ok: false, why: 'Die Firma wurde bereits verkauft.', pct: 100 };
  if (s.boss) return { ok: false, why: 'Als Objektleiter gehört dir die Firma nicht.', pct: 0 };
  // v1.58.1: Zahlungsfähigkeit gilt in allen Modi (auch „Alles sofort“): kein Verkauf einer insolventen oder verlustreichen Firma.
  if (s.gameOver) return { ok: false, why: 'Das Spiel ist beendet – eine insolvente Firma lässt sich nicht verkaufen.', pct: 0 };
  if (s.cash < 0) return { ok: false, why: `Kasse im Minus (${Math.round(s.cash).toLocaleString('de-DE')} €) – erst wieder zahlungsfähig werden.`, pct: 0 };
  if (v.yearProfit <= 0) return { ok: false, why: v.basis === 'KEINE' ? 'Noch kein Monatsabschluss – ohne Ergebnis kein Käufer.' : `Der Betrieb ist nicht profitabel (Jahresgewinn ${v.yearProfit.toLocaleString('de-DE')} €) – Käufer zahlen nur für Ertrag.`, pct: 0 };
  if (v.equity <= 0) return { ok: false, why: 'Eigenkapitalwert ≤ 0 – Schulden übersteigen den Wert der Firma.', pct: 0 };
  if (s.guidance === 'VOLL') return { ok: true, why: '', pct: 100 };
  const time = Math.max(s.day / EXIT.minDay, serviceStageOf(s) / EXIT.minStage); const worth = v.operating / EXIT.minValue; const pct = Math.round(Math.min(1, time, worth) * 100);
  if (time < 1) return { ok: false, why: `Verkaufsreife ab Tag ${EXIT.minDay} oder Stufe ${EXIT.minStage} (Tag ${s.day}).`, pct };
  if (worth < 1) return { ok: false, why: `Betriebswert mindestens ${EXIT.minValue.toLocaleString('de-DE')} € nötig (jetzt ${v.operating.toLocaleString('de-DE')} €).`, pct };
  return { ok: true, why: '', pct: 100 };
}
export interface ExitOffer { id: string; name: string; icon: string; pitch: string; factor: number; price: number; tax: number; debt: number; net: number; ok: boolean; reason: string; incoming: boolean }
const BUYERS = [
  { id: 'schnell', name: 'Schnellkäufer Nachbar & Söhne', icon: '⚡', base: 0.88, pitch: 'Schneller Abschluss, aber unter dem Marktwert.' },
  { id: 'markt', name: 'Alpina Facility Group', icon: '🏢', base: 1.0, pitch: 'Marktpreis für Verträge und Reputation.' },
  { id: 'fach', name: 'Fachgruppe Spezial', icon: '🎯', base: 1.18, pitch: 'Zahlt Aufschlag für passende Spezialisierung.' },
] as const;
const hash = (k: string): number => { let h = 2166136261; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
export function exitOffers(s: GameData): ExitOffer[] {
  const v = exitValuation(s); const rd = exitReady(s, v); const wk = Math.floor(s.day / 7); const bestSpec = SPEC_ORDER.reduce<{ id: SpecId; lv: number } | null>((b, id) => (specLevel(s, id) > (b?.lv ?? 1) ? { id, lv: specLevel(s, id) } : b), null);
  const inc = BUYERS[Math.floor(hash(`in|${wk}|${s.setup?.companyName ?? ''}`) * BUYERS.length)].id;
  return BUYERS.map((b) => {
    const wobble = 1 + (hash(`${b.id}|${wk}`) - 0.5) * 0.12; const incoming = b.id === inc; const factor = Math.round(b.base * wobble * (incoming ? 1.03 : 1) * 1000) / 1000;
    const price = Math.round(v.operating * factor / 50) * 50; const gain = Math.max(0, price - (s.setup ? startingCash(s.setup) : 0)); const tax = Math.round(gain * EXIT.tax); const debt = Math.round(s.debt);
    let ok = rd.ok; let reason = rd.why;
    if (ok && b.id === 'markt' && !(s.reputation >= 55 || s.contracts.length >= 6)) { ok = false; reason = 'Braucht Ruf ≥ 55 % oder ≥ 6 Verträge.'; }
    if (ok && b.id === 'fach' && !bestSpec) { ok = false; reason = 'Nur mit Spezialisierung ab Stufe 2.'; }
    const name = b.id === 'fach' && bestSpec ? `${SPECS[bestSpec.id].icon} ${SPECS[bestSpec.id].label}-Gruppe` : b.name;
    return { id: b.id, name, icon: b.icon, pitch: b.pitch, factor, price, tax, debt, net: price - tax - debt, ok, reason, incoming };
  });
}
/** Ein Jahr Umsatz (für Statistik): Summe der letzten 12 Monatsumsätze. */
export const exitRevenue = (s: GameData): number => histOf(s).slice(-12).reduce((a, x) => a + x.revenue, 0);
export function sellCompany(data: GameData, id: string): { state: GameData; ok: boolean; message: string } {
  if (data.exit) return { state: data, ok: false, message: 'Die Firma ist bereits verkauft.' };
  const o = exitOffers(data).find((x) => x.id === id); if (!o) return { state: data, ok: false, message: 'Unbekannter Käufer.' }; if (!o.ok) return { state: data, ok: false, message: o.reason };
  const s = cloneData(data); const v = exitValuation(data);
  s.cash += o.price; book(s, 'FIRM_SALE', o.price, `Verkauf an ${o.name}`);
  if (o.debt > 0) { s.cash -= o.debt; book(s, 'DEBT', -o.debt, 'Ablösung Darlehen bei Verkauf'); s.debt = 0; }
  if (o.tax > 0) { s.cash -= o.tax; book(s, 'TAX', -o.tax, 'Steuer auf Veräußerungsgewinn'); }
  const text = `Verkauft an ${o.name} für ${o.price.toLocaleString('de-DE')} € – nach Darlehen und Steuer bleiben ${o.net.toLocaleString('de-DE')} €.`;
  const specs = SPEC_ORDER.filter((x) => specLevel(s, x) > 0).map((x) => SPECS[x].label);
  s.exit = { day: s.day, price: o.price, net: o.net, buyer: o.name, buyerId: o.id, value: v.equity, text, stats: { days: s.day, staff: s.employees.filter((e) => e.employmentType !== 'INHABER').length, contracts: s.contracts.length, rating: (s.annual?.reports[s.annual.reports.length - 1]?.rating) ?? '–', specs, revenue: exitRevenue(s) } };
  s.sold = { day: s.day, price: o.price, buyer: o.name, net: o.net, text }; s.gameOver = `🏁 ${text}`;
  s.log = [{ day: s.day, type: 'SUCCESS' as const, text: `🏁 ${text}` }, ...s.log].slice(0, 120);
  return { state: s, ok: true, message: text };
}
/** „Weiter im Endlosmodus“: Spiel läuft weiter (Geschäftsführung unter neuem Eigentümer), kein zweiter Verkauf. */
export function continueAfterExit(data: GameData): GameData { if (!data.exit) return data; const s = cloneData(data); s.gameOver = null; s.sold = null; s.exit = { ...s.exit!, acknowledged: true, continued: true }; return s; }
