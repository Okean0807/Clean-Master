# ASSET_LOG – Herkunft der Audio-Assets

Stand: 2026-12-20 · Version v1.66.1

## Musik (lokal gehostet, `public/audio/`)
| Datei | Originaltitel | Kontext | Quelle | Datum | Eigenschaften | Content-ID / Shazam |
|---|---|---|---|---|---|---|
| `menu.mp3` | Sunny Morning | Titel / Assistent (Loop) | Google Flow Music / Lyria | 2026-12-20 | Instrumental ohne Gesang, keine Künstlernamen, lokal gehostet | Offen / Zu prüfen |
| `office.mp3` | Office Hours | Büro-Playlist (1) | Google Flow Music / Lyria | 2026-12-20 | Instrumental ohne Gesang, keine Künstlernamen, lokal gehostet | Offen / Zu prüfen |
| `office2.mp3` | Morning Routine | Büro-Playlist (2) | Google Flow Music / Lyria | 2026-12-20 | Instrumental ohne Gesang, keine Künstlernamen, lokal gehostet | Offen / Zu prüfen |
| `tension.mp3` | Boardroom Clock | Notdienst / Verhandlung / Kasse < 500 € (Loop) | Google Flow Music / Lyria | 2026-12-20 | Instrumental ohne Gesang, keine Künstlernamen, lokal gehostet | Offen / Zu prüfen |
| `closing.mp3` | Profit Report | Monatsabschluss (einmalig) | Google Flow Music / Lyria | 2026-12-20 | Instrumental ohne Gesang, keine Künstlernamen, lokal gehostet | Offen / Zu prüfen |

Wiedergabe: `office` rotiert office → office2 → office (Kreuzblende ~1,2 s); `menu`/`tension` Loop; `closing` einmalig, danach zurück zu `office`. Keine externen Anfragen.

## Soundeffekte
Alle SFX (click, cash, success, notify, warn, emergency, pack, monthClose) entstehen zur Laufzeit lokal über die Web Audio API (Oszillatoren + Filter + Hüllkurven). Keine Samples, keine Fremddateien.

## Porträts (v1.71.0)
48 illustrierte Porträts, KI-generiert (vom Projektinhaber bereitgestellt; Generator/Prompt-Log vor Kommerzialisierung nachtragen). Quell-Sheets (4×3 je Blatt, 2576×1449 JPG) in `assets_raw/portraits/`, geschnitten mit `scripts/slicePortraits.py` → `public/assets/portraits/*.webp` (256×256).

| Quelle | Inhalt | Ausgabe |
|---|---|---|
| `assets_raw/portraits/sheet_staff_m.jpg` | 12 Männer – Personal/Gründer | `staff_m_01…12.webp` |
| `assets_raw/portraits/sheet_staff_f.jpg` | 12 Frauen – Personal/Gründerinnen | `staff_f_01…12.webp` |
| `assets_raw/portraits/sheet_clients_m.jpg` | 12 Männer – Büro (Dispo/Buchhaltung/Vertrieb) und Kunden | `client_m_01…12.webp` |
| `assets_raw/portraits/sheet_clients_f.jpg` | 12 Frauen – Büro und Kunden | `client_f_01…12.webp` |

Gezeigt werden fiktive Personen; keine Bezüge zu realen Personen vorgesehen.

## Titelbild / Key Art (v1.72.0)
KI-generierte Illustrationen (vom Projektinhaber bereitgestellt; Generator/Prompt-Log vor Kommerzialisierung nachtragen). Konvertierung mit `scripts/sliceTitle.py` (Pillow) → `public/assets/title/*.webp`.

| Quelle | Inhalt | Ausgabe |
|---|---|---|
| `assets_raw/title/hero_mobile.jpg` | Hochformat (Stadtstraße, Reinigungsteam, Transporter „CLEAN-MASTER“, unten Verlauf) | `hero_mobile.webp` (720 px, Q82) |
| `assets_raw/title/hero_desktop.jpg` | Querformat, gleiches Motiv | `hero_desktop.webp` (1600 px, Q82) |

Das Fahrzeug-Logo im Bild ist fiktiv; keine realen Marken beabsichtigt (der Transporter ähnelt einem Serienmodell – vor Kommerzialisierung prüfen).

## Marken-Audit (v1.73.2, 2026-12-23)
Alle Kataloge, Texte und Übersetzungen auf reale Marken und Anklänge geprüft und auf fiktive Namen umgestellt (Liste: `docs/reports/v1.73.2-report.md`); Schutztest `4bm`. Fahrzeug-Sprites neutral umbenannt. Keine förmliche Markenrecherche.

## Checkliste vor einer möglichen Kommerzialisierung
- [ ] Nutzungsbedingungen / Lizenz des Generators (Google Flow Music / Lyria) für kommerzielle Nutzung prüfen und Nachweis (Export-/Prompt-Log) archivieren.
- [ ] Content-ID- / Shazam-/Audio-Fingerprint-Abgleich für alle 5 Tracks durchführen, Ergebnis hier eintragen.
- [ ] GEMA-/Verwertungsgesellschaften-Status klären (keine Anmeldung/Repertoire-Überschneidung).
- [ ] KI-Kennzeichnung (Impressum, Hinweis) aktuell halten; Notice-&-Takedown-Prozess testen.
- [ ] Impressum/Datenschutz anpassen, falls sich Hosting oder Streaming ändert.
- [ ] Bei Zweifeln Tracks ersetzen oder lizenzierte Musik einkaufen.
- [ ] Porträts (v1.71.0): Generator-Lizenz/Nutzungsbedingungen für kommerzielle Nutzung prüfen, Prompt-Log archivieren, Ähnlichkeit zu realen Personen ausschließen.
- [ ] Key Art (v1.72.0): Generator-Lizenz prüfen, Prompt-Log archivieren, Markenähnlichkeit (Fahrzeugmodell/Stern) ausschließen oder Motiv anpassen.
- [ ] Fiktive Namen (v1.73.2) im DPMA-/EUIPO-Register recherchieren.
