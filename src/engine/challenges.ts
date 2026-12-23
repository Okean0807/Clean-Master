/**
 * v1.26 Herausforderungs-Wochen (optional): 7 Tage mit besonderen Bedingungen und Belohnung.
 *  PRUEFWELLE – strengere Kundenkontrollen (Beschwerderisiko ×1,5), Ziel: keine Beschwerde und Ø Zufriedenheit ≥ 70 %.
 *  PERSONALMANGEL – Krankheitswelle in der Hochsaison (1–2 Kräfte fallen aus), Aufträge zahlen +15 %; Ziel: kein Objekt unter 50 % Zufriedenheit.
 *  SPITZE (v1.28) – Saison-Spitze: mehr Schmutz (Chemie ×1,2, Zeit ×1,06), Eilaufträge (+25 % Vergütung, Beschwerderisiko ×1,2), eine Kraft fehlt 3 Tage, Chemie-Limit; Ziel: ohne Beschwerde, im Limit, Ø Zufriedenheit ≥ 65 %. Nur in der Saison-Mitte.
 *  MATERIAL – harte Chemie-Obergrenze bei +12 % Vergütung; Ziel: unter dem Limit bleiben (sonst Vertragsstrafe).
 * Angebot erscheint selten (Hash-Zufall, kein Spiel-RNG), der Spieler kann annehmen oder überspringen. Belohnungen über das Journal (BONUS).
 */
import type { ActiveContract } from '../types/game';
import type { GameData } from '../types/state';
import { iso } from './dynamics';
import { book } from './ledger';
import { noteChronicle } from './retro';
import { absentOf } from './absence';
import { spendArea, areaCheck } from './spend';

export type ChallengeId = 'PRUEFWELLE' | 'PERSONALMANGEL' | 'MATERIAL' | 'SPITZE';
export interface ChallengeRun { id: ChallengeId; start: number; end: number; offerUntil: number; status: 'OFFER' | 'RUN' | 'WON' | 'LOST' | 'SKIPPED'; complaints: number; chem: number; cap?: number; sick?: string[]; result?: string; reward?: number }
export interface ChallengeState { current?: ChallengeRun; history: ChallengeRun[]; lastEnd: number; won: number; lost: number }
export const initialChallenge = (): ChallengeState => ({ history: [], lastEnd: 0, won: 0, lost: 0 });
export const CH = { from: 20, gap: 21, offerDays: 3, length: 7, pOffer: 0.12, penalty: 120 };
export const CHALLENGE_INFO: Record<ChallengeId, { icon: string; label: string; plain: string; rules: string[]; goal: string; reward: string }> = {
  PRUEFWELLE: { icon: '🔎', label: 'Welle von Qualitätsprüfungen', plain: 'Mehrere Kunden prüfen gleichzeitig streng nach.', rules: ['Beschwerderisiko ×1,5 (7 Tage)'], goal: 'Keine neue Beschwerde und Ø Zufriedenheit ≥ 70 %.', reward: '+350 € und Ruf +2 (sonst Ruf −1)' },
  PERSONALMANGEL: { icon: '🤒', label: 'Kadermangel in der Hochsaison', plain: 'Eine Krankheitswelle legt 1–2 Kräfte lahm, dafür zahlen Kunden Aufpreise.', rules: ['1–2 Kräfte fallen 5 Tage aus', 'Rechnungen +10 %'], goal: 'Kein Objekt fällt unter 50 % Zufriedenheit.', reward: '+200 € und Ruf +1,5 (sonst Ruf −1)' },
  SPITZE: { icon: '🍂', label: 'Saison-Spitze', plain: 'Der Saison-Höhepunkt: mehr Schmutz, Eilaufträge und knappe Stunden – dafür zahlen Kunden deutlich mehr.', rules: ['Chemie-Verbrauch ×1,2, Einsätze ca. 6 % länger', 'Rechnungen +15 %, Beschwerderisiko ×1,2', 'Eine Kraft fehlt 3 Tage (ab 3 Mitarbeitern)', 'Chemie-Obergrenze'], goal: 'Keine Beschwerde, unter dem Chemie-Limit, Ø Zufriedenheit ≥ 65 %', reward: '+450 € und Ruf +2,5 (bei Fehlschlag −150 € und Ruf −1,5)' },
  MATERIAL: { icon: '🧴', label: 'Materialsparwoche', plain: 'Lieferengpass: Chemie ist knapp, der Großkunde zahlt besser.', rules: ['Harte Chemie-Obergrenze', 'Rechnungen +8 %'], goal: 'Chemie-Verbrauch unter dem Limit bleiben.', reward: '+250 € (bei Überschreitung Vertragsstrafe 120 € und Ruf −0,5)' },
};
export const challengeOf = (s: Pick<GameData, 'challenge'>): ChallengeState => s.challenge ?? initialChallenge();
export const activeChallenge = (s: Pick<GameData, 'challenge'>): ChallengeRun | undefined => (s.challenge?.current?.status === 'RUN' ? s.challenge.current : undefined);
export interface ChMods { complaint: number; pay: number }
export function challengeMods(s: Pick<GameData, 'challenge'>): ChMods {
  const c = activeChallenge(s); if (!c) return { complaint: 1, pay: 1 };
  return c.id === 'SPITZE' ? { complaint: 1.2, pay: 1.15 } : c.id === 'PRUEFWELLE' ? { complaint: 1.5, pay: 1 } : c.id === 'PERSONALMANGEL' ? { complaint: 1, pay: 1.1 } : { complaint: 1, pay: 1.08 };
}
export function challengeNote(s: Pick<GameData, 'challenge'>, what: 'COMPLAINT' | 'CHEM', n = 1): void {
  const c = activeChallenge(s); if (!c) return; if (what === 'COMPLAINT') c.complaints += 1; else c.chem = Math.round((c.chem + n) * 100) / 100;
}
type Log = (t: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER', x: string) => void;
const pickId = (s: GameData): ChallengeId | null => {
  const m = s.mode?.id; const crew = s.employees.filter((e) => e.employmentType !== 'INHABER').length;
  const peak = ((s.day - 1) % 90) >= 30 && ((s.day - 1) % 90) < 60 && crew >= 1;
  const w: Record<ChallengeId, number> = { SPITZE: peak && s.contracts.length >= 2 ? 4 : 0, PRUEFWELLE: m === 'HYGIENE' ? 3 : 1, PERSONALMANGEL: crew >= 2 ? (m === 'TARIF' ? 3 : 1) : 0, MATERIAL: s.contracts.length >= 2 ? (m === 'KALTSTART' ? 3 : 1) : 0 };
  const ids = (Object.keys(w) as ChallengeId[]).filter((k) => w[k] > 0); if (!ids.length) return null;
  const tot = ids.reduce((a, k) => a + w[k], 0); let x = iso(`ch:pick:${s.day}`) * tot; for (const k of ids) { x -= w[k]; if (x <= 0) return k; } return ids[0];
};
export function challengeTick(s: GameData, stage: number, log: Log): void {
  if (s.gameOver) return; const C = (s.challenge ??= initialChallenge()); const cur = C.current;
  if (cur?.status === 'OFFER' && s.day > cur.offerUntil) { cur.status = 'SKIPPED'; C.history.push(cur); C.history = C.history.slice(-12); C.current = undefined; C.lastEnd = s.day; return; }
  if (cur?.status === 'RUN' && s.day > cur.end) { finish(s, C, cur, log); return; }
  if (!cur && stage >= 2 && s.day >= CH.from && s.day - C.lastEnd >= CH.gap && iso(`ch:${s.day}`) < CH.pOffer) {
    const id = pickId(s); if (!id) return;
    C.current = { id, start: 0, end: 0, offerUntil: s.day + CH.offerDays, status: 'OFFER', complaints: 0, chem: 0 };
    log('INFO', `${CHALLENGE_INFO[id].icon} Herausforderung angeboten: ${CHALLENGE_INFO[id].label} (Start-Seite).`);
  }
}
/** Annehmen: Frist 7 Tage; MATERIAL berechnet das Limit aus dem erwarteten Verbrauch (`litersFor` je Vertrag und Einsatz). */
export function acceptChallenge(s: GameData, litersFor: (c: ActiveContract) => number): { ok: boolean; message: string } {
  const cur = s.challenge?.current; if (!cur || cur.status !== 'OFFER') return { ok: false, message: 'Keine Herausforderung angeboten.' };
  cur.status = 'RUN'; cur.start = s.day; cur.end = s.day + CH.length - 1;
  if (cur.id === 'SPITZE') { const exp = s.contracts.filter((c) => !c.subcontractedToPartner).reduce((a, c) => a + c.offer.frequencyPerWeek * litersFor(c), 0); cur.cap = Math.max(0.5, Math.round(exp * 1.3 * 100) / 100);
    const crew = s.employees.filter((e) => e.employmentType !== 'INHABER' && !absentOf(e, s.day)).sort((a, b) => iso(`${a.id}:${s.day}:sick`) - iso(`${b.id}:${s.day}:sick`)); if (crew.length >= 3) { cur.sick = [crew[0].id]; crew[0].leaveFrom = s.day; crew[0].leaveUntil = s.day + 2; } }
  if (cur.id === 'MATERIAL') { const exp = s.contracts.filter((c) => !c.subcontractedToPartner).reduce((a, c) => a + c.offer.frequencyPerWeek * litersFor(c), 0); cur.cap = Math.max(0.4, Math.round(exp * 0.85 * 100) / 100); }
  if (cur.id === 'PERSONALMANGEL') {
    const crew = s.employees.filter((e) => e.employmentType !== 'INHABER' && !absentOf(e, s.day)).sort((a, b) => iso(`${a.id}:${s.day}:sick`) - iso(`${b.id}:${s.day}:sick`));
    const n = crew.length >= 5 ? 2 : 1; cur.sick = crew.slice(0, n).map((e) => e.id);
    for (const e of crew.slice(0, n)) { e.leaveFrom = s.day; e.leaveUntil = s.day + 4; }
  }
  const info = CHALLENGE_INFO[cur.id]; noteChronicle(s, 'NEUTRAL', `Herausforderung angenommen: ${info.label}.`, 0);
  return { ok: true, message: `${info.icon} ${info.label} läuft 7 Tage. Ziel: ${info.goal}${cur.cap ? ` (Limit ${cur.cap} L)` : ''}` };
}
export function skipChallenge(s: GameData): { ok: boolean; message: string } {
  const C = s.challenge; const cur = C?.current; if (!C || !cur || cur.status !== 'OFFER') return { ok: false, message: 'Keine Herausforderung angeboten.' };
  cur.status = 'SKIPPED'; C.history.push(cur); C.history = C.history.slice(-12); C.current = undefined; C.lastEnd = s.day; return { ok: true, message: 'Herausforderung übersprungen.' };
}
function finish(s: GameData, C: ChallengeState, cur: ChallengeRun, log: Log): void {
  const avg = s.contracts.length ? s.contracts.reduce((a, c) => a + c.satisfaction, 0) / s.contracts.length : 0;
  let ok = false; let reward = 0; let text = '';
  if (cur.id === 'PRUEFWELLE') { ok = cur.complaints === 0 && avg >= 70; if (ok) { reward = 350; s.reputation = Math.min(100, s.reputation + 2); } else s.reputation = Math.max(0, s.reputation - 1); text = ok ? 'Alle Prüfungen bestanden.' : `${cur.complaints} Beschwerde(n), Ø Zufriedenheit ${Math.round(avg)} %.`; }
  else if (cur.id === 'PERSONALMANGEL') { const low = s.contracts.filter((c) => c.satisfaction < 50).length; ok = low === 0 && s.contracts.length > 0; if (ok) { reward = 200; s.reputation = Math.min(100, s.reputation + 1.5); } else s.reputation = Math.max(0, s.reputation - 1); text = ok ? 'Plan trotz Ausfällen gehalten.' : `${low} Objekt(e) unter 50 % Zufriedenheit.`; }
  else if (cur.id === 'SPITZE') { ok = cur.complaints === 0 && cur.chem <= (cur.cap ?? Infinity) && avg >= 65; if (ok) { reward = 450; s.reputation = Math.min(100, s.reputation + 2.5); } else { spendArea(s, 150, 'EVENTS', 'Spitzenlast: Vertragsstrafen/Nacharbeit'); s.reputation = Math.max(0, s.reputation - 1.5); } text = ok ? 'Saison-Spitze ohne Ausfälle gemeistert.' : `${cur.complaints} Beschwerde(n), Chemie ${cur.chem.toFixed(1)}/${cur.cap ?? 0} L, Ø Zufriedenheit ${Math.round(avg)} %.`; }
  else { ok = cur.chem <= (cur.cap ?? Infinity); if (ok) reward = 250; else { spendArea(s, CH.penalty, 'EVENTS', 'Vertragsstrafe Materialsparwoche'); s.reputation = Math.max(0, s.reputation - 0.5); } text = `Verbrauch ${cur.chem.toFixed(2)} L von ${cur.cap ?? 0} L.`; }
  if (reward) { s.cash += reward; book(s, 'BONUS', reward, `Herausforderung: ${CHALLENGE_INFO[cur.id].label}`); }
  if (s.boss) s.boss.trust = Math.max(0, Math.min(100, s.boss.trust + (ok ? 3 : -3)));
  cur.status = ok ? 'WON' : 'LOST'; cur.result = text; cur.reward = reward; if (ok) C.won += 1; else C.lost += 1; C.history.push(cur); C.history = C.history.slice(-12); C.current = undefined; C.lastEnd = s.day;
  noteChronicle(s, ok ? 'GOOD' : 'BAD', `${CHALLENGE_INFO[cur.id].label}: ${ok ? 'gemeistert' : 'verfehlt'} – ${text}`, ok ? reward : -(cur.id === 'MATERIAL' ? CH.penalty : cur.id === 'SPITZE' ? 150 : 0));
  log(ok ? 'SUCCESS' : 'WARNING', `${CHALLENGE_INFO[cur.id].icon} ${CHALLENGE_INFO[cur.id].label}: ${ok ? `gemeistert (+${reward} €)` : 'verfehlt'} – ${text}`);
}
