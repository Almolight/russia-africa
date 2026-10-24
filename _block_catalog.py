# -*- coding: utf-8 -*-
"""Build semantic block catalog from slides.json."""
from pathlib import Path
import json
import re
from collections import defaultdict

data = json.loads(
    Path(r"d:\Projects\Россия - Африка\_deck_analysis\slides.json").read_text(
        encoding="utf-8"
    )
)

# Semantic name patterns we care about (designer-named groups)
SEMANTIC = re.compile(
    r"^(food|water|pop|health|agro|agro_names|roads|rails|rails_alt|"
    r"tourism|debt|gdp|investors|sheet_investors|import|sheet_import_half|"
    r"top_com_list|top_com_chart_half|top_com_alt|digit|"
    r"metrics_\w+|str_econ|str_econ_group|infra_legend_auto|"
    r"food_alt_\w+|agro_alt_\w+|sheet_agro_half)$",
    re.I,
)


def texts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("text"):
        acc.append(node["text"].replace("\n", " | ")[:120])
    for c in node.get("children") or []:
        texts_in(c, acc)
    return acc


def charts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("chart_type"):
        acc.append(
            {
                "name": node["name"],
                "type": node["chart_type"],
                "series": node.get("series"),
                "categories": node.get("categories"),
            }
        )
    for c in node.get("children") or []:
        charts_in(c, acc)
    return acc


def find_named(nodes, name):
    for n in nodes:
        if n["name"] == name:
            return n
        if n.get("children"):
            f = find_named(n["children"], name)
            if f:
                return f
    return None


# Collect per-block-type instances
blocks = defaultdict(list)

for slide in data:
    # only top-level semantic groups
    for t in slide["top_level"]:
        name = t["name"]
        if not SEMANTIC.match(name) and not name.startswith("metrics_"):
            continue
        # normalize variants
        key = name
        if name.startswith("food_alt"):
            key = "food (alt)"
        elif name.startswith("agro_alt"):
            key = "agro (alt)"
        elif name.startswith("rails_alt"):
            key = "rails (alt)"
        elif name.startswith("top_com_alt"):
            key = "top_com (alt)"
        elif re.match(r"metrics_\d+$", name):
            key = name  # keep metrics_N separate for now
        elif name.startswith("metrics_"):
            key = name

        node = find_named(slide["tree"], name)
        txts = texts_in(node) if node else []
        chs = charts_in(node) if node else []
        title = None
        for x in txts:
            # prefer short title-like
            if len(x) < 80 and not x.lower().startswith("источник"):
                title = x
                break
        blocks[key].append(
            {
                "slide": slide["slide"],
                "country": slide["country"],
                "name": name,
                "bbox": {
                    "l": t["left"],
                    "t": t["top"],
                    "w": t["w"],
                    "h": t["h"],
                },
                "title_guess": title,
                "texts_sample": txts[:6],
                "charts": chs,
            }
        )


# Also detect chrome: country title, sidebar, map
chrome = {
    "country_title": [],
    "sidebar_directions": [],
    "map": [],
    "map_legend": [],
    "logo_area": [],
}

for slide in data:
    for t in slide["top_level"]:
        if t["name"] == "country" or (
            t.get("text")
            and t["text"].upper() == t["text"]
            and t.get("w", 0) > 3
            and t.get("top", 9) < 1.2
        ):
            if t.get("text") and len(t["text"]) < 40:
                chrome["country_title"].append((slide["slide"], t.get("text"), t))
        if t["name"] == "map" or (t["type"].startswith("PICTURE") and t.get("h", 0) > 3):
            chrome["map"].append((slide["slide"], t["name"], t))


report = []
report.append("# Block catalog — Россия/Африка 19 стран\n")
report.append(f"Slides: {len(data)}\n")

report.append("\n## Countries\n")
for s in data:
    report.append(f"- {s['slide']:02d}. {s['country']}\n")

report.append("\n## Semantic content blocks (by group name)\n")
report.append(
    "Frequency = how many country slides contain this named group.\n\n"
)

# Sort by frequency
for key, inst in sorted(blocks.items(), key=lambda x: -len(x[1])):
    slides = sorted({i["slide"] for i in inst})
    countries = [i["country"] for i in inst]
    report.append(f"### `{key}` — {len(slides)} / {len(data)} slides\n")
    report.append(f"Countries: {', '.join(c for c in countries if c)}\n")
    # bbox stats
    ws = [i["bbox"]["w"] for i in inst if i["bbox"]["w"]]
    hs = [i["bbox"]["h"] for i in inst if i["bbox"]["h"]]
    if ws and hs:
        report.append(
            f"Typical size: ~{sum(ws)/len(ws):.2f}\" × {sum(hs)/len(hs):.2f}\" "
            f"(range W {min(ws):.2f}–{max(ws):.2f}, H {min(hs):.2f}–{max(hs):.2f})\n"
        )
    # chart types
    ctypes = defaultdict(int)
    for i in inst:
        for c in i["charts"]:
            ctypes[c["type"]] += 1
    if ctypes:
        report.append(
            "Charts: "
            + ", ".join(f"{t} ×{n}" for t, n in sorted(ctypes.items(), key=lambda x: -x[1]))
            + "\n"
        )
    # sample titles
    titles = [i["title_guess"] for i in inst if i["title_guess"]]
    uniq_titles = list(dict.fromkeys(titles))[:5]
    if uniq_titles:
        report.append("Sample titles/text:\n")
        for u in uniq_titles:
            report.append(f"- {u}\n")
    # one full sample
    sample = inst[0]
    report.append(
        f"Example: slide {sample['slide']} {sample['country']} "
        f"@ ({sample['bbox']['l']}, {sample['bbox']['t']})\n"
    )
    if sample["texts_sample"]:
        report.append("Text sample:\n")
        for tx in sample["texts_sample"][:4]:
            report.append(f"  - {tx}\n")
    report.append("\n")

# metrics_* clustering by size/position
report.append("\n## `metrics_*` KPI tiles (need visual confirmation)\n")
metrics_keys = sorted([k for k in blocks if k.startswith("metrics_")])
for k in metrics_keys:
    inst = blocks[k]
    titles = [i["title_guess"] for i in inst if i["title_guess"]]
    uniq = list(dict.fromkeys(titles))[:8]
    report.append(f"- **{k}** ({len(inst)}×): {uniq}\n")

# Page composition patterns: which blocks co-occur
report.append("\n## Co-occurrence / page recipes (which blocks appear together)\n")
# For each slide, set of semantic keys
recipes = defaultdict(list)
for slide in data:
    keys = []
    for t in slide["top_level"]:
        n = t["name"]
        if SEMANTIC.match(n) or n.startswith("metrics_"):
            if n.startswith("food_alt"):
                keys.append("food")
            elif n.startswith("agro_alt"):
                keys.append("agro")
            elif n.startswith("rails_alt"):
                keys.append("rails")
            elif n.startswith("top_com_alt"):
                keys.append("top_com")
            elif n.startswith("metrics_"):
                keys.append(n)
            else:
                keys.append(n)
    # collapse metrics into buckets for recipe fingerprint
    fingerprint_parts = []
    has = set(keys)
    for label, members in [
        ("FOOD_WATER", {"food", "water"}),
        ("AGRO", {"agro", "agro_names"}),
        ("POP_HEALTH", {"pop", "health"}),
        ("TOP_COM", {"top_com_list", "top_com_chart_half", "top_com"}),
        ("INFRA", {"roads", "rails"}),
        ("TOURISM", {"tourism"}),
        ("FINANCE", {"debt", "gdp", "investors", "sheet_investors"}),
        ("IMPORT", {"import", "sheet_import_half"}),
        ("DIGIT", {"digit", "metrics_ips", "metrics_id", "metrics_cod"}),
        ("STR_ECON", {"str_econ", "str_econ_group"}),
    ]:
        if has & members:
            fingerprint_parts.append(label)
    # energy metrics presence
    if any(k.startswith("metrics_1") or k == "metrics_el_alt" for k in keys):
        fingerprint_parts.append("ENERGY_KPIS")
    if any(k.startswith("metrics_2") or k.startswith("metrics_3") for k in keys):
        fingerprint_parts.append("HEALTH_EDU_KPIS")
    fp = " + ".join(fingerprint_parts) if fingerprint_parts else "(unknown)"
    recipes[fp].append(f"{slide['slide']:02d} {slide['country']}")

for fp, countries in sorted(recipes.items(), key=lambda x: -len(x[1])):
    report.append(f"\n### {fp}  ({len(countries)} countries)\n")
    for c in countries:
        report.append(f"- {c}\n")

out = Path(r"d:\Projects\Россия - Африка\_deck_analysis\BLOCK_CATALOG.md")
out.write_text("".join(report), encoding="utf-8")
print(out)
print("".join(report)[:4000])
