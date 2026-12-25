# Electron density of benzene, C6H6 (SMILES c1ccccc1): relax, solve, write one eighth of the box to field.bin
import numpy as np, sys
from pyscf import gto, dft
from pyscf.dft import numint
from scipy.optimize import minimize
B = .529177249
def mol(rc, rh, basis):
    a = np.arange(6) * np.pi / 3
    return gto.M(atom=[('C', (rc*np.cos(x), rc*np.sin(x), 0)) for x in a] + [('H', (rh*np.cos(x), rh*np.sin(x), 0)) for x in a], basis=basis, verbose=0)
def run(m, level=4):
    f = dft.RKS(m); f.xc = 'pbe0'; f.grids.level = level; f.conv_tol = 1e-10; e = f.kernel(); assert f.converged; return f, e
r = minimize(lambda v: run(mol(v[0], v[1], 'def2-svp'), 3)[1], (1.395, 2.485), method='Nelder-Mead', options=dict(xatol=2e-4, fatol=1e-7))
rc, rh = r.x; m = mol(rc, rh, 'def2-tzvp'); f, e = run(m); dm = f.make_rdm1()
h, nx, ny, nz = .08, 64, 64, 44            # samples at 0..5.04, 0..5.04, 0..3.44 Å
X, Y, Z = np.arange(nx)*h, np.arange(ny)*h, np.arange(nz)*h
z, y, x = np.meshgrid(Z, Y, X, indexing='ij'); P = np.stack([x.ravel(), y.ravel(), z.ravel()], 1) / B
rho = np.concatenate([numint.eval_rho(m, numint.eval_ao(m, P[i:i+20000]), dm) for i in range(0, len(P), 20000)]).reshape(nz, ny, nx)
w = lambda n: np.r_[.5, np.ones(n-1)]
n = 8 * (rho * w(nz)[:, None, None] * w(ny)[None, :, None] * w(nx)[None, None, :]).sum() * (h/B)**3
np.round((np.log10(np.clip(rho, 1e-5, 10)) + 5) / 6 * 65535).astype('<u2').tofile('field.bin')
print(dict(C_C=round(rc, 4), C_H=round(rh-rc, 4), E=e, electrons=m.nelectron, on_grid=round(n, 2), orbitals=m.nao, max=rho.max(), edge=[rho[:, :, -1].max(), rho[:, -1].max(), rho[-1].max()]))
