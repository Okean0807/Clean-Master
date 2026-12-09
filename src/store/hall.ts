/** v1.16: Hall of Fame (lokal). Eigene Datei, damit der Store keinen Zyklus zu saves.ts bildet.
 *  v1.21: Kategorien (Freie Spielweise / Hardcore-Szenarien / Karriere Objektleiter), je Kategorie die besten 10. */
const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export type HallKind = 'FREI' | 'HARDCORE' | 'KARRIERE';
export const HALL_KINDS: HallKind[] = ['FREI', 'HARDCORE', 'KARRIERE'];
export const HALL_KIND_LABEL: Record<HallKind, string> = { FREI: 'Freie Spielweise', HARDCORE: 'Hardcore-Szenarien', KARRIERE: 'Karriere Objektleiter' };
export interface HallEntry { company: string; grade: string; score: number; day: number; choice: string; at: number; kind: HallKind }
export const HALL_KEY = 'clean-master-hall-v1';
export const HALL_PER_KIND = 10;
const CHOICES = ['REGION', 'OWN', 'HALL', 'BOARD', 'BUYOUT', 'LEGEND', 'KALTSTART', 'HAIFISCH', 'TARIF', 'HYGIENE', 'VERKAUF'];
const HARDCORE_IDS = ['KALTSTART', 'HAIFISCH', 'TARIF', 'HYGIENE'];
/** Kategorie aus dem Abschluss ableiten (alte Einträge ohne Kategorie = Karriere). */
export const kindOfChoice = (choice: string): HallKind => (choice === 'VERKAUF' || choice === 'FREI' ? 'FREI' : HARDCORE_IDS.includes(choice) ? 'HARDCORE' : 'KARRIERE');
export const hallKey = (h: Pick<HallEntry, 'company' | 'score' | 'day'>) => `${h.company}|${h.score}|${h.day}`;
/** Je Kategorie die besten HALL_PER_KIND, absteigend nach Punkten (rein). */
export function trimHall(list: HallEntry[]): HallEntry[] {
  const out: HallEntry[] = []; for (const k of HALL_KINDS) out.push(...list.filter((h) => h.kind === k).sort((a, b) => b.score - a.score).slice(0, HALL_PER_KIND));
  return out.sort((a, b) => b.score - a.score);
}
export const filterHall = (list: HallEntry[], kind: HallKind | 'ALL'): HallEntry[] => (kind === 'ALL' ? list : list.filter((h) => h.kind === kind)).slice().sort((a, b) => b.score - a.score);
/** Strenge Bereinigung eines Eintrags (Länge, Zeichen, Wertebereiche, Whitelist). */
export function cleanHall(e: unknown): HallEntry | null {
  const o = e as Partial<HallEntry> | null; if (!o || typeof o.company !== 'string' || !Number.isFinite(o.score) || !Number.isFinite(o.day)) return null;
  const grade = typeof o.grade === 'string' && /^[SABC]$/.test(o.grade) ? o.grade : 'C';
  const choice = CHOICES.includes(String(o.choice)) ? String(o.choice) : 'HALL';
  const kind: HallKind = HALL_KINDS.includes(o.kind as HallKind) ? (o.kind as HallKind) : kindOfChoice(choice);
  const company = o.company.replace(/[<>&"'`\u0000-\u001f]/g, '').trim().slice(0, 40) || 'Unbekannt';
  return { company, grade, score: Math.max(0, Math.min(2000, Math.round(o.score as number))), day: Math.max(0, Math.min(99999, Math.round(o.day as number))), choice, at: Number.isFinite(o.at) ? (o.at as number) : 0, kind };
}
export function readHall(): HallEntry[] {
  try { const raw = storage()?.getItem(HALL_KEY); const a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a.map(cleanHall).filter((x): x is HallEntry => !!x) : []; } catch { return []; }
}
const writeHall = (list: HallEntry[]) => { try { storage()?.setItem(HALL_KEY, JSON.stringify(trimHall(list))); } catch { /* Speicher voll: ignorieren */ } };
export function pushHall(e: Omit<HallEntry, 'at' | 'kind'> & { kind?: HallKind }): void {
  const c = cleanHall({ ...e, at: Date.now() }); if (!c) return; writeHall([...readHall(), c]);
}
/** Einträge aus anderer Quelle (Code/Online) einmischen; gibt Anzahl neuer Einträge zurück. */
export function mergeHall(incoming: HallEntry[]): number {
  const have = readHall(); const known = new Set(have.map(hallKey)); const fresh = incoming.filter((h) => !known.has(hallKey(h)));
  if (fresh.length) writeHall([...have, ...fresh]); return fresh.length;
}
/** Hardcore-Szenario (nicht Objektleiter): Punkte aus Zustand bei Sieg (rein). */
export function modeScore(p: { cash: number; reputation: number; contracts: number; staff: number; days: number }): { score: number; grade: string } {
  const score = Math.max(0, Math.min(2000, Math.round(Math.max(0, p.cash) / 40 + p.reputation * 4 + p.contracts * 25 + p.staff * 20 + Math.max(0, 120 - p.days))));
  return { score, grade: score >= 900 ? 'S' : score >= 650 ? 'A' : score >= 400 ? 'B' : 'C' };
}

// ---------- v1.18: teilbare Hall of Fame (Code zum Kopieren/Einfügen) ----------
const PREFIX = 'CMHOF1.';
export function exportHallCode(list: HallEntry[] = readHall()): string {
  const slim = trimHall(list).slice(0, 30).map((h) => [h.company, h.grade, h.score, h.day, h.choice, h.kind]);
  return PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(slim))));
}
/** Fügt einen geteilten Code hinzu (validiert, ohne Duplikate, max. 10 je Kategorie). */
export function importHallCode(code: string): { ok: boolean; added: number; message: string } {
  try {
    const c = code.trim(); if (!c.startsWith(PREFIX)) return { ok: false, added: 0, message: 'Kein gültiger Hall-of-Fame-Code.' };
    const arr = JSON.parse(decodeURIComponent(escape(atob(c.slice(PREFIX.length))))); if (!Array.isArray(arr) || arr.length > 30) return { ok: false, added: 0, message: 'Code beschädigt.' };
    const incoming = arr.map((r) => (Array.isArray(r) ? cleanHall({ company: r[0], grade: r[1], score: r[2], day: r[3], choice: r[4], kind: r[5], at: 0 }) : null)).filter((x): x is HallEntry => !!x);
    if (!incoming.length) return { ok: false, added: 0, message: 'Code enthält keine Einträge.' };
    const added = mergeHall(incoming);
    return { ok: true, added, message: added ? `${added} Eintrag/Einträge übernommen.` : 'Alle Einträge waren schon vorhanden.' };
  } catch { return { ok: false, added: 0, message: 'Code beschädigt.' }; }
}
