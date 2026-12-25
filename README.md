# wellpott-analytics.de

Website von Wellpott Analytics: Power-BI-Dashboards für Selbstständige und Mittelstand, zum Festpreis.

Statische Seite ohne Datenbank, ohne Cookies, ohne Tracking und ohne Drittanbieter. Ausgeliefert über GitHub Pages direkt aus dem Hauptordner von `main` (Domain in `CNAME`). Gebaut wird mit `tools/build.py` (nur Python 3, keine Zusatzpakete), die fertigen HTML-Dateien liegen mit im Repository.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `content/site.json` | Name, Kontakt, Navigation, Versionsnummer für CSS/JS |
| `content/artikel/*.md` | Praxiswissen-Artikel, ein Artikel pro Datei |
| `src/start.html` | Inhalt der Startseite; `{{WISSEN}}` wird durch die drei neuesten Artikel ersetzt |
| `src/bestell-agent.html`, `assets/bestell-agent/` | Seite `/bestell-agent/`: Demo und Kosten-Nutzen-Rechner |
| `src/e-rechnung.html`, `assets/e-rechnung/` | Seite `/e-rechnung/`: Demo, Formate, Fristen. Die Demo liest `beispiel-xrechnung.xml`; `tools/beispiel_zugferd.py` baut daraus das Beispiel-PDF (nur nach Änderungen an der Rechnung nötig) |
| `src/impressum.html`, `src/datenschutz.html` | Rechtstexte |
| `assets/` | `site.css`, `demo.js` (Beispiel-Dashboard), `favicon.svg` |
| `tools/build.py` | erzeugt alle Seiten |

Erzeugt werden: `index.html`, `bestell-agent/`, `e-rechnung/`, `wissen/` (Übersicht und je Artikel `wissen/<slug>/`), `impressum/`, `datenschutz/`, `404.html`, `feed.xml` (RSS), `sitemap.xml`, `robots.txt`. Diese Dateien nicht von Hand ändern, sondern die Quellen.

## Neuen Artikel veröffentlichen

1. Datei `content/artikel/JJJJ-MM-TT-kurzer-titel.md` anlegen. Die Adresse wird `/wissen/kurzer-titel/`.
2. Kopfteil:

   ```
   ---
   titel: Woran Sie merken, dass Excel nicht mehr reicht
   datum: 2027-01-11
   thema: Power BI
   beschreibung: Ein bis zwei Sätze für Google und die Artikelkarte.
   ---
   ```

   Optional: `entwurf: ja` (wird nicht veröffentlicht), `slug: eigene-adresse`. Artikel mit einem Datum in der Zukunft erscheinen erst, wenn an oder nach diesem Tag neu gebaut wird.
   Themen bisher: `Power BI`, `Kennzahlen`, `Finanzen`. Neue Themen erscheinen automatisch als Filter.
3. Text in Markdown: `## Überschrift`, `### Unterüberschrift`, Absätze, Listen mit `-` oder `1.`, `**fett**`, `*kursiv*`, `[Link](/#kontakt)`, Tabellen mit `|`, und `> Merksatz` für einen hervorgehobenen Kasten.
4. `python3 tools/build.py`
5. Auf einem Zweig pushen, Pull Request ansehen, nach `main` mergen. GitHub Pages veröffentlicht automatisch (dauert ein bis zwei Minuten).

Regeln für Inhalte: Sie-Form, Ich-Perspektive von John, konkret und ohne Werbesprech. Keine Kundennamen und keine Zahlen von Arbeitgebern oder Kunden. Jeder Artikel endet mit einem Hinweis auf ein passendes Angebot (Report-Check, Dashboard-Paket oder Erstgespräch). Veröffentlicht wird nur nach Johns Freigabe.

## Bestell-Agent

Die Demo läuft vollständig im Browser und ruft keine KI auf. `daten.js` enthält die erfundenen Bestellungen samt vorbereiteten Lese-Ergebnissen, `regeln.js` die Prüfregeln, den CSV-Export und die Formeln des Rechners, `app.js` die Oberfläche (dort stehen auch die Startwerte des Rechners unter `BASIS`). Neue Firmennamen vorher im Netz suchen, damit keine echte Firma getroffen wird. Nach Änderungen an CSS oder JS die `version` in `content/site.json` hochzählen, sonst sehen wiederkehrende Besucher die alte Fassung.

## Datenschutz

Keine externen Schriften, Bilder, Skripte oder Einbettungen; die Datenschutzerklärung sagt das zu. Wer etwas Externes einbaut, muss `src/datenschutz.html` anpassen.
