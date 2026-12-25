"""Traces every Chinese sentence of the site to the text of the original fieldquantum.tech.
   python3 tools/trace.py <folder with the crawled pages, t_*.json and x_*.json>   prints what cannot be found there, page by page."""
import glob, html, json, re, sys, unicodedata
from html.parser import HTMLParser
src = sys.argv[1]
def norm(s):
    s = unicodedata.normalize('NFKC', html.unescape(s)).lower()
    for a, b in [('–', '-'), ('—', '-'), ('−', '-'), ('⁠', ''), ('\u200b', ''), ('“', '"'), ('”', '"'), ('「', '"'), ('」', '"'), ('’', "'")]: s = s.replace(a, b)
    return re.sub(r'[\s"\'·•,，。、;；:：()（）|｜/\-+*×!！?？.&<>~～=…\[\]{}→›>≥≤%]+', '', s)
corpus = ''
def walk(x):
    if isinstance(x, str): return [x]
    if isinstance(x, list): return [y for v in x for y in walk(v)]
    if isinstance(x, dict): return [y for v in x.values() for y in walk(v)]
    return []
for f in sorted(glob.glob(src + '/[tx]_*.json')): corpus += '\x01'.join(walk(json.load(open(f)))) + '\x01'
# the pages as they are served, and the text inside their scripts
for f in sorted(glob.glob(src + '/raw/*.html')): corpus += re.sub(r'<[^>]*>', '', re.sub(r'<script.*?</script>', '', open(f).read(), flags=re.S)) + '\x01'
for f in sorted(glob.glob(src + '/raw/*.html') + glob.glob(src + '/raw/js/*.js')): corpus += re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), open(f, errors='replace').read()).replace('\\n', ' ') + '\x01'
full = norm(corpus)
BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'h4', 'dt', 'dd', 'td', 'th', 'a', 'button', 'caption', 'figcaption', 'title', 'small', 'summary', 'div', 'section', 'text', 'blockquote', 'span', 'time', 'label'}
class P(HTMLParser):
    def __init__(s): super().__init__(); s.out = []; s.buf = ''; s.skip = 0; s.attrs = []
    def flush(s):
        if s.buf.strip(): s.out.append(re.sub(r'\s+', ' ', s.buf.strip()))
        s.buf = ''
    def handle_starttag(s, t, a):
        a = dict(a)
        if t in ('script', 'style', 'pre', 'textarea'): s.skip += 1
        if t in BLOCK and 'nb' not in (a.get('class') or '').split() and 'k' not in (a.get('class') or '').split(): s.flush()
        for k in ('alt', 'aria-label'):
            if a.get(k): s.attrs.append(a[k])
        if t == 'meta' and a.get('name') == 'description': s.attrs.append(a['content'])
    def handle_endtag(s, t):
        if t in ('script', 'style', 'pre', 'textarea'): s.skip -= 1
        if t in BLOCK and t != 'span': s.flush()
    def handle_data(s, d):
        if not s.skip: s.buf += d
seen = {}
for f in sorted(glob.glob('dist/zh/*.html')):
    p = P(); p.feed(open(f).read()); p.flush(); n = f.split('/')[-1]
    for kind, items in (('text', p.out), ('alt', p.attrs)):
        for x in items:
            for part in re.split(r'(?<=[。！？；])', x):
                k = norm(part)
                if len(k) < 2 or k in full or k.isdigit(): continue
                seen.setdefault((kind, part.strip()), []).append(n)
for (kind, x), pages in seen.items(): print(kind, '|', x, '|', ','.join(dict.fromkeys(pages))[:80])
print(len(seen), 'pieces are not in the original word for word')
