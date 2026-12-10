// Erzeugt src/themes.css (CSS-Variablen für Farbschemata) – einmalig/bei Änderung: node scripts/gen-themes.cjs
const colors = require('tailwindcss/colors');
const fs = require('fs');
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const HUES = ['slate', 'emerald', 'rose', 'amber', 'sky', 'violet', 'yellow'];
const rgb = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' '); };
const mirror = { 50: 950, 100: 900, 200: 800, 300: 700, 400: 600, 500: 500, 600: 400, 700: 300, 800: 200, 900: 100, 950: 50 };
const block = (sel, fn) => `${sel} {\n${HUES.flatMap((h) => SHADES.map((s) => `  --c-${h}-${s}: ${fn(h, s)};`)).join('\n')}\n}\n`;
let css = '/* GENERIERT von scripts/gen-themes.cjs – nicht von Hand ändern */\n';
css += block(':root, [data-theme="graphit"]', (h, s) => rgb(colors[h][s]));
// Tiefes Blau: Slate-Skala in Navy getönt
const navy = { 50: '#eef4ff', 100: '#dbe7ff', 200: '#b9cffc', 300: '#9db6ea', 400: '#7d97cc', 500: '#5b76a8', 600: '#3d5788', 700: '#27407080', 800: '#16294f', 900: '#0d1b3d', 950: '#06102a' };
navy[700] = '#243a69';
css += block('[data-theme="blau"]', (h, s) => (h === 'slate' ? rgb(navy[s]) : rgb(colors[h][s])));
css += block('[data-theme="hell"]', (h, s) => rgb(colors[h][mirror[s]]));
const hc = { 50: '#ffffff', 100: '#ffffff', 200: '#fafafa', 300: '#f4f4f5', 400: '#e4e4e7', 500: '#d4d4d8', 600: '#a1a1aa', 700: '#52525b', 800: '#27272a', 900: '#0c0c0c', 950: '#000000' };
const bright = (h, s) => (h === 'slate' ? rgb(hc[s]) : s >= 300 && s <= 500 ? rgb(colors[h][s <= 300 ? 200 : s - 100 < 300 ? 300 : s - 100]) : rgb(colors[h][s]));
css += block('[data-theme="kontrast"]', bright);
// v1.36 Soft-3D: helle, warme Skala (Karten weiß, Rand/Spuren bläulich-grau); Farbtöne: 600/700 bleiben satt (Buttons mit weißer Schrift), Text-300/400 wird dunkler
const soft = { 50: '#0f172a', 100: '#1e293b', 200: '#334155', 300: '#475569', 400: '#5b6b80', 500: '#7b8ba0', 600: '#9aa9bb', 700: '#cfd8e3', 800: '#e6ecf3', 900: '#ffffff', 950: '#eef3f8' };
const softMap = { 50: 950, 100: 900, 200: 800, 300: 700, 400: 600, 500: 500, 600: 600, 700: 700, 800: 200, 900: 100, 950: 50 };
css += block('[data-theme="soft3d"]', (h, s) => (h === 'slate' ? rgb(soft[s]) : rgb(colors[h][softMap[s]])));
const ACC = { emerald: colors.emerald, blau: colors.blue, amber: colors.amber, violett: colors.violet, koralle: colors.rose };
for (const [k, pal] of Object.entries(ACC)) css += `[data-accent="${k}"] {\n${SHADES.map((s) => `  --c-accent-${s}: ${rgb(pal[s])};`).join('\n')}\n}\n`;
css += `:root {\n${SHADES.map((s) => `  --c-accent-${s}: ${rgb(colors.emerald[s])};`).join('\n')}\n}\n`;
fs.writeFileSync('src/themes.css', css);
console.log('themes.css', css.length, 'bytes');
