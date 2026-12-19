# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.62.4 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.62.4 (Fix-Patch): Planer prüft Kurs am Zieltag (Auswahl bleibt, Grund „Im Kurs am Tag n“), Rechnung mit Aufschlüsselung Endpreis → Ist-Zeit → Beanstandung (`PendingInvoice.calc`), Büro/Verwaltung RU/EN per `tr()` (Live-Sprachwechsel ohne Reload geprüft), keine verschachtelten Buttons im Planer (`CertBadges plain`), Upsell-Status, Werbung-Button mit Grund, Kurs-Startwahl lokal je Karte, keine Doppelangebote (`dedupeOffers`).
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
