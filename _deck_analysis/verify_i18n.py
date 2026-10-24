# -*- coding: utf-8 -*-
"""Verify deck.json i18n against EN/FR extracts: texts + numeric axes."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(r"d:\Projects\Россия - Африка\_deck_analysis")
DECK = Path(r"d:\Projects\Россия - Африка\block-library\src\data\deck.json")
OUT = ROOT / "_i18n_verify_report.txt"


def is_lstring(v):
    return isinstance(v, dict) and "ru" in v and set(v.keys()) <= {"ru", "en", "fr"}


def pick(v, lang):
    if is_lstring(v):
        return v.get(lang) if v.get(lang) is not None else v.get("ru")
    return v


def walk_strings(obj, path, lang, acc):
    if is_lstring(obj):
        acc.append((path, pick(obj, lang)))
        return
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in {
                "color",
                "fill",
                "barColor",
                "highlightColor",
                "commentColor",
                "africaColor",
                "medianColor",
                "pavedColor",
                "unpavedColor",
                "labelColor",
                "src",
                "theme",
                "key",
                "id",
                "type",
                "flag",
                "slideName",
                "nameEn",
                "nameFr",
            }:
                continue
            walk_strings(v, f"{path}.{k}", lang, acc)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            walk_strings(v, f"{path}[{i}]", lang, acc)
    elif isinstance(obj, str):
        acc.append((path, obj))


def walk_numbers(obj, path, acc):
    if is_lstring(obj):
        return
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in {"x", "y", "w", "h", "sizePt", "xMax", "yMax", "ageMax", "labelX", "labelY", "rankX", "rankY", "yearX", "yearY", "benchX", "benchY", "benchLabelX", "benchLabelY", "titleX", "titleY", "sourceX", "sourceY", "titleSize", "labelSizePt"}:
                # geometry — compare separately if needed; skip for content numbers
                if k in {"xMax", "yMax", "ageMax"}:
                    acc.append((f"{path}.{k}", v))
                continue
            if k.endswith("Color") or k in {"color", "fill", "src", "theme", "key"}:
                continue
            walk_numbers(v, f"{path}.{k}", acc)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            walk_numbers(v, f"{path}[{i}]", acc)
    elif isinstance(obj, (int, float)) and not isinstance(obj, bool):
        acc.append((path, obj))


def norm_num(v):
    if isinstance(v, float):
        return round(v, 6)
    return v


def main():
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    en = json.loads((ROOT / "deck_en.json").read_text(encoding="utf-8"))
    fr = json.loads((ROOT / "deck_fr.json").read_text(encoding="utf-8"))
    ru = json.loads((ROOT / "deck_ru_fresh.json").read_text(encoding="utf-8"))
    en_by = {c["id"]: c for c in en["countries"]}
    fr_by = {c["id"]: c for c in fr["countries"]}
    ru_by = {c["id"]: c for c in ru["countries"]}

    lines = []
    text_mismatches = 0
    num_mismatches = 0
    missing = 0

    for c in deck["countries"]:
        cid = c["id"]
        for lang, src_by in (("en", en_by), ("fr", fr_by), ("ru", ru_by)):
            src = src_by.get(cid)
            if not src:
                lines.append(f"MISSING {lang} {cid}")
                missing += 1
                continue

            # chrome
            got_title = pick(c["chrome"]["title"]["text"], lang)
            exp_title = src["chrome"]["title"]["text"]
            if got_title != exp_title:
                lines.append(f"TITLE {cid}/{lang}: got={got_title!r} exp={exp_title!r}")
                text_mismatches += 1

            got_dirs = {d["theme"]: pick(d["text"], lang) for d in c["chrome"]["directions"]}
            exp_dirs = {d["theme"]: d["text"] for d in src["chrome"]["directions"]}
            for theme, exp in exp_dirs.items():
                got = got_dirs.get(theme)
                if got != exp:
                    lines.append(f"DIR {cid}/{lang}/{theme}: got={got!r} exp={exp!r}")
                    text_mismatches += 1

            # blocks by type+pos
            def bkey(b):
                return (b["type"], round(b["x"], 2), round(b["y"], 2))

            src_blocks = {bkey(b): b for b in src["blocks"]}
            for b in c["blocks"]:
                sb = src_blocks.get(bkey(b))
                if not sb:
                    # unique type fallback
                    hits = [x for x in src["blocks"] if x["type"] == b["type"]]
                    sb = hits[0] if len(hits) == 1 else None
                if not sb:
                    lines.append(f"BLOCK missing in {lang}: {cid} {b['type']} @{b['x']},{b['y']}")
                    missing += 1
                    continue

                # strings
                got_s, exp_s = [], []
                walk_strings(b["props"], f"{cid}.{b['type']}", lang, got_s)
                walk_strings(sb["props"], f"{cid}.{b['type']}", "ru" if lang == "ru" else lang, exp_s)
                # For src extract, strings are plain — walk_strings with lang still works for plain
                exp_map = dict(exp_s)
                for path, got in got_s:
                    exp = exp_map.get(path)
                    if exp is None:
                        continue
                    if got != exp:
                        # allow src plain path resolution: re-get from raw by picking only if LString
                        lines.append(f"TEXT {lang} {path}: got={got!r} exp={exp!r}")
                        text_mismatches += 1

                # numbers vs RU base and vs lang extract
                got_n, exp_n, ru_n = [], [], []
                walk_numbers(b["props"], f"{cid}.{b['type']}", got_n)
                walk_numbers(sb["props"], f"{cid}.{b['type']}", exp_n)
                rb = None
                ru_c = ru_by.get(cid)
                if ru_c:
                    for x in ru_c["blocks"]:
                        if bkey(x) == bkey(b) or (x["type"] == b["type"] and abs(x["x"] - b["x"]) < 0.05):
                            rb = x
                            break
                if rb:
                    walk_numbers(rb["props"], f"{cid}.{b['type']}", ru_n)
                exp_nmap = {p: norm_num(v) for p, v in exp_n}
                ru_nmap = {p: norm_num(v) for p, v in ru_n}
                for path, got in got_n:
                    g = norm_num(got)
                    # deck numbers should match RU (source of truth) and EN/FR extracts
                    if path in ru_nmap and g != ru_nmap[path]:
                        lines.append(f"NUM vs RU {path}: deck={g!r} ru={ru_nmap[path]!r}")
                        num_mismatches += 1
                    if path in exp_nmap and g != exp_nmap[path]:
                        # tick lists / axes must match across langs
                        if any(
                            k in path
                            for k in (
                                "xTicks",
                                "yTicks",
                                "ageTicks",
                                "xMax",
                                "yMax",
                                "ageMax",
                                "countryTotal",
                                "africaTotal",
                                "value",
                                "shares",
                                "paved",
                                "unpaved",
                                "consumption",
                                "processing",
                                "export",
                                "under15",
                                "mid",
                                "over60",
                                "medianAge",
                            )
                        ):
                            lines.append(
                                f"NUM vs {lang.upper()} {path}: deck={g!r} {lang}={exp_nmap[path]!r}"
                            )
                            num_mismatches += 1

    # axis spot checks
    lines.append("\n=== AXIS SPOT CHECKS (all langs same ticks) ===")
    for c in deck["countries"]:
        for b in c["blocks"]:
            p = b["props"]
            for key in ("xTicks", "yTicks", "ageTicks", "xMax", "yMax", "ageMax"):
                if key not in p:
                    continue
                # ensure not LString
                if is_lstring(p[key]):
                    lines.append(f"AXIS LSTRING? {c['id']}.{b['type']}.{key}")
                    num_mismatches += 1

    summary = (
        f"text_mismatches={text_mismatches} num_mismatches={num_mismatches} missing={missing} "
        f"detail_lines={len(lines)}"
    )
    lines.insert(0, summary)
    OUT.write_text("\n".join(lines[:5000]), encoding="utf-8")
    print(summary)
    print("wrote", OUT)
    # print first mismatches
    for line in lines[1:80]:
        print(line)


if __name__ == "__main__":
    main()
