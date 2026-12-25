// Die drei Sprachnachrichten und die Beispiel-Preisliste. Betrieb und Personen sind erfunden.
// zeilen: [Beginn, Ende, Text, Angaben] in Sekunden der MP3-Datei.
//   pos = Posten, die aus der Zeile kommen; hinweis = Randnotiz, wenn keine Position entsteht;
//   weg = Zeile, mit der die Angabe zurückgenommen wird; intern = kommt nicht ins Angebot.
// posten: "ab" ist die Zeile, nach der ein Posten bekannt ist. Eine Menge ist eine Zahl oder eine Liste
//   [[ab, Zahl], …], wenn sie sich im Lauf der Nachricht ändert. *Frage nennt die Rückfrage, die den Wert liefert.
const PREISLISTE = [
  { id: "anfahrt", name: "Anfahrt und Baustelle einrichten", einheit: "pauschal", preis: 65 },
  { id: "abdecken", name: "Abdecken und abkleben", einheit: "Raum", mehrzahl: "Räume", preis: 48 },
  { id: "raufaser", name: "Alte Raufaser entfernen", einheit: "m²", preis: 6.9 },
  { id: "spachteln", name: "Wände glatt spachteln", einheit: "m²", preis: 13.5 },
  { id: "vlies", name: "Malervlies kleben", einheit: "m²", preis: 12.9 },
  { id: "wand", name: "Wände streichen, zwei Anstriche", einheit: "m²", preis: 8.6 },
  { id: "decke", name: "Decken streichen, zwei Anstriche", einheit: "m²", preis: 9.8 },
  { id: "farbe", name: "Zuschlag für getönte Farbe", einheit: "m²", preis: 1.5 },
  { id: "tuer", name: "Innentür mit Zarge lackieren", einheit: "Stück", preis: 135 },
  { id: "stunde", name: "Malerarbeiten nach Stunden", einheit: "Std.", preis: 56 },
  { id: "gelaender", name: "Treppengeländer lackieren", einheit: "m", preis: null },
];

const NACHRICHTEN = [
  {
    id: "wohnung", titel: "Wohnzimmer und Flur", unter: "Dienstag, 16:20 Uhr", dauer: 29.5,
    welle: [40, 91, 85, 91, 90, 34, 82, 37, 6, 74, 86, 96, 93, 68, 57, 45, 6, 64, 86, 78, 52, 62, 19, 42, 77, 52, 14, 9, 87, 45, 100, 66, 33, 6, 100, 81, 66, 17, 6, 89, 96, 77, 55, 56, 6, 71, 100, 95, 69, 60, 82, 42, 21, 6, 72, 60, 36, 58, 61, 52, 56, 57, 24, 6],
    zeilen: [
      [0.35, 3.78, "So, ich komm gerade von Frau Seebeck, Birkenweg 12.", { hinweis: "Anschrift" }],
      [4.33, 7.54, "Wohnzimmer und Flur, Wände und Decken, alles weiß.", { pos: ["abdecken"] }],
      [8.09, 10.32, "Wandfläche sind 74 Quadratmeter,", { pos: ["wand"] }],
      [10.87, 12.21, "Decke 38.", { pos: ["decke"], weg: 4 }],
      [12.76, 15.08, "Nee, stopp, die Flurdecke fehlt ja noch.", {}],
      [15.63, 17.42, "Also Decke 46.", { pos: ["decke"] }],
      [17.97, 20.27, "Dann zwei Türen lackieren, mit Zarge.", { pos: ["tuer"] }],
      [20.82, 24.27, "Im Flur sind ein paar Risse, da rechne ich vier Stunden zum Spachteln.", { pos: ["risse"] }],
      [24.82, 28.97, "Und nur für uns: Die letzte Rechnung hat sie erst nach der zweiten Mahnung bezahlt.", { hinweis: "bleibt intern", intern: true }],
    ],
    kunde: ["Frau Seebeck", "Birkenweg 12"],
    text: [[0, "Sehr geehrte Frau Seebeck,", "vielen Dank für das Gespräch. Für Ihr Wohnzimmer und Ihren Flur biete ich Ihnen an:"]],
    posten: [
      { id: "anfahrt", ab: 0, menge: 1, regel: "Steht bei Ihnen in jedem Angebot" },
      { id: "abdecken", ab: 1, menge: 2, regel: "Gehört bei Ihnen zu jedem Innenanstrich" },
      { id: "wand", ab: 2, menge: 74 },
      { id: "decke", ab: 3, menge: [[3, 38], [5, 46]] },
      { id: "tuer", ab: 6, menge: 2 },
      { id: "risse", ab: 7, menge: 4, preis: "stunde", name: "Risse im Flur spachteln" },
    ],
    fragen: [
      { id: "anzahlung", ab: 8, art: "wahl", titel: "Anzahlung vereinbaren?", text: "Frau Seebeck hat zuletzt spät gezahlt. Der Grund bleibt intern, im Angebot stünde nur die Anzahlung.", knoepfe: [[30, "30 % Anzahlung"], [0, "Ohne Anzahlung"]] },
    ],
  },
  {
    id: "treppenhaus", titel: "Treppenhaus", unter: "Mittwoch, 12:05 Uhr", dauer: 24.5,
    welle: [6, 89, 47, 60, 70, 72, 70, 22, 51, 35, 29, 6, 66, 76, 74, 65, 72, 30, 30, 7, 29, 71, 53, 58, 6, 52, 68, 67, 6, 6, 50, 69, 36, 58, 39, 44, 6, 35, 97, 82, 60, 41, 55, 59, 8, 6, 100, 80, 56, 66, 31, 33, 35, 24, 6, 7, 86, 52, 83, 79, 42, 58, 32, 6],
    zeilen: [
      [0.35, 4.19, "Moin, noch das Treppenhaus bei Familie Wilms, Deichstraße 5.", { pos: ["abdecken"] }],
      [4.74, 7.4, "Alte Raufaser runter, 62 Quadratmeter.", { pos: ["raufaser"] }],
      [7.95, 9.22, "Dann glatt spachteln,", { pos: ["spachteln"] }],
      [9.77, 10.9, "Malervlies drauf", { pos: ["vlies"] }],
      [11.45, 13.71, "und streichen, die wollen so ein helles Grau.", { pos: ["wand", "farbe"] }],
      [14.26, 16.95, "Das Geländer soll auch neu lackiert werden, neun Meter.", { pos: ["gelaender"] }],
      [17.5, 20.71, "Für oben brauchen wir ein Treppengerüst, den Preis weiß ich noch nicht.", { pos: ["geruest"] }],
      [21.26, 23.96, "Ach so, und wir sind per Du, sie heißt Inga.", { hinweis: "Anrede" }],
    ],
    kunde: ["Familie Wilms", "Deichstraße 5"],
    text: [
      [0, "Sehr geehrte Familie Wilms,", "vielen Dank für das Gespräch. Für Ihr Treppenhaus biete ich Ihnen an:"],
      [7, "Hallo Inga,", "danke für das Gespräch. Für Euer Treppenhaus biete ich Euch an:"],
    ],
    posten: [
      { id: "anfahrt", ab: 0, menge: 1, regel: "Steht bei Ihnen in jedem Angebot" },
      { id: "abdecken", ab: 0, menge: 1, regel: "Gehört bei Ihnen zu jedem Innenanstrich" },
      { id: "raufaser", ab: 1, menge: 62 },
      { id: "spachteln", ab: 2, menge: 62 },
      { id: "vlies", ab: 3, menge: 62 },
      { id: "wand", ab: 4, menge: 62 },
      { id: "farbe", ab: 4, menge: 62, name: "Zuschlag für getönte Farbe, helles Grau" },
      { id: "gelaender", ab: 5, menge: 9, preisFrage: "gelaender" },
      { id: "geruest", ab: 6, name: "Treppengerüst stellen", aufwandFrage: "geruest", zusatz: "Das Treppengerüst kommt nach Aufwand dazu, abgerechnet nach Beleg des Gerüstbauers." },
    ],
    fragen: [
      { id: "gelaender", ab: 5, art: "zahl", titel: "Was nehmen Sie für das Geländer?", text: "Geländer lackieren steht nicht in Ihrer Preisliste. Einmal eingetragen, ist der Preis beim nächsten Mal da.", einheit: "€ pro Meter", max: 9999, preis: "gelaender" },
      { id: "geruest", ab: 6, art: "wahl", titel: "Wie soll das Gerüst ins Angebot?", text: "Den Preis wussten Sie noch nicht, und geschätzt wird hier nichts.", knoepfe: [["aufwand", "Nach Aufwand, mit Beleg"], ["weg", "Weglassen"]] },
    ],
  },
  {
    id: "vage", titel: "Zwei Zimmer", unter: "Freitag, 15:40 Uhr", dauer: 10.8,
    welle: [6, 6, 84, 63, 32, 74, 100, 59, 26, 6, 6, 6, 6, 61, 57, 81, 20, 9, 65, 51, 28, 73, 49, 14, 61, 45, 50, 41, 34, 20, 41, 8, 6, 6, 6, 6, 97, 96, 72, 58, 18, 22, 12, 6, 6, 12, 51, 64, 34, 21, 29, 7, 6, 6, 6, 57, 83, 54, 28, 22, 9, 6, 6, 6],
    zeilen: [
      [0.35, 1.66, "Ja, einen hab ich noch.", {}],
      [2.21, 5.47, "Herr Thoms, Kirchweg 3, zwei Zimmer streichen, weiß.", { pos: ["abdecken", "wand", "decke"] }],
      [6.02, 7.14, "So normal groß,", { hinweis: "zu ungenau" }],
      [7.69, 8.77, "und bitte nicht zu teuer.", { hinweis: "bleibt intern", intern: true }],
      [9.32, 10.35, "Mach da mal was fertig.", {}],
    ],
    kunde: ["Herr Thoms", "Kirchweg 3"],
    text: [[0, "Sehr geehrter Herr Thoms,", "vielen Dank für das Gespräch. Für Ihre zwei Zimmer biete ich Ihnen an:"]],
    posten: [
      { id: "anfahrt", ab: 1, menge: 1, regel: "Steht bei Ihnen in jedem Angebot" },
      { id: "abdecken", ab: 1, menge: 2, regel: "Gehört bei Ihnen zu jedem Innenanstrich" },
      { id: "wand", ab: 1, mengeFrage: "wandflaeche" },
      { id: "decke", ab: 1, mengeFrage: "deckenflaeche" },
    ],
    fragen: [
      { id: "wandflaeche", ab: 2, art: "zahl", titel: "Wie viel Wandfläche haben die zwei Zimmer?", text: "„Normal groß“ reicht nicht für einen Preis. Gemeint sind beide Zimmer zusammen.", einheit: "m²", max: 9999 },
      { id: "deckenflaeche", ab: 2, art: "zahl", titel: "Sollen die Decken mit?", text: "Davon war nicht die Rede. Falls ja, fehlt die Fläche.", einheit: "m²", max: 9999, knoepfe: [["weg", "Nein, nur die Wände"]] },
    ],
  },
];
if (typeof module !== "undefined") module.exports = { PREISLISTE, NACHRICHTEN };
