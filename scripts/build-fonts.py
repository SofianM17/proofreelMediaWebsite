"""Build the self-hosted, subset WOFF2 fonts in src/assets/fonts/ (the build gives each a content hash in its name).

Sources are the Fontsource packages in devDependencies (Latin files).
Variable fonts are pinned to the axes the brand uses, then subset.

Run after `npm install`:
    pip install fonttools brotli
    python scripts/build-fonts.py

It also writes src/styles/fonts.css: the @font-face rules plus metric-matched
fallback faces (size-adjust and ascent/descent overrides), so the swap from the
system font to the web font causes no layout shift.
"""
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
NM = ROOT / "node_modules"
OUT = ROOT / "src" / "assets" / "fonts"

# Basic Latin + Latin-1 + the typographic punctuation the copy uses.
LATIN = "U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2032-2033,U+2192,U+00D7"
# Caps-only roles (Archivo actions, Martian Mono labels) still keep lowercase:
# text-transform maps to uppercase glyphs, but keeping both is cheap and safe.
NUMBERS = "U+0020,U+0024-0025,U+002B-002F,U+0030-0039,U+0078,U+00D7,U+2013"
# Bricolage is for big numbers, plus the footer word "Proof." and the 404 "Cut."
NUMBERS_TEXT = "ProfCut."

# Metric-compatible stand-ins for the system fallbacks (Liberation = Arial,
# Times New Roman and Courier New metrics). Used only to compute overrides.
SYSTEM = {
    "Arial": "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "Times New Roman": "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf",
    "Courier New": "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
}

# The same Liberation fonts by name, so the fallback also works on Linux, which has them instead of the Microsoft
# fonts. local() only matches a font's own name, so without these the overrides never apply there and text reflows
# when the web font arrives (Lighthouse CI runs on Linux).
LINUX = {
    "Arial": "Liberation Sans",
    "Times New Roman": "Liberation Serif",
    "Courier New": "Liberation Mono",
}
SAMPLE = "the quick brown fox jumps over the lazy dog THE QUICK BROWN FOX 0123456789 , . ' "

# (family, weight, style, file, fallback system font, font-display)
FACES = [
    ("IBM Plex Serif", "400", "normal", "plex-serif-400.woff2", "Times New Roman"),
    ("IBM Plex Serif", "400", "italic", "plex-serif-400-italic.woff2", "Times New Roman"),
    ("Archivo Expanded", "600", "normal", "archivo-expanded-600.woff2", "Arial"),
    ("Instrument Sans", "400 600", "normal", "instrument-sans-var.woff2", "Arial"),
    ("Martian Mono", "400 500", "normal", "martian-mono-var.woff2", "Courier New"),
    ("Bricolage Condensed", "800", "normal", "bricolage-condensed-800.woff2", "Arial"),
]

FONTS = [
    # (source, output name, axis pins or None, unicodes, extra text)
    ("@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-400-normal.woff2", "plex-serif-400.woff2", None, LATIN, ""),
    ("@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-400-italic.woff2", "plex-serif-400-italic.woff2", None, LATIN, ""),
    ("@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2", "archivo-expanded-600.woff2", {"wght": 600, "wdth": 125}, LATIN, ""),
    ("@fontsource-variable/instrument-sans/files/instrument-sans-latin-standard-normal.woff2", "instrument-sans-var.woff2", {"wght": (400, 600), "wdth": 100}, LATIN, ""),
    ("@fontsource-variable/martian-mono/files/martian-mono-latin-standard-normal.woff2", "martian-mono-var.woff2", {"wght": (400, 500), "wdth": 112.5}, LATIN, ""),
    ("@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2", "bricolage-condensed-800.woff2", {"opsz": 96, "wght": 800, "wdth": 75}, NUMBERS, NUMBERS_TEXT),
]


def parse_unicodes(spec: str) -> set[int]:
    out: set[int] = set()
    for part in spec.split(","):
        part = part.strip().removeprefix("U+")
        if "-" in part:
            a, b = part.split("-")
            out.update(range(int(a, 16), int(b, 16) + 1))
        else:
            out.add(int(part, 16))
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for src, name, pins, unicodes, text in FONTS:
        font = TTFont(NM / src, lazy=False)
        opts = Options()
        opts.flavor = "woff2"
        opts.layout_features = ["kern", "liga", "calt", "tnum", "lnum", "case"]
        opts.name_IDs = [1, 2]
        opts.notdef_outline = True
        sub = Subsetter(opts)
        sub.populate(unicodes=parse_unicodes(unicodes) | {ord(c) for c in text})
        sub.subset(font)
        if pins:
            font = instantiateVariableFont(font, pins, updateFontNames=False)
        font.flavor = "woff2"
        font.save(OUT / name)
        print(f"{name}: {(OUT / name).stat().st_size / 1024:.1f} KB")


def avg_width(font: TTFont) -> float:
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    upm = font["head"].unitsPerEm
    widths = [hmtx[cmap[ord(c)]][0] for c in SAMPLE if ord(c) in cmap]
    return sum(widths) / len(widths) / upm


def write_css() -> None:
    missing = [p for p in SYSTEM.values() if not Path(p).exists()]
    if missing:
        print("Skipping fonts.css: Liberation fonts not found (run on Linux, WSL or CI).")
        return
    rules = ["/* Generated by scripts/build-fonts.py. Do not edit by hand. */"]
    for family, weight, style, file, system in FACES:
        web = TTFont(OUT / file)
        sysf = TTFont(SYSTEM[system])
        upm = web["head"].unitsPerEm
        hhea = web["hhea"]
        adjust = avg_width(web) / avg_width(sysf)
        ascent = hhea.ascent / upm / adjust
        descent = abs(hhea.descent) / upm / adjust
        rules.append(
            "@font-face {\n"
            f'  font-family: "{family}";\n'
            f'  src: url("../assets/fonts/{file}") format("woff2");\n'
            f"  font-weight: {weight};\n"
            f"  font-style: {style};\n"
            "  font-display: swap;\n"
            "}"
        )
        rules.append(
            "@font-face {\n"
            f'  font-family: "{family} Fallback";\n'
            f'  src: local("{system}"), local("{LINUX[system]}");\n'
            f"  font-style: {style};\n"
            f"  size-adjust: {adjust * 100:.2f}%;\n"
            f"  ascent-override: {ascent * 100:.2f}%;\n"
            f"  descent-override: {descent * 100:.2f}%;\n"
            "  line-gap-override: 0%;\n"
            "}"
        )
    (ROOT / "src" / "styles" / "fonts.css").write_text("\n\n".join(rules) + "\n")
    print("wrote src/styles/fonts.css")


if __name__ == "__main__":
    main()
    write_css()
