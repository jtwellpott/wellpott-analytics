// Liest, prüft und verändert die Beispielrechnung. Kennt keine Seite, nur die XML-Datei.
const Rechnung = (() => {
  const RAM = "urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100";
  const RSM = "urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100";
  const UDT = "urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100";
  const RAUM = { ram: RAM, rsm: RSM, udt: UDT };

  // Kleiner Pfad statt XPath: jeder Teil ist ein Nachfahre des vorigen.
  const finde = (ab, pfad) => pfad.split(" ").reduce((k, teil) => {
    const [raum, name] = teil.split(":");
    return k && k.getElementsByTagNameNS(RAUM[raum], name)[0];
  }, ab);
  const wert = (ab, pfad) => (finde(ab, pfad)?.textContent || "").trim();

  const SUMME = "ram:SpecifiedTradeSettlementHeaderMonetarySummation";
  const ORTE = {
    nummer: "rsm:ExchangedDocument ram:ID",
    datum: "rsm:ExchangedDocument ram:IssueDateTime udt:DateTimeString",
    leistung: "ram:ActualDeliverySupplyChainEvent udt:DateTimeString",
    lieferant: "ram:SellerTradeParty ram:Name",
    steuer: "ram:SellerTradeParty ram:SpecifiedTaxRegistration ram:ID",
    betrag: `${SUMME} ram:GrandTotalAmount`,
    faellig: "ram:DueDateDateTime udt:DateTimeString",
    iban: "ram:IBANID",
  };

  const cent = (t) => Math.round(Number(t) * 100);
  const euro = (t) => t === "" ? "" : `${Number(t).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const tag = (t) => t && `${t.slice(6, 8)}.${t.slice(4, 6)}.${t.slice(0, 4)}`;
  const vierer = (t) => t.replace(/(.{4})(?=.)/g, "$1 ");
  const ANZEIGE = { datum: tag, leistung: tag, faellig: tag, betrag: euro, iban: vierer };

  function oeffnen(text) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("Keine lesbare XML-Datei");
    return doc;
  }

  function lesen(doc) {
    const partei = (name) => ({
      name: wert(doc, `ram:${name} ram:Name`),
      strasse: wert(doc, `ram:${name} ram:PostalTradeAddress ram:LineOne`),
      ort: `${wert(doc, `ram:${name} ram:PostcodeCode`)} ${wert(doc, `ram:${name} ram:CityName`)}`,
    });
    const felder = {};
    for (const [id, ort] of Object.entries(ORTE)) {
      const roh = wert(doc, ort);
      felder[id] = { roh, text: ANZEIGE[id] ? ANZEIGE[id](roh) : roh };
    }
    return {
      felder, von: partei("SellerTradeParty"), an: partei("BuyerTradeParty"),
      netto: wert(doc, `${SUMME} ram:TaxBasisTotalAmount`),
      steuerbetrag: wert(doc, `${SUMME} ram:TaxTotalAmount`),
      satz: wert(doc, "ram:ApplicableHeaderTradeSettlement ram:RateApplicablePercent"),
      positionen: [...doc.getElementsByTagNameNS(RAM, "IncludedSupplyChainTradeLineItem")].map((p) => ({
        name: wert(p, "ram:Name"), menge: wert(p, "ram:BilledQuantity"),
        preis: wert(p, "ram:ChargeAmount"), summe: wert(p, "ram:LineTotalAmount"),
      })),
    };
  }

  // Die Zeile aus der Datei, ohne die Namensraum-Angaben, die der Browser beim Ausgeben ergänzt.
  function zeile(doc, id) {
    const k = finde(doc, ORTE[id]);
    return k ? new XMLSerializer().serializeToString(k).replace(/ xmlns:\w+="[^"]*"/g, "") : "";
  }

  function ibanStimmt(iban) {
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
    const ziffern = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (b) => b.charCodeAt(0) - 55);
    return [...ziffern].reduce((rest, z) => (rest * 10 + Number(z)) % 97, 0) === 1;
  }

  // Vier von weit über hundert Regeln. Kürzel wie in EN 16931 (BR-…) und XRechnung (BR-DE-…).
  function pruefen(doc) {
    const r = lesen(doc), f = r.felder;
    const soll = cent(r.netto) + cent(r.steuerbetrag);
    const rechnung = `${euro(r.netto)} plus ${euro(r.steuerbetrag)} Steuer`;
    return [
      { id: "nummer", kuerzel: "BR-02", ok: f.nummer.roh !== "", name: "Rechnungsnummer",
        gut: "Vorhanden.", schlecht: "Fehlt. Ohne Nummer ist die Rechnung nicht vollständig." },
      { id: "steuer", kuerzel: "BR-S-02", ok: f.steuer.roh !== "", name: "Steuernummer oder USt-IdNr.",
        gut: "Vorhanden.", schlecht: "Fehlt. Wer Umsatzsteuer berechnet, muss eine davon angeben." },
      { id: "betrag", kuerzel: "BR-CO-15", ok: cent(f.betrag.roh) === soll, name: "Gesamtbetrag",
        gut: `${rechnung} ergibt ${f.betrag.text}.`,
        schlecht: `${rechnung} ergibt ${euro(soll / 100)}. In der Rechnung stehen ${f.betrag.text}.` },
      { id: "iban", kuerzel: "BR-DE-19", hinweis: true, ok: ibanStimmt(f.iban.roh), name: "IBAN",
        gut: "Die Prüfziffer stimmt.", schlecht: "Die Prüfziffer passt nicht. Meist ist das ein Zahlendreher." },
    ];
  }

  // Baut die gewählten Fehler in eine Kopie der Rechnung ein.
  function verfaelschen(doc, fehler) {
    const neu = doc.cloneNode(true);
    if (fehler.has("nummer")) finde(neu, ORTE.nummer).textContent = "";
    if (fehler.has("steuer")) finde(neu, "ram:SellerTradeParty ram:SpecifiedTaxRegistration").remove();
    if (fehler.has("betrag")) for (const n of ["GrandTotalAmount", "DuePayableAmount"]) {
      const k = finde(neu, `${SUMME} ram:${n}`);
      k.textContent = (Number(k.textContent) + 10).toFixed(2);
    }
    if (fehler.has("iban")) {
      const k = finde(neu, ORTE.iban);
      k.textContent = k.textContent.replace(/(\d)(\d)$/, "$2$1");
    }
    return neu;
  }

  // Vergleicht Getipptes mit der Rechnung und verzeiht dabei Schreibweisen wie 18.1.27 oder 322,49 €.
  function getipptStimmt(id, eingabe, feld) {
    const t = eingabe.trim();
    if (id === "iban") return t.replace(/\s/g, "").toUpperCase() === feld.roh;
    if (id === "betrag") return cent(t.replace(/[€\s]|EUR/gi, "").replace(/\.(?=\d{3})/g, "").replace(",", ".")) === cent(feld.roh);
    if (id === "datum") {
      const m = t.match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{2}|\d{4})$/);
      return !!m && m[3].padStart(4, "20") + m[2].padStart(2, "0") + m[1].padStart(2, "0") === feld.roh;
    }
    return t.toLowerCase().replace(/\s+/g, " ") === feld.roh.toLowerCase();
  }

  return { oeffnen, lesen, zeile, pruefen, verfaelschen, getipptStimmt, euro };
})();
