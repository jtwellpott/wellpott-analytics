// Rechenregeln des Chef-Reports: normaler Programmcode, keine KI. Aus den vier Listen werden Kennzahlen,
// aus den Kennzahlen Sätze und zu jedem Satz die Zeilen, aus denen er entsteht.
const Regeln = (() => {
  const MWST = 1.19;
  const SCHWELLE = {
    umsatz: 0.05, // Abweichung zum Vorjahr, ab der sie im Satz steht
    einzel: 0.25, // Eine Rechnung über diesem Anteil am Zeitraum verzerrt den Vergleich
    zahlung: 10, // Tage über der üblichen Zeit des Kunden
    neukunde: 14, // Tage nach Fälligkeit, wenn es noch keine übliche Zeit gibt
    historie: 3, // so viele bezahlte Rechnungen braucht eine übliche Zeit
    liegt: 7, // Tage fertig, aber nicht abgerechnet
    stunden: 1.1, // gebuchte Stunden im Verhältnis zu geplanten
    vorlauf: 4, // Wochen Arbeit
  };

  // ---------- Datum und Zahl ----------
  const TAG = 86400000;
  const ms = (iso) => Date.parse(iso + "T00:00:00Z");
  const tage = (von, bis) => Math.round((ms(bis) - ms(von)) / TAG);
  const plus = (iso, n) => new Date(ms(iso) + n * TAG).toISOString().slice(0, 10);
  const montagVon = (iso) => plus(iso, -((new Date(ms(iso)).getUTCDay() + 6) % 7));
  const WOCHENTAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const wochentag = (iso) => WOCHENTAGE[new Date(ms(iso)).getUTCDay()];
  const lang = (iso) => `${+iso.slice(8)}. ${MONATE[+iso.slice(5, 7) - 1]}`;
  const kurz = (iso) => `${iso.slice(8)}.${iso.slice(5, 7)}.${iso.slice(2, 4)}`;
  // Kalenderwoche nach ISO: Der Donnerstag entscheidet, zu welchem Jahr die Woche gehört.
  function kw(iso) {
    const do_ = plus(montagVon(iso), 3), jahr = +do_.slice(0, 4);
    return { jahr, woche: 1 + Math.floor(tage(`${jahr}-01-01`, do_) / 7) };
  }
  function montagDerKw(jahr, woche) {
    return plus(montagVon(`${jahr}-01-04`), (woche - 1) * 7);
  }
  const zahl = (n, stellen = 0) => n.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
  const euro = (n) => `${zahl(Math.round(n))} €`;
  const rund = (n) => `${zahl(Math.round(n / 100) * 100)} €`; // Im Report reichen volle Hunderter.
  const WORT = ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
  const wort = (n) => WORT[n] || zahl(n);
  const gross = (s) => s[0].toUpperCase() + s.slice(1);
  const tagen = (n) => (n === 1 ? "einem Tag" : `${n} Tagen`);
  const summe = (liste, f) => liste.reduce((s, x) => s + f(x), 0);
  const median = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const und = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} und ${l[l.length - 1]}`);
  function wochenText(w) {
    const g = Math.floor(w), r = w - g;
    return r < 0.2 ? `rund ${wort(g)}` : r < 0.5 ? `gut ${wort(g)}` : `knapp ${wort(g + 1)}`;
  }

  // ---------- Listen auf den Stichtag bringen ----------
  // wahl: { bezahlt: [Rechnungsnummern], berechnet: [Auftragsnummern], nachgeladen: true }
  function stand(daten, woche, wahl = {}) {
    const bis = woche.stichtag;
    const kontoBis = woche.kontoBis && !wahl.nachgeladen ? woche.kontoBis : bis;
    const auftraege = daten.auftraege.filter((a) => a[5] <= bis).map(([nr, kunde, was, wert, plan, seit, fertig, nachtrag]) => ({
      nr, kunde, was, plan, seit,
      wert: wert + (nachtrag && nachtrag[0] <= bis ? nachtrag[1] : 0),
      fertig: fertig && fertig <= bis ? fertig : null,
      gebucht: summe(daten.stunden.filter((s) => s[0] === nr && s[1] <= bis), (s) => s[2]),
      wochen: daten.stunden.filter((s) => s[0] === nr && s[1] <= bis).map((s) => ({ ab: s[1], stunden: s[2] })),
    }));
    const eingang = new Map(daten.konto.filter((k) => k[0] <= kontoBis).map(([am, nr]) => [nr, am]));
    for (const nr of wahl.bezahlt || []) if (!eingang.has(nr)) eingang.set(nr, bis);
    const rechnungen = daten.rechnungen.filter((r) => r[1] <= bis).map(([nr, am, kunde, auftrag, netto]) => ({ nr, am, kunde, auftrag, netto }));
    for (const a of auftraege) a.berechnet = summe(rechnungen.filter((r) => r.auftrag === a.nr), (r) => r.netto);
    (wahl.berechnet || []).forEach((nr, i) => {
      const a = auftraege.find((x) => x.nr === nr);
      if (!a || a.wert <= a.berechnet) return;
      rechnungen.push({ nr: `neu ${i + 1}`, am: bis, kunde: a.kunde, auftrag: nr, netto: a.wert - a.berechnet, neu: true });
      a.berechnet = a.wert;
    });
    for (const r of rechnungen) {
      r.brutto = r.netto * MWST;
      r.bezahlt = eingang.get(r.nr) || null;
      r.faellig = plus(r.am, daten.zahlungsziel);
      r.ueber = r.bezahlt ? 0 : Math.max(0, tage(r.faellig, bis));
      r.alter = tage(r.am, r.bezahlt || bis);
    }
    const konto = rechnungen.filter((r) => r.bezahlt).map((r) => ({ am: r.bezahlt, nr: r.nr, kunde: r.kunde, brutto: r.brutto })).sort((a, b) => (a.am < b.am ? -1 : a.am > b.am ? 1 : 0));
    const stunden = daten.stunden.filter((s) => s[1] <= bis).map(([auftrag, ab, std]) => ({ auftrag, ab, std }));
    return { bis, kontoBis, luecke: kontoBis < bis, rechnungen, konto, auftraege, stunden };
  }

  // ---------- Kennzahlen ----------
  function umsatz(s) {
    const ende = montagVon(s.bis), wochen = [];
    for (let i = 3; i >= 0; i--) {
      const ab = plus(ende, -7 * i), k = kw(ab), vorAb = montagDerKw(k.jahr - 1, k.woche);
      const in_ = (von) => s.rechnungen.filter((r) => r.am >= von && r.am < plus(von, 7));
      wochen.push({ kw: k.woche, ab, jetzt: in_(ab), vorher: in_(vorAb) });
    }
    const jetzt = wochen.flatMap((w) => w.jetzt), vorher = wochen.flatMap((w) => w.vorher);
    const a = summe(jetzt, (r) => r.netto), b = summe(vorher, (r) => r.netto);
    const diff = b ? a / b - 1 : 0;
    // Steckt hinter dem Unterschied ein einzelner großer Auftrag? Dann beides nennen.
    const groesste = (l) => l.reduce((m, r) => (!m || r.netto > m.netto ? r : m), null);
    const grVor = groesste(vorher), grJetzt = groesste(jetzt);
    let einzel = null;
    if (Math.abs(diff) >= SCHWELLE.umsatz) {
      if (diff < 0 && grVor && grVor.netto > SCHWELLE.einzel * b) einzel = { wann: "vorher", r: grVor, diff: a / (b - grVor.netto) - 1 };
      if (diff > 0 && grJetzt && grJetzt.netto > SCHWELLE.einzel * a) einzel = { wann: "jetzt", r: grJetzt, diff: (a - grJetzt.netto) / b - 1 };
    }
    return { wochen, a, b, diff, einzel, jahr: kw(s.bis).jahr };
  }

  // Übliche Zeit bis zur Zahlung: Median, damit ein einzelner Ausreißer nichts verschiebt.
  function ueblich(s, kunde) {
    const bezahlt = s.rechnungen.filter((r) => r.kunde === kunde && r.bezahlt);
    return bezahlt.length >= SCHWELLE.historie ? Math.round(median(bezahlt.map((r) => r.alter))) : null;
  }

  function zahler(s) {
    const spaet = s.rechnungen.filter((r) => r.ueber > 0).map((r) => {
      const u = ueblich(s, r.kunde);
      return { r, ueblich: u, melden: u === null ? r.ueber > SCHWELLE.neukunde : r.alter > u + SCHWELLE.zahlung };
    });
    return { melden: spaet.filter((x) => x.melden), normal: spaet.filter((x) => !x.melden) };
  }

  const bestand = (s, daten) => {
    const offen = s.auftraege.filter((a) => !a.fertig).map((a) => ({ a, rest: Math.max(0, a.plan - a.gebucht) }));
    const std = summe(offen, (x) => x.rest);
    return { offen, std, wochen: std / daten.kapazitaet };
  };

  // ---------- Report ----------
  // Ein Satz ist eine Liste aus Text und { z: "Zahl" }; die Oberfläche hebt die Zahlen hervor.
  const z = (t) => ({ z: t });
  const prozent = (d) => `${zahl(Math.abs(d) * 100)} %`;

  function bericht(daten, woche, wahl = {}) {
    const s = stand(daten, woche, wahl);
    const dringend = [], lage = [], ruhig = [];

    // 1. Sind die Daten vollständig?
    if (s.luecke) {
      const fehlt = [];
      for (let t = plus(s.kontoBis, 1); t <= s.bis; t = plus(t, 1)) fehlt.push(wochentag(t));
      dringend.push({
        id: "konto", titel: `Die Kontodaten enden am ${wochentag(s.kontoBis)}.`,
        satz: ["Zahlungen von ", z(und(fehlt)), " fehlen. Wer noch nicht bezahlt hat, lässt sich deshalb heute nicht sicher sagen."],
        rat: "Erst das Konto abrufen, dann mahnen. Sonst trifft es jemanden, der schon bezahlt hat.",
      });
    }

    // 2. Zahlt ein Kunde anders als sonst?
    const zl = zahler(s);
    if (!s.luecke) for (const { r, ueblich: u } of zl.melden) dringend.push({
      id: "zahler", kunde: r.kunde, nr: r.nr, titel: u === null ? `${r.kunde} hat noch nicht bezahlt.` : `${r.kunde} zahlt nicht wie sonst.`,
      satz: u === null
        ? [`Rechnung ${r.nr} über `, z(euro(r.brutto)), " ist seit ", z(tagen(r.ueber)), " überfällig."]
        : ["Üblich sind etwa ", z(`${u} Tage`), `. Rechnung ${r.nr} über `, z(euro(r.brutto)), " ist jetzt ", z(`${r.alter} Tage`), " alt."],
      rat: u === null ? "Heute kurz anrufen." : "Heute kurz anrufen. Wer sonst pünktlich zahlt, hat die Rechnung oft nur übersehen.",
    });

    // 3. Fertig, aber nicht abgerechnet?
    const liegt = s.auftraege.filter((a) => a.fertig && a.wert > a.berechnet && tage(a.fertig, s.bis) >= SCHWELLE.liegt)
      .sort((a, b) => (a.fertig < b.fertig ? -1 : 1));
    if (liegt.length) {
      const erste = liegt[0], n = liegt.length;
      dringend.push({
        id: "liegt", titel: n === 1 ? "Ein fertiger Auftrag ist nicht abgerechnet." : `${gross(wort(n))} fertige Aufträge sind nicht abgerechnet.`,
        satz: [n === 1 ? "Es fehlen " : "Zusammen fehlen ", z(rund(summe(liegt, (a) => a.wert - a.berechnet))), n === 1 ? `. ${erste.was} (${erste.kunde}) ist seit ` : `. Der älteste, ${erste.was} (${erste.kunde}), ist seit `, z(tagen(tage(erste.fertig, s.bis))), " fertig."],
        rat: n === 1 ? "Rechnung heute schreiben. Vorher zahlt niemand." : "Rechnungen heute schreiben. Vorher zahlt niemand.", liegt,
      });
    }

    // 4. Laufen Stunden aus dem Ruder?
    for (const a of s.auftraege.filter((x) => !x.fertig && x.gebucht > x.plan * SCHWELLE.stunden)) dringend.push({
      id: "stunden", nr: a.nr, titel: `${a.was} (${a.kunde}) dauert länger als geplant.`,
      satz: ["Gebucht sind ", z(`${zahl(a.gebucht)} Stunden`), ", kalkuliert waren ", z(zahl(a.plan)), ". Fertig ist der Auftrag noch nicht."],
      rat: "In der Werkstatt klären, woran es liegt. Zusatzwünsche gehören in einen Nachtrag.",
    });

    // 5. Reicht die Arbeit?
    const b = bestand(s, daten), knapp = b.wochen < SCHWELLE.vorlauf;
    const voll = Math.floor(b.wochen), ende = plus(montagVon(s.bis), 7 + voll * 7 + Math.floor((b.wochen - voll) * 5));
    const teil = +ende.slice(8) <= 10 ? "Anfang" : +ende.slice(8) <= 20 ? "Mitte" : "Ende"; // Genauer wäre geraten.
    if (knapp) dringend.push({
      id: "vorlauf", titel: `Ab ${teil} ${MONATE[+ende.slice(5, 7) - 1]} fehlt Arbeit.`,
      satz: ["Angenommene Aufträge reichen noch für ", z(`${wochenText(b.wochen)} Wochen`), "."],
      rat: "Diese Woche bei den offenen Angeboten nachfassen.",
    });

    // Wo Sie stehen
    const u = umsatz(s), gleich = Math.abs(u.diff) < SCHWELLE.umsatz;
    const satzU = ["In den letzten vier Wochen haben Sie ", z(rund(u.a)), " abgerechnet, "];
    if (gleich) satzU.push(z("etwa so viel"), " wie im Vorjahr.");
    else satzU.push(z(`${prozent(u.diff)} ${u.diff < 0 ? "weniger" : "mehr"}`), " als im Vorjahr.");
    if (u.einzel) {
      const e = u.einzel, richtung = Math.abs(e.diff) < SCHWELLE.umsatz ? "gleichauf" : `${prozent(e.diff)} ${e.diff < 0 ? "darunter" : "darüber"}`;
      satzU.push(e.wann === "vorher" ? " Damals steckte ein einzelner Auftrag über " : " Darin steckt ein einzelner Auftrag über ", z(euro(e.r.netto)), e.wann === "vorher" ? " darin. Ohne ihn liegen Sie " : ". Ohne ihn liegen Sie ", z(richtung), ".");
    }
    lage.push({ id: "umsatz", titel: "Umsatz", satz: satzU });

    const offen = s.rechnungen.filter((r) => !r.bezahlt), ueber = offen.filter((r) => r.ueber > 0);
    const woche0 = montagVon(s.bis), kam = summe(s.konto.filter((k) => k.am >= woche0), (k) => k.brutto);
    lage.push({
      id: "offen", titel: "Geld",
      satz: s.luecke
        ? [`Bis ${wochentag(s.kontoBis)} gingen `, z(rund(kam)), " ein. Offen sind höchstens ", z(rund(summe(offen, (r) => r.brutto))), ", überfällig höchstens ", z(rund(summe(ueber, (r) => r.brutto))), "."]
        : ["Letzte Woche gingen ", z(rund(kam)), " ein. Offen sind noch ", z(rund(summe(offen, (r) => r.brutto))), ...(ueber.length ? [", davon ", z(rund(summe(ueber, (r) => r.brutto))), " überfällig."] : [", davon ist nichts überfällig."])],
    });
    lage.push({ id: "bestand", titel: "Arbeit", satz: ["Die angenommenen Aufträge reichen noch für ", z(`${wochenText(b.wochen)} Wochen`), "."] });

    // Geprüft und in Ordnung
    if (!s.luecke) {
      const namen = [...new Set(zl.normal.filter((x) => x.ueblich !== null).map((x) => x.r.kunde))];
      if (namen.length) ruhig.push({ id: "normal", satz: [`${und(namen)} ${namen.length === 1 ? "ist" : "sind"} überfällig, ${namen.length === 1 ? "zahlt" : "zahlen"} aber `, z("immer erst nach dem Ziel"), "."] });
      else if (!zl.melden.length) ruhig.push({ id: "normal", satz: ["Alle Kunden zahlen ", z("im üblichen Rahmen"), "."] });
    }
    if (!liegt.length) ruhig.push({ id: "abgerechnet", satz: ["Kein fertiger Auftrag wartet ", z("länger als eine Woche"), " auf seine Rechnung."] });
    if (!dringend.some((d) => d.id === "stunden")) ruhig.push({ id: "imPlan", satz: ["Alle laufenden Aufträge liegen ", z("im Stundenplan"), "."] });

    const n = dringend.length;
    return {
      stand: s, umsatz: u, zahler: zl, bestand: b, offen, dringend, lage, ruhig,
      zeilen: s.rechnungen.length + s.konto.length + s.auftraege.length + s.stunden.length,
      schlagzeile: n === 0 ? "Heute müssen Sie nichts entscheiden." : n === 1 ? "Eine Sache braucht heute Ihre Entscheidung." : `${gross(wort(n))} Dinge brauchen heute Ihre Entscheidung.`,
      fuss: `Zahlen bis ${wochentag(s.bis)}, ${lang(s.bis)}${s.luecke ? `, Konto nur bis ${wochentag(s.kontoBis)}` : ""}. Umsatz ohne, offene Rechnungen mit Mehrwertsteuer.`,
    };
  }

  // ---------- Kosten-Nutzen-Rechner ----------
  function rechnen(e) {
    const kosten = e.monat * 12 + e.setup, zeit = e.stunden * 12 * e.lohn;
    return { kosten, zeit, luecke: Math.max(0, kosten - zeit), rest: zeit - kosten, spaeter: e.monat * 12 - zeit, frueher: (e.umsatz / 365) * e.tage };
  }

  return { bericht, stand, umsatz, ueblich, zahler, bestand, rechnen, SCHWELLE, tage, plus, kw, montagVon, montagDerKw, wochentag, lang, kurz, zahl, euro, rund, summe };
})();
if (typeof module !== "undefined") module.exports = Regeln;
