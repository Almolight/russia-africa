# -*- coding: utf-8 -*-
import sys
from lxml import etree
from pptx import Presentation

sys.stdout.reconfigure(encoding="utf-8")
PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
prs = Presentation(PPTX)

def find_group(shapes, name="health"):
    for s in shapes:
        if s.name == name:
            return s
        if getattr(s, "shape_type", None) == 6:
            g = find_group(s.shapes, name)
            if g:
                return g
    return None

g = find_group(prs.slides[0].shapes)

WANT = {"h_spend_sh_gdp", "h_spend_sh_gdp_rank", "TextBox 3587", "health_title", "health_source", "TextBox 219"}

def walk(el, seen):
    if el.tag in (f"{P}sp",):
        nv = el.find(f"{P}nvSpPr/{P}cNvPr")
        name = nv.get("name")
        if name in WANT and name not in seen:
            seen.add(name)
            print("\n========", name, "========")
            style = el.find(f"{P}style")
            if style is not None:
                print("STYLE", etree.tostring(style, encoding=str)[:800])
            tx = el.find(f"{P}txBody")
            print(etree.tostring(tx, pretty_print=True, encoding=str)[:3500])
    elif el.tag == f"{P}grpSp":
        for ch in el:
            walk(ch, seen)

walk(g._element, set())

# lines on slide whose bbox overlaps health (7.177, 5.048, 3.156 x 1.824)
print("\n===== SLIDE LINES near health =====")
EMU = 914400

def inches(shape):
    return shape.left/EMU, shape.top/EMU, shape.width/EMU, shape.height/EMU

def walk_lines(shapes, depth=0):
    for s in shapes:
        if s.shape_type == 9 or "соединитель" in s.name.lower() or "линия" in s.name.lower():
            l, t, w, h = inches(s)
            if 6.5 < l < 11 and 4.8 < t < 7.2:
                print(f"{'  '*depth}{s.name:40} l={l:.3f} t={t:.3f} w={w:.3f} h={h:.3f}")
        if s.shape_type == 6:
            walk_lines(s.shapes, depth+1)

walk_lines(prs.slides[0].shapes)
