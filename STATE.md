# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.62.3 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.62.3 (Polish-Patch): keine verschachtelten Buttons in der Kundenkarte, „Alles sofort“ sofort wirksam (`guidance` gespiegelt), ein `getNextScheduledJob` für Was-jetzt/Kalender, Helfer-XP in Profil-Kategorie, Kurs-Hinweis in der Tagesbilanz, 1-basierte Fälligkeit, eindeutige Artikelnamen, Minijob-Wortlaut.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
