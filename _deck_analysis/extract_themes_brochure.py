# -*- coding: utf-8 -*-
"""Inspect 7-theme brochure PPTX: slide sizes, shape inventory, texts."""
from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

sys.stdout.reconfigure(encoding="utf-8")

PPTX = Path(r"d:\Projects\Россия - Африка\Готовы\7_тем_брошюра_для_дашбордов_рус.pptx")
OUT = Path(r"d:\Projects\Россия - Африка\_deck_analysis\themes_brochure")
OUT.mkdir(parents=True, exist_ok=True)

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
EMU = 914400


def solid_color(el):
    if el is None:
        return None
    srgb = el.find(f"{A}srgbClr")
    if srgb is not None:
        return "#" + srgb.get("val")
    sch = el.find(f"{A}schemeClr")
    if sch is not None:
        mods = []
        for child in sch:
            tag = child.tag.split("}")[-1]
            mods.append(f"{tag}={child.get('val')}")
        return f"scheme:{sch.get('val')}" + (("|" + ",".join(mods)) if mods else "")
    return None


def shape_fill(shape_el):
    spPr = shape_el.find(f"{P}spPr")
    if spPr is None:
        return None
    return solid_color(spPr.find(f"{A}solidFill"))


def dump_slide(prs, idx: int):
    slide = prs.slides[idx]
    shapes = []
    for sh in slide.shapes:
        item = {
            "name": sh.name,
            "type": str(sh.shape_type),
            "x": round(sh.left / EMU, 4) if sh.left is not None else None,
            "y": round(sh.top / EMU, 4) if sh.top is not None else None,
            "w": round(sh.width / EMU, 4) if sh.width is not None else None,
            "h": round(sh.height / EMU, 4) if sh.height is not None else None,
        }
        if sh.has_text_frame:
            paras = []
            for p in sh.text_frame.paragraphs:
                runs = []
                for r in p.runs:
                    runs.append(
                        {
                            "t": r.text,
                            "sizePt": round(r.font.size.pt, 2) if r.font.size else None,
                            "bold": r.font.bold,
                            "color": None,
                        }
                    )
                text = "".join(r["t"] for r in runs) or (p.text or "")
                if text.strip():
                    paras.append({"text": text, "runs": runs})
            item["paras"] = paras
            item["text"] = "\n".join(p["text"] for p in paras)
        if sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
            item["isPic"] = True
        shapes.append(item)
    return shapes


def main():
    prs = Presentation(str(PPTX))
    sw = prs.slide_width / EMU
    sh = prs.slide_height / EMU
    print(f"slides={len(prs.slides)} size={sw:.4f}x{sh:.4f} in")

    summary = {"wIn": sw, "hIn": sh, "slides": []}
    for i, slide in enumerate(prs.slides):
        shapes = dump_slide(prs, i)
        texts = [s.get("text", "").strip() for s in shapes if s.get("text", "").strip()]
        title = texts[0][:80] if texts else f"slide-{i+1}"
        print(f"\n=== slide {i+1} shapes={len(shapes)} ===")
        print("TITLE?", title)
        for s in shapes:
            t = (s.get("text") or "").replace("\n", " | ")
            if t or s.get("isPic"):
                print(
                    f"  {s['name'][:40]:40} ({s['x']},{s['y']}) "
                    f"{s['w']}x{s['h']}  {t[:100] if t else '[PIC]'}"
                )
        summary["slides"].append(
            {
                "i": i,
                "titleHint": title,
                "shapeCount": len(shapes),
                "shapes": shapes,
            }
        )

    (OUT / "inventory.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"\nWrote {OUT / 'inventory.json'}")

    # Extract pictures per slide via zip
    with zipfile.ZipFile(PPTX) as z:
        slides = sorted(
            n for n in z.namelist() if n.startswith("ppt/slides/slide") and n.endswith(".xml")
        )
        for si, sn in enumerate(slides):
            rels_name = sn.replace("slides/slide", "slides/_rels/slide") + ".rels"
            if rels_name not in z.namelist():
                continue
            rels = etree.fromstring(z.read(rels_name))
            root = etree.fromstring(z.read(sn))
            slide_dir = OUT / f"slide_{si+1:02d}"
            slide_dir.mkdir(exist_ok=True)
            # map rId -> target
            rid_map = {}
            for rel in rels:
                rid_map[rel.get("Id")] = rel.get("Target")
            for pic in root.findall(f".//{P}pic"):
                nv = pic.find(f".//{P}cNvPr")
                name = nv.get("name") if nv is not None else "pic"
                blip = pic.find(f".//{A}blip")
                if blip is None:
                    continue
                rid = blip.get(f"{R}embed")
                target = rid_map.get(rid)
                if not target:
                    continue
                # Target like ../media/image1.png
                media = "ppt/" + target.replace("../", "")
                if media not in z.namelist():
                    # try media path
                    media = "ppt/media/" + Path(target).name
                if media not in z.namelist():
                    print("missing media", target)
                    continue
                data = z.read(media)
                ext = Path(media).suffix or ".bin"
                safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in name)[:60]
                out = slide_dir / f"{safe}{ext}"
                out.write_bytes(data)
                print(f"  extracted {out.name} ({len(data)} bytes)")


if __name__ == "__main__":
    main()
