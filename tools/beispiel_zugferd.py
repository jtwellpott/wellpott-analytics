#!/usr/bin/env python3
"""Baut aus assets/e-rechnung/beispiel-xrechnung.xml die Beispieldatei beispiel-zugferd.pdf.

Nur nötig, wenn sich die Beispielrechnung ändert. Braucht WeasyPrint (pip install weasyprint), der
normale Website-Bau (tools/build.py) braucht es nicht. Danach beide Dateien prüfen, zum Beispiel mit
Mustang (https://www.mustangproject.org):

  java -jar Mustang-CLI.jar --action validate --source assets/e-rechnung/beispiel-zugferd.pdf
"""
from html import escape as e
from pathlib import Path
from xml.etree import ElementTree as ET

from weasyprint import HTML, Attachment

ORDNER = Path(__file__).resolve().parent.parent / "assets" / "e-rechnung"
NS = {"ram": "urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100",
      "rsm": "urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100",
      "udt": "urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100"}
XRECHNUNG = "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0"
EN16931 = "urn:cen.eu:en16931:2017"

XMP = b"""<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
<pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource">
<pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema>
<pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI>
<pdfaSchema:prefix>fx</pdfaSchema:prefix>
<pdfaSchema:property><rdf:Seq>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentFileName</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The name of the embedded XML document</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentType</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The type of the hybrid document in capital letters</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>Version</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The version of the standard applying to the embedded XML document</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>ConformanceLevel</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The conformance level of the embedded XML document</pdfaProperty:description></rdf:li>
</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas>
</rdf:Description>
<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#">
<fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:DocumentType>INVOICE</fx:DocumentType><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel>
</rdf:Description></rdf:RDF>"""

STIL = """
@page{size:A4;margin:24mm 20mm 18mm 24mm}
body{font:10.5pt/1.5 Inter,"DejaVu Sans",sans-serif;color:#1a2730;margin:0}
.kopf{font-size:18pt;font-weight:700;margin:0}.klein{font-size:9pt;color:#4b5f6c}
.an{margin:16mm 0 12mm}h1{font-size:15pt;margin:0 0 4mm}
.daten{border-spacing:0}.daten td{padding:0 8mm 1mm 0}
.pos{width:100%;border-collapse:collapse;margin:8mm 0 4mm}
.pos th{text-align:left;border-bottom:1pt solid #1a2730;padding:2mm 0}
.pos td{border-bottom:.5pt solid #c9d5dc;padding:2mm 0}
.pos :is(td,th)+:is(td,th){text-align:right}
.summe{margin-left:auto;border-spacing:0}.summe td{padding:.8mm 0 .8mm 14mm;text-align:right}
.summe tr:last-child td{font-weight:700;font-size:12pt;border-top:1pt solid #1a2730;padding-top:2mm}
.zahlung{margin-top:10mm}.fuss{margin-top:18mm;border-top:.5pt solid #c9d5dc;padding-top:3mm}
"""


def euro(t):
    return f"{float(t):,.2f} €".replace(",", "#").replace(".", ",").replace("#", ".")


def tag(t):
    return f"{t[6:8]}.{t[4:6]}.{t[:4]}"


def main():
    roh = (ORDNER / "beispiel-xrechnung.xml").read_text(encoding="utf-8")
    if XRECHNUNG not in roh:
        raise SystemExit("Kennung der XRechnung nicht gefunden")
    xml = roh.replace(XRECHNUNG, EN16931)
    wurzel = ET.fromstring(xml.encode())

    def t(pfad, ab=wurzel):
        return ab.find(pfad, NS).text

    def partei(name):
        p = wurzel.find(f".//ram:{name}", NS)
        a = p.find("ram:PostalTradeAddress", NS)
        return t("ram:Name", p), t("ram:LineOne", a), f"{t('ram:PostcodeCode', a)} {t('ram:CityName', a)}"

    von, an = partei("SellerTradeParty"), partei("BuyerTradeParty")
    summe = ".//ram:SpecifiedTradeSettlementHeaderMonetarySummation/ram:"
    zeilen = "".join(
        f"<tr><td>{e(t('.//ram:Name', p))}</td><td>{t('.//ram:BilledQuantity', p)}</td>"
        f"<td>{euro(t('.//ram:ChargeAmount', p))}</td><td>{euro(t('.//ram:LineTotalAmount', p))}</td></tr>"
        for p in wurzel.findall(".//ram:IncludedSupplyChainTradeLineItem", NS))
    iban = t(".//ram:IBANID")
    iban = " ".join(iban[i:i + 4] for i in range(0, len(iban), 4))
    nummer = t("rsm:ExchangedDocument/ram:ID")
    html = f"""<html lang="de"><head><title>Rechnung {nummer}</title><meta name="author" content="{e(von[0])}"><style>{STIL}</style></head><body>
<p class="kopf">{e(von[0])}</p><div class="klein">{e(von[1])}, {e(von[2])} · Tel. {e(t('.//ram:CompleteNumber'))}</div>
<div class="an">{e(an[0])}<br>{e(an[1])}<br>{e(an[2])}</div>
<h1>Rechnung {nummer}</h1>
<table class="daten">
<tr><td>Rechnungsdatum</td><td>{tag(t('rsm:ExchangedDocument//udt:DateTimeString'))}</td></tr>
<tr><td>Leistungsdatum</td><td>{tag(t('.//ram:ActualDeliverySupplyChainEvent//udt:DateTimeString'))}</td></tr>
<tr><td>USt-IdNr.</td><td>{t('.//ram:SpecifiedTaxRegistration/ram:ID')}</td></tr></table>
<table class="pos"><thead><tr><th>Leistung</th><th>Menge</th><th>Einzelpreis</th><th>Betrag</th></tr></thead><tbody>{zeilen}</tbody></table>
<table class="summe"><tr><td>Netto</td><td>{euro(t(summe + 'TaxBasisTotalAmount'))}</td></tr>
<tr><td>Umsatzsteuer {t('.//ram:RateApplicablePercent')} %</td><td>{euro(t(summe + 'TaxTotalAmount'))}</td></tr>
<tr><td>Gesamt</td><td>{euro(t(summe + 'GrandTotalAmount'))}</td></tr></table>
<div class="zahlung">{e(t('.//ram:SpecifiedTradePaymentTerms/ram:Description'))}<br>IBAN {iban}</div>
<div class="fuss klein">Erfundenes Beispiel von wellpott-analytics.de. Firmen, Nummern und Bankverbindung gibt es nicht. Die Rechnungsdaten stecken als Anhang factur-x.xml in dieser Datei.</div>
</body></html>"""
    dok = HTML(string=html).render(pdf_variant="pdf/a-3b")
    dok.metadata.attachments = [Attachment(string=xml.encode(), name="factur-x.xml", relationship="Alternative",
                                           description="Rechnungsdaten nach EN 16931")]
    dok.metadata.xmp_metadata = [XMP]
    ziel = ORDNER / "beispiel-zugferd.pdf"
    dok.write_pdf(ziel, pdf_variant="pdf/a-3b")
    print(f"Fertig: {ziel.name}, {ziel.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
