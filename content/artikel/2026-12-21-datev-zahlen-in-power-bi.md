---
titel: Zahlen aus DATEV in Power BI: So fangen Sie an
datum: 2026-12-21
thema: Finanzen
beschreibung: Viele Unternehmen bekommen ihre Zahlen monatlich als BWA von der Steuerkanzlei. Wie daraus ein Dashboard wird, das sich selbst aktualisiert, und was Sie dafür brauchen.
---

In vielen kleinen und mittleren Unternehmen läuft die Buchhaltung über die Steuerkanzlei und damit über DATEV. Einmal im Monat kommt die BWA, vielleicht noch eine Summen- und Saldenliste, und das ist dann der Blick auf die Zahlen. Das funktioniert, hat aber Grenzen: Die BWA ist ein festes Format, sie beantwortet keine Rückfragen, und Vorjahresvergleiche oder Auswertungen nach Kostenstelle muss man sich mühsam zusammensuchen.

## Was in einem Finanz-Dashboard stecken kann

- **Umsatz, Rohertrag und Kosten** je Monat, im Vergleich zum Vorjahr und zum Plan
- **Kostenarten im Zeitverlauf**, zum Beispiel Personal, Miete, Fahrzeuge, Marketing
- **Kostenstellen oder Filialen** im Vergleich, wenn sie in der Buchhaltung gepflegt sind
- **Liquidität und offene Posten**, also was auf dem Konto ist und was noch kommt

## Welche Daten Sie brauchen

Die Grundlage sind Exporte aus der Buchhaltung. In der Regel lassen sich Auswertungen wie Summen- und Saldenliste oder die Buchungen selbst aus DATEV als Excel- oder CSV-Datei exportieren. Welcher Weg für Ihr Unternehmen der einfachste ist, hängt davon ab, ob Sie selbst Zugriff auf DATEV haben oder alles über die Kanzlei läuft. Das klären wir am besten gemeinsam mit Ihrer Steuerberaterin oder Ihrem Steuerberater.

Wichtig ist vor allem eines: Die Exporte sollten jeden Monat im **gleichen Format** und am **gleichen Ort** abgelegt werden, zum Beispiel in einem festen Ordner auf SharePoint oder OneDrive. Dann kann Power BI sie automatisch einlesen.

## Der Schlüssel: eine saubere Kontenzuordnung

Ein Kontenrahmen wie SKR 03 oder SKR 04 hat Hunderte Konten. Für ein Dashboard braucht man eine Zuordnung, welche Konten zu welcher Zeile gehören: Umsatz, Wareneinsatz, Personalkosten und so weiter. Diese Zuordnung lege ich einmal als kleine Tabelle an. Sie ist das Herzstück des Finanz-Dashboards, denn sie sorgt dafür, dass die Zahlen mit der BWA übereinstimmen und alle Beteiligten dieselben Begriffe verwenden.

## So läuft es Schritt für Schritt

1. **Ein Monat zum Abgleich.** Wir nehmen einen abgeschlossenen Monat und bauen die Zahlen so nach, dass sie mit Ihrer BWA übereinstimmen.
2. **Historie laden.** Dann kommen die Vorjahre dazu, damit Vergleiche möglich sind.
3. **Automatisieren.** Neue Exporte landen im festen Ordner, das Dashboard aktualisiert sich.
4. **Ausbauen.** Plan-Werte, Kostenstellen oder Daten aus der Warenwirtschaft kommen nach und nach dazu.

> Ein Finanz-Dashboard ersetzt nicht die Steuerkanzlei. Es macht die Zahlen, die dort ohnehin entstehen, für Sie im Alltag nutzbar.

Sie arbeiten mit DATEV und wollen wissen, ob sich ein Dashboard für Sie lohnt? Im [kostenlosen Erstgespräch](/#kontakt) schauen wir in 15 Minuten, welche Daten Sie haben und was daraus werden kann.
