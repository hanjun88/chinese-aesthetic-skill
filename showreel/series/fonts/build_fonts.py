#!/usr/bin/env python3
"""Subset the series fonts to exactly the glyphs the films use.

    python3 -I showreel/series/fonts/build_fonts.py <fontsource dir>

<fontsource dir> holds unpacked npm packages:
  @fontsource-variable/noto-sans-sc, noto-serif-sc, space-grotesk  (all SIL OFL 1.1)
Chars are collected from series/src/**/*.js and series/data/*.json. Each family is
cut from fontsource's unicode-range shards; shards that contribute glyphs are kept
as separate faces with their own unicode-range in fonts.css.
"""
import glob, io, json, os, sys
from fontTools.ttLib import TTFont
from fontTools import subset

HERE = os.path.dirname(os.path.abspath(__file__))
SERIES = os.path.dirname(HERE)
src_dir = sys.argv[1]

chars = set()
for p in glob.glob(os.path.join(SERIES, 'src', '**', '*.js'), recursive=True) + glob.glob(os.path.join(SERIES, 'data', '*.json')):
    chars |= set(open(p, encoding='utf-8').read())
chars |= set(chr(c) for c in range(0x20, 0x7F))
chars |= set('·—–×✓✕→←↑↓…“”‘’　、。，：；！？（）《》「」【】%°√≥≤≠±')
chars = {c for c in chars if c.isprintable() or c == '　'}

FAMILIES = [
    ('Noto Sans SC', 'noto-sans-sc', '100 900'),
    ('Noto Serif SC', 'noto-serif-sc', '200 900'),
    ('Space Grotesk', 'space-grotesk', '300 700'),
]

def ranges(cps):
    cps = sorted(cps)
    out, start, prev = [], None, None
    for c in cps:
        if start is None:
            start = prev = c
        elif c == prev + 1:
            prev = c
        else:
            out.append((start, prev)); start = prev = c
    if start is not None:
        out.append((start, prev))
    return ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in out)

css = []
total = 0
for family, slug, weights in FAMILIES:
    pkg = glob.glob(os.path.join(src_dir, f'fontsource-variable-{slug}-*', 'package', 'files'))[0]
    shards = sorted(glob.glob(os.path.join(pkg, f'{slug}-*-wght-normal.woff2')))
    for i, shard in enumerate(shards):
        f = TTFont(shard)
        cmap = f.getBestCmap()
        want = {ord(c) for c in chars if ord(c) in cmap}
        if not want:
            continue
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']
        opts.notdef_outline = True
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=want)
        sub.subset(f)
        name = f'{slug}-{i:03d}.woff2'
        f.flavor = 'woff2'
        f.save(os.path.join(HERE, name))
        total += os.path.getsize(os.path.join(HERE, name))
        css.append(
            f'@font-face {{ font-family: "{family}"; src: url({name}) format("woff2"); '
            f'font-weight: {weights}; font-style: normal; font-display: block; unicode-range: {ranges(want)}; }}'
        )

# Latin display + mono come from the 一气呵成 subsets (already OFL-licensed in showreel/fonts).
css += [
    '@font-face { font-family: "Cormorant Garamond"; src: url(../../fonts/CormorantGaramond-Roman-subset.woff2) format("woff2"); font-weight: 300 700; font-style: normal; font-display: block; }',
    '@font-face { font-family: "Cormorant Garamond"; src: url(../../fonts/CormorantGaramond-Italic-subset.woff2) format("woff2"); font-weight: 300 700; font-style: italic; font-display: block; }',
    '@font-face { font-family: "JetBrains Mono"; src: url(../../fonts/JetBrainsMono-Roman-subset.woff2) format("woff2"); font-weight: 100 800; font-display: block; }',
]
open(os.path.join(HERE, 'fonts.css'), 'w').write('\n'.join(css) + '\n')
print(f'{len(chars)} chars, {len(css) - 3} shards, {total / 1024:.0f} KB')
