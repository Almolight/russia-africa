# -*- coding: utf-8 -*-
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pathlib import Path

EMU = 914400
ROOT = Path(r"d:\Projects\Россия - Африка\Готовы")

for lang, fname in [
    ("ru", "Россия_Африка_карточки_19_стран_ПСР_рус.pptx"),
    ("en", "Россия_Африка_карточки_19_стран_ПСР_англ.pptx"),
    ("fr", "Россия_Африка_карточки_19_стран_ПСР_фран.pptx"),
]:
    prs = Presentation(str(ROOT / fname))
    for s in prs.slides:
        title = ""
        for sh in s.shapes:
            if (getattr(sh, "name", "") or "") == "country":
                title = sh.text_frame.text.strip()
        nt = title.upper().replace("É", "E")
        if "MAURIT" not in nt and "МАВРИК" not in nt and "MAURICE" not in nt:
            continue
        print(f"=== {lang} {title} ===")
        # find tourism group origin
        def walk(shapes, gx=0, gy=0):
            for sh in shapes:
                nm = getattr(sh, "name", "") or ""
                x = (sh.left or 0) / EMU
                y = (sh.top or 0) / EMU
                w = (sh.width or 0) / EMU
                h = (sh.height or 0) / EMU
                if sh.has_text_frame:
                    t = (sh.text_frame.text or "").strip().replace("\n", " | ")
                    if any(
                        k in nm
                        for k in (
                            "tourism",
                            "inbound",
                            "total_visitors",
                            "tour_dir",
                        )
                    ) or (t and any(k in t.lower() for k in ("туризм", "tourism", "tourisme", "прибыт", "arrival", "вклад", "contribution"))):
                        print(f"  {nm:35} x={x:.3f} y={y:.3f} w={w:.3f} h={h:.3f} | {t[:90]}")
                if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                    walk(sh.shapes)
        walk(s.shapes)
        break
