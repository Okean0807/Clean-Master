# Reinigungsunternehmen — Gebäudereinigung Business Simulator (v0.8)

## Neu in v0.8
1. **Privatleben & Familiendilemma (`FounderLifeState`, `familyStatus`, `familyEvent`):**
   - **Gründer-Privatleben:** Einstellbare monatliche `Privatentnahme` (€1.100–€2.400), persönlicher Stress (`founderStress` 0–100%) und private Notfälle (Autoreparatur, Familienausgaben). Zu niedrige Entnahme erhöht den Stress; Urlaubstag/Auszeit senkt Stress.
   - **Bewerber-Dilemma (Familie vs. Flexibilität):** Kandidaten haben `hasFamily` / `childrenCount` und `familyNote`. Starke, sorgfältige Fachkräfte mit Kindern fallen gelegentlich wegen Kinderbetreuung aus, während kinderlose/ungebundene Bewerber oft schwächere Werte oder schwierige Traits mitbringen.
2. **Büro-PC & Marketing-Center (`MarketingCampaign`, `MarketingChannel`):**
   - Werbung über 4 Kanäle im Hauptcomputer: `RADIO` (Lokalradio), `NEWSPAPER` (Lokalzeitung), `ONLINE` (Social Media & Google Ads), `TV` (Regional-TV) – generiert zusätzliche Privat- und Gewerbeanfragen.
3. **Büropersonal (`OfficeEmployee`, `OfficeRole`):**
   - Einstellbare Bürokräfte (`DISPOSITION`, `BUCHHALTUNG`, `VERTRIEB`), die Wegezeit senken, Rechnungen schneller eintreiben und Angebotschancen erhöhen.
4. **Autohändler: Kauf & Leasing (`CarDealer`, `FleetVehicle`):**
   - 3 verschiedene Autohändler (*Gebrauchtwagen-Hof*, *Nutzfahrzeug-Zentrum Nord*, *FlexLease Gewerbepark*) mit unterschiedlichen Fahrzeugen (*Kombi*, *Caddy*, *Transporter mit Rampe*), Wahl zwischen Direktkauf (`BUY`) und monatlichem Leasing (`LEASE`).

## v0.9 — Spielbarer Kern (Vertical Slice)
Status des Imports (v0.8-ZIP): enthielt nur Typen, `catalog.ts` (Marketing/Büro/Autos) und leere Dateien. In v0.9 ergänzt:
- `src/engine/simulation.ts`: Schichtlauf (FRUEH/TAG/SPAET), Tageswechsel, Zahlungseingänge, Wetter, Wegezeit (`travelMinutes`), Abwerbung, `Monatsabschluss` alle 30 Tage. **Reine Funktion** `advanceShift(GameData) → GameData`.
- `src/engine/{cityGenerator,applicantGenerator,jobGenerator,rng}.ts`, `src/types/state.ts` (`GameData`, `MonthReport`).
- `src/store/useGameStore.ts` (Zustand + persist, Key `clean-master-save-v0.9`): Aktionen für Wizard, Bewerbung/Einstellung, Angebote, Zusatzaufträge, Abwerbung, Marketing, Büropersonal, Fahrzeuge, Standort-Module.
- UI: `StartWizard`, `DashboardView`, `AuftraegeView`, `LagerPersonalView`, `BueroView`.
- Angebotsannahme ist ein Wahrscheinlichkeitswurf (Preis vs. Marktpreis, Reputation, Vertrieb) — Platzhalter für `tenderEngine.ts`.

## v0.10 — Tender, Lager, Geräte, M&A, Vercel
- `engine/tenderEngine.ts`: 3-Runden-Ausschreibung (`startTender` → `advanceTender`), Gewichtung Preis/Qualität/Eco, Dumping-Ausschluss (< 78 % Marktpreis), RKI-/Eco-Anforderungen, Subunternehmer (Weitergabe an `COMPETITORS` mit `canActAsSubcontractor`; Konzern-Sub-Aufträge als Festpreis), M&A (`checkBuyout`/`applyBuyout`). Rein, ohne Mutation.
- `engine/simulation.ts`: Chemie-Verbrauch aus `GameData.chemicals`, pH-Verträglichkeit (`PH_COMPAT`), Geräte (`machines`, `assignedMachineId`): Tempo, Verschleiß, Ausfall, Schadensrisiko, Lärmgrenze; Partner-Einsätze; Beteiligungsgewinne im `Monatsabschluss`. `cloneData()` ersetzt rohes `structuredClone` (Store-Funktionen!).
- UI: Tabs „Lager & Geräte“ und „Markt (M&A)“, Tender-Panel in „Aufträge“.
- Tests: `npm run test:bot` (Szenario-Asserts + 180-Tage-Lauf). Deployment: `vercel.json` (Vite, SPA-Rewrite, Asset-Caching), `engines.node = 22.x`.

## v0.11 — Balancing & Deploy-Doku
- Ökonomie-Hebel an zentralen Stellen: `ECON` (simulation.ts: Rüstzeit, Garantiestunden, SV/Urlaub, Versicherung/BG/Steuerberater, Ruf-Dämpfung), `PRICE_LEVEL` und `CHEM_LITERS_PER_M2` (catalog.ts), `QUICK_BID` (tenderEngine.ts).
- `engine/economyBot.ts`: Wirtschafts-Bot (Seeds), `npm run test:bot` gibt Seed-Tabelle, Kostenstruktur und SUMMARY aus und erzwingt Balance-Leitplanken (`BALANCE` in botTest.ts). `BOT_SEEDS=n` (Standard 24), `BOT_NO_GUARD=1` nur messen.
- `npm run verify` = tsc + build + Bot-Test. Deployment: siehe `docs/DEPLOY_VERCEL.md`.

## v1.0 — Release (Vercel-Fix, Szenarien, Stabilisierung)
- Vercel-Fehler `vite: command not found`: Ursache war der Build von `main` (nur README, keine package.json). Projekt auf Vite/Node 22.x/`npm ci`/`npm run build`/`dist` gesetzt, Branch `ccr-d192f9ef-7daf0k` deployt.
- `engine/scenarios.ts`: `startingCash`, `scenarioGoal` (Sieg-Log, Spiel läuft weiter); Wizard: Transport + HQ-Module; Minijob-Grenze 603 €; Auto-Stopp beim Zeitvorlauf.
- Tests: `npm run verify` (tsc + build + Bot inkl. Store-Integration, `nodeShim.ts`). Doku: `README.md`, `docs/DEPLOY_VERCEL.md`.

## v1.1 — Ereignisse, Schicht-Visualizer, Konkurrenz-Dynamik
- `engine/shiftVisualizer.ts`: zerlegt Einsätze der aktuellen Schicht in Räume mit 4-Farben-System (`ROT` WC, `GELB` Waschbecken, `BLAU` Büro/Flur/Glas, `GRUEN` Küche), Prognose je Raum aus Mitarbeiterwerten, `PH_COMPAT` je Raumoberfläche, Lager, Teamklima. Rein/deterministisch. UI: `ShiftLiveCard` (Ansehen, 1×/3×/8×, Überspringen).
- `engine/events.ts`: `GameData.events` (Beschwerden, Behördenkontrollen Zoll/Ordnungsamt/Gesundheitsamt, Personal-Dialoge) mit Optionen und Folgen (Kasse, Ruf, Teamklima, Moral/Treue). `resolveEvent` rein; `expireEvents` löst unbeantwortete Ereignisse mit schlechtester Reaktion aus. Verstöße aus echtem Zustand (`inspectionViolations`). `teamClimate` (0–100) wirkt auf Qualität (±4) und Kündigungen. Bot: `autoPolicy`.
- `engine/competitors.ts`: `GameData.market` hält Abweichungen vom Katalog; **alle Engine-Zugriffe über `liveCompetitors(s)`/`liveCompetitor(s,id)`** (nie direkt `COMPETITORS`). Monatlicher Marktzug (`updateCompetitors`): Preis, Ruf, Aufträge, Stimmung (`AGGRESSIV` erhöht Abwerbe-Druck).
- UI: Tab „Ereignisse“, Markt-Tab mit Trendpfeilen/Preiskampf-Badge. Store: `resolveEvent`; Auto-Stopp bei neuem Ereignis.

## Roadmap (offen)
1. Visualizer an echte Raum-Simulation koppeln (heute Prognose; Nebenräume wirken nicht auf Ergebnis), Behörden mit Vorwarnung/Wiederholungsprüfungen.
2. Konkurrenten reagieren auf Spieler-Angebote und übernehmen sich gegenseitig.
3. Balancing (Umsatz stark seed-abhängig, tendenziell großzügig), Kleinunternehmer-Umsatzgrenze.
4. Konkurrenz-Dynamik (Firmen wachsen/kaufen sich gegenseitig), Verkauf der eigenen Firma, Chemie-Rabatte bei Großabnahme.
