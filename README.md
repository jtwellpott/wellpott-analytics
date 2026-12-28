# wellpott-analytics.de

Website von Wellpott Analytics: Power-BI-Dashboards für Selbstständige und Mittelstand, zum Festpreis.

Statische Seite ohne Datenbank, ohne Cookies, ohne Tracking und ohne Drittanbieter. Ausgeliefert über GitHub Pages direkt aus dem Hauptordner von `main` (Domain in `CNAME`). Gebaut wird mit `tools/build.py` (nur Python 3, keine Zusatzpakete), die fertigen HTML-Dateien liegen mit im Repository.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `content/site.json` | Name, Kontakt, Navigation, Versionsnummer für CSS/JS |
| `content/artikel/*.md` | Praxiswissen-Artikel, ein Artikel pro Datei |
| `src/start.html` | Inhalt der Startseite; `{{WISSEN}}` wird durch die drei neuesten Artikel ersetzt, `{{THEMENLEISTE}}` und `{{ICON:…}}` durch Leiste und Zeichen der fünf Themen |
| `assets/helfer/`, `assets/start.js` | Gegenstände der fünf Themen (Schreibtisch, farbige Bänder, Kopf der Unterseiten) und die mitlaufende Themenleiste |
| `src/bestell-agent.html`, `assets/bestell-agent/` | Seite `/bestell-agent/`: Demo und Kosten-Nutzen-Rechner |
| `src/e-rechnung.html`, `assets/e-rechnung/` | Seite `/e-rechnung/`: Demo, Formate, Fristen. Die Demo liest `beispiel-xrechnung.xml`; `tools/beispiel_zugferd.py` baut daraus das Beispiel-PDF (nur nach Änderungen an der Rechnung nötig) |
| `src/rueckruf-agent.html`, `assets/rueckruf-agent/` | Seite `/rueckruf-agent/`: drei Hörproben mit Nachricht an den Chef und Rechner |
| `src/angebots-agent.html`, `assets/angebots-agent/` | Seite `/angebots-agent/`: Sprachnachricht wird zum Angebot, mit Preisliste und Rechner |
| `src/chef-report.html`, `assets/chef-report/` | Seite `/chef-report/`: drei Montagsseiten einer erfundenen Tischlerei mit Rechenweg und Rechner |
| `src/fuer-haendler.html` | Zielgruppen-Seite `/fuer-haendler/` (Händler im Raum Bremen): passende Helfer, Kennzahlen, Fragen. Preise dort mit der Startseite abgleichen, wenn sie sich ändern |
| `src/impressum.html`, `src/datenschutz.html` | Rechtstexte |
| `assets/logo/`, `assets/icons/`, `assets/favicon.svg`, `favicon.ico`, `site.webmanifest` | Logo und Icons, siehe „Logo“ |
| `assets/` | `site.css`, `demo.js` (Beispiel-Dashboard) |
| `tools/build.py` | erzeugt alle Seiten |

Erzeugt werden: `index.html`, `bestell-agent/`, `e-rechnung/`, `rueckruf-agent/`, `angebots-agent/`, `chef-report/`, `dashboards/`, `fuer-haendler/`, `wissen/` (Übersicht und je Artikel `wissen/<slug>/`), `impressum/`, `datenschutz/`, `404.html`, `feed.xml` (RSS), `sitemap.xml`, `robots.txt`. Diese Dateien nicht von Hand ändern, sondern die Quellen.

## Die fünf Themen

Anrufe, Angebote, Bestellungen, Rechnungen und Zahlen haben je eine Farbe (`.t-…` in `site.css`), ein Zeichen und einen Gegenstand (`THEMEN` in `tools/build.py`). Startseite, Themenleiste und Unterseiten benutzen dieselben Angaben. Preise stehen auf der Startseite nur als „Einrichtung ab …“, Monatspreise nicht.

## Logo

Das W ist der Rumpf eines Frachters („Pott“), die drei Säulen darauf sind Ladung und Diagramm zugleich. Farben: Rumpf Tiefsee `#0f2a3d` (auf dunklem Grund weiß), Säulen Seegras `#2e8b7a`, Weser hell `#4f9fd1`, Kran `#f2b33d`. Der Schriftzug ist Outfit (OFL), in Pfade umgewandelt.

- `assets/logo/wellpott-analytics.svg` für hellen, `wellpott-analytics-auf-dunkel.svg` für dunklen Grund, `zeichen.svg` ohne Schrift, `kachel.svg` als Quadrat.
- `assets/favicon.svg` ist eine eigene Fassung für kleine Größen. Der Social-Renderer benutzt sie ebenfalls.
- Nach einer Änderung am Logo die `version` in `content/site.json` erhöhen, sonst zeigen Browser das alte.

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
   Themen bisher: `Power BI`, `Kennzahlen`, `Finanzen`, `Automatisierung`. Neue Themen erscheinen automatisch als Filter.
3. Text in Markdown: `## Überschrift`, `### Unterüberschrift`, Absätze, Listen mit `-` oder `1.`, `**fett**`, `*kursiv*`, `[Link](/#kontakt)`, Tabellen mit `|`, und `> Merksatz` für einen hervorgehobenen Kasten.
4. `python3 tools/build.py`
5. Auf einem Zweig pushen, Pull Request ansehen, nach `main` mergen. GitHub Pages veröffentlicht automatisch (dauert ein bis zwei Minuten).

Regeln für Inhalte: Sie-Form, Ich-Perspektive von John, konkret und ohne Werbesprech. Keine Kundennamen und keine Zahlen von Arbeitgebern oder Kunden. Jeder Artikel endet mit einem Hinweis auf ein passendes Angebot (Report-Check, Dashboard-Paket oder Erstgespräch). Veröffentlicht wird nur nach Johns Freigabe.

## Bestell-Agent

Die Demo läuft vollständig im Browser und ruft keine KI auf. `daten.js` enthält die erfundenen Bestellungen samt vorbereiteten Lese-Ergebnissen, `regeln.js` die Prüfregeln, den CSV-Export und die Formeln des Rechners, `app.js` die Oberfläche (dort stehen auch die Startwerte des Rechners unter `BASIS`). Neue Firmennamen vorher im Netz suchen, damit keine echte Firma getroffen wird. Nach Änderungen an CSS oder JS die `version` in `content/site.json` hochzählen, sonst sehen wiederkehrende Besucher die alte Fassung.

## Rückruf-Agent

Drei vorab vertonte Gespräche (ElevenLabs, alle Stimmen computererzeugt), kein Telefonanschluss und keine KI auf der Seite. `daten.js` enthält Texte, Zeilenzeiten in Sekunden der MP3-Dateien und die Angaben der Nachricht; `ab` ist die Zeile, nach der eine Angabe erscheint. `rechnung.js` ist die Formel des Rechners, die Startwerte stehen in `app.js` unter `BASIS`. Wer einen Text ändert, muss neu vertonen und die Zeiten anpassen. Rufnummern nur aus dem Bereich für Film und Fernsehen (0171 39200 00 bis 99). Die Seite nutzt `bestell-agent/stil.css` mit, Änderungen dort auf beiden Seiten ansehen.

## Angebots-Agent

Drei vorab vertonte Sprachnachrichten eines erfundenen Malerbetriebs, keine KI auf der Seite. `daten.js` enthält die Beispiel-Preisliste, die Texte mit Zeilenzeiten in Sekunden der MP3-Dateien, die Posten und die Rückfragen; `ab` ist die Zeile, nach der eine Angabe erscheint. `regeln.js` rechnet daraus das Angebot und enthält die Formel des Rechners, die Startwerte stehen in `app.js` unter `BASIS`. Wer einen Text ändert, muss neu vertonen und Zeiten und Wellenform anpassen. Die Seite nutzt `bestell-agent/stil.css` und `rueckruf-agent/stil.css` mit, Änderungen dort auf allen Seiten ansehen. Der Knopf „Drucken“ druckt nur das Angebot, die Regeln dafür stehen am Ende von `angebots-agent/stil.css`.

## Chef-Report

Zahlen und Sätze rechnet die Seite selbst aus, ohne KI. `daten.js` enthält fünf Listen (Rechnungen, Konto, Aufträge mit zugesagtem Termin, Stunden, Fristen mit festen Zahlungen) und die drei Montage. Der Kontostand steht dort nur einmal, spätere Stände rechnet `regeln.js` aus. Termine: offene Stunden nacheinander eingeplant, frühester Termin zuerst. Kontovorschau: nur geschriebene Rechnungen und bekannte Zahlungen, keine Schätzung. `regeln.js` macht daraus Kennzahlen und Sätze, die Meldegrenzen stehen dort unter `SCHWELLE`, auch die Formel des Rechners liegt dort. `app.js` ist die Oberfläche mit den Rechenwegen, die Startwerte des Rechners stehen unter `BASIS`. Wer Listen ändert, prüft danach alle drei Montage: Der Text unter dem Datum (`unter`) ist von Hand geschrieben und muss zum Ergebnis passen. Der Ausdruck muss auf eine Seite passen. Die Seite nutzt `bestell-agent/stil.css` mit.

## Datenschutz

Keine externen Schriften, Bilder, Skripte oder Einbettungen; die Datenschutzerklärung sagt das zu. Wer etwas Externes einbaut, muss `src/datenschutz.html` anpassen.
