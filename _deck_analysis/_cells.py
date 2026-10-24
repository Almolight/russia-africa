# -*- coding: utf-8 -*-
import sys
sys.path.insert(0, r"d:\Projects\Россия - Африка\_deck_analysis")
from pptx import Presentation
from extract_deck import walk

prs = Presentation(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
# comoros index 5, seychelles 10
for idx in (5, 10):
    print("====", idx)
    acc = []
    def ident(x, y):
        return x, y
    for el in prs.slides[idx]._element:
        walk(el, ident, [], acc)
    for s in acc:
        if s["y"] < 4.9 or s["x"] > 4.2:
            continue
        if s["w"] < 0.05 and s["h"] < 0.05:
            continue
        txt = (s["text"] or "").replace("\n", " ")[:40]
        print(f"{s['tag']:8} {s['name'][:42]:42} x={s['x']:.2f} y={s['y']:.2f} w={s['w']:.2f} h={s['h']:.2f} {s['fill'] or '-':8} {txt}")
