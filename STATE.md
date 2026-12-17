# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.50.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: Sprint 4/P1 (Minijob-Prognose im Planer + Wunsch-Vertragsart, Qualitäts-Checkliste, Tender-Preisbindung je Runde, Kurs-Bestätigung/Undo/einheitliches Datum, „Was jetzt?“ aus Kalender, ein Toast-Stapel, Dialoge ersetzen sich). Davor Sprint 3/P0 (Notdienst-Endpreis, Tagesbilanz = Δ Forderungen, `orphans.ts` Zombie-Bereinigung, Team auf Tageskarte, `stockCheck.ts` ein Chemie-Check, neutraler Startbezirk). Bot-Standard n=48.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
