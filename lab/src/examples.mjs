/* The four circuits of the lab. The first is the one the original lab opens with. The others work out tasks that the original site
   itself names as examples for its research agent, in its words (words.mjs). calc/ holds where their numbers come from. */
const head = n => `OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[${n}];\ncreg c[${n}];\n`;

/* two layers are enough for a ring of four: with these angles only the two largest cuts are left, 0101 and 1010 */
const ring = angle => ['0],q[1', '2],q[3', '1],q[2', '3],q[0'].map(e => `rzz(${angle}) q[${e}];`).join('\n');

/* the chain starts as two halves that point opposite ways. One step: the coupling of neighbours, first the even pairs, then the odd ones, then the field across the chain */
const step = [0, 2, 4, 6, 1, 3, 5].map(k => `rzz(-pi/6) q[${k}],q[${k + 1}];`).join('\n') + '\nrx(-pi/6) q;';

/* H₂ at 0.74 Å in the sto-3g basis, on four qubits after Jordan and Wigner; energies in hartree, with the repulsion of the nuclei */
const H2 = [[-0.09706627, 'I'], [0.17141283, 'Z0'], [0.17141283, 'Z1'], [-0.22343154, 'Z2'], [-0.22343154, 'Z3'], [0.16868898, 'Z0 Z1'], [0.12062523, 'Z0 Z2'], [0.16592785, 'Z0 Z3'], [0.16592785, 'Z1 Z2'], [0.12062523, 'Z1 Z3'], [0.17441288, 'Z2 Z3'],
  [-0.04530262, 'Y0 Y1 X2 X3'], [0.04530262, 'X0 Y1 Y2 X3'], [0.04530262, 'Y0 X1 X2 Y3'], [-0.04530262, 'X0 X1 Y2 Y3']];
export const json = (names, values, terms) => `{\n  "param_names": [${names.map(n => `"${n}"`).join(', ')}],\n  "param_values": [${values.join(', ')}],\n  "hamiltonian": [\n${terms.map(([c, p]) => `    {"coeff": ${c}, "pauli": "${p}"}`).join(',\n')}\n  ]\n}`;

export const EXAMPLES = {
  bell: { mode: 'sample', shots: 1024, qasm: head(2) + 'h q[0];\ncx q[0],q[1];\nmeasure q -> c;\n' },
  qaoa: { mode: 'sample', shots: 1024, qasm: head(4) + `h q;\n${ring('pi/2')}\nrx(pi/4) q;\n${ring('3*pi/4')}\nrx(pi/2) q;\nmeasure q -> c;\n` },
  vqe: { mode: 'expectation', shots: 1024, qasm: head(4) + 'x q[0];\nx q[1];\nrx(pi/2) q[0];\nh q[1];\nh q[2];\nh q[3];\ncx q[0],q[1];\ncx q[1],q[2];\ncx q[2],q[3];\nrz(theta_0) q[3];\ncx q[2],q[3];\ncx q[1],q[2];\ncx q[0],q[1];\nrx(-pi/2) q[0];\nh q[1];\nh q[2];\nh q[3];\n', json: json(['theta_0'], [0.2256], H2) },
  trotter: { mode: 'sample', shots: 1024, qasm: head(8) + [4, 5, 6, 7].map(k => `x q[${k}];`).join('\n') + '\n' + Array(4).fill(step).join('\n') + '\nmeasure q -> c;\n' },
};
/* what the expectation editor holds when a circuit brings nothing of its own: the example of the original */
export const PLAIN = json(['theta_0'], ['1.5707963267948966'], [['-1.0', 'Z0']]);
