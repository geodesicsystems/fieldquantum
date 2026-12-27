// Makes the pictures shown when a link is shared (1200 × 630) and the icon for a phone's home screen, from the photographs, the renderings and the logo.
// PW=<playwright-core> CHROME=<browser> node tools/share.cjs
const { chromium } = require(process.env.PW || 'playwright-core'), fs = require('fs'), path = require('path'), S = path.join(__dirname, '../src/static/');
const data = (f, t) => `data:${t};base64,${fs.readFileSync(S + f).toString('base64')}`;
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [n, f, at] of [['lab', 'lab-2560', '50% 26%/cover'], ['gold', 'gold-2200', '50% 0/cover'], ['works', 'works-2200', '50% 88%/cover'], ['coils', 'coils-1750', '50%/cover'],
    ['robot', 'robot-2200', '50%/cover'], ['skyline', 'skyline-2200', '50% 40%/cover'], ['leads', 'leads-1550', '30%/cover'], ['vessel', 'vessel-2200', '50%/cover'], ['core', 'core-2200', '50%/cover'], ['cables', 'cables-1830', '50%/cover'],
    ...['pocket', 'protein', 'growth', 'battery', 'hub', 'crystal', 'superconductors'].map(n => [n, `../film/${n}-2880`, '50%/cover'])]) {
    await p.setContent(`<body style="margin:0;height:630px;background:linear-gradient(to top,rgba(11,21,39,.86),rgba(11,21,39,0) 46%),url(${data(`photo/${f}.webp`, 'image/webp')}) ${at}"><img src="${data('logo.svg', 'image/svg+xml')}" style="position:absolute;left:56px;bottom:48px;width:330px">`);
    await p.waitForTimeout(250); await p.screenshot({ path: `${S}share/${n}.jpg`, type: 'jpeg', quality: 86 }); }
  /* the article on quantum, AI and HPC: its three photographs, cut like on the page */
  const part = (f, l, w, c) => `<div style="position:absolute;inset:0;clip-path:polygon(${c})"><div style="position:absolute;top:0;height:100%;left:${l}px;width:${w}px;background:url(${data(`photo/${f}.webp`, 'image/webp')}) 50%/cover"></div></div>`;
  await p.setContent(`<body style="margin:0;height:630px;background:#0b1527">${part('plates-1360', 0, 463, '0 0,459px 0,333px 100%,0 100%')}${part('chips-950', 337, 526, '467px 0,859px 0,733px 100%,341px 100%')}${part('hall-1106', 737, 463, '867px 0,100% 0,100% 100%,741px 100%')}<div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(11,21,39,.86),rgba(11,21,39,0) 46%)"></div><img src="${data('logo.svg', 'image/svg+xml')}" style="position:absolute;left:56px;bottom:48px;width:330px">`);
  await p.waitForTimeout(300); await p.screenshot({ path: `${S}share/trio.jpg`, type: 'jpeg', quality: 86 });
  await p.setViewportSize({ width: 180, height: 180 }); await p.setContent(`<body style="margin:0;height:180px;background:#0b1527;display:grid;place-items:center"><img src="${data('icon.svg', 'image/svg+xml').replace(/base64,.*/, 'base64,' + Buffer.from(fs.readFileSync(S + 'icon.svg', 'utf8').replace(/<style>.*?<\/style>/, '<style>.tail{fill:#f2f2ef}</style>')).toString('base64'))}" style="width:124px">`); await p.waitForTimeout(100); await p.screenshot({ path: S + 'touch.png' });
  await b.close(); })();
