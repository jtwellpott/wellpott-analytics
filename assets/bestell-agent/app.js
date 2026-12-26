// Demo und Rechner auf /bestell-agent/. Läuft vollständig im Browser, es wird nichts übertragen.
{
  const $ = (id) => document.getElementById(id);
  // Baut Elemente nur mit Text, nie mit Markup: Bestelltexte wären im Einsatz fremder Inhalt.
  const el = (tag, attr = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, "");
      else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v);
    }
    e.append(...kinder.flat().filter((k) => k !== null && k !== undefined && k !== false));
    return e;
  };

  const FELDER = [
    { id: "anzahl", name: "Bestellungen pro Arbeitstag", min: 1, max: 150, schieber: true },
    { id: "minuten", name: "Minuten pro Bestellung", tipp: "Öffnen, abtippen, prüfen, ablegen", min: 1, max: 20, schieber: true },
    { id: "anteil", name: "Davon spart der Agent (%)", tipp: "Zeigt erst der Test, 70 ist angenommen", min: 10, max: 95, schieber: true },
    { id: "lohn", name: "Personalkosten je Stunde (€)", tipp: "Mit Arbeitgeberanteil", min: 15, max: 80, schieber: true },
    { id: "preis", name: "Agent pro Monat (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 10000 },
    { id: "setup", name: "Einrichtung einmalig (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 100000 },
  ];
  const BASIS = { anzahl: 30, minuten: 5, anteil: 70, lohn: 35, preis: 490, setup: 1500 };
  const BEISPIELE = [["10 am Tag", 10], ["30 am Tag", 30], ["60 am Tag", 60]];

  const z = { auf: "rensing", wahl: {}, frei: { spanholt: true }, rechner: { ...BASIS } };

  const alle = DATEN.bestellungen;
  const bestellung = (id) => alle.find((b) => b.id === id);
  const auftrag = (b) => Regeln.pruefen(b.lese, DATEN, z.wahl[b.id] || {});

  function zeichneEingang() {
    $("eingang").replaceChildren(...alle.map((b) => {
      const a = auftrag(b);
      const status = z.frei[b.id] ? el("span", { class: "st gut" }, a.anlegen ? "Freigegeben" : "Erledigt, nicht angelegt") : a.offen ? el("span", { class: "st" }, a.offen === 1 ? "1 Frage offen" : `${a.offen} Fragen offen`) : el("span", { class: "st gut" }, "Bereit zur Freigabe");
      return el("button", { "aria-current": String(b.id === z.auf), onclick: () => { z.auf = b.id; zeichne("#eingang [aria-current=true]"); } }, el("b", {}, b.von), el("span", {}, `${b.art}: ${b.betreff}`), status);
    }));
  }

  function zeichneBeleg(b) {
    let papier;
    if (b.bild) {
      papier = el("div", { class: "papier bild" }, el("img", { src: b.bild, alt: b.alt, width: 760, height: 900 }));
    } else if (b.mail) {
      papier = el("div", { class: "papier" }, el("div", { class: "mk" }, `Von: ${b.von}`, el("br"), `Betreff: ${b.betreff}`), el("pre", {}, b.mail));
    } else {
      const p = b.pdf;
      papier = el("div", { class: "papier" }, el("div", { class: "bk" }, p.kopf), p.zeile, el("h3", {}, `Bestellung ${p.nr}`), `Datum: ${p.datum}`, el("br"), `Liefertermin: ${p.termin}`, el("br"), `Lieferadresse: ${p.adresse}`,
        el("table", {}, el("thead", {}, el("tr", {}, p.spalten.map((s) => el("th", {}, s)))), el("tbody", {}, p.zeilen.map((r) => el("tr", {}, r.map((c) => el("td", {}, c)))))), el("small", {}, p.fuss));
    }
    $("beleg").replaceChildren(papier);
  }

  function zeichneAuftrag(b) {
    const a = auftrag(b);
    const teile = [el("div", { class: "quelle" }, "Vorbereitetes Lese-Ergebnis")];
    const frei = !!z.frei[b.id];
    const titel = frei ? (a.anlegen ? "Freigegeben" : "Erledigt, nicht angelegt") : a.offen ? (a.offen === 1 ? "Eine Frage offen" : `${a.offen} Fragen offen`) : a.fragen.length ? "Alles geklärt" : "Keine Auffälligkeiten";
    teile.push(el("div", { class: "stand" }, el("h2", {}, titel), el("p", {}, [a.kunde, a.kundeNr && `Kunde ${a.kundeNr}`, a.bestellnr && `Bestellung ${a.bestellnr}`].filter(Boolean).join(" · "), el("br"), `Lieferung ${a.terminText}${a.adresse ? ", " + a.adresse : ""}`)));
    for (const f of a.fragen) {
      teile.push(el("div", { class: f.gewaehlt === null ? "frage" : "frage ok" }, el("h3", {}, f.titel), el("p", {}, f.warum),
        el("div", { role: "group", "aria-label": f.titel }, f.antworten.map((t, i) => el("button", { "aria-pressed": String(f.gewaehlt === i), "data-f": `${f.id}-${i}`, onclick: () => {
          const w = { ...(z.wahl[b.id] || {}) };
          if (w[f.id] === i) delete w[f.id]; else w[f.id] = i;
          z.wahl[b.id] = w; delete z.frei[b.id]; zeichne(`[data-f="${f.id}-${i}"]`);
        } }, t)))));
    }
    if (a.zeilen.length) teile.push(el("table", { class: "pos" }, el("tbody", {}, a.zeilen.map((r) => {
      const offen = a.fragen.some((f) => f.pos === r.nr - 1 && f.gewaehlt === null);
      return el("tr", { class: r.weg ? "weg" : null },
        el("td", {}, offen ? el("i", {}, r.name) : r.name, el("small", {}, [r.sku || r.original, ...r.notizen].filter(Boolean).join(" · "))),
        el("td", {}, r.menge ? `${r.menge.toLocaleString("de-DE")} ${r.einheit}` : "?"),
        el("td", {}, r.preis !== null ? Regeln.euro(r.preis) : "–"));
    }))));
    if (a.hinweise.length) teile.push(el("p", { class: "fein", style: "margin:0" }, a.hinweise.join(" ")));
    const tun = frei ? el("button", { id: "frei", onclick: () => { delete z.frei[b.id]; zeichne("#frei"); } }, "Zurücknehmen")
      : el("button", { id: "frei", class: "haupt", disabled: a.offen > 0, onclick: () => { z.frei[b.id] = true; zeichne("#frei"); } }, a.offen ? "Erst Fragen klären" : a.anlegen ? "Auftrag freigeben" : "Ohne Auftrag abschließen");
    teile.push(el("div", { class: "ab" }, el("span", {}, "Summe netto ", el("b", {}, a.anlegen ? Regeln.euro(a.summe) : "–")), tun));
    $("auftrag").replaceChildren(...teile);
  }

  function zeichneImport() {
    const freie = alle.filter((b) => z.frei[b.id]).map(auftrag).filter((a) => a.anlegen && !a.offen);
    const n = freie.reduce((s, a) => s + a.zeilen.filter((r) => !r.weg && r.sku && r.menge).length, 0);
    $("impstand").textContent = freie.length ? `${freie.length === 1 ? "1 freigegebener Auftrag" : `${freie.length} freigegebene Aufträge`} mit ${n} Positionen.` : "Noch kein Auftrag freigegeben.";
    $("csv").textContent = Regeln.csv(freie);
    $("laden").disabled = $("kopie").disabled = !freie.length;
  }

  function zeichne(fokus) {
    const b = bestellung(z.auf);
    zeichneEingang(); zeichneBeleg(b); zeichneAuftrag(b); zeichneImport();
    if (fokus) document.querySelector(fokus)?.focus({ preventScroll: true });
  }

  // ---------- Rechner ----------
  const ganz = (n) => Math.round(n).toLocaleString("de-DE");
  const mitZeichen = (n) => (Math.round(n) < 0 ? "−" : "") + ganz(Math.abs(n)) + " €";

  function baueRechner() {
    $("vor").replaceChildren(...BEISPIELE.map(([t, n]) => el("button", { onclick: () => { z.rechner.anzahl = n; setzeFelder(); rechne(); } }, t)), el("button", { class: "text", onclick: () => { z.rechner = { ...BASIS }; setzeFelder(); rechne(); } }, "Zurücksetzen"));
    $("felder").replaceChildren(...FELDER.map((f) => {
      const uebernimm = (e) => {
        const n = parseFloat(e.target.value);
        if (!Number.isFinite(n)) return;
        z.rechner[f.id] = Math.min(f.max, Math.max(f.min, n));
        const anderes = $(e.target.id === `f-${f.id}` ? `s-${f.id}` : `f-${f.id}`);
        if (anderes) anderes.value = z.rechner[f.id];
        rechne();
      };
      return el("div", { class: "feld" }, el("label", { for: `f-${f.id}` }, f.name, f.tipp ? el("small", {}, f.tipp) : null),
        el("input", { type: "number", id: `f-${f.id}`, min: f.min, max: f.max, step: "any", inputmode: "decimal", oninput: uebernimm, onchange: setzeFelder }),
        f.schieber ? el("input", { type: "range", id: `s-${f.id}`, min: f.min, max: f.max, step: 1, "aria-label": f.name, oninput: uebernimm }) : null);
    }));
    setzeFelder();
  }
  function setzeFelder() {
    for (const f of FELDER) for (const p of ["f-", "s-"]) if ($(p + f.id)) $(p + f.id).value = z.rechner[f.id];
  }

  function rechne() {
    const r = Regeln.rechnen(z.rechner), plus = Math.round(r.vorteil) > 0;
    $("gross").textContent = mitZeichen(r.vorteil);
    $("gross").classList.toggle("minus", !plus || r.monate > 12);
    const ab = r.ab ? `${r.ab === 1 ? "einer Bestellung" : `${ganz(r.ab)} Bestellungen`} am Tag` : "";
    const nach = r.monate !== null ? r.monate.toLocaleString("de-DE", { maximumFractionDigits: 1 }) : "";
    $("urteil").textContent = !plus ? `im Monat. Das rechnet sich nicht. Mit diesen Werten lohnt es sich ab etwa ${ab}.`
      : r.monate > 12 ? `Vorteil im Monat. Die Einrichtung ist aber erst nach ${r.monate > 60 ? "mehr als fünf Jahren" : `${nach} Monaten`} wieder drin. Innerhalb eines Jahres klappt es ab etwa ${ab}.`
      : r.monate > 0 ? `Vorteil im Monat. Die Einrichtung ist nach ${nach} ${nach === "1" ? "Monat" : "Monaten"} wieder drin.` : "Vorteil im Monat.";
    $("weg3").replaceChildren(...[[`${ganz(r.stunden)} Std.`, "Erfassung heute pro Monat"], [`${ganz(r.gespart)} Std.`, "davon werden frei"], [`${ganz(r.wert)} €`, "ist diese Zeit wert"]].map(([a, b]) => el("div", {}, el("b", {}, a), el("span", {}, b))));
    zeichneBild(r);
  }

  function zeichneBild(r = Regeln.rechnen(z.rechner)) {
    const s = $("bild"), W = s.clientWidth, H = 250;
    if (!W) return;
    const ns = (t, a, txt) => { const e = document.createElementNS("http://www.w3.org/2000/svg", t); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return e; };
    const werte = Array.from({ length: 13 }, (_, i) => r.vorteil * i - z.rechner.setup);
    const max = Math.max(0, ...werte), min = Math.min(0, ...werte), spanne = max - min || 1;
    const oben = 26, unten = H - 48, y = (v) => oben + ((max - v) / spanne) * (unten - oben), b = W / 13;
    s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const teile = werte.map((v, i) => ns("rect", { x: i * b + b * 0.12, width: b * 0.76, y: Math.min(y(v), y(0)), height: Math.max(1.5, Math.abs(y(v) - y(0))), rx: 2, fill: v < 0 ? "var(--kran)" : "var(--seegras)" }));
    teile.push(ns("line", { x1: 0, x2: W, y1: y(0), y2: y(0), stroke: "var(--tiefsee)", "stroke-width": 1.5 }));
    const ende = werte[12];
    teile.push(ns("text", { x: W, y: ende >= 0 ? y(ende) - 8 : y(ende) + 18, "text-anchor": "end" }, `${mitZeichen(ende)} nach einem Jahr`));
    if (z.rechner.setup > 0 && ende >= 0) teile.push(ns("text", { x: b * 0.12, y: y(-z.rechner.setup) + 18 }, `${mitZeichen(-z.rechner.setup)} Einrichtung`));
    for (const m of [0, 3, 6, 9, 12]) teile.push(ns("text", { class: "l", x: m === 12 ? W : m * b + (m ? b / 2 : b * 0.12), y: H - 6, "text-anchor": m === 12 ? "end" : m ? "middle" : "start" }, m === 0 ? "Start" : W < 420 ? String(m) : `Monat ${m}`));
    s.replaceChildren(...teile);
  }

  // ---------- Start ----------
  $("kopie").addEventListener("click", async () => {
    let t = "Kopiert";
    try { await navigator.clipboard.writeText($("csv").textContent); } catch { t = "Bitte unten markieren"; }
    $("kopie").textContent = t;
    setTimeout(() => { $("kopie").textContent = "Kopieren"; }, 1800);
  });
  $("laden").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob(["\ufeff" + $("csv").textContent], { type: "text/csv;charset=utf-8" }));
    el("a", { href: url, download: "auftraege-import.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  baueRechner();
  zeichne();
  rechne();
  new ResizeObserver(() => zeichneBild()).observe($("bild"));
}
