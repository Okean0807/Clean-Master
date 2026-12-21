# STATE (Kurzstand für neue Sessions; Details in CLAUDE.md)
- Version: v1.70.2 (`src/data/appVersion.ts`), Spielstandformat `SAVE_VERSION` 1.37.
- Zuletzt: v1.70.2: Kamera-Hotfix Stadtplan (einheitlicher Zoom um Anker, sauberer Pinch, kein Autofit bei Resize). Davor: v1.70.0: echte lokale Stadtkarten (5 Städte, `public/maps/<id>.json`, `components/RealCityMap.tsx`, `engine/realMapGraph.ts`/`cityPlaces.ts`/`cityBind.ts`/`umland.ts`), 6 Stadtteile + 4 Umland-Gemeinden (`setup.suburbs`, `cityMapId`), echte Adressen + Straßen-km, `Anfahrtspauschale Umland`, Stützpunkt im Umland, Diorama entfernt, botTest `4bh`. Davor: v1.69.0: Vollbild-Karte, Objekt-Inspektor, Objektlager. Nachtrag: `engine/cityFabric.ts` (Häuser/Straßenraster/Bahn/Felder lazy je Kachel) + `components/cityCanvas.ts` (Canvas2D-Unterlage, Label-Entzerrung), SVG nur interaktiv.
- Prüfen: `npx tsc --noEmit` → `npm run verify` (Marge 8–13 %, Pleiten 0 %) → `npm run test:fuzz`.
- Deploy: Branch `ccr-d192f9ef-7daf0k` → fast-forward `main` (Vercel); nur nach ausdrücklichem OK.
- Offen: Roadmap-Ende `CLAUDE.md`; Audit P2 (`Clean-Master-Audit-2026-12-17.md`) offen; restliche Ansichten nur teils übersetzt.
- Karte: `REPO_MAP.md` (`npm run ai:map` aktualisiert).
