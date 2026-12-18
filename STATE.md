# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.58.1 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.58.1 Stabilisierung: Sondertilgung (`engine/debt.ts`, Finanzen), Sanierungsfall 8.000 €/270 T, Exit nie bei Verlust/Minus/Insolvenz (auch VOLL), Spezialisierungs-Tempo (20/65, Qualität ≥ 75), Kulanz-Kategorie `KULANZ`, Chemie-Lager 120/260/600 l, Hygiene-Eignung sichtbar, Bot mit Liquiditätsdisziplin (0 % Pleiten n=48×180).
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
