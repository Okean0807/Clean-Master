# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.68.1 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.68.1: Rating-Transparenz – Karte «⭐ Firmenruf & Bewertung» (Admin → Ruf & Marke, Klick auf ★ im Header): Aufschlüsselung Start + Veränderung = ★, Journal `repLog` (15), `engine/reputation2.ts`, `components/RepCard.tsx`, botTest `4bf`. Davor: v1.68.0: Diorama neu – große isometrische SVG-Stadt (`components/CityDiorama.tsx`: 6 Stadtteile mit Charakter je Einkommensklasse, Fluss+Brücken, Hauptstraßen, Kamera Ziehen/Zoom/Ganze Stadt/Fokus), echter Straßengraph (`engine/dioramaRoad.ts`: Dijkstra, Grundstücke, Fahrzeug-Pose, Beschriftungsfelder), Routen entlang der Straßen mit Haltestellen 1/2/3 + Fahrzeit-Chip, lebende Fahrzeuge; gemeinsame Dispatcher-Leiste `LeitBar`/`LeitPanels` + `store/useLeitUi.ts` für Stadtplan UND Diorama; «Wochenplan & Stundenlimits» als zugeklapptes Akkordeon. Wirtschaft unverändert. botTest `4be`.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
