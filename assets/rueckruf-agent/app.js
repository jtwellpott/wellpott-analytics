// Hörproben und Rechner auf /rueckruf-agent/. Läuft vollständig im Browser, es wird nichts übertragen.
{
  const $ = (id) => document.getElementById(id);
  const el = (tag, attr = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v);
    }
    e.append(...kinder.flat().filter((k) => k !== null && k !== undefined && k !== false));
    return e;
  };

  // ---------- Hörproben ----------
  const SKRIPT = document.currentScript.src; // …/app.js?v=…, die MP3-Dateien liegen im selben Ordner
  const ton = $("ton");
  let anruf = ANRUFE[0];
  let begonnen = false; // Vor dem ersten Abspielen steht die fertige Nachricht da.
  let stand = "";

  const uhr = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function waehle(a, fokus) {
    ton.pause();
    anruf = a; begonnen = false; stand = "";
    ton.src = new URL(a.id + ".mp3" + new URL(SKRIPT).search, SKRIPT);
    $("stelle").max = a.dauer;
    $("anrufe").replaceChildren(...ANRUFE.map((x) => el("button", { type: "button", id: `a-${x.id}`, "aria-pressed": String(x === a), onclick: () => waehle(x, true) }, el("b", {}, x.titel), el("span", {}, x.unter))));
    $("zeilen").replaceChildren(...a.zeilen.map(([wer, von, , text]) => el("li", { class: wer === "A" ? "ki" : "kunde" },
      el("button", { type: "button", onclick: () => springe(von) }, el("small", {}, wer === "A" ? "Rückruf-Agent" : a.anrufer), text))));
    $("zeilen").scrollTop = 0;
    zeige();
    if (fokus) $(`a-${a.id}`).focus({ preventScroll: true });
  }

  function spiele() {
    begonnen = true;
    ton.play().catch(() => { $("uhr").textContent = "Ton lässt sich nicht laden"; });
  }

  function springe(t) {
    begonnen = true;
    ton.currentTime = t;
    spiele();
  }

  function zeige() {
    const t = ton.currentTime || 0, fertig = !begonnen || ton.ended;
    const jetzt = begonnen && !ton.ended ? anruf.zeilen.findLastIndex((z) => t >= z[1] - 0.05) : -1;
    // Eine Angabe ist bekannt, sobald die Zeile zu Ende gesprochen ist, in der sie fällt.
    const bekannt = fertig ? Infinity : anruf.zeilen.filter((z) => t >= z[2] - 0.2).length - 1;
    $("stelle").value = t;
    $("stelle").setAttribute("aria-valuetext", `${uhr(t)} von ${uhr(anruf.dauer)}`);
    $("uhr").textContent = `${uhr(t)} / ${uhr(anruf.dauer)}`;
    const text = ton.paused ? (ton.ended ? "Noch einmal" : begonnen && t > 0 ? "Weiter" : "Anhören") : "Pause";
    if ($("play").textContent !== text) $("play").textContent = text;
    const neu = `${anruf.id} ${jetzt} ${bekannt}`;
    if (neu === stand) return;
    stand = neu;
    [...$("zeilen").children].forEach((li, i) => {
      li.classList.toggle("jetzt", i === jetzt);
      if (i === jetzt && !ton.paused) {
        const k = $("zeilen");
        k.scrollTo({ top: li.offsetTop - k.clientHeight / 3, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
      }
    });
    zeichneHandy(bekannt, fertig);
  }

  function zeichneHandy(bekannt, fertig) {
    const n = anruf.nachricht;
    const angabe = (tag, x, klasse) => x && el(tag, { class: [klasse, bekannt >= x.ab ? "" : "leer"].filter(Boolean).join(" ") || null, "aria-hidden": bekannt >= x.ab ? null : "true" }, x.t);
    $("handy").replaceChildren(
      el("p", { class: "status" }, fertig ? n.weg : "Der Agent schreibt mit …"),
      el("div", { class: `nachricht ${fertig ? n.art : ""}` },
        el("div", { class: "oben" }, el("span", { class: fertig ? "marke" : "marke leer", "aria-hidden": fertig ? null : "true" }, n.marke), el("span", { class: fertig ? null : "leer" }, n.zeit)),
        angabe("h2", n.titel),
        el("p", { class: "wer" }, angabe("b", n.name), angabe("span", n.nummer, "nummer"), angabe("span", n.ort)),
        el("ul", {}, n.punkte.map((p) => angabe("li", p)))));
  }

  $("play").addEventListener("click", () => (ton.paused ? spiele() : ton.pause()));
  $("stelle").addEventListener("input", (e) => { begonnen = true; ton.currentTime = Number(e.target.value); zeige(); });
  for (const art of ["timeupdate", "play", "pause", "ended", "seeked"]) ton.addEventListener(art, zeige);

  // ---------- Rechner ----------
  const FELDER = [
    { id: "anrufe", name: "Verpasste Anrufe pro Woche", tipp: "Steht in der Anrufliste Ihres Telefons", min: 1, max: 60, schieber: true },
    { id: "neu", name: "Davon neue Anfragen (%)", tipp: "Also keine Lieferanten, keine Werbung", min: 5, max: 100, schieber: true },
    { id: "gewinn", name: "Davon zusätzlich gewonnen (%)", tipp: "Aufträge, die sonst woanders gelandet wären", min: 1, max: 100, schieber: true },
    { id: "ertrag", name: "Ertrag je Auftrag (€)", tipp: "Was nach Material und Lohn übrig bleibt", min: 10, max: 100000 },
    { id: "monat", name: "Agent pro Monat (€)", tipp: "Telefondienst und Betreuung, Beispielwert", min: 0, max: 10000 },
    { id: "setup", name: "Einrichtung einmalig (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 100000 },
  ];
  const BASIS = { anrufe: 8, neu: 25, gewinn: 10, ertrag: 250, monat: 100, setup: 300 };
  const BEISPIELE = [["3 pro Woche", 3], ["8 pro Woche", 8], ["20 pro Woche", 20]];
  let werte = { ...BASIS };

  const zahl = (n, stellen = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: stellen });
  const auftraege = (n) => `${zahl(n)} ${n === 1 ? "Auftrag" : "Aufträge"}`;

  function setzeFelder() {
    for (const f of FELDER) for (const p of ["f-", "s-"]) if ($(p + f.id)) $(p + f.id).value = werte[f.id];
  }

  function baueRechner() {
    $("vor").replaceChildren(
      ...BEISPIELE.map(([t, n]) => el("button", { type: "button", onclick: () => { werte.anrufe = n; setzeFelder(); rechne(); } }, t)),
      el("button", { type: "button", class: "text", onclick: () => { werte = { ...BASIS }; setzeFelder(); rechne(); } }, "Zurücksetzen"));
    $("felder").replaceChildren(...FELDER.map((f) => {
      const uebernimm = (e) => {
        const n = parseFloat(e.target.value);
        if (!Number.isFinite(n)) return;
        werte[f.id] = Math.min(f.max, Math.max(f.min, n));
        const anderes = $(e.target.id === `f-${f.id}` ? `s-${f.id}` : `f-${f.id}`);
        if (anderes) anderes.value = werte[f.id];
        rechne();
      };
      return el("div", { class: "feld" }, el("label", { for: `f-${f.id}` }, f.name, el("small", {}, f.tipp)),
        el("input", { type: "number", id: `f-${f.id}`, min: f.min, max: f.max, step: "any", inputmode: "decimal", oninput: uebernimm, onchange: setzeFelder }),
        f.schieber ? el("input", { type: "range", id: `s-${f.id}`, min: f.min, max: f.max, step: 1, "aria-label": f.name, oninput: uebernimm }) : null);
    }));
    setzeFelder();
  }

  function rechne() {
    const r = Rechnung.rechnen(werte);
    const lohnt = r.vorteil > 0;
    $("gross").textContent = auftraege(r.noetig);
    $("urteil").textContent = r.noetig === 0 ? "nötig, weil keine Kosten eingetragen sind."
      : `${r.noetig === 1 ? "muss" : "müssen"} im ersten Jahr dazukommen, damit der Agent sich trägt. ` + (lohnt
        ? `Mit Ihren Werten wären es etwa ${zahl(r.dazu, r.dazu < 10 ? 1 : 0)}. Unterm Strich bleiben rund ${zahl(Math.round(r.vorteil / 10) * 10)} €.`
        : `Mit Ihren Werten wären es nur etwa ${zahl(r.dazu, 1)}. Das rechnet sich nicht.`);
    const max = Math.max(r.kosten, r.ertrag, 1);
    $("balken").replaceChildren(...[["Kosten im ersten Jahr", r.kosten, "kosten"], ["Ertrag aus zusätzlichen Aufträgen", r.ertrag, "ertrag"]].map(([t, v, k]) =>
      el("div", {}, el("span", {}, t), el("b", {}, `${zahl(v)} €`), el("i", { class: k, style: `width:${Math.max(0.5, (v / max) * 100)}%` }))));
    $("rechenweg").textContent = `${zahl(werte.anrufe, 1)} Anrufe × ${Rechnung.WOCHEN} Wochen = ${zahl(r.imJahr)} im Jahr. Davon ${zahl(werte.neu, 1)} % neue Anfragen = ${zahl(r.anfragen, 1)}. Davon ${zahl(werte.gewinn, 1)} % gewonnen = ${zahl(r.dazu, 1)} Aufträge zu je ${zahl(werte.ertrag)} €.`;
  }

  // ---------- Start ----------
  waehle(ANRUFE[0]);
  baueRechner();
  rechne();
}
