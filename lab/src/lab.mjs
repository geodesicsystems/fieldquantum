/* The QASM lab: the circuit as a drawing and as text, the state it makes, and what a measurement of it gives, all in the visitor's browser.
   mount(element, { lang, example, css }) builds it inside an element, in a shadow tree, so that the styles of the page and of the lab
   cannot touch each other. Everything on the screen shows the state at one place in the circuit,
   the orange line. A gate that is being dragged is already part of the circuit while it hovers, so its effect is seen before it is let go. */
import { read, columns, write, insert, remove, setAngles, resize, clear, Slip, MOST } from './qasm.mjs';
import { GATES, zero, copy, apply, chances, arrow, expect, outcomes, draws, count } from './state.mjs';
import { EXAMPLES, PLAIN } from './examples.mjs';
import { WORDS, GROUPS, NAMED, START, SLIPS } from './words.mjs';
import { glyph, sign, meter } from './glyphs.mjs';
import { field } from './field.mjs';

const { PI, min, max, abs, floor, ceil, round, hypot, atan2 } = Math, clamp = (v, a, b) => min(b, max(a, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (v, d) => { const s = v.toFixed(d); return (+s === 0 ? s.replace('-', '') : s).replace('-', '−'); };
/* an angle as it is written: a simple part of pi when it is one, otherwise a number */
const angle = v => { for (const d of [1, 2, 3, 4, 6, 8, 12, 16]) { const k = v / PI * d; if (abs(k - round(k)) < 1e-6) { const n = round(k); return n === 0 ? '0' : `${n === 1 ? '' : n === -1 ? '-' : n + '*'}pi${d > 1 ? '/' + d : ''}`; } } return String(+v.toFixed(4)); };
const pretty = s => s.replace(/(\d)\s*\*\s*pi\b/gi, '$1π').replace(/\bpi\b/gi, 'π').replace(/-/g, '−').replace(/\*/g, '·');
/* none of the typefaces has this sign */
const OX = '<svg class="ox" viewBox="0 0 12 12" role="img" aria-label="⊗"><circle cx="6" cy="6" r="5.3"/><path d="M2.3 2.3l7.4 7.4M9.7 2.3L2.3 9.7"/></svg>';
const RULER = 30, TOUCH = matchMedia('(pointer:coarse)');

/* a Pauli product: "Z0", "X0 X1", "X0X1", or one letter for each qubit with q[0] on the right, "ZI" */
const pauli = (s, n) => {
  const t = s.replace(/[\s*]+/g, '').toUpperCase(), out = []; let m; if (!/^([IXYZ]\d*)*$/.test(t)) return null; if (!t || t === 'I') return out;
  if (/\d/.test(t)) { const see = new Set(); for (const x of t.matchAll(/([IXYZ])(\d*)/g)) { if (!x[2] || +x[2] >= n || see.has(x[2])) return null; see.add(x[2]); if (x[1] !== 'I') out.push([x[1], +x[2]]); } return out; }
  if (t.length > n) return null; for (m = 0; m < t.length; m++) if (t[m] !== 'I') out.unshift([t[m], t.length - 1 - m]); return out;
};
const settings = (text, n) => {
  let j; try { j = JSON.parse(text); } catch (e) { const at = /line (\d+)/.exec(e.message)?.[1] || (/position (\d+)/.exec(e.message) ? text.slice(0, +/position (\d+)/.exec(e.message)[1]).split('\n').length : 0); return { slip: ['nojson'], line: +at }; }
  const names = j?.param_names ?? [], values = j?.param_values ?? [], terms = j?.hamiltonian ?? [];
  if (!Array.isArray(names) || !Array.isArray(values) || names.length !== values.length || !names.every(x => /^[A-Za-z_]\w*$/.test(x)) || !values.every(Number.isFinite)) return { slip: ['uneven2'] };
  if (!Array.isArray(terms) || !terms.every(x => Number.isFinite(x?.coeff) && typeof x.pauli === 'string')) return { slip: ['noterm'] };
  const list = terms.map(x => ({ c: x.coeff, p: x.pauli, w: pauli(x.pauli, n) })), bad = list.find(x => !x.w); return { names, values, terms: list.filter(x => x.w), slip: bad && ['nopauli', bad.p] };
};

let made = 0;
export const mount = (host, { lang = 'zh', example = 'trotter', css = '' } = {}) => {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const id = 'lab' + ++made, still = matchMedia('(prefers-reduced-motion: reduce)'), off = new AbortController(), on = (el, types, fn, o = {}) => types.split(' ').forEach(t => el.addEventListener(t, fn, { signal: off.signal, ...o }));
  const L = () => lang === 'zh' ? 0 : 1, t = (k, ...a) => { const w = WORDS[k][L()]; return typeof w === 'function' ? w(...a) : w; };
  const slipped = e => SLIPS.at[L()](e.line) + SLIPS[e.key][L()](...e.args);

  root.innerHTML = `<style>${css}</style><div class="lab">
<div class="top"><div class="tabs ex" role="group" data-a="examples">${Object.entries({ bell: 'Bell', qaoa: 'QAOA', vqe: 'VQE', trotter: 'Trotter' }).map(([k, n]) => `<button type="button" class="say" data-ex="${k}">${n}</button>`).join('')}</div>
<div class="tools"><span class="num"><label for="${id}n" data-t="qubits"></label><button type="button" data-do="fewer" data-a="fewer">−</button><input id="${id}n" class="many" inputmode="numeric" autocomplete="off" size="2"><button type="button" data-do="more" data-a="more">+</button></span><button type="button" class="say" data-do="clear" data-t="clear"></button><button type="button" class="say" data-do="undo" data-t="undo"></button><button type="button" class="say" data-do="redo" data-t="redo"></button><button type="button" class="say" data-do="full" data-t="full"></button></div></div>
<div class="keys" role="group" data-a="gates">${GROUPS.map(([, list], i) => `<div><b data-g="${i}"></b><span>${list.map(g => `<button type="button" data-gate="${g}">${sign(g)}<i>${g}</i></button>`).join('')}</span></div>`).join('')}</div>
<div class="work"><div class="left"><div class="says"></div>
<div class="score" role="group" data-a="score"><div class="names"><button type="button" class="go" data-do="play" data-a="play"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="pl" d="M4 2.5v11L13 8z"/><path class="pa" d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg></button><div></div></div><div class="run"><svg></svg></div><div class="ends"><svg></svg></div></div>
<div class="low"><div class="code"><div class="head"><div class="tabs" role="group"><button type="button" class="say" data-text="qasm" data-t="qasm"></button><button type="button" class="say" data-text="json" data-t="params"></button></div><button type="button" class="say" data-do="copy" data-t="copy"></button></div><div class="ed"><div class="gut" aria-hidden="true"></div><div class="box"><div class="marks"></div><pre aria-hidden="true"></pre><textarea data-lenis-prevent spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div></div><p class="slip" role="status"></p></div>
<div class="res"><div class="head"><div class="tabs" role="group" data-a="mode"><button type="button" class="say" data-mode="sample">sample</button><button type="button" class="say" data-mode="expectation">expectation</button></div><span class="num shots"><label for="${id}s">shots</label><input id="${id}s" class="times" inputmode="numeric" autocomplete="off" size="6"><button type="button" class="dice" data-do="again" data-a="again"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 6.2A5.6 5.6 0 1 0 13.6 9M13.6 2.6v3.9H9.7"/></svg></button></span></div><div class="out"></div></div></div></div>
<div class="right"><div class="ket"><svg class="bra" aria-hidden="true"><path/></svg><canvas role="img"></canvas><svg class="end" aria-hidden="true"><path/></svg></div><p class="amp"></p></div></div><p class="sr" role="status"></p></div>`;
  const lab = root.querySelector('.lab'), $ = s => lab.querySelector(s), $$ = s => [...lab.querySelectorAll(s)];
  const says = $('.says'), run = $('.run'), svg = $('.run svg'), names = $('.names div'), ends = $('.ends svg'), box = $('textarea'), pre = $('pre'), gut = $('.gut'), marks = $('.marks'), slip = $('.slip'), out = $('.out'), amp = $('.amp'), canvas = $('canvas'), told = $('.sr'), F = field(canvas);

  /* ---- what the lab holds. `qasm` is the text; P is the last program that could be read from it ---- */
  const S = { ex: example, mode: 'sample', shots: 1024, text: 'qasm', qasm: '', json: PLAIN, P: null, J: null, cols: 0, t: 0, end: true, playing: false, sel: -1, arm: null, lit: -1, over: -1, e: null, je: null, u: null, upto: 1, param: 0 };
  const past = [], future = [], snap = () => ({ qasm: S.qasm, json: S.json, mode: S.mode, shots: S.shots, ex: S.ex }); let kept = null, typed = 0;
  /* remembers the state before a change. Typing within a second counts as one change */
  const keep = (typing = false) => { const now = performance.now(); if (typing && now - typed < 1000 && past.length) { typed = now; return; } typed = typing ? now : 0; past.push(kept); if (past.length > 200) past.shift(); future.length = 0; };

  /* ---- the state at any place of the circuit. Some of the states between the columns are kept, so that going back is quick ---- */
  let table = [], held = new Map(), stride = 1, scratch = null, sweep = 0;
  const before = c => { let k = c; while (k > 0 && !held.has(k)) k--; if (!held.has(0)) held.set(0, zero(S.P.n)); if (k === c) return held.get(c); const s = copy(held.get(k)); for (; k < c; k++) { for (const o of table[k]) apply(s, o); if ((k + 1) % stride === 0 && k + 1 < c) held.set(k + 1, copy(s)); } held.set(c, s); if (held.size > 90) for (const h of held.keys()) if (h && h % stride && h !== c) { held.delete(h); if (held.size < 70) break; } return s; };
  const stateAt = at => { const c = min(floor(at + 1e-9), S.cols), f = at - c; if (f < 1e-6 || c >= S.cols) return before(c); scratch = scratch?.n === S.P.n ? scratch : zero(S.P.n); copy(before(c), scratch); const e = f * f * (3 - 2 * f); for (const o of table[c]) apply(scratch, o, e); return scratch; };
  const build = () => { S.cols = columns(S.P.ops, S.P.n); table = Array.from({ length: S.cols }, () => []); for (const o of S.P.ops) table[o.col].push(o); held = new Map(); stride = max(1, ceil(S.cols * 2 ** S.P.n / 2 ** 21)); };

  /* ---- reading the text, and showing what it says ---- */
  const theirs = () => EXAMPLES[S.ex]?.qasm === S.qasm ? S.ex : '';
  const known = () => Object.fromEntries((S.J?.names || []).map((n, i) => [n, S.J.values[i]]));
  /* sel: where in the text the gate starts that is to be selected; which: its number, when the statement stands for several */
  const take = ({ sel, which = 0, fresh = false } = {}) => {
    const old = S.P, was = old?.ops[S.sel];
    S.J = settings(S.json, 16); S.je = S.J.slip ? S.J : null; if (!S.J.names) { S.J.names = []; S.J.values = []; S.J.terms = []; }
    try { S.P = read(S.qasm, known()); S.e = null; } catch (e) { if (!(e instanceof Slip)) throw e; S.e = e; if (!S.P) S.P = read('qreg q[1];'); }
    if (!S.e) { const j = settings(S.json, S.P.n); if (j.slip && !S.je) S.je = j; if (j.terms) S.J.terms = j.terms; build(); S.sel = sel === undefined ? (was && !fresh ? S.P.ops.findIndex(o => o.name === was.name && o.st === was.st && o.k === was.k) : -1) : S.P.ops.findIndex(o => S.P.stmts[o.st].from === sel && o.k === which); }
    S.t = S.end ? S.cols : min(S.t, S.cols); if (S.lit >= 2 ** S.P.n) S.lit = -1;
    if (S.P.n !== old?.n || fresh) fit();
    drawScore(fresh); trim(); drawCode(); drawSays(); drawResults(); tools(); wake(); clearTimeout(sweep); sweep = setTimeout(() => { tint(); curve(); }, S.P.n > 11 ? 120 : 0);
  };
  const settle = () => { kept = snap(); };
  const change = (patch, how) => { keep(how?.typing); Object.assign(S, patch); take(how); settle(); };
  const go = s => { Object.assign(S, s); take(); settle(); if (root.activeElement !== box) return; };
  const undo = () => { if (!past.length) return; future.push(snap()); go(past.pop()); }, redo = () => { if (!future.length) return; past.push(snap()); go(future.pop()); };
  const load = (k, first) => { const e = EXAMPLES[k]; if (!first) keep(); Object.assign(S, { ex: k, qasm: e.qasm, json: e.json || PLAIN, mode: e.mode, shots: e.shots, text: 'qasm', end: true, sel: -1, param: 0, lit: -1 }); S.u = draws(S.shots); take({ fresh: true }); settle(); if (still.matches) return; S.t = 0; S.end = false; if (!first) return play(true); seen.observe($('.score')); };
  /* the first time it plays by itself once most of the circuit, or of what fits on the screen, has come into view */
  const seen = new IntersectionObserver(([e]) => { if (e.intersectionRect.height > .6 * min(e.boundingClientRect.height, e.rootBounds?.height || innerHeight)) { seen.disconnect(); if (!S.t && !S.end && !past.length) play(true); } }, { threshold: [0, .15, .3, .45, .6, .75, .9] });

  /* ---- the drawing ---- */
  let W = 44, H = 44, G = 15, width = 0; const X = c => round((c + .5) * W) + .5, Y = q => RULER + round((q + .5) * H) + .5, nodes = new Map();
  const drawScore = fresh => {
    const { P } = S, n = P.n; lab.classList.toggle('stale', !!S.e); 
    /* what is read, on the right of the wires; its width depends on the size of the gates, and that on the room the wires have */
    const reads = P.reads.length ? new Set(P.reads.map(r => r.q)) : S.mode === 'sample' ? new Set(Array(n).keys()) : new Set(), R = () => min(13, G - 1), full = $('.score').clientWidth, slim = full < 480, meters = reads.size && !slim, side = () => (meters ? 2 * G + 16 : 6) + 2 * R() + (slim ? 40 : 60);
    names.innerHTML = Array.from({ length: n }, (_, q) => { const r = P.qregs.findLast(r => q >= r.at); return `<span style="height:${H}px">${esc(r.name)}[${q - r.at}]</span>`; }).join('');
    const all = floor(full - $('.names').getBoundingClientRect().width), need = max(S.cols + .7, 6); G = floor(min(H - 9, 44) / 2); for (let k = 0; k < 2; k++) { W = clamp(floor((all - side()) / need), 30, 74); G = floor(min(H - 9, W - 7, 44) / 2); } const room = all - side(); width = max(room, ceil(need * W));
    const h = RULER + n * H + 8; svg.setAttribute('width', width); svg.setAttribute('height', h);
    if (!svg.firstChild) svg.innerHTML = `<defs></defs><g class="ruler"></g><g class="wires"></g><g class="ops"></g><rect class="veil" y="${RULER}"/><g class="pick"></g><g class="here" role="slider" tabindex="0"><rect class="grab" y="0" height="${RULER}" width="64" x="-32"/><path class="stem"/><g class="tag"><path class="bk"/><text y="15"></text></g></g>`;
    let r = ''; for (let c = 0; c <= floor(width / W); c++) r += `<path d="M${c * W + .5} ${RULER - (c % 5 ? 4 : 7)}V${RULER}"/>`; $('.ruler').innerHTML = r;
    $('.wires').innerHTML = Array.from({ length: n }, (_, q) => `<rect x="0" y="${Y(q) - .5}" width="${width}" height="1" fill="url(#${id}w${q})"/>`).join('');
    $('defs').innerHTML = Array.from({ length: n }, (_, q) => `<linearGradient id="${id}w${q}" gradientUnits="userSpaceOnUse" x1="0" x2="${width}" y1="0" y2="0"><stop offset="0" stop-color="#f2f2ef" stop-opacity=".5"/></linearGradient>`).join('');
    /* gates that were there before slide to their new place; the key is the gate, its qubits and how many like it came before */
    const seen = new Map(), live = new Set(), ops = $('.ops'); P.ops.forEach((o, i) => {
      const sig = o.name + ':' + o.q.join(), k = seen.get(sig) || 0; seen.set(sig, k + 1); const key = sig + '#' + k; live.add(key); let g = nodes.get(key);
      const body = glyph(o, o.q.map(Y), G) + o.q.map((q, e) => `<rect class="hit${e < o.q.length - 1 && !o.idle && !o.own ? ' pull' : ''}" data-e="${e}" x="${-W / 2}" y="${Y(q) - H / 2}" width="${W}" height="${H}"/>`).join('') + (o.q.length > 1 ? `<rect class="hit" data-e="-1" x="-9" y="${min(...o.q.map(Y))}" width="18" height="${max(...o.q.map(Y)) - min(...o.q.map(Y))}"/>` : '');
      if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'op' + (fresh ? ' in' : ' new')); g.setAttribute('role', 'button'); nodes.set(key, g); g.style.setProperty('--c', o.col); }
      if (g.body !== body) { g.innerHTML = body; g.body = body; } g.dataset.i = i; g.style.transform = `translateX(${X(o.col)}px)`; g.setAttribute('tabindex', i === max(0, S.sel) ? 0 : -1); g.setAttribute('aria-label', `${write(P, o.name, o.w, o.q).slice(0, -1)}, ${NAMED[o.name]?.[0] || o.name}, ${t('column')} ${o.col}`);
      if (ops.children[i] !== g) ops.insertBefore(g, ops.children[i] || null);
    }); for (const [k, g] of nodes) if (!live.has(k)) { g.remove(); nodes.delete(k); }
    /* the meter, where the qubit points, and the chance of reading 1 */
    const w = side(), rr = R(), m = w - 2 * rr - (slim ? 40 : 60); ends.digits = slim ? 0 : 1; ends.setAttribute('width', w); ends.setAttribute('height', h);
    ends.innerHTML = `<text class="cap" x="${w - 1}" y="17" text-anchor="end">P(1)</text>` + Array.from({ length: n }, (_, q) => `<path class="tail" d="M0 ${Y(q)}H${m + 1}"/>${meters && reads.has(q) ? `<g transform="translate(${G + 4.5},0)">${meter(Y(q), G)}</g>` : ''}<g transform="translate(${m + rr + 2},${Y(q)})"><circle class="rim" r="${rr}"/><path class="half" d="M0 ${-rr}A${rr} ${rr} 0 0 1 0 ${rr}z"/><circle class="mid" r="1"/></g><text x="${w - 1}" y="${Y(q) + 5}" text-anchor="end"></text><rect class="hit" data-q="${q}" y="${Y(q) - H / 2}" width="${w}" height="${H}"/>`).join('');
    ends.parts = [...ends.querySelectorAll('.half')].map((h, q) => [h, ends.querySelectorAll('text:not(.cap)')[q]]); pick();
  };
  /* the wires are as bright as the qubit is sure of itself: the length of its arrow, 1 when it is on its own, 0 when fully entangled */
  const tint = () => {
    const { P } = S, n = P.n, mine = held; let c = 0; const grads = $$('defs linearGradient'), stops = grads.map(() => '');
    const step = () => { const t0 = performance.now(); while (c <= S.cols) { if (held !== mine) return; const s = before(c); for (let q = 0; q < n; q++) stops[q] += `<stop offset="${(c * W / width).toFixed(5)}" stop-color="#f2f2ef" stop-opacity="${(.2 + .72 * hypot(...arrow(s, q))).toFixed(3)}"/>`; c++; if (performance.now() - t0 > 12 && c <= S.cols) { sweep = setTimeout(step, 8); return; } } grads.forEach((g, q) => { g.innerHTML = stops[q]; }); }; step();
  };
  const pick = () => { const o = S.P.ops[S.sel], g = $('.pick'); for (const [, n] of nodes) n.classList.toggle('on', +n.dataset.i === S.sel); if (!o) { g.innerHTML = ''; return; } const lo = min(...o.q), hi = max(...o.q), e = G + 4, a = Y(lo) - e, b = Y(hi) + e, w = 5; g.innerHTML = `<path d="M${-e + w - 2} ${a}L${-e - 2} ${(a + b) / 2}L${-e + w - 2} ${b}M${e - w + 2} ${a}L${e + 2} ${(a + b) / 2}L${e - w + 2} ${b}"/>`; g.style.transform = `translateX(${X(o.col)}px)`; };

  const chosen = () => { pick(); drawSays(); drawCode(); const o = S.P.ops[S.sel]; if (o && S.text === 'qasm' && !S.e && root.activeElement !== box) reveal(o.line); };

  /* ---- everything that changes while the line moves ---- */
  let raf = 0, last = 0, ranked = 0; const wake = () => { raf ||= requestAnimationFrame(frame); };
  const frame = now => {
    raf = 0; const dt = clamp(now - last, 0, 60); last = now;
    if (S.playing) { S.t = min(S.cols, S.t + dt / clamp(4600 / max(1, S.cols), 90, 760)); if (S.t >= S.cols) { S.t = S.cols; S.end = true; playing(false); } follow(); }
    if (S.upto < 1) S.upto = min(1, S.upto + dt / 620); show(); if (S.playing || S.upto < 1) wake();
  };
  const show = () => {
    const { P } = S, n = P.n, s = stateAt(S.t), x = clamp(round(S.t * W) + .5, 1.5, width - 1.5), h = RULER + n * H + 8, head = $('.here'), c = min(S.cols, floor(S.t + 1e-6));
    head.style.transform = `translateX(${x}px)`; if (head.h !== h) { head.h = h; head.querySelector('.stem').setAttribute('d', `M0 ${RULER - 8}V${h}`); } const label = String(c); if (head.n !== label) { head.n = label; const w = head.w = 5 + label.length * 4; head.querySelector('text').textContent = label; head.querySelector('.bk').setAttribute('d', `M${-w - 1} 3l-4 7.5l4 7.5M${w + 1} 3l4 7.5l-4 7.5`); head.setAttribute('aria-valuenow', c); head.setAttribute('aria-valuetext', `${t('column')} ${c} / ${S.cols}`); markLines(c); } head.setAttribute('aria-valuemax', S.cols);
    /* at either end the number waits inside until the line has come to its middle */
    const off = max(0, head.w + 7 - x) - max(0, head.w + 7 - width + x); if (head.off !== off) { head.off = off; head.querySelector('.tag').setAttribute('transform', `translate(${off} 0)`); }
    const veil = $('.veil'); veil.setAttribute('x', x); veil.setAttribute('width', S.t < S.cols ? max(0, width - x) : 0); veil.setAttribute('height', n * H + 8);
    const p = chances(s); ends.parts?.forEach(([half, text], q) => { const [ax, ay, az] = arrow(s, q), r = hypot(ax, ay); half.setAttribute('transform', `rotate(${(-atan2(ay, ax) * 180 / PI).toFixed(1)}) scale(${r < .02 ? 0 : r.toFixed(3)})`); const v = num(max(0, 1 - az) * 50, ends.digits) + '%'; if (text.textContent !== v) text.textContent = v; });
    if (S.over >= 0 && !S.e) { const a = says.querySelectorAll('.arrow span'); arrow(s, S.over).forEach((v, k) => { if (a[k]) a[k].textContent = `⟨${'XYZ'[k]}⟩ = ${num(v, 3)}`; }); }
    F.draw(s, S.lit); results(s, p); amplitude(s, p);
  };
  const playing = v => { S.playing = v; lab.classList.toggle('plays', v); const b = $('[data-do=play]'); b.setAttribute('aria-label', t(v ? 'pause' : 'play')); if (!v) tell(); };
  const play = again => { if (S.playing && !again) return playing(false); if (S.t >= S.cols) S.t = 0; S.end = false; last = performance.now(); playing(true); wake(); };
  const seek = v => { S.t = clamp(v, 0, S.cols); S.end = S.t >= S.cols; if (S.playing) playing(false); wake(); };
  const follow = () => { const x = S.t * W, a = run.scrollLeft, w = run.clientWidth; if (width <= w) return; if (x > a + w * .8) run.scrollLeft = x - w * .8; else if (x < a) run.scrollLeft = max(0, x - 40); };

  /* ---- the line of words above the circuit: the task, the gate that is pointed at, or the one that is selected ---- */
  const drawSays = point => {
    const o = S.P.ops[S.sel], key = point || S.arm; if (says.contains(root.activeElement) && o && says.op === S.sel && !point) return refresh(o); says.op = -1;
    if (S.e) { says.innerHTML = `<p class="warn">${t('stale')}</p>`; return; }
    if (S.over >= 0) { const r = S.P.qregs.findLast(r => S.over >= r.at); says.innerHTML = `<p class="arrow"><b>${esc(r.name)}[${S.over - r.at}]</b><span></span><span></span><span></span></p>`; wake(); return; }
    if (key) { const [name, zh, en] = NAMED[key]; says.innerHTML = `<p><b>${esc(name)}</b><span>${esc(L() ? en : zh).replace('⊗', OX)}</span><span>${t('hint')}</span></p>`; return; }
    if (!o) { says.innerHTML = `<p class="task">${t(theirs() || 'bell')}</p>`; return; }
    const more = NAMED[o.name] ? NAMED[o.name][L() ? 2 : 1] : '', role = i => { const c = o.own ? 0 : GATES[o.name]?.c || 0; return o.q.length < 2 ? 'q' : i < c ? 'ctrl' : c ? 'target' : 'q' + i; };
    says.innerHTML = `<form><b title="${esc(more)}">${esc(NAMED[o.name]?.[0].replace(/\(.*\)/, '').trim() || o.name)}</b>${o.w.map((w, i) => `<label><span>${o.w.length < 2 ? 'θ' : ['θ', 'φ', 'λ', 'γ'][i]}</span><input class="ang" data-k="${i}" value="${esc(w)}" size="7" autocomplete="off" spellcheck="false"></label>`).join('')}${o.w.length === 1 && Number.isFinite(+o.a[0]) && !/[a-z_]/i.test(o.w[0].replace(/\bpi\b/gi, '')) ? `<input type="range" class="turn" min="-1" max="1" step="any" value="${o.a[0] / 2 / PI}" aria-label="θ">` : ''}${o.idle ? '' : o.q.map((q, i) => `<label><span>${role(i)}</span><input class="wire" data-k="${i}" value="${q}" size="2" inputmode="numeric" autocomplete="off"></label>`).join('')}<label class="col"><span>${t('column')}</span><input class="when" value="${o.col}" size="2" inputmode="numeric" autocomplete="off"></label><button type="button" class="say" data-do="remove">${t('remove')}</button></form>`; says.op = S.sel;
  };
  const refresh = o => { const a = root.activeElement; for (const i of says.querySelectorAll('.ang')) if (i !== a) i.value = o.w[i.dataset.k]; for (const i of says.querySelectorAll('.wire')) if (i !== a) i.value = o.q[i.dataset.k]; const c = says.querySelector('.when'), r = says.querySelector('.turn'); if (c && c !== a) c.value = o.col; if (r && r !== a) r.value = o.a[0] / 2 / PI; };

  /* ---- the text, coloured by shade only, with its line numbers ---- */
  const source = () => S.text === 'qasm' ? S.qasm : S.json, LINE = () => parseFloat(getComputedStyle(pre).lineHeight) || 21;
  const drawCode = () => {
    if (S.mode === 'sample' && S.text === 'json') S.text = 'qasm'; const text = source(); if (box.value !== text) { const at = [box.selectionStart, box.selectionEnd]; box.value = text; if (root.activeElement === box) box.setSelectionRange(...at); }
    box.setAttribute('aria-label', t(S.text === 'qasm' ? 'code' : 'params')); const o = S.P.ops[S.sel], st = o && !S.e && S.text === 'qasm' ? S.P.stmts[o.st] : null, bad = S.text === 'qasm' && S.e;
    const cls = (m, w, i) => m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] ? (/^(OPENQASM|include|qreg|creg|gate|measure|barrier|opaque|if|reset)$/.test(w) ? 'k' : /^\s*[[\]]/.test(text.slice(i + w.length)) || /^(q|c)$/.test(w) ? 'r' : 'g') : 'p';
    let h = '', i = 0; const re = /(\/\/[^\n]*|#[^\n]*)|("[^"\n]*"?)|((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*)|(\s+)|[^]/g, cuts = [st && [st.from, st.to, 'sel'], bad && [bad.from, max(bad.to, bad.from + 1), 'bad']].filter(Boolean);
    for (const m of text.matchAll(re)) { const w = m[0], a = m.index; for (const [from, to, c] of cuts) { if (a === from) h += `<mark class="${c}">`; } h += m[5] ? w : `<i class="${cls(m, w, a)}">${esc(w)}</i>`; for (const [from, to] of cuts) if (a + w.length === to && a >= from) h += '</mark>'; i = a; }
    pre.innerHTML = h + '\n'; const rows = text.split('\n').length; if (gut.childElementCount !== rows) gut.innerHTML = Array.from({ length: rows }, (_, k) => `<span>${k + 1}</span>`).join('');
    slip.textContent = S.text === 'qasm' ? (S.e ? slipped(S.e) : '') : S.je?.slip ? (S.je.line ? SLIPS.at[L()](S.je.line) : '') + t(...S.je.slip) : ''; $$('[data-text]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.text === S.text); b.hidden = b.dataset.text === 'json' && S.mode === 'sample'; }); $('.here').n = null; under(); roll();
  };
  /* the lines whose gates the orange line is passing */
  const markLines = c => { const rows = new Set(S.text === 'qasm' && !S.e && c < S.cols ? table[c]?.map(o => o.line) : []); [...gut.children].forEach((g, k) => g.classList.toggle('now', rows.has(k + 1))); if (S.playing && rows.size) { const l = LINE(), y = (min(...rows) - 1) * l; if (y < box.scrollTop || y > box.scrollTop + box.clientHeight - 3 * l) reveal(min(...rows)); } };
  /* brings a line into view, and lets no line be cut at the top */
  const reveal = line => { const l = LINE(), y = (line - 1) * l, h = box.clientHeight; if (S.playing || y < box.scrollTop || y > box.scrollTop + h - l) box.scrollTop = max(0, round((y - h * .3) / l) * l); };
  const under = () => { const free = box.clientHeight - (source().split('\n').length + .4) * LINE(); slip.style.transform = free > 0 ? `translateY(${-floor(free)}px)` : ''; };
  const roll = () => { pre.style.transform = `translate(${-box.scrollLeft}px,${-box.scrollTop}px)`; gut.style.transform = `translateY(${-box.scrollTop}px)`; };

  /* ---- what a measurement gives ---- */
  const bits = () => S.P.reads.length ? S.P.reads.map(r => r.q) : Array.from({ length: S.P.n }, (_, q) => q);
  const drawResults = () => {
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode)); $('.shots').hidden = S.mode !== 'sample'; const s = $('.times'); if (root.activeElement !== s) s.value = S.shots; ranked = 0; out.className = 'out ' + S.mode;
    if (S.mode === 'sample') { const room = getComputedStyle(lab).getPropertyValue('--wide').trim() === '1' ? max(3, floor((out.clientHeight || 260) / ROW)) : 9, all = 2 ** bits().length, k = min(all, room - 1); out.innerHTML = `<ol>${'<li><b class="kt"></b><span class="track"><i></i><u></u></span><span></span><span></span></li>'.repeat(k)}</ol><p class="rest"><span></span><span><u></u>${t('exact')}</span></p>`; out.rows = [...out.querySelectorAll('li')]; return; }
    const { terms, names, values } = S.J, used = names.map((n, i) => [n, i]).filter(([n]) => S.P.used.has(n)); S.param = used.some(u => u[1] === S.param) ? S.param : used[0]?.[1] ?? -1;
    out.innerHTML = `<p class="mean"><b class="bk3"><i>ψ</i><i>H</i><i>ψ</i></b><span></span></p>${used.length ? `<div class="plot" role="slider" tabindex="0"><svg></svg></div><p class="pars">${used.map(([n, i]) => `<button type="button" data-par="${i}" aria-pressed="${i === S.param}">${esc(n)}<span>${num(values[i], 4)}</span></button>`).join('')}</p>` : ''}<ol class="terms" data-lenis-prevent tabindex="0">${terms.map(x => `<li><span>${num(x.c, 4)}</span><b>${x.w.length ? x.w.map(([l, q]) => `${l}<sub>${q}</sub>`).join('') : 'I'}</b><span class="track two"><i></i></span><span></span></li>`).join('')}</ol>`; out.rows = [...out.querySelectorAll('li')]; if (S.curve) plot();
  };
  let ROW = 27, tick = 0;
  const results = (s, p) => {
    if (S.mode !== 'sample') { let e = 0; S.J.terms.forEach((x, k) => { const v = expect(s, x.w), li = out.rows[k]; e += x.c * v; if (!li) return; const i = li.children[2].firstChild; i.style.left = 50 + min(0, v) * 50 + '%'; i.style.width = abs(v) * 50 + '%'; const w = num(v, 3); if (li.lastChild.textContent !== w) li.lastChild.textContent = w; }); const m = out.querySelector('.mean span'); if (m) m.textContent = '= ' + num(e, 4); S.energy = e; dotAt(); return; }
    const read = bits(), q = outcomes(p, read, S.P.n), seen = count(q, S.u, max(1, round(S.shots * S.upto))), now = performance.now(), k = out.rows.length;
    /* the likeliest come first. While the line moves, the order is only looked at a few times a second, so that it can be read */
    if (!ranked || !out.order || out.order.some(i => i >= q.length) || now - tick > (S.playing || S.upto < 1 ? 160 : 0)) { tick = now; ranked = 1; const all = q.length <= 8 && q.length <= k; out.order = all ? [...q.keys()] : top(q, seen, k); }
    let big = 0; for (const i of out.order) big = max(big, seen[i] / (S.shots * S.upto), q[i]); let rest = 0; for (let i = 0; i < q.length; i++) if (seen[i]) rest++;
    out.rows.forEach((li, r) => { const i = out.order[r]; li.hidden = i === undefined; if (li.hidden) return; const [b, tr, c, pc] = li.children, name = i.toString(2).padStart(read.length, '0'), n = seen[i], share = n / max(1, round(S.shots * S.upto)); if (b.textContent !== name) b.textContent = name; if (n) rest--; li.dataset.i = i; li.classList.toggle('nil', !n); li.classList.toggle('lit', i === S.lit && read.length === S.P.n); tr.firstChild.style.transform = `scaleX(${big ? (share / big).toFixed(4) : 0})`; tr.lastChild.style.left = (big ? q[i] / big * 100 : 0).toFixed(2) + '%'; c.textContent = n.toLocaleString('en-US'); pc.textContent = num(share * 100, 1) + '%'; });
    const m = out.querySelector('.rest span'); if (m) m.textContent = rest > 0 ? t('rest', rest) : '';
  };
  const top = (q, seen, k) => { const best = []; for (let i = 0; i < q.length; i++) { const v = seen[i] + q[i]; if (v < 1e-9 || (best.length === k && v <= best[k - 1][0])) continue; let j = best.length; while (j && best[j - 1][0] < v) j--; best.splice(j, 0, [v, i]); if (best.length > k) best.pop(); } return best.map(b => b[1]); };

  /* the expectation value against one parameter, over a whole turn. Only the gates from the first one that depends on it are run again */
  let job = 0; const curve = () => {
    clearTimeout(job); S.curve = null; if (S.mode === 'sample' || S.e || S.param < 0) return; const name = S.J.names[S.param], here = known(), P0 = S.P, other = read(S.qasm, { ...here, [name]: here[name] + .7 }), from = P0.ops.findIndex((o, i) => JSON.stringify(o, ['a', 'body']) !== JSON.stringify(other.ops[i], ['a', 'body'])); if (from < 0) return;
    const base = zero(P0.n); for (let i = 0; i < from; i++) apply(base, P0.ops[i]); const N = 96, ys = new Float64Array(N + 1), s = zero(P0.n); let k = 0;
    const step = () => { const t0 = performance.now(); while (k <= N) { const P = read(S.qasm, { ...here, [name]: (k / N * 2 - 1) * PI }); copy(base, s); for (let i = from; i < P.ops.length; i++) apply(s, P.ops[i]); ys[k] = S.J.terms.reduce((e, x) => e + x.c * expect(s, x.w), 0); k++; if (performance.now() - t0 > 12) { if (S.P === P0) job = setTimeout(step, 6); return; } } S.curve = ys; plot(); }; step();
  };
  const plot = () => { const el = out.querySelector('.plot'); if (!el || !S.curve) return; const w = el.clientWidth, h = el.clientHeight, ys = S.curve, lo = min(...ys), hi = max(...ys), d = hi - lo || 1, y = v => 10 + (hi - v) / d * (h - 34), low = ys.indexOf(lo); el.y = y; el.w = w; el.firstChild.setAttribute('viewBox', `0 0 ${w} ${h}`); el.firstChild.innerHTML = `<path class="ax" d="M0 ${h - 18.5}H${w}M.5 ${h - 18}v5M${w / 2} ${h - 18}v5M${w - .5} ${h - 18}v5"/><text x="0" y="${h - 1}">−π</text><text x="${w / 2}" y="${h - 1}" text-anchor="middle">0</text><text x="${w}" y="${h - 1}" text-anchor="end">π</text><path class="cv" d="M${[...ys].map((v, i) => `${(i / (ys.length - 1) * w).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}"/><path class="st"/><circle class="dt" r="4.5"/>`; el.low = low; dotAt(); };
  const dotAt = () => { const el = out.querySelector('.plot'), c = el?.querySelector('.dt'); if (!c) return; const v = S.J.values[S.param], x = (clamp(v, -PI, PI) / PI + 1) / 2 * el.w, whole = S.t >= S.cols; el.classList.toggle('part', !whole); if (whole) { c.setAttribute('cx', x); c.setAttribute('cy', el.y(S.energy)); el.querySelector('.st').setAttribute('d', `M${x.toFixed(1)} ${el.y(S.energy).toFixed(1)}V${el.clientHeight - 18}`); } el.setAttribute('aria-label', S.J.names[S.param]); el.setAttribute('aria-valuemin', -3.1416); el.setAttribute('aria-valuemax', 3.1416); el.setAttribute('aria-valuenow', +v.toFixed(4)); el.setAttribute('aria-valuetext', `${num(v, 4)}: ${num(S.energy, 4)}`); };
  /* a new value for a parameter goes into the JSON where it stands. The plot stays: only the point on it moves */
  const setPar = (i, v, typing = true) => { const m = /"param_values"\s*:\s*\[([^\]]*)\]/.exec(S.json); if (!m) return; const at = m.index + m[0].lastIndexOf('[') + 1, parts = m[1].split(','); parts[i] = parts[i].replace(/[^\s]+/, String(+v.toFixed(4))); const line = S.curve, end = S.end; keep(typing); S.json = S.json.slice(0, at) + parts.join(',') + S.json.slice(at + m[1].length); S.J.values[i] = +v.toFixed(4); S.P = read(S.qasm, known()); build(); S.t = end ? S.cols : S.t; S.curve = line; const b = out.querySelector(`[data-par="${i}"] span`); if (b) b.textContent = num(S.J.values[i], 4); drawCode(); tools(); settle(); wake(); clearTimeout(sweep); sweep = setTimeout(tint, 120); };

  /* ---- the field ---- */
  const amplitude = (s, p) => {
    const i = S.lit, n = S.P.n; if (i < 0) { if (amp.k !== 'rest' + lang) { amp.k = 'rest' + lang; amp.innerHTML = `<svg viewBox="-9 -9 18 18" aria-hidden="true"><circle class="rim" r="8"/><path class="half" d="M0 -8A8 8 0 0 1 0 8z"/></svg><span>${t('area')}</span><span>${t('side')}</span>`; } return; }
    const re = s.re[i], im = s.im[i], w = i.toString(2).padStart(n, '0'); amp.k = 'at'; amp.innerHTML = `<b class="bk2"><i class="m">${w}</i><i>ψ</i></b><span>= ${num(re, 4)} ${im < -5e-5 ? '−' : '+'} ${num(abs(im), 4)}<em>i</em></span><span class="pc">P = ${num(p[i] * 100, 2)}%</span>`;
  };
  const fit = () => {
    const cs = getComputedStyle(lab), wide = cs.getPropertyValue('--wide').trim() === '1', right = $('.right'), score = $('.score'), n = S.P?.n || 1; score.style.display = 'none'; /* the height there is when the circuit asks for none */ const free = wide ? $('.work').clientHeight || 640 : 0; score.style.display = ''; ROW = parseFloat(cs.getPropertyValue('--row')) || 27; if (wide) { H = clamp(floor((free - 56 - RULER - 8 - 270) / n / 2) * 2, 28, 60); } else H = TOUCH.matches ? clamp(floor(420 / n / 2) * 2, 40, 48) : clamp(floor(420 / n / 2) * 2, 32, 48);
    const side = min(right.clientWidth - 56, wide ? max(300, free - 72) : 9999), d = F.fit(side, n), k = $('.ket'), tall = max(d.h, 60), wing = clamp(tall * .055, 10, 26); k.style.height = (wide ? min(right.clientWidth - 56, side) : d.h) + 'px';
    for (const [e, path] of [['.bra', `M0 0h1.5v${tall}H0z`], ['.end', `M1 0L${wing} ${tall / 2}L1 ${tall}`]]) { const v = $(e); v.setAttribute('width', e === '.bra' ? 2 : wing + 2); v.setAttribute('height', tall); v.firstChild.setAttribute('d', path); }
  };
  /* the code shows whole lines only */
  const trim = () => { const ed = $('.ed'), code = $('.code'), wide = getComputedStyle(lab).getPropertyValue('--wide').trim() === '1'; ed.style.flex = ed.style.height = ''; if (!wide) return; const l = LINE(), h = floor((code.getBoundingClientRect().bottom - ed.getBoundingClientRect().top - slip.offsetHeight) / l) * l; ed.style.flex = 'none'; ed.style.height = max(4 * l, h) + 'px'; };
  const tell = () => { clearTimeout(tell.w); tell.w = setTimeout(() => { if (S.e || S.playing || !S.P) return; const o = out.order, s = S.mode === 'sample' && o ? o.slice(0, 4).map(i => i.toString(2).padStart(bits().length, '0') + ' ' + out.rows[o.indexOf(i)]?.lastChild.textContent).join(', ') : `H ${num(S.energy ?? 0, 4)}`; told.textContent = s; canvas.setAttribute('aria-label', `${t('state')}: ${s}`); }, 500); };
  const tools = () => { const n = $('.many'); if (root.activeElement !== n) n.value = S.P.n; $('[data-do=fewer]').disabled = S.P.n < 2 || !!S.e; $('[data-do=more]').disabled = S.P.n >= MOST || !!S.e; $('[data-do=undo]').disabled = !past.length; $('[data-do=redo]').disabled = !future.length; $('[data-do=clear]').disabled = !S.P.ops.length || !!S.e; $$('[data-ex]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ex === theirs())); $$('[data-gate]').forEach(b => { b.setAttribute('aria-pressed', S.arm === b.dataset.gate); b.disabled = !!S.e; }); lab.classList.toggle('armed', !!S.arm); tell(); };

  /* ---- changing the circuit by hand ---- */
  const place = (P, name, w, q, col) => { const n = P.n, top = min(...q), low = max(...q), by = top < 0 ? -top : low >= n ? n - 1 - low : 0; return insert(P, name, w, q.map(k => k + by), clamp(col, 0, S.cols + 1)); };
  const lift = op => { const P = read(remove(S.P, op), known()); columns(P.ops, P.n); return P; };
  /* puts a text on trial: shown and simulated, but not yet remembered */
  const trial = (text, how) => { if (text === S.qasm && how?.sel === undefined) return; S.qasm = text; take(how); }, back = () => { if (S.qasm !== kept.qasm) { S.qasm = kept.qasm; take({ sel: -1 }); } };
  const accept = () => { if (S.qasm === kept.qasm) return; past.push(kept); future.length = 0; typed = 0; settle(); tools(); };
  const angles = (op, w) => { const [text, sel] = setAngles(S.P, op, w); change({ qasm: text }, { sel, which: 0, typing: true }); };
  const move = (op, q, col) => { const P = lift(op), [text, sel] = insert(P, op.name, op.w, q, col); change({ qasm: text }, { sel }); };
  const drop = op => change({ qasm: remove(S.P, op) }, { sel: -1 });

  const hit = e => e.composedPath()[0];
  const spot = e => { const r = svg.getBoundingClientRect(), v = run.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return { x, y, col: clamp(floor(x / W), 0, S.cols), row: clamp(floor((y - RULER) / H), 0, S.P.n - 1), inside: e.clientX > v.left - 30 && e.clientX < v.right + 30 && y > RULER - 26 && y < RULER + S.P.n * H + 26 }; };
  let drag = null; const ghost = document.createElement('div'); ghost.className = 'labghost'; root.append(ghost);
  const enough = name => { const need = GATES[name]?.q ?? 1; if (need <= S.P.n) return S.P; const P = read(resize(S.P, need), known()); columns(P.ops, P.n); return P; };
  const hover = (d, e) => { const s = spot(e); d.inside = s.inside; ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; ghost.classList.toggle('show', !s.inside && d.kind !== 'seek' && e.pointerType !== 'none'); const key = s.inside ? `${s.row}:${s.col}` : ''; if (key === d.key) return; d.key = key;
    if (!s.inside) return d.kind === 'new' ? back() : trial(d.P.text, { sel: -1 });
    let q; if (d.name === 'barrier' && d.kind === 'new') q = Array.from({ length: d.P.n }, (_, k) => k); else if (d.kind === 'new') q = Array.from({ length: GATES[d.name].q }, (_, k) => s.row + k); else if (d.end >= 0) { q = [...d.q]; const o = q.indexOf(s.row); if (o >= 0) q[o] = d.q[d.end]; q[d.end] = s.row; } else q = d.q.map(k => k + s.row - d.row);
    const [text, sel] = place(d.P, d.name, d.w, q, s.col); trial(text, { sel }); };
  const finish = keepIt => { const d = drag; drag = null; ghost.classList.remove('show'); lab.classList.remove('drags'); if (!d) return; if (d.kind === 'seek') return; if (!keepIt || (d.kind === 'new' && !d.inside)) return back(); accept(); };

  on(lab, 'pointerdown', e => {
    if (e.button) return; const b = e.target.closest('[data-gate]'), op = e.target.closest('.op'), head = e.target.closest('.here'), sc = e.target.closest('.run');
    if (b && !b.disabled) { drag = { kind: 'new', name: b.dataset.gate, w: START[b.dataset.gate] || [], x: e.clientX, y: e.clientY, id: e.pointerId, tile: b }; if (e.pointerType !== 'touch') e.preventDefault(); return; }
    if (S.e) return;
    if (op && !S.arm) { const o = S.P.ops[+op.dataset.i], end = +(e.target.dataset.e ?? -1); drag = { kind: 'move', op: o, name: o.name, w: o.w, q: o.q, end: o.q.length > 1 && end < o.q.length - 1 && !o.idle && !o.own ? end : -1, row: end >= 0 ? o.q[end] : spot(e).row, x: e.clientX, y: e.clientY, id: e.pointerId, node: op }; return; }
    if (sc && !S.arm) { const s = spot(e); if (s.y < RULER + 2 || head || e.pointerType !== 'touch') { drag = { kind: 'seek', x: e.clientX, y: e.clientY, id: e.pointerId, moved: true }; if (S.sel >= 0) { S.sel = -1; chosen(); } seek(s.x / W); run.setPointerCapture?.(e.pointerId); if (head) head.focus({ preventScroll: true }); } }
  });
  on(window, 'pointermove', e => {
    const d = drag; if (d && e.pointerId === d.id) {
      if (d.kind === 'seek') { const v = spot(e).x / W, r = round(v); return seek(abs(v - r) < .12 ? r : v); }
      if (!d.moved) { if (hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; if (e.pointerType === 'touch' && d.kind === 'new' && abs(e.clientX - d.x) > abs(e.clientY - d.y) * 1.2) { drag = null; return; } d.moved = true; arm(null); if (S.playing) playing(false); d.P = d.kind === 'new' ? enough(d.name) : lift(d.op); ghost.innerHTML = `<svg viewBox="-24 -24 48 ${48 + (d.kind === 'new' ? (GATES[d.name]?.q ?? 1) - 1 : 0) * H}" width="48">${glyph({ name: d.name, own: !GATES[d.name] && d.name !== 'barrier', a: d.kind === 'new' ? [PI / 2] : d.op.a }, d.kind === 'new' ? Array.from({ length: GATES[d.name]?.q ?? 1 }, (_, k) => k * H) : [0].concat(d.op.q.length > 1 ? [H] : [], d.op.q.length > 2 ? [2 * H] : []).slice(0, d.op.q.length), G)}</svg>`; lab.classList.add('drags'); }
      e.preventDefault(); return hover(d, e);
    }
    if (S.arm && !drag && e.pointerType !== 'touch') { const s = spot(e), over = run.contains(hit(e)) && s.inside; if (over) { S.try ||= { kind: 'new', name: S.arm, w: START[S.arm] || [], P: enough(S.arm) }; hover(S.try, { clientX: e.clientX, clientY: e.clientY, pointerType: 'none' }); } else if (S.try) { S.try = null; back(); } }
  }, { passive: false });
  on(window, 'pointerup', e => {
    const d = drag; if (d && e.pointerId === d.id) { if (d.moved) return finish(true); drag = null; if (d.kind === 'new') return arm(S.arm === d.name ? null : d.name); S.sel = S.P.ops.indexOf(d.op) === S.sel ? -1 : S.P.ops.indexOf(d.op); d.node.focus({ preventScroll: true }); chosen(); return; }
    if (S.arm && run.contains(hit(e))) { if (!S.try) { S.try = { kind: 'new', name: S.arm, w: START[S.arm] || [], P: enough(S.arm) }; hover(S.try, { clientX: e.clientX, clientY: e.clientY, pointerType: 'none' }); } S.try = null; accept(); arm(null); }
  });
  on(window, 'pointercancel', () => finish(false));
  /* touch: a finger on a gate or on the scale moves it, elsewhere the circuit scrolls */
  on(lab, 'touchmove', e => { if (drag?.moved) e.preventDefault(); }, { passive: false }); on(lab, 'touchstart', e => { if (e.target.closest('.op,.here,.ruler') || (e.target.closest('.run') && spot(e.touches[0]).y < RULER)) { if (!S.arm) e.preventDefault(); } }, { passive: false });
  const arm = name => { if (S.try) { S.try = null; back(); } S.arm = name; if (name) S.sel = -1; pick(); drawSays(); tools(); };

  /* ---- buttons, keys, fields ---- */
  const DO = {
    play: () => play(), undo, redo, copy: async () => { try { await navigator.clipboard.writeText(source()); } catch { box.focus(); box.select(); document.execCommand('copy'); } const b = $('[data-do=copy]'); b.textContent = t('copied'); setTimeout(() => { b.textContent = t('copy'); }, 1400); },
    clear: () => change({ qasm: clear(S.P) }, { sel: -1 }), fewer: () => size(S.P.n - 1), more: () => size(S.P.n + 1), remove: () => drop(S.P.ops[S.sel]), again: () => { S.u = draws(S.shots); S.upto = still.matches ? 1 : .02; last = performance.now(); wake(); },
    full: () => { if (root.fullscreenElement) return document.exitFullscreen(); if (lab.requestFullscreen) return lab.requestFullscreen().catch(() => big()); big(); },
  };
  const big = () => { lab.classList.toggle('big'); grown(); }, grown = () => { const v = root.fullscreenElement === lab || lab.classList.contains('big'); $('[data-do=full]').textContent = t(v ? 'unfull' : 'full'); again(); };
  const size = n => { n = clamp(n || 1, 1, MOST); if (n !== S.P.n && !S.e) change({ qasm: resize(S.P, n) }, { sel: -1 }); else tools(); };
  on(lab, 'click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.do) return DO[d.do](); if (d.ex) { if (S.playing) playing(false); return load(d.ex); }
    if (d.text) { S.text = d.text; box.scrollTop = 0; drawCode(); return; } if (d.mode) { if (d.mode !== S.mode) change({ mode: d.mode }); return; } if (d.par) { S.param = +d.par; drawResults(); curve(); wake(); return; }
    if (d.gate && e.detail === 0) { const P = enough(d.gate), q = Array.from({ length: d.gate === 'barrier' ? P.n : GATES[d.gate].q }, (_, k) => k), [text, sel] = insert(P, d.gate, START[d.gate] || [], q, min(S.cols, floor(S.t + 1e-6))); change({ qasm: text }, { sel }); focusOp(); }
  });
  const focusOp = () => { const o = [...nodes.values()].find(g => +g.dataset.i === S.sel); o?.focus({ preventScroll: true }); };
  on(lab, 'pointerover', e => { const b = e.target.closest('[data-gate]'); if (b && !drag?.moved) drawSays(b.dataset.gate); }); on($('.keys'), 'pointerleave', () => drawSays()); on($('.keys'), 'focusin', e => { if (e.target.dataset.gate && e.target.matches(':focus-visible')) drawSays(e.target.dataset.gate); }); on($('.keys'), 'focusout', () => drawSays());
  on(lab, 'keydown', e => {
    const mod = e.metaKey || e.ctrlKey, tag = e.target.tagName, text = tag === 'TEXTAREA' || (tag === 'INPUT' && e.target.type !== 'range');
    if (mod && !e.altKey && e.key.toLowerCase() === 'z' && (!text || e.target === box)) { e.preventDefault(); return e.shiftKey ? redo() : undo(); } if (mod && e.key.toLowerCase() === 'y' && (!text || e.target === box)) { e.preventDefault(); return redo(); }
    if (e.key === 'Escape') { if (drag?.moved) return finish(false); if (S.arm) return arm(null); if (S.sel >= 0) { S.sel = -1; chosen(); return; } if (lab.classList.contains('big')) big(); return; }
    if (text || mod) return;
    if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); return play(); }
    if (e.target.closest('.here')) { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); seek(step > 0 ? floor(S.t + 1e-6) + 1 : ceil(S.t - 1e-6) - 1); follow(); } if (e.key === 'Home') { e.preventDefault(); seek(0); follow(); } if (e.key === 'End') { e.preventDefault(); seek(S.cols); follow(); } return; }
    if (e.target.closest('.plot')) { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); setPar(S.param, clamp(S.J.values[S.param] + step * (e.shiftKey ? .1 : .01), -PI, PI)); } return; }
    const g = e.target.closest('.op'); if (!g || S.e) return; const o = S.P.ops[+g.dataset.i]; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(o); (nodes.values().next().value || $('.here')).focus({ preventScroll: true }); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.sel = +g.dataset.i; chosen(); says.querySelector('input')?.focus(); return; }
    const [dx, dy] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] || []; if (dx === undefined) return; e.preventDefault();
    if (e.shiftKey) { /* the gate itself moves */
      if (dy) { const q = o.q.map(k => k + dy); if (q.every(k => k >= 0 && k < S.P.n)) move(o, q, o.col); } else if (dx < 0) { if (o.col) move(o, o.q, o.col - 1); } else { const P = lift(o), lo = min(...o.q), hi = max(...o.q), next = P.ops.filter(x => x.col >= o.col && min(...x.q) <= hi && max(...x.q) >= lo).sort((a, b) => a.col - b.col)[0]; if (next) { const [text, sel] = insert(P, o.name, o.w, o.q, next.col + 1); change({ qasm: text }, { sel }); } } return focusOp(); }
    /* otherwise the next gate in that direction is chosen */
    const mid = x => x.q.reduce((a, b) => a + b, 0) / x.q.length; let best = -1, near = 1e9; S.P.ops.forEach((x, i) => { if (x === o) return; const a = x.col - o.col, b = mid(x) - mid(o), along = dx ? a * dx : b * dy, across = abs(dx ? b : a); if (along > 0 && along + across * 2 < near) { near = along + across * 2; best = i; } }); if (best >= 0) { S.sel = best; chosen(); for (const n of nodes.values()) n.setAttribute('tabindex', +n.dataset.i === best ? 0 : -1); focusOp(); }
  });
  on(document, 'keydown', e => { if (e.key === 'Escape' && !lab.contains(hit(e))) { if (drag?.moved) finish(false); else if (S.arm) arm(null); } });
  on(says, 'submit', e => { e.preventDefault(); root.activeElement.blur(); });
  on(says, 'input', e => { const o = S.P.ops[S.sel], i = e.target; if (!o) return;
    if (i.matches('.ang')) { const w = [...o.w]; w[i.dataset.k] = i.value.trim(); let good = false; try { read(`qreg q[1];rz(${w[i.dataset.k]}) q[0];`, known()); good = w[i.dataset.k] !== ''; } catch {} i.classList.toggle('no', !good); if (good) angles(o, w); }
    if (i.matches('.turn')) { let v = i.value * 2 * PI; const near = round(v / (PI / 12)) * PI / 12; if (abs(v - near) < .045) v = near; angles(o, [angle(v)]); } });
  on(says, 'change', e => { const o = S.P.ops[S.sel], i = e.target; if (!o) return; const v = parseInt(i.value, 10);
    if (i.matches('.wire')) { const q = [...o.q], k = +i.dataset.k; if (!(v >= 0 && v < S.P.n)) { i.value = o.q[k]; return; } const other = q.indexOf(v); if (other >= 0) q[other] = q[k]; q[k] = v; move(o, q, o.col); } if (i.matches('.when')) { if (!(v >= 0)) { i.value = o.col; return; } move(o, o.q, v > o.col ? v + 1 : v); } });
  on($('.many'), 'change', e => { size(parseInt(e.target.value, 10)); e.target.value = S.P.n; }); on($('.times'), 'input', e => { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); if (v >= 1 && v <= 1e6) { S.shots = v; S.u = draws(v); settle(); wake(); } }); on($('.times'), 'blur', e => { e.target.value = S.shots; }); on(lab, 'keydown', e => { if (e.key === 'Enter' && e.target.matches('.many,.times')) e.target.blur(); });
  on(box, 'input', () => { if (S.text === 'qasm') change({ qasm: box.value }, { typing: true }); else change({ json: box.value }, { typing: true }); caret(); }); on(box, 'scroll', roll); on(box, 'click keyup', () => caret());
  /* the gate on which the cursor stands in the text is the selected one in the drawing */
  const caret = () => { if (S.text !== 'qasm' || S.e) return; const at = box.selectionStart, st = S.P.stmts.find(s => at >= s.from && at <= s.to && (s.kind === 'op' || s.kind === 'barrier')), i = st ? S.P.ops.findIndex(o => o.st === st.at) : -1; if (i !== S.sel) { S.sel = i; chosen(); } };
  on(box, 'keydown', e => { if (e.key === 'Tab' && !e.shiftKey && !e.altKey && box.selectionStart !== box.selectionEnd) return; if (e.key === 'Enter' && S.text === 'json') return; });
  on(box, 'dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); }); on(box, 'drop', async e => { const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); if (f.size < 2e5) change(S.text === 'qasm' ? { qasm: await f.text() } : { json: await f.text() }, { fresh: true }); });
  on(canvas, 'pointermove pointerdown', e => { const r = canvas.getBoundingClientRect(), i = F.at(e.clientX - r.left, e.clientY - r.top); if (i !== S.lit) { S.lit = i; wake(); } }); on(canvas, 'pointerleave', () => { S.lit = -1; wake(); });
  on(out, 'pointerover', e => { const li = e.target.closest('li[data-i]'); if (li && bits().length === S.P.n && bits().every((q, i) => q === i) && S.mode === 'sample') { S.lit = +li.dataset.i; wake(); } }); on(out, 'pointerleave', () => { if (S.lit >= 0) { S.lit = -1; wake(); } });
  on($('.ends'), 'pointerover', e => { const q = +(e.target.dataset?.q ?? -1); if (q !== S.over && !drag?.moved) { S.over = q; drawSays(); } }); on($('.ends'), 'pointerleave', () => { if (S.over >= 0) { S.over = -1; drawSays(); } });
  let turning = false; const turn = e => { const el = out.querySelector('.plot'), r = el.getBoundingClientRect(); let v = clamp((e.clientX - r.left) / r.width, 0, 1) * 2 - 1; v *= PI; setPar(S.param, v); }; on(out, 'pointerdown', e => { if (!e.target.closest('.plot') || e.button) return; if (S.t < S.cols) seek(S.cols); turning = true; out.setPointerCapture(e.pointerId); keep(); typed = performance.now(); turn(e); }); on(out, 'pointermove', e => { if (turning) turn(e); }); on(out, 'pointerup pointercancel', () => { turning = false; });

  const speak = l => { lang = l; lab.lang = l === 'zh' ? 'zh-CN' : 'en'; $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); $$('[data-a]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.a)); }); $$('[data-g]').forEach(e => { e.textContent = GROUPS[e.dataset.g][0][L()]; }); $$('[data-gate]').forEach(e => { const [n, zh, en] = NAMED[e.dataset.gate]; e.setAttribute('aria-label', `${e.dataset.gate}: ${n}, ${L() ? en : zh}`); }); canvas.setAttribute('aria-label', t('state')); $$('[data-mode]').forEach(e => { e.title = t(e.dataset.mode); }); $('.shots label').title = t('shots'); $('.here')?.setAttribute('aria-label', t('line')); if (S.P) { drawCode(); drawSays(); drawResults(); tools(); wake(); } };
  let before2 = ''; const again = () => { const k = `${lab.clientWidth}x${innerHeight}`; if (k === before2) return; before2 = k; fit(); drawScore(); trim(); under(); drawResults(); tint(); wake(); }; const ro = new ResizeObserver(again); ro.observe(lab); on(window, 'resize', again); on(document, 'fullscreenchange', grown); on(run, 'scroll', () => {});
  speak(lang); load(EXAMPLES[example] ? example : 'trotter', true); $('.here').setAttribute('aria-label', t('line')); $('.here').setAttribute('aria-valuemin', 0); before2 = `${lab.clientWidth}x${innerHeight}`; document.fonts?.ready.then(() => { drawCode(); wake(); });
  return { root, speak, load, state: S, seek, play, destroy: () => { off.abort(); ro.disconnect(); seen.disconnect(); cancelAnimationFrame(raf); clearTimeout(sweep); clearTimeout(job); root.innerHTML = ''; } };
};
