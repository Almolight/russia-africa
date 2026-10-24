# -*- coding: utf-8 -*-
"""Malawi gdp group: geometry, runs, line series."""
import sys
from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")
PPTX = r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/presentationml}"
# presentation namespace is usually presentationml/2006/main
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
EMU = 914400
PPI = 192

prs = Presentation(PPTX)
slide = prs.slides[7]


def find_group(shapes, name="gdp"):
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
        xfrm = el.find(f"{P}xfrm")
    if xfrm is None:
        return None
    off = xfrm.find(f"{A}off")
    ext = xfrm.find(f"{A}ext")
    if off is None or ext is None:
        return None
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
        mods = []
        for m in list(srgb):
            mods.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        base = "#" + srgb.get("val")
        return base + ((" " + ",".join(mods)) if mods else "")
    scheme = el.find(f".//{A}schemeClr")
    if scheme is not None:
        extra = []
        for m in list(scheme):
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
            parts.append(t.text.replace("\u000b", " / ").replace("\n", " / "))
    return " | ".join(parts)[:110]


def walk3(el, to_group, depth=0):
    tag = el.tag
    if tag not in (f"{P}sp", f"{P}cxnSp", f"{P}grpSp", f"{P}graphicFrame"):
        return
    xf = xfrm_of(el)
    if xf is None:
        return
    x, y = to_group(xf["x"], xf["y"])
    x2, y2 = to_group(xf["x"] + xf["w"], xf["y"] + xf["h"])
    w, h = x2 - x, y2 - y
    nm = name_of(el)
    tx = text_of(el)
    print(f"{'  '*depth}{nm:28} {x:7.1f} {y:6.1f} {w:6.1f} {h:5.1f}  {tx}")
    if tag == f"{P}grpSp" and xf["chw"]:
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


g = find_group(slide.shapes)
outer = xfrm_of(g._element)
print(f"GROUP w={px(outer['w']):.1f} h={px(outer['h']):.1f}")
for ch in g._element:
    walk3(ch, lambda x, y, outer=outer: root_to_group(x, y, outer), 1)

print("\n===== RUNS / FILLS =====")


def walk_runs(el):
    if el.tag in (f"{P}sp", f"{P}cxnSp"):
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
        if tx is None:
            print(f"{name:28} FILL={fill} LN={ln}")
            return
        bodyPr = tx.find(f"{A}bodyPr")
        anchor = bodyPr.get("anchor") if bodyPr is not None else None
        for p in tx.findall(f"{A}p"):
            pPr = p.find(f"{A}pPr")
            algn = pPr.get("algn") if pPr is not None else None
            spc = None
            if pPr is not None:
                spcBef = pPr.find(f"{A}spcBef/{A}spcPts")
                spc = spcBef.get("val") if spcBef is not None else None
            lst = tx.find(f"{A}lstStyle/{A}lvl1pPr/{A}defRPr")
            def_sz = lst.get("sz") if lst is not None else None
            def_b = lst.get("b") if lst is not None else None
            def_i = lst.get("i") if lst is not None else None
            def_col = color_desc(lst.find(f"{A}solidFill")) if lst is not None and lst.find(f"{A}solidFill") is not None else None
            runs = p.findall(f"{A}r")
            if not runs:
                print(f"{name:28} (empty p) algn={algn}")
            for r in runs:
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
                print(f"{name:28} sz={sz or '-':5} b={b} i={i} col={col} algn={algn} spc={spc} anc={anchor} FILL={fill} | {text}")
        if not list(tx.findall(f".//{A}r")):
            print(f"{name:28} FILL={fill} LN={ln}")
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
    print("chart", ch.name, f"{px(ch.width):.1f}x{px(ch.height):.1f}")
    root = etree.fromstring(chart.part.blob)
    for ser in root.findall(f".//{C}ser"):
        idx = ser.find(f"{C}idx").get("val")
        tx = "".join(t.text or "" for t in ser.findall(f".//{C}tx//{A}t"))
        if not tx:
            tx = "".join(ser.find(f"{C}tx").itertext()) if ser.find(f"{C}tx") is not None else ""
        spPr = ser.find(f"{C}spPr")
        print(f"\nSER {idx} {tx!r}")
        print("  line", color_desc(spPr), etree.tostring(spPr, encoding=str)[:500] if spPr is not None else None)
        marker = ser.find(f"{C}marker")
        print("  marker", etree.tostring(marker, encoding=str)[:400] if marker is not None else None)
        cats = [t.text for t in ser.findall(f".//{C}cat//{C}v")]
        vals = [t.text for t in ser.findall(f".//{C}val//{C}v")]
        print("  cats", cats)
        print("  vals", vals)
    for tag in ("legend", "plotArea"):
        pass
    legend = root.find(f".//{C}legend")
    print("\nLEGEND", etree.tostring(legend, encoding=str)[:1500] if legend is not None else None)
    for ax_tag in (f"{C}valAx", f"{C}catAx"):
        for ax in root.findall(f".//{ax_tag}"):
            print("\nAX", ax_tag.split("}")[-1])
            scaling = ax.find(f"{C}scaling")
            print(" scaling", etree.tostring(scaling, encoding=str)[:300] if scaling is not None else None)
            for child in ax:
                nm = child.tag.split("}")[-1]
                if nm in ("majorGridlines", "minorGridlines", "spPr", "txPr", "numFmt", "delete", "majorTickMark", "tickLblPos", "crosses", "axPos", "auto"):
                    print(" ", nm, child.get("val"), etree.tostring(child, encoding=str)[:350])
    plot = root.find(f".//{C}plotArea")
    layout = plot.find(f"{C}layout") if plot is not None else None
    print("\nLAYOUT", etree.tostring(layout, encoding=str)[:600] if layout is not None else None)
    chart_el = root.find(f".//{C}chart")
    # drop lines / upDown / hiLow not relevant
    for el in root.findall(f".//{C}marker"):
        pass
    # chart space spPr
    sp = root.find(f".//{C}spPr")
    print("CHART SP", etree.tostring(sp, encoding=str)[:400] if sp is not None else None)
