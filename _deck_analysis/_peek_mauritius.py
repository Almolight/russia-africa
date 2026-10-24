# -*- coding: utf-8 -*-
import json
from pathlib import Path

d = json.loads(Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json").read_text(encoding="utf-8"))
c = next(x for x in d["countries"] if x["id"] == "mauritius")
print("blocks:")
for b in c["blocks"]:
    print(f"  {b['type']:12} x={b['x']:.3f} y={b['y']:.3f} w={b['w']:.3f} h={b['h']:.3f}")


def simp(v):
    if isinstance(v, dict) and "ru" in v:
        return {k: v[k] for k in ("ru", "en", "fr") if k in v}
    if isinstance(v, list):
        return [simp(x) for x in v]
    if isinstance(v, dict):
        return {k: simp(x) for k, x in v.items()}
    return v


for b in c["blocks"]:
    print("\n===", b["type"], "===")
    import pprint

    pprint.pp(simp(b["props"]), width=110)
