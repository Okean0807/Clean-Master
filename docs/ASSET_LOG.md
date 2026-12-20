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

## Checkliste vor einer möglichen Kommerzialisierung
- [ ] Nutzungsbedingungen / Lizenz des Generators (Google Flow Music / Lyria) für kommerzielle Nutzung prüfen und Nachweis (Export-/Prompt-Log) archivieren.
- [ ] Content-ID- / Shazam-/Audio-Fingerprint-Abgleich für alle 5 Tracks durchführen, Ergebnis hier eintragen.
- [ ] GEMA-/Verwertungsgesellschaften-Status klären (keine Anmeldung/Repertoire-Überschneidung).
- [ ] KI-Kennzeichnung (Impressum, Hinweis) aktuell halten; Notice-&-Takedown-Prozess testen.
- [ ] Impressum/Datenschutz anpassen, falls sich Hosting oder Streaming ändert.
- [ ] Bei Zweifeln Tracks ersetzen oder lizenzierte Musik einkaufen.
