# -*- coding: utf-8 -*-
"""Wrap simple JSX text children {foo} with <TextSwap text={foo} /> in card blocks."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(r"d:\Projects\Россия - Африка\block-library\src")

# Identifiers that are copy/labels (not chart geometry / keys / colors)
NAMES = {
    "title",
    "subtitle",
    "headline",
    "caption",
    "info",
    "source",
    "note",
    "label",
    "generationTitle",
    "enrollmentTitle",
    "placeLabel",
    "place1",
    "place2",
    "pavedName",
    "unpavedName",
    "medianName",
    "yUnit",
    "ageUnit",
    "totalLabel",
    "totalUnit",
    "totalValue",
    "africaLabel",
    "countryLabel",
    "sectionTitle",
    "leftSrc",
    "rightSrc",
    "comment",
    "benchmarkLabel",
    "rankLabel",
    "lead",
    "body",
    "sector",
    "text",
    "share",
}

# m.label, g.name, s.name, it.name, row.name, k.label, m.note, m.year, m.rank — prop access
PROP_ACCESS = re.compile(
    r"\{((?:[a-zA-Z_][\w]*\.)+(?:"
    + "|".join(sorted(NAMES | {"name", "year", "rank", "note", "benchmarkLabel", "label"}))
    + r"))\}"
)

SIMPLE = re.compile(r"\{(" + "|".join(sorted(NAMES)) + r")\}")

SKIP_FILES = {"ChromeCountry.tsx", "ChromeSidebar.tsx", "StubBlock.tsx"}

IMPORT_LINE = "import { TextSwap } from '../motion/TextSwap'\n"
IMPORT_LINE_SHARED = "import { TextSwap } from '../../motion/TextSwap'\n"


def wrap_file(path: Path) -> bool:
    raw = path.read_text(encoding="utf-8")
    if "TextSwap" in raw and "from '../motion/TextSwap'" in raw or "from '../../motion/TextSwap'" in raw:
        # still re-wrap if needed
        pass

    original = raw

    def repl_simple(m: re.Match) -> str:
        name = m.group(1)
        return f"<TextSwap text={{{name}}} />"

    def repl_prop(m: re.Match) -> str:
        expr = m.group(1)
        return f"<TextSwap text={{{expr}}} />"

    # Avoid replacing inside import/type lines by only touching after first export function
    # Safer: replace in whole file but not in comments with string '{title}'
    raw2 = SIMPLE.sub(repl_simple, raw)
    raw2 = PROP_ACCESS.sub(repl_prop, raw2)

    # Undo bad wraps: title={...} attributes accidentally — SIMPLE only matches {title} as whole JSX child
    # Undo TextSwap inside NumberPopIn value= 
    raw2 = re.sub(
        r'value=\{<TextSwap text=\{([^}]+)\} />\}',
        r"value={\1}",
        raw2,
    )
    raw2 = re.sub(
        r'title=\{<TextSwap text=\{([^}]+)\} />\}',
        r"title={\1}",
        raw2,
    )
    raw2 = re.sub(
        r'aria-label=\{<TextSwap text=\{([^}]+)\} />\}',
        r"aria-label={\1}",
        raw2,
    )

    if raw2 == original:
        return False

    if "TextSwap" not in original or "motion/TextSwap" not in original:
        # insert import after last import
        imp = IMPORT_LINE_SHARED if "shared" in path.parts else IMPORT_LINE
        # AltBlocks is under panel
        if path.parent.name == "panel":
            imp = "import { TextSwap } from '../motion/TextSwap'\n"
        lines = raw2.splitlines(keepends=True)
        last_import = 0
        for i, line in enumerate(lines):
            if line.startswith("import "):
                last_import = i
        lines.insert(last_import + 1, imp)
        raw2 = "".join(lines)

    path.write_text(raw2, encoding="utf-8")
    return True


def main():
    files = []
    files.extend((ROOT / "blocks").rglob("*.tsx"))
    files.append(ROOT / "panel" / "AltBlocks.tsx")
    files.append(ROOT / "panel" / "HomePage.tsx")
    n = 0
    for f in files:
        if f.name in SKIP_FILES:
            continue
        if wrap_file(f):
            print("patched", f.relative_to(ROOT))
            n += 1
    print("total", n)


if __name__ == "__main__":
    main()
