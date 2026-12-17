/**
 * v1.20 Karriere: Gehaltswunsch/-erhöhung aus Erfahrung und Anlagen, Positionswechsel (Rollen).
 * Jede Änderung steht in der Vertragshistorie des Mitarbeiters und (Verwaltungsgebühr) im Journal (Kategorie HR, Journal = Kasse).
 */
import type { Employee, StaffRole } from '../types/game';
import type { GameData } from '../types/state';
import { book } from './ledger';
import { postMessage } from './commsCore';
import { MINIJOB_LIMIT } from './tenderEngine';
import { ensureSkills, skillLevel, skillPremium, SKILLS, SKILL_INFO } from './skills';
import { clamp, type Rng } from './rng';
import { spendArea, areaCheck } from './spend';

export const CAREER = { raiseMin: 0.6, wishCooldown: 45, wishWait: 14, raiseFee: 20, roleFee: 60, minShifts: 30 };
export const ROLE_INFO: Record<StaffRole, { icon: string; label: string; premium: number; plain: string; effects: string[] }> = {
  SENIOR: { icon: '🎓', label: 'Senior-Schichtführer/in & Mentor/in', premium: 0.8, plain: 'Leitet neue Kolleginnen und Kollegen an.', effects: ['Neulinge (< 25 Schichten) machen weniger Fehler (Qualität +1,5, Kreuzkontamination −15 %)'] },
  QUALITY: { icon: '🔍', label: 'Qualitäts- & Einkaufsspezialist/in', premium: 0.9, plain: 'Prüft Ergebnisse und Material.', effects: ['Beschwerde-Chance −15 % im ganzen Betrieb'] },
  FOREMAN: { icon: '🧭', label: 'Brigadier/in · Stellv. Objektleitung', premium: 1.4, plain: 'Koordiniert Schichten und entlastet die Leitung.', effects: ['Gründer ermüdet 10 % langsamer', 'Objektleiter: +1 Wochen-KPI „Stellvertretung“', 'Führt gemeinsame Einsätze: Team −2 % Zeit, Qualität +0,8; Neulinge lernen 15 % schneller'] },
  MANAGER: { icon: '🏢', label: 'Objektleiter/in', premium: 2.2, plain: 'Verantwortet die Objekte und entlastet die Verwaltung.', effects: ['Beschwerde-Chance −8 % im Betrieb (−12 % zusätzlich bei eigenen Einsätzen)', 'Lohnabrechnung je Kopf ab dem 4. Mitarbeiter −40 % (weniger Verwaltungsaufwand)', 'Führt wie ein Vorarbeiter'] },
};
export const ROLE_LIST = Object.keys(ROLE_INFO) as StaffRole[];

const logTo = (e: Employee, day: number, text: string) => { e.contractLog = [...(e.contractLog ?? []), { day, text }].slice(-8); };
const eur2 = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;
/** Offene Differenz (€/h) zwischen Fachprämie aus Erfahrung und eingepreister Prämie. */
export const wageGap = (e: Employee): number => (e.skills ? Math.round((skillPremium(e.skills) - e.skills.paid) * 20) / 20 : 0);
export const raiseDue = (e: Employee): boolean => e.employmentType !== 'INHABER' && wageGap(e) >= CAREER.raiseMin;

export function raiseCheck(s: GameData, e: Employee, amount: number): string | null {
  if (e.employmentType === 'INHABER') return 'Der Inhaber zahlt sich keinen Stundenlohn.';
  if (!(amount >= 0.1) || amount > 3) return 'Erhöhung zwischen 0,10 und 3,00 €/h wählen.';
  if (s.cash < CAREER.raiseFee) return `Kasse reicht nicht (${CAREER.raiseFee} € Verwaltungsgebühr).`;
  if (e.employmentType === 'MINIJOB' && e.monthlyEarningsGross * ((e.hourlyGross + amount) / Math.max(1, e.hourlyGross)) > MINIJOB_LIMIT) return `Minijob-Grenze (${MINIJOB_LIMIT} €) würde überschritten – erst auf Teilzeit umstellen.`;
  return null;
}
/** Gehaltserhöhung (Standard: offene Fachprämie). Treue/Moral steigen, Wunsch erledigt. */
export function giveRaise(s: GameData, id: string, amount?: number): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === id); if (!e) return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  const sk = ensureSkills(e); const gap = wageGap(e); const a = Math.round((amount ?? gap) * 20) / 20;
  const err = raiseCheck(s, e, a) ?? areaCheck(s, CAREER.raiseFee); if (err) return { ok: false, message: err };
  e.hourlyGross = Math.round((e.hourlyGross + a) * 100) / 100; sk.paid = skillPremium(sk);
  const gen = a > gap + 0.2; e.loyalty = clamp(e.loyalty + (gen ? 10 : 6), 0, 100); e.morale = clamp(e.morale + 4, 0, 100); e.raiseWish = undefined; e.lastRaiseDay = s.day;
  spendArea(s, CAREER.raiseFee, 'HR', `Vertragsänderung ${e.name}: +${eur2(a)}/h`);
  logTo(e, s.day, `Lohn +${eur2(a)}/h → ${eur2(e.hourlyGross)}/h (Erfahrung)`);
  return { ok: true, message: `${e.name}: +${eur2(a)}/h (jetzt ${eur2(e.hourlyGross)}/h), Treue +${gen ? 10 : 6}. Vertragsänderung ${CAREER.raiseFee} €.` };
}

/** Voraussetzungen je Rolle (leer = erfüllt). Verlangt wird eine erkannte Anlage im Profilbereich und Spezialisierung. */
export function roleReqs(e: Employee, role: StaffRole, s0?: Pick<GameData, 'employees'>): string[] {
  const out: string[] = []; const sk = e.skills; const seen = (id: (typeof SKILLS)[number]) => !!sk?.seen.includes(id);
  if (e.employmentType === 'INHABER') return ['Nur für Angestellte.'];
  if (e.employmentType === 'MINIJOB') out.push('Nicht als Minijob (Stunden/Grenze) – erst Teilzeit/Vollzeit.');
  const needShifts = role === 'MANAGER' ? 120 : role === 'FOREMAN' ? 60 : CAREER.minShifts;
  if (e.shiftsWorked < needShifts) out.push(`Mindestens ${needShifts} Schichten (${e.shiftsWorked}).`);
  const L = (id: (typeof SKILLS)[number]) => skillLevel(e, id);
  if (role === 'SENIOR' && (L('COMM') < 3 || !seen('COMM'))) out.push(`${SKILL_INFO.COMM.label} Stufe 3 mit erkannter Anlage.`);
  if (role === 'QUALITY' && !(['HYGIENE', 'DEEP', 'LOGISTICS'] as const).some((id) => L(id) >= 3 && seen(id))) out.push('Hygiene, Grundreinigung oder Logistik auf Stufe 3 mit erkannter Anlage.');
  if (role === 'FOREMAN') { if (L('COMM') < 3 || !seen('COMM')) out.push('Kommunikation Stufe 3 mit erkannter Anlage.'); if (L('LOGISTICS') < 2) out.push('Logistik mindestens Stufe 2.'); if (e.loyalty < 55) out.push(`Treue ≥ 55 % (${Math.round(e.loyalty)} %).`); }
  if (role === 'MANAGER') {
    if (e.role !== 'FOREMAN') out.push('Erst Vorarbeiter (Stufe davor).');
    if (e.employmentType !== 'VOLLZEIT') out.push('Nur in Vollzeit.');
    if (L('COMM') < 3 || !seen('COMM')) out.push('Kommunikation Stufe 3 mit erkannter Anlage.');
    if (L('LOGISTICS') < 3) out.push('Logistik mindestens Stufe 3.');
    if (e.loyalty < 60) out.push(`Treue ≥ 60 % (${Math.round(e.loyalty)} %).`);
    if (s0 && s0.employees.filter((x) => x.role === 'MANAGER' && x.id !== e.id).length >= 2) out.push('Höchstens 2 Objektleiter.');
  }
  return out;
}
/** Position wechseln (null = Rolle abgeben). Lohn passt sich um die Rollenprämie an. */
export function changeRole(s: GameData, id: string, role: StaffRole | null): { ok: boolean; message: string } {
  const e = s.employees.find((x) => x.id === id); if (!e) return { ok: false, message: 'Mitarbeiter nicht gefunden.' };
  if (role === e.role || (role === null && !e.role)) return { ok: false, message: 'Keine Änderung.' };
  if (role) { const req = roleReqs(e, role, s); if (req.length) return { ok: false, message: `Noch nicht möglich: ${req[0]}` }; }
  if (s.cash < CAREER.roleFee) return { ok: false, message: `Kasse reicht nicht (${CAREER.roleFee} € Vertragsänderung).` };
  { const ae = areaCheck(s, CAREER.roleFee); if (ae) return { ok: false, message: ae }; }
  const delta = (role ? ROLE_INFO[role].premium : 0) - (e.role ? ROLE_INFO[e.role].premium : 0);
  if (delta > 0 && e.employmentType === 'MINIJOB') return { ok: false, message: 'Minijob-Grenze – erst Teilzeit/Vollzeit.' };
  const old = e.role; e.role = role ?? undefined; e.hourlyGross = Math.round(Math.max(0, e.hourlyGross + delta) * 100) / 100;
  if (role) { e.loyalty = clamp(e.loyalty + 8, 0, 100); e.morale = clamp(e.morale + 6, 0, 100); }
  spendArea(s, CAREER.roleFee, 'HR', `Positionswechsel ${e.name}: ${role ? ROLE_INFO[role].label : 'Rolle abgegeben'}`);
  logTo(e, s.day, `${role ? `Neue Position: ${ROLE_INFO[role].label}` : `Position „${old ? ROLE_INFO[old].label : ''}“ abgegeben`}${delta ? ` (Lohn ${delta > 0 ? '+' : '−'}${eur2(Math.abs(delta))}/h)` : ''}`);
  return { ok: true, message: role ? `${e.name} ist jetzt ${ROLE_INFO[role].label}${delta ? ` (+${eur2(delta)}/h)` : ''}. Vertragsänderung ${CAREER.roleFee} €.` : `${e.name} gibt die Position ab.` };
}

/** Täglich: Gehaltswunsch melden bzw. nach 14 Tagen Schweigen Folgen (Treue/Moral, Unmut für den Betriebsrat). */
export function careerTick(s: GameData, r: Rng): void {
  for (const e of s.employees) {
    if (e.employmentType === 'INHABER' || !e.skills) continue;
    if (e.raiseWish) {
      if (wageGap(e) < CAREER.raiseMin / 2) e.raiseWish = undefined;
      else if (s.day - e.raiseWish.day >= CAREER.wishWait) { e.loyalty = clamp(e.loyalty - 6, 0, 100); e.morale = clamp(e.morale - 5, 0, 100); e.grievance = (e.grievance ?? 0) + 2; e.raiseWish = undefined; e.lastRaiseDay = s.day; s.log = [{ day: s.day, type: 'WARNING' as const, text: `💶 ${e.name} wartet vergeblich auf eine Gehaltserhöhung (Treue −6, Moral −5).` }, ...s.log].slice(0, 200); }
      continue;
    }
    if (raiseDue(e) && s.day - (e.lastRaiseDay ?? -99) >= CAREER.wishCooldown && s.day >= 10) {
      e.raiseWish = { day: s.day, to: Math.round((e.hourlyGross + wageGap(e)) * 100) / 100 };
      postMessage(s, r, { channel: 'TEAM', kind: 'CHAT', icon: '💶', from: e.name, title: 'Gehaltswunsch', text: `„Ich habe viel dazugelernt. Könnten wir über ${eur2(e.raiseWish.to)}/h sprechen?“ (Personal-Tab, ${CAREER.wishWait} Tage Zeit)`, actions: [] });
    }
  }
}
