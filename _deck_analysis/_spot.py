# -*- coding: utf-8 -*-
import json

d = json.load(
    open(
        r"d:\Projects\Россия - Африка\block-library\src\data\deck.json",
        encoding="utf-8",
    )
)
b = d["countries"][0]
print("BURUNDI")
for bl in b["blocks"]:
    print(
        f"  {bl['type']:12} x={bl['x']:.3f} y={bl['y']:.3f} w={bl['w']:.3f} h={bl['h']:.3f}"
    )
e = d["countries"][2]
print("EGYPT PORTS")
for bl in e["blocks"]:
    if bl["type"] == "ports":
        print(bl["props"]["title"], "|", bl["props"]["caption"])
        for p in bl["props"]["ports"]:
            print(" ", p["name"], p["ships"], p.get("groups"))
print("EQ FOOD")
for bl in d["countries"][13]["blocks"]:
    if bl["type"] == "food-alt":
        for c in bl["props"]["charts"]:
            print(" ", c["title"][:48], "->", c["slices"][0]["name"])
print("COMOROS CELLS")
for bl in d["countries"][5]["blocks"]:
    if bl["type"] in ("treemap-cell", "str-econ"):
        print(bl["type"], round(bl["x"],2), round(bl["y"],2), round(bl["w"],2), round(bl["h"],2), bl["props"])
print("EQ ALT")
for bl in d["countries"][13]["blocks"]:
    if bl["type"] in ("food-alt", "agro-alt", "rails-alt"):
        print(bl["type"], round(bl["w"],2), round(bl["h"],2), "x", round(bl["x"],2))
print("HEALTH BOX")
for c in d["countries"]:
    for bl in c["blocks"]:
        if bl["type"] == "health":
            print(f"  {c['id']:16} n={len(bl['props']['metrics'])} h={bl['h']:.3f} w={bl['w']:.3f}")
print("FOOD TOTALS")
for c in d["countries"]:
    for bl in c["blocks"]:
        if bl["type"] == "food":
            p = bl["props"]
            print(f"  {c['id']:16} {p['countryTotal']:5} {p['africaTotal']:5} segs {len(p['segments'])}")
        if bl["type"] == "health":
            n = len(bl["props"]["metrics"])
            if n != 4:
                print(f"HEALTH {c['id']} {n}")
print("DIGIT RW")
for bl in d["countries"][9]["blocks"]:
    if bl["type"] == "digit":
        print(" box", bl["x"], bl["y"], bl["w"], bl["h"])
        for t in bl["props"]["tiles"]:
            print(" ", t.get("value"), t.get("label", "")[:36].replace("\n", " "))
