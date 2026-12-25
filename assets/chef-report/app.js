// Oberfläche auf /chef-report/. Läuft vollständig im Browser, es wird nichts übertragen.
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
  const { zahl, euro, kurz, lang, wochentag, mitTag, summe } = Regeln;
  const knapp = (iso) => (iso ? kurz(iso).slice(0, 6) : "–"); // 13.11.

  // ---------- Zustand ----------
  const leer = () => ({ bezahlt: [], berechnet: [], nachgeladen: false });
  let woche = DATEN.montage[0];
  let wahl = leer();
  let offenerWeg = null; // Schlüssel des Satzes, dessen Rechenweg zu sehen ist
  let liste = "rechnungen";
  let meldung = null; // { text, liste, zeile }
  const schmal = matchMedia("(max-width:900px)");

  const schluessel = (x) => x.id + (x.nr ? `-${x.nr}` : "");

  // ---------- Bausteine ----------
  // spalten: [Überschrift, Klasse]; zeilen: { z: [Zellen], art: "hier" | "sum" }
  const tabelle = (spalten, zeilen) => el("table", {},
    el("thead", {}, el("tr", {}, spalten.map(([t, k]) => el("th", { scope: "col", class: k }, t)))),
    el("tbody", {}, zeilen.map((r) => el("tr", { class: r.art }, r.z.map((c, i) => el("td", { class: spalten[i][1] }, c))))));
  const mit = (text, zusatz) => [text, el("span", { class: "det" }, zusatz)]; // zweite, kleinere Zeile in einer Zelle

  const satz = (x) => x.satz.map((t, i) => typeof t === "string" ? t
    : el("button", { type: "button", class: "z", id: `z-${schluessel(x)}-${i}`, "aria-expanded": String(offenerWeg === schluessel(x)), onclick: (e) => oeffne(x, e.currentTarget.id) }, t.z));

  function oeffne(x, fokus) {
    const k = schluessel(x);
    offenerWeg = offenerWeg === k ? null : k;
    meldung = null;
    zeichne(fokus);
  }

  function aendere(tun, neu) {
    tun();
    meldung = neu;
    offenerWeg = null;
    if (neu.liste) liste = neu.liste;
    zeichne("ruecknahme");
  }

  // ---------- Montagsseite ----------
  function zeichneBlatt(b) {
    const an = (x, klasse) => `${klasse}${offenerWeg === schluessel(x) ? " an" : ""}`;
    const teile = [
      el("div", { class: "mk" }, el("b", {}, DATEN.betrieb), el("span", {}, `Montag, ${lang(woche.montag)}`)),
      el("h2", {}, b.schlagzeile),
      ...b.dringend.map((d) => el("div", { class: an(d, "punkt"), "data-weg": schluessel(d) }, el("h4", {}, d.titel), el("p", {}, satz(d)), el("p", { class: "rat" }, d.rat))),
      el("h3", {}, "Wo Sie stehen"),
      ...b.lage.map((d) => el("div", { class: an(d, "lage"), "data-weg": schluessel(d) }, el("b", {}, d.titel), el("p", {}, satz(d)))),
      el("h3", {}, "Die nächsten vier Wochen"),
      vierWochen(b),
      ...b.kommt.map((d) => el("div", { class: an(d, "lage"), "data-weg": schluessel(d) }, el("b", {}, d.titel), el("p", {}, satz(d)))),
      b.ruhig.length ? el("h3", {}, "Geprüft und in Ordnung") : null,
      ...b.ruhig.map((d) => el("p", { class: an(d, "ruhig"), "data-weg": schluessel(d) }, satz(d))),
      el("small", {}, b.fuss),
    ].filter(Boolean);
    $("blatt").replaceChildren(...teile);
  }

  // Eine Zeile je Auftrag, darunter das Konto. Alle Zeilen teilen sich die vier Wochen mit je fünf Arbeitstagen.
  function vierWochen(b) {
    const t = b.termine, v = b.vorschau, std = DATEN.kapazitaet * 4, proz = (x) => `${Math.min(100, Math.max(0, x * 100)).toFixed(2)}%`;
    const montag = woche.montag, ende = Regeln.plus(montag, 25), WT = (iso) => `${wochentag(iso).slice(0, 2)} ${knapp(iso)}`;
    const strich = (iso) => (Regeln.tagNr(montag, iso) + 1) / 20;
    const zeile = (x) => {
      const ziel = strich(x.a.zugesagt), von = x.ab / std, bis = x.unklar ? ziel : x.bis / std, ok = x.spaet ? Math.max(von, ziel) : bis;
      const hinweis = x.unklar ? "Rest unklar" : x.spaet ? `erst ${WT(x.ende)}` : null, rechts = Math.max(bis, ziel);
      return el("div", { class: "auf", title: `${x.a.was}, ${x.a.kunde}: zugesagt ${mitTag(x.a.zugesagt)}, ${x.unklar ? "Rest unklar" : `voraussichtlich fertig ${mitTag(x.ende)}`}` },
        el("span", { class: "name" }, x.a.was),
        el("span", { class: "bahn" },
          el("i", { class: x.unklar ? "unklar" : null, style: `left:${proz(von)};width:${proz(ok - von)}` }),
          x.spaet ? el("i", { class: "spaet", style: `left:${proz(ok)};width:${proz(bis - ok)}` }) : null,
          el("u", { style: `left:${proz(ziel)}` }),
          hinweis ? el("em", { style: rechts < 0.65 ? `left:calc(${proz(rechts)} + 8px)` : `right:calc(${proz(1 - Math.min(von, ziel))} + 8px)` }, hinweis) : null));
    };
    const max = v ? Math.max(...v.wochen.map((w) => w.min), 1) : 1;
    const wochen = [0, 1, 2, 3].map((i) => Regeln.kw(Regeln.plus(montag, i * 7)).woche);
    return el("div", { class: "vier", role: "group", "aria-label": "Zugesagte Termine und Kontostand der nächsten vier Wochen. Die Werte stehen in den Sätzen darunter und in ihren Rechenwegen." },
      el("div", { class: "kwz" }, el("span", {}), el("span", {}, wochen.map((w) => el("span", {}, `KW ${w}`)))),
      ...t.zugesagt.filter((x) => x.a.zugesagt <= ende).map(zeile),
      v ? el("div", { class: "kto" }, el("span", { class: "name" }, "Konto", el("small", {}, "tiefster Stand, €")),
        el("span", {}, v.wochen.map((w) => el("span", { class: w.knapp ? "knapp" : null, title: `KW ${w.kw}: tiefster Stand ${euro(w.min)}${w.am ? ` am ${mitTag(w.am)}` : ""}` },
          el("b", {}, zahl(Math.round(w.min / 100) * 100)), el("i", { style: `height:${Math.max(2, (Math.max(0, w.min) / max) * 34).toFixed(1)}px` }))))) : null,
      el("div", { class: "leg" }, el("span", {}, el("i", {}), "offene Arbeit"), el("span", {}, el("u", {}), "zugesagter Termin"), t.spaet.length ? el("span", {}, el("i", { class: "spaet" }), "zu spät") : null));
  }

  // ---------- Listen, wie sie in den Programmen liegen ----------
  const LISTEN = {
    rechnungen: { name: "Rechnungen", zeilen: (s) => s.rechnungen, tab: (s) => tabelle([["Nr.", "n"], ["Datum", "n"], ["Kunde"], ["netto", "r"]],
      [...s.rechnungen].reverse().sort((a, b) => (a.am < b.am ? 1 : a.am > b.am ? -1 : 0)).map((r) => ({ art: r.neu ? "hier" : null, z: [r.nr, kurz(r.am), r.kunde, zahl(r.netto, 2)] }))) },
    konto: { name: "Konto", zeilen: (s) => s.konto, tab: (s) => tabelle([["Eingang", "n"], ["Zweck", "n"], ["Auftraggeber"], ["Betrag", "r"]],
      [...s.konto].reverse().map((k) => ({ art: wahl.bezahlt.includes(k.nr) ? "hier" : null, z: [kurz(k.am), `RE ${k.nr}`, k.kunde, zahl(k.brutto, 2)] }))) },
    auftraege: { name: "Aufträge", zeilen: (s) => s.auftraege, tab: (s) => tabelle([["Auftrag"], ["Summe", "r"], ["Std.", "r"], ["zugesagt", "r"], ["fertig", "r"]],
      s.auftraege.map((a) => ({ z: [mit(`${a.nr} ${a.was}`, a.kunde), zahl(a.wert), zahl(a.plan), a.zugesagt ? knapp(a.zugesagt) : "", a.fertig ? knapp(a.fertig) : ""] }))) },
    stunden: { name: "Stunden", zeilen: (s) => s.stunden, tab: (s) => tabelle([["Woche ab"], ["Auftrag"], ["Stunden", "r"]],
      [...s.stunden].sort((a, b) => (a.ab < b.ab ? 1 : a.ab > b.ab ? -1 : a.auftrag < b.auftrag ? -1 : 1)).map((x) => ({ z: [kurz(x.ab), x.auftrag, zahl(x.std)] }))) },
    fristen: { name: "Fristen", zeilen: (s) => s.fristen, tab: (s) => tabelle([["Tag", "n"], ["Was"], ["Betrag", "r"]],
      s.fristen.map((f) => ({ z: [kurz(f.am), f.was, f.betrag ? zahl(f.betrag, 2) : ""] }))) },
  };

  function zeichneQuellen(b) {
    const q = $("quellen"), kopf = [];
    if (meldung) kopf.push(el("div", { class: "meldung", role: "status" }, el("span", {}, meldung.text), el("button", { type: "button", class: "text", id: "ruecknahme", onclick: () => { wahl = leer(); meldung = null; zeichne(); } }, "Zurücksetzen")));
    q.classList.toggle("fest", !offenerWeg);
    if (offenerWeg && !schmal.matches) return q.replaceChildren(el("div", { class: "weg", id: "weg" }, weg(b)));
    const geaendert = !meldung && (wahl.bezahlt.length || wahl.berechnet.length || wahl.nachgeladen);
    q.replaceChildren(...kopf,
      el("h2", {}, `${zahl(b.zeilen)} Zeilen aus fünf Listen`),
      el("p", {}, schmal.matches ? "Daraus entsteht die Montagsseite oben." : "Daraus entsteht die Montagsseite. Klicken Sie dort auf eine unterstrichene Stelle, dann sehen Sie, woher sie kommt."),
      geaendert ? el("p", {}, el("button", { type: "button", onclick: () => { wahl = leer(); zeichne(); } }, "Meine Änderungen zurücksetzen")) : "",
      el("div", { class: "reiter", role: "group", "aria-label": "Liste auswählen" }, Object.entries(LISTEN).map(([k, l]) =>
        el("button", { type: "button", id: `l-${k}`, "aria-pressed": String(k === liste), onclick: () => { liste = k; zeichne(`l-${k}`); } }, l.name, " ", el("span", {}, zahl(l.zeilen(b.stand).length))))),
      el("div", { class: "rolle", tabindex: "0", role: "region", "aria-label": `Liste ${LISTEN[liste].name}` }, LISTEN[liste].tab(b.stand)));
  }

  // ---------- Rechenwege ----------
  const WEGE = {
    umsatz(b) {
      const u = b.umsatz, jahr = u.jahr;
      return [
        el("h2", {}, "Umsatz der letzten vier Wochen"),
        el("p", {}, "Verglichen werden dieselben Kalenderwochen. Eine einzelne Woche sagt wenig, weil eine große Rechnung alles verschiebt."),
        saeulen(u),
        tabelle([["Woche"], [String(jahr), "r"], [String(jahr - 1), "r"]], [
          ...u.wochen.map((w) => ({ z: [`KW ${w.kw}`, euro(summe(w.jetzt, (r) => r.netto)), euro(summe(w.vorher, (r) => r.netto))] })),
          { art: "sum", z: ["Zusammen", euro(u.a), euro(u.b)] }]),
        u.einzel ? el("p", {}, `Eine Rechnung macht mehr als ein Viertel aus: ${u.einzel.r.kunde}, ${euro(u.einzel.r.netto)}. Deshalb rechnet der Report auch ohne sie: ${u.einzel.wann === "vorher" ? `${euro(u.a)} gegen ${euro(u.b - u.einzel.r.netto)}` : `${euro(u.a - u.einzel.r.netto)} gegen ${euro(u.b)}`}.`) : null,
      ];
    },
    offen(b) {
      const l = [...b.offen].sort((x, y) => y.ueber - x.ueber || (x.faellig < y.faellig ? -1 : 1));
      return [
        el("h2", {}, "Offene Rechnungen"),
        el("p", {}, `Rechnungen, zu denen noch kein Geld auf dem Konto ist. Zahlungsziel sind ${DATEN.zahlungsziel} Tage.`),
        tabelle([["Rechnung"], ["Betrag", "r"]], [
          ...l.map((r) => ({ art: r.ueber ? "hier" : null, z: [mit(`${r.nr} ${r.kunde}`, r.ueber ? `seit ${r.ueber === 1 ? "einem Tag" : `${r.ueber} Tagen`} überfällig` : `fällig am ${kurz(r.faellig)}`), euro(r.brutto)] })),
          { art: "sum", z: ["Zusammen", euro(summe(l, (r) => r.brutto))] }]),
      ];
    },
    vorlauf: (b) => WEGE.termine(b),
    zahler(b, d) {
      const s = b.stand, r = s.rechnungen.find((x) => x.nr === d.nr);
      const frueher = s.rechnungen.filter((x) => x.kunde === d.kunde && x.bezahlt);
      return [
        el("h2", {}, `So zahlt ${d.kunde} sonst`),
        el("p", {}, `Gemeldet wird, wer mehr als ${Regeln.SCHWELLE.zahlung} Tage über seiner üblichen Zeit liegt. Üblich ist der mittlere Wert, dann verschiebt ein Ausreißer nichts.`),
        tabelle([["Rechnung", "n"], ["vom", "n"], ["bezahlt nach", "r"]], [
          ...frueher.map((x) => ({ z: [x.nr, kurz(x.am), `${x.alter} Tagen`] })),
          { art: "hier", z: [r.nr, kurz(r.am), `offen, ${r.alter} Tage`] }]),
        el("div", { class: "knoepfe" }, el("button", { type: "button", class: "haupt", onclick: () => aendere(() => wahl.bezahlt.push(r.nr), { text: `Zahlung über ${euro(r.brutto)} eingetragen. Der Report hat neu gerechnet.`, liste: "konto" }) }, "Zahlung eintragen")),
      ];
    },
    liegt(b, d) {
      return [
        el("h2", {}, "Fertig, aber ohne Rechnung"),
        el("p", {}, `Auftragssumme minus geschriebene Rechnungen, ohne Mehrwertsteuer. Gemeldet wird ab ${Regeln.SCHWELLE.liegt} Tagen.`),
        tabelle([["Auftrag"], ["fertig", "r"], ["fehlt", "r"]], [
          ...d.liegt.map((a) => ({ z: [mit(`${a.was}, ${a.kunde}`, a.berechnet ? `${euro(a.wert)}, davon ${euro(a.berechnet)} berechnet` : "noch nichts berechnet"), kurz(a.fertig), euro(a.wert - a.berechnet)] })),
          { art: "sum", z: ["Zusammen", "", euro(summe(d.liegt, (a) => a.wert - a.berechnet))] }]),
        el("div", { class: "knoepfe" }, d.liegt.map((a) => el("button", { type: "button", class: "haupt", onclick: () => aendere(() => wahl.berechnet.push(a.nr), { text: `Rechnung für ${a.was} geschrieben. Der Report hat neu gerechnet.`, liste: "rechnungen" }) }, `${a.was} abrechnen`))),
      ];
    },
    stunden(b, d) {
      const a = b.stand.auftraege.find((x) => x.nr === d.nr);
      return [
        el("h2", {}, `Stunden für ${a.was}`),
        el("p", {}, `Gemeldet wird ab 10 % über Plan, und zwar solange der Auftrag läuft. Danach lässt sich nichts mehr ändern.`),
        tabelle([["Woche ab"], ["Stunden", "r"]], [
          ...a.wochen.map((w) => ({ z: [kurz(w.ab), zahl(w.stunden)] })),
          { art: "sum", z: ["Gebucht", zahl(a.gebucht)] }, { z: ["Kalkuliert", zahl(a.plan)] }, { art: "hier", z: ["Mehr als geplant", zahl(a.gebucht - a.plan)] }]),
      ];
    },
    konto(b) {
      const bis = b.stand.bis, k = b.stand.kontoBis, tag = (t) => `${wochentag(t)}, ${lang(t)}`;
      return [
        el("h2", {}, "Wie frisch die Listen sind"),
        el("p", {}, "Das prüft der Report zuerst. Fehlt etwas, sagt er es und meldet keine säumigen Kunden."),
        tabelle([["Liste"], ["Stand", "r"]], [["Rechnungen", bis], ["Konto", k], ["Aufträge", bis], ["Stunden", bis], ["Fristen", bis]].map(([n, t]) => ({ art: t < bis ? "hier" : null, z: [n, tag(t)] }))),
        el("div", { class: "knoepfe" }, el("button", { type: "button", class: "haupt", onclick: () => aendere(() => { wahl.nachgeladen = true; }, { text: "Kontodaten sind da. Der Report hat neu gerechnet.", liste: "konto" }) }, "Konto abrufen")),
      ];
    },
    puenktlich(b) {
      const t = b.termine;
      return [
        el("h2", {}, "Rechtzeitig fertig geworden?"),
        el("p", {}, "Alle Aufträge der letzten vier Wochen, für die ein Termin zugesagt war."),
        tabelle([["Auftrag"], ["zugesagt", "r"], ["fertig", "r"]], t.fertig.map((a) => ({ art: a.fertig > a.zugesagt ? "hier" : null, z: [`${a.was}, ${a.kunde}`, knapp(a.zugesagt), knapp(a.fertig)] }))),
      ];
    },
    termine(b) {
      const t = b.termine, ohne = t.plan.some((x) => !x.a.zugesagt);
      return [
        el("h2", {}, "Halten die zugesagten Termine?"),
        el("p", {}, `Der Report plant die offenen Stunden nacheinander ein, den frühesten Termin zuerst. ${DATEN.kapazitaet} Stunden schafft der Betrieb pro Woche, also ${DATEN.kapazitaet / 5} am Tag.`),
        tabelle([["Auftrag"], ["fertig", "r"], ["zugesagt", "r"]], t.plan.map((x) => ({ art: x.spaet || x.unklar ? "hier" : null, z: [
          mit(`${x.a.was}, ${x.a.kunde}`, x.unklar ? `${zahl(x.a.gebucht)} Stunden gebucht, ${zahl(x.a.plan)} geplant, Rest unklar` : `${zahl(x.rest)} Stunden offen, mit den vorigen ${zahl(x.bis)}`), x.unklar ? "?" : knapp(x.ende), knapp(x.a.zugesagt)] }))),
        el("p", {}, `Zusammen ${zahl(b.bestand.std)} Stunden ÷ ${DATEN.kapazitaet} = ${zahl(b.bestand.wochen, 1)} Wochen Arbeit. Unter ${Regeln.SCHWELLE.vorlauf} Wochen meldet er sich.`),
        ohne ? el("p", {}, "Steht kein Termin in der Liste, kann der Report auch keinen prüfen.") : null,
        el("p", {}, "Das ist bewusst einfach. Wer woran arbeitet und wann das Holz kommt, weiß er nicht."),
      ];
    },
    spaet: (b) => WEGE.termine(b),
    fristen(b) {
      const bis = Regeln.plus(woche.montag, 25), l = b.stand.fristen.filter((f) => f.am >= woche.montag && f.am <= bis);
      return [
        el("h2", {}, "Fristen und feste Zahlungen"),
        el("p", {}, "Alles, was in den nächsten vier Wochen an einem bestimmten Tag ansteht."),
        tabelle([["Tag", "n"], ["Was"], ["Betrag", "r"]], l.map((f) => ({ art: f.am < Regeln.plus(woche.montag, 7) ? "hier" : null, z: [knapp(f.am), f.was, f.betrag ? euro(f.betrag) : ""] }))),
      ];
    },
    vorschau(b) {
      const v = b.vorschau;
      if (!v) return WEGE.konto(b);
      return [
        el("h2", {}, "So entsteht die Kontovorschau"),
        el("p", {}, "Eine Rechnung, keine Vorhersage. Jeder Kunde zahlt wie sonst, neue Kunden zum Zahlungsziel. Neue Aufträge und unerwartete Ausgaben fehlen."),
        tabelle([["Was"], ["Betrag", "r"], ["Konto", "r"]], [
          { art: "sum", z: [`Stand ${wochentag(b.stand.bis)}`, "", zahl(Math.round(v.start))] },
          ...v.posten.map((p) => ({ art: p.am === v.tief.am && Math.abs(p.stand - v.tief.stand) < 0.01 ? "hier" : null, z: [[el("span", { class: "tag" }, knapp(p.am)), p.was], `${p.betrag > 0 ? "+" : "−"}${zahl(Math.round(Math.abs(p.betrag)))}`, zahl(Math.round(p.stand))] }))]),
        v.ohne.length ? el("p", {}, `Nicht eingerechnet, weil längst überfällig: ${v.ohne.map((r) => `${r.kunde}, ${euro(r.brutto)}`).join("; ")}.`) : null,
      ];
    },
    normal(b) {
      const l = b.zahler.normal.filter((x) => x.ueblich !== null);
      return [
        el("h2", {}, l.length ? "Überfällig, aber wie immer" : "Alle zahlen wie sonst"),
        el("p", {}, l.length ? "Das Zahlungsziel ist vorbei, trotzdem liegt jeder in seiner üblichen Zeit. Ob Sie das hinnehmen, entscheiden Sie." : "Keine Rechnung liegt deutlich über der üblichen Zeit ihres Kunden."),
        l.length ? tabelle([["Rechnung"], ["Tage alt", "r"], ["üblich", "r"]], l.map(({ r, ueblich }) => ({ z: [`${r.nr} ${r.kunde}`, zahl(r.alter), zahl(ueblich)] }))) : null,
      ];
    },
    abgerechnet(b) {
      const s = b.stand, l = s.auftraege.filter((a) => a.fertig).sort((x, y) => (x.fertig < y.fertig ? 1 : -1)).slice(0, 8);
      return [
        el("h2", {}, "Zuletzt fertig geworden"),
        el("p", {}, `Gemeldet wird, was ${Regeln.SCHWELLE.liegt} Tage nach der Fertigstellung noch nicht abgerechnet ist.`),
        tabelle([["Auftrag"], ["fertig", "r"], ["Rechnung", "r"]], l.map((a) => ({ z: [`${a.was}, ${a.kunde}`, kurz(a.fertig), a.berechnet >= a.wert ? kurz(s.rechnungen.filter((r) => r.auftrag === a.nr).map((r) => r.am).sort().pop()) : "noch offen"] }))),
      ];
    },
    imPlan(b) {
      return [
        el("h2", {}, "Laufende Aufträge"),
        el("p", {}, "Gemeldet wird ab 10 % über Plan."),
        tabelle([["Auftrag"], ["geplant", "r"], ["gebucht", "r"]], b.stand.auftraege.filter((a) => !a.fertig && a.gebucht).map((a) => ({ z: [`${a.was}, ${a.kunde}`, zahl(a.plan), zahl(a.gebucht)] }))),
      ];
    },
  };

  function weg(b) {
    const d = [...b.dringend, ...b.lage, ...b.kommt, ...b.ruhig].find((x) => schluessel(x) === offenerWeg);
    return [el("button", { type: "button", class: "text zurueck", onclick: () => { offenerWeg = null; zeichne(); } }, schmal.matches ? "Schließen" : "Zurück zu den Listen"), ...WEGE[d.id](b, d).filter(Boolean)];
  }

  // Säulen: dieses Jahr und Vorjahr je Kalenderwoche. Die genauen Werte stehen in der Tabelle darunter.
  function saeulen(u) {
    const NS = "http://www.w3.org/2000/svg", B = 440, H = 190, UNTEN = 24, OBEN = 22, FARBE = ["#9db4c3", "#1f5f8b"];
    const s = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; return e; };
    const svg = s("svg", { viewBox: `0 0 ${B} ${H}`, class: "saeulen", role: "img", "aria-label": `Säulendiagramm: Umsatz je Kalenderwoche ${u.jahr} und ${u.jahr - 1}. Die Werte stehen in der Tabelle darunter.` });
    const werte = u.wochen.map((w) => [summe(w.vorher, (r) => r.netto), summe(w.jetzt, (r) => r.netto)]);
    const max = Math.max(...werte.flat()), h = (v) => (v / max) * (H - UNTEN - OBEN), breit = B / 4, b = 24;
    const groesste = werte.findIndex((w) => w.includes(max)), seite = werte[groesste].indexOf(max);
    werte.forEach((paar, i) => {
      const m = i * breit + breit / 2;
      paar.forEach((v, j) => {
        const x = m + (j ? 1 : -b - 1), y = H - UNTEN - h(v), r = Math.min(4, h(v));
        const saeule = s("path", { d: `M${x},${H - UNTEN}V${y + r}q0,${-r} ${r},${-r}h${b - 2 * r}q${r},0 ${r},${r}V${H - UNTEN}Z`, fill: FARBE[j] });
        saeule.append(s("title", {}, `KW ${u.wochen[i].kw} ${j ? u.jahr : u.jahr - 1}: ${euro(v)}`));
        svg.append(saeule);
        if (i === groesste && j === seite) svg.append(s("text", { x: x + b / 2, y: y - 7, "text-anchor": "middle", class: "wert" }, euro(v)));
      });
      svg.append(s("text", { x: m, y: H - 6, "text-anchor": "middle" }, `KW ${u.wochen[i].kw}`));
    });
    svg.append(s("line", { x1: 0, x2: B, y1: H - UNTEN, y2: H - UNTEN, stroke: "#b4c6d2" }));
    const eintrag = (f, t) => el("span", {}, el("i", { style: `background:${f}` }), t);
    return el("div", {}, el("div", { class: "legende" }, eintrag(FARBE[0], String(u.jahr - 1)), eintrag(FARBE[1], String(u.jahr))), svg);
  }

  // ---------- Zeichnen ----------
  function zeichne(fokus) {
    const b = Regeln.bericht(DATEN, woche, wahl);
    $("wochen").replaceChildren(...DATEN.montage.map((w) => el("button", { type: "button", id: `w-${w.id}`, "aria-pressed": String(w === woche), onclick: () => { woche = w; wahl = leer(); offenerWeg = null; meldung = null; liste = "rechnungen"; zeichne(`w-${w.id}`); } }, el("b", {}, lang(w.montag)), el("span", {}, w.unter))));
    zeichneBlatt(b);
    zeichneQuellen(b);
    if (offenerWeg && schmal.matches) $("blatt").querySelector(`[data-weg="${offenerWeg}"]`).after(el("div", { class: "weg", id: "weg" }, weg(b)));
    const ziel = fokus && $(fokus);
    if (ziel) {
      ziel.focus({ preventScroll: true });
      // Auf dem Handy liegt die Meldung unter der Montagsseite. Wichtig ist dort, was sich oben geändert hat.
      if (fokus === "ruecknahme" && schmal.matches) $("blatt").scrollIntoView({ block: "start" });
    }
  }
  schmal.addEventListener("change", () => zeichne());
  $("druck").addEventListener("click", () => window.print());

  // ---------- Rechner ----------
  const FELDER = [
    { id: "stunden", name: "Stunden im Monat für Zahlen", tipp: "Listen ziehen, abgleichen, nachfragen", min: 0, max: 40, schieber: true },
    { id: "lohn", name: "Kosten je Stunde (€)", tipp: "Büro oder Ihre eigene Zeit", min: 15, max: 150, schieber: true },
    { id: "umsatz", name: "Umsatz im Jahr (€)", tipp: "Nur für das Geld auf dem Konto", min: 0, max: 100000000 },
    { id: "tage", name: "Tage, die Geld früher kommt", tipp: "Schneller abgerechnet, eher angerufen", min: 0, max: 30, schieber: true },
    { id: "monat", name: "Report pro Monat (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 10000 },
    { id: "setup", name: "Einrichtung einmalig (€)", tipp: "Beispielwert, kein Angebot", min: 0, max: 100000 },
  ];
  const BASIS = { stunden: 4, lohn: 45, umsatz: 900000, tage: 5, monat: 120, setup: 1500 };
  const BEISPIELE = [["2 Stunden", 2], ["4 Stunden", 4], ["10 Stunden", 10]];
  let werte = { ...BASIS };

  function setzeFelder() {
    for (const f of FELDER) for (const p of ["f-", "s-"]) if ($(p + f.id)) $(p + f.id).value = werte[f.id];
  }

  function baueRechner() {
    $("vor").replaceChildren(
      ...BEISPIELE.map(([t, n]) => el("button", { type: "button", onclick: () => { werte.stunden = n; setzeFelder(); rechne(); } }, t)),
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
    const r = Regeln.rechnen(werte);
    $("gross").textContent = euro(r.luecke);
    $("urteil").textContent = r.luecke > 0
      ? `muss der Report im ersten Jahr finden, damit er sich trägt, zum Beispiel einen vergessenen Nachtrag.${r.zeit > 0 ? " Den Rest bringt die gesparte Zeit." : ""}`
      : `muss er finden. Schon die gesparte Zeit trägt ihn, im ersten Jahr bleiben rund ${euro(Math.round(r.rest / 10) * 10)} übrig.`;
    const max = Math.max(r.kosten, r.zeit, 1);
    $("balken").replaceChildren(...[["Kosten im ersten Jahr", r.kosten, "kosten"], ["Wert der gesparten Zeit", r.zeit, "zeit"]].map(([t, v, k]) =>
      el("div", {}, el("span", {}, t), el("b", {}, euro(v)), el("i", { class: k, style: `width:${Math.max(0.5, (v / max) * 100)}%` }))));
    $("rechenweg").textContent = `Kosten: 12 × ${euro(werte.monat)} + ${euro(werte.setup)}. Zeit: 12 × ${zahl(werte.stunden, werte.stunden % 1 ? 1 : 0)} Stunden × ${euro(werte.lohn)}. ${r.luecke > 0 ? (r.spaeter > 0 ? `Ab dem zweiten Jahr fehlen noch ${euro(r.spaeter)} im Jahr.` : "Ab dem zweiten Jahr trägt ihn die gesparte Zeit allein.") : ""}`;
    $("konto").textContent = werte.tage > 0 && werte.umsatz > 0
      ? `Kommt das Geld ${werte.tage === 1 ? "einen Tag" : `${zahl(werte.tage)} Tage`} früher, liegen dauerhaft rund ${Regeln.rund(r.frueher)} mehr auf dem Konto. Das ist kein Gewinn und nicht eingerechnet, aber Luft.` : "";
  }

  // ---------- Start ----------
  zeichne();
  baueRechner();
  rechne();
}
