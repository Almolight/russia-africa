# -*- coding: utf-8 -*-
"""Merge RU/EN/FR country decks into localized string fields in deck.json.

Keeps RU deck layout/numbers as base. Overlays EN/FR string leaves as
{ru, en, fr} objects when translations differ (or always for chrome titles).
"""
from __future__ import annotations

import json
from pathlib import Path

from extract_deck import extract_deck

ROOT = Path(r"d:\Projects\Россия - Африка")
DECK_PATH = ROOT / "block-library" / "src" / "data" / "deck.json"
REPORT = ROOT / "_deck_analysis" / "_i18n_merge_report.txt"

# Keys that must stay scalar (ids, geometry helpers, colors, flags).
# NOTE: do NOT include generic "name" — crop/series/segment names are translated.
SKIP_KEYS = {
    "id",
    "theme",
    "key",
    "type",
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
    "flag",
    "slideName",
    "nameEn",
    "nameFr",
}

# Only skip these at the country root (not inside block props).
ROOT_SKIP = {"name", "nameEn", "nameFr", "id", "flag", "slideName"}


def is_numberish(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def is_lstring(v) -> bool:
    return (
        isinstance(v, dict)
        and "ru" in v
        and set(v.keys()) <= {"ru", "en", "fr"}
        and all(isinstance(v[k], str) for k in v)
    )


def as_plain(v):
    if is_lstring(v):
        return v.get("ru", "")
    return v


def merge_string(ru, en, fr):
    ru_s = "" if ru is None else (as_plain(ru) if isinstance(ru, (dict, str)) else str(ru))
    if not isinstance(ru_s, str):
        ru_s = str(ru_s)
    en_s = None if en is None else (as_plain(en) if isinstance(en, (dict, str)) else str(en))
    fr_s = None if fr is None else (as_plain(fr) if isinstance(fr, (dict, str)) else str(fr))
    if en_s is not None and not isinstance(en_s, str):
        en_s = str(en_s)
    if fr_s is not None and not isinstance(fr_s, str):
        fr_s = str(fr_s)
    if en_s is None and fr_s is None:
        return ru_s
    if en_s == ru_s and fr_s == ru_s:
        return ru_s
    out = {"ru": ru_s}
    if en_s is not None:
        out["en"] = en_s
    if fr_s is not None:
        out["fr"] = fr_s
    return out if len(out) > 1 else ru_s


def block_key(b: dict) -> tuple:
    return (b.get("type"), round(float(b.get("x", 0)), 2), round(float(b.get("y", 0)), 2))


def index_blocks(country: dict) -> dict:
    out = {}
    for b in country.get("blocks", []):
        out[block_key(b)] = b
    return out


def merge_values(ru, en, fr, key: str | None = None, path: str = ""):
    if key in SKIP_KEYS:
        return as_plain(ru) if ru is not None else ru

    if isinstance(ru, dict) and not is_lstring(ru):
        keys = set(ru.keys())
        if isinstance(en, dict) and not is_lstring(en):
            keys |= set(en.keys())
        if isinstance(fr, dict) and not is_lstring(fr):
            keys |= set(fr.keys())
        out = {}
        for k in ru.keys() if isinstance(ru, dict) else []:
            # preserve RU key order, then extras
            pass
        ordered = list(ru.keys())
        for k in keys:
            if k not in ordered:
                ordered.append(k)
        for k in ordered:
            rv = ru.get(k) if isinstance(ru, dict) else None
            ev = en.get(k) if isinstance(en, dict) else None
            fv = fr.get(k) if isinstance(fr, dict) else None
            if rv is None and ev is None and fv is None:
                continue
            if rv is None and (ev is not None or fv is not None):
                # don't invent RU structure from other langs for unknown keys
                # except series on agro
                if k == "series" and (ev or fv):
                    out[k] = merge_values(ev or fv, ev, fv, k, f"{path}.{k}")
                continue
            out[k] = merge_values(rv, ev, fv, k, f"{path}.{k}")
        return out

    if isinstance(ru, list):
        en_list = en if isinstance(en, list) else []
        fr_list = fr if isinstance(fr, list) else []
        n = len(ru)
        out = []
        for i in range(n):
            ev = en_list[i] if i < len(en_list) else None
            fv = fr_list[i] if i < len(fr_list) else None
            out.append(merge_values(ru[i], ev, fv, None, f"{path}[{i}]"))
        return out

    if isinstance(ru, str) or isinstance(en, str) or isinstance(fr, str):
        # numeric fields kept as RU numbers even if typed as str elsewhere
        if is_numberish(ru):
            return ru
        return merge_string(
            as_plain(ru) if ru is not None else "",
            as_plain(en) if en is not None else None,
            as_plain(fr) if fr is not None else None,
        )

    return ru


def unwrap_deck_strings(obj):
    """Collapse any prior LString / corrupted nested LString back to plain RU."""
    if is_lstring(obj):
        return obj.get("ru", "")
    if isinstance(obj, dict):
        # corrupted: ru value is a stringified dict
        if set(obj.keys()) <= {"ru", "en", "fr"} and isinstance(obj.get("ru"), str) and obj["ru"].startswith("{") and "'ru'" in obj["ru"]:
            try:
                # best effort: prefer en/fr if present as clean strings
                return obj.get("ru")
            except Exception:
                return obj.get("ru")
        return {k: unwrap_deck_strings(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [unwrap_deck_strings(v) for v in obj]
    return obj


def merge_country(ru_c, en_c, fr_c, report_lines):
    ru_c = unwrap_deck_strings(ru_c)
    # If chrome title was corrupted to dict-as-string, fix from country name
    if isinstance(ru_c.get("chrome", {}).get("title", {}).get("text"), str):
        t = ru_c["chrome"]["title"]["text"]
        if t.startswith("{") and "БУРУНДИ" in t or "'ru'" in t:
            ru_c["chrome"]["title"]["text"] = ru_c.get("name", "").upper()

    out = json.loads(json.dumps(ru_c))  # deep copy
    # chrome title + directions
    ru_chrome = ru_c.get("chrome", {})
    en_chrome = (en_c or {}).get("chrome", {})
    fr_chrome = (fr_c or {}).get("chrome", {})

    ru_title = ru_chrome.get("title", {})
    en_title = en_chrome.get("title", {})
    fr_title = fr_chrome.get("title", {})
    out["chrome"]["title"]["text"] = merge_string(
        ru_title.get("text", ""),
        en_title.get("text"),
        fr_title.get("text"),
    )

    ru_dirs = ru_chrome.get("directions", [])
    en_dirs = en_chrome.get("directions", [])
    fr_dirs = fr_chrome.get("directions", [])
    # match directions by theme id
    en_by_theme = {d.get("theme"): d for d in en_dirs}
    fr_by_theme = {d.get("theme"): d for d in fr_dirs}
    new_dirs = []
    for d in ru_dirs:
        nd = dict(d)
        theme = d.get("theme")
        nd["text"] = merge_string(
            d.get("text", ""),
            (en_by_theme.get(theme) or {}).get("text"),
            (fr_by_theme.get(theme) or {}).get("text"),
        )
        new_dirs.append(nd)
    out["chrome"]["directions"] = new_dirs

    en_blocks = index_blocks(en_c or {})
    fr_blocks = index_blocks(fr_c or {})
    merged_blocks = []
    for b in ru_c.get("blocks", []):
        key = block_key(b)
        eb = en_blocks.get(key)
        fb = fr_blocks.get(key)
        if eb is None or fb is None:
            # try type-only nearest match if unique
            def by_type(blocks, t):
                hits = [x for x in blocks if x.get("type") == t]
                return hits[0] if len(hits) == 1 else None

            if eb is None:
                eb = by_type((en_c or {}).get("blocks", []), b.get("type"))
            if fb is None:
                fb = by_type((fr_c or {}).get("blocks", []), b.get("type"))
            if eb is None or fb is None:
                report_lines.append(
                    f"  ! {ru_c['id']} block {b.get('type')} @ {b.get('x')},{b.get('y')} "
                    f"missing en={eb is None} fr={fb is None}"
                )
        nb = dict(b)
        nb["props"] = merge_values(
            b.get("props", {}),
            (eb or {}).get("props", {}) if eb else {},
            (fb or {}).get("props", {}) if fb else {},
            None,
            f"{ru_c['id']}.{b.get('type')}",
        )
        merged_blocks.append(nb)
    out["blocks"] = merged_blocks
    return out


def count_lstrings(obj, acc=None):
    if acc is None:
        acc = {"lstring": 0, "plain_str": 0}
    if is_lstring(obj):
        acc["lstring"] += 1
        return acc
    if isinstance(obj, dict):
        for v in obj.values():
            count_lstrings(v, acc)
    elif isinstance(obj, list):
        for v in obj:
            count_lstrings(v, acc)
    elif isinstance(obj, str):
        acc["plain_str"] += 1
    return acc


def main():
    report = []
    report.append("Extracting EN…")
    print("Extracting EN…")
    deck_en = extract_deck("en")
    report.append("Extracting FR…")
    print("Extracting FR…")
    deck_fr = extract_deck("fr")

    # Base = fresh RU extract (clean scalars). Hand-tuned layout lives in extract; avoid re-merging polluted LStrings.
    print("Extracting RU base…")
    deck_ru = extract_deck(
        "ru",
        out=ROOT / "_deck_analysis" / "deck_ru_fresh.json",
        report=ROOT / "_deck_analysis" / "_extract_report_ru_fresh.txt",
    )

    en_by_id = {c["id"]: c for c in deck_en["countries"]}
    fr_by_id = {c["id"]: c for c in deck_fr["countries"]}

    merged_countries = []
    for c in deck_ru["countries"]:
        cid = c["id"]
        report.append(f"merge {cid}")
        if cid not in en_by_id:
            report.append(f"  ! missing EN country {cid}")
        if cid not in fr_by_id:
            report.append(f"  ! missing FR country {cid}")
        merged_countries.append(
            merge_country(c, en_by_id.get(cid), fr_by_id.get(cid), report)
        )

    deck_ru["countries"] = merged_countries
    DECK_PATH.write_text(json.dumps(deck_ru, ensure_ascii=False, indent=2), encoding="utf-8")
    stats = count_lstrings(deck_ru)
    report.append(f"wrote {DECK_PATH}")
    report.append(f"localized strings: {stats['lstring']}, plain strings left: {stats['plain_str']}")
    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report[-40:]))


if __name__ == "__main__":
    main()
