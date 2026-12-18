// v1.58.2: Sicherheitsnetz – übersetzt verbliebene deutsche Textknoten (Katalogtexte, Engine-Zeilen) per Wörterbuch/Muster.
// Ändert nur nodeValue (React-eigene Knoten bleiben bestehen); Originale werden für den Rückwechsel nach DE gemerkt.
import { currentLang, translate, useDictStore, type Lang } from './index';
import { useSettingsStore } from '../store/useSettingsStore';

const ORIG = new WeakMap<Text, { de: string; out: string }>();
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE']);
let queue = new Set<Node>();
let scheduled = false;

function smart(lang: Lang, s: string): string {
  const whole = translate(lang, s);
  if (whole !== s) return whole;
  if (!/( · |, | – |: |\. )/.test(s)) return s;
  let changed = false;
  const parts = s.split(/( · |, | – |: |\. )/).map((p, i) => {
    if (i % 2 === 1 || !p) return p;
    const o = translate(lang, p);
    if (o !== p) changed = true;
    return o;
  });
  return changed ? parts.join('') : s;
}

function fixText(n: Text, lang: Lang): void {
  const parent = n.parentElement;
  if (!parent || SKIP.has(parent.tagName)) return;
  const cur = n.nodeValue ?? '';
  const rec = ORIG.get(n);
  if (rec && rec.out === cur) { if (lang === 'de') { n.nodeValue = rec.de; ORIG.delete(n); } return; }
  if (lang === 'de') return;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(cur);
  if (!m || !m[2] || !/[A-Za-zÄÖÜäöü]/.test(m[2])) return;
  const out = smart(lang, m[2]);
  if (out !== m[2]) { const full = m[1] + out + m[3]; ORIG.set(n, { de: cur, out: full }); n.nodeValue = full; }
}

function walk(root: Node, lang: Lang): void {
  if (root.nodeType === 3) { fixText(root as Text, lang); return; }
  if (root.nodeType !== 1) return;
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
      if (m.type === 'characterData') enqueue(m.target);
      else m.addedNodes.forEach((a) => enqueue(a));
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  const all = () => enqueue(document.body);
  useSettingsStore.subscribe((s, p) => { if (s.lang !== p.lang) setTimeout(all, 0); });
  useDictStore.subscribe(all);
  all();
}
