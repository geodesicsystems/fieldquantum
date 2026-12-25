/* Reads OpenQASM 2.0: registers, whole-register gates, gates defined in the circuit, comments, the functions sin … sqrt.
   The text is the one source of truth. The drawing never holds a circuit of its own: what is changed there is changed here,
   in the text, by the functions at the end of this file, so comments and spacing stay as they were written. */
import { GATES } from './state.mjs';

export const MOST = 16;                                   // qubits
const GATES_MOST = 1500, PARTS_MOST = 20000;

/* what is wrong, where, and in which words (words.mjs has them) */
export class Slip extends Error { constructor(key, args, line, from, to) { super(key); Object.assign(this, { key, args, line, from, to }); } }

const TOKEN = /(\s+|\/\/[^\n]*|#[^\n]*)|("[^"\n]*")|((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*)|(->|==|[-+*/^()[\]{},;])|([^])/y;
const FUNCTIONS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, sqrt: Math.sqrt };

const tokens = text => {
  const out = []; let line = 1, at = 0; TOKEN.lastIndex = 0;
  while (at < text.length) {
    const m = TOKEN.exec(text), s = m[0], from = at; at += s.length;
    if (m[1] === undefined) out.push({ s, from, to: at, line, kind: m[2] ? 'text' : m[3] ? 'number' : m[4] ? 'name' : m[5] ? 'sign' : 'odd' });
    for (const ch of s) if (ch === '\n') line++;
  }
  out.push({ s: '', from: text.length, to: text.length, line, kind: 'end' }); return out;
};

/* names: values for the names an angle may hold, from param_names and param_values */
export const read = (text, names = {}) => {
  const tk = tokens(text); let i = 0;
  const P = { text, names, n: 0, bits: 0, qregs: [], cregs: [], defs: new Map(), stmts: [], ops: [], reads: [], used: new Set() };
  const now = () => tk[i], next = () => tk[i++], is = s => tk[i].s === s && tk[i].kind !== 'text', take = s => is(s) && !!next();
  const lineOf = t => text.slice(text.lastIndexOf('\n', t.from - 1) + 1, (text.indexOf('\n', t.from) + 1 || text.length + 1) - 1).replace(/\s*(\/\/|#).*/, '').trim();
  const no = (key, args = [], t = now(), end = t) => { throw new Slip(key, args, t.line, t.from, Math.max(end.to, t.from + 1)); };
  /* the statement a token stands in, up to its semicolon or the end of the line */
  const phrase = t => { let k = tk.indexOf(t), e = k; while (tk[e].kind !== 'end' && tk[e].s !== ';' && tk[e].line === t.line) e++; return text.slice(t.from, tk[Math.max(k, e - 1)].to); };
  const semicolon = first => { if (take(';')) return tk[i - 1].to; const last = tk[i - 1]; if (now().kind === 'end' || now().line > last.line) throw new Slip('semicolon', [lineOf(last)], last.line, last.to - 1, last.to); no('statement', [phrase(first)], first, now()); };
  const name = first => { if (now().kind !== 'name') no('statement', [phrase(first)], first, now()); return next(); };
  const whole = first => { if (now().kind !== 'number' || /\D/.test(now().s)) no('statement', [phrase(first)], first, now()); return +next().s; };

  /* angles: a small calculator. It gives back a function of the names, so that a defined gate can use it with its own */
  const angle = local => {
    const first = now(), bad = () => no('angle', [text.slice(first.from, now().to).trim() || now().s], first, now());
    const atom = () => {
      const t = next();
      if (t.s === '-') { const v = up(); return e => -v(e); } if (t.s === '+') return up();
      if (t.s === '(') { const v = sum(); if (!take(')')) bad(); return v; }
      if (t.kind === 'number') { const v = +t.s; return () => v; }
      if (t.kind === 'name') {
        if (t.s in FUNCTIONS && is('(')) { next(); const v = sum(), fn = FUNCTIONS[t.s]; if (!take(')')) bad(); return e => fn(v(e)); }
        if (local?.includes(t.s)) return e => e[t.s];
        if (/^pi$/i.test(t.s)) return () => Math.PI;
        if (Object.hasOwn(names, t.s)) { P.used.add(t.s); const v = names[t.s]; return () => v; }
      }
      i--; no('angle', [t.kind === 'name' ? t.s : text.slice(first.from, t.to)], t.kind === 'name' ? t : first, t);
    };
    const up = () => { const a = atom(); if (take('^')) { const b = up(); return e => a(e) ** b(e); } return a; };
    const times = () => { let a = up(); for (;;) { const p = a; if (take('*')) { const b = up(); a = e => p(e) * b(e); } else if (take('/')) { const b = up(); a = e => p(e) / b(e); } else return a; } };
    const sum = () => { let a = times(); for (;;) { const p = a; if (take('+')) { const b = times(); a = e => p(e) + b(e); } else if (take('-')) { const b = times(); a = e => p(e) - b(e); } else return a; } };
    const value = sum(), last = tk[i - 1]; return { from: first.from, to: last.to, line: first.line, value, first, last };
  };
  const angles = local => { const out = []; if (take('(')) { out.given = true; if (!take(')')) { do out.push(angle(local)); while (take(',')); if (!take(')')) no('angle', [text.slice(out[0].from, now().to)], out[0].first, now()); } } return out; };

  /* a register, or one of its bits */
  const wires = (regs, first) => {
    const t = now(); if (t.kind !== 'name') no('qubit', [t.kind === 'end' || t.s === ';' ? phrase(first) : t.s], t.kind === 'end' ? first : t); next();
    const reg = regs.find(r => r.name === t.s); let k = null, end = t;
    if (take('[')) { const d = now(); if (d.kind !== 'number' || /\D/.test(d.s)) no('qubit', [text.slice(t.from, d.to)], t, d); next(); if (!is(']')) no('qubit', [text.slice(t.from, now().to)], t, now()); end = next(); k = +d.s; }
    if (!reg && regs === P.qregs && !regs.length) no('noqubits', [], t);
    if (!reg || (k !== null && k >= reg.size)) no('qubit', [text.slice(t.from, end.to)], t, end);
    return { from: t.from, to: end.to, line: t.line, list: k === null ? Array.from({ length: reg.size }, (_, j) => reg.at + j) : [reg.at + k], all: k === null, t, end };
  };

  const find = t => { if (P.defs.has(t.s)) return { def: P.defs.get(t.s) }; const g = t.s.toLowerCase(); if (Object.hasOwn(GATES, g)) return { gate: g }; no('gate', [t.s], t); };
  const fits = (t, kind, a, q, end) => {
    const need = kind.def ? kind.def.p.length : GATES[kind.gate].p, many = kind.def ? kind.def.q.length : GATES[kind.gate].q;
    if (!need && a.given && a.length) no('noangles', [t.s], t, end); if (a.length !== need) no('angles', [t.s, need, a.length], t, end);
    if (q.length !== many) no('qubits', [t.s, many, q.length], t, end);
  };
  const made = (kind, name, a, q) => {
    if (!kind.def) return { name: kind.gate, gate: kind.gate, a, q, size: 1 };
    const env = Object.fromEntries(kind.def.p.map((k, j) => [k, a[j]])), body = kind.def.body.map(b => made(b.kind, b.name, b.a.map(x => x.value(env)), b.q.map(k => q[k])));
    return { name, own: true, a, q, body, size: body.reduce((s, b) => s + b.size, 0) };
  };
  const define = first => {
    const id = name(first), p = [], q = []; if (take('(')) { if (!is(')')) do p.push(name(first).s); while (take(',')); if (!take(')')) no('statement', [phrase(first)], first, now()); }
    do q.push(name(first).s); while (take(',')); if (!take('{')) no('statement', [phrase(first)], first, now());
    const body = []; while (!take('}')) {
      const t = now(); if (t.kind !== 'name') no(t.kind === 'end' ? 'brace' : 'statement', [t.kind === 'end' ? id.s : phrase(t)], t.kind === 'end' ? first : t); next();
      if (t.s === 'barrier') { do name(t); while (take(',')); semicolon(t); continue; }
      const kind = find(t), a = angles(p), w = []; do { const n = name(t); if (!q.includes(n.s)) no('qubit', [n.s], n); w.push(q.indexOf(n.s)); } while (take(','));
      semicolon(t); fits(t, kind, a, w, tk[i - 2]); if (new Set(w).size < w.length) no('same', [t.s, w.length], t, tk[i - 2]); body.push({ kind, name: t.s, a, q: w });
    }
    P.defs.set(id.s, { p, q, body });
  };

  const done = new Set(); let parts = 0;                  // qubits that have been measured
  while (now().kind !== 'end') {
    const first = next(), st = { from: first.from, line: first.line, kind: first.s, at: P.stmts.length };
    if (first.s === ';') continue; if (first.kind !== 'name') no('statement', [phrase(first)], first);
    if (first.s === 'OPENQASM') { if (now().kind !== 'number') no('statement', [phrase(first)], first, now()); const v = next(); if (Math.floor(+v.s) !== 2) no('version', [], first, v); semicolon(first); }
    else if (first.s === 'include') { if (now().kind !== 'text') no('statement', [phrase(first)], first, now()); next(); semicolon(first); }
    else if (first.s === 'qreg' || first.s === 'creg') {
      const id = name(first); if (!take('[')) no('statement', [phrase(first)], first, now()); const d = now(), size = whole(first); if (!take(']')) no('statement', [phrase(first)], first, now()); semicolon(first);
      const q = first.s === 'qreg', regs = q ? P.qregs : P.cregs; if ([...P.qregs, ...P.cregs].some(r => r.name === id.s)) no('twice', [id.s], id);
      if (q && (size < 1 || P.n + size > MOST)) no('many', [], d);
      Object.assign(st, { name: id.s, size, digits: [d.from, d.to] }); regs.push({ name: id.s, at: q ? P.n : P.bits, size, st }); if (q) P.n += size; else P.bits += size;
    }
    else if (first.s === 'gate') { define(first); st.name = [...P.defs.keys()].at(-1); }
    else if (first.s === 'opaque' || first.s === 'reset' || first.s === 'if') no('beyond', [first.s], first);
    else if (first.s === 'measure') {
      const q = wires(P.qregs, first); if (!take('->')) no('statement', [phrase(first)], first, now()); const b = wires(P.cregs, first); semicolon(first);
      if (q.list.length !== b.list.length) no('uneven', [], first, b.end); st.q = [q]; st.b = b;
      q.list.forEach((w, k) => { if (done.has(w)) no('read', [text.slice(q.from, q.to)], first, b.end); done.add(w); P.reads = P.reads.filter(r => r.bit !== b.list[k]); P.reads.push({ q: w, bit: b.list[k], st: st.at }); });
    }
    else if (first.s === 'barrier') {
      const q = []; do q.push(wires(P.qregs, first)); while (take(',')); semicolon(first); st.q = q; const list = [...new Set(q.flatMap(w => w.list))];
      P.ops.push({ name: 'barrier', idle: true, a: [], w: [], q: list, st: st.at, k: 0, line: first.line, size: 0 });
    }
    else {
      const kind = find(first), a = angles(), q = []; if (now().kind === 'end' || is(';')) fits(first, kind, a, [], first); do q.push(wires(P.qregs, first)); while (take(',')); const end = tk[i - 1]; semicolon(first); fits(first, kind, a, q, end);
      const v = a.map(x => { const v = x.value({}); if (!Number.isFinite(v)) no('finite', [text.slice(x.from, x.to)], x.first, x.last); return v; }), w = a.map(x => text.slice(x.from, x.to));
      const long = q.filter(x => x.all).map(x => x.list.length), times = long.length ? long[0] : 1; if (long.some(l => l !== times)) no('uneven', [], first, end);
      Object.assign(st, { kind: 'op', name: first.s, a, q });
      for (let k = 0; k < times; k++) {
        const list = q.map(x => x.list[x.all ? k : 0]); if (new Set(list).size < list.length) no('same', [first.s, list.length], first, end);
        const over = list.findIndex(x => done.has(x)); if (over >= 0) no('after', [], first, end);
        const op = made(kind, first.s, v, list); Object.assign(op, { w, st: st.at, k, line: first.line }); P.ops.push(op); parts += op.size;
      }
      if (P.ops.length > GATES_MOST || parts > PARTS_MOST) no('toomany', [GATES_MOST], first, end);
    }
    st.to = tk[i - 1].to; P.stmts.push(st);
  }
  if (!P.n) throw new Slip('noqubits', [], now().line, Math.max(0, text.length - 1), text.length);
  P.reads.sort((a, b) => a.bit - b.bit); return P;
};

/* ---- the columns of the drawing: every gate as far left as the gates before it allow. A gate on several qubits takes the wires between them too ---- */
export const columns = (ops, n) => {
  const free = new Array(n).fill(0); let last = 0;
  for (const op of ops) { const lo = Math.min(...op.q), hi = Math.max(...op.q); let c = 0; for (let w = lo; w <= hi; w++) c = Math.max(c, free[w]); for (let w = lo; w <= hi; w++) free[w] = c + 1; op.col = c; last = Math.max(last, c + 1); }
  return last;
};

/* ---- changes to the text ---- */
const wire = (P, q) => { const r = P.qregs.find(r => q < r.at + r.size); return `${r.name}[${q - r.at}]`; };
export const write = (P, name, w, q) => `${name}${w.length ? `(${w.join(',')})` : ''} ${q.map(k => wire(P, k)).join(',')};`;
const cut = (text, from, to, by = '') => text.slice(0, from) + by + text.slice(to);

/* a statement for a whole register, taken apart into one statement for each gate it stands for */
const apart = (P, st, swap = o => write(P, st.name, o.w, o.q)) => P.ops.filter(o => o.st === st.at).map(swap).filter(Boolean).join(' ');
/* takes a statement out, and its line too if nothing else is on it */
const drop = (text, from, to) => {
  const a = text.lastIndexOf('\n', from - 1) + 1, e = text.indexOf('\n', to), b = e < 0 ? text.length : e;
  if (!text.slice(a, from).trim() && !text.slice(to, b).trim()) return cut(text, e < 0 && a ? a - 1 : a, e < 0 ? b : b + 1);
  if (text[to] === ' ') to++; else if (text[from - 1] === ' ' && text.slice(a, from).trim()) from--; return cut(text, from, to);
};
export const remove = (P, op) => { const st = P.stmts[op.st]; if (op.idle || P.ops.filter(o => o.st === op.st).length === 1) return drop(P.text, st.from, st.to); return cut(P.text, st.from, st.to, apart(P, st, o => o === op ? '' : write(P, st.name, o.w, o.q))); };
/* both of these give back the new text and the place in it where the changed gate now stands */
export const setAngles = (P, op, w) => {
  const st = P.stmts[op.st], own = P.ops.filter(o => o.st === op.st);
  if (own.length > 1) { const say = o => write(P, st.name, o === op ? w : o.w, o.q), before = own.slice(0, op.k).map(say).join(' ').length; return [cut(P.text, st.from, st.to, apart(P, st, say)), st.from + before + (op.k ? 1 : 0)]; }
  let t = P.text; for (let k = w.length; k--;) t = cut(t, st.a[k].from, st.a[k].to, w[k]); return [t, st.from];
};

/* A new gate in a given column. It goes on a line of its own, after what must come before it and before what must come after.
   When the text runs wire by wire, or reads a qubit early, no such place may exist: then the text is first put in the order of the drawing,
   with what is declared at the front and what is read at the end */
export const insert = (P, name, w, q, col) => {
  const lo = Math.min(...q), hi = Math.max(...q), meets = o => Math.min(...o.q) <= hi && Math.max(...o.q) >= lo; let after = -1, before = Infinity;
  P.ops.forEach(o => { if (meets(o)) { if (o.col < col) after = Math.max(after, o.st); else before = Math.min(before, o.st); } });
  for (const r of P.reads) if (q.includes(r.q)) before = Math.min(before, r.st);
  if (after >= before) {
    const acts = s => ['op', 'barrier', 'measure'].includes(s.kind), own = P.stmts.slice(P.stmts.findIndex(acts), P.stmts.findLastIndex(acts) + 1);
    /* the comments that stand before a statement travel with it */
    const notes = new Map(own.map((s, k) => [s, (k ? P.text.slice(own[k - 1].to, s.from) : '').split('\n').map(l => l.trim()).filter(l => /^(\/\/|#)/.test(l))])), said = s => { const n = notes.get(s); notes.set(s, []); return n; };
    const whole = s => [...said(s), P.text.slice(s.from, s.to)], gates = P.ops.map((o, k) => [o, k]).sort(([a, j], [b, k]) => a.col - b.col || j - k).map(([o]) => o);
    const lines = [...own.filter(s => !acts(s)).flatMap(whole), ...gates.flatMap(o => [...said(P.stmts[o.st]), write(P, P.stmts[o.st].name || 'barrier', o.w, o.q)])], reads = own.filter(s => s.kind === 'measure').flatMap(whole);
    const t = cut(P.text, own[0].from, own.at(-1).to, [...lines, ...reads].join('\n')), again = read(t, P.names); columns(again.ops, again.n); return insert(again, name, w, q, col);
  }
  const line = write(P, name, w, q), start = s => P.text.lastIndexOf('\n', s.from - 1) + 1, end = s => { const e = P.text.indexOf('\n', s.to); return e < 0 ? P.text.length : e; };
  if (after >= 0) { const s = P.stmts[after], rest = P.text.slice(s.to, end(s)).trim(), at = rest && !/^(\/\/|#)/.test(rest) ? s.to : end(s); return [cut(P.text, at, at, (at === s.to && rest ? ' ' : '\n') + line), at + 1]; }
  const s = before < Infinity ? P.stmts[before] : P.stmts.find(x => x.kind === 'op' || x.kind === 'barrier' || x.kind === 'measure');
  if (s) { const inside = P.text.slice(start(s), s.from).trim(), at = inside ? s.from : start(s); return [cut(P.text, at, at, line + (inside ? ' ' : '\n')), at]; }
  const t = P.text.replace(/\s*$/, '\n'); return [t + line + '\n', t.length];
};

/* more or fewer qubits: the last register grows or shrinks, and the classical one it is read into with it. Gates on qubits that go away go with them */
export const resize = (P, n) => {
  let t = P.text; const r = P.qregs.at(-1), size = r.size + n - P.n; if (size < 1) return t;
  const mine = q => q.all && q.list[0] === r.at, bits = new Set(P.stmts.filter(s => s.kind === 'measure' && mine(s.q[0])).map(s => s.b.t.s)); if (P.cregs.at(-1)?.size === r.size) bits.add(P.cregs.at(-1).name);
  const edits = [], put = (s, list) => edits.push([s.from, s.to, list.length ? list.join(' ') : null]);
  for (const s of P.stmts) {
    if (s === r.st || (s.kind === 'creg' && bits.has(s.name))) edits.push([...s.digits, String(size)]);
    else if (s.kind === 'op') {
      const all = P.ops.filter(o => o.st === s.at), left = all.filter(o => o.q.every(q => q < n)), pairs = s.q.filter(q => q.all).length > 1 && s.q.some(mine);
      if (pairs || (left.length < all.length && !s.q.every(q => mine(q) || q.list.every(k => k < n)))) put(s, left.map(o => write(P, s.name, o.w, o.q)));
    }
    else if (s.kind === 'barrier' && s.q.some(q => !q.all && q.list[0] >= n)) { const q = [...new Set(s.q.flatMap(x => x.list))].filter(k => k < n); put(s, q.length ? [write(P, 'barrier', [], q)] : []); }
    else if (s.kind === 'measure' && !s.q[0].all && (s.q[0].list[0] >= n || (bits.has(s.b.t.s) && s.b.list[0] - P.cregs.find(c => c.name === s.b.t.s).at >= size))) put(s, []);
  }
  for (const [a, b, by] of edits.reverse()) t = by === null ? drop(t, a, b) : cut(t, a, b, by); return t;
};
export const clear = P => { let t = P.text; for (const s of [...P.stmts].reverse()) if (s.kind === 'op' || s.kind === 'barrier') t = drop(t, s.from, s.to); return t; };
