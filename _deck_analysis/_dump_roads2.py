# -*- coding: utf-8 -*-
import sys
from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")
PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"

prs = Presentation(PPTX)


def find_group(shapes, name="roads"):
    for s in shapes:
        if s.name == name:
            return s
        if getattr(s, "shape_type", None) == 6:
            g = find_group(s.shapes, name)
            if g:
                return g
    return None


g = find_group(prs.slides[2].shapes)


def walk_charts(shape):
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        yield shape
    elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            yield from walk_charts(s)


ch = next(walk_charts(g))
root = etree.fromstring(ch.chart.part.blob)

# legend
leg = root.find(f".//{C}legend")
print("LEGEND", etree.tostring(leg, pretty_print=True, encoding=str)[:1500] if leg is not None else None)

# gap / overlap
print("\nGAP", etree.tostring(root.find(f".//{C}gapWidth"), encoding=str) if root.find(f".//{C}gapWidth") is not None else None)
print("OVERLAP", etree.tostring(root.find(f".//{C}overlap"), encoding=str) if root.find(f".//{C}overlap") is not None else None)
print("GROUPING", etree.tostring(root.find(f".//{C}grouping"), encoding=str))

for ser in root.findall(f".//{C}ser"):
    idx = ser.find(f"{C}idx").get("val")
    print("\n======== SER", idx, "========")
    spPr = ser.find(f"{C}spPr")
    print(etree.tostring(spPr, pretty_print=True, encoding=str)[:800] if spPr is not None else "no spPr")
    dLbls = ser.find(f"{C}dLbls")
    # strip ext
    if dLbls is not None:
        for ext in dLbls.findall(f"{C}extLst"):
            dLbls.remove(ext)
        for dl in list(dLbls.findall(f"{C}dLbl")):
            for ext in dl.findall(f"{C}extLst"):
                dl.remove(ext)
        print(etree.tostring(dLbls, pretty_print=True, encoding=str)[:2200])

# chart shape position via python-pptx
print("\nCHART SHAPE", ch.name, "l", ch.left, "t", ch.top, "w", ch.width, "h", ch.height)
EMU = 914400
PPI = 192
print("inches", ch.left/EMU, ch.top/EMU, ch.width/EMU, ch.height/EMU)

# title txBody defRPr
title = None
for s in g.shapes:
    if s.name == "roads_title":
        title = s
print("\nTITLE tx", etree.tostring(title._element.find(f"{P}txBody"), pretty_print=True, encoding=str)[:1200])
note = None
for s in g.shapes:
    if "3647" in s.name:
        note = s
print("\nNOTE tx", etree.tostring(note._element.find(f"{P}txBody"), pretty_print=True, encoding=str)[:1500])
