# Hintergrundmusik (optional)

Ohne Dateien bleibt die Musik still (0 Fehler, 0 × 404): `AudioManager` lädt nur Tracks, die in `manifest.json` stehen.

Erwartete Dateinamen (MP3, in diesem Ordner):

| Kontext   | Datei         | Wann                                                          | Loop |
|-----------|---------------|---------------------------------------------------------------|------|
| `menu`    | `menu.mp3`    | Startbildschirm / Firmen-Assistent                            | ja   |
| `office`  | `office.mp3` → `office2.mp3` | normale Spielzeit (Playlist, Kreuzblende, zyklisch) | Playlist |
| `tension` | `tension.mp3` | Notdienst, Verhandlung/Tender, Kasse < 500 €                  | ja   |
| `closing` | `closing.mp3` | Monatsabschluss (Jingle, danach zurück zu `office`)           | nein |

Manifest: Kontext = Datei (`"./audio/menu.mp3"`) oder Liste (`["./audio/office.mp3","./audio/office2.mp3"]`). Nur lokale .mp3; Herkunft siehe `docs/ASSET_LOG.md`.
