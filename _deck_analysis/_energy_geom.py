# -*- coding: utf-8 -*-
import sys
sys.path.insert(0, r"d:\Projects\Россия - Африка\_deck_analysis")
from pptx import Presentation
from extract_deck import walk

prs = Presentation(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
acc = []
def ident(x, y):
    return x, y
for el in prs.slides[0]._element:
    walk(el, ident, [], acc)

# find energy group
groups = [s for s in acc if s["tag"] == "grpSp" and ("energy" in s["name"].lower() or s["name"] == "Группа 37")]
for g in groups:
    print("GROUP", g["name"], g["x"], g["y"], g["w"], g["h"])

# grey rects near energy row
for s in acc:
    if not (3.0 <= s["y"] <= 5.0 and s["x"] < 7):
        continue
    fill = s["fill"] or ""
    if s["w"] > 2 or "generation" in s["name"] or "energy" in s["name"] or fill.upper() in ("#F2F2F2", "F2F2F2") or "Прямоугольник" in s["name"]:
        print(f"{s['tag']:6} {s['name'][:42]:42} x={s['x']:.3f} y={s['y']:.3f} w={s['w']:.3f} h={s['h']:.3f} {fill}")
