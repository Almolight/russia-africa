# -*- coding: utf-8 -*-
"""Import group: geometry, runs, chart series for Comoros / Mauritius / Ethiopia."""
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

# 1-based slide numbers from slides.json
SLIDES = {"КОМОРЫ": 6, "МАВРИКИЙ": 7, "ЭФИОПИЯ": 17}

prs = Presentation(PPTX)


def find_group(shapes, name="import"):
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
        for m in srgb:
            mods.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        base = "#" + srgb.get("val")
        return base + ((" " + ",".join(mods)) if mods else "")
    scheme = el.find(f".//{A}schemeClr")
    if scheme is not None:
        extra = []
        for m in scheme:
            extra.append(m.tag.split("}")[-1] + "=" + (m.get("val") or ""))
        return scheme.get("val") + ((" " + ",".join(extra)) if extra else "")
    return None


def walk_charts(shape):
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        yield shape
    elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            yield from walk_charts(s)


def sheet_scale(slide):
    g = find_group(slide.shapes, "sheet_import_half")
    if g is None:
        return
    xf = xfrm_of(g._element)
    print(
        "SHEET",
        f"ext {xf['w']/EMU:.3f}x{xf['h']/EMU:.3f} in",
        f"chExt {xf['chw']/EMU:.3f}x{xf['chh']/EMU:.3f}",
        f"scale {xf['w']/xf['chw']:.4f} {xf['h']/xf['chh']:.4f}",
    )
    # legend + plot from ethiopia chart
    imp = find_group(g.shapes, "import") if g.shape_type == MSO_SHAPE_TYPE.GROUP else None
    if imp is None:
        return
    ixf = xfrm_of(imp._element)
    print(
        "IMPORT in sheet coords",
        f"off {(ixf['x']-xf['chx'])/EMU:.3f},{(ixf['y']-xf['chy'])/EMU:.3f}",
        f"ext {ixf['w']/EMU:.3f}x{ixf['h']/EMU:.3f}",
    )


for country, slide_no in SLIDES.items():
    slide = prs.slides[slide_no - 1]
    if country == "ЭФИОПИЯ":
        sheet_scale(slide)
    g = find_group(slide.shapes, "import")
    if g is None:
        g = find_group(slide.shapes, "sheet_import_half")
    print("\n" + "=" * 70)
    print(country, "slide", slide_no, "group", g.name if g else None)
    if g is None:
        print("TOP", [s.name for s in slide.shapes])
        continue
    outer = xfrm_of(g._element)
    print(f"size px {px(outer['w']):.1f} x {px(outer['h']):.1f}  inches {outer['w']/EMU:.3f} x {outer['h']/EMU:.3f}")

    for ch in walk_charts(g):
        root = etree.fromstring(ch.chart.part.blob)
        bar = root.find(f".//{C}barChart")
        if bar is not None:
            grouping = bar.find(f"{C}grouping")
            gap = bar.find(f"{C}gapWidth")
            overlap = bar.find(f"{C}overlap")
            print(
                "grouping",
                grouping.get("val") if grouping is not None else None,
                "gap",
                gap.get("val") if gap is not None else None,
                "overlap",
                overlap.get("val") if overlap is not None else None,
            )
        for ser in root.findall(f".//{C}ser"):
            idx = ser.find(f"{C}idx").get("val")
            tx = "".join(ser.find(f"{C}tx").itertext()) if ser.find(f"{C}tx") is not None else ""
            spPr = ser.find(f"{C}spPr")
            col = color_desc(spPr)
            cats = [t.text for t in ser.findall(f".//{C}cat//{C}v")]
            vals = [t.text for t in ser.findall(f".//{C}val//{C}v")]
            print(f" SER {idx} color={col}")
            print(f"  name={tx.strip()}")
            print(f"  cats={cats}")
            print(f"  vals={vals}")
        for ax in list(root.findall(f".//{C}valAx")) + list(root.findall(f".//{C}catAx")):
            tag = ax.tag.split("}")[-1]
            fmt = ax.find(f".//{C}numFmt")
            maj = ax.find(f".//{C}majorUnit")
            print(
                tag,
                "fmt",
                fmt.get("formatCode") if fmt is not None else None,
                "major",
                maj.get("val") if maj is not None else None,
            )
            txPr = ax.find(f"{C}txPr")
            if txPr is not None:
                defR = txPr.find(f".//{A}defRPr")
                if defR is not None:
                    print("  axis sz", defR.get("sz"), "b", defR.get("b"))
        if country == "ЭФИОПИЯ":
            leg = root.find(f".//{C}legend")
            if leg is not None:
                print("LEGEND", etree.tostring(leg, encoding=str)[:2000])
            layout = root.find(f".//{C}plotArea/{C}layout")
            if layout is not None:
                print("PLOT LAYOUT", etree.tostring(layout, encoding=str)[:1500])
            # manual layout of legend
            for el in root.findall(f".//{C}manualLayout"):
                parent = el.getparent().tag.split("}")[-1]
                vals = {c.tag.split("}")[-1]: c.get("val") for c in el}
                print("LAYOUT", parent, vals)

    if country != "ЭФИОПИЯ":
        continue

    print("\n===== GEOMETRY (relative to import group) =====")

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
        if depth:
            print(f"{'  '*depth}{nm:36} {x:7.1f} {y:6.1f} {x2-x:6.1f} {y2-y:5.1f}")
        if tag == f"{P}grpSp":
            chx, chy = xf["chx"], xf["chy"]
            scx = xf["w"] / xf["chw"]
            scy = xf["h"] / xf["chh"]
            ox, oy = xf["x"], xf["y"]

            def child_to_group(cx, cy, to_group=to_group, ox=ox, oy=oy, chx=chx, chy=chy, scx=scx, scy=scy):
                return to_group(ox + (cx - chx) * scx, oy + (cy - chy) * scy)

            for ch in el:
                walk3(ch, child_to_group, depth + 1)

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
            bodyPr = tx.find(f"{A}bodyPr")
            anchor = bodyPr.get("anchor") if bodyPr is not None else None
            lst = tx.find(f"{A}lstStyle/{A}lvl1pPr/{A}defRPr")
            def_sz = lst.get("sz") if lst is not None else None
            def_b = lst.get("b") if lst is not None else None
            def_i = lst.get("i") if lst is not None else None
            def_col = (
                color_desc(lst.find(f"{A}solidFill"))
                if lst is not None and lst.find(f"{A}solidFill") is not None
                else None
            )
            if name == "import_total":
                print("TOTAL bodyPr", etree.tostring(bodyPr, encoding=str) if bodyPr is not None else None)
            for p in tx.findall(f"{A}p"):
                pPr = p.find(f"{A}pPr")
                algn = pPr.get("algn") if pPr is not None else None
                if name == "import_total" and pPr is not None:
                    print("  pPr", etree.tostring(pPr, encoding=str)[:400])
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
                    spc = ""
                    if name == "import_total" and pPr is not None:
                        ln = pPr.find(f"{A}lnSpc")
                        bef = pPr.find(f"{A}spcBef")
                        aft = pPr.find(f"{A}spcAft")
                        spc = f" ln={etree.tostring(ln, encoding=str) if ln is not None else '-'} bef={etree.tostring(bef, encoding=str) if bef is not None else '-'} aft={etree.tostring(aft, encoding=str) if aft is not None else '-'}"
                    print(f"{name:28} sz={sz or '-':5} b={b} i={i} algn={algn} anchor={anchor} col={col}{spc} | {text}")
        elif el.tag == f"{P}grpSp":
            for ch in el:
                walk_runs(ch)

    walk_runs(g._element)
