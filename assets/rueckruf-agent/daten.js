// Die drei Hörproben. Betrieb und Personen sind erfunden, die Rufnummern stammen aus dem Bereich,
// den die Bundesnetzagentur für Film und Fernsehen freigibt (0171 39200 00 bis 99).
// zeilen: [Sprecher, Beginn, Ende, Text] in Sekunden der MP3-Datei. "ab" = Zeile, nach der die Angabe bekannt ist.
const BEGRUESSUNG = ["A", 2.05, 13.16, "Haustechnik Brameier, guten Tag. Sie sprechen mit der KI-Assistentin, im Büro ist gerade niemand frei. Ich schreibe mit, was Sie sagen, damit Herr Brameier Sie zurückrufen kann. Ist das in Ordnung für Sie?"];
const ANRUFE = [
  {
    id: "heizung", titel: "Heizung kalt", unter: "Dienstag, 7:42 Uhr", dauer: 78.1, anrufer: "Frau Ahlers",
    zeilen: [
      BEGRUESSUNG,
      ["K", 13.51, 21.3, "Ach so, ein Computer. Na gut, ja. Also, Ahlers hier. Bei uns ist seit heute früh die Heizung kalt."],
      ["A", 21.95, 25.44, "Oh, das ist unangenehm. Kommt denn noch warmes Wasser?"],
      ["K", 25.79, 29.57, "Nee, auch nicht. Und an der Anlage blinkt so ein rotes Licht."],
      ["A", 30.22, 33.26, "Riecht es nach Gas, oder läuft irgendwo Wasser aus?"],
      ["K", 33.61, 35.38, "Nein, nein. Zum Glück nicht."],
      ["A", 36.03, 39.13, "Gut. Wissen Sie ungefähr, wie alt die Anlage ist?"],
      ["K", 39.48, 43.59, "Die hat Herr Brameier doch selbst eingebaut! Das ist jetzt sechs Jahre her."],
      ["A", 44.24, 47.73, "Das schreibe ich dazu. Unter welcher Nummer erreicht er Sie am besten?"],
      ["K", 48.08, 54.01, "0171, 39200, 14."],
      ["A", 54.66, 61.02, "Also 0171, 39200, 14. Und Ihre Adresse?"],
      ["K", 61.37, 64.22, "Lindenstraße 8. Wann kommt denn jemand?"],
      ["A", 64.87, 71.41, "Einen Termin kann ich Ihnen nicht zusagen, das macht Herr Brameier selbst. Ihre Meldung geht jetzt als dringend auf sein Handy."],
      ["K", 71.76, 74.62, "Ja, gut. Dann warte ich. Danke schön!"],
      ["A", 75.27, 77.29, "Gern, Frau Ahlers. Auf Wiederhören."],
    ],
    nachricht: {
      art: "dringend", marke: "Dringend", zeit: "7:44", weg: "Kommt sofort aufs Handy",
      titel: { t: "Heizung ausgefallen", ab: 1 }, name: { t: "Frau Ahlers", ab: 1 }, nummer: { t: "0171 3920014", ab: 10 }, ort: { t: "Lindenstraße 8", ab: 11 },
      punkte: [
        { t: "Kalt seit heute früh, auch kein warmes Wasser", ab: 3 },
        { t: "Rotes Licht blinkt an der Anlage", ab: 3 },
        { t: "Kein Gasgeruch, kein Wasser ausgelaufen", ab: 5 },
        { t: "Anlage laut Kundin vor sechs Jahren von Ihnen eingebaut", ab: 7 },
        { t: "Fragt, wann jemand kommt. Kein Termin zugesagt", ab: 12 },
      ],
    },
  },
  {
    id: "bad", titel: "Neues Bad", unter: "Mittwoch, 13:15 Uhr", dauer: 62, anrufer: "Herr Petersen",
    zeilen: [
      BEGRUESSUNG,
      ["K", 13.51, 21.16, "Ja, klar. Petersen mein Name. Wir wollen unser Bad neu machen lassen, und zwar komplett. Was kostet denn so was ungefähr?"],
      ["A", 21.81, 29.51, "Einen Preis kann ich Ihnen nicht nennen, da würde ich nur raten. Herr Brameier schaut sich so etwas vor Ort an. Wie groß ist das Bad denn ungefähr?"],
      ["K", 29.86, 35.33, "So acht Quadratmeter. Die Wanne soll raus und dafür ’ne ebenerdige Dusche rein."],
      ["A", 35.98, 38.55, "Notiert. Und bis wann soll es fertig sein?"],
      ["K", 38.9, 40.45, "Am liebsten noch vor dem Sommer."],
      ["A", 41.1, 43.95, "Wann passt Ihnen ein Rückruf, und unter welcher Nummer?"],
      ["K", 44.3, 50.19, "Am besten nach 17 Uhr. 0171, 39200, 67."],
      ["A", 50.84, 59.01, "0171, 39200, 67, nach 17 Uhr. Das gebe ich so weiter. Vielen Dank, Herr Petersen."],
      ["K", 59.36, 61.22, "Super, danke. Tschüss!"],
    ],
    nachricht: {
      art: "anfrage", marke: "Heute nach 17 Uhr", zeit: "13:16", weg: "Kommt sofort aufs Handy",
      titel: { t: "Neue Anfrage: Bad komplett", ab: 1 }, name: { t: "Herr Petersen", ab: 1 }, nummer: { t: "0171 3920067", ab: 8 }, ort: { t: "Adresse nicht erfragt", ab: 8 },
      punkte: [
        { t: "Etwa 8 m²", ab: 3 },
        { t: "Wanne raus, ebenerdige Dusche rein", ab: 3 },
        { t: "Fertig am liebsten vor dem Sommer", ab: 5 },
        { t: "Fragt nach dem Preis. Keine Zahl genannt", ab: 2 },
      ],
    },
  },
  {
    id: "werbung", titel: "Werbung", unter: "Donnerstag, 10:05 Uhr", dauer: 34.7, anrufer: "Anrufer",
    zeilen: [
      BEGRUESSUNG,
      ["K", 13.51, 20.52, "Ja, ja, ich grüße Sie! Ist der Chef denn zu sprechen? Es geht um seinen Google-Eintrag, da besteht dringend Handlungsbedarf."],
      ["A", 21.17, 22.66, "Worum geht es dabei genau?"],
      ["K", 23.01, 27.05, "Wir optimieren seine Sichtbarkeit im Netz. Das dauert auch nur fünf Minuten!"],
      ["A", 27.7, 33.94, "Danke. Das notiere ich als Werbeanruf. Ob Herr Brameier sich meldet, entscheidet er selbst. Auf Wiederhören."],
    ],
    nachricht: {
      art: "ruhig", marke: "Kein Rückruf nötig", zeit: "18:00", weg: "Steht abends in der Zusammenfassung",
      titel: { t: "Werbeanruf", ab: 3 }, name: { t: "Kein Name genannt", ab: 3 }, nummer: null, ort: null,
      punkte: [{ t: "Will Ihren Google-Eintrag „optimieren“", ab: 3 }, { t: "Ihr Handy hat dafür nicht geklingelt", ab: 4 }],
    },
  },
];
if (typeof module !== "undefined") module.exports = { ANRUFE };
