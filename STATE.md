# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.58.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.58.0 Phase 6: Jahresabschluss (`engine/annualReport.ts`, `GameData.annual`, Archiv in Finanzen), Unternehmenswert & Exit (`engine/companyExit.ts`, `GameData.exit`, Dialog „Erfolgreicher Exit“), Prestige/Ruhmeshalle (`engine/prestige.ts`, localStorage `cm_legacy_v1`, Boni im Wizard), 4 Szenarien (`data/scenarios.ts` + `engine/questEngine.ts`, `GameData.quest`, Zielkarte auf „Heute“). Alles optional/bot-neutral; Standard bleibt Klassik (Endlos).
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
