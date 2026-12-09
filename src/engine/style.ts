/**
 * v1.26 Führungsstil: Karriere-Weggabelung (Beförderung / eigene Firma). Zwei Stile mit spürbaren Folgen
 * für Startbedingungen und laufende Ereignisse. Reine Daten, keine Abhängigkeiten.
 */
import type { GameData } from '../types/state';
export type StyleId = 'MARGE' | 'TEAM';
export interface StyleState { id: StyleId; since: number; /** Wo gewählt: Beförderung oder eigene Firma */ at: 'PROMOTION' | 'OWN' | 'START' }
export const STYLE_INFO: Record<StyleId, { icon: string; label: string; short: string; pros: string[]; cons: string[]; ownStart: string }> = {
  MARGE: { icon: '📈', label: 'Marge & Kostenkontrolle', short: 'Harte Zahlen, straffe Führung.', pros: ['Bereichsbudget +10 %', 'Eigene Firma: Startpaket +15 %', 'KPI-Bonus bei eingehaltenem Budget'], cons: ['Team-Moral sinkt leicht jede Woche', 'Unmut/Betriebsrats-Wunsch wächst 30 % schneller', 'Qualität −0,5'], ownStart: 'Startpaket +15 %, Team skeptisch (Moral −6)' },
  TEAM: { icon: '🤝', label: 'Team, Qualität & Loyalität', short: 'Menschen zuerst, Qualität vor Tempo.', pros: ['Moral und Treue wachsen jede Woche', 'Qualität +0,8', 'Unmut wächst 30 % langsamer', 'Eigene Firma: Ruf +2, Team Treue +8'], cons: ['Bereichsbudget −7 %', 'Eigene Firma: Startpaket −10 %'], ownStart: 'Startpaket −10 %, dafür Ruf +2 und treues Team' },
};
export interface StyleMods { budget: number; q: number; grievance: number; morale: number; loyalty: number; ownStart: number }
const NEUTRAL: StyleMods = { budget: 1, q: 0, grievance: 1, morale: 0, loyalty: 0, ownStart: 1 };
const MODS: Record<StyleId, StyleMods> = {
  MARGE: { budget: 1.1, q: -0.5, grievance: 1.3, morale: -0.8, loyalty: -0.2, ownStart: 1.15 },
  TEAM: { budget: 0.93, q: 0.8, grievance: 0.7, morale: 0.8, loyalty: 0.3, ownStart: 0.9 },
};
export const styleMods = (s: Partial<Pick<GameData, 'style'>>): StyleMods => (s.style ? MODS[s.style.id] ?? NEUTRAL : NEUTRAL);
