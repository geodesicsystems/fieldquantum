// Packs dist/ into one HTML file that opens by double-click, for reviewing. The real site is dist/.  node tools/bundle.mjs preview.html
// The tall films for phones stay out, except the ones the home page shows. FILM=<folder> takes the films from there, if smaller ones will do.
import fs from 'node:fs'; import path from 'node:path';
const D = path.join(import.meta.dirname, '../dist/'), A = D + 'assets/', b64 = f => fs.readFileSync(process.env.FILM && f.endsWith('.mp4') ? path.join(process.env.FILM, path.basename(f)) : A + f).toString('base64');
const mime = { webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' }, uri = f => `data:${mime[f.split('.').pop()]};base64,${b64(f)}`;
const js = s => JSON.stringify(s).replaceAll('<', '\\u003c'), code = f => fs.readFileSync(A + f, 'utf8').replaceAll('</script', '<\\/script');
const home = [...fs.readFileSync(D + 'index.html', 'utf8').matchAll(/data-touch="[^"]*?([\w-]+\.mp4)"/g)].map(m => m[1]), files = {}, walk = d => { for (const f of fs.readdirSync(A + d, { withFileTypes: true })) f.isDirectory() ? walk(d + f.name + '/') : (/(\.webp|\.svg|(?<!-tall)\.mp4)$/.test(f.name) || home.includes(f.name)) && (files[d + f.name] = b64(d + f.name)); }; walk('');
const pages = {}; for (const d of ['', 'en/']) for (const f of fs.readdirSync(D + d)) if (f.endsWith('.html')) pages[d + f] = fs.readFileSync(D + d + f, 'utf8').replace(/<link rel="(?:preload|stylesheet|icon|apple-touch-icon|canonical|alternate)"[^>]*>\n?|<meta (?:property="og:|name="twitter:)[^>]*>\n?/g, '').replace(/<script[\s\S]*?<\/script>\n/g, '').replace(/ data-tall="[^"]*"/g, '');
const css = fs.readFileSync(A + 'style.css', 'utf8').replace(/url\((\w[\w-]*\.woff2)\)/g, (_, f) => `url(${uri(f)})`);
const [head, rest] = pages['index.html'].split('</head>'), body = rest.match(/<body[^>]*>/)[0];
const html = `${head}<link rel="icon" href="${uri('icon.svg')}">
<style>${css}</style>
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('js');try{if(!sessionStorage.fq)throw 0}catch{document.documentElement.classList.add('first')}}</script>
</head>
${body}
<script>{const raw=${js(files)},pages=${js(pages)},type={webp:'image/webp',svg:'image/svg+xml',mp4:'video/mp4'},bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u},files={};
for(const k in raw)files[k]=URL.createObjectURL(new Blob([bytes(raw[k])],{type:type[k.split('.').pop()]}));
for(const k in pages)pages[k]=pages[k].replace(/(?:\\.\\.)?\\/?assets\\/([\\w\\/.-]+\\.(?:webp|svg|mp4))/g,(m,f)=>files[f]||m);
window.__fqBundle={pages,files,field:bytes("${b64('field.bin')}").buffer};
document.body.innerHTML=new DOMParser().parseFromString(pages['index.html'],'text/html').body.innerHTML}</script>
<script>${code('lenis.js')}</script>
<script>${code('drawings.js')}</script>
<script>${code('site.js')}</script>
</body>
</html>
`;
fs.writeFileSync(process.argv[2], html); console.log(process.argv[2], (html.length / 1048576).toFixed(1) + ' MB');
