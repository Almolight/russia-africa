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

# edu group and grey card
for s in acc:
    if s["y"] < 4.9 or s["y"] > 7.1 or s["x"] > 7:
        continue
    if (
        "edu" in s["name"].lower()
        or "school" in s["name"].lower()
        or "gov_exp" in s["name"].lower()
        or (s["fill"] and s["fill"].upper() in ("#F2F2F2", "F2F2F2"))
        or s["name"].startswith("Группа 476")
        or "коэффициент" in (s["text"] or "").lower()
        or "расход" in (s["text"] or "").lower()
    ):
        print(
            f"{s['name'][:40]:40} x={s['x']:.3f} y={s['y']:.3f} w={s['w']:.3f} h={s['h']:.3f} "
            f"{s['fill'] or '-':8} {(s['text'] or '')[:36].replace(chr(10),' ')}"
        )
