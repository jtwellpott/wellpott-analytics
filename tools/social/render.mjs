// Rendert die Social-Posts einer Woche aus <ordner>/folien.json:
// Instagram-Folien als JPEG (1080 x 1350) und LinkedIn-Karussells als PDF.
// Aufruf: node tools/social/render.mjs content/social/2027-01-04-ki-excel
// Braucht Node und Playwright (Chromium) sowie die Schriften Inter, Inter Display und JetBrains Mono.
// Aufbau von folien.json und alle Folientypen: tools/social/README.md
// Bricht mit Fehler ab, wenn Text über den Folienrand oder in die Fußzeile läuft.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
if (!OUT) { console.error('Aufruf: node tools/social/render.mjs <ordner mit folien.json>'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(path.join(OUT, 'folien.json'), 'utf8'));
const here = path.dirname(new URL(import.meta.url).pathname);
const bild = (datei) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(here, datei)).toString('base64');
const foto = bild('john-wellpott-800.jpg');

const logo = (s = 44) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0f2a3d"/><rect x="7" y="17" width="5" height="9" rx="1" fill="#2e8b7a"/><rect x="13.5" y="12" width="5" height="14" rx="1" fill="#4f9fd1"/><rect x="20" y="6" width="5" height="20" rx="1" fill="#f2b33d"/></svg>`;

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
.dark .kopf svg rect:first-child{fill:#1f3b52}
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
  const { i, n, weiter, marke } = ctx;
  const kopf = `<div class="kopf"><div class="marke">${marke.kopf()}</div>${n > 1 ? `<span class="zahl">${i} / ${n}</span>` : ''}</div>`;
  const fuss = (w = weiter) => `<div class="fuss"><span>${marke.fuss}</span>${w ? `<span class="weiter">${w} ${pfeil}</span>` : ''}</div>`;
  const kopfMitNr = (nr, h2, stil = '') => `<div class="fehlerkopf">${nr ? `<div class="nr">${nr}</div>` : ''}<h2${stil}>${h2}</h2></div>`;
  switch (f.typ) {
    case 'titel':
      return `<div class="s dark">${kopf}
<div class="titelblock"><div class="kicker">${f.kicker}</div><h1 style="margin-top:26px">${f.h1}</h1><div class="unter">${f.unter || ''}</div></div>
<div class="balken"><div style="height:120px;background:#2e8b7a"></div><div style="height:190px;background:#4f9fd1"></div><div style="height:270px;background:#f2b33d"></div></div>
${fuss()}</div>`;
    case 'vergleich': {
      const karte = (art, label, farbe, t) => `<div class="karte ${art}"><div class="etikett"><span class="punkt" style="background:var(${farbe})"></span>${label}</div>${tabelle(t)}${t.notiz ? `<div class="notiz">${t.notiz}</div>` : ''}</div>`;
      return `<div class="s">${kopf}
${kopfMitNr(f.nr, f.h2)}
<div class="mitte"><div class="vergleich">${karte('vorher', 'Vorher', '--kran-dunkel', f.vorher)}${karte('besser', 'Besser', '--seegras', f.besser)}</div>
<div class="tipp">${f.tipp}</div></div>
${fuss()}</div>`;
    }
    case 'schritt':
      return `<div class="s">${kopf}
${kopfMitNr(f.nr, f.h2)}
<div class="mitte">${f.text ? `<div class="text" style="margin-top:0">${f.text}</div>` : ''}
${f.punkte ? `<ul class="liste">${f.punkte.map(p => `<li><span class="haken">${hakenSvg}</span><span>${p}</span></li>`).join('')}</ul>` : ''}
${f.tipp ? `<div class="tipp">${f.tipp}</div>` : ''}</div>
${fuss()}</div>`;
    case 'liste':
      return `<div class="s">${kopf}
${f.kicker ? `<div class="kicker" style="margin-top:64px">${f.kicker}</div>` : ''}
<h2 style="margin-top:${f.kicker ? 22 : 64}px">${f.h2}</h2>
<ul class="punkte">${f.punkte.map(p => `<li>${p.etikett ? `<span class="et">${p.etikett}</span>` : ''}<div><div class="t">${p.t}</div>${p.u ? `<div class="u">${p.u}</div>` : ''}</div></li>`).join('')}</ul>
${f.tipp ? `<div class="tipp" style="font-size:36px">${f.tipp}</div>` : ''}
${fuss()}</div>`;
    case 'handgriff':
      return `<div class="s">${kopf}
<div class="kicker" style="margin-top:64px">${f.kicker || 'Handgriff der Woche'}</div>
${f.tasten ? `<div class="tasten">${f.tasten.map(t => `<div class="taste">${t}</div>`).join('<div class="plus">+</div>')}</div>` : ''}
${f.zitat ? `<div class="zitat">${f.zitat}</div>` : ''}
<h2 style="margin-top:70px;font-size:66px">${f.h2}</h2>
${f.punkte ? `<ul class="liste">${f.punkte.map(p => `<li><span class="haken">${hakenSvg}</span><span>${p}</span></li>`).join('')}</ul>` : ''}
${f.tipp ? `<div class="tipp" style="margin-top:44px;font-size:36px">${f.tipp}</div>` : ''}
${fuss()}</div>`;
    case 'checkliste':
      return `<div class="s">${kopf}<h2 style="margin-top:48px;font-size:62px">${f.h2}</h2>
<ul class="check">${f.punkte.map(([t, u]) => `<li><span class="box"></span><div><div class="t">${t}</div>${u ? `<div class="u">${u}</div>` : ''}</div></li>`).join('')}</ul>
${fuss()}</div>`;
    case 'schluss':
      return `<div class="s gelb schluss">${kopf}
<h2>${f.h2}</h2><div class="ruf">${f.ruf}</div>
<div class="person"><img src="${foto}" alt=""><div><div class="name">John Wellpott</div><div class="rolle">${f.rolle || marke.rolle}</div></div></div>
${fuss('')}</div>`;
    case 'vorstellung':
      return `<div class="s foto"><img class="bild" src="${foto}" alt=""><div class="verlauf"></div><div class="innen">${kopf}
<div class="unten"><div class="kicker" style="color:var(--kran)">${f.kicker}</div><h1 style="margin-top:22px">${f.h1}</h1>${f.unter ? `<div class="unter">${f.unter}</div>` : ''}</div>
${fuss()}</div></div>`;
    default:
      throw new Error(`Unbekannter Folientyp: ${f.typ}`);
  }
};

const page = (body) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

// Prüft, ob Inhalt über den Rand oder in die Fußzeile läuft. Gibt eine Liste von Befunden zurück.
const pruefe = () => {
  const s = document.querySelector('.s');
  const box = s.getBoundingClientRect();
  const fuss = s.querySelector('.fuss');
  const fussOben = fuss ? fuss.getBoundingClientRect().top : box.bottom;
  const befunde = [];
  for (const e of s.querySelectorAll('*')) {
    if (fuss && (e === fuss || fuss.contains(e))) continue;
    if (e.closest('.balken') || e.matches('.bild, .verlauf, .innen, svg, svg *, br')) continue;
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (parseFloat(getComputedStyle(e).flexGrow) > 0) continue; // Füllcontainer wie .mitte
    const name = (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.tagName.toLowerCase()) + ' „' + (e.textContent || '').trim().slice(0, 40) + '“';
    if (r.right > box.right - 40 + 1) befunde.push(`rechts über den Rand: ${name}`);
    if (r.bottom > fussOben - 12 && !e.closest('.kopf')) befunde.push(`reicht in die Fußzeile: ${name}`);
    const p = e.parentElement;
    if (p && p !== s && !p.matches('tr, .innen')) {
      const pr = p.getBoundingClientRect();
      if (r.right > pr.right + 1) befunde.push(`breiter als der Kasten: ${name}`);
    }
  }
  return [...new Set(befunde)].slice(0, 6);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();

let fehler = 0;
const laden = async (html, wo) => {
  await p.setContent(page(html), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const befunde = await p.evaluate(pruefe);
  for (const b of befunde) { console.error(`${wo}: ${b}`); fehler++; }
};

const erzeugt = [];
for (const deck of plan.decks) {
  const marke = MARKEN[deck.marke || 'wellpott'];
  if (!marke) throw new Error(`Unbekannte Marke: ${deck.marke}`);
  const n = deck.folien.length;
  const pdf = deck.format === 'pdf';
  const html = deck.folien.map((f, k) => render(f, { i: k + 1, n, marke, weiter: k < n - 1 ? (pdf ? 'Weiter' : 'Wischen') : '' }));
  for (const [k, h] of html.entries()) {
    await laden(h, `${deck.datei} Folie ${k + 1}`);
    if (!pdf) {
      const f = path.join(OUT, `${deck.datei}-${String(k + 1).padStart(2, '0')}.jpg`);
      await p.screenshot({ path: f, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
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
