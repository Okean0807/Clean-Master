/**
 * v1.73.0: Übergang alter Spielstände auf die neuen Leistungszahlen/Marktsätze (einmalig, Marke `GameData.econ`).
 * Laufende Verträge: Einsätze dauern jetzt kürzer – der Preis je Einsatz bleibt, höchstens 25 % über und nie unter dem neuen Marktsatz.
 */
import { distOf } from '../engine/cityBind';
import { optionPriceFactor } from '../engine/serviceOptions';
import { MIN_HOURLY_WAGE } from '../engine/applicantGenerator';
import { PRICING_PACKAGES, SERVICES, marketRate } from '../data/catalog';
import type { ServiceType } from '../types/game';
import type { GameData } from '../types/state';

export const ECON_VERSION = 173;
/** Leistungszahlen (m²/h) bis v1.72 – nur die geänderten. */
const OLD_M2H: Partial<Record<ServiceType, number>> = { TREPPENHAUS: 70, UNTERHALT: 90, PRAXIS_RKI: 55, WINTERDIENST: 120, SUPERMARKT: 150, FITNESS: 80, AUTOHAUS: 90, KITA_SCHULE: 95, PFLEGEHEIM: 60, BEHOERDE: 100, OEPNV: 70 };
const OLD_MIN_WAGE: number = 14;

export function migrateEcon(d: GameData, rawEcon: number | undefined, hadMacro: boolean): void {
  if ((rawEcon ?? 0) >= ECON_VERSION) return;
  const idx = d.macroEconomy?.rateIndex ?? 1; const r2 = (x: number) => Math.round(x * 100) / 100;
  d.contracts = d.contracts.map((c0) => {
    const c = { ...c0 }; const o = c.offer; const def = o && SERVICES[o.serviceType]; if (!def || !Number.isFinite(c.agreedHourlyRateNet)) return c;
    const old = OLD_M2H[o.serviceType] ?? def.m2PerHour; const speedUp = def.m2PerHour / old;
    const market = marketRate(o, distOf(d.setup, o.districtId)) * idx * (PRICING_PACKAGES[c.pricingPackage]?.rateMult ?? 1) * (o.isSubcontractFromCorp ? 0.8 : optionPriceFactor(o.options));
    c.agreedHourlyRateNet = r2(Math.min(Math.max(c.agreedHourlyRateNet * speedUp, market), Math.max(market * 1.25, c.agreedHourlyRateNet)));
    if (Number.isFinite(c.estimatedHoursPerVisit)) c.estimatedHoursPerVisit = Math.max(0.1, Math.round((c.estimatedHoursPerVisit / speedUp) * 10) / 10);
    return c;
  });
  d.counters = []; d.renewals = (d.renewals ?? []).filter((x) => !d.contracts.some((c) => c.id === x.contractId)); // offene Verhandlungen beruhen auf alten Sätzen – der Kunde fragt neu an
  if (hadMacro && d.macroEconomy && MIN_HOURLY_WAGE !== OLD_MIN_WAGE) d.macroEconomy = { ...d.macroEconomy, mindestlohn: r2((d.macroEconomy.mindestlohn * MIN_HOURLY_WAGE) / OLD_MIN_WAGE) };
  d.econ = ECON_VERSION;
}
