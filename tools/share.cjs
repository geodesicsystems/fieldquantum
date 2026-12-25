// Makes the pictures shown when a link is shared (1200 × 630) and the icon for a phone's home screen, from the photographs and the logo.
// PW=<playwright-core> CHROME=<browser> node tools/share.cjs
const { chromium } = require(process.env.PW || 'playwright-core'), fs = require('fs'), path = require('path'), S = path.join(__dirname, '../src/static/');
const data = (f, t) => `data:${t};base64,${fs.readFileSync(S + f).toString('base64')}`;
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [n, f, at] of [['lab', 'lab-2560', '50% 26%/cover'], ['die', 'die-2679', '50%/cover'], ['drift', 'drift-2160', '50%/cover'], ['coils', 'coils-2637', '50%/cover'],
    ['tower', 'coils-2637', '-469px -79px/1669px'], ['aisle', 'aisle-1114', '50% 60%/cover'], ['cells', 'cells-2160', '50%/cover']]) {
    await p.setContent(`<body style="margin:0;height:630px;background:linear-gradient(to top,rgba(7,8,9,.86),rgba(7,8,9,0) 46%),url(${data(`photo/${f}.webp`, 'image/webp')}) ${at}"><img src="${data('logo-w.svg', 'image/svg+xml')}" style="position:absolute;left:56px;bottom:48px;width:330px">`);
    await p.waitForTimeout(250); await p.screenshot({ path: `${S}share/${n}.jpg`, type: 'jpeg', quality: 86 }); }
  await p.setViewportSize({ width: 180, height: 180 }); await p.setContent(`<body style="margin:0;height:180px;background:#0a0b0c;display:grid;place-items:center"><img src="${data('icon.svg', 'image/svg+xml').replace(/base64,.*/, 'base64,' + Buffer.from(fs.readFileSync(S + 'icon.svg', 'utf8').replace(/<style>.*?<\/style>/, '<style>.tail{fill:#f2f2ef}</style>')).toString('base64'))}" style="width:124px">`); await p.waitForTimeout(100); await p.screenshot({ path: S + 'touch.png' });
  await b.close(); })();
