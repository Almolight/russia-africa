# -*- coding: utf-8 -*-
"""Replace deck countries from the updated RU PPTX (19 + 35). Keep EN/FR when RU text is unchanged."""
from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path

from pptx import Presentation

ROOT = Path(r"d:\Projects\Россия - Африка")
sys.path.insert(0, str(ROOT / "_deck_analysis"))
import extract_deck as ed  # noqa: E402
from _probe_titles import CATALOG  # noqa: E402

DECK_PATH = ROOT / "block-library" / "src" / "data" / "deck.json"
CATALOG_PATH = ROOT / "block-library" / "src" / "panel" / "countryCatalog.ts"
REPORT = ROOT / "_deck_analysis" / "_ru_update_report.txt"

FILES = [
    ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_рус.pptx",
    ROOT / "Готовы" / "Россия_Африка_карточки_35_стран_ПСР_рус_в3.pptx",
]

SKIP_LEAF = {
    "x",
    "y",
    "w",
    "h",
    "sizePt",
    "fill",
    "color",
    "bold",
    "nativeW",
    "nativeH",
    "labelColor",
    "barColor",
    "role",
}


def is_lstring(v) -> bool:
    return isinstance(v, dict) and "ru" in v and set(v) <= {"ru", "en", "fr"}


def norm(s: str) -> str:
    return str(s).replace("\u00a0", " ")


def same_text(a, b) -> bool:
    return norm(a) == norm(b)


def graft(new, old):
    if isinstance(new, str):
        if is_lstring(old) and same_text(old.get("ru") or "", new):
            return old
        return new
    if is_lstring(new):
        if is_lstring(old) and same_text(old.get("ru") or "", new.get("ru") or ""):
            return old
        return new
    if isinstance(new, list):
        if isinstance(old, list) and len(old) == len(new):
            return [graft(n, o) for n, o in zip(new, old)]
        return new
    if isinstance(new, dict):
        src = old if isinstance(old, dict) and not is_lstring(old) else {}
        return {k: graft(v, src.get(k)) for k, v in new.items()}
    return new


def lift_piece_text(props: dict):
    pieces = props.get("pieces") or []
    pool = [v for k, v in props.items() if k != "pieces" and (isinstance(v, str) or is_lstring(v))]
    for piece in pieces:
        raw = piece.get("text") or ""
        plain = raw.get("ru") if is_lstring(raw) else raw
        for src in pool:
            src_ru = src.get("ru") if is_lstring(src) else src
            if is_lstring(src) and isinstance(src_ru, str) and isinstance(plain, str) and same_text(src_ru, plain):
                piece["text"] = src
                break


def lift_box(props: dict, box_key: str, text_key: str):
    box = props.get(box_key)
    text = props.get(text_key)
    if isinstance(box, dict) and is_lstring(text) and same_text(box.get("text") or "", text.get("ru") or ""):
        box["text"] = text


def graft_country(new_c: dict, old_c: dict | None) -> dict:
    if not old_c:
        return new_c
    out = json.loads(json.dumps(new_c))
    out["chrome"]["title"]["text"] = graft(
        out["chrome"]["title"].get("text", ""),
        (old_c.get("chrome") or {}).get("title", {}).get("text"),
    )
    old_dirs = {d.get("theme"): d for d in (old_c.get("chrome") or {}).get("directions") or []}
    for d in out["chrome"].get("directions") or []:
        od = old_dirs.get(d.get("theme"))
        if od:
            d["text"] = graft(d.get("text", ""), od.get("text"))

    old_groups: dict[str, list] = defaultdict(list)
    for b in sorted(old_c.get("blocks") or [], key=lambda b: (b.get("y", 0), b.get("x", 0))):
        old_groups[b.get("type")].append(b)
    counters: dict[str, int] = defaultdict(int)
    for b in sorted(out.get("blocks") or [], key=lambda b: (b.get("y", 0), b.get("x", 0), b.get("type") or "")):
        i = counters[b["type"]]
        counters[b["type"]] += 1
        olds = old_groups.get(b["type"]) or []
        if i < len(olds):
            b["props"] = graft(b.get("props") or {}, olds[i].get("props") or {})
        lift_piece_text(b.get("props") or {})

    old_cells = sorted(
        [b for b in old_c.get("blocks") or [] if b.get("type") == "treemap-cell"],
        key=lambda b: (b.get("y", 0), b.get("x", 0)),
    )
    for b in out.get("blocks") or []:
        if b.get("type") != "str-econ":
            continue
        props = b.setdefault("props", {})
        for box_key, text_key in (
            ("titleBox", "title"),
            ("subtitleBox", "subtitle"),
            ("sectorBox", "sector"),
            ("sourceBox", "source"),
        ):
            lift_box(props, box_key, text_key)
        cells = props.get("cells") or []
        if len(cells) == len(old_cells) and cells:
            order = sorted(range(len(cells)), key=lambda i: (cells[i].get("y", 0), cells[i].get("x", 0)))
            for rank, i in enumerate(order):
                cells[i]["text"] = graft(cells[i].get("text") or "", (old_cells[rank].get("props") or {}).get("text"))
    return out


def leaves(obj, path=""):
    if is_lstring(obj):
        yield path, obj.get("ru") or ""
        return
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in SKIP_LEAF:
                continue
            yield from leaves(v, f"{path}.{k}" if path else k)
        return
    if isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from leaves(v, f"{path}[{i}]")
        return
    if isinstance(obj, (str, int, float)) and not isinstance(obj, bool):
        yield path, obj


def block_signature(country: dict) -> str:
    return ", ".join(f"{b['type']}@{b['y']:.2f}" for b in country.get("blocks") or [])


def update_catalog(themes_by_id: dict[str, list[str]]):
    text = CATALOG_PATH.read_text(encoding="utf-8")
    start = text.index("export const COUNTRY_CATALOG")
    eq = text.index("=", start)
    bracket = text.index("[", eq)
    end = text.index("\n\nexport function catalogName")
    countries = json.loads(text[bracket:end].rstrip().rstrip(";"))
    for c in countries:
        cid = c["id"]
        if cid in themes_by_id:
            c["hasDeck"] = True
            c["themes"] = themes_by_id[cid]
    new_arr = json.dumps(countries, ensure_ascii=False, indent=2)
    CATALOG_PATH.write_text(text[:bracket] + new_arr + text[end:], encoding="utf-8")


def main():
    ed.COUNTRIES[:] = list(CATALOG)
    by_id: dict[str, dict] = {}
    lines = []
    for path in FILES:
        prs = Presentation(str(path))
        lines.append(f"==== {path.name} slides={len(prs.slides)} ====")
        for i, slide in enumerate(prs.slides):
            title = ed.slide_country_title(slide)
            meta = ed.country_meta_by_title(title)
            if meta is None:
                lines.append(f"{i+1:02d} UNMATCHED {title!r}")
                continue
            warnings: list[str] = []
            built = ed.build_slide(slide, meta, warnings)
            if meta[0] in by_id:
                lines.append(f"{i+1:02d} DUPLICATE {meta[0]}")
            by_id[meta[0]] = built
            kinds = ", ".join(b["type"] for b in built["blocks"])
            lines.append(f"{i+1:02d} {meta[0]} {kinds}")
            for w in warnings:
                lines.append(f"    ! {w}")
            loose = [b["type"] for b in built["blocks"] if b["type"] == "treemap-cell"]
            if loose:
                lines.append(f"    ! loose treemap cells {len(loose)}")
            for b in built["blocks"]:
                if b["type"] in ("food", "water"):
                    comment = (b.get("props") or {}).get("comment") or ""
                    if not str(comment).strip():
                        lines.append(f"    ! empty {b['type']} comment")

    missing = [m[0] for m in CATALOG if m[0] not in by_id]
    lines.append("MISSING " + (", ".join(missing) if missing else "—"))

    deck = json.loads(DECK_PATH.read_text(encoding="utf-8"))
    old_by_id = {c["id"]: c for c in deck["countries"]}
    order = [c["id"] for c in deck["countries"]]
    for meta in CATALOG:
        if meta[0] not in order:
            order.append(meta[0])

    replaced = added = 0
    for cid in order:
        fresh = by_id.get(cid)
        if not fresh:
            continue
        old = old_by_id.get(cid)
        merged = graft_country(fresh, old)
        if old:
            old_sig = block_signature(old)
            new_sig = block_signature(merged)
            old_leaves = dict(leaves({"blocks": old.get("blocks"), "dirs": (old.get("chrome") or {}).get("directions")}))
            new_leaves = dict(leaves({"blocks": merged.get("blocks"), "dirs": merged.get("chrome", {}).get("directions")}))
            changed = []
            for k in sorted(set(old_leaves) | set(new_leaves)):
                if old_leaves.get(k) != new_leaves.get(k):
                    changed.append(k)
            lines.append(f"UPD {cid} blocks {old_sig} -> {new_sig} leaf-changes={len(changed)}")
            for k in changed[:12]:
                lines.append(f"    {k}: {old_leaves.get(k)!r} -> {new_leaves.get(k)!r}")
            if len(changed) > 12:
                lines.append(f"    … +{len(changed) - 12}")
            replaced += 1
        else:
            lines.append(f"ADD {cid} {block_signature(merged)}")
            added += 1
        old_by_id[cid] = merged

    deck["countries"] = [old_by_id[cid] for cid in order if cid in old_by_id]
    DECK_PATH.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")

    themes_by_id = {
        cid: [d["theme"] for d in c.get("chrome", {}).get("directions", []) if d.get("theme")]
        for cid, c in by_id.items()
    }
    # themes from merged (same themes)
    themes_by_id = {
        c["id"]: [d["theme"] for d in c.get("chrome", {}).get("directions", []) if d.get("theme")]
        for c in deck["countries"]
    }
    update_catalog(themes_by_id)
    lines.append(f"deck countries={len(deck['countries'])} replaced={replaced} added={added}")
    REPORT.write_text("\n".join(lines), encoding="utf-8")
    print(f"countries={len(deck['countries'])} replaced={replaced} added={added} missing={len(missing)}")
    print("report", REPORT)


if __name__ == "__main__":
    main()
