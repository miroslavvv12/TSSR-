"""Corps 3D, étape 1 : choisir les formes de l'atlas d'anatomie et les attacher au squelette.

Entrées : un dossier de formes décodées (voir ../js/donnees/SOURCES.md) et la liste des os de js/trois/squelette.js.
Sortie : le côté gauche du corps en haute définition, avec le muscle et les os de chaque point.
L'attache vient d'un calcul de diffusion dans le volume du corps, à partir des vrais os : un point suit
surtout l'os le plus proche, et se partage en douceur de part et d'autre d'une articulation.

    python3 corps3d-1-formes.py <formes> <os.json> <sortie>
"""
import json, re, sys
import numpy as np
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

SRC, OSJ, OUT = sys.argv[1:4]
OS = json.load(open(OSJ)); N = {o[0]: i for i, o in enumerate(OS)}
DEC = np.array([0, 0, -3.0])            # l'atlas est un peu en avant : bassin ramené à l'aplomb
T = json.load(open(SRC + '/table.json')); MATS = T['mats']
NOM = {m: s['id'] for s in T['st'] for m in s['m']}
import glob
F = {}
for f in sorted(glob.glob(SRC + '/*.idx')):
    b = f[:-4]; x = np.fromfile(b + '.f32', '<f4').astype(float); n = len(x) // 6
    P, NO = x[:n * 3].reshape(-1, 3), x[n * 3:].reshape(-1, 3); ID = np.fromfile(b + '.id', '<u2').reshape(-1, 2).astype(int); I = np.fromfile(f, '<u4').reshape(-1, 3).astype(int)
    g = ID[I[:, 0], 0]
    for q in np.unique(g):
        u, inv = np.unique(I[g == q], return_inverse=True); F.setdefault(NOM.get(q, '?'), []).append((P[u], NO[u], ID[u, 1], inv.reshape(-1, 3)))
def joint(l):
    o, r = 0, [[], [], [], []]
    for V, NO, M, I in l: r[0].append(V); r[1].append(NO); r[2].append(M); r[3].append(I + o); o += len(V)
    return [np.concatenate(a) for a in r]
F = {k: joint(v) for k, v in F.items()}
# Le côté droit de l'atlas a ses faces dans le bon sens : on le retourne pour en faire le côté gauche.
L = {}
for k, (V, NO, M, I) in F.items():
    if k.endswith('_l'): continue
    L[k[:-2] if k.endswith('_r') else k] = (V * [-1, 1, 1] + DEC, NO * [-1, 1, 1], M, I[:, ::-1])
def endroit(V, NO, M, I):
    a, b, c = V[I[:, 0]], V[I[:, 1]], V[I[:, 2]]; n = np.cross(b - a, c - a)
    if np.einsum('ij,ij->', a - V.mean(0), n) < 0 and len(I) > 60: I = I[:, ::-1]; n = -n
    s = np.zeros(len(V)); [np.add.at(s, I[:, e], np.einsum('ij,ij->i', n, NO[I[:, e]])) for e in range(3)]; return V, NO * np.where(s < 0, -1, 1)[:, None], M, I
L = {k: endroit(*x) if not k.startswith('regions') else x for k, x in L.items()}
TENDON = [i for i, m in enumerate(MATS) if m['kind'] in ('tendon', 'ligament', 'fascia')]

# ---- Quel muscle de l'appli ? (1 pectoraux … 11 mollets, 12 autre, 0 os, tendon ou peau)
GROUPES = [(1, r'pectoralis'), (3, r'deltoid|supraspinatus|infraspinatus|teres_minor|subscapularis'), (8, r'gluteus|tensor_fasciae|piriformis|gemellus|obturator_internus|quadratus_femoris'),
  (10, r'of_biceps_femoris|semimembranosus|semitendinosus'), (4, r'biceps_brachii|brachialis|coracobrachialis'), (5, r'triceps'), (11, r'gastrocnemius|soleus|plantaris'),
  (9, r'rectus_femoris|vastus|sartorius|adductor_(longus|brevis|magnus|minimus)|gracilis|pectineus|iliacus|psoas|obturator_externus'),
  (7, r'rectus_abdominis|abdominal_oblique|transversus_abdominis|pyramidalis'),
  (2, r'latissimus|trapezius|rhomboid|teres_major|iliocostalis|longissimus|spinalis_th|serratus_posterior|levator_scapulae|quadratus_lumborum|splenius'),
  (6, r'carpi|pronator|supinator|brachioradialis|palmaris|flexor_digitorum_(superf|prof)|of_flexor_digitorum_superf|extensor_(digitorum$|digiti|indicis|pollicis)|abductor_pollicis_longus|flexor_pollicis_longus')]
HORS = re.compile(r'bursa|fascia(?!e)|sheath|retinac|septum|investing|platysma|ligament|arch_|epicranial|palmar_apon|plantar_apon|orbicularis|diaphragm|anal|coccyg|arytenoid|thyro_|crico|pharyng|glossus|tarsus|trochlea|(medial|lateral|superior|inferior)_rectus_muscle$|(superior|inferior)_oblique_muscle$|intercostal|rotatores|interspinales|multifidus')
PEAU = re.compile(r'forearm|(anterior|posterior)_region_of_leg|hand|palm|nail|perionyx|foot|heel|sole|hallucial|metatarsal_region|wrist|ankle|malleol|retromal|auric|helix|tragus|concha|tragic|eminentia|fossa_tri|fossa_anti|triangular_fossa|scapha|frontal_reg|eyebrow$|^mastoid|occipital_reg|parietal_reg|temporal_reg|buccal|infra_orb|mental|mento|nasal|naso|oral_reg|mouth|commissure|philtrum|tubercle_of_upper|orbital_reg|parotid|zygomatic_reg|submand|submental')
OSVUS = re.compile(r'sternum|xiphoid|clavicle|scapula|humerus|ulna|radius|hip_bone|sacrum|coccyx|patella|tibia|fibula|femur|vertebra_|rib|costal')

def soude(V, I):
    c, inv = np.unique(np.round(V, 3), axis=0, return_inverse=True); return inv.ravel()[I], c
formes = []
for k, (V, NO, M, I) in L.items():
    s, _, n = k.partition('.')
    if s == 'muscular' and not HORS.search(n): formes.append([n, next((g for g, r in GROUPES if re.search(r, n)), 12), V, NO, np.isin(M, TENDON).astype(float), I])
    elif s == 'skeletal' and OSVUS.search(n) and not re.search(r'phalanx|meta', n): formes.append([n, 0, V, NO, np.ones(len(V)), I])

# ---- Flanc : dans l'atlas, l'oblique externe est un peigne de fibres. On en refait une surface continue.
def remaille(V, te, I, h=.4, r=3):
    o0 = V.min(0) - 3; dim = np.ceil((V.max(0) + 3 - o0) / h).astype(int); a, b, c = V[I[:, 0]], V[I[:, 1]], V[I[:, 2]]; k = np.stack(np.meshgrid(*[np.linspace(0, 1, 6)] * 2), -1).reshape(-1, 2); k = k[k.sum(1) <= 1]
    pts = np.concatenate([a * (1 - u - v) + b * u + c * v for u, v in k]); q = np.round((pts - o0) / h).astype(int); g = np.zeros(dim, bool); g[tuple(q.T)] = True; b_ = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-r, r + 1)] * 3, indexing='ij')), axis=0) <= r + .1
    g = nd.binary_erosion(nd.binary_dilation(g, b_), b_) | g; d = nd.gaussian_filter(g.astype(float), 1.15); v, f, _, _ = marching_cubes(d, .42); v = v * h + o0; f = f if np.einsum('ij,ij->', v[f[:, 0]] - v.mean(0), np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])) > 0 else f[:, ::-1]
    return v, None, te[cKDTree(V).query(v, k=8)[1]].mean(1), f
def normales(V, I):
    f = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); r = np.zeros_like(V)
    for e in range(3): np.add.at(r, I[:, e], f)
    return r / np.maximum(np.linalg.norm(r, axis=1), 1e-9)[:, None]
formes = [f for f in formes if f[0] not in ('transversus_abdominis_muscle', 'internal_abdominal_oblique_muscle')]
for f in formes:
    if f[0] in ('external_abdominal_oblique_muscle', 'serratus_anterior_muscle'): v, _, te, tri = remaille(f[2], f[4], f[5]); f[2:6] = [v, normales(v, tri), te, tri]; print(f[0], 'refait', len(tri))

# ---- Carrure : l'atlas décrit un homme mince. Chaque muscle est gonflé (en cm), surtout loin de ses bouts.
GONFLE = {1: .7, 2: .6, 3: .75, 4: .85, 5: .85, 6: .45, 7: .1, 8: .6, 9: .8, 10: .8, 11: .75, 12: .3}
def gonfle(f):
    n, g, V, NO, te, I = f; k = GONFLE.get(g, 0)
    if not k or re.search(r'serratus_ant|tibialis_post|profundus|psoas|iliacus', n): return
    m = V - V.mean(0); axe = np.linalg.svd(m[:: max(1, len(V) // 3000)], full_matrices=False)[2][0]; s = m @ axe; a, b = np.quantile(s, [.01, .99]); x = ((s - a) / (b - a)).clip(0, 1)
    f[2] = V + NO * (k * np.sin(np.pi * x) ** .75 * (1 - .75 * te))[:, None]
for f in formes:
    gonfle(f)
    if f[0] == 'rectus_abdominis_muscle': doux = f[4][cKDTree(f[2]).query(f[2], k=60)[1]].mean(1); f[2] = f[2] + np.array([.1, 0, 1]) * (.95 * (1 - doux) ** 1.5)[:, None]

# ---- Peau de la tête, des mains et des pieds : une seule surface, yeux fermés, bords rentrés sous les muscles
peau = joint([L[k] for k in L if k.startswith('regions.') and PEAU.search(k[8:]) and 'hair' not in k and 'sternocleido' not in k and 'lash' not in k and 'carotid' not in k and ((lambda c: c[1] > 148 or c[1] < 15 or c[0] > 21)(L[k][0].mean(0)) or k.endswith('region_of_leg'))])
cen = peau[0][peau[3]].mean(1); I, V = soude(peau[0], peau[3][np.array([MATS[m]['key'] != 'skin-in' for m in peau[2][peau[3][:, 0]]]) & ((cen[:, 1] > 140) | (cen[:, 1] < np.where(cen[:, 0] > 20, 99, 21)))]); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
def bords(I):
    e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); s = {tuple(x) for x in e}; return [tuple(x) for x in e if (x[1], x[0]) not in s]
def boucles(I):
    suiv = {}
    for a, b in bords(I): suiv.setdefault(a, []).append(b)
    r = []
    while suiv:
        a = next(iter(suiv)); l = [a]
        while True:
            b = suiv.get(l[-1])
            if not b: break
            c = b.pop(); 
            if not b: del suiv[l[-1]]
            if c == a: break
            l.append(c)
        r.append(l)
    return r
ferme = []
for l in boucles(I):
    c = V[l].mean(0); VERB = '-v' in sys.argv and c[1] > 150 and print('  trou', len(l), np.round(c, 1), np.round(np.ptp(V[l], 0), 1))
    if c[1] > 150 and c[2] < 6: continue                                         # oreille : on n'y touche pas
    if len(l) < 20 and not (c[1] > 150 and c[2] > 4):                          # petits trous
        ferme.append(np.array([[l[i + 1], l[i], l[0]] for i in range(1, len(l) - 1)])) if len(l) > 2 else None; continue
    if c[1] > 150 and len(l) > 3 and V[l][:, 0].min() > .3 and c[2] > 4:      # œil, sourcil : refermés
        oeil = np.ptp(V[l][:, 1]) > .9 and c[1] < 166; centre = len(V); n0 = normales(V, I)[l].mean(0)
        anneau = [V[l] * (1 - k) + c * k + n0 * (1.15 * np.sin(k * 1.57) if oeil else .1 * k) for k in (.33, .66)]; V = np.vstack([V, *anneau, c + n0 * (1.15 if oeil else .1)])
        r = [np.array(l), centre + np.arange(len(l)), centre + len(l) + np.arange(len(l))]; fin = centre + 2 * len(l)
        for a, b in zip(r, r[1:]): a2, b2 = np.roll(a, -1), np.roll(b, -1); ferme += [np.c_[a2, a, b], np.c_[a2, b, b2]]
        ferme.append(np.c_[np.roll(r[2], -1), r[2], np.full(len(l), fin)])
if ferme: I = np.vstack([I, *ferme])
B = np.array([V[a] for l in boucles(I) for a in l if len(l) > 12 and (V[a][1] < 105 or V[a][0] > 1.5) and not (V[l][:, 1].mean() > 150 and V[l][:, 0].mean() > 6)]); d = cKDTree(B).query(V)[0]
oreilles = np.concatenate([L[k][0] for k in L if re.search(r'regions\.(.*auric|.*heli|.*trag|.*conch|scapha|triangular_fossa|.*lobule)', k)]); tete = V[:, 1] > 140
rentre = np.where(tete[:, None], V * [1, 0, 1] / np.maximum(np.linalg.norm(V * [1, 0, 1], axis=1), 1)[:, None], normales(V, I)); d = np.where(tete, np.where(cKDTree(oreilles).query(V)[0] < .02, 99, d * 2), d)
V = V - rentre * (np.clip(1 - d / 6.5, 0, 1) ** 1.6 * np.where(V[:, 1] < 100, 1.3, 1.5))[:, None]
formes.append(['peau', 13, V, normales(V, I), np.zeros(len(V)), I]); print('peau', len(V), 'points, yeux refermés :', len(ferme) // 5)

# Une forme aux points tous séparés (facettes) est ressoudée, avec des normales douces.
for f in formes:
    if f[0] != 'peau' and len(f[2]) > 1.2 * len(f[5]):
        tri, pts = soude(f[2], f[5]); ten = np.zeros(len(pts)); ten[tri.ravel()] = f[4][f[5].ravel()]; tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; f[2:6] = [pts, normales(pts, tri), ten, tri]
# ---- Volume du corps, en cubes de 7 mm, moitié gauche
H = .7; O0 = np.array([-.35, -2, -16.]); DIM = (54, 256, 54)
def semis(V, I):
    a, b, c = V[I[:, 0]], V[I[:, 1]], V[I[:, 2]]; n = np.ceil(np.maximum.reduce([np.linalg.norm(a - b, axis=1), np.linalg.norm(b - c, axis=1), np.linalg.norm(a - c, axis=1)]) / (H * .6)).astype(int).clip(1, 40); r = [V]
    for q in np.unique(n):
        t = n == q; u, v = np.meshgrid(np.arange(q + 1) / q, np.arange(q + 1) / q); k = u + v <= 1.0001; u, v = u[k], v[k]
        r.append((a[t][:, None] * (1 - u - v)[None, :, None] + b[t][:, None] * u[None, :, None] + c[t][:, None] * v[None, :, None]).reshape(-1, 3))
    return np.concatenate(r)
def grille(P):
    q = np.round((P - O0) / H).astype(int); q = q[((q >= 0) & (q < DIM)).all(1)]; g = np.zeros(DIM, bool); g[tuple(q.T)] = True; return g
R = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-3, 4)] * 3, indexing='ij')), axis=0) <= 3.1
occ = {z: np.zeros(DIM, bool) for z in ('tronc', 'bras', 'jambe')}
for k, (V, NO, M, I) in L.items():
    s, _, n = k.partition('.')
    if s not in ('muscular', 'skeletal') and not (s == 'regions' and PEAU.search(n)) or 'fascia' in n and 'latae' not in n or 'hair' in n: continue
    c = V.mean(0); z = 'bras' if c[0] > 16 and c[1] < 139 else 'jambe' if c[1] < 84 else 'tronc'; occ[z] |= grille(semis(V, I))
    if z == 'bras' and re.search('deltoid|scapul|spinatus', n) or z == 'jambe' and re.search('femor|vastus|sartor|glut|femur|adduc|gracil', n): occ['tronc'] |= grille(semis(V, I)) & (np.arange(DIM[1]) * H + O0[1] > 80)[None, :, None]
plein = np.zeros(DIM, bool)
for z, g in occ.items():
    m = np.concatenate([g[::-1], g]) if z == 'tronc' else np.concatenate([np.zeros_like(g), g]); m = np.pad(m, 6)
    m = nd.binary_erosion(nd.binary_dilation(m, R), R); m = nd.binary_fill_holes(m)
    for ax in range(3):                                   # fermé coupe par coupe : le tronc est creux dans l'atlas
        for i in range(m.shape[ax]): s = [slice(None)] * 3; s[ax] = i; m[tuple(s)] = nd.binary_fill_holes(m[tuple(s)])
    plein |= m[6:-6, 6:-6, 6:-6][DIM[0]:]
print('volume', round(plein.sum() * H ** 3 * 2 / 1000, 1), 'litres')

# ---- Os de l'atlas rangés par articulation, puis diffusion
ART = [('bassin', r'hip_bone|sacrum|coccyx|vertebra_l5'), ('ventre', r'vertebra_l[1-4]'), ('thorax', r'vertebra_t|rib|costal|sternum|xiphoid'), ('cou', r'vertebra_c'), ('tete', r'axis|atlas_|frontal_bone|occipital_bone|parietal_bone|temporal_bone|sphenoid|mandible|maxilla|zygomatic|nasal_bone'),
  ('clavG', r'clavicle|scapula'), ('brasG', r'humerus'), ('avantG', r'radius|ulna'), ('mainG', r'capitate|hamate|lunate|scaphoid|trapez|triquetrum|pisiform|(second|third|fourth|fifth)_metacarpal'), ('pouceG', r'first_metacarpal|first_finger_of_hand'), ('doigtsG', r'proximal_phalanx_of_(second|third|fourth|fifth)_finger_of_hand'), ('boutsG', r'(middle|distal)_phalanx_of_(second|third|fourth|fifth)_finger_of_hand'),
  ('cuisseG', r'femur'), ('tibiaG', r'tibia$|fibula'), ('piedG', r'calcaneus|cuboid|cuneiform|navicular|talus|metatarsal'), ('orteilsG', r'phalanx.*foot')]
src = np.full(DIM, -1)
for i, (a, r) in enumerate(ART):
    for k in L:
        if k.startswith('skeletal.') and re.search(r, k[9:]) and not ('foot' in k and a in ('pouceG', 'doigtsG', 'boutsG')): src[grille(semis(L[k][0], L[k][3]))] = i
dom = plein | (src >= 0); libre = dom & (src < 0); num = np.full(DIM, -1); num[libre] = np.arange(libre.sum()); nl = libre.sum(); diag = np.zeros(nl); lig, colo = [], []; rhs = np.zeros((nl, len(ART)))
ix = np.argwhere(libre)
for ax in range(3):
    for s in (1, -1):
        j = ix.copy(); j[:, ax] += s; ok = (j[:, ax] >= 0) & (j[:, ax] < DIM[ax]); w = np.zeros(nl, bool); w[ok] = dom[tuple(j[ok].T)]; me = np.nonzero(w)[0]; jj = tuple(j[w].T); diag[me] += 1
        v = num[jj]; lib = v >= 0; lig.append(me[lib]); colo.append(v[lib]); np.add.at(rhs, (me[~lib], src[jj][~lib]), 1.)
A = sp.csr_matrix((-np.ones(sum(map(len, lig))), (np.concatenate(lig), np.concatenate(colo))), (nl, nl)) + sp.diags(diag + 1e-4)
champs = np.zeros((len(ART),) + DIM, 'f4'); pre = sp.diags(1 / (diag + 1e-4))
for i in range(len(ART)):
    x, _ = cg(A, rhs[:, i], rtol=1e-5, maxiter=1500, M=pre); g = (src == i).astype('f4'); g[libre] = x.clip(0, 1); champs[i] = g
pr = nd.distance_transform_edt(~dom, return_indices=True)[1]; champs = champs[:, pr[0], pr[1], pr[2]]
champs = np.stack([nd.gaussian_filter(c, .8, mode='nearest') for c in champs])
MEMBRE = {'bras': {'clavG', 'brasG', 'avantG', 'mainG', 'pouceG', 'doigtsG', 'boutsG'}, 'jambe': {'cuisseG', 'tibiaG', 'piedG', 'orteilsG'}}
DEMI = [('clavG', 'brasG', 'deltG'), ('thorax', 'brasG', 'deltG'), ('bassin', 'cuisseG', 'fesseG'), ('cuisseG', 'tibiaG', 'rotuleG'), ('brasG', 'avantG', 'saigneeG')]
INSERTION = np.array(OS[N['attacheG']][2])
COU_, POI_ = np.array(OS[N['avantG']][2]), np.array(OS[N['mainG']][2])
def poids(P, sorte=None):
    w = np.stack([nd.map_coordinates(c, ((P - O0) / H).T, order=1, mode='nearest') for c in champs], 1); nom = [a for a, _ in ART]; i = {a: k for k, a in enumerate(nom)}
    # Transition un peu plus nette que la diffusion seule, sinon la cuisse tire le ventre.
    w = np.where(w < .02, 0, w) ** 1.35; w /= w.sum(1, keepdims=True); W = np.zeros((len(P), len(OS)))
    for a in nom: W[:, N[a]] = w[:, i[a]]
    for a, b, m in DEMI:
        x = np.minimum(W[:, N[a]], W[:, N[b]]); W[:, N[a]] -= x; W[:, N[b]] -= x; W[:, N[m]] += 2 * x
    # Coude et genou : toutes les couches se plient de la même façon, selon leur seule hauteur.
    for z, (bas, haut_, _, l) in PLI.items():
        mi = {'coude': 'saigneeG', 'genou': 'rotuleG'}[z]; c0, ax = axe_pli(z); f = ((l - (P - c0) @ ax) / (2 * l)).clip(0, 1); tot = W[:, N[bas]] + W[:, N[haut_]] + W[:, N[mi]]
        for n, x in ((haut_, (1 - 2 * f).clip(0, 1)), (mi, 1 - abs(1 - 2 * f)), (bas, (2 * f - 1).clip(0, 1))): W[:, N[n]] = tot * x
    t = ((P - COU_) @ (POI_ - COU_) / ((POI_ - COU_) @ (POI_ - COU_))).clip(0, 1); av = W[:, N['avantG']].copy(); W[:, N['avantG']] = av * (1 - 2 * t).clip(0, 1); W[:, N['vrilleG']] = av * (1 - abs(2 * t - 1)); W[:, N['mancheG']] = av * (2 * t - 1).clip(0, 1)
    BR = [N[a] for a in ('brasG', 'deltG', 'avantG', 'saigneeG', 'vrilleG', 'mancheG')]
    if sorte is not None:
        vers = np.array(OS[N['avantG']][2]) - OS[N['brasG']][2]; vers /= np.linalg.norm(vers); s = (P - OS[N['brasG']][2]) @ vers
        q = sorte == 1                                    # muscle du bras : ne suit jamais les côtes, et passe de l'omoplate au bras à l'épaule
        k = ((s + 5) / 8).clip(0, 1); k = k * k * (3 - 2 * k); tr = W[:, :5].sum(1) + W[:, N['clavG']] + W[:, N['deltG']]; haut = W[:, N['brasG']] + tr
        for a, x in (('clavG', (1 - 2 * k).clip(0, 1)), ('deltG', 1 - abs(2 * k - 1)), ('brasG', (2 * k - 1).clip(0, 1))): W[q, N[a]] = (haut * x)[q]
        W[q, :5] = 0
        for v, portee in ((2, 21), (3, 15), (4, 11)):      # grand dorsal, pectoral, grand rond : s'étirent jusqu'à leur attache
            q = sorte == v; k = (1 - (np.linalg.norm(P - INSERTION, axis=1) - 3) / portee).clip(0, 1) ** 1.35; W[q, N['thorax']] += W[q][:, BR].sum(1); W[np.ix_(q, BR)] = 0; W[q] *= (1 - k[q])[:, None]; W[q, N['attacheG']] = k[q]
        q = sorte == 7                                    # deltoïde : seul le bord fixé sur l'os de l'épaule reste en place
        if q.any():
            pr = (cKDTree(ceinture).query(P[q])[0] - 2) / 7.5; pr = np.maximum(pr, (s[q] - 1) / 9).clip(0, 1); pr = pr * pr * (3 - 2 * pr); W[q] = 0
            for a, x in (('clavG', (1 - 2 * pr).clip(0, 1)), ('deltG', 1 - abs(2 * pr - 1)), ('brasG', (2 * pr - 1).clip(0, 1))): W[q, N[a]] = x
        q = sorte == 8; W[q] = 0; W[q, N['clavG']] = 1     # omoplate et clavicule
        q = (sorte == 9) | (sorte == 10)                   # trapèze : du cou à l'omoplate, avec son milieu qui se ramasse
        if q.any():
            dc = cKDTree(ceinture).query(P[q])[0]; br = W[q][:, BR].sum(1); W[q, N['clavG']] += br; W[np.ix_(q, BR)] = 0
            bord = ((1 - dc / 3.5).clip(0, 1) * ((P[q, 0] - 5) / 6).clip(0, 1)); W[q] *= (1 - bord)[:, None]; W[q, N['clavG']] += bord
            m = np.exp(-(np.linalg.norm((P[q] - OS[N['trapezeG']][2]) / [6.5, 5.5, 7], axis=1)) ** 2) * .9 * (1 - bord * .6); W[q] *= (1 - m)[:, None]; W[q, N['trapezeG']] += m
        q = sorte == 3; bord = (1 - cKDTree(L['skeletal.clavicle'][0]).query(P)[0] / 3.5).clip(0, 1) * ((P[:, 0] - 4) / 6).clip(0, 1); W[q] *= (1 - bord[q])[:, None]; W[q, N['clavG']] += bord[q]   # haut du pectoral : tient à la clavicule
        BC = BR + [N['clavG'], N['attacheG']]; q = sorte == 5; W[q, N['thorax']] += W[q][:, BC].sum(1); W[np.ix_(q, BC)] = 0      # paroi du tronc : jamais le bras
        q = sorte == 6; W[q, N['clavG']] += W[q][:, [2] + BR].sum(1) * .999; W[np.ix_(q, [2] + BR)] = 0   # sous-scapulaire : avec l'omoplate
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o, w / w.sum(1, keepdims=True)

# ---- Coude et genou : dans l'atlas, des tendons y finissent en lamelles, qui s'écartent quand le membre se plie.
# Une enveloppe lisse, faite avec le volume des muscles et des os, les recouvre et plonge sous la chair aux deux bouts.
PLI = {'coude': ('avantG', 'brasG', 'mainG', 3.8), 'genou': ('tibiaG', 'cuisseG', 'piedG', 5.2)}
def axe_pli(z):
    a, b, c = [np.array(OS[N[q]][2]) for q in PLI[z][:3]]; u = (b - a) / np.linalg.norm(b - a) + (a - c) / np.linalg.norm(a - c); return a, u / np.linalg.norm(u)
pente = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(((x - a) / (b - a)).clip(0, 1))
def enveloppe(z, lo, hi, bord, devant, dessus, creuse, reliefs=(), pas=.22):
    c0, ax = axe_pli(z); lo = np.array(lo); dim = np.ceil((np.array(hi) - lo) / pas).astype(int); g = np.zeros(dim, bool); qui = []
    for f in formes:
        if f[0] == 'peau': continue
        a, b, c = [f[2][f[5][:, e]] for e in range(3)]; m = (a + b + c) / 3; t = ((m > lo + .5) & (m < np.array(hi) - .5)).all(1)
        if not t.any(): continue
        qui.append(f); k = np.stack(np.meshgrid(*[np.linspace(0, 1, 7)] * 2), -1).reshape(-1, 2); k = k[k.sum(1) <= 1.001]
        for u, v in k: q = np.round((a[t] * (1 - u - v) + b[t] * u + c[t] * v - lo) / pas).astype(int); q = q[((q >= 0) & (q < dim)).all(1)]; g[tuple(q.T)] = True
    r = int(round(1.3 / pas)); bo = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-r, r + 1)] * 3, indexing='ij')), axis=0) <= r + .1; g = np.pad(g, r + 1)
    for y in range(g.shape[1]): g[:, y] = nd.binary_fill_holes(g[:, y])
    g = nd.binary_erosion(nd.binary_dilation(g, bo), bo, border_value=1)
    for y in range(g.shape[1]): g[:, y] = nd.binary_fill_holes(g[:, y])
    d = nd.gaussian_filter((nd.distance_transform_edt(g) - nd.distance_transform_edt(~g)) * pas, .5 / pas)[r + 1:-r - 1, r + 1:-r - 1, r + 1:-r - 1]
    X = np.stack(np.meshgrid(*[np.arange(n) for n in dim], indexing='ij'), -1) * pas + lo; h = (X - c0) @ ax; fz = (X[..., 2] - c0[2] - devant[2]) * devant[0]
    d = d + dessus - 1.7 * pente(np.abs(h), *bord) - creuse * pente(fz, 0, devant[1])
    for c, r, k in reliefs: d = d + k * np.exp(-(((X - np.array(c)) / r) ** 2).sum(-1))
    v, f, _, _ = marching_cubes(d, 0); v = v * pas + lo; no = normales(v, f); e = nd.map_coordinates(d, ((v + no * .3 - lo) / pas).T, order=1)
    if e.mean() > 0: f = f[:, ::-1]; no = -no
    l = sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v),) * 2), False)[1]; garde = l[f[:, 0]] == np.bincount(l).argmax(); f = f[garde]
    # Ce qui est dessous, ou qui dépasse à peine, disparaît.
    for q in qui: e = nd.map_coordinates(d, ((q[2] - lo) / pas).T, order=1, mode='constant', cval=-9); n = len(q[5]); q[5] = q[5][~(e[q[5]] > -.22).all(1)]; print('   ', q[0], n - len(q[5]), 'triangles couverts') if '-v' in sys.argv and n > len(q[5]) else None
    te = 1 - .9 * pente(np.abs((v - c0) @ ax), bord[0] * .55, bord[0] + (bord[1] - bord[0]) * .55); formes.append([z, 12, v, no, te, f]); print(z, len(f), 'triangles')
import scipy.sparse.csgraph
for f in formes:                                          # bande fibreuse de la cuisse : sa pointe formait une tache au milieu du muscle
    if f[0] == 'iliotibial_tract': k = f[2][f[5]].mean(1)[:, 1]; f[5] = f[5][(k > 76) | (k < 56)]
ROT = L['skeletal.patella'][0]; ROT = np.array([ROT[:, 0].mean(), ROT[:, 1].mean(), ROT[:, 2].max()]); print('rotule', ROT.round(1))
enveloppe('coude', (14, 97, -10), (30, 124, 8), (3.6, 7.6), (1, 2.2, .2), .14, 1.1)
enveloppe('genou', (-1, 28, -11), (18, 62, 9), (5, 10.5), (-1, 3, -1.5), .12, .3, [(ROT, (2.1, 2.5, 2.5), .55), (ROT - [0, 4.6, 0], (3.4, 1.5, 3), -.28), (ROT + [0, 4.4, 0], (3.2, 1.5, 3), -.28), (ROT + [2.9, -.5, -.6], (1, 2.8, 2), -.3), (ROT + [-2.9, -.5, -.6], (1, 2.8, 2), -.3), (ROT - [0, 7.6, .4], (1.1, 1.7, 2), .4)])

# ---- Fond clair sous les muscles : aucune ouverture ne laisse voir à travers le corps
m = np.concatenate([plein[::-1], plein]); d = nd.distance_transform_edt(np.pad(m, 3)) - nd.distance_transform_edt(~np.pad(m, 3)); d = nd.gaussian_filter(d, 1.3)
v, f, nn, _ = marching_cubes(d, 1.0); v = (v - 3 - np.array([DIM[0], 0, 0])) * H + O0; c = v[f].mean(1); f = f[c[:, 0] > -.02]; u, inv = np.unique(f, return_inverse=True); v = v[u]; f = inv.reshape(-1, 3)
if np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), nn[u][f[:, 0]]).mean() * -1 < 0: pass
v[:, 0] = v[:, 0].clip(0); no = normales(v, f); cen = nd.center_of_mass(m)
if np.einsum('ij,ij->i', no, v - [6, 0, 0] - v.mean(0) * [0, 1, 1]).mean() < 0: f = f[:, ::-1]; no = -no
devant = np.concatenate([semis(f[2], f[5])[::2] for f in formes]); arbre = cKDTree(devant)
for tour in range(6):
    dd, j = arbre.query(v, k=12, distance_upper_bound=2.2); ok = np.isfinite(dd); q = devant[np.where(ok, j, 0)] - v[:, None]; h = np.einsum('ijk,ik->ij', q, no); cote_ = np.linalg.norm(q - h[..., None] * no[:, None], axis=2)
    av = np.where(ok & (cote_ < .8), h, 9).min(1)          # forme la plus en retrait, à l'aplomb du point
    rec = np.where(av < 9, (.25 - av).clip(0, .5), 0); M1 = sp.coo_matrix((np.ones(len(f) * 6), (np.r_[f[:, 0], f[:, 1], f[:, 2], f[:, 1], f[:, 2], f[:, 0]], np.r_[f[:, 1], f[:, 2], f[:, 0], f[:, 0], f[:, 1], f[:, 2]])), (len(v),) * 2).tocsr(); deg = np.asarray(M1.sum(1)).ravel().clip(1)
    rec = np.maximum(rec, M1 @ rec / deg); v = v - no * rec[:, None]; v = v * .7 + .3 * (M1 @ v) / deg[:, None]; v[:, 0] = v[:, 0].clip(0); no = normales(v, f) * 1.
garde = ~((v[:, 1] > 160) | (v[:, 1] < 10) | ((v[:, 0] > 20) & (v[:, 1] < 86))); f = f[garde[f].all(1)]
formes.append(['fond', 0, v, no, np.ones(len(v)), f])

P, NO, GR, TE, PA, I, o = [], [], [], [], [], [], 0
for i, (n, g, V, no, te, tri) in enumerate(formes):
    k = V[tri].mean(1)[:, 0] > -.03; tri = tri[k]; u, inv = np.unique(tri, return_inverse=True); V = V[u].copy(); V[:, 0] = np.where(V[:, 0] < .12, 0, V[:, 0]) if n in ('peau', 'fond') else V[:, 0].clip(0)
    P.append(V); NO.append(no[u]); GR.append(np.full(len(u), g)); TE.append(te[u]); PA.append(np.full(len(u), i)); I.append(inv.reshape(-1, 3) + o); o += len(u)
ceinture = np.concatenate([L['skeletal.scapula'][0], L['skeletal.clavicle'][0]])
def sorte(n, g):
    return 7 if 'deltoid' in n else 8 if n in ('scapula', 'clavicle') else 1 if g in (4, 5) else 2 if 'latissimus' in n else 3 if 'pectoralis_major' in n else 4 if 'teres_major' in n else 9 if 'trapezius' in n or 'levator' in n else 10 if 'supraspinatus' in n or 'omohyoid' in n else 5 if g in (1, 2, 7) or 'serratus' in n else 6 if n == 'subscapularis_muscle' else 0
SORTE = np.array([sorte(n, g) for n, g, *_ in formes])
P, NO, GR, TE, PA, I = [np.concatenate(a) for a in (P, NO, GR, TE, PA, I)]; o, w = poids(P, SORTE[PA]); GR[(GR == 9) & (P[:, 1] < 47) & (TE > .4)] = 12   # tendon sous la rotule : jamais coloré
MUS = (GR != 13) & (PA != len(formes) - 1); MAIN = np.isin(o, [N[a] for a in ('mainG', 'pouceG', 'doigtsG', 'boutsG')]) * w; PIED = np.isin(o, [N['piedG'], N['orteilsG']]) * w; TETE = (o == N['tete']) * w
cache = MUS & ((P[:, 1] < 91) & (P[:, 0] > 20) | (P[:, 1] < 13) | (TETE.sum(1) > .5) & (P[:, 1] > 154) & (P[:, 2] > -1) | (P[:, 1] > 159))   # sous la peau des mains, des pieds et du visage
ARM = (np.isin(o, [N[a] for a in ('brasG', 'avantG', 'deltG', 'saigneeG', 'vrilleG')]) * w).sum(1); lien = (PA[I[:, 0]] == len(formes) - 1) & ((np.ptp(ARM[I], axis=1) > .25) | ((ARM[I] > .15) & (ARM[I] < .85)).any(1) & (P[I[:, 0], 1] > 115))
I = I[~(cache[I].any(1) | lien)]
milieu = P[:, 0] < .01                                    # au milieu du corps, pas d'os d'un seul côté
for e in range(4): o[:, e] = np.where(milieu & (o[:, e] >= N['cuisseG']), N['bassin'], np.where(milieu & (o[:, e] >= 5), N['thorax'], o[:, e]))
fd = PA == len(formes) - 1; qui = np.zeros(len(P), bool); qui[:2] = True; dd, j = cKDTree(P[fd]).query(P[qui], k=6); nh = NO[fd][j].mean(1); nn = NO[qui] * .45 + nh * np.sign((NO[qui] * nh).sum(1))[:, None] * .55; NO[qui] = nn / np.linalg.norm(nn, axis=1, keepdims=True)
print(len(P), 'points', len(I), 'triangles', len(formes), 'formes ; axe du dessus', {OS[a][0]: int((o[:, 0] == a).sum()) for a in np.unique(o[:, 0])})
P.astype('<f4').tofile(OUT + '/p'); NO.astype('<f4').tofile(OUT + '/n'); I.astype('<u4').tofile(OUT + '/i'); np.c_[GR, TE * 255, o].astype('u1').tofile(OUT + '/g'); w.astype('<f4').tofile(OUT + '/w'); PA.astype('<u2').tofile(OUT + '/a')
json.dump([f[0] for f in formes], open(OUT + '/noms.json', 'w'))
