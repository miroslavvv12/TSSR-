"""Corps 3D, entre les étapes 2 et 3 : sens des fibres de chaque muscle.

Pour chaque muscle, on calcule d'abord un champ qui va d'un tendon à l'autre, puis une coordonnée « en travers »,
en centimètres. L'affichage dessine de fines stries le long des fibres avec cette coordonnée.

    python3 corps3d-2b-fibres.py <dossier hd>
"""
import sys
import numpy as np
from scipy import sparse as sp
from scipy.sparse.linalg import spsolve
D = sys.argv[1] + '/'
P = np.fromfile(D + 'p', '<f4').reshape(-1, 3).astype(float); I = np.fromfile(D + 'i', '<u4').reshape(-1, 3).astype(int); G = np.fromfile(D + 'g', 'u1').reshape(-1, 6); A = np.fromfile(D + 'a', '<u2'); vu = np.array(open(D + 'vu').read().split(','), int)
U = np.zeros(len(P)); garde = vu > 2; fait = 0
for part in np.unique(A):
    t = I[garde & (A[I[:, 0]] == part)]
    if len(t) < 30 or not 1 <= G[t[0, 0], 0] <= 12: continue
    u, inv = np.unique(t, return_inverse=True); q = np.round(P[u], 3); _, prem, so = np.unique(q, axis=0, return_index=True, return_inverse=True); so = so.ravel(); V = P[u][prem]; T = so[inv.ravel()].reshape(-1, 3)
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-7; T, a, b, c, n, ar = T[ok], a[ok], b[ok], c[ok], n[ok], ar[ok]; n /= ar[:, None]
    gr = [np.cross(n, c - b) / ar[:, None], np.cross(n, a - c) / ar[:, None], np.cross(n, b - a) / ar[:, None]]          # pente de chaque sommet sur le triangle
    N = len(V); L = sum(sp.coo_matrix((np.einsum('ij,ij->i', gr[i], gr[j]) * ar / 2, (T[:, i], T[:, j])), (N, N)) for i in range(3) for j in range(3)).tocsr() + 1e-6 * sp.eye(N)
    m = V - V.mean(0); axe = np.linalg.svd(m[:: max(1, N // 3000)], full_matrices=False)[2][0]; s = m @ axe; bas, haut = np.quantile(s, [.04, .96]); fixe = (s < bas) | (s > haut); val = (s > haut).astype(float); lib = ~fixe
    x = val.copy(); x[lib] = spsolve(L[lib][:, lib].tocsc(), -L[lib][:, fixe] @ val[fixe])
    d = sum(gr[i] * x[T[:, i]][:, None] for i in range(3)); l = np.linalg.norm(d, axis=1, keepdims=True); ax = axe - n * (n @ axe)[:, None]; d = np.where(l > 1e-5, d / np.maximum(l, 1e-9), ax); e = np.cross(n, d)
    r = np.zeros(N)
    for i in range(3): np.add.at(r, T[:, i], np.einsum('ij,ij->i', gr[i], e) * ar / 2)
    U[u] = spsolve(L.tocsc(), r)[so]; fait += 1
U.astype('<f4').tofile(D + 'u'); print(fait, 'muscles striés, largeur', np.round(np.quantile(U, [.01, .99]), 1))
