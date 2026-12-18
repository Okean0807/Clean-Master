/**
 * v1.58 Szenarien (Quests): 4 thematische Läufe mit Startlage, Zielen und Frist. Reine Daten – Auswertung in `engine/questEngine.ts`.
 * Klassik (Endlos) bleibt Standard und hat keinen `quest`-Zustand → Bot/Fuzz unberührt.
 * Nicht zu verwechseln mit `engine/scenarios.ts` (Startkapital-Szenarien des Gründungsassistenten).
 */
export type QuestId = 'SANIERUNG' | 'RKI_PIONIER' | 'GLAS_PROFI' | 'AUSBILDER';
export type QuestStatus = 'RUNNING' | 'WON' | 'LOST';
export interface QuestGoalDef { id: string; label: string; target: number; unit: 'eur' | 'stars' | 'pct' | 'n' }
export interface QuestStart { cash?: number; debt?: number; reputation?: number; carCondition?: number; capitalTier?: 'SPARER' | 'MITTELWEG' | 'KREDIT'; spec?: string; text: string[] }
export interface QuestDef { id: QuestId; icon: string; title: string; story: string; days: number; start: QuestStart; goals: QuestGoalDef[]; points: number; /** v1.58.1: Tipps für den Weg zum Ziel (Wizard + Heute-Karte) */ hints?: string[] }
/** Laufender Zustand (optional im Spielstand). `mq/mn` = gleitender Qualitätsschnitt der Nischen-Einsätze, `niche` = Nischenumsatz. */
export interface QuestState { id: QuestId; startDay: number; deadline: number; status: QuestStatus; endDay?: number; reason?: string; acknowledged?: boolean; mq?: number; mn?: number; niche?: number; best?: Record<string, number> }

export const QUESTS: Record<QuestId, QuestDef> = {
  SANIERUNG: {
    id: 'SANIERUNG', icon: '🛠', title: 'Sanierungsfall Familienbetrieb', days: 270, points: 3,
    story: 'Der Familienbetrieb hat Schulden, einen klapprigen Wagen und einen schlechten Ruf. Er sinkt weiter. Rette die Firma.',
    start: { cash: 2800, debt: 8000, reputation: 38, carCondition: 38, text: ['Darlehen 8.000 €, Kasse 2.800 € (Sondertilgung unter Büro → Finanzen)', 'Altfahrzeug Zustand 38 %', 'Ruf fällt: Start bei ≈ 2,5 ★ mit Beschwerdelast'] },
    goals: [
      { id: 'debt', label: 'Darlehen vollständig getilgt', target: 0, unit: 'eur' },
      { id: 'stars', label: 'Privat-Ruf mindestens', target: 3.5, unit: 'stars' },
      { id: 'cash', label: 'Kasse mindestens', target: 2000, unit: 'eur' },
    ],
  },
  RKI_PIONIER: {
    id: 'RKI_PIONIER', icon: '🩺', title: 'RKI-Hygiene-Pionier', days: 240, points: 3,
    story: 'Du willst der Hygiene-Spezialist der Region werden: Praxen, MVZ und Pflege – strenge Standards, hohe Preise.',
    start: { capitalTier: 'MITTELWEG', spec: 'MEDIZIN', text: ['Spezialisierung „Medizin, RKI & Reinraum“ vorgewählt', 'Normales Startkapital (Mittelweg)', '240 Tage Zeit'] },
    goals: [
      { id: 'spec', label: 'Spezialisierung Medizin/RKI auf Stufe', target: 2, unit: 'n' },
      { id: 'contracts', label: 'Aktive Medizin-/RKI-Verträge', target: 4, unit: 'n' },
      { id: 'quality', label: 'Ø Qualität der Medizin-Einsätze', target: 82, unit: 'pct' },
    ],
  },
  GLAS_PROFI: {
    id: 'GLAS_PROFI', icon: '🪟', title: 'Glas-, Fassaden- & Solar-Profi', days: 270, points: 3,
    story: 'Höhe, Glas und Photovoltaik: baue die Nische mit Osmose-Technik, Höhenschein und Fassadenaufträgen auf.',
    start: { capitalTier: 'MITTELWEG', spec: 'GLAS_FASSADE', text: ['Spezialisierung „Glas, Fassade & Solar“ vorgewählt', 'Normales Startkapital (Mittelweg)', '270 Tage Zeit'] },
    goals: [
      { id: 'spec', label: 'Spezialisierung Glas/Fassade/Solar auf Stufe', target: 2, unit: 'n' },
      { id: 'osmose', label: 'Osmose-System angeschafft', target: 1, unit: 'n' },
      { id: 'cert', label: 'Mitarbeitende mit IPAF/PSAgA', target: 1, unit: 'n' },
      { id: 'niche', label: 'Umsatz in der Nische', target: 25000, unit: 'eur' },
    ],
  },
  AUSBILDER: {
    id: 'AUSBILDER', icon: '🎓', title: 'Vom Einzelkämpfer zum Ausbildungsbetrieb', days: 420, points: 4,
    hints: ['Stützpunkt: braucht eine Leitung – Meister-Inhaber oder Objektleiter. Weg: Kurs „Vorarbeiter“ (5 Tage) → Kurs „Objektleiter“ (10 Tage) für eine Fachkraft, dann Büro → Verwaltung → Filialen.', 'Azubi: Ausbilder nötig (Meistertitel oder AdA-Schein), Suche unter Mitarbeiter → Ausbildung.'],
    story: 'Du startest allein mit sehr wenig Geld. In gut einem Jahr soll daraus ein Ausbildungsbetrieb mit Team und Stützpunkt werden.',
    start: { capitalTier: 'SPARER', cash: 4500, text: ['Sehr knappes Startkapital: 4.500 €', 'Keine Schulden', '420 Tage Zeit'] },
    goals: [
      { id: 'staff', label: 'Mitarbeitende (ohne Inhaber)', target: 4, unit: 'n' },
      { id: 'branch', label: 'Stützpunkt/Filiale geöffnet', target: 1, unit: 'n' },
      { id: 'azubi', label: 'Ausbildungsbetrieb (Azubi im Team)', target: 1, unit: 'n' },
      { id: 'value', label: 'Unternehmenswert mindestens', target: 45000, unit: 'eur' },
    ],
  },
};
export const QUEST_ORDER: QuestId[] = ['SANIERUNG', 'RKI_PIONIER', 'GLAS_PROFI', 'AUSBILDER'];
