# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json")
t = p.read_text(encoding="utf-8")
old = '"commentColor": "#CDDEEF"'
new = '"commentColor": "#D9E9F5"'
n = t.count(old)
p.write_text(t.replace(old, new), encoding="utf-8")
print("replaced", n)
