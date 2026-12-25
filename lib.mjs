// Small helpers shared by every page.
import fs from 'node:fs';
import { L, t, LIVE } from './content.mjs';
export const T = a => t(...a);
// Every photograph, by name. The files, their widths and their proportions are read from the folder.
const DIR = 'src/static/photo/', FILES = fs.readdirSync(DIR), size = f => { const b = fs.readFileSync(DIR + f), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };
const sizes = n => FILES.map(f => f.match(new RegExp(`^${n}-(\\d+)\\.webp$`))).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);
export const ALT = {
  lab: ['An open quantum computer hanging in its laboratory, with tiers of gold plates and hundreds of signal lines', '实验室中打开的量子计算机，多层镀金圆盘与数百条信号线'],
  chip: ['The edge of a quantum chip under a macro lens, with a row of bond pads', '微距镜头下的量子芯片边缘与一排焊盘'],
  die: ['A quantum chip under a macro lens: the dark processor and the bond pads along its edge', '微距镜头下的量子芯片：深色处理器与边缘的焊盘'],
  coils: ['Curved signal lines, copper braids, and coils between the gold plates of a quantum computer', '量子计算机镀金圆盘之间弯曲的信号线、铜编织带与盘管'],
  racks: ['A long curved row of server racks filled with cables', '一排布满线缆的机柜'],
  wire: ['The gold plates and signal lines of a quantum computer', '量子计算机的镀金圆盘与信号线'],
  board: ['AI chips in their metal frames on a circuit board', '电路板上金属边框内的 AI 芯片'],
  row: ['A row of server racks with yellow and blue cables', '一排布满黄色与蓝色线缆的机柜'],
  tower: ['The gold plates, coils, and white signal lines of a quantum computer', '量子计算机的镀金圆盘、盘管与白色信号线'],
  aisle: ['An aisle of server racks with bundles of cables running into the distance', '一条机柜通道，成束线缆向远处延伸'],
  cells: ['Human cells under a fluorescence microscope, with the fibers that hold their shape', '荧光显微镜下的人体细胞及支撑其形态的纤维'],
  drift: ['Human cells under a fluorescence microscope, stretched in one direction', '荧光显微镜下沿同一方向伸展的人体细胞'] };
export const photo = (n, at = '100vw', eager = 0) => { const w = sizes(n), tall = sizes(n + '-tall'), big = w.at(-1), r = size(`${n}-${big}.webp`), set = (k, a) => a.map(x => `@/photo/${k}-${x}.webp ${x}w`).join(', ');
  const img = `<img src="@/photo/${n}-${big}.webp" srcset="${set(n, w)}" sizes="${at}" width="${r[0]}" height="${r[1]}" alt="${T(ALT[n])}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  if (!tall.length) return `<picture class="pic">${img}</picture>`; const q = size(`${n}-tall-${tall.at(-1)}.webp`);
  return `<picture class="pic"><source media="(max-width:700px) and (orientation:portrait)" srcset="${set(n + '-tall', tall)}" sizes="100vw" width="${q[0]}" height="${q[1]}">${img}</picture>`; };
// The main action stands between ⟨ and ⟩. A link that leaves the site says so with an arrow.
const away = h => /^https?:/.test(h) ? '<svg class="away-mark" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.2 8.8 8.6 1.4M2.6 1.2h6.2v6.2"/></svg>' : '';
export const btn = (h, s) => `<a class="btn" href="${h}">${s}${away(h)}</a>`, txt = (h, s) => `<a class="txt" href="${h}">${s}${away(h)}</a>`;
// Two actions side by side share the bar: ⟨this|that⟩.
export const pair = (c, ...a) => `<span class="pair${c}">${a.map(([h, s]) => `<a href="${h}">${s}${away(h)}</a>`).join('')}</span>`;
export const fmt = s => new Intl.DateTimeFormat(t('en-US', 'zh-CN'), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00Z'));
export const time = s => `<time datetime="${s}">${fmt(s)}</time>`;
export const lines = a => a.map(s => `<span class="ln"><i>${s}</i></span>`).join(t(' ', ''));
export const lis = a => `<ul class="dash">${a.map(x => `<li>${T(x)}</li>`).join('')}</ul>`;
export const rows = a => `<dl class="rows">${a.map(([k, v, m]) => `<div><dt>${k}</dt><dd>${v}${m ? `<small>${m}</small>` : ''}</dd></div>`).join('')}</dl>`;
// A section: small line and heading on the left, content on the right.
export const sec = (tag, h, inner, o = {}) => `<section class="sec g"${o.id ? ` id="${o.id}"` : ''}><div class="a">${tag ? `<p class="tag">${tag}</p>` : ''}<h2 data-in>${h}</h2>${o.under || ''}</div><div class="body">${inner}</div></section>`;
// The bench: a circuit as text on the left, drawn and calculated on the right. It opens on the circuit the original QASM lab opens on.
const CIRCUIT = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\ncreg c[2];\nh q[0];\ncx q[0], q[1];\nmeasure q -> c;';
// The gates of the original palette, in its own groups: name, what the group is called, and the word in OpenQASM where it differs from the name.
export const PALETTE = [['Pauli', 'Pauli', ['I id', 'X', 'Y', 'Z']], ['Hadamard', 'Hadamard', ['H']], ['Phase', 'Phase', ['S', 'S† sdg', '√X sx', '√X† sxdg', 'T', 'T† tdg']], ['Single-qubit rotation', '单 qubit 旋转', ['Rx', 'Ry', 'Rz', 'U']], ['Two-qubit', '双 qubit', ['CX', 'CY', 'CZ', 'SWAP', 'iSWAP', 'ECR']], ['Two-qubit rotation', '双 qubit 旋转', ['Rxx', 'Ryy', 'Rzz']], ['Three-qubit', '三 qubit', ['CCX', 'CCZ']], ['Other', '其它', ['barrier', 'measure']]];
const keys = () => PALETTE.map(([en, zh, a]) => a.map(x => { const [n, k = n.toLowerCase()] = x.split(' '); return `<button type="button" class="key mono" data-gate="${k}" aria-label="${n}, ${t(en, zh)}">${n}</button>`; }).join('')).join('');
export const bench = () => `<div class="lab" data-lab><div class="keys" role="group" aria-label="${t('Add a gate to the circuit', '向电路添加量子门')}">${keys()}<button type="button" class="key wipe" data-gate="">${t('Clear', '清空')}</button></div><label class="sr" for="qasm">OpenQASM 2.0</label><textarea id="qasm" data-lenis-prevent spellcheck="false" autocapitalize="off" autocomplete="off">${CIRCUIT}</textarea><div class="out"><div class="wire"></div><div class="found"><p class="order ket" hidden></p><div class="bars" role="status"></div><p class="s dim">${t('State-vector simulation, no noise', 'state-vector 模拟，无噪声')}</p></div><p class="err" role="alert"></p></div></div>`;
// Three photographs cut on the slant of the logo and set side by side, in the order in which the sentence beside them names the three.
export const trio = () => `<figure class="trio" data-trio>${['wire', 'board', 'row'].map(n => photo(n, '(max-width:820px) 58vw, 30vw').replace('class="pic"', `class="pic ${n}"`)).join('')}<figcaption>${[t('Quantum computing', '量子计算'), 'AI', 'HPC'].map(x => `<span>${x}</span>`).join('')}</figcaption></figure>`;
