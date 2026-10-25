# -*- coding: utf-8 -*-
"""Extract country slides from Готовы/<Country>/ folders (RU/EN/FR) into deck.json.

Does not touch PPTX/PDF files in the root of Готовы — only subfolders.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from pptx import Presentation

ROOT = Path(r"d:\Projects\Россия - Африка")
GOTOVY = ROOT / "Готовы"
DECK_PATH = ROOT / "block-library" / "src" / "data" / "deck.json"
CATALOG_PATH = ROOT / "block-library" / "src" / "panel" / "countryCatalog.ts"
REPORT = ROOT / "_deck_analysis" / "_folder_extract_report.txt"
OUT_DIR = ROOT / "_deck_analysis" / "folder_extract"

sys.path.insert(0, str(ROOT / "_deck_analysis"))
from extract_deck import COUNTRIES, build_slide  # noqa: E402
from merge_i18n_deck import merge_country  # noqa: E402

# id, ru, en, fr, flag, folder name under Готовы
FOLDER_COUNTRIES = [
    ("algeria", "Алжир", "Algeria", "Algérie", "🇩🇿", "Алжир"),
    ("angola", "Ангола", "Angola", "Angola", "🇦🇴", "Ангола"),
    ("the-gambia", "Гамбия", "The Gambia", "Gambie", "🇬🇲", "Гамбия"),
    ("ghana", "Гана", "Ghana", "Ghana", "🇬🇭", "Гана"),
    ("guinea-bissau", "Гвинея-Бисау", "Guinea-Bissau", "Guinée-Bissau", "🇬🇼", "Гвинея-Биссау"),
    ("cote-d-ivoire", "Кот-д’Ивуар", "Côte d’Ivoire", "Côte d’Ivoire", "🇨🇮", "Кот-д'Ивуар"),
    ("lesotho", "Лесото", "Lesotho", "Lesotho", "🇱🇸", "Лесото"),
    ("liberia", "Либерия", "Liberia", "Libéria", "🇱🇷", "Либерия"),
    ("mauritania", "Мавритания", "Mauritania", "Mauritanie", "🇲🇷", "Мавритания"),
    ("mali", "Мали", "Mali", "Mali", "🇲🇱", "Мали"),
    ("senegal", "Сенегал", "Senegal", "Sénégal", "🇸🇳", "Сенегал"),
    ("tanzania", "Танзания", "Tanzania", "Tanzanie", "🇹🇿", "Танзания"),
    ("togo", "Того", "Togo", "Togo", "🇹🇬", "Того"),
    ("tunisia", "Тунис", "Tunisia", "Tunisie", "🇹🇳", "Тунис"),
    ("eswatini", "Эсватини", "Eswatini", "Eswatini", "🇸🇿", "Эсватини"),
]


def ensure_countries_registered():
    """Append folder countries into extract_deck.COUNTRIES if missing."""
    have = {m[0] for m in COUNTRIES}
    for row in FOLDER_COUNTRIES:
        meta = row[:5]
        if meta[0] not in have:
            COUNTRIES.append(meta)
            have.add(meta[0])


def pick_pptx(folder: Path) -> dict[str, Path]:
    files = list(folder.glob("*.pptx"))
    out: dict[str, Path] = {}
    for f in files:
        name = f.name
        low = name.lower()
        if "_en" in low or "slide_en" in low:
            out["en"] = f
        elif "_fr" in low or "slide_fr" in low:
            out["fr"] = f
        else:
            out["ru"] = f
    return out


def extract_one(pptx_path: Path, meta: tuple, warnings: list) -> dict:
    prs = Presentation(str(pptx_path))
    if not prs.slides:
        raise RuntimeError(f"no slides in {pptx_path}")
    return build_slide(prs.slides[0], meta, warnings)


def update_catalog_has_deck(themes_by_id: dict[str, list[str]]):
    """Patch countryCatalog.ts hasDeck + themes for extracted ids."""
    text = CATALOG_PATH.read_text(encoding="utf-8")
    start = text.index("export const COUNTRY_CATALOG")
    eq = text.index("=", start)
    bracket = text.index("[", eq)
    end_marker = "\n\nexport function catalogName"
    end = text.index(end_marker)
    arr_src = text[bracket:end].rstrip().rstrip(";")
    countries = json.loads(arr_src)
    for c in countries:
        cid = c["id"]
        if cid in themes_by_id:
            c["hasDeck"] = True
            c["themes"] = themes_by_id[cid]
    new_arr = json.dumps(countries, ensure_ascii=False, indent=2)
    new_text = text[:bracket] + new_arr + text[end:]
    CATALOG_PATH.write_text(new_text, encoding="utf-8")


def main():
    ensure_countries_registered()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    report: list[str] = []
    merged_by_id: dict[str, dict] = {}

    for cid, ru, en, fr, flag, folder_name in FOLDER_COUNTRIES:
        meta = (cid, ru, en, fr, flag)
        folder = GOTOVY / folder_name
        if not folder.is_dir():
            # try alternate apostrophe
            alts = list(GOTOVY.glob("Кот*"))
            if cid == "cote-d-ivoire" and alts:
                folder = alts[0]
            else:
                report.append(f"MISSING FOLDER {folder_name}")
                print("MISSING", folder_name)
                continue
        files = pick_pptx(folder)
        report.append(f"=== {cid} ({folder.name}) ===")
        print(f"\n=== {cid} ===")
        if set(files) != {"ru", "en", "fr"}:
            report.append(f"  ! files incomplete: {sorted(files)}")
            print("  incomplete", sorted(files))
            continue

        warn_ru: list[str] = []
        warn_en: list[str] = []
        warn_fr: list[str] = []
        try:
            ru_c = extract_one(files["ru"], meta, warn_ru)
            en_c = extract_one(files["en"], meta, warn_en)
            fr_c = extract_one(files["fr"], meta, warn_fr)
        except Exception as e:
            report.append(f"  EXC {type(e).__name__}: {e}")
            print("  EXC", e)
            continue

        for label, warns in (("ru", warn_ru), ("en", warn_en), ("fr", warn_fr)):
            for w in warns:
                report.append(f"  ! {label}: {w}")

        local_report: list[str] = []
        merged = merge_country(ru_c, en_c, fr_c, local_report)
        report.extend(local_report)
        kinds = ", ".join(b["type"] for b in merged.get("blocks", []))
        dirs = [d.get("theme") for d in merged.get("chrome", {}).get("directions", [])]
        report.append(f"  blocks: {kinds}")
        report.append(f"  dirs: {dirs}")
        print(f"  blocks: {kinds}")
        print(f"  dirs: {dirs}")

        (OUT_DIR / f"{cid}.json").write_text(
            json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        merged_by_id[cid] = merged

    # Merge into deck.json
    deck = json.loads(DECK_PATH.read_text(encoding="utf-8"))
    existing = {c["id"]: i for i, c in enumerate(deck["countries"])}
    added = 0
    replaced = 0
    for cid, country in merged_by_id.items():
        if cid in existing:
            deck["countries"][existing[cid]] = country
            replaced += 1
        else:
            deck["countries"].append(country)
            added += 1

    DECK_PATH.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    report.append(f"\ndeck: replaced={replaced} added={added} total={len(deck['countries'])}")
    report.append(f"wrote {DECK_PATH}")

    themes_by_id = {
        cid: [d["theme"] for d in c.get("chrome", {}).get("directions", []) if d.get("theme")]
        for cid, c in merged_by_id.items()
    }
    update_catalog_has_deck(themes_by_id)
    report.append(f"updated catalog {CATALOG_PATH}")

    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report[-30:]))
    print("report", REPORT)


if __name__ == "__main__":
    main()
