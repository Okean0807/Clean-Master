# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.67.0 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.67.0: Live-Leitstand – Stadtplan als Dispatcher-Pult: `components/LiveLeitstand.tsx` (feste 2×3-Kacheln, dynamische Slots, Live-Marker, Tag/Live-Leiste, Filter nach Personen/Crews, Notfall-Panel «Sofort entsenden»), `engine/mapLive.ts` (reine Berechnung: `mapSlots`, `dayTimelines`, `unitStateAt`, `dispatchCandidates`, `emergencyAssign`), Store `emergencyAssign`. Tour-Modus-Leiste/Tour 1–3 entfernt; Diorama bleibt. Wirtschaft unverändert. botTest `4bd`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
