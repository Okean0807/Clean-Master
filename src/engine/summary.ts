/**
 * v1.26 Bilanz eines Vorlaufs (Schicht, Tag oder mehrere): Geld, Erfahrung & enthüllte Anlagen, Zustand der Objekte, Signale.
 * Reine Funktion `summarize(before, after)`, vergleicht zwei Spielzustände; das Journal ist die Geldquelle (Invariante: Summe = Kassenänderung).
 */
import type { GameData } from '../types/state';
import { LEDGER_CATS, tickOf } from './ledger';
import { SKILL_INFO, SKILLS, levelOf, mainSkillOf } from './skills';
import { seasonOf, SEASON_INFO } from './season';
import { COURSE_DEF_BY_ID } from '../data/catalogCourses';

export interface ShiftSummary {
  fromDay: number; toDay: number; shifts: number; title: string;
  cash: number; income: number; expense: number;
  /** v1.47: Heute in Rechnung gestellt (brutto), bezahlt (Kasse, Einnahmen aus Rechnungen/Sofort) und offene Forderungen (brutto) */
  billed?: number; paid?: number; open?: number; openCount?: number; topIn: { label: string; amount: number }[]; topOut: { label: string; amount: number }[];
  visits: { title: string; quality: number; employee: string; missed: number }[];
  xp: { name: string; text: string; helper?: boolean }[]; levelUps: string[]; revealed: string[];
  objects: { title: string; from: number; to: number; why?: string }[]; signals: string[];
}
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;
export function summarize(before: GameData, after: GameData, shifts = 1): ShiftSummary {
  const t0 = tickOf(before.day, before.shift); const ents = (after.ledger ?? []).filter((e) => e.tick >= t0 && e.cat !== 'OPENING');
  const inc = new Map<string, number>(); const out = new Map<string, number>(); let income = 0, expense = 0;
  for (const e of ents) { const l = LEDGER_CATS[e.cat]?.label ?? e.cat; if (e.amount >= 0) { income += e.amount; inc.set(l, (inc.get(l) ?? 0) + e.amount); } else { expense += -e.amount; out.set(l, (out.get(l) ?? 0) - e.amount); } }
  const paid = ents.filter((e) => e.amount > 0 && e.cat.startsWith('REV_')).reduce((a, e) => a + e.amount, 0);
  // v1.49: „in Rechnung gestellt“ = Zuwachs der offenen Forderungen + beglichene/gestrichene Alt-Forderungen (gleiche Quelle wie die Forderungsliste → Δ offen = gestellt − bezahlt geht immer auf)
  const gross = (i: { amountNet: number; vatAmount: number }) => i.amountNet + i.vatAmount; const key = (i: { id: string; amountNet: number; dueDay: number }) => `${i.id}|${i.amountNet}|${i.dueDay}`;
  const afterKeys = new Map<string, number>(); for (const i of after.invoices) afterKeys.set(key(i), (afterKeys.get(key(i)) ?? 0) + 1);
  let settledOld = 0; for (const i of before.invoices) { const k = key(i); const n = afterKeys.get(k) ?? 0; if (n > 0) afterKeys.set(k, n - 1); else settledOld += gross(i); }
  const openSum = after.invoices.reduce((a, i) => a + gross(i), 0); const openBefore = before.invoices.reduce((a, i) => a + gross(i), 0);
  const billed = Math.max(0, openSum - openBefore + settledOld);
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label, amount]) => ({ label, amount: Math.round(amount) }));
  const helpers = new Set<string>(); for (const v of after.shiftResults ?? []) { const lead = v.employeeName.replace(/ \+\d+$/, ''); for (const m of v.crew ?? []) if (m.name !== lead) helpers.add(m.name); } // v1.62.2: Helfer auf der Baustelle
  // v1.62.3: je Person die Profil-Kategorien der besuchten Aufträge (Lead und Helfer) – Anzeige nennt diese, nicht Nebenerträge (Logistik/Kommunikation)
  const profOf = new Map<string, Set<string>>(); for (const v of after.shiftResults ?? []) { const c = after.contracts.find((x) => x.id === v.contractId); if (!c) continue; const id = mainSkillOf(c.offer); const names = new Set<string>([v.employeeName.replace(/ \+\d+$/, ''), ...(v.crew ?? []).map((m) => m.name)]); for (const n of names) { const g = profOf.get(n) ?? new Set<string>(); g.add(id); profOf.set(n, g); } }
  const xpRows: { name: string; text: string; helper: boolean; sum: number }[] = []; const levelUps: string[] = []; const revealed: string[] = [];
  for (const e of after.employees) {
    const b = before.employees.find((x) => x.id === e.id); if (!b?.skills || !e.skills) continue;
    let sum = 0; let best: [number, string] = [0, '']; let prof: [number, string] = [0, ''];
    for (const id of SKILLS) { const d = (e.skills.xp[id] ?? 0) - (b.skills.xp[id] ?? 0); sum += d; if (d > best[0]) best = [d, SKILL_INFO[id].label]; if (d > prof[0] && profOf.get(e.name)?.has(id)) prof = [d, SKILL_INFO[id].label]; if (levelOf(e.skills.xp[id] ?? 0) > levelOf(b.skills.xp[id] ?? 0)) levelUps.push(`${e.id === 'founder' ? 'Du' : e.name}: ${SKILL_INFO[id].label} Stufe ${levelOf(e.skills.xp[id] ?? 0)}`); if (e.skills.seen.includes(id) && !b.skills.seen.includes(id)) revealed.push(`${e.id === 'founder' ? 'Du' : e.name}: Anlage bei ${SKILL_INFO[id].label}`); }
    if (sum > 0.5) xpRows.push({ name: e.id === 'founder' ? 'Du' : e.name, text: `+${Math.round(sum)} XP (${(prof[0] > 0 ? prof : best)[1]})`, helper: helpers.has(e.name), sum: sum + (helpers.has(e.name) ? 1000 : 0) });
  }
  // v1.62.3: Grund der Zufriedenheits-Änderung (aus dem letzten Einsatz) – lesbar statt nackter Zahl
  const whyOf = (id: string, delta: number): string => { const v = (after.shiftResults ?? []).find((x) => x.contractId === id); if (!v) return delta < 0 ? 'Kein Einsatz, Wartezeit/Preis wirken' : 'Entwicklung über die Zeit'; const bits = [`Qualität ${Math.round(v.quality)} %`]; if ((v.missedMinutes ?? 0) > 0) bits.push(`${Math.round(v.missedMinutes!)} min nicht geschafft`); if (v.rooms.some((r) => r.skipped)) bits.push('Räume übersprungen'); return bits.join(' · '); };
  const objects = after.contracts.map((c) => { const b = before.contracts.find((x) => x.id === c.id); return b && Math.abs(c.satisfaction - b.satisfaction) >= 2 ? { title: c.offer.title, from: Math.round(b.satisfaction), to: Math.round(c.satisfaction), why: whyOf(c.id, c.satisfaction - b.satisfaction) } : null; }).filter((x): x is { title: string; from: number; to: number; why: string } => !!x).sort((a, b) => (a.to - a.from) - (b.to - b.from)).slice(0, 5);
  const signals: string[] = []; const newEv = after.events.filter((e) => !before.events.some((x) => x.id === e.id));
  for (const e of newEv.slice(0, 3)) signals.push(`📣 ${e.title}`);
  for (const t of [...new Map([...(before.training ?? []), ...(after.training ?? [])].map((x) => [x.id, x] as const)).values()].filter((x) => x.startDay >= before.day && x.startDay < after.day).slice(0, 3)) { const e = after.employees.find((x) => x.id === t.empId); const cl = COURSE_DEF_BY_ID[t.courseId]; signals.push(`🎓 Kurs „${cl?.label ?? t.courseId}“ (${e?.id === 'founder' ? 'Du' : e?.name ?? '–'}) lief heute: Gebühr ${eur(t.cost)} ${t.paidDay !== undefined && t.paidDay < before.day ? `schon am Tag ${t.paidDay + 1} bezahlt` : 'bezahlt'}`); }
  const lowSat = after.contracts.filter((c) => c.satisfaction < 50).length; if (lowSat) signals.push(`⚠ ${lowSat} Objekt(e) unter 50 % Zufriedenheit`);
  const tired = after.employees.filter((e) => e.employmentType !== 'INHABER' && e.exhaustion >= 80).length; if (tired) signals.push(`😵 ${tired} Kraft/Kräfte stark erschöpft`);
  const frus = after.employees.filter((e) => (e.frustration ?? 0) >= 40 && e.employmentType !== 'INHABER').length; if (frus) signals.push(`😶 ${frus} Mitarbeitende unterfordert (Talent brach)`);
  const dueSoon = after.invoices.filter((i) => i.dueDay <= after.day + 1).length; if (dueSoon) signals.push(`💶 ${dueSoon} Zahlung(en) in Kürze fällig`);
  if (seasonOf(after.day) !== seasonOf(before.day)) signals.push(`${SEASON_INFO[seasonOf(after.day)].icon} Saisonwechsel: ${SEASON_INFO[seasonOf(after.day)].label}`);
  const ch = after.challenge?.current; if (ch?.status === 'RUN') signals.push(`🎯 Herausforderung läuft bis Tag ${ch.end}`);
  if (after.cash < 0) signals.push(`💸 Kasse im Minus (${eur(after.cash)})`);
  const shiftsLabel = shifts > 1 ? (shifts >= 21 ? 'Wochenbilanz' : shifts >= 3 ? 'Tagesbilanz' : 'Bilanz') : 'Schichtbilanz';
  return {
    fromDay: before.day, toDay: after.day, shifts, title: `${shiftsLabel} · Tag ${before.day + 1}${after.day - before.day > 1 ? `–${after.day}` : ''}`,
    cash: Math.round(income) - Math.round(expense), income: Math.round(income), expense: Math.round(expense), billed: Math.round(billed), paid: Math.round(paid), open: Math.round(openSum), openCount: after.invoices.length, topIn: top(inc), topOut: top(out),
    visits: (after.shiftResults ?? []).map((v) => ({ title: v.title, quality: Math.round(v.quality), employee: v.employeeName, missed: Math.round(v.missedMinutes ?? 0) })).slice(0, 6),
    xp: xpRows.sort((a, b) => b.sum - a.sum).slice(0, 6).map(({ name, text, helper }) => ({ name, text, helper })), levelUps: levelUps.slice(0, 4), revealed: revealed.slice(0, 4), objects, signals: signals.slice(0, 6),
  };
}
