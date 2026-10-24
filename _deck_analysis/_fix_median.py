# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json")
t = p.read_text(encoding="utf-8")
old = '"medianColor": "#C0DAEE"'
new = '"medianColor": "#000000"'
n = t.count(old)
p.write_text(t.replace(old, new), encoding="utf-8")
print("replaced", n)
