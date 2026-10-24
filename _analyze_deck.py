# -*- coding: utf-8 -*-
"""Analyze Russia-Africa 19-country deck: shape inventory + named groups."""
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pathlib import Path
import json
from collections import Counter, defaultdict

pptx = Path(r"c:\Users\freed\Downloads\Telegram Desktop\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
out = Path(r"d:\Projects\Россия - Африка\_deck_analysis")
out.mkdir(exist_ok=True)

prs = Presentation(str(pptx))


def walk(shape, acc, depth=0):
    info = {
        "name": shape.name,
        "type": str(shape.shape_type),
        "depth": depth,
        "left": round(shape.left.inches, 3) if shape.left is not None else None,
        "top": round(shape.top.inches, 3) if shape.top is not None else None,
        "w": round(shape.width.inches, 3) if shape.width is not None else None,
        "h": round(shape.height.inches, 3) if shape.height is not None else None,
    }
    if shape.has_text_frame:
        t = shape.text_frame.text.strip()
        if t:
            info["text"] = t[:200]
    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        try:
            info["chart_type"] = str(shape.chart.chart_type)
            cats = []
            try:
                cats = [str(c) for c in shape.chart.plots[0].categories]
            except Exception:
                pass
            info["categories"] = cats[:12]
            series = []
            for s in shape.chart.plots[0].series:
                series.append(s.name)
            info["series"] = series
        except Exception as e:
            info["chart_err"] = str(e)
    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
        info["picture"] = True
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        info["children"] = []
        for c in shape.shapes:
            info["children"].append(walk(c, acc, depth + 1))
    acc.append(info)
    return info


slides_data = []
name_counter = Counter()
group_names = Counter()
chart_types = Counter()
block_signatures = defaultdict(list)  # name_prefix -> slides

for i, slide in enumerate(prs.slides, 1):
    shapes = []
    for sh in slide.shapes:
        walk(sh, shapes)

    # flatten names
    flat_names = []

    def collect(nodes):
        for n in nodes:
            flat_names.append(n["name"])
            name_counter[n["name"]] += 1
            if n["type"].startswith("GROUP"):
                group_names[n["name"]] += 1
            if "chart_type" in n:
                chart_types[n["chart_type"]] += 1
            if n.get("children"):
                collect(n["children"])

    collect(shapes)

    # country: usually placeholder named country or large uppercase text
    country = None
    for n in shapes:
        if n["name"].lower() in ("country", "title", "название"):
            country = n.get("text")
        if n.get("text") and n["name"] == "country":
            country = n["text"]
    if not country:
        for n in shapes:
            t = n.get("text", "")
            if t and t.upper() == t and 3 <= len(t) <= 30 and "\n" not in t:
                # skip known section headers
                skip = {
                    "ЧЕЛОВЕК",
                    "СВЯЗАННОСТЬ И ЛОГИСТИКА",
                    "ФИНАНСЫ ДЛЯ РАЗВИТИЯ И ИНВЕСТИЦИЙ",
                    "ГОРОДСКИЕ СЕРВИСЫ, ТОРГОВЛЯ И ТУРИЗМ",
                    "ПЕРСПЕКТИВНЫЕ НАПРАВЛЕНИЯ ДЛЯ СОТРУДНИЧЕСТВА",
                }
                # normalize nbsp
                tn = t.replace("\xa0", " ")
                if tn not in skip and not tn.startswith("ПЕРСПЕКТИВНЫЕ"):
                    country = t
                    break

    # top-level group names as block candidates
    top_groups = [n["name"] for n in shapes if n["type"].startswith("GROUP")]
    for g in top_groups:
        # normalize trailing numbers
        base = g
        for suffix in ["", ]:
            pass
        import re
        base = re.sub(r"\s*\d+$", "", g)
        base = re.sub(r"_\d+$", "", base)
        block_signatures[base].append(i)

    slides_data.append(
        {
            "slide": i,
            "country": country,
            "shape_count": len(slide.shapes),
            "top_level": [
                {
                    "name": n["name"],
                    "type": n["type"],
                    "left": n["left"],
                    "top": n["top"],
                    "w": n["w"],
                    "h": n["h"],
                    "text": n.get("text"),
                    "chart_type": n.get("chart_type"),
                    "child_count": len(n.get("children") or []),
                }
                for n in shapes
                if n["depth"] == 0
            ],
            "tree": shapes,
        }
    )
    print(f"{i:02d} {country!r} top_groups={top_groups}")

(out / "slides.json").write_text(
    json.dumps(slides_data, ensure_ascii=False, indent=2), encoding="utf-8"
)

# Summary of recurring named groups (appear on 2+ slides)
print("\n=== RECURRING GROUP NAMES ===")
for name, cnt in group_names.most_common(80):
    if cnt >= 2:
        print(f"  {cnt:2d}x  {name}")

print("\n=== CHART TYPES ===")
for t, c in chart_types.most_common():
    print(f"  {c:2d}x  {t}")

print("\n=== BLOCK BASE NAMES (slides) ===")
for base, slides in sorted(block_signatures.items(), key=lambda x: -len(set(x[1]))):
    uniq = sorted(set(slides))
    if len(uniq) >= 2:
        print(f"  {len(uniq):2d} slides  {base!r}  -> {uniq}")

# Also list unique top-level name patterns across deck
print("\n=== ALL TOP-LEVEL NAMES BY FREQUENCY ===")
top_names = Counter()
for s in slides_data:
    for t in s["top_level"]:
        top_names[t["name"]] += 1
for n, c in top_names.most_common(60):
    print(f"  {c:2d}x  {n}")
