"""Models the people of the city: a girl, a boy, a woman and a man, from round shapes that melt into each other
(signed distance fields), with bones and clothes. Needs numpy, scikit-image and fast-simplification.
    python3 tools/city/people.py   ->   public/city/people.bin"""
import json, os, struct
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/city/people.bin')
PART = dict(skin=0, shirt=1, trousers=2, shoe=3, sole=4, eye=5, bag=6, short=10, pony=11, bob=12, scarf=13, cap=14, curls=15)
v = lambda *a: np.array(a, float)
length = lambda p: np.sqrt((p * p).sum(-1))


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


smax = lambda a, b, k: -smin(-a, -b, k)


def ell(p, c, r):
    q = p - c
    r = v(*r)
    a, b = length(q / r), length(q / (r * r))
    return np.where(b < 1e-9, -r.min(), a * (a - 1) / np.maximum(b, 1e-9))


def cap(p, a, b, ra, rb=None, flat=None):
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    d = p - a - t[..., None] * ab
    if flat is not None:
        d = d / v(*flat)
    return length(d) - (ra + (rb - ra) * t)


def rbox(p, c, s, r):
    q = np.abs(p - c) - v(*s) + r
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r


def folds(p, size, amp, seed=0):
    a = p * (6.28 / size)
    return amp * (np.sin(a[..., 0] * 1.1 + a[..., 1] * .8 + seed) * np.sin(a[..., 1] * 1.3 - a[..., 2] * .7 + 1.7 * seed) + .5 * np.sin(a[..., 1] * 2.6 + a[..., 0] * 1.9 + seed * 3.1))


class Person:
    def __init__(s, name, H, child, girl):
        s.name, s.H, s.child, s.girl = name, H, child, girl
        h = H
        s.hh = .205 if child else .222  # half of this is about the radius of the head
        hip, knee, ank = (.485, .265, .052) if child else (.51, .283, .05)
        sh = .795 if child else .828
        s.sw = (.097 if child else (.094 if girl else .108)) * h
        s.hw = (.052 if child else (.056 if girl else .052)) * h
        head_y = h - s.hh * .62
        a = np.radians(24)
        d = v(np.sin(a), -np.cos(a), 0)
        ua, fa = .158 * h, .14 * h
        J = dict(hips=v(0, (hip + .02) * h, 0), spine=v(0, (hip + .1) * h, -.004 * h), chest=v(0, (hip + .19) * h, -.006 * h), head=v(0, sh * h + .028 * h, -.004 * h))
        for n, x in (('L', 1), ('R', -1)):
            S = v(x * s.sw, sh * h - .012 * h, -.006 * h)
            E = S + d * v(x, 1, 1) * ua
            W = E + d * v(x, 1, 1) * fa + v(0, 0, .012 * h)
            J[n + 'arm'], J[n + 'fore'], J[n + 'hand'] = S, E, W
            J[n + 'thigh'], J[n + 'shin'], J[n + 'foot'] = v(x * s.hw, hip * h, 0), v(x * s.hw * 1.05, knee * h, .004 * h), v(x * s.hw * 1.08, ank * h, -.008 * h)
        s.J = J
        s.order = ['hips', 'spine', 'chest', 'head', 'Larm', 'Lfore', 'Lhand', 'Rarm', 'Rfore', 'Rhand', 'Lthigh', 'Lshin', 'Lfoot', 'Rthigh', 'Rshin', 'Rfoot']
        s.hc = v(0, head_y, .012 * h)
        s.d = d

    # ---- shapes ----
    def head(s, p):
        c, r = s.hc, s.hh / 2
        k = r * .28
        q = p.copy()
        f = ell(q, c + v(0, .14 * r, -.12 * r), (.78 * r, .86 * r, .92 * r))
        f = smin(f, ell(q, c + v(0, -.36 * r, .13 * r), (.6 * r, .62 * r, .66 * r)), k)
        f = smin(f, ell(q, c + v(0, -.76 * r, .33 * r), (.28 * r, .2 * r, .27 * r)), k * .9)
        for x in (-1, 1):
            f = smin(f, ell(q, c + v(x * .37 * r, -.27 * r, .47 * r), (.27 * r, .24 * r, .22 * r)), k * .8)
            f = smax(f, -ell(q, c + v(x * .31 * r, .02 * r, .86 * r), (.2 * r, .15 * r, .16 * r)), k * .55)
            f = smin(f, ell(q, c + v(x * .31 * r, .2 * r, .66 * r), (.22 * r, .07 * r, .12 * r)), k * .5)
            e = ell(q, c + v(x * .8 * r, -.08 * r, -.1 * r), (.08 * r, .22 * r, .14 * r))
            e = smax(e, -ell(q, c + v(x * .88 * r, -.05 * r, -.03 * r), (.05 * r, .13 * r, .075 * r)), .03 * r)
            f = smin(f, e, .05 * r)
        # nose, lips, chin
        f = smin(f, cap(q, c + v(0, -.02 * r, .77 * r), c + v(0, -.25 * r, .89 * r), .05 * r, .085 * r), .1 * r)
        for x in (-1, 1):
            f = smin(f, ell(q, c + v(x * .075 * r, -.27 * r, .84 * r), (.055 * r, .05 * r, .06 * r)), .05 * r)
        f = smin(f, ell(q, c + v(0, -.475 * r, .735 * r), (.2 * r, .045 * r, .08 * r)), .055 * r)
        f = smin(f, ell(q, c + v(0, -.56 * r, .715 * r), (.16 * r, .05 * r, .08 * r)), .055 * r)
        mouth = cap(q, c + v(-.21 * r, -.49 * r, .72 * r), c + v(.21 * r, -.49 * r, .72 * r), .006 * r)
        curve = q.copy()
        curve[..., 1] -= (np.abs(q[..., 0] - c[0]) / (.21 * r)) ** 2 * .05 * r
        f = smax(f, -(ell(curve, c + v(0, -.517 * r, .83 * r), (.23 * r, .016 * r, .14 * r))), .02 * r)
        neck = cap(q, s.J['chest'] + v(0, .07 * s.H, -.004 * s.H), c + v(0, -.45 * r, -.18 * r), .25 * s.hh, .225 * s.hh)
        return smin(f, neck, .16 * r)

    def eyes(s, p):
        c, r = s.hc, s.hh / 2
        return np.minimum(*[length(p - (c + v(x * .315 * r, .01 * r, .645 * r))) - .158 * r for x in (-1, 1)])

    def arm(s, p, n):
        J, h = s.J, s.H
        thin = .82 if s.child else (.86 if s.girl else 1)
        f = cap(p, J[n + 'arm'], J[n + 'fore'], .031 * h * thin, .024 * h * thin)
        f = smin(f, cap(p, J[n + 'fore'], J[n + 'hand'], .0255 * h * thin, .0165 * h * thin), .012 * h)
        return f

    def hand(s, p, n):
        J, h, x = s.J, s.H, (1 if n == 'L' else -1)
        d = s.d * v(x, 1, 1)
        w, side, fwd = J[n + 'hand'], v(np.cos(np.radians(24)) * x, np.sin(np.radians(24)), 0), v(0, 0, 1)
        k = h * (.105 if s.child else .1)
        P = lambda a, b, c: w + d * a * k + fwd * b * k - side * c * k
        f = cap(p, P(.02, 0, 0), P(.16, 0, 0), .155 * k, .17 * k)
        palm = np.minimum(cap(p, P(.2, .13, 0), P(.44, .16, .02), .105 * k), cap(p, P(.2, -.1, 0), P(.42, -.15, .02), .105 * k))
        palm = smin(palm, cap(p, P(.2, 0, 0), P(.44, 0, .01), .115 * k), .08 * k)
        f = smin(f, palm, .1 * k)
        for b, l, c in ((.2, .37, .03), (.07, .42, .03), (-.065, .39, .035), (-.19, .3, .045)):
            a0, a1, a2 = P(.44, b, .02), P(.44 + l * .5, b * 1.08, .02 + c * 1.2), P(.44 + l, b * 1.05, .02 + c * 4)
            f = smin(f, np.minimum(cap(p, a0, a1, .062 * k, .058 * k), cap(p, a1, a2, .058 * k, .048 * k)), .035 * k)
        f = smin(f, np.minimum(cap(p, P(.14, .17, .03), P(.36, .34, .1), .08 * k, .07 * k), cap(p, P(.36, .34, .1), P(.54, .38, .14), .067 * k, .055 * k)), .06 * k)
        return f

    def torso(s, p, fat):
        J, h = s.J, s.H
        c = s.child
        f = ell(p, J['chest'] + v(0, .012 * h, .002 * h), ((.088 if c else .098 if s.girl else .113) * h + fat, .1 * h, (.062 if c else .066) * h + fat))
        f = smin(f, ell(p, J['spine'] + v(0, .0, .004 * h), ((.078 if c else .075 if s.girl else .094) * h + fat, .1 * h, (.06 if c else .058) * h + fat)), .05 * h)
        f = smin(f, ell(p, J['hips'] + v(0, -.005 * h, -.004 * h), ((.083 if c else .096 if s.girl else .092) * h + fat, .068 * h, (.063 if c else .067) * h + fat)), .05 * h)
        f = smin(f, cap(p, J['Larm'] + v(-.012 * h, .004 * h, 0), J['Rarm'] + v(.012 * h, .004 * h, 0), .025 * h + fat), .04 * h)
        if s.girl and not c:
            for x in (-1, 1):
                f = smin(f, ell(p, J['chest'] + v(x * .043 * h, .004 * h, .045 * h), (.042 * h + fat, .042 * h, .036 * h + fat)), .035 * h)
        return f

    def shirt(s, p):
        J, h = s.J, s.H
        f = s.torso(p, .007 * h)
        for n in 'LR':
            a, b = J[n + 'arm'], J[n + 'arm'] + (J[n + 'fore'] - J[n + 'arm']) * (.62 if s.girl else .7)
            f = smin(f, cap(p, a, b, .0345 * h * (.94 if s.child else 1), .036 * h * (.95 if s.child else 1.02)), .022 * h)
        # it hangs loose over the trousers
        f = smin(f, ell(p, J['hips'] + v(0, -.035 * h, -.002 * h), ((.119 if s.child else .128 if s.girl else .121) * h, .085 * h, (.083 if s.child else .088) * h)), .04 * h)
        f += folds(p, .15 * h, .0024 * h, 1)
        # round neck, hem a little below the hips
        f = smax(f, -ell(p, J['head'] + v(0, .006 * h, .012 * h), (.05 * h, .034 * h, .056 * h)), .006 * h)
        hem = J['hips'][1] - (.075 if s.girl else .055) * h
        f = smax(f, hem + .006 * h * np.sin(p[..., 0] * 40 / h) - p[..., 1], .008 * h)
        for n in 'LR':
            a, e = J[n + 'arm'], J[n + 'fore']
            d = (e - a) / np.linalg.norm(e - a)
            cut = (p - a) @ d - np.linalg.norm(e - a) * (.55 if s.girl else .66)
            side = p[..., 0] * (1 if n == 'L' else -1)
            # only the sleeve is cut, not the side of the body below it
            sleeve = cap(p, a, e + (e - a) * .8, .062 * h)
            f = np.where((side > s.sw * .8) & (sleeve < 0), smax(f, cut, .006 * h), f)
        return f

    def trousers(s, p):
        J, h = s.J, s.H
        f = ell(p, J['hips'] + v(0, -.006 * h, -.004 * h), ((.08 if s.child else .09 if s.girl else .088) * h, .058 * h, .062 * h))
        for n in 'LR':
            a, k, b = J[n + 'thigh'], J[n + 'shin'], J[n + 'foot']
            wide = 1.02 if s.child else .98
            f = smin(f, cap(p, a - v(0, .02 * h, 0), k, .049 * h * wide, .042 * h * wide), .018 * h)
            f = smin(f, cap(p, k, b + v(0, .006 * h, 0), .041 * h * wide, .034 * h * wide), .02 * h)
        f += folds(p, .12 * h, .0022 * h, 4) * np.clip((J['Lshin'][1] + .14 * h - p[..., 1]) / (.1 * h), .35, 1)
        low = J['Lshin'][1] - .012 * h if s.child else J['Lfoot'][1] + .004 * h
        return smax(f, low - p[..., 1], .008 * h)

    def leg(s, p):  # the skin below short trousers
        J, h = s.J, s.H
        f = np.full(p.shape[:-1], 9.)
        for n in 'LR':
            k, b = J[n + 'shin'], J[n + 'foot']
            g = cap(p, k + v(0, .03 * h, 0), b, .031 * h, .02 * h)
            g = smin(g, ell(p, k + (b - k) * .3 + v(0, 0, -.012 * h), (.028 * h, .06 * h, .026 * h)), .02 * h)
            f = np.minimum(f, g)
        return f

    def shoe(s, p, sole):
        J, h = s.J, s.H
        f = np.full(p.shape[:-1], 9.)
        for n, x in (('L', 1), ('R', -1)):
            a = J[n + 'foot']
            c = v(a[0] + x * .004 * h, 0, a[2])
            if sole:
                g = cap(p, c + v(0, .011 * h, -.03 * h), c + v(x * .008 * h, .011 * h, .075 * h), .036 * h, .037 * h, (1, .42, 1))
                g = smax(g, -p[..., 1] + .001 * h, .003 * h)
                g = smax(g, p[..., 1] - .017 * h, .004 * h)
            else:
                g = cap(p, c + v(0, .026 * h, -.028 * h), c + v(x * .008 * h, .02 * h, .074 * h), .033 * h, .031 * h, (1, .92, 1))
                g = smin(g, cap(p, c + v(0, .03 * h, -.02 * h), c + v(0, .062 * h, -.01 * h), .03 * h, .028 * h), .02 * h)
                g = smin(g, cap(p, c + v(0, .05 * h, .008 * h), c + v(x * .005 * h, .034 * h, .05 * h), .02 * h, .022 * h), .02 * h)
                g = smax(g, .013 * h - p[..., 1], .003 * h)
                g = smax(g, p[..., 1] - .068 * h, .006 * h)
            f = np.minimum(f, g)
        return f

    def hair(s, p, style):
        c, r = s.hc, s.hh / 2
        base = ell(p, c + v(0, .17 * r, -.16 * r), (.88 * r, .93 * r, 1. * r))
        strand = .018 * r * (np.sin(np.arctan2(p[..., 0], p[..., 2] - c[2] + .16 * r) * 34 + p[..., 1] * 60 / r * .1) + .6 * np.sin(np.arctan2(p[..., 0], p[..., 2] - c[2]) * 61 + 1.3))
        # the face stays free
        face = ell(p, c + v(0, -.42 * r, .98 * r), (.72 * r, .98 * r, .75 * r))
        if style == 'scarf':
            f = ell(p, c + v(0, .1 * r, -.12 * r), (.95 * r, 1.0 * r, 1.05 * r))
            f = smin(f, ell(p, c + v(0, -.7 * r, .02 * r), (.82 * r, .7 * r, .85 * r)), .3 * r)
            f = smin(f, ell(p, c + v(0, -1.35 * r, .06 * r), (1.25 * r, .55 * r, .95 * r)), .4 * r)
            f = smin(f, ell(p, c + v(0, -1.75 * r, .55 * r), (.75 * r, .6 * r, .35 * r)), .35 * r) + folds(p, .8 * r, .02 * r, 2)
            return smax(f, -ell(p, c + v(0, -.2 * r, .95 * r), (.6 * r, .8 * r, .7 * r)), .08 * r)
        if style == 'cap':
            f = smax(ell(p, c + v(0, .2 * r, -.14 * r), (.9 * r, .92 * r, 1.0 * r)), c[1] + .3 * r - p[..., 1], .04 * r)
            peak = smax(ell(p, c + v(0, .3 * r, .9 * r), (.66 * r, .1 * r, .75 * r)), c[2] + .45 * r - p[..., 2], .05 * r)
            f = smin(f, peak, .05 * r)
            back = smax(smax(base, p[..., 1] - c[1] - .32 * r, .03 * r), p[..., 2] - c[2] - .12 * r, .1 * r)
            back = smax(back, c[1] - .5 * r - p[..., 1], .1 * r)
            return np.minimum(f, back)
        f = base + strand
        fringe = ell(p, c + v(.14 * r, .62 * r, .55 * r), (.72 * r, .3 * r, .42 * r)) + strand
        f = smin(f, fringe, .12 * r)
        f = smax(f, -face, .1 * r)
        low = dict(short=-.52, pony=-.45, bob=-.85, curls=-.55)[style]
        if style == 'bob':
            for x in (-1, 1):
                f = smin(f, cap(p, c + v(x * .72 * r, .1 * r, -.05 * r), c + v(x * .74 * r, -.62 * r, .04 * r), .26 * r, .22 * r) + strand, .15 * r)
            f = smin(f, ell(p, c + v(0, -.35 * r, -.5 * r), (.82 * r, .72 * r, .56 * r)) + strand, .2 * r)
            f = smax(f, -ell(p, c + v(0, -.35 * r, 1.0 * r), (.6 * r, 1. * r, .75 * r)), .08 * r)
        if style == 'curls':
            a = p * (6.28 / (.36 * r))
            f = ell(p, c + v(0, .25 * r, -.16 * r), (1.02 * r, 1.0 * r, 1.08 * r)) + .055 * r * np.sin(a[..., 0]) * np.sin(a[..., 1] + 1) * np.sin(a[..., 2])
            f = smax(f, -face, .12 * r)
        f = smax(f, c[1] + low * r - p[..., 1] - np.clip((p[..., 2] - c[2]) / r, -.2, .6) * .75 * r * (0 if style == 'bob' else 1), .1 * r)
        if style == 'short':
            f = smax(f, (np.abs(p[..., 0]) - .86 * r), .05 * r)
        if style == 'pony':
            t = c + v(0, .38 * r, -1.02 * r)
            tail = np.minimum(cap(p, t, t + v(0, -.35 * r, -.34 * r), .15 * r, .25 * r), cap(p, t + v(0, -.35 * r, -.34 * r), t + v(0, -1.35 * r, -.28 * r), .25 * r, .08 * r))
            f = smin(f, tail + .03 * r * np.sin(p[..., 0] * 90 / r * .3), .06 * r)
        return f

    def bag(s, p):
        J, h = s.J, s.H
        # the bag touches the back
        z = np.linspace(-.2 * h, 0, 200)
        back = min(z[np.argmax(s.shirt(np.stack([np.full(200, x * h), np.full(200, J['chest'][1] + y * h), z], -1)) < 0)] for x in (0, .05) for y in (.03, -.03, -.08))
        m = v(0, J['chest'][1] - .03 * h, back - .046 * h)
        f = rbox(p, m, (.09 * h, .115 * h, .045 * h), .035 * h)
        f = smin(f, rbox(p, m + v(0, -.045 * h, -.045 * h), (.065 * h, .055 * h, .022 * h), .02 * h), .008 * h)
        # the straps lie on the shirt: over the shoulder, down the chest and back under the arm
        on = np.abs(s.shirt(p) - .0045 * h) - .0055 * h
        for x in (-1, 1):
            way = np.array([v(x * .05 * h, m[1] + .09 * h, m[2] + .03 * h), v(x * .062 * h, J['chest'][1] + .094 * h, J['chest'][2] - .012 * h),
                            v(x * .064 * h, J['chest'][1] + .07 * h, J['chest'][2] + .052 * h), v(x * .06 * h, J['chest'][1] + .015 * h, J['chest'][2] + .072 * h),
                            v(x * .07 * h, J['chest'][1] - .04 * h, J['chest'][2] + .058 * h), v(x * .092 * h, J['chest'][1] - .075 * h, J['chest'][2]),
                            v(x * .08 * h, m[1] - .07 * h, m[2] + .04 * h)])
            q = np.concatenate([way[:1], way, way[-1:]])
            line = []
            for k in range(len(way) - 1):
                a, b, c, d = q[k:k + 4]
                for t in np.arange(0, 1, .25):
                    line.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
            line.append(way[-1])
            # each point of it goes to the nearest place on the shirt
            q = np.array(line)
            for _ in range(12):
                d = s.shirt(q) - .0045 * h
                e = np.eye(3) * .002 * h
                g = np.stack([s.shirt(q + k) - s.shirt(q - k) for k in e], -1)
                q = q - (d / np.maximum(length(g), 1e-9))[:, None] * g * .8
            keep = np.clip(np.minimum(np.arange(len(q)), np.arange(len(q))[::-1]) / 3., 0, 1)[:, None]
            line = list(np.array(line) * (1 - keep) + q * keep)
            near = np.min([cap(p, u, w, 0) for u, w in zip(line, line[1:])], 0)
            f = np.minimum(f, smax(on, near - .019 * h, .004 * h))
            # and is sewn to the bag at both ends
            for u, w in list(zip(line, line[1:]))[:4] + list(zip(line, line[1:]))[-4:]:
                f = np.minimum(f, cap(p, u, w, .0105 * h, None, (1.4, 1, 1)))
        return f


def mesh(fn, lo, hi, step, target):
    n = np.ceil((hi - lo) / step).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1)
    f = np.concatenate([fn(x) for x in np.array_split(g, max(1, n[0] // 24))])
    V, F, _, _ = marching_cubes(f, 0, spacing=(step,) * 3)
    V = V + lo
    if len(F) > target:
        V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_count=target, agg=5)
    # directions come from the shape itself, so they stay smooth
    V = V.astype(float)
    e = step * .8
    N = np.stack([fn(V + np.eye(3)[i] * e) - fn(V - np.eye(3)[i] * e) for i in range(3)], -1)
    N /= np.maximum(length(N)[:, None], 1e-9)
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    if (np.cross(b - a, c - a) * N[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    return V, N, F


def weights(s, V, allowed):
    J, h = s.J, s.H
    end = {}
    for n in 'LR':
        end[n + 'arm'], end[n + 'fore'] = J[n + 'fore'], J[n + 'hand']
        end[n + 'hand'] = J[n + 'hand'] + (J[n + 'hand'] - J[n + 'fore']) * .5
        end[n + 'thigh'], end[n + 'shin'], end[n + 'foot'] = J[n + 'shin'], J[n + 'foot'], J[n + 'foot'] + v(0, -.02 * h, .07 * h)
    end.update(hips=J['spine'], spine=J['chest'], chest=J['head'], head=s.hc)
    D = np.full((len(V), 16), 1e9)
    for i, b in enumerate(s.order):
        if b not in allowed:
            continue
        a, e = J[b], end[b]
        ab = e - a
        t = np.clip((V - a) @ ab / (ab @ ab), 0, 1)
        r = dict(hips=.075, spine=.075, chest=.085, head=.07).get(b, .035 if 'arm' in b or 'fore' in b else .05) * h
        D[:, i] = np.maximum(length(V - a - t[:, None] * ab) / r, .12)
        if b[0] in 'LR':  # nothing on the left follows the right
            D[:, i] += np.where(V[:, 0] * (1 if b[0] == 'L' else -1) < -.004 * h, 9, 0)
    w = D ** -5.
    two = np.argsort(-w, 1)[:, :2]
    a, b = np.take_along_axis(w, two, 1).T
    return two, a / (a + b)


def build(s, k):
    H, J, c, r = s.H, s.J, s.hc, s.hh / 2
    lo, hi = v(-.42 * H, -.01, -.24 * H), v(.42 * H, H * 1.06, .24 * H)
    out = []
    arms, legs, core = [n + b for n in 'LR' for b in ('arm', 'fore', 'hand')], [n + b for n in 'LR' for b in ('thigh', 'shin', 'foot')], ['hips', 'spine', 'chest']

    def add(part, fn, a, b, step, target, allowed):
        V, N, F = mesh(fn, a, b, step, int(target * k))
        B, W = weights(s, V, allowed)
        out.append((PART[part], V, N, F, B, W))

    t = .02 * H
    headbox = (c - v(1.1 * r, 1.75 * r, 1.15 * r), c + v(1.1 * r, 1.05 * r, 1.12 * r))
    fine = r / 26
    add('skin', s.head, *headbox, fine, 2600, ['head', 'chest'])
    add('eye', s.eyes, c + v(-.6 * r, -.25 * r, .4 * r), c + v(.6 * r, .27 * r, .9 * r), r / 30, 260, ['head'])
    for n in 'LR':
        x = 1 if n == 'L' else -1
        P = np.array([J[n + 'arm'], J[n + 'fore'], J[n + 'hand']])
        add('skin', lambda p: s.arm(p, n), P.min(0) - .05 * H, P.max(0) + .05 * H, .0055 * H, 420, [n + 'arm', n + 'fore', n + 'hand'])
        w = J[n + 'hand']
        add('skin', lambda p: s.hand(p, n), w - v(.07, .125, .06) * H, w + v(.07, .03, .07) * H, .0021 * H, 700, [n + 'hand', n + 'fore'])
    add('shirt', s.shirt, v(-.3 * H, J['hips'][1] - .12 * H, -.16 * H), v(.3 * H, J['head'][1] + .05 * H, .16 * H), .006 * H, 1700, core + ['Larm', 'Rarm'])
    add('trousers', s.trousers, v(-.2 * H, 0, -.14 * H), v(.2 * H, J['hips'][1] + .1 * H, .14 * H), .006 * H, 1300, ['hips'] + [n + b for n in 'LR' for b in ('thigh', 'shin')])
    if s.child:
        add('skin', s.leg, v(-.13 * H, .02 * H, -.08 * H), v(.13 * H, J['Lshin'][1] + .08 * H, .08 * H), .005 * H, 500, [n + b for n in 'LR' for b in ('shin', 'foot')])
    for part, sole in (('shoe', False), ('sole', True)):
        add(part, lambda p: s.shoe(p, sole), v(-.13 * H, -.01 * H, -.1 * H), v(.13 * H, .1 * H, .14 * H), .0035 * H, 520 if not sole else 240, ['Lfoot', 'Rfoot'] if sole else ['Lfoot', 'Rfoot', 'Lshin', 'Rshin'])
    styles = ['pony', 'bob', 'scarf', 'curls'] if s.girl else ['short', 'curls', 'cap']
    for st in styles:
        big = (c - v(1.6 * r, 2.5 * r, 1.75 * r), c + v(1.6 * r, 1.4 * r, 1.75 * r))
        add(st, lambda p: s.hair(p, st), *big, r / 19, 1150, ['head', 'chest'] if st == 'scarf' else ['head'])
    if s.child:
        add('bag', s.bag, J['chest'] + v(-.14, -.2, -.24) * H, J['chest'] + v(.14, .14, .13) * H, .0055 * H, 900, ['chest', 'spine'])
    return out


people = [Person('girl', 1.34, True, True), Person('boy', 1.34, True, False), Person('woman', 1.64, False, True), Person('man', 1.75, False, False)]
info, blob = [], b''
for s in people:
    levels = []
    for k in (1, .2):
        P, N, I, base = [], [], [], 0
        for part, V, nrm, F, B, W in build(s, k):
            q = np.zeros(len(V), dtype=[('p', '<i2', 3), ('m', 'u1'), ('w', 'u1'), ('n', 'i1', 3), ('a', 'u1'), ('b', 'u1'), ('x', 'u1', 3)])
            q['p'], q['m'], q['w'] = np.round(V * 10000), part, np.round(W * 255)
            q['n'], q['a'], q['b'] = np.round(nrm * 127), B[:, 0], B[:, 1]
            P.append(q)
            I.append(F + base)
            base += len(V)
        q, ix = np.concatenate(P), np.concatenate(I).astype('<u2')
        assert base < 65536
        levels.append(dict(at=len(blob), corners=base, faces=len(ix)))
        blob += q.tobytes() + ix.tobytes()
        blob += b'\0' * (-len(blob) % 4)
    info.append(dict(name=s.name, high=s.H, joints=[[round(float(x), 4) for x in s.J[b]] for b in s.order], head=[round(float(x), 4) for x in s.hc], r=s.hh / 2, levels=levels))
    print(s.name, [(l['corners'], l['faces']) for l in levels])
top = json.dumps(info, separators=(',', ':')).encode()
top += b' ' * (-len(top) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(struct.pack('<I', len(top)) + top + blob)
print(round(os.path.getsize(OUT) / 1e6, 2), 'MB')
