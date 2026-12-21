# Social-Posts erzeugen

`node tools/social/render.mjs content/social/<woche>` liest `<woche>/folien.json` und schreibt die Folien in denselben Ordner:
Instagram als JPEG (1080 × 1350, `<datei>-01.jpg` …), LinkedIn als PDF (`<datei>.pdf`, eine Folie pro Seite).
Läuft Text über den Rand oder in die Fußzeile, bricht das Skript mit einer Meldung ab: Text kürzen oder auf zwei Folien aufteilen.
Die Bilder danach trotzdem ansehen, die Prüfung findet nicht alles (zum Beispiel Text über einem Gesicht).

Braucht Node, Playwright (Chromium) und die Schriften Inter, Inter Display und JetBrains Mono.

## Aufbau von folien.json

```json
{ "decks": [
  { "datei": "mo-instagram-karussell", "format": "jpg", "marke": "wellpott", "folien": [ … ] },
  { "datei": "di-linkedin-karussell",  "format": "pdf", "marke": "person",   "folien": [ … ] }
] }
```

- `marke`: `wellpott` für Instagram @wellpott.analytics (Logo, Website in der Fußzeile). `person` für Johns LinkedIn-Profil: Foto und Name, keine Firma, keine Website.
- Seitenzahl und „Wischen“ (JPEG) bzw. „Weiter“ (PDF) setzt das Skript selbst.
- In Texten ist einfaches HTML erlaubt: `<b>` (in Tipps grün), `<code>`, `<span style="white-space:nowrap">…</span>` gegen unschöne Umbrüche.

## Folientypen

| typ | Felder | Wofür |
|---|---|---|
| `titel` | `kicker`, `h1`, `unter` | Titelfolie, dunkel |
| `vergleich` | `nr`, `h2`, `vorher`, `besser`, `tipp` | Vorher/Besser mit zwei kleinen Tabellen |
| `schritt` | `nr`, `h2`, `text`, `punkte` (Liste), `tipp` | Inhaltsfolie ohne Tabelle, zum Beispiel ein Schritt von fünf |
| `liste` | `kicker`, `h2`, `punkte` [{`etikett`, `t`, `u`}], `tipp` | Liste mit kurzen Etiketten (Mo, Mi, 1, 2 …) |
| `handgriff` | `kicker`, `tasten` ["Strg","T"] oder `zitat` (Formel/Prompt), `h2`, `punkte`, `tipp` | Einzelgrafik am Mittwoch |
| `checkliste` | `h2`, `punkte` [[Titel, Unterzeile], …] | Checkliste zum Abhaken, höchstens 7 Punkte |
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

1. **Woche und Thema:** Thema laut Themenplan (Projektnotiz `wellpott-content-strategie.md`, Strategie-Doc). Gibt es schon einen Artikel-PR für diesen Sonntag, dessen Beispiele übernehmen, damit alles zusammenpasst. Stehen in Buffer schon Posts für die Woche, nichts doppelt anlegen. Steht beim Thema ein Praxisfall (P4, D1 …), ihn aus der Praxisfall-Sammlung nehmen, die außerhalb dieses Repos in den Projektdateien liegt (`wellpott-analytics/use-case-historie.md`), und die Regeln unten einhalten.
2. **Ordner** `content/social/<JJJJ-MM-TT des Montags>-<kurzes-thema>/` mit `folien.json` und `beitraege.json` (gleicher Aufbau wie in `2027-01-04-ki-excel/`, mit `alttexte` je Bild):
   - Mo 18:30 Instagram-Karussell, 6 bis 8 Folien, Du-Form
   - Di 7:45 LinkedIn: sachlicher Text plus PDF-Karussell (`marke: person`, förmlich, ohne Ansprache) oder nur Text
   - Mi 18:30 Instagram-Handgriff, 1 Folie
   - Fr 18:30 Instagram-Checkliste oder Mythos/Fakt, 3 Folien, zum Weiterschicken
3. **Rendern**, alle Bilder ansehen, Befunde beheben.
4. **Commit und Push**, Pull Request als Entwurf. Die Dateien müssen online sein, bevor Buffer sie holen kann.
5. **Freigabe:** John eine Übersicht aller Folien und alle Texte zeigen und auf sein OK warten. Ohne OK wird nichts eingeplant. Steckt ein Praxisfall aus seinem Beruf drin, den Fall nennen, damit John prüfen kann, ob er zu den Social-Media-Regeln seines Arbeitgebers passt.
6. **Einplanen** über den Buffer-Connector: jede Datei mit `upload_asset` über die Raw-Adresse mit Commit-SHA hochladen (`https://raw.githubusercontent.com/jtwellpott/wellpott-analytics/<sha>/content/social/…`), dann `create_post` mit `mode: customScheduled`. Instagram: `metadata.instagram = {type: "post", shouldShareToFeed: true}` und Alternativtexte. LinkedIn-PDF: `assets: [{document: {id, title}}]`. Danach mit `list_posts` prüfen, ob alles „scheduled“ und ohne Fehler ist. Liegt ein Termin bei der Freigabe schon in der Vergangenheit, rückt der Post auf den nächsten freien Tag zur gleichen Uhrzeit.

## Regeln für Inhalte

- **LinkedIn:** John schreibt dort als Fachmann auf seinem persönlichen Profil. Kein „Wellpott Analytics“, kein Logo, keine Website, kein Hinweis auf Angebote, Preise oder das Nebengewerbe. Fachartikel, keine Werbung.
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
