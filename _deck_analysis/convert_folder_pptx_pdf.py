# -*- coding: utf-8 -*-
"""Convert Готовы/<folder> RU pptx → PDF (PowerPoint) → PNG (PyMuPDF)."""
from __future__ import annotations

import sys
from pathlib import Path

import win32com.client  # type: ignore

ROOT = Path(r"d:\Projects\Россия - Африка")
GOTOVY = ROOT / "Готовы"
OUT_PDF = ROOT / "_deck_analysis" / "folder_pdf"
OUT_PNG = ROOT / "_deck_analysis" / "folder_shots"
OUT_PDF.mkdir(parents=True, exist_ok=True)
OUT_PNG.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(ROOT / "_deck_analysis"))
from extract_folder_countries import FOLDER_COUNTRIES  # noqa: E402


def main():
    only = set(sys.argv[1:]) if len(sys.argv) > 1 else None
    pp = win32com.client.Dispatch("PowerPoint.Application")
    pp.Visible = 1
    try:
        for cid, _ru, _en, _fr, _flag, folder_name in FOLDER_COUNTRIES:
            if only and cid not in only:
                continue
            folder = GOTOVY / folder_name
            if not folder.is_dir():
                alts = list(GOTOVY.glob("Кот*")) if cid == "cote-d-ivoire" else []
                if not alts:
                    print("skip missing", folder_name)
                    continue
                folder = alts[0]
            pptx = None
            for f in folder.glob("*.pptx"):
                low = f.name.lower()
                if "_en" in low or "_fr" in low or "slide_en" in low or "slide_fr" in low:
                    continue
                pptx = f
                break
            if not pptx:
                print("no ru pptx", cid)
                continue
            pdf = OUT_PDF / f"{cid}.pdf"
            png = OUT_PNG / f"{cid}.png"
            print("convert", cid, "<-", pptx.name)
            try:
                if (not pdf.exists()) or pdf.stat().st_mtime < pptx.stat().st_mtime:
                    pres = pp.Presentations.Open(str(pptx.resolve()), WithWindow=False)
                    # 32 = ppSaveAsPDF
                    pres.SaveAs(str(pdf.resolve()), 32)
                    pres.Close()
                import fitz

                doc = fitz.open(pdf)
                page = doc.load_page(0)
                pix = page.get_pixmap(matrix=fitz.Matrix(144 / 72, 144 / 72), alpha=False)
                pix.save(str(png))
                doc.close()
                print("  ok", png.name, pix.width, "x", pix.height)
            except Exception as e:
                print("  FAIL", type(e).__name__, e)
    finally:
        pp.Quit()


if __name__ == "__main__":
    main()
