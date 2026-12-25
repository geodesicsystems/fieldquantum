"""The angles of the QAOA circuit of src/examples.mjs: the largest cut of a ring of four nodes, with one layer and with two.

    python qaoa.py        (needs numpy and scipy)

One layer reaches an average of 3 edges out of 4. Two layers reach all 4, among others at the round angles the lab uses."""
import numpy as np
from scipy.optimize import minimize

N, EDGES = 4, [(0, 1), (1, 2), (2, 3), (3, 0)]
bits = np.array([[x >> q & 1 for q in range(N)] for x in range(2 ** N)])
cut = sum((bits[:, a] != bits[:, b]).astype(int) for a, b in EDGES)


def rx(state, angle):
    state, c, s = state.reshape([2] * N), np.cos(angle / 2), -1j * np.sin(angle / 2)
    for q in range(N):
        a = np.moveaxis(state, q, 0)
        state = np.moveaxis(np.array([c * a[0] + s * a[1], s * a[0] + c * a[1]]), 0, q)
    return state.reshape(-1)


def chances(angles):
    """angles: first the rzz angle, then the rx angle of each layer"""
    state = np.ones(2 ** N, complex) / 2 ** (N / 2)
    for zz, x in zip(angles[::2], angles[1::2]):
        state = rx(np.exp(-1j * zz / 2 * (len(EDGES) - 2 * cut)) * state, x)
    return abs(state) ** 2


dice = np.random.default_rng(1)
for layers in 1, 2:
    best = min((minimize(lambda v: -chances(v) @ cut, dice.uniform(0, np.pi, 2 * layers), tol=1e-12) for _ in range(40)), key=lambda r: r.fun)
    print(f'{layers} layer{"s" * (layers > 1)}: {-best.fun:.6f} edges on average, found at {np.round(best.x / np.pi, 4)} pi')
used = np.array([1 / 2, 1 / 4, 3 / 4, 1 / 2])
p = chances(used * np.pi)
print(f'in the lab: {p @ cut:.6f} edges on average at {used} pi, bit strings', ', '.join(f'{x:04b} ({p[x]:.0%})' for x in np.flatnonzero(p > 1e-9)))
