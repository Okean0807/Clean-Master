# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.62.2 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.62.2 (Sprint C): „Tag 1“ 1-basiert überall, ein Zahlungsziel (`engine/payTerms.ts`) + Rechnungsbetrag = Prognose, ehrliche Eröffnungsbilanz, Großmarkt-Rechnung (Menge × Preis − Rabatt + Versand), Minijob-Rechnung, Kurs-Bestätigung auch im Entwickeln-Reiter, UndoBar ohne Doppeltext, Helfer-XP in der Schichtbilanz, RU/EN-Büro bereinigt, 0 namenlose/verschachtelte Buttons. Tests `4au`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
