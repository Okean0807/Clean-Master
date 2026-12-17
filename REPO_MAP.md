# REPO_MAP (generiert: `npm run ai:map` – nicht von Hand ändern)

Einstieg: `src/main.tsx` → `src/App.tsx`. Engine rein (`src/engine`), Zustand `src/store/useGameStore.ts`, UI `src/components`. Regeln: `CLAUDE.md`.


## src

- `App.tsx` (14 KB) 
- `main.tsx` (1 KB) Nur im Dev-Server: Store für E2E-Skripte erreichbar (kein Eingriff in den Produktions-Build)

## src/components

- `AdminView.tsx` (2 KB) 
- `AssignPicker.tsx` (10 KB) 
- `AuftraegeView.tsx` (17 KB) 
- `BuchhaltungView.tsx` (15 KB) 
- `BueroView.tsx` (4 KB) 
- `CalendarView.tsx` (15 KB) 
- `CashForecastCard.tsx` (3 KB) Kassenprognose 30/60/90 Tage: erwartete Eingänge (offene Rechnungen + Verträge) gegen Ausgaben (v1.51).
- `Certs.tsx` (1 KB) Zertifikate als Plaketten mit Symbol; `hide` blendet das Basis-Zertifikat aus (Standard).
- `CharacterAvatar.tsx` (20 KB) v1.37.1: Haar in zwei Ebenen – hinten (hinter Kopf/Nacken) und vorn (Haaransatz, Schläfen, Pony überlappen den
- `CityDiorama.tsx` (12 KB) 
- `CityMap.tsx` (15 KB) 
- `ClockChip.tsx` (4 KB) v1.39: Spielzeit + Geschwindigkeit in der TopBar (kompakt, Popover mit allen Modi).
- `ClockDriver.tsx` (2 KB) 
- `CommsView.tsx` (8 KB) 
- `ConfirmModal.tsx` (2 KB) v1.27: einheitliche Rückfrage mit Kosten-/Folgen-Vorschau (ersetzt window.confirm).
- `DashboardView.tsx` (9 KB) 
- `DaySummaryModal.tsx` (4 KB) 
- `Dialog.tsx` (1 KB) Einfacher modaler Dialog (Esc/Klick daneben schließt, scrollbar, mobil als Bottom-Sheet).
- `DispatchBoard.tsx` (17 KB) 
- `Dynamics.tsx` (14 KB) 
- `EinsatzPlaner.tsx` (15 KB) 
- `EreignisseView.tsx` (8 KB) 
- `EventLog.tsx` (6 KB) 
- `FaceEditor.tsx` (2 KB) Gesichts-Editor (Gründer): Vorschau + Auswahl der Merkmale, „Zufällig“ würfelt neu.
- `FeedbackDialog.tsx` (3 KB) 
- `FinanzExtras.tsx` (4 KB) 
- `FirmaView.tsx` (11 KB) 
- `FuhrparkView.tsx` (14 KB) 
- `GoalsCard.tsx` (1 KB) Mini-Ziele für den Einstieg: kleine Aufgaben mit sichtbarer Belohnung. Verschwindet, wenn alles erledigt ist.
- `Hint.tsx` (1 KB) „?“-Knopf mit einzeiligem Klartext. Öffnet eine Karte am unteren Rand (mobil und Desktop gleich, kein Überlauf
- `InventarView.tsx` (19 KB) 
- `KundenView.tsx` (10 KB) 
- `LagerPersonalView.tsx` (10 KB) 
- `LagerView.tsx` (19 KB) 
- `LegalModal.tsx` (12 KB) v1.41.1 (ClMa_052): Impressum (§ 5 DDG), Datenschutzerklärung (DSGVO), Hinweis & Haftungsausschluss. Rechtstex
- `LiveOrderPanel.tsx` (5 KB) 
- `LoadoutPanel.tsx` (15 KB) 
- `MarketBadges.tsx` (2 KB) v1.45: Badges Neueröffnung / Empfehlung aus [Stadtteil] / Übergabereinigung / schwacher Stadtteil-Ruf (Angebot
- `MarketNews.tsx` (4 KB) 
- `MarktView.tsx` (8 KB) 
- `MenuView.tsx` (3 KB) 
- `MitarbeiterView.tsx` (18 KB) v1.22 Mitarbeiter-Seite: Eignung für Aufgaben, Empfehlung, Gespräch, Gehalt, Prämie, Beförderung, Anleitung.
- `ModeCard.tsx` (20 KB) 
- `NextActionBanner.tsx` (6 KB) 
- `NumInput.tsx` (1 KB) Zahlenfeld ohne „klebrige Null“: hält den getippten Text (`draft`) selbst, erlaubt leeres Feld, Punkt und Komm
- `OfferDetailModal.tsx` (8 KB) 
- `OfferQuoteForm.tsx` (24 KB) 
- `Passport.tsx` (6 KB) 
- `PlanHintHost.tsx` (3 KB) v1.38: nach jedem neu angenommenen Auftrag (Angebote, Gegenangebote, Ausschreibung …) Schnellsprung „Im Kalend
- `PlanView.tsx` (18 KB) 
- `PortfolioCard.tsx` (2 KB) Umsatzkonzentration + Meilensteine „2. / 3. Stammkunde“ (v1.51).
- `PriceAdjustCard.tsx` (7 KB) 
- `ProtocolPanel.tsx` (5 KB) 
- `PurchaseConfirm.tsx` (3 KB) Beträge mit Cent, wenn nötig – damit Anzeige und Abbuchung exakt übereinstimmen (z. B. Chemie à 38,72 €).
- `QualityChecklist.tsx` (2 KB) v1.50: Faktoren der Einsatzqualität mit Vorzeichen und „Was tun“.
- `RenewalCard.tsx` (8 KB) 
- `ReqList.tsx` (2 KB) v1.41: Pflicht-/Empfohlen-Ausstattung einer Auftragsart gegen den Bestand, mit Sprung in den Einkauf.
- `RescueCard.tsx` (2 KB) 
- `RoomOrderPanel.tsx` (4 KB) v1.18: Reihenfolge der Räume im Einsatz – Hygiene (sauber → schmutzig) gegen Pflichträume zuerst bei knapper Z
- `RunEndDialog.tsx` (4 KB) 
- `SavesDialog.tsx` (7 KB) 
- `SettingsDialog.tsx` (5 KB) 
- `ShiftLiveCard.tsx` (12 KB) 
- `ShiftLiveModal.tsx` (7 KB) 
- `SkillPanel.tsx` (7 KB) v1.20 Entwicklung: Erfahrung je Bereich, Anlagen (Potenzial), Spezialisierung, Gehalt & Position. Stufe 1 komp
- `Sprite.tsx` (5 KB) v1.36: 3D-Sprites aus public/assets/ (per scripts/sliceSprites.py geschnitten). Fehlt eine Datei, erscheint da
- `StaffOpsPanels.tsx` (21 KB) v1.23: Panels der Mitarbeiter-Karte – Entwickeln, Vertrag & Zeit, Disziplin & Trennung, Team & Feedback.
- `StartGuard.tsx` (4 KB) Zentrale Startfunktion: prüft vor jedem Tageswechsel auf kritische Risiken (v1.10).
- `StartWizard.tsx` (23 KB) 
- `SteuerCard.tsx` (4 KB) Steuerstatus: Kleinunternehmer (§ 19 UStG) oder Regelbesteuerung, Umsatzgrenzen, Wechsel (v1.11).
- `SupplierBadge.tsx` (2 KB) v1.44: Anbieter-Status (Rabattaktion / Ausverkauf / Neueröffnung / hohe Nachfrage) mit durchgestrichenem Liste
- `TaskPicker.tsx` (3 KB) 
- `TeamsView.tsx` (11 KB) 
- `Tip.tsx` (4 KB) v1.31: Tap-to-Explain. Tippen öffnet eine kleine Karte (Titel + 1–2 Sätze), zweites Tippen, Tippen daneben, Es
- `TitleScreen.tsx` (8 KB) 
- `Toaster.tsx` (1 KB) Kurze Rückmeldungen am Bildschirmrand; zeigt auch neu erreichte Mini-Ziele.
- `TutorialOverlay.tsx` (6 KB) 
- `ui.tsx` (10 KB) 
- `UndoBar.tsx` (1 KB) v1.48: „↩ Rückgängig“ für die letzte Einstellung/den letzten Kauf (nur solange seitdem nichts anderes passiert
- `V135.tsx` (15 KB) 
- `VehGearPanel.tsx` (8 KB) 
- `Visuals.tsx` (16 KB) 
- `WeiterbildungView.tsx` (7 KB) 

## src/data

- `appVersion.ts` (0 KB) Angezeigte App-Version (nur Anzeige). Nicht mit SAVE_VERSION (Spielstand-Format) verwechseln.
- `catalog.ts` (30 KB) 
- `legalConfig.ts` (1 KB) 
- `names.ts` (2 KB) v1.36.3: Vornamen-Pools MIT explizitem Geschlecht (Quelle für Generatoren und Porträts).
- `passports.ts` (12 KB) 
- `services2.ts` (16 KB) 

## src/engine

- `absence.ts` (1 KB) v1.23: Abwesenheit (Freistellung, Urlaub/Freizeitausgleich). v1.38: Krankmeldung (`sickFrom/sickUntil`, kein Z
- `accidents.ts` (8 KB) 
- `acquire.ts` (5 KB) 
- `angebot.ts` (11 KB) 
- `applicantGenerator.ts` (8 KB) 
- `avatar.ts` (5 KB) v1.36.2: deterministischer Porträt-Generator (Soft-3D). Rein, ohne Spiel-RNG.
- `backoffice.ts` (3 KB) v1.35: Backoffice-Rollen mit klar benannten Wirkungen (Zahlen kommen aus den echten Engine-Formeln).
- `betriebsrat.ts` (20 KB) 
- `bidPlan.ts` (2 KB) 
- `botTest.ts` (568 KB) 
- `branches.ts` (8 KB) 
- `bundles.ts` (5 KB) 
- `calendar.ts` (18 KB) v1.6 Spielkalender: aggregiert Zahlungen, Abschlüsse, Fristen und Personal-Hinweise aus dem Spielzustand. Rein
- `career.ts` (8 KB) 
- `cashForecast.ts` (6 KB) v1.51: Kassenprognose 30/60/90 Tage (rein, ohne Mutation). Eingänge: offene Rechnungen nach Fälligkeit + künft
- `challenges.ts` (11 KB) 
- `cityGenerator.ts` (2 KB) 
- `clientLife.ts` (13 KB) 
- `clock.ts` (2 KB) 
- `clone.ts` (0 KB) Tiefe Kopie nur der Spieldaten – ignoriert Funktionen (z. B. Store-Aktionen), die structuredClone sprengen wür
- `comms.ts` (5 KB) 
- `commsCore.ts` (4 KB) 
- `competitors.ts` (10 KB) 
- `concern.ts` (8 KB) 
- `counterOffers.ts` (10 KB) 
- `crew.ts` (15 KB) 
- `crewVisit.ts` (4 KB) 
- `dispatch.ts` (22 KB) 
- `dynamics.ts` (8 KB) 
- `economyBot.ts` (19 KB) Wirtschafts-Bot: spielt eine "vernünftige, nicht optimale" Strategie, um die Ökonomie über mehrere Seeds zu me
- `escalation.ts` (1 KB) Was passiert bei Fristablauf? Klartext, damit nichts „still“ bestraft wird (v1.51).
- `events.ts` (26 KB) 
- `explain.ts` (11 KB) 
- `fleetOps.ts` (10 KB) 
- `foundation.ts` (4 KB) v1.37: Rechtsform, Sprache und Ausbildung des Gründers → echte Startwerte (Vertrauen Privat/Gewerbe, Kasse, Bu
- `fraud.ts` (20 KB) 
- `fuzzTest.ts` (16 KB) 
- `gear.ts` (50 KB) 
- `goals.ts` (4 KB) 
- `growth.ts` (5 KB) 
- `guide.ts` (11 KB) v1.6 Einsteiger-Führung: Stufen (Progressive Disclosure), Bereitschaft, Ampeln, „Was jetzt?“. Rein, ohne Mutat
- `hardcore.ts` (38 KB) 
- `hirePreview.ts` (3 KB) 
- `incCommon.ts` (2 KB) v1.40: gemeinsame Helfer für Krankmeldungen, Unfälle und Zwischenfälle (ohne Zyklen zwischen den Modulen).
- `incidents.ts` (19 KB) 
- `incText.ts` (40 KB) 
- `insights.ts` (11 KB) Spielhilfen für die Oberfläche: Runway und „Nächster Schritt“. Rein, keine Mutation.
- `jobGenerator.ts` (6 KB) `unlocked`: freigeschaltete neue Auftragsarten (v1.41); ohne Angabe nur die 12 klassischen (alter Zufallsstrom
- `kits.ts` (5 KB) 
- `ledger.ts` (10 KB) 
- `legal.ts` (8 KB) 
- `liveOrder.ts` (4 KB) 
- `livingMarket.ts` (20 KB) 
- `livingSuppliers.ts` (19 KB) 
- `livingTypes.ts` (4 KB) v1.43 „Lebendige Welt“ – Datenmodell: Stadt-Arbeiter, Firmenzustand, Marktnachrichten (reine Typen, keine Impo
- `livingWorld.ts` (35 KB) 
- `loadout.ts` (11 KB) v1.5 Rucksack & Fahrzeug-Beladung (RPG-Slots). Rein: Kapazitäten, Auto-Packen, Prüfung pro Einsatz.
- `logView.ts` (1 KB) Klemmt die Höhe auf 120–900 px; 0 = unbegrenzt; Müll → Standard.
- `micro.ts` (4 KB) 
- `minijobForecast.ts` (2 KB) 
- `nav.ts` (1 KB) v1.26 (ClMa_030): 7 Ordner-Reiter von links nach rechts – jede Seite genau an einem Ort.
- `nodeShim.ts` (1 KB) Nur für Node-Tests: einfacher localStorage-Ersatz, damit zustand/persist ohne Browser läuft.
- `offerFilter.ts` (1 KB) v1.41: Filter der Anfragen im Büro → Angebote (rein). Ein Angebot kann in mehreren Gruppen liegen (z. B. öffen
- `orphans.ts` (2 KB) 
- `peers.ts` (7 KB) 
- `people.ts` (6 KB) 
- `plain.ts` (1 KB) v1.10: Klare, lebendige Formulierungen statt Kanzleideutsch. Rein.
- `planDue.ts` (1 KB) Einzelauftrag darf an `day` ausgeführt werden (geplanter Tag erreicht).
- `portfolio.ts` (4 KB) v1.51: Diversifikation – Umsatzkonzentration bei regelmäßigen Kunden, Mittelspiel-Ziele „2./3. Stammkunde“ und
- `protocol.ts` (3 KB) 
- `qualification.ts` (3 KB) v1.31: Start-Qualifikation des Gründers – echte Start-Boni und Grenzen (wirken auf Werte, Zertifikate, Erfahru
- `qualityList.ts` (6 KB) v1.50: Qualitäts-Checkliste nach dem Einsatz – jeder Faktor mit Vorzeichen und Punkten. Rein (nur Eingaben → L
- `realCalendar.ts` (4 KB) 
- `renewals.ts` (12 KB) 
- `reputation2.ts` (3 KB) 
- `resume.ts` (6 KB) 
- `retention.ts` (4 KB) v1.51: Kundenbindung als Prozess – erst Kündigungsgefahr mit Frist und Rettungsoptionen, erst bei Ignorieren d
- `retro.ts` (6 KB) 
- `rivalry.ts` (6 KB) 
- `rng.ts` (2 KB) 
- `roomModel.ts` (14 KB) 
- `routing.ts` (7 KB) v1.5 Routenplanung: Schicht-Tour (Firmensitz → Stopps → zurück), manuell oder automatisch. Rein, ohne Mutation
- `scenarios.ts` (3 KB) 
- `season.ts` (5 KB) 
- `serviceOptions.ts` (4 KB) 
- `serviceReq.ts` (5 KB) 
- `shiftVisualizer.ts` (13 KB) 
- `sickness.ts` (8 KB) 
- `simulation.ts` (64 KB) 
- `skills.ts` (17 KB) 
- `specialist.ts` (1 KB) Fachkraft, die bei einer Firma in Schwierigkeiten frei wurde: etwas bessere Werte, zwei Zusatz-Zertifikate; nu
- `spend.ts` (1 KB) 
- `staffHub.ts` (23 KB) 
- `staffOps.ts` (53 KB) 
- `stage.ts` (0 KB) Einsteiger-Stufen (Progressive Disclosure) – eigenständig, damit Engine-Module sie ohne Import-Zyklen nutzen k
- `startGuard.ts` (8 KB) v1.10: Vor-Schicht-Wächter – warnt vor riskanten Starts (reine Funktion, mutiert nichts).
- `stockCheck.ts` (2 KB) 
- `style.ts` (2 KB) 
- `summary.ts` (6 KB) 
- `suppliers.ts` (17 KB) 
- `tax.ts` (7 KB) 
- `teamAssign.ts` (3 KB) v1.32: Zuweisung einer ganzen Crew an einen Vertrag. Ausführende/r = bestgeeignetes Mitglied (Teamleiter bevor
- `teams.ts` (11 KB) 
- `tenderCounter.ts` (4 KB) 
- `tenderEngine.ts` (23 KB) 
- `tenderRenewal.ts` (3 KB) 
- `torch.ts` (3 KB) 
- `training.ts` (12 KB) 
- `union.ts` (14 KB) 
- `valuation.ts` (8 KB) 
- `vehGear.ts` (16 KB) 
- `world.ts` (28 KB) 
- `worldTypes.ts` (3 KB) v1.7 Lebendiger Markt – Typen und reine Helfer (ohne Abhängigkeit zu anderen Engine-Modulen).

## src/i18n

- `en.ts` (68 KB) v1.35: EN-Übersetzungen (Schlüssel = deutscher Quelltext). Deutsche Fachbegriffe bleiben mit Kurzerklärung im 
- `index.ts` (3 KB) v1.35: schlanke Mehrsprachigkeit. Deutsch ist der Schlüssel (Quelltext) – ohne Eintrag bleibt der deutsche Tex
- `langLabel.ts` (1 KB) v1.37.1: lesbare Deutschkenntnisse statt Roh-Enum (Schlüssel = deutscher Text, übersetzt über i18n).
- `ru.ts` (93 KB) v1.35: RU-Übersetzungen (Schlüssel = deutscher Quelltext). Deutsche Fachbegriffe bleiben mit Kurzerklärung im 

## src/store

- `hall.ts` (6 KB) v1.16: Hall of Fame (lokal). Eigene Datei, damit der Store keinen Zyklus zu saves.ts bildet.
- `hallOnline.ts` (9 KB) 
- `migrate.ts` (29 KB) Reine Migration alter Spielstände (ohne Store-Import, damit auch `persist` sie nutzen kann).
- `notify.ts` (0 KB) v1.29: Rückmeldung als Toast (ersetzt window.alert): grün bei Erfolg, gelb bei Hinweis/Fehler.
- `saves.ts` (6 KB) 
- `undo.ts` (3 KB) v1.48: Rückgängig für die letzte Einstellung/den letzten Kauf – nur solange seitdem nichts anderes am Spielsta
- `useClockStore.ts` (1 KB) v1.39: Zustand der Live-Uhr (nicht Teil des Spielstands). Nur die gewählte Geschwindigkeit liegt in localStora
- `useGameStore.ts` (71 KB) 
- `usePlanUi.ts` (1 KB) v1.38: UI-Zustand des Einsatz-Planers (nicht persistiert).
- `useSettingsStore.ts` (4 KB) 
- `useStaffUi.ts` (1 KB) v1.22: UI-Zustand der Mitarbeiter-Seite (nicht persistiert): gewählte Aufgabe, Filter.
- `useUiStore.ts` (5 KB) v1.26 (ClMa_030): 7 Ordner-Reiter (Büro · Kunden · Einkauf · Lager · Mitarbeiter · Stadtplan · Menü), Untersei

## src/types

- `game.ts` (24 KB) 
- `state.ts` (9 KB) 
