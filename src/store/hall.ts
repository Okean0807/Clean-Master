/** v1.16: Hall of Fame (lokal). Eigene Datei, damit der Store keinen Zyklus zu saves.ts bildet. */
const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export interface HallEntry { company: string; grade: string; score: number; day: number; choice: string; at: number }
const HALL_KEY = 'clean-master-hall-v1';
export function readHall(): HallEntry[] { try { const raw = storage()?.getItem(HALL_KEY); const a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; } catch { return []; } }
export function pushHall(e: Omit<HallEntry, 'at'>): void { try { const list = [...readHall(), { ...e, at: Date.now() }].sort((a, b) => b.score - a.score).slice(0, 10); storage()?.setItem(HALL_KEY, JSON.stringify(list)); } catch { /* Speicher voll: ignorieren */ } }

// ---------- v1.18: teilbare Hall of Fame (Code zum Kopieren/Einfügen) ----------
const PREFIX = 'CMHOF1.';
const clean = (e: unknown): HallEntry | null => {
  const o = e as Partial<HallEntry> | null; if (!o || typeof o.company !== 'string' || !Number.isFinite(o.score) || !Number.isFinite(o.day)) return null;
  const grade = typeof o.grade === 'string' && /^[SABC]$/.test(o.grade) ? o.grade : 'C';
  return { company: o.company.replace(/[<>]/g, '').trim().slice(0, 40) || 'Unbekannt', grade, score: Math.max(0, Math.min(2000, Math.round(o.score as number))), day: Math.max(0, Math.min(99999, Math.round(o.day as number))), choice: ['REGION', 'OWN', 'HALL'].includes(String(o.choice)) ? String(o.choice) : 'HALL', at: Number.isFinite(o.at) ? (o.at as number) : 0 };
};
export function exportHallCode(list: HallEntry[] = readHall()): string {
  const slim = list.slice(0, 10).map((h) => [h.company, h.grade, h.score, h.day, h.choice]);
  return PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(slim))));
}
/** Fügt einen geteilten Code hinzu (validiert, ohne Duplikate, max. 10). */
export function importHallCode(code: string): { ok: boolean; added: number; message: string } {
  try {
    const c = code.trim(); if (!c.startsWith(PREFIX)) return { ok: false, added: 0, message: 'Kein gültiger Hall-of-Fame-Code.' };
    const arr = JSON.parse(decodeURIComponent(escape(atob(c.slice(PREFIX.length))))); if (!Array.isArray(arr) || arr.length > 10) return { ok: false, added: 0, message: 'Code beschädigt.' };
    const incoming = arr.map((r) => (Array.isArray(r) ? clean({ company: r[0], grade: r[1], score: r[2], day: r[3], choice: r[4], at: 0 }) : null)).filter((x): x is HallEntry => !!x);
    if (!incoming.length) return { ok: false, added: 0, message: 'Code enthält keine Einträge.' };
    const have = readHall(); const key = (h: HallEntry) => `${h.company}|${h.score}|${h.day}`; const known = new Set(have.map(key));
    const fresh = incoming.filter((h) => !known.has(key(h)));
    const merged = [...have, ...fresh].sort((a, b) => b.score - a.score).slice(0, 10); storage()?.setItem(HALL_KEY, JSON.stringify(merged));
    return { ok: true, added: fresh.length, message: fresh.length ? `${fresh.length} Eintrag/Einträge übernommen.` : 'Alle Einträge waren schon vorhanden.' };
  } catch { return { ok: false, added: 0, message: 'Code beschädigt.' }; }
}
