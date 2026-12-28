"""Erzeugt alle HTML-Seiten von wellpott-analytics.de.

Aufruf:  python3 tools/build.py
Braucht nur Python 3 (keine Zusatzpakete).

Quellen:
  content/site.json        Name, Kontakt, Navigation
  content/artikel/*.md     Praxiswissen-Artikel (Kopfteil + Markdown, siehe README)
  src/start.html           Inhalt der Startseite ({{WISSEN}} = neueste Artikel)
  src/impressum.html       Impressum
  src/bestell-agent.html   Bestell-Agent (Demo und Rechner)
  src/e-rechnung.html      E-Rechnung (Demo, Formate, Fristen)
  src/rueckruf-agent.html  Rückruf-Agent (Hörproben und Rechner)
  src/angebots-agent.html  Angebots-Agent (Sprachnachricht, Angebot und Rechner)
  src/chef-report.html     Chef-Report (Demo und Rechner)
  src/dashboards.html      Power-BI-Dashboards (Leistungen, Beispiel, Pakete)
  src/fuer-haendler.html   Zielgruppen-Seite für Händler im Raum Bremen
  src/datenschutz.html     Datenschutzerklärung
  assets/                  site.css, demo.js, favicon.svg, logo/, icons/, ein Ordner je Demo

Ergebnis (im Hauptordner, weil GitHub Pages direkt aus main ausliefert):
  index.html, ein Ordner je Demo, dashboards/, wissen/, wissen/<slug>/, impressum/, datenschutz/, 404.html,
  feed.xml, sitemap.xml, robots.txt
"""
import json
import re
import shutil
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / "content" / "site.json").read_text(encoding="utf-8"))
URL = SITE["url"].rstrip("/")
MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
          "August", "September", "Oktober", "November", "Dezember"]


def e(s):
    return escape(str(s), quote=True)


def datum_lang(d):
    return f"{d.day}. {MONATE[d.month - 1]} {d.year}"


# ---------------------------------------------------------------- Markdown (kleiner Umfang)

def inline(t):
    t = e(t)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)

    def link(m):
        text, href = m.group(1), m.group(2)
        extern = href.startswith("http")
        attr = ' rel="noopener"' if extern else ""
        return f'<a href="{href}"{attr}>{text}</a>'

    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, t)


def markdown(text):
    """Absätze, ##/### Überschriften, Listen (- und 1.), > Merksatz, Tabellen mit |."""
    zeilen = text.strip("\n").split("\n")
    out, i, inhalt = [], 0, []
    while i < len(zeilen):
        z = zeilen[i]
        s = z.strip()
        if not s:
            i += 1
            continue
        m = re.match(r"(#{2,3})\s+(.*)", s)
        if m:
            ebene = len(m.group(1))
            titel = m.group(2).strip()
            anker = slugify(titel)
            if ebene == 2:
                inhalt.append((anker, titel))
            out.append(f'<h{ebene} id="{anker}">{inline(titel)}</h{ebene}>')
            i += 1
            continue
        if s.startswith("|"):
            block = []
            while i < len(zeilen) and zeilen[i].strip().startswith("|"):
                block.append([c.strip() for c in zeilen[i].strip().strip("|").split("|")])
                i += 1
            kopf, rest = block[0], [r for r in block[1:] if not all(re.fullmatch(r":?-+:?", c) for c in r)]
            h = "".join(f"<th>{inline(c)}</th>" for c in kopf)
            b = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rest)
            out.append(f'<div class="tabelle"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>')
            continue
        if s.startswith(">"):
            block = []
            while i < len(zeilen) and zeilen[i].strip().startswith(">"):
                block.append(zeilen[i].strip()[1:].strip())
                i += 1
            out.append(f'<aside class="merksatz"><p>{inline(" ".join(block))}</p></aside>')
            continue
        if re.match(r"[-*]\s+", s) or re.match(r"\d+\.\s+", s):
            nummeriert = bool(re.match(r"\d+\.\s+", s))
            muster = r"\d+\.\s+" if nummeriert else r"[-*]\s+"
            punkte = []
            while i < len(zeilen) and re.match(muster, zeilen[i].strip()):
                punkte.append(re.sub(muster, "", zeilen[i].strip(), count=1))
                i += 1
                while i < len(zeilen) and zeilen[i].startswith("   ") and zeilen[i].strip():
                    punkte[-1] += " " + zeilen[i].strip()
                    i += 1
            tag = "ol" if nummeriert else "ul"
            out.append(f"<{tag}>" + "".join(f"<li>{inline(p)}</li>" for p in punkte) + f"</{tag}>")
            continue
        absatz = []
        while i < len(zeilen) and zeilen[i].strip() and not re.match(r"(#{2,3}\s|\||>|[-*]\s|\d+\.\s)", zeilen[i].strip()):
            absatz.append(zeilen[i].strip())
            i += 1
        out.append(f"<p>{inline(' '.join(absatz))}</p>")
    return "\n".join(out), inhalt


def slugify(t):
    t = t.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        t = t.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


# ---------------------------------------------------------------- Artikel

def lade_artikel():
    liste = []
    for pfad in sorted((ROOT / "content" / "artikel").glob("*.md")):
        roh = pfad.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n(.*)", roh, re.S)
        if not m:
            raise SystemExit(f"{pfad.name}: Kopfteil zwischen --- fehlt")
        kopf = {}
        for z in m.group(1).splitlines():
            if z.strip():
                k, v = z.split(":", 1)
                kopf[k.strip()] = v.strip()
        for pflicht in ("titel", "datum", "beschreibung", "thema"):
            if pflicht not in kopf:
                raise SystemExit(f"{pfad.name}: '{pflicht}' fehlt im Kopfteil")
        if kopf.get("entwurf", "").lower() in ("ja", "true"):
            continue
        d = date.fromisoformat(kopf["datum"])
        if d > date.today():
            continue  # geplante Artikel erscheinen erst ab ihrem Datum
        slug = kopf.get("slug") or re.sub(r"^\d{4}-\d{2}-\d{2}-", "", pfad.stem)
        html, inhalt = markdown(m.group(2))
        woerter = len(re.findall(r"\w+", m.group(2)))
        liste.append({
            "slug": slug, "titel": kopf["titel"], "datum": d, "thema": kopf["thema"],
            "beschreibung": kopf["beschreibung"], "html": html, "inhalt": inhalt,
            "minuten": max(1, -(-woerter // 180)), "datei": pfad.name,
        })
    slugs = [a["slug"] for a in liste]
    doppelt = {s for s in slugs if slugs.count(s) > 1}
    if doppelt:
        raise SystemExit(f"Doppelte Adressen: {', '.join(sorted(doppelt))}")
    liste.sort(key=lambda a: (a["datum"], a["datei"]), reverse=True)
    return liste


# ---------------------------------------------------------------- Seitenrahmen

# Logo und Icons: assets/logo/, assets/icons/, assets/favicon.svg, /favicon.ico (Herkunft: README, Abschnitt „Logo“)
LOGO = f'<img src="/assets/logo/wellpott-analytics.svg?v={SITE["version"]}" width="162" height="42" alt="">'


def seite(*, pfad, titel, beschreibung, inhalt, typ="website", jsonld=None, aktiv="", skripte="", stile=""):
    kanon = URL + pfad
    aktuell = ' aria-current="page"'
    nav = "".join(
        f'<a href="{e(n["href"])}"{aktuell if n["href"] == aktiv else ""}>{e(n["text"])}</a>'
        for n in SITE["navigation"])
    ld = ""
    for block in (jsonld or []):
        ld += '<script type="application/ld+json">\n' + json.dumps(block, ensure_ascii=False, indent=2) + "\n</script>\n"
    verifizierung = (f'<meta name="google-site-verification" content="{e(SITE["google_verifizierung"])}">\n'
                     if pfad == "/" else "")
    return f"""<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titel)}</title>
<meta name="description" content="{e(beschreibung)}">
<meta name="theme-color" content="#0f2a3d">
{verifizierung}<link rel="canonical" href="{e(kanon)}">
<meta property="og:type" content="{typ}">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="{e(SITE['name'])}">
<meta property="og:title" content="{e(titel)}">
<meta property="og:description" content="{e(beschreibung)}">
<meta property="og:url" content="{e(kanon)}">
<meta property="og:image" content="{URL}/assets/og.jpg?v={SITE['version']}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Wellpott Analytics: KI, die Ihrem Büro Arbeit abnimmt. Porträt von John Wellpott.">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="{e(SITE['name'])} – Praxiswissen" href="/feed.xml">
<link rel="icon" href="/favicon.ico?v={SITE['version']}" sizes="48x48">
<link rel="icon" href="/assets/favicon.svg?v={SITE['version']}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png?v={SITE['version']}">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/assets/site.css?v={SITE['version']}">
{stile}{ld}</head>
<body>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header class="top">
  <div class="wrap">
    <a class="logo" href="/" aria-label="{e(SITE['name'])} – Startseite">{LOGO}</a>
    <nav class="main" aria-label="Hauptnavigation">
      {nav}
      <a class="btn small" href="/#kontakt">Kontakt</a>
    </nav>
    <details class="handymenue"><summary>Menü</summary><nav aria-label="Menü">{nav}<a href="/#kontakt">Kontakt</a></nav></details>
  </div>
</header>

<main id="inhalt">
{inhalt}
</main>

<footer>
  <div class="wrap">
    <span>© {date.today().year} {e(SITE['name'])} · {e(SITE['ort'])}</span>
    <span><a href="/bestell-agent/">Bestell-Agent</a><a href="/e-rechnung/">E-Rechnung</a><a href="/rueckruf-agent/">Rückruf-Agent</a><a href="/angebots-agent/">Angebots-Agent</a><a href="/chef-report/">Chef-Report</a><a href="/dashboards/">Dashboards</a><a href="/fuer-haendler/">Für Händler</a><a href="/wissen/">Praxiswissen</a><a href="/feed.xml">RSS</a><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></span>
  </div>
</footer>
{skripte}</body>
</html>
"""


def unternehmen_ld():
    k = SITE["kontakt"]
    return {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "@id": URL + "/#unternehmen",
        "name": SITE["name"],
        "url": URL + "/",
        "logo": URL + "/assets/icons/icon-512.png",
        "description": "KI-Helfer für Anrufe, Angebote und Bestellungen, dazu E-Rechnung und Berichte für kleine und mittlere Betriebe.",
        "founder": {"@type": "Person", "name": SITE["autor"]},
        "email": k["email"],
        "telephone": k["telefon_link"].replace("tel:", ""),
        "address": {
            "@type": "PostalAddress",
            "streetAddress": k["strasse"],
            "postalCode": k["plz"],
            "addressLocality": k["ort"],
            "addressRegion": "Niedersachsen",
            "addressCountry": "DE",
        },
        "areaServed": ["Bremen", "Stuhr", "Weyhe", "Delmenhorst", "Deutschland"],
        "knowsAbout": ["KI-Agenten", "KI-Telefonassistent", "E-Rechnung", "Power BI", "Business Intelligence", "Dashboards", "DAX", "Datenanalyse", "Reporting"],
    }


def karte(a, ebene="h3"):
    return f"""<article class="karte-artikel">
  <p class="meta"><span class="thema-tag">{e(a['thema'])}</span><time datetime="{a['datum'].isoformat()}">{datum_lang(a['datum'])}</time> · {a['minuten']} Min. Lesezeit</p>
  <{ebene}><a href="/wissen/{e(a['slug'])}/">{e(a['titel'])}</a></{ebene}>
  <p>{e(a['beschreibung'])}</p>
  <a class="weiter" href="/wissen/{e(a['slug'])}/" aria-hidden="true" tabindex="-1">Weiterlesen →</a>
</article>"""


# Die fünf Themen: Kennung (zugleich Sprungmarke und CSS-Klasse t-…), Wort, Seite, Bild auf der Unterseite, Zeichen
THEMEN = [
    ("anrufe", "Anrufe", "/rueckruf-agent/", ("/assets/helfer/telefon.svg", 300, 600),
     '<path d="M6.5 3.5h3l1.6 4.4-2.1 1.7a13 13 0 0 0 5.4 5.4l1.7-2.1 4.4 1.6v3a2.5 2.5 0 0 1-2.7 2.5A16.4 16.4 0 0 1 4 6.2 2.5 2.5 0 0 1 6.5 3.5z"/>'),
    ("angebote", "Angebote", "/angebots-agent/", ("/assets/helfer/klemmbrett.svg", 404, 540),
     '<path d="M4 20l1.2-4.6L16.4 4.2a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14.4 6.2l3.4 3.4M13 20.5h7.5"/>'),
    ("bestellungen", "Bestellungen", "/bestell-agent/", ("/assets/bestell-agent/fax.jpg", 760, 900),
     '<path d="M12 2.8l8.5 4.6v9.2L12 21.2l-8.5-4.6V7.4z"/><path d="M3.5 7.4L12 12l8.5-4.6M12 12v9.2M7.8 5.1l8.4 4.6"/>'),
    ("rechnungen", "Rechnungen", "/e-rechnung/", ("/assets/helfer/rechnung.svg", 420, 540),
     '<path d="M5 2.8h14v18.4l-2.8-1.8-2.1 1.8-2.1-1.8-2.1 1.8-2.1-1.8L5 21.2z"/><path d="M14.8 8.2a3.4 3.4 0 1 0 0 5.4M8 10h4.6M8 12h4.6"/>'),
    ("zahlen", "Zahlen", "/chef-report/", ("/assets/helfer/ordner.svg", 452, 560),
     '<path d="M3.5 20.5h17M6 17v-5M11 17V8M16 17V4"/>'),
]


def zeichen(kennung):
    pfade = next(t[4] for t in THEMEN if t[0] == kennung)
    return (f'<svg class="zeichen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{pfade}</svg>')


def themenleiste(aktiv=""):
    """Leiste mit den fünf Themen. Auf der Startseite springt sie zum Abschnitt, auf den Unterseiten zur Demo."""
    teile = []
    for kennung, wort, pfad, _, _ in THEMEN:
        ziel = pfad if aktiv else f"#{kennung}"
        hier = ' aria-current="true"' if kennung == aktiv else ""
        teile.append(f'<a class="t-{kennung}" href="{ziel}"{hier}>{zeichen(kennung)}<span>{wort}</span></a>')
    return f'<nav class="themen-leiste" aria-label="Themen"><div class="wrap">{"".join(teile)}</div></nav>'


def kopf(titel, unter="", krumen=None, thema=""):
    k = ""
    if krumen:
        teile = [f'<a href="{e(h)}">{e(t)}</a>' for t, h in krumen]
        k = f'<nav class="krumen" aria-label="Brotkrumen">{" / ".join(teile)}</nav>'
    u = f'<p class="sub">{unter}</p>' if unter else ""
    if thema:
        _, wort, _, (bild, breite, hoehe), _ = next(t for t in THEMEN if t[0] == thema)
        return f"""<div class="seitenkopf farbig t-{thema}">
  <div class="wrap">
    <div>
      {k}
      <p class="thema-wort">{zeichen(thema)}{wort}</p>
      <h1>{titel}</h1>
      {u}
    </div>
    <img src="{bild}" width="{breite}" height="{hoehe}" alt="">
  </div>
</div>
{themenleiste(thema)}"""
    return f"""<div class="seitenkopf">
  <div class="wrap">
    {k}
    <h1>{titel}</h1>
    {u}
  </div>
</div>"""


# ---------------------------------------------------------------- Seiten

def startseite(artikel):
    if artikel:
        karten = "\n".join(karte(a) for a in artikel[:3])
        wissen = f"""  <section id="wissen">
    <div class="wrap">
      <div class="kopfzeile">
        <div>
          <h2>Praxiswissen</h2>
          <p class="sub">Kurze Artikel, mit denen Sie Ihre Zahlen selbst besser in den Griff bekommen.</p>
        </div>
        <a class="btn line" href="/wissen/">Alle Artikel</a>
      </div>
      <div class="artikel-raster">
{karten}
      </div>
    </div>
  </section>"""
    else:
        wissen = ""
    inhalt = (ROOT / "src" / "start.html").read_text(encoding="utf-8").replace("{{WISSEN}}", wissen)
    inhalt = inhalt.replace("{{THEMENLEISTE}}", themenleiste())
    for t in THEMEN:
        inhalt = inhalt.replace("{{ICON:" + t[0] + "}}", zeichen(t[0]))
    # Alte Sprungmarken (#impressum, #datenschutz) zeigen jetzt auf eigene Seiten.
    umleitung = ('<script>(function(){var h=location.hash;if(h==="#impressum"||h==="#datenschutz")'
                 'location.replace("/"+h.slice(1)+"/");if(h==="#beispiel"||h==="#preise"||h==="#leistungen")location.replace("/dashboards/"+h);})();</script>\n')
    return seite(
        pfad="/",
        titel=f"KI fürs Büro in Handwerk und Handel – {SITE['name']}",
        beschreibung="Verpasste Anrufe, Angebote, Bestellungen, E-Rechnung: KI-Helfer für kleine Betriebe, mit Demos zum Ausprobieren. Raum Bremen und remote.",
        inhalt=inhalt,
        jsonld=[unternehmen_ld()],
        skripte=umleitung + f'<script src="/assets/start.js?v={SITE["version"]}" defer></script>\n',
    )


def wissen_index(artikel):
    themen = sorted({a["thema"] for a in artikel})
    filter_html = ""
    if len(themen) > 1:
        knoepfe = '<button type="button" aria-pressed="true" data-thema="">Alle</button>' + "".join(
            f'<button type="button" aria-pressed="false" data-thema="{e(t)}">{e(t)}</button>' for t in themen)
        filter_html = f'<div class="filter" role="group" aria-label="Nach Thema filtern">{knoepfe}</div>'
    karten = "\n".join(
        f'<div data-thema="{e(a["thema"])}">{karte(a, "h2")}</div>' for a in artikel
    ) or "<p>Die ersten Artikel erscheinen in Kürze.</p>"
    inhalt = kopf("Praxiswissen",
                  "Kennzahlen, Excel, DATEV und Power BI: kurze Artikel für Unternehmerinnen und Unternehmer, die ihre Zahlen besser nutzen wollen. "
                  'Neue Artikel auch per <a href="/feed.xml">RSS-Feed</a>.',
                  [("Start", "/"), ("Praxiswissen", "/wissen/")]) + f"""
<section class="eng">
  <div class="wrap">
    {filter_html}
    <div class="artikel-liste">
{karten}
    </div>
  </div>
</section>
{cta()}"""
    skript = """<script>
(function(){var b=document.querySelectorAll('.filter button'),k=document.querySelectorAll('.artikel-liste > [data-thema]');
b.forEach(function(x){x.addEventListener('click',function(){var t=x.getAttribute('data-thema');
b.forEach(function(y){y.setAttribute('aria-pressed',y===x?'true':'false');});
k.forEach(function(c){c.hidden=!!t&&c.getAttribute('data-thema')!==t;});});});})();
</script>
"""
    return seite(pfad="/wissen/", titel=f"Praxiswissen zu Kennzahlen und Power BI – {SITE['name']}",
                 beschreibung="Praxisnahe Artikel zu Kennzahlen, Excel, DATEV und Power BI für Selbstständige und Mittelstand.",
                 inhalt=inhalt, aktiv="/wissen/", skripte=skript,
                 jsonld=[{"@context": "https://schema.org", "@type": "Blog", "name": f"{SITE['name']} – Praxiswissen",
                          "url": URL + "/wissen/", "inLanguage": "de-DE",
                          "publisher": {"@id": URL + "/#unternehmen"}}])


def cta(titel="Ihre Zahlen, auf einen Blick?",
        text="Im kostenlosen Erstgespräch (15 Minuten) schauen wir gemeinsam, welche Auswertungen Ihnen am meisten bringen.",
        betreff="Erstgespräch Dashboard"):
    k = SITE["kontakt"]
    return f"""<section class="eng">
  <div class="wrap">
    <div class="contact">
      <div>
        <h2>{e(titel)}</h2>
        <p>{e(text)}</p>
        <a class="btn" href="mailto:{e(k['email'])}?subject={quote(betreff)}">Erstgespräch per E-Mail anfragen</a>
      </div>
      <ul class="contact-list">
        <li><small>Telefon</small><a href="{e(k['telefon_link'])}">{e(k['telefon'])}</a></li>
        <li><small>E-Mail</small><a href="mailto:{e(k['email'])}">{e(k['email'])}</a></li>
      </ul>
    </div>
  </div>
</section>"""


def artikelseite(a, alle):
    andere = [x for x in alle if x["slug"] != a["slug"]]
    andere.sort(key=lambda x: (x["thema"] != a["thema"], -x["datum"].toordinal()))
    weitere = ""
    if andere:
        weitere = ('<section class="flaeche"><div class="wrap"><h2>Weiterlesen</h2><div class="artikel-raster">'
                   + "\n".join(karte(x) for x in andere[:3]) + "</div></div></section>")
    toc = ""
    if len(a["inhalt"]) >= 3:
        toc = ('<nav class="toc" aria-label="Inhalt"><strong>Inhalt</strong><ul>'
               + "".join(f'<li><a href="#{e(an)}">{inline(t)}</a></li>' for an, t in a["inhalt"])
               + "</ul></nav>")
    unter = (f'<span class="thema-tag">{e(a["thema"])}</span> <time datetime="{a["datum"].isoformat()}">{datum_lang(a["datum"])}</time>'
             f' · {a["minuten"]} Min. Lesezeit · {e(SITE["autor"])}')
    inhalt = kopf(e(a["titel"]), unter, [("Start", "/"), ("Praxiswissen", "/wissen/")]) + f"""
<section class="eng">
  <div class="wrap artikel-wrap">
    <article class="artikel">
      <p class="einleitung">{e(a['beschreibung'])}</p>
      {toc}
      {a['html']}
      <aside class="autor">
        <picture class="autor-bild"><source srcset="/assets/img/john-wellpott-160.webp" type="image/webp"><img src="/assets/img/john-wellpott-160.jpg" width="72" height="72" alt="John Wellpott"></picture>
        <div><strong>{e(SITE['autor'])}</strong><br>{e(SITE['autor_kurz'])}</div>
      </aside>
    </article>
  </div>
</section>
{weitere}
{cta()}"""
    ld = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": a["titel"],
        "description": a["beschreibung"],
        "datePublished": a["datum"].isoformat(),
        "inLanguage": "de-DE",
        "mainEntityOfPage": f"{URL}/wissen/{a['slug']}/",
        "author": {"@type": "Person", "name": SITE["autor"], "url": URL + "/#ueber-mich"},
        "publisher": {"@type": "Organization", "name": SITE["name"], "url": URL + "/"},
    }
    return seite(pfad=f"/wissen/{a['slug']}/", titel=f"{a['titel']} – {SITE['name']}",
                 beschreibung=a["beschreibung"], inhalt=inhalt, typ="article", aktiv="/wissen/", jsonld=[ld])


def agentseite():
    ordner, v = "/assets/bestell-agent", SITE["version"]
    inhalt = kopf("Bestellung rein, Auftrag raus",
                  "Der Bestell-Agent liest PDF, Mail und Fax, vergleicht mit Ihren Stammdaten und fragt nur dort nach, wo etwas nicht passt. "
                  "Probieren Sie es an fünf Bestellungen aus. Alle Firmen und Preise darin sind erfunden.",
                  [("Start", "/"), ("Bestell-Agent", "/bestell-agent/")], thema="bestellungen")
    inhalt += "\n" + (ROOT / "src" / "bestell-agent.html").read_text(encoding="utf-8")
    inhalt += cta("Passt das zu Ihren Bestellungen?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, wie Ihre Bestellungen ankommen, "
                  "welche Warenwirtschaft Sie nutzen und ob sich ein Test lohnt.",
                  "Erstgespräch Bestell-Agent")
    return seite(
        pfad="/bestell-agent/", titel=f"Bestell-Agent: Bestellungen aus PDF, Mail und Fax erfassen – {SITE['name']}",
        beschreibung="Demo zum Ausprobieren: Bestellungen aus PDF, Mail und Fax gegen Stammdaten prüfen und als Importdatei ausgeben. Mit Kosten-Nutzen-Rechner für Ihre eigenen Werte.",
        inhalt=inhalt, aktiv="/#helfer",
        stile=f'<link rel="stylesheet" href="{ordner}/stil.css?v={v}">\n',
        skripte="".join(f'<script src="{ordner}/{n}.js?v={v}" defer></script>\n' for n in ("daten", "regeln", "app")))


def erechnungseite():
    ordner, v = "/assets/e-rechnung", SITE["version"]
    inhalt = kopf("Die Rechnung, die sich selbst einträgt",
                  "Eine E-Rechnung ist eine Datei, aus der Ihre Buchhaltungssoftware Rechnungsnummer, Betrag und IBAN selbst ablesen kann. "
                  "Aus einem normalen PDF muss sie jemand abtippen. Probieren Sie beides aus.",
                  [("Start", "/"), ("E-Rechnung", "/e-rechnung/")], thema="rechnungen")
    inhalt += "\n" + (ROOT / "src" / "e-rechnung.html").read_text(encoding="utf-8")
    inhalt += cta("Womit schreiben Sie heute Ihre Rechnungen?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, was Ihr Programm schon kann und was noch fehlt.",
                  "Erstgespräch E-Rechnung")
    return seite(
        pfad="/e-rechnung/", titel=f"E-Rechnung einfach erklärt, mit Demo zum Ausprobieren – {SITE['name']}",
        beschreibung="Was ist eine E-Rechnung und wofür ist sie gut? Eine Rechnung selbst abtippen, dann einlesen lassen und in die Datei schauen. Mit Beispieldateien und Fristen für 2027 und 2028.",
        inhalt=inhalt, aktiv="/#helfer",
        stile=f'<link rel="stylesheet" href="/assets/bestell-agent/stil.css?v={v}">\n<link rel="stylesheet" href="{ordner}/stil.css?v={v}">\n',
        skripte="".join(f'<script src="{ordner}/{n}.js?v={v}" defer></script>\n' for n in ("regeln", "app")))


def rueckrufseite():
    ordner, v = "/assets/rueckruf-agent", SITE["version"]
    inhalt = kopf("Anruf verpasst, Auftrag behalten",
                  "Der Rückruf-Agent geht ans Telefon, wenn Sie gerade nicht können. Er fragt nach, worum es geht, und schickt Ihnen eine Nachricht "
                  "mit allem, was Sie für den Rückruf brauchen. Hören Sie sich drei Anrufe an. Betrieb, Personen und Nummern sind erfunden, "
                  "alle Stimmen sind computererzeugt.",
                  [("Start", "/"), ("Rückruf-Agent", "/rueckruf-agent/")], thema="anrufe")
    inhalt += "\n" + (ROOT / "src" / "rueckruf-agent.html").read_text(encoding="utf-8")
    inhalt += cta("Wer geht bei Ihnen ran, wenn Sie arbeiten?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, welche Anrufe bei Ihnen liegen bleiben "
                  "und ob sich ein Agent dafür lohnt.",
                  "Erstgespräch Rückruf-Agent")
    return seite(
        pfad="/rueckruf-agent/", titel=f"Rückruf-Agent: KI nimmt verpasste Anrufe an – {SITE['name']}",
        beschreibung="Drei Hörproben: Eine KI nimmt Anrufe für einen Handwerksbetrieb an, fragt nach und schickt dem Chef eine kurze Nachricht. Mit Kosten-Nutzen-Rechner für Ihre eigenen Werte.",
        inhalt=inhalt, aktiv="/#helfer",
        stile=f'<link rel="stylesheet" href="/assets/bestell-agent/stil.css?v={v}">\n<link rel="stylesheet" href="{ordner}/stil.css?v={v}">\n',
        skripte="".join(f'<script src="{ordner}/{n}.js?v={v}" defer></script>\n' for n in ("daten", "rechnung", "app")))


def angebotsseite():
    ordner, v = "/assets/angebots-agent", SITE["version"]
    inhalt = kopf("Kurz eingesprochen, Angebot geschrieben",
                  "Nach dem Termin sprechen Sie ins Handy, was Sie gesehen haben. Der Angebots-Agent macht daraus einen Entwurf mit Ihren Preisen "
                  "und fragt nach, wenn etwas fehlt. Probieren Sie es an drei Nachrichten aus. Betrieb, Kunden und Preise sind erfunden, "
                  "die Stimme ist computererzeugt.",
                  [("Start", "/"), ("Angebots-Agent", "/angebots-agent/")], thema="angebote")
    inhalt += "\n" + (ROOT / "src" / "angebots-agent.html").read_text(encoding="utf-8")
    inhalt += cta("Wann schreiben Sie Ihre Angebote?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, wie Sie heute kalkulieren, "
                  "was Ihr Programm schon kann und ob sich ein Test lohnt.",
                  "Erstgespräch Angebots-Agent")
    return seite(
        pfad="/angebots-agent/", titel=f"Angebots-Agent: Angebote per Sprachnachricht schreiben – {SITE['name']}",
        beschreibung="Demo zum Ausprobieren: Ein Malerbetrieb spricht nach dem Termin eine Nachricht ein, daraus wird ein Angebot mit eigenen Preisen. Mit Kosten-Nutzen-Rechner für Ihre Werte.",
        inhalt=inhalt, aktiv="/#helfer",
        stile="".join(f'<link rel="stylesheet" href="{o}/stil.css?v={v}">\n' for o in ("/assets/bestell-agent", "/assets/rueckruf-agent", ordner)),
        skripte="".join(f'<script src="{ordner}/{n}.js?v={v}" defer></script>\n' for n in ("daten", "regeln", "app")))


def chefreportseite():
    ordner, v = "/assets/chef-report", SITE["version"]
    inhalt = kopf("Montags wissen, wo Sie stehen",
                  "Der Chef-Report macht aus fünf Listen eine Seite: was heute zu tun ist, ob die zugesagten Termine halten und was in den nächsten vier Wochen auf das Konto zukommt. "
                  "Sehen Sie sich drei Montage in einer Tischlerei an. Betrieb, Kunden und Zahlen sind erfunden.",
                  [("Start", "/"), ("Chef-Report", "/chef-report/")], thema="zahlen")
    inhalt += "\n" + (ROOT / "src" / "chef-report.html").read_text(encoding="utf-8")
    inhalt += cta("Was würden Sie montags gern wissen?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, wo Ihre Zahlen heute liegen "
                  "und ob sich ein Report dafür lohnt.",
                  "Erstgespräch Chef-Report")
    return seite(
        pfad="/chef-report/", titel=f"Chef-Report: Umsatz, Termine und Konto auf einer Seite – {SITE['name']}",
        beschreibung="Demo zum Ausprobieren: Jeden Montag eine Seite mit Umsatz, offenen Rechnungen, zugesagten Terminen und einer Kontovorschau für vier Wochen. Jede Zahl lässt sich nachrechnen. Mit Kosten-Nutzen-Rechner.",
        inhalt=inhalt, aktiv="/#helfer",
        stile=f'<link rel="stylesheet" href="/assets/bestell-agent/stil.css?v={v}">\n<link rel="stylesheet" href="{ordner}/stil.css?v={v}">\n',
        skripte="".join(f'<script src="{ordner}/{n}.js?v={v}" defer></script>\n' for n in ("daten", "regeln", "app")))


def dashboardseite():
    inhalt = kopf("Ihre Zahlen auf einen Blick",
                  "Aus Excel, DATEV oder Ihrer Warenwirtschaft baue ich Power-BI-Dashboards für Vertrieb, Lager und Liquidität. "
                  "Sie aktualisieren sich selbst und haben einen festen Preis.",
                  [("Start", "/"), ("Dashboards", "/dashboards/")])
    inhalt += "\n" + (ROOT / "src" / "dashboards.html").read_text(encoding="utf-8") + cta()
    return seite(
        pfad="/dashboards/", titel=f"Power-BI-Dashboards zum Festpreis – {SITE['name']}",
        beschreibung="Power-BI-Dashboards für Vertrieb, Lager und Liquidität aus Excel, DATEV oder Warenwirtschaft. Mit Beispiel und Festpreisen, Raum Bremen und remote.",
        inhalt=inhalt, aktiv="/dashboards/",
        skripte=f'<script src="/assets/demo.js?v={SITE["version"]}" defer></script>\n')


def haendlerseite():
    inhalt = kopf("Weniger Büroarbeit für Händler im Raum Bremen",
                  "Bestellungen, Lieferantenrechnungen und Kennzahlen: Ich nehme kleinen Handelsbetrieben wiederkehrende Büroarbeit ab, "
                  "mit Helfern, die Sie vorher mit Ihren eigenen Fällen testen.",
                  [("Start", "/"), ("Für Händler", "/fuer-haendler/")])
    inhalt += "\n" + (ROOT / "src" / "fuer-haendler.html").read_text(encoding="utf-8")
    inhalt += cta("Wo bleibt bei Ihnen die Zeit?",
                  "Im kostenlosen Erstgespräch (15 Minuten) schauen wir, welche Aufgabe sich bei Ihnen zuerst lohnt.",
                  "Erstgespräch Handel")
    ld = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "Automatisierung und Power-BI-Dashboards für Händler",
        "provider": {"@id": URL + "/#unternehmen"},
        "areaServed": ["Bremen", "Stuhr", "Weyhe", "Delmenhorst", "Syke"],
        "url": URL + "/fuer-haendler/",
    }
    return seite(
        pfad="/fuer-haendler/", titel=f"Für Händler im Raum Bremen: Bestellungen, E-Rechnung, Kennzahlen – {SITE['name']}",
        beschreibung="Weniger Büroarbeit für Händler in Bremen, Stuhr, Weyhe und Delmenhorst: Bestellungen automatisch erfassen, E-Rechnungen empfangen, Kennzahlen im Dashboard. Vorher mit eigenen Fällen testen.",
        inhalt=inhalt, jsonld=[ld])


def rechtsseite(slug, titel):
    text = (ROOT / "src" / f"{slug}.html").read_text(encoding="utf-8")
    inhalt = kopf(titel, krumen=[("Start", "/")]) + f"""
<section class="eng">
  <div class="wrap rechtliches">
{text}
  </div>
</section>"""
    return seite(pfad=f"/{slug}/", titel=f"{titel} – {SITE['name']}",
                 beschreibung=f"{titel} von {SITE['name']}, {SITE['autor']}, Stuhr.", inhalt=inhalt)


def fehlerseite():
    inhalt = kopf("Seite nicht gefunden",
                  'Diese Adresse gibt es (nicht mehr). Zur <a href="/">Startseite</a> oder zum <a href="/wissen/">Praxiswissen</a>.')
    return seite(pfad="/404.html", titel=f"Seite nicht gefunden – {SITE['name']}",
                 beschreibung="Diese Seite gibt es nicht.", inhalt=inhalt)


def feed(artikel):
    def rfc822(d):
        tage = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        return f"{tage[d.weekday()]}, {d.day:02d} {mon[d.month - 1]} {d.year} 08:00:00 +0100"

    items = "".join(f"""
  <item>
    <title>{e(a['titel'])}</title>
    <link>{URL}/wissen/{a['slug']}/</link>
    <guid>{URL}/wissen/{a['slug']}/</guid>
    <pubDate>{rfc822(a['datum'])}</pubDate>
    <category>{e(a['thema'])}</category>
    <description>{e(a['beschreibung'])}</description>
  </item>""" for a in artikel[:20])
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>{e(SITE['name'])} – Praxiswissen</title>
  <link>{URL}/wissen/</link>
  <description>Artikel zu Kennzahlen, Excel, DATEV und Power BI.</description>
  <language>de-de</language>{items}
</channel>
</rss>
"""


def sitemap(artikel):
    heute = date.today().isoformat()
    neuester = artikel[0]["datum"].isoformat() if artikel else heute
    eintraege = [("/", heute), ("/bestell-agent/", None), ("/e-rechnung/", None), ("/rueckruf-agent/", None), ("/angebots-agent/", None), ("/chef-report/", None), ("/dashboards/", None), ("/fuer-haendler/", None), ("/wissen/", neuester), ("/impressum/", None), ("/datenschutz/", None)]
    eintraege += [(f"/wissen/{a['slug']}/", a["datum"].isoformat()) for a in artikel]
    zeilen = "".join(
        f"\n  <url>\n    <loc>{URL}{p}</loc>" + (f"\n    <lastmod>{d}</lastmod>" if d else "") + "\n  </url>"
        for p, d in eintraege)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{zeilen}\n</urlset>\n'


def schreibe(rel, text):
    ziel = ROOT / rel
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(text, encoding="utf-8")


def main():
    artikel = lade_artikel()
    # Alte Artikelseiten entfernen, damit gelöschte Artikel nicht online bleiben.
    if (ROOT / "wissen").exists():
        shutil.rmtree(ROOT / "wissen")
    schreibe("index.html", startseite(artikel))
    schreibe("bestell-agent/index.html", agentseite())
    schreibe("e-rechnung/index.html", erechnungseite())
    schreibe("rueckruf-agent/index.html", rueckrufseite())
    schreibe("angebots-agent/index.html", angebotsseite())
    schreibe("chef-report/index.html", chefreportseite())
    schreibe("dashboards/index.html", dashboardseite())
    schreibe("fuer-haendler/index.html", haendlerseite())
    schreibe("wissen/index.html", wissen_index(artikel))
    for a in artikel:
        schreibe(f"wissen/{a['slug']}/index.html", artikelseite(a, artikel))
    schreibe("impressum/index.html", rechtsseite("impressum", "Impressum"))
    schreibe("datenschutz/index.html", rechtsseite("datenschutz", "Datenschutzerklärung"))
    schreibe("404.html", fehlerseite())
    schreibe("feed.xml", feed(artikel))
    schreibe("sitemap.xml", sitemap(artikel))
    schreibe("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {URL}/sitemap.xml\n")
    print(f"Fertig: Startseite, Bestell-Agent, E-Rechnung, Rückruf-Agent, Angebots-Agent, Chef-Report, Dashboards, Für Händler, {len(artikel)} Artikel, Rechtstexte, Feed, Sitemap.")


if __name__ == "__main__":
    main()
