# QR-Druckbogen

Fasst je **4 Seiten einer PDF auf ein A4-Blatt** (2×2) zusammen, z. B. die Bestellkarten mit QR-Code
aus dem Fotoprogramm. Drucken, schneiden, verteilen, mit einem Viertel des Papiers.

## Datenschutz & Sicherheit

- **Die PDF verlässt nie das Gerät.** Die Verarbeitung läuft vollständig im Browser (JavaScript, [pdf-lib](https://pdf-lib.js.org/)).
  Es gibt keinen Server, keinen Upload, keine Speicherung.
- **Technisch erzwungen:** Die Content Security Policy in `index.html` verbietet der Seite jede
  Netzwerkverbindung (`connect-src 'none'`) und das Laden fremder Skripte (`script-src 'self'`).
- **Keine externen Abhängigkeiten zur Laufzeit:** pdf-lib liegt lokal im Repo (`pdf-lib.min.js`), keine CDNs,
  keine Webfonts, kein Tracking, keine Cookies.
- **Offline-fähig (PWA):** Nach dem ersten Aufruf funktioniert das Tool auch ohne Internet.
- **Keine echten PDFs im Repo:** `.gitignore` schließt `*.pdf` aus. Die Bestellkarten enthalten
  Namen und Galerie-Zugangscodes.

## Funktionen

| Option | Wirkung |
|---|---|
| **Stapelschnitt** (Standard) | Ganzen Stapel bündig auf einmal schneiden, die vier Häufchen in der Reihenfolge oben links → oben rechts → unten links → unten rechts aufeinanderlegen: Die Karten liegen wieder in Original-Reihenfolge (z. B. alphabetisch / nach Klasse). |
| Fortlaufend | Blatt 1 = Seiten 1–4, Blatt 2 = Seiten 5–8 … |
| Schnittlinien | Gestrichelte graue Linien als Schneidehilfe |
| Rand | 3 mm Abstand je Viertel, damit beim Drucken nichts abgeschnitten wird |

Drucken mit **„Tatsächliche Größe“ / 100 %**, nicht „An Seite anpassen“.

## Struktur

```
index.html            Oberfläche + Sicherheitsrichtlinie (CSP)
style.css             Gestaltung
app.js                Bedienlogik (Datei wählen, Fortschritt, Download)
nup.js                Kernlogik: 4-auf-1 + Stapelschnitt-Sortierung
sw.js                 Service Worker (Offline)
manifest.webmanifest  PWA-Manifest
icon.svg              App-Icon
pdf-lib.min.js        pdf-lib 1.17.1 (MIT), lokal eingebunden
pdf-lib-LICENSE.md    Lizenz von pdf-lib
```

pdf-lib 1.17.1, SHA-256 `0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f`

## Bereitstellung (GitHub Pages)

1. Dateien in den `main`-Branch legen.
2. *Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)`*.
3. *Enforce HTTPS* aktivieren (ist Voraussetzung für Offline-Modus/PWA).

## Updates

Nach jeder Änderung an den Dateien in `sw.js` die `VERSION` hochzählen (`v1` → `v2`),
damit installierte Versionen sicher aktualisiert werden.

## Lokal testen

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```
