# -*- coding: utf-8 -*-
from __future__ import annotations

import json
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

ROOT = Path(r"d:\Projects\Россия - Африка")
DECK = ROOT / "block-library" / "src" / "data" / "deck.json"
PPTX = {
    "en": ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_англ.pptx",
    "fr": ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_фран.pptx",
    "ru": ROOT / "Готовы" / "Россия_Африка_карточки_19_стран_ПСР_рус.pptx",
}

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
    "БУРУНДИ": "burundi",
    "ГАБОН": "gabon",
    "ЕГИПЕТ": "egypt",
    "ЗИМБАБВЕ": "zimbabwe",
    "КЕНИЯ": "kenya",
    "КОМОРЫ": "comoros",
    "МАВРИКИЙ": "mauritius",
    "МАЛАВИ": "malawi",
    "МАРОККО": "morocco",
    "РУАНДА": "rwanda",
    "СЕЙШЕЛЫ": "seychelles",
    "СУДАН": "sudan",
    "ТАНЗАНИЯ": "tanzania",
    "ЭКВАТОРИАЛЬНАЯ ГВИНЕЯ": "eq-guinea",
    "ЭРИТРЕЯ": "eritrea",
    "ЭСВАТИНИ": "eswatini",
    "ЭФИОПИЯ": "ethiopia",
    "ЮАР": "south-africa",
    "ЮЖНЫЙ СУДАН": "south-sudan",
}


def norm(t: str) -> str:
    t = t.replace("\u00a0", " ").strip().upper()
    for a, b in (("É", "E"), ("È", "E"), ("Ё", "Е")):
        t = t.replace(a, b)
    return " ".join(t.split())


def titles(pptx: Path) -> dict[str, str]:
    prs = Presentation(str(pptx))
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

        def walk(shapes):
            for sh in shapes:
                nm = getattr(sh, "name", "") or ""
                if sh.has_text_frame:
                    t = (sh.text_frame.text or "").strip()
                    # TextBox 3587 in burundi sample
                    low = t.lower()
                    if t and (
                        "валовой коэффициент" in low
                        or "gross enrolment" in low
                        or "gross enrollment" in low
                        or "taux brut" in low
                    ):
                        out[cid] = t
                        return True
                if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                    if walk(sh.shapes):
                        return True
            return False

        walk(slide.shapes)
    return out


def main():
    by = {lang: titles(p) for lang, p in PPTX.items()}
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    n = 0
    for c in deck["countries"]:
        edu = next((b for b in c["blocks"] if b["type"] == "edu"), None)
        if not edu:
            continue
        ru = by["ru"].get(c["id"]) or (
            edu["props"].get("enrollmentTitle")
            if isinstance(edu["props"].get("enrollmentTitle"), str)
            else (edu["props"].get("enrollmentTitle") or {}).get("ru")
        )
        en = by["en"].get(c["id"])
        fr = by["fr"].get(c["id"])
        if ru or en or fr:
            edu["props"]["enrollmentTitle"] = {
                "ru": ru or "Валовой коэффициент охвата:",
                "en": en or "Gross enrolment ratio:",
                "fr": fr or "Taux brut de scolarisation :",
            }
            n += 1
            print(c["id"], edu["props"]["enrollmentTitle"])
    DECK.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print("updated", n)


if __name__ == "__main__":
    main()
