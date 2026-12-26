# Social-Posts erzeugen

`node tools/social/render.mjs content/social/<woche>` liest `<woche>/folien.json` und schreibt die Folien in denselben Ordner:
Instagram als JPEG (1080 × 1350, `<datei>-01.jpg` …), LinkedIn als PDF (`<datei>.pdf`, eine Folie pro Seite),
Reels als MP4 (1080 × 1920, 30 Bilder/s, `<datei>.mp4` plus Titelbild `<datei>-titelbild.jpg`),
Stories (`"format": "story"`) als JPEG im Hochformat (1080 × 1920, `<datei>-01.jpg`). Bei Stories bleibt oben Platz für die Profilzeile und unten ein großer freier Bereich für den Link-Sticker; Balken der Titelfolie entfallen.
Mit Decknamen als weiteren Argumenten entstehen nur diese Decks: `node tools/social/render.mjs content/social/<woche> mo-instagram-reel`.
Läuft Text über den Rand oder in die Fußzeile, bricht das Skript mit einer Meldung ab: Text kürzen oder auf zwei Folien aufteilen.
Die Bilder danach trotzdem ansehen, die Prüfung findet nicht alles (zum Beispiel Text über einem Gesicht).

Braucht Node, Playwright (Chromium), die Schriften Inter, Inter Display und JetBrains Mono und für Reels `ffmpeg`/`ffprobe`.

## Aufbau von folien.json

```json
{ "decks": [
  { "datei": "mo-instagram-karussell", "format": "jpg", "marke": "wellpott", "folien": [ … ] },
  { "datei": "di-linkedin-karussell",  "format": "pdf", "marke": "person",   "folien": [ … ] }
] }
```

- `format`: `jpg` (Karussell, Einzelbild), `pdf` (LinkedIn-Dokument) oder `reel` (Video, siehe unten).
- `marke`: `wellpott` für Instagram @wellpott.analytics (Logo, Website in der Fußzeile). `person` für Johns LinkedIn-Profil: Foto und Name, keine Firma, keine Website.
- Seitenzahl und „Wischen“ (JPEG) bzw. „Weiter“ (PDF) setzt das Skript selbst.
- In Texten ist einfaches HTML erlaubt: `<b>` (in Tipps grün), `<code>`, `<span style="white-space:nowrap">…</span>` gegen unschöne Umbrüche.

## Reels

Instagram zeigt Karussells kaum Leuten, die dem Konto noch nicht folgen; Reels erreichen nach eigener Erfahrung deutlich mehr. Deshalb sind die Instagram-Posts Reels.

Ein Reel zeigt die Folien eines Decks nacheinander im Hochformat und baut jede Folie Stück für Stück auf: Überschrift, dann Vorher, dann Besser, dann Tipp (bei Listen und Checklisten Punkt für Punkt). Die erste Folie steht von Anfang an komplett da, sie ist der Aufhänger und das Titelbild. Am Ende läuft der Jingle `tools/social/jingle.mp3` (3 Sekunden, mit ElevenLabs erzeugt), leise auch zu Beginn.

```json
{ "datei": "mo-instagram-reel", "format": "reel", "marke": "wellpott",
  "wie": "mo-instagram-karussell",
  "ton": "mo-instagram-reel-sprecher.mp3", "tempo": 1.03,
  "sprechtext": [
    ["Warum scheitert KI an deiner Excel-Liste? Meist an einem dieser fünf Fehler."],
    ["Erstens: verbundene Zellen.", "Für dich gehören … leere Zellen.", "Besser: Jede Zeile ist ein vollständiger Datensatz.", ""],
    …
  ] }
```

- `wie`: Folien eines anderen Decks derselben Woche übernehmen (sonst eigene `folien`).
- `sprechtext`: eine Liste pro Folie, darin ein Text pro Aufbauschritt in der Reihenfolge, in der die Teile erscheinen (`titel`: alles in einem Text; `vergleich`: Kopf, Vorher, Besser, Tipp; `schritt`: Kopf, Text, jeder Punkt, Tipp; `liste`: Kicker, Überschrift, jeder Punkt, Tipp; `handgriff`: Kicker, Tasten/Zitat, Überschrift, jeder Punkt, Tipp; `checkliste`: Überschrift, jeder Punkt; `rechnung`: Überschrift, jede Zeile, Fazit; `schluss`: Satz, Aufruf, Foto). `""` heißt: erscheint ohne eigenen Satz kurz nach dem vorigen Teil. Jeder Text endet mit einem Satzende.
- `ton`: Sprachaufnahme im Wochenordner. Das Skript sucht die Pausen in der Aufnahme und lässt jeden Teil erscheinen, wenn sein Satz beginnt. Der Zeitplan steht in der Ausgabe (`2.3@14.19` = Folie 2, Teil 3 ab 14,19 s); mit der Aufnahme vergleichen. Ohne `ton` richtet sich das Tempo nach der Textlänge.
- Wortzeiten: ElevenLabs liefert bei `creative_get_flow_run_status` unter `words` die Zeit jedes Worts. Als `<datei>-sprecher.woerter.json` neben die Aufnahme legen (Liste aus `[Wort, Start, Ende]`), dann setzt das Skript die Satzanfänge danach statt nach der Pausensuche. Das ist bei schnellen Sprechern ohne deutliche Pausen nötig. Passt die Wortzahl nicht zum Sprechtext, nimmt es wieder die Pausensuche.
- `tempo`: spielt die Stimme schneller ab (1.03 = 3 %, kaum hörbar). Christian spricht schon zügig, meist reicht 1.0. Reels möglichst unter 60 Sekunden halten, höchstens 90.
- `jingle`: anderer Dateiname in `tools/social/` oder `false` für ohne.
- Rechts bleibt Platz für die Knöpfe von Instagram, unten für die Beschriftung. Die Layoutprüfung achtet darauf; danach trotzdem einige Bilder aus dem Video ansehen (`ffmpeg -ss 20 -i … -frames:v 1 bild.jpg`).

**Stimme:** ElevenLabs, Stimme „Christian – Clear, Calm & Approachable“ (`sfvr7YvLiUzfCQofFm6n`), Modell `eleven_v4`, eine Fassung. John hat sie am 23.12.2026 für alle Reels gewählt (Männerstimme, weil die Inhalte von ihm kommen); nicht seine geklonte Stimme. Den ganzen Sprechtext eines Reels als einen Text erzeugen (Absätze zwischen den Folien), dann die Datei über den `fallback_download_url` (storage.googleapis.com) laden und als `<datei>-sprecher.mp3` in den Wochenordner legen. Eine Generierung nie zum Wiederholen erneut aufrufen, das kostet doppelt. Sprechtext in der Du-Form, kurze Sätze, Zahlen als Wörter, keine Abkürzungen, die man anders spricht als schreibt.

## Folientypen

| typ | Felder | Wofür |
|---|---|---|
| `titel` | `kicker`, `h1`, `unter` | Titelfolie, dunkel |
| `vergleich` | `nr`, `h2`, `vorher`, `besser`, `tipp` | Vorher/Besser mit zwei kleinen Tabellen |
| `schritt` | `nr`, `h2`, `text`, `punkte` (Liste), `tipp` | Inhaltsfolie ohne Tabelle, zum Beispiel ein Schritt von fünf |
| `liste` | `kicker`, `h2`, `punkte` [{`etikett`, `t`, `u`}], `tipp` | Liste mit kurzen Etiketten (Mo, Mi, 1, 2 …) |
| `handgriff` | `kicker`, `tasten` ["Strg","T"] oder `zitat` (Formel/Prompt), `h2`, `punkte`, `tipp` | Einzelgrafik am Mittwoch |
| `checkliste` | `h2`, `punkte` [[Titel, Unterzeile], …] | Checkliste zum Abhaken, höchstens 7 Punkte |
| `rechnung` | `h2`, `zeilen` [[Text, Wert], [Text, Wert, "kosten"], [Text, Wert, "ergebnis"]], `fazit`, `annahmen`, optional `kicker` | Beispielrechnung, Zeile für Zeile. Das Schild „Beispielrechnung“ steht immer oben, `annahmen` klein unten. `kosten` färbt den Wert orange, `ergebnis` macht die Zeile dunkel. Höchstens 5 Zeilen |
| `schluss` | `h2`, `ruf`, optional `rolle` | gelbe Schlussfolie mit Johns Foto |
| `vorstellung` | `kicker`, `h1`, `unter` | großes Foto von John |

Tabellen in `vorher`/`besser`:

```json
{ "spalten": ["Region", "Kunde", {"t": "Umsatz", "r": true}],
  "zeilen": [
    [{"t": "Nord", "rowspan": 3, "cls": "merge"}, "Bäcker Kock", "1.200"],
    ["Hof Meyer", "800"],
    {"cls": "summe", "zellen": [{"t": "Summe Nord", "colspan": 2}, "2.000"]}
  ],
  "notiz": "kurzer Satz unter der Tabelle" }
```

Spalten mit `"r": true` werden rechtsbündig. Zellklassen: `merge` (verbundene Zelle), `falsch` (orange Schrift). Zeilenklassen: `summe`, `gelbz`, `gruenz`. Höchstens drei Spalten und vier Zeilen pro Tabelle, sonst wird es zu eng.

## Wochenablauf

Sonntags nach dem Artikel-Lauf der Website entstehen die Posts für Montag bis Freitag:

1. **Woche und Thema:** Thema laut Themenplan (Projektnotiz `wellpott-content-strategie.md`, seit 25.12.2026 mit Schwerpunkt Automatisierung entlang der fünf Helfer der Website). Gibt es schon einen Artikel-PR für diesen Sonntag, dessen Beispiele übernehmen, damit alles zusammenpasst. Stehen in Buffer schon Posts für die Woche, nichts doppelt anlegen. Steht beim Thema ein Praxisfall (P4, D1 …), ihn aus der Praxisfall-Sammlung nehmen, die außerhalb dieses Repos in den Projektdateien liegt (`wellpott-analytics/use-case-historie.md`), und die Regeln unten einhalten.
2. **Ordner** `content/social/<JJJJ-MM-TT des Montags>-<kurzes-thema>/` mit `folien.json` und `beitraege.json` (gleicher Aufbau wie in `2027-01-04-ki-excel/`, mit `alttexte` je Bild):
   - Mo 18:30 Instagram-Reel zum Wochenthema, 6 bis 8 Folien, 45 bis 60 Sekunden, Du-Form, mit Stimme: Alltagsproblem, wie die Lösung konkret funktioniert (Schritt für Schritt, ohne Fachchinesisch), was es bringt (Zeit, Erleichterung, Tempo), Schluss „Demo ausprobieren, Link im Profil“
   - Di 7:45 LinkedIn zur Umsetzung: wie so etwas funktioniert, wie man es kosteneffizient umsetzt, kaufen oder einrichten lassen, wie man vorher mit alten Fällen testet. Sachlicher Text plus PDF-Karussell (`marke: person`, förmlich, ohne Ansprache, ohne Angebot) oder nur Text
   - Mi 18:30 Instagram-Reel im Wechsel, der Themenplan sagt, welche Woche was bekommt: „So funktioniert’s“ (inhaltlich, 3 bis 5 Folien, 20 bis 40 Sekunden: ein Ablauf, ein Handgriff oder ein Begriff erklärt, Folientypen `schritt`, `liste`, `handgriff` oder `vergleich`) oder „Die Rechnung“ (2 bis 3 Folien, Folientyp `rechnung`, 15 bis 25 Sekunden, eine Beispielrechnung samt Opportunitätskosten). Beide mit Stimme
   - Di und Do 12:15 Instagram-Story mit Link-Sticker zur Demo des Wochenthemas (John, 26.12.2026): eine Folie (`format: story`), meist `rechnung` mit der Beispielrechnung der Woche oder `titel` mit einer Frage oder Frist, Text endet mit „Link unten.“ In Buffer: Bild als Asset, `metadata.instagram = {type: "story", shouldShareToFeed: false, link: "https://wellpott-analytics.de/<demo>/"}`. Stories verschwinden nach 24 Stunden, sie holen Leute, die schon folgen, auf die Demo-Seite
   - Fr 18:30 Instagram-Reel mit Selbsttest („Lohnt sich das bei dir?“, Folientyp `checkliste`) oder Mythos/Fakt, 2 bis 3 Folien, 20 bis 35 Sekunden, mit Stimme, Schluss „Mit deinen eigenen Fällen testen“
   - Die Folien eines Reels stehen in einem eigenen Deck (`format: jpg`, wird mitgerendert und dient als Vorlage); das Reel-Deck verweist mit `wie` darauf.
3. **Sprechtexte vertonen** (siehe „Reels“), dann **rendern**, alle Bilder und einige Standbilder aus den Reels ansehen, Befunde beheben.
4. **Commit und Push**, Pull Request als Entwurf. Die Dateien müssen online sein, bevor Buffer sie holen kann.
5. **Freigabe:** John eine Übersicht aller Folien und alle Texte zeigen und auf sein OK warten. Ohne OK wird nichts eingeplant. Steckt ein Praxisfall aus seinem Beruf drin, den Fall nennen, damit John prüfen kann, ob er zu den Social-Media-Regeln seines Arbeitgebers passt.
6. **Einplanen** über den Buffer-Connector: jede Datei mit `upload_asset` über die Raw-Adresse mit Commit-SHA hochladen (`https://raw.githubusercontent.com/jtwellpott/wellpott-analytics/<sha>/content/social/…`), dann `create_post` mit `mode: customScheduled`. Instagram-Reel: Video als Asset (`video: {id, metadata: {thumbnailOffset: 0}}`, das erste Bild ist das Titelbild), `metadata.instagram = {type: "reel", shouldShareToFeed: true}` und die Kennzeichnung als KI-erzeugt setzen (die Stimme ist synthetisch; Meta verlangt das für realistisch wirkende KI-Stimmen). Kein zusätzlicher Instagram-Sound, die Stimme ist der Ton. Bilder-Posts: `metadata.instagram = {type: "post", shouldShareToFeed: true}` und Alternativtexte. LinkedIn-PDF: `assets: [{document: {id, title}}]`. Danach mit `list_posts` prüfen, ob alles „scheduled“ und ohne Fehler ist. Liegt ein Termin bei der Freigabe schon in der Vergangenheit, rückt der Post auf den nächsten freien Tag zur gleichen Uhrzeit.

## Regeln für Inhalte

- **Nutzen in jedem Beitrag, Rechnung nur ab und zu** (John, 26.12.2026: „Ein Mix wäre ganz gut“): Jeder Beitrag sagt, was leichter, schneller oder sicherer wird (Zeit gespart, weniger Abendarbeit, schnellere Antwort an Kunden, weniger Fehler, Abläufe beschleunigt) und dass das meist günstiger ist als gedacht. Im Vordergrund steht der Inhalt; eine ausgerechnete Beispielrechnung höchstens in etwa jedem zweiten bis dritten Beitrag. Wo gerechnet wird: was der Ablauf heute kostet, was es kostet, ihn liegen zu lassen (Opportunitätskosten: verlorene Aufträge, Abende, Fehler, Fristen) und was die Lösung kostet. Jede Zahl als „Beispielrechnung“ mit ihren Annahmen. Startwerte aus dem Rechner der passenden Demo-Seite (`assets/<helfer>/app.js`, `BASIS`), damit die Zahl auf der Website wiederkommt. Preise nur wie auf der Website, keine erfundenen Kundenstimmen.
- **Thema statt Werbung:** Etwa vier von fünf Beiträgen arbeiten ein Thema aus. Instagram endet mit dem Hinweis auf die Demo („Link im Profil“), LinkedIn nie.
- **LinkedIn:** John schreibt dort als Fachmann auf seinem persönlichen Profil. Kein „Wellpott Analytics“, kein Logo, keine Website, kein Hinweis auf eigene Angebote, eigene Preise oder das Nebengewerbe. Fachartikel, keine Werbung. Marktpreise fertiger Programme und Beispielrechnungen sind erlaubt.
- **LinkedIn sehr förmlich:** sachlicher Ton, Leser nicht direkt ansprechen (kein „Sie“, kein „Ihr Unternehmen“), keine Fragen an die Leser, keine Bitte um Kommentare. John hat dort keine Community, die er anspricht.
- **Praxisfälle aus Johns Beruf** nur anonymisiert und als übertragbares Muster:
  - Arbeitgeber nie nennen, höchstens „in einem internationalen Konsumgüterkonzern“.
  - Keine Namen von Kolleginnen, Kollegen, Dienstleistern, Kunden oder Handelspartnern, auch keine Händlernamen als Beispiel.
  - Keine echten Zahlen (Mengen, Umsätze, Zeilenzahlen, Kosten). Größenordnungen nur vage („mehrere Tausend Zeilen“) oder mit erfundenen Beispieldaten.
  - Keine System-, Report- oder Ticketnummern, keine internen Tool- und Projektnamen, keine Screenshots echter Reports. Visuals immer mit Beispieldaten nachbauen (ausgedachte Firmen wie Bäckerei, Handwerksbetrieb, Großhändler).
  - Keine Personalthemen, nichts zu Gremien oder internen Vorhaben, Terminen und Budgets. Datenschutz nur als allgemeines Prinzip.
  - Was das Team umgesetzt hat, als „wir“ erzählen. Wo John nur das Konzept hatte, das so sagen.
  - Nur behaupten, was der Stand hergibt: Was noch im Test ist, heißt „gerade im Aufbau“.
  - Fachliche Aussagen (Funktionen, Grenzen) vor dem Veröffentlichen in der Dokumentation nachprüfen.
- Instagram in Du-Form und gern mit Frage an die Leser. Konkret, ohne Werbesprech.
- Keine KI-Bilder von Menschen. Fotos nur von John (`john-wellpott-800.jpg`).
