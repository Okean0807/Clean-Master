# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.62.1 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.62.1 (Sprint B, Re-Audit): Tagesbilanz ohne OPENING, Angebotspreis-Transparenz (Preis vs. Markt, Dumping-Markierung), Zahlungsziel-Erklärung, Führung/Kalender tagesaktuell, RU/EN-Bereinigung (domFallback: Zahlenformat, Attribute, Wochentage), 0 verschachtelte Buttons, Bestätigungen (Partner/Spezialisierung/Upsell), Slot-Überschreib-Schutz, Kurs-Konflikt auch für Crew-Helfer, Minijob-Live-Prognose, Zufriedenheits-Erklärung. botTest `4at`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
