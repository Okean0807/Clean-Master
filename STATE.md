# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.62.6 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.62.6 (Final-Polish II): Heute=Kalender auch bei „heute später“, Kunden-Lampe zählt Einzelkunden, `translate()` übersetzt gespeicherte Historie (Titel – Kunde, nicht reagiert, Zahlenformat RU/EN), `nf`/`numLocale` überall, Headhunting-Bestätigung + Log, Einstellungs-Formel, `WEEKS_PER_MONTH`; botTest `4ay`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
