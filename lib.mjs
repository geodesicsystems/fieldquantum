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
  gold: ['The lower stages of a quantum computer: gold-plated plates, coiled signal lines, and connectors against a black background', '量子计算机的下部：镀金圆盘、盘绕的信号线与接头，背景全黑'],
  coils: ['Curved signal lines, copper braids, and coils between the gold plates of a quantum computer', '量子计算机镀金圆盘之间弯曲的信号线、铜编织带与盘管'],
  racks: ['A long curved row of server racks filled with cables', '一排布满线缆的机柜'],
  wire: ['The gold plates and signal lines of a quantum computer', '量子计算机的镀金圆盘与信号线'],
  board: ['AI chips in their metal frames on a circuit board', '电路板上金属边框内的 AI 芯片'],
  row: ['A row of server racks with yellow and blue cables', '一排布满黄色与蓝色线缆的机柜'],
  signal: ['The gold plates of a quantum computer, and behind them electronics with blue cables', '量子计算机的镀金圆盘，背后是连着蓝色线缆的电子设备'] };
Object.assign(ALT, { works: ['A power station on the river in Shanghai at night: cranes, a chimney, and a cooling tower, their lights on the water', '上海江边电厂夜景：吊机、烟囱与冷却塔，灯光映在水面'],
  robot: ['Inside a robotic chemistry laboratory: syringes with blue tubes, a robot arm, and trays of sample vials', '自动化化学实验室内部：连着蓝色软管的注射器、机械臂与样品瓶托盘'],
  skyline: ["Beijing's central business district at night", '北京中央商务区夜景'],
  core: ['A processor in its black tray', '黑色托盘中的处理器'],
  cables: ['Bundles of signal lines beside the plates of an open quantum computer', '打开的量子计算机，旁边是成束的信号线'],
  leads: ['The foot of a quantum computer, where white signal lines come together', '量子计算机底部，白色信号线在此汇集'],
  vessel: ['A whole quantum computer in its vessel: gold plates one below the other, and the chip at the foot', '真空筒内完整的量子计算机：层层镀金圆盘，芯片位于底部'] });
Object.assign(ALT, { plates: ['The gold plates, coils, and white signal lines of a quantum computer', '量子计算机的镀金圆盘、盘管与白色信号线'], chips: ALT.board, hall: ['An aisle of server racks with bundles of cables running into the distance', '一条机柜通道，成束线缆向远处延伸'], trio: ['A quantum computer, AI chips on their board, and an aisle of server racks, side by side', '量子计算机、电路板上的 AI 芯片与机柜通道'] });
// Whose photograph it is. Google's, unless it says so here.
export const CREDIT = { works: 'Ye Massa / Unsplash', robot: 'IBM', skyline: 'Yuhan Wang / Unsplash', gold: 'Graham Carlow / IBM', core: 'IBM', vessel: 'IBM' };
export const shotBy = n => t('Photograph: ', '摄影：') + (CREDIT[n] || 'Google');
export const photo = (n, at = '100vw', eager = 0) => { const w = sizes(n), tall = sizes(n + '-tall'), big = w.at(-1), r = size(`${n}-${big}.webp`), set = (k, a) => a.map(x => `@/photo/${k}-${x}.webp ${x}w`).join(', ');
  const img = `<img src="@/photo/${n}-${big}.webp" srcset="${set(n, w)}" sizes="${at}" width="${r[0]}" height="${r[1]}" alt="${T(ALT[n])}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  if (!tall.length) return `<picture class="pic">${img}</picture>`; const q = size(`${n}-tall-${tall.at(-1)}.webp`);
  return `<picture class="pic"><source media="(max-width:700px) and (orientation:portrait)" srcset="${set(n + '-tall', tall)}" sizes="92vw" width="${q[0]}" height="${q[1]}">${img}</picture>`; };
// The rendered loops, by name: what each one shows, the point a narrow window keeps in view, and the line of credit. All of them are drawn
// by calculation, from measured structures where there are any. None is a photograph. A third number moves a wide window up or down.
export const FILMS = {
  pocket: [50, ['the drug imatinib in the pocket of Abl kinase, after the crystal structure PDB 1OPJ', '药物伊马替尼与 Abl 激酶的口袋，依据晶体结构 PDB 1OPJ']],
  drug: [52, ['Abl kinase with the drug imatinib in its pocket, after the crystal structure PDB 1OPJ', 'Abl 激酶与其口袋中的药物伊马替尼，依据晶体结构 PDB 1OPJ']],
  materials: [46, ['a patterned silicon wafer', '带图形的硅晶圆'], 6],
  euv: [54, ['one field of a wafer being exposed. Real EUV light is invisible; the violet is illustrative', '晶圆上一个曝光场正在曝光。真实的极紫外光不可见，紫色为示意']],
  superconductors: [50, ['a magnet floating above a cooled superconductor', '磁体悬浮在冷却的超导体上方']],
  protein: [52, ['the protein CD19 and the antibody fragment FMC63 that binds it, after the structure PDB 7URV', 'CD19 蛋白与其结合的抗体片段 FMC63，依据结构 PDB 7URV']],
  growth: [50, ['wafers on a glowing carrier in a reactor for crystal growth', '晶体生长反应室中，加热托盘上的晶圆']],
  battery: [66, ['battery cells, and one winding opened: copper, graphite, separator, aluminum', '圆柱电芯与展开的卷芯：铜箔、石墨、隔膜、铝箔']],
  hub: [46, ['sample vials with fluorescent solutions', '装有荧光溶液的样品瓶']],
  embedding: [50, ['ten thousand discs, exactly twenty of them orange. An artistic illustration', '一万个圆片，其中恰好二十个为橙色，艺术示意']],
  crystal: [62, ['the crystal lattice of strontium titanate, SrTiO₃, as a model in glass and brass', '钛酸锶 SrTiO₃ 晶格的玻璃与黄铜模型']],
  // the calm loops on the page of all products: a few seconds of a journey, there and back
  'protein-calm': [50, ['Abl kinase with the drug imatinib glowing in its pocket, after the crystal structure PDB 1OPJ', 'Abl 激酶，药物伊马替尼在其口袋中发光，依据晶体结构 PDB 1OPJ']],
  'growth-calm': [50, ['four sheets, each one crystal layer thick: boron nitride, graphene, boron nitride, molybdenum disulfide. Colors are staged', '四片单层晶体叠成的材料：氮化硼、石墨烯、氮化硼、二硫化钼，颜色为示意']],
  'battery-calm': [50, ['cylindrical battery cells', '圆柱电芯']],
  'library-calm': [50, ['sample vials with fluorescent solutions', '装有荧光溶液的样品瓶']],
  // the journeys, each on the page of its own product
  'protein-film': [50, ['the drug imatinib and Abl kinase, after the crystal structure PDB 1OPJ. The field of copies and the landscape are an artistic interpretation', '药物伊马替尼与 Abl 激酶，依据晶体结构 PDB 1OPJ。成片的复制体与“地形”为艺术化呈现']],
  'battery-film': [50, ['a battery cell down to its crystal. The structure and the spacing of the crystal (NMC811) follow real ones; the landscape of candidates shows the idea of a search, not a calculated result', '从电芯深入晶体。电芯结构与晶格间距（NMC811）依据真实数据；候选结构的“地形”仅示意搜索过程，并非计算结果']],
  'growth-film': [50, ['a crystal one atom thick, growing on hot metal and lifting off into a stack, an artistic interpretation. The lattices of boron nitride, graphene, and molybdenum disulfide have their real proportions; growth, colors, and scale are staged', '单原子层晶体在高温金属表面生长、剥离并叠成新材料，艺术化呈现。氮化硼、石墨烯与二硫化钼的晶格比例真实，生长过程、颜色与尺度为示意']],
  'superconductors-film': [50, ['from a floating magnet into the crystal that holds it, an artistic interpretation. The crystal follows the measured structure of YBa₂Cu₃O₇ (COD 1000030); the field of samples rests on Ginzburg-Landau simulations made for this film', '从悬浮的磁体深入托住它的晶体，艺术化呈现。晶体依据 YBa₂Cu₃O₇ 的实测结构（COD 1000030）；样品阵列基于为本片所做的金兹堡-朗道模拟']],
  'library-film': [50, ['from a glowing vial into its molecule and through a library of thousands, an artistic interpretation. The shapes of the molecules and the electron clouds of the two seen close up are calculated; the round library and the colors are staged', '从发光的样品瓶深入其中的分子，穿过数千分子的库，艺术化呈现。分子形状与两个近景分子的电子云由计算得出，环形的库与颜色为示意']],
  'reactor-film': [50, ['the gas in a reactor for crystal growth, an artistic interpretation. The machine is not a real product; each of the 3,072 gas flows is calculated with a simplified model', '晶体生长反应器中的气流，艺术化呈现。设备并非真实产品；3,072 种气流均由简化模型计算得出']] };
// The still is the first frame of the loop. src/site.js starts the loop when it comes near, and stops it when it has gone.
// Phones get a tall cut, unless the window stays a lying one there too (flat).
const REEL = fs.readdirSync('src/static/film');
// The line under a rendering says what it is. Beside a loop it also holds the button that stops it, shown by site.js.
// Chinese captions break between phrases: at a comma, and after these words.
export const drawnBy = n => t('Rendering: ', '渲染图：') + T(FILMS[n][1]).replace(/(的|与其|磁体)(?=[\u4e00-\u9fff])/g, '$1<wbr>') + (REEL.includes(n + '.mp4') ? `<span class="gap"> </span><button class="hush hold" type="button" data-play="${t('Play', '播放')}" hidden>${t('Pause', '暂停')}</button>` : '');
export const film = (n, at = '100vw', eager = 0, flat = 0) => { const f = '@/film/' + n, [x, s, y = 50] = FILMS[n], w = REEL.map(k => k.match(new RegExp(`^${n}-(\\d+)\\.webp$`))).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b), big = w.at(-1);
  // A film that travels says little with its first frame. Where less motion is asked for, a frame from the middle stands for it: NAME-rest.
  const calm = REEL.includes(n + '-rest-1920.webp') ? `${flat ? '' : `<source media="(prefers-reduced-motion:reduce) and (max-width:700px) and (orientation:portrait)" srcset="${f}-rest-tall-1080.webp" width="1080" height="1350">`}<source media="(prefers-reduced-motion:reduce)" srcset="${f}-rest-1920.webp 1920w, ${f}-rest-2560.webp 2560w" sizes="${at}" width="1920" height="1080">` : '';
  return `<div class="pic film f-${n}" style="--x:${x}%;--y:${y}%${flat ? '' : `;--t:${((x * 28.8 - 648) / 15.84).toFixed(1)}%`}"><picture>${calm}${flat ? '' : `<source media="(max-width:700px) and (orientation:portrait)" srcset="${f}-tall-1080.webp" width="1080" height="1350">`}<img src="${f}-${big}.webp" srcset="${w.map(k => `${f}-${k}.webp ${k}w`).join(', ')}" sizes="${at}" width="${big}" height="${big * 9 / 16}" alt="${T(s)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>${REEL.includes(n + '.mp4') ? `<video data-film="${f}.mp4"${!flat && REEL.includes(n + '-tall.mp4') ? ` data-tall="${f}-tall.mp4"` : ''}${!flat && !REEL.includes(n + '-tall.mp4') ? ' data-wide' : ''} muted loop playsinline disablepictureinpicture preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}</div>`; };
// A journey across the whole column, between two sections of the page of its own product. It is large, so nothing of it is loaded before it comes near.
export const journey = n => `<section class="field journey"><div class="shot">${film(n, '(max-width:820px) 92vw, 75vw')}</div><p class="s dim"><span class="by">${drawnBy(n)}</span></p></section>`;
// The tall cut of a rendering as a small card. The words beside it say what it stands for, so it has no text of its own. It moves while the mouse rests on it.
export const card = n => `<div class="shot"><img class="pic" src="@/film/${n}-tall-1080.webp" width="1080" height="1350" alt="" loading="lazy" decoding="async">${REEL.includes(n + '-tall.mp4') ? `<video class="pic" data-touch="@/film/${n}-tall.mp4" muted loop playsinline disablepictureinpicture preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}</div>`;
// The main action stands in a ket, |this⟩. A link that leaves the site says so with an arrow.
const away = h => /^https?:/.test(h) ? '<svg class="away-mark" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.2 8.8 8.6 1.4M2.6 1.2h6.2v6.2"/></svg>' : '';
export const btn = (h, s) => `<a class="btn" href="${h}">${s}${away(h)}</a>`, txt = (h, s) => `<a class="txt hold" href="${h}">${s}${away(h)}</a>`;
// The two actions on the front page, and the two on Careers, make a bra-ket and share the bar: ⟨this|that⟩. Everywhere else each action has a ket of its own.
export const pair = (...a) => `<span class="pair">${a.map(([h, s]) => `<a href="${h}">${s}${away(h)}</a>`).join('')}</span>`;
export const fmt = s => new Intl.DateTimeFormat(t('en-US', 'zh-CN'), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00Z'));
export const time = s => `<time datetime="${s}">${fmt(s)}</time>`;
export const lines = a => a.map(s => `<span class="ln"><i>${s}</i></span>`).join(t(' ', ''));
export const lis = a => `<ul class="dash">${a.map(x => `<li>${T(x)}</li>`).join('')}</ul>`;
// long: short names and whole paragraphs, so the text gets six of the eight columns instead of five
export const rows = (a, long) => `<dl class="rows${long ? ' long' : ''}">${a.map(([k, v, m]) => `<div><dt>${k}</dt><dd>${v}${m ? `<small>${m}</small>` : ''}</dd></div>`).join('')}</dl>`;
// A section: small line and heading on the left, content on the right.
export const sec = (tag, h, inner, o = {}) => `<section class="sec g"${o.id ? ` id="${o.id}"` : ''}><div class="a">${tag ? `<p class="tag">${tag}</p>` : ''}<h2 data-in>${h}</h2>${o.under || ''}</div><div class="body">${inner}</div></section>`;
// The gates of the original palette, in its own groups: name, what the group is called, and the word in OpenQASM where it differs from the name.
export const PALETTE = [['Pauli', 'Pauli', ['I id', 'X', 'Y', 'Z']], ['Hadamard', 'Hadamard', ['H']], ['Phase', 'Phase', ['S', 'S† sdg', '√X sx', '√X† sxdg', 'T', 'T† tdg']], ['Single-qubit rotation', '单 qubit 旋转', ['Rx', 'Ry', 'Rz', 'U']], ['Two-qubit', '双 qubit', ['CX', 'CY', 'CZ', 'SWAP', 'iSWAP', 'ECR']], ['Two-qubit rotation', '双 qubit 旋转', ['Rxx', 'Ryy', 'Rzz']], ['Three-qubit', '三 qubit', ['CCX', 'CCZ']], ['Other', '其它', ['barrier', 'measure']]];
// Three photographs cut on the slant of the logo and set side by side, in the order in which the sentence beside them names the three.
const cut = (names, at) => ['wire', 'board', 'row'].map((c, i) => photo(names[i], at).replace('class="pic"', `class="pic ${c}"`)).join('');
export const trio = () => `<figure class="trio" data-trio>${cut(['wire', 'board', 'row'], '(max-width:820px) 58vw, 30vw')}<figcaption>${[t('Quantum', '量子计算'), 'AI', 'HPC', t('Photographs: Google', '摄影：Google')].map(x => `<span>${x}</span>`).join('')}</figcaption></figure>`;
// The same three across a whole window, or in a card.
export const band = at => `<div class="trio even" data-trio>${cut(['plates', 'chips', 'hall'], at)}</div>`;
