// Lists every English line of the site beside its Chinese one.  node tools/pairs.mjs <file.json>
import fs from 'node:fs';
globalThis.pairs = []; await import('../build.mjs'); const seen = new Map();
for (const [en, zh] of globalThis.pairs) if (typeof en === 'string' && typeof zh === 'string' && en !== zh) seen.set(en + '\u0001' + zh, [en, zh]);
fs.writeFileSync(process.argv[2], JSON.stringify([...seen.values()], null, 1)); console.log(seen.size, 'pairs');
