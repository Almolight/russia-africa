# -*- coding: utf-8 -*-
"""Fix tourism KPI0 EN/FR labels + Mauritius pop yTicks."""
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


def is_gdp_label(text: str) -> bool:
    low = text.lower()
    return (
        "вклад туризма в ввп" in low
        or "contribution to gdp" in low
        or ("tourism" in low and "gdp" in low)
        or ("tourisme" in low and "pib" in low)
    ) and "emplo" not in low and "занят" not in low


def gdp_labels(pptx: Path) -> dict[str, str]:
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
                if sh.has_text_frame:
                    t = (sh.text_frame.text or "").strip()
                    if t and is_gdp_label(t):
                        out[cid] = t
                        return True
                if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
                    if walk(sh.shapes):
                        return True
            return False

        walk(slide.shapes)
    return out


def main():
    en = gdp_labels(PPTX["en"])
    fr = gdp_labels(PPTX["fr"])
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    n = 0
    for c in deck["countries"]:
        tour = next((b for b in c["blocks"] if b["type"] == "tourism"), None)
        if tour and tour["props"].get("kpis"):
            k0 = tour["props"]["kpis"][0]
            label = k0.get("label")
            ru = label.get("ru") if isinstance(label, dict) else (label or "")
            en_s = en.get(c["id"], "")
            fr_s = fr.get(c["id"], "")
            if en_s or fr_s:
                k0["label"] = {
                    "ru": ru or "Прямой вклад туризма в ВВП, % ВВП",
                    "en": en_s or (label.get("en") if isinstance(label, dict) else "") or "",
                    "fr": fr_s or (label.get("fr") if isinstance(label, dict) else "") or "",
                }
                n += 1
                print("tourism kpi0", c["id"], k0["label"])

        pop = next((b for b in c["blocks"] if b["type"] == "pop"), None)
        if pop:
            ticks = pop["props"].get("yTicks")
            ymax = pop["props"].get("yMax")
            if isinstance(ticks, list) and len(ticks) != len(set(ticks)):
                if isinstance(ymax, (int, float)) and ymax <= 5:
                    pop["props"]["yTicks"] = list(range(0, int(ymax) + 1))
                    print("pop ticks", c["id"], ticks, "->", pop["props"]["yTicks"])

    DECK.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print("tourism labels updated", n)


if __name__ == "__main__":
    main()
