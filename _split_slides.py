# -*- coding: utf-8 -*-
from pathlib import Path
import re

html_path = Path(r"d:\Projects\Россия - Африка\_deck_analysis\html_turbo\all.html")
out = Path(r"d:\Projects\Россия - Африка\_deck_analysis\html_turbo\per_slide")
out.mkdir(parents=True, exist_ok=True)
html = html_path.read_text(encoding="utf-8")

# Extract head styles
head_m = re.search(r"(<head[\s\S]*?</head>)", html)
head = head_m.group(1) if head_m else "<head></head>"

# Each slide is in .slide-shell > .slide
shells = re.findall(
    r'(<div class="slide-shell"[\s\S]*?)(?=<div class="slide-shell"|</div>\s*</body>)',
    html,
)
print("shells", len(shells))
if len(shells) < 19:
    # fallback: count .slide opening tags with width
    slides = re.findall(
        r'(<div class="slide"[^>]*>[\s\S]*?</div>)\s*(?=<div class="slide"|</div>\s*</div>\s*</body>)',
        html,
    )
    print("fallback slides", len(slides))
    shells = [
        f'<div class="slide-shell">{s}</div>' for s in slides
    ]

countries = [
    "01_бурунди",
    "02_габон",
    "03_египет",
    "04_зимбабве",
    "05_кения",
    "06_коморы",
    "07_маврикий",
    "08_малави",
    "09_марокко",
    "10_руанда",
    "11_сейшелы",
    "12_судан",
    "13_танзания",
    "14_экваториальная_гвинея",
    "15_эритрея",
    "16_эсватини",
    "17_эфиопия",
    "18_юар",
    "19_южный_судан",
]

for i, shell in enumerate(shells[:19]):
    name = countries[i] if i < len(countries) else f"{i+1:02d}"
    page = f"""<!DOCTYPE html>
<html lang="ru">{head}
<body style="margin:0;background:#1a1a1a;display:flex;justify-content:center;padding:16px;">
{shell}
</body></html>
"""
    (out / f"{name}.html").write_text(page, encoding="utf-8")
    print("wrote", name)
