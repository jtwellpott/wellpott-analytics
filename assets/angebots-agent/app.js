// Demo und Rechner auf /angebots-agent/. Läuft vollständig im Browser, es wird nichts übertragen.
{
  const $ = (id) => document.getElementById(id);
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
  const zahl = (n, stellen = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: stellen });
  const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
  const preisText = (n) => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const uhr = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const datum = (d) => d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const lies = (text, min, max) => {
    const n = parseFloat(String(text).replace(",", "."));
    return Number.isFinite(n) && n >= min ? Math.min(n, max) : null;
  };

  // ---------- Zustand ----------
  const SKRIPT = document.currentScript.src; // …/app.js?v=…, die MP3-Dateien liegen im selben Ordner
  const ton = $("ton");
  const grundpreise = () => Object.fromEntries(PREISLISTE.map((p) => [p.id, p.preis]));
  let preise = grundpreise();
  const eingaben = Object.fromEntries(NACHRICHTEN.map((n) => [n.id, { antworten: {}, mengen: {}, frei: false }]));
  let n = NACHRICHTEN[0];
  let entsteht = false; // true: das Angebot wächst mit dem Ton. false: es steht fertig da.
  let stoppBei = null; // Ende einer einzeln angehörten Stelle
  let stand = "";
  let gezeigt = new Map(); // Posten und Mengen beim letzten Zeichnen, um Neues kurz zu markieren

  const eingabe = () => eingaben[n.id];
  const zeileBei = (t) => n.zeilen.findLastIndex((z) => t >= z[0] - 0.05);
  // Eine Angabe ist bekannt, sobald die Zeile zu Ende gesprochen ist.
  const bekannt = () => (entsteht ? n.zeilen.filter((z) => ton.currentTime >= z[1] - 0.15).length - 1 : Infinity);
  const angebot = () => Angebot.rechnen(n, PREISLISTE, preise, eingabe().antworten, eingabe().mengen, bekannt());

  // Jede Änderung nach der Freigabe nimmt sie zurück: Was rausgeht, soll das sein, was freigegeben wurde.
  function aendere(tun, fokus) {
    tun();
    for (const e of Object.values(eingaben)) e.frei = false;
    zeichne(fokus);
  }

  // ---------- Ton ----------
  function waehle(neu, fokus) {
    ton.pause();
    n = neu; entsteht = false; stoppBei = null; gezeigt = new Map();
    ton.src = new URL(n.id + ".mp3" + new URL(SKRIPT).search, SKRIPT);
    $("stelle").max = n.dauer;
    $("auswahl").replaceChildren(...NACHRICHTEN.map((x) => el("button", { type: "button", id: `n-${x.id}`, "aria-pressed": String(x === n), onclick: () => waehle(x, true) }, el("b", {}, x.titel), el("span", {}, x.unter))));
    for (const id of ["welle-alles", "welle-gespielt"]) $(id).replaceChildren(...n.welle.map((h) => el("i", { style: `height:${h}%` })));
    $("papier").style.minHeight = "";
    stand = "";
    zeige();
    if (fokus) $(`n-${n.id}`).focus({ preventScroll: true });
  }

  function spiele() {
    ton.play().then(takt, () => { $("uhr").textContent = "Ton lässt sich nicht laden"; });
  }

  function hoereStelle(i) {
    entsteht = false;
    stoppBei = n.zeilen[i][1];
    ton.currentTime = n.zeilen[i][0];
    spiele();
    zeige();
  }

  function takt() {
    if (stoppBei !== null && ton.currentTime >= stoppBei) { ton.pause(); stoppBei = null; }
    zeige();
    if (!ton.paused) requestAnimationFrame(takt);
  }

  $("play").addEventListener("click", () => {
    if (!ton.paused) return ton.pause();
    if (!entsteht) {
      ton.currentTime = 0; gezeigt = new Map();
      $("papier").style.minHeight = `${$("papier").offsetHeight}px`; // Das Blatt bleibt gleich groß, während es sich füllt.
    }
    entsteht = true; stoppBei = null;
    spiele();
  });
  $("stelle").addEventListener("input", (e) => { entsteht = true; stoppBei = null; ton.currentTime = Number(e.target.value); zeige(); });
  ton.addEventListener("ended", () => { entsteht = false; stoppBei = null; zeige(); });
  for (const art of ["play", "pause", "seeked"]) ton.addEventListener(art, () => zeige());

  // Läuft bei jedem Bild mit, zeichnet das Angebot aber nur neu, wenn eine Zeile dazugekommen ist.
  function zeige() {
    const t = ton.currentTime || 0;
    const aktiv = entsteht || !ton.paused;
    $("stelle").value = t;
    $("stelle").setAttribute("aria-valuetext", `${uhr(t)} von ${uhr(n.dauer)}`);
    $("welle-gespielt").style.clipPath = `inset(0 ${100 - (aktiv ? Math.min(100, (t / n.dauer) * 100) : 0)}% 0 0)`;
    $("uhr").textContent = `${uhr(aktiv ? t : 0)} / ${uhr(n.dauer)}`;
    const text = !ton.paused ? "Pause" : entsteht && t > 0 ? "Weiter" : "Anhören";
    if ($("play").textContent !== text) $("play").textContent = text;
    const jetzt = aktiv ? zeileBei(t) : -1;
    const neu = `${n.id} ${jetzt} ${bekannt()} ${ton.paused}`;
    if (neu === stand) return;
    zeichne();
  }

  // ---------- Zeichnen ----------
  function zeichne(fokus) {
    const a = angebot(), t = ton.currentTime || 0, bis = bekannt();
    const jetzt = entsteht || !ton.paused ? zeileBei(t) : -1;
    stand = `${n.id} ${jetzt} ${bis} ${ton.paused}`;
    zeichneMitschrift(a, jetzt, bis);
    zeichneFragen(a, bis);
    zeichnePapier(a, bis);
    zeichneFreigabe(a);
    zeichnePreise(a);
    if (fokus) $(fokus)?.focus({ preventScroll: true });
  }

  const hebe = (ids) => document.querySelectorAll("[data-pos]").forEach((e) => e.classList.toggle("an", e.dataset.pos.split(" ").some((p) => ids.includes(p))));
  const zeiger = (ids) => ({ "data-pos": ids.join(" "), onmouseenter: () => hebe(ids), onmouseleave: () => hebe([]), onfocusin: () => hebe(ids), onfocusout: () => hebe([]) });

  function zeichneMitschrift(a, jetzt, bis) {
    $("zeilen").replaceChildren(...n.zeilen.map(([, , text, angabe], i) => {
      const nummern = (angabe.pos || []).map((p) => a.zeilen.findIndex((z) => z.id === p) + 1).filter(Boolean);
      const weg = angabe.weg <= bis;
      const rand = i > bis ? "" : weg ? "korrigiert" : nummern.length ? "Pos. " + (nummern.length > 1 ? `${nummern.slice(0, -1).join(", ")} und ${nummern.at(-1)}` : nummern[0]) : angabe.hinweis || "";
      const klasse = [i === jetzt && "jetzt", weg && "weg", i <= bis && angabe.intern && "intern"].filter(Boolean).join(" ");
      return el("li", { class: klasse || null, ...(nummern.length ? zeiger(angabe.pos) : {}) },
        el("button", { type: "button", id: `z-${i}`, title: "Diese Stelle anhören", onclick: () => { hoereStelle(i); $(`z-${i}`).focus({ preventScroll: true }); } }, el("span", {}, text), el("small", {}, rand)));
    }));
  }

  function zeichneFragen(a, bis) {
    const e = eingabe();
    $("fragen").replaceChildren(...n.fragen.filter((f) => f.ab <= bis).map((f) => {
      const offen = a.offen.includes(f);
      const wert = f.preis ? preise[f.preis] : e.antworten[f.id];
      const knopf = ([w, text]) => el("button", { type: "button", id: `f-${f.id}-${w}`, "aria-pressed": String(wert === w), onclick: () => aendere(() => { e.antworten[f.id] = w; }, `f-${f.id}-${w}`) }, text);
      const feld = f.art === "zahl" && el("form", { novalidate: true, onsubmit: (ev) => {
        ev.preventDefault();
        const w = lies($(`f-${f.id}`).value, 0.01, f.max);
        if (w === null) { $(`f-${f.id}`).focus(); return; }
        aendere(() => { if (f.preis) preise[f.preis] = w; else { e.antworten[f.id] = w; delete e.mengen[f.id]; } }, `f-${f.id}-ok`);
      } },
        el("input", { type: "text", inputmode: "decimal", autocomplete: "off", id: `f-${f.id}`, "aria-label": `${f.titel} ${f.einheit}`, value: typeof wert !== "number" ? "" : f.preis ? preisText(wert) : zahl(wert, 2) }),
        el("span", {}, f.einheit),
        el("button", { type: "submit", id: `f-${f.id}-ok` }, offen || typeof wert !== "number" ? "Übernehmen" : "Ändern"));
      return el("div", { class: `frage ${offen ? "" : "ok"}` }, el("h3", {}, f.titel), el("p", {}, f.text), el("div", {}, feld, (f.knoepfe || []).map(knopf)));
    }));
  }

  function zeichnePapier(a, bis) {
    const [, anrede, einleitung] = n.text.filter(([ab]) => ab <= Math.max(0, bis)).at(-1);
    const kennt = bis >= n.posten[0].ab;
    const e = eingabe(), heute = new Date(), gilt = new Date(heute);
    gilt.setDate(gilt.getDate() + 30);
    const vorher = gezeigt;
    gezeigt = new Map(a.zeilen.map((z) => [z.id, z.menge]));
    const reihen = a.zeilen.map((z, i) => {
      const quelle = n.zeilen.findLastIndex((x) => x[3].pos?.includes(z.id));
      const neu = entsteht && (!vorher.has(z.id) || vorher.get(z.id) !== z.menge);
      const menge = z.menge == null ? null : entsteht || e.frei ? zahl(z.menge, 2)
        : el("input", { type: "text", inputmode: "decimal", autocomplete: "off", id: `m-${z.id}`, "aria-label": `Menge: ${z.name}`, value: zahl(z.menge, 2), onchange: (ev) => {
          const w = lies(ev.target.value, 0, 9999);
          if (w === null) { ev.target.value = zahl(z.menge, 2); return; }
          aendere(() => { if (z.mengeFrage) e.antworten[z.mengeFrage] = w; else e.mengen[z.id] = w; });
        } });
      const rechnung = z.einheit === "pauschal" ? "Pauschale" : menge === null ? null
        : [menge, ` ${z.menge === 1 ? z.einheit : z.mehrzahl || z.einheit}`, z.preis == null ? "" : ` × ${euro(z.preis)}`];
      return el("tr", { class: neu ? "neu" : null, ...zeiger([z.id]) },
        el("td", {}, quelle < 0 ? el("span", {}, String(i + 1)) : el("button", { type: "button", id: `p-${z.id}`, title: "Stelle in der Nachricht anhören", "aria-label": `Position ${i + 1}: Stelle in der Nachricht anhören`, onclick: () => { hoereStelle(quelle); $(`p-${z.id}`)?.focus({ preventScroll: true }); } }, String(i + 1))),
        el("td", {}, z.name, rechnung && el("div", { class: "menge" }, rechnung), z.regel && !e.frei && el("div", { class: "regel" }, z.regel)),
        el("td", {}, z.aufwand ? "nach Aufwand" : z.fehlt ? el("i", {}, `${z.fehlt} fehlt`) : euro(z.summe)));
    });
    const zusatz = a.zeilen.map((z) => z.zusatz).filter(Boolean);
    $("papier").replaceChildren(...[
      el("div", { class: "mk" }, el("div", { class: "bk" }, "Malerbetrieb Tewesbrink"), "Beispielbetrieb, frei erfunden"),
      el("div", { class: "an-wen" }, el("p", {}, kennt ? n.kunde[0] : "\u00a0", el("br"), kennt ? n.kunde[1] : "\u00a0"), el("p", {}, datum(heute))),
      el("h3", {}, "Angebot"),
      kennt && el("p", {}, anrede, el("br"), einleitung),
      el("table", {}, el("tbody", {}, reihen)),
      a.zeilen.length > 0 && el("dl", { class: "summe" },
        el("dt", {}, a.vollstaendig ? "Netto" : "Netto bisher"), el("dd", {}, euro(a.netto)),
        a.vollstaendig && [el("dt", {}, `${Angebot.MWST} % Mehrwertsteuer`), el("dd", {}, euro(a.mwst))],
        el("dt", { class: "ganz" }, zusatz.length ? "Gesamt ohne Gerüst" : "Gesamt"), el("dd", { class: "ganz" }, a.vollstaendig ? euro(a.brutto) : "noch offen")),
      a.vollstaendig && !entsteht && el("p", { class: "schluss" },
        zusatz.map((z) => `${z} `),
        a.prozent ? `Bei Auftrag ${a.prozent} % Anzahlung (${euro(a.anzahlung)}), der Rest nach Abnahme. ` : "Zahlbar innerhalb von 14 Tagen nach Rechnung. ",
        `Dieses Angebot gilt bis zum ${datum(gilt)}.`),
    ].filter(Boolean));
  }

  function zeichneFreigabe(a) {
    const e = eingabe(), offen = a.offen.length;
    const wer = n.kunde[0];
    const status = entsteht ? (ton.paused ? `Angehalten bei ${uhr(ton.currentTime)}` : "Der Agent hört zu und schreibt mit …")
      : e.frei ? "Freigegeben" : offen ? `Entwurf, ${offen === 1 ? "eine Rückfrage" : `${offen} Rückfragen`} offen` : "Entwurf, bereit zur Freigabe";
    if ($("status").textContent !== status) $("status").textContent = status;
    $("papier").classList.toggle("frei", e.frei);
    $("freigabe").replaceChildren(...(entsteht ? [] : e.frei ? [
      el("button", { type: "button", id: "drucken", class: "haupt", onclick: drucke }, "Drucken oder als PDF speichern"),
      el("button", { type: "button", id: "zurueck", onclick: () => { e.frei = false; zeichne("freigeben"); } }, "Weiter bearbeiten"),
      el("p", {}, `Im Einsatz ginge das Angebot jetzt an ${wer}. Hier wird nichts verschickt.`)] : [
      el("button", { type: "button", id: "freigeben", class: "haupt", disabled: offen > 0, onclick: () => { e.frei = true; zeichne("drucken"); } }, "Angebot freigeben"),
      el("p", {}, offen ? `Geht erst, wenn ${offen === 1 ? "die Rückfrage beantwortet ist" : "die Rückfragen beantwortet sind"}. ` : "", "Mengen können Sie im Angebot ändern. Die Positionsnummern spielen die passende Stelle ab.")]));
  }

  function drucke() {
    const titel = document.title;
    document.title = `Angebot ${n.kunde[0]} (Beispiel)`;
    document.body.classList.add("nur-angebot");
    addEventListener("afterprint", () => { document.title = titel; document.body.classList.remove("nur-angebot"); }, { once: true });
    print();
  }

  function zeichnePreise(a) {
    const zeilen = PREISLISTE.filter((p) => preise[p.id] != null);
    if ($("preise").children.length !== zeilen.length) $("preise").replaceChildren(...zeilen.map((p) => el("div", { class: "preis-zeile" },
      el("label", { for: `l-${p.id}` }, p.name), el("span", {}, `€ ${p.einheit === "pauschal" ? "pauschal" : `je ${p.einheit}`}`),
      el("input", { type: "text", inputmode: "decimal", autocomplete: "off", id: `l-${p.id}`,
        oninput: (ev) => { const w = lies(ev.target.value, 0, 99999); if (w !== null) aendere(() => { preise[p.id] = w; }); },
        onchange: () => zeichnePreise(angebot()) }))));
    for (const p of zeilen) if (document.activeElement !== $(`l-${p.id}`)) $(`l-${p.id}`).value = preisText(preise[p.id]);
    $("gesamt").replaceChildren(`${n.titel}: `, el("b", {}, a.vollstaendig ? euro(a.brutto) : "noch offen"));
  }
  $("preise-zurueck").addEventListener("click", () => aendere(() => { preise = grundpreise(); $("preise").replaceChildren(); }));

  // ---------- Rechner ----------
  const FELDER = [
    { id: "angebote", name: "Angebote pro Woche", tipp: "Auch die, aus denen nichts wird", min: 1, max: 30, schieber: true },
    { id: "heute", name: "Minuten pro Angebot heute", tipp: "Zettel suchen, rechnen, tippen, prüfen", min: 5, max: 240, schieber: true },
    { id: "kuenftig", name: "Minuten mit Agent", tipp: "Einsprechen, Rückfragen, prüfen", min: 1, max: 120, schieber: true },
    { id: "stunde", name: "Wert einer Stunde (€)", tipp: "Was Sie in der Zeit sonst verdienen", min: 1, max: 500 },
    { id: "monat", name: "Agent pro Monat (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 10000 },
    { id: "setup", name: "Einrichtung einmalig (€)", tipp: "Preisliste und Textbausteine, Beispielwert", min: 0, max: 100000 },
  ];
  const BASIS = { angebote: 5, heute: 45, kuenftig: 15, stunde: 50, monat: 80, setup: 600 };
  const BEISPIELE = [["1 pro Woche", 1], ["5 pro Woche", 5], ["12 pro Woche", 12]];
  let werte = { ...BASIS };

  function setzeFelder() {
    for (const f of FELDER) for (const p of ["r-", "s-"]) if ($(p + f.id)) $(p + f.id).value = werte[f.id];
  }

  function baueRechner() {
    $("vor").replaceChildren(
      ...BEISPIELE.map(([t, w]) => el("button", { type: "button", onclick: () => { werte.angebote = w; setzeFelder(); rechne(); } }, t)),
      el("button", { type: "button", class: "text", onclick: () => { werte = { ...BASIS }; setzeFelder(); rechne(); } }, "Zurücksetzen"));
    $("felder").replaceChildren(...FELDER.map((f) => {
      const uebernimm = (e) => {
        const w = parseFloat(e.target.value);
        if (!Number.isFinite(w)) return;
        werte[f.id] = Math.min(f.max, Math.max(f.min, w));
        const anderes = $(e.target.id === `r-${f.id}` ? `s-${f.id}` : `r-${f.id}`);
        if (anderes) anderes.value = werte[f.id];
        rechne();
      };
      return el("div", { class: "feld" }, el("label", { for: `r-${f.id}` }, f.name, el("small", {}, f.tipp)),
        el("input", { type: "number", id: `r-${f.id}`, min: f.min, max: f.max, step: "any", inputmode: "decimal", oninput: uebernimm, onchange: setzeFelder }),
        f.schieber && el("input", { type: "range", id: `s-${f.id}`, min: f.min, max: f.max, step: 1, "aria-label": f.name, oninput: uebernimm }));
    }));
    setzeFelder();
  }

  function rechne() {
    const r = Rechnung.rechnen(werte);
    const spart = r.stunden > 0, rund = (x) => zahl(Math.round(x / 10) * 10);
    $("gross").textContent = spart ? `${zahl(r.stunden)} Stunden` : "Keine Zeit gespart";
    $("gross").classList.toggle("minus", r.vorteil <= 0);
    $("urteil").textContent = !spart ? "Mit diesen Werten dauert es mit dem Agenten genauso lange oder länger."
      : `weniger Büro im ersten Jahr. Jede davon kostet Sie ${zahl(r.jeStunde, r.jeStunde < 10 ? 2 : 0)} €. ` + (r.vorteil > 0
        ? `Wenn Ihnen die Stunde ${zahl(werte.stunde, 2)} € wert ist, bleiben rund ${rund(r.vorteil)} €.`
        : `Wenn Ihnen die Stunde nur ${zahl(werte.stunde, 2)} € wert ist, rechnet sich das nicht.`);
    const wert = Math.max(0, r.wert), max = Math.max(r.kosten, wert, 1);
    $("balken").replaceChildren(...[["Kosten im ersten Jahr", r.kosten, "kosten"], ["Wert der gewonnenen Zeit", wert, "ertrag"]].map(([t, v, k]) =>
      el("div", {}, el("span", {}, t), el("b", {}, `${zahl(v)} €`), el("i", { class: k, style: `width:${Math.max(0.5, (v / max) * 100)}%` }))));
    $("rechenweg").textContent = `${zahl(werte.angebote, 1)} ${werte.angebote === 1 ? "Angebot" : "Angebote"} × ${Rechnung.WOCHEN} Wochen = ${zahl(r.imJahr)} im Jahr, mit je ${zahl(werte.heute - werte.kuenftig, 1)} Minuten weniger. Kosten: 12 × ${zahl(werte.monat, 2)} € und ${zahl(werte.setup, 2)} € Einrichtung.`;
  }

  // ---------- Start ----------
  waehle(NACHRICHTEN[0]);
  baueRechner();
  rechne();
}
