// v1.58.2: Sicherheitsnetz – übersetzt verbliebene deutsche Textknoten (Katalogtexte, Engine-Zeilen) per Wörterbuch/Muster.
// Ändert nur nodeValue (React-eigene Knoten bleiben bestehen); Originale werden für den Rückwechsel nach DE gemerkt.
import { currentLang, translate, useDictStore, type Lang } from './index';
import { fixCounts } from './plural';
import { wdFromDe } from './weekday';
import { useSettingsStore } from '../store/useSettingsStore';

const ORIG = new WeakMap<Text, { de: string; out: string }>();
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE']);
let queue = new Set<Node>();
let scheduled = false;

function smart(lang: Lang, s: string): string {
  const whole = translate(lang, s);
  if (whole !== s) return whole;
  const em = /^([^A-Za-zÄÖÜäöü0-9{(]+)([\s\S]+)$/.exec(s); // v1.62.1: führende Symbole/Emoji abtrennen
  if (em) { const r = translate(lang, em[2]); if (r !== em[2]) return em[1] + r; }
  if (!/( · |, | – |: |\. )/.test(s)) return s;
  let changed = false;
  const parts = s.split(/( · |, | – |: |(?<!\b(?:Fr|Hr|Dr|Fam|Prof))\. )/).map((p, i) => {
    if (i % 2 === 1 || !p) return p;
    const o = translate(lang, p);
    if (o !== p) changed = true;
    return o;
  });
  return changed ? parts.join('') : s;
}

/** v1.62.1: Dezimal-/Tausendertrenner je Sprache (DE/RU: 1.234,56 · EN: 1,234.56) – nur bei Beträgen/Prozenten/Einheiten. */
const UNIT = '(?=\\s?(?:€|%|h\\b|m²|/h|Std\\b))';
const RE_DOT_DEC = new RegExp(`(\\d)\\.(\\d{1,2})(?!\\d)${UNIT}`, 'g');
const RE_COMMA_DEC = new RegExp(`(\\d),(\\d{1,2})(?!\\d)${UNIT}`, 'g');
const RE_DE_THOU = new RegExp(`\\b(\\d{1,3}(?:\\.\\d{3})+)(?!\\d)${UNIT}`, 'g');
function numFix(lang: Lang, s: string): string {
  if (lang === 'en') return s.replace(RE_DE_THOU, (m) => m.replace(/\./g, ',')).replace(RE_COMMA_DEC, '$1.$2');
  return s.replace(RE_DOT_DEC, '$1,$2');
}

/** v1.62.1: deutsche Wochentagskürzel vor Datum (Di 06.01.) je Sprache. */
const RE_WD = /\b(Mo|Di|Mi|Do|Fr|Sa|So)(?= \d{2}\.\d{2}\.)/g;
function wdFix(lang: Lang, s: string): string { return lang === 'de' ? s : s.replace(RE_WD, (m) => wdFromDe(m, lang)); }

function fixText(n: Text, lang: Lang): void {
  const parent = n.parentElement;
  if (!parent || SKIP.has(parent.tagName) || parent.closest('[data-native]')) return; // Sprachnamen bleiben in der eigenen Sprache
  const cur = n.nodeValue ?? '';
  const rec = ORIG.get(n); const mine = !!rec && rec.out === cur; const base = mine ? rec!.de : cur; // eigener Text → vom Original neu übersetzen (Sprachwechsel)
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(base);
  if (!m || !m[2] || !(/[A-Za-zÄÖÜäöü]/.test(m[2]) || /\d.*(€|%)/.test(m[2]))) { if (mine) ORIG.delete(n); return; }
  const out = fixCounts(lang, wdFix(lang, numFix(lang, lang === 'de' ? m[2] : smart(lang, m[2]))));
  const full = m[1] + out + m[3];
  if (out === m[2]) { if (mine) { n.nodeValue = base; ORIG.delete(n); } return; }
  ORIG.set(n, { de: base, out: full }); n.nodeValue = full;
}

/** v1.62.1: Attribute (Platzhalter, aria-label, title) – gleiche Übersetzung, Original wird für den Rückwechsel gemerkt. */
const ATTRS = ['placeholder', 'aria-label', 'title'];
const ORIG_A = new WeakMap<Element, Record<string, { de: string; out: string }>>();
function fixAttrs(el: Element, lang: Lang): void {
  if (el.closest('[data-native]')) return;
  const rec = ORIG_A.get(el) ?? {};
  for (const a of ATTRS) {
    const cur = el.getAttribute(a); if (cur === null) continue;
    const r = rec[a]; const base = r && r.out === cur ? r.de : cur;
    if (!/[A-Za-zÄÖÜäöü]/.test(base)) continue;
    const out = fixCounts(lang, wdFix(lang, numFix(lang, lang === 'de' ? base : smart(lang, base))));
    if (out === base) { if (r && r.out === cur) { el.setAttribute(a, base); delete rec[a]; } continue; }
    if (cur !== out) { rec[a] = { de: base, out }; el.setAttribute(a, out); }
  }
  ORIG_A.set(el, rec);
}

function walk(root: Node, lang: Lang): void {
  if (root.nodeType === 3) { fixText(root as Text, lang); return; }
  if (root.nodeType !== 1) return;
  const rootEl = root as Element;
  fixAttrs(rootEl, lang); rootEl.querySelectorAll('[placeholder],[aria-label],[title]').forEach((el) => fixAttrs(el, lang));
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) fixText(n as Text, lang);
}

function flush(): void {
  scheduled = false;
  const lang = currentLang();
  const q = queue; queue = new Set();
  q.forEach((n) => { if (n.isConnected) walk(n, lang); });
}

function enqueue(n: Node): void {
  queue.add(n);
  if (!scheduled) { scheduled = true; requestAnimationFrame(flush); }
}

export function startDomFallback(): void {
  if (typeof document === 'undefined') return;
  const obs = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'attributes') { if (m.target.nodeType === 1) enqueue(m.target); }
      else if (m.type === 'characterData') enqueue(m.target);
      else m.addedNodes.forEach((a) => enqueue(a));
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  const all = () => enqueue(document.body);
  useSettingsStore.subscribe((s, p) => { if (s.lang !== p.lang) setTimeout(all, 0); });
  useDictStore.subscribe(all);
  all();
}
