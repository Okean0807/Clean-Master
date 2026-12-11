import type { LanguageSkill } from '../types/game';

/** v1.37.1: lesbare Deutschkenntnisse statt Roh-Enum (Schlüssel = deutscher Text, übersetzt über i18n). */
export const LANG_DE: Record<LanguageSkill, string> = {
  C2_MUTTERSPRACHE: 'Deutsch: Muttersprache (C2)',
  B2_GUT: 'Deutsch: Gut (B2)',
  A2_BASIS: 'Deutsch: Basis (A2)',
  KAUM_DEUTSCH: 'Deutsch: Grundkenntnisse',
};
export const langLabel = (l: LanguageSkill | string, t: (de: string) => string): string => (LANG_DE as Record<string, string>)[l] ? t((LANG_DE as Record<string, string>)[l]) : t('Deutsch') + `: ${l}`;
