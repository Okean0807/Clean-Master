# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.58.2 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.58.2: i18n RU/EN-Bereinigung (+~600 Schlüssel, Muster-Fallback, `domFallback`, kurze RU-Nav), Bundle-Splitting (lazy Wörterbücher/Views, `manualChunks`, Eager 1,22 MB/433 KB gz), Szenarien neu kalibriert (GLAS 270 T/25.000 €, AUSBILDER 420 T/4 MA/45.000 €), Bot: Entnahme nach Kassen-Tiefpunkt + Gesundschrumpfen (720-T-Pleiten 4,2 → 0 %).
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
