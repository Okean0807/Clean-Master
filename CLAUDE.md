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

## Roadmap (offen)
1. `tenderEngine.ts`: 3-Runden-Ausschreibung gegen `COMPETITORS` (Typen `ActiveTenderSession`/`TenderBid` existieren), Subunternehmer, M&A-Kauf.
2. `shiftVisualizer.ts`: Raum-Fortschritt, 4-Farben-System, pH-Kompatibilität, Oberflächenschäden (`LiveShiftPreview`/`ObjectRoom`).
3. Maschinen-Einkauf & Zuweisung (`MACHINE_CATALOG` ist vorhanden, `assignedMachineId` wird noch nicht genutzt), Chemie-Lagerbestand (`ChemicalStock`).
4. Behörden-Kontrollen (`AuthorityInspection`), Dialog-Events (`DialogueEvent`), Beschwerden (`Complaint`) als sichtbare Objekte.
5. Balancing (Umsatz/Monat im Bot-Test aktuell eher großzügig), Kleinunternehmer-Umsatzgrenze.
