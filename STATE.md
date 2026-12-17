# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.53.1 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: Hotfix 1.53.1 (Wizard-Badge-Kontrast, Endpreis-SSOT im Angebot, Anfrage ablehnen + Undo, Subunternehmer nur mit Rahmenvertrag); davor Sprint 7 (Tour-Optimierung + Ersparnis, Wartung/Anlagenwert, Saison-Rhythmus, 4 operative Krisen mit Frist).
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
