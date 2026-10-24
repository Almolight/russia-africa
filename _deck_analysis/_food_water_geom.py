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

keys = (
    "title_food_water",
    "food_title",
    "food_info",
    "food_comment_brief",
    "food_source",
    "water_title",
    "water_caption",
    "water_comment_brief",
    "water_source",
    "food_chart",
    "water_chart",
)
for s in acc:
    if s["name"] in keys or (s["fill"] and s["fill"].upper() in ("#CDDEEF", "CDDEEF") and 1 < s["y"] < 3.2):
        print(
            f"{s['name'][:36]:36} x={s['x']:.3f} y={s['y']:.3f} w={s['w']:.3f} h={s['h']:.3f} "
            f"fill={s['fill'] or '-'} {(s['text'] or '')[:40].replace(chr(10),' ')}"
        )
