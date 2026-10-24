# -*- coding: utf-8 -*-
"""Build structured theme brochure data + copy hero images to public."""
from __future__ import annotations

import json
import re
import shutil
import sys
import zipfile
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")

PPTX = Path(r"d:\Projects\Россия - Африка\Готовы\7_тем_брошюра_для_дашбордов_рус.pptx")
OUT_JSON = Path(r"d:\Projects\Россия - Африка\block-library\src\data\themesBrochure.json")
OUT_MEDIA = Path(r"d:\Projects\Россия - Африка\block-library\public\themes")
OUT_MEDIA.mkdir(parents=True, exist_ok=True)

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
EMU = 914400

THEME_ORDER = ["food", "energy", "logistics", "finance", "info", "urban", "human"]


def emu_in(v):
    return round(v / EMU, 4) if v is not None else None


def run_color(run):
    try:
        if run.font.color and run.font.color.rgb:
            return "#" + str(run.font.color.rgb)
    except Exception:
        pass
    return None


def extract_shape(sh):
    item = {
        "name": sh.name,
        "x": emu_in(sh.left),
        "y": emu_in(sh.top),
        "w": emu_in(sh.width),
        "h": emu_in(sh.height),
    }
    if sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
        item["kind"] = "pic"
        return item
    if not sh.has_text_frame:
        item["kind"] = "shape"
        return item

    paras = []
    for p in sh.text_frame.paragraphs:
        runs = []
        for r in p.runs:
            if not r.text:
                continue
            runs.append(
                {
                    "t": r.text,
                    "sizePt": round(r.font.size.pt, 2) if r.font.size else None,
                    "bold": bool(r.font.bold) if r.font.bold is not None else None,
                    "color": run_color(r),
                }
            )
        text = "".join(r["t"] for r in runs) if runs else (p.text or "")
        if not text.strip():
            continue
        align = str(p.alignment) if p.alignment is not None else None
        paras.append({"text": text, "align": align, "runs": runs})
    if not paras:
        item["kind"] = "empty"
        return item
    item["kind"] = "text"
    item["paras"] = paras
    item["text"] = "\n".join(p["text"] for p in paras)
    # dominant size/color from first run with size
    for p in paras:
        for r in p["runs"]:
            if r["sizePt"]:
                item["sizePt"] = r["sizePt"]
                item["bold"] = r["bold"]
                item["color"] = r["color"]
                break
        if "sizePt" in item:
            break
    return item


def classify_texts(texts):
    """Heuristic roles for brochure layout."""
    title = None
    lead = None
    section_label = None  # Приоритеты agenda / Ожидаемые эффекты
    kpis = []
    cards = []

    # sort by y,x
    texts = sorted(texts, key=lambda t: (t["y"] or 0, t["x"] or 0))

    for t in texts:
        tx = (t.get("text") or "").strip()
        x, y, w, h = t["x"], t["y"], t["w"], t["h"]
        size = t.get("sizePt") or 0

        # Big theme title on left column (x < 5.5, large height or bold uppercase)
        if x is not None and x < 5.6 and y and 2.5 < y < 6.5 and len(tx) > 15 and tx.upper() == tx.replace("ё", "Ё"):
            if title is None or (h or 0) > (title.get("h") or 0):
                title = t
                continue

        # Lead / subtitle on right top
        if x is not None and x > 5.2 and y is not None and y < 1.5 and len(tx) > 40:
            lead = t
            continue

        # Section label like "Приоритеты agenda 2063"
        if re.search(r"agenda|ожидаем|эффект", tx, re.I) and (size or 12) <= 14:
            section_label = t
            continue

    return {"title": title, "lead": lead, "sectionLabel": section_label}


def main():
    prs = Presentation(str(PPTX))
    brochure = {
        "slide": {
            "wIn": round(prs.slide_width / EMU, 4),
            "hIn": round(prs.slide_height / EMU, 4),
            "ppi": 144,
        },
        "themes": [],
    }

    # Extract media via zip with stable names
    with zipfile.ZipFile(PPTX) as z:
        slides_xml = sorted(
            n for n in z.namelist() if n.startswith("ppt/slides/slide") and n.endswith(".xml")
        )
        media_by_slide = []
        for si, sn in enumerate(slides_xml):
            rels_name = sn.replace("slides/slide", "slides/_rels/slide") + ".rels"
            rels = etree.fromstring(z.read(rels_name))
            rid_map = {rel.get("Id"): rel.get("Target") for rel in rels}
            root = etree.fromstring(z.read(sn))
            pics = []
            for pi, pic in enumerate(root.findall(f".//{P}pic")):
                nv = pic.find(f".//{P}cNvPr")
                name = nv.get("name") if nv is not None else f"pic{pi}"
                xfrm = pic.find(f".//{A}xfrm")
                off = xfrm.find(f"{A}off") if xfrm is not None else None
                ext = xfrm.find(f"{A}ext") if xfrm is not None else None
                blip = pic.find(f".//{A}blip")
                rid = blip.get(f"{R}embed") if blip is not None else None
                target = rid_map.get(rid, "")
                media = "ppt/" + target.replace("../", "")
                if media not in z.namelist():
                    media = "ppt/media/" + Path(target).name
                ext_name = Path(media).suffix or ".png"
                theme_id = THEME_ORDER[si] if si < len(THEME_ORDER) else f"t{si}"
                fname = f"{theme_id}_hero_{pi}{ext_name}"
                dest = OUT_MEDIA / fname
                dest.write_bytes(z.read(media))
                pics.append(
                    {
                        "file": f"/themes/{fname}",
                        "name": name,
                        "x": round(int(off.get("x")) / EMU, 4) if off is not None else None,
                        "y": round(int(off.get("y")) / EMU, 4) if off is not None else None,
                        "w": round(int(ext.get("cx")) / EMU, 4) if ext is not None else None,
                        "h": round(int(ext.get("cy")) / EMU, 4) if ext is not None else None,
                    }
                )
            media_by_slide.append(pics)

    for i, slide in enumerate(prs.slides):
        theme_id = THEME_ORDER[i] if i < len(THEME_ORDER) else f"t{i}"
        shapes = [extract_shape(sh) for sh in slide.shapes]
        texts = [s for s in shapes if s.get("kind") == "text"]
        roles = classify_texts(texts)
        entry = {
            "id": theme_id,
            "pics": media_by_slide[i] if i < len(media_by_slide) else [],
            "texts": texts,
            "roles": {
                k: (
                    {
                        "x": v["x"],
                        "y": v["y"],
                        "w": v["w"],
                        "h": v["h"],
                        "text": v["text"],
                        "sizePt": v.get("sizePt"),
                        "bold": v.get("bold"),
                        "color": v.get("color"),
                    }
                    if v
                    else None
                )
                for k, v in roles.items()
            },
        }
        brochure["themes"].append(entry)
        print(theme_id, "texts", len(texts), "pics", len(entry["pics"]),
              "title", (roles["title"] or {}).get("text", "")[:50])

    OUT_JSON.write_text(json.dumps(brochure, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", OUT_JSON)


if __name__ == "__main__":
    main()
