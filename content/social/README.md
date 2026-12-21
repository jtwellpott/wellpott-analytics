# Social-Posts

Je Woche ein Ordner `JJJJ-MM-TT-thema/` (Datum = erster Posttag der Woche) mit

- `folien.json`: Inhalt der Folien, daraus entstehen die Bilder und PDFs (Aufbau: `tools/social/README.md`),
- den Folien als JPEG (Instagram, 1080 × 1350) und dem LinkedIn-Karussell als PDF,
- `beitraege.json`: Kanal, Zeitpunkt (Europe/Berlin), Format, Dateien, Alternativtexte und Text je Post.

Die Folien erzeugt `node tools/social/render.mjs <ordner>` aus festen Vorlagen in den Website-Farben.
Eingeplant werden die Posts über Buffer (Instagram @wellpott.analytics, LinkedIn John Wellpott), erst nach Johns Freigabe.
Die Website-Seiten verlinken diese Dateien nicht; `tools/build.py` liest den Ordner nicht.

Wichtig für LinkedIn: Dort schreibt John als Fachmann auf seinem persönlichen Profil, sehr förmlich und ohne die Leser direkt anzusprechen. Kein Firmenname, kein Logo, keine Website, kein Hinweis auf Angebote oder das Nebengewerbe. Deshalb nutzen LinkedIn-Karussells `"marke": "person"`. Regeln im Detail: `tools/social/README.md`.
