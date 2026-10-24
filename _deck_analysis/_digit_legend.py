# -*- coding: utf-8 -*-
import sys
sys.path.insert(0, r"d:\Projects\Россия - Африка\_deck_analysis")
from pptx import Presentation
from extract_deck import walk

prs = Presentation(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
acc = []
def ident(x, y):
    return x, y
for el in prs.slides[9]._element:
    walk(el, ident, [], acc)
for s in acc:
    if s["x"] > 3.5 or s["y"] < 5.0 or s["y"] > 6.9:
        continue
    if s["w"] > 3 and s["h"] > 1:
        continue
    txt = (s["text"] or "").replace("\n", " ")[:50]
    print(f"{s['tag']:8} {s['name'][:40]:40} x={s['x']:.3f} y={s['y']:.3f} w={s['w']:.3f} h={s['h']:.3f} {s['fill'] or '-'} {txt}")
