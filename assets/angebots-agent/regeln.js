// Rechnet das Angebot aus Nachricht, Preisliste und Antworten zusammen, nach festen Regeln und ohne KI.
// Außerdem die Formel des Kosten-Nutzen-Rechners. Ohne Oberfläche, damit sich beides einzeln prüfen lässt.
const cent = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const Angebot = {
  MWST: 19,

  // Der letzte Wert, der nach Zeile "bekannt" schon gefallen ist.
  stand(verlauf, bekannt) {
    if (!Array.isArray(verlauf)) return verlauf;
    return verlauf.filter(([ab]) => ab <= bekannt).at(-1)?.[1];
  },

  // preise: { id: Zahl oder null }, antworten: { frage: Wert }, mengen: { posten: von Hand geänderte Menge }
  rechnen(nachricht, liste, preise, antworten = {}, mengen = {}, bekannt = Infinity) {
    const zeilen = [];
    for (const p of nachricht.posten) {
      if (p.ab > bekannt) continue;
      const eintrag = liste.find((x) => x.id === (p.preis || p.id));
      const antwort = antworten[p.mengeFrage || p.aufwandFrage];
      if (antwort === "weg") continue;
      const z = { id: p.id, name: p.name || eintrag.name, regel: p.regel, einheit: eintrag?.einheit, mehrzahl: eintrag?.mehrzahl };
      if (p.aufwandFrage) { z.aufwand = antwort === "aufwand"; z.zusatz = z.aufwand ? p.zusatz : null; }
      else {
        z.menge = mengen[p.id] ?? (p.mengeFrage ? antwort : this.stand(p.menge, bekannt));
        z.preis = preise[eintrag.id];
        if (z.menge != null && z.preis != null) z.summe = cent(z.menge * z.preis);
      }
      z.mengeFrage = p.mengeFrage;
      z.fehlt = z.aufwand ? null : !p.aufwandFrage && z.menge == null ? "Menge" : z.preis == null ? "Preis" : null;
      zeilen.push(z);
    }
    const offen = nachricht.fragen.filter((f) => f.ab <= bekannt && (f.preis ? preise[f.preis] == null : antworten[f.id] === undefined));
    const netto = cent(zeilen.reduce((s, z) => s + (z.summe || 0), 0));
    const mwst = cent((netto * this.MWST) / 100);
    const brutto = cent(netto + mwst);
    const prozent = antworten.anzahlung || 0;
    return { zeilen, offen, netto, mwst, brutto, prozent, anzahlung: cent((brutto * prozent) / 100), vollstaendig: zeilen.every((z) => !z.fehlt) };
  },
};

const Rechnung = {
  WOCHEN: 48,
  rechnen(e) {
    const imJahr = e.angebote * this.WOCHEN;
    const stunden = (imJahr * (e.heute - e.kuenftig)) / 60;
    const kosten = e.monat * 12 + e.setup;
    const wert = stunden * e.stunde;
    return { imJahr, stunden, kosten, wert, vorteil: wert - kosten, jeStunde: stunden > 0 ? kosten / stunden : null };
  },
};
if (typeof module !== "undefined") module.exports = { Angebot, Rechnung };
