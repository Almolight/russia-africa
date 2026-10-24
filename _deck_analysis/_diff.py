# -*- coding: utf-8 -*-
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import numpy as np

pairs = [
    ("00.png", "00_burundi.png"),
    ("01.png", "01_gabon.png"),
    ("02.png", "02_egypt.png"),
    ("09.png", "09_rwanda.png"),
    ("13.png", "13_eq.png"),
    ("16.png", "16_ethiopia.png"),
]
pdf_dir = Path(r"d:\Projects\Россия - Африка\_deck_analysis\shots\pdf")
app_dir = Path(r"d:\Projects\Россия - Африка\_deck_analysis\shots\app_full")
out = Path(r"d:\Projects\Россия - Африка\_deck_analysis\shots\diff")
out.mkdir(parents=True, exist_ok=True)

for a, b in pairs:
    pa = Image.open(pdf_dir / a).convert("RGB")
    pb = Image.open(app_dir / b).convert("RGB")
    if pa.size != pb.size:
        print(a, "size", pa.size, pb.size)
        pb = pb.resize(pa.size, Image.Resampling.LANCZOS)
    # ignore top chrome of app? app_full is stage only - good
    diff = ImageChops.difference(pa, pb)
    arr = np.asarray(diff).astype(np.float32)
    mean = arr.mean()
    # amplify for visibility
    amp = Image.fromarray(np.clip(arr * 4, 0, 255).astype(np.uint8))
    amp.save(out / f"diff_{a}")
    # mask where diff > 30
    mask = (arr.max(axis=2) > 40).mean() * 100
    print(f"{a}: meanΔ={mean:.2f}  pct>{40}={mask:.1f}%")
