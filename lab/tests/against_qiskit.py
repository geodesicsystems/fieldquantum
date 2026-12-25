# Compares this simulator with Qiskit (2.6.3 was used) on the circuits of tests/cases.mjs.   python tests/against_qiskit.py cases.json
import json, sys
import numpy as np
from qiskit import qasm2
from qiskit.circuit import library as L
from qiskit.quantum_info import SparsePauliOp, Statevector
own = [('iswap', 0, 2, L.iSwapGate), ('ecr', 0, 2, L.ECRGate), ('ryy', 1, 2, L.RYYGate), ('ccz', 0, 3, L.CCZGate), ('rzx', 1, 2, L.RZXGate)]
extra = list(qasm2.LEGACY_CUSTOM_INSTRUCTIONS) + [qasm2.CustomInstruction(n, p, q, g, builtin=True) for n, p, q, g in own]
worst = far = 0; gates = set()
for case in json.load(open(sys.argv[1])):
    qc = qasm2.loads(case['text'], include_path=qasm2.LEGACY_INCLUDE_PATH, custom_instructions=extra, custom_classical=qasm2.LEGACY_CUSTOM_CLASSICAL); gates |= {i.operation.name for i in qc.data}
    s = Statevector(qc); mine = np.array(case['re']) + 1j * np.array(case['im']); worst = max(worst, abs(s.data - mine).max())
    pauli = lambda w: SparsePauliOp.from_sparse_list([(''.join(l for l, _ in w), [q for _, q in w], 1)], case['n'])
    far = max(far, abs(s.expectation_value(pauli(case['word'])).real - case['mean']), *(abs(s.expectation_value(pauli([[l, q]])).real - a[k]) for q, a in enumerate(case['arrows']) for k, l in enumerate('XYZ')))
print(f'{len(gates)} kinds of gate. Largest difference from Qiskit: amplitudes {worst:.1e}, expectation values {far:.1e}'); sys.exit(int(worst > 1e-9 or far > 1e-9))
