/* The state as a field: one disc for every bit string. Its area is the probability, relative to the likeliest one, and its lit half faces
   the way the phase points: right for 0, up for π/2. The upper half of the qubits picks the row, the lower half the column. */
const INK = [242, 242, 239], { PI, min, max, hypot, atan2, cos, sin, floor, ceil, round } = Math;

/* for small cells, every disc comes from a sheet of ready-made ones: 64 directions, and the radius in steps of half a pixel */
const sheets = new Map(), TURNS = 64;
const sheet = cell => {
  if (sheets.has(cell)) return sheets.get(cell);
  /* a disc smaller than a pixel gives as much light as it has area: the screen's brightness is not proportional to its numbers */
  const light = cell < 7 ? v => v ** (1 / 2.2) : v => v;
  const steps = cell, S = 4, out = new Uint8Array(TURNS * (steps + 1) * cell * cell), mid = cell / 2;
  for (let t = 0; t < TURNS; t++) { const cx = cos(t / TURNS * 2 * PI), cy = -sin(t / TURNS * 2 * PI); for (let k = 0; k <= steps; k++) { const r = k / 2 * .96, at = (t * (steps + 1) + k) * cell * cell; for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) { let v = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = x + (i + .5) / S - mid, dy = y + (j + .5) / S - mid, d = hypot(dx, dy); if (d < r) v += dx * cx + dy * cy > 0 ? 1 : .18; } out[at + y * cell + x] = light(v / S / S) * 255; } } }
  sheets.set(cell, out); return out;
};

export const field = canvas => {
  const g = canvas.getContext('2d'); let W = 0, H = 0, dpr = 1, n = 0, cols = 1, rows = 1, cell = 1, x0 = 0, y0 = 0, image, dots;
  /* the size of the square it may use, in CSS pixels; `most` is the largest a disc's cell may be */
  const fit = (side, bits, most = 290) => {
    dpr = min(3, devicePixelRatio || 1); n = bits; const cb = ceil(n / 2); cols = 1 << cb; rows = 1 << n - cb; cell = max(1, min(floor(side * dpr / cols), round(most * dpr)));
    const w = cols * cell, h = rows * cell; if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; canvas.style.width = w / dpr + 'px'; canvas.style.height = h / dpr + 'px'; image = null; }
    /* a faint point in every cell, so that the whole of the field is seen also where nothing is */
    dots = document.createElement('canvas'); dots.width = W; dots.height = H; const q = dots.getContext('2d'), s = max(1, round(min(1.5 * dpr, cell * .1))); q.fillStyle = `rgba(${INK},${cell > 9 ? .26 : .09})`; if (cell > 3) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) q.fillRect(floor((i + .5) * cell - s / 2), floor((j + .5) * cell - s / 2), s, s);
    return { w: W / dpr, h: H / dpr, cols, rows, cell: cell / dpr };
  };
  const draw = ({ re, im }, lit = -1) => {
    if (!W || re.length !== 1 << n) return; let big = 1e-12; for (let i = 0; i < re.length; i++) { const p = re[i] * re[i] + im[i] * im[i]; if (p > big) big = p; } big = Math.sqrt(big);
    const mask = cols - 1, cb = ceil(n / 2);
    if (cell > 20) {
      g.clearRect(0, 0, W, H); g.drawImage(dots, 0, 0); const R = cell * .44, ring = max(1, dpr * .8); g.lineWidth = ring;
      const white = new Path2D(), rims = [new Path2D(), new Path2D()];
      for (let i = 0; i < re.length; i++) {
        const r = hypot(re[i], im[i]) / big * R; if (r < .5) continue; const x = ((i & mask) + .5) * cell, y = ((i >> cb) + .5) * cell, a = -atan2(im[i], re[i]);
        white.moveTo(x + r * cos(a - PI / 2), y + r * sin(a - PI / 2)); white.arc(x, y, r, a - PI / 2, a + PI / 2); white.closePath();
        const rr = max(.1, r - ring / 2), rim = rims[r > 6 * dpr ? 0 : 1]; rim.moveTo(x + rr, y); rim.arc(x, y, rr, 0, 2 * PI);
      }
      /* where there is room, each cell says which bit string it is */
      if (cell >= 92 * dpr) { g.fillStyle = `rgba(${INK},.62)`; g.font = `${12.5 * dpr}px Code, monospace`; for (let i = 0; i < re.length; i++) g.fillText(i.toString(2).padStart(n, '0'), (i & mask) * cell + 2 * dpr, ((i >> cb) + 1) * cell - 3 * dpr); }
      g.strokeStyle = `rgba(${INK},.5)`; g.stroke(rims[0]); g.strokeStyle = `rgba(${INK},.34)`; g.stroke(rims[1]); g.fillStyle = `rgb(${INK})`; g.fill(white);
    } else {
      const s = sheet(cell), cc = cell * cell; image ||= g.createImageData(W, H); const px = new Uint32Array(image.data.buffer); px.fill(0); const ink = INK[2] << 16 | INK[1] << 8 | INK[0];
      for (let i = 0; i < re.length; i++) {
        const k = round(hypot(re[i], im[i]) / big * cell); if (!k) continue; const t = round(atan2(im[i], re[i]) / 2 / PI * TURNS) & TURNS - 1; let from = (t * (cell + 1) + k) * cc, to = (i >> cb) * cell * W + (i & mask) * cell;
        for (let y = 0; y < cell; y++, to += W) for (let x = 0; x < cell; x++) { const v = s[from++]; if (v) px[to + x] = v << 24 | ink; }
      }
      g.putImageData(image, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(dots, 0, 0); g.globalCompositeOperation = 'source-over';
    }
    if (lit >= 0 && lit < re.length) { const c = max(cell, 14 * dpr), x = ((lit & mask) + .5) * cell, y = ((lit >> cb) + .5) * cell; g.strokeStyle = '#fa5502'; g.lineWidth = max(1, round(dpr * 1.25)); const h = c / 2 - g.lineWidth / 2, w = min(c * .16, 12 * dpr); g.beginPath(); /* ⟨ and ⟩ around it */ const top = y - h * .92, bot = y + h * .92, lx = max(g.lineWidth, x - h - w * .2), rx = min(W - g.lineWidth, x + h + w * .2); g.moveTo(lx + w, top); g.lineTo(lx, y); g.lineTo(lx + w, bot); g.moveTo(rx - w, top); g.lineTo(rx, y); g.lineTo(rx - w, bot); g.stroke(); }
  };
  /* which bit string is under a point, in CSS pixels from the corner */
  const at = (x, y) => { const i = floor(x * dpr / cell), j = floor(y * dpr / cell); return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j << ceil(n / 2) | i; };
  return { fit, draw, at };
};
