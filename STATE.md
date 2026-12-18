# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.61.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.61.0: Beladungs-Zentrale (Lager → Beladung: Fahrzeuge/Mitarbeiter/Teams), Dachträger (Dach-Slots für Leitern), ehrliches Lager (Gegenstand genau an einem Ort), Crew-Autobeladung, Planer-Block „Beladung für den Einsatz“. Wirkung nur im Modus „Manuell“. Nächstes: nicht beauftragt.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
