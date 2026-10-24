# -*- coding: utf-8 -*-
"""Egypt rails group: geometry, runs, chart series, source."""
import sys
from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")
PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
EMU = 914400
PPI = 192

prs = Presentation(PPTX)
slide = prs.slides[2]


def find_group(shapes, name="rails"):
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
        xfrm = el.find(f".//{A}xfrm")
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
    for path in (
        f"{P}nvSpPr/{P}cNvPr",
        f"{P}nvCxnSpPr/{P}cNvPr",
        f"{P}nvGrpSpPr/{P}cNvPr",
        f"{P}nvGraphicFramePr/{P}cNvPr",
    ):
        nv = el.find(path)
        if nv is not None:
            return nv.get("name")
    return "?"


def color_desc(el):
    if el is None:
        return None
    srgb = el.find(f".//{A}srgbClr")
    if srgb is not None:
        extra = []
        for m in srgb:
            extra.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        return "#" + srgb.get("val") + ((" " + ",".join(extra)) if extra else "")
    scheme = el.find(f".//{A}schemeClr")
    if scheme is not None:
        extra = []
        for m in scheme:
            extra.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        return scheme.get("val") + ((" " + ",".join(extra)) if extra else "")
    return None


def text_of(el):
    parts = []
    for t in el.findall(f".//{A}t"):
        if t.text:
            parts.append(t.text.replace("\u000b", " / "))
    return " | ".join(parts)[:120]


def walk3(el, to_group, depth=0):
    tag = el.tag
    if tag not in (f"{P}sp", f"{P}cxnSp", f"{P}grpSp", f"{P}graphicFrame"):
        return
    xf = xfrm_of(el)
    if xf is None:
        return
    x, y = to_group(xf["x"], xf["y"])
    x2, y2 = to_group(xf["x"] + xf["w"], xf["y"] + xf["h"])
    nm = name_of(el)
    tx = text_of(el)
    if depth:
        print(f"{'  ' * depth}{nm:36} {x:7.1f} {y:6.1f} {x2 - x:6.1f} {y2 - y:5.1f}  {tx}")
    if tag == f"{P}grpSp":
        chx, chy = xf["chx"], xf["chy"]
        scx = xf["w"] / xf["chw"]
        scy = xf["h"] / xf["chh"]
        ox, oy = xf["x"], xf["y"]

        def child_to_group(cx, cy, to_group=to_group, ox=ox, oy=oy, chx=chx, chy=chy, scx=scx, scy=scy):
            return to_group(ox + (cx - chx) * scx, oy + (cy - chy) * scy)

        for ch in el:
            walk3(ch, child_to_group, depth + 1)


g = find_group(slide.shapes)
print("GROUP", g.name if g else None)
outer = xfrm_of(g._element)
print(f"px {px(outer['w']):.1f} x {px(outer['h']):.1f} slide {px(g.left):.1f},{px(g.top):.1f}")


def root_to_group(x, y, outer=outer):
    return px(x - outer["chx"]), px(y - outer["chy"])


for ch in g._element:
    walk3(ch, root_to_group, 1)

print("\n===== RUNS =====")


def walk_runs(el):
    if el.tag in (f"{P}sp", f"{P}cxnSp"):
        name = name_of(el)
        tx = el.find(f"{P}txBody")
        if tx is None:
            return
        body = tx.find(f"{A}bodyPr")
        if body is not None:
            print("BODY", name, dict(body.attrib))
        lst = tx.find(f"{A}lstStyle/{A}lvl1pPr/{A}defRPr")
        def_sz = lst.get("sz") if lst is not None else None
        def_b = lst.get("b") if lst is not None else None
        def_i = lst.get("i") if lst is not None else None
        def_col = (
            color_desc(lst.find(f"{A}solidFill"))
            if lst is not None and lst.find(f"{A}solidFill") is not None
            else None
        )
        for p in tx.findall(f"{A}p"):
            pPr = p.find(f"{A}pPr")
            algn = pPr.get("algn") if pPr is not None else None
            for r in p.findall(f"{A}r"):
                rPr = r.find(f"{A}rPr")
                t = r.find(f"{A}t")
                text = (t.text or "").replace("\n", "/")
                sz = rPr.get("sz") if rPr is not None and rPr.get("sz") else def_sz
                b = rPr.get("b") if rPr is not None and rPr.get("b") is not None else def_b
                i = rPr.get("i") if rPr is not None and rPr.get("i") is not None else def_i
                col = (
                    color_desc(rPr.find(f"{A}solidFill"))
                    if rPr is not None and rPr.find(f"{A}solidFill") is not None
                    else def_col
                )
                print(f"{name:32} sz={sz or '-':5} b={b} i={i} col={col} algn={algn} | {text}")
    elif el.tag == f"{P}grpSp":
        for ch in el:
            walk_runs(ch)


walk_runs(g._element)

print("\n===== CHART =====")


def walk_charts(shape):
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        yield shape
    elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            yield from walk_charts(s)


for ch in walk_charts(g):
    chart = ch.chart
    print("chart", ch.name, chart.chart_type)
    root = etree.fromstring(chart.part.blob)
    for ser in root.findall(f".//{C}ser"):
        idx = ser.find(f"{C}idx").get("val")
        order = ser.find(f"{C}order").get("val")
        tx = "".join(ser.find(f"{C}tx").itertext()) if ser.find(f"{C}tx") is not None else ""
        spPr = ser.find(f"{C}spPr")
        col = color_desc(spPr)
        print(f" SER {idx} order={order} color={col} name={tx.strip()[:80]}")
        if spPr is not None:
            print("  spPr", etree.tostring(spPr, encoding=str)[:500])
        cats = [t.text for t in ser.findall(f".//{C}cat//{C}v")]
        vals = [t.text for t in ser.findall(f".//{C}val//{C}v")]
        print("  cats", cats)
        print("  vals", vals)
        dLbls = ser.find(f"{C}dLbls")
        if dLbls is not None:
            print("  dLbls", etree.tostring(dLbls, encoding=str)[:900])
    legend = root.find(f".//{C}legend")
    print("LEGEND", etree.tostring(legend, encoding=str)[:900] if legend is not None else None)
    plot = root.find(f".//{C}plotArea")
    layout = plot.find(f"{C}layout") if plot is not None else None
    print("LAYOUT", etree.tostring(layout, encoding=str)[:900] if layout is not None else None)
    gap = root.find(f".//{C}gapWidth")
    overlap = root.find(f".//{C}overlap")
    grouping = root.find(f".//{C}grouping")
    print("gap", gap.get("val") if gap is not None else None, "overlap", overlap.get("val") if overlap is not None else None, "grouping", grouping.get("val") if grouping is not None else None)
    for ax in root.findall(f".//{C}valAx") + root.findall(f".//{C}catAx"):
        tag = ax.tag.split("}")[-1]
        delete = ax.find(f"{C}delete")
        print(tag, "delete", delete.get("val") if delete is not None else None)
        print(etree.tostring(ax, encoding=str)[:500])

print("\n===== SOURCE =====")
for s in slide.shapes:
    if not s.has_text_frame:
        continue
    if "Colombo" not in (s.text_frame.text or ""):
        continue
    print(s.name, f"{px(s.left):.1f} {px(s.top):.1f} {px(s.width):.1f} {px(s.height):.1f}")
    # relative to rails group
    print("rel", f"{px(s.left - g.left):.1f} {px(s.top - g.top):.1f}")
    body = s._element.find(f".//{A}bodyPr")
    if body is not None:
        print("BODY", dict(body.attrib))
    for p in s.text_frame.paragraphs:
        for r in p.runs:
            col = None
            try:
                col = str(r.font.color.rgb)
            except Exception:
                col = None
            print(
                "run",
                r.font.size.pt if r.font.size else None,
                "b",
                r.font.bold,
                "i",
                r.font.italic,
                col,
                "|",
                r.text,
            )
