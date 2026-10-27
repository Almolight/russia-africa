# -*- coding: utf-8 -*-
"""Extract 19 country slides into block-library/src/data/deck.json."""
from __future__ import annotations

import colorsys
import json
import re
from collections import defaultdict
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

PPTX = Path(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
OUT = Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json")
REPORT = Path(r"d:\Projects\Россия - Африка\_deck_analysis\_extract_report.txt")

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
C = "{http://schemas.openxmlformats.org/drawingml/2006/chart}"
CX = "{http://schemas.microsoft.com/office/drawing/2014/chartex}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
EMU = 914400

COUNTRIES = [
    ("burundi", "Бурунди", "Burundi", "Burundi", "🇧🇮"),
    ("gabon", "Габон", "Gabon", "Gabon", "🇬🇦"),
    ("egypt", "Египет", "Egypt", "Égypte", "🇪🇬"),
    ("zimbabwe", "Зимбабве", "Zimbabwe", "Zimbabwe", "🇿🇼"),
    ("kenya", "Кения", "Kenya", "Kenya", "🇰🇪"),
    ("comoros", "Коморы", "Comoros", "Comores", "🇰🇲"),
    ("mauritius", "Маврикий", "Mauritius", "Maurice", "🇲🇺"),
    ("malawi", "Малави", "Malawi", "Malawi", "🇲🇼"),
    ("morocco", "Марокко", "Morocco", "Maroc", "🇲🇦"),
    ("rwanda", "Руанда", "Rwanda", "Rwanda", "🇷🇼"),
    ("seychelles", "Сейшелы", "Seychelles", "Seychelles", "🇸🇨"),
    ("sudan", "Судан", "Sudan", "Soudan", "🇸🇩"),
    ("tanzania", "Танзания", "Tanzania", "Tanzanie", "🇹🇿"),
    ("eq-guinea", "Экваториальная Гвинея", "Equatorial Guinea", "Guinée équatoriale", "🇬🇶"),
    ("eritrea", "Эритрея", "Eritrea", "Érythrée", "🇪🇷"),
    ("eswatini", "Эсватини", "Eswatini", "Eswatini", "🇸🇿"),
    ("ethiopia", "Эфиопия", "Ethiopia", "Éthiopie", "🇪🇹"),
    ("south-africa", "ЮАР", "South Africa", "Afrique du Sud", "🇿🇦"),
    ("south-sudan", "Южный Судан", "South Sudan", "Soudan du Sud", "🇸🇸"),
    ("drc", "ДРК", "DRC", "RDC", "🇨🇩"),
    ("congo", "Конго", "Congo", "Congo", "🇨🇬"),
]

THEMES = [
    ("food", "ПРОДОВОЛЬСТВЕННАЯ БЕЗОПАСНОСТЬ И ДОСТУП К ВОДЕ", "FOOD SECURITY AND ACCESS TO WATER", "SÉCURITÉ ALIMENTAIRE ET ACCÈS À L'EAU"),
    ("energy", "ДОСТУПНАЯ ЭНЕРГИЯ И ЭНЕРГЕТИЧЕСКАЯ БЕЗОПАСНОСТЬ", "AFFORDABLE ENERGY AND ENERGY SECURITY", "ÉNERGIE ABORDABLE ET SÉCURITÉ ÉNERGÉTIQUE"),
    ("logistics", "СВЯЗАННОСТЬ И ЛОГИСТИКА", "CONNECTIVITY AND LOGISTICS", "CONNECTIVITÉ ET LOGISTIQUE"),
    ("finance", "ФИНАНСЫ ДЛЯ РАЗВИТИЯ И ИНВЕСТИЦИЙ", "FINANCE FOR DEVELOPMENT AND INVESTMENT", "FINANCEMENT DU DÉVELOPPEMENT ET DE L'INVESTISSEMENT"),
    ("info", "ИНФОРМАЦИЯ И ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ", "INFORMATION AND ARTIFICIAL INTELLIGENCE", "INFORMATION ET INTELLIGENCE ARTIFICIELLE"),
    ("gov", "ГОСУДАРСТВЕННОЕ УПРАВЛЕНИЕ И СЕРВИСЫ", "GOVERNMENT AND PUBLIC SERVICES", "ADMINISTRATION ET SERVICES PUBLICS"),
    ("urban", "ГОРОДСКИЕ СЕРВИСЫ, ТОРГОВЛЯ И ТУРИЗМ", "URBAN SERVICES, TRADE AND TOURISM", "SERVICES URBAINS, COMMERCE ET TOURISME"),
    ("human", "ЧЕЛОВЕК", "HUMAN CAPITAL", "CAPITAL HUMAIN"),
    ("tech", "ТЕХНОЛОГИИ", "TECHNOLOGY", "TECHNOLOGIES"),
]

PALETTE = ["#112C3F", "#4190CB", "#80B5DC", "#C0DAEE", "#B3C5CE", "#D9D9D9", "#E4E4E4"]


def rnd(v, n=6):
    if v is None:
        return None
    return round(float(v), n)


def parse_int_locale(text) -> int:
    """Parse '1755' / '1,755' / '1 755' / '1\\xa0755'."""
    if text is None:
        return 0
    if isinstance(text, (int, float)):
        return int(round(text))
    s = str(text).replace("\u00a0", " ").replace(" ", "").replace(",", "")
    s = re.sub(r"[^\d\-]", "", s)
    if not s or s == "-":
        return 0
    return int(s)


def theme_id(text: str) -> str:
    t = text.upper().replace("\u00a0", " ")
    rules = [
        ("ПРОДОВОЛЬ", "food"),
        ("FOOD SECURITY", "food"),
        ("SÉCURITÉ ALIMENTAIRE", "food"),
        ("SECURITE ALIMENTAIRE", "food"),
        ("ЭНЕРГ", "energy"),
        ("AFFORDABLE ENERGY", "energy"),
        ("ENERGY SECURITY", "energy"),
        ("ÉNERGIE ABORDABLE", "energy"),
        ("ENERGIE ABORDABLE", "energy"),
        ("СВЯЗАН", "logistics"),
        ("CONNECTIVITY", "logistics"),
        ("CONNECTIVITÉ", "logistics"),
        ("CONNECTIVITE", "logistics"),
        ("ФИНАНС", "finance"),
        ("FINANCE FOR", "finance"),
        ("INVESTMENT FINANCE", "finance"),
        ("DEVELOPMENT AND INVESTMENT FINANCE", "finance"),
        ("FINANCEMENT", "finance"),
        ("ИНФОРМАЦ", "info"),
        ("INFORMATION AND", "info"),
        ("INFORMATION ET", "info"),
        ("ГОСУДАРСТВ", "gov"),
        ("GOVERNMENT AND", "gov"),
        ("ADMINISTRATION ET", "gov"),
        ("ГОРОДСК", "urban"),
        ("URBAN SERVICES", "urban"),
        ("SERVICES URBAINS", "urban"),
        ("ЧЕЛОВЕК", "human"),
        ("HUMAN CAPITAL", "human"),
        ("CAPITAL HUMAIN", "human"),
        ("ТЕХНОЛОГ", "tech"),
        ("TECHNOLOGY", "tech"),
        ("TECHNOLOGIES", "tech"),
    ]
    for key, tid in rules:
        if key in t:
            return tid
    return "unknown"


def norm_title(text: str) -> str:
    t = (text or "").replace("\u00a0", " ").strip().upper()
    for a, b in (
        ("Ё", "Е"),
        ("É", "E"),
        ("È", "E"),
        ("Ê", "E"),
        ("Ë", "E"),
        ("À", "A"),
        ("Â", "A"),
        ("Ä", "A"),
        ("Ù", "U"),
        ("Û", "U"),
        ("Ü", "U"),
        ("Ô", "O"),
        ("Ö", "O"),
        ("Î", "I"),
        ("Ï", "I"),
        ("Ç", "C"),
        ("’", "'"),
        ("`", "'"),
    ):
        t = t.replace(a, b)
    return " ".join(t.split())


def country_meta_by_title(text: str):
    key = norm_title(text)
    aliases = {
        "ЮАР": "south-africa",
        "SOUTH AFRICA": "south-africa",
        "AFRIQUE DU SUD": "south-africa",
        "ЭКВАТОРИАЛЬНАЯ ГВИНЕЯ": "eq-guinea",
        "EQUATORIAL GUINEA": "eq-guinea",
        "GUINEE EQUATORIALE": "eq-guinea",
        "ЮЖНЫЙ СУДАН": "south-sudan",
        "SOUTH SUDAN": "south-sudan",
        "SOUDAN DU SUD": "south-sudan",
        "КОМОРЫ": "comoros",
        "COMOROS": "comoros",
        "COMORES": "comoros",
        "МАВРИКИЙ": "mauritius",
        "MAURITIUS": "mauritius",
        "MAURICE": "mauritius",
        "МАРОККО": "morocco",
        "MOROCCO": "morocco",
        "MAROC": "morocco",
        "СУДАН": "sudan",
        "SUDAN": "sudan",
        "SOUDAN": "sudan",
        "ТАНЗАНИЯ": "tanzania",
        "TANZANIA": "tanzania",
        "TANZANIE": "tanzania",
        "ЕГИПЕТ": "egypt",
        "EGYPT": "egypt",
        "EGYPTE": "egypt",
        "ЭРИТРЕЯ": "eritrea",
        "ERITREA": "eritrea",
        "ERYTHREE": "eritrea",
        "ЭФИОПИЯ": "ethiopia",
        "ETHIOPIA": "ethiopia",
        "ETHIOPIE": "ethiopia",
        "СЕЙШЕЛЫ": "seychelles",
        "SEYCHELLES": "seychelles",
        "ДР КОНГО": "drc",
        "DR CONGO": "drc",
        "ДРК": "drc",
        "DRC": "drc",
        "RDC": "drc",
        "RD CONGO": "drc",
        "DR CONGO": "drc",
        "РЕСПУБЛИКА КОНГО": "congo",
        "REPUBLIC OF THE CONGO": "congo",
        "REPUBLIQUE DU CONGO": "congo",
        "КОНГО": "congo",
        "CONGO": "congo",
        "КАБО-ВЕРДЕ": "cabo-verde",
        "CABO VERDE": "cabo-verde",
        "CAP-VERT": "cabo-verde",
        "CAP VERT": "cabo-verde",
        "ЦАР": "car",
        "CAR": "car",
        "RCA": "car",
        "ГАМБИЯ": "the-gambia",
        "THE GAMBIA": "the-gambia",
        "GAMBIE": "the-gambia",
        "КОТ-Д'ИВУАР": "cote-d-ivoire",
        "COTE D'IVOIRE": "cote-d-ivoire",
    }
    cid = aliases.get(key)
    if not cid:
        for meta in COUNTRIES:
            if key in {norm_title(meta[1]), norm_title(meta[2]), norm_title(meta[3])}:
                cid = meta[0]
                break
    if not cid:
        return None
    return next(m for m in COUNTRIES if m[0] == cid)


def is_avg_caption(text: str) -> bool:
    t = (text or "").replace("\u00a0", " ").strip().lower()
    return (
        t.startswith("среднее")
        or t.startswith("average")
        or "average" in t[:24]
        or t.startswith("moyenne")
        or t.startswith("sub-saharan africa average")
        or t.startswith("ssa average")
    )


def split_el_africa(text: str) -> tuple[str, str]:
    """el_losses_africa: '16%\\nсреднее по Африке\\nв 2023 г.' → rank, note."""
    paras = [p.strip() for p in (text or "").replace("\r", "").split("\n") if p.strip()]
    if not paras:
        return "", ""
    head = paras[0].replace("\u00a0", " ").replace(" ", "")
    if "%" in head and "/" not in head and len(head) <= 8:
        return paras[0].strip(), "\n".join(paras[1:]).strip()
    return "", "\n".join(paras).strip()


def is_source_line(text: str) -> bool:
    t = (text or "").replace("\u00a0", " ").strip().lower()
    return t.startswith("источник") or t.startswith("source")


def is_africa_label(text: str) -> bool:
    t = norm_title(text)
    return t in {"АФРИКА", "AFRICA", "AFRIQUE"} or t.startswith("АФРИКА") or t.startswith("AFRICA") or t.startswith("AFRIQUE")


def is_world_label(text: str) -> bool:
    return norm_title(text) in {"МИР", "WORLD", "MONDE"}


def is_note_line(text: str) -> bool:
    t = (text or "").replace("\u00a0", " ").strip().lower()
    return t.startswith("прим") or t.startswith("note") or t.startswith("remarque")


def hex_rgb(h):
    h = h.strip().lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def rgb_hex(r, g, b):
    return "#{:02X}{:02X}{:02X}".format(
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
    )


def resolve_srgb(el):
    """el is a:srgbClr."""
    if el is None:
        return None
    base = el.get("val")
    if not base:
        return None
    r, g, b = hex_rgb(base)
    lum_mod = el.find(f"{A}lumMod")
    lum_off = el.find(f"{A}lumOff")
    shade = el.find(f"{A}shade")
    alpha = el.find(f"{A}alpha")
    if lum_mod is not None or lum_off is not None:
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if lum_mod is not None:
            l *= int(lum_mod.get("val")) / 100000
        if lum_off is not None:
            l += int(lum_off.get("val")) / 100000
        l = max(0.0, min(1.0, l))
        r, g, b = [c * 255 for c in colorsys.hls_to_rgb(h, l, s)]
    if shade is not None:
        k = int(shade.get("val")) / 100000
        r, g, b = r * k, g * k, b * k
    if alpha is not None:
        a = int(alpha.get("val")) / 100000
        r = r * a + 255 * (1 - a)
        g = g * a + 255 * (1 - a)
        b = b * a + 255 * (1 - a)
    return rgb_hex(r, g, b)


def solid_color(solid):
    if solid is None:
        return None
    srgb = solid.find(f"{A}srgbClr")
    if srgb is not None:
        return resolve_srgb(srgb)
    scheme = solid.find(f"{A}schemeClr")
    if scheme is not None:
        # deck accent fallbacks used when a theme color sneaks in
        name = scheme.get("val") or ""
        mapped = {
            "tx1": "#000000",
            "bg1": "#FFFFFF",
            "dk1": "#000000",
            "lt1": "#FFFFFF",
            "accent1": "#112C3F",
            "accent2": "#4190CB",
            "accent3": "#80B5DC",
            "accent4": "#C0DAEE",
            "accent5": "#9A4937",
            "accent6": "#B3C5CE",
        }.get(name, "#4190CB")
        fake = etree.fromstring(
            f'<a:srgbClr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" val="{mapped[1:]}"/>'
        )
        for child in list(scheme):
            fake.append(child)
        return resolve_srgb(fake)
    return None


def label_ink(fill: str) -> str:
    r, g, b = hex_rgb(fill)
    lum = (r * 299 + g * 587 + b * 114) / 1000
    return "#000000" if lum >= 180 else "#FFFFFF"


def xfrm_of(el):
    xfrm = None
    for path in (
        f"{P}spPr/{A}xfrm",
        f"{P}grpSpPr/{A}xfrm",
        f"{P}xfrm",
        f"{A}xfrm",
    ):
        xfrm = el.find(path)
        if xfrm is not None:
            break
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
        "chx": int(ch.get("x")) if ch is not None else 0,
        "chy": int(ch.get("y")) if ch is not None else 0,
        "chw": int(che.get("cx")) if che is not None else int(ext.get("cx")),
        "chh": int(che.get("cy")) if che is not None else int(ext.get("cy")),
    }


def name_of(el):
    for path in (
        f"{P}nvSpPr/{P}cNvPr",
        f"{P}nvCxnSpPr/{P}cNvPr",
        f"{P}nvGrpSpPr/{P}cNvPr",
        f"{P}nvGraphicFramePr/{P}cNvPr",
        f"{P}nvPicPr/{P}cNvPr",
    ):
        nv = el.find(path)
        if nv is not None:
            return nv.get("name") or ""
    return ""


def direct_text(el):
    tx = el.find(f"{P}txBody")
    if tx is None:
        return ""
    paras = []
    for p in tx.findall(f"{A}p"):
        parts = []
        for child in p:
            if child.tag == f"{A}br":
                parts.append("\n")
            elif child.tag in (f"{A}r", f"{A}fld"):
                for t in child.findall(f"{A}t"):
                    if t.text:
                        parts.append(t.text)
        paras.append("".join(parts))
    return "\n".join(paras).strip()


def font_pt(el):
    tx = el.find(f"{P}txBody")
    if tx is None:
        return None
    for rPr in tx.findall(f".//{A}rPr"):
        if rPr.get("sz"):
            return int(rPr.get("sz")) / 100
    for rPr in tx.findall(f".//{A}defRPr"):
        if rPr.get("sz"):
            return int(rPr.get("sz")) / 100
    return None


def fill_of(el):
    solid = el.find(f"{P}spPr/{A}solidFill")
    if solid is None:
        solid = el.find(f"{A}solidFill")
    return solid_color(solid)


def stroke_of(el):
    ln = el.find(f"{P}spPr/{A}ln")
    if ln is None:
        ln = el.find(f"{A}ln")
    if ln is None:
        return None, None
    solid = ln.find(f"{A}solidFill")
    color = solid_color(solid)
    w_emu = ln.get("w")
    width = float(w_emu) / EMU if w_emu else None
    return color, width


SHAPE_TAGS = {f"{P}sp", f"{P}cxnSp", f"{P}grpSp", f"{P}graphicFrame", f"{P}pic"}


def walk(el, transform, path, acc):
    if el.tag not in SHAPE_TAGS:
        for ch in el:
            walk(ch, transform, path, acc)
        return
    xf = xfrm_of(el)
    if xf is None:
        return
    x, y = transform(xf["x"], xf["y"])
    x2, y2 = transform(xf["x"] + xf["w"], xf["y"] + xf["h"])
    nm = name_of(el)
    item = {
        "name": nm,
        "tag": el.tag.split("}")[-1],
        "path": path + [nm],
        "x": (x2 + x) / 2 and x / EMU,
        "y": y / EMU,
        "w": (x2 - x) / EMU,
        "h": (y2 - y) / EMU,
        "text": direct_text(el),
        "sizePt": font_pt(el),
        "fill": fill_of(el),
        "el": el,
    }
    # fix x (the and-expression above is just x/EMU; keep explicit)
    item["x"] = x / EMU
    acc.append(item)
    if el.tag == f"{P}grpSp":
        chw = xf["chw"] or xf["w"]
        chh = xf["chh"] or xf["h"]
        scx = xf["w"] / chw if chw else 1
        scy = xf["h"] / chh if chh else 1
        ox, oy = xf["x"], xf["y"]
        chx, chy = xf["chx"], xf["chy"]

        def child_tf(cx, cy, transform=transform, ox=ox, oy=oy, chx=chx, chy=chy, scx=scx, scy=scy):
            return transform(ox + (cx - chx) * scx, oy + (cy - chy) * scy)

        for ch in el:
            walk(ch, child_tf, path + [nm], acc)


def inches_box(s):
    return {k: rnd(s[k], 4) for k in ("x", "y", "w", "h")}


def find_name(shapes, name):
    return [s for s in shapes if s["name"] == name]


def texts_under(shapes, root_path):
    """name -> list of texts for shapes inside root_path (not the root itself)."""
    out = defaultdict(list)
    n = len(root_path)
    for s in shapes:
        if s["path"][:n] == root_path and s["path"] != root_path and s["text"]:
            out[s["name"]].append(s["text"])
    return out


def one(texts, name, default=""):
    vals = texts.get(name) or []
    return vals[0] if vals else default


def inside(shapes, root_path):
    n = len(root_path)
    return [s for s in shapes if s["path"][:n] == root_path]


def ancestor_box(shapes, marker_name, max_h=2.7, max_w=11.5):
    """Outermost block-sized group that contains a shape named marker_name.
    Returns list of (group_shape, marker_shape) for each marker."""
    found = []
    for m in find_name(shapes, marker_name):
        chosen = None
        for i in range(len(m["path"]) - 1):
            anc_path = m["path"][: i + 1]
            anc = next((s for s in shapes if s["path"] == anc_path and s["tag"] == "grpSp"), None)
            if anc and anc["h"] <= max_h and anc["w"] <= max_w and anc["h"] > 0.4:
                chosen = anc
                break
        if chosen is None:
            chosen = m
        found.append((chosen, m))
    # unique by path
    uniq = []
    seen = set()
    for g, m in found:
        key = tuple(g["path"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append((g, m))
    return uniq


def chart_shapes(slide):
    acc = []

    def rec(shape):
        if shape.shape_type == MSO_SHAPE_TYPE.CHART:
            acc.append(shape)
        elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            for c in shape.shapes:
                rec(c)

    for sh in slide.shapes:
        rec(sh)
    return acc


def ser_color(ser, idx):
    spPr = ser._element.find(f"{C}spPr")
    if spPr is not None:
        col = solid_color(spPr.find(f"{A}solidFill"))
        if col:
            return col
    return PALETTE[idx % len(PALETTE)]


def point_colors(ser, n, fallback):
    colors = [None] * n
    for dPt in ser._element.findall(f"{C}dPt"):
        idx_el = dPt.find(f"{C}idx")
        if idx_el is None:
            continue
        i = int(idx_el.get("val"))
        spPr = dPt.find(f"{C}spPr")
        col = solid_color(spPr.find(f"{A}solidFill")) if spPr is not None else None
        if col and 0 <= i < n:
            colors[i] = col
    return [c or fallback for c in colors]


def deleted_points(ser):
    deleted = set()
    dLbls = ser._element.find(f"{C}dLbls")
    if dLbls is None:
        return deleted
    if (dLbls.find(f"{C}delete") is not None) and dLbls.find(f"{C}delete").get("val") == "1":
        return "all"
    for dLbl in dLbls.findall(f"{C}dLbl"):
        dele = dLbl.find(f"{C}delete")
        idx_el = dLbl.find(f"{C}idx")
        if dele is not None and dele.get("val") == "1" and idx_el is not None:
            deleted.add(int(idx_el.get("val")))
    return deleted


def cat_maxmin(chart):
    el = chart._element
    for ax in el.findall(f".//{C}catAx"):
        ori = ax.find(f"{C}scaling/{C}orientation")
        if ori is not None and ori.get("val") == "maxMin":
            return True
    return False


def val_axes(chart):
    axes = []
    for ax in chart._element.findall(f".//{C}valAx"):
        mx = ax.find(f"{C}scaling/{C}max")
        mn = ax.find(f"{C}scaling/{C}min")
        unit = ax.find(f"{C}majorUnit")
        disp = ax.find(f"{C}dispUnits/{C}builtInUnit")
        axes.append(
            {
                "max": float(mx.get("val")) if mx is not None and mx.get("val") else None,
                "min": float(mn.get("val")) if mn is not None and mn.get("val") else None,
                "step": float(unit.get("val")) if unit is not None and unit.get("val") else None,
                "disp": disp.get("val") if disp is not None else None,
            }
        )
    return axes


def categories(chart):
    try:
        return [str(c) if c is not None else "" for c in chart.plots[0].categories]
    except Exception:
        return []


def series_list(chart):
    out = []
    for i, s in enumerate(chart.series):
        vals = []
        try:
            raw = list(s.values)
        except Exception:
            raw = []
        for v in raw:
            vals.append(None if v is None else float(v))
        name = (s.name or "").replace("\x0b", "\n").replace("\v", "\n")
        out.append(
            {
                "name": name,
                "vals": vals,
                "color": ser_color(s, i),
                "points": point_colors(s, len(vals), ser_color(s, i)),
                "deleted": deleted_points(s),
                "ser": s,
            }
        )
    return out


def display_order(n, reversed_axis):
    """Indexes from visual top to bottom for a bar chart."""
    if reversed_axis:
        return list(range(n))
    return list(range(n - 1, -1, -1))


def nice_max(value, ticks=4):
    if value <= 0:
        return 1
    import math

    raw = value * 1.05
    exp = math.floor(math.log10(raw))
    base = raw / (10**exp)
    for m in (1, 2, 2.5, 5, 10):
        if base <= m:
            return m * (10**exp)
    return 10 * (10**exp)


def chart_by_name(charts, name):
    return [c for c in charts if c.name == name]


def box_of(group):
    return {
        "x": rnd(group["x"], 4),
        "y": rnd(group["y"], 4),
        "w": rnd(group["w"], 4),
        "h": rnd(group["h"], 4),
    }


def block(type_, group, props, warnings=None):
    b = {"type": type_, **box_of(group), "props": props}
    return b


# ---------- block mappers ----------

def map_food(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "food_chart"]
    if not chs:
        warnings.append("food: no chart")
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    try:
        africa_i = next(i for i, c in enumerate(cats) if is_africa_label(c))
    except StopIteration:
        africa_i = 0
    country_i = 1 - africa_i if len(cats) == 2 else (0 if africa_i else 1)
    country_label = cats[country_i].strip() if cats else ""
    africa_label = cats[africa_i].strip() if cats else "Африка"
    tx = texts_under(shapes, group["path"])
    # title may sit in a parent wrapper
    if "title_food_water" not in tx:
        parent = group["path"][:-1]
        if parent:
            tx2 = texts_under(shapes, parent)
            if "title_food_water" in tx2:
                tx = {**tx2, **tx}
    segments = []
    for s in sers:
        if not s["name"].strip():
            continue
        v = s["vals"][country_i] if country_i < len(s["vals"]) else None
        if v is None:
            continue
        segments.append({"name": s["name"].strip(), "value": int(round(v)), "color": s["color"]})
    title = one(tx, "title_food_water") or one(tx, "food_section")
    if not title:
        near = [
            s
            for s in find_name(shapes, "title_food_water")
            if abs(s["x"] - group["x"]) < 0.5
        ]
        if near:
            title = near[0]["text"]
    # lift the box to the section title if the title is a sibling above the group
    titles = [
        s
        for s in find_name(shapes, "title_food_water")
        if abs(s["x"] - group["x"]) < 0.4 and s["y"] <= group["y"] + 0.05
    ]
    g = dict(group)
    if titles and titles[0]["y"] < group["y"] - 0.02:
        t = titles[0]
        g["h"] = group["y"] + group["h"] - t["y"]
        g["y"] = t["y"]
    props = {
        "sectionTitle": title or None,
        "headline": one(tx, "food_title"),
        "info": one(tx, "food_info"),
        "countryTotal": parse_int_locale(one(tx, "food_country_total") or 0),
        "africaTotal": parse_int_locale(one(tx, "food_africa_total") or 0),
        "countryLabel": country_label,
        "africaLabel": africa_label,
        "segments": segments,
        "comment": one(tx, "food_comment_brief") or one(tx, "food_comment"),
        "source": one(tx, "food_source"),
        "africaColor": "#C0D8EC",
        "commentColor": "#D9E9F5",
    }
    axes = val_axes(chart)
    ax = next((a for a in axes if a["max"]), None)
    if ax and ax["max"]:
        ymax = int(round(ax["max"]))
        step = int(round(ax["step"])) if ax["step"] else 500
        if step <= 0:
            step = 500
        props["yMax"] = ymax
        props["yTicks"] = list(range(0, ymax + 1, step))
    # drop null section title
    if not props["sectionTitle"]:
        props.pop("sectionTitle")
    return block("food", g, props)


def map_water(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "water_chart"]
    if not chs:
        warnings.append("water: no chart")
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    vals = sers[0]["vals"] if sers else []
    tx = texts_under(shapes, group["path"])
    bars = []
    for i, cat in enumerate(cats):
        label = cat.replace("\u00a0", "\u00a0")
        v = vals[i] if i < len(vals) else 0
        nt = norm_title(label).replace("\n", " ").replace("-", " ")
        is_benchmark = (
            is_africa_label(label)
            or is_world_label(label)
            or "SAHAR" in nt
            or "SUBSAH" in nt.replace(" ", "")
            or "ЮЖНЕЕ" in nt
            or "SUB SAHARAN" in nt
        )
        bars.append({"label": label, "value": rnd(v, 6), "highlight": not is_benchmark})
    props = {
        "headline": one(tx, "water_title"),
        "caption": one(tx, "water_caption"),
        "bars": bars,
        "comment": one(tx, "water_comment_brief") or one(tx, "water_comment"),
        "source": one(tx, "water_source"),
        "barColor": "#8CBCE0",
        "highlightColor": "#4190CB",
        "commentColor": "#D9E9F5",
    }
    return block("water", group, props)


def map_agro(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "agro_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    sers = series_list(chart)
    tx = texts_under(shapes, group["path"])
    names = []
    for i in range(1, 8):
        nm = one(tx, f"top_{i}_production_name")
        if nm:
            names.append(nm)
    others = one(tx, "agro_others")
    if others:
        names.append(others)
    n = max((len(s["vals"]) for s in sers), default=0)
    if len(names) < n:
        warnings.append(f"agro: names {len(names)} < series {n}")
    while len(names) < n:
        names.append("")
    by_key = {}
    for s in sers:
        key = s["name"].strip().lower()
        if key.startswith(("потреб", "consum")):
            by_key["consumption"] = s
        elif key.startswith(("перераб", "process", "transform")):
            by_key["processing"] = s
        elif key.startswith(("экспорт", "export")):
            by_key["export"] = s
    if len(by_key) < 3 and len(sers) >= 3:
        by_key = {
            "consumption": sers[0],
            "processing": sers[1],
            "export": sers[2],
        }
    crops = []
    for i, name in enumerate(names[:n]):
        crop = {"name": name}
        for key in ("consumption", "processing", "export"):
            ser = by_key.get(key)
            if not ser or i >= len(ser["vals"]) or ser["vals"][i] is None:
                continue
            crop[key] = rnd(ser["vals"][i], 4)
        if "consumption" not in crop:
            crop["consumption"] = 0
        crops.append(crop)
    axes = val_axes(chart)
    ax = next((a for a in axes if a["max"]), None)
    xmax = ax["max"] if ax else None
    xstep = ax["step"] if ax and ax["step"] else None
    if xmax is None:
        peak = 0
        for c in crops:
            peak = max(
                peak,
                (c.get("consumption") or 0)
                + (c.get("processing") or 0)
                + (c.get("export") or 0),
            )
        xmax = nice_max(peak)
    if not xstep or xstep <= 0:
        xstep = xmax / 5 if xmax else 1
    # целые тики 0…xMax с шагом оси
    ticks = []
    t = 0.0
    while t <= xmax + 1e-9:
        ticks.append(int(round(t)) if abs(t - round(t)) < 1e-6 else rnd(t, 4))
        t += xstep
    if ticks[-1] != xmax and abs(ticks[-1] - xmax) > 1e-6:
        ticks.append(int(round(xmax)) if abs(xmax - round(xmax)) < 1e-6 else rnd(xmax, 4))
    series = []
    for key, color_fallback in (
        ("consumption", "#112C3F"),
        ("processing", "#4190CB"),
        ("export", "#C0DAEE"),
    ):
        ser = by_key.get(key)
        if not ser:
            continue
        series.append(
            {
                "key": key,
                "label": ser["name"].strip(),
                "color": ser["color"] or color_fallback,
            }
        )
    props = {
        "title": one(tx, "agro_title").strip() or "Сельское хозяйство",
        "subtitle": one(tx, "agro_info"),
        "crops": crops,
        "series": series,
        "source": one(tx, "agro_source"),
        "xMax": rnd(xmax, 4),
        "xTicks": ticks,
    }
    return block("agro", group, props)


def metric_from_shapes(items):
    """items: shapes that belong to one metric cluster."""
    value = ""
    label = ""
    year = ""
    rank = ""
    note = ""
    benchmark = ""
    benchmark_label = ""
    for s in items:
        nm = s["name"]
        t = s["text"]
        if not t:
            continue
        if nm.endswith("_year") or re.fullmatch(
            r"(на\s+)?20\d\d(\s*г\.?)?", t.replace("\u00a0", " ").strip()
        ):
            year = year or t
            continue
        if nm.endswith("_rank") or re.fullmatch(r"\d+\s*/\s*\d+", t.replace(" ", "")):
            rank = rank or t.replace(" ", "")
            continue
        if nm.endswith("_comment") or t.startswith("*"):
            note = note or t
            continue
        if "africa" in nm and not nm.endswith("_caption") and not nm.endswith("_text"):
            benchmark = benchmark or t
            continue
        # Два шейпа beds_per_10000: слева страна, справа среднее по Африке («12»).
        if nm == "beds_per_10000":
            if value:
                benchmark = benchmark or t
            else:
                value = t
            continue
        if nm.endswith("_caption") or nm.endswith("_text") or is_avg_caption(t):
            benchmark_label = benchmark_label or t
            continue
        if nm.startswith("TextBox"):
            if len(t) > len(label):
                label = t
            continue
        # value vs long label sharing a name
        if re.fullmatch(r"[<>]?\d[\d\s.,]*%?", t.replace("\u00a0", " ")) or (
            len(t) <= 8 and "%" in t
        ):
            value = value or t
        elif len(t) > len(label):
            label = t
        elif not value:
            value = t
    return {
        "value": value,
        "label": label,
        "year": year,
        "rank": rank,
        "note": note,
        "benchmark": benchmark,
        "benchmarkLabel": benchmark_label,
        "y": min((s["y"] for s in items), default=0),
        "x": min((s["x"] for s in items), default=0),
    }


def clusters_by_prefix(shapes, root_path, prefixes):
    """Group descendant shapes by the nearest ancestor whose name starts with a prefix."""
    n = len(root_path)
    groups = {}
    for s in shapes:
        if s["path"][:n] != root_path:
            continue
        for i, nm in enumerate(s["path"]):
            if i < n:
                continue
            if any(nm.startswith(p) or nm == p for p in prefixes):
                key = tuple(s["path"][: i + 1])
                groups.setdefault(key, []).append(s)
                break
    return list(groups.values())


def metrics_from_el_named(shapes, group):
    """Newer country slides: el_access / el_losses / el_firms (+ ranks/years/titles)."""
    by_name = {s["name"]: s for s in shapes if s.get("name")}
    if "el_access" not in by_name:
        return []

    def near_texts(ax, ay, max_dx=1.2, max_dy=0.35):
        hits = []
        for s in shapes:
            t = (s.get("text") or "").strip()
            if not t:
                continue
            if abs(s["x"] - ax) <= max_dx and abs(s["y"] - ay) <= max_dy:
                hits.append(s)
        return hits

    def year_near(ax, ay):
        for s in near_texts(ax, ay, 1.4, 0.45):
            t = (s.get("text") or "").strip()
            if re.search(r"20\d{2}", t) and (
                "г" in t.lower() or "in 20" in t.lower() or "en 20" in t.lower() or len(t) <= 16
            ):
                if s.get("name") in {
                    "el_access",
                    "el_rank",
                    "el_losses",
                    "el_losses_africa",
                    "el_losses_title",
                    "el_firms",
                    "el_firms_rank",
                }:
                    continue
                return t
        return ""

    out = []
    access = by_name["el_access"]
    access_label = ""
    for s in near_texts(access["x"], access["y"] - 0.12, 2.5, 0.55):
        t = (s.get("text") or "").replace("\u00a0", " ")
        low = t.lower()
        if (
            "доступ" in low
            or "access to electricity" in low
            or "access" in low
            or "accès" in low
            or "acces" in low
        ) and len(t) > 8:
            access_label = t
            break
    out.append(
        {
            "label": access_label or "Доступ к э/э, % населения",
            "value": (access.get("text") or "").strip(),
            "year": year_near(access["x"], access["y"]),
            "rank": (by_name.get("el_rank") or {}).get("text", "").strip(),
            "note": "",
            "x": access["x"],
            "y": access["y"],
        }
    )

    losses = by_name.get("el_losses")
    if losses:
        africa_rank, africa_note = split_el_africa((by_name.get("el_losses_africa") or {}).get("text", ""))
        out.append(
            {
                "label": (by_name.get("el_losses_title") or {}).get("text", "").strip()
                or "Потери в электросетях, % выработки",
                "value": (losses.get("text") or "").strip(),
                "year": (by_name.get("el_losses_year") or {}).get("text", "").strip()
                or year_near(losses["x"], losses["y"]),
                "rank": africa_rank,
                "note": africa_note,
                "x": losses["x"],
                "y": losses["y"],
            }
        )

    firms = by_name.get("el_firms")
    if firms:
        firms_label = ""
        for s in near_texts(firms["x"], firms["y"] - 0.12, 1.2, 0.25):
            t = (s.get("text") or "").replace("\u00a0", " ")
            if "компани" in t.lower() or "outage" in t.lower() or "interrupt" in t.lower() or "coupure" in t.lower():
                firms_label = t
                break
        out.append(
            {
                "label": firms_label or "Компании с перебоями в э/э, %",
                "value": (firms.get("text") or "").strip(),
                "year": (by_name.get("el_firms_year") or {}).get("text", "").strip()
                or year_near(firms["x"], firms["y"]),
                "rank": (by_name.get("el_firms_rank") or {}).get("text", "").strip(),
                "note": "",
                "x": firms["x"],
                "y": firms["y"],
            }
        )
    return out


def map_energy(shapes, group, charts, warnings, el_alt_groups):
    chs = [c for c in charts if c.name == "generation_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    sers = series_list(chart)
    generation = [
        {"name": s["name"].strip(), "value": rnd(s["vals"][0] if s["vals"] else 0, 6), "color": s["color"]}
        for s in sers
        if s["name"].strip()
    ]
    tx = texts_under(shapes, group["path"])
    metric_sets = clusters_by_prefix(shapes, group["path"], ("metrics_",))
    metrics = [metric_from_shapes(items) for items in metric_sets]
    # el_alt is a sibling group sitting on top of this energy block
    for alt in el_alt_groups:
        if alt["y"] >= group["y"] - 0.05 and alt["y"] <= group["y"] + group["h"]:
            kids = [s for s in shapes if s["path"][: len(alt["path"])] == alt["path"] and s["path"] != alt["path"]]
            m = metric_from_shapes(kids)
            m["y"] = alt["y"]
            m["x"] = alt["x"]
            metrics.append(m)
    # Newer slides (folder countries): named el_* metrics instead of metrics_el_alt
    if not any(m.get("value") for m in metrics):
        metrics.extend(metrics_from_el_named(shapes, group))
    metrics = [m for m in metrics if m["value"]]
    metrics.sort(key=lambda m: (round(m["y"], 2), m["x"]))
    # 16% + «среднее по Африке» — отдельный шейп el_losses_africa, часто вне metrics-кластера.
    by_name = {s["name"]: s for s in shapes if s.get("name")}
    losses_shape = by_name.get("el_losses")
    africa_rank, africa_note = split_el_africa((by_name.get("el_losses_africa") or {}).get("text", ""))
    if africa_rank or africa_note:
        losses_val = ((losses_shape or {}).get("text") or "").strip()
        for m in metrics:
            lab = (m.get("label") or "").lower()
            is_losses = (
                (losses_val and (m.get("value") or "").strip() == losses_val)
                or "потер" in lab
                or "loss" in lab
                or "perte" in lab
            )
            if not is_losses:
                continue
            if africa_rank:
                m["rank"] = africa_rank
            if africa_note:
                m["note"] = africa_note
    clean = []
    for m in metrics:
        item = {"label": m["label"], "value": m["value"]}
        if m["year"]:
            item["year"] = m["year"]
        if m["rank"]:
            item["rank"] = m["rank"]
        if m["note"]:
            item["note"] = m["note"]
        clean.append(item)
    sources = [
        s
        for s in inside(shapes, group["path"])
        if is_source_line(s["text"])
    ]
    sources.sort(key=lambda s: s["x"])
    props = {
        "title": one(tx, "energy_title") or "Электроэнергия",
        "generationTitle": one(tx, "generation_title"),
        "generation": generation,
        "metrics": clean,
    }
    if sources:
        props["sourceLeft"] = sources[0]["text"]
    if len(sources) > 1:
        props["sourceRight"] = sources[-1]["text"]
    # Серый фон (Прямоугольник … #F2F2F2) на слайде шире Group 37 —
    # без него шкала generation вылезает за подложку.
    g = dict(group)
    for s in shapes:
        fill = (s.get("fill") or "").upper().lstrip("#")
        if fill != "F2F2F2":
            continue
        if s["w"] < 4 or s["h"] < 1:
            continue
        if s["y"] + s["h"] < group["y"] or s["y"] > group["y"] + group["h"]:
            continue
        if s["x"] + s["w"] < group["x"] or s["x"] > group["x"] + group["w"] + 0.5:
            continue
        x1 = max(g["x"] + g["w"], s["x"] + s["w"])
        y1 = max(g["y"] + g["h"], s["y"] + s["h"])
        g["w"] = x1 - g["x"]
        g["h"] = y1 - g["y"]
    return block("energy", g, props)


def map_pop(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "pop_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    tx = texts_under(shapes, group["path"])
    buckets = {"under15": None, "mid": None, "over60": None, "median": None}
    for s in sers:
        nm = s["name"]
        low = nm.lower()
        if "до 15" in nm or "under 15" in low or "moins de 15" in low:
            buckets["under15"] = s
        elif "15-59" in nm or "15–59" in nm or "aged 15" in low:
            buckets["mid"] = s
        elif ("медиан" in low or "median" in low or "âge médian" in low or "age median" in low):
            buckets["median"] = s
        elif "60" in nm:
            buckets["over60"] = s
    if not all(buckets[k] for k in ("under15", "mid", "over60", "median")) and len(sers) >= 4:
        buckets = {
            "under15": sers[0],
            "mid": sers[1],
            "over60": sers[2],
            "median": sers[3],
        }
    if not all(buckets[k] for k in ("under15", "mid", "over60", "median")):
        warnings.append("pop: series not matched " + ", ".join(s["name"] for s in sers))
        return None

    def show(ser):
        return ser["deleted"] != "all"

    def label_decimals(ser):
        d_lbls = ser["ser"]._element.find(f"{C}dLbls")
        if d_lbls is None:
            return 0
        codes = []
        for child in list(d_lbls):
            if child.tag == f"{C}numFmt":
                codes.append(child.get("formatCode") or "")
            elif child.tag == f"{C}dLbl":
                for sub in list(child):
                    if sub.tag == f"{C}numFmt":
                        codes.append(sub.get("formatCode") or "")
        dec = 0
        for code in codes:
            if "." not in code:
                continue
            n = 0
            for ch in code.split(".", 1)[1]:
                if ch == "0":
                    n += 1
                else:
                    break
            dec = max(dec, n)
        return dec

    series = [
        {"key": "under15", "name": buckets["under15"]["name"], "color": buckets["under15"]["color"], "showLabel": show(buckets["under15"]), "decimals": label_decimals(buckets["under15"])},
        {"key": "mid", "name": buckets["mid"]["name"], "color": buckets["mid"]["color"], "showLabel": show(buckets["mid"]), "decimals": label_decimals(buckets["mid"])},
        {"key": "over60", "name": buckets["over60"]["name"], "color": buckets["over60"]["color"], "showLabel": show(buckets["over60"]), "decimals": label_decimals(buckets["over60"])},
    ]
    years = []
    for i, year in enumerate(cats):
        def val(ser):
            v = ser["vals"][i] if i < len(ser["vals"]) else 0
            return rnd((v or 0) / 1000, 5)

        years.append(
            {
                "year": year,
                "under15": val(buckets["under15"]),
                "mid": val(buckets["mid"]),
                "over60": val(buckets["over60"]),
                "medianAge": rnd(buckets["median"]["vals"][i] if i < len(buckets["median"]["vals"]) else 0, 2),
            }
        )
    axes = val_axes(chart)
    pop_ax = None
    age_ax = None
    for a in axes:
        if a["disp"] == "thousands" or (a["max"] and a["max"] > 500):
            pop_ax = a
        elif a["max"] and a["max"] <= 200:
            age_ax = a
    if pop_ax and pop_ax["max"]:
        y_max = pop_ax["max"] / 1000 if pop_ax["max"] > 500 else pop_ax["max"]
    else:
        peak = max(y["under15"] + y["mid"] + y["over60"] for y in years)
        y_max = nice_max(peak)
    step = None
    if pop_ax and pop_ax["step"]:
        step = pop_ax["step"] / 1000 if pop_ax["step"] > 500 else pop_ax["step"]
    if not step:
        step = y_max / 3 if y_max >= 30 else y_max / 4
    # integer-ish ticks (без дублей при малом yMax, напр. Маврикий 0…2)
    y_max_i = int(round(y_max))
    if y_max_i <= 0:
        y_max_i = int(nice_max(max(y["under15"] + y["mid"] + y["over60"] for y in years)))
    if y_max_i <= 2:
        y_ticks = list(range(0, y_max_i + 1))
    elif y_max_i <= 5:
        y_ticks = list(range(0, y_max_i + 1))
    else:
        parts = 3 if y_max_i % 3 == 0 else 4 if y_max_i % 4 == 0 else 5 if y_max_i % 5 == 0 else 4
        y_ticks = []
        for i in range(parts + 1):
            t = int(round(y_max_i * i / parts))
            if not y_ticks or y_ticks[-1] != t:
                y_ticks.append(t)
        if y_ticks[-1] != y_max_i:
            y_ticks.append(y_max_i)
    if age_ax and age_ax["max"]:
        age_max = int(round(age_ax["max"]))
    else:
        age_max = int(nice_max(max(y["medianAge"] for y in years)))
    age_step = 10 if age_max >= 40 else 5
    age_ticks = list(range(0, age_max + 1, age_step))
    y_unit = ""
    age_unit = ""
    for s in inside(shapes, group["path"]):
        t = (s.get("text") or "").strip()
        if not t or len(t) > 16:
            continue
        low = t.lower()
        if not y_unit and (
            "млн" in low
            or low in {"mn", "m people", "m hab.", "m hab", "mln"}
            or "hab" in low
            or "people" in low
        ):
            y_unit = t
        if not age_unit and low in {"лет", "years", "yrs", "ans", "year"}:
            age_unit = t
    props = {
        "title": one(tx, "pop_title") or "Население",
        "subtitle": one(tx, "pop_subtitle"),
        "series": series,
        "years": years,
        "medianName": buckets["median"]["name"],
        # В XML линия часто наследует светлый цвет серии 60+; на слайде — чёрная.
        "medianColor": "#000000",
        "yMax": y_max_i,
        "yTicks": y_ticks,
        "ageMax": age_max,
        "ageTicks": age_ticks,
        "yUnit": y_unit or "млн чел.",
        "ageUnit": age_unit or "лет",
        "source": one(tx, "pop_source"),
    }
    return block("pop", group, props)


def map_edu(shapes, group, warnings):
    tx = texts_under(shapes, group["path"])
    rows_spec = [
        ("primary", "начальным образованием"),
        ("secondary", "средним образованием"),
        ("tertiary", "высшим образованием"),
    ]
    enrollment = []
    gov_cap = ""
    for key, fallback in rows_spec:
        value = one(tx, f"school_enrollment_{key}")
        if not value:
            continue
        # label textbox lives next to the value
        label = fallback
        for name, vals in tx.items():
            if name.startswith("TextBox"):
                for v in vals:
                    low = v.lower()
                    if key == "primary" and (
                        "начальн" in v or "primary" in low or "primaire" in low
                    ):
                        label = v
                    elif key == "secondary" and (
                        ("средн" in v and "Африке" not in v)
                        or "secondary" in low
                        or "secondaire" in low
                    ):
                        label = v
                    elif key == "tertiary" and (
                        "высш" in v or "tertiary" in low or "supérieur" in low or "superieur" in low
                    ):
                        label = v
        cap_name = f"{key}_sub_saharan_africa_caption" if key == "tertiary" else None
        bench_label = ""
        if key == "tertiary":
            bench_label = one(tx, "tertiary_sub_saharan_africa_caption")
        else:
            for name, vals in tx.items():
                if name.startswith("TextBox"):
                    for v in vals:
                        if is_avg_caption(v) and key == "primary" and "2021" not in v and "2023" not in v and "201" not in v:
                            pass
        bench = one(tx, f"{key}_sub_saharan_africa")
        if key != "tertiary":
            captions = []
            for name, vals in tx.items():
                if name.startswith("TextBox") or name.endswith("_caption"):
                    for v in vals:
                        if is_avg_caption(v):
                            captions.append(v)
            gov_cap = one(tx, "gov_sub_saharan_africa_caption")
            captions = [c for c in captions if c != gov_cap]
            bench_label = bench_label or (captions[0] if len(captions) == 1 else "")
        row = {"label": label, "value": value}
        year = one(tx, f"school_enrollment_{key}_year")
        if year:
            row["year"] = year
        if bench:
            row["benchmark"] = bench
        if bench_label:
            row["benchmarkLabel"] = bench_label
        enrollment.append(row)
    # «среднее по…» рядом с цифрой охвата, по вертикали
    value_y = {}
    for s in inside(shapes, group["path"]):
        if s["name"] in (
            "school_enrollment_primary",
            "school_enrollment_secondary",
            "school_enrollment_tertiary",
            "gov_exp_on_edu_%_gdp",
        ):
            value_y[s["name"]] = s["y"]
    captions = [
        s
        for s in inside(shapes, group["path"])
        if is_avg_caption(s["text"])
    ]
    used = set()
    key_to_value = {
        "primary": "school_enrollment_primary",
        "secondary": "school_enrollment_secondary",
        "tertiary": "school_enrollment_tertiary",
    }
    for row, key in zip(enrollment, ("primary", "secondary", "tertiary")):
        vy = value_y.get(key_to_value[key])
        if vy is None or row.get("benchmarkLabel"):
            continue
        nearest = None
        best = 1e9
        for s in captions:
            if id(s) in used:
                continue
            dist = abs(s["y"] - vy)
            if dist < best:
                best = dist
                nearest = s
        if nearest is not None and best < 0.45:
            row["benchmarkLabel"] = nearest["text"]
            used.add(id(nearest))
    gov_cap_shape = None
    if "gov_exp_on_edu_%_gdp" in value_y:
        vy = value_y["gov_exp_on_edu_%_gdp"]
        best = 1e9
        for s in captions:
            if id(s) in used:
                continue
            dist = abs(s["y"] - vy)
            if dist < best:
                best = dist
                gov_cap_shape = s
        if gov_cap_shape is not None and best < 0.5:
            used.add(id(gov_cap_shape))
    gov_value = one(tx, "gov_exp_on_edu_%_gdp")
    gov = None
    if gov_value:
        gov = {
            "value": gov_value,
            "label": one(tx, "TextBox 138") or "Гос. расходы\nна образование",
        }
        # label shape may not be TextBox 138 on every slide — pick spend/education wording
        for s in inside(shapes, group["path"]):
            low = s["text"].lower()
            if (
                ("расход" in low and "образование" in low)
                or ("spend" in low and "education" in low)
                or ("dépenses" in low and "éducation" in low)
                or ("depenses" in low and "education" in low)
            ):
                gov["label"] = s["text"]
                break
        if one(tx, "gov_exp_on_edu_%_gdp_year"):
            gov["year"] = one(tx, "gov_exp_on_edu_%_gdp_year")
        if one(tx, "gov_sub_saharan_africa"):
            gov["benchmark"] = one(tx, "gov_sub_saharan_africa")
        if gov_cap_shape is not None:
            gov["benchmarkLabel"] = gov_cap_shape["text"]
        elif gov_cap:
            gov["benchmarkLabel"] = gov_cap
    props = {
        "title": one(tx, "edu_title") or "Образование",
        "enrollmentTitle": "Валовой коэффициент охвата:",
        "enrollment": enrollment,
        "source": one(tx, "edu_source"),
    }
    head = [
        s["text"]
        for s in inside(shapes, group["path"])
        if any(
            k in s["text"].lower()
            for k in (
                "коэффициент",
                "enrolment",
                "enrollment",
                "taux brut",
                "taux de scolarisation",
                "scolarisation",
            )
        )
    ]
    if head:
        props["enrollmentTitle"] = head[0]
    if gov:
        props["govSpend"] = gov
    else:
        warnings.append("edu: no gov spend")
    return block("edu", group, props)


def attach_beds_africa(shapes, group, metrics):
    """Второй beds_per_10000 — среднее по Африке (обычно 12), не значение страны."""
    kids = [s for s in inside(shapes, group["path"]) if (s.get("text") or "").strip()]
    beds = [s for s in kids if s["name"] == "beds_per_10000"]
    beds.sort(key=lambda s: s["x"])
    if len(beds) < 2:
        return
    africa = beds[-1]
    africa_val = (africa.get("text") or "").strip()
    country_val = (beds[0].get("text") or "").strip()
    if not africa_val or africa_val == country_val:
        return
    caption = ""
    best = 1e9
    for s in kids:
        t = (s.get("text") or "").strip()
        if not is_avg_caption(t):
            continue
        dx = abs(s["x"] - africa["x"])
        dy = abs(s["y"] - africa["y"])
        if dx > 1.2 or dy > 0.4:
            continue
        d = dx + dy
        if d < best:
            best = d
            caption = t
    for m in metrics:
        lab = (m.get("label") or "").lower()
        is_beds = "коек" in lab or "bed" in lab or "lit" in lab or (m.get("value") or "").strip() == country_val
        if not is_beds:
            continue
        m["benchmark"] = africa_val
        if caption:
            m["benchmarkLabel"] = caption


def map_health(shapes, group, warnings):
    tx = texts_under(shapes, group["path"])
    sets = clusters_by_prefix(shapes, group["path"], ("metrics_",))
    metrics_raw = [metric_from_shapes(items) for items in sets]
    metrics_raw = [m for m in metrics_raw if m["value"]]
    metrics_raw.sort(key=lambda m: (round(m["y"], 2), round(m["x"], 2)))
    attach_beds_africa(shapes, group, metrics_raw)
    metrics = []
    for m in metrics_raw:
        item = {"value": m["value"], "label": m["label"]}
        if m["year"]:
            item["year"] = m["year"]
        if m["benchmark"]:
            item["benchmark"] = m["benchmark"]
            if m["benchmarkLabel"]:
                item["benchmarkLabel"] = m["benchmarkLabel"]
        elif m["rank"]:
            item["rank"] = m["rank"]
        metrics.append(item)
    props = {
        "title": one(tx, "health_title") or "Здравоохранение",
        "metrics": metrics,
        "source": one(tx, "health_source"),
    }
    return block("health", group, props)


def map_topcom(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "top_com_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    if not sers:
        return None
    rev = cat_maxmin(chart)
    order = display_order(len(cats), rev)
    tx = texts_under(shapes, group["path"])
    ranks = []
    for i in range(1, len(cats) + 1):
        r = one(tx, f"top_com_{i}_rank")
        if r:
            ranks.append(r)
    vals = sers[0]["vals"]
    deleted = sers[0]["deleted"]
    items = []
    for disp_i, src_i in enumerate(order):
        name = cats[src_i].strip()
        value = vals[src_i] if src_i < len(vals) and vals[src_i] is not None else 0
        rank = ranks[disp_i] if disp_i < len(ranks) else ""
        show = True
        if deleted == "all":
            show = False
        elif isinstance(deleted, set) and src_i in deleted:
            show = False
        item = {"name": name, "value": rnd(value, 6), "rank": rank}
        if show:
            item["showLabel"] = True
        else:
            item["showLabel"] = False
        items.append(item)
    axes = val_axes(chart)
    ax = next((a for a in axes if a["max"]), None)
    xmax = ax["max"] if ax else None
    xstep = ax["step"] if ax and ax["step"] else None
    if not xmax:
        peak = max((it["value"] or 0) for it in items) if items else 0.001
        xmax = nice_max(peak)
    if not xstep or xstep <= 0:
        xstep = xmax / 3 if xmax else 0.001
    ticks = []
    t = 0.0
    while t <= xmax + 1e-12:
        ticks.append(int(round(t)) if abs(t - round(t)) < 1e-9 else rnd(t, 6))
        t += xstep
    if ticks and abs(ticks[-1] - xmax) > 1e-9:
        ticks.append(int(round(xmax)) if abs(xmax - round(xmax)) < 1e-9 else rnd(xmax, 6))
    place = one(tx, "top_com_text") or "место\nв мире"
    label_decimals = 1
    d_lbls = sers[0]["ser"]._element.find(f"{C}dLbls")
    if d_lbls is not None:
        fmt = d_lbls.find(f"{C}numFmt")
        code = fmt.get("formatCode") if fmt is not None else ""
        m = re.search(r"0\.(0+)%", code or "")
        if m:
            label_decimals = len(m.group(1))
        elif code and code.endswith("%"):
            label_decimals = 0
    props = {
        "title": one(tx, "top_com_subtitle") or "Добывающий сектор",
        "info": one(tx, "top_com_info"),
        "placeLabel": place,
        "labelDecimals": label_decimals,
        "items": items,
        "xMax": rnd(xmax, 6),
        "xTicks": ticks,
        "barColor": sers[0]["color"],
        "source": one(tx, "top_com_source"),
    }
    return block("top-com", group, props)


def map_roads(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "roads_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    rev = cat_maxmin(chart)
    order = display_order(len(cats), rev)
    def is_paved(name: str) -> bool:
        n = name.lower()
        return (
            ("тверд" in n and "без" not in n)
            or n.strip() == "paved"
            or "revêt" in n
            or "revet" in n and "non" not in n
        )

    def is_unpaved(name: str) -> bool:
        n = name.lower()
        return "без" in n or "unpaved" in n or "non revêt" in n or "non revet" in n

    paved = next((s for s in sers if is_paved(s["name"])), None)
    unpaved = next((s for s in sers if is_unpaved(s["name"])), None)
    if paved is None and sers:
        paved = sers[0]
    if unpaved is None and len(sers) > 1:
        unpaved = sers[1]
    deleted = paved["deleted"] if paved else set()
    rows = []
    for src_i in order:
        show = True
        if deleted == "all":
            show = False
        elif isinstance(deleted, set) and src_i in deleted:
            show = False
        row = {
            "name": cats[src_i].strip(),
            "paved": rnd(paved["vals"][src_i], 6) if paved and src_i < len(paved["vals"]) else 0,
            "unpaved": rnd(unpaved["vals"][src_i], 6) if unpaved and src_i < len(unpaved["vals"]) else 0,
        }
        if not show:
            row["showLabel"] = False
        rows.append(row)
    tx = texts_under(shapes, group["path"])
    note = ""
    for s in inside(shapes, group["path"]):
        if is_note_line(s["text"]):
            note = s["text"]
    props = {
        "title": (one(tx, "roads_title") or "Автодороги").strip(),
        "rows": rows,
        "pavedName": paved["name"] if paved else "с твердым\nпокрытием",
        "unpavedName": unpaved["name"] if unpaved else "без твердого\nпокрытия",
        "pavedColor": paved["color"] if paved else "#112C3F",
        "unpavedColor": unpaved["color"] if unpaved else "#4190CB",
        "note": note,
    }
    return block("roads", group, props)


def map_rails(shapes, group, charts, warnings, map_sources):
    chs = [c for c in charts if c.name == "rail_status_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    sers = series_list(chart)
    tx = texts_under(shapes, group["path"])
    km = one(tx, "rail_km")
    km_lines = km.split("\n")
    rank = one(tx, "rail_km_rank")
    rank_lines = rank.split("\n")
    slices = []
    for s in sers:
        v = s["vals"][0] if s["vals"] else 0
        deleted = s["deleted"]
        show = deleted != "all" and not (isinstance(deleted, set) and 0 in deleted and len(deleted) == 1 and False)
        # show when the series labels are not fully deleted and the rounded percent is at least 10,
        # unless a point label is explicitly deleted
        pct = round((v or 0) * 100)
        show = pct >= 10 and deleted != "all"
        sl = {"name": s["name"].strip(), "value": rnd(v, 6), "color": s["color"]}
        if show:
            sl["showLabel"] = True
            sl["labelColor"] = label_ink(s["color"])
        slices.append(sl)
    status_title = ""
    for s in inside(shapes, group["path"]):
        low = s["text"].lower()
        if "статусу" in low or "by current status" in low or "par statut" in low or (
            "status" in low and ("rail" in low or "chemin" in low or "ж/д" in low or "railway" in low)
        ):
            status_title = s["text"].strip()
            break
    source = ""
    for src in map_sources:
        if src["y"] >= group["y"] + group["h"] - 0.05 and src["y"] <= group["y"] + group["h"] + 0.45:
            if abs(src["x"] - group["x"]) < 1.2:
                source = src["text"]
                break
    props = {
        "title": one(tx, "rail_title") or "Железные дороги",
        "length": km_lines[0] if km_lines else "",
        "lengthLabel": km_lines[1] if len(km_lines) > 1 else "",
        "statusTitle": status_title or "Все ж/д по текущему статусу",
        "slices": slices,
    }
    if len(rank_lines) > 0 and rank_lines[0]:
        props["rank"] = rank_lines[0]
    if len(rank_lines) > 1:
        props["rankLabel"] = rank_lines[1]
    if source:
        props["source"] = source
    return block("rails", group, props)


def parse_port_card(text):
    lines = [ln.strip() for ln in text.split("\n")]
    lines = [ln for ln in lines if ln]
    if not lines:
        return None
    m = re.match(r"(.+?)\s*\((.+)\)\s*$", lines[0])
    if not m:
        return None
    name, ships = m.group(1).strip(), m.group(2).strip()
    # RU: импорта – 29% / EN: imports – 29% / FR: import. maritimes – 29 %
    share = r"([0-9\s\u00a0]+(?:[.,]\d+)?\s*%?)"
    imp = re.search(
        rf"(?:импорта|import\.?|imports?|importations?)\s*(?:maritimes?\s*)?[–—-]\s*{share}",
        text,
        re.IGNORECASE,
    )
    exp = re.search(
        rf"(?:экспорта|export\.?|exports?|exportations?)\s*(?:maritimes?\s*)?[–—-]\s*{share}",
        text,
        re.IGNORECASE,
    )
    groups = [g.strip() for g in re.findall(r"[●•]\s*([^●•\n]+)", text)]
    card = {
        "name": name,
        "ships": ships,
        "importShare": imp.group(1).strip() if imp else "",
        "exportShare": exp.group(1).strip() if exp else "",
    }
    if groups:
        card["groups"] = groups
    elif not card["importShare"] and len(lines) > 1:
        card["note"] = " ".join(lines[1:])
    return card


def map_ports(shapes, group, warnings):
    tx = texts_under(shapes, group["path"])
    cards = []
    for key in ("port_1_card", "port_2_card", "port_3_card"):
        raw = one(tx, key)
        if not raw:
            continue
        card = parse_port_card(raw)
        if card:
            cards.append(card)
    title = "Порты"
    for s in inside(shapes, group["path"]):
        t = (s.get("text") or "").strip()
        if re.fullmatch(r"(порты|ports)", t, re.IGNORECASE):
            title = t
            break
    props = {
        "title": title,
        "caption": one(tx, "ports_title"),
        "subtitle": one(tx, "ports_caption"),
        "ports": cards,
    }
    return block("ports", group, props)


def map_tourism(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "inbound_arrivals_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    ser = sers[0]
    deleted = ser["deleted"]
    slices = []
    for i, cat in enumerate(cats):
        v = ser["vals"][i] if i < len(ser["vals"]) else 0
        sl = {"name": cat.strip(), "value": rnd(v, 6), "color": ser["points"][i] if i < len(ser["points"]) else ser["color"]}
        if deleted == "all" or (isinstance(deleted, set) and i in deleted):
            sl["showLabel"] = False
        slices.append(sl)
    tx = texts_under(shapes, group["path"])
    total = one(tx, "total_visitors_mln")
    parts = [p.strip() for p in total.split("\n") if p.strip()]
    # Всего / 44 / тыс. чел.
    total_label = parts[0] if parts else "Всего"
    total_value = parts[1] if len(parts) > 1 else ""
    total_unit = parts[2] if len(parts) > 2 else ""
    kpis = []
    gdp_label = ""
    empl_label = ""
    for s in inside(shapes, group["path"]):
        low = (s["text"] or "").lower()
        if (
            "вклад туризма в ввп" in low
            or "contribution to gdp" in low
            or "contribution of tourism" in low
            or "tourisme au pib" in low
            or ("gdp" in low and "tourism" in low and "%" in low)
            or ("pib" in low and "tourisme" in low)
        ):
            gdp_label = s["text"]
        if (
            "занятость" in low
            or "employment" in low
            or "emploi" in low
        ):
            empl_label = s["text"]
    if one(tx, "tour_dir_gdp"):
        kpis.append(
            {
                "label": gdp_label,
                "value": one(tx, "tour_dir_gdp"),
                "year": one(tx, "tour_dir_gdp_year"),
                "benchmark": one(tx, "tour_dir_gdp_africa_value"),
                "benchmarkLabel": one(tx, "tour_dir_gdp_africa_text").strip(),
            }
        )
    if one(tx, "tour_dir_empl"):
        kpis.append(
            {
                "label": empl_label,
                "value": one(tx, "tour_dir_empl"),
                "year": one(tx, "tour_dir_empl_year"),
                "benchmark": one(tx, "tour_dir_empl_africa_value"),
                "benchmarkLabel": one(tx, "tour_dir_empl_africa_text").strip(),
            }
        )
    note = one(tx, "tourism_note")
    props = {
        "title": one(tx, "tourism_title") or "Туризм",
        "headline": one(tx, "inbound_arrivals_title"),
        "subtitle": one(tx, "tourism_info"),
        "slices": slices,
        "totalLabel": total_label,
        "totalValue": total_value,
        "totalUnit": total_unit,
        "note": note,
        "kpis": kpis,
        "source": one(tx, "tourism_source"),
    }
    return block("tourism", group, props)


def map_import(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "import_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    rev = cat_maxmin(chart)
    order = display_order(len(cats), rev)
    tx = texts_under(shapes, group["path"])
    totals = [t.strip() for t in one(tx, "import_total").split("\n") if t.strip()]
    if len(totals) != len(order):
        warnings.append(f"import: totals {len(totals)} vs cats {len(order)}")
    series = []
    for i, s in enumerate(sers):
        series.append({"key": f"s{i}", "label": s["name"].strip() or "—", "color": s["color"]})
    rows = []
    for disp_i, src_i in enumerate(order):
        name = cats[src_i].strip()
        bold_txt = one(tx, f"import_chart_bold_{src_i}").strip()
        # Коморы: пустая cat + оверлей import_chart_bold_{idx}
        if not name:
            name = bold_txt or "—"
        shares = []
        for s in sers:
            v = s["vals"][src_i] if src_i < len(s["vals"]) and s["vals"][src_i] is not None else 0
            shares.append(rnd(v, 6))
        row = {"name": name, "shares": shares, "total": totals[disp_i] if disp_i < len(totals) else ""}
        if bold_txt:
            row["bold"] = True
        rows.append(row)
    unit = one(tx, "TextBox 1") or "млн\nдолл. США"
    props = {
        "title": one(tx, "import_subtitle"),
        "info": one(tx, "import_info"),
        "series": series,
        "rows": rows,
        "totalUnit": unit,
        "source": one(tx, "import_source"),
    }
    return block("import", group, props)


def map_investors(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "investors_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    ser = sers[0]
    slices = []
    for i, cat in enumerate(cats):
        v = ser["vals"][i] if i < len(ser["vals"]) else 0
        slices.append(
            {
                "name": cat.strip(),
                "value": rnd(v, 6),
                "color": ser["points"][i] if i < len(ser["points"]) else ser["color"],
            }
        )
    tx = texts_under(shapes, group["path"])
    props = {
        "title": one(tx, "investors_title"),
        "subtitle": one(tx, "investors_info"),
        "slices": slices,
        "source": one(tx, "investors_source"),
    }
    return block("investors", group, props)


def map_gdp(shapes, group, charts, warnings):
    chs = [c for c in charts if c.name == "gdp_chart"]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    tx = texts_under(shapes, group["path"])
    series = []
    for s in sers:
        series.append(
            {
                "name": s["name"],
                "color": s["color"],
                "values": [None if v is None else rnd(v, 4) for v in s["vals"]],
            }
        )
    axes = val_axes(chart)
    y_max = next((a["max"] for a in axes if a["max"]), None)
    peak = 0
    for s in series:
        for v in s["values"]:
            if v is not None:
                peak = max(peak, v)
    if y_max is None or y_max < peak:
        y_max = nice_max(peak)
    y_max = int(round(y_max))
    note_raw = one(tx, "gdp_note")
    notes = [p.strip() for p in re.split(r"\n+", note_raw) if p.strip()]
    props = {
        "title": one(tx, "gdp_title") or "Темпы роста ВВП",
        "years": cats,
        "series": series,
        "note": notes,
        "source": one(tx, "gdp_source"),
        "yMax": y_max,
    }
    # forecast band sits on the same template (2025–2027 window) when gdp_rect exists
    if any(s["name"] == "gdp_rect" for s in inside(shapes, group["path"])):
        props["band"] = {"x": 116, "y": 64, "w": 101, "h": 206, "color": "#E8E8E8"}
    return block("gdp", group, props)


def map_debt(shapes, group, slide, warnings):
    tx = texts_under(shapes, group["path"])
    # chartEx graphic frame
    ns = {"p": P[1:-1] if False else "http://schemas.openxmlformats.org/presentationml/2006/main"}
    treemap = None
    for gf in slide._element.findall(".//{http://schemas.openxmlformats.org/presentationml/2006/main}graphicFrame"):
        if name_of(gf) == "debt_treemap":
            treemap = gf
            break
    columns = []
    if treemap is not None:
        rid = None
        for el in treemap.iter():
            if el.get(f"{R}id"):
                rid = el.get(f"{R}id")
                break
        part = slide.part.related_part(rid)
        root = etree.fromstring(part.blob)
        data = root.find(f"{CX}chartData/{CX}data")
        str_dim = data.find(f"{CX}strDim")
        num_dim = data.find(f"{CX}numDim")
        lvls = str_dim.findall(f"{CX}lvl")
        leaf_lvl = lvls[0]
        parent_lvl = lvls[1] if len(lvls) > 1 else None
        leaves = []
        for pt in leaf_lvl.findall(f"{CX}pt"):
            leaves.append((int(pt.get("idx")), "".join(pt.itertext())))
        leaves.sort()
        n = len(leaves)
        parents = [None] * n
        if parent_lvl is not None:
            specified = []
            for pt in parent_lvl.findall(f"{CX}pt"):
                specified.append((int(pt.get("idx")), "".join(pt.itertext())))
            specified.sort()
            for idx, text in specified:
                if 0 <= idx < n:
                    parents[idx] = text
            last = None
            for i in range(n):
                if parents[i] is None:
                    parents[i] = last
                else:
                    last = parents[i]
        values = [0.0] * n
        for pt in num_dim.find(f"{CX}lvl").findall(f"{CX}pt"):
            values[int(pt.get("idx"))] = float("".join(pt.itertext()))
        # colors: unique dataPt fills in order match parent-first-seen order
        series = root.find(f".//{CX}series")
        unique_colors = []
        for dp in series.findall(f"{CX}dataPt"):
            col = solid_color(dp.find(f"{CX}spPr/{A}solidFill"))
            if col and col not in unique_colors:
                unique_colors.append(col)
        seen_parents = []
        for p in parents:
            if p not in seen_parents:
                seen_parents.append(p)
        parent_color = {}
        for i, p in enumerate(seen_parents):
            parent_color[p] = unique_colors[i] if i < len(unique_colors) else "#112C3F"
        grouped = defaultdict(list)
        for i, (idx, name) in enumerate(leaves):
            p = parents[i] or ""
            col = parent_color.get(p, "#112C3F")
            grouped[p].append(
                {
                    "name": name.strip("\n") if False else name,
                    "value": rnd(values[i], 6),
                    "color": col,
                    "labelColor": label_ink(col),
                }
            )
        cols = []
        for p, cells in grouped.items():
            cells.sort(key=lambda c: c["value"], reverse=True)
            cols.append({"cells": cells, "sum": sum(c["value"] for c in cells)})
        cols.sort(key=lambda c: c["sum"], reverse=True)
        columns = [{"cells": c["cells"]} for c in cols]
    else:
        warnings.append("debt: no treemap")
    props = {
        "title": one(tx, "debt_title") or "Финансы",
        "caption": one(tx, "debt_caption").strip(),
        "columns": columns,
        "legend": one(tx, "debt_legend_rect") or "Двусторонние кредиты",
        "legendColor": "#112C3F",
        "note": one(tx, "debt_note"),
        "source": one(tx, "debt_source"),
    }
    return block("debt", group, props)


def _rel(group, s):
    return rnd(s["x"] - group["x"], 4), rnd(s["y"] - group["y"], 4)


def map_digit(shapes, group, social_groups, warnings):
    tx_shapes = inside(shapes, group["path"])
    # Нигер: metrics_dpi — сиблинг digit, не потомок (платформа госуслуг).
    gx, gy, gw, gh = group["x"], group["y"], group["w"], group["h"]
    for s in shapes:
        if not s.get("path") or s["path"][0] != "metrics_dpi":
            continue
        if s["x"] < gx - 0.1 or s["y"] < gy - 0.1:
            continue
        if s["x"] > gx + gw + 0.1 or s["y"] > gy + gh + 0.1:
            continue
        tx_shapes.append(s)
    specs = [
        "broad_mob_conn",
        "median_speed_fixed_internet_ookla",
        "ind_mob",
        "price_mob_internet",
        "ind_internet",
        "made_rec_paym",
        "mode_IPS_ru",
        "status_id",
        "status_dpi",
        "datacenters",
    ]
    tiles = []
    for value_name in specs:
        val_shapes = [s for s in tx_shapes if s["name"] == value_name and s["text"]]
        if not val_shapes:
            continue
        val_s = val_shapes[0]
        rx, ry = _rel(group, val_s)
        label = ""
        labels = [
            s
            for s in tx_shapes
            if s["name"].startswith("TextBox")
            and s["text"]
            and len(s["text"]) > 8
            and not is_avg_caption(s["text"])
            and abs(s["x"] - val_s["x"]) < 1.3
            and abs(s["y"] - val_s["y"]) < 0.4
        ]
        if labels:
            labels.sort(key=lambda s: abs(s["y"] - val_s["y"]) + abs(s["x"] - val_s["x"]))
            label = labels[0]["text"]
            tile_label = labels[0]
        tile = {"value": val_s["text"], "label": label, "x": rx, "y": ry}
        if val_s.get("sizePt"):
            tile["sizePt"] = val_s["sizePt"]
        if labels:
            lx, ly = _rel(group, tile_label)
            tile["labelX"] = lx
            tile["labelY"] = ly
            if tile_label.get("sizePt"):
                tile["labelSizePt"] = tile_label["sizePt"]

        def closest(pred, max_dx, max_dy):
            best = None
            best_d = None
            for s in tx_shapes:
                if s is val_s or not s.get("text") or not pred(s):
                    continue
                dx = abs(s["x"] - val_s["x"])
                dy = abs(s["y"] - val_s["y"])
                if dx > max_dx or dy > max_dy:
                    continue
                d = dx * dx + dy * dy
                if best_d is None or d < best_d:
                    best, best_d = s, d
            return best

        def is_year(s):
            return s["name"].endswith("_year") or bool(
                re.fullmatch(
                    r"(на\s+)?20\d\d(\s*г\.?)?",
                    s["text"].replace("\u00a0", " ").strip(),
                )
            )

        def is_rank(s):
            return s["name"].endswith("_rank") or bool(re.fullmatch(r"\d+/\d+", s["text"].replace(" ", "")))

        def is_bench_num(s):
            if s["name"].startswith("benchmark_"):
                return True
            return s["text"] == "128" or (
                s["text"].replace(",", ".").replace(" ", "").isdigit()
                and s["name"].startswith("TextBox")
                and len(s["text"]) <= 4
                and s["x"] > val_s["x"] + 0.15
            )

        def is_bench_caption(s):
            low = s["text"].lower()
            return (
                is_avg_caption(s["text"])
                or "world average" in low
                or "moyenne mondiale" in low
                or "среднее по миру" in s["text"]
            )

        # Same row only. A 0.55″ window stole the rank of the row below.
        rank_s = closest(is_rank, 0.9, 0.15)
        if rank_s:
            tile["rank"] = rank_s["text"].replace(" ", "")
            tile["rankX"], tile["rankY"] = _rel(group, rank_s)
        year_s = closest(is_year, 0.25, 0.28)
        if year_s:
            tile["year"] = year_s["text"]
            tile["yearX"], tile["yearY"] = _rel(group, year_s)
        if value_name.startswith("median") or value_name == "made_rec_paym":
            bench_s = closest(is_bench_num, 0.8, 0.15)
            if bench_s:
                tile["benchmark"] = bench_s["text"]
                tile["benchX"], tile["benchY"] = _rel(group, bench_s)
            cap_s = closest(is_bench_caption, 0.8, 0.35)
            if cap_s:
                tile["benchmarkLabel"] = cap_s["text"]
                tile["benchLabelX"], tile["benchLabelY"] = _rel(group, cap_s)
        tiles.append(tile)
    for alt in social_groups:
        if group["x"] - 0.05 <= alt["x"] <= group["x"] + group["w"]:
            kids = [s for s in shapes if s["path"][: len(alt["path"])] == alt["path"] and s["text"]]
            m = metric_from_shapes(kids)
            if not m["value"]:
                continue
            val_s = next((s for s in kids if s["text"] == m["value"]), None) or alt
            tile = {
                "value": m["value"],
                "label": m["label"],
                "x": rnd(val_s["x"] - group["x"], 4),
                "y": rnd(val_s["y"] - group["y"], 4),
            }
            if val_s.get("sizePt"):
                tile["sizePt"] = val_s["sizePt"]
            for s in kids:
                sx, sy = _rel(group, s)
                if s["text"] == m["label"] and m["label"]:
                    tile["labelX"], tile["labelY"] = sx, sy
                    if s.get("sizePt"):
                        tile["labelSizePt"] = s["sizePt"]
                elif s["text"] == m["rank"] and m["rank"]:
                    tile["rank"] = m["rank"]
                    tile["rankX"], tile["rankY"] = sx, sy
                elif s["text"] == m["year"] and m["year"]:
                    tile["year"] = m["year"]
                    tile["yearX"], tile["yearY"] = sx, sy
            tiles.append(tile)
    clean = []
    for t in tiles:
        clean.append({k: v for k, v in t.items() if v not in ("", None)})
    tx = texts_under(shapes, group["path"])
    notes = []
    for s in tx_shapes:
        if not s["text"]:
            continue
        low = s["text"].lower()
        if (
            "кабел" in low
            or "город" in low
            or "автодорог" in low
            or "оптоволокон" in low
            or "столиц" in low
            or "международн" in low
            or "cable" in low
            or "fiber" in low
            or "fibre" in low
            or "cities" in low
            or "city" in low
            or re.search(r"\broads?\b", low)
            or "capital" in low
            or "international" in low
            or "villes" in low
            or "routes" in low
            or "capitale" in low
        ):
            rx, ry = _rel(group, s)
            notes.append(
                {
                    "text": s["text"],
                    "x": rx,
                    "y": ry,
                    "w": rnd(s["w"], 4),
                    "sizePt": s.get("sizePt"),
                }
            )
    notes.sort(key=lambda n: (round(n["y"], 3), round(n["x"], 3)))
    legends = []
    for s in inside(shapes, group["path"]):
        stroke, stroke_w = stroke_of(s["el"])
        if s["tag"] == "cxnSp" and s["w"] < 0.2 and s["x"] < group["x"] + 3.2:
            rx, ry = _rel(group, s)
            legends.append(
                {
                    "kind": "line",
                    "x": rx,
                    "y": ry,
                    "w": rnd(max(s["w"], 0.08), 4),
                    "color": stroke or "#868686",
                    "strokeW": rnd(stroke_w or 0.02, 4),
                }
            )
        elif s["tag"] == "sp" and s["name"].startswith("Овал") and s["w"] < 0.1:
            rx, ry = _rel(group, s)
            legends.append(
                {
                    "kind": "dot",
                    "x": rx,
                    "y": ry,
                    "w": rnd(s["w"], 4),
                    "h": rnd(s["h"], 4),
                    "color": s["fill"] or "#FF0000",
                    "stroke": stroke or "#000000",
                    "strokeW": rnd(stroke_w or 0.0104, 4),
                }
            )
    # Сейшелы: маркер «столица» — овал рядом с digit, не внутри группы.
    seen_leg = {(round(lg["x"], 3), round(lg["y"], 3), lg["kind"]) for lg in legends}
    for s in shapes:
        if s["tag"] != "sp" or not s["name"].startswith("Овал") or s["w"] >= 0.1:
            continue
        if s["x"] < gx + 1.6 or s["x"] > gx + 3.2:
            continue
        if s["y"] < gy - 0.05 or s["y"] > gy + gh + 0.05:
            continue
        rx, ry = _rel(group, s)
        key = (round(rx, 3), round(ry, 3), "dot")
        if key in seen_leg:
            continue
        seen_leg.add(key)
        stroke, stroke_w = stroke_of(s["el"])
        legends.append(
            {
                "kind": "dot",
                "x": rx,
                "y": ry,
                "w": rnd(s["w"], 4),
                "h": rnd(s["h"], 4),
                "color": s["fill"] or "#FF0000",
                "stroke": stroke or "#000000",
                "strokeW": rnd(stroke_w or 0.0104, 4),
            }
        )
    title_s = next((s for s in tx_shapes if s["name"] == "digital_title" and s["text"]), None)
    source_s = next((s for s in tx_shapes if s["name"] == "digit_source" and s["text"]), None)
    panels = []
    for s in inside(shapes, group["path"]):
        if s["tag"] == "sp" and s["name"].startswith("Прямоугольник") and s["fill"] and s["w"] > 4 and s["h"] > 1:
            rx, ry = _rel(group, s)
            panels.append(
                {
                    "x": rx,
                    "y": ry,
                    "w": rnd(s["w"], 4),
                    "h": rnd(s["h"], 4),
                    "fill": s["fill"],
                }
            )
    props = {
        "title": one(tx, "digital_title") or "Цифровая экономика",
        "source": one(tx, "digit_source"),
        "tiles": clean,
        "notes": notes,
        "legends": legends,
        "panels": panels,
    }
    if title_s:
        props["titleX"], props["titleY"] = _rel(group, title_s)
        if title_s.get("sizePt"):
            props["titleSize"] = title_s["sizePt"]
    if source_s:
        props["sourceX"], props["sourceY"] = _rel(group, source_s)
    return block("digit", group, props)


def map_food_alt(shapes, group, charts, warnings):
    chs = [c for c in charts if "rem_chart" in c.name or c.name.startswith("food")]
    # two doughnut charts inside the group, in document order
    tx = texts_under(shapes, group["path"])
    infos = tx.get("food_info_alt_equatorial_guinea") or tx.get("food_info") or []
    doughnuts = []
    # charts whose plot is doughnut
    dcharts = []
    for c in charts:
        # only charts geometrically inside the group
        pass
    # Use python-pptx charts that are descendants: filter by name occurrence count inside
    local = [c for c in charts if "alt" in c.name or c.name.startswith("rem_chart")]
    frames = [s for s in inside(shapes, group["path"]) if s["name"].startswith("rem_chart")]
    info_shapes = [s for s in inside(shapes, group["path"]) if "food_info" in s["name"] and s["text"]]
    info_shapes.sort(key=lambda s: s["x"])
    if frames and len(frames) == len(local):
        order = sorted(range(len(frames)), key=lambda i: frames[i]["x"])
        local = [local[i] for i in order]
    titles = [s["text"] for s in info_shapes]
    for i, c in enumerate(local[:2]):
        cats = categories(c.chart)
        sers = series_list(c.chart)
        if not sers:
            continue
        ser = sers[0]
        slices = []
        for j, cat in enumerate(cats):
            v = ser["vals"][j] if j < len(ser["vals"]) else 0
            slices.append(
                {
                    "name": cat.strip(),
                    "value": rnd(v, 4),
                    "color": ser["points"][j] if j < len(ser["points"]) else ser["color"],
                }
            )
        doughnuts.append({"title": titles[i] if i < len(titles) else ser["name"], "slices": slices})
    props = {
        "title": one(tx, "food_title_alt_equatorial_guinea"),
        "comment": one(tx, "food_comment_alt_equatorial_guinea"),
        "source": one(tx, "food_source"),
        "charts": doughnuts,
    }
    return block("food-alt", group, props)


def map_agro_alt(shapes, group, charts, warnings):
    chs = [c for c in charts if "agro_alt" in c.name]
    if not chs:
        return None
    chart = chs[0].chart
    cats = categories(chart)
    sers = series_list(chart)
    rev = cat_maxmin(chart)
    order = display_order(len(cats), rev)
    items = []
    vals = sers[0]["vals"] if sers else []
    for src_i in order:
        items.append({"name": cats[src_i].strip(), "value": rnd(vals[src_i] if src_i < len(vals) else 0, 3)})
    tx = texts_under(shapes, group["path"])
    # names are nested one level deeper sometimes
    if not one(tx, "agro_alt_equatorial_guinea_title"):
        for s in inside(shapes, group["path"]):
            tx[s["name"]].append(s["text"]) if False else None
        flat = defaultdict(list)
        for s in inside(shapes, group["path"]):
            if s["text"]:
                flat[s["name"]].append(s["text"])
        tx = flat
    props = {
        "title": one(tx, "agro_alt_equatorial_guinea_title"),
        "info": one(tx, "agro_alt_equatorial_guinea_info"),
        "source": one(tx, "agro_alt_equatorial_guinea_source"),
        "items": items,
        "barColor": sers[0]["color"] if sers else "#4190CB",
    }
    axes = val_axes(chart)
    xmax = next((a["max"] for a in axes if a["max"]), None)
    if xmax:
        props["xMax"] = rnd(xmax, 3)
    return block("agro-alt", group, props)


def map_rails_alt(shapes, group, warnings):
    kids = [s for s in inside(shapes, group["path"]) if s.get("text")]
    title_s = next((s for s in kids if s["name"] == "rails_alt_title"), None)
    cols = [
        s
        for s in kids
        if s["name"].startswith("rails_alt") and s["name"].endswith("_text") and "title" not in s["name"]
    ]
    cols.sort(key=lambda s: s["x"])
    pieces = []
    if title_s:
        pieces.append({**frac_box(group, title_s), "role": "title"})
    for s in cols:
        pieces.append({**frac_box(group, s), "role": "col"})
    props = {
        "title": title_s["text"] if title_s else "Железные дороги",
        "lead": cols[0]["text"] if cols else "",
        "body": cols[1]["text"] if len(cols) > 1 else "",
        "nativeW": rnd(group["w"], 4),
        "nativeH": rnd(group["h"], 4),
        "pieces": pieces,
    }
    return block("rails-alt", group, props)


def map_topcom_alt(shapes, group, warnings):
    tx = texts_under(shapes, group["path"])
    kids = [s for s in inside(shapes, group["path"]) if s.get("text")]
    named = {
        "title": next((s for s in kids if s["name"] == "top_com_subtitle"), None),
        "info": next((s for s in kids if s["name"].startswith("top_com_info")), None),
        "share": next((s for s in kids if s["name"] == "top_com_1_share"), None),
        "rank": next((s for s in kids if s["name"] == "top_com_1_rank"), None),
        "place": next((s for s in kids if s["name"] == "top_com_text"), None),
        "text": next((s for s in kids if s["name"].startswith("top_com_alt_text")), None),
        "source": next((s for s in kids if s["name"] == "top_com_source"), None),
    }
    pieces = []
    for role, s in named.items():
        if s:
            pieces.append({**frac_box(group, s), "role": role})
    info = named["info"]["text"] if named["info"] else ""
    text = named["text"]["text"] if named["text"] else ""
    props = {
        "title": named["title"]["text"] if named["title"] else (one(tx, "top_com_subtitle") or "Добывающий сектор"),
        "info": info,
        "share": named["share"]["text"] if named["share"] else one(tx, "top_com_1_share"),
        "rank": named["rank"]["text"] if named["rank"] else one(tx, "top_com_1_rank"),
        "placeLabel": named["place"]["text"] if named["place"] else (one(tx, "top_com_text") or "место в мире"),
        "text": text,
        "source": named["source"]["text"] if named["source"] else one(tx, "top_com_source"),
        "nativeW": rnd(group["w"], 4),
        "nativeH": rnd(group["h"], 4),
        "pieces": pieces,
    }
    return block("top-com-alt", group, props)


def frac_box(group, s):
    gw = group["w"] or 1
    gh = group["h"] or 1
    item = {
        "text": s["text"],
        "x": rnd((s["x"] - group["x"]) / gw, 4),
        "y": rnd((s["y"] - group["y"]) / gh, 4),
        "w": rnd(s["w"] / gw, 4),
        "h": rnd(s["h"] / gh, 4),
    }
    if s.get("sizePt"):
        item["sizePt"] = s["sizePt"]
    el = s.get("el")
    if el is not None:
        for rPr in el.findall(f".//{A}rPr"):
            if rPr.get("b") in ("1", "true"):
                item["bold"] = True
                break
        tx = el.find(f"{P}txBody")
        if tx is not None:
            srgb = tx.find(f".//{A}srgbClr")
            if srgb is not None and srgb.get("val"):
                hexv = "#" + srgb.get("val").upper()
                if hexv not in ("#000000", "#000"):
                    item["color"] = hexv
    return item


def map_ports_alt(shapes, group, warnings):
    kids = [s for s in inside(shapes, group["path"]) if s.get("text")]
    headings = [
        s
        for s in kids
        if s["name"].startswith("TextBox") and s["y"] <= group["y"] + 0.3
    ]
    headings.sort(key=lambda s: (s["y"], s["x"]))
    heading = headings[0] if headings else None
    sub = sorted((s for s in kids if s["name"] == "ports_alt_title"), key=lambda s: (s["y"], s["x"]))
    caps = sorted((s for s in kids if s["name"] == "ports_alt_caption"), key=lambda s: (s["x"], s["y"]))
    main = sorted((s for s in kids if s["name"] == "landlocked_ports_general"), key=lambda s: (s["y"], s["x"]))
    alts = sorted(
        (s for s in kids if s["name"].startswith("landlocked_ports_alternative")),
        key=lambda s: (s["y"], s["x"]),
    )
    comments = sorted(
        (s for s in kids if s["name"].startswith("landlocked_ports_comments")),
        key=lambda s: (s["y"], s["x"]),
    )
    pieces = []
    if heading:
        pieces.append({**frac_box(group, heading), "role": "heading"})
    if sub:
        pieces.append({**frac_box(group, sub[0]), "role": "title"})
    for s in caps:
        pieces.append({**frac_box(group, s), "role": "caption"})
    if main:
        pieces.append({**frac_box(group, main[0]), "role": "main"})
    for s in alts:
        pieces.append({**frac_box(group, s), "role": "alt"})
    if comments:
        pieces.append({**frac_box(group, comments[0]), "role": "comment"})
    props = {
        "title": heading["text"] if heading else "Выходы к портам",
        "subtitle": sub[0]["text"] if sub else "",
        "nativeW": rnd(group["w"], 4),
        "nativeH": rnd(group["h"], 4),
        "pieces": pieces,
    }
    return block("ports-alt", group, props)


def ppt_table_rows(el):
    rows = []
    for tr in el.findall(f".//{A}tr"):
        row = []
        for tc in tr.findall(f"{A}tc"):
            row.append("".join((t.text or "") for t in tc.findall(f".//{A}t")).strip())
        if any(row):
            rows.append(row)
    return rows


def map_islands(shapes, warnings):
    """Кабо-Верде: межостровная связанность — таблица + текст, без группы."""
    title_s = next((s for s in shapes if s["name"] == "islands_title" and s["text"]), None)
    if not title_s:
        return None
    sub_s = next((s for s in shapes if s["name"] == "islands_text_1"), None)
    body_s = next((s for s in shapes if s["name"] == "isl_text"), None)
    tbl_s = next((s for s in shapes if s["name"] == "rails_alt_islands_pop_share"), None)
    parts = [s for s in (title_s, sub_s, body_s, tbl_s) if s]
    x0 = min(s["x"] for s in parts)
    y0 = min(s["y"] for s in parts)
    x1 = max(s["x"] + s["w"] for s in parts)
    y1 = max(s["y"] + s["h"] for s in parts)
    group = {"x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0}
    table = ppt_table_rows(tbl_s["el"]) if tbl_s and tbl_s.get("el") is not None else []
    header = table[0] if table else ["", ""]
    data = table[1:] if len(table) > 1 else []
    rows = [{"name": r[0] if r else "", "share": r[1] if len(r) > 1 else ""} for r in data]
    props = {
        "title": title_s["text"],
        "subtitle": sub_s["text"] if sub_s else "",
        "colName": header[0] if header else "Остров",
        "colShare": header[1] if len(header) > 1 else "% населения",
        "rows": rows,
        "body": body_s["text"] if body_s else "",
    }
    return block("islands", group, props)


def map_str_econ(shapes, group, warnings):
    tx = texts_under(shapes, group["path"])
    title_s = next((s for s in inside(shapes, group["path"]) if s["name"] == "str_econ_title" and s["text"]), None)
    year_s = next((s for s in inside(shapes, group["path"]) if s["name"] == "gdp_str_year" and s["text"]), None)
    source_s = next((s for s in inside(shapes, group["path"]) if s["name"] == "gdp_str_source" and s["text"]), None)
    sector_s = None
    for s in inside(shapes, group["path"]):
        if (
            s["name"].startswith("TextBox")
            and s["text"]
            and not is_source_line(s["text"])
            and "ВВП" not in s["text"]
            and "GDP" not in s["text"]
            and "PIB" not in s["text"]
        ):
            sector_s = s
            break
    props = {
        "title": title_s["text"] if title_s else (one(tx, "str_econ_title") or "Структура экономики"),
        "subtitle": year_s["text"] if year_s else one(tx, "gdp_str_year"),
        "source": source_s["text"] if source_s else one(tx, "gdp_str_source"),
        "sector": sector_s["text"] if sector_s else "",
        "nativeW": rnd(group["w"], 4),
        "nativeH": rnd(group["h"], 4),
    }
    if title_s:
        props["titleBox"] = frac_box(group, title_s)
    if year_s:
        props["subtitleBox"] = frac_box(group, year_s)
    if source_s:
        props["sourceBox"] = frac_box(group, source_s)
    if sector_s:
        props["sectorBox"] = frac_box(group, sector_s)
    return block("str-econ", group, props)


def map_cells(shapes):
    cells = []
    labels = {}
    for s in shapes:
        m = re.match(r"gdp_structure_treemap (cell|label) (\d+)$", s["name"])
        if not m:
            continue
        kind, num = m.group(1), int(m.group(2))
        if kind == "label":
            labels[num] = s
        else:
            cells.append((num, s))
    out = []
    for num, s in cells:
        if s["w"] < 0.03 or s["h"] < 0.03:
            continue
        label = labels.get(num)
        text = label["text"] if label else ""
        fill = s["fill"] or "#112C3F"
        props = {"text": text, "fill": fill, "color": label_ink(fill)}
        if label and label.get("sizePt"):
            props["sizePt"] = label["sizePt"]
        if label is not None:
            body = label["el"].find(f"{P}txBody/{A}bodyPr")
            if body is not None:
                vert = body.get("vert")
                if vert and vert not in ("horz", "horizontal"):
                    props["vert"] = vert
        out.append(
            {
                "type": "treemap-cell",
                "x": rnd(s["x"], 4),
                "y": rnd(s["y"], 4),
                "w": rnd(s["w"], 4),
                "h": rnd(s["h"], 4),
                "props": props,
            }
        )
    return out


def absorb_treemap(blocks):
    """Park GDP treemap cells inside the str-econ block that contains them."""
    hosts = [b for b in blocks if b["type"] == "str-econ"]
    kept = []
    for b in blocks:
        if b["type"] != "treemap-cell":
            kept.append(b)
            continue
        cx = b["x"] + b["w"] / 2
        cy = b["y"] + b["h"] / 2
        host = next(
            (
                h
                for h in hosts
                if h["x"] - 0.08 <= cx <= h["x"] + h["w"] + 0.08
                and h["y"] - 0.08 <= cy <= h["y"] + h["h"] + 0.08
            ),
            None,
        )
        if host is None or not host["w"] or not host["h"]:
            kept.append(b)
            continue
        cell = {
            "text": (b.get("props") or {}).get("text") or "",
            "fill": (b.get("props") or {}).get("fill"),
            "color": (b.get("props") or {}).get("color"),
            "x": rnd((b["x"] - host["x"]) / host["w"], 4),
            "y": rnd((b["y"] - host["y"]) / host["h"], 4),
            "w": rnd(b["w"] / host["w"], 4),
            "h": rnd(b["h"] / host["h"], 4),
        }
        size = (b.get("props") or {}).get("sizePt")
        if size:
            cell["sizePt"] = size
        vert = (b.get("props") or {}).get("vert")
        if vert:
            cell["vert"] = vert
        host["props"].setdefault("cells", []).append(cell)
    return kept


def build_slide(slide, meta, warnings):
    shapes = []

    def ident(x, y):
        return x, y

    for el in slide._element:
        walk(el, ident, [], shapes)
    charts = chart_shapes(slide)
    blocks = []
    used_paths = set()

    def take(mapper, marker, *args):
        for group, _m in ancestor_box(shapes, marker):
            key = (mapper.__name__, tuple(group["path"]))
            if key in used_paths:
                continue
            # charts inside this group: those whose name appears as a descendant graphic
            desc_names = {s["name"] for s in inside(shapes, group["path"])}
            local_charts = [c for c in charts if c.name in desc_names]
            result = mapper(shapes, group, local_charts, warnings, *args) if mapper not in (map_edu, map_health, map_ports, map_rails_alt, map_topcom_alt, map_str_econ, map_debt) else None
            return group, local_charts, result

    el_alts = [s for s in shapes if s["name"] == "metrics_el_alt" and s["tag"] == "grpSp"]
    socials = [s for s in shapes if s["name"] == "metrics_23" and s["tag"] == "grpSp"]
    map_sources = [s for s in shapes if s["name"] == "map_source"]

    # energy first so el_alt is consumed
    for group, _m in ancestor_box(shapes, "generation_chart"):
        local = [c for c in charts if c.name == "generation_chart"]
        # only the chart that sits inside the group bbox
        local = [c for c in charts if c.name == "generation_chart"]
        b = map_energy(shapes, group, [c for c in charts if _chart_in_group(c, group, shapes)], warnings, el_alts)
        if b:
            blocks.append(b)

    simple = [
        ("food_chart", map_food),
        ("water_chart", map_water),
        ("agro_chart", map_agro),
        ("pop_chart", map_pop),
        ("top_com_chart", map_topcom),
        ("roads_chart", map_roads),
        ("inbound_arrivals_chart", map_tourism),
        ("import_chart", map_import),
        ("investors_chart", map_investors),
        ("gdp_chart", map_gdp),
    ]
    for marker, mapper in simple:
        for group, _m in ancestor_box(shapes, marker):
            local = [c for c in charts if _chart_in_group(c, group, shapes)]
            b = mapper(shapes, group, local, warnings)
            if b:
                blocks.append(b)

    for group, _m in ancestor_box(shapes, "rail_status_chart"):
        local = [c for c in charts if _chart_in_group(c, group, shapes)]
        b = map_rails(shapes, group, local, warnings, map_sources)
        if b:
            blocks.append(b)

    for group, _m in ancestor_box(shapes, "edu_title", max_h=2.7, max_w=4):
        blocks.append(map_edu(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "health_title", max_h=2.7, max_w=4):
        blocks.append(map_health(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "port_1_card", max_h=2.7, max_w=4.2):
        blocks.append(map_ports(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "ports_alt_title", max_h=2.7, max_w=4.2):
        blocks.append(map_ports_alt(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "debt_title", max_h=2.7, max_w=4.5):
        blocks.append(map_debt(shapes, group, slide, warnings))
    for group, _m in ancestor_box(shapes, "digital_title", max_h=2.4, max_w=11):
        blocks.append(map_digit(shapes, group, socials, warnings))
    for group, _m in ancestor_box(shapes, "food_title_alt_equatorial_guinea", max_h=2.2, max_w=4):
        local = [c for c in charts if _chart_in_group(c, group, shapes)]
        blocks.append(map_food_alt(shapes, group, local, warnings))
    for group, _m in ancestor_box(shapes, "agro_alt_equatorial_guinea_graph", max_h=2.4, max_w=4):
        local = [c for c in charts if _chart_in_group(c, group, shapes)]
        b = map_agro_alt(shapes, group, local, warnings)
        if b:
            blocks.append(b)
    for group, _m in ancestor_box(shapes, "rails_alt_title", max_h=2.4, max_w=4):
        blocks.append(map_rails_alt(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "top_com_1_share", max_h=2.4, max_w=4):
        blocks.append(map_topcom_alt(shapes, group, warnings))
    for group, _m in ancestor_box(shapes, "str_econ_title", max_h=2.4, max_w=4):
        blocks.append(map_str_econ(shapes, group, warnings))
    isl = map_islands(shapes, warnings)
    if isl:
        blocks.append(isl)

    blocks.extend(map_cells(shapes))

    # chrome
    country = next((s for s in shapes if s["name"] == "country"), None)
    sidebar = next((s for s in shapes if s["name"] == "Прямоугольник 14"), None)
    dirs = []
    for s in shapes:
        if s["name"] in ("TextBox 105", "TextBox 108", "TextBox 110") and s["text"]:
            dirs.append(
                {
                    "text": s["text"],
                    "theme": theme_id(s["text"]),
                    "x": rnd(s["x"], 4),
                    "y": rnd(s["y"], 4),
                    "w": rnd(s["w"], 4),
                    "h": rnd(s["h"], 4),
                    "sizePt": s["sizePt"],
                }
            )
    dirs.sort(key=lambda d: d["y"])
    rules = []
    seen_y = set()
    for s in shapes:
        if s["tag"] == "cxnSp" and s["w"] > 5 and s["x"] < 1.2 and s["h"] < 0.08:
            key = round(s["y"], 2)
            if key in seen_y:
                continue
            seen_y.add(key)
            rules.append({"x": rnd(s["x"], 4), "y": rnd(s["y"], 4), "w": rnd(min(s["w"], 10.2), 4)})
    rules.sort(key=lambda r: r["y"])

    # de-duplicate blocks that share the same type and nearly the same origin
    dedup = []
    seen = set()
    for b in blocks:
        if b is None:
            continue
        key = (b["type"], round(b["x"], 2), round(b["y"], 2))
        if key in seen:
            continue
        seen.add(key)
        dedup.append(b)
    dedup.sort(key=lambda b: (b["y"], b["x"]))
    dedup = absorb_treemap(dedup)
    attach_digit_map(slide, shapes, dedup, meta[0])

    return {
        "id": meta[0],
        "name": meta[1],
        "nameEn": meta[2],
        "nameFr": meta[3],
        "flag": meta[4],
        "slideName": country["text"] if country else meta[1].upper(),
        "chrome": {
            "title": {
                "text": country["text"] if country else "",
                "x": rnd(country["x"], 4) if country else 0.28,
                "y": rnd(country["y"], 4) if country else 0.29,
                "w": rnd(country["w"], 4) if country else 7,
                "h": rnd(country["h"], 4) if country else 0.5,
                "sizePt": country["sizePt"] if country else 20,
            },
            "sidebar": {
                "x": rnd(sidebar["x"], 4) if sidebar else 10.56,
                "y": rnd(max(sidebar["y"], 0), 4) if sidebar else 0,
                "w": rnd(sidebar["w"], 4) if sidebar else 2.77,
                "h": rnd(min(sidebar["h"], 7.5), 4) if sidebar else 7.5,
                "fill": (sidebar["fill"] if sidebar and sidebar["fill"] else "#112C3F"),
            },
            "directions": dirs,
            "rules": rules,
        },
        "blocks": dedup,
    }


MAPS_DIR = Path(r"d:\Projects\Россия - Африка\block-library\public\maps")


def attach_digit_map(slide, shapes, blocks, country_id):
    pics = [s for s in shapes if s["name"] == "digit_map" and s["tag"] == "pic"]
    if not pics:
        return
    for block in blocks:
        if block["type"] != "digit":
            continue
        pic = pics[0]
        blip = pic["el"].find(f".//{A}blip")
        if blip is None:
            return
        rid = blip.get(f"{R}embed")
        if not rid:
            return
        blob = slide.part.related_part(rid).blob
        ext = "jpg" if blob[:3] == b"\xff\xd8\xff" else "png"
        MAPS_DIR.mkdir(parents=True, exist_ok=True)
        (MAPS_DIR / f"{country_id}.{ext}").write_bytes(blob)
        block["props"]["map"] = {
            "src": f"/maps/{country_id}.{ext}",
            "x": rnd(pic["x"] - block["x"], 4),
            "y": rnd(pic["y"] - block["y"], 4),
            "w": rnd(pic["w"], 4),
            "h": rnd(pic["h"], 4),
        }


def _chart_in_group(chart_shape, group, shapes):
    # match by name presence among descendants AND roughly inside bbox
    names = {s["name"] for s in inside(shapes, group["path"])}
    return chart_shape.name in names


PPTX_BY_LANG = {
    "ru": Path(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx"),
    "en": Path(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_англ.pptx"),
    "fr": Path(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_фран.pptx"),
}


def slide_country_title(slide) -> str:
    for sh in slide.shapes:
        if (getattr(sh, "name", "") or "") == "country" and sh.has_text_frame:
            return (sh.text_frame.text or "").strip()
    return ""


def extract_deck(lang: str = "ru", out: Path | None = None, report: Path | None = None):
    pptx_path = PPTX_BY_LANG[lang]
    if out is None:
        out = OUT if lang == "ru" else Path(r"d:\Projects\Россия - Африка\_deck_analysis") / f"deck_{lang}.json"
    report = report or REPORT.with_name(f"_extract_report_{lang}.txt")
    prs = Presentation(str(pptx_path))
    slide_w = prs.slide_width / EMU
    slide_h = prs.slide_height / EMU
    by_id = {}
    lines = [f"lang={lang} file={pptx_path.name}"]
    all_warnings = []
    for i, slide in enumerate(prs.slides):
        title = slide_country_title(slide)
        meta = country_meta_by_title(title)
        if meta is None:
            lines.append(f"{i+1:02d} UNMATCHED title={title!r}")
            continue
        warnings = []
        try:
            built = build_slide(slide, meta, warnings)
        except Exception as e:
            warnings.append(f"EXC {type(e).__name__}: {e}")
            built = {
                "id": meta[0],
                "name": meta[1],
                "nameEn": meta[2],
                "nameFr": meta[3],
                "flag": meta[4],
                "slideName": title or meta[1].upper(),
                "chrome": {
                    "title": {
                        "text": title or meta[1].upper(),
                        "x": 0.28,
                        "y": 0.29,
                        "w": 7,
                        "h": 0.5,
                        "sizePt": 20,
                    },
                    "sidebar": {"x": 10.56, "y": 0, "w": 2.77, "h": 7.5, "fill": "#112C3F"},
                    "directions": [],
                    "rules": [],
                },
                "blocks": [],
            }
        by_id[meta[0]] = built
        kinds = ", ".join(b["type"] for b in built["blocks"])
        lines.append(f"{i+1:02d} {meta[0]} {built['slideName']}: {kinds}")
        for w in warnings:
            lines.append(f"   ! {w}")
            all_warnings.append(f"{meta[0]}: {w}")
        for b in built["blocks"]:
            if b["type"] == "food" and meta[0] == "burundi":
                lines.append(
                    f"   food totals {b['props'].get('countryTotal')}/{b['props'].get('africaTotal')} "
                    f"segs {len(b['props'].get('segments', []))} africaLabel={b['props'].get('africaLabel')!r}"
                )
            if b["type"] == "agro" and meta[0] == "burundi":
                lines.append("   agro " + ", ".join(c["name"] for c in b["props"]["crops"]))
                lines.append("   agro series " + " | ".join(s["label"] for s in b["props"].get("series", [])))
            if b["type"] == "energy" and meta[0] == "burundi":
                lines.append("   energy " + " | ".join(m["value"] for m in b["props"]["metrics"]))
            if b["type"] == "import" and meta[0] == "ethiopia":
                lines.append(
                    "   import "
                    + " / ".join(r["name"] + "=" + r["total"] for r in b["props"]["rows"][:3])
                )
            if b["type"] == "rails" and meta[0] == "egypt":
                lines.append(f"   rails {b['props'].get('length')} {b['props'].get('rank')}")
            if b["type"] == "debt" and meta[0] == "gabon":
                lines.append(
                    "   debt cols "
                    + str(len(b["props"]["columns"]))
                    + " caption "
                    + (b["props"].get("caption") or "")[:40]
                )

    # stable order as in COUNTRIES
    countries = []
    for meta in COUNTRIES:
        if meta[0] in by_id:
            countries.append(by_id[meta[0]])
        else:
            lines.append(f"MISSING {meta[0]}")
    deck = {
        "slide": {"wIn": rnd(slide_w, 4), "hIn": rnd(slide_h, 4), "ppi": 192},
        "themes": [{"id": t[0], "ru": t[1], "en": t[2], "fr": t[3]} for t in THEMES],
        "countries": countries,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    lines.append(f"\ncountries {len(countries)} warnings {len(all_warnings)}")
    lines.append(f"wrote {out}")
    report.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines[:100]))
    return deck


def main():
    import sys

    lang = "ru"
    if len(sys.argv) > 1:
        lang = sys.argv[1].strip().lower()
    if lang not in PPTX_BY_LANG:
        raise SystemExit(f"lang must be one of {list(PPTX_BY_LANG)}")
    extract_deck(lang)


if __name__ == "__main__":
    main()
