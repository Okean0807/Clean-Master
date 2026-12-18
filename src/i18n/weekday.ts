// v1.62.1: gemeinsamer Wochentags-Helfer (Mo=0 … So=6) – Kürzel je Sprache.
import { currentLang, type Lang } from './index';
const DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const wdList = (lang: Lang = currentLang()): string[] => (lang === 'ru' ? RU : lang === 'en' ? EN : DE);
export const wdShort = (i: number, lang: Lang = currentLang()): string => wdList(lang)[((i % 7) + 7) % 7];
/** Deutsches Kürzel → lokalisiertes Kürzel (für Texte aus der Engine, z. B. „Di 06.01.“). */
export const wdFromDe = (de: string, lang: Lang = currentLang()): string => { const i = DE.indexOf(de); return i < 0 ? de : wdShort(i, lang); };
