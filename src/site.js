(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = () => document.documentElement.lang.startsWith('zh');
  const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), ramp = (v, a, b) => clamp((v - a) / (b - a));
  const one = window.__fqBundle, base = document.querySelector('script[src*="site.js"]')?.src.replace(/site\.js.*/, '') || '';   /* read once: the address changes later */
  let stop = [];                                   // undo list for the page on screen
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); stop.push(() => t.removeEventListener(e, f, o)); };
  /* The scroll is the browser's own, on every page: the fingers and the momentum of the trackpad move the page directly, nothing smooths them a second time. Only a click on a link inside a page travels. */
  const jump = (y, now) => scrollTo({ top: y, behavior: now || still.matches ? 'instant' : 'smooth' });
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
  const drift = box => { const img = box.querySelector('.film') || box.querySelector('img'), side = box.classList.contains('band'); return () => { const r = box.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return;
    const k = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; img.style.transform = side ? `scale(1.12) translateX(${(-k * 8).toFixed(2)}%)` : `scale(1.08) translateY(${(-k * 6).toFixed(2)}%)`; }; };

  /* The three photographs beside the company text travel at three speeds. */
  const trio = box => { const im = [...box.querySelectorAll('img')]; return () => { const r = box.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; const k = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; im.forEach((x, i) => { x.style.transform = `scale(1.12) translateY(${(-k * [5, 9, 7][i]).toFixed(2)}%)`; }); }; };

  /* The company's milestones, the way hands move over a clock turned inside out: a scale of days runs past a fixed line. The date on the line is
     given in full, and the entries travel beside it. On an exact day the scale rises to one sharp peak; where the company names only a month or
     a quarter it stays broad. Where the page rests between two entries, the drawing goes on to the nearer one by itself; the page stays where it was left. */
  const story = root => {
    const frame = root.querySelector('.frame'), c = root.querySelector('canvas'), x = c.getContext('2d'), list = root.querySelector('ol'), hold = root.querySelector('.now .hold'), text = hold.firstElementChild, small = root.querySelector('.now small');
    const ev = [...list.children].map(e => ({ e, h: e.querySelector('h3'), m: e.querySelector('.more'), at: +e.dataset.at, from: +e.dataset.from, to: +e.dataset.to, now: e.dataset.now, q: e.dataset.q })), N = ev.length;
    const name = new Intl.DateTimeFormat(zh() ? 'zh-CN' : 'en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }), month = k => zh() ? k % 12 + 1 + '月' : new Intl.DateTimeFormat('en-US', { month: innerWidth <= 820 ? 'short' : 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, k, 1))), date = d => new Date(Date.UTC(2026, 0, 1 + d));
    const months = [...Array(12).keys()].map(k => [(Date.UTC(2026, k, 1) - Date.UTC(2026, 0, 1)) / 864e5, k]);
    let H, W, thin, Y, T, all, left, pitch, dpr, said = '', finger = 0, wait = 0, calm = 0, held = 0, pull = 0, rest = 0, beat = 0, last = 0, seen = scrollY; root.classList.add('live');
    const measure = () => { const s = getComputedStyle(frame), size = parseFloat(getComputedStyle(hold).fontSize); H = frame.clientHeight; W = frame.clientWidth; thin = W <= 820; left = thin ? 0 : parseFloat(getComputedStyle(root.querySelector('h2')).left);
      Y = thin ? clamp(H * .27, 168, 250) : H * .45; T = thin ? Y + size * .62 + 22 : Y; frame.style.setProperty('--line-y', Y + 'px'); pitch = thin ? 8 : 11; let g = 0;
      /* v.step, the way to the next entry: over half a window, and never less than the scale has to run, so that the days pass no faster than the page */
      for (const [j, v] of ev.entries()) { v.th = v.h.offsetHeight; v.lh = parseFloat(getComputedStyle(v.h).lineHeight); v.mh = v.m.offsetHeight; v.over = Math.max(0, T + (thin ? 0 : -v.lh / 2) + v.th + v.mh + (thin ? 18 : 40) - H); v.step = j < N - 1 ? Math.max(H * (thin ? .46 : .62), (ev[j + 1].at - v.at) * pitch) : 0; v.pos = g; g += v.over + v.step; } all = g; root.style.height = H + all + 'px';
      dpr = Math.min(devicePixelRatio || 1, 2); c.width = c.clientWidth * dpr; c.height = H * dpr; };
    /* where the page stands: the number of the entry, with the way to the next one as its fraction, and how far a long entry is scrolled */
    const place = g => { let i = 0; while (i < N - 1 && g >= ev[i + 1].pos) i++; const v = ev[i], over = clamp(g - v.pos, 0, v.over); return [i, i < N - 1 ? clamp((g - v.pos - v.over) / v.step) : 0, over]; };
    const scale = (D, near, r) => { const w = c.width / dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, H); const v = ev[r], a = Math.floor(D - Y / pitch) - 1, b = Math.ceil(D + (H - Y) / pitch) + 1, long = thin ? 27 : 60, base = thin ? 8 : 15, end = ev[N - 1].to, len = {};   /* past the last entry the scale fades out */
      for (let d = Math.max(a, 0); d <= Math.min(b, end + 26); d++) { const y = Y + (d - D) * pitch, u = (y - Y) / 74, soft = v.to - v.from > 60, on = d >= v.from && d <= v.to ? 1 : 0, peak = on * (soft ? Math.exp(-u * u / 7) * .62 : v.to - v.from > 5 ? .62 : 1), hump = .42 * Math.exp(-u * u), k = mix(hump, peak, near), first = months.some(m => m[0] === d), mark = ev.some(e => e.to - e.from < 5 && d >= e.from && d <= e.to);
        const l = len[d] = Math.max(base * (first ? 1.8 : 1), base + k * (long - base)), hot = mark ? 1 : on * near; x.globalAlpha = (hot ? mix(.3 + .4 * k, 1, mark ? 1 : near * .9) : clamp(.34 + (first ? .36 : 0) + .6 * k)) * clamp((end + 27 - d) / 24); x.fillStyle = hot ? '#fa5502' : '#f2f2ef'; x.fillRect(left, Math.round(y * dpr) / dpr, l, mark || first ? 1.5 : 1); }
      x.font = `${getComputedStyle(root).fontSize} ${getComputedStyle(text).fontFamily}`; x.textBaseline = 'middle'; x.fillStyle = '#f2f2ef'; for (const [d, n] of months) { const y = Y + (d - D) * pitch; if (!(d in len) || d > end) continue; x.globalAlpha = .62 * clamp((Math.abs(y - Y) - (thin ? 44 : 84)) / 60); x.fillText(month(n), left + len[d] + (thin ? 7 : 12), y + 1); } };
    /* where the scroll has brought the drawing: each entry holds for a while, and the change to the next takes the middle of the way */
    const led = () => { const [i, k, over] = place(clamp(-root.getBoundingClientRect().top, 0, all)); return [i, i + ease(ramp(k, .15, .85)), over]; };
    const draw = () => { const g = -root.getBoundingClientRect().top; if (g < -H || g > all + H) return; const [i0, f0, over0] = led(), f = mix(f0, rest, held), i = Math.min(N - 1, Math.floor(f + 1e-4)), k = clamp(f - i), over = i === i0 ? over0 : i < i0 ? ev[i].over : 0, next = i + 1 === i0 ? over0 : 0, r = Math.round(f), D = i < N - 1 ? mix(ev[i].at, ev[i + 1].at, k) : ev[i].at, near = ease(clamp(1 - Math.abs(f - r) / .3)); let y = 0; const top = [];
      for (let j = 0; j < N; j++) { const v = ev[j], d = Math.abs(f - j), s = mix(thin ? .8 : .7, 1, ease(clamp(1 - d))), o = ease(clamp(1 - d / .62)); v.s = s; v.o = o; top.push([y, v.lh * s / 2]); y += v.th * s + o * v.mh + (thin ? 20 : mix(18, 34, o)); }
      const mid = j => top[j][0] + (thin ? 0 : top[j][1]), at = i < N - 1 ? mix(mid(i) + over, mid(i + 1) + next, k) : mid(i) + over;
      /* at rest every line stands on whole pixels, so that the letters are sharp */
      const px = k ? y => y.toFixed(1) : y => Math.round(y * dpr) / dpr;
      ev.forEach((v, j) => { const past = f - j; v.e.style.transform = `translate3d(0,${px(T + top[j][0] - at)}px,0)`; v.h.style.transform = `scale(${v.s.toFixed(4)})`; v.h.style.opacity = (mix(.34, 1, ease(clamp(1 - Math.abs(past)))) * (thin && past > 0 ? clamp(1 - past * 1.7) : 1)).toFixed(3); v.m.style.transform = `translate3d(0,${px(v.th * v.s + (1 - v.o) * 16)}px,0)`; v.m.style.opacity = ease(clamp(1 - Math.abs(past) / .32)).toFixed(3); v.m.style.pointerEvents = Math.abs(past) < .3 ? '' : 'none'; });
      const day = Math.round(D), tell = Math.abs(f - r) < .16 ? ev[r].now : name.format(date(day)); if (tell !== said) { text.textContent = said = tell; text.style.marginRight = /[月日底]$/.test(tell) ? '-.13em' : ''; } const q = Math.abs(f - r) < .16 ? ev[r].q : `2026 Q${1 + Math.floor(date(day).getUTCMonth() / 3)}`; if (small.textContent !== q) small.textContent = q;
      hold.style.setProperty('--part', (1 - near).toFixed(3)); scale(D, near, r); };
    /* held: 0 follows the scroll, 1 stands on the entry it rested on. A spring without a swing moves it: it starts and ends softly on the way to the entry, and is soon back with the scroll. It stays on the entry while the scroll is still on its way there, so nothing ever runs against the fingers. */
    const pulse = now => { const d = Math.min(50, now - last) / 1e3, w = calm ? 10 : 18, x = held - calm, c = pull + w * x, e = Math.exp(-w * d); held = clamp(calm + (x + c * d) * e); pull = (pull - c * w * d) * e; last = now; if (Math.abs(calm - held) < .002 && Math.abs(pull) < .05) { held = calm; pull = 0; } beat = held === calm ? 0 : requestAnimationFrame(pulse); draw(); }, turn = v => { calm = v; if (!beat && held !== calm) { last = performance.now(); beat = requestAnimationFrame(pulse); } };
    const settle = () => { if (finger) return; const [, f] = led(), to = Math.round(f); if (Math.abs(to - f) < 1e-4) return; held = clamp((mix(f, rest, held) - f) / (to - f)); rest = to; pull = 0; turn(1); }, later = () => { clearTimeout(wait); wait = setTimeout(settle, 140); };
    const go = to => jump(Math.round(scrollY + root.getBoundingClientRect().top + to));
    on(window, 'scroll', () => { const d = scrollY - seen; seen += d; if (!held || (rest - led()[1]) * d <= 0) turn(0); later(); }, { passive: true }); on(window, 'touchstart', () => { finger = 1; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) on(window, n, () => { finger = 0; later(); }, { passive: true });
    ev.forEach((v, j) => { on(v.e, 'click', e => { if (!e.target.closest('.more')) go(v.pos); }); on(v.e, 'focusin', () => go(v.pos)); });
    let live = 1; const again = () => { if (live) { measure(); draw(); } }; on(window, 'resize', again); document.fonts?.ready.then(again); stop.push(() => { live = 0; clearTimeout(wait); cancelAnimationFrame(beat); }); measure(); window.__fq.history = { go: j => jump(scrollY + root.getBoundingClientRect().top + ev[j].pos, 1), n: N }; return draw;
  };

  /* An opening photograph comes a little closer as you leave it. */
  const push = box => { const img = box.querySelector('.film') || box.querySelector('img'); return () => { const k = clamp(scrollY / box.offsetHeight); if (k < 1) img.style.transform = `scale(${(1 + .14 * ease(k)).toFixed(4)})`; }; };

  /* A rendered loop: its first frame stands as a picture until the film has loaded. It moves only while it is on the screen, until someone stops it. */
  const drop = v => { v.pause(); v.removeAttribute('src'); v.load(); };   /* a film that is left behind stops loading, too */
  const films = vs => { if (navigator.connection?.saveData) return; const off = new Set(), here = new Set(), tall = matchMedia('(max-width:700px) and (orientation:portrait)').matches, run = v => { if (tall && 'wide' in v.dataset) return; if (!v.src) v.src = tall && v.dataset.tall || v.dataset.film; v.play().then(() => v.classList.add('on')).catch(() => {}); };
    const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: seen }) => { if (!seen) { here.delete(v); return v.pause(); } here.add(v); if (!off.has(v)) run(v); }), { rootMargin: '25% 0px' });
    for (const v of vs) { io.observe(v); const b = v.closest('li,section').querySelector('.hush'); if (!b || tall && 'wide' in v.dataset) continue; const say = b.textContent; b.hidden = false; on(b, 'click', () => { const quiet = !off.delete(v); if (quiet) { off.add(v); v.pause(); } else if (here.has(v)) run(v); b.textContent = quiet ? b.dataset.play : say; }); }
    stop.push(() => { io.disconnect(); vs.forEach(drop); }); };
  const touched = v => { if (navigator.connection?.saveData) return; const a = v.closest('a'); on(a, 'pointerenter', e => { if (e.pointerType !== 'mouse') return; if (!v.src) v.src = v.dataset.touch; v.play().then(() => v.classList.add('on')).catch(() => {}); }); on(a, 'pointerleave', () => v.pause()); stop.push(() => drop(v)); };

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

  /* The header lies on the top of the page and scrolls away with it. On a small screen it opens into the menu. */
  const header = () => {
    const el = document.querySelector('.bar'), nav = el.querySelector('nav'), b = el.querySelector('.burger'); 
    const set = v => { el.classList.toggle('open', v); b.setAttribute('aria-expanded', v); b.textContent = v ? (zh() ? '关闭' : 'Close') : (zh() ? '菜单' : 'Menu'); document.documentElement.style.overflow = v ? 'hidden' : ''; for (const x of document.querySelectorAll('main,footer')) x.inert = v; };
    on(b, 'click', () => set(!el.classList.contains('open'))); on(document, 'keydown', e => { if (e.key === 'Escape' && el.classList.contains('open')) { set(false); b.focus(); } }); on(nav, 'click', e => { if (e.target.closest('a')) set(false); }); on(matchMedia('(min-width: 1101px)'), 'change', () => set(false));
    stop.push(() => { document.documentElement.style.overflow = ''; });
  };

  /* The list of news shows one kind at a time. A link such as news.html#research opens it with that kind chosen. */
  let aim = location.hash.slice(1);
  const filter = root => { const b = [...root.querySelectorAll('button')], li = [...root.parentElement.querySelectorAll('[data-cat]')], show = x => { b.forEach(y => y.setAttribute('aria-pressed', y === x)); li.forEach(l => { l.hidden = !!x.dataset.k && l.dataset.cat !== x.dataset.k; }); };
    const to = () => { const x = aim && b.find(y => y.id === aim); if (x) show(x); }; b.forEach(x => on(x, 'click', () => show(x))); on(window, 'hashchange', () => { aim = location.hash.slice(1); to(); }); to(); };

  const chart = root => { const tip = root.querySelector('.tip'), pts = [...root.querySelectorAll('.pt')];
    const near = e => { let best = null, d = 44; for (const c of pts) { const r = c.getBoundingClientRect(); if (!r.width) continue; const k = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (k <= d) { d = k; best = c; } } best ? tell(best) : tip.hidden = true; };
    const tell = best => { const [n, ...v] = best.dataset.tip.split('|'), r = best.getBoundingClientRect(), o = root.getBoundingClientRect(); tip.innerHTML = `<b>${n}</b>${v.join('<br>')}`; tip.hidden = false; tip.style.left = clamp(r.left + r.width / 2 - o.left, 70, o.width - 70) + 'px'; tip.style.top = r.top - o.top + 'px'; };
    on(root, 'pointermove', near); on(root, 'pointerdown', near); on(root, 'pointerleave', () => { tip.hidden = true; }); 
    for (const g of root.querySelectorAll('svg')) { const mine = [...g.querySelectorAll('.pt')].reverse(); let i = 0; on(g, 'focus', () => { if (g.matches(':focus-visible')) tell(mine[i]); }); on(g, 'blur', () => { tip.hidden = true; });
      on(g, 'keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); i = (i + d + mine.length) % mine.length; tell(mine[i]); }); } };

  const start = () => {
    const $ = s => [...document.querySelectorAll(s)], fs = [], move = !still.matches;
    if (move) { $('[data-hero]').forEach(r => fs.push(hero(r))); $('[data-drift]').forEach(r => fs.push(drift(r))); $('[data-push]').forEach(r => fs.push(push(r))); $('[data-trio]').forEach(r => fs.push(trio(r))); films($('[data-film]')); $('[data-touch]').forEach(touched); if (innerHeight > 460) $('[data-time]').forEach(r => fs.push(story(r))); first();
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
      $('[data-in]').forEach(x => io.observe(x)); stop.push(() => io.disconnect()); }
    const drawn = () => window.fqCloud ? 0 : window.__fqDrawn ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'drawings.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    $('[data-cloud]').forEach(r => fs.push(turn(r, async c => (await drawn(), fqCloud(c, base + 'field.bin')), { name: 'cloud', spin: .5, sweep: .9, tilt: 1.02, lean: -.7, lo: 0, hi: 1.5 }))); $('[data-crystal]').forEach(r => fs.push(turn(r, async c => (await drawn(), fqCrystal(c)), { name: 'crystal', spin: .16, sweep: .62, tilt: .36, lean: -.3, lo: -1.4, hi: 1.4 })));
    header(); clock(fs);
    $('[data-tabs]').forEach(tabs); $('[data-filter]').forEach(filter); $('[data-chart]').forEach(chart);
  };
  on(document, 'click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.defaultPrevented) return; const el = document.getElementById(a.getAttribute('href').slice(1)); if (!el) return; e.preventDefault(); jump(el.getBoundingClientRect().top + scrollY); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); if (!one && self === top) history.replaceState(history.state, '', a.getAttribute('href')); }); stop = [];

  /* From page to page. The next page takes the place of this one without a reload: the style, the typefaces and this script stay, so a click is
     answered in the same moment. Pages are fetched ahead while nothing else is going on, and the opening picture of a page is loaded as soon as its
     link is pointed at. Inside a frame (a preview, or an app's viewer) the address stays as it is; everywhere else it changes, and going back works.
     Where any of this fails, the link does what links do. */
  const html = document.documentElement, real = !one && self === top, web = one || /^http/.test(location.protocol), key = () => Math.random().toString(36).slice(2), same = (a, b) => a.replace(/index\.html$/, '') === b.replace(/index\.html$/, '');
  let here = one ? 'https://preview.invalid/index.html' : location.href.split('#')[0], trip = 0, dwell = 0, spot = history.state?.k || key(), ys = {}; const home = here, texts = new Map(), built = [];
  const ask = (url, priority) => { const had = texts.get(url); if (had && Date.now() - had.at < 3e5) return had; const t = { at: Date.now() }; texts.set(url, t);
    if (one) { const f = new URL(url).pathname.slice(1); t.html = one.pages[f] || one.pages[(/^en\//.test(f) ? 'en/' : '') + '404.html']; }
    t.wait = one ? Promise.resolve() : fetch(url, { priority }).then(async r => { if (!r.ok) throw r.status; t.html = await r.text(); }); t.wait.catch(() => texts.delete(url)); return t; };
  /* The page as it will stand here, its files given in full: they are asked for before the address changes. */
  const read = (url, text) => { const doc = new DOMParser().parseFromString(text, 'text/html'), files = ['src', 'srcset', 'data-film', 'data-tall', 'data-touch'];
    if (!one) for (const x of doc.querySelectorAll('img,source,video')) for (const a of files) if (x.hasAttribute(a)) x.setAttribute(a, x.getAttribute(a).replace(/(^|, )(\S+)/g, (_, c, u) => c + new URL(u, url).href)); return doc; };
  const build = (url, t) => { if (t.page) return t.page; const doc = read(url, t.html), body = document.importNode(doc.body, true), pic = body.querySelector('img[fetchpriority=high]'); built.push(t); if (built.length > 3) built.shift().page = null;
    if (doc.documentElement.lang !== html.lang) for (const f of doc.documentElement.lang === 'en' ? ['Alegreya'] : ['Alegreya ZH', 'Zhuque']) document.fonts.load(`16px "${f}"`, 'a量').catch(() => {});
    return t.page = { doc, body, pic }; };
  const ready = url => { const t = ask(url, 'high'); t.html ? build(url, t) : t.wait.then(() => build(url, t)).catch(() => {}); };
  const told = Object.assign(document.createElement('p'), { className: 'sr' }); told.setAttribute('role', 'status'); told.style.cssText = 'position:fixed;top:0;margin:0'; html.append(told);

  /* Every step remembers the page it came from, and whether that page is the step right before it. A change of language is no step away: the way back then leads to the same page in the new language. */
  const other = u => { const root = new URL(html.lang === 'en' ? '../' : './', here).href, f = u.slice(root.length); return root + (/^en\//.test(f) ? f.slice(3) : 'en/' + f); };
  /* how: 0 a link, 1 back or forward, 2 the page that is already here, 3 the same page in the other language */
  const go = async (url, hash, how) => { const n = ++trip, t = ask(url, 'high'); if (!t.html) await t.wait; if (n !== trip) return; const { doc, body, pic } = build(url, t); t.page = null; if (doc.documentElement.dataset.v !== html.dataset.v) throw 'a new version';
    stop.forEach(f => f()); stop = []; for (const i of document.images) if (!i.complete) { i.parentElement.querySelectorAll('source').forEach(x => x.remove()); i.removeAttribute('srcset'); i.removeAttribute('src'); }   /* what is still on its way for the old page makes room */
    if (!how || how === 3) { const was = history.state?.from, from = how ? { from: was && other(was) } : { from: here, near: 1 }; ys[spot] = scrollY; if (real) history.scrollRestoration = 'manual'; try { history.pushState({ k: spot = key(), url, hash, ...from }, '', real ? url + (hash && '#' + hash) : undefined); } catch (e) { if (real) throw e; } } else if (how === 2 && real) history.replaceState(history.state, '', url);
    here = url; aim = hash; html.lang = doc.documentElement.lang; html.classList.add('moved'); html.classList.remove('first', 'play'); try { sessionStorage.fq = 1; } catch {}
    document.title = told.textContent = doc.title; for (const s of ['link[rel=canonical],link[rel=alternate]', 'meta[name=description],meta[property^="og:"]']) { document.head.querySelectorAll(s).forEach(x => x.remove()); document.head.append(...doc.head.querySelectorAll(s)); }
    if (pic?.complete) pic.decoding = 'sync'; else if (pic) { const box = pic.closest('.pic'); box.classList.add('late'); pic.decode().catch(() => {}).then(() => box.classList.remove('late')); }
    document.body.lang = body.lang; document.body.className = body.className; const left = [...document.images]; document.body.replaceChildren(...body.childNodes); for (const i of left) { i.removeAttribute('srcset'); i.removeAttribute('src'); }   /* Firefox goes on choosing files for pictures that have left the page, and the address they start from is now another one */
    scrollTo(0, 0); start();
    if (how === 1 && real) scrollTo(0, ys[spot] || 0); else if (hash) document.getElementById(hash)?.scrollIntoView(); ahead(); };
  const link = e => { const a = e.target.closest?.('a[href]'); if (!a || a.target || /^(\w+:|#)/.test(a.getAttribute('href'))) return; const u = new URL(a.getAttribute('href'), here), hash = u.hash.slice(1); u.hash = ''; return [u.href, hash]; };
  if (web) {
    document.addEventListener('click', e => { let l = link(e); if (!l || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      if (e.target.closest('.back')) { const s = history.state; if (s?.near) { e.preventDefault(); return history.back(); } if (s?.from) l = [s.from, '']; }
      const [url, hash] = l, stay = same(url, here); if (stay && hash && real) return; e.preventDefault(); go(url, hash, stay ? 2 : e.target.closest('[data-lang]') ? 3 : 0).catch(() => { location.href = url + (hash && '#' + hash); }); });
    const near = (e, ms) => { clearTimeout(dwell); const l = link(e); if (l && !same(l[0], here)) dwell = setTimeout(ready, ms, l[0]); };
    document.addEventListener('pointerover', e => near(e, 40), { passive: true }); document.addEventListener('focusin', e => near(e, 120)); document.addEventListener('pointerdown', e => near(e, e.pointerType === 'mouse' ? 0 : 40), { passive: true }); document.addEventListener('pointercancel', () => clearTimeout(dwell));
  }
  if (real) { for (const l of document.head.querySelectorAll('link[rel*=icon]')) l.href = l.href;   /* in full, for the same reason */
    try { ys = JSON.parse(sessionStorage.fqY); } catch {} if (!history.state?.k) history.replaceState({ k: spot }, '');
    addEventListener('popstate', e => { ys[spot] = scrollY; const k = e.state?.k, [url, hash = ''] = location.href.split('#'); spot = k || key(); if (!k) history.replaceState({ k: spot }, '');
      if (!same(url, here)) go(url, hash, 1).catch(() => location.reload()); else { trip++; if (k && history.scrollRestoration === 'manual') scrollTo(0, ys[k] || 0); } });
    /* a reload, or the way back from another site, is the browser's own business */
    addEventListener('pagehide', () => { ys[spot] = scrollY; try { sessionStorage.fqY = JSON.stringify(ys); } catch {} history.scrollRestoration = 'auto'; }); addEventListener('pageshow', e => { if (e.persisted && html.classList.contains('moved')) history.scrollRestoration = 'manual'; });
  } else addEventListener('popstate', e => { go(e.state?.url || home, e.state?.hash || '', 1).catch(() => {}); });

  /* Fetched ahead, one after the other and at the lowest priority: every page this one links to, and on a large screen the opening pictures of the pages in the menu. */
  const ahead = async () => { if (!real || !web || navigator.connection?.saveData) return; const n = trip, idle = () => new Promise(f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 300)), to = s => [...new Set([...document.querySelectorAll(s)].map(a => link({ target: a })?.[0]).filter(u => u && !same(u, here)))];
    await idle(); for (const u of to('a[href]')) { if (n !== trip) return; await ask(u, 'low').wait.catch(() => {}); } if (innerWidth <= 820) return;
    for (const u of to('.bar a[href]')) { await idle(); if (n !== trip) return; const t = texts.get(u), i = t?.html && !t.seen && read(u, t.html).querySelector('img[fetchpriority=high]'); if (!i) continue; i.setAttribute('fetchpriority', 'low'); t.seen = 1;
      const x = document.importNode(i.closest('picture') || i, true), y = x.querySelector?.('img') || x; await new Promise(f => { y.complete ? f() : y.onload = y.onerror = f; }); } };
  start(); document.readyState === 'complete' ? ahead() : addEventListener('load', ahead, { once: true });
})();
