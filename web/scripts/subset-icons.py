"""Recorta la fuente Material Symbols a los íconos que usa la interfaz.

La fuente completa (app/fonts/material-symbols-rounded.woff2, ~366 KiB) trae
unos 4000 íconos; la web usa una veintena. Este script busca en components/,
lib/ y app/ los textos que coinciden con el nombre de un ícono de la fuente y
genera app/fonts/material-symbols-subset.woff2 solo con esos íconos.

Uso (desde web/, requiere fonttools y brotli):
    python scripts/subset-icons.py

Volver a ejecutarlo al añadir un ícono nuevo.
"""

import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "app" / "fonts" / "material-symbols-rounded.woff2"
TARGET = ROOT / "app" / "fonts" / "material-symbols-subset.woff2"

font = TTFont(SOURCE)

# Nombre escrito -> glifo, leído de las ligaduras de la fuente. Algunos nombres
# son alias (p. ej. emoji_events) y su glifo se llama distinto.
cmap = font.getBestCmap()
letter = {glyph: chr(code) for code, glyph in cmap.items()}
ligatures = {}
for lookup in font["GSUB"].table.LookupList.Lookup:
    for table in lookup.SubTable:
        table = getattr(table, "ExtSubTable", table)
        for first, items in getattr(table, "ligatures", {}).items():
            for item in items:
                parts = [first, *item.Component]
                if all(part in letter for part in parts):
                    ligatures["".join(letter[part] for part in parts)] = item.LigGlyph

words = set()
for folder in ("components", "lib", "app"):
    for path in (ROOT / folder).rglob("*"):
        if path.suffix in {".ts", ".tsx", ".css"}:
            words |= set(re.findall(r"\b[a-z][a-z0-9_]{2,}\b", path.read_text("utf8")))
names = sorted(words & ligatures.keys())
icons = sorted({ligatures[name] for name in names})

options = subset.Options()
options.flavor = "woff2"
# Material Symbols arma los íconos con la característica "rlig".
options.layout_features = ["rlig", "liga"]
# Sin cierre: no se agregan los demás íconos que forman las mismas letras.
options.layout_closure = False
options.notdef_outline = True
subsetter = subset.Subsetter(options)
# Letras, dígitos y guion bajo: los íconos se escriben como ligaduras.
subsetter.populate(
    glyphs=icons, text="abcdefghijklmnopqrstuvwxyz0123456789_"
)
subsetter.subset(font)
font.flavor = "woff2"
font.save(TARGET)
print(f"{len(names)} nombres, {len(icons)} íconos -> {TARGET.name} ({TARGET.stat().st_size // 1024} KiB)")
print(", ".join(names))
