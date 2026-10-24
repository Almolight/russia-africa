# -*- coding: utf-8 -*-
from pathlib import Path
import re

html = Path(r"d:\Projects\Россия - Африка\_deck_analysis\html_turbo\all.html").read_text(
    encoding="utf-8"
)
out = Path(r"d:\Projects\Россия - Африка\_deck_analysis\html_turbo\per_slide")
out.mkdir(parents=True, exist_ok=True)

head_m = re.search(r"(<head[\s\S]*?</head>)", html)
head = head_m.group(1) if head_m else "<head><meta charset='utf-8'></head>"

# Find all slide divs by unique width style
# pattern from turbo: <div class="slide" style="...width: 1280...
idxs = [m.start() for m in re.finditer(r'<div class="slide"', html)]
print("slide starts", len(idxs))
parts = []
for i, start in enumerate(idxs):
    end = idxs[i + 1] if i + 1 < len(idxs) else html.rfind("</body>")
    chunk = html[start:end]
    # trim trailing container closes - keep until we've closed the slide div
    # naive: find matching by counting - or cut at next slide
    parts.append(chunk)

countries = [
    "01_burundi",
    "02_gabon",
    "03_egypt",
    "04_zimbabwe",
    "05_kenya",
    "06_comoros",
    "07_mauritius",
    "08_malawi",
    "09_morocco",
    "10_rwanda",
    "11_seychelles",
    "12_sudan",
    "13_tanzania",
    "14_eq_guinea",
    "15_eritrea",
    "16_eswatini",
    "17_ethiopia",
    "18_rsa",
    "19_ssudan",
]

for i, part in enumerate(parts):
    # wrap slide content - part may include trailing junk; cut after first complete slide-shell if present
    name = countries[i] if i < len(countries) else f"{i+1:02d}"
    page = (
        "<!DOCTYPE html><html lang='ru'>"
        + head
        + '<body style="margin:0;background:#111;display:flex;justify-content:center;padding:12px;">'
        + '<div class="slide-shell">'
        + part
        + "</div></body></html>"
    )
    # If part already starts mid-structure, just use part inside body
    if part.strip().startswith('<div class="slide"'):
        page = (
            "<!DOCTYPE html><html lang='ru'>"
            + head
            + '<body style="margin:0;background:#111;display:flex;justify-content:center;padding:12px;">'
            + part
            + "</body></html>"
        )
    (out / f"{name}.html").write_text(page, encoding="utf-8")
print("wrote", len(parts))
