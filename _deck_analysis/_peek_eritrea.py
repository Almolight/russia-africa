# -*- coding: utf-8 -*-
import json
from pathlib import Path

d = json.loads(Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json").read_text(encoding="utf-8"))
c = next(x for x in d["countries"] if x["id"] == "eritrea")
print("blocks:")
for b in c["blocks"]:
    print(f"  {b['type']:12} x={b['x']:.3f} y={b['y']:.3f} w={b['w']:.3f} h={b['h']:.3f}")
    p = b["props"]

    def pick(v):
        if isinstance(v, dict) and "ru" in v:
            return {k: v.get(k) for k in ("ru", "en", "fr") if k in v}
        return v

    for k in [
        "title",
        "info",
        "note",
        "generationTitle",
        "placeLabel",
        "source",
        "sourceLeft",
        "sourceRight",
    ]:
        if k in p:
            print(f"    {k}:", pick(p[k]))
    if b["type"] == "energy":
        print("    metrics:")
        for m in p.get("metrics", []):
            print("     ", {kk: pick(m.get(kk)) for kk in m})
        print("    generation:", [(pick(g.get("name")), g.get("value")) for g in p.get("generation", [])])
    if b["type"] == "top-com":
        print("    items:")
        for i in p.get("items", []):
            print("     ", pick(i.get("name")), i.get("value"), pick(i.get("rank")))
