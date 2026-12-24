import { countOf, fixCounts, type NounKey } from './plural';
import { useSettingsStore } from '../store/useSettingsStore';
import { create } from 'zustand';

/** v1.35: schlanke Mehrsprachigkeit. Deutsch ist der Schlüssel (Quelltext) – ohne Eintrag bleibt der deutsche Text stehen. */
export type Lang = 'de' | 'ru' | 'en';
export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' }, { id: 'ru', label: 'Русский', flag: '🇷🇺' }, { id: 'en', label: 'English', flag: '🇬🇧' },
];
const DICT: Record<Lang, Record<string, string>> = { de: {}, ru: {}, en: {} };
/** v1.58.2: Wörterbücher werden erst bei Bedarf nachgeladen (eigene Chunks); `v` zählt Registrierungen → useT rendert neu. */
export const useDictStore = create<{ v: number }>(() => ({ v: 0 }));
export function registerDict(lang: Lang, d: Record<string, string>) { DICT[lang] = d; delete PATS[lang]; delete MISS[lang]; useDictStore.setState((s) => ({ v: s.v + 1 })); }
const LOADERS: Record<'ru' | 'en', () => Promise<Record<string, string>>> = { ru: () => import('./ru').then((m) => m.RU), en: () => import('./en').then((m) => m.EN) };
const pending: Partial<Record<Lang, Promise<void>>> = {};
/** Lädt das Wörterbuch einmalig (Cache im Speicher). `de` ist der Schlüssel selbst. */
export function loadLang(lang: Lang): Promise<void> {
  if (lang === 'de' || Object.keys(DICT[lang]).length) return Promise.resolve();
  return (pending[lang] ??= LOADERS[lang]().then((d) => { registerDict(lang, d); }).catch(() => { delete pending[lang]; }));
}
export const isLoaded = (lang: Lang) => lang === 'de' || Object.keys(DICT[lang]).length > 0;
export const isLang = (x: unknown): x is Lang => x === 'de' || x === 'ru' || x === 'en';

/** v1.58.2: Schlüssel mit `{platzhalter}` dienen zusätzlich als Muster für bereits ausgefüllte Texte (dynamische Anzeigen). */
interface Pat { re: RegExp; names: string[]; out: string }
const PATS: Partial<Record<Lang, Pat[]>> = {}; const MISS: Partial<Record<Lang, Map<string, string>>> = {};
function patsOf(lang: Lang): Pat[] {
  const c = PATS[lang]; if (c) return c;
  const list: Pat[] = [];
  for (const [k, v] of Object.entries(DICT[lang])) {
    if (!/\{\w+\}/.test(k)) continue;
    const names: string[] = []; const src = k.split(/(\{\w+\})/).map((part) => { const m = /^\{(\w+)\}$/.exec(part); if (m) { names.push(m[1]); return '(.+?)'; } return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
    list.push({ re: new RegExp(`^${src}$`), names, out: v });
  }
  list.sort((a, b) => b.re.source.length - a.re.source.length);
  return (PATS[lang] = list);
}
/** v1.62.6: deutsch gespeicherte Zahlen in Engine-Texten je Sprache darstellen (RU: 0,9 · EN: 18,960 und 0.9). */
function localNum(lang: Lang, v: string): string {
  if (lang === 'en') return v.replace(/\b\d{1,3}(?:\.\d{3})+(?:,\d+)?(?![\d.])|\b\d+,\d+\b/g, (x) => (x.includes('.') ? x.replace(/\./g, '_').replace(',', '.').replace(/_/g, ',') : x.replace(',', '.')));
  if (lang === 'ru' && /^\d+\.\d{1,2}$/.test(v)) return v.replace('.', ',');
  return v;
}
function viaPattern(lang: Lang, de: string): string | undefined {
  const cache = (MISS[lang] ??= new Map()); const hit = cache.get(de); if (hit !== undefined) return hit || undefined;
  let res = '';
  for (const p of patsOf(lang)) { const m = p.re.exec(de); if (!m) continue; let out = p.out; p.names.forEach((n, i) => { out = out.split(`{${n}}`).join(DICT[lang]?.[m[i + 1]] ?? (m[i + 1].length < m[0].length ? viaPattern(lang, m[i + 1]) : undefined) ?? localNum(lang, m[i + 1])); }); res = out; break; }
  if (!res) { const wd = /^(Mo|Di|Mi|Do|Fr|Sa|So)(, \d{2}\.\d{2}\.\d{4}.*)$/.exec(de) ?? /^(.*\b)(Mo|Di|Mi|Do|Fr|Sa|So)(, \d{2}\.\d{2}\.\d{4}.*)$/.exec(de); if (wd) { const k = wd.length === 3 ? [ '', wd[1], wd[2] ] : [ wd[1], wd[2], wd[3] ]; const w = DICT[lang]?.[k[1]]; if (w) res = k[0] + w + k[2]; } } // v1.59: „Sa, 17.01.2026“ → „Сб, 17.01.2026“
  if (!res) { // v1.62.6: „[Emoji ]Auftragsart/Titel – Kunde“ und „… : nicht reagiert“ (Protokoll, Ticker, Rückblick)
    const nr = /^(.*): nicht reagiert$/.exec(de); const core = nr ? nr[1] : de; const suffix = nr ? `: ${lang === 'en' ? 'not answered' : 'без ответа'}` : '';
    const i = core.indexOf(' – '); const head = i > 0 ? core.slice(0, i) : core; const pre = /^([^A-Za-zÄÖÜäöü]*)(.*)$/.exec(head); const em = pre?.[1] ?? ''; const word = pre?.[2] ?? head;
    const l = DICT[lang]?.[head] ?? (word !== head ? DICT[lang]?.[word] : undefined); const r = i > 0 ? core.slice(i + 3) : '';
    if (l) res = `${DICT[lang]?.[head] ? '' : em}${l}${i > 0 ? ` – ${DICT[lang]?.[r] ?? r}` : ''}${suffix}`;
    else if (nr) { const inner = viaPattern(lang, core) ?? DICT[lang]?.[core]; if (inner) res = inner + suffix;
      else { const ps = core.split(': '); if (ps.length > 1) { const tp = ps.map((x) => DICT[lang]?.[x] ?? viaPattern(lang, x) ?? x); if (tp.some((x, k) => x !== ps[k])) res = tp.join(': ') + suffix; } } }
  }
  if (cache.size > 4000) cache.clear(); cache.set(de, res); return res || undefined;
}
/** Übersetzt einen deutschen Text; `{name}`-Platzhalter werden ersetzt. */
export function translate(lang: Lang, de: string, vars?: Record<string, string | number>): string {
  let out = DICT[lang]?.[de] ?? (lang !== 'de' && !vars ? viaPattern(lang, de) : undefined) ?? de;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return fixCounts(lang, out);
}
/** v1.62.6: Zahlenformat nach Sprache (EN: 18,960.5 · DE/RU: 18.960,5). */
export const numLocale = (): string => (useSettingsStore.getState().lang === 'en' ? 'en-US' : 'de-DE');
export const currentLang = (): Lang => { const l = useSettingsStore.getState().lang; return isLang(l) ? l : 'de'; };
/** Ohne Hook (Engine-Texte, Handler). */
export const tr = (de: string, vars?: Record<string, string | number>) => translate(currentLang(), de, vars);
/** v1.73.3: Zahl + Nomen in der richtigen Form („1 Vertrag“, „2 договора“). Schlüssel = deutsche Mehrzahl. */
export const trN = (n: number, key: NounKey): string => countOf(currentLang(), n, key);
/** Hook: rendert neu, wenn die Sprache wechselt. */
export function useT(): (de: string, vars?: Record<string, string | number>) => string {
  const lang = useSettingsStore((s) => s.lang);
  useDictStore((s) => s.v);
  const l: Lang = isLang(lang) ? lang : 'de';
  return (de, vars) => translate(l, de, vars);
}
export const useLang = (): Lang => { const l = useSettingsStore((s) => s.lang); return isLang(l) ? l : 'de'; };
/** Sprachwechsel → Wörterbuch nachladen (nur Browser/Dev; Tests registrieren synchron per `registerDict`). */
if (typeof window !== 'undefined') useSettingsStore.subscribe((s, p) => { if (s.lang !== p.lang && isLang(s.lang)) void loadLang(s.lang); });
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

/** v1.62.2: Zahl je Sprache (DE/RU Komma, EN Punkt) – für Anzeigetexte statt `toFixed`. */
export const nf = (n: number, d = 2): string => n.toLocaleString(currentLang() === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
