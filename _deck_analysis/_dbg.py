# -*- coding: utf-8 -*-
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from lxml import etree

prs = Presentation(r"d:\Projects\Россия - Африка\Готовы\Россия_Африка_карточки_19_стран_ПСР_рус.pptx")
slide = prs.slides[0]

def rec(sh, out):
    if sh.name == "top_com_1_rank":
        out.write("PPTX TEXT " + repr(sh.text_frame.text) + "\n")
        out.write(etree.tostring(sh._element, encoding=str)[:2500])
        out.write("\n----\n")
    if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
        for c in sh.shapes:
            rec(c, out)

out = open(r"d:\Projects\Россия - Африка\_deck_analysis\_dbg.txt", "w", encoding="utf-8")
for sh in slide.shapes:
    rec(sh, out)
out.close()
