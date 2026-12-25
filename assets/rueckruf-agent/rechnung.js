// Formel des Kosten-Nutzen-Rechners, getrennt von der Oberfläche, damit sie sich ohne Browser prüfen lässt.
const Rechnung = {
  WOCHEN: 48,
  rechnen(e) {
    const imJahr = e.anrufe * this.WOCHEN;
    const anfragen = (imJahr * e.neu) / 100;
    const dazu = (anfragen * e.gewinn) / 100;
    const kosten = e.monat * 12 + e.setup;
    const ertrag = dazu * e.ertrag;
    return { imJahr, anfragen, dazu, kosten, ertrag, vorteil: ertrag - kosten, noetig: Math.max(0, Math.ceil(kosten / e.ertrag - 1e-9)) };
  },
};
if (typeof module !== "undefined") module.exports = Rechnung;
