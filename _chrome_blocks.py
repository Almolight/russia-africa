# -*- coding: utf-8 -*-
"""Identify page chrome: map, sidebar, title — groups present on all slides."""
from pathlib import Path
import json

data = json.loads(
    Path(r"d:\Projects\Россия - Африка\_deck_analysis\slides.json").read_text(
        encoding="utf-8"
    )
)


def texts_in(node, acc=None):
    if acc is None:
        acc = []
    if node.get("text"):
        acc.append(node["text"].replace("\n", " | ")[:100])
    for c in node.get("children") or []:
        texts_in(c, acc)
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


# Universal groups
universal = ["Группа 5", "Группа 29", "Группа 31", "Группа 49"]
slide = data[0]
print("=== Slide 1 top-level with positions ===")
for t in slide["top_level"]:
    print(
        f"  {t['name']:30s} type={t['type'][:12]:12s} "
        f"L={t['left']} T={t['top']} W={t['w']} H={t['h']} "
        f"text={(t.get('text') or '')[:50]!r}"
    )

print("\n=== Universal groups content (slide 1) ===")
for name in universal:
    n = find(slide["tree"], name)
    if not n:
        print(name, "MISSING")
        continue
    print(f"\n{name} @ ({n.get('left')},{n.get('top')}) {n.get('w')}x{n.get('h')}")
    print("  texts:", texts_in(n)[:12])
    print("  child names:", [c["name"] for c in (n.get("children") or [])][:20])

# Also list non-group top shapes that appear often
print("\n=== Non-group top shapes slide 1 ===")
for t in slide["top_level"]:
    if not t["type"].startswith("GROUP"):
        print(f"  {t['name']} {t['type']} L={t['left']} T={t['top']} W={t['w']} H={t['h']} text={(t.get('text') or '')[:60]!r}")

# Compare sidebar texts across slides
print("\n=== Sidebar direction texts (from TextBoxes near right) ===")
for s in data[:5]:
    rights = []
    for t in s["top_level"]:
        if t.get("left") and t["left"] > 9 and t.get("text"):
            rights.append(t["text"][:60])
    print(s["country"], rights[:5])
