# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.66.1 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.66.1: 5 lokale MP3 (`public/audio/*`, Manifest `string | string[]`, Office-Playlist office↔office2), Legal-Texte (Audio/KI/Datenschutz/Takedown), `docs/ASSET_LOG.md`, `cash`-SFX bei Käufen (`purchaseThen`), RU/EN-Politur. v1.66.0 (Ton & Musik) noch nicht deployt, in diesem Stand enthalten. botTest `4bc`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
