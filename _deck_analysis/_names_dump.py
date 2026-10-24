# -*- coding: utf-8 -*-
"""Dump child shape names + full text for content groups on slide 0 and a few others."""
import sys
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

PPTX = r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
prs = Presentation(PPTX)
_out = open(r"d:\Projects\Россия - Африка\_deck_analysis\_names.txt", "w", encoding="utf-8")


def print(*args, **kwargs):  # noqa: A001
    kwargs["file"] = _out
    return __builtins__.print(*args, **kwargs)

TARGETS = {
    "food", "water", "agro", "Group 37", "pop", "Group 476", "health",
    "top_com_chart_half", "top_com_list", "metrics_el_alt", "title_food_water",
    "Группа 1",
}


def walk(shape, depth=0):
    t = ""
    if getattr(shape, "has_text_frame", False):
        t = shape.text_frame.text.replace("\n", " | ")
    print(f"{'  '*depth}{shape.name} :: {t[:180]}")
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for c in shape.shapes:
            walk(c, depth + 1)


WANT = {
    2: {"Group 353", "rails", "roads", "map_source"},
    5: {"tourism", "sheet_import_half", "str_econ_group"},
    1: {"debt", "sheet_investors", "gdp"},
    9: {"digit"},
    13: {"food_alt_equatorial_guinea", "rails_alt", "sheet_agro_half", "Group 353"},
    15: {"top_com_alt"},
    16: {"tourism", "import", "sheet_import_half"},
}

for idx, names in WANT.items():
    slide = prs.slides[idx]
    print(f"\n===== SLIDE {idx+1} =====")
    for sh in slide.shapes:
        if sh.name in names or sh.name.startswith("gdp_structure"):
            print(f"\n## {sh.name} @ {sh.left.inches:.3f},{sh.top.inches:.3f} {sh.width.inches:.3f}x{sh.height.inches:.3f}")
            if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                walk(sh)
            elif sh.has_text_frame:
                print(sh.text_frame.text.replace("\n", " | "))

_out.close()
