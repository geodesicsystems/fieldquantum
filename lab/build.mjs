/* Packs the lab into one HTML file that opens by double-click.   node lab/build.mjs qasm-lab.html
   The site's own build does not know this folder: the lab is kept here until it goes back on the site (README.md says how). */
import fs from 'node:fs'; import path from 'node:path';
const D = import.meta.dirname, src = f => fs.readFileSync(path.join(D, 'src', f + '.mjs'), 'utf8'), b64 = f => fs.readFileSync(path.join(D, f)).toString('base64');
/* each module becomes a function that gives back what it exports */
const text = f => fs.readFileSync(path.join(D, f), 'utf8'), FONTS = ['lab-latin.woff2', 'lab-han.woff2', 'lab-code.woff2'];
const script = () => [...['state', 'qasm', 'examples', 'words', 'glyphs', 'field', 'lab'].map(n => {
  const s = src(n), out = [...s.matchAll(/^export (?:const|class) (\w+)/gm)].map(m => m[1]);
  return `const ${n}$ = (() => {\n${s.replace(/^import \{([^}]*)\} from '\.\/(\w+)\.mjs';/gm, (_, a, f) => `const {${a}} = ${f}$;`).replace(/^export /gm, '')}\nreturn { ${out.join(', ')} };\n})();`;
}), `const css$ = ${JSON.stringify(text('lab.css'))};`].join('\n').replaceAll('</script', '<\\/script');

/* the files the site needs to show the lab: every element with data-lab becomes one, in the language of the page */
export const files = () => ({ 'lab.css': text('faces.css'), 'lab.js': `{\n${script()}\nfor (const e of document.querySelectorAll('[data-lab]')) lab$.mount(e, { lang: /^zh/.test(document.documentElement.lang) ? 'zh' : 'en', example: e.dataset.lab, css: css$ });\n}\n`, ...Object.fromEntries(FONTS.map(f => [f, fs.readFileSync(path.join(D, 'fonts', f))])) });

/* the lab alone, on a page of its own, in one file */
export const page = () => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>QASM 实验室 | 量坤 FieldQuantum</title><meta name="theme-color" content="#0a0b0c">
<style>${(text('page.css') + text('faces.css')).replace(/url\((lab-\w+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64('fonts/' + f)})`)}</style></head>
<body><main class="page"><h1 class="sr">QASM 实验室</h1><img class="mark" alt="量坤科技 FieldQuantum" src="data:image/svg+xml;base64,${b64('../src/static/logo.svg')}"><div id="lab"></div><div class="lang"><button type="button" data-l="zh" aria-pressed="true">中文</button><button type="button" data-l="en" aria-pressed="false">EN</button></div></main>
<script>
${script()}
{
  const q = new URLSearchParams(location.search), say = l => { document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; document.querySelector('h1').textContent = l === 'zh' ? 'QASM 实验室' : 'QASM lab'; document.title = l === 'zh' ? 'QASM 实验室 | 量坤 FieldQuantum' : 'QASM lab | FieldQuantum'; for (const b of document.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', b.dataset.l === l); };
  const first = q.has('en') ? 'en' : 'zh'; say(first); const it = window.__lab = lab$.mount(document.getElementById('lab'), { lang: first, example: q.get('circuit') || 'trotter', css: css$ });
  for (const b of document.querySelectorAll('[data-l]')) b.addEventListener('click', () => { it.speak(b.dataset.l); say(b.dataset.l); });
}
</script></body></html>
`;
if (process.argv[1] === import.meta.filename) { const out = process.argv[2] || 'qasm-lab.html'; fs.writeFileSync(out, page()); console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB'); }
