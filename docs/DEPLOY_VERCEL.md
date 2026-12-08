# Clean-Master auf Vercel veröffentlichen

Repo: `okean0807/clean-master` · Entwicklungsbranch: `ccr-d192f9ef-7daf0k` · Framework: Vite (statische SPA, kein Backend, keine Umgebungsvariablen).

## 1. Vorab lokal prüfen (≈ 15 s)
```bash
npm ci
npm run verify          # tsc + vite build + Bot-Test (Balance-Leitplanken)
npm run preview         # http://localhost:4173 – Wizard → Tabs → „1 Woche“ klicken
curl -sI http://localhost:4173/irgendein/pfad | head -1   # erwartet: 200 (SPA-Fallback)
```
Erwartung: `tsc` 0 Fehler, `vite build` ohne Warnungen (JS ≈ 245 kB / 80 kB gzip), `ALLE BOT-TESTS BESTANDEN`.

## 2. Repository mit Vercel verbinden
1. vercel.com → **Add New… → Project** → GitHub-Repo `clean-master` importieren (ggf. Vercel-GitHub-App für das Repo freigeben).
2. **Framework Preset:** Vite (wird aus `vercel.json` erkannt). Build Command `npm run build`, Output `dist`, Install `npm ci` – alles bereits in `vercel.json` gesetzt, nichts überschreiben.
3. **Environment Variables:** keine nötig. Node-Version: `engines` = 22.x (vermeidet die Vercel-Warnung zu automatischen Major-Upgrades).
4. **Deploy** klicken.

## 3. Branch `ccr-d192f9ef-7daf0k` live ansehen
- *Production Branch* ist der Default-Branch des Repos (Settings → Git). Alle anderen Branches erzeugen **Preview Deployments**: Nach jedem Push auf `ccr-d192f9ef-7daf0k` baut Vercel automatisch; die URL steht im Dashboard (Deployments), als GitHub-Check am Commit und hat die Form `clean-master-git-ccr-d192f9ef-7daf0k-<team>.vercel.app`.
- Soll die Branch die **Produktion** sein: Settings → Git → *Production Branch* auf `ccr-d192f9ef-7daf0k` setzen (oder Branch nach `main` mergen).
- Preview-URLs können durch *Deployment Protection* (Vercel-Login) geschützt sein: Settings → Deployment Protection, falls Gäste ohne Login zugreifen sollen.
- CLI-Alternative: `npx vercel` (Preview) bzw. `npx vercel --prod`.

## 4. Abnahme-Checkliste auf der Live-URL
- [ ] Startseite lädt, kein Konsolenfehler (DevTools).
- [ ] Wizard → „Firma gründen“ → alle 6 Tabs öffnen.
- [ ] „1 Woche“ klicken – Protokoll füllt sich, kein Absturz.
- [ ] Seite neu laden (F5) auf einem Tab: Spielstand bleibt (localStorage).
- [ ] Direktaufruf einer Fantasie-URL (`/foo`) liefert die App (Rewrite).
- [ ] Spielstand zurücksetzen: Button „Neu“.

## 5. Fehlerbild `vite: command not found` (`BUILD_UTILS_SPAWN_127`)
Ursache war **nicht** die Build-Konfiguration, sondern dass Vercel den Branch `main` baute, der nur den „Initial commit" (README) enthält: keine `package.json` → kein Install-Schritt → der Vite-Preset startet `vite build` ohne installierte Abhängigkeiten. Lösung: einen Stand **mit der App** bauen (Branch `ccr-d192f9ef-7daf0k` bzw. nach `main` mergen). Das Vercel-Projekt `clean_master` ist auf Preset *Vite*, Node 22.x gesetzt; `vercel.json` legt `npm ci`, `npm run build`, `dist` fest.

## 6. Bekannte Hinweise
- Spielstände liegen nur im Browser (`localStorage`, Key `clean-master-save-v0.9`); Domain-/Browserwechsel = neuer Spielstand.
- Nach Balance-Änderungen sind alte Spielstände weiter ladbar, spiegeln aber ältere Zahlen wider → bei Tests „Neu“ drücken.
- Rollback: Vercel → Deployments → älteres Deployment → *Promote to Production*.
