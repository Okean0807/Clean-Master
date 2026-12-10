/**
 * v1.37 Echter Kalender: Spieltag `day` (0 = Montag) ↔ Datum. Start: Montag, 05.01.2026.
 * Reine Anzeige-Schicht – Simulation (30-Tage-Abschluss, `day % 7`-Wochentag) bleibt unverändert.
 */
export const START_DATE = { y: 2026, m: 0, d: 5 }; // Montag
const MS = 86400000;
const base = () => Date.UTC(START_DATE.y, START_DATE.m, START_DATE.d);
export const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export interface RealDate { y: number; m: number; d: number; wd: number; day: number }
export function dateOf(day: number): RealDate {
  const t = new Date(base() + Math.round(day) * MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), wd: ((day % 7) + 7) % 7, day };
}
/** Spieltag eines Datums (kann negativ sein = vor Spielstart). */
export const dayOfDate = (y: number, m: number, d: number): number => Math.round((Date.UTC(y, m, d) - base()) / MS);
export const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const p2 = (n: number) => String(n).padStart(2, '0');
export const fmtDate = (day: number): string => { const r = dateOf(day); return `${WD_SHORT[r.wd]}, ${p2(r.d)}.${p2(r.m + 1)}.${r.y}`; };
export const fmtShort = (day: number): string => { const r = dateOf(day); return `${WD_SHORT[r.wd]} ${p2(r.d)}.${p2(r.m + 1)}.`; };
export const monthLabel = (y: number, m: number): string => `${MONTH_NAMES[m]} ${y}`;
/** Ostersonntag (Gauß) → Monat 0-basiert/Tag. */
function easter(y: number): { m: number; d: number } {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31); const dd = ((h + l - 7 * mm + 114) % 31) + 1;
  return { m: month - 1, d: dd };
}
/** Bundesweite gesetzliche Feiertage als Name oder null. */
export function holidayOf(y: number, m: number, d: number): string | null {
  const fixed: Record<string, string> = { '0-1': 'Neujahr', '4-1': 'Tag der Arbeit', '9-3': 'Tag der Deutschen Einheit', '11-25': '1. Weihnachtstag', '11-26': '2. Weihnachtstag' };
  const f = fixed[`${m}-${d}`]; if (f) return f;
  const e = easter(y); const es = Date.UTC(y, e.m, e.d); const t = Date.UTC(y, m, d); const off = Math.round((t - es) / MS);
  const mv: Record<number, string> = { [-2]: 'Karfreitag', 0: 'Ostersonntag', 1: 'Ostermontag', 39: 'Christi Himmelfahrt', 49: 'Pfingstsonntag', 50: 'Pfingstmontag' };
  return mv[off] ?? null;
}
export const holidayOfDay = (day: number): string | null => { const r = dateOf(day); return holidayOf(r.y, r.m, r.d); };
export type RealSeason = 'WINTER' | 'FRUEHLING' | 'SOMMER' | 'HERBST';
export const realSeason = (m: number): RealSeason => (m === 11 || m <= 1 ? 'WINTER' : m <= 4 ? 'FRUEHLING' : m <= 7 ? 'SOMMER' : 'HERBST');
export const REAL_SEASON_LABEL: Record<RealSeason, string> = { WINTER: '❄️ Winter', FRUEHLING: '🌼 Frühling', SOMMER: '☀️ Sommer', HERBST: '🍂 Herbst' };
/** Raster eines Monats: Montag-Start, null = Lücke; Zellen tragen Spieltag (kann < 0 sein). */
export function monthGrid(y: number, m: number): (number | null)[] {
  const first = dayOfDate(y, m, 1); const lead = (((first % 7) + 7) % 7); const n = daysInMonth(y, m);
  const out: (number | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= n; d++) out.push(dayOfDate(y, m, d));
  while (out.length % 7) out.push(null);
  return out;
}
