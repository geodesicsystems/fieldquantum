# Cuts the typefaces of the lab, the same three as on the site, down to what it shows.
#   python lab/fonts.py <ZhuqueFangsong-Regular.ttf> <folder with the Alegreya files of @fontsource-variable/alegreya> <cmu-typewriter-text-500-roman.ttf>
# Needs fontTools and brotli. Sizes and heights are those of tools/fonts.py, so that the lab and the site match.
import os, sys
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
HERE = os.path.dirname(os.path.abspath(__file__)); ZHUQUE, ALEGREYA, TYPEWRITER = sys.argv[1:4]
sys.argv = ['', ZHUQUE, '', '', TYPEWRITER, '', '', os.path.join(HERE, 'fonts')]; sys.path.insert(0, os.path.join(HERE, '../tools'))
import fonts as F
words = ''.join(open(os.path.join(HERE, f), encoding='utf8').read() for f in ('src/words.mjs', 'src/lab.mjs', 'build.mjs'))
os.makedirs(F.OUT, exist_ok=True)
g = TTFont(ZHUQUE, lazy=True); b = F.bounds(g, '国'); mid = (b[1] + b[3]) / 2 * F.HAN; han = {c for c in words if c > '\u2e7f'} | set('·—–…“”‘’')
print('not in Zhuque Fangsong:', ''.join(sorted(han - {chr(c) for c in g.getBestCmap()})) or 'none')
f = TTFont(ZHUQUE); F.cut(f, han, []); F.size(f, F.HAN); F.save(f, 'lab-han.woff2', mid - F.MIDDLE)
want = {chr(c) for c in range(32, 127)} | set('·–“”‘’±°×−Å†θφλψπ√→₀₁₂₃₄₅₆₇₈₉⟨⟩'); parts = []; got = set()
for i, k in enumerate(('latin', 'latin-ext', 'greek', 'extra')):
    f = TTFont(os.path.join(ALEGREYA, f'alegreya-{k}-wght-normal.woff2')); have = (want - got) & {chr(c) for c in f.getBestCmap()}; got |= have
    f = instancer.instantiateVariableFont(f, {'wght': 400}); F.lining(f); F.cut(f, have, ['kern', 'tnum', 'case', 'locl']); f.flavor = None; f.save(f'/tmp/lab{i}.ttf'); parts.append(f'/tmp/lab{i}.ttf')
print('not in Alegreya:', ''.join(sorted(want - got)) or 'none')
f = Merger().merge(parts); F.size(f, F.LATIN_ZH); F.save(f, 'lab-latin.woff2', mid - F.MIDDLE)
f = TTFont(TYPEWRITER); F.cut(f, {chr(c) for c in range(32, 127)} | set('·–—…“”‘’→±×π√−θφλψ†'), []); F.size(f, F.CODE); F.save(f, 'lab-code.woff2', 0)
