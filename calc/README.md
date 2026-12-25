How `src/static/field.bin` was made (Python 3, `pip install pyscf scipy`):

`density.py` relaxes benzene (SMILES `c1ccccc1`) with PBE0 and def2-SVP under its full symmetry, solves it again with def2-TZVP, evaluates the electron density on a 0.08 Å grid over one eighth of the box, and writes log10(density) as 16-bit integers.

Result: 12 atoms, 42 electrons (42.16 on the grid), 222 orbitals, C–C 1.395 Å, C–H 1.093 Å, E = −232.0446 hartree.
