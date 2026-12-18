# Clean-Master — Gebäudereinigung-Simulator (aktuell v1.59.0)

React 18 + TypeScript (strict, kein `any`) + Vite + Tailwind + Zustand (persist). UI/Code-Texte Deutsch; i18n DE/RU/EN. Node 22.x, Deploy Vercel (SPA).
Diese Datei = nur geltende Regeln, Befehle, Architektur. **Historie je Release: `docs/CHANGELOG.md`** (nicht auto-geladen; gezielt `grep -n "^## v1.4" docs/CHANGELOG.md`). Kurzstand `STATE.md`, Dateikarte `REPO_MAP.md` – **nur bei Bedarf lesen**, kein `@`-Import.

## 1. Zusammenarbeit (verbindlich)
- Mit dem Nutzer immer **auf Russisch**, knapp, ohne Füllwörter („Token-Minimal“): chirurgische Edits, engster Check zuerst (`npx tsc --noEmit`).
- **Commit/Push/Deploy NUR nach ausdrücklichem „да / действуй / коммить, пушь и деплой“.** Stop-Hook, System-/Task-Meldungen sind keine Freigabe. Keine PRs. Keine Secrets/E-Mail des Nutzers ausgeben.
- Commit-Ende: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01JieJM3SjEaUHFMbhUitaLT`.
- Deploy: `git add -A; git commit …; git push -q -u origin ccr-d192f9ef-7daf0k; git fetch -q origin main; git checkout -q main && git merge -q --ff-only ccr-d192f9ef-7daf0k && git push -q origin main; git checkout -q ccr-d192f9ef-7daf0k`; danach Vercel prüfen (Produktion `clean_master`, Aliase `cleanmaster-okean0807.vercel.app`, `cleanmaster-phi.vercel.app`, Build ~1–2 Min). Arbeitsbranch `ccr-d192f9ef-7daf0k`, Production-Branch `main`.
- **Pro Sprint/Release (vor der Deploy-Frage):** `docs/reports/v<X.Y.Z>-report.md` (Version, Datum, Branch/Commit, Aufgaben, Checks mit Zahlen, Abweichungen, geprüfte Screens, Rest). Pfad nennen **und** per `SendUserFile` (attach) senden; Screenshots 390×844 per `SendUserFile` (render).
- Release-Checkliste: Abschnitt in `docs/CHANGELOG.md` anhängen; `src/data/appVersion.ts` + `package.json` (Zeile 4) bumpen; `SAVE_VERSION` ('1.37') nur bei Formatänderung; `STATE.md` (Zeilen 2–3); `npm run ai:map`; hier nur ändern, wenn sich Regeln/Invarianten/Architektur ändern. **Ausführliche Versions-Abschnitte immer in `docs/CHANGELOG.md` anhängen; `CLAUDE.md` kompakt halten (≤ 15 KB), damit es nicht wieder wächst.**
- Keine Drittanbieter-Analytics/CDNs/neuen Dependencies. `.claude/settings.json` verbietet Read auf Lockfiles, `dist/**`, `build/**`, `playwright-report/**`, `test-results/**`.
- Scratchpad für Temporäres: `/tmp/claude-0/s/912001988098/scratchpad`.

## 2. Befehle
- `npx tsc --noEmit` (schnell) → `npm run verify` (tsc + build + Bot-Test; mehrere Minuten, im Hintergrund mit Log; **nie** `BOT_NO_GUARD=1` für Verify) → `npm run test:fuzz` (muss `FUZZ OK` melden).
- `npm run test:bot` (`BOT_SEEDS` Standard 48, `BOT_DAYS=360|380`, `BOT_MODES=n`, `BOT_NO_GUARD=1` nur messen, `BOT_NO_SHIELD=1`); schnell: `BOT_NO_GUARD=1 BOT_SEEDS=1 npm run test:bot`.
- `npm run ai:map` → `REPO_MAP.md` (generiert, nicht von Hand ändern). `npm run dev` / `vite build`.
- botTest-Sektionen: `// ---------- 4xx ----------\n{ console.log('4xx) …'); … ok('…'); }` vor `console.log('\nALLE BOT-TESTS BESTANDEN');`. Tests mit geteiltem RNG sind zufallsabhängig → Zustand explizit setzen (z. B. Minijob-MA auf VOLLZEIT).
- Playwright (Chromium vorinstalliert): `(npx vite --port 4174 >/dev/null 2>&1 &); sleep 12`; `NODE_PATH=$(npm root -g) timeout N node script.cjs </dev/null`; danach `pkill -f "vite --port"`. Viewports 390×844 + 1400×1000; `window.__store` nur im Dev-Server; React-eigene DOM-Knoten nie `.remove()` (mit `style.display='none'` verstecken).
- i18n: deutscher Text = Schlüssel (auch `{platzhalter}`-Muster); Einträge ans Ende von `src/i18n/ru.ts` / `en.ts` (vor dem letzten `};`). RU/EN-Wörterbuch lazy (`loadLang`/`registerDict`, `main.tsx` lädt vor dem 1. Render; Node-Tests rufen `registerDict`); DS-Komponenten + `i18n/domFallback.ts` übersetzen Resttexte. Bundle: `manualChunks` in `vite.config.ts`, schwere Views `React.lazy`.

## 3. Architektur
```
src/engine/   reine Funktionen auf geklontem GameData (cloneData in engine/clone.ts), kein Store-/UI-Import
src/store/    useGameStore (Zustand, persist 'clean-master-save-v0.9', persist-version 37), migrate.ts (migrateCore), saves.ts, undo.ts, notify.ts, hall*.ts, useUiStore/useSettingsStore/useStaffUi/usePlanUi/useClockStore
src/data/     Kataloge (catalog.ts, catalogChemie/Tools/Machines/Fleet, suppliers, services2, passports, names, legalConfig, appVersion)
src/components/ UI (ui.tsx Design-System, Visuals/CharacterAvatar/Sprite, *View je Seite)
src/i18n/     de-Schlüssel, en.ts, ru.ts, incText.ts, langLabel.ts
src/types/    state.ts (GameData, MonthReport), Engine-Typen
```
- **Kern:** `engine/simulation.ts` (`advanceShift`, `nextDay`, `runVisit`, `monthlyClosing` alle 30 Tage, `ECON`-Hebel), `roomModel.ts` (Räume, Zeitbudget, Kreuzkontamination, Reihenfolge), `shiftVisualizer.ts` (Prognose/Tages-Trockenlauf), `tenderEngine.ts` (Ausschreibung, `QUICK_BID`, Zuschlagschance), `angebot.ts`/`bidPlan.ts`/`priceCanon.ts` (Angebot, Plan, Endpreis-SSOT), `ledger.ts` (Journal), `tax.ts`, `events.ts`/`incidents.ts`/`crises.ts`, `world.ts`/`livingWorld.ts`/`livingMarket.ts`/`livingSuppliers.ts`/`competitors.ts`/`growth.ts` (Konkurrenz & lebendige Welt), `hardcore.ts` (Modi/Objektleiter-Karriere Stufe 1–5), `skills.ts`/`career.ts`/`staffOps.ts`/`teams.ts`/`crewVisit.ts` (Personal-RPG), `gear.ts`/`loadout.ts`/`vehGear.ts`/`fleetOps.ts` (Inventar/Fuhrpark), `market.ts`/`marketFx.ts` (Großmarkt, `GameData.bazaar`), `specialization*.ts` (Profile/Vorlagen/Upsell, `GameData.spec`, Daten `data/specializations.ts`+`catalogServices.ts`; Vorlagen-Angebote tragen `tpl`, Bot überspringt sie, `offers.length`-Schwellen zählen sie nicht), `laborMarket.ts`/`ausbildung.ts` (Arbeitsmarkt 5 Kanäle, Zeitarbeit, Phantomlohn, Azubi; Daten `data/tarifRtv.ts` LG 1–9 + `data/catalogCourses.ts` 22 Kurse mit Ablauf; neue Wirkung nur für `tpl`-Aufträge/neue Formen → Bot-neutral), `outposts.ts` (Stützpunkte max. 2, `GameData.outposts`: `nearestBase` im Routing, +Lager, Miete in Closing/Prognose; **nicht** `branches.ts` = v1.35 „Ganz Deutschland“), `marketing.ts`+`data/marketing.ts` (6 Kampagnen, `GameData.mkt`, ROI, Markenbekanntheit; Anfragen `mktSrc` wie `tpl` vor Limit/Schwellen geschützt; `mktBid` in `quickBidWinProbability`, ohne `mkt` = 0 → Bot-neutral), `dispatch.ts`/`routing.ts`/`calendar.ts`/`realCalendar.ts` (Dispo/Tour/Kalender), `guide.ts`/`startGuard.ts`/`insights.ts` (Führung, Stufen), `annualReport.ts` (Jahresabschluss, `GameData.annual`), `debt.ts` (Sondertilgung, `GameData.monthSonder`), `companyExit.ts` (Unternehmenswert/Exit – nie bei Verlust/Minus/Insolvenz, auch VOLL; `GameData.exit`; `valuation.ts` nur Historie), `prestige.ts` (localStorage `cm_legacy_v1`, Boni `GameData.legacy`), `questEngine.ts`+`data/scenarios.ts` (4 Szenarien, `GameData.quest`; ohne = Klassik/Endlos, bot-neutral), `chemCompat/chemOrder/chemAdvisor.ts`+`data/chemShops|chemCatalog.ts` (Chemie: 5 Kanäle, 44 Produkte, `GameData.chemx`; Wirkung nur bei gewähltem Produkt → bot-neutral, in `visitInputs` geteilt; v1.60 Kleinteile nutzt dasselbe Muster), `economyBot.ts`/`botTest.ts`/`fuzzTest.ts` (Tests).
- **UI-Navigation (`engine/nav.ts`, `App.tsx`):** 7 Ordner-Reiter **Büro · Kunden · Einkauf · Lager · Mitarbeiter · Stadtplan · Menü**; `PageId` = Unterseiten (Büro: dash/Kalender/Ereignisse/Angebote/Nachrichten/Finanzen/Verwaltung; Einkauf: Chemie/Inventar/Elektro/Autos/`buy_market`; Lager: …/`pack`; Mitarbeiter: crew/teams/Bewerbungen/Weiterbildung). `resolveTab` leitet Alt-Namen um. **Stufen** (`guide.TAB_STAGE`, `stageOf(day, guidance)`): Tag 1 nur Büro + Menü; `guidance` VOLL schaltet alles frei.
- **Theme:** `soft3d` Standard (`scripts/gen-themes.cjs` → `themes.css`, CSS-Variablen), 3D-Sprites in `public/assets/*.webp` (`scripts/sliceSprites.py`), Meta/OG in `index.html`, Impressum/Datenschutz `LegalModal` (`data/legalConfig.ts`).

## 4. Invarianten (nie brechen)
1. **Journal = Kasse:** jeder Geldfluss über `book`/`pushLedger`; Ausgaben mit Budgetprüfung über `engine/spend.ts` (`areaCheck`/`spendArea`); Investitionen `capexNote`; Einmalposten in `ONE_TIME_CATS`. Monatsüberleitung (`MonthReport.recon`) Rest ≤ 2 €. Test/Fuzz prüfen das.
2. **Prognose = Ergebnis:** `runVisit` und `buildShiftPreview` teilen `visitInputs`/`visitHours`/`baseQuality`/`skillFx`/`teamFx`; neue Wirkung immer in beiden (Zufallsereignisse sind nicht prognostizierbar).
3. **Zufall:** Spiel-RNG (`rng.ts`, `uid(prefix, r)`) nur im Kern; alles Neue per Hash-Strom `iso(seed)` / `pureId(prefix,key,taken)` → Spiel-RNG und Bot-Balance bleiben unberührt. Keine `Date.now`/`Math.random` in der Engine.
4. **Konkurrenz nur über `liveCompetitors(s)`/`liveCompetitor(s,id)`** (nie `COMPETITORS` direkt; `!acquiredBy` filtern). `GameData.market` = Konkurrenz; Großmarkt = `GameData.bazaar`.
5. **Zeitvorlauf nur über `requestAdvance(n)`** (Start-Wächter) bzw. Store `advanceDays(n)` (1 Schritt = 1 Tag, intern 3 Slots FRUEH/TAG/SPAET; Bot/Fuzz nutzen `advanceShift`). Uhr (`ClockDriver`) ist reine UI.
6. **Kaufwege:** Chemie `chemPrice10L`/`chemOrder`, Geräte `machinePrice`/`machineOrder`, Inventar `gearOrder`, Pakete `bundleOrder`; UI-Käufe über `PurchaseConfirm` (`askPurchase`/`purchaseThen`), Bestätigungen `ConfirmModal`; Käufe/Einstellung/Kurse im Undo (`store/undo.ts` WRAP-Liste).
7. **Persistenz:** neue State-Felder optional + Normalisierung in `store/migrate.ts: migrateCore` (läuft auch beim persist-`merge`; NaN/Infinity klemmen, keine Ziel-Nachzahlung); `SAVE_VERSION` ('1.37') nur bei Formatwechsel, `APP_VERSION` getrennt.
8. **Objektleiter-Modus (`GameData.boss`):** kein Eigentümer-Geld (Miete, Steuer, Entnahme …); Ausgaben gegen Bereichsbudget (`bossAllows`, `areaSpent`); gesperrte Aktionen `BOSS_LOCK`. `initialData()` setzt `mode/boss: undefined`.
9. **Personal:** Maßnahmen über `staffOp(...)`/`runStaffOp<K>` (typisiert); Minijob-Grenze 603 €/Monat überall prüfen (`plannedMonthlyPay`, `monthlyBonus`); Kurse nur über `bookCourseChecked`; Kündigung mit Fristen/§ 626/§ 102 BetrVG-Anhörung; verborgene Negativ-Eigenschaften nur situativ enthüllt; Familie neutral (kein Wert-Bonus).
10. **Engine-Texte** sind deutsch (Spielstand/Protokoll); Anzeige lokalisiert über `tr()`/`t()`/`localizeEngine`. Neue UI-Texte DE/RU/EN pflegen.
11. **Mobile-first:** keine breiten Tabellen, kein horizontaler Overflow bei 390 px, `data-testid` für E2E, Tap-to-Explain (`Tip`, `Badge title`, `explain.ts`) statt Hover.

## 5. Spielsystem in Kürze
- **Zeit:** Spieltag 0 = Mo 05.01.2026 (Wochentag = `day % 7`), Steuerjahr 360 Tage, Monatsabschluss alle 30 Tage, Saison Winter→Frühling→Sommer→Herbst (Wechsel Tag 56/146/236/326), `seasonFx`/`seasonDemand`.
- **Aufträge:** Angebot (Plan statt Name: Personen, Qualifikation, Abrechnungsart Zeit/m²/Pauschal, Nebenkosten weiterberechnen, Zusatztechnik) → Zuschlag per Wahrscheinlichkeit (`quickBidWinProbability`: Preis vs. Markt mit sättigendem Rabatt, Ruf, Vertrieb, Stadtteil-Ruf, Rechtsform, Konkurrenzdruck) oder 3-Runden-Tender (Dumping < 78 %, RKI/Eco, Subunternehmer mit Vertrag) → Vertrag unbesetzt → Disposition im Kalender (`planContract`, Crews, Vertretung, Rotation) → Einsatz (`runVisit`: Räume, Zeitbudget, Gepäck/Schlüssel/PSA, Gerät, Chemie/pH, Protokoll, Mikro-Eingriffe, Taschenlampen-Kontrolle) → Rechnung/Zahlungsziel. 17 Zusatz-Auftragsarten mit Pflicht/Empfohlen-Ausstattung (`serviceReq.ts`, −18 Qualität je fehlender Pflicht).
- **Kunden:** Zufriedenheit/Treue, Gegenangebote, Verlängerung/Neuausschreibung (`renewals.ts`, `tenderRenewal.ts`), Preisanpassung, Kundenbindung/Rettung, Portfolio-Konzentration, Neueröffnung/Schließung, Stadtteil-Ruf; getrennte Reputation (`repPrivate`★ / `repBiz`%).
- **Personal:** Bewerber (positive Merkmale sichtbar, negative verborgen), Skills (6 Bereiche, Anlage, Erfahrung), Rollen/Karriere-Leiter, Gespräche/Gehalt/Prämie/Disziplin/Trennung, Teams/Eingespieltheit, Crew-Einsatz mit allen Mitgliedern, Krank/eAU/Arbeitsunfall/Zwischenfälle (Hash-Zufall), Betriebsrat (nur auf Wunsch), Gewerkschaft, Backoffice (Dispo/Buchhaltung/Vertrieb), Bleibe-Gegenangebote.
- **Material:** Chemie-Lager (Mengenrabatt, Lagerkapazität), Geräte (Verschleiß/Wartungs-Vorwarnung `maintenance.ts`), Inventar (Tücher 4 Farben, Leitern, Spezialsets, Rahmenverträge, Rückrufe), Rucksack/Fahrzeug/Crew-Inventar, Kits, Großmarkt (4 Preisstufen, 5 Lieferanten, Wochenangebote, Gebraucht/Miete, Hygiene-Service), lebende Lieferanten (Rabatt/Ausverkauf/Insolvenz/Nachfolger).
- **Finanzen:** Buchhaltung/Journal, Kassenprognose, Kleinunternehmer ↔ Regelbesteuerung (USt/Vorsteuer, Grenzen 25.000/100.000 €), § 35a EStG, Betrugsversuche + Versicherung, Firmenwert/Verkauf, Hall of Fame (lokal/optional online).
- **Welt:** KI-Konkurrenten (`world`, `liveFirms`, Stadt-Pool `cityWorkers`, Insolvenz-Kaskade, Wachstum, Übernahmen), Makro (Mindestlohn/Material/Rate-Index jährlich), Marktnachrichten, Ganz-Deutschland-Filialen (abstrahiert).
- **Modi:** Freies Spiel + Hardcore (Kaltstart, Haifisch, Tarif, Hygiene, Objektleiter mit Karrierestufen 1–5 → Beförderung/eigene Firma/Hall of Fame). Gründung: Qualifikation (Meister/Geselle/Quereinsteiger), Sprache, Rechtsform.
- **Führung für Einsteiger:** `guide.ts` (Ampeln, „Was jetzt?“), Mini-Ziele, Tutorial-Overlay, Start-Wächter (`startRisks`), Tagesbilanz, `Hint`.

## 6. Balance & Tests (Leitplanken)
- `BALANCE` in botTest.ts: Nettomarge **8–13 %** (Bot n=48 aktuell ≈ 8,7 %), Seeds mit Kasse < 1.000 € niedrig (≈ 10 %), **Pleiten 0 %**, Median-Monatsgewinn > 0; Bot-Läufe seed-chaotisch (±3 pp), deterministisch je Seed. Hebel: `ECON`, `PRICE_LEVEL`, `CHEM_LITERS_PER_M2`, `QUICK_BID`, `ROUTE.fuelPerMin` 0,14, `ECON.overheadRate` 4 %, `payrollPerHead`.
- Neue Mechanik **bot-neutral** halten (ohne Nutzung neutral; Bot ignoriert `seasonal`-Anfragen, Großmarkt, Namens-Gebote bleiben). Änderungen an Zufallsströmen verschieben Bot-Ergebnisse → n=48 prüfen.
- Pflicht vor „fertig“: `tsc` sauber, `verify` grün, `test:fuzz` `FUZZ OK`, bei UI zusätzlich Playwright 390×844 + 1400×1000 ohne Overflow/NaN/Konsolenfehler. Ergebnisse ehrlich berichten (auch Einschränkungen).

## 7. Deploy & Doku
- `vercel.json` (Vite, SPA-Rewrite), `engines.node 22.x`, `npm ci` + `npm run build` → `dist`; Details `docs/DEPLOY_VERCEL.md`. Basis-URL für Meta-Tags `https://cleanmaster-okean0807.vercel.app`.
- Berichte `docs/reports/`, Audit-Notizen `Clean-Master-Audit-*.md`.

## 8. Roadmap (offen)
1. Phasen 1–6 (bis v1.58.1) erledigt; weitere Phasen noch nicht beauftragt.
2. Live-Eingriff mitten im Raum (Teilfortschritt) statt Vorschau; Konzern-Stufe mit mehreren Regionen; Hall of Fame mit echtem Server.
3. Weitere Betrugsarten (Diebstahl durch Mitarbeiter); RPG: Talentbäume, Lehrlinge, Marktwert-Anzeige.
4. Mitarbeiter: Schicht-Teams per Drag&Drop, Gesprächs-Dialoge, Abwerbe-Gegenangebot aus der Karte.
5. Restliche Ansichten nur teils übersetzt (RU/EN); Audit P2 offen.
