# Cuts the typefaces down to the characters the site uses, and sets Chinese and Latin to one size on one line.
#   python tools/fonts.py <Zhuque Fangsong> <Alegreya variable> <Alegreya variable, extended Latin> <CMU Typewriter> <characters of all pages> <characters of the English pages> <output folder>
# Needs fontTools and brotli. All three faces are under the SIL Open Font License. Zhuque Fangsong draws its
# own Latin letters after Alegreya, without kerning, so the letters come from Alegreya itself: the same shapes, properly spaced.
import copy, os, sys
from fontTools import subset
from fontTools.merge import Merger
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem
from fontTools.varLib import instancer

ZHUQUE, ALEGREYA, EXTENDED, TYPEWRITER, ALL, EN, OUT = sys.argv[1:]
read = lambda f: set(open(f, encoding='utf8').read())
SIGNS = set('·—–…“”‘’−≤≥≈±°ÅΔ†√λσμπ＋')
LINE = (1.148, -.284)      # ascent and descent of the line, in em, the same in every file so that brackets and text stay level
MIDDLE = .329              # where the middle of a Chinese character stands above the baseline in that line
HAN, LATIN, LATIN_ZH, CODE = 1.04, 1.12, 1.1, 1.12   # sizes that bring the faces to one apparent size

def bounds(f, c):
    s = f.getGlyphSet(); p = BoundsPen(s); s[f.getBestCmap()[ord(c)]].draw(p); u = f['head'].unitsPerEm; return [v / u for v in p.bounds]

def cut(f, chars, features):
    o = subset.Options(); o.layout_features = features; o.hinting = False; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 5, 13, 14]; o.name_languages = ['*']
    o.drop_tables += ['DSIG', 'STAT', 'MVAR', 'BASE', 'VORG', 'vhea', 'vmtx']; s = subset.Subsetter(o); s.populate(text=''.join(sorted(chars & {chr(c) for c in f.getBestCmap()}))); s.subset(f)

def plus(f):               # the wide ＋ of 天使＋轮, which the typeface does not have yet: its own +, in the middle of a whole character
    if 0xff0b in f.getBestCmap(): return
    g, m, n = f['glyf'], f['hmtx'], f.getBestCmap()[ord('+')]; x0, y0, x1, y1 = bounds(f, '+'); u = f['head'].unitsPerEm; b = bounds(f, '国'); q = copy.deepcopy(g[n]); q.coordinates = q.coordinates.copy()
    k = 1.15; cx, cy = (x0 + x1) / 2 * u, (y0 + y1) / 2 * u; q.coordinates.translate((-cx, -cy)); q.coordinates.scale((k, k)); q.coordinates.translate((u / 2, (b[1] + b[3]) / 2 * u)); q.coordinates.toInt()
    f.setGlyphOrder(f.getGlyphOrder() + ['uniFF0B']); g['uniFF0B'] = q; q.recalcBounds(g); m['uniFF0B'] = (u, q.xMin); f['maxp'].numGlyphs = len(f.getGlyphOrder())
    for t in f['cmap'].tables:
        if t.isUnicode() and t.format in (4, 12): t.cmap[0xff0b] = 'uniFF0B'

def lining(f):             # figures as tall as each other, as Zhuque Fangsong has them; Alegreya itself starts from figures that hang below the line
    g = f['GSUB'].table; up = {}
    for r in g.FeatureList.FeatureRecord:
        if r.FeatureTag == 'lnum': [up.update(getattr(t, 'ExtSubTable', t).mapping) for i in r.Feature.LookupListIndex for t in g.LookupList.Lookup[i].SubTable]
    for t in f['cmap'].tables: t.cmap.update({c: up[n] for c, n in t.cmap.items() if n in up})

def size(f, k):
    u = f['head'].unitsPerEm; scale_upem(f, round(u * k)); f['head'].unitsPerEm = u

def save(f, name, shift):
    u = f['head'].unitsPerEm; a, d = round((LINE[0] + shift) * u), round((LINE[1] + shift) * u); h, o = f['hhea'], f['OS/2']
    h.ascent, h.descent, h.lineGap = a, d, 0; o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap = a, d, 0; o.usWinAscent, o.usWinDescent = a, -d
    # the licence asks that changed fonts go by another name; copyright and licence stay in the file
    n = f['name']; own = 'FQ Latin' if name.startswith(('alegreya', 'lab-latin')) else 'FQ Code' if name.startswith(('code', 'lab-code')) else 'FQ Han'; [n.setName(own + (' Regular' if i == 4 else '') if i != 6 else own.replace(' ', '') + '-Regular', i, 3, 1, 0x409) for i in (1, 4, 6)]; n.names = [x for x in n.names if x.nameID in (0, 5, 13, 14) or (x.nameID in (1, 2, 4, 6) and x.platformID == 3 and x.langID == 0x409)]
    if not n.getDebugName(13): n.setName('This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org', 13, 3, 1, 0x409); n.setName('https://openfontlicense.org', 14, 3, 1, 0x409)
    f.flavor = 'woff2'; p = os.path.join(OUT, name); f.save(p); print(f'{name} {os.path.getsize(p) / 1024:.0f} KB')

if __name__ == '__main__':
    han = {c for c in read(ALL) if c > '\u2e7f'} | SIGNS; few = {c for c in read(EN) if c > '\u2e7f'} | SIGNS; g = TTFont(ZHUQUE, lazy=True); b = bounds(g, '国'); mid = (b[1] + b[3]) / 2 * HAN
    lost = han - {chr(c) for c in g.getBestCmap()} - {'＋'}; print('not in Zhuque Fangsong:', ''.join(sorted(lost)) or 'none')
    for name, chars in (('zhuque.woff2', han), ('zhuque-en.woff2', few)): f = TTFont(ZHUQUE); plus(f); cut(f, chars, []); size(f, HAN); save(f, name, mid - MIDDLE)
    # on Chinese pages the dash and the ellipsis are the Chinese ones, as wide as two characters and one
    letters = {chr(c) for c in range(32, 127)} | set('·–“”‘’±°²³¹©×'); more = set('−Å')
    for name, k, chars, shift in (('alegreya.woff2', LATIN, letters | set('—…'), 0), ('alegreya-zh.woff2', LATIN_ZH, letters, mid - MIDDLE)):
        parts = []
        for i, (src, want) in enumerate(((ALEGREYA, chars), (EXTENDED, more))):
            f = TTFont(src); have = want & {chr(c) for c in f.getBestCmap()}
            if not have: continue
            f = instancer.instantiateVariableFont(f, {'wght': 400}); lining(f); cut(f, have, ['kern', 'tnum', 'case', 'locl', 'liga']); f.flavor = None; f.save(f'/tmp/part{i}.ttf'); parts.append(f'/tmp/part{i}.ttf')
        f = TTFont(parts[0]) if len(parts) == 1 else Merger().merge(parts); size(f, k); save(f, name, shift)
        print('  not in Alegreya:', ''.join(sorted((chars | more) - {chr(c) for c in f.getBestCmap()})) or 'none')
    f = TTFont(TYPEWRITER); cut(f, {chr(c) for c in range(32, 127)} | set('·–—…“”‘’→±²³×π√−λÅ'), []); size(f, CODE); save(f, 'code.woff2', 0)
