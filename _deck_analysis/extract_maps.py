# -*- coding: utf-8 -*-
"""Export map pictures from folder country PPTX into block-library/public/maps/."""
from __future__ import annotations

import sys
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

ROOT = Path(r"d:\Projects\Россия - Африка")
OUT = ROOT / "block-library" / "public" / "maps"
OUT.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(ROOT / "_deck_analysis"))
from extract_deck import EMU, walk  # noqa
from extract_folder_countries import FOLDER_COUNTRIES, pick_pptx  # noqa

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def export_map(pptx: Path, cid: str) -> dict | None:
    prs = Presentation(str(pptx))
    slide = prs.slides[0]
    shapes = []

    def ident(x, y):
        return x, y

    for el in slide._element:
        walk(el, ident, [], shapes)

    map_shape = next((s for s in shapes if s.get("name") == "map" and s["tag"] == "pic"), None)
    if not map_shape:
        # fallback: largest pic on left half
        pics = [s for s in shapes if s["tag"] == "pic" and s["x"] < 5 and s["w"] > 2 and s["h"] > 2]
        pics.sort(key=lambda s: s["w"] * s["h"], reverse=True)
        map_shape = pics[0] if pics else None
    if not map_shape:
        return None

    # Find picture blob via python-pptx shapes tree
    blob = None
    box = None

    def find_pic(container):
        nonlocal blob, box
        for sh in container.shapes:
            if sh.shape_type == MSO_SHAPE_TYPE.PICTURE and (sh.name or "") == "map":
                blob = sh.image.blob
                box = sh
                return True
            if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                if find_pic(sh):
                    return True
        return False

    find_pic(slide)
    if blob is None:
        # any large left picture
        def find_any(container):
            nonlocal blob, box
            for sh in container.shapes:
                if sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
                    if sh.left / EMU < 5 and sh.width / EMU > 2:
                        blob = sh.image.blob
                        box = sh
                        return True
                if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                    if find_any(sh):
                        return True
            return False

        find_any(slide)

    if blob is None:
        return None

    ext = ".png"
    if box is not None:
        try:
            content_type = box.image.content_type
            if "jpeg" in content_type or "jpg" in content_type:
                ext = ".jpg"
        except Exception:
            pass

    out_path = OUT / f"{cid}{ext}"
    out_path.write_bytes(blob)
    return {
        "type": "map",
        "x": round(map_shape["x"], 4),
        "y": round(map_shape["y"], 4),
        "w": round(map_shape["w"], 4),
        "h": round(map_shape["h"], 4),
        "props": {"src": f"/maps/{cid}{ext}"},
    }


def main():
    import json

    deck_path = ROOT / "block-library" / "src" / "data" / "deck.json"
    deck = json.loads(deck_path.read_text(encoding="utf-8"))
    by_id = {c["id"]: c for c in deck["countries"]}
    gotovy = ROOT / "Готовы"

    for cid, _ru, _en, _fr, _flag, folder_name in FOLDER_COUNTRIES:
        folder = gotovy / folder_name
        if not folder.is_dir():
            alts = list(gotovy.glob("Кот*")) if cid == "cote-d-ivoire" else []
            if not alts:
                print("skip", cid)
                continue
            folder = alts[0]
        files = pick_pptx(folder)
        if "ru" not in files:
            print("no ru", cid)
            continue
        block = export_map(files["ru"], cid)
        if not block:
            print("no map", cid)
            continue
        country = by_id.get(cid)
        if not country:
            print("not in deck", cid)
            continue
        # remove old map blocks, insert at start
        country["blocks"] = [b for b in country["blocks"] if b.get("type") != "map"]
        country["blocks"].insert(0, block)
        print("map", cid, block["props"]["src"], f'{block["w"]:.2f}x{block["h"]:.2f}')

    deck_path.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", deck_path)


if __name__ == "__main__":
    main()
