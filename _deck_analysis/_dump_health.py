# -*- coding: utf-8 -*-
"""Positions + runs of health group, Burundi, px at 192 dpi."""
import sys
from lxml import etree
from pptx import Presentation

sys.stdout.reconfigure(encoding="utf-8")

PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
EMU = 914400
PPI = 192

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


def px(emu):
    return emu / EMU * PPI


def xfrm_of(el):
    xfrm = el.find(f"{P}spPr/{A}xfrm")
    if xfrm is None:
        xfrm = el.find(f"{P}grpSpPr/{A}xfrm")
    if xfrm is None:
        return None
    off = xfrm.find(f"{A}off")
    ext = xfrm.find(f"{A}ext")
    ch = xfrm.find(f"{A}chOff")
    che = xfrm.find(f"{A}chExt")
    return {
        "x": int(off.get("x")),
        "y": int(off.get("y")),
        "w": int(ext.get("cx")),
        "h": int(ext.get("cy")),
        "chx": int(ch.get("x")) if ch is not None else None,
        "chy": int(ch.get("y")) if ch is not None else None,
        "chw": int(che.get("cx")) if che is not None else None,
        "chh": int(che.get("cy")) if che is not None else None,
    }


def name_of(el):
    for path in (f"{P}nvSpPr/{P}cNvPr", f"{P}nvCxnSpPr/{P}cNvPr", f"{P}nvGrpSpPr/{P}cNvPr"):
        nv = el.find(path)
        if nv is not None:
            return nv.get("name")
    return "?"


def color_desc(el):
    if el is None:
        return None
    srgb = el.find(f"{A}srgbClr")
    if srgb is not None:
        return "#" + srgb.get("val")
    scheme = el.find(f"{A}schemeClr")
    if scheme is not None:
        extra = []
        for m in scheme:
            extra.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        return scheme.get("val") + ((" " + ",".join(extra)) if extra else "")
    return None


def text_of(el):
    parts = []
    tx = el.find(f"{P}txBody")
    if tx is None:
        return ""
    for t in tx.findall(f".//{A}t"):
        if t.text:
            parts.append(t.text.replace("\u000b", " / "))
    return " | ".join(parts)[:80]


def walk3(el, to_group, depth=0):
    tag = el.tag
    if tag not in (f"{P}sp", f"{P}cxnSp", f"{P}grpSp"):
        return
    xf = xfrm_of(el)
    if xf is None:
        return
    x, y = to_group(xf["x"], xf["y"])
    x2, y2 = to_group(xf["x"] + xf["w"], xf["y"] + xf["h"])
    w, h = x2 - x, y2 - y
    nm = name_of(el)
    tx = text_of(el)
    if depth == 0:
        print(f"ROOT {w:.1f} x {h:.1f}")
    else:
        print(f"{'  '*depth}{nm:42} {x:7.1f} {y:6.1f} {w:6.1f} {h:5.1f}  {tx}")
    if tag == f"{P}grpSp":
        chx, chy = xf["chx"], xf["chy"]
        scx = xf["w"] / xf["chw"]
        scy = xf["h"] / xf["chh"]
        ox, oy = xf["x"], xf["y"]

        def child_to_group(cx, cy, to_group=to_group, ox=ox, oy=oy, chx=chx, chy=chy, scx=scx, scy=scy):
            return to_group(ox + (cx - chx) * scx, oy + (cy - chy) * scy)

        for ch in el:
            walk3(ch, child_to_group, depth + 1)


def root_to_group(x, y, outer):
    return px(x - outer["chx"]), px(y - outer["chy"])


g = find_group(prs.slides[0].shapes)
outer = xfrm_of(g._element)
print(f"GROUP w={px(outer['w']):.1f} h={px(outer['h']):.1f}")
for ch in g._element:
    walk3(ch, lambda x, y, outer=outer: root_to_group(x, y, outer), 1)


print("\n===== RUNS =====")


def walk_runs(el):
    tag = el.tag
    if tag in (f"{P}sp", f"{P}cxnSp"):
        name = name_of(el)
        tx = el.find(f"{P}txBody")
        spPr = el.find(f"{P}spPr")
        fill = None
        ln = None
        if spPr is not None:
            sf = spPr.find(f"{A}solidFill")
            fill = color_desc(sf) if sf is not None else ("noFill" if spPr.find(f"{A}noFill") is not None else None)
            line = spPr.find(f"{A}ln")
            if line is not None:
                lc = color_desc(line.find(f"{A}solidFill"))
                dash = line.find(f"{A}prstDash")
                ln = f"w={line.get('w')} col={lc} dash={dash.get('val') if dash is not None else None}"
        if tx is None and tag != f"{P}cxnSp":
            print(f"{name:42} FILL={fill} LN={ln}")
            return
        if tx is None:
            print(f"{name:42} LN={ln}")
            return
        bodyPr = tx.find(f"{A}bodyPr")
        anchor = bodyPr.get("anchor") if bodyPr is not None else None
        lst = tx.find(f"{A}lstStyle/{A}lvl1pPr/{A}defRPr")
        def_sz = lst.get("sz") if lst is not None else None
        def_b = lst.get("b") if lst is not None else None
        def_i = lst.get("i") if lst is not None else None
        def_col = color_desc(lst.find(f"{A}solidFill")) if lst is not None else None
        for r in tx.findall(f".//{A}r"):
            rPr = r.find(f"{A}rPr")
            t = r.find(f"{A}t")
            text = (t.text or "").replace("\u000b", "/")
            sz = rPr.get("sz") if rPr is not None and rPr.get("sz") else def_sz
            b = rPr.get("b") if rPr is not None and rPr.get("b") is not None else def_b
            i = rPr.get("i") if rPr is not None and rPr.get("i") is not None else def_i
            col = color_desc(rPr.find(f"{A}solidFill")) if rPr is not None and rPr.find(f"{A}solidFill") is not None else def_col
            latin = None
            if rPr is not None:
                lat = rPr.find(f"{A}latin")
                latin = lat.get("typeface") if lat is not None else None
            print(f"{name:42} sz={sz or '-':5} b={b} i={i} col={col} font={latin} anc={anchor} | {text}")
        if not list(tx.findall(f".//{A}r")):
            print(f"{name:42} FILL={fill} LN={ln} (no runs)")
    elif tag == f"{P}grpSp":
        for ch in el:
            if ch.tag in (f"{P}sp", f"{P}cxnSp", f"{P}grpSp"):
                walk_runs(ch)


walk_runs(g._element)

print("\n===== FILLS / LINES (shapes) =====")


def walk_style(el, depth=0):
    tag = el.tag
    if tag in (f"{P}sp", f"{P}cxnSp"):
        name = name_of(el)
        spPr = el.find(f"{P}spPr")
        if spPr is None:
            return
        print(f"\n---- {name} ----")
        print(etree.tostring(spPr, pretty_print=True, encoding=str)[:1800])
    elif tag == f"{P}grpSp":
        for ch in el:
            if ch.tag in (f"{P}sp", f"{P}cxnSp", f"{P}grpSp"):
                walk_style(ch, depth + 1)


walk_style(g._element)
