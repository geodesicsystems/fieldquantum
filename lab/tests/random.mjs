/* Random circuits that use every gate, whole-register gates, defined gates and angle expressions. The same seed gives the same circuits */
import { GATES } from '../src/state.mjs';
export const dice = seed => { let s = seed % 2147483646 + 1; const f = () => (s = s * 48271 % 2147483647) / 2147483647; f.n = n => Math.floor(f() * n); f.of = a => a[f.n(a.length)]; return f; };
const ALL = Object.keys(GATES).filter(g => g !== 'u0');   // u0 is a pause; Qiskit takes only whole numbers for it
const word = d => d.of([() => (d() * 12 - 6).toFixed(3), () => `${d.of(['', '-'])}pi/${1 + d.n(8)}`, () => `${1 + d.n(5)}*pi/${1 + d.n(8)}`, () => `sin(${(d() * 3).toFixed(2)})+2^-${1 + d.n(3)}`, () => `-(pi-${(d() * 2).toFixed(2)})/3`, () => `${d.n(9)}.5e-1`])();
export const circuit = (seed, { most = 7, gates = 40, only = ALL, defs = true, reads = false } = {}) => {
  const d = dice(seed), n = 3 + d.n(most - 2), two = defs && d() < .4 && n > 3, split = two ? (reads && n % 2 === 0 ? n / 2 : 1 + d.n(n - 2)) : n, bit = q => q < split ? `q[${q}]` : `r[${q - split}]`;
  let t = `OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[${split}];\n${two ? `qreg r[${n - split}];\n` : ''}${reads ? `creg spare[2];\n` : ''}creg c[${n}];\n`; const own = [], done = new Set();
  const line = (list, names) => { const g = d.of(list), k = GATES[g], q = []; if (k.q > names.length) return ''; while (q.length < k.q) { const w = d.of(names); if (!q.includes(w)) q.push(w); } return `${g}${k.p ? `(${Array.from({ length: k.p }, () => word(d)).join(',')})` : ''} ${q.join(',')};`; };
  if (defs) for (let k = 0; k < 2; k++) { const q = ['a', 'b', 'e'].slice(0, 2 + k); t += `gate mine${k}(v,w) ${q.join(',')} { rx(v/2) a; ${line(only, q)} cu1(w-v) a,b; ${k ? 'mine0(w,-v) b,e; ' : ''}barrier a,b; ${line(only, q)} }\n`; own.push([`mine${k}`, q.length]); }
  const all = Array.from({ length: n }, (_, q) => bit(q)); let wires = all;
  for (let k = 0; k < gates; k++) {
    const x = d();
    /* a qubit that is read while the others go on */
    if (reads && d() < .05 && wires.length > 2) { const w = d.of(wires); t += `// read early\nmeasure ${w} -> c[${all.indexOf(w)}];\n`; done.add(w); wires = wires.filter(v => v !== w); continue; }
    if (reads && split * 2 === n && !done.size && d() < .06) { t += 'cz q,r;\n'; continue; }
    if (reads && d() < .04) { t += `gate late${k} a { h a; }\nlate${k} ${d.of(wires)};\n`; continue; }
    if (defs && x < .06) { const [g, m] = d.of(own.filter(o => o[1] <= wires.length)), q = []; while (q.length < m) { const w = d.of(wires); if (!q.includes(w)) q.push(w); } t += `${g}(${word(d)},${word(d)}) ${q.join(',')};\n`; }
    else if (x < .12 && !done.size) { const one = only.filter(g => GATES[g].q === 1); const g = d.of(one); t += `${g}${GATES[g].p ? `(${Array.from({ length: GATES[g].p }, () => word(d)).join(',')})` : ''} q;${d() < .5 ? ' // all of q' : ''}\n`; }
    else if (x < .15) t += `barrier ${d() < .5 && !done.size ? 'q' : wires.slice(0, 2).join(',')};\n`;
    else t += line(only, wires) + (d() < .2 ? ' ' : '\n');
  }
  if (reads) t = t.replace(/ *$/, '\n') + (done.size || two ? wires.map(w => `measure ${w} -> c[${all.indexOf(w)}];`).join('\n') : 'measure q -> c;') + '\n';
  return { n, text: t.replace(/ *$/, '') };
};
