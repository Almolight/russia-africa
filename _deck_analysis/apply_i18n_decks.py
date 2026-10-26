# -*- coding: utf-8 -*-
"""Overlay EN/FR strings from 19+35 PPTX onto existing deck.json.

Keeps RU layout/geometry/numbers from current deck. Matches countries by title→id
(not slide order). Matches blocks by type + sorted index.
"""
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
from merge_i18n_deck import (  # noqa: E402
    merge_string,
    is_lstring,
    as_plain,
    unwrap_deck_strings,
)

DECK_PATH = ROOT / "block-library" / "src" / "data" / "deck.json"
REPORT = ROOT / "_deck_analysis" / "_i18n_apply_report.txt"
OUT_EN = ROOT / "_deck_analysis" / "deck_en.json"
OUT_FR = ROOT / "_deck_analysis" / "deck_fr.json"

FILES = {
    "en": [
        ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_англ.pptx",
        ROOT / "Готовы" / "Россия_Африка_карточки_35_стран_ПСР_англ_в3.pptx",
    ],
    "fr": [
        ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_фран.pptx",
        ROOT / "Готовы" / "Россия_Африка_карточки_35_стран_ПСР_фран_в3.pptx",
    ],
}

# Geometry / ids / colors — never take from EN/FR extracts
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
    "x",
    "y",
    "w",
    "h",
    "sizePt",
    "nativeW",
    "nativeH",
    "labelX",
    "labelY",
    "rankX",
    "rankY",
    "yearX",
    "yearY",
    "benchX",
    "benchY",
    "benchLabelX",
    "benchLabelY",
    "titleX",
    "titleY",
    "sourceX",
    "sourceY",
    "titleSize",
    "labelSizePt",
    "xMax",
    "yMax",
    "ageMax",
    "role",
    "bold",
}


def extract_lang(lang: str, lines: list[str]) -> dict[str, dict]:
    ed.COUNTRIES[:] = list(CATALOG)
    by_id: dict[str, dict] = {}
    for path in FILES[lang]:
        prs = Presentation(str(path))
        lines.append(f"==== {lang} {path.name} slides={len(prs.slides)} ====")
        for i, slide in enumerate(prs.slides):
            title = ed.slide_country_title(slide)
            meta = ed.country_meta_by_title(title)
            if meta is None:
                lines.append(f"{i+1:02d} UNMATCHED {title!r}")
                continue
            warnings: list[str] = []
            built = ed.build_slide(slide, meta, warnings)
            cid = meta[0]
            if cid in by_id:
                lines.append(f"{i+1:02d} DUPLICATE {cid} (overwrite)")
            by_id[cid] = built
            kinds = ", ".join(b["type"] for b in built["blocks"])
            lines.append(f"{i+1:02d} {cid} {kinds}")
            for w in warnings:
                lines.append(f"    ! {w}")
    missing = [m[0] for m in CATALOG if m[0] not in by_id]
    lines.append(f"{lang} MISSING " + (", ".join(missing) if missing else "—"))
    lines.append(f"{lang} extracted {len(by_id)}")
    return by_id


def pick_lang(v, lang: str):
    """Plain string from extract leaf; if extract accidentally has LString, take lang key."""
    if v is None:
        return None
    if is_lstring(v):
        return v.get(lang) or v.get("ru")
    if isinstance(v, str):
        return v
    return None


def overlay_values(base, en, fr, key: str | None = None):
    """Keep base structure/numbers; overlay EN/FR string leaves."""
    if key in SKIP_KEYS:
        return base

    if is_lstring(base) or isinstance(base, str):
        ru = as_plain(base) if base is not None else ""
        en_s = pick_lang(en, "en")
        fr_s = pick_lang(fr, "fr")
        # Empty extract must not wipe a real RU string
        if isinstance(en_s, str) and not en_s.strip() and str(ru).strip():
            en_s = None
        if isinstance(fr_s, str) and not fr_s.strip() and str(ru).strip():
            fr_s = None
        # Prefer existing LString en/fr if extract missed this leaf
        if en_s is None and is_lstring(base):
            en_s = base.get("en")
        if fr_s is None and is_lstring(base):
            fr_s = base.get("fr")
        return merge_string(ru, en_s, fr_s)

    if isinstance(base, dict):
        en_d = en if isinstance(en, dict) and not is_lstring(en) else {}
        fr_d = fr if isinstance(fr, dict) and not is_lstring(fr) else {}
        out = {}
        for k, bv in base.items():
            out[k] = overlay_values(bv, en_d.get(k), fr_d.get(k), k)
        return out

    if isinstance(base, list):
        en_l = en if isinstance(en, list) else []
        fr_l = fr if isinstance(fr, list) else []
        # Position-match list items that carry x/y (digit notes, etc.)
        if base and isinstance(base[0], dict) and "x" in base[0] and "y" in base[0]:

            def nearest(pool, item, used):
                bx, by = float(item.get("x") or 0), float(item.get("y") or 0)
                best_i, best_d = None, 1e9
                for i, other in enumerate(pool):
                    if i in used or not isinstance(other, dict):
                        continue
                    dx = float(other.get("x") or 0) - bx
                    dy = float(other.get("y") or 0) - by
                    d = dx * dx + dy * dy
                    if d < best_d:
                        best_i, best_d = i, d
                if best_i is None or best_d > 0.08:  # ~0.28" tolerance²
                    return None
                used.add(best_i)
                return pool[best_i]

            used_en: set[int] = set()
            used_fr: set[int] = set()
            return [
                overlay_values(bv, nearest(en_l, bv, used_en), nearest(fr_l, bv, used_fr), None)
                for bv in base
            ]
        out = []
        for i, bv in enumerate(base):
            out.append(
                overlay_values(
                    bv,
                    en_l[i] if i < len(en_l) else None,
                    fr_l[i] if i < len(fr_l) else None,
                    None,
                )
            )
        return out

    # numbers / bools / None — keep base
    return base


def index_blocks_by_type(country: dict | None) -> dict[str, list]:
    groups: dict[str, list] = defaultdict(list)
    if not country:
        return groups
    for b in sorted(country.get("blocks") or [], key=lambda b: (b.get("y", 0), b.get("x", 0), b.get("type") or "")):
        groups[b.get("type")].append(b)
    return groups


def overlay_country(base_c: dict, en_c: dict | None, fr_c: dict | None, report: list[str]) -> dict:
    out = json.loads(json.dumps(base_c))  # deep copy
    cid = base_c["id"]

    # chrome title
    ru_title = (base_c.get("chrome") or {}).get("title", {}).get("text", "")
    en_title = ((en_c or {}).get("chrome") or {}).get("title", {}).get("text")
    fr_title = ((fr_c or {}).get("chrome") or {}).get("title", {}).get("text")
    out["chrome"]["title"]["text"] = merge_string(ru_title, en_title, fr_title)

    # directions by theme
    en_dirs = {d.get("theme"): d for d in ((en_c or {}).get("chrome") or {}).get("directions") or []}
    fr_dirs = {d.get("theme"): d for d in ((fr_c or {}).get("chrome") or {}).get("directions") or []}
    for d in out.get("chrome", {}).get("directions") or []:
        theme = d.get("theme")
        d["text"] = merge_string(
            d.get("text", ""),
            (en_dirs.get(theme) or {}).get("text"),
            (fr_dirs.get(theme) or {}).get("text"),
        )
        if theme and theme != "unknown":
            if theme not in en_dirs:
                report.append(f"  ! {cid} dir missing EN theme={theme}")
            if theme not in fr_dirs:
                report.append(f"  ! {cid} dir missing FR theme={theme}")

    en_groups = index_blocks_by_type(en_c)
    fr_groups = index_blocks_by_type(fr_c)
    counters: dict[str, int] = defaultdict(int)
    for b in sorted(out.get("blocks") or [], key=lambda b: (b.get("y", 0), b.get("x", 0), b.get("type") or "")):
        t = b.get("type")
        i = counters[t]
        counters[t] += 1
        eb = (en_groups.get(t) or [None] * (i + 1))[i] if i < len(en_groups.get(t) or []) else None
        fb = (fr_groups.get(t) or [None] * (i + 1))[i] if i < len(fr_groups.get(t) or []) else None
        if eb is None or fb is None:
            report.append(
                f"  ! {cid} block {t}[{i}] missing en={eb is None} fr={fb is None}"
            )
        b["props"] = overlay_values(
            b.get("props") or {},
            (eb or {}).get("props") if eb else {},
            (fb or {}).get("props") if fb else {},
            None,
        )

    return out


def count_coverage(obj, acc=None):
    if acc is None:
        acc = {"ls": 0, "plain": 0, "ru_only_ls": 0}
    if is_lstring(obj):
        acc["ls"] += 1
        if "en" not in obj or "fr" not in obj:
            acc["ru_only_ls"] += 1
        return acc
    if isinstance(obj, dict):
        for v in obj.values():
            count_coverage(v, acc)
    elif isinstance(obj, list):
        for v in obj:
            count_coverage(v, acc)
    elif isinstance(obj, str):
        acc["plain"] += 1
    return acc


def cyrillic_ratio(s: str) -> float:
    if not s:
        return 0.0
    cyr = sum(1 for ch in s if "\u0400" <= ch <= "\u04FF")
    letters = sum(1 for ch in s if ch.isalpha())
    return cyr / letters if letters else 0.0


def main():
    lines: list[str] = []
    print("Extracting EN…")
    en_by = extract_lang("en", lines)
    print("Extracting FR…")
    fr_by = extract_lang("fr", lines)

    deck_en = {
        "slide": {"wIn": 13.3333, "hIn": 7.5, "ppi": 192},
        "themes": [],
        "countries": [en_by[m[0]] for m in CATALOG if m[0] in en_by],
    }
    deck_fr = {
        "slide": {"wIn": 13.3333, "hIn": 7.5, "ppi": 192},
        "themes": [],
        "countries": [fr_by[m[0]] for m in CATALOG if m[0] in fr_by],
    }
    OUT_EN.write_text(json.dumps(deck_en, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_FR.write_text(json.dumps(deck_fr, ensure_ascii=False, indent=2), encoding="utf-8")
    lines.append(f"wrote {OUT_EN.name} ({len(deck_en['countries'])})")
    lines.append(f"wrote {OUT_FR.name} ({len(deck_fr['countries'])})")

    deck = json.loads(DECK_PATH.read_text(encoding="utf-8"))
    # Collapse prior LStrings to RU so a full re-apply cannot keep stale EN/FR.
    deck = unwrap_deck_strings(deck)
    before = count_coverage(deck)
    lines.append(f"before ls={before['ls']} plain={before['plain']}")

    new_countries = []
    for c in deck["countries"]:
        cid = c["id"]
        lines.append(f"overlay {cid}")
        if cid not in en_by:
            lines.append(f"  ! missing EN country")
        if cid not in fr_by:
            lines.append(f"  ! missing FR country")
        new_countries.append(overlay_country(c, en_by.get(cid), fr_by.get(cid), lines))
    deck["countries"] = new_countries

    after = count_coverage(deck)
    lines.append(f"after ls={after['ls']} plain={after['plain']}")

    # Spot-check: EN/FR leaves that still look heavily Cyrillic (likely untranslated)
    bad = []
    for c in deck["countries"]:
        cid = c["id"]

        def walk(obj, path):
            if is_lstring(obj):
                for lang in ("en", "fr"):
                    val = obj.get(lang) or ""
                    if isinstance(val, str) and cyrillic_ratio(val) > 0.4 and len(val) > 3:
                        bad.append(f"{cid}{path}.{lang}={val[:60]!r}")
                return
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if k in SKIP_KEYS:
                        continue
                    walk(v, f"{path}.{k}")
            elif isinstance(obj, list):
                for i, v in enumerate(obj):
                    walk(v, f"{path}[{i}]")

        walk(c.get("chrome", {}).get("title"), ".title")
        for d in c.get("chrome", {}).get("directions") or []:
            walk(d.get("text"), f".dir.{d.get('theme')}")
        for b in c.get("blocks") or []:
            walk(b.get("props"), f".{b.get('type')}")

    lines.append(f"cyrillic-looking EN/FR leaves: {len(bad)}")
    for row in bad[:80]:
        lines.append(f"  CYR {row}")
    if len(bad) > 80:
        lines.append(f"  … +{len(bad) - 80}")

    DECK_PATH.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    lines.append(f"wrote {DECK_PATH}")
    REPORT.write_text("\n".join(lines), encoding="utf-8")
    print(f"EN={len(en_by)} FR={len(fr_by)} countries={len(deck['countries'])}")
    print(f"ls {before['ls']} -> {after['ls']}; plain {before['plain']} -> {after['plain']}")
    print(f"cyrillic-looking EN/FR: {len(bad)}")
    print("report", REPORT)


if __name__ == "__main__":
    main()
