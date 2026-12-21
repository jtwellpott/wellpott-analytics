# Social-Posts

Je Woche ein Ordner `JJJJ-MM-TT-thema/` (Datum = Montag der Woche) mit

- den Folien als JPEG (Instagram, 1080 × 1350) und dem LinkedIn-Karussell als PDF,
- `beitraege.json`: Kanal, Zeitpunkt (Europe/Berlin), Format, Dateien und Text je Post.

Die Folien erzeugt `node tools/social/render.mjs <ordner>` aus festen Vorlagen in den Website-Farben.
Eingeplant werden die Posts über Buffer (Instagram @wellpott.analytics, LinkedIn John Wellpott), erst nach Johns Freigabe.
Die Website-Seiten verlinken diese Dateien nicht; `tools/build.py` liest den Ordner nicht.
