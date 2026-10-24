# -*- coding: utf-8 -*-
import sys
from lxml import etree
from pptx import Presentation

sys.stdout.reconfigure(encoding="utf-8")
PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"
prs = Presentation(PPTX)
slide = prs.slides[2]

def find_group(shapes, name="rails"):
    for s in shapes:
        if s.name == name:
            return s
        if getattr(s, "shape_type", None) == 6:
            g = find_group(s.shapes, name)
            if g:
                return g
    return None

g = find_group(slide.shapes)
for el in g._element.iter(f"{P}sp"):
    nv = el.find(f"{P}nvSpPr/{P}cNvPr")
    name = nv.get("name") if nv is not None else "?"
    if name not in ("rail_km", "rail_km_rank", "map_source"):
        continue
    tx = el.find(f"{P}txBody")
    print("====", name)
    print(etree.tostring(tx, encoding=str)[:2000])

# chart spPr fill
print("--- chart space fill ---")
def charts(shape):
    from pptx.enum.shapes import MSO_SHAPE_TYPE
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        yield shape
    elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            yield from charts(s)
for ch in charts(g):
    root = etree.fromstring(ch.chart.part.blob)
    sp = root.find(f".//{C}spPr")
    print(etree.tostring(sp, encoding=str)[:600])

# source shape full txBody
for s in slide.shapes:
    if s.name == "map_source":
        print("==== map_source")
        print(etree.tostring(s._element.find(f"{P}txBody"), encoding=str)[:2500])
