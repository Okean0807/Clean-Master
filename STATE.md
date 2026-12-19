# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.64.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.64.0 (Etappe 2): 19 Spezialisierungen in 6 Kategorien (`SPEC_CATS`, alte 7 als `FamId`, Slots nach Firmengröße `specSlotsFor`), Partner-Verhandlung (`partnerDeal.ts`: `negotiatePartner`, `requestAid` nur mit Partnervertrag), Zurück-Verlauf (`navHistory.ts`) + klickbare Kopf-Badges, Planer-Kalender (`PlanCalendar`), Nachrichten mit Datum/Uhrzeit + Dedupe, Politur (NBSP vor €); botTest `4ba`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
