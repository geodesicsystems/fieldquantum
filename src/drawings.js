/* Two drawings made from numbers, redrawn at the full resolution of the screen: an electron density as points, and a crystal
   lattice as lines. Both turn with the scroll and with the pointer, and rest when nothing moves. */
(() => {
  const dpr = () => Math.min(devicePixelRatio || 1, 3);

  /* Electron density of benzene. field.bin holds log10(density, e/bohr³) for one eighth of the molecule on a 0.08 Å
     grid. Random points are carried along the gradient on to surfaces of equal density; symmetry supplies the other seven eighths. */
  const NX = 64, NY = 64, NZ = 44, H = .08;
  const sample = raw => {
    const g = (x, y, z) => { x = Math.min(Math.abs(x) / H, NX - 1.001); y = Math.min(Math.abs(y) / H, NY - 1.001); z = Math.min(Math.abs(z) / H, NZ - 1.001);
      const i = x | 0, j = y | 0, k = z | 0, a = x - i, b = y - j, c = z - k, at = (i, j, k) => raw[k * NX * NY + j * NX + i] / 65535 * 6 - 5;
      return (((at(i, j, k) * (1 - a) + at(i + 1, j, k) * a) * (1 - b) + (at(i, j + 1, k) * (1 - a) + at(i + 1, j + 1, k) * a) * b) * (1 - c)
        + ((at(i, j, k + 1) * (1 - a) + at(i + 1, j, k + 1) * a) * (1 - b) + (at(i, j + 1, k + 1) * (1 - a) + at(i + 1, j + 1, k + 1) * a) * b) * c); };
    let s = 7; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
    const LEVELS = [[-.55, 16000, .72], [-1.0, 22000, .52], [-1.6, 24000, .32], [-2.3, 26000, .2]], out = [];
    LEVELS.forEach(([L, n, w], li) => { let tries = 0; for (let m = 0; m < n && tries < 2e6; tries++) { let x = rnd() * 4.9, y = rnd() * 4.9, z = rnd() * 3.3, v = g(x, y, z); if (Math.abs(v - L) > .5) continue; let gx, gy, gz, q;
        for (let it = 0; it < 4; it++) { const e = .05; gx = (g(x + e, y, z) - g(x - e, y, z)) / .1; gy = (g(x, y + e, z) - g(x, y - e, z)) / .1; gz = (g(x, y, z + e) - g(x, y, z - e)) / .1; q = gx * gx + gy * gy + gz * gz; if (q < .02) break; const d = (L - v) / q; x += gx * d; y += gy * d; z += gz * d; v = g(x, y, z); }
        if (q < .02 || Math.abs(v - L) > .01 || x < 0 || y < 0 || z < 0 || x > 4.95 || y > 4.95 || z > 3.4) continue; const r = Math.sqrt(q); if (rnd() > r / 4.5) continue;
        out.push(x, y, z, gx / r, gy / r, gz / r, w, li); m++; } });
    return new Float32Array(out); };
  const VS = `attribute vec3 p, n; attribute vec2 w; uniform mat3 R; uniform vec3 s; uniform vec4 v; varying float a; varying float h;
    void main(){ vec3 q = R * (p * s), m = R * (n * s); float d = v.z / (v.z - q.z); gl_Position = vec4(q.x * v.x * d, q.y * v.y * d, 0., 1.);
      float rim = 1. - abs(m.z); a = w.x * (.05 + .95 * rim * rim * rim) * (.62 + .05 * q.z); h = step(.5, 1. - w.y); gl_PointSize = v.w; }`;
  const FS = `precision mediump float; varying float a; varying float h; uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.) * clamp(a, 0., 1.); }`;
  window.fqCloud = async (canvas, url) => {
    let raw = window.__fqBundle?.field; if (!raw) { const r = await fetch(url); if (!r.ok) throw r.status; raw = await r.arrayBuffer(); }
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) throw 'webgl';
    const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw gl.getProgramInfoLog(P); gl.useProgram(P);
    const D = sample(new Uint16Array(raw)), N = D.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
    for (const [k, n, o] of [['p', 3, 0], ['n', 3, 12], ['w', 2, 24]]) { const l = gl.getAttribLocation(P, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }
    const U = k => gl.getUniformLocation(P, k), uR = U('R'), uS = U('s'), uV = U('v'); gl.uniform3f(U('ink'), .95, .95, .94); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    return { points: N * 8, draw(spin, tilt) { const k = dpr(), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const c = Math.cos(spin), s = Math.sin(spin), a = Math.cos(tilt), b = Math.sin(tilt); gl.uniformMatrix3fv(uR, false, [c, s * a, s * b, -s, c * a, c * b, 0, -b, a]);
      const f = Math.min(w / 9.4, h / 8.6); gl.uniform4f(uV, 2 * f / w, 2 * f / h, 26, Math.max(1, k * .82)); for (let i = 0; i < 8; i++) { gl.uniform3f(uS, i & 1 ? -1 : 1, i & 2 ? -1 : 1, i & 4 ? -1 : 1); gl.drawArrays(gl.POINTS, 0, N); } } };
  };

  /* The three example structures of the original crystal page, each drawn from its own lattice: strontium titanate as titanium-oxygen
     octahedra with strontium between them, silicon as its net of bonds, rock salt as two kinds of ions. Positions run from −1 to 1. */
  window.fqCrystal = canvas => {
    const x = canvas.getContext('2d'), at = (n, ...p) => p.map(v => v * 2 / n - 1), DIAMOND = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]];
    const cube = (n, f) => { for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) f(i, j, k); };
    const step = (n, i, j, k, f) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(([a, b, c]) => { if (i + a <= n && j + b <= n && k + c <= n) f(at(n, i + a, j + b, k + c)); });
    const MAKE = {
      SrTiO3: s => { cube(2, (i, j, k) => { const p = at(2, i, j, k); s.balls.push([p, .112, 'Sr']); step(2, i, j, k, q => s.lines.push([p, q, .112, .112, .55])); if (i < 2 && j < 2 && k < 2) { const [a, b, c] = at(2, i + .5, j + .5, k + .5); s.cages.push([[a, b, c], [[a + .5, b, c], [a - .5, b, c], [a, b + .5, c], [a, b - .5, c], [a, b, c + .5], [a, b, c - .5]]]); } }); },
      Si: s => { const all = []; cube(2, (i, j, k) => DIAMOND.forEach(([a, b, c]) => { const p = [i + a, j + b, k + c]; if (p.every(v => v <= 2)) all.push(p); })); const on = all.length;
        for (let n = 0; n < on; n++) { const p = all[n].map(v => v + .25); if (p.every(v => v < 2)) all.push(p); } const held = new Set();
        for (let n = on; n < all.length; n++) for (let m = 0; m < on; m++) if (Math.hypot(...all[n].map((v, d) => v - all[m][d])) < .45) { held.add(n).add(m); s.lines.push([at(2, ...all[n]), at(2, ...all[m]), .062, .062, 1]); }
        for (const n of held) s.balls.push([at(2, ...all[n]), .062, 'Si']); },
      NaCl: s => cube(2, (i, j, k) => { const na = (i + j + k) % 2, p = at(2, i, j, k); s.balls.push([p, na ? .1 : .2, na ? 'Na' : 'Cl']); step(2, i, j, k, q => s.lines.push([p, q, na ? .1 : .2, na ? .2 : .1, .8])); }) };
    const made = {}, FACES = [], EDGES = []; for (const a of [0, 1]) for (const b of [2, 3]) for (const c of [4, 5]) FACES.push([a, b, c]); for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) if ((a ^ 1) !== b) EDGES.push([a, b]);
    let now = 'SrTiO3', last = [0, 0];
    const draw = (turn, tilt) => { last = [turn, tilt]; const paper = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); const k = dpr(), W = canvas.clientWidth, H = canvas.clientHeight; if (!W) return; const w = Math.round(W * k), h = Math.round(H * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.lineJoin = x.lineCap = 'round';
      const S = made[now] ||= (o => (MAKE[now](o), o))({ balls: [], lines: [], cages: [] }), c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(tilt), b = Math.sin(tilt), D = 8.4, u = Math.min(W / 3.62, H / 3.66), cx = W / 2, cy = H / 2;
      const pr = p => { const X = c * p[0] + s * p[2], q = -s * p[0] + c * p[2], Z = b * p[1] + a * q, d = u * D / (D - Z); return [cx + X * d, cy - (a * p[1] - b * q) * d, Z, d]; };
      const near = z => Math.min(1, Math.max(0, (z + 1.5) / 3)), ink = o => `rgba(242,242,239,${o.toFixed(3)})`, line = (p, q, o, t) => { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.strokeStyle = ink(o); x.lineWidth = t; x.stroke(); }, items = [];
      for (const [p, q, i, j, o] of S.lines) { const m = pr(p), n = pr(q), l = Math.hypot(n[0] - m[0], n[1] - m[1]), e = [(n[0] - m[0]) / l, (n[1] - m[1]) / l], z = (m[2] + n[2]) / 2, ri = i * m[3], rj = j * n[3]; if (l > ri + rj) items.push([z - .02, () => line([m[0] + e[0] * ri, m[1] + e[1] * ri], [n[0] - e[0] * rj, n[1] - e[1] * rj], (.1 + .62 * near(z) ** 1.5) * o, 1 + .5 * near(z) * o)]); }
      const balls = S.balls.map(([p, r, el]) => [...pr(p), r, el]); for (const [X, Y, z, d, r, el] of balls) items.push([z, () => { const t = near(z); x.beginPath(); x.arc(X, Y, r * d, 0, 7); x.fillStyle = el === 'Na' ? '#fa5502' : paper; if (el === 'Na') { x.globalAlpha = .3 + .7 * t; x.beginPath(); x.arc(X, Y, r * d * .72, 0, 7); x.fill(); x.globalAlpha = 1; return; } x.fill(); x.strokeStyle = ink(.2 + .8 * t * t); x.lineWidth = 1 + .6 * t; x.stroke(); }]);
      const cages = S.cages.map(([p, o]) => [pr(p), o.map(pr)]);
      for (const [m, o] of cages) { const t = near(m[2]); items.push([m[2], () => { const front = new Set(), faces = [];
        for (const f of FACES) { const [p, q, r] = f.map(i => o[i]), cr = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), odd = (f[0] ^ f[1] ^ f[2]) & 1; if ((cr < 0) !== !!odd) { faces.push(f); front.add(f[0] + '' + f[1]).add(f[0] + '' + f[2]).add(f[1] + '' + f[2]); } }
        for (const f of faces) { x.beginPath(); f.forEach((i, n) => n ? x.lineTo(o[i][0], o[i][1]) : x.moveTo(o[i][0], o[i][1])); x.closePath(); x.globalAlpha = .66; x.fillStyle = paper; x.fill(); x.globalAlpha = 1; x.fillStyle = ink((.025 + .03 * (f[1] === 2) + .035 * (f[2] === 4)) * (.4 + .9 * t)); x.fill(); }
        for (const [i, j] of EDGES) if (!front.has(i + '' + j)) line(o[i], o[j], .06 + .16 * t, 1);
        x.beginPath(); x.arc(m[0], m[1], .052 * m[3], 0, 7); x.globalAlpha = .28 + .72 * t; x.fillStyle = '#fa5502'; x.fill(); x.globalAlpha = 1;
        for (const [i, j] of EDGES) if (front.has(i + '' + j)) line(o[i], o[j], .16 + .84 * t * t, 1 + .6 * t); for (const p of o) if (p[2] > m[2] - .1) { x.beginPath(); x.arc(p[0], p[1], .03 * p[3], 0, 7); x.fillStyle = ink(.25 + .75 * t); x.fill(); } }]); }
      items.sort((p, q) => p[0] - q[0]); for (const i of items) i[1]();
      /* each kind of atom is named once, on one of the nearest: inside its circle where that is wide enough, beside it where not */
      x.font = `400 ${getComputedStyle(document.body).fontSize} Alegreya,"Alegreya ZH",Georgia,serif`; x.textBaseline = 'middle'; x.fillStyle = ink(1); x.strokeStyle = paper; x.lineWidth = 6;
      const tag = (el, X, Y, r) => { const wide = x.measureText(el).width; if (r * 1.5 > wide) { x.textAlign = 'center'; x.fillText(el, X, Y + 1); return; } x.textAlign = 'left'; const l = Math.min(X + r + 7, W - wide - 4); x.strokeText(el, l, Y); x.fillText(el, l, Y); };
      const first = l => l.reduce((p, q) => q[2] > p[2] ? q : p), names = [...new Set(balls.map(q => q[5]))]; for (const el of names) { const q = first(balls.filter(z => z[5] === el)); tag(el, q[0], q[1], q[3] * q[4]); }
      if (cages.length) { const g = first(cages.map(q => [...q[0], q])), o = g[4][1].reduce((p, q) => q[1] < p[1] ? q : p); tag('Ti', g[0], g[1], .052 * g[3]); tag('O', o[0], o[1], .03 * o[3]); } };
    return { draw, show(id) { now = id; draw(...last); }, get names() { return Object.keys(MAKE); } };
  };
})();
