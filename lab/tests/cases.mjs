/* Writes random circuits and the states this simulator gives them, for tests/against_qiskit.py to compare with Qiskit.   node tests/cases.mjs > cases.json */
import { circuit } from './random.mjs'; import { read } from '../src/qasm.mjs'; import { zero, apply, arrow, expect } from '../src/state.mjs';
const out = []; for (let k = 0; k < 400; k++) {
  const { n, text } = circuit(k + 1, { gates: 45 }), P = read(text), s = zero(P.n); for (const op of P.ops) apply(s, op);
  const word = 'XYZ'.split('').map((l, i) => [l, (k + i) % n]); out.push({ n, text, re: [...s.re], im: [...s.im], arrows: Array.from({ length: n }, (_, q) => arrow(s, q)), word, mean: expect(s, word) });
}
process.stdout.write(JSON.stringify(out));
