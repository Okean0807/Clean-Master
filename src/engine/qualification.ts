import type { CertificateType } from '../types/game';
import type { SkillId } from '../types/game';

/** v1.31: Start-Qualifikation des Gründers – echte Start-Boni und Grenzen (wirken auf Werte, Zertifikate, Erfahrung, Ruf). */
export type QualId = 'MEISTER' | 'GESELLE' | 'OHNE';
export interface QualInfo { id: QualId; icon: string; label: string; short: string; certs: CertificateType[]; statBonus: number; repDelta: number; xp: Partial<Record<SkillId, number>>; pros: string[]; cons: string[]; summary: string }

export const QUALS: Record<QualId, QualInfo> = {
  MEISTER: {
    id: 'MEISTER', icon: '🎓', label: 'Gebäudereinigermeister', short: 'Meister', certs: ['BASIS', 'GRUNDREINIGUNG', 'RKI', 'CHEMIE'], statBonus: 8, repDelta: 6, xp: { HYGIENE: 60, DEEP: 50, GLASS: 20 },
    summary: 'Hohe Startwerte, guter Ruf, Zugang zu anspruchsvollen Objekten.',
    pros: ['Zertifikate RKI + Chemie + Grundreinigung ab Tag 1 (Praxen & Spezialarbeiten annehmbar)', 'Alle Basiswerte +8, Hygiene/Tiefenreinigung mit Vorsprung', 'Ruf +6 – Kunden vertrauen dem Meisterbetrieb'],
    cons: ['Bei der Ausstattung kein Extra – das Startkapital bleibt gleich'],
  },
  GESELLE: {
    id: 'GESELLE', icon: '🧽', label: 'Geselle (Gebäudereiniger)', short: 'Geselle', certs: ['BASIS', 'GRUNDREINIGUNG'], statBonus: 0, repDelta: 0, xp: {},
    summary: 'Ausgewogener Standard-Start.',
    pros: ['Ausbildung: Basis + Grundreinigung, solides Chemiewissen', 'Normaler Ruf, keine Einschränkungen im Alltag'],
    cons: ['RKI-/Praxis-Aufträge erst nach einem RKI-Kurs möglich'],
  },
  OHNE: {
    id: 'OHNE', icon: '🧭', label: 'ohne Ausbildung (Quereinsteiger)', short: 'ohne Ausbildung', certs: ['BASIS'], statBonus: 0, repDelta: -4, xp: {},
    summary: 'Harter Start: kaum Wissen, kleiner Ruf – alles wird über Kurse und Erfahrung erarbeitet.',
    pros: ['Flexibel und lernbereit – jede Erfahrung zählt von Anfang an', 'Zertifikate lassen sich später per Kurs nachholen'],
    cons: ['Chemiewissen −10, keine Grundreinigungs-Berechtigung', 'Ruf −4 – Kunden sind misstrauischer', 'Kein RKI, keine Höhen-/Spezialaufträge bis zum Kurs'],
  },
};
export const qualOf = (setup: { qualification?: QualId; hasAusbildung?: boolean } | null | undefined): QualId => setup?.qualification ?? (setup?.hasAusbildung === false ? 'OHNE' : 'GESELLE');
