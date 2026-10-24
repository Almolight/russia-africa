# -*- coding: utf-8 -*-
"""Localize plain '2024 г.' energy access years from EN/FR PPTX TextBox 3588."""
from __future__ import annotations

import json
import re
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

ROOT = Path(r"d:\Projects\Россия - Африка")
DECK = ROOT / "block-library" / "src" / "data" / "deck.json"
PPTX = {
    "en": ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_англ.pptx",
    "fr": ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_фран.pptx",
}

# same aliases as extract_deck.country_meta_by_title
ALIASES = {
    "BURUNDI": "burundi",
    "GABON": "gabon",
    "EGYPT": "egypt",
    "EGYPTE": "egypt",
    "ZIMBABWE": "zimbabwe",
    "KENYA": "kenya",
    "COMOROS": "comoros",
    "COMORES": "comoros",
    "MAURITIUS": "mauritius",
    "MAURICE": "mauritius",
    "MALAWI": "malawi",
    "MOROCCO": "morocco",
    "MAROC": "morocco",
    "RWANDA": "rwanda",
    "SEYCHELLES": "seychelles",
    "SUDAN": "sudan",
    "SOUDAN": "sudan",
    "TANZANIA": "tanzania",
    "TANZANIE": "tanzania",
    "EQUATORIAL GUINEA": "eq-guinea",
    "GUINEE EQUATORIALE": "eq-guinea",
    "ERITREA": "eritrea",
    "ERYTHREE": "eritrea",
    "ESWATINI": "eswatini",
    "ETHIOPIA": "ethiopia",
    "ETHIOPIE": "ethiopia",
    "SOUTH AFRICA": "south-africa",
    "AFRIQUE DU SUD": "south-africa",
    "SOUTH SUDAN": "south-sudan",
    "SOUDAN DU SUD": "south-sudan",
}


def norm(t: str) -> str:
    t = t.replace("\u00a0", " ").strip().upper()
    for a, b in (("É", "E"), ("È", "E"), ("Ê", "E"), ("À", "A"), ("Ô", "O"), ("Î", "I"), ("Ç", "C")):
        t = t.replace(a, b)
    return " ".join(t.split())


def find_access_year(slide) -> str | None:
    year_box = None
    access_y = None

    def walk(shapes):
        nonlocal year_box, access_y
        for sh in shapes:
            nm = getattr(sh, "name", "") or ""
            if sh.has_text_frame:
                t = (sh.text_frame.text or "").strip()
                if nm == "el_access":
                    access_y = (sh.top or 0) / 914400
                if nm == "TextBox 3588" or (
                    re.fullmatch(r"20\d\d(\s*г\.?)?", t.replace("\u00a0", " ").strip())
                    and "Source" not in t
                    and "source" not in t.lower()
                ):
                    if nm == "TextBox 3588" or (
                        access_y is not None
                        and abs((sh.top or 0) / 914400 - access_y) < 0.35
                    ):
                        year_box = t
            if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                walk(sh.shapes)

    walk(slide.shapes)
    return year_box


def years_by_country(pptx_path: Path) -> dict[str, str]:
    prs = Presentation(str(pptx_path))
    out = {}
    for slide in prs.slides:
        title = ""
        for sh in slide.shapes:
            if (getattr(sh, "name", "") or "") == "country" and sh.has_text_frame:
                title = sh.text_frame.text.strip()
                break
        cid = ALIASES.get(norm(title))
        if not cid:
            continue
        y = find_access_year(slide)
        if y:
            out[cid] = y
    return out


def main():
    en = years_by_country(PPTX["en"])
    fr = years_by_country(PPTX["fr"])
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    n = 0
    for c in deck["countries"]:
        energy = next((b for b in c["blocks"] if b["type"] == "energy"), None)
        if not energy or not energy["props"].get("metrics"):
            continue
        m0 = energy["props"]["metrics"][0]
        ru = m0.get("year")
        if isinstance(ru, dict):
            ru_s = ru.get("ru", "")
        else:
            ru_s = ru or ""
        en_s = en.get(c["id"])
        fr_s = fr.get(c["id"])
        if not ru_s and not en_s and not fr_s:
            continue
        if en_s or fr_s:
            m0["year"] = {
                "ru": ru_s or (en_s or fr_s or ""),
                "en": en_s or re.sub(r"\s*г\.?\s*$", "", ru_s).strip() or ru_s,
                "fr": fr_s or re.sub(r"\s*г\.?\s*$", "", ru_s).strip() or ru_s,
            }
            n += 1
            print(c["id"], m0["year"])
    DECK.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"updated {n} countries")


if __name__ == "__main__":
    main()
