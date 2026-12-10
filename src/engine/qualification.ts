import type { CertificateType } from '../types/game';
import type { SkillId } from '../types/game';

/** v1.31: Start-Qualifikation des Gründers – echte Start-Boni und Grenzen (wirken auf Werte, Zertifikate, Erfahrung, Ruf). */
export type QualId = 'MEISTER' | 'GESELLE' | 'OHNE';
export interface QualInfo { id: QualId; icon: string; label: string; short: string; certs: CertificateType[]; statBonus: number; repDelta: number; trustPriv: number; trustBiz: number; bidBonus: number; skills: string[]; xp: Partial<Record<SkillId, number>>; pros: string[]; cons: string[]; summary: string }

export const QUALS: Record<QualId, QualInfo> = {
  MEISTER: {
    id: 'MEISTER', icon: '🎓', label: 'Gebäudereinigermeister', short: 'Meister', certs: ['BASIS', 'GRUNDREINIGUNG', 'RKI', 'CHEMIE'], statBonus: 8, repDelta: 6, trustPriv: 2, trustBiz: 6, bidBonus: 0.03, skills: ['Unterhaltsreinigung', 'Grundreinigung', 'Glas & Rahmen', 'Bauschluss', 'Teppich/Polster', 'Chemie & pH', 'RKI-Hygiene', 'Spezialobjekte'], xp: { HYGIENE: 60, DEEP: 50, GLASS: 20 },
    summary: 'Hohe Startwerte, guter Ruf, Zugang zu anspruchsvollen Objekten.',
    pros: ['Zertifikate RKI + Chemie + Grundreinigung ab Tag 1 (Praxen & Spezialarbeiten annehmbar)', 'Alle Basiswerte +8, Hygiene/Tiefenreinigung mit Vorsprung', 'Ruf +6, Vertrauen Gewerbe +6, Privat +2 – Kunden vertrauen dem Meisterbetrieb', '+3 % Zuschlagschance bei Gewerbe-Angeboten und Ausschreibungen', 'Neulinge finden schneller in den Betrieb (Einarbeitung ×1,25)'],
    cons: ['Bei der Ausstattung kein Extra – das Startkapital bleibt gleich'],
  },
  GESELLE: {
    id: 'GESELLE', icon: '🧽', label: 'Geselle (Gebäudereiniger)', short: 'Geselle', certs: ['BASIS', 'GRUNDREINIGUNG'], statBonus: 0, repDelta: 0, trustPriv: 0, trustBiz: 2, bidBonus: 0, skills: ['Unterhaltsreinigung', 'Grundreinigung', 'Glas & Rahmen', 'Bauschluss', 'Teppich/Polster', 'Chemie & pH'], xp: { GLASS: 20 },
    summary: 'Solide Ausbildung: Unterhalts-, Grund-, Glas-, Bauschluss- und Teppichreinigung, sicher bei Chemie und pH.',
    pros: ['Unterhalts-, Grund-, Glas- & Rahmen-, Bauschluss- und Teppich-/Polsterreinigung ab Tag 1', 'Sicherer Umgang mit Chemie und pH-Werten', 'Gutes Vertrauen: Gewerbe +2'],
    cons: ['Kein RKI, keine Höhenarbeit bis zum Kurs', 'Praxis-/Spezialobjekte erst nach RKI-Kurs'],
  },
  OHNE: {
    id: 'OHNE', icon: '🧭', label: 'Quereinsteiger (ohne Ausbildung)', short: 'ohne Ausbildung', certs: ['BASIS'], statBonus: 0, repDelta: -4, trustPriv: -2, trustBiz: -6, bidBonus: 0, skills: ['Unterhaltsreinigung', 'Treppenhaus'], xp: {},
    summary: 'Harter Start: kaum Wissen, kleiner Ruf – alles wird über Kurse und Erfahrung erarbeitet.',
    pros: ['Flexibel und lernbereit – jede Erfahrung zählt von Anfang an', 'Zertifikate lassen sich später per Kurs nachholen'],
    cons: ['Chemiewissen −10, keine Grundreinigungs-Berechtigung', 'Ruf −4, Vertrauen Gewerbe −6 – Kunden sind misstrauischer', 'Kein RKI, keine Höhen-/Spezialaufträge bis zum Kurs'],
  },
};
export const qualOf = (setup: { qualification?: QualId; hasAusbildung?: boolean } | null | undefined): QualId => setup?.qualification ?? (setup?.hasAusbildung === false ? 'OHNE' : 'GESELLE');
