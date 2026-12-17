# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.54.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.54.0 Großmarkt (Etappe A): 21 Chemie-Gruppen × 4 Preisstufen, Zubehör/PSA/Hygiene-Service, 16 Maschinentypen + Gebraucht/Miete, 7 Fahrzeugklassen, 5 Lieferanten, Wochenangebote/Saisonpreise (`engine/market.ts`, `GameData.bazaar`, Seite `buy_market`); davor Hotfix 1.53.1.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
