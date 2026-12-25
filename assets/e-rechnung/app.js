// Demo auf /e-rechnung/. Läuft vollständig im Browser, Eingaben werden nicht übertragen.
{
  const $ = (id) => document.getElementById(id);
  // Baut Elemente nur mit Text, nie mit Markup: Rechnungen wären im Einsatz fremder Inhalt.
  const el = (tag, attr = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, "");
      else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v);
    }
    e.append(...kinder.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
    return e;
  };

  const NAMEN = {
    lieferant: "Lieferant", nummer: "Rechnungsnummer", datum: "Rechnungsdatum", leistung: "Leistungsdatum",
    steuer: "USt-IdNr.", betrag: "Gesamtbetrag", faellig: "Fällig am", iban: "IBAN",
  };
  const MASKE = ["lieferant", "nummer", "datum", "betrag", "iban"];
  const SCHRITTE = [
    ["tippen", "Normales PDF", "Abtippen"],
    ["lesen", "E-Rechnung", "Einlesen lassen"],
    ["datei", "Blick in die Datei", "Was die Software sieht"],
    ["pruefen", "Prüfung", "Fehler einbauen"],
  ];
  const FEHLER = [
    ["nummer", "Rechnungsnummer vergessen"], ["steuer", "USt-IdNr. vergessen"],
    ["betrag", "Falsch zusammengerechnet"], ["iban", "Zahlendreher in der IBAN"],
  ];
  const ANGENOMMEN = 60; // Sekunden je Rechnung, wenn niemand selbst getippt hat
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const z = { schritt: "tippen", software: false, getippt: {}, start: 0, dauer: 0, fertig: false, gelesen: null, monat: 60, feld: "nummer", fehler: new Set() };
  let text = "", doc = null, uhr = 0;

  const zeit = (s) => s === 1 ? "1 Sekunde" : s < 60 ? `${s} Sekunden` : `${Math.floor(s / 60)} Min. ${s % 60} Sek.`;
  const falsche = () => MASKE.filter((id) => !Rechnung.getipptStimmt(id, z.getippt[id] || "", Rechnung.lesen(doc).felder[id]));

  function gehe(schritt) {
    Object.assign(z, { schritt, software: false });
    zeichne();
    $("tafel").querySelector("h2").focus({ preventScroll: true });
    $("schritte").scrollLeft = $("schritte").querySelector("[aria-current]").offsetLeft - $("schritte").offsetLeft - 10;
    const oben = $("demo").getBoundingClientRect().top;
    if (oben < -40) $("demo").scrollIntoView({ behavior: ruhig ? "auto" : "smooth" });
  }

  function zeichneSchritte() {
    const stand = {
      tippen: z.fertig && zeit(z.dauer),
      lesen: z.gelesen && "Eingelesen",
    };
    $("schritte").replaceChildren(...SCHRITTE.map(([id, name, was], i) =>
      el("button", { "aria-current": z.schritt === id ? "step" : false, onclick: () => gehe(id) },
        el("i", {}, String(i + 1)), el("b", {}, name), el("span", {}, was), stand[id] && el("span", { class: "st gut" }, stand[id]))));
  }

  function zeichneRechnung() {
    const pruefung = z.schritt === "pruefen";
    const d = pruefung ? Rechnung.verfaelschen(doc, z.fehler) : doc;
    const r = Rechnung.lesen(d);
    const schlecht = new Set(pruefung ? Rechnung.pruefen(d).filter((p) => !p.ok).map((p) => p.id) : []);
    const t = (s) => el("span", { class: "z" }, s);
    const f = (id, davor = "") => el("span", {
      class: `z f${schlecht.has(id) ? " rot" : ""}${z.schritt === "datei" && z.feld === id ? " an" : ""}`, "data-n": NAMEN[id],
      onclick: () => { if (z.schritt === "datei") { z.feld = id; zeichne(); } },
    }, r.felder[id].text ? davor + r.felder[id].text : "fehlt");
    const art = z.schritt === "datei" || (z.software && z.schritt === "lesen") ? " sehend" : z.software ? " blind" : "";

    const papier = el("div", { class: `papier${art}` },
      el("div", { class: "bk" }, f("lieferant")), t(`${r.von.strasse}, ${r.von.ort}`),
      el("p", {}, t(r.an.name), el("br"), t(r.an.strasse), el("br"), t(r.an.ort)),
      el("h3", {}, t("Rechnung "), f("nummer")),
      el("dl", {}, ["datum", "leistung", "steuer"].map((id) => [el("dt", {}, t(NAMEN[id])), el("dd", {}, f(id))])),
      el("table", {}, el("thead", {}, el("tr", {}, ["Leistung", "Menge", "Betrag"].map((s) => el("th", {}, t(s))))),
        el("tbody", {}, r.positionen.map((p) => el("tr", {}, el("td", {}, t(p.name.replace(/ (?=mm$)/, "\u00a0"))), el("td", {}, t(p.menge)), el("td", {}, t(Rechnung.euro(p.summe))))))),
      el("dl", { class: "summe" }, el("dt", {}, t("Netto")), el("dd", {}, t(Rechnung.euro(r.netto))),
        el("dt", {}, t(`Umsatzsteuer ${r.satz} %`)), el("dd", {}, t(Rechnung.euro(r.steuerbetrag))),
        el("dt", { class: "ges" }, t("Gesamt")), el("dd", { class: "ges" }, f("betrag"))),
      el("p", {}, t("Zahlbar ohne Abzug bis "), f("faellig"), el("br"), t("IBAN "), f("iban")));

    const umschalter = (z.schritt === "tippen" || z.schritt === "lesen") && el("div", { class: "sicht", role: "group", "aria-label": "Ansicht der Rechnung" },
      [["Ihre Sicht", false], ["Sicht der Software", true]].map(([name, wahl]) =>
        el("button", { "aria-pressed": String(z.software === wahl), onclick: () => { z.software = wahl; zeichneRechnung(); $("blatt").querySelector("[aria-pressed=true]").focus(); } }, name)));
    const satz = z.software && el("p", { class: "satz", role: "status" }, z.schritt === "tippen"
      ? "Für die Software ist das kaum mehr als ein Bild. Welche Zahl der Betrag ist, steht nirgends. Texterkennung kann es nur schätzen."
      : "Jetzt hat jede Angabe einen Namen. Die Software muss nichts mehr schätzen.");
    $("blatt").replaceChildren(...[umschalter, papier, satz].filter(Boolean));
  }

  const kopf = (titel, satz) => el("div", { class: "stand" }, el("h2", { tabindex: "-1" }, titel), el("p", {}, satz));

  function maske(werte, { fest, fehler = [] }) {
    const soll = Rechnung.lesen(doc).felder;
    return MASKE.map((id) => el("div", { class: `mf${fehler.includes(id) ? " rot" : ""}` },
      el("label", { for: `m-${id}` }, NAMEN[id]),
      el("input", {
        id: `m-${id}`, value: werte[id] || "", readonly: fest, autocomplete: "off", autocapitalize: "off", spellcheck: "false",
        inputmode: id === "betrag" ? "decimal" : null, "aria-describedby": fehler.includes(id) ? `h-${id}` : null,
        oninput: (ev) => { z.getippt[id] = ev.target.value; starten(); },
      }),
      fehler.includes(id) && el("small", { id: `h-${id}` }, `Auf der Rechnung steht: ${soll[id].text}`)));
  }

  // Auf dem Handy liegt die Überschrift nach dem Tippen oft über dem sichtbaren Bereich.
  function zeigeErgebnis() {
    const h = $("tafel").querySelector("h2");
    h.focus({ preventScroll: true });
    h.scrollIntoView({ block: "nearest", behavior: ruhig ? "auto" : "smooth" });
  }

  function starten() {
    if (z.start) return;
    z.start = performance.now();
    uhr = setInterval(() => { const u = $("uhr"); if (u) u.textContent = zeit(Math.round((performance.now() - z.start) / 1000)); }, 250);
  }

  function fertig() {
    clearInterval(uhr);
    z.dauer = Math.max(1, Math.round((performance.now() - z.start) / 1000));
    z.fertig = true;
    zeichne();
    zeigeErgebnis();
  }

  function nochmal() {
    clearInterval(uhr);
    Object.assign(z, { getippt: {}, start: 0, dauer: 0, fertig: false });
    zeichne();
    $("m-lieferant").focus();
  }

  function tafelTippen() {
    if (z.fertig) {
      const f = falsche();
      return [
        kopf(`${zeit(z.dauer)}, ${f.length === 0 ? "kein Fehler" : f.length === 1 ? "ein Fehler" : `${f.length} Fehler`}`,
          f.length ? "Im Alltag fällt so etwas manchmal erst auf, wenn die Mahnung kommt." : "Sauber getippt. Und das war nur eine Rechnung mit fünf Angaben."),
        maske(z.getippt, { fest: true, fehler: f }),
        el("div", { class: "knoepfe" }, el("button", { class: "haupt", onclick: () => gehe("lesen") }, "Dieselbe Rechnung als E-Rechnung"), el("button", { class: "text", onclick: nochmal }, "Noch einmal")),
      ];
    }
    return [
      kopf("Tippen Sie die Rechnung ab", "Sie kam als normales PDF per Mail. Ihre Buchhaltung braucht daraus fünf Angaben."),
      el("form", { onsubmit: (ev) => { ev.preventDefault(); if (z.start) fertig(); else $("m-lieferant").focus(); } },
        maske(z.getippt, {}),
        el("div", { class: "knoepfe" }, el("button", { class: "haupt" }, "Fertig"), el("button", { type: "button", class: "text", onclick: () => gehe("lesen") }, "Überspringen"),
          el("span", { id: "uhr", class: "uhr" }, z.start ? "" : "Die Zeit läuft ab dem ersten Zeichen"))),
    ];
  }

  function einlesen() {
    const los = performance.now();
    const neu = Rechnung.oeffnen(text);
    const r = Rechnung.lesen(neu);
    z.gelesen = { ms: performance.now() - los, felder: r.felder, positionen: r.positionen.length };
    zeichne();
    zeigeErgebnis();
    if (!ruhig) MASKE.forEach((id, i) => $(`m-${id}`).animate([{ clipPath: "inset(0 100% 0 0)", background: "#fff3d6" }, { clipPath: "inset(0)", background: "#fff3d6", offset: .5 }, {}], { duration: 700, delay: i * 130, fill: "backwards", easing: "ease-out" }));
  }

  function ersparnis() {
    const s = z.fertig ? z.dauer : ANGENOMMEN;
    const min = Math.round(s * z.monat / 60);
    const dauer = min < 2 ? "Eine Minute" : min < 90 ? `${min} Minuten` : `${(min / 60).toLocaleString("de-DE", { maximumFractionDigits: 1 })} Stunden`;
    return [el("b", {}, dauer), ` Tippen im Monat sparen Sie, gerechnet mit ${z.fertig ? "Ihrer Zeit" : "angenommenen 60 Sekunden"} je Rechnung. Suchen und Korrigieren kommt dazu.`];
  }

  function tafelLesen() {
    const g = z.gelesen;
    if (!g) return [
      kopf("Lassen Sie die Rechnung einlesen", "Dieselbe Rechnung, diesmal als E-Rechnung. Die Angaben stecken lesbar in der Datei."),
      el("div", { class: "knoepfe" }, el("button", { class: "haupt", onclick: einlesen }, "Datei einlesen")),
      maske({}, { fest: true }),
    ];
    const werte = Object.fromEntries(MASKE.map((id) => [id, g.felder[id].text]));
    const satz = el("p", { class: "spar", "aria-live": "polite" }, ersparnis());
    return [
      kopf("Eingelesen, nichts getippt", `Ihr Browser hat dafür ${g.ms < 1 ? "weniger als eine Millisekunde" : g.ms < 1.5 ? "eine Millisekunde" : `${Math.round(g.ms)} Millisekunden`} gebraucht. Freigeben und bezahlen bleibt bei Ihnen.`),
      maske(werte, { fest: true }),
      el("div", { class: "monat" }, el("label", { for: "monat" }, "Rechnungen im Monat"), el("output", { id: "mzahl", for: "monat" }, String(z.monat)),
        el("input", { id: "monat", type: "range", min: 10, max: 300, step: 10, value: z.monat, oninput: (ev) => { z.monat = Number(ev.target.value); $("mzahl").textContent = z.monat; satz.replaceChildren(...ersparnis()); } }), satz),
      el("div", { class: "knoepfe" }, el("button", { onclick: () => gehe("datei") }, "Wie geht das? Blick in die Datei")),
    ];
  }

  function tafelDatei() {
    const r = Rechnung.lesen(doc);
    return [
      kopf("Jede Angabe hat ein Etikett", "Das ist der ganze Trick. Wählen Sie eine Angabe, dann sehen Sie die Zeile aus der Datei. Lesen muss das nur die Software."),
      el("ul", { class: "etiketten" }, Object.keys(NAMEN).map((id) => {
        const an = z.feld === id;
        return el("li", {}, el("button", { "aria-expanded": String(an), onclick: () => { z.feld = id; zeichne(); $("tafel").querySelector("[aria-expanded=true]").focus({ preventScroll: true }); } }, el("span", {}, NAMEN[id]), el("b", {}, r.felder[id].text)),
          an && el("code", {}, Rechnung.zeile(doc, id)));
      })),
      el("details", {}, el("summary", {}, "Ganze Datei ansehen"), el("pre", { tabindex: "0", "aria-label": "Inhalt der XML-Datei" }, text)),
    ];
  }

  function tafelPruefen() {
    const p = Rechnung.pruefen(Rechnung.verfaelschen(doc, z.fehler));
    const hart = p.filter((x) => !x.ok && !x.hinweis).length, weich = p.some((x) => !x.ok && x.hinweis);
    const urteil = hart ? "Durchgefallen" : weich ? "Bestanden, mit einem Hinweis" : "Bestanden";
    return [
      kopf("Bauen Sie einen Fehler ein", "Eine E-Rechnung lässt sich prüfen, bevor sie rausgeht. Bei Papier und normalem PDF fällt ein Fehler oft erst dem Kunden auf."),
      el("fieldset", { class: "fehler" }, el("legend", {}, "Was soll schiefgehen?"), FEHLER.map(([id, name]) => el("label", {},
        el("input", { type: "checkbox", id: `x-${id}`, checked: z.fehler.has(id), onchange: (ev) => { z.fehler[ev.target.checked ? "add" : "delete"](id); zeichne(); $(`x-${id}`).focus(); } }), name))),
      el("div", { class: `urteil-r${hart ? " rot" : weich ? " gelb" : ""}`, role: "status" }, urteil),
      el("ul", { class: "regeln" }, p.map((x) => el("li", { class: x.ok ? "ok" : x.hinweis ? "gelb" : "rot" }, el("b", {}, x.name), el("span", {}, x.ok ? x.gut : x.schlecht), el("small", {}, `Regel ${x.kuerzel}`)))),
    ];
  }

  const TAFELN = { tippen: tafelTippen, lesen: tafelLesen, datei: tafelDatei, pruefen: tafelPruefen };

  function zeichne() {
    $("tisch").dataset.schritt = z.schritt;
    zeichneSchritte();
    zeichneRechnung();
    $("tafel").replaceChildren(...TAFELN[z.schritt]().flat());
  }

  fetch($("demo").dataset.datei).then((a) => { if (!a.ok) throw new Error(a.status); return a.text(); }).then((t) => {
    text = t;
    doc = Rechnung.oeffnen(t);
    zeichne();
  }).catch(() => $("tafel").replaceChildren(el("p", { class: "meldung" }, "Die Beispielrechnung ließ sich nicht laden. Bitte laden Sie die Seite neu.")));
}
