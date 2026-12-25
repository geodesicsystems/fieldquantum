"""The hydrogen molecule of src/examples.mjs: H2 at 0.74 angstrom in the STO-3G basis, on four qubits after Jordan and Wigner.

    python h2.py        (needs numpy and pyscf)

Prints the energies the lab is checked against and the 15 terms as the lab writes them. Qubits 0 and 1 are the two spins of the
lower orbital, 2 and 3 those of the upper one."""
import itertools
import numpy as np
from pyscf import ao2mo, fci, gto, scf

molecule = gto.M(atom='H 0 0 0; H 0 0 0.74', basis='sto-3g', unit='Angstrom')
field = scf.RHF(molecule)
field.verbose = 0
field.kernel()
one = field.mo_coeff.T @ field.get_hcore() @ field.mo_coeff
two = ao2mo.restore(1, ao2mo.kernel(molecule, field.mo_coeff), 2)
exact = fci.FCI(field).kernel()[0]

N = 4
PAULI = {'I': np.eye(2), 'X': np.array([[0, 1], [1, 0]]), 'Y': np.array([[0, -1j], [1j, 0]]), 'Z': np.diag([1, -1])}
LOWER = np.array([[0, 1], [0, 0]])


def product(factors):
    """The first factor acts on qubit 0, which is the lowest bit."""
    out = np.eye(1)
    for f in factors:
        out = np.kron(f, out)
    return out


annihilate = [product([PAULI['Z'] if q < p else LOWER if q == p else PAULI['I'] for q in range(N)]) for p in range(N)]
orbital, spin = lambda p: p // 2, lambda p: p % 2
H = molecule.energy_nuc() * np.eye(2 ** N, dtype=complex)
for p, q in itertools.product(range(N), repeat=2):
    if spin(p) == spin(q):
        H += one[orbital(p), orbital(q)] * annihilate[p].T @ annihilate[q]
for p, q, r, s in itertools.product(range(N), repeat=4):
    if spin(p) == spin(r) and spin(q) == spin(s):
        H += .5 * two[orbital(p), orbital(r), orbital(q), orbital(s)] * annihilate[p].T @ annihilate[q].T @ annihilate[s] @ annihilate[r]

lowest = np.linalg.eigvalsh(H)[0]
assert abs(lowest - exact) < 1e-9
print(f'Hartree-Fock {field.e_tot:.7f}   exact {exact:.7f}   lowest eigenvalue of the 16 x 16 matrix {lowest:.7f}   (hartree)')
for word in itertools.product('IXYZ', repeat=N):
    c = np.trace(product([PAULI[k] for k in word]) @ H).real / 2 ** N
    if abs(c) > 1e-10:
        print(f"{c:.8f}  {' '.join(f'{k}{q}' for q, k in enumerate(word) if k != 'I') or 'I'}")
