# -*- coding: utf-8 -*-
"""Crop map+legend region from folder PDFs into public/maps/{id}.png and sync deck geom."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import fitz

ROOT = Path(r"d:\Projects\Россия - Африка")
PDF_DIR = ROOT / "_deck_analysis" / "folder_pdf"
OUT = ROOT / "block-library" / "public" / "maps"
DECK = ROOT / "block-library" / "src" / "data" / "deck.json"
OUT.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(ROOT / "_deck_analysis"))
from extract_folder_countries import FOLDER_COUNTRIES  # noqa: E402

# Slide inches → crop covering map pic + legend under it (from extract geometry).
# Full PPT: 13.3333 x 7.5 in. Sidebar ~10.56.
MAP_X0, MAP_Y0 = 0.40, 1.30
MAP_X1, MAP_Y1 = 4.85, 7.10


def main():
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    by_id = {c["id"]: c for c in deck["countries"]}
    for cid, *_rest in FOLDER_COUNTRIES:
        pdf = PDF_DIR / f"{cid}.pdf"
        if not pdf.exists():
            print("no pdf", cid)
            continue
        doc = fitz.open(pdf)
        page = doc.load_page(0)
        # page is slide; rect in points (72 dpi). Slide inches * 72.
        clip = fitz.Rect(MAP_X0 * 72, MAP_Y0 * 72, MAP_X1 * 72, MAP_Y1 * 72)
        pix = page.get_pixmap(matrix=fitz.Matrix(192 / 72, 192 / 72), clip=clip, alpha=False)
        out = OUT / f"{cid}.png"
        pix.save(str(out))
        doc.close()

        w_in = MAP_X1 - MAP_X0
        h_in = MAP_Y1 - MAP_Y0
        country = by_id.get(cid)
        if country:
            country["blocks"] = [b for b in country["blocks"] if b.get("type") != "map"]
            country["blocks"].insert(
                0,
                {
                    "type": "map",
                    "x": round(MAP_X0, 4),
                    "y": round(MAP_Y0, 4),
                    "w": round(w_in, 4),
                    "h": round(h_in, 4),
                    "props": {"src": f"/maps/{cid}.png"},
                },
            )
        print("cropped", cid, pix.width, "x", pix.height)
    DECK.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", DECK)


if __name__ == "__main__":
    main()
