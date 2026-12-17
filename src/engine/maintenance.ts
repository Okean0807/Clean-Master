/**
 * v1.53 Technik als Anlagevermögen: Zustand/Verschleiß, geplante Wartung mit Vorwarnung (gelb) und Frist, Ausfallrisiko erst NACH abgelaufener Frist
 * (keine stillen Ausfälle). Ausgefallene Geräte/Fahrzeuge sind bis zur Reparatur gesperrt. Abschreibung ist eine Anzeige-Größe (kein Geldfluss).
 * Rein/deterministisch (Hash statt Spiel-RNG). Geld läuft über Journal-Kategorien VEHICLES/MACHINES (Journal = Kasse).
 */
import type { FleetVehicle, MachineItem } from '../types/game';
import type { GameData } from '../types/state';
import { iso } from './dynamics';
import { pushLedger } from './ledger';

export const MAINT = {
  warnVehicle: 50, warnMachine: 55, redVehicle: 35, redMachine: 40, frist: 7, minDay: 8,
  vehicleCost: 150, machinePct: 0.08, machineBrokenPct: 0.18, restore: 90,
  downDays: 3, deprVehicleMonths: 60, deprMachineMonths: 48, riskPerDay: 0.08,
};
export type MaintLevel = 'OK' | 'WARN' | 'OVERDUE' | 'DOWN';
export interface MaintWarn { since: number; due: number }
export interface MaintState { warn: Record<string, MaintWarn>; spent: number; lastMonth?: number }
export const maintOf = (s: Pick<GameData, 'maint'>): MaintState => s.maint ?? { warn: {}, spent: 0 };
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

export const vehicleDown = (v: FleetVehicle, day: number): boolean => (v.downUntil ?? 0) > day;
export const availableFleet = (s: Pick<GameData, 'fleet' | 'day'>): FleetVehicle[] => s.fleet.filter((v) => !vehicleDown(v, s.day));
export const machineCost = (m: MachineItem): number => Math.round(m.price * (m.brokenDown ? MAINT.machineBrokenPct : MAINT.machinePct));
/** v1.54: ProfiTech-Geräte – Wartung im ersten Jahr kostenlos. */
export const freeMaint = (s: Pick<GameData, 'bazaar' | 'day'>, id: string): boolean => (s.bazaar?.maintFree?.[id] ?? -1) >= s.day;
export const machineCostFor = (s: Pick<GameData, 'bazaar' | 'day'>, m: MachineItem): number => (freeMaint(s, m.id) ? 0 : machineCost(m));
export const vehicleCost = (): number => MAINT.vehicleCost;
const warnAt = (kind: 'V' | 'M') => (kind === 'V' ? MAINT.warnVehicle : MAINT.warnMachine);

/** Zustandsstufe eines Vermögenswerts. */
export function levelOf(s: Pick<GameData, 'maint' | 'day'>, id: string, cond: number, kind: 'V' | 'M', down = false): MaintLevel {
  if (down) return 'DOWN';
  const w = maintOf(s).warn[id];
  if (w && s.day >= w.due) return 'OVERDUE';
  return cond <= warnAt(kind) || w ? 'WARN' : 'OK';
}
/** Wurde für dieses Gerät/Fahrzeug eine Vorwarnung ausgesprochen, deren Frist abgelaufen ist? Nur dann darf es zufällig ausfallen. */
export const maintExpired = (s: Pick<GameData, 'maint' | 'day'>, id: string): boolean => { const w = maintOf(s).warn[id]; return !!w && s.day >= w.due; };
export const maintWarned = (s: Pick<GameData, 'maint'>, id: string): boolean => !!maintOf(s).warn[id];

/** Wirkung des Zustands in Klartext (Tempo, Qualität, Zugang zu teuren Aufträgen). */
export function maintEffect(kind: 'V' | 'M', cond: number, down: boolean): { speedPct: number; qualityPts: number; text: string } {
  if (down) return { speedPct: 0, qualityPts: 0, text: kind === 'V' ? 'Fahrzeug gesperrt: Anfahrt nur per ÖPNV (+15 Min. je Stopp), bis es repariert ist.' : 'Gerät ausgefallen: nur Handarbeit, bis es repariert ist.' };
  if (kind === 'M') { const sp = Math.round((0.75 + 0.25 * cond / 100) * 100); return { speedPct: sp, qualityPts: cond < 50 ? -2 : 0, text: `Tempo ${sp} % des Neuwerts${cond < 50 ? ', Qualität −2 Pkt., Ausfallrisiko steigt' : ''}.` }; }
  return { speedPct: 100, qualityPts: 0, text: cond < 40 ? 'Panne-Risiko: Zeitverlust, bei Ausfall gesperrt. Teure Objekte (Großraum, Industrie) brauchen ein verlässliches Fahrzeug.' : 'Verlässlich für Touren und große Objekte.' };
}

/** Anlagewert (Restwert nach linearer Abschreibung) + monatliche Abschreibung – reine Anzeige, kein Geldfluss. */
export function assetBook(s: Pick<GameData, 'fleet' | 'machines' | 'day'>): { value: number; monthlyDepr: number; items: { id: string; name: string; kind: 'V' | 'M'; price: number; value: number; depr: number }[] } {
  const items = [
    ...s.fleet.filter((v) => v.acquisitionType === 'BUY').map((v) => { const age = Math.max(0, (s.day - (v.boughtDay ?? 0)) / 30); const depr = v.buyPrice / MAINT.deprVehicleMonths; return { id: v.id, name: v.modelName, kind: 'V' as const, price: v.buyPrice, depr: Math.round(depr), value: Math.round(Math.max(v.buyPrice * 0.1, v.buyPrice - depr * age)) }; }),
    ...s.machines.map((m) => { const depr = m.price / MAINT.deprMachineMonths; const age = (100 - m.condition) / 100 * 24; return { id: m.id, name: m.name, kind: 'M' as const, price: m.price, depr: Math.round(depr), value: Math.round(Math.max(m.price * 0.1, m.price - depr * age)) }; }),
  ];
  return { value: items.reduce((a, b) => a + b.value, 0), monthlyDepr: items.reduce((a, b) => a + b.depr, 0), items };
}

/** Täglich: Vorwarnung mit Frist aussprechen / zurücknehmen; Fahrzeug-Sperre automatisch nach `downDays` aufheben (Werkstatt-Standard). */
export function maintTick(s: GameData, log: (t: 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS', text: string) => void): void {
  const m = (s.maint = { warn: { ...(s.maint?.warn ?? {}) }, spent: s.maint?.spent ?? 0, lastMonth: s.maint?.lastMonth });
  const ids = new Set<string>();
  for (const v of s.fleet) {
    ids.add(v.id);
    if (v.downUntil && v.downUntil <= s.day) { v.downUntil = undefined; log('INFO', `🚐 ${v.modelName} ist aus der Werkstatt zurück.`); }
    if (v.condition > warnAt('V') + 8) { delete m.warn[v.id]; continue; }
    if (v.condition <= warnAt('V') && !m.warn[v.id] && s.day >= MAINT.minDay) { m.warn[v.id] = { since: s.day, due: s.day + MAINT.frist }; log('WARNING', `🟡 Wartung fällig: ${v.modelName} (Zustand ${Math.round(v.condition)} %). Frist ${MAINT.frist} Tage – danach steigt das Pannenrisiko.`); }
    if (m.warn[v.id] && s.day >= m.warn[v.id].due && !vehicleDown(v, s.day) && iso(`maint|${v.id}|${s.day}`) < MAINT.riskPerDay * (v.condition < MAINT.redVehicle ? 1.5 : 0.6)) {
      v.downUntil = s.day + MAINT.downDays; log('DANGER', `🚐 Ausfall: ${v.modelName} steht still (Wartung überfällig). Reparatur im Lager → Fuhrpark, sonst ${MAINT.downDays} Tage Werkstatt.`);
    }
  }
  for (const mc of s.machines) {
    ids.add(mc.id);
    if (!mc.brokenDown && mc.condition > warnAt('M') + 10) { delete m.warn[mc.id]; continue; }
    if (mc.condition <= warnAt('M') && !m.warn[mc.id] && s.day >= MAINT.minDay) { m.warn[mc.id] = { since: s.day, due: s.day + MAINT.frist }; log('WARNING', `🟡 Wartung fällig: ${mc.name} (Zustand ${Math.round(mc.condition)} %). Frist ${MAINT.frist} Tage.`); }
  }
  for (const k of Object.keys(m.warn)) if (!ids.has(k)) delete m.warn[k];
}

type Cost = { ok: boolean; message: string; cost: number };
/** Fahrzeug warten (Zustand ≥ 90, Sperre aufgehoben). Bucht über das Journal. */
export function serviceVehicleEngine(s: GameData, id: string): Cost {
  const v = s.fleet.find((x) => x.id === id); if (!v) return { ok: false, message: 'Fahrzeug nicht gefunden.', cost: 0 };
  const cost = MAINT.vehicleCost; if (s.cash < cost) return { ok: false, message: `Nicht genug Geld (${eur(cost)}).`, cost };
  s.cash -= cost; s.monthSupplies += cost; if (s.boss) s.areaSpent = (s.areaSpent ?? 0) + cost;
  s.ledger = pushLedger(s.ledger, s.day, s.shift, 'VEHICLES', -cost, `Werkstatt ${v.modelName}`);
  v.condition = Math.max(v.condition, MAINT.restore); v.downUntil = undefined; if (s.maint) { delete s.maint.warn[id]; s.maint.spent += cost; }
  return { ok: true, message: `${v.modelName}: Wartung erledigt (Zustand ${MAINT.restore} %).`, cost };
}
/** Gerät warten/reparieren (Zustand ≥ 90). */
export function serviceMachineEngine(s: GameData, id: string): Cost {
  const m = s.machines.find((x) => x.id === id); if (!m) return { ok: false, message: 'Gerät nicht gefunden.', cost: 0 };
  const cost = machineCostFor(s, m); if (s.cash < cost) return { ok: false, message: `Nicht genug Geld (${eur(cost)}).`, cost };
  s.cash -= cost; s.monthSupplies += cost; if (s.boss) s.areaSpent = (s.areaSpent ?? 0) + cost;
  s.ledger = pushLedger(s.ledger, s.day, s.shift, 'MACHINES', -cost, 'Geräte-Reparatur');
  m.condition = Math.max(m.condition, MAINT.restore); m.brokenDown = false; if (s.maint) { delete s.maint.warn[id]; s.maint.spent += cost; }
  return { ok: true, message: `${m.name}: Wartung erledigt (${eur(cost)}).`, cost };
}
