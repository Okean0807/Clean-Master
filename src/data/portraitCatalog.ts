// v1.71: Katalog der 48 illustrierten Porträts (public/assets/portraits/*.webp, Skript scripts/slicePortraits.py). Rein statische Daten.
export type PGender = 'M' | 'F';
export type PAge = 'young' | 'mid' | 'senior';
export type PortraitRoleTag = 'FOUNDER' | 'MEISTER' | 'TEAMLEITER' | 'FACHKRAFT' | 'AZUBI' | 'DISPO' | 'BUCHHALTUNG' | 'VERTRIEB' | 'KUNDE_MED' | 'KUNDE_BIZ' | 'KUNDE_HAUSVERWALTUNG' | 'KUNDE_IND' | 'KUNDE_GASTRO' | 'KUNDE_PRIVAT' | 'KUNDE_LUXUS';
export type OriginHint = 'de' | 'east' | 'med_tr' | 'intl';
export interface PortraitDef { id: string; src: string; gender: PGender; ageGroup: PAge; roleTags: readonly PortraitRoleTag[]; originHint: OriginHint; hasGlasses: boolean }
const P = (id: string, gender: PGender, ageGroup: PAge, roles: string, originHint: OriginHint, hasGlasses: boolean): PortraitDef => ({ id, src: `/assets/portraits/${id}.webp`, gender, ageGroup, roleTags: roles.split(' ') as PortraitRoleTag[], originHint, hasGlasses });
/** Reihenfolge = Zeile für Zeile der Sheets (4×3). */
export const PORTRAITS: readonly PortraitDef[] = [
  P('staff_m_01', 'M', 'senior', 'MEISTER FOUNDER TEAMLEITER', 'de', true),
  P('staff_m_02', 'M', 'mid', 'TEAMLEITER FOUNDER FACHKRAFT', 'de', false),
  P('staff_m_03', 'M', 'mid', 'FACHKRAFT TEAMLEITER', 'east', false),
  P('staff_m_04', 'M', 'mid', 'FACHKRAFT', 'med_tr', false),
  P('staff_m_05', 'M', 'mid', 'FACHKRAFT', 'de', false),
  P('staff_m_06', 'M', 'young', 'AZUBI', 'de', false),
  P('staff_m_07', 'M', 'mid', 'FACHKRAFT FOUNDER', 'med_tr', true),
  P('staff_m_08', 'M', 'mid', 'FACHKRAFT', 'intl', false),
  P('staff_m_09', 'M', 'young', 'AZUBI', 'de', false),
  P('staff_m_10', 'M', 'young', 'AZUBI FACHKRAFT', 'med_tr', false),
  P('staff_m_11', 'M', 'young', 'AZUBI', 'east', true),
  P('staff_m_12', 'M', 'senior', 'FACHKRAFT MEISTER', 'east', false),
  P('staff_f_01', 'F', 'senior', 'TEAMLEITER MEISTER FOUNDER', 'de', true),
  P('staff_f_02', 'F', 'mid', 'FACHKRAFT TEAMLEITER FOUNDER', 'de', false),
  P('staff_f_03', 'F', 'senior', 'FACHKRAFT TEAMLEITER', 'east', false),
  P('staff_f_04', 'F', 'senior', 'FACHKRAFT MEISTER', 'east', false),
  P('staff_f_05', 'F', 'young', 'AZUBI FACHKRAFT', 'de', false),
  P('staff_f_06', 'F', 'mid', 'FACHKRAFT FOUNDER', 'med_tr', false),
  P('staff_f_07', 'F', 'mid', 'FACHKRAFT TEAMLEITER', 'de', true),
  P('staff_f_08', 'F', 'young', 'AZUBI FACHKRAFT', 'intl', false),
  P('staff_f_09', 'F', 'young', 'AZUBI', 'de', false),
  P('staff_f_10', 'F', 'mid', 'FACHKRAFT', 'med_tr', false),
  P('staff_f_11', 'F', 'mid', 'FACHKRAFT TEAMLEITER', 'intl', true),
  P('staff_f_12', 'F', 'mid', 'FACHKRAFT FOUNDER', 'de', false),
  P('client_m_01', 'M', 'mid', 'DISPO', 'de', true),
  P('client_m_02', 'M', 'mid', 'BUCHHALTUNG KUNDE_BIZ', 'de', true),
  P('client_m_03', 'M', 'mid', 'KUNDE_MED', 'de', false),
  P('client_m_04', 'M', 'mid', 'KUNDE_MED', 'intl', true),
  P('client_m_05', 'M', 'mid', 'VERTRIEB KUNDE_BIZ FOUNDER', 'de', false),
  P('client_m_06', 'M', 'senior', 'KUNDE_LUXUS KUNDE_HAUSVERWALTUNG KUNDE_BIZ', 'de', false),
  P('client_m_07', 'M', 'mid', 'KUNDE_IND', 'de', false),
  P('client_m_08', 'M', 'mid', 'VERTRIEB KUNDE_GASTRO KUNDE_BIZ', 'de', false),
  P('client_m_09', 'M', 'senior', 'KUNDE_PRIVAT', 'de', false),
  P('client_m_10', 'M', 'young', 'KUNDE_PRIVAT', 'de', false),
  P('client_m_11', 'M', 'mid', 'KUNDE_GASTRO', 'med_tr', false),
  P('client_m_12', 'M', 'senior', 'KUNDE_HAUSVERWALTUNG KUNDE_PRIVAT', 'de', true),
  P('client_f_01', 'F', 'mid', 'DISPO', 'de', true),
  P('client_f_02', 'F', 'mid', 'BUCHHALTUNG KUNDE_BIZ VERTRIEB', 'de', true),
  P('client_f_03', 'F', 'mid', 'KUNDE_MED', 'intl', true),
  P('client_f_04', 'F', 'mid', 'KUNDE_MED', 'de', false),
  P('client_f_05', 'F', 'mid', 'BUCHHALTUNG VERTRIEB KUNDE_BIZ FOUNDER', 'de', false),
  P('client_f_06', 'F', 'senior', 'KUNDE_HAUSVERWALTUNG KUNDE_LUXUS', 'de', false),
  P('client_f_07', 'F', 'mid', 'KUNDE_PRIVAT KUNDE_GASTRO', 'de', false),
  P('client_f_08', 'F', 'mid', 'VERTRIEB KUNDE_BIZ', 'med_tr', false),
  P('client_f_09', 'F', 'senior', 'KUNDE_PRIVAT', 'de', false),
  P('client_f_10', 'F', 'mid', 'KUNDE_PRIVAT', 'de', false),
  P('client_f_11', 'F', 'mid', 'KUNDE_LUXUS KUNDE_HAUSVERWALTUNG', 'med_tr', false),
  P('client_f_12', 'F', 'mid', 'KUNDE_GASTRO KUNDE_PRIVAT', 'med_tr', false),
];
export const PORTRAIT_BY_ID: Readonly<Record<string, PortraitDef>> = Object.fromEntries(PORTRAITS.map((p) => [p.id, p]));
