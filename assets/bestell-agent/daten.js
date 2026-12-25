// Alle Firmen, Personen, Orte, Artikel und Preise sind erfunden.
// "lese" ist das vorbereitete Lese-Ergebnis. Auf der Website läuft keine KI, im Einsatz käme dieser Teil von ihr.
const DATEN = {
  heute: "2027-01-12",
  lieferant: "Fehnkamp Betriebsbedarf",

  // inhalt: andere Einheiten, in denen Kunden bestellen, und wie viele davon in einer Verkaufseinheit stecken
  artikel: [
    { sku: "FB-1010", name: "Nitrilhandschuh blau, Größe M", einheit: "Karton", inhalt: { Box: 10 }, preis: 48.9 },
    { sku: "FB-1011", name: "Nitrilhandschuh blau, Größe L", einheit: "Karton", inhalt: { Box: 10 }, preis: 48.9 },
    { sku: "FB-1012", name: "Nitrilhandschuh blau, Größe XL", einheit: "Karton", inhalt: { Box: 10 }, preis: 48.9 },
    { sku: "FB-1021", name: "Latexhandschuh weiß, Größe L", einheit: "Karton", inhalt: { Box: 10 }, preis: 41.5 },
    { sku: "FB-2005", name: "Müllsack blau, 120 Liter", einheit: "Karton", inhalt: { Rolle: 10 }, preis: 36.8 },
    { sku: "FB-2007", name: "Müllsack schwarz, 240 Liter", einheit: "Karton", inhalt: { Rolle: 10 }, preis: 52.4 },
    { sku: "FB-3001", name: "Putzpapier blau, 2-lagig", einheit: "Paket", inhalt: { Rolle: 2 }, preis: 18.6 },
    { sku: "FB-3004", name: "Papierhandtuch Z-Falz, weiß", einheit: "Karton", inhalt: {}, preis: 29.9 },
    { sku: "FB-4002", name: "Stretchfolie transparent, 23 my", einheit: "Karton", inhalt: { Rolle: 6 }, preis: 47.7 },
    { sku: "FB-4010", name: "Klebeband braun, 50 mm", einheit: "Karton", inhalt: { Rolle: 36 }, preis: 39.6 },
    { sku: "FB-4021", name: "Versandkarton 400 x 300 x 200", einheit: "Bund", inhalt: { Stück: 20 }, preis: 17.8 },
    { sku: "FB-5003", name: "Schutzbrille klar", einheit: "Stück", inhalt: {}, preis: 4.2 },
    { sku: "FB-5008", name: "Gehörschutzstöpsel", einheit: "Box", inhalt: { Paar: 200 }, preis: 21.9 },
    { sku: "FB-6001", name: "Universalreiniger, 10 Liter", einheit: "Kanister", inhalt: {}, preis: 16.4 },
    { sku: "FB-6004", name: "Handwaschpaste, 10 Liter", einheit: "Eimer", inhalt: {}, preis: 27.5 },
  ],

  // ueblich: normale Bestellmenge in Verkaufseinheiten; nummern: Artikelnummern des Kunden
  kunden: [
    { nr: "20114", name: "Tischlerei Spanholt", adresse: "Ahornweg 12, Osterfehn", ueblich: { "FB-3001": 4, "FB-5003": 10, "FB-4010": 2 }, nummern: {}, preise: {}, letzte: [{ nr: "4500-26", am: "2026-12-08" }] },
    { nr: "20231", name: "Gasthof Zum Deichschaf", adresse: "Dorfstraße 3, Hollerdamm", ueblich: { "FB-2005": 2, "FB-1011": 3, "FB-1021": 3, "FB-3004": 5 }, nummern: {}, preise: {}, letzte: [] },
    { nr: "20307", name: "Metallbau Rensing", adresse: "Industriering 21, Nordwede", ueblich: { "FB-1012": 6, "FB-5008": 2, "FB-6004": 4 }, nummern: { "700-118": "FB-1012", "700-204": "FB-5008", "700-311": "FB-6004" }, preise: { "FB-1012": 45.9 }, letzte: [{ nr: "27-0041", am: "2027-01-05" }] },
    { nr: "20355", name: "Autohaus Wiebentau", adresse: "Lange Chaussee 88, Osterfehn", ueblich: { "FB-3001": 6, "FB-6004": 2, "FB-1010": 3 }, nummern: {}, preise: {}, letzte: [] },
    { nr: "20402", name: "Druckerei Kolkwitz", adresse: "Am Bahndamm 5, Hollerdamm", ueblich: { "FB-4002": 4, "FB-4021": 10 }, nummern: {}, preise: {}, letzte: [{ nr: "DK-2027-008", am: "2027-01-08" }] },
  ],

  bestellungen: [
    {
      id: "rensing", von: "Metallbau Rensing", art: "PDF", betreff: "Bestellung 27-0093",
      pdf: {
        kopf: "Metallbau Rensing", zeile: "Industriering 21, Nordwede", nr: "27-0093", datum: "11.01.2027",
        termin: "Freitag, 15.01.2027", adresse: "Baustelle Hafenhalle 4, Speicherstraße 40, Nordwede",
        spalten: ["Unsere Nr.", "Bezeichnung", "Menge", "Preis"],
        zeilen: [
          ["700-118", "Handschuh Nitril XL", "6 Karton", "45,90"],
          ["700-204", "Gehörschutzstöpsel", "2 Box", "19,50"],
          ["700-311", "Handwaschpaste 10\u00a0l", "4 Eimer", "27,50"],
        ],
        fuss: "Bitte Auftragsbestätigung an den Einkauf. Preise netto in Euro je Einheit.",
      },
      lese: {
        kunde: "Metallbau Rensing", bestellnr: "27-0093", lieferdatum: "2027-01-15",
        lieferadresse: "Baustelle Hafenhalle 4, Speicherstraße 40, Nordwede",
        positionen: [
          { original: "700-118 Handschuh Nitril XL", artikelnr: "700-118", menge: 6, einheit: "Karton", preis: 45.9, sku: "FB-1012", weitere: [] },
          { original: "700-204 Gehörschutzstöpsel", artikelnr: "700-204", menge: 2, einheit: "Box", preis: 19.5, sku: "FB-5008", weitere: [] },
          { original: "700-311 Handwaschpaste 10 l", artikelnr: "700-311", menge: 4, einheit: "Eimer", preis: 27.5, sku: "FB-6004", weitere: [] },
        ],
      },
    },
    {
      id: "deichschaf", von: "Gasthof Zum Deichschaf", art: "Mail", betreff: "Nachschub Küche",
      mail: "Moin zusammen,\n\nwir bräuchten bis Donnerstag wieder was für die Küche:\n\n- 20 Rollen von den blauen Müllsäcken\n- 3 Karton Handschuhe in L\n- und von den Papierhandtüchern nochmal das Gleiche wie letztes Mal\n\nDanke und Gruß aus Hollerdamm\nInga Reents\nGasthof Zum Deichschaf",
      lese: {
        kunde: "Gasthof Zum Deichschaf", bestellnr: null, lieferdatum: "2027-01-14", lieferadresse: null,
        positionen: [
          { original: "20 Rollen von den blauen Müllsäcken", artikelnr: null, menge: 20, einheit: "Rolle", preis: null, sku: "FB-2005", weitere: [] },
          { original: "3 Karton Handschuhe in L", artikelnr: null, menge: 3, einheit: "Karton", preis: null, sku: "FB-1011", weitere: ["FB-1021"] },
          { original: "Papierhandtücher, das Gleiche wie letztes Mal", artikelnr: null, menge: null, einheit: null, preis: null, sku: "FB-3004", weitere: [] },
        ],
      },
    },
    {
      id: "wiebentau", von: "Autohaus Wiebentau", art: "Fax", betreff: "Handschriftlich, 1 Seite", bild: "/assets/bestell-agent/fax.jpg",
      alt: "Handgeschriebenes Fax: Autohaus Wiebentau, 11.1., 60 x Putzpapier blau, 2 Eimer Handwaschpaste, 3 Karton Handschuhe Nitril M, bitte schnell liefern",
      lese: {
        kunde: "Autohaus Wiebentau", bestellnr: null, lieferdatum: null, lieferadresse: null,
        positionen: [
          { original: "60 x Putzpapier blau", artikelnr: null, menge: 60, einheit: null, preis: null, sku: "FB-3001", weitere: [] },
          { original: "2 Eimer Handwaschpaste", artikelnr: null, menge: 2, einheit: "Eimer", preis: null, sku: "FB-6004", weitere: [] },
          { original: "3 Karton Handschuhe Nitril M", artikelnr: null, menge: 3, einheit: "Karton", preis: null, sku: "FB-1010", weitere: [] },
        ],
      },
    },
    {
      id: "spanholt", von: "Tischlerei Spanholt", art: "PDF", betreff: "Bestellung 4500-27",
      pdf: {
        kopf: "Tischlerei Spanholt", zeile: "Ahornweg 12, Osterfehn", nr: "4500-27", datum: "11.01.2027",
        termin: "Freitag, 15.01.2027", adresse: "Ahornweg 12, Osterfehn",
        spalten: ["Art.-Nr.", "Bezeichnung", "Menge", "Preis"],
        zeilen: [
          ["FB-3001", "Putzpapier blau 2-lagig", "4 Paket", "18,60"],
          ["FB-5003", "Schutzbrille klar", "10 Stück", "4,20"],
          ["FB-4010", "Klebeband braun 50 mm", "2 Karton", "39,60"],
        ],
        fuss: "Preise netto in Euro je Einheit.",
      },
      lese: {
        kunde: "Tischlerei Spanholt", bestellnr: "4500-27", lieferdatum: "2027-01-15", lieferadresse: "Ahornweg 12, Osterfehn",
        positionen: [
          { original: "FB-3001 Putzpapier blau 2-lagig", artikelnr: "FB-3001", menge: 4, einheit: "Paket", preis: 18.6, sku: "FB-3001", weitere: [] },
          { original: "FB-5003 Schutzbrille klar", artikelnr: "FB-5003", menge: 10, einheit: "Stück", preis: 4.2, sku: "FB-5003", weitere: [] },
          { original: "FB-4010 Klebeband braun 50 mm", artikelnr: "FB-4010", menge: 2, einheit: "Karton", preis: 39.6, sku: "FB-4010", weitere: [] },
        ],
      },
    },
    {
      id: "kolkwitz", von: "Druckerei Kolkwitz", art: "Mail", betreff: "Bestellung angekommen?",
      mail: "Guten Tag,\n\nist unsere Bestellung DK-2027-008 bei Ihnen angekommen? Wir haben noch keine Bestätigung. Zur Sicherheit hier noch einmal:\n\n4 Karton Stretchfolie transparent\n10 Bund Versandkarton 400 x 300 x 200\n\nLiefertermin bitte Montag, 18.01.\n\nViele Grüße\nOle Kolkwitz\nDruckerei Kolkwitz",
      lese: {
        kunde: "Druckerei Kolkwitz", bestellnr: "DK-2027-008", lieferdatum: "2027-01-18", lieferadresse: null,
        positionen: [
          { original: "4 Karton Stretchfolie transparent", artikelnr: null, menge: 4, einheit: "Karton", preis: null, sku: "FB-4002", weitere: [] },
          { original: "10 Bund Versandkarton 400 x 300 x 200", artikelnr: null, menge: 10, einheit: "Bund", preis: null, sku: "FB-4021", weitere: [] },
        ],
      },
    },
  ],
};
if (typeof module !== "undefined") module.exports = DATEN;
