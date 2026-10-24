# -*- coding: utf-8 -*-
"""Compact per-slide layout: top-level boxes + charts inside named groups."""
import sys
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")

PPTX = r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
prs = Presentation(PPTX)
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"


def charts_in(shape, acc=None):
    if acc is None:
        acc = []
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        ch = shape.chart
        cats = []
        try:
            cats = [str(c) for c in ch.plots[0].categories]
        except Exception as e:
            cats = [f"ERR {e}"]
        series = []
        for s in ch.series:
            vals = []
            try:
                vals = [None if v is None else round(float(v), 6) for v in s.values]
            except Exception as e:
                vals = [str(e)]
            series.append((s.name, vals))
        acc.append((shape.name, str(ch.chart_type).split(" ")[0], cats, series))
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for c in shape.shapes:
            charts_in(c, acc)
    return acc


def texts_in(shape, acc=None, depth=0):
    if acc is None:
        acc = []
    if shape.has_text_frame:
        t = shape.text_frame.text.strip()
        if t:
            acc.append(t.replace("\n", " / "))
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for c in shape.shapes:
            texts_in(c, acc, depth + 1)
    return acc


for i, slide in enumerate(prs.slides):
    country = "?"
    print(f"\n======== SLIDE {i+1} ========")
    for sh in slide.shapes:
        if sh.name == "country" and sh.has_text_frame:
            country = sh.text_frame.text.strip()
    print("COUNTRY", country)
    for sh in slide.shapes:
        t = ""
        if sh.has_text_frame:
            t = sh.text_frame.text.strip().replace("\n", " / ")[:80]
        kind = str(sh.shape_type).split(" ")[0]
        print(
            f"  {sh.name:28} {kind:12} {sh.left.inches:7.3f} {sh.top.inches:7.3f} "
            f"{sh.width.inches:6.3f}x{sh.height.inches:5.3f}  {t}"
        )
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            chs = charts_in(sh)
            if chs:
                for name, ctype, cats, series in chs:
                    print(f"      CHART {name} {ctype} cats={cats[:8]}")
                    for sn, vals in series:
                        print(f"        SER {sn}: {vals[:8]}")
            else:
                tx = texts_in(sh)
                if tx:
                    print("      TX " + " || ".join(tx)[:400])
