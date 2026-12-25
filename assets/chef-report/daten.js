// Beispielbetrieb für den Chef-Report. Betrieb, Kunden und Beträge sind erfunden.
// Fünf Listen, wie sie in einem kleinen Betrieb in verschiedenen Programmen liegen.
// Datum als JJJJ-MM-TT. Rechnungen netto, Kontoeingänge brutto (netto × 1,19).
const DATEN = {
  betrieb: "Tischlerei Dierkhoop",
  zahlungsziel: 14, // Tage
  kapazitaet: 180, // Arbeitsstunden pro Woche in Werkstatt und Montage
  kontostand: { am: "2026-11-06", betrag: 21400 }, // spätere Stände rechnet regeln.js aus Eingängen und Zahlungen

  // kontoBis: Bis zu diesem Tag liegen Kontodaten vor (Beispiel für eine Lücke). nachgeladen: Stand nach dem Nachladen.
  montage: [
    { id: "m1", montag: "2026-11-09", stichtag: "2026-11-06", unter: "Drei Dinge zu klären" },
    { id: "m2", montag: "2026-11-16", stichtag: "2026-11-13", unter: "Ruhige Woche" },
    { id: "m3", montag: "2026-11-23", stichtag: "2026-11-20", unter: "Ein Termin wackelt", kontoBis: "2026-11-18" },
  ],

  // Rechnungsprogramm: Nummer, Datum, Kunde, Auftrag, netto
  rechnungen: [
    ["25-271", "2025-10-13", "Familie Renken", "0971", 4200],
    ["25-272", "2025-10-14", "Buchhandlung Siebenschwan", "0958", 31000],
    ["25-273", "2025-10-16", "Hausverwaltung Marschkamp", "0973", 2900],
    ["25-274", "2025-10-21", "Familie Hinrichs", "0966", 11800],
    ["25-275", "2025-10-23", "Frau Bischoff", "0975", 2350],
    ["25-276", "2025-10-28", "Architekturbüro Timmhoff", "0969", 9300],
    ["25-277", "2025-10-30", "Herr Lampe", "0977", 3900],
    ["25-278", "2025-11-04", "Praxis Dr. Ellerhoop", "0972", 7200],
    ["25-279", "2025-11-05", "Familie Wessels", "0964", 16400],
    ["25-280", "2025-11-07", "Hausverwaltung Marschkamp", "0979", 3150],
    ["25-281", "2025-11-11", "Familie Stelljes", "0974", 8700],
    ["25-282", "2025-11-13", "Kindergarten Moorfrösche", "0976", 9200],
    ["25-283", "2025-11-18", "Architekturbüro Timmhoff", "0978", 10200],
    ["25-284", "2025-11-20", "Herr Ohlsen", "0981", 4650],

    ["26-112", "2026-04-14", "Praxis Dr. Ellerhoop", "1041", 5400],
    ["26-131", "2026-05-06", "Hausverwaltung Marschkamp", "1048", 2750],
    ["26-140", "2026-05-19", "Architekturbüro Timmhoff", "1050", 6900],
    ["26-163", "2026-06-16", "Praxis Dr. Ellerhoop", "1062", 3150],
    ["26-178", "2026-07-02", "Hausverwaltung Marschkamp", "1067", 4100],
    ["26-191", "2026-07-15", "Architekturbüro Timmhoff", "1071", 11200],
    ["26-214", "2026-08-11", "Praxis Dr. Ellerhoop", "1080", 2480],
    ["26-226", "2026-08-25", "Hausverwaltung Marschkamp", "1086", 3300],
    ["26-243", "2026-09-08", "Architekturbüro Timmhoff", "1089", 5600],
    ["26-279", "2026-09-29", "Praxis Dr. Ellerhoop", "1101", 7900],
    ["26-281", "2026-10-02", "Familie Ahrens", "1104", 14500],

    ["26-288", "2026-10-13", "Familie Cordes", "1106", 4850],
    ["26-289", "2026-10-14", "Architekturbüro Timmhoff", "1107", 12400],
    ["26-290", "2026-10-15", "Hausverwaltung Marschkamp", "1108", 3960],
    ["26-292", "2026-10-20", "Familie Behrens", "1110", 2780],
    ["26-293", "2026-10-22", "Frau Lührs", "1111", 3450],
    ["26-294", "2026-10-23", "Architekturbüro Timmhoff", "1105", 8200],
    ["26-295", "2026-10-27", "Kindergarten Moorfrösche", "1113", 9600],
    ["26-296", "2026-10-29", "Familie Tietjen", "1114", 14500],
    ["26-297", "2026-11-03", "Familie Meinen", "1115", 6300],
    ["26-298", "2026-11-04", "Hausverwaltung Marschkamp", "1116", 1840],
    ["26-299", "2026-11-05", "Familie Cordes", "1117", 5150],
    ["26-300", "2026-11-10", "Familie Ahrens", "1104", 9800],
    ["26-301", "2026-11-10", "Herr Ohlsen", "1109", 3200],
    ["26-302", "2026-11-13", "Architekturbüro Timmhoff", "1112", 8900],
    ["26-303", "2026-11-17", "Familie Renken", "1120", 7200],
    ["26-304", "2026-11-19", "Praxis Dr. Ellerhoop", "1119", 11900],
  ],

  // Konto: Eingang am, Rechnung. Der Betrag ist immer die volle Rechnung einschließlich Mehrwertsteuer.
  konto: [
    ["2025-10-24", "25-271"], ["2025-10-31", "25-274"], ["2025-11-05", "25-275"], ["2025-11-06", "25-272"],
    ["2025-11-10", "25-277"], ["2025-11-17", "25-278"], ["2025-11-19", "25-279"], ["2025-11-24", "25-281"],
    ["2025-11-25", "25-276"], ["2025-11-26", "25-273"], ["2025-11-28", "25-282"], ["2025-12-02", "25-284"],
    ["2025-12-16", "25-283"], ["2025-12-18", "25-280"],
    ["2026-04-27", "26-112"], ["2026-06-15", "26-131"], ["2026-06-16", "26-140"], ["2026-06-26", "26-163"],
    ["2026-08-12", "26-178"], ["2026-08-13", "26-191"], ["2026-08-21", "26-214"], ["2026-10-05", "26-226"],
    ["2026-10-06", "26-243"], ["2026-10-12", "26-281"], ["2026-10-22", "26-288"], ["2026-10-30", "26-292"],
    ["2026-11-04", "26-293"], ["2026-11-09", "26-296"], ["2026-11-10", "26-279"], ["2026-11-11", "26-289"],
    ["2026-11-12", "26-295"], ["2026-11-16", "26-297"], ["2026-11-17", "26-299"], ["2026-11-18", "26-301"],
    ["2026-11-19", "26-294"], ["2026-11-20", "26-300"],
  ],

  // Auftragsliste: Nummer, Kunde, was, Summe netto, geplante Stunden, angenommen am, zugesagt für, fertig am, Nachtrag [am, netto]
  auftraege: [
    ["1104", "Familie Ahrens", "Küche", 24300, 150, "2026-08-24", "2026-10-23", "2026-10-22"],
    ["1109", "Herr Ohlsen", "Gartentor", 3200, 26, "2026-09-07", "2026-10-30", "2026-10-27"],
    ["1112", "Architekturbüro Timmhoff", "Regalwand", 7600, 48, "2026-09-21", "2026-11-13", "2026-11-12", ["2026-11-11", 1300]],
    ["1113", "Kindergarten Moorfrösche", "Garderoben", 9600, 70, "2026-09-14", "2026-10-23", "2026-10-26"],
    ["1114", "Familie Tietjen", "Wohnzimmerschrank", 14500, 96, "2026-09-10", "2026-10-30", "2026-10-28"],
    ["1115", "Familie Meinen", "Schrank in der Dachschräge", 6300, 44, "2026-09-22", "2026-11-06", "2026-11-02"],
    ["1116", "Hausverwaltung Marschkamp", "Fenster richten", 1840, 14, "2026-10-19", "2026-11-04", "2026-11-03"],
    ["1117", "Familie Cordes", "Innentüren", 5150, 36, "2026-09-28", "2026-11-06", "2026-11-04"],
    ["1118", "Familie Stelljes", "Treppe", 24500, 190, "2026-09-02", "2026-11-20", "2026-11-19"],
    ["1119", "Praxis Dr. Ellerhoop", "Behandlungszimmer", 11900, 110, "2026-09-30", "2026-11-18", "2026-11-17"],
    ["1120", "Familie Renken", "Haustür mit Vordach", 7200, 62, "2026-10-01", "2026-11-13", "2026-11-13"],
    ["1121", "Buchhandlung Siebenschwan", "Regale im Lesecafé", 18900, 160, "2026-10-06", "2026-11-25", null],
    ["1122", "Familie Wessels", "Einbauschrank im Flur", 15600, 130, "2026-10-12", "2026-11-27", null],
    ["1123", "Architekturbüro Timmhoff", "Konferenzraum", 29800, 210, "2026-10-14", "2026-12-04", null],
    ["1124", "Familie Grote", "Küche", 22600, 150, "2026-10-20", "2026-12-18", null],
    ["1125", "Hausverwaltung Marschkamp", "Acht Wohnungstüren", 11200, 90, "2026-10-26", "2026-12-11", null],
    ["1126", "Frau Lührs", "Sideboard", 5400, 40, "2026-11-02", "2026-12-18", null],
    ["1127", "Familie Behrens", "Gartenbank und Tisch", 5900, 45, "2026-11-11", null, null],
    ["1128", "Kindergarten Moorfrösche", "Spielpodest", 10400, 80, "2026-11-18", "2026-12-02", null],
  ],

  // Stundenzettel: Auftrag, Woche ab Montag, Stunden
  stunden: [
    ["1104", "2026-10-05", 90], ["1104", "2026-10-12", 40], ["1104", "2026-10-19", 18],
    ["1113", "2026-10-12", 48], ["1113", "2026-10-19", 24],
    ["1109", "2026-10-19", 18], ["1109", "2026-10-26", 7],
    ["1114", "2026-10-19", 50], ["1114", "2026-10-26", 44],
    ["1115", "2026-10-19", 20], ["1115", "2026-10-26", 24], ["1115", "2026-11-02", 2],
    ["1112", "2026-10-26", 22], ["1112", "2026-11-02", 39], ["1112", "2026-11-09", 9],
    ["1117", "2026-10-26", 20], ["1117", "2026-11-02", 17],
    ["1116", "2026-11-02", 13],
    ["1118", "2026-10-19", 30], ["1118", "2026-10-26", 42], ["1118", "2026-11-02", 45], ["1118", "2026-11-09", 40], ["1118", "2026-11-16", 28],
    ["1119", "2026-11-02", 40], ["1119", "2026-11-09", 60], ["1119", "2026-11-16", 12],
    ["1120", "2026-11-02", 24], ["1120", "2026-11-09", 36],
    ["1121", "2026-11-09", 34], ["1121", "2026-11-16", 70],
    ["1122", "2026-11-16", 70],
  ],

  // Fristen und feste Zahlungen: Tag, was, Betrag (null: nur ein Termin)
  fristen: [
    ["2026-11-10", "Umsatzsteuer und Lohnsteuer", 11500],
    ["2026-11-13", "Rechnung vom Holzhandel", 16500],
    ["2026-11-16", "Leasing für zwei Transporter", 1850],
    ["2026-11-18", "Angebot für die Ferienwohnung läuft ab", null],
    ["2026-11-20", "Rechnung für Beschläge", 6400],
    ["2026-11-26", "Krankenkassen", 11900],
    ["2026-11-27", "Transporter zur Hauptuntersuchung", null],
    ["2026-11-30", "Löhne", 23800],
    ["2026-12-01", "Miete für die Werkstatt", 4100],
    ["2026-12-04", "Rechnung vom Holzhandel", 12300],
    ["2026-12-09", "Prüfung der Absauganlage", null],
    ["2026-12-10", "Umsatzsteuer und Lohnsteuer", 12000],
    ["2026-12-16", "Leasing für zwei Transporter", 1850],
    ["2026-12-18", "Rechnung für Lacke und Beschläge", 5200],
  ],
};
if (typeof module !== "undefined") module.exports = DATEN;
