/** v1.16: Hall of Fame (lokal). Eigene Datei, damit der Store keinen Zyklus zu saves.ts bildet. */
const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export interface HallEntry { company: string; grade: string; score: number; day: number; choice: string; at: number }
const HALL_KEY = 'clean-master-hall-v1';
export function readHall(): HallEntry[] { try { const raw = storage()?.getItem(HALL_KEY); const a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; } catch { return []; } }
export function pushHall(e: Omit<HallEntry, 'at'>): void { try { const list = [...readHall(), { ...e, at: Date.now() }].sort((a, b) => b.score - a.score).slice(0, 10); storage()?.setItem(HALL_KEY, JSON.stringify(list)); } catch { /* Speicher voll: ignorieren */ } }
