# -*- coding: utf-8 -*-
from pathlib import Path
import json
from collections import Counter, defaultdict

data = json.loads(
    Path(r"d:\Projects\Россия - Африка\_deck_analysis\slides.json").read_text(
        encoding="utf-8"
    )
)


def texts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("text"):
        acc.append(node["text"].replace("\n", " | ").strip()[:140])
    for c in node.get("children") or []:
        texts_in(c, acc)
    return acc


def charts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("chart_type"):
        acc.append(node["chart_type"])
    for c in node.get("children") or []:
        charts_in(c, acc)
    return acc


def find(nodes, name):
    for n in nodes:
        if n["name"] == name:
            return n
        if n.get("children"):
            f = find(n["children"], name)
            if f:
                return f
    return None


mystery = [
    "Group 37",
    "Group 476",
    "Группа 120",
    "Группа 121",
    "Группа 199",
    "agro_names",
    "top_com_list",
    "investors",
    "import",
    "Группа 74",
    "Группа 114",
    "Группа 112",
    "Группа 3622",
    "Группа 3623",
    "Группа 3624",
    "Group 353",
    "Group 3694",
]

for name in mystery:
    hits = []
    for s in data:
        n = find(s["tree"], name)
        if n:
            hits.append(s)
    if not hits:
        print(f"\n{name}: 0")
        continue
    print(f"\n=== {name} ({len(hits)} slides) ===")
    n0 = find(hits[0]["tree"], name)
    print(f"  size {n0.get('w')}x{n0.get('h')} @ ({n0.get('left')},{n0.get('top')})")
    print(f"  children: {[c['name'] for c in (n0.get('children') or [])][:15]}")
    print(f"  charts: {charts_in(n0)}")
    txts = texts_in(n0)
    print(f"  texts ({hits[0]['country']}):")
    for t in txts[:8]:
        print(f"    - {t}")
    # label frequency across instances
    labels = Counter()
    for s in hits:
        n = find(s["tree"], name)
        for t in texts_in(n):
            if len(t) > 12 and not t[0].isdigit():
                labels[t] += 1
    if labels:
        print("  common labels:")
        for lab, c in labels.most_common(5):
            print(f"    [{c}] {lab}")
