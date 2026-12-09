/**
 * v1.26 Chronik & Rückblick („Geschichte eines Erfolgs / eines Scheiterns“): wichtige Entscheidungen werden mit Ton/Wirkung
 * in `GameData.chronicle` vermerkt; `buildRetro` verdichtet Journal, Team, Entscheidungen und Szenario zu einem lebendigen Rückblick.
 * Rein, mutiert nichts.
 */
import type { GameData } from '../types/state';
import { LEDGER_CATS } from './ledger';
import { SKILL_INFO, SKILLS, skillLevel, specsOf } from './skills';
import { lifeOf } from './clientLife';

export interface ChronicleEntry { day: number; tone: 'GOOD' | 'BAD' | 'RISK' | 'NEUTRAL'; text: string; impact: number }
export const CHRONICLE_MAX = 80;
export function noteChronicle(s: Pick<GameData, 'chronicle' | 'day'>, tone: ChronicleEntry['tone'], text: string, impact = 0): void {
  const list = (s.chronicle ??= []); if (list.some((x) => x.day === s.day && x.text === text)) return;
  list.push({ day: s.day, tone, text, impact: Math.round(impact) }); if (list.length > CHRONICLE_MAX) list.splice(0, list.length - CHRONICLE_MAX);
}
const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

export interface RetroPillar { name: string; text: string; score: number }
export interface Retro {
  kind: 'ERFOLG' | 'NIEDERLAGE' | 'ZWISCHENBILANZ'; title: string; days: number;
  income: { label: string; icon: string; amount: number; share: number }[]; costs: { label: string; icon: string; amount: number }[];
  pillars: RetroPillar[]; risks: ChronicleEntry[]; highlights: ChronicleEntry[]; lessons: string[]; story: string[];
}
export function buildRetro(s: GameData): Retro {
  const mode = s.mode; const lost = (mode?.status === 'LOST') || (!!s.gameOver && !s.sold); const won = mode?.status === 'WON' || !!s.sold || !!s.career?.final;
  const kind: Retro['kind'] = lost ? 'NIEDERLAGE' : won ? 'ERFOLG' : 'ZWISCHENBILANZ';
  const sums = new Map<string, number>(); for (const e of s.ledger ?? []) sums.set(e.cat, (sums.get(e.cat) ?? 0) + e.amount);
  const inc = [...sums.entries()].filter(([c, v]) => LEDGER_CATS[c as keyof typeof LEDGER_CATS]?.income && v > 0 && c !== 'VAT_IN').sort((a, b) => b[1] - a[1]);
  const incTotal = inc.reduce((a, [, v]) => a + v, 0) || 1;
  const income = inc.slice(0, 3).map(([c, v]) => ({ label: LEDGER_CATS[c as keyof typeof LEDGER_CATS].label, icon: LEDGER_CATS[c as keyof typeof LEDGER_CATS].icon, amount: Math.round(v), share: Math.round((v / incTotal) * 100) }));
  const costs = [...sums.entries()].filter(([c, v]) => !LEDGER_CATS[c as keyof typeof LEDGER_CATS]?.income && v < 0 && c !== 'VAT_PAY' && c !== 'DRAW').sort((a, b) => a[1] - b[1]).slice(0, 3).map(([c, v]) => ({ label: LEDGER_CATS[c as keyof typeof LEDGER_CATS].label, icon: LEDGER_CATS[c as keyof typeof LEDGER_CATS].icon, amount: Math.round(-v) }));
  const crew = s.employees.filter((e) => e.employmentType !== 'INHABER');
  const pillars: RetroPillar[] = crew.map((e) => {
    const lv = SKILLS.reduce((a, id) => a + skillLevel(e, id), 0); const sp = specsOf(e);
    const score = e.shiftsWorked * 1.2 + lv * 6 + e.loyalty / 4 + e.morale / 6 - (e.grievance ?? 0) * 2;
    const bits = [`${e.shiftsWorked} Schichten`, sp.length ? `Spezialist/in ${SKILL_INFO[sp[0]].label}` : lv ? `Fachstufen Σ${lv}` : '', `Treue ${Math.round(e.loyalty)} %`, e.bloomed ? `blühte ${e.bloomed}× im Talentfeld auf` : ''].filter(Boolean);
    return { name: e.name, text: bits.join(' · '), score: Math.round(score) };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
  const ch = s.chronicle ?? [];
  const risks = [...ch.filter((x) => x.tone === 'RISK' || x.tone === 'BAD')].sort((a, b) => (b.tone === 'BAD' ? 2 : 1) * (Math.abs(b.impact) + 50) - (a.tone === 'BAD' ? 2 : 1) * (Math.abs(a.impact) + 50) || b.day - a.day).slice(0, 3);
  const highlights = [...ch.filter((x) => x.tone === 'GOOD')].sort((a, b) => (b.impact - a.impact) || b.day - a.day).slice(0, 3);
  const L = lifeOf(s); const lessons: string[] = [];
  if (L.lost > 0) lessons.push(`${L.lost} Kunde(n) haben gekündigt – Mahnungen früher beantworten und Qualität nachbessern.`);
  if (L.kept + L.expanded > 0) lessons.push(`${L.expanded} Erweiterung(en) und ${L.kept} gesicherte Kunden zeigen: Zufriedenheit zahlt sich aus.`);
  if (L.urgentDone + L.urgentFail > 0) lessons.push(`Eilaufträge: ${L.urgentDone} angenommen, ${L.urgentFail} abgelehnt – schnelles Geld gegen Planungsruhe.`);
  const idle = crew.filter((e) => (e.frustration ?? 0) >= 40).length; if (idle) lessons.push(`${idle} Mitarbeitende waren unterfordert – Talente im passenden Auftrag einsetzen.`);
  if (s.challenge && (s.challenge.won + s.challenge.lost) > 0) lessons.push(`Herausforderungen: ${s.challenge.won} gemeistert, ${s.challenge.lost} verfehlt.`);
  if (s.style) lessons.push(s.style.id === 'MARGE' ? 'Der Marge-Kurs brachte Budget und Startkapital, kostete aber Teamstimmung.' : 'Der Team-Kurs brachte Qualität und Treue, dafür weniger Budget/Startkapital.');
  if (!lessons.length) lessons.push('Noch wenig Daten – weiter spielen, dann wird der Rückblick konkreter.');
  const days = s.day; const top = income[0]; const star = pillars[0];
  const story: string[] = [];
  const head = kind === 'ERFOLG' ? `Nach ${days} Tagen steht ${s.sold ? 'der Verkauf' : s.career?.final ? 'die Karriere' : 'das Ziel'} als Erfolg fest.` : kind === 'NIEDERLAGE' ? `Nach ${days} Tagen endete der Lauf: ${s.gameOver ?? mode?.reason ?? 'Niederlage'}.` : `Zwischenbilanz nach ${days} Tagen: ${s.contracts.length} Objekte, ${crew.length} Mitarbeitende, Ruf ${Math.round(s.reputation)} %, Kasse ${eur(s.cash)}.`;
  story.push(head);
  if (top) story.push(`Das Geld kam vor allem aus „${top.label}“ (${top.share} % der Einnahmen, ${eur(top.amount)})${income[1] ? ` und „${income[1].label}“ (${income[1].share} %)` : ''}.`);
  if (costs[0]) story.push(`Die größte Kostenlast war „${costs[0].label}“ (${eur(costs[0].amount)}).`);
  if (star) story.push(`Als Stütze des Betriebs erwies sich ${star.name} (${star.text}).`);
  if (risks[0]) story.push(`Die riskanteste Entscheidung: ${risks[0].text} (Tag ${risks[0].day}).`);
  if (highlights[0]) story.push(`Ein Glanzpunkt: ${highlights[0].text} (Tag ${highlights[0].day}).`);
  const title = kind === 'ERFOLG' ? '📖 Geschichte eines Erfolgs' : kind === 'NIEDERLAGE' ? '📖 Geschichte eines Scheiterns' : '📖 Zwischenbilanz';
  return { kind, title, days, income, costs, pillars, risks, highlights, lessons, story };
}
