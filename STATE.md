# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.65.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.65.0 (Etappe 3): Chemie-Katalog-Audit (eindeutige Artikelnamen, Spray = RTU, keine Auto-Marke auf Haushaltsreinigern), Gebinde-Verwaltung (`engine/gebinde.ts`, `chemx.pk`, Migration), Lagerplan mit 3 Zonen (`LagerPlan.tsx`), Stepper `QtyStepper`, `Nachkaufen`, `Im Auto`, smartes Set (`smartProducts`, kleine Gebinde, Eignung), SVG-Icons `icons/ProductIcon.tsx`, RU-Politur. botTest `4bb`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
