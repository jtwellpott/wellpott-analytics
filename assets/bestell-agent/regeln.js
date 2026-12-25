// Prüfregeln: normaler Programmcode, keine KI. Eingabe ist das Lese-Ergebnis, Ausgabe ein Auftrag mit offenen Fragen.
const Regeln = (() => {
  const euro = (n) => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  const text = (v) => (v === null || v === undefined ? "" : String(v).trim());
  const zahl = (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    const n = parseFloat(text(v).replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const platt = (v) => text(v).toLowerCase().replace(/straße|strasse|str\./g, "str").replace(/[^a-z0-9äöüß]/g, "");

  const EINHEITEN = { rolle: "Rolle", rollen: "Rolle", karton: "Karton", kartons: "Karton", krt: "Karton", paket: "Paket", pakete: "Paket", box: "Box", boxen: "Box", eimer: "Eimer", kanister: "Kanister", bund: "Bund", bunde: "Bund", stück: "Stück", stk: "Stück", st: "Stück", paar: "Paar" };
  const einheitVon = (v) => {
    const s = text(v).toLowerCase().replace(/[^a-zäöüß]/g, "");
    if (!s || s === "x" || s === "ve") return null;
    return EINHEITEN[s] || text(v);
  };

  const MEHRZAHL = { Rolle: "Rollen", Karton: "Kartons", Paket: "Pakete", Box: "Boxen" };
  const anzahl = (n, e) => `${n.toLocaleString("de-DE")} ${(n !== 1 && MEHRZAHL[e]) || e}`;

  const datum = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(iso));
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  };
  const tag = (d) => d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
  const isoVon = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const werktagNach = (d) => {
    const n = new Date(d);
    do n.setDate(n.getDate() + 1); while (n.getDay() === 0 || n.getDay() === 6);
    return n;
  };

  // Bringt jede Antwort der KI in eine feste Form, damit fehlende oder falsche Felder nichts kaputt machen.
  function saeubern(roh, daten) {
    const kennt = (s) => daten.artikel.some((a) => a.sku === s);
    const r = roh && typeof roh === "object" ? roh : {};
    return {
      kunde: text(r.kunde), bestellnr: text(r.bestellnr), lieferdatum: text(r.lieferdatum), lieferadresse: text(r.lieferadresse),
      positionen: (Array.isArray(r.positionen) ? r.positionen : []).slice(0, 60).map((p) => {
        const sku = text(p && p.sku);
        const weitere = (Array.isArray(p && p.weitere) ? p.weitere : []).map(text).filter((s) => kennt(s) && s !== sku);
        return { original: text(p && p.original), artikelnr: text(p && p.artikelnr), menge: zahl(p && p.menge), einheit: einheitVon(p && p.einheit), preis: zahl(p && p.preis), sku: kennt(sku) ? sku : "", weitere: [...new Set(weitere)] };
      }),
    };
  }

  // wahl: { frageId: Nummer der gewählten Antwort }
  function pruefen(roh, daten, wahl = {}) {
    const l = saeubern(roh, daten);
    const fragen = [];
    const frage = (id, pos, titel, warum, antworten) => {
      const i = wahl[id];
      const gewaehlt = Number.isInteger(i) && antworten[i] ? i : null;
      fragen.push({ id, pos, titel, warum, antworten: antworten.map((a) => a.label), gewaehlt });
      return gewaehlt === null ? null : antworten[gewaehlt];
    };
    const artikel = (sku) => daten.artikel.find((a) => a.sku === sku) || null;
    const heute = datum(daten.heute);
    const hinweise = [];

    const kunde = l.kunde ? daten.kunden.find((k) => platt(l.kunde).includes(platt(k.name)) || platt(k.name).includes(platt(l.kunde))) || null : null;
    if (!kunde) frage("kunde", null, "Kunde nicht im Kundenstamm", l.kunde ? `„${l.kunde}“ ist nicht angelegt.` : "In der Bestellung steht kein erkennbarer Absender.", [{ label: "Als Neukunde vormerken" }]);

    let anlegen = true;
    const doppelt = kunde && l.bestellnr && kunde.letzte.find((b) => platt(b.nr) === platt(l.bestellnr));
    if (doppelt) {
      const a = frage("doppelt", null, "Diese Bestellung gibt es schon", `${l.bestellnr} wurde am ${tag(datum(doppelt.am))} angelegt.`, [{ label: "Nicht noch einmal anlegen", nein: true }, { label: "Trotzdem anlegen" }]);
      if (a && a.nein) anlegen = false;
    }

    let adresse = kunde ? kunde.adresse : l.lieferadresse;
    if (kunde && l.lieferadresse && !platt(l.lieferadresse).includes(platt(kunde.adresse.split(",")[0]))) {
      const a = frage("adresse", null, "Andere Lieferadresse als sonst", `Bestellt nach: ${l.lieferadresse}. Hinterlegt ist: ${kunde.adresse}.`, [{ label: "Einmalig dorthin liefern", v: l.lieferadresse }, { label: "An die hinterlegte Adresse", v: kunde.adresse }]);
      if (a) adresse = a.v;
    }

    let termin = datum(l.lieferdatum);
    const naechster = werktagNach(heute);
    if (!termin) {
      termin = naechster;
      hinweise.push(`Kein Termin genannt, nächster Liefertag eingesetzt: ${tag(naechster)}`);
    } else if (termin < naechster || termin.getDay() === 0 || termin.getDay() === 6) {
      const besser = termin < naechster ? naechster : werktagNach(termin);
      const a = frage("termin", null, "Termin nicht lieferbar", `Gewünscht ist ${tag(termin)}.`, [{ label: `Auf ${tag(besser)} legen`, v: besser }]);
      if (a) termin = a.v;
    }

    const zeilen = l.positionen.map((p, i) => {
      const z = { nr: i + 1, original: p.original, notizen: [], sku: "", name: "", menge: null, einheit: "", preis: null, weg: false };
      let a = artikel(p.artikelnr.toUpperCase());
      if (!a && kunde && kunde.nummern[p.artikelnr]) {
        a = artikel(kunde.nummern[p.artikelnr]);
        z.notizen.push(`Kundennummer ${p.artikelnr} übersetzt`);
      }
      if (!a) {
        const moeglich = [p.sku, ...p.weitere].filter(Boolean).map(artikel);
        if (moeglich.length > 1) {
          const w = frage(`artikel${i}`, i, "Welcher Artikel ist gemeint?", `„${p.original}“ passt auf ${moeglich.length} Artikel.`, moeglich.map((m) => ({ label: m.name, v: m })));
          if (w) a = w.v; else { z.name = "Artikel offen"; z.menge = p.menge; z.einheit = p.einheit || ""; return z; }
        } else if (moeglich.length === 1) {
          a = moeglich[0];
          z.notizen.push("Artikel aus der Beschreibung erkannt");
        }
      }
      if (!a) {
        const w = frage(`fehlt${i}`, i, "Artikel nicht im Artikelstamm", `„${p.original || p.artikelnr}“ gibt es hier nicht.`, [{ label: "Weglassen und beim Kunden nachfragen" }]);
        z.name = "Unbekannter Artikel"; z.menge = p.menge; z.einheit = p.einheit || ""; z.weg = !!w;
        return z;
      }
      Object.assign(z, { sku: a.sku, name: a.name, einheit: a.einheit, menge: p.menge });

      const ueblich = kunde ? kunde.ueblich[a.sku] || null : null;
      if (p.menge === null || p.menge <= 0) {
        const wege = ueblich ? [{ label: `${anzahl(ueblich, a.einheit)}, wie sonst`, v: ueblich }] : [];
        const w = frage(`menge${i}`, i, "Menge fehlt", ueblich ? `Dieser Kunde bestellt sonst ${anzahl(ueblich, a.einheit)}.` : "In der Bestellung steht keine Menge.", [...wege, { label: "Position weglassen", weg: true }]);
        z.menge = w && w.v ? w.v : null; z.weg = !!(w && w.weg);
      } else if (p.einheit && p.einheit !== a.einheit) {
        const teil = a.inhalt[p.einheit];
        if (!teil) {
          const w = frage(`einheit${i}`, i, "Einheit passt nicht", `Bestellt sind ${anzahl(p.menge, p.einheit)}, verkauft wird je ${a.einheit}.`, [{ label: `Als ${anzahl(p.menge, a.einheit)} übernehmen` }, { label: "Position weglassen", weg: true }]);
          z.weg = !!(w && w.weg);
        } else if (p.menge % teil === 0) {
          z.menge = p.menge / teil;
          z.notizen.push(`${anzahl(p.menge, p.einheit)} umgerechnet`);
        } else {
          const auf = Math.ceil(p.menge / teil), ab = Math.floor(p.menge / teil);
          const w = frage(`rund${i}`, i, "Menge geht nicht glatt auf", `Bestellt sind ${anzahl(p.menge, p.einheit)}, in einem ${a.einheit} sind ${teil}.`, [{ label: anzahl(auf, a.einheit), v: auf }, ...(ab ? [{ label: anzahl(ab, a.einheit), v: ab }] : [])]);
          z.menge = w ? w.v : auf;
        }
      }
      if (!z.weg && z.menge && ueblich && z.menge >= ueblich * 5) {
        const m = z.menge;
        const w = frage(`viel${i}`, i, "Ungewöhnlich hohe Menge", `Bestellt sind ${anzahl(m, a.einheit)}, sonst sind es ${ueblich}. Vielleicht ein Schreibfehler, ein kurzer Anruf klärt das.`, [{ label: `${m} stimmt`, v: m }, { label: `${ueblich} waren gemeint`, v: ueblich }]);
        if (w) z.menge = w.v;
      }

      const unser = kunde && kunde.preise[a.sku] ? kunde.preise[a.sku] : a.preis;
      z.preis = unser;
      if (kunde && kunde.preise[a.sku]) z.notizen.push("Kundenpreis");
      const preisProVE = p.preis !== null && p.einheit && p.einheit !== a.einheit && a.inhalt[p.einheit] ? p.preis * a.inhalt[p.einheit] : p.preis;
      if (!z.weg && preisProVE !== null && Math.abs(preisProVE - unser) > 0.005) {
        const w = frage(`preis${i}`, i, "Preis weicht ab", `Der Kunde rechnet mit ${euro(preisProVE)}, aktuell sind es ${euro(unser)}.`, [{ label: `${euro(unser)} berechnen`, v: unser }, { label: `${euro(preisProVE)} gewähren`, v: preisProVE }]);
        if (w) z.preis = w.v;
      }
      return z;
    });
    if (!zeilen.length) frage("leer", null, "Keine Positionen erkannt", "In diesem Text steht keine Bestellung, die sich übernehmen lässt.", [{ label: "Von Hand prüfen", nein: true }]);

    const gueltig = zeilen.filter((z) => !z.weg && z.sku && z.menge);
    return {
      kundeNr: kunde ? kunde.nr : "", kunde: kunde ? kunde.name : l.kunde || "Unbekannt", bestellnr: l.bestellnr, adresse,
      termin: isoVon(termin), terminText: tag(termin), hinweise, zeilen, fragen, anlegen: anlegen && gueltig.length > 0,
      offen: fragen.filter((f) => f.gewaehlt === null).length,
      summe: gueltig.reduce((s, z) => s + Math.round(z.menge * z.preis * 100) / 100, 0),
    };
  }

  // Trennzeichen, Zeilenumbrüche und Formelzeichen dürfen aus einer fremden Bestellung nicht in die Datei durchschlagen.
  const feld = (v) => {
    let s = String(v).replace(/[\r\n]+/g, " ");
    if (/^[=+\-@\t]/.test(s)) s = "'" + s;
    return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const KOPF = ["Kundennr", "Kunde", "Bestellnr", "Liefertermin", "Lieferadresse", "Pos", "Artikelnr", "Bezeichnung", "Menge", "Einheit", "Einzelpreis"];
  function csv(auftraege) {
    const zeilen = [KOPF.join(";")];
    for (const a of auftraege) {
      if (!a.anlegen) continue;
      a.zeilen.filter((z) => !z.weg && z.sku && z.menge).forEach((z, i) => {
        zeilen.push([a.kundeNr, a.kunde, a.bestellnr, a.termin.split("-").reverse().join("."), a.adresse, i + 1, z.sku, z.name, String(z.menge).replace(".", ","), z.einheit, z.preis.toFixed(2).replace(".", ",")].map(feld).join(";"));
      });
    }
    return zeilen.join("\r\n");
  }

  function rechnen(e) {
    const TAGE = 21;
    const stunden = (e.anzahl * e.minuten * TAGE) / 60;
    const gespart = (stunden * e.anteil) / 100;
    const wert = gespart * e.lohn;
    const vorteil = wert - e.preis;
    const jeBestellung = (((e.minuten / 60) * e.anteil) / 100) * e.lohn * TAGE;
    return {
      stunden, gespart, wert, vorteil,
      monate: vorteil > 0 ? e.setup / vorteil : null,
      jahr: vorteil * 12 - e.setup,
      ab: jeBestellung > 0 ? Math.ceil((e.preis + e.setup / 12) / jeBestellung - 1e-9) : null,
    };
  }

  return { pruefen, csv, rechnen, euro, anzahl };
})();
if (typeof module !== "undefined") module.exports = Regeln;
