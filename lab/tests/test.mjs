/* Tests of everything behind the screen: gates in part, the text and what editing does to it, columns, shots, messages, the four circuits.
   node lab/tests/test.mjs      (tests/browser.mjs tries the lab itself, tests/against_qiskit.py compares the simulator with Qiskit) */
import assert from 'node:assert/strict'; import { circuit, dice } from './random.mjs';
import { read, columns, insert, remove, setAngles, resize, clear, write, Slip } from '../src/qasm.mjs'; import { GATES, zero, copy, apply, chances, arrow, expect, outcomes, draws, count } from '../src/state.mjs';
import { EXAMPLES, PLAIN } from '../src/examples.mjs'; import { WORDS, GROUPS, NAMED, START, SLIPS } from '../src/words.mjs';

const run = (ops, s) => { for (const o of ops) apply(s, o); return s; };
const some = (n, d) => { const s = zero(n); let t = 0; for (let i = 0; i < 2 ** n; i++) { s.re[i] = d() - .5; s.im[i] = d() - .5; t += s.re[i] ** 2 + s.im[i] ** 2; } for (let i = 0; i < 2 ** n; i++) { s.re[i] /= t ** .5; s.im[i] /= t ** .5; } return s; };
const gap = (a, b) => { let g = a.n === b.n ? 0 : 9; for (let i = 0; i < a.re.length; i++) g = Math.max(g, Math.abs(a.re[i] - b.re[i]), Math.abs(a.im[i] - b.im[i])); return g; };
const close = (a, b, why, to = 1e-10) => assert.ok(gap(a, b) < to, `${why}: ${gap(a, b)}`);
const note = (text, tests) => console.log(`✓ ${text}`, tests ? `(${tests})` : '');

{ /* a gate in three uneven parts is the gate; a part keeps the length of the state; nothing at all is nothing */
  const d = dice(5); let k = 0; for (const [name, g] of Object.entries(GATES)) for (let r = 0; r < 12; r++) {
    const n = 5, q = []; while (q.length < g.q) { const w = d.n(n); if (!q.includes(w)) q.push(w); } const a = Array.from({ length: g.p }, () => d() * 14 - 7), op = { gate: name, a, q }, s = some(n, d), f = d(), h = (1 - f) * d();
    const whole = apply(copy(s), op), parts = copy(s); for (const p of [f, h, 1 - f - h]) apply(parts, op, p); close(whole, parts, `${name}(${a}) in parts`); close(apply(copy(s), op, 0), s, `${name}, no part`); k++;
    assert.ok(Math.abs(chances(apply(copy(s), op, f)).reduce((x, y) => x + y) - 1) < 1e-12);
  } note('every gate can be applied in parts', k);
}

{ /* columns: no two gates share a wire in a column, and the drawing keeps the order in which gates meet */
  let k = 0; for (let seed = 1; seed <= 300; seed++) { const { text } = circuit(seed, { gates: 30 }), P = read(text), c = columns(P.ops, P.n), at = new Map(); assert.equal(c, Math.max(...P.ops.map(o => o.col)) + 1);
    P.ops.forEach((o, i) => { for (let w = Math.min(...o.q); w <= Math.max(...o.q); w++) { assert.ok(!at.has(`${w}:${o.col}`)); at.set(`${w}:${o.col}`, 1); } for (let j = 0; j < i; j++) if (P.ops[j].q.some(q => o.q.includes(q))) assert.ok(P.ops[j].col < o.col); k++; }); }
  note('columns', k);
}

/* what a change should do, worked out on the list of gates instead of on the text */
const span = o => [Math.min(...o.q), Math.max(...o.q)], meet = (a, b) => span(a)[0] <= span(b)[1] && span(a)[1] >= span(b)[0], notes = t => (t.match(/\/\/[^\n]*/g) || []).sort().join('|');
{ let k = 0, plus = 0; for (let seed = 1; seed <= 1200; seed++) {
    const d = dice(seed * 7), { text } = circuit(seed, { gates: 14, reads: seed % 2 === 0 }); let P = read(text); columns(P.ops, P.n);
    for (let turn = 0; turn < 6; turn++) {
      const s = some(P.n, d), x = d(); let t, want;
      if (x < .4) { /* a new gate in a given column: after what stands before that column, before what stands in it or behind it */
        const name = d.of(Object.keys(START).concat('h', 'cx', 'ccx', 'swap', 'ecr', 'barrier').filter(g => (GATES[g]?.q ?? 2) <= P.n)), many = GATES[name]?.q ?? 2, q = []; while (q.length < many) { const w = d.n(P.n); if (!q.includes(w)) q.push(w); }
        const col = d.n(columns(P.ops, P.n) + 2), w = START[name] || [], from = insert(P, name, w, q, col); t = from[0]; const Q = read(t), at = Q.ops.findIndex(o => Q.stmts[o.st].from === from[1]); assert.ok(at >= 0 && Q.ops[at].name === name && Q.ops[at].q.join() === q.join(), `seed ${seed}: the place of the new gate`); columns(Q.ops, Q.n);
        const me = Q.ops[at], early = P.ops.filter(o => meet(o, me) && o.col < col);
        assert.equal(Q.ops.length, P.ops.length + 1); assert.ok(me.col <= col || early.every(o => o.col < me.col));
        const order = P.ops.map((o, i) => [o, i]).sort(([a, i], [b, j]) => a.col - b.col || i - j).map(v => v[0]); want = s0 => { for (const o of order.filter(o => o.col < col)) apply(s0, o); apply(s0, me); for (const o of order.filter(o => o.col >= col)) apply(s0, o); return s0; }; plus++;
      } else if (x < .65 && P.ops.length) { const o = d.of(P.ops); t = remove(P, o); const left = P.ops.filter(p => p !== o); want = s0 => run(left, s0); assert.equal(read(t).ops.length, left.length); }
      else if (x < .8 && P.ops.some(o => o.w.length)) { const o = d.of(P.ops.filter(o => o.w.length)), w = o.w.map(() => d.of(['0.25', '-pi/7', '3'])), [t2, place] = setAngles(P, o, w); t = t2; const Q = read(t), me = Q.ops.find(p => Q.stmts[p.st].from === place && p.q.join() === o.q.join()); assert.ok(me && me.w.join() === w.join(), `seed ${seed}: the place of the changed gate`); assert.equal(Q.ops.length, P.ops.length); const i = P.ops.indexOf(o); want = s0 => run(P.ops.map((p, j) => j === i ? me : p), s0); }
      else if (x < .95) { const n = Math.max(P.qregs.length, Math.min(8, P.n + d.n(5) - 2)); t = resize(P, n); const Q = read(t); assert.ok(Q.n === n || P.qregs.at(-1).size + n - P.n < 1, `seed ${seed}: ${P.n} to ${n} gave ${Q.n}`); if (Q.n < P.n) want = null; else { P = Q; columns(P.ops, P.n); k++; continue; } if (Q.n !== P.n) { const left = P.ops.filter(o => o.idle || o.q.every(q => q < Q.n)); assert.equal(Q.ops.filter(o => !o.idle).length, left.filter(o => !o.idle).length); P = Q; columns(P.ops, P.n); k++; continue; } }
      else { t = clear(P); assert.equal(read(t).ops.length, 0); assert.equal(notes(t), notes(P.text)); P = read(t); k++; continue; }
      const Q = read(t), said = X => X.reads.map(r => `${r.q}>${r.bit}`).join(); if (want && Q.n === P.n) assert.equal(said(Q), said(P), `seed ${seed}: what is read changed\n${P.text}\n----\n${t}`); if (want) close(run(Q.ops, copy(s)), want(copy(s)), `seed ${seed}, change ${turn}\n${P.text}\n----\n${t}`); assert.equal(notes(t), notes(P.text), `seed ${seed}: a comment got lost`); columns(Q.ops, Q.n); P = Q; k++;
    } } note('the text after a change stands for the changed circuit, comments kept', `${k} changes, ${plus} of them new gates`);
}

{ /* shots: the counts add up and follow the probabilities; qubits that are read in another order; a turning state moves few counts */
  const d = dice(9); let worst = 0; for (let r = 0; r < 60; r++) { const n = 4, p = chances(some(n, d)), u = draws(20000, d), c = count(p, u); assert.equal(c.reduce((a, b) => a + b), 20000); let chi = 0; p.forEach((v, i) => { chi += (c[i] - v * 20000) ** 2 / (v * 20000); }); worst = Math.max(worst, chi); } assert.ok(worst < 45, `chi-square ${worst}`);
  const p = Float64Array.from([0, 1, 0, 0, 0, 0, 0, 0]); assert.deepEqual([...outcomes(p, [0], 3)], [0, 1]); assert.deepEqual([...outcomes(p, [2, 0], 3)], [0, 0, 1, 0]); assert.equal(count(Float64Array.from([0, 1, 0]), draws(1)).join(), '0,1,0'); assert.equal(count(Float64Array.from([.5, .5]), draws(1000), 10).reduce((a, b) => a + b), 10);
  note('shots follow the probabilities', '60 states');
}

{ /* every message, with its line */
  const head = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[3];\ncreg c[3];\n', bad = [['h q[0]', 'semicolon', 5], ['h q[0]\nx q[1];', 'semicolon', 5], ['foo q[0];', 'gate', 5], ['cx q[0];', 'qubits', 5], ['h q[3];', 'qubit', 5], ['h r[0];', 'qubit', 5], ['rx q[0];', 'angles', 5], ['h(2) q[0];', 'noangles', 5], ['rx(pi/) q[0];', 'angle', 5], ['rx(a) q[0];', 'angle', 5], ['rx(1/0) q[0];', 'finite', 5], ['cx q[1],q[1];', 'same', 5], ['qreg q[2];', 'twice', 5], ['qreg r[14];', 'many', 5], ['measure q[0] -> c[0];\nh q[0];', 'after', 6], ['measure q -> c;\nmeasure q[0] -> c[1];', 'read', 6], ['reset q[0];', 'beyond', 5], ['if(c==1) x q[0];', 'beyond', 5], ['gate g a { h a;', 'brace', 5], ['\n\n*;', 'statement', 7], ['h q[0], ;', 'qubit', 5]];
  for (const [t, key, line] of bad) { let e; try { read(head + t + '\n'); } catch (x) { e = x; } assert.ok(e instanceof Slip, `${t}: no message`); assert.deepEqual([e.key, e.line], [key, line], t); for (const l of [0, 1]) { const m = SLIPS[e.key][l](...e.args); assert.ok(m && !/undefined|null/.test(m), m); } }
  for (const [t, key] of [['', 'noqubits'], ['OPENQASM 3.0;\nqreg q[1];', 'version'], ['h q[0];', 'noqubits'], [head + 'h q;\n'.repeat(600), 'toomany']]) { let e; try { read(t); } catch (x) { e = x; } assert.equal(e?.key, key, t.slice(0, 40)); }
  /* any text at all gives a circuit or a message, never a fault */
  const d = dice(3); for (let r = 0; r < 4000; r++) { let t = circuit(r + 1, { gates: 5 }).text; for (let j = 0; j < 1 + d.n(3); j++) { const a = d.n(t.length), b = a + d.n(6); t = t.slice(0, a) + d.of(['', ';', '(', ')', '[', '{', '"', '-', '9', 'q', ' ', '\n', '//', '}', ',', '√', '->']) + t.slice(b); } try { read(t); } catch (e) { assert.ok(e instanceof Slip, `${e.stack}\n${t}`); assert.ok(e.line >= 1 && e.from >= 0 && e.to > e.from); } }
  note('messages', `${bad.length + 4} mistakes, 4000 damaged texts`);
}

{ /* the four circuits */
  const end = (k, names = {}) => { const P = read(EXAMPLES[k].qasm, names); return run(P.ops, zero(P.n)); };
  const bell = chances(end('bell')); assert.ok(Math.abs(bell[0] - .5) < 1e-12 && Math.abs(bell[3] - .5) < 1e-12);
  const cut = chances(end('qaoa')); assert.ok(Math.abs(cut[5] - .5) < 1e-12 && Math.abs(cut[10] - .5) < 1e-12);
  const { param_names: [name], hamiltonian } = JSON.parse(EXAMPLES.vqe.json), H = hamiltonian.map(x => [x.coeff, [...x.pauli.matchAll(/([XYZ])(\d+)/g)].map(m => [m[1], +m[2]])]), energy = v => { const s = end('vqe', { [name]: v }); return H.reduce((e, [c, w]) => e + c * expect(s, w), 0); };
  let low = [0, 9]; for (let v = -1; v < 1; v += 1e-4) { const e = energy(v); if (e < low[1]) low = [v, e]; } assert.ok(Math.abs(energy(0) + 1.1167593) < 2e-7, 'Hartree-Fock'); assert.ok(Math.abs(low[1] + 1.1372838) < 2e-7, 'exact energy'); assert.equal(JSON.parse(EXAMPLES.vqe.json).param_values[0], +low[0].toFixed(4));
  const P = read(EXAMPLES.trotter.qasm); assert.equal(P.n, 8); JSON.parse(PLAIN); note('the four circuits', `H₂: ${low[1].toFixed(6)} hartree at ${low[0].toFixed(4)}`);
}

{ /* every gate of the palette has its words, every word both languages */
  const all = GROUPS.flatMap(g => g[1]); assert.equal(all.length, 27); for (const g of all) { assert.equal(NAMED[g].length, 3); assert.ok(g === 'barrier' || GATES[g]); } for (const [k, v] of Object.entries(WORDS)) assert.equal(v.length, 2, k); note('words', `${Object.keys(WORDS).length + all.length * 2 + Object.keys(SLIPS).length} in both languages`);
}
void arrow; void write;
