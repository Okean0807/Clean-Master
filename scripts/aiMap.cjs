// Erzeugt REPO_MAP.md: Dateiliste src/ mit Kurzbeschreibung (erste Doc-Zeile) und Größe. Keine Abhängigkeiten.
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const out = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const desc = (f) => { const t = fs.readFileSync(f, 'utf8').split('\n').slice(0, 8).join('\n'); const m = t.match(/\/\*\*?\s*([^\n*]+)/) || t.match(/^\/\/\s*(.+)$/m); return m ? m[1].trim().slice(0, 110) : ''; };
out.push('# REPO_MAP (generiert: `npm run ai:map` – nicht von Hand ändern)\n', 'Einstieg: `src/main.tsx` → `src/App.tsx`. Engine rein (`src/engine`), Zustand `src/store/useGameStore.ts`, UI `src/components`. Regeln: `CLAUDE.md`.\n');
const groups = {};
for (const f of walk(path.join(root, 'src')).filter((f) => /\.(ts|tsx)$/.test(f))) { const rel = path.relative(root, f); const dir = path.dirname(rel); (groups[dir] ||= []).push(`- \`${path.basename(rel)}\` (${Math.round(fs.statSync(f).size / 1024)} KB) ${desc(f)}`); }
for (const [d, l] of Object.entries(groups)) out.push(`\n## ${d}\n`, ...l);
fs.writeFileSync(path.join(root, 'REPO_MAP.md'), out.join('\n') + '\n'); console.log('REPO_MAP.md:', Object.values(groups).flat().length, 'Dateien');
