// Rendert die Social-Posts einer Woche aus <ordner>/folien.json:
// Instagram-Folien als JPEG (1080 x 1350), Instagram-Reels als MP4 (1080 x 1920, mit Sprecher und Jingle)
// und LinkedIn-Karussells als PDF.
// Aufruf: node tools/social/render.mjs content/social/2027-01-04-ki-excel [datei …]
// Ohne weitere Angabe werden alle Decks gerendert, sonst nur die genannten.
// Braucht Node und Playwright (Chromium), für Reels ffmpeg, sowie die Schriften Inter, Inter Display und JetBrains Mono.
// Aufbau von folien.json und alle Folientypen: tools/social/README.md
// Bricht mit Fehler ab, wenn Text über den Folienrand oder in die Fußzeile läuft.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const OUT = process.argv[2];
if (!OUT) { console.error('Aufruf: node tools/social/render.mjs <ordner mit folien.json>'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(path.join(OUT, 'folien.json'), 'utf8'));
const NUR = process.argv.slice(3);
const here = path.dirname(new URL(import.meta.url).pathname);
const bild = (datei) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(here, datei)).toString('base64');
const foto = bild('john-wellpott-800.jpg');

const zeichen = fs.readFileSync(path.join(here, '../../assets/favicon.svg'), 'utf8');
const logo = (s = 44) => zeichen.replace(/ width="\d+" height="\d+">/, ` width="${s}" height="${s}">`);

const CSS = `
:root{--tiefsee:#0f2a3d;--weser:#1f5f8b;--weser-hell:#4f9fd1;--kran:#f2b33d;--kran-dunkel:#d9971c;--seegras:#2e8b7a;--watt:#eaf1f5;--nebel:#f6f9fb;--linie:#d6e1e9;--ink-2:#3c5466;--ink-3:#6a8090}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px}
body{font-family:Inter,sans-serif;color:var(--tiefsee);-webkit-font-smoothing:antialiased}
.s{width:1080px;height:1350px;padding:80px 84px 72px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:var(--nebel)}
.s.dark{background:var(--tiefsee);color:#fff}
.s.gelb{background:var(--kran)}
.kopf{display:flex;align-items:center;justify-content:space-between;font-family:'Inter Display';font-weight:600;font-size:30px;letter-spacing:-.01em;position:relative}
.kopf .marke{display:flex;align-items:center;gap:16px}
.kopf .marke img{width:44px;height:44px;border-radius:50%;object-fit:cover}
.kopf .zahl{font-family:Inter;font-weight:500;font-size:26px;color:var(--ink-3)}
.dark .kopf .zahl{color:#9fb3c2}
.fuss{margin-top:auto;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:var(--ink-3);font-weight:500;position:relative}
.dark .fuss{color:#9fb3c2}
.gelb .fuss{color:var(--tiefsee)}
.weiter{display:flex;align-items:center;gap:12px;font-weight:600;color:var(--weser)}
.dark .weiter{color:var(--kran)}
.kicker{font-family:'Inter Display';font-weight:700;font-size:28px;letter-spacing:.08em;text-transform:uppercase;color:var(--weser)}
.dark .kicker{color:var(--kran)}
h1{font-family:'Inter Display';font-weight:800;font-size:104px;line-height:1.02;letter-spacing:-.035em}
.unter{font-size:42px;line-height:1.3;color:#c9d7e1;font-weight:500;margin-top:34px;max-width:820px}
.titelblock{margin-top:150px}
.balken{position:absolute;right:84px;bottom:190px;display:flex;align-items:flex-end;gap:22px}
.balken div{width:74px;border-radius:10px}
/* Inhaltsfolien */
.fehlerkopf{display:flex;align-items:flex-start;gap:28px;margin-top:76px}
.nr{flex:none;width:84px;height:84px;border-radius:22px;background:var(--kran);display:flex;align-items:center;justify-content:center;font-family:'Inter Display';font-weight:800;font-size:48px;color:var(--tiefsee);margin-top:4px}
h2{font-family:'Inter Display';font-weight:800;font-size:76px;line-height:1.04;letter-spacing:-.03em}
.vergleich{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.mitte{flex:1;display:flex;flex-direction:column;justify-content:center;padding:40px 0 30px}
.karte{background:#fff;border:2px solid var(--linie);border-radius:24px;padding:26px 22px 28px}
.karte .etikett{display:inline-flex;align-items:center;gap:10px;font-weight:700;font-size:24px;letter-spacing:.04em;text-transform:uppercase;margin-bottom:22px}
.karte.vorher .etikett{color:var(--kran-dunkel)}
.karte.besser{border-color:var(--seegras)}
.karte.besser .etikett{color:var(--seegras)}
.punkt{width:16px;height:16px;border-radius:50%}
table{border-collapse:collapse;width:100%;font-size:28px}
td.r{font-variant-numeric:tabular-nums}
th{text-align:left;font-weight:600;color:var(--ink-3);font-size:22px;padding:0 10px 12px;border-bottom:2px solid var(--linie)}
td{padding:15px 10px;border-bottom:1px solid #e6edf2;white-space:nowrap}
td.r,th.r{text-align:right}
td.merge{vertical-align:middle;background:#fdf3de;border-right:2px solid #f4d38f;font-weight:600}
td.falsch{color:#b4570f;font-weight:600}
tr.summe td{font-weight:800;background:#fdf3de}
tr.gelbz td{background:#fdeac2}
tr.gruenz td{background:#d5ece7}
.notiz{font-size:24px;color:var(--ink-3);margin-top:16px;font-style:italic}
.tipp{margin-top:44px;background:#fff;border-left:10px solid var(--seegras);border-radius:0 20px 20px 0;padding:32px 36px;font-size:42px;line-height:1.3;font-weight:600}
.tipp b{color:var(--seegras)}
.text{font-size:40px;line-height:1.35;font-weight:500;color:var(--ink-2);margin-top:44px}
/* Schlussfolie */
.schluss h2{font-size:88px;margin-top:150px}
.schluss .ruf{font-size:42px;line-height:1.3;font-weight:600;margin-top:44px;max-width:860px}
.person{display:flex;align-items:center;gap:28px;margin-top:70px}
.person img{width:132px;height:132px;border-radius:50%;object-fit:cover;border:5px solid #fff}
.person .name{font-family:'Inter Display';font-weight:700;font-size:36px}
.person .rolle{font-size:26px;color:var(--ink-2);margin-top:4px}
/* Handgriff */
.tasten{display:flex;align-items:center;gap:34px;margin-top:64px}
.taste{background:#fff;border:3px solid var(--linie);border-radius:30px;box-shadow:0 12px 0 var(--linie);padding:34px 56px;font-family:'Inter Display';font-weight:800;font-size:120px;line-height:1}
.plus{font-family:'Inter Display';font-weight:700;font-size:90px;color:var(--ink-3)}
.zitat{margin-top:56px;background:#fff;border:3px solid var(--linie);border-radius:30px;box-shadow:0 12px 0 var(--linie);padding:40px 48px;font-family:'JetBrains Mono';font-weight:600;font-size:46px;line-height:1.35}
.liste{list-style:none;margin-top:44px;display:flex;flex-direction:column;gap:20px}
.liste li{display:flex;gap:22px;font-size:38px;line-height:1.3;font-weight:500}
.haken{flex:none;width:48px;height:48px;border-radius:14px;background:var(--seegras);display:flex;align-items:center;justify-content:center;margin-top:2px}
code{font-family:'JetBrains Mono';font-size:.9em;background:var(--watt);padding:2px 10px;border-radius:8px}
/* Checkliste */
.check{list-style:none;margin-top:40px;display:flex;flex-direction:column;gap:14px}
.check li{display:flex;gap:26px;align-items:flex-start;background:#fff;border:2px solid var(--linie);border-radius:20px;padding:16px 26px}
.box{flex:none;width:46px;height:46px;border:4px solid var(--weser);border-radius:10px;margin-top:4px}
.check .t{font-size:33px;font-weight:700;line-height:1.2}
.check .u{font-size:25px;color:var(--ink-3);margin-top:6px}
/* Beispielrechnung */
.beispiel{align-self:flex-start;margin-top:64px;background:var(--kran);color:var(--tiefsee);border-radius:14px;padding:10px 20px;font-family:'Inter Display';font-weight:800;font-size:26px;letter-spacing:.08em;text-transform:uppercase}
.rechnung{margin-top:40px;display:flex;flex-direction:column;gap:14px}
.rechnung .zeile{display:flex;align-items:baseline;justify-content:space-between;gap:24px;background:#fff;border:2px solid var(--linie);border-radius:20px;padding:22px 28px}
.rechnung .t{font-size:34px;font-weight:600;line-height:1.25}
.rechnung .w{flex:none;font-family:'Inter Display';font-weight:800;font-size:46px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rechnung .zeile.kosten .w{color:var(--kran-dunkel)}
.rechnung .zeile.ergebnis{background:var(--tiefsee);border-color:var(--tiefsee);color:#fff}
.rechnung .zeile.ergebnis .w{color:var(--kran);font-size:56px}
.annahmen{font-size:24px;line-height:1.35;color:var(--ink-3);margin-top:22px}
.reel .rechnung .zeile{padding:20px 26px}
/* Liste mit Etiketten (z. B. Wochentage) */
.punkte{list-style:none;margin-top:56px;display:flex;flex-direction:column;gap:22px}
.punkte li{display:flex;gap:28px;align-items:flex-start;background:#fff;border:2px solid var(--linie);border-radius:24px;padding:26px 30px}
.punkte .et{flex:none;min-width:96px;height:72px;padding:0 18px;border-radius:18px;background:var(--tiefsee);color:var(--kran);display:flex;align-items:center;justify-content:center;font-family:'Inter Display';font-weight:800;font-size:34px}
.punkte .t{font-size:38px;font-weight:700;line-height:1.2}
.punkte .u{font-size:29px;color:var(--ink-3);margin-top:8px;line-height:1.3}
/* Vorstellung mit großem Foto */
.s.foto{background:#111;color:#fff;padding:0}
.s.foto .bild{position:absolute;left:0;top:0;width:1080px;height:1080px;object-fit:cover}
.s.foto .verlauf{position:absolute;left:0;top:560px;width:1080px;height:790px;background:linear-gradient(to bottom,rgba(15,42,61,0) 0%,rgba(15,42,61,.92) 52%,#0f2a3d 70%)}
.s.foto .innen{position:relative;height:100%;padding:80px 84px 72px;display:flex;flex-direction:column}
.s.foto .kopf .zahl{color:#c9d7e1}
.s.foto .kopf svg rect:first-child{fill:#1f3b52}
.s.foto .fuss{color:#9fb3c2;margin-top:0}
.s.foto .weiter{color:var(--kran)}
.s.foto .unten{margin-top:auto;margin-bottom:56px}
.s.foto h1{font-size:96px}
/* Reel 1080 x 1920: Inhalt bleibt in der sicheren Zone, oben Platz für die Instagram-Leiste,
   unten für Name und Bildunterschrift, rechts für die Knöpfe */
.s.reel{height:1920px;padding:220px 130px 400px 84px}
.reel .titelblock{margin-top:120px}
.reel .balken{right:130px;bottom:540px}
.reel .fehlerkopf{margin-top:44px}
.reel .mitte{padding:18px 0 10px}
.reel .vergleich{grid-template-columns:1fr;gap:24px}
.reel .karte{padding:22px 24px 24px}
.reel .karte .etikett{margin-bottom:12px}
.reel table{font-size:30px}
.reel td{padding:12px 10px}
.reel .tipp{margin-top:28px;font-size:38px;padding:28px 32px}
.reel.schluss h2{margin-top:110px}
/* Story: oben Platz für Profilzeile, unten frei für den Link-Sticker */
.s.reel.story{padding:250px 84px 760px 84px}
.story .titelblock{margin-top:40px}
.story .balken{display:none}
.s.foto.reel{padding:0}
.s.foto.reel .bild{height:1340px}
.s.foto.reel .verlauf{top:760px;height:1160px;background:linear-gradient(to bottom,rgba(15,42,61,0) 0%,rgba(15,42,61,.92) 40%,#0f2a3d 55%)}
.s.foto.reel .innen{padding:220px 130px 400px 84px}
`;

const hakenSvg = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const pfeil = `<svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Marke: "wellpott" (Instagram @wellpott.analytics) oder "person" (Johns LinkedIn-Profil, ohne Firmenauftritt)
const MARKEN = {
  wellpott: { kopf: () => `${logo()}<span>Wellpott Analytics</span>`, fuss: 'wellpott-analytics.de', rolle: 'Power BI, Excel und KI für den Mittelstand' },
  person: { kopf: () => `<img src="${foto}" alt=""><span>John Wellpott</span>`, fuss: '', rolle: 'Daten, Excel und KI in der Praxis' },
};

// Baut eine Tabelle. spalten: ["Kunde", {"t":"Umsatz","r":true}]
// zeilen: [["A","1.200"], {"cls":"summe","zellen":[{"t":"Summe","colspan":2},"2.000"]}]
// Zelle: Text oder {"t", "cls" (merge|falsch), "rowspan", "colspan"}. Spalten mit r werden rechtsbündig.
const tabelle = ({ spalten, zeilen }) => {
  const sp = spalten.map(s => (typeof s === 'string' ? { t: s } : s));
  const belegt = new Array(sp.length).fill(0);
  const rows = zeilen.map(z => {
    const { zellen, cls } = Array.isArray(z) ? { zellen: z } : z;
    let k = 0;
    const tds = zellen.map(c => {
      const zelle = typeof c === 'string' ? { t: c } : c;
      while (k < sp.length && belegt[k] > 0) k++;
      const klassen = [zelle.cls, sp[k] && sp[k].r ? 'r' : ''].filter(Boolean).join(' ');
      const breite = zelle.colspan || 1;
      if (zelle.rowspan) for (let j = 0; j < breite; j++) belegt[k + j] = zelle.rowspan;
      k += breite;
      return `<td${klassen ? ` class="${klassen}"` : ''}${zelle.rowspan ? ` rowspan="${zelle.rowspan}"` : ''}${zelle.colspan ? ` colspan="${zelle.colspan}"` : ''}>${zelle.t}</td>`;
    }).join('');
    for (let j = 0; j < belegt.length; j++) if (belegt[j] > 0) belegt[j]--;
    return `<tr${cls ? ` class="${cls}"` : ''}>${tds}</tr>`;
  }).join('');
  return `<table><tr>${sp.map(s => `<th${s.r ? ' class="r"' : ''}>${s.t}</th>`).join('')}</tr>${rows}</table>`;
};

const render = (f, ctx) => {
  const { i, n, weiter, marke, reel, story } = ctx;
  const R = reel ? (story ? ' reel story' : ' reel') : '';
  const kopf = `<div class="kopf"><div class="marke">${marke.kopf()}</div>${n > 1 && !reel ? `<span class="zahl">${i} / ${n}</span>` : ''}</div>`;
  const fuss = (w = weiter) => `<div class="fuss"><span>${marke.fuss}</span>${w ? `<span class="weiter">${w} ${pfeil}</span>` : ''}</div>`;
  const kopfMitNr = (nr, h2, stil = '') => `<div class="fehlerkopf" data-auf>${nr ? `<div class="nr">${nr}</div>` : ''}<h2${stil}>${h2}</h2></div>`;
  switch (f.typ) {
    case 'titel':
      return `<div class="s dark${R}">${kopf}
<div class="titelblock"><div class="kicker" data-auf>${f.kicker}</div><h1 style="margin-top:26px" data-auf>${f.h1}</h1><div class="unter" data-auf>${f.unter || ''}</div></div>
<div class="balken" data-auf><div style="height:120px;background:#2e8b7a"></div><div style="height:190px;background:#4f9fd1"></div><div style="height:270px;background:#f2b33d"></div></div>
${fuss()}</div>`;
    case 'vergleich': {
      const karte = (art, label, farbe, t) => `<div class="karte ${art}" data-auf><div class="etikett"><span class="punkt" style="background:var(${farbe})"></span>${label}</div>${tabelle(t)}${t.notiz ? `<div class="notiz">${t.notiz}</div>` : ''}</div>`;
      return `<div class="s${R}">${kopf}
${kopfMitNr(f.nr, f.h2)}
<div class="mitte"><div class="vergleich">${karte('vorher', 'Vorher', '--kran-dunkel', f.vorher)}${karte('besser', 'Besser', '--seegras', f.besser)}</div>
<div class="tipp" data-auf>${f.tipp}</div></div>
${fuss()}</div>`;
    }
    case 'schritt':
      return `<div class="s${R}">${kopf}
${kopfMitNr(f.nr, f.h2)}
<div class="mitte">${f.text ? `<div class="text" style="margin-top:0" data-auf>${f.text}</div>` : ''}
${f.punkte ? `<ul class="liste">${f.punkte.map(p => `<li data-auf><span class="haken">${hakenSvg}</span><span>${p}</span></li>`).join('')}</ul>` : ''}
${f.tipp ? `<div class="tipp" data-auf>${f.tipp}</div>` : ''}</div>
${fuss()}</div>`;
    case 'liste':
      return `<div class="s${R}">${kopf}
${f.kicker ? `<div class="kicker" style="margin-top:64px" data-auf>${f.kicker}</div>` : ''}
<h2 style="margin-top:${f.kicker ? 22 : 64}px" data-auf>${f.h2}</h2>
<ul class="punkte">${f.punkte.map(p => `<li data-auf>${p.etikett ? `<span class="et">${p.etikett}</span>` : ''}<div><div class="t">${p.t}</div>${p.u ? `<div class="u">${p.u}</div>` : ''}</div></li>`).join('')}</ul>
${f.tipp ? `<div class="tipp" style="font-size:36px" data-auf>${f.tipp}</div>` : ''}
${fuss()}</div>`;
    case 'handgriff':
      return `<div class="s${R}">${kopf}
<div class="kicker" style="margin-top:64px" data-auf>${f.kicker || 'Handgriff der Woche'}</div>
${f.tasten ? `<div class="tasten" data-auf>${f.tasten.map(t => `<div class="taste">${t}</div>`).join('<div class="plus">+</div>')}</div>` : ''}
${f.zitat ? `<div class="zitat" data-auf>${f.zitat}</div>` : ''}
<h2 style="margin-top:70px;font-size:66px" data-auf>${f.h2}</h2>
${f.punkte ? `<ul class="liste">${f.punkte.map(p => `<li data-auf><span class="haken">${hakenSvg}</span><span>${p}</span></li>`).join('')}</ul>` : ''}
${f.tipp ? `<div class="tipp" style="margin-top:44px;font-size:36px" data-auf>${f.tipp}</div>` : ''}
${fuss()}</div>`;
    case 'checkliste':
      return `<div class="s${R}">${kopf}<h2 style="margin-top:48px;font-size:62px" data-auf>${f.h2}</h2>
<ul class="check">${f.punkte.map(([t, u]) => `<li data-auf><span class="box"></span><div><div class="t">${t}</div>${u ? `<div class="u">${u}</div>` : ''}</div></li>`).join('')}</ul>
${fuss()}</div>`;
    case 'rechnung': {
      // zeilen: [["5 Angebote pro Woche × 30 Min.", "120 Std./Jahr"], ["Kosten im 1. Jahr", "1.560 €", "kosten"], …]
      // dritte Angabe: "kosten" (Wert orange) oder "ergebnis" (dunkle Zeile). Das Wort „Beispielrechnung“ steht immer da.
      const zeile = (z) => {
        const [t, w, cls] = Array.isArray(z) ? z : [z.t, z.w, z.cls];
        return `<div class="zeile${cls ? ` ${cls}` : ''}" data-auf><span class="t">${t}</span><span class="w">${w}</span></div>`;
      };
      return `<div class="s${R}">${kopf}<div class="beispiel">${f.kicker || 'Beispielrechnung'}</div>
<h2 style="margin-top:26px;font-size:64px" data-auf>${f.h2}</h2>
<div class="rechnung">${f.zeilen.map(zeile).join('')}</div>
${f.fazit ? `<div class="tipp" style="margin-top:32px;font-size:36px" data-auf>${f.fazit}</div>` : ''}
${f.annahmen ? `<div class="annahmen">${f.annahmen}</div>` : ''}
${fuss()}</div>`;
    }
    case 'schluss':
      return `<div class="s gelb schluss${R}">${kopf}
<h2 data-auf>${f.h2}</h2><div class="ruf" data-auf>${f.ruf}</div>
<div class="person" data-auf><img src="${foto}" alt=""><div><div class="name">John Wellpott</div><div class="rolle">${f.rolle || marke.rolle}</div></div></div>
${fuss('')}</div>`;
    case 'vorstellung':
      return `<div class="s foto${R}"><img class="bild" src="${foto}" alt=""><div class="verlauf"></div><div class="innen">${kopf}
<div class="unten"><div class="kicker" style="color:var(--kran)" data-auf>${f.kicker}</div><h1 style="margin-top:22px" data-auf>${f.h1}</h1>${f.unter ? `<div class="unter" data-auf>${f.unter}</div>` : ''}</div>
${fuss()}</div></div>`;
    default:
      throw new Error(`Unbekannter Folientyp: ${f.typ}`);
  }
};

const page = (body, hoehe = 1350) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${CSS}html,body{height:${hoehe}px}</style></head><body>${body}</body></html>`;

// Prüft, ob Inhalt über den Rand oder in die Fußzeile läuft. Gibt eine Liste von Befunden zurück.
const pruefe = () => {
  const s = document.querySelector('.s');
  const box = s.getBoundingClientRect();
  const fuss = s.querySelector('.fuss');
  const fussOben = fuss ? fuss.getBoundingClientRect().top : box.bottom;
  // Im Reel liegt rechts die Knopfleiste von Instagram: dort gilt der Innenabstand als Rand.
  const rechts = s.classList.contains('reel') ? box.right - parseFloat(getComputedStyle(s).paddingRight) + 1 : box.right - 40 + 1;
  const befunde = [];
  for (const e of s.querySelectorAll('*')) {
    if (fuss && (e === fuss || fuss.contains(e))) continue;
    if (e.closest('.balken') || e.matches('.bild, .verlauf, .innen, svg, svg *, br')) continue;
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (parseFloat(getComputedStyle(e).flexGrow) > 0) continue; // Füllcontainer wie .mitte
    const name = (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.tagName.toLowerCase()) + ' „' + (e.textContent || '').trim().slice(0, 40) + '“';
    if (r.right > rechts) befunde.push(`rechts über den Rand: ${name}`);
    if (r.bottom > fussOben - 12 && !e.closest('.kopf')) befunde.push(`reicht in die Fußzeile: ${name}`);
    const p = e.parentElement;
    if (p && p !== s && !p.matches('tr, .innen')) {
      const pr = p.getBoundingClientRect();
      if (r.right > pr.right + 1) befunde.push(`breiter als der Kasten: ${name}`);
    }
  }
  return [...new Set(befunde)].slice(0, 6);
};

// ---------- Reels ----------
// Ein Reel zeigt die Folien eines Decks nacheinander und baut jede Folie Stück für Stück auf
// (alle Elemente mit data-auf, in Lesereihenfolge). Mit Sprechertext richtet sich der Aufbau nach der Stimme.

const FPS = 30;
const UEBERGANG = 6; // Bilder pro Einblendung (0,2 s)
const STIMME_START = 0.5; // Sekunden bis zum ersten Wort (davor setzt der Jingle leise ein)
const sanft = (x) => 1 - Math.pow(1 - x, 3);

const dauer = (datei) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', datei]).toString());

// Pausen in der Sprachaufnahme finden (für das Timing der Einblendungen)
const pausen = (datei) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', datei, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'], { encoding: 'utf8' });
  const liste = [];
  let start = null;
  for (const z of r.stderr.split('\n')) {
    const a = z.match(/silence_start: ([\d.]+)/);
    const e = z.match(/silence_end: ([\d.]+)/);
    if (a) start = parseFloat(a[1]);
    if (e && start !== null) { liste.push({ start, ende: parseFloat(e[1]) }); start = null; }
  }
  if (start !== null) liste.push({ start, ende: Infinity });
  return liste;
};

// Zeitpunkte (Sekunden ab Stimmbeginn), an denen die Einheiten mit Sprechertext einsetzen.
// Jede Einheit endet mit einem Satz, also mit einer Pause. Gesucht wird die Folge von Pausen,
// bei der jede Einheit ungefähr so lange dauert, wie ihr Text erwarten lässt (Zeichen plus
// Satzzeichen), und lange Pausen (Satzende) vor kurzen (Komma, Doppelpunkt) gewinnen.
const zeitenAusStimme = (texte, datei, tempo) => {
  const D = dauer(datei);
  const ps = pausen(datei);
  const s0 = ps.length && ps[0].start < 0.05 ? ps[0].ende : 0;
  const letzte = ps[ps.length - 1];
  const s1 = letzte && (letzte.ende === Infinity || letzte.ende >= D - 0.05) ? letzte.start : D;
  const innen = ps.filter(q => q.start > s0 + 0.05 && q.ende < s1 - 0.05);
  const gewicht = texte.map(t => t.length + 10 * (t.match(/[.?!:]/g) || []).length);
  const proZeichen = (s1 - s0) / gewicht.reduce((a, g) => a + g, 0);
  const soll = gewicht.map(g => g * proZeichen);
  const K = texte.length - 1, M = innen.length;
  const dauerKosten = (d, e) => ((d - e) / (0.3 + 0.2 * e)) ** 2;
  const pausenKosten = (m) => {
    const l = innen[m].ende - innen[m].start;
    return -4 * Math.min(l, 0.45) + (l < 0.26 ? 3 : 0);
  };
  let grenzen;
  if (K > 0 && M >= K) {
    // best[k][m]: kleinste Kosten, wenn Einheit k mit Pause m endet
    const best = Array.from({ length: K }, () => new Array(M).fill(Infinity));
    const von = Array.from({ length: K }, () => new Array(M).fill(-1));
    for (let m = 0; m < M; m++) best[0][m] = dauerKosten(innen[m].ende - s0, soll[0]) + pausenKosten(m);
    for (let k = 1; k < K; k++) {
      for (let m = k; m < M; m++) {
        for (let v = k - 1; v < m; v++) {
          if (best[k - 1][v] === Infinity) continue;
          const c = best[k - 1][v] + dauerKosten(innen[m].ende - innen[v].ende, soll[k]) + pausenKosten(m);
          if (c < best[k][m]) { best[k][m] = c; von[k][m] = v; }
        }
      }
    }
    const gesamt = best[K - 1].map((b, m) => b + dauerKosten(s1 - innen[m].ende, soll[K]));
    let m = gesamt.indexOf(Math.min(...gesamt));
    grenzen = new Array(K);
    for (let k = K - 1; k >= 0; k--) { grenzen[k] = innen[m].ende - 0.08; m = von[k][m]; }
  } else {
    // Zu wenige Pausen gefunden: nach Textlänge schätzen
    let t = s0;
    grenzen = soll.slice(0, -1).map(e => (t += e));
  }
  return { zeiten: [s0, ...grenzen].map(z => z / tempo), ende: s1 / tempo };
};

// Mit Wort-Zeitstempeln (ElevenLabs liefert sie bei creative_get_flow_run_status unter "words"):
// Die Einheiten beginnen beim ersten Wort ihres Textes. Das ist genauer als die Pausensuche,
// vor allem bei schnellen Sprechern ohne deutliche Pausen zwischen den Sätzen.
// Datei: <ton ohne .mp3>.woerter.json, Liste aus [Wort, Start, Ende] oder {text, start, end}.
const zeitenAusWoertern = (texte, woerterDatei, datei, tempo) => {
  const woerter = JSON.parse(fs.readFileSync(woerterDatei, 'utf8'))
    .map(w => (Array.isArray(w) ? { text: w[0], start: w[1], end: w[2] } : w))
    .filter(w => !w.type || w.type === 'word');
  const anzahl = texte.map(t => t.split(/\s+/).filter(Boolean).length);
  const summe = anzahl.reduce((a, n) => a + n, 0);
  if (summe !== woerter.length) {
    console.error(`${path.basename(woerterDatei)}: ${woerter.length} Wörter, Sprechtext hat ${summe}. Nehme die Pausensuche.`);
    return null;
  }
  const ps = pausen(datei);
  let k = 0;
  const zeiten = anzahl.map(n => {
    let t = woerter[k].start;
    k += n;
    // auf ein nahes Pausenende legen, die Wortzeiten sind nur ungefähr
    const p = ps.find(q => q.ende !== Infinity && q.ende > t - 0.3 && q.ende < t + 0.15);
    if (p) t = p.ende;
    return Math.max(0, t - 0.08);
  });
  zeiten[0] = woerter[0].start;
  return { zeiten: zeiten.map(z => z / tempo), ende: woerter.at(-1).end / tempo };
};

const reelBauen = async (deck, folien, marke, html) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  // Einheiten je Folie zählen und deren Text holen
  const einheiten = [];
  for (const [k, h] of html.entries()) {
    await laden(h, `${deck.datei} Folie ${k + 1}`, 1920);
    const texte = await p.evaluate(() => [...document.querySelectorAll('[data-auf]')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    if (!texte.length) texte.push('');
    texte.forEach((t, j) => einheiten.push({ folie: k, j, anzeige: t, sprechen: (deck.sprechtext?.[k]?.[j]) || '' }));
  }
  const tempo = deck.tempo || 1;
  const stimme = deck.ton ? path.join(OUT, deck.ton) : null;
  let ende;
  // Zeitplan: Folie 1 steht sofort komplett (Aufhänger und Titelbild), danach baut sich jede Folie auf.
  const gesprochen = einheiten.filter(e => e.folie > 0 && e.sprechen);
  if (stimme) {
    const ersteSprechen = (deck.sprechtext?.[0] || []).join(' ');
    const texte = [ersteSprechen, ...gesprochen.map(x => x.sprechen)].filter(Boolean);
    const woerterDatei = stimme.replace(/\.mp3$/, '.woerter.json');
    const { zeiten, ende: e } = (fs.existsSync(woerterDatei) && zeitenAusWoertern(texte, woerterDatei, stimme, tempo)) || zeitenAusStimme(texte, stimme, tempo);
    const versatz = ersteSprechen ? 1 : 0;
    gesprochen.forEach((x, k) => { x.t = STIMME_START + zeiten[k + versatz]; });
    ende = STIMME_START + e;
  } else {
    // Ohne Stimme: Lesezeit nach Textlänge
    let t = 2.6;
    for (const x of einheiten.filter(e => e.folie > 0)) { x.t = t; t += Math.min(3.2, 0.7 + x.anzeige.length / 20); }
    ende = t;
  }
  einheiten.filter(e => e.folie === 0).forEach(x => { x.t = 0; });
  // Einheiten ohne Sprechertext erscheinen kurz nach der vorigen
  for (const [k, x] of einheiten.entries()) {
    if (x.t !== undefined) continue;
    const vor = einheiten[k - 1].t;
    const nach = einheiten.slice(k + 1).find(e => e.t !== undefined)?.t ?? ende;
    // Erster Teil einer Folie ohne eigenen Satz (z. B. Überschrift): kurz vor dem nächsten Satz,
    // damit die neue Folie nicht mitten im vorigen Satz erscheint.
    x.t = x.j === 0 ? Math.max(vor + (nach - vor) / 2, nach - 0.25) : vor + Math.min(1.1, (nach - vor) / 2);
  }
  // Zeitplan ausgeben, damit man ihn gegen die Aufnahme prüfen kann
  console.error(`${deck.datei} Zeitplan: ` + einheiten.filter(x => x.folie > 0).map(x => `${x.folie + 1}.${x.j + 1}@${x.t.toFixed(2)}`).join(' '));
  const jingle = deck.jingle === false ? null : path.join(here, deck.jingle || 'jingle.mp3');
  const jingleDa = jingle && fs.existsSync(jingle);
  const jingleStart = ende + 0.3;
  const gesamt = jingleDa ? jingleStart + dauer(jingle) + 0.2 : ende + 2.0;

  // Bilder erzeugen
  const bilder = [];
  const zeige = ([j, x]) => {
    document.querySelectorAll('[data-auf]').forEach((e, k) => {
      const v = k < j ? 1 : k === j ? x : 0;
      e.style.opacity = v;
      e.style.transform = v < 1 ? `translateY(${Math.round((1 - v) * 28)}px)` : '';
    });
  };
  const foto = async (dauerS) => {
    const f = path.join(tmp, `b${String(bilder.length).padStart(5, '0')}.jpg`);
    await p.screenshot({ path: f, type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    bilder.push({ f, d: dauerS });
  };
  let aktuelleFolie = -1;
  for (const [k, x] of einheiten.entries()) {
    const naechste = einheiten[k + 1]?.t ?? gesamt;
    if (x.folie !== aktuelleFolie) {
      await p.setContent(page(html[x.folie], 1920), { waitUntil: 'load' });
      await p.evaluate(() => document.fonts.ready);
      aktuelleFolie = x.folie;
    }
    if (x.folie === 0) {
      // Titelfolie steht komplett, nur das letzte Element hält bis zur nächsten Folie
      const letzte = einheiten.filter(e => e.folie === 0).at(-1);
      if (x !== letzte) continue;
      await p.evaluate(zeige, [x.j, 1]);
      await foto(naechste - x.t);
      fs.copyFileSync(bilder.at(-1).f, path.join(OUT, `${deck.datei}-titelbild.jpg`));
      continue;
    }
    const n = Math.max(1, Math.min(UEBERGANG, Math.floor((naechste - x.t) * FPS) - 1));
    for (let b = 1; b <= n; b++) {
      await p.evaluate(zeige, [x.j, sanft(b / n)]);
      await foto(b < n ? 1 / FPS : Math.max(1 / FPS, naechste - x.t - (n - 1) / FPS));
    }
  }

  // Video zusammensetzen
  const liste = path.join(tmp, 'liste.txt');
  fs.writeFileSync(liste, bilder.map(b => `file '${b.f}'\nduration ${b.d.toFixed(4)}`).join('\n') + `\nfile '${bilder.at(-1).f}'\n`);
  const ziel = path.join(OUT, `${deck.datei}.mp4`);
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', liste];
  const spuren = [];
  let filter = '';
  let nr = 1;
  if (stimme) {
    args.push('-i', stimme);
    filter += `[${nr}:a]atempo=${tempo},adelay=${Math.round(STIMME_START * 1000)}:all=1[st];`;
    spuren.push('[st]'); nr++;
  }
  if (jingleDa) {
    args.push('-i', jingle);
    // Kurz und leise zum Einstieg, komplett am Ende
    filter += `[${nr}:a]asplit=2[j1][j2];[j1]atrim=0:1.2,afade=t=out:st=0.3:d=0.9,volume=0.35[ja];[j2]adelay=${Math.round(jingleStart * 1000)}:all=1[jb];`;
    spuren.push('[ja]', '[jb]'); nr++;
  }
  if (spuren.length) {
    filter += `${spuren.join('')}amix=inputs=${spuren.length}:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad,atrim=0:${gesamt.toFixed(3)}[a]`;
    args.push('-filter_complex', filter, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ac', '2');
  } else {
    args.push('-map', '0:v');
  }
  args.push('-vf', `fps=${FPS},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-t', gesamt.toFixed(3), '-movflags', '+faststart', ziel);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.error(`${deck.datei}: ${gesamt.toFixed(1)} s, ${bilder.length} Einzelbilder`);
  return [ziel, path.join(OUT, `${deck.datei}-titelbild.jpg`)];
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();

let fehler = 0;
const laden = async (html, wo, hoehe = 1350) => {
  await p.setViewportSize({ width: 1080, height: hoehe });
  await p.setContent(page(html, hoehe), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const befunde = await p.evaluate(pruefe);
  for (const b of befunde) { console.error(`${wo}: ${b}`); fehler++; }
};

const erzeugt = [];
for (const deck of plan.decks) {
  if (NUR.length && !NUR.includes(deck.datei)) continue;
  const marke = MARKEN[deck.marke || 'wellpott'];
  if (!marke) throw new Error(`Unbekannte Marke: ${deck.marke}`);
  // "wie": Folien eines anderen Decks wiederverwenden (z. B. Reel aus dem Karussell)
  const folien = deck.wie ? plan.decks.find(d => d.datei === deck.wie)?.folien : deck.folien;
  if (!folien) throw new Error(`${deck.datei}: Deck „${deck.wie}“ nicht gefunden`);
  const n = folien.length;
  const pdf = deck.format === 'pdf';
  const reel = deck.format === 'reel';
  // Story: Hochformat wie ein Reel, aber je Folie ein Standbild (JPEG 1080×1920)
  const story = deck.format === 'story';
  const html = folien.map((f, k) => render(f, { i: k + 1, n, marke, reel: reel || story, story, weiter: k < n - 1 && !reel && !story ? (pdf ? 'Weiter' : 'Wischen') : '' }));
  if (reel) {
    const vorher = fehler;
    for (const [k, h] of html.entries()) await laden(h, `${deck.datei} Folie ${k + 1}`, 1920);
    if (fehler === vorher) erzeugt.push(...await reelBauen(deck, folien, marke, html));
    continue;
  }
  const hoehe = story ? 1920 : 1350;
  for (const [k, h] of html.entries()) {
    await laden(h, `${deck.datei} Folie ${k + 1}`, hoehe);
    if (!pdf) {
      const f = path.join(OUT, `${deck.datei}-${String(k + 1).padStart(2, '0')}.jpg`);
      await p.screenshot({ path: f, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1080, height: hoehe } });
      erzeugt.push(f);
    }
  }
  if (pdf) {
    await p.setContent(page(html.map(h => `<div style="page-break-after:always">${h}</div>`).join('')), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `${deck.datei}.pdf`);
    await p.pdf({ path: f, width: '1080px', height: '1350px', printBackground: true, pageRanges: `1-${n}` });
    erzeugt.push(f);
  }
}

await browser.close();
console.log(erzeugt.map(f => path.basename(f)).join('\n'));
if (fehler) { console.error(`\n${fehler} Layout-Befund(e). Text kürzen oder aufteilen, dann neu rendern.`); process.exit(1); }
