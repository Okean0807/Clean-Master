/** @type {import('tailwindcss').Config} */
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const HUES = ['slate', 'emerald', 'rose', 'amber', 'sky', 'violet', 'yellow', 'accent'];
// Farben kommen aus CSS-Variablen (src/themes.css) → Themes und Akzentfarbe zur Laufzeit wechselbar.
const colors = Object.fromEntries(HUES.map((h) => [h, Object.fromEntries(SHADES.map((s) => [s, `rgb(var(--c-${h}-${s}) / <alpha-value>)`]))]));
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: { colors } },
  plugins: [],
};
