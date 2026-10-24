# -*- coding: utf-8 -*-
"""Render brochure PDF pages to PNG for pixel reference."""
from __future__ import annotations

import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

PDF = Path(r"c:\Users\freed\Downloads\Telegram Desktop\7_тем_брошюра_для_дашбордов_рус.pdf")
OUT = Path(r"d:\Projects\Россия - Африка\_deck_analysis\themes_brochure\ref")
OUT.mkdir(parents=True, exist_ok=True)

def main():
    try:
        import fitz
    except ImportError:
        import subprocess
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pymupdf", "-q"])
        import fitz

    doc = fitz.open(PDF)
    print("pages", doc.page_count, "size", doc[0].rect)
    # ~150 dpi for overview, 192 for panel match
    zoom = 192 / 72
    mat = fitz.Matrix(zoom, zoom)
    for i, page in enumerate(doc):
        pix = page.get_pixmap(matrix=mat, alpha=False)
        out = OUT / f"page_{i+1:02d}.png"
        pix.save(str(out))
        print("wrote", out.name, pix.width, "x", pix.height)
    doc.close()

if __name__ == "__main__":
    main()
