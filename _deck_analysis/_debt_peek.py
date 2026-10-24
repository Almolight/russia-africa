# -*- coding: utf-8 -*-
from pptx import Presentation
from lxml import etree

PPTX = r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
prs = Presentation(PPTX)
slide = prs.slides[1]
out = open(r"d:\Projects\Россия - Африка\_deck_analysis\_debt_xml.txt", "w", encoding="utf-8")
ns = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "c": "http://schemas.openxmlformats.org/drawingml/2006/chart"}
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
for gf in slide._element.findall(".//p:graphicFrame", ns):
    name = gf.find(".//p:cNvPr", ns).get("name")
    if name != "debt_treemap":
        continue
    rid = None
    for el in gf.iter():
        if el.get(R):
            rid = el.get(R)
            break
    part = slide.part.related_part(rid)
    xml = part.blob.decode("utf-8")
    out.write(xml[:12000])
    out.write("\n\nLEN " + str(len(xml)))
out.close()
