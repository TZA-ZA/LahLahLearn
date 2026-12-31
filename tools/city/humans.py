"""Makes the people of the city: a girl, a boy, a woman and a man, from the free human model of the MakeHuman project
(CC0, see src/city/SCANS.md). Writes public/city/people/shapes.bin (shapes, bones, faces that can blink, smile and talk) and the
pictures of skin, clothes and hair beside it.

    pip install numpy pillow scipy scikit-image fast-simplification meshoptimizer
    MAKEHUMAN=.../makehuman/data PARTS=.../package/public/data python3 tools/city/humans.py

PARTS is the folder of the npm package makehuman-data, which holds the official clothes, hair and skins as JSON."""
import glob, json, os, struct
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification, meshoptimizer as mo

import ctypes as ct
P_, Z_, F_ = ct.c_void_p, ct.c_size_t, ct.c_float
C_ = mo.simplifier.lib
C_.meshopt_simplifyWithAttributes.argtypes = [P_, P_, Z_, P_, Z_, Z_, P_, Z_, P_, Z_, P_, Z_, F_, ct.c_uint, P_]
C_.meshopt_simplifyWithAttributes.restype = Z_
C_.meshopt_simplifySloppy.argtypes = [P_, P_, Z_, P_, Z_, Z_, Z_, F_, P_]
C_.meshopt_simplifySloppy.restype = Z_

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../public/city')
MH, PX = os.environ['MAKEHUMAN'], os.environ['PARTS']
PART = dict(skin=0, shirt=1, trousers=2, shoe=3, brow=4, eye=5, bag=6, arm=7, leg=8, short=10, pony=11, bob=12, scarf=13, cap=14, curls=15)
ORDER = ['hips', 'spine', 'chest', 'head', 'Larm', 'Lfore', 'Lhand', 'Rarm', 'Rfore', 'Rhand', 'Lthigh', 'Lshin', 'Lfoot', 'Rthigh', 'Rshin', 'Rfoot']
v3 = lambda *a: np.array(a, float)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


# ---- the free model ----------------------------------------------------------------------------------------------
def load_obj(path):
    V, T, F, U, group = [], [], [], [], None
    for l in open(path):
        p = l.split()
        if not p:
            continue
        if p[0] == 'v':
            V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g':
            group = p[1]
        elif p[0] == 'f' and group == 'body':
            q = [x.split('/') for x in p[1:]]
            F.append([int(x[0]) - 1 for x in q])
            U.append([int(x[1]) - 1 for x in q])
    return np.array(V), np.array(T), F, U


BASE, BT, BF, BU = load_obj(f'{MH}/3dobjs/base.obj')


def target(name):
    d = np.zeros_like(BASE)
    for l in open(f'{MH}/targets/{name}.target'):
        p = l.split()
        if len(p) == 4 and p[0] != '#':
            d[int(p[0])] = [float(x) for x in p[1:]]
    return d


SKEL = json.load(open(f'{MH}/rigs/default.mhskel'))
WEIGHT = json.load(open(f'{MH}/rigs/default_weights.mhw'))['weights']
TO16 = {}
for b in SKEL['bones']:
    s = b[-1] if b.endswith(('.L', '.R')) else ''
    n = b.lower()
    if n.startswith(('root', 'pelvis', 'spine05')):
        t = 'hips'
    elif n.startswith(('spine04', 'spine03')):
        t = 'spine'
    elif n.startswith(('spine', 'clavicle', 'shoulder', 'breast', 'neck01')):
        t = 'chest'
    elif n.startswith('upperarm'):
        t = s + 'arm'
    elif n.startswith('lowerarm'):
        t = s + 'fore'
    elif n.startswith(('wrist', 'finger', 'metacarpal')):
        t = s + 'hand'
    elif n.startswith('upperleg'):
        t = s + 'thigh'
    elif n.startswith('lowerleg'):
        t = s + 'shin'
    elif n.startswith(('foot', 'toe')):
        t = s + 'foot'
    else:
        t = 'head'
    TO16[b] = ORDER.index(t)


def rot_to(a, b):
    """the smallest turn that brings direction a onto direction b"""
    a, b = unit(a), unit(b)
    c, x = a @ b, np.cross(a, b)
    k = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def about(axis, a):
    x, y, z = unit(axis)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * k @ k


class Human:
    def __init__(s, name, age, sex, high):
        s.name, s.high, s.child, s.girl = name, high, age == 'child', sex == 'female'
        V = BASE.copy()
        for race, k in (('asian', .5), ('african', .22), ('caucasian', .28)):
            V += k * target(f'macrodetails/{race}-{sex}-{age}')
        V += target(f'macrodetails/universal-{sex}-{age}-averagemuscle-averageweight')
        if s.child:  # ten years in the model; a little younger here
            for race, k in (('asian', .5), ('african', .22), ('caucasian', .28)):
                V += .2 * k * (target(f'macrodetails/{race}-{sex}-baby') - target(f'macrodetails/{race}-{sex}-child'))
            V += .2 * (target(f'macrodetails/universal-{sex}-baby-averagemuscle-averageweight') - target(f'macrodetails/universal-{sex}-child-averagemuscle-averageweight'))
        for e in 'rl':  # friendly eyes, a little larger than the mean
            V += (.55 if s.child else .2) * target(f'eyes/{e}-eye-scale-incr')
        s.morphs = {}
        U = 'expression/units/asian/'
        s.morphs['blink'] = target(U + 'eye-left-closure') + target(U + 'eye-right-closure')
        s.morphs['smile'] = .8 * target(U + 'mouth-corner-puller') + .25 * target(U + 'mouth-part-later') + .35 * (target(U + 'eye-left-slit') + target(U + 'eye-right-slit'))
        s.morphs['open'] = .55 * target(U + 'mouth-open')
        s.V0 = V
        s.scale3 = np.array([abs(V[a][i] - V[b][i]) / abs(BASE[a][i] - BASE[b][i]) for i, (a, b) in enumerate(((5399, 11998), (791, 881), (962, 5320)))])
        s.J0 = {n: V[ix].mean(0) for n, ix in SKEL['joints'].items()}
        s.weights()
        s.straighten()

    def weights(s):
        n = len(BASE)
        s.full = {}  # the arm needs its fine bones for the turn of the forearm
        W = np.zeros((n, 16))
        for b, l in WEIGHT.items():
            i, w = np.array([int(x[0]) for x in l], int), np.array([x[1] for x in l], float)
            if not len(i):
                continue
            np.add.at(W[:, TO16[b]], i, w)
            # some corners are named twice
            f = np.bincount(i, w, n)
            i = np.nonzero(f)[0]
            s.full[b] = (i, f[i])
        all_ = np.maximum(W.sum(1), 1e-9)
        s.W = W / all_[:, None]
        s.full = {b: (i, w / all_[i]) for b, (i, w) in s.full.items()}

    def straighten(s):
        """The model stands with its arms out. In the city people rest with hanging arms, palms to the body."""
        n = len(BASE)
        T = {}  # bone name -> turn and shift
        j = lambda b, e='head': s.J0[f'{b}____{e}']
        s.arm, s.leg = {}, {}
        for S, x in (('L', 1), ('R', -1)):
            sh, el, wr = j(f'upperarm01.{S}'), j(f'lowerarm01.{S}'), j(f'wrist.{S}')
            d = v3(np.sin(np.radians(24)) * x, -np.cos(np.radians(24)), 0)
            R1 = rot_to(el - sh, d)
            el2 = R1 @ (el - sh) + sh
            R2 = rot_to(R1 @ (wr - el), unit(d * np.linalg.norm(wr - el) + v3(0, 0, .012 / .14 * np.linalg.norm(wr - el)))) @ R1
            wr2 = R2 @ (wr - el) + el2
            # the hand: fingers down, thumb to the front
            down = unit(j(f'finger3-1.{S}') - wr)
            thumb = unit(j(f'finger2-1.{S}') - j(f'finger5-1.{S}'))
            thumb = unit(thumb - down * (thumb @ down))
            D = unit(v3(.19 * x, -.98, .05))
            Th = v3(0, 0, 1) - D * D[2]
            Th = unit(Th)
            A = np.stack([down, thumb, np.cross(down, thumb)], 1)
            B = np.stack([D, Th, np.cross(D, Th)], 1)
            R3 = B @ A.T
            # the twist between forearm and hand is shared by the forearm
            twist = R3 @ R2.T
            ax = unit(wr2 - el2)
            ang = np.arctan2(ax @ np.array([twist[2, 1] - twist[1, 2], twist[0, 2] - twist[2, 0], twist[1, 0] - twist[0, 1]]), np.trace(twist) - 1)
            size = .0955 * 1.0
            s.arm[S] = (sh, el2, wr2)
            for b in SKEL['bones']:
                if not b.endswith('.' + S):
                    continue
                if b.startswith('upperarm'):
                    T[b] = (R1, sh, sh)
                elif b.startswith('shoulder01'):
                    R = about(np.cross(unit(el - sh), d), np.arccos(np.clip(unit(el - sh) @ d, -1, 1)) * .25)
                    T[b] = (R, sh, sh)
                elif b.startswith('lowerarm01'):
                    T[b] = (about(ax, ang * .3) @ R2, el, el2)
                elif b.startswith('lowerarm02'):
                    T[b] = (about(ax, ang * .75) @ R2, el, el2)
                elif b.startswith(('wrist', 'finger', 'metacarpal')):
                    T[b] = (R3, wr, wr2)
        # The model holds its fingers half closed. Here they rest straight, because the game closes them itself.
        for S, x in (('L', 1), ('R', -1)):
            R3, wr, wr2 = T[f'wrist.{S}']
            D = unit(v3(.19 * x, -.98, .05))
            Th = unit(v3(0, 0, 1) - D * D[2])
            Pa = unit(v3(-.98 * x, -.19, 0))
            for n in (2, 3, 4, 5):
                at0 = j(f'finger{n}-1.{S}')
                at1 = R3 @ (at0 - wr) + wr2
                for q in (1, 2, 3):
                    b = f'finger{n}-{q}.{S}'
                    d0 = j(b, 'tail') - j(b)
                    d1 = unit(R3 @ d0)
                    want = unit(D + Th * np.clip(d1 @ Th, -.25, .25) * .7 + Pa * (.02, .07, .12)[q - 1])
                    R = rot_to(d1, want) @ R3
                    T[b] = (R, j(b), at1)
                    at1 = at1 + R @ d0
            # the thumb lies beside the hand
            b = f'finger1-1.{S}'
            at1 = R3 @ (j(b) - wr) + wr2
            for q in (1, 2, 3):
                b = f'finger1-{q}.{S}'
                d0 = j(b, 'tail') - j(b)
                d1 = unit(R3 @ d0)
                want = unit(D * .84 + Th * (.62, .42, .26)[q - 1] + Pa * (.3, .24, .2)[q - 1])
                R = rot_to(d1, want) @ R3
                T[b] = (R, j(b), at1)
                at1 = at1 + R @ d0
        # feet under the hips
        for S in 'LR':
            hip, kn, an = j(f'upperleg01.{S}'), j(f'lowerleg01.{S}'), j(f'foot.{S}')
            R1 = rot_to(kn - hip, v3(hip[0] * -.02, (kn - hip)[1], (kn - hip)[2]))
            kn2 = R1 @ (kn - hip) + hip
            R2 = rot_to(an - kn, v3(hip[0] * -.05, (an - kn)[1], (an - kn)[2]))
            an2 = R2 @ (an - kn) + kn2
            s.leg[S] = (hip, kn2, an2)
            for b in SKEL['bones']:
                if not b.endswith('.' + S):
                    continue
                if b.startswith('upperleg'):
                    T[b] = (R1, hip, hip)
                elif b.startswith('lowerleg'):
                    T[b] = (R2, kn, kn2)
                elif b.startswith(('foot', 'toe')):
                    T[b] = (np.eye(3), an, an2)
        s.turns = T

    def pose(s, P, near=None):
        """moves points into the rest pose; near = (refs, weights) of the body corners they hang on"""
        refs, rw = near if near is not None else (np.arange(len(BASE))[:, None], np.ones((len(BASE), 1)))
        out, rest = np.zeros_like(P), np.ones(len(P))
        for b, (R, a, c) in s.turns.items():
            if b not in s.full:
                continue
            i, w = s.full[b]
            f = np.zeros(len(BASE))
            f[i] = w
            f = (f[refs] * rw).sum(1)
            on = np.abs(f) > 1e-6  # a corner outside of its three neighbours has a share below nothing
            out[on] += f[on, None] * ((P[on] - a) @ R.T + c)
            rest -= f
        return out + rest[:, None] * P


# ---- parts -----------------------------------------------------------------------------------------------------
def load_part(kind, name):
    D = json.load(open(glob.glob(f'{PX}/proxies/{kind}/{name}/{name}.json')[0]))
    f = np.array(D['faces']).reshape(-1, 10)
    assert (f[:, 0] == 11).all()
    return dict(ref=np.array(D['ref_vIdxs']), w=np.array(D['weights'], float), off=np.array(D['offsets'], float), F=f[:, 1:5], U=f[:, 6:10], uv=np.array(D['uvs'][0], float).reshape(-1, 2), name=name)


def fit(h, p, V):
    return (V[p['ref']] * p['w'][..., None]).sum(1) + p['off'] * h.scale3


class Mesh:
    """corners with everything they need; faces are triangles"""

    def __init__(s, V, F, UV, UF, part, W, morph=None):
        q = lambda f: np.concatenate([np.stack([f[:, 0], f[:, 1], f[:, 2]], 1), np.stack([f[:, 0], f[:, 2], f[:, 3]], 1)]) if f.shape[1] == 4 else f
        F, UF = q(np.asarray(F)), q(np.asarray(UF))
        n = normals(V, F)
        key, inv = np.unique(np.stack([F.ravel(), UF.ravel()], 1), axis=0, return_inverse=True)
        s.V, s.N, s.uv, s.W = V[key[:, 0]], n[key[:, 0]], UV[key[:, 1]], W[key[:, 0]]
        s.F = inv.reshape(-1, 3)
        s.part = np.full(len(s.V), part)
        s.morph = {k: m[key[:, 0]] for k, m in (morph or {}).items()}
        for k in ('blink', 'smile', 'open'):
            s.morph.setdefault(k, np.zeros_like(s.V))
        s.where = key[:, 0]

    def keep(s, faces):
        s.F = s.F[faces]
        s.tidy()

    def tidy(s):
        used, inv = np.unique(s.F.ravel(), return_inverse=True)
        s.F = inv.reshape(-1, 3)
        for k in ('V', 'N', 'uv', 'W', 'part', 'where'):
            setattr(s, k, getattr(s, k)[used])
        s.morph = {k: m[used] for k, m in s.morph.items()}


def normals(V, F):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    n = np.cross(b - a, c - a)
    N = np.zeros_like(V)
    for i in range(3):
        np.add.at(N, F[:, i], n)
    return unit(N)


def islands(F, n):
    p = np.arange(n)

    def find(a):
        while p[a] != a:
            p[a] = p[p[a]]
            a = p[a]
        return a
    for f in F:
        r = find(f[0])
        for x in f[1:]:
            q = find(x)
            if q != r:
                p[q] = r
    return np.array([find(i) for i in range(n)])


def simpler(m, want, border=0):
    """fewer triangles on the same corners"""
    F = m.F.astype(np.uint32).ravel().copy()
    if want >= len(m.F):
        return m.F
    size = np.ptp(m.V, 0).max()
    att = np.concatenate([m.N * .6, m.uv * 1.2], 1).astype(np.float32)
    V, w, dst = m.V.astype(np.float32).copy(), np.ones(5, np.float32), np.zeros_like(F)
    n = C_.meshopt_simplifyWithAttributes(dst.ctypes.data, F.ctypes.data, len(F), V.ctypes.data, len(V), 12, att.ctypes.data, 20, w.ctypes.data, 5, None, want * 3, .3, border, None)
    if n > want * 3 * 1.35:
        dst[:] = 0
        n = C_.meshopt_simplifySloppy(dst.ctypes.data, F.ctypes.data, len(F), V.ctypes.data, len(V), 12, want * 3, .5, None)
    return dst[:n].reshape(-1, 3).astype(int)


# ---- scarf, cap and bag are made here ----------------------------------------------------------------------------
length = lambda p: np.sqrt((p * p).sum(-1))


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


smax = lambda a, b, k: -smin(-a, -b, k)


def ell(p, c, r):
    q, r = p - c, v3(*r)
    a, b = length(q / r), length(q / (r * r))
    return np.where(b < 1e-9, -r.min(), a * (a - 1) / np.maximum(b, 1e-9))


def capsule(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return length(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)


def rbox(p, c, s, r):
    q = np.abs(p - c) - v3(*s) + r
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r


def folds(p, size, amp, seed=0):
    a = p * (6.28 / size)
    return amp * (np.sin(a[..., 0] * 1.1 + a[..., 1] * .8 + seed) * np.sin(a[..., 1] * 1.3 - a[..., 2] * .7 + 1.7 * seed) + .5 * np.sin(a[..., 1] * 2.6 + a[..., 0] * 1.9 + seed * 3.1))


class Skin:
    """how far a point is from a surface, minus inside"""

    def __init__(s, meshes, n=60000):
        P, N = [], []
        rng = np.random.default_rng(1)
        area = [np.linalg.norm(np.cross(m.V[m.F[:, 1]] - m.V[m.F[:, 0]], m.V[m.F[:, 2]] - m.V[m.F[:, 0]]), axis=1) for m in meshes]
        total = sum(a.sum() for a in area)
        for m, a in zip(meshes, area):
            k = max(1, int(n * a.sum() / total))
            f = m.F[rng.choice(len(m.F), k, p=a / a.sum())]
            u = rng.random((k, 2))
            u = np.where((u.sum(1) > 1)[:, None], 1 - u, u)
            w = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1)
            P.append((m.V[f] * w[..., None]).sum(1))
            N.append(unit((m.N[f] * w[..., None]).sum(1)))
        s.P, s.N = np.concatenate(P), np.concatenate(N)
        s.tree = cKDTree(s.P)

    def __call__(s, p):
        sh = p.shape[:-1]
        d, i = s.tree.query(p.reshape(-1, 3), k=4)
        q = p.reshape(-1, 1, 3) - s.P[i]
        side = (q * s.N[i]).sum(-1)
        near = side[:, 0]
        # close to the surface the plane is better than the distance to a dot
        flat = np.abs(near) > d[:, 0] * .55
        out = np.where(flat, near, np.sign(side.mean(1)) * d[:, 0])
        return out.reshape(sh)


def solid(fn, lo, hi, step, want):
    n = np.ceil((hi - lo) / step).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1)
    f = np.concatenate([fn(x) for x in np.array_split(g, max(1, n[0] // 16))])
    V, F, _, _ = marching_cubes(f, 0, spacing=(step,) * 3)
    V = V + lo
    if len(F) > want:
        V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_count=want, agg=5)
    V = V.astype(float)
    e = step * .9
    N = unit(np.stack([fn(V + np.eye(3)[i] * e) - fn(V - np.eye(3)[i] * e) for i in range(3)], -1))
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    if (np.cross(b - a, c - a) * N[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    return V, N, F


def own(V, N, F, part, W):
    m = Mesh.__new__(Mesh)
    m.V, m.N, m.F, m.W = V, N, np.asarray(F).astype(int), W
    m.uv = np.zeros((len(V), 2))
    m.part = np.full(len(V), part)
    m.where = np.arange(len(V))
    m.morph = {k: np.zeros_like(V) for k in ('blink', 'smile', 'open')}
    return m


# ---- pictures: 1024 x 1024 each ----------------------------------------------------------------------------------
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
QUAD = dict(male=(0, 1), female=(1, 1), shoes=(0, 0), face=(1, 0))  # left/right, bottom/top
HAIRQ = dict(short=(0, 1), pony=(1, 1), bob=(0, 0), curls=(1, 0))


def place(uv, q, k=.5):
    return (np.clip(uv, .002, .998) + np.array(q)) * k


def pic(path):
    return np.asarray(Image.open(path).convert('RGBA'), float) / 255


def ratio(rgb, mean):
    """how much brighter or darker than the mean, so that any colour can be put under it"""
    return np.sqrt(np.clip(rgb / mean, 0, 2) / 2)


def paint(img, q, small, k=512):
    x, y = q[0] * k, (1 - q[1]) * k
    img[y:y + small.shape[0], x:x + small.shape[1]] = small


def bleed(rgba, steps=24):
    """colour flows into the empty parts, or dark lines would show at every seam"""
    c, a = rgba[..., :3].copy(), rgba[..., 3] > .02
    for _ in range(steps):
        s, n = np.zeros_like(c), np.zeros(a.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            b = np.roll(a, (dy, dx), (0, 1))
            s += np.roll(c, (dy, dx), (0, 1)) * b[..., None]
            n += b
        new = ~a & (n > 0)
        c[new] = s[new] / n[new][:, None]
        a |= new
    return np.concatenate([c, rgba[..., 3:]], -1)


def cover(uv, F, size):
    """which dots of a picture are used by these faces"""
    m = np.zeros((size, size), bool)
    for f in F:
        t = uv[f] * [size, -size] + [0, size]
        lo, hi = np.floor(t.min(0)).astype(int) - 2, np.ceil(t.max(0)).astype(int) + 3
        lo, hi = np.maximum(lo, 0), np.minimum(hi, size)
        if (hi <= lo).any():
            continue
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]] + .5
        a, b, c = t
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9:
            continue
        w1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d
        w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
        e = 2.5 / max(np.abs(d) ** .5, 1)
        m[lo[1]:hi[1], lo[0]:hi[0]] |= (w1 > -e) & (w2 > -e) & (w1 + w2 < 1 + e)
    return m


def save(img, name, q=88):
    os.makedirs(f'{OUT}/people', exist_ok=True)
    a = np.round(np.clip(img, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(a).save(f'{OUT}/people/{name}.webp', quality=q, method=6, exact=True, alpha_quality=92)
    print(name, os.path.getsize(f'{OUT}/people/{name}.webp') // 1024, 'KB')


# ---- all together ------------------------------------------------------------------------------------------------
BV = np.array([[f[i] for i in range(4)] if len(f) == 4 else [f[0], f[1], f[2], f[2]] for f in BF])
BUV = np.array([[f[i] for i in range(4)] if len(f) == 4 else [f[0], f[1], f[2], f[2]] for f in BU])


def make(name, age, sex, high):
    h = Human(name, age, sex, high)
    V1 = h.pose(h.V0)
    mor = {k: h.pose(h.V0 + d) - V1 for k, d in h.morphs.items()}
    suit = load_part('clothes', 'female_casualsuit01' if h.girl else 'male_casualsuit04')
    shoes = load_part('clothes', 'shoes02' if h.child else 'shoes01')
    hang = lambda p, V=h.V0: h.pose(fit(h, p, V), (p['ref'], p['w']))
    def wof(p):
        w = np.clip((h.W[p['ref']] * p['w'][..., None]).sum(1), 0, None)
        return w / w.sum(1, keepdims=True)
    foot = hang(shoes)
    low = foot[:, 1].min()
    top = V1[np.unique(BV)][:, 1].max()
    k = high / (top - low)
    go = lambda P: (P - v3(0, low, 0)) * k
    J = {}
    j = lambda b: h.J0[f'{b}____head']
    J['hips'], J['spine'], J['chest'], J['head'] = go((j('upperleg01.L') + j('upperleg01.R')) / 2 * v3(0, 1, 0) + j('spine05') * v3(0, 0, 1)), go(j('spine03')), go(j('spine01')), go(j('neck02'))
    J['hips'][1] += .02 * high
    for S in 'LR':
        J[S + 'arm'], J[S + 'fore'], J[S + 'hand'] = [go(p) for p in h.arm[S]]
        J[S + 'thigh'], J[S + 'shin'], J[S + 'foot'] = [go(p) for p in h.leg[S]]
    for n in ('hips', 'spine', 'chest', 'head'):
        J[n][0] = 0

    # hands have the size that the game expects, so they close around a wheel or an oar
    B = go(V1)
    hand = {}
    for S, x in (('L', 1), ('R', -1)):
        w = h.W[:, ORDER.index(S + 'hand')]
        d = unit(v3(.19 * x, -.98, .05))
        tip = ((B[w > .9] - J[S + 'hand']) @ d).max()
        hand[S] = .0955 * high * 1.0 / tip
    print(name, 'k', round(k, 4), 'hand', {a: round(b, 3) for a, b in hand.items()})

    def shrink(P, W):
        for S in 'LR':
            w = W[:, ORDER.index(S + 'hand')][:, None]
            P = P + w * (P - J[S + 'hand']) * (hand[S] - 1)
        return P
    B = shrink(B, h.W)
    bm = {n: (d * k) for n, d in mor.items()}

    # ---- the body, without what clothes hide
    body = Mesh(B, BV, BT, BUV, PART['skin'], h.W, bm)
    wearV = go(hang(suit))
    wear = Mesh(wearV, suit['F'], suit['uv'], suit['U'], PART['shirt'], wof(suit))
    isl = islands(suit['F'], len(wearV))[wear.where]
    shin = wear.W[:, [ORDER.index('Lshin'), ORDER.index('Rshin')]].sum(1)
    legs = {i for i in np.unique(isl) if shin[isl == i].max() > .5}
    wear.part = np.where(np.isin(isl, list(legs)), PART['trousers'], PART['shirt'])
    face = wear.V[wear.F].mean(1)
    if h.child:  # knee-long trousers for a hot country
        cut = J['Lshin'][1] - .008 * high
        wear.keep(~((wear.part[wear.F[:, 0]] == PART['trousers']) & (face[:, 1] < cut)))
        # the edge is a straight hem
        t = wear.part == PART['trousers']
        e = t & (wear.V[:, 1] < cut + .012 * high)
        wear.V[e, 1] = np.maximum(wear.V[e, 1], cut) * .35 + cut * .65
    shoe = Mesh(go(foot), shoes['F'], shoes['uv'], shoes['U'], PART['shoe'], wof(shoes))

    def hidden(cloth, reach, inside=.004):
        t = cKDTree(np.concatenate([cloth.V, cloth.V[cloth.F].mean(1)]))
        n = np.concatenate([cloth.N, unit(cloth.N[cloth.F].mean(1))])
        d, i = t.query(body.V, k=3)
        p = t.data[i]
        above = ((p - body.V[:, None]) * body.N[:, None]).sum(-1)
        return ((d < reach * high) & (above > -inside * high)).all(1)
    hid = hidden(wear, .034) | hidden(shoe, .03)
    hid |= (body.W[:, ORDER.index('Lfoot')] + body.W[:, ORDER.index('Rfoot')] > .6) & (body.V[:, 1] < .05 * high)
    # everything between knees and neck that the clothes should cover, whatever the distance says
    trunk = body.W[:, :3].sum(1) > .55
    necktop = wear.V[wear.part == PART['shirt']][:, 1].max()
    # the lowest place of the collar
    e = np.sort(np.concatenate([wear.F[:, [0, 1]], wear.F[:, [1, 2]], wear.F[:, [2, 0]]]), 1)
    key = np.round(wear.V * 1e5).astype(int)
    _, same = np.unique(key, axis=0, return_inverse=True)
    eu, cnt = np.unique(np.sort(same[e], 1), axis=0, return_counts=True)
    rim = np.unique(eu[cnt == 1])
    rv = np.array([wear.V[same == q][0] for q in rim])
    collar = rv[(rv[:, 1] > J['chest'][1]) & (np.abs(rv[:, 0]) < .06 * high)]
    dip = collar[:, 1].min()
    hid[(body.V[:, 1] > dip - .02 * high) & trunk & (np.abs(body.V[:, 0]) < .075 * high)] = False
    hid |= trunk & (body.V[:, 1] < dip - .02 * high)
    thigh = body.W[:, [10, 13]].sum(1) > .5
    hem = (J['Lshin'][1] + .03 * high) if h.child else .1 * high
    hid |= thigh & (body.V[:, 1] > hem)
    if not h.child:
        hid |= (body.W[:, 10:16].sum(1) > .5)
    # a few rows more, or one could look into a sleeve and see nothing
    _, same = np.unique(np.round(body.V * 1e5).astype(int), axis=0, return_inverse=True)
    for _ in range(3):
        see = np.zeros(same.max() + 1, bool)
        fs = same[body.F]
        open_ = ~hid[body.F].all(1)
        np.logical_or.at(see, fs[open_].ravel(), True)
        lim = trunk & (body.V[:, 1] < dip - .03 * high)
        hid &= ~(see[same] & ~lim)
    # hands hang beside the trousers, but trousers do not hide them
    hid &= body.W[:, [ORDER.index(x) for x in ('Lfore', 'Lhand', 'Rfore', 'Rhand')]].sum(1) < .4
    # an arm begins a little inside of its sleeve
    for S in 'LR':
        a, e = J[S + 'arm'], J[S + 'fore']
        ax = unit(e - a)
        sl = wear.V[(wear.part == PART['shirt']) & (wear.W[:, ORDER.index(S + 'arm')] > .6)]
        end = np.quantile((sl - a) @ ax, .93)
        hid |= (body.W[:, ORDER.index(S + 'arm')] > .3) & ((body.V - a) @ ax < end - .028 * high)
    f = hid[body.F]
    body.keep(~f.all(1))
    # what lies close under cloth goes a little inwards, so skin never shows through
    d = Skin([wear])(body.V)
    under = np.clip(.004 * high + d, 0, .012 * high) * ((d > -.02 * high) & (body.V[:, 1] < necktop + .004 * high))
    free = (body.W[:, 3] > .5) | (body.W[:, [ORDER.index(x) for x in ('Lfore', 'Lhand', 'Rfore', 'Rhand')]].sum(1) > .3)
    body.V -= body.N * (under * ~free)[:, None]
    part = np.zeros(len(body.V), int)
    part[body.W[:, [4, 5, 7, 8]].sum(1) > .35] = PART['arm']
    part[(body.W[:, 10:16].sum(1) > .5)] = PART['leg']
    body.part = part

    # ---- eyes, eyebrows, eyelashes
    ey = load_part('eyes', 'HighPolyEyes')
    eye = Mesh(go(hang(ey)), ey['F'], ey['uv'], ey['U'], PART['eye'], wof(ey))
    extra = []
    for kind, n in (('eyebrows', 'eyebrow006' if h.girl else 'eyebrow001'), ('eyelashes', 'eyelashes02')):
        p = load_part(kind, n)
        P = hang(p)
        m = Mesh(go(P), p['F'], p['uv'], p['U'], PART['brow'], wof(p), {a: (hang(p, h.V0 + d) - P) * k for a, d in h.morphs.items()})
        extra.append((kind, m))

    # ---- hair
    hv = body.W[:, 3] > .8
    hy = body.V[hv]
    eyes_at = eye.V.mean(0)
    r = high * (.075 if h.child else .066)
    crown = hy[:, 1].max()
    c = v3(0, crown - r * 1.13, eyes_at[2] - .62 * r)
    hair = {}
    HAIR = dict(short='short02', pony='ponytail01', bob='bob02', curls='afro01')
    styles = ['pony', 'bob', 'scarf', 'curls'] if h.girl else ['short', 'curls', 'cap']
    head = Skin([Mesh(B, BV, BT, BUV, 0, h.W)])
    only = lambda n, *b: np.eye(16)[[ORDER.index(x) for x in b]].sum(0)[None].repeat(n, 0)
    for st in styles:
        if st in HAIR:
            p = load_part('hair', HAIR[st])
            P = go(hang(p))
            if st == 'bob':  # a short fringe, so both eyes can be seen
                line, out = eyes_at[1] + .27 * r, np.abs(P[:, 0]) / r
                k2 = np.clip((P[:, 2] - c[2] - .25 * r) / (.25 * r), 0, 1) * np.clip((.78 - out) / .2, 0, 1)
                below = np.clip(line - P[:, 1], 0, None)
                P[:, 1] += below * .88 * k2
            hair[st] = Mesh(P, p['F'], p['uv'], p['U'], PART[st], only(len(p['ref']), 'head'))
        else:
            fn = (lambda p: scarf(h, head, c, r, J, p)) if st == 'scarf' else (lambda p: hat(head, c, r, p))
            V, N, F = solid(fn, c - v3(2.3, 3.4, 2.) * r, c + v3(2.3, 1.7, 2.2) * r, r / 20, 5200)
            W = np.zeros((len(V), 16))
            a = np.clip((V[:, 1] - J['head'][1] + .012 * high) / (.045 * high), 0, 1) if st == 'scarf' else np.ones(len(V))
            W[:, 3], W[:, 2] = a, 1 - a
            hair[st] = own(V, N, F, PART[st], W)
    if 'cap' in hair:  # short hair shows below a cap
        p = load_part('hair', 'short02')
        m = Mesh(go(hang(p)), p['F'], p['uv'], p['U'], PART['cap'], only(len(p['ref']), 'head'))
        d = hat(head, c, r, m.V)
        m.keep(~(m.V[:, 1] > c[1] + .62 * r)[m.F].any(1))
        d = hat(head, c, r, m.V)
        m.V -= m.N * (np.clip(d + .05 * r, 0, 9) * 0)[:, None]
        m.uv[:, 0] += 10  # these take their picture from the hair, the cap has none
        hair['cap'] = [hair['cap'], m]
    bag = None
    if h.child:
        cloth = Skin([wear])
        fn = lambda p: sack(h, cloth, J, p)
        V, N, F = solid(fn, J['chest'] + v3(-.15, -.24, -.26) * high, J['chest'] + v3(.15, .13, .13) * high, .005 * high, 3600)
        W = np.zeros((len(V), 16))
        a = np.clip((V[:, 1] - J['spine'][1]) / (J['chest'][1] - J['spine'][1]), 0, 1)
        W[:, 2], W[:, 1] = a, 1 - a
        bag = own(V, N, F, PART['bag'], W)
    return dict(h=h, J=J, c=c, r=r, body=body, wear=wear, shoe=shoe, eye=eye, extra=extra, hair=hair, bag=bag, suit=suit, shoes=shoes)


def scarf(h, head, c, r, J, p):
    f = head(p) - .055 * r
    # loose cloth around head, neck and shoulders
    g = ell(p, c + v3(0, .06 * r, -.12 * r), (.98 * r, 1.2 * r, 1.14 * r))
    g = smin(g, ell(p, c + v3(0, -.95 * r, -.05 * r), (.8 * r, .75 * r, .85 * r)), .35 * r)
    g = smin(g, ell(p, c + v3(0, -1.85 * r, -.02 * r), (1.62 * r, .62 * r, 1.02 * r)), .55 * r)
    g = smin(g, ell(p, c + v3(0, -2.2 * r, .55 * r), (.95 * r, .75 * r, .5 * r)), .4 * r)
    f = smin(np.where(p[..., 1] > c[1] - 2.9 * r, f, 9), g, .12 * r)
    f = smax(f, (c[1] - 2.55 * r - .35 * r * np.clip(p[..., 2] / r, -.4, 1) + .25 * r * (np.abs(p[..., 0]) / r) ** 2 * .3) - p[..., 1], .06 * r)
    f += folds(p, .9 * r, .022 * r, 2)
    # arms stay free
    f = smax(f, np.abs(p[..., 0]) - 1.72 * r, .1 * r)
    # the face looks out
    return smax(f, -ell(p, c + v3(0, -.22 * r, 1.02 * r), (.66 * r, .92 * r, .85 * r)), .07 * r)


def hat(head, c, r, p):
    f = smin(head(p) - .1 * r, ell(p, c + v3(0, .3 * r, -.12 * r), (.92 * r, .98 * r, 1.08 * r)), .1 * r)
    line = c[1] + .42 * r + .1 * (p[..., 2] - c[2])
    f = smax(f, line - p[..., 1], .03 * r)
    peak = ell(p, c + v3(0, .5 * r, 1.02 * r), (.74 * r, .3 * r, .85 * r))
    bend = c[1] + .5 * r - .22 * r * (p[..., 0] / r) ** 2 - .1 * (p[..., 2] - c[2])
    peak = smax(peak, np.abs(p[..., 1] - bend) - .028 * r, .02 * r)
    peak = smax(peak, c[2] + .5 * r - p[..., 2], .03 * r)
    f = smin(f, peak, .03 * r)
    button = ell(p, c + v3(0, 1.29 * r, -.12 * r), (.09 * r, .05 * r, .09 * r))
    seam = .012 * r * (1 - np.clip(np.abs(((np.arctan2(p[..., 0], p[..., 2] - c[2] + .12 * r) / 1.0472) % 1) - .5) * 14 - 6, 0, 1))
    return smin(f, button, .02 * r) - np.where(p[..., 1] > line + .1 * r, seam * .6, 0)


def sack(h, cloth, J, p):
    H = h.high
    z = np.linspace(-.22 * H, 0, 240)
    back = min(z[np.argmax(cloth(np.stack([np.full(240, x * H), np.full(240, J['chest'][1] + y * H), z], -1)) < .001)] for x in (0, .05) for y in (-.02, -.08, -.13))
    m = v3(0, J['chest'][1] - .075 * H, back - .05 * H)
    f = rbox(p, m, (.093 * H, .122 * H, .048 * H), .036 * H)
    f = smin(f, rbox(p, m + v3(0, -.045 * H, -.05 * H), (.069 * H, .056 * H, .022 * H), .018 * H), .006 * H)
    f = smin(f, rbox(p, m + v3(0, .055 * H, -.046 * H), (.074 * H, .026 * H, .013 * H), .012 * H), .005 * H)
    # zips, a handle
    f = f + .0016 * H * np.exp(-((np.abs(p[..., 1] - m[1] - .012 * H) / (.0022 * H)) ** 2)) * (p[..., 2] < m[2] - .02 * H)
    f = np.minimum(f, np.maximum(np.abs(length((p - m - v3(0, .122 * H, .025 * H)) * v3(1, 1, 0)) - .02 * H) - .004 * H, np.abs(p[..., 2] - m[2] - .025 * H) - .007 * H))
    on = np.abs(cloth(p) - .005 * H) - .0058 * H
    ch = J['chest']
    ty = max(J['Larm'][1] + .03 * H, ch[1] + .06 * H)
    for x in (-1, 1):
        way = np.array([v3(x * .05 * H, m[1] + .1 * H, m[2] + .035 * H), v3(x * .06 * H, ty, ch[2] - .02 * H), v3(x * .064 * H, ty - .02 * H, ch[2] + .05 * H), v3(x * .062 * H, ch[1] - .02 * H, ch[2] + .08 * H),
                        v3(x * .072 * H, ch[1] - .085 * H, ch[2] + .06 * H), v3(x * .092 * H, ch[1] - .125 * H, ch[2]), v3(x * .08 * H, m[1] - .075 * H, m[2] + .04 * H)])
        q = np.concatenate([way[:1], way, way[-1:]])
        line = []
        for i in range(len(way) - 1):
            a, b, c, d = q[i:i + 4]
            for t in np.arange(0, 1, .25):
                line.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        q = np.array(line + [way[-1]])
        for _ in range(16):
            d = cloth(q) - .005 * H
            e = np.eye(3) * .003 * H
            g = unit(np.stack([cloth(q + i) - cloth(q - i) for i in e], -1))
            keep = np.clip(np.minimum(np.arange(len(q)), np.arange(len(q))[::-1]) / 3., 0, 1)
            q = q - (d * keep * .7)[:, None] * g
        near = np.min([capsule(p, u, w, 0) for u, w in zip(q, q[1:])], 0)
        f = np.minimum(f, smax(on, near - .0185 * H, .003 * H))
        for u, w in list(zip(q, q[1:]))[:3] + list(zip(q, q[1:]))[-4:]:
            f = np.minimum(f, capsule(p, u, w, .0085 * H))
    return f


people = [make('girl', 'child', 'female', 1.34), make('boy', 'child', 'male', 1.34), make('woman', 'young', 'female', 1.64), make('man', 'young', 'male', 1.75)]

# ---- pictures
used = {}
for sex, files, who in (('f', ('young_asian_female/textures/young_lightskinned_female_diffuse3.png', 'young_caucasian_female/textures/young_lightskinned_female_diffuse.png'), (0, 2)),
                        ('m', ('young_asian_male/textures/young_lightskinned_male_diffuse3.png', 'young_caucasian_male/textures/young_lightskinned_male_diffuse.png'), (1, 3))):
    t = np.mean([lin(pic(f'{PX}/skins/{f}')[..., :3]) for f in files], 0)
    # only what can be seen of a dressed person is kept of the picture
    m = np.zeros(t.shape[:2], bool)
    for i in who:
        b = people[i]['body']
        m |= cover(b.uv, b.F, t.shape[0])
    big = lambda a: np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((1024, 1024), Image.LANCZOS)) for i in range(3)], -1)
    # the scalp is dark and would spoil the mean
    l = t @ [.2126, .7152, .0722]
    mean = np.median(t[m & (l > np.quantile(l[m], .45))], 0)
    a = bleed(np.concatenate([np.where(m[..., None], t, mean), m[..., None].astype(float)], -1), 12)[..., :3]
    save(ratio(big(a), mean), f'skin-{sex}', 90)
wear, relief = np.zeros((1024, 1024, 4)), np.zeros((1024, 1024, 3))
relief[:] = (.5, .5, 1)
for sex, n in (('male', 'male_casualsuit04'), ('female', 'female_casualsuit01')):
    d = f'{PX}/proxies/clothes/{n}/textures/{n}_'
    c, ao, nm = lin(pic(d + 'diffuse.png')[..., :3]), pic(d + 'ao.png')[..., :3].mean(-1), pic(d + 'normal.png')[..., :3]
    p = people[1 if sex == 'male' else 0]
    q = people[3 if sex == 'male' else 2]
    out = np.ones((512, 512, 4))
    lum = c @ [.2126, .7152, .0722]
    for part in ('shirt', 'trousers'):
        m = np.zeros((512, 512), bool)
        for w in (p['wear'], q['wear']):
            m |= cover(w.uv, w.F[w.part[w.F[:, 0]] == PART[part]], 512)
        g = lum if part == 'trousers' else np.ones_like(lum)  # a shirt gets its folds only: no print, no stripes
        g = g / np.median(g[m]) * np.clip(ao / np.median(ao[m]), .35, 1.4)
        out[m, :3] = np.sqrt(np.clip(g[m], 0, 2) / 2)[:, None]
    paint(wear, QUAD[sex], out)
    paint(relief, QUAD[sex], np.concatenate([nm[..., :2], np.clip(ao / np.median(ao), 0, 1)[..., None]], -1))
# children: shoes02, grown-ups: shoes01, side by side
sh = np.ones((512, 512, 4))
for i, n in enumerate(('shoes02', 'shoes01')):
    c = pic(f'{PX}/proxies/clothes/{n}/textures/{n}_diffuse.png')
    s = np.asarray(Image.fromarray((c[..., :3] * 255).astype(np.uint8)).resize((256, 512), Image.LANCZOS), float) / 255
    l = lin(s)
    sh[:, i * 256:(i + 1) * 256, :3] = ratio(l, np.median(l[l.sum(-1) > .02], 0).mean())
    f = f'{PX}/proxies/clothes/{n}/textures/{n}_normal.png'
    if os.path.exists(f):
        nm = np.asarray(Image.open(f).convert('RGB').resize((256, 512), Image.LANCZOS), float) / 255
        rel = np.concatenate([nm[..., :2], np.ones((512, 256, 1))], -1)
        relief[512:, i * 256:(i + 1) * 256] = rel
paint(wear, QUAD['shoes'], sh)
fc = np.zeros((512, 512, 4))
small = lambda path, w, h: np.asarray(Image.open(path).convert('RGBA').resize((w, h), Image.LANCZOS), float) / 255
eyes = small(f'{PX}/proxies/eyes/HighPolyEyes/textures/brown_eye.png', 256, 256)
fc[:256, :256] = np.concatenate([np.sqrt(lin(eyes[..., :3])), np.ones((256, 256, 1))], -1)
for i, (kind, n) in enumerate((('eyebrows', 'eyebrow006'), ('eyebrows', 'eyebrow001'), ('eyelashes', 'eyelashes02'))):
    f = [x for x in glob.glob(f'{PX}/proxies/{kind}/{n}/textures/*.png') if 'thumb' not in x and 'normal' not in x][0]
    b = bleed(small(f, 256, 256))
    b[..., :3] = np.sqrt(np.clip(lin(b[..., :3]), 0, 1))
    x, y = ((256, 0), (0, 256), (256, 256))[i]
    fc[y:y + 256, x:x + 256] = b
paint(wear, QUAD['face'], fc)
FACEQ = dict(eye=(0, 1), browf=(1, 1), browm=(0, 0), lash=(1, 0))
save(wear, 'wear', 90)
save(relief, 'relief', 92)
hairs = np.zeros((1024, 1024, 4))
for st, n in dict(short='short02', pony='ponytail01', bob='bob02', curls='afro01').items():
    f = [x for x in glob.glob(f'{PX}/proxies/hair/{n}/textures/*diffuse.png')][0]
    a = pic(f)
    # the small writing at the edge of some pictures is not hair
    a[-14:, 380:, 3] = 0
    a[:10, 380:, 3] = 0
    a[-14:, :60, 3] = 0
    if n == 'afro01':
        a[:10, :120, 3] = 0
    a = bleed(a)
    l = lin(a[..., :3]) @ [.2126, .7152, .0722]
    g = np.sqrt(np.clip(l / np.median(l[a[..., 3] > .5]), 0, 2) / 2)
    paint(hairs, HAIRQ[st], np.concatenate([np.repeat(g[..., None], 3, -1), a[..., 3:]], -1))
save(hairs, 'hair', 86)

# ---- shapes: every person has one list of corners and three lists of faces for every way to look
info, blob = [], b''
FIT = dict(core=(9000, 2900, 760), hair=(3000, 850, 240), bag=(1100, 380, 120))
FMT = [('p', '<i2', 3), ('m', 'u1'), ('w', 'u1'), ('n', 'i1', 3), ('a', 'u1'), ('b', 'u1'), ('x', 'u1'), ('uv', '<u2', 2), ('blink', 'i1', 3), ('smile', 'i1', 3), ('open', 'i1', 3), ('y', 'u1')]
STEP = .00025  # metres in one step of a moving face
for P in people:
    h, sex = P['h'], 'female' if P['h'].girl else 'male'
    P['wear'].uv = place(P['wear'].uv, QUAD[sex])
    P['shoe'].uv = place(np.clip(P['shoe'].uv, .002, .998) * [.5, 1] + [0 if h.child else .5, 0], QUAD['shoes'])
    fq = lambda uv, q: place(np.clip(place(uv, q), 0, 1), QUAD['face'])
    P['eye'].uv = fq(P['eye'].uv, FACEQ['eye'])
    for kind, m in P['extra']:
        m.uv = fq(m.uv, FACEQ['lash' if kind == 'eyelashes' else ('browf' if h.girl else 'browm')])
    for st, m in P['hair'].items():
        for x in (m if isinstance(m, list) else [m]):
            if st in HAIRQ:
                x.uv = place(x.uv, HAIRQ[st])
            elif st == 'cap' and x.uv[:, 0].max() > 5:
                x.uv = place(x.uv - [10, 0], HAIRQ['short'])
    corners, count, lists = [], 0, {}

    def put(m, sizes):
        global blob
        nonlocal_ = [simpler(m, n) for n in sizes]
        used, inv = np.unique(np.concatenate([a.ravel() for a in nonlocal_] + [np.zeros(0, int)]), return_inverse=True)
        q = np.zeros(len(used), dtype=FMT)
        q['p'], q['m'] = np.round(m.V[used] * 10000), m.part[used]
        W = m.W[used]
        two = np.argsort(-W, 1)[:, :2]
        a, b = np.take_along_axis(W, two, 1).T
        q['w'], q['a'], q['b'] = np.round(a / np.maximum(a + b, 1e-9) * 255), two[:, 0], two[:, 1]
        q['n'] = np.round(m.N[used] * 127)
        q['uv'] = np.round(np.clip(m.uv[used], 0, 1) * 65535)
        for n in ('blink', 'smile', 'open'):
            q[n] = np.clip(np.round(m.morph[n][used] / STEP), -127, 127)
        out, o = [], 0
        for f in nonlocal_:
            out.append(inv[o:o + f.size].reshape(-1, 3))
            o += f.size
        return q, out

    def group(meshes, sizes):
        """splits a number of triangles between meshes, by how many they have"""
        global count
        res = [[], [], []]
        total = sum(len(m.F) * g for m, g in meshes)
        for m, g in meshes:
            share = [max(8, int(n * len(m.F) * g / total)) for n in sizes]
            q, fs = put(m, share)
            for i in range(3):
                res[i].append(fs[i] + count)
            corners.append(q)
            count += len(q)
        return [np.concatenate(r) for r in res]

    lists['core'] = group([(P['body'], 1.25), (P['wear'], .9), (P['shoe'], .45), (P['eye'], .4)] + [(m, 1.2) for _, m in P['extra']], FIT['core'])
    for st, m in P['hair'].items():
        lists[st] = group([(x, 1) for x in (m if isinstance(m, list) else [m])], FIT['hair'])
    if P['bag']:
        lists['bag'] = group([(P['bag'], 1)], FIT['bag'])
    q = np.concatenate(corners)
    assert len(q) < 65536
    at = len(blob)
    blob += q.tobytes()
    blob += b'\0' * (-len(blob) % 4)
    faces = {}
    for n, l in lists.items():
        faces[n] = []
        for f in l:
            faces[n].append([len(blob), int(f.size)])
            blob += f.astype('<u2').tobytes()
            blob += b'\0' * (-len(blob) % 4)
    info.append(dict(name=h.name, high=h.high, joints=[[round(float(x), 4) for x in P['J'][b]] for b in ORDER], head=[round(float(x), 4) for x in P['c']], r=round(P['r'], 4), at=at, corners=len(q), faces=faces))
    print(h.name, len(q), {n: [a[1] // 3 for a in l] for n, l in faces.items()})
top = json.dumps(info, separators=(',', ':')).encode()
top += b' ' * (-len(top) % 4)
open(f'{OUT}/people/shapes.bin', 'wb').write(struct.pack('<I', len(top)) + top + blob)
print(round(os.path.getsize(f'{OUT}/people/shapes.bin') / 1e6, 2), 'MB')
