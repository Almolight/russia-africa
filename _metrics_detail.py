# -*- coding: utf-8 -*-
"""Detail metrics_* KPI tiles — titles across countries."""
from pathlib import Path
import json
from collections import defaultdict

data = json.loads(
    Path(r"d:\Projects\Россия - Африка\_deck_analysis\slides.json").read_text(
        encoding="utf-8"
    )
)


def texts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("text"):
        acc.append(node["text"].replace("\n", " | ").strip())
    for c in node.get("children") or []:
        texts_in(c, acc)
    return acc


def find_all(nodes, pred, acc=None):
    if acc is None:
        acc = []
    for n in nodes:
        if pred(n):
            acc.append(n)
        if n.get("children"):
            find_all(n["children"], pred, acc)
    return acc


# For each metrics_* name, collect label texts (non-numeric looking)
metrics = defaultdict(list)
for slide in data:
    nodes = find_all(
        slide["tree"],
        lambda n: n["name"].startswith("metrics_") or n["name"] in ("digit",),
    )
    for n in nodes:
        txts = texts_in(n)
        labels = [
            t
            for t in txts
            if t
            and not t.replace(",", ".")
            .replace("%", "")
            .replace(" ", "")
            .replace("/", "")
            .replace(".", "")
            .isdigit()
            and "источник" not in t.lower()
        ]
        metrics[n["name"]].append(
            {
                "slide": slide["slide"],
                "country": slide["country"],
                "labels": labels[:6],
                "all": txts[:10],
                "bbox": (n.get("left"), n.get("top"), n.get("w"), n.get("h")),
            }
        )

print("=== metrics_* label inventory ===\n")
for name in sorted(metrics.keys(), key=lambda x: (x.split("_")[0], x)):
    inst = metrics[name]
    print(f"\n## {name}  ({len(inst)} instances)")
    # most common label strings
    from collections import Counter

    c = Counter()
    for i in inst:
        for lab in i["labels"]:
            if len(lab) > 8:  # skip short ranks like 2/54
                c[lab] += 1
    for lab, n in c.most_common(6):
        print(f"  [{n}x] {lab}")
    # one example
    ex = inst[0]
    print(f"  eg {ex['country']}: {ex['all'][:5]}")
