// v1.73.3: Zählformen DE/RU/EN an einer Stelle. DE/EN: 1 / sonst · RU: 1 / 2–4 / 5+ (11–14 zählen wie 5+).
// `countOf` baut „Zahl + Nomen“; `fixCounts` korrigiert fertige Texte („1 Verträge“ → „1 Vertrag“) – Aufruf in translate()/domFallback.
type L = 'de' | 'ru' | 'en';
export type PluralForm = 'one' | 'few' | 'many';
export function pluralForm(lang: L, n: number): PluralForm {
  const a = Math.abs(n);
  if (lang !== 'ru') return a === 1 ? 'one' : 'many';
  if (!Number.isInteger(a)) return 'few'; // „1,5 выезда“
  const t = a % 10, h = a % 100;
  return t === 1 && h !== 11 ? 'one' : t >= 2 && t <= 4 && (h < 12 || h > 14) ? 'few' : 'many';
}
/** Wählt die passende Form; DE/EN: [Einzahl, Mehrzahl], RU: [1, 2–4, 5+]. */
export function plural(lang: L, n: number, forms: readonly string[]): string {
  const f = pluralForm(lang, n);
  return f === 'one' ? forms[0] : f === 'few' ? forms[1] : forms[forms.length - 1];
}
interface Noun { de: readonly [string, string]; g: 'm' | 'f' | 'n'; en: readonly [string, string]; ru: readonly [string, string, string] }
const N = (g: Noun['g'], de: string, en: string, ru: string): Noun => ({ g, de: de.split('|') as unknown as [string, string], en: en.split('|') as unknown as [string, string], ru: ru.split('|') as unknown as [string, string, string] });
const DAY = ['day|days', 'день|дня|дней'] as const, SITE = ['site|sites', 'объект|объекта|объектов'] as const, ROOM = ['room|rooms', 'помещение|помещения|помещений'] as const;
/** Schlüssel = deutsche Mehrzahl (Nominativ; bei Bedarf Dativ als eigener Schlüssel). */
export const NOUNS = {
  'Verträge': N('m', 'Vertrag|Verträge', 'contract|contracts', 'договор|договора|договоров'), 'Verträgen': N('m', 'Vertrag|Verträgen', 'contract|contracts', 'договор|договора|договоров'),
  'Einsätze': N('m', 'Einsatz|Einsätze', 'visit|visits', 'выезд|выезда|выездов'), 'Einsätzen': N('m', 'Einsatz|Einsätzen', 'visit|visits', 'выезд|выезда|выездов'),
  Tage: N('m', 'Tag|Tage', ...DAY), Tagen: N('m', 'Tag|Tagen', ...DAY),
  Kunden: N('m', 'Kunde|Kunden', 'client|clients', 'клиент|клиента|клиентов'), Stammkunden: N('m', 'Stammkunde|Stammkunden', 'regular|regulars', 'постоянный клиент|постоянных клиента|постоянных клиентов'),
  Objekte: N('n', 'Objekt|Objekte', ...SITE), Objekten: N('n', 'Objekt|Objekten', ...SITE),
  'Aufträge': N('m', 'Auftrag|Aufträge', 'job|jobs', 'заказ|заказа|заказов'), 'Aufträgen': N('m', 'Auftrag|Aufträgen', 'job|jobs', 'заказ|заказа|заказов'),
  Slots: N('m', 'Slot|Slots', 'slot|slots', 'слот|слота|слотов'), Mitarbeiter: N('m', 'Mitarbeiter|Mitarbeiter', 'employee|employees', 'сотрудник|сотрудника|сотрудников'),
  Personen: N('f', 'Person|Personen', 'person|people', 'человек|человека|человек'), 'Kräfte': N('f', 'Kraft|Kräfte', 'worker|workers', 'работник|работника|работников'),
  Anfragen: N('f', 'Anfrage|Anfragen', 'request|requests', 'заявка|заявки|заявок'), Angebote: N('n', 'Angebot|Angebote', 'offer|offers', 'предложение|предложения|предложений'),
  'Geräte': N('n', 'Gerät|Geräte', 'machine|machines', 'аппарат|аппарата|аппаратов'), Fahrzeuge: N('n', 'Fahrzeug|Fahrzeuge', 'vehicle|vehicles', 'машина|машины|машин'),
  'Räume': N('m', 'Raum|Räume', ...ROOM), 'Räumen': N('m', 'Raum|Räumen', ...ROOM), Schichten: N('f', 'Schicht|Schichten', 'shift|shifts', 'смена|смены|смен'),
  Wochen: N('f', 'Woche|Wochen', 'week|weeks', 'неделя|недели|недель'), Monate: N('m', 'Monat|Monate', 'month|months', 'месяц|месяца|месяцев'), Monaten: N('m', 'Monat|Monaten', 'month|months', 'месяц|месяца|месяцев'),
  Stunden: N('f', 'Stunde|Stunden', 'hour|hours', 'час|часа|часов'), Ziele: N('n', 'Ziel|Ziele', 'goal|goals', 'цель|цели|целей'), Punkte: N('m', 'Punkt|Punkte', 'point|points', 'пункт|пункта|пунктов'),
  Artikel: N('m', 'Artikel|Artikel', 'item|items', 'товар|товара|товаров'), Packs: N('m', 'Pack|Packs', 'pack|packs', 'упаковка|упаковки|упаковок'), Teile: N('n', 'Teil|Teile', 'item|items', 'предмет|предмета|предметов'),
  Filialen: N('f', 'Filiale|Filialen', 'branch|branches', 'филиал|филиала|филиалов'), 'Einträge': N('m', 'Eintrag|Einträge', 'entry|entries', 'запись|записи|записей'),
  Nachrichten: N('f', 'Nachricht|Nachrichten', 'message|messages', 'сообщение|сообщения|сообщений'), Fachkräfte: N('f', 'Fachkraft|Fachkräfte', 'skilled worker|skilled workers', 'специалист|специалиста|специалистов'),
} as const satisfies Record<string, Noun>;
export type NounKey = keyof typeof NOUNS;
/** „1 Vertrag“ · „2 договора“ · „5 visits“. */
export const countOf = (lang: L, n: number, key: NounKey, shown: string = String(n)): string => `${shown} ${plural(lang, n, NOUNS[key][lang])}`;

// ---------- Korrektur fertiger Texte ----------
const LIST = Object.values(NOUNS) as Noun[];
const alt = (xs: string[]) => [...new Set(xs)].sort((a, b) => b.length - a.length).join('|');
const DE = new Map(LIST.filter((x) => x.de[0] !== x.de[1]).map((x) => [x.de[1], x])); const EN = new Map([...LIST.map((x) => x.en), ['property', 'properties'], ['unit', 'units'], ['order', 'orders'], ['customer', 'customers'], ['enquiry', 'enquiries']].map((e) => [e[1], e[0]]));
const RU = new Map<string, readonly string[]>(LIST.filter((x) => !x.ru[0].includes(' ')).flatMap((x) => x.ru.map((f) => [f, x.ru] as const)));
const HEAD = '(?<![\\p{L}\\d.,])(?<!\\d\\s?[–-]\\s?)(?<!(?:Stufe|Tag|Level|Slot|Woche|Monat|Jahr|Nr\\.|Day|Week|Month|Stage|Year)\\s)'; // „1,1 Einsätze“, „0–1 Tage“, „Stufe 1 …“ nicht anfassen
const RE_DE = new RegExp(`${HEAD}1([ \\u00A0])(?:(\\p{Ll}+e)([ \\u00A0]))?(${alt([...DE.keys()])})(?![\\p{L}\\d-])`, 'gu');
const RE_EN = new RegExp(`${HEAD}1([ \\u00A0])((?:active|regular|new|open|manual|more|free)[ \\u00A0])?(${alt([...EN.keys()])})(?![\\p{L}\\d-])`, 'gu');
const RE_RU = new RegExp(`(?<![\\p{L}\\d.,])(\\d{1,3}(?:[.\\u00A0 ]\\d{3})+|\\d+)(,\\d+)?([ \\u00A0])(${alt([...RU.keys()])})(?![\\p{L}\\d-])`, 'gu');
const RE_PAREN = /(?<![\p{L}\d.,])(\d+)([ \u00A0])(\p{L}+)\((e|en|n|s)\)(?!\p{L})/gu; const RE_SLASH = new RegExp(`(?<![\\p{L}\\d.,])(\\d+)([ \\u00A0])(${alt(LIST.map((x) => x.de[0]))})/(${alt(LIST.map((x) => x.de[1]))})(?![\\p{L}\\d-])`, 'gu');
const END = { m: 'er', f: 'e', n: 'es' } as const; const GEN = /(?:^|[^\p{L}])(?:из|до|от|более|менее|больше|меньше|около|свыше|после|без)\s$/iu; const SKIP_RU = /(?:^|[^\p{L}])(?:к|по|с|со|о|об|между)\s$/iu;
export function fixCounts(lang: L, s: string): string {
  if (!/\d[ \u00A0]/.test(s)) return s;
  let out = s;
  if (lang !== 'ru') out = out.replace(RE_PAREN, (_m, n: string, sp: string, w: string, e: string) => `${n}${sp}${w}${n === '1' ? '' : e}`);
  if (lang === 'de') return out.replace(RE_SLASH, (_m, n: string, sp: string, a: string, b: string) => `${n}${sp}${n === '1' ? a : b}`)
    .replace(RE_DE, (_m, sp: string, adj: string | undefined, sp2: string | undefined, w: string) => { const x = DE.get(w)!; return `1${sp}${adj ? adj.slice(0, -1) + END[x.g] + sp2 : ''}${x.de[0]}`; });
  if (lang === 'en') return out.replace(RE_EN, (_m, sp: string, adj: string | undefined, w: string) => `1${sp}${adj ?? ''}${EN.get(w)!}`);
  return out.replace(RE_RU, (m, i: string, dec: string | undefined, sp: string, w: string, at: number) => {
    const before = out.slice(0, at); if (SKIP_RU.test(before)) return m;
    const f = pluralForm('ru', dec ? 0.5 : Number(i.replace(/[.\u00A0 ]/g, ''))); const x = RU.get(w)!;
    return `${i}${dec ?? ''}${sp}${GEN.test(before) ? (f === 'many' || (f === 'few' && !dec) ? x[2] : x[1]) : x[f === 'one' ? 0 : f === 'few' ? 1 : 2]}`;
  });
}
