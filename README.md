# Clean-Master — Gebäudereinigung Business Simulator

Browser-Simulator einer Reinigungsfirma in Deutschland (React 18 · TypeScript · Vite · Tailwind · Zustand). Oberfläche auf Deutsch, mit Glossar-Tooltips.

**Spielidee:** Firma gründen (Szenario, Gründerprofil, Stadt & Bezirk, Standort, Fuhrpark, Module) → Personal per Lebenslauf einstellen → Anfragen bepreisen / an Ausschreibungen teilnehmen → Schichten (Früh/Tag/Spät) laufen lassen → Chemie & Geräte managen → `Monatsabschluss` bestehen. Stammkunden, Zusatzaufträge, Abwerbung, Subunternehmer und Konkurrenz-Übernahmen (M&A) inklusive.

## Entwicklung
```bash
npm ci
npm run dev        # lokaler Server
npm run verify     # tsc + build + Bot-Tests (Engine, Store-Integration, Ökonomie über 24 Seeds)
npm run preview    # gebautes Bundle ansehen
```
Spielstand: `localStorage` (Key `clean-master-save-v0.9`). Balance-Hebel: `ECON` (`src/engine/simulation.ts`), `PRICE_LEVEL`/`CHEM_LITERS_PER_M2` (`src/data/catalog.ts`), `QUICK_BID` (`src/engine/tenderEngine.ts`).

## Deployment (Vercel)
Siehe [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md). Statische Vite-SPA, keine Umgebungsvariablen.

## Berichte & Roadmap
`docs/reports/ClMa_NNN_*.md`, `CLAUDE.md`.
