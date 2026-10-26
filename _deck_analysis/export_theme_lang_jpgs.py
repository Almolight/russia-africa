# -*- coding: utf-8 -*-
"""Export 7-theme brochure slides (en/fr) to panel JPGs matching RU size 2200×1238."""
from __future__ import annotations

import sys
from pathlib import Path

import win32com.client  # type: ignore

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(r"d:\Projects\Россия - Африка")
GOTOVY = ROOT / "Готовы"
OUT = ROOT / "block-library" / "public" / "theme"
OUT.mkdir(parents=True, exist_ok=True)

# Match existing theme_*_ru.jpg
W, H = 2200, 1238

FILES = {
    "en": GOTOVY / "7_тем_брошюра_для_дашбордов_en.pptx",
    "fr": GOTOVY / "7_тем_брошюра_для_дашбордов_fr.pptx",
}


def main():
    only = set(sys.argv[1:]) if len(sys.argv) > 1 else set(FILES)
    pp = win32com.client.Dispatch("PowerPoint.Application")
    pp.Visible = 1
    try:
        for lang, pptx in FILES.items():
            if lang not in only:
                continue
            if not pptx.is_file():
                print("MISSING", pptx)
                continue
            print("open", pptx.name)
            pres = pp.Presentations.Open(str(pptx.resolve()), WithWindow=False)
            try:
                n = pres.Slides.Count
                print(f"  slides={n}")
                for i in range(1, n + 1):
                    out = OUT / f"theme_{i}_{lang}.jpg"
                    # Export(FileName, FilterName, ScaleWidth, ScaleHeight)
                    pres.Slides(i).Export(str(out.resolve()), "JPG", W, H)
                    print(f"  wrote {out.name}")
            finally:
                pres.Close()
    finally:
        pp.Quit()
    print("done", OUT)


if __name__ == "__main__":
    main()
