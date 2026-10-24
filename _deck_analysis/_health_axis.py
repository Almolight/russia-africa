# -*- coding: utf-8 -*-
import sys
sys.path.insert(0, r"d:\Projects\Россия - Африка\_deck_analysis")
from pptx import Presentation
from extract_deck import walk, val_axes, chart_shapes

prs = Presentation(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")

def shapes_of(slide):
    acc = []
    def ident(x, y):
        return x, y
    for el in slide._element:
        walk(el, ident, [], acc)
    return acc

# food axes: egypt 2, morocco 8, burundi 0
for idx in (0, 2, 8):
    slide = prs.slides[idx]
    for c in chart_shapes(slide):
        if c.name == "food_chart":
            print("FOOD", idx, val_axes(c.chart))

for idx, label in ((0, "burundi"), (1, "gabon"), (4, "kenya")):
    print("---", label)
    shapes = shapes_of(prs.slides[idx])
    # metric groups
    for s in shapes:
        if s["tag"] == "grpSp" and s["name"].startswith("metrics_"):
            kids = [k for k in shapes if k["path"][: len(s["path"])] == s["path"] and k["text"] and k is not s]
            val = next((k["text"][:40].replace("\n", " ") for k in kids if k["name"].endswith("_value") or (len(k["text"]) < 8 and any(ch.isdigit() for ch in k["text"]))), "")
            print(f"  {s['name']:16} x={s['x']:.2f} y={s['y']:.2f} w={s['w']:.2f} h={s['h']:.2f} {val}")
