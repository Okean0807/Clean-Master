import { useSettingsStore } from '../store/useSettingsStore';
import { EN } from './en';
import { RU } from './ru';

/** v1.35: schlanke Mehrsprachigkeit. Deutsch ist der Schlüssel (Quelltext) – ohne Eintrag bleibt der deutsche Text stehen. */
export type Lang = 'de' | 'ru' | 'en';
export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' }, { id: 'ru', label: 'Русский', flag: '🇷🇺' }, { id: 'en', label: 'English', flag: '🇬🇧' },
];
const DICT: Record<Lang, Record<string, string>> = { de: {}, ru: RU, en: EN };
export const isLang = (x: unknown): x is Lang => x === 'de' || x === 'ru' || x === 'en';

/** Übersetzt einen deutschen Text; `{name}`-Platzhalter werden ersetzt. */
export function translate(lang: Lang, de: string, vars?: Record<string, string | number>): string {
  let out = DICT[lang]?.[de] ?? de;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
export const currentLang = (): Lang => { const l = useSettingsStore.getState().lang; return isLang(l) ? l : 'de'; };
/** Ohne Hook (Engine-Texte, Handler). */
export const tr = (de: string, vars?: Record<string, string | number>) => translate(currentLang(), de, vars);
/** Hook: rendert neu, wenn die Sprache wechselt. */
export function useT(): (de: string, vars?: Record<string, string | number>) => string {
  const lang = useSettingsStore((s) => s.lang);
  const l: Lang = isLang(lang) ? lang : 'de';
  return (de, vars) => translate(l, de, vars);
}
export const useLang = (): Lang => { const l = useSettingsStore((s) => s.lang); return isLang(l) ? l : 'de'; };
/** Deutsche Fachbegriffe bleiben im Original; Kurzerklärung je Sprache. */
export const TERM_NOTE: Record<string, { en: string; ru: string }> = {
  Minijob: { en: 'marginal employment, capped at €603/month', ru: 'мини-работа, до 603 €/мес.' },
  Kleinunternehmer: { en: 'small-business VAT exemption (§ 19 UStG)', ru: 'малый бизнес без НДС (§ 19 UStG)' },
  Betriebsrat: { en: 'works council', ru: 'производственный совет' },
  Wegezeit: { en: 'paid travel time between sites', ru: 'оплачиваемое время в пути между объектами' },
  Abmahnung: { en: 'formal written warning', ru: 'официальное письменное предупреждение' },
  RKI: { en: 'hygiene certificate for health-care sites', ru: 'допуск по гигиене для медучреждений' },
  '§ 35a EStG': { en: 'tax credit for household services (20 % of labour)', ru: 'налоговый вычет за бытовые услуги (20 % работы)' },
  Scheinselbstständigkeit: { en: 'bogus self-employment (illegal)', ru: 'фиктивное самозанятие (незаконно)' },
  Kundenschutzklausel: { en: 'non-solicitation clause', ru: 'оговорка о неперехвате клиентов' },
};
export const termNote = (term: string): string => { const n = TERM_NOTE[term]; const l = currentLang(); return n && l !== 'de' ? `${term} (${n[l]})` : term; };
