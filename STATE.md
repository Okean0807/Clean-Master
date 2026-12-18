# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.57.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.57.0 Phase 5: Stützpunkte/Filialen (`engine/outposts.ts`, max. 2, nächste Basis im Routing, +Lager, Miete in Closing/Prognose), Marketing & Marke (`data/marketing.ts` + `engine/marketing.ts`, `GameData.mkt`, 6 Kampagnen, ROI, Markenbekanntheit), Planer: eine Bereitschafts-Liste, Tarif-Übersicht (`TarifUebersicht`), Midijob realistisch (kein AG-Rabatt, Moral +2), `overheadRate` 4 %. Test 4al. Davor v1.56.0 (Tarif LG 1–9, Arbeitsmarkt, Ausbildung) und v1.55.0 (Spezialisierungen). Hinweis: `engine/branches.ts` = v1.35 „Ganz Deutschland“, nicht die neuen Stützpunkte.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
