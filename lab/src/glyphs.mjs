/* The gates as drawings. One grammar for the palette and the circuit: a square is a fixed gate, a circle turns by an angle (the bright arc
   is the angle, from the top), a dot is a control. Lines are one pixel wide and stand on whole pixels. */
import { GATES } from './state.mjs';

export const LABEL = { id: 'I', x: 'X', y: 'Y', z: 'Z', h: 'H', s: 'S', sdg: 'S†', sx: '√X', sxdg: '√X†', t: 'T', tdg: 'T†', rx: 'Rx', ry: 'Ry', rz: 'Rz', u: 'U', ecr: 'ECR', rxx: 'Rxx', ryy: 'Ryy', rzz: 'Rzz',
  p: 'P', u1: 'U1', u2: 'U2', u3: 'U3', u0: 'U0', cp: 'P', cu1: 'U1', cu3: 'U3', cu: 'U', crx: 'Rx', cry: 'Ry', crz: 'Rz', ch: 'H', csx: '√X', cy: 'Y', rzx: 'Rzx' };
const TURNS = new Set(['rx', 'ry', 'rz', 'u', 'rxx', 'ryy', 'rzz', 'p', 'u1', 'u2', 'u3', 'cp', 'cu1', 'cu3', 'cu', 'crx', 'cry', 'crz', 'rzx']), PLUS = new Set(['cx', 'ccx', 'c3x', 'c4x']), DOTS = new Set(['cz', 'ccz']);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), f = v => +v.toFixed(2);

/* the angle on the rim: clockwise from the top for a positive one. A whole turn or more fills the rim */
const arc = (y, r, a) => {
  if (!a) return ''; const full = Math.abs(a) >= 2 * Math.PI - 1e-9, v = full ? 0 : a; if (full) return `<circle class="arc" cy="${y}" r="${r}"/>`;
  return `<path class="arc" d="M0 ${f(y - r)}A${r} ${r} 0 ${Math.abs(v) > Math.PI ? 1 : 0} ${v > 0 ? 1 : 0} ${f(r * Math.sin(v))} ${f(y - r * Math.cos(v))}"/>`;
};
const word = (y, s, g) => { const k = s.length > 2 ? .4 : s.length > 1 ? .47 : .56, size = f(2 * g * k); return `<text aria-hidden="true" y="${f(y + size * .345)}" style="font-size:${size}px">${esc(s)}</text>`; };
const square = (y, s, g, cls = '') => `<rect class="face ${cls}" x="${-g}" y="${y - g}" width="${2 * g}" height="${2 * g}"/>${word(y, s, g)}`;
const round = (y, s, g, a) => `<circle class="face" cy="${y}" r="${g}"/>${arc(y, g, a)}${word(y, s, g)}`;
const dot = (y, g) => `<circle class="dot" cy="${y}" r="${f(Math.max(2.4, g * .27))}"/>`;
const plus = (y, g) => { const r = Math.round(g * .68); return `<circle class="face" cy="${y}" r="${r}"/><path class="ln" d="M${-r} ${y}h${2 * r}M0 ${y - r}v${2 * r}"/>`; };
const cross = (y, g, ring) => { const r = f(g * (ring ? .36 : .4)); return `${ring ? `<circle class="face" cy="${y}" r="${f(g * .68)}"/>` : ''}<path class="ln x" d="M${-r} ${f(y - r)}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}"/>`; };

/* op: { name, a: angles }, ys: the height of each of its qubits, g: half the side of a gate */
export const glyph = (op, ys, g) => {
  const { name, a = [] } = op, lo = Math.min(...ys), hi = Math.max(...ys), line = ys.length > 1 ? `<path class="ln tie" d="M0 ${lo}V${hi}"/>` : '';
  if (name === 'barrier') return `<path class="ln bar" d="M0 ${lo - g - 4}V${hi + g + 4}"/>`;
  /* a gate that the circuit defines: one box with its name over all its qubits, and a notch at each of them */
  if (op.own) {
    const tall = ys.length > 1, room = tall ? hi - lo + 2 * g - 10 : 2 * g - 4, size = Math.max(7.5, Math.min(g * (tall ? .9 : 1.1), room / name.length / .52)), y = (lo + hi) / 2, x = f(size * .33);
    return `<rect class="face" x="${-g}" y="${lo - g}" width="${2 * g}" height="${hi - lo + 2 * g}"/>${tall ? ys.map(y => `<path class="ln" d="M${-g} ${y}h${f(g * .28)}M${g} ${y}h${f(-g * .28)}"/>`).join('') : ''}<text aria-hidden="true" ${tall ? `transform="translate(${x},${y}) rotate(-90)"` : `y="${f(y + size * .33)}"`} style="font-size:${f(size)}px">${esc(name.slice(0, Math.floor(room / size / .5)))}</text>`;
  }
  const G = GATES[name], ctl = G.c; if (DOTS.has(name)) return line + ys.map(y => dot(y, g)).join('');
  const rest = ys.slice(ctl), marks = ys.slice(0, ctl).map(y => dot(y, g)).join('');
  if (PLUS.has(name)) return line + marks + plus(rest[0], g);
  if (name === 'swap' || name === 'cswap') return line + marks + rest.map(y => cross(y, g)).join('');
  if (name === 'iswap') return line + rest.map(y => cross(y, g, true)).join('');
  /* ECR is not symmetric: its first qubit is the filled one */
  if (name === 'ecr') return line + square(rest[0], 'ECR', g, 'full') + square(rest[1], 'ECR', g);
  return line + marks + rest.map(y => TURNS.has(name) ? round(y, LABEL[name], g, a[0]) : square(y, LABEL[name] || name.toUpperCase(), g)).join('');
};
export const meter = (y, g) => `<rect class="face" x="${-g}" y="${y - g}" width="${2 * g}" height="${2 * g}"/><path class="ln x" d="M${f(-g * .52)} ${f(y + g * .34)}a${f(g * .52)} ${f(g * .52)} 0 0 1 ${f(g * 1.04)} 0M0 ${f(y + g * .34)}l${f(g * .42)} ${f(-g * .78)}"/>`;

/* the same gate as a small sign for the palette, 30 pixels high */
export const sign = name => {
  const n = GATES[name]?.q ?? 1, at = (g, ys) => glyph({ name, a: [Math.PI / 2] }, ys, g); let body;
  if (name === 'barrier') body = '<path class="ln bar" d="M0 -14V14"/>';
  else if (n === 1) body = at(13, [0]); else if (/^r|ecr/.test(name)) body = name === 'ecr' ? square(0, 'ECR', 13) : round(0, LABEL[name], 13, Math.PI / 2);
  else if (name === 'cy') body = `<path class="ln tie" d="M0 -11V6"/>${dot(-11, 9)}${square(5, 'Y', 8)}`;
  else if (n === 2) body = at(9.5, name === 'cx' ? [-11, 6] : name === 'cz' ? [-9, 9] : [-8, 8]); else body = at(9.5, name === 'ccz' ? [-11, 0, 11] : [-12, -4, 7]);
  return `<svg viewBox="-15.5 -15.5 31 31" width="31" height="31" aria-hidden="true">${body}</svg>`;
};
