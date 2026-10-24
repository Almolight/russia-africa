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
EMU = 914400
PPI = 192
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


def px(v):
    return v / EMU * PPI


g = find_group(slide.shapes)
# graphic frame xfrm is p:xfrm
for el in g._element.iter(f"{P}graphicFrame"):
    nv = el.find(f"{P}nvGraphicFramePr/{P}cNvPr")
    name = nv.get("name") if nv is not None else "?"
    xfrm = el.find(f"{P}xfrm")
    off = xfrm.find(f"{A}off")
    ext = xfrm.find(f"{A}ext")
    print(
        "FRAME",
        name,
        "x",
        px(int(off.get("x"))),
        "y",
        px(int(off.get("y"))),
        "w",
        px(int(ext.get("cx"))),
        "h",
        px(int(ext.get("cy"))),
    )

# group child offset so we can convert
xfrm = g._element.find(f"{P}grpSpPr/{A}xfrm")
off = xfrm.find(f"{A}off")
ch = xfrm.find(f"{A}chOff")
ext = xfrm.find(f"{A}ext")
che = xfrm.find(f"{A}chExt")
print("grp off", px(int(off.get("x"))), px(int(off.get("y"))), "ext", px(int(ext.get("cx"))), px(int(ext.get("cy"))))
print("chOff", px(int(ch.get("x"))), px(int(ch.get("y"))), "chExt", px(int(che.get("cx"))), px(int(che.get("cy"))))

# chart-level dLbls and legend overlay
for ch in g.shapes:
    if ch.shape_type != MSO_SHAPE_TYPE.CHART:
        # nested
        continue
root = None
for ch in []:
    pass

def charts(shape):
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        yield shape
    elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            yield from charts(s)

for ch in charts(g):
    root = etree.fromstring(ch.chart.part.blob)
    # direct child dLbls of chart
    chart_el = root.find(f"{C}chart")
    print("CHART TAGS", [c.tag.split('}')[-1] for c in chart_el])
    for dl in root.findall(f"{C}chart/{C}plotArea/{C}barChart/{C}dLbls"):
        print("PLOT DLBLS", etree.tostring(dl, encoding=str)[:1500])
    for ser in root.findall(f".//{C}ser"):
        idx = ser.find(f"{C}idx").get("val")
        dl = ser.find(f"{C}dLbls")
        show = None if dl is None else (dl.find(f"{C}showVal").get("val") if dl.find(f"{C}showVal") is not None else "no-showVal")
        delete = None if dl is None else (dl.find(f"{C}delete") is not None)
        print("ser", idx, "has dLbls", dl is not None, "showVal", show)
    leg = root.find(f".//{C}legend")
    print("overlay", etree.tostring(leg.find(f"{C}overlay"), encoding=str) if leg.find(f"{C}overlay") is not None else None)
    print("legendPos", leg.find(f"{C}legendPos").get("val"))
    # spPr of chart space
    sp = root.find(f".//{C}spPr")
    print("chart spPr", etree.tostring(sp, encoding=str)[:300] if sp is not None else None)
