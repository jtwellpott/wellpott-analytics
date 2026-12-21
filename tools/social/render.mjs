// Rendert die Social-Posts einer Woche: Instagram-Folien (JPEG, 1080 x 1350) und LinkedIn-Karussell (PDF).
// Woche 2027-01-04: "Warum KI an Excel-Listen scheitert".
// Aufruf: node tools/social/render.mjs content/social/2027-01-04-ki-excel
// Braucht Node und Playwright (Chromium) sowie die Schriften Inter, Inter Display und JetBrains Mono.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const here = path.dirname(new URL(import.meta.url).pathname);
const fotoPfad = path.join(here, '../../assets/img/john-wellpott-640.jpg');
const foto = 'data:image/jpeg;base64,' + fs.readFileSync(fotoPfad).toString('base64');

const logo = (s = 44) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0f2a3d"/><rect x="7" y="17" width="5" height="9" rx="1" fill="#2e8b7a"/><rect x="13.5" y="12" width="5" height="14" rx="1" fill="#4f9fd1"/><rect x="20" y="6" width="5" height="20" rx="1" fill="#f2b33d"/></svg>`;

const CSS = `
:root{--tiefsee:#0f2a3d;--weser:#1f5f8b;--weser-hell:#4f9fd1;--kran:#f2b33d;--kran-dunkel:#d9971c;--seegras:#2e8b7a;--watt:#eaf1f5;--nebel:#f6f9fb;--linie:#d6e1e9;--ink-2:#3c5466;--ink-3:#6a8090}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px}
body{font-family:Inter,sans-serif;color:var(--tiefsee);-webkit-font-smoothing:antialiased}
.s{width:1080px;height:1350px;padding:80px 84px 72px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:var(--nebel)}
.s.dark{background:var(--tiefsee);color:#fff}
.s.gelb{background:var(--kran)}
.kopf{display:flex;align-items:center;justify-content:space-between;font-family:'Inter Display';font-weight:600;font-size:30px;letter-spacing:-.01em}
.kopf .marke{display:flex;align-items:center;gap:16px}
.kopf .zahl{font-family:Inter;font-weight:500;font-size:26px;color:var(--ink-3)}
.dark .kopf .zahl{color:#9fb3c2}
.dark .kopf svg rect:first-child{fill:#1f3b52}
.fuss{margin-top:auto;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:var(--ink-3);font-weight:500}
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
/* Inhaltsfolie */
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
/* Schlussfolie */
.schluss h2{font-size:88px;margin-top:150px}
.schluss .ruf{font-size:42px;line-height:1.3;font-weight:600;margin-top:44px;max-width:860px}
.person{display:flex;align-items:center;gap:28px;margin-top:70px}
.person img{width:132px;height:132px;border-radius:50%;object-fit:cover;border:5px solid #fff}
.person .name{font-family:'Inter Display';font-weight:700;font-size:36px}
.person .rolle{font-size:26px;color:var(--ink-2);margin-top:4px}
/* Einzelgrafik */
.tasten{display:flex;align-items:center;gap:34px;margin-top:64px}
.taste{background:#fff;border:3px solid var(--linie);border-radius:30px;box-shadow:0 12px 0 var(--linie);padding:34px 56px;font-family:'Inter Display';font-weight:800;font-size:120px;line-height:1}
.plus{font-family:'Inter Display';font-weight:700;font-size:90px;color:var(--ink-3)}
.liste{list-style:none;margin-top:44px;display:flex;flex-direction:column;gap:20px}
.liste li{display:flex;gap:22px;font-size:38px;line-height:1.3;font-weight:500}
.haken{flex:none;width:48px;height:48px;border-radius:14px;background:var(--seegras);display:flex;align-items:center;justify-content:center;margin-top:2px}
.klein{font-size:28px;color:var(--ink-3);margin-top:30px}
code{font-family:'JetBrains Mono';font-size:.9em;background:var(--watt);padding:2px 10px;border-radius:8px}
/* Checkliste */
.check{list-style:none;margin-top:40px;display:flex;flex-direction:column;gap:14px}
.check li{display:flex;gap:26px;align-items:flex-start;background:#fff;border:2px solid var(--linie);border-radius:20px;padding:16px 26px}
.box{flex:none;width:46px;height:46px;border:4px solid var(--weser);border-radius:10px;margin-top:4px}
.check .t{font-size:33px;font-weight:700;line-height:1.2}
.check .u{font-size:25px;color:var(--ink-3);margin-top:6px}
`;

const hakenSvg = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const pfeil = `<svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const kopf = (i, n) => `<div class="kopf"><div class="marke">${logo()}<span>Wellpott Analytics</span></div>${n ? `<span class="zahl">${i} / ${n}</span>` : ''}</div>`;
const fuss = (weiter) => `<div class="fuss"><span>wellpott-analytics.de</span>${weiter ? `<span class="weiter">${weiter} ${pfeil}</span>` : ''}</div>`;

const titel = ({ kicker, h1, unter, i, n, weiter }) => `<div class="s dark">${kopf(i, n)}
<div class="titelblock"><div class="kicker">${kicker}</div><h1 style="margin-top:26px">${h1}</h1><div class="unter">${unter}</div></div>
<div class="balken"><div style="height:120px;background:#2e8b7a"></div><div style="height:190px;background:#4f9fd1"></div><div style="height:270px;background:#f2b33d"></div></div>
${fuss(weiter)}</div>`;

const fehler = ({ nr, h2, vorher, besser, notiz = '', tipp, i, n, weiter }) => `<div class="s">${kopf(i, n)}
<div class="fehlerkopf"><div class="nr">${nr}</div><h2>${h2}</h2></div>
<div class="mitte"><div class="vergleich">
<div class="karte vorher"><div class="etikett"><span class="punkt" style="background:var(--kran-dunkel)"></span>Vorher</div>${vorher}${notiz ? `<div class="notiz">${notiz}</div>` : ''}</div>
<div class="karte besser"><div class="etikett"><span class="punkt" style="background:var(--seegras)"></span>Besser</div>${besser}</div>
</div>
<div class="tipp">${tipp}</div></div>
${fuss(weiter)}</div>`;

const schluss = ({ h2, ruf, i, n }) => `<div class="s gelb schluss">${kopf(i, n)}
<h2>${h2}</h2><div class="ruf">${ruf}</div>
<div class="person"><img src="${foto}" alt=""><div><div class="name">John Wellpott</div><div class="rolle">Power BI, Excel und KI für den Mittelstand</div></div></div>
${fuss('')}</div>`;

const T = (kopfzeile, zeilen) => `<table><tr>${kopfzeile.map(([t, r]) => `<th${r ? ' class="r"' : ''}>${t}</th>`).join('')}</tr>${zeilen.join('')}</table>`;
const Z = (zellen, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${zellen.join('')}</tr>`;
const td = (t, cls = '') => `<td${cls ? ` class="${cls}"` : ''}>${t}</td>`;

// Die fünf Fehler-Folien, gemeinsam für Instagram (Du) und LinkedIn (Sie)
const fehlerFolien = [
  { nr: 1, h2: 'Verbundene Zellen',
    vorher: T([['Region'], ['Kunde'], ['Umsatz', 1]], [
      Z(['<td class="merge" rowspan="3">Nord</td>', td('Bäcker Kock'), td('1.200', 'r')]),
      Z([td('Hof Meyer'), td('800', 'r')]), Z([td('Café Weser'), td('950', 'r')])]),
    besser: T([['Region'], ['Kunde'], ['Umsatz', 1]], [
      Z([td('Nord'), td('Bäcker Kock'), td('1.200', 'r')]), Z([td('Nord'), td('Hof Meyer'), td('800', 'r')]), Z([td('Nord'), td('Café Weser'), td('950', 'r')])]),
    tipp: '<b>Jede Zeile ein Datensatz,</b> jede Spalte ein Merkmal. Dann weiß auch die KI, wozu „Hof Meyer“ gehört.' },
  { nr: 2, h2: 'Ein Kunde, drei Schreibweisen',
    vorher: T([['Kunde'], ['Umsatz', 1]], [
      Z([td('Müller GmbH', 'falsch'), td('1.200', 'r')]), Z([td('Mueller', 'falsch'), td('800', 'r')]), Z([td('Müller G.m.b.H.', 'falsch'), td('950', 'r')])]),
    besser: T([['Kd.-Nr.'], ['Kunde']], [
      Z([td('K-1042'), td('Müller GmbH')]), Z([td('K-1042'), td('Müller GmbH')]), Z([td('K-1042'), td('Müller GmbH')])]),
    notiz: 'Für die KI sind das drei Kunden.',
    tipp: '<b>Kundennummer statt Name</b> als Schlüssel. Namen dürfen sich ändern, die Nummer bleibt.' },
  { nr: 3, h2: 'Monate nebeneinander',
    vorher: T([['Artikel'], ['Jan', 1], ['Feb', 1], ['Mär', 1]], [
      Z([td('Brot'), td('120', 'r'), td('135', 'r'), td('128', 'r')]), Z([td('Kuchen'), td('40', 'r'), td('38', 'r'), td('52', 'r')])]),
    besser: T([['Artikel'], ['Monat'], ['Menge', 1]], [
      Z([td('Brot'), td('Jan'), td('120', 'r')]), Z([td('Brot'), td('Feb'), td('135', 'r')]), Z([td('Brot'), td('Mär'), td('128', 'r')]), Z([td('Kuchen'), td('Jan'), td('40', 'r')])]),
    notiz: 'Jeder neue Monat ist eine neue Spalte.',
    tipp: '<b>Eine Spalte Monat, eine Spalte Wert.</b> Power Query „entpivotiert“ das in zwei Klicks.' },
  { nr: 4, h2: 'Farbe als Information',
    vorher: T([['Rechnung'], ['Betrag', 1]], [
      Z([td('R-2031'), td('480', 'r')], 'gelbz'), Z([td('R-2032'), td('1.150', 'r')], 'gruenz'), Z([td('R-2033'), td('320', 'r')], 'gelbz')]),
    besser: T([['Rechnung'], ['Betrag', 1], ['Status']], [
      Z([td('R-2031'), td('480', 'r'), td('offen')]), Z([td('R-2032'), td('1.150', 'r'), td('bezahlt')]), Z([td('R-2033'), td('320', 'r'), td('offen')])]),
    notiz: 'Was heißt Gelb? Weiß nur, wer es markiert hat.',
    tipp: '<b>Eine Spalte „Status“.</b> Die Farbe darf zusätzlich bleiben, aber nie die einzige Information sein.' },
  { nr: 5, h2: 'Zwischensummen in der Liste',
    vorher: T([['Region'], ['Kunde'], ['Umsatz', 1]], [
      Z([td('Nord'), td('Bäcker Kock'), td('1.200', 'r')]), Z([td('Nord'), td('Hof Meyer'), td('800', 'r')]), Z(['<td colspan="2">Summe Nord</td>', td('2.000', 'r')], 'summe'), Z([td('Süd'), td('Café Weser'), td('950', 'r')])]),
    besser: T([['Region'], ['Kunde'], ['Umsatz', 1]], [
      Z([td('Nord'), td('Bäcker Kock'), td('1.200', 'r')]), Z([td('Nord'), td('Hof Meyer'), td('800', 'r')]), Z([td('Süd'), td('Café Weser'), td('950', 'r')])]),
    notiz: 'Die KI zählt die Summe als Kunden mit.',
    tipp: '<b>Summen gehören in die Auswertung,</b> nicht in die Daten. Pivot oder Power BI rechnen sie aus.' },
];

const karussell = (form) => {
  const du = form === 'du';
  const n = 7;
  const weiter = du ? 'Wischen' : 'Weiter';
  return [
    titel({ kicker: 'Daten KI-fit machen', h1: du ? 'Warum KI an deiner Excel-Liste scheitert' : 'Warum KI an Ihren Excel-Listen scheitert',
      unter: du ? '5 Gründe und wie du sie behebst' : '5 Gründe und wie Sie sie beheben', i: 1, n, weiter }),
    ...fehlerFolien.map((f, k) => fehler({ ...f, i: k + 2, n, weiter })),
    schluss({ h2: du ? 'KI ist nur so schlau wie die Tabelle, die du ihr gibst.' : 'KI ist nur so schlau wie die Tabelle, die Sie ihr geben.',
      ruf: du ? 'Schick das dem Kollegen, der gerade Copilot ausprobiert.' : 'Welcher dieser Fehler ist bei Ihnen Standard? Schreiben Sie es gern in die Kommentare.', i: n, n }),
  ];
};

const einzel = `<div class="s">${kopf()}
<div class="kicker" style="margin-top:64px">Handgriff der Woche</div>
<div class="tasten"><div class="taste">Strg</div><div class="plus">+</div><div class="taste">T</div></div>
<h2 style="margin-top:70px;font-size:66px">Macht aus deiner Liste eine intelligente Tabelle.</h2>
<ul class="liste">
<li><span class="haken">${hakenSvg}</span><span>bekommt einen Namen, den du ändern kannst, z.&nbsp;B. <code>tbl_Umsatz</code></span></li>
<li><span class="haken">${hakenSvg}</span><span>feste Spaltenüberschriften, Filter inklusive</span></li>
<li><span class="haken">${hakenSvg}</span><span>wächst automatisch mit, wenn du Zeilen ergänzt</span></li>
</ul>
<div class="tipp" style="margin-top:44px;font-size:36px">Copilot, Power Query und Power BI kommen damit <b>deutlich besser</b> zurecht.</div>
${fuss('')}</div>`;

const checkPunkte = [
  ['Eine Zeile ist ein Datensatz', 'keine verbundenen Zellen'],
  ['Genau eine Überschriftenzeile', 'keine leeren Spalten dazwischen'],
  ['Eindeutige Schlüssel', 'Kunden- oder Artikelnummer'],
  ['Datum als echtes Datum', 'nicht als Text wie „März 25“'],
  ['Keine Summen, keine Farben als Info', 'das erledigt die Auswertung'],
  ['Einheitliche Schreibweisen', 'Müller GmbH heißt immer Müller GmbH'],
  ['Eine aktuelle Version an einem festen Ort', 'kein „final_v3_neu.xlsx“'],
];
const checkliste = [
  titel({ kicker: 'Checkliste', h1: 'Ist deine Liste <span style="white-space:nowrap">KI-fit?</span>', unter: 'Der 7-Punkte-Check in zwei Minuten. Nimm dir eine echte Liste vor und hak ab.', i: 1, n: 3, weiter: 'Wischen' }),
  `<div class="s">${kopf(2, 3)}<h2 style="margin-top:48px;font-size:62px">Der 7-Punkte-Check</h2>
<ul class="check">${checkPunkte.map(([t, u]) => `<li><span class="box"></span><div><div class="t">${t}</div><div class="u">${u}</div></div></li>`).join('')}</ul>
${fuss('Wischen')}</div>`,
  schluss({ h2: 'Weniger als 5 Haken? Erst aufräumen, dann KI.', ruf: 'Schick das an die Person, die bei euch die Liste pflegt. Sie wird es dir danken.', i: 3, n: 3 }),
];

const page = (body) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();

const shots = async (name, folien) => {
  const files = [];
  for (const [k, html] of folien.entries()) {
    await p.setContent(page(html), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `${name}-${String(k + 1).padStart(2, '0')}.jpg`);
    await p.screenshot({ path: f, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
    files.push(f);
  }
  return files;
};

const alle = [];
alle.push(...await shots('mo-instagram-karussell', karussell('du')));
alle.push(...await shots('mi-instagram-einzelgrafik', [einzel]));
alle.push(...await shots('fr-instagram-checkliste', checkliste));

// LinkedIn: PDF mit Sie-Form, eine Folie pro Seite
const li = karussell('sie').map(h => `<div style="page-break-after:always">${h}</div>`).join('');
await p.setContent(page(li), { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: path.join(OUT, 'di-linkedin-karussell.pdf'), width: '1080px', height: '1350px', printBackground: true, pageRanges: '1-7' });

await browser.close();
console.log(alle.map(f => path.basename(f)).join('\n'));
