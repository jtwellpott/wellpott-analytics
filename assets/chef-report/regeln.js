// Rechenregeln des Chef-Reports: normaler Programmcode, keine KI. Aus den fünf Listen werden Kennzahlen,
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
    termin: 1, // Arbeitstage nach dem zugesagten Termin
    puffer: 10000, // Kontostand, unter dem es knapp wird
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
  // Arbeitstage zählen ab einem Montag: 0 ist der Montag selbst, 5 der Montag darauf.
  const arbeitstag = (montag, n) => plus(montag, Math.floor(n / 5) * 7 + (n % 5));
  const tagNr = (montag, iso) => { const t = tage(montag, iso), w = Math.floor(t / 7); return w * 5 + Math.min(4, t - w * 7); };
  const werktag = (iso) => { const t = new Date(ms(iso)).getUTCDay(); return t === 6 ? plus(iso, 2) : t === 0 ? plus(iso, 1) : iso; };
  const mitTag = (iso) => `${wochentag(iso)}, ${lang(iso)}`;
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
    const auftraege = daten.auftraege.filter((a) => a[5] <= bis).map(([nr, kunde, was, wert, plan, seit, zugesagt, fertig, nachtrag]) => ({
      nr, kunde, was, plan, seit, zugesagt,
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
    const fristen = daten.fristen.map(([am, was, betrag]) => ({ am, was, betrag }));
    // Kontostand: letzter bekannter Stand plus Eingänge minus Zahlungen seitdem. Von Hand eingetragene Zahlungen zählen immer.
    const seit = daten.kontostand.am, hand = wahl.bezahlt || [];
    const guthaben = daten.kontostand.betrag + summe(konto.filter((k) => k.am > seit || hand.includes(k.nr)), (k) => k.brutto)
      - summe(fristen.filter((f) => f.am > seit && f.am <= kontoBis), (f) => f.betrag || 0);
    return { bis, kontoBis, luecke: kontoBis < bis, rechnungen, konto, auftraege, stunden, fristen, guthaben };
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

  // Passen die zugesagten Termine? Offene Stunden nacheinander einplanen, der früheste Termin zuerst.
  function termine(s, daten, montag) {
    let bisher = 0;
    const plan = s.auftraege.filter((a) => !a.fertig).sort((a, b) => ((a.zugesagt || "9") < (b.zugesagt || "9") ? -1 : (a.zugesagt || "9") > (b.zugesagt || "9") ? 1 : a.nr < b.nr ? -1 : 1)).map((a) => {
      const rest = Math.max(0, a.plan - a.gebucht), ab = bisher;
      bisher += rest;
      const ende = arbeitstag(montag, Math.max(1, Math.ceil((bisher / daten.kapazitaet) * 5 - 1e-9)) - 1);
      // Alle geplanten Stunden sind verbraucht, fertig ist er trotzdem nicht: Dann kennt nur die Werkstatt den Rest.
      const unklar = rest === 0;
      const verzug = a.zugesagt && !unklar ? Math.max(0, tagNr(montag, ende) - tagNr(montag, a.zugesagt)) : 0;
      return { a, rest, ab, bis: bisher, ende, unklar, verzug, spaet: verzug > SCHWELLE.termin };
    });
    const zugesagt = plan.filter((x) => x.a.zugesagt);
    const ab = plus(montagVon(s.bis), -21), fertig = s.auftraege.filter((a) => a.fertig && a.zugesagt && a.fertig >= ab).sort((a, b) => (a.fertig < b.fertig ? 1 : -1));
    return { plan, zugesagt, passt: zugesagt.filter((x) => !x.spaet && !x.unklar), spaet: zugesagt.filter((x) => x.spaet), fertig, puenktlich: fertig.filter((a) => a.fertig <= a.zugesagt) };
  }

  // Kontovorschau für vier Wochen. Sie zählt nur, was feststeht: geschriebene Rechnungen und bekannte Zahlungen.
  function vorschau(s, montag) {
    if (s.luecke) return null;
    const ende = plus(montag, 25), posten = [], ohne = [];
    for (const r of s.rechnungen.filter((x) => !x.bezahlt)) {
      const u = ueblich(s, r.kunde), am = werktag(plus(r.am, u === null ? tage(r.am, r.faellig) : u));
      if (am <= s.bis) ohne.push(r); // Müsste längst da sein. Wann es kommt, wäre geraten.
      else if (am <= ende) posten.push({ am, was: `${r.kunde}, RE\u00a0${r.nr.replace("-", "\u2011")}`, betrag: r.brutto });
    }
    for (const f of s.fristen) if (f.betrag && f.am > s.bis && f.am <= ende) posten.push({ am: f.am, was: f.was, betrag: -f.betrag });
    posten.sort((a, b) => (a.am < b.am ? -1 : a.am > b.am ? 1 : b.betrag - a.betrag));
    let stand_ = s.guthaben, tief = { am: null, stand: stand_ };
    const wochen = [0, 1, 2, 3].map((i) => {
      const ab = plus(montag, i * 7);
      let min = i ? stand_ : s.guthaben, minAm = null;
      const tageDerWoche = [...new Set(posten.filter((p) => p.am >= ab && p.am < plus(ab, 7)).map((p) => p.am))];
      for (const t of tageDerWoche) { // Verglichen wird der Stand am Ende des Tages.
        for (const p of posten.filter((x) => x.am === t)) { stand_ += p.betrag; p.stand = stand_; }
        if (stand_ < min) { min = stand_; minAm = t; }
        if (stand_ < tief.stand) tief = { am: t, stand: stand_ };
      }
      return { ab, kw: kw(ab).woche, min, am: minAm, knapp: min < SCHWELLE.puffer };
    });
    return { posten, ohne, wochen, tief, start: s.guthaben, ende };
  }

  // ---------- Report ----------
  // Ein Satz ist eine Liste aus Text und { z: "Zahl" }; die Oberfläche hebt die Zahlen hervor.
  const z = (t) => ({ z: t });
  const prozent = (d) => `${zahl(Math.abs(d) * 100)} %`;

  function bericht(daten, woche, wahl = {}) {
    const s = stand(daten, woche, wahl), t = termine(s, daten, woche.montag), v = vorschau(s, woche.montag);
    const dringend = [], lage = [], kommt = [], ruhig = [];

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
      satz: ["Gebucht sind ", z(`${zahl(a.gebucht)} Stunden`), ", kalkuliert waren ", z(zahl(a.plan)), a.zugesagt ? `. Zugesagt ist der Auftrag für ${mitTag(a.zugesagt)}.` : ". Fertig ist der Auftrag noch nicht."],
      rat: a.zugesagt ? "Heute in der Werkstatt klären, ob der Termin hält. Zusatzwünsche gehören in einen Nachtrag." : "In der Werkstatt klären, woran es liegt. Zusatzwünsche gehören in einen Nachtrag.",
    });

    // 5. Hält ein zugesagter Termin nicht?
    for (const x of t.spaet) dringend.push({
      id: "spaet", nr: x.a.nr, titel: `${x.a.was} (${x.a.kunde}) wird nicht rechtzeitig fertig.`,
      satz: [`Zugesagt ist ${mitTag(x.a.zugesagt)}. Nach den offenen Stunden wird es `, z(mitTag(x.ende)), "."],
      rat: "Diese Woche umplanen oder den Kunden anrufen, solange noch Zeit ist.",
    });

    // 6. Reicht die Arbeit?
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

    if (t.fertig.length) lage.push({
      id: "puenktlich", titel: "Termine",
      satz: ["In den letzten vier Wochen wurden ", z(t.puenktlich.length === t.fertig.length ? `alle ${wort(t.fertig.length)} Aufträge` : `${wort(t.puenktlich.length)} von ${wort(t.fertig.length)} Aufträgen`), " rechtzeitig fertig."],
    });

    // Die nächsten vier Wochen
    const alle = t.passt.length === t.zugesagt.length;
    kommt.push({ id: "termine", titel: "Aufträge", satz: ["Nach den offenen Stunden ", ...(alle ? ["halten Sie ", z(`alle ${wort(t.zugesagt.length)} zugesagten Termine`)] : ["halten Sie ", z(`${wort(t.passt.length)} von ${wort(t.zugesagt.length)} zugesagten Terminen`)]), ". Die Arbeit reicht noch für ", z(`${wochenText(b.wochen)} Wochen`), "."] });
    const faellig = s.fristen.filter((f) => f.am >= woche.montag && f.am < plus(woche.montag, 7));
    kommt.push({ id: "fristen", titel: "Fristen", satz: faellig.length ? ["Diese Woche: ", ...faellig.flatMap((f, i) => [`${i ? ", " : ""}${wochentag(f.am)} `, z(f.was)]), "."] : ["Diese Woche ist ", z("nichts fällig"), "."] });
    if (v) {
      const mehr = liegt.length ? vorschau(stand(daten, woche, { ...wahl, berechnet: [...(wahl.berechnet || []), ...liegt.map((a) => a.nr)] }), woche.montag) : null;
      kommt.push({
        id: "vorschau", titel: "Konto",
        satz: [v.tief.am ? `Ohne neue Rechnungen sinkt das Konto bis zum ${lang(v.tief.am)} auf ` : "Auch ohne neue Rechnungen bleibt das Konto über ", z(rund(v.tief.stand)), v.tief.stand < SCHWELLE.puffer ? ". Das ist knapp." : ".",
          ...(mehr && mehr.tief.stand > v.tief.stand ? [` Schreiben Sie die ${liegt.length === 1 ? "fehlende Rechnung" : `${wort(liegt.length)} fehlenden Rechnungen`} heute, sind es `, z(rund(mehr.tief.stand)), "."] : [])],
      });
    } else kommt.push({ id: "vorschau", titel: "Konto", satz: ["Ohne ", z("aktuellen Kontostand"), " rechnet der Report keine Vorschau."] });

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
      stand: s, umsatz: u, zahler: zl, bestand: b, offen, termine: t, vorschau: v, dringend, lage, kommt, ruhig,
      zeilen: s.rechnungen.length + s.konto.length + s.auftraege.length + s.stunden.length + s.fristen.length,
      schlagzeile: n === 0 ? "Heute müssen Sie nichts entscheiden." : n === 1 ? "Eine Sache braucht heute Ihre Entscheidung." : `${gross(wort(n))} Dinge brauchen heute Ihre Entscheidung.`,
      fuss: `Zahlen bis ${wochentag(s.bis)}, ${lang(s.bis)}${s.luecke ? `, Konto nur bis ${wochentag(s.kontoBis)}` : ""}. Umsatz ohne, offene Rechnungen mit Mehrwertsteuer.`,
    };
  }

  // ---------- Kosten-Nutzen-Rechner ----------
  function rechnen(e) {
    const kosten = e.monat * 12 + e.setup, zeit = e.stunden * 12 * e.lohn;
    return { kosten, zeit, luecke: Math.max(0, kosten - zeit), rest: zeit - kosten, spaeter: e.monat * 12 - zeit, frueher: (e.umsatz / 365) * e.tage };
  }

  return { bericht, stand, umsatz, ueblich, zahler, bestand, termine, vorschau, rechnen, SCHWELLE, tage, plus, tagNr, mitTag, kw, montagVon, montagDerKw, wochentag, lang, kurz, zahl, euro, rund, summe };
})();
if (typeof module !== "undefined") module.exports = Regeln;
