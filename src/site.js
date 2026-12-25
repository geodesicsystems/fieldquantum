(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = () => document.documentElement.lang.startsWith('zh');
  const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), ramp = (v, a, b) => clamp((v - a) / (b - a));
  const one = window.__fqBundle;
  let stop = [];                                   // undo list for the page on screen
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); stop.push(() => t.removeEventListener(e, f, o)); };
  let lenis = null; const jump = (y, now) => lenis ? lenis.scrollTo(y, { immediate: !!now, force: true }) : typeof y === 'number' ? scrollTo(0, y) : y.scrollIntoView();
  window.__fq = {};                               // what tests/ reaches for

  /* One clock for everything that follows the scroll: it draws once per frame, and only after a scroll or a resize. */
  const clock = fs => { let id = 0; const tick = () => { id = 0; for (const f of fs) f(); }, wake = () => { id ||= requestAnimationFrame(tick); };
    on(window, 'scroll', wake, { passive: true }); on(window, 'resize', wake); stop.push(() => cancelAnimationFrame(id)); tick(); };

  /* The first visit: the photograph waits between ⟨ and ⟩ until it has loaded, then they part. Once per visit.
     A visitor who scrolls, types or clicks meanwhile gets the same movement, five times as fast. */
  const first = () => { const h = document.documentElement, img = document.querySelector('.stage .pic img'), half = document.querySelector('.wing'); if (!h.classList.contains('first') || !img || !half) return;
    const done = () => { h.classList.remove('first', 'play'); try { sessionStorage.fq = 1; } catch {} }; half.addEventListener('animationend', done, { once: true });
    Promise.race([img.decode().catch(() => {}), new Promise(f => setTimeout(f, 2500))]).then(() => h.classList.add('play'));
    const hurry = () => { h.classList.add('play'); for (const a of document.getAnimations()) if (['wings', 'part', 'veil'].includes(a.animationName)) a.updatePlaybackRate(5); };
    for (const n of ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll']) on(window, n, hurry, { once: true, passive: true }); };

  /* The opening: one photograph, and the camera moves in on it. The picture is redrawn from the full-size file at every
     step, so it stays as sharp close up as it was from across the room. In a window too low for that, everything simply stands. */
  const hero = root => {
    const img = root.querySelector('.pic img'), veil = root.querySelector('.veil'), say = root.querySelector('.say'), claim = root.querySelector('.claim'), lines = [...claim.querySelectorAll('.ln')];
    return () => {
      const low = innerHeight < 560; document.documentElement.classList.toggle('low', low); if (low) { for (const x of [img, say, veil, claim]) x.removeAttribute('style'); for (const l of lines) l.classList.add('seen'); return; }
      const r = root.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight)); if (r.bottom < 0) return;
      const near = ease(ramp(p, 0, .92)), out = ramp(p, .02, .26);
      img.style.transform = `scale(${(1 + .62 * near).toFixed(4)})`;
      say.style.opacity = (1 - out).toFixed(3); say.style.transform = `translateY(${(-70 * out).toFixed(1)}px)`; say.style.visibility = out === 1 ? 'hidden' : '';
      veil.style.opacity = mix(1, .82, ramp(p, .1, .4)).toFixed(3);
      lines.forEach((l, i) => l.classList.toggle('seen', p > .3 + i * .16)); claim.style.visibility = p > .25 ? '' : 'hidden';
    };
  };
  /* A wide photograph travels slowly sideways, or an upright one upwards, as it passes. */
  const drift = box => { const img = box.querySelector('img'), side = box.classList.contains('band'); return () => { const r = box.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return;
    const k = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; img.style.transform = side ? `scale(1.12) translateX(${(-k * 8).toFixed(2)}%)` : `scale(1.08) translateY(${(-k * 6).toFixed(2)}%)`; }; };

  /* The three photographs beside the company text travel at three speeds. */
  const trio = box => { const im = [...box.querySelectorAll('img')]; return () => { const r = box.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; const k = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; im.forEach((x, i) => { x.style.transform = `scale(1.12) translateY(${(-k * [5, 9, 7][i]).toFixed(2)}%)`; }); }; };

  /* An opening photograph comes a little closer as you leave it. */
  const push = box => { const img = box.querySelector('img'); return () => { const k = clamp(scrollY / box.offsetHeight); if (k < 1) img.style.transform = `scale(${(1 + .14 * ease(k)).toFixed(4)})`; }; };

  /* A drawing that turns with the scroll, the pointer and the arrow keys. It is made when it comes near, and drawn only when something changes. */
  const turn = (root, make, o) => { const c = root.querySelector('canvas'); let d = null, x = 0, y = 0, vx = 0, id = 0, down = null, alive = 1;
    const paint = () => { if (!d) return; const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = clamp((innerHeight - r.top) / (innerHeight + r.height)); d.draw(clamp(o.spin + (still.matches ? .5 : k) * o.sweep + x, ...(o.limit || [-1e9, 1e9])), clamp(o.tilt + (still.matches ? 0 : (k - .5) * o.lean) + y, o.lo, o.hi), k * (o.go || 0)); };
    const ease2 = () => { x += vx; vx *= .94; paint(); id = Math.abs(vx) > 4e-4 ? requestAnimationFrame(ease2) : 0; };
    on(c, 'pointerdown', e => { down = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); cancelAnimationFrame(id); id = 0; }); on(c, 'pointermove', e => { if (!down) return; vx = (e.clientX - down[0]) * .006; x += vx; if (e.pointerType === 'mouse') y += (e.clientY - down[1]) * .004; down = [e.clientX, e.clientY]; paint(); });
    for (const n of ['pointerup', 'pointercancel']) on(c, n, () => { if (down) { down = null; if (!still.matches && !id) id = requestAnimationFrame(ease2); } });
    on(c, 'keydown', e => { const s = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!s) return; e.preventDefault(); x += s[0]; y += s[1]; paint(); });
    const pick = [...root.querySelectorAll('[data-crystal-id]')], show = b => { pick.forEach(k => k.setAttribute('aria-pressed', k === b)); root.querySelector('[aria-live]').textContent = b.dataset.name; d?.show(b.dataset.crystalId); paint(); }; for (const b of pick) on(b, 'click', () => show(b));
    const io = new IntersectionObserver(async es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); try { d = await make(c); if (alive) { root.classList.add('ready'); const b = pick.find(k => k.getAttribute('aria-pressed') === 'true'); if (b) show(b); paint(); window.__fq[o.name] = d; } } catch { root.hidden = true; } }, { rootMargin: '700px' }); io.observe(root); stop.push(() => { alive = 0; io.disconnect(); cancelAnimationFrame(id); });
    return paint; };

  /* Tabs: arrow keys move between them, as the pattern asks. */
  const tabs = root => { const t = [...root.querySelectorAll('[role=tab]')], show = i => { t.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = k !== i; }); };
    t.forEach((b, i) => { on(b, 'click', () => show(i)); on(b, 'keydown', e => { const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: t.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const k = (n + t.length) % t.length; show(k); t[k].focus(); }); }); };

  /* The header steps aside on the way down and returns on the way up. */
  const header = () => {
    const el = document.querySelector('.bar'), nav = el.querySelector('nav'), b = el.querySelector('.burger'); let last = scrollY;
    const set = v => { el.classList.toggle('open', v); b.setAttribute('aria-expanded', v); b.textContent = v ? (zh() ? '关闭' : 'Close') : (zh() ? '菜单' : 'Menu'); v ? lenis?.stop() : lenis?.start(); document.documentElement.style.overflow = v ? 'hidden' : ''; for (const x of document.querySelectorAll('main,footer')) x.inert = v; };
    on(b, 'click', () => set(!el.classList.contains('open'))); on(document, 'keydown', e => { if (e.key === 'Escape' && el.classList.contains('open')) { set(false); b.focus(); } }); on(el, 'focusin', () => el.classList.remove('away')); on(nav, 'click', e => { if (e.target.closest('a')) set(false); }); on(matchMedia('(min-width: 1101px)'), 'change', () => set(false));
    stop.push(() => { document.documentElement.style.overflow = ''; });
    return () => { const y = scrollY; el.classList.toggle('solid', y > 40); if (Math.abs(y - last) > 6) { el.classList.toggle('away', y > last && y > 160 && !el.classList.contains('open') && !nav.contains(document.activeElement)); last = y; } };
  };

  /* The list of news shows one kind at a time. A link such as news.html#research opens it with that kind chosen. */
  let aim = location.hash.slice(1);
  const filter = root => { const b = [...root.querySelectorAll('button')], li = [...root.parentElement.querySelectorAll('.news > li')], show = x => { b.forEach(y => y.setAttribute('aria-pressed', y === x)); li.forEach(l => { l.hidden = !!x.dataset.k && l.dataset.cat !== x.dataset.k; }); };
    const to = () => { const x = aim && b.find(y => y.id === aim); if (x) show(x); }; b.forEach(x => on(x, 'click', () => show(x))); on(window, 'hashchange', () => { aim = location.hash.slice(1); to(); }); to(); };

  /* A small OpenQASM 2.0 interpreter and state-vector simulator. */
  const angle = src => {
    const tk = src.match(/\d*\.?\d+(?:e[-+]?\d+)?|pi|[-+*/()]/gi) || []; if (tk.join('') !== src.replace(/\s/g, '')) throw src; let i = 0;
    const atom = () => { const x = tk[i++]; if (x === '-') return -atom(); if (x === '+') return atom(); if (x === '(') { const v = sum(); if (tk[i++] !== ')') throw src; return v; } if (x === 'pi') return Math.PI; if (!x || isNaN(x)) throw src; return +x; };
    const prod = () => { let v = atom(); while (tk[i] === '*' || tk[i] === '/') v = tk[i++] === '*' ? v * atom() : v / atom(); return v; };
    const sum = () => { let v = prod(); while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + prod() : v - prod(); return v; };
    const v = sum(); if (i !== tk.length || !isFinite(v)) throw src; return v;
  };
  const say = (en, cn) => new Error(zh() ? cn : en);
  /* Every gate of the original palette: how many qubits, how many angles, the name on the drawing. */
  const GATES = { id: [1, 0, 'I'], h: [1], x: [1], y: [1], z: [1], s: [1], sdg: [1, 0, 'S†'], sx: [1, 0, '√X'], sxdg: [1, 0, '√X†'], t: [1], tdg: [1, 0, 'T†'], rx: [1, 1, 'Rx'], ry: [1, 1, 'Ry'], rz: [1, 1, 'Rz'], u: [1, 3], cx: [2], cy: [2, 0, 'Y'], cz: [2], swap: [2], iswap: [2, 0, 'iSW'], ecr: [2, 0, 'ECR'], rxx: [2, 1, 'Rxx'], ryy: [2, 1, 'Ryy'], rzz: [2, 1, 'Rzz'], ccx: [3], ccz: [3] };
  /* Read line by line, as in the original lab, and with its messages: the number of the line, then what is wrong with it. */
  const parse = text => {
    let n = 0, reg = '', at = 0; const ops = [], read = new Set(), no = (en, cn) => { throw say(`Line ${at}: ${en}`, `第 ${at} 行：${cn}`); };
    const wire = x => { x = x.trim(); if (x === reg) return -1; const k = x.match(/^(\w+) ?\[ ?(\d+) ?\]$/); if (!k || k[1] !== reg || +k[2] >= n) no(`invalid qubit reference: ${x}`, `无效 qubit 引用：${x}`); return +k[2]; };
    for (let l of text.split('\n')) { at++; l = l.replace(/(\/\/|#).*/, '').trim(); if (!l) continue; if (!l.endsWith(';')) no(`missing semicolon at the end of the line: ${l}`, `缺少行末分号：${l}`);
      for (let s of l.split(';')) {
        s = s.trim().replace(/\s+/g, ' '); if (!s || /^(OPENQASM|include|creg)\b/i.test(s)) continue;
        let m = s.match(/^qreg (\w+) ?\[ ?(\d+) ?\]$/i);
        if (m) { if (n) no('one qreg is supported here', '此处仅支持一个 qreg'); if (+m[2] < 1 || +m[2] > 16) no('number of qubits: 1–16', 'qubit 数量：1–16'); n = +m[2]; reg = m[1]; continue; }
        if (!n) no('the qubits come first, for example qreg q[2];', '请先声明 qubit，例如 qreg q[2];');
        m = s.match(/^measure (\w+(?: ?\[ ?\d+ ?\])?)(?: ?-> ?\w+ ?(?:\[ ?(\d+) ?\])?)?$/i);
        if (m) { const w = wire(m[1]); for (const k of w < 0 ? Array(n).keys() : [w]) { read.add(k); ops.push({ g: 'measure', a: [], q: [k], c: w < 0 || !m[2] ? k : +m[2] }); } continue; }
        m = s.match(/^barrier (.+)$/i); if (m) { ops.push({ g: 'barrier', a: [], q: m[1].split(',').map(wire).flatMap(k => k < 0 ? [...Array(n).keys()] : [k]) }); continue; }
        m = s.match(/^([a-z_]\w*)(?: ?\((.*)\) ?| )(.+)$/i); if (!m) no(`unrecognized statement: ${s}`, `无法识别的语句：${s}`);
        const name = m[1], g = name.toLowerCase(), [need, turns = 0] = GATES[g] || no(`unknown gate “${name}”`, `未知门“${name}”`), given = (m[2] || '').split(',').map(x => x.trim()).filter(Boolean);
        if (!turns && m[2] !== undefined) no(`gate ${name} takes no parameters`, `门 ${name} 不接受参数`);
        if (given.length !== turns) no(`gate ${name} needs ${turns} parameter${turns > 1 ? 's' : ''}, ${given.length ? given.length + ' given' : 'none given'}`, `门 ${name} 需要 ${turns} 个参数，${given.length ? `提供了 ${given.length} 个` : '没提供'}`);
        const a = given.map(x => { try { return angle(x); } catch { no(`invalid angle expression: ${x}`, `无效的角度表达式：${x}`); } }), q = m[3].split(',').map(wire);
        if (q.length !== need) no(`gate ${name} needs ${need} qubit${need > 1 ? 's' : ''}, ${q.length} given`, `门 ${name} 需要 ${need} 个 qubit，提供了 ${q.length} 个`);
        if (need > 1 && (q.includes(-1) || new Set(q).size !== need)) no(`gate ${name} needs ${need} different qubits`, `门 ${name} 需要 ${need} 个不同的 qubit`);
        if (q.some(k => k < 0 ? read.size : read.has(k))) no('measure after the last gate here', '此处请在最后一个量子门之后测量');
        /* the angles as they are written under the gate */
        const w = given.map(x => x.replace(/ ?\*? ?pi/gi, 'π').replace(/-/g, '−').replace(/(\.\d\d)\d+/g, '$1')).join(', ');
        for (const k of q[0] === -1 ? Array(n).keys() : [0]) ops.push({ g, a, w: w.length > 13 ? w.slice(0, 12) + '…' : w, q: q[0] === -1 ? [k] : q });
        if (ops.length > 400) no('at most 400 gates here', '此处最多 400 个量子门');
      } }
    at++; if (!n) no('the qubits are missing, for example qreg q[2];', '请先声明 qubit，例如 qreg q[2];'); return { n, ops, reg };
  };
  const simulate = ({ n, ops }) => {
    const D = 1 << n, re = new Float64Array(D), im = new Float64Array(D); re[0] = 1; const r = Math.SQRT1_2;
    const one = (q, m, ctl = 0) => { const b = 1 << q; for (let i = 0; i < D; i++) if (!(i & b) && (i & ctl) === ctl) { const j = i | b, a = re[i], c = im[i], d = re[j], e = im[j];
      re[i] = m[0] * a - m[1] * c + m[2] * d - m[3] * e; im[i] = m[0] * c + m[1] * a + m[2] * e + m[3] * d; re[j] = m[4] * a - m[5] * c + m[6] * d - m[7] * e; im[j] = m[4] * c + m[5] * a + m[6] * e + m[7] * d; } };
    const X = [0, 0, 1, 0, 1, 0, 0, 0], Y = [0, 0, 0, -1, 0, 1, 0, 0], ph = f => [1, 0, 0, 0, 0, 0, Math.cos(f), Math.sin(f)], P = Math.PI, H = [r, 0, r, 0, r, 0, -r, 0];
    const rot = (g, a) => { const c = Math.cos(a / 2), s = Math.sin(a / 2); return { rx: [c, 0, 0, -s, 0, -s, c, 0], ry: [c, 0, -s, 0, s, 0, c, 0], rz: [c, -s, 0, 0, 0, 0, c, s] }[g]; }, half = f => [.5, f * .5, .5, -f * .5, .5, -f * .5, .5, f * .5];
    /* exp(−i a/2 · ZZ), and the same turned into XX and YY by a change of basis on both qubits */
    const zz = (p, q, a) => { one(q, X, 1 << p); one(q, rot('rz', a)); one(q, X, 1 << p); }, both = (p, q, M) => { one(p, M); one(q, M); }, xx = (p, q, a) => { both(p, q, H); zz(p, q, a); both(p, q, H); }, yy = (p, q, a) => { both(p, q, rot('rx', P / 2)); zz(p, q, a); both(p, q, rot('rx', -P / 2)); };
    for (const { g, a: [a, f, l], q } of ops) { if (g === 'measure' || g === 'barrier') continue; const [p, k, m] = q, c = Math.cos(a / 2), s = Math.sin(a / 2);
      const M = { id: ph(0), h: H, x: X, y: Y, z: ph(P), s: ph(P / 2), sdg: ph(-P / 2), t: ph(P / 4), tdg: ph(-P / 4), sx: half(1), sxdg: half(-1), u: [c, 0, -Math.cos(l) * s, -Math.sin(l) * s, Math.cos(f) * s, Math.sin(f) * s, Math.cos(f + l) * c, Math.sin(f + l) * c] }[g] || rot(g, a);
      if (M) one(p, M); else if (g === 'swap') { one(k, X, 1 << p); one(p, X, 1 << k); one(k, X, 1 << p); } else if (g === 'iswap') { xx(p, k, -P / 2); yy(p, k, -P / 2); }
      else if (g === 'ecr') { one(p, X); one(k, rot('rx', P / 2), 1 << p); one(p, X); one(k, rot('rx', -P / 2), 1 << p); one(p, X); }
      else if (g === 'rxx') xx(p, k, a); else if (g === 'ryy') yy(p, k, a); else if (g === 'rzz') zz(p, k, a);
      else if (q.length === 3) one(m, g === 'ccx' ? X : ph(P), 1 << p | 1 << k); else one(k, { cx: X, cy: Y, cz: ph(P) }[g], 1 << p); }
    return Array.from(re, (v, i) => v * v + im[i] * im[i]);
  };
  Object.assign(window.__fq, { parse, simulate });
  const wires = ({ n, ops }) => {
    const free = Array(n).fill(0), X0 = 118, DX = 62, DY = 58; let o = '', cols = 0; const y = q => 26 + q * DY;
    for (const { g, q, w } of ops) { const lo = Math.min(...q), hi = Math.max(...q); let c = 0; for (let i = lo; i <= hi; i++) c = Math.max(c, free[i]); for (let i = lo; i <= hi; i++) free[i] = c + 1; cols = Math.max(cols, c + 1);
      const x = X0 + c * DX; if (g === 'barrier') { o += `<path stroke-dasharray="3 5" d="M${x} ${y(lo) - 26}V${y(hi) + 26}"/>`; continue; } if (q.length > 1) o += `<path d="M${x} ${y(lo)}V${y(hi)}"/>`; if (w) o += `<text class="turn" x="${x}" y="${y(hi) + 33}" text-anchor="middle">(${w})</text>`;
      q.forEach((k, i) => { const last = i === q.length - 1, Y = y(k), solo = /^(iswap|ecr|r..)$/.test(g);
        if (g === 'swap') o += `<path class="x" d="M${x - 7} ${Y - 7}l14 14m0-14l-14 14"/>`; else if (q.length > 1 && !solo && (!last || g === 'cz' || g === 'ccz')) o += `<circle class="f" cx="${x}" cy="${Y}" r="5"/>`;
        else if (last && (g === 'cx' || g === 'ccx')) o += `<circle class="p" cx="${x}" cy="${Y}" r="13"/><path class="x" d="M${x - 13} ${Y}h26M${x} ${Y - 13}v26"/>`;
        /* the two qubits of ECR play different parts, so its boxes are numbered */
        else o += `<rect class="p" x="${x - 21}" y="${Y - 20}" width="42" height="40"/>` + (g === 'measure' ? `<path class="x" d="M${x - 11} ${Y + 7}a11 11 0 0 1 22 0M${x} ${Y + 7}l7-14"/>` : `<text x="${x}" y="${Y + 5.5}" text-anchor="middle">${GATES[g][2] || g.toUpperCase()}</text>${g === 'ecr' ? `<text class="turn" x="${x - 17}" y="${Y - 8}">${i}</text>` : ''}`); }); }
    const W = X0 + Math.max(cols, 3) * DX - DX / 2 + 8, H = (n - 1) * DY + 66; let w = ''; for (let i = 0; i < n; i++) w += `<text class="q" x="0" y="${y(i) + 5}">q${i}</text><path class="bk" d="M38 ${y(i) - 10}v20M55 ${y(i) - 10}l5.4 10-5.4 10"/><text class="m" x="42" y="${y(i) + 5}">0</text><path d="M78 ${y(i)}H${W}"/>`;
    return `<svg class="ink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${w}${o}</svg>`;
  };
  const lab = root => {
    const q = s => root.querySelector(s), box = q('textarea'), wire = q('.wire'), bars = q('.bars'), err = q('.err'), order = q('.order'), out = q('.out'), keys = [...root.querySelectorAll('[data-gate]')], small = document.createElement('p'); let wait = 0; stop.push(() => clearTimeout(wait));
    /* while a line is only half typed, the last whole circuit stays in view, faded, and the message holds back for a moment */
    const run = now => { clearTimeout(wait); let c; try { c = parse(box.value); } catch (e) { out.classList.add('stale'); const tell = () => { err.textContent = e.message; }; now === 1 ? tell() : wait = setTimeout(tell, 700); return; }
      out.classList.remove('stale'); err.textContent = ''; wire.innerHTML = wires(c); for (const k of keys) if (k.dataset.gate === 'measure') k.disabled = c.ops.some(o => o.g === 'measure');
      /* only what is measured is shown, written in the order of the classical bits, highest first; without a measurement, every qubit */
      const got = new Map(c.ops.filter(o => o.g === 'measure').map(o => [o.c, o.q[0]])), bits = got.size ? [...got].sort((a, b) => b[0] - a[0]).map(b => b[1]) : [...Array(c.n).keys()].reverse(), p = Array(2 ** bits.length).fill(0);
      simulate(c).forEach((v, i) => { let j = 0; for (const b of bits) j = j * 2 + (i >> b & 1); p[j] += v; });
      const all = p.map((v, i) => [v, i]), some = all.filter(x => x[0] > 5e-7);
      /* up to three qubits every outcome has its row; beyond that, the eight likeliest */
      const top = bits.length < 4 ? all : some.sort((a, b) => b[0] - a[0]).slice(0, 8).sort((a, b) => a[1] - b[1]); small.remove(); order.hidden = false; order.textContent = bits.length < 5 ? bits.map(b => 'q' + b).join('') : `q${bits[0]}…q${bits.at(-1)}`;
      while (bars.children.length > top.length) bars.lastChild.remove(); while (bars.children.length < top.length) bars.insertAdjacentHTML('beforeend', '<div><b class="ket"></b><span><i style="width:0"></i></span><span></span></div>');
      top.forEach(([v, i], k) => { const d = bars.children[k], w = (v * 100).toFixed(1) + '%'; d.className = v > 5e-7 ? '' : 'nil'; d.children[0].textContent = i.toString(2).padStart(bits.length, '0'); d.children[1].firstChild.getBoundingClientRect(); d.children[1].firstChild.style.width = v * 100 + '%'; d.children[2].textContent = w; });
      if (some.length > 8) { small.textContent = zh() ? `显示概率最高的 8 个结果，共 ${some.length} 个` : `The 8 likeliest of ${some.length} outcomes`; bars.after(small); small.className = 's dim'; } };
    /* a gate from the palette goes in before the measurement, on the first qubits; the register grows if the gate needs more of them */
    for (const b of keys) on(b, 'click', () => { const g = b.dataset.gate; if (!g) { box.value = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\ncreg c[2];'; return run(); }
      let c; try { c = parse(box.value); } catch { run(1); return box.focus(); }
      const [need, turns = 0] = GATES[g] || [c.n]; let t = box.value; if (need > c.n) t = t.replace(/\b(qreg|creg) (\w+) ?\[\d+\]/g, `$1 $2[${need}]`);
      const line = g === 'measure' ? `measure ${c.reg} -> ${(t.match(/^\s*creg (\w+)/m) || [, 'c'])[1]};` : `${g}${turns ? `(${['pi/2', '0', 'pi'].slice(0, turns).join(', ')})` : ''} ${g === 'barrier' ? c.reg : Array.from({ length: need }, (_, i) => `${c.reg}[${i}]`).join(', ')};`;
      const at = t.search(/^\s*measure\b/m); box.value = at < 0 ? t.replace(/\s*$/, '\n') + line : t.slice(0, at).replace(/\s*$/, '\n') + line + '\n' + t.slice(at).replace(/^\s+/, ''); run(); });
    /* the circuit writes itself once, line by line, when it comes into view; a click or a key puts the whole of it there at once */
    let left = still.matches ? [] : box.value.split('\n').slice(4), t = 0; const over = typed => { clearTimeout(t); if (!left.length) return; if (typed !== 1) box.value += '\n' + left.join('\n'); left = []; bars.removeAttribute('aria-live'); if (typed !== 1) run(); };
    const next = () => { box.value += '\n' + left.shift(); run(); if (left.length) t = setTimeout(next, 700); else bars.removeAttribute('aria-live'); };
    if (left.length) { box.value = box.value.split('\n').slice(0, 4).join('\n'); bars.setAttribute('aria-live', 'off'); const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); t = setTimeout(next, 500); } }, { threshold: .6 }); io.observe(out); stop.push(() => { io.disconnect(); clearTimeout(t); }); for (const n of ['pointerdown', 'focusin', 'keydown']) on(root, n, over); }
    on(box, 'input', () => { over(1); run(); }); run();
  };

  const chart = root => { const tip = root.querySelector('.tip'), pts = [...root.querySelectorAll('.pt')];
    const near = e => { let best = null, d = 44; for (const c of pts) { const r = c.getBoundingClientRect(); if (!r.width) continue; const k = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (k <= d) { d = k; best = c; } } best ? tell(best) : tip.hidden = true; };
    const tell = best => { const [n, ...v] = best.dataset.tip.split('|'), r = best.getBoundingClientRect(), o = root.getBoundingClientRect(); tip.innerHTML = `<b>${n}</b>${v.join('<br>')}`; tip.hidden = false; tip.style.left = clamp(r.left + r.width / 2 - o.left, 70, o.width - 70) + 'px'; tip.style.top = r.top - o.top + 'px'; };
    on(root, 'pointermove', near); on(root, 'pointerdown', near); on(root, 'pointerleave', () => { tip.hidden = true; }); 
    for (const g of root.querySelectorAll('svg')) { const mine = [...g.querySelectorAll('.pt')].reverse(); let i = 0; on(g, 'focus', () => { if (g.matches(':focus-visible')) tell(mine[i]); }); on(g, 'blur', () => { tip.hidden = true; });
      on(g, 'keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); i = (i + d + mine.length) % mine.length; tell(mine[i]); }); } };

  const start = () => {
    const $ = s => [...document.querySelectorAll(s)], fs = [header()], move = !still.matches;
    if (move && window.Lenis && document.body.classList.contains('over')) { lenis = new Lenis({ lerp: .1, wheelMultiplier: 1, autoRaf: true }); stop.push(() => { lenis.destroy(); lenis = null; }); }
    if (move) { $('[data-hero]').forEach(r => fs.push(hero(r))); $('[data-drift]').forEach(r => fs.push(drift(r))); $('[data-push]').forEach(r => fs.push(push(r))); $('[data-trio]').forEach(r => fs.push(trio(r))); first();
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
      $('[data-in]').forEach(x => io.observe(x)); stop.push(() => io.disconnect()); }
    const base = document.querySelector('script[src*="site.js"]')?.src.replace(/site\.js.*/, '') || '';
    const drawn = () => window.fqCloud ? 0 : window.__fqDrawn ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'drawings.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    $('[data-cloud]').forEach(r => fs.push(turn(r, async c => (await drawn(), fqCloud(c, base + 'field.bin')), { name: 'cloud', spin: .5, sweep: .9, tilt: 1.02, lean: -.7, lo: 0, hi: 1.5 }))); $('[data-crystal]').forEach(r => fs.push(turn(r, async c => (await drawn(), fqCrystal(c)), { name: 'crystal', spin: .16, sweep: .62, tilt: .36, lean: -.3, lo: -1.4, hi: 1.4 })));
    clock(fs);
    $('[data-tabs]').forEach(tabs); $('[data-lab]').forEach(lab); $('[data-filter]').forEach(filter); $('[data-chart]').forEach(chart);
  };
  on(document, 'click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.defaultPrevented) return; const el = document.getElementById(a.getAttribute('href').slice(1)); if (!el) return; e.preventDefault(); jump(el.getBoundingClientRect().top + scrollY); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); if (!one && self === top) history.replaceState(null, '', a.getAttribute('href')); }); stop = [];

  /* Inside a frame (a preview, or an app's viewer) links between files can fail, so pages are swapped in place. */
  if (one || self !== top) {
    let here = one ? 'https://preview.invalid/index.html' : location.href.split('#')[0]; const home = here;
    const go = async (url, hash, back) => {
      let html; if (one) { const f = new URL(url).pathname.slice(1); html = one.pages[f] || one.pages[(/^zh\//.test(f) ? 'zh/' : '') + '404.html']; } else { const res = await fetch(url); if (!res.ok) throw res.status; html = await res.text(); }
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (!one) doc.querySelectorAll('img,source').forEach(i => { for (const a of ['src', 'srcset']) if (i.hasAttribute(a)) i.setAttribute(a, i.getAttribute(a).replace(/(^|, )(\S+)/g, (_, c, u) => c + new URL(u, url).href)); });
      const swap = () => { stop.forEach(f => f()); stop = []; document.title = doc.title; document.documentElement.lang = doc.documentElement.lang; document.body.lang = doc.body.lang; document.body.className = doc.body.className; document.body.replaceChildren(...doc.body.childNodes); here = url; aim = hash || ''; if (!back) { try { history.pushState({ url, hash }, ''); } catch {} } scrollTo(0, 0); start(); const el = hash && document.getElementById(hash); if (el) jump(el.getBoundingClientRect().top + scrollY, 1); };
      if (document.startViewTransition && !still.matches) { const v = document.startViewTransition(swap); v.ready.catch(() => {}); v.finished.catch(() => {}); await v.updateCallbackDone; } else swap();
    };
    addEventListener('popstate', e => { go(e.state?.url || home, e.state?.hash, 1).catch(() => {}); });
    document.addEventListener('click', e => {
      const a = e.target.closest?.('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const raw = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(raw)) return;
      e.preventDefault(); const u = new URL(raw, here), h = u.hash.slice(1); u.hash = ''; go(u.href, h).catch(() => { location.href = a.href; });
    });
  }
  start();
})();
