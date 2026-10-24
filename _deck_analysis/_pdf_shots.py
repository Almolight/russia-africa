# -*- coding: utf-8 -*-
from pathlib import Path
import fitz

pdf = Path(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pdf")
out = Path(r"d:\Projects\Россия - Африка\_deck_analysis\shots\pdf")
out.mkdir(parents=True, exist_ok=True)

doc = fitz.open(pdf)
# 0 burundi, 1 gabon, 2 egypt, 9 rwanda, 13 eq, 16 ethiopia
for i in (0, 1, 2, 9, 13, 16):
    page = doc.load_page(i)
    # 192 dpi roughly: zoom = 192/72
    pix = page.get_pixmap(matrix=fitz.Matrix(192 / 72, 192 / 72), alpha=False)
    path = out / f"{i:02d}.png"
    pix.save(str(path))
    print("wrote", path.name, pix.width, pix.height)
doc.close()
