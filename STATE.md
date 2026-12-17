# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.56.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.56.0 Etappe C: Tarif LG 1–9 + RTV-Zuschläge/Phantomlohn (`data/tarifRtv.ts`), Arbeitsmarkt 5 Kanäle (`engine/laborMarket.ts`), Ausbildung (`engine/ausbildung.ts`), 22 Kurse mit Ablauf (`data/catalogCourses.ts`), Test 4ak. Davor v1.55.0 Etappe B: 7 Spezialisierungen (max. 3, Stufen 1–3), Katalog `data/catalogServices.ts` (30 Vorlagen, `tarifLg` 1–9), Bereitschafts-Check/Großmarkt-Sprung, Saison-Nachfrage, Upsell + Hygiene-Service in der Kundenkarte, `TIER_INFO` (Beschwerde/Stunden) in `runVisit` (`engine/specialization*.ts`, `GameData.spec`, Test 4aj). Davor v1.54.0 Großmarkt.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
