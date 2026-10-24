# -*- coding: utf-8 -*-
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(r"d:\Projects\Россия - Африка\block-library\src")

def fix(text: str) -> str:
    # key=<TextSwap text={expr} />
    text = re.sub(
        r"key=<TextSwap text=\{([^}]+)\} />",
        r"key={\1}",
        text,
    )
    # aria-label=<TextSwap ... />
    text = re.sub(
        r"aria-label=<TextSwap text=\{([^}]+)\} />",
        r"aria-label={\1}",
        text,
    )
    # value=<TextSwap ... />  (NumberPopIn etc.)
    text = re.sub(
        r"value=<TextSwap text=\{([^}]+)\} />",
        r"value={\1}",
        text,
    )
    # nameKey / dataKey accidental
    text = re.sub(
        r"(nameKey|dataKey)=<TextSwap text=\{([^}]+)\} />",
        r"\1={\2}",
        text,
    )
    # label=<TextSwap  (recharts)
    text = re.sub(
        r"\blabel=<TextSwap text=\{([^}]+)\} />",
        r"label={\1}",
        text,
    )
    # Broken template: `$<TextSwap text={expr} />`
    text = re.sub(
        r"\$<TextSwap text=\{([^}]+)\} />",
        r"${\1}",
        text,
    )
    # title={`...<TextSwap...`} already partially fixed by $ pattern
    # fill / stroke shouldn't have TextSwap
    text = re.sub(
        r"(fill|stroke)=<TextSwap text=\{([^}]+)\} />",
        r"\1={\2}",
        text,
    )
    return text

n = 0
for path in list(ROOT.rglob("*.tsx")):
    raw = path.read_text(encoding="utf-8")
    if "TextSwap" not in raw:
        continue
    out = fix(raw)
    if out != raw:
        path.write_text(out, encoding="utf-8")
        print("fixed", path.relative_to(ROOT))
        n += 1
print("done", n)
