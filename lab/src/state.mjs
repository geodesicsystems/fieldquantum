/* A state-vector simulator without noise. A state of n qubits is 2^n complex amplitudes, held as two arrays;
   qubit 0 is the lowest bit of an amplitude's number, so |q[n-1] … q[1] q[0]⟩ reads as a binary number.

   Every gate can also be applied in part: a fraction f between 0 and 1 gives the gate's power U^f, which starts at
   "nothing" and ends at the gate itself. That is what lets the state turn smoothly while the line passes a gate. */

const { cos, sin, PI, SQRT1_2, hypot, atan2, max, min } = Math;
const c = (re, im = 0) => [re, im], turn = a => [cos(a), sin(a)];

/* ---- matrices, as flat lists of real and imaginary parts, row by row ---- */
const flat = rows => Float64Array.from(rows.flat(2));
const ONE = c(1), NIL = c(0);
const FIXED = {
  id: flat([[ONE, NIL], [NIL, ONE]]),
  x: flat([[NIL, ONE], [ONE, NIL]]),
  y: flat([[NIL, c(0, -1)], [c(0, 1), NIL]]),
  z: flat([[ONE, NIL], [NIL, c(-1)]]),
  h: flat([[c(SQRT1_2), c(SQRT1_2)], [c(SQRT1_2), c(-SQRT1_2)]]),
  s: flat([[ONE, NIL], [NIL, turn(PI / 2)]]),
  sdg: flat([[ONE, NIL], [NIL, turn(-PI / 2)]]),
  t: flat([[ONE, NIL], [NIL, turn(PI / 4)]]),
  tdg: flat([[ONE, NIL], [NIL, turn(-PI / 4)]]),
  sx: flat([[c(.5, .5), c(.5, -.5)], [c(.5, -.5), c(.5, .5)]]),
  sxdg: flat([[c(.5, -.5), c(.5, .5)], [c(.5, .5), c(.5, -.5)]]),
};
const rx = a => flat([[c(cos(a / 2)), c(0, -sin(a / 2))], [c(0, -sin(a / 2)), c(cos(a / 2))]]);
const ry = a => flat([[c(cos(a / 2)), c(-sin(a / 2))], [c(sin(a / 2)), c(cos(a / 2))]]);
const rz = a => flat([[turn(-a / 2), NIL], [NIL, turn(a / 2)]]);
const p = a => flat([[ONE, NIL], [NIL, turn(a)]]);
const u = (th, ph, la) => { const C = cos(th / 2), S = sin(th / 2); return flat([[c(C), c(-cos(la) * S, -sin(la) * S)], [c(cos(ph) * S, sin(ph) * S), c(cos(ph + la) * C, sin(ph + la) * C)]]); };

/* U^f of a unitary 2 × 2 matrix: each of its two eigenvalues turns the short way round, by the fraction f */
export const power = (U, f) => {
  if (f === 1) return U;
  const [ar, ai, br, bi, , , dr, di] = U, [er, ei] = [U[4], U[5]];
  const a = atan2(ar * di + ai * dr - br * ei - bi * er, ar * dr - ai * di - br * er + bi * ei) / 2, C = cos(a), S = sin(a);
  const vr = ar * C + ai * S, vi = ai * C - ar * S, wr = br * C + bi * S, wi = bi * C - br * S;
  const s = hypot(vi, wr, wi), half = atan2(s, vr), [x, y, z] = s < 1e-14 ? [0, 0, 1] : [-wi / s, -wr / s, -vi / s];
  const wrap = v => atan2(sin(v), cos(v)), one = wrap(a - half) * f, two = wrap(a + half) * f;
  /* −π and π are the same turn: both eigenvalues take the same side */
  const side = v => Math.abs(Math.abs(v) - PI * f) < 1e-9 * f ? PI * f : v, [r1, i1] = turn(side(one)), [r2, i2] = turn(side(two));
  const sr = (r1 + r2) / 2, si = (i1 + i2) / 2, tr = (r1 - r2) / 2, ti = (i1 - i2) / 2;
  return Float64Array.of(sr + z * tr, si + z * ti, x * tr + y * ti, x * ti - y * tr, x * tr - y * ti, x * ti + y * tr, sr - z * tr, si - z * ti);
};

/* two-qubit matrices in the order |q1 q0⟩ = 00, 01, 10, 11, where q0 is the first qubit the gate names */
const four = entries => { const m = new Float64Array(32); for (const [r, k, re, im = 0] of entries) { m[(r * 4 + k) * 2] = re; m[(r * 4 + k) * 2 + 1] = im; } return m; };
const swap = f => { const [r, i] = turn(PI * f), a = (1 + r) / 2, b = (1 - r) / 2; return four([[0, 0, 1], [1, 1, a, i / 2], [1, 2, b, -i / 2], [2, 1, b, -i / 2], [2, 2, a, i / 2], [3, 3, 1]]); };
const iswap = f => { const C = cos(PI * f / 2), S = sin(PI * f / 2); return four([[0, 0, 1], [1, 1, C], [1, 2, 0, S], [2, 1, 0, S], [2, 2, C], [3, 3, 1]]); };
const ecr = f => {
  const [r, i] = turn(PI * f), a = (1 + r) / 2, b = (1 - r) / 2 * SQRT1_2, d = -i / 2 * SQRT1_2, one = i / 2;   /* b + i d = (1 − e^{iπf})/2 · 1/√2 */
  return four([[0, 0, a, one], [1, 1, a, one], [2, 2, a, one], [3, 3, a, one], [0, 1, b, d], [1, 0, b, d], [2, 3, b, d], [3, 2, b, d], [0, 3, -d, b], [2, 1, -d, b], [1, 2, d, -b], [3, 0, d, -b]]);
};
const rxx = a => { const C = cos(a / 2), S = sin(a / 2); return four([[0, 0, C], [1, 1, C], [2, 2, C], [3, 3, C], [0, 3, 0, -S], [1, 2, 0, -S], [2, 1, 0, -S], [3, 0, 0, -S]]); };
const ryy = a => { const C = cos(a / 2), S = sin(a / 2); return four([[0, 0, C], [1, 1, C], [2, 2, C], [3, 3, C], [0, 3, 0, S], [1, 2, 0, -S], [2, 1, 0, -S], [3, 0, 0, S]]); };
const rzz = a => { const [r, i] = turn(a / 2); return four([[0, 0, r, -i], [1, 1, r, i], [2, 2, r, i], [3, 3, r, -i]]); };
const rzx = a => { const C = cos(a / 2), S = sin(a / 2); return four([[0, 0, C], [1, 1, C], [2, 2, C], [3, 3, C], [0, 2, 0, -S], [2, 0, 0, -S], [1, 3, 0, S], [3, 1, 0, S]]); };

/* ---- the gates. q: how many qubits, of which the first c are controls; p: how many angles.
   part(angles, f) gives the matrix that acts on the qubits after the controls ---- */
const fixed = (name, ctl = 0) => ({ q: 1 + ctl, c: ctl, p: 0, part: (_, f) => power(FIXED[name], f) });
const rot = (m, ctl = 0) => ({ q: 1 + ctl, c: ctl, p: 1, part: ([a], f) => m(a * f) });
const pair = (m, ctl = 0) => ({ q: 2 + ctl, c: ctl, p: 0, part: (_, f) => m(f) });
const pairRot = m => ({ q: 2, c: 0, p: 1, part: ([a], f) => m(a * f) });
export const GATES = {
  id: fixed('id'), x: fixed('x'), y: fixed('y'), z: fixed('z'), h: fixed('h'), s: fixed('s'), sdg: fixed('sdg'), sx: fixed('sx'), sxdg: fixed('sxdg'), t: fixed('t'), tdg: fixed('tdg'),
  rx: rot(rx), ry: rot(ry), rz: rot(rz), u: { q: 1, c: 0, p: 3, part: (a, f) => power(u(...a), f) },
  cx: fixed('x', 1), cy: fixed('y', 1), cz: fixed('z', 1), swap: pair(swap), iswap: pair(iswap), ecr: pair(ecr),
  rxx: pairRot(rxx), ryy: pairRot(ryy), rzz: pairRot(rzz), ccx: fixed('x', 2), ccz: fixed('z', 2),
  /* the rest of qelib1.inc and what other tools write, so that circuits from elsewhere can be read */
  p: rot(p), u1: rot(p), u2: { q: 1, c: 0, p: 2, part: ([a, b], f) => power(u(PI / 2, a, b), f) }, u3: { q: 1, c: 0, p: 3, part: (a, f) => power(u(...a), f) }, u0: { q: 1, c: 0, p: 1, part: () => FIXED.id },
  ch: fixed('h', 1), csx: fixed('sx', 1), crx: rot(rx, 1), cry: rot(ry, 1), crz: rot(rz, 1), cp: rot(p, 1), cu1: rot(p, 1), cu3: { q: 2, c: 1, p: 3, part: (a, f) => power(u(...a), f) },
  cu: { q: 2, c: 1, p: 4, part: ([a, b, d, g], f) => { const [r, i] = turn(g), m = u(a, b, d); return power(m.map((_, k) => k & 1 ? m[k - 1] * i + m[k] * r : m[k] * r - m[k + 1] * i), f); } },
  cswap: pair(swap, 1), rzx: pairRot(rzx), c3x: fixed('x', 3), c4x: fixed('x', 4),
};

/* ---- states ---- */
export const zero = n => { const s = { n, re: new Float64Array(2 ** n), im: new Float64Array(2 ** n) }; s.re[0] = 1; return s; };
export const copy = (from, to = zero(from.n)) => { to.re.set(from.re); to.im.set(from.im); return to; };

/* a 2 × 2 matrix on qubit t, where all bits of `ctl` are 1 */
const on1 = ({ re, im }, m, t, ctl) => {
  const [ar, ai, br, bi, er, ei, dr, di] = m, b = 1 << t, D = re.length;
  const plain = !ctl, diagonal = !br && !bi && !er && !ei;
  for (let hi = 0; hi < D; hi += 2 * b) for (let i = hi; i < hi + b; i++) {
    if (!plain && (i & ctl) !== ctl) continue;
    const j = i + b, xr = re[i], xi = im[i], yr = re[j], yi = im[j];
    if (diagonal) { re[i] = ar * xr - ai * xi; im[i] = ar * xi + ai * xr; re[j] = dr * yr - di * yi; im[j] = dr * yi + di * yr; continue; }
    re[i] = ar * xr - ai * xi + br * yr - bi * yi; im[i] = ar * xi + ai * xr + br * yi + bi * yr;
    re[j] = er * xr - ei * xi + dr * yr - di * yi; im[j] = er * xi + ei * xr + dr * yi + di * yr;
  }
};
/* a 4 × 4 matrix on qubits a (low) and b (high) */
const R4 = new Float64Array(4), I4 = new Float64Array(4), AT = new Int32Array(4);
const on2 = ({ re, im }, m, a, b, ctl) => {
  const A = 1 << a, B = 1 << b, D = re.length, both = A | B;
  for (let i = 0; i < D; i++) {
    if (i & both || (i & ctl) !== ctl) continue;
    AT[0] = i; AT[1] = i | A; AT[2] = i | B; AT[3] = i | both;
    for (let k = 0; k < 4; k++) { R4[k] = re[AT[k]]; I4[k] = im[AT[k]]; }
    for (let r = 0, w = 0; r < 4; r++) { let x = 0, y = 0; for (let k = 0; k < 4; k++, w += 2) { x += m[w] * R4[k] - m[w + 1] * I4[k]; y += m[w] * I4[k] + m[w + 1] * R4[k]; } re[AT[r]] = x; im[AT[r]] = y; }
  }
};

/* one gate, whole or in part. op: { gate, a: angles, q: qubits } or, for a gate defined in the circuit itself, { body: [op …], q } */
export const apply = (state, op, f = 1) => {
  if (f <= 0 || op.idle) return state;
  if (op.body) { const at = f * op.body.length; op.body.forEach((o, i) => apply(state, o, min(1, max(0, at - i)))); return state; }
  const g = GATES[op.gate], m = g.part(op.a, f); let ctl = 0; for (let i = 0; i < g.c; i++) ctl |= 1 << op.q[i];
  g.q - g.c === 1 ? on1(state, m, op.q[g.c], ctl) : on2(state, m, op.q[g.c], op.q[g.c + 1], ctl);
  return state;
};

/* ---- what can be read from a state ---- */
export const chances = ({ re, im }, out = new Float64Array(re.length)) => { for (let i = 0; i < re.length; i++) out[i] = re[i] * re[i] + im[i] * im[i]; return out; };

/* where qubit q points: ⟨X⟩, ⟨Y⟩ and ⟨Z⟩. The arrow is shorter than 1 when the qubit is entangled with others */
export const arrow = ({ re, im }, q) => {
  const b = 1 << q; let x = 0, y = 0, z = 0;
  for (let hi = 0; hi < re.length; hi += 2 * b) for (let i = hi; i < hi + b; i++) { const j = i + b; x += re[i] * re[j] + im[i] * im[j]; y += re[i] * im[j] - im[i] * re[j]; z += re[i] * re[i] + im[i] * im[i] - re[j] * re[j] - im[j] * im[j]; }
  return [2 * x, 2 * y, z];
};

/* ⟨ψ|P|ψ⟩ for a product of Pauli matrices, given as [[letter, qubit] …] */
const odd = v => { v ^= v >> 16; v ^= v >> 8; v ^= v >> 4; return 0x6996 >> (v & 15) & 1; };
export const expect = ({ re, im }, word) => {
  let flip = 0, sign = 0, ys = 0; for (const [l, q] of word) { if (l === 'X' || l === 'Y') flip |= 1 << q; if (l === 'Z' || l === 'Y') sign |= 1 << q; if (l === 'Y') ys++; }
  let r = 0, i = 0; for (let k = 0; k < re.length; k++) { const j = k ^ flip, s = odd(k & sign) ? -1 : 1; r += s * (re[j] * re[k] + im[j] * im[k]); i += s * (re[j] * im[k] - im[j] * re[k]); }
  return [r, -i, -r, i][ys & 3];
};

/* The chance of each outcome when only some qubits are read. `read` lists the qubits, the one behind the lowest classical bit first */
export const outcomes = (p, read, n) => {
  if (read.length === n && read.every((q, i) => q === i)) return p;
  const out = new Float64Array(2 ** read.length); for (let i = 0; i < p.length; i++) { let j = 0; for (let b = 0; b < read.length; b++) j |= (i >> read[b] & 1) << b; out[j] += p[i]; } return out;
};

/* Shots. The draws are made once and sorted, so that while the state turns the counts change with it instead of flickering */
export const draws = (shots, random = Math.random) => { const u = new Float64Array(shots); for (let i = 0; i < shots; i++) u[i] = random(); return u.sort(); };
export const count = (p, u, upto = u.length) => {
  const out = new Uint32Array(p.length); let k = 0, sum = 0; const total = p.reduce((a, b) => a + b, 0), last = p.findLastIndex(v => v > 0);
  /* `upto` draws of the sorted list, evenly spread over it, stand for a run that is still going */
  const step = u.length / upto; for (let i = 0; i < p.length && k < upto; i++) { sum += p[i]; while (k < upto && (i === last || u[Math.floor(k * step)] * total < sum)) { out[i]++; k++; } }
  return out;
};
