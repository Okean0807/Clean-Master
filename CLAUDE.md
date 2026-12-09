# Reinigungsunternehmen — Gebäudereinigung Business Simulator (v0.8)

## Neu in v0.8
1. **Privatleben & Familiendilemma (`FounderLifeState`, `familyStatus`, `familyEvent`):**
   - **Gründer-Privatleben:** Einstellbare monatliche `Privatentnahme` (€1.100–€2.400), persönlicher Stress (`founderStress` 0–100%) und private Notfälle (Autoreparatur, Familienausgaben). Zu niedrige Entnahme erhöht den Stress; Urlaubstag/Auszeit senkt Stress.
   - **Familie (ab v1.5 neutral):** Kandidaten haben `hasFamily` / `childrenCount` und `familyNote` – reine Lebensumstände (seltene Betreuungs-Ausfälle, Schichtwunsch). Familie macht weder besser noch schlechter bei Qualität/Tempo; es gibt keine Familien-Boni in Werten oder Texten.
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

## v1.2 — Raum-Modell, Kontrollen mit Vorwarnung, reagierende Konkurrenz
- `engine/roomModel.ts`: **gemeinsames Raum-Modell** für Simulation (`runVisit`) und Visualizer: Raumvorlagen, pH-Verträglichkeit je Raum, Schadensrisiko, Kreuzkontamination (Rot→Grün, Tuchwechsel), `overallQuality`. `simulation.baseQuality()` ist der deterministische Qualitätsanteil. Ohne Zufall/Zwischenfall ist Prognose = Ergebnis (Test). `GameData.shiftResults` hält die tatsächlichen Raumergebnisse der letzten Schicht (UI vergleicht mit der Prognose).
- Behörden: `GameData.inspections` (Prüftermine). Wöchentlich Vorwarnung (3 Tage, Risiko NIEDRIG/MITTEL/HOCH, Vorbereitung 150 € = −40 % Bußgeld); am Prüftermin zählt der **aktuelle Zustand**; bei Verstoß Nachkontrolle nach 14 Tagen (×1,5, bei erneutem Verstoß Ruf −2, keine Endlos-Kette).
- Konkurrenz: `reactToPlayer` (Niedrigpreise <92 % Markt, Tender-Siege/-Niederlagen → Groll, Preissenkung, Preiskampf), `pickRival` gewichtet Abwerbung nach Groll; `aiTakeover` (stärkerer Betrieb kauft schwächeren, max. 3/Spiel, `acquiredBy`; Partnerverträge werden umgehängt/gelöst). Immer `liveCompetitors(s)` nutzen und `!acquiredBy` filtern.
- Deploy: `main` = Arbeitsbranch (fast-forward), Vercel-Production-Branch `main`.

## v1.3 — UI-Redesign & UX (keine Logikänderung)
- **Design-System:** `index.css` (`.field`, `.label`, `.card`, `.subcard`, `.pb-safe`), `components/ui.tsx` (Tone-basierte `Card`, `Btn`, `Badge`, `Stat`, `Bar`, `StatusBadge` Neukunde/Stammkunde/VIP-Partner, `PackageBadge`, `RiskBadge`, `Impact`-Chips 💶⭐👥⏱🤝). Mobile-first: keine breiten Tabellen, Karten-Raster.
- **Navigation:** Sticky-Header (Kasse, Tag/Schicht), Desktop-Nav + mobile Bottom-Nav (`aria-label` „Hauptnavigation“ / „Hauptnavigation mobil“), Ereignis-Badge (rot bei Ablauf ≤1 Tag). `store/useUiStore.ts` (nicht persistiert) hält den aktiven Tab, damit Hinweise navigieren können.
- **`engine/insights.ts`:** `runway(s)` (Tage Liquidität, OK/WARN/KRITISCH) und `nextActions(s)` (priorisierte „Nächster Schritt“-Karte im Dashboard). Rein, im Bot-Test geprüft.
- Alle Ansichten (Wizard, Dashboard, Aufträge, Lager/Personal, Büro, Ereignisse, Markt, ShiftLiveCard) überarbeitet; Optionen zeigen Auswirkungen auf Geld/Zeit/Ruf.
- UI-Test: Playwright mobil 390×844 + Desktop 1400×1000 ohne Overflow/NaN/Konsolenfehler.

## v1.4 — Zeitbudget je Raum & Gegenangebote
- **Zeitbudget (`roomModel.ts`: `TIME`, `timeBudgetHours`, `planRoomTimes`):** Budget = Normaldauer (Mitarbeiter mit Erschöpfung 40, intaktes Gerät, volle Chemie; `simulation.normalVisitHours`) + 20 % Toleranz. Räume haben `prio` (1 Pflicht/Hygiene, 3 verzichtbar); reicht die Zeit nicht, werden Räume nach Priorität `SKIPPED_TIME_OUT` (Qualität 10 %, kein Schaden/Kreuzkontamination). Folgen: weniger Qualität, nur geleistete Stunden werden abgerechnet (bei Festpreis volle Rechnung), Zufriedenheit/Treue ↓, Beschwerdechance (`complaintBase + Anteil × complaintFactor`, Ursache „Zeitmangel“ in `createComplaint`). **Keine Schichtlängen-Deckelung** (würde große Objekte und das Balancing sprengen, getestet: Marge 6 % → −3 %).
- `simulation.visitHours()` ist gemeinsame Quelle für `runVisit` und Visualizer (Prognose = Ergebnis gilt weiter, auch bei Zeitmangel). `ShiftResult` hat `budgetHours/neededHours/missedMinutes/complaintRisk`; `LiveShiftPreview` Entsprechungen. UI: ShiftLiveCard zeigt Alarmkarte, gestrichelte „übersprungen“-Räume, Ergebnis mit Zeitbilanz; Angebotsformular warnt bei Zeitmangel (Erschöpfung/Chemie).
- **Gegenangebote (`engine/counterOffers.ts`):** `GameData.counters`. Nach erfolgreichem Schnell-Angebot (`submitBid`) kann der Kunde nachverhandeln (`maybeCounter`): −5…8 % Preis, Gratis-Grundreinigung oder Gratis-Qualitätskontrolle. Antworten `ACCEPT` (100 %), `COMPROMISE` (halbe Forderung, ~70–85 %), `REJECT` (~25–60 %); Erfolg/Verlust über `resolveCounter` (rein), `signQuickBid` unterschreibt den Vertrag. Flexibilität aus Ruf, Kundenstatus, Vertrieb. Verfall nach 3 Tagen (`nextDay`). Keine Gegenangebote bei Notdienst, Konzern-Subauftrag und öffentlicher Ausschreibung. Store: `resolveCounter`. UI: Karte „🤝 Gegenangebote“ in Aufträge, Badge am Tab, „Nächster Schritt“.
- Tests: Zeitbudget (Prioritäten, Prognose = Ergebnis, Beschwerde), Gegenangebote (Würfel, Optionen, Verfall, Store). Der Store-Integrationstest beantwortet Ereignisse/Gegenangebote, damit der Auto-Stopp ihn nicht stoppt.

## v1.5 — Buchhaltung, Passports, Einstellungen, Spielstände, Planung, Rucksack
- **Buchhaltung (`engine/ledger.ts`, `BuchhaltungView`):** `GameData.ledger` (max. 1500 Einträge) bucht jeden Geldfluss (`book`/`pushLedger`) in Kategorien (Einnahmen: Rechnung/Sofort/Notdienst/Zusatz; Ausgaben: Lohn, Fahrtlohn, Chemie, Geräte, Miete/Module, Leasing/Kraftstoff, Werbung, Steuerberater/Versicherung, Privatentnahme, Steuern/USt). **Invariante:** Summe des Journals = Kassenänderung (Test). Filter Schicht/Tag/Woche/Monat; Runway.
- **Passports (`data/passports.ts`, `Passport.tsx`):** Chemie (Zusammensetzung, pH, Verdünnung, Einsatz/Flächen, beste Sektoren, Gefahren) und Geräte (Zweck, m²/h, dB, Antrieb/Akku, Verschleiß, Sektoren) in Lager/Shop und Angebotsformular.
- **Bewerber:** 2–3 **positive** Merkmale sichtbar, 0–2 **negative** verborgen; Enthüllung nur in passenden Situationen (`revealTraits`: Stress, Überlastung, Fehler, Chemie/Technik, vergessener Schlüssel) – kein Zeitablauf. Familie ist neutral (kein Werte-Bonus, nur seltene Ausfälle/Schichtwunsch).
- **Einstellungen (`useSettingsStore`, Key `clean-master-settings-v1`):** Schriftart, Textgröße (Root-rem), 4 Themes, 5 Akzentfarben. Tailwind-Farben sind CSS-Variablen (`src/themes.css`, erzeugt durch `scripts/gen-themes.cjs`); `data-theme/-font/-size/-accent` am `<html>`.
- **Spielstände (`store/saves.ts`, Key `clean-master-slots-v1`):** Autosave + 4 Slots mit Metadaten, Laden/Überschreiben/Löschen, JSON-Export/-Import (`SAVE_FORMAT`, `migrateData` ergänzt alte Stände). Erreichbar im Header und im Startbildschirm.
- **Planung (`engine/routing.ts`, `PlanView`):** Stadtplan (Stadtteile, Objekte, Status, Personal, Tour), Routenmodus `AUTO` (Nächster Nachbar) / `MANUAL` (`routeOrder`, ▲▼). Tour je Schicht: Fahrminuten bestimmen Fahrtlohn, Kraftstoff (`ROUTE.fuelPerMin`, 35 % Fixanteil) und Fahrzeug-Verschleiß (Panne < 25 %, Werkstatt 150 €). `travelMinutes` = `legMinutes` vom Sitz. Wochenplan (7×3, Doppelbelegung rot), Monatsplan (30 Tage, erwartete Zahlungseingänge), Stundenlimits inkl. Minijob-Grenze.
- **Rucksack & Fahrzeug (`engine/loadout.ts`, `LoadoutPanel`):** RPG-Slots (Gründer 12 / MA 10 Slots, Kombi 24 / Caddy 40 / Transporter 70 + Nutzlast). `packMode` `AUTO` (virtuelles Packen je Einsatz; Fehler nur bei Kapazität oder Trait *Schlüssel-Schussel*) / `MANUAL` (`loadouts`, Verbrauch bleibt, `packAuto` im Store). `checkGear` in `runVisit`: Schlüssel fehlt → 55 % Einsatz scheitert, sonst 45 min; PSA fehlt → verweigert; Gerät fehlt → Handarbeit; Tücher fehlen → Kreuzkontamination; Chemie/Werkzeug → Qualität/Zeit/Schadensrisiko. `buildNeeds` in simulation.ts.
- **Balance:** Leitplanke Nettomarge 4 % → **2,5 %** (versteckte Negativ-Eigenschaften, Fahrtkosten; 80-Seed-Messung ≈ 2–3 %). Verify: Marge n=24 ≈ 6 %.
- Persistenz: alte Spielstände werden in `merge`/`migrateData` mit Defaults ergänzt.

## v1.6 — Kalender, Visuals, Einsteiger-Führung (keine Änderung an der Simulation)
- **Kalender (`engine/calendar.ts`, `CalendarView`):** `calendarEvents(s, from, to)` aggregiert Zahlungseingänge (Rechnungen), Monatsabschluss (geschätzte Kosten), Fristen (Ereignisse, Gegenangebote, Notdienst-Anfragen), Ausschreibungen, Behörden-Termine, Einsätze und neutrale Personal-Hinweise (Kinderbetreuung = kleines Ausfallrisiko, ohne Wertung). `dayCard(s, day)`: Einsätze, Personal, erwartete Ein-/Ausgaben, Risiken (Chemie, Schlüssel, Transport, Doppelbelegung, Kasse zum Abschluss); vergangene Tage lesen das Journal. Rein, mutiert nichts.
- **Führung (`engine/guide.ts`, `NextActionBanner`):** `stageOf(day, guidance)` (Progressive Disclosure: AUTO Tag 1 / 2–3 / ab 4; EINSTEIGER 3/7; VOLL), `TAB_STAGE`/`tabVisible`/`planSubsFor`; `shiftGear` (Gepäck pro Stopp, gleiche Logik wie `runVisit`), `readiness`, `trafficLights` (Geld/Kunden/Bereit), `guideNext` (Auftrag → Mitarbeiter → Bereitschaft → Start; Dringendes zuerst), `moodOf`. Einstellung `guidance` (Spielhilfe) in `useSettingsStore`.
- **Visuals (`components/Visuals.tsx`, `Hint.tsx`):** `RoomScene` (SVG je ServiceType), `ReqIcons`, `PhScale`, `NoiseGauge`, `SectorChip`, `Avatar` (Stimmung aus Erschöpfung/Moral, nur enthüllte Negativ-Eigenschaften als Plakette), `BackpackSvg`/`VehicleSvg`; `Hint` = „?“-Karte am Bildschirmrand. `LoadoutPanel`: Schicht-Check mit fehlenden Teilen, „Doch einpacken“/„Alles ergänzen“ (`topUpLoad`, `missingItems`).
- Stufe 1 blendet Detail-Kennzahlen, Personal/Lager/Büro/Buchhaltung/Markt aus; Planung zeigt nur „Rucksack & Fahrzeug“ (manuelles Packen/Routen ab Stufe 3). `Badge` bricht lange Texte um (Mobile-Overflow).

## v1.7 — Lebendige Stadt, Kommunikation, Weiterbildung, Gewerkschaft
- **Welt (`engine/world.ts`, `worldTypes.ts`):** `GameData.world` mit `WorldFirm` (Profile DUMPING/GROSSOBJEKTE/SPEZIAL/UNZUVERLAESSIG; Status AKTIV/KRISE/INSOLVENT; Gesundheit als Random Walk), Beziehung `world.rel` → Haltung (≤−25 KONKURRENT, ≥35 PARTNER). `worldTick` täglich, `updateRelations` monatlich, `weeklyPoach`/`b2bTick` wöchentlich. Krisen → heiße Aufträge (`hotFrom`, 4 Tage) und freie Spezialisten (`fromFirm`). Weltfirmen nehmen an Ausschreibungen teil; `liveCompetitor` fällt auf Weltfirmen zurück.
- **Nachrichten (`commsCore.ts`, `comms.ts`, `CommsView`):** `GameData.comms.inbox`; Info vs. Anfragen mit `actions`, `expiresDay`, `defaultAction` (schlechteste Wahl bei Ablauf), `autoAction` (Bot). Limits MAX_OPEN_ASKS=5, MAX_INFO=10, Verlauf 40. Kanäle TEAM/MARKT/B2B/GEWERKSCHAFT, gesteuert über `engine/stage.ts` (`GameData.guidance`): Stufe 1 keine, Stufe 2 nur Infos TEAM/MARKT, Stufe 3 alles, Gewerkschaft ab Tag 12.
- **Crew (`crew.ts`):** Bindungen aus deterministischem Hash der IDs; ≥40 → Dauer ×0,97 + Moral; ≤−40 → ×1,04, Moral −1,2; Konflikte (Mediation 120 €), Schichttausch (`crew.swaps`, `activeSwap`), Weiterbildungswünsche.
- **Weiterbildung (`training.ts`, `WeiterbildungView`, `Certs.tsx`):** Kurse CHEMIE/HYGIENE/HOEHE/MASCHINEN/KUNDEN/PSA, 1–3 Tage, Kosten + 6 bezahlte Std./Tag, Ledger `TRAINING`, Storno 50 %; Zertifikate/Wertesteigerung wirken in `runVisit`, Ausschreibungen, Passports, Kalender, Avatar. Mitarbeiter im Kurs fallen aus.
- **Gewerkschaft (`union.ts`):** Beziehung, Druck, Tarifstufen (`wageBonus`), `strikeRisk`; Nachrichten TARIFF/OVERTIME/DOCS/STRIKE/CITY; Streiktag = Angestellte fehlen (Zufriedenheit −10, Treue −6, Ruf −0,3). Ledger `UNION`, `B2B_COST`, `REV_B2B`.
- Kalender/`dayCard`/`nextActions` zeigen neue Termine ohne Mutation. `migrateData` (SAVE_VERSION 1.7) ergänzt `world`, `comms`, `crew`, `union`, Training. `cloneData` in `engine/clone.ts`.
- Bot: Mitarbeiter-IDs im Wirtschaftsbot aus dem Seed-RNG → Ergebnisse deterministisch (n=24: Marge 9,9 %). Ledger-Invariante auch über 300 Tage getestet.

## v1.8 — Fuhrpark & Crews, Meine Firma, Betriebsrat, Kunden, Angebot-Rechner, Herstellermarkt, Porträts, Lebenslauf
- **Flotte (`engine/fleetOps.ts`, `FuhrparkView`):** `GameData.crews` (Fahrzeug, Fahrer, ≤ 4 Mitglieder), `dealerStock(day)`, Upgrades, `assignVehicles`/`loadPlan`; `routing.groupTours` und `loadout.vehicleCap` arbeiten je Fahrzeug. Ohne Crews: Verteilung reihum (altes Verhalten). Überladung → Verschleiß ×1,25.
- **Firma (`FirmaView`, `valuation.ts`):** `history`, `valueFirm`, `saleOffers`/`sellFirm` (ab Tag 60, setzt `sold` + `gameOver`, Ledger `FIRM_SALE`/`DEBT`/`TAX`). **Betriebsrat (`betriebsrat.ts`):** `works`, ≥ 5 Wahlberechtigte/≥ 3 Wählbare, Nachrichten `BR_*`, Ledger `WORKS`, wirkt auf Kündigung/Streikrisiko.
- **Angebot (`serviceOptions.ts`, `angebot.ts`):** `JobOffer.options`, `quote()` (Netto/USt/Brutto, Marge, Gewinnchance, Konkurrenz); Ausschreibungs-Gegenangebot `tenderCounter.ts`; Rivalen-Partnerabwerbung `rivalry.ts`.
- **Hersteller (`suppliers.ts`):** `GameData.suppliers` (Preisindex, Engpässe, Releases, Chemie-Generationen, Exklusivvertrag); Kauf immer über `chemPrice10L`/`machinePrice`/`allMachines`.
- **Personen (`people.ts`, `resume.ts`):** `FaceSpec`, `faceFrom`, `contactOf`, `cvOf` (deterministisch, negative Eigenschaften nur indirekt); `founderFace`.
- Staffelung: Tabs `firm`/`fleet`/`clients` ab Stufe 2, komplexer Angebot-Rechner ab Stufe 3. `migrateData` → `SAVE_VERSION 1.8`. Test-Sektion 3h in botTest.ts.

## v1.9 — Protokoll (Tuch-/Zonenwechsel), Betriebsrat-Steuerung, Vertragsverlängerung
- **Protokoll (`engine/protocol.ts`, `ProtocolPanel`):** `JobOffer.protocol` STRIKT/STANDARD(undefined)/SCHNELL; wirkt in `evaluateRooms` (Kreuzkontamination), `visitHours` (Zeit), `buildNeeds.clothQty`/`checkGear`/`consume` (Tücher), `runVisit` (Wäschekosten, Hygiene-Vorfälle, `hygieneMiss` → Gesundheitsamt in `inspectionViolations`). `ActiveContract.clothPlan` (WASCHEN/NACHKAUFEN) für fehlende Tücher. Visualizer teilt Pfad über `evaluateRooms`/`visitHours`.
- **Betriebsrat (`betriebsrat.ts`):** `worksActions(s)`/`doWorksAction(s,id)` (START, SUPPORT, MEETING, AGREE_OVERTIME, AGREE_SCHEDULE), `WorksState.meetingUntil/lastMeeting/agreements`; `union.strikeRisk` liest sie. Store: `worksAction`. UI nur ab Stufe 3 in `FirmaView`.
- **Verlängerung (`engine/renewals.ts`, `RenewalCard`):** `ActiveContract.endDay/ending`, `GameData.renewals`; `renewalTick` (täglich in `nextDay`), `clientTerms`, `renewalQuote` (nutzt `quote`), `renewalOdds`, `answerRenewal`. Unbeantwortet: Kundenkonditionen; Stufe 1 stille Verlängerung. Kalender/`nextActions` zeigen Fristen. Store: `answerRenewal`, `setProtocol`, `setClothPlan`.
- `migrateData` → `SAVE_VERSION 1.9`. Test-Sektion 3i in botTest.ts.

## v1.10 — Einsteiger-Motivation, Episoden, Start-Wächter, Betriebsrat nur auf Wunsch
- **Mini-Ziele (`engine/goals.ts`, `GoalsCard`):** `GameData.goals` (Ziel-ID → Tag). 5 Ziele (Sauberer Start, Das erste Geld, Gut gepackt, Verstärkung, Starke Schicht) mit Belohnung (Ruf, Geld über Journal `BONUS`, Chemie); Fortschritt aus dem echten Zustand, Auszahlung einmalig in `goalsTick` (nach jeder Schicht); alte Spielstände ab Tag 8 gelten als erledigt (`legacyGoals`, keine Nachzahlung). Toast bei Erfolg (`Toaster`, `useUiStore.flash`).
- **Episoden (`events.ts`: `maybeEpisode`, `EventKind` `EPISODE`):** 7 % je Einsatz – Kundenwunsch vor Ort, Chemie-Zweifel des Neulings, Tempo vs. Sorgfalt; Optionen mit klaren Folgen (Kasse über Journal, Ruf, Schadenswurf; Zertifikat CHEMIE senkt Risiko). Unbeantwortet = schlechtere Wahl; `autoPolicy` für den Bot.
- **Start-Wächter (`engine/startGuard.ts`, `components/StartGuard.tsx`):** `startRisks(s)` (kritische Bereitschaft: Schlüssel/PSA/Chemie leer/kein MA/erschöpft; Fahrzeug < 25 %; Kasse im Minus/Runway < 10 Tage), nur wenn Einsätze anstehen. **Alle Zeitvorläufe laufen über `requestAdvance(n)`** (nie direkt `advanceShifts` in der UI); Dialog mit Schnell-Fix (`packAuto`, `serviceVehicle`, Navigation) oder „Trotzdem starten“. Bot/Engine unberührt.
- **Betriebsrat nur auf Wunsch (`betriebsrat.ts`):** `Employee.grievance` wächst täglich bei Erschöpfung ≥ 60 / Moral < 50 / Treue < 45, klingt sonst ab; `worksWishers` (≥ `WISH.grievanceAt` 5), `wishMet` (≥ `WISH.min` 2). `START` und die Nachricht `BR_INIT` brauchen Schwellen (≥ 5/≥ 3) **und** Wunsch. FirmaView: Wunsch-Panel mit Avataren + Gründen, Kündigungsschutz-Hinweis, Toast.
- **Klartext (`engine/plain.ts`):** `marginPlain`, `overtimePlain`, `worksPlain` (Angebot zeigt „Von 100 € bleiben …“).
- `migrateData` → `SAVE_VERSION 1.10`. Test-Sektion 3j in botTest.ts; botTest-Startzustand setzt `goals: legacyGoals(99)`, damit ältere Tests keine Prämien/Chemie erhalten.

## Roadmap (offen)
1. Raum-Reihenfolge innerhalb eines Einsatzes als Spieler-Entscheidung (Tuchwechsel: erledigt in v1.9, Crews/Fahrzeuge: v1.8).
2. Gegenangebote bei Verlängerung öffentlicher Ausschreibungen.
3. Balancing (Umsatz stark seed-abhängig, tendenziell großzügig), Kleinunternehmer-Umsatzgrenze.
4. Konkurrenz-Dynamik (Firmen wachsen/kaufen sich gegenseitig), Verkauf der eigenen Firma, Chemie-Rabatte bei Großabnahme.
