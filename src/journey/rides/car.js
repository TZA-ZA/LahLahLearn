import { TAU } from '../core/helpers.js';
import { S } from '../core/save.js';
import { ENVMAP } from './car-parts.js';
import { GFX } from '../scene/magic.js';
import { STAR_GEO, T, add, blobTex, canvasTex, shadowed, std } from '../three/core.js';

let plateTex;

/* ===== Cars: smooth bodies made from cross-sections along the length (rounded, narrower towards the roof),
   with real wheel arches, a glass cabin with painted roof and pillars, shaped lamps, and an interior.
   Each model has its own proportions: a low coupe, a tall hatchback, a lifted 4x4 pickup, an ice-cream van and an open-wheel racer. ===== */
function kAt(keys, z) {
  let k = 0;
  while (k < keys.length - 2 && keys[k + 1][0] < z) k++;
  const A = keys[Math.max(0, k - 1)],
    B = keys[k],
    C = keys[k + 1],
    D = keys[Math.min(keys.length - 1, k + 2)],
    t = Math.max(0, Math.min(1, (z - B[0]) / (C[0] - B[0] || 1)));
  const r = [];
  for (let f = 1; f < B.length; f++) {
    const p0 = A[f],
      p1 = B[f],
      p2 = C[f],
      p3 = D[f];
    let v = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    const lo = Math.min(p1, p2),
      hi = Math.max(p1, p2);
    v = Math.max(lo - (hi - lo) * 0.15, Math.min(hi + (hi - lo) * 0.15, v));
    r.push(v);
  }
  return r;
}

/* keys: [z, bottom, top, half width, squareness, narrowing at the top]. o: {a0,a1 (part of the ring), z0,z1, steps, seg, arch:[[z,r,cy]], mod(s,z), cap} */
function carLoft(keys, o) {
  o = o || {};
  const seg = o.seg || 36,
    steps = o.steps || 64,
    part = o.a0 != null,
    a0 = part ? o.a0 : 0,
    a1 = part ? o.a1 : TAU,
    z0 = o.z0 != null ? o.z0 : keys[0][0],
    z1 = o.z1 != null ? o.z1 : keys[keys.length - 1][0],
    cols = part ? seg + 1 : seg,
    pos = [],
    idx = [],
    rings = [];
  for (let i = 0; i <= steps; i++) {
    const z = z0 + ((z1 - z0) * i) / steps,
      v = kAt(keys, z),
      s = { yb: v[0], yt: v[1], hw: v[2], n: v[3], tt: v[4] };
    (o.arch || []).forEach(([wz, r, cy]) => {
      const d = z - wz;
      if (Math.abs(d) < r) s.yb = Math.max(s.yb, cy + Math.sqrt(r * r - d * d));
    });
    if (o.mod) o.mod(s, z);
    const yt = Math.max(s.yb + 0.0005, s.yt),
      yc = (s.yb + yt) / 2,
      hh = (yt - s.yb) / 2,
      e = 2 / s.n,
      ring = [];
    for (let j = 0; j < cols; j++) {
      const a = part ? a0 + ((a1 - a0) * j) / seg : (j / seg) * TAU,
        c = Math.cos(a),
        sn = Math.sin(a),
        px = Math.sign(c) * Math.pow(Math.abs(c), e),
        py = Math.sign(sn) * Math.pow(Math.abs(sn), e);
      const p = [px * s.hw * (1 - s.tt * Math.max(0, py)), yc + py * hh, z];
      pos.push(p[0], p[1], p[2]);
      ring.push(p);
    }
    rings.push({ ring, yc, z });
  }
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < (part ? seg : seg); j++) {
      const a = i * cols + j,
        b = i * cols + (part ? j + 1 : (j + 1) % seg),
        c = a + cols,
        d = b + cols;
      idx.push(a, b, c, b, d, c);
    }
  if (o.cap && !part) {
    [
      [rings[0], -1],
      [rings[rings.length - 1], 1],
    ].forEach(([R, sd]) => {
      const c0 = pos.length / 3;
      pos.push(0, R.yc, R.z);
      R.ring.forEach(p => pos.push(p[0], p[1], p[2]));
      for (let j = 0; j < seg; j++) {
        const a = c0 + 1 + j,
          b = c0 + 1 + ((j + 1) % seg);
        sd > 0 ? idx.push(c0, a, b) : idx.push(c0, b, a);
      }
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const CAR_SPEC = {
  coupe: {
    wz: [1.24, -1.24],
    tx: 0.86,
    wr: 0.36,
    ar: 0.43,
    seat: [-0.34, 0.6, -0.3],
    body: [
      [-2.0, 0.52, 0.86, 0.78, 3, 0.1],
      [-1.9, 0.4, 1.02, 0.89, 3.4, 0.1],
      [-1.5, 0.37, 1.1, 0.94, 3.6, 0.12],
      [-1.0, 0.35, 1.09, 0.93, 3.6, 0.12],
      [0, 0.35, 1.04, 0.9, 3.6, 0.12],
      [0.8, 0.36, 1.0, 0.91, 3.6, 0.12],
      [1.3, 0.38, 0.97, 0.92, 3.4, 0.12],
      [1.72, 0.42, 0.86, 0.87, 3.2, 0.1],
      [1.98, 0.48, 0.66, 0.74, 3, 0.1],
    ],
    gh: [
      [-1.66, 0, 0.84, 2.4, 0.36],
      [-1.3, 1.34, 0.78, 2.4, 0.36],
      [-0.85, 1.5, 0.73, 2.4, 0.36],
      [-0.3, 1.56, 0.71, 2.4, 0.36],
      [0.1, 1.53, 0.71, 2.4, 0.36],
      [0.66, 0, 0.82, 2.4, 0.36],
    ],
    roof: [-1.05, 0.05],
    ap: [0.66, 0.02],
    cp: [-1.66, -1.0],
    bp: null,
  },
  hatch: {
    wz: [1.14, -1.12],
    tx: 0.84,
    wr: 0.36,
    ar: 0.43,
    seat: [-0.32, 0.62, -0.25],
    body: [
      [-1.8, 0.5, 0.95, 0.8, 3.2, 0.1],
      [-1.72, 0.4, 1.06, 0.88, 3.6, 0.1],
      [-1.3, 0.37, 1.1, 0.9, 3.8, 0.12],
      [0, 0.36, 1.06, 0.89, 3.8, 0.12],
      [0.8, 0.37, 1.02, 0.89, 3.6, 0.12],
      [1.4, 0.39, 0.96, 0.88, 3.4, 0.12],
      [1.74, 0.43, 0.85, 0.83, 3.2, 0.1],
      [1.88, 0.49, 0.68, 0.74, 3, 0.1],
    ],
    gh: [
      [-1.76, 0, 0.84, 3, 0.3],
      [-1.66, 1.62, 0.8, 3, 0.3],
      [-1.3, 1.74, 0.77, 3, 0.3],
      [-0.4, 1.77, 0.76, 3, 0.3],
      [0.2, 1.73, 0.76, 3, 0.3],
      [0.72, 0, 0.84, 3, 0.3],
    ],
    roof: [-1.62, 0.18],
    ap: [0.72, 0.16],
    cp: [-1.76, -1.5],
    bp: -0.38,
  },
  pickup: {
    wz: [1.3, -1.35],
    tx: 0.92,
    wr: 0.5,
    ar: 0.6,
    cy: 0.5,
    seat: [-0.34, 0.92, -0.18],
    body: [
      [-0.66, 0.62, 1.3, 0.92, 6, 0.03],
      [-0.5, 0.62, 1.32, 0.93, 6, 0.03],
      [0.5, 0.62, 1.32, 0.93, 6, 0.03],
      [1.5, 0.62, 1.3, 0.92, 6, 0.03],
      [1.85, 0.64, 1.24, 0.9, 5, 0.03],
      [2.02, 0.68, 1.1, 0.86, 5, 0.03],
      [2.08, 0.72, 0.98, 0.8, 5, 0.03],
    ],
    gh: [
      [-0.66, 0, 0.9, 6, 0.07],
      [-0.62, 1.98, 0.87, 6, 0.07],
      [-0.5, 2.02, 0.87, 6, 0.07],
      [0.3, 2.02, 0.87, 6, 0.07],
      [0.66, 0, 0.9, 6, 0.07],
    ],
    roof: [-0.62, 0.3],
    ap: [0.66, 0.28],
    cp: [-0.66, -0.6],
    bp: -0.12,
  },
  van: {
    wz: [1.36, -1.3],
    tx: 0.86,
    wr: 0.38,
    ar: 0.45,
    seat: [-0.34, 0.66, 0.55],
    body: [
      [-2.06, 0.5, 1.12, 0.86, 6, 0.03],
      [-2.0, 0.42, 1.14, 0.92, 6, 0.03],
      [0, 0.42, 1.14, 0.93, 6, 0.03],
      [1.2, 0.42, 1.12, 0.93, 6, 0.03],
      [1.6, 0.43, 1.06, 0.92, 5, 0.04],
      [1.94, 0.46, 0.94, 0.88, 4, 0.05],
      [2.06, 0.5, 0.78, 0.8, 4, 0.05],
    ],
    gh: [
      [0.5, 0, 0.9, 5, 0.05],
      [0.56, 1.96, 0.88, 5, 0.05],
      [0.72, 1.98, 0.88, 5, 0.05],
      [1.36, 0, 0.9, 5, 0.05],
    ],
    roof: [0.5, 0.74],
    ap: [1.36, 0.72],
    cp: null,
    bp: null,
  },
  star: {
    wz: [1.3, -1.2],
    tx: 0.98,
    wr: 0.4,
    ar: 0,
    seat: [0, 0.36, -0.35],
    open: 1,
    body: [
      [-1.95, 0.26, 0.7, 0.36, 3, 0.1],
      [-1.6, 0.25, 0.82, 0.52, 3, 0.12],
      [-1.0, 0.25, 0.86, 0.6, 3.2, 0.16],
      [-0.3, 0.25, 0.8, 0.55, 3, 0.2],
      [0.4, 0.26, 0.66, 0.4, 3, 0.2],
      [1.1, 0.27, 0.54, 0.28, 2.6, 0.2],
      [1.85, 0.3, 0.44, 0.16, 2.4, 0.2],
      [2.02, 0.32, 0.4, 0.08, 2.4, 0.2],
    ],
  },
};

/* each car drives differently: a = how hard it pulls away, v = top speed, h = how much hills slow it down */
export const CAR_PERF0 = { a: 1, v: 1, h: 1 };

const CAR_PERF = {
  'r-car-red': { a: 1.1, v: 1.04, h: 1 },
  'r-car-blue': { a: 1.22, v: 0.96, h: 1 },
  'r-car-jeep': { a: 0.86, v: 0.9, h: 0.45 },
  'r-car-ice': { a: 0.62, v: 0.78, h: 1.15 },
  'r-car-star': { a: 1.45, v: 1.24, h: 0.9 },
};

export const carPerf = () => CAR_PERF[S.equip && S.equip.car] || CAR_PERF0;

export function carMesh(it) {
  const TLM = std('#ff3b3b', { emissive: 0xcc0000, emissiveIntensity: 0.5, roughness: 0.2 }),
    RVM = std('#f4f4f4', { emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.2 }),
    INDM = [0, 1].map(() => std('#ffa22e', { emissive: 0xff8a00, emissiveIntensity: 0.1, roughness: 0.3 }));
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const col = (() => {
      const c = new T.Color(it.col);
      if (T.Color.prototype._lin) c.convertLinearToSRGB();
      return '#' + c.offsetHSL(0, 0.12, -0.1).getHexString();
    })(),
    st = it.style,
    low = GFX() === 'low',
    EM = low ? null : ENVMAP();
  const M = (c, o) =>
    low
      ? std(c, Object.assign({ roughness: 0.3, metalness: 0.2 }, o || {}))
      : new T.MeshPhysicalMaterial(
          Object.assign(
            { color: c, roughness: 0.32, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMap: EM, envMapIntensity: 0.8 },
            o || {},
          ),
        );
  const paint = M(col),
    dark = std('#1e2227', { roughness: 0.85 }),
    trim = std('#2c3138', { roughness: 0.5, metalness: 0.3 }),
    chrome = std('#eef2f6', { roughness: 0.12, metalness: 0.9, envMap: EM, envMapIntensity: 1.3 }),
    glass = std('#1b2a36', { roughness: 0.04, metalness: 0.6, envMap: EM, envMapIntensity: 1.2, transparent: true, opacity: 0.78 }),
    seatM = std('#2a2522', { roughness: 0.8 }),
    plastic = std('#2a2d31', { roughness: 0.7 });
  const kind = st === 'star' ? 'star' : st === 'jeep' ? 'pickup' : st === 'ice' ? 'van' : it.id === 'r-car-blue' ? 'hatch' : 'coupe',
    SP = CAR_SPEC[kind],
    cy = SP.cy || SP.wr,
    BK = SP.body;
  const bodyAt = z => {
    const v = kAt(BK, z);
    return { yb: v[0], yt: v[1], hw: v[2] };
  };
  const arch = SP.ar ? SP.wz.map(z => [z, SP.ar, cy]) : [];
  add(carLoft(BK, { arch, steps: 90, seg: 40, cap: true }), paint, 0, 0, 0, b);
  /* inside the wheel arches it is dark, like real wheel wells */
  if (SP.ar)
    SP.wz.forEach(z => {
      const w = bodyAt(z).hw * 2 - 0.08,
        l = add(new T.CylinderGeometry(SP.ar - 0.01, SP.ar - 0.01, w, 20, 1, true, 0, Math.PI), dark, 0, cy, z, b);
      l.rotation.z = Math.PI / 2;
      l.material.side = T.DoubleSide;
    });
  /* glass cabin: tinted glass all round, then the roof, the pillars and the window line painted over it */
  if (SP.gh) {
    const belt = z => bodyAt(z).yt - 0.02,
      ghMod = inf => (s, z) => {
        s.yb = belt(z);
        s.yt = Math.max(s.yb, s.yt) + inf;
        s.hw = s.hw * (1 + inf * 1.2);
      },
      GH = SP.gh.map(k => [k[0], 0, k[1], k[2], k[3], k[4]]);
    const gm = add(carLoft(GH, { a0: -0.12, a1: Math.PI + 0.12, seg: 40, steps: 60, mod: ghMod(0) }), glass, 0, 0, 0, b);
    gm.renderOrder = 2;
    const piece = (z0, z1, a0, a1, m, inf) =>
      add(carLoft(GH, { a0, a1, z0, z1, seg: 10, steps: 24, mod: ghMod(inf || 0.012) }), m || paint, 0, 0, 0, b);
    piece(SP.roof[0], SP.roof[1], 0.62, Math.PI - 0.62);
    if (SP.ap) {
      piece(SP.ap[1], SP.ap[0] - 0.01, 0.36, 0.66);
      piece(SP.ap[1], SP.ap[0] - 0.01, Math.PI - 0.66, Math.PI - 0.36);
    }
    if (SP.cp) {
      piece(SP.cp[0] + 0.01, SP.cp[1], 0.08, 0.7);
      piece(SP.cp[0] + 0.01, SP.cp[1], Math.PI - 0.7, Math.PI - 0.08);
    }
    if (SP.bp != null) {
      piece(SP.bp - 0.05, SP.bp + 0.05, -0.1, 0.66, trim, 0.014);
      piece(SP.bp - 0.05, SP.bp + 0.05, Math.PI - 0.66, Math.PI + 0.1, trim, 0.014);
    }
    /* a slim chrome strip along the bottom of the side windows */
    const z0 = SP.gh[0][0] + 0.06,
      z1 = SP.gh[SP.gh.length - 1][0] - 0.06;
    [-1, 1].forEach(sd => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const z = z0 + ((z1 - z0) * i) / 12,
          v = bodyAt(z);
        pts.push(new T.Vector3(sd * (v.hw * (1 - 0.1) - 0.01), v.yt - 0.01, z));
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.012, 5, false), chrome, 0, 0, 0, b);
    });
    b.userData.roofY = Math.max(...SP.gh.map(k => k[1])) - 0.04;
    /* wipers at the bottom of the windscreen, and door mirrors */
    const wz = SP.gh[SP.gh.length - 1][0];
    [-0.28, 0.22].forEach(x => {
      const w = add(new T.BoxGeometry(0.48, 0.018, 0.025), dark, x, belt(wz - 0.1) + 0.03, wz - 0.1, b);
      w.rotation.z = 0.1;
    });
    [-1, 1].forEach(sd => {
      const z = wz - 0.2,
        v = bodyAt(z),
        mg = new T.Group();
      mg.position.set(sd * (v.hw * 0.92), v.yt + 0.08, z);
      b.add(mg);
      add(new T.BoxGeometry(0.16, 0.04, 0.06), plastic, sd * 0.06, -0.02, 0, mg);
      const mh = add(new T.SphereGeometry(0.1, 14, 10), paint, sd * 0.16, 0.02, 0, mg);
      mh.scale.set(1, 0.68, 0.62);
      const mi = add(new T.CircleGeometry(0.075, 14), chrome, sd * 0.16, 0.02, -0.06, mg);
      mi.rotation.y = Math.PI;
    });
  }
  /* lamps: shaped clusters at the corners with a bright inner lamp and a clear cover; a light bar at the back */
  const front = BK[BK.length - 1][0],
    rear = BK[0][0],
    fz = front - 0.12,
    fv = bodyAt(fz),
    rz = rear + 0.1,
    rv = bodyAt(rz);
  if (kind !== 'star') {
    [-1, 1].forEach(sd => {
      const hl = new T.Group();
      hl.position.set(sd * fv.hw * 0.62, fv.yt - 0.08, fz + 0.02);
      b.add(hl);
      const hs = kind === 'pickup' || kind === 'van' ? [0.16, 0.16, 0.08] : [0.24, 0.085, 0.1];
      const shell = add(new T.SphereGeometry(1, 18, 12), std('#4a5059', { roughness: 0.3, metalness: 0.5, envMap: EM }), 0, 0, -0.01, hl);
      shell.scale.set(hs[0] * 0.96, hs[1] * 0.94, hs[2] * 0.9);
      const lamp = add(
        new T.SphereGeometry(1, 16, 10),
        std('#fffbe8', { emissive: 0xfff2c0, emissiveIntensity: 0.9, roughness: 0.1 }),
        sd * -0.02,
        0,
        0.02,
        hl,
      );
      lamp.scale.set(hs[0] * 0.55, hs[1] * 0.7, hs[2] * 0.8);
      const lens = add(
        new T.SphereGeometry(1, 18, 12),
        std('#ffffff', { transparent: true, opacity: 0.22, roughness: 0.02, metalness: 0.1, envMap: EM }),
        0,
        0,
        0.01,
        hl,
      );
      lens.scale.set(hs[0] * 1.04, hs[1] * 1.1, hs[2] * 1.1);
      add(
        new T.BoxGeometry(hs[0] * 1.4, 0.018, 0.03),
        std('#ffffff', { emissive: 0xffffff, emissiveIntensity: 0.7 }),
        0,
        -hs[1] - 0.015,
        0.04,
        hl,
      );
      add(new T.BoxGeometry(0.08, 0.04, 0.04), INDM[sd > 0 ? 1 : 0], sd * (hs[0] + 0.03), 0, 0.0, hl);
      add(new T.BoxGeometry(0.32, 0.09, 0.05), TLM, sd * rv.hw * 0.62, rv.yt - 0.12, rz - 0.04, b);
      add(new T.BoxGeometry(0.1, 0.07, 0.05), RVM, sd * rv.hw * 0.32, rv.yt - 0.12, rz - 0.05, b);
      add(new T.BoxGeometry(0.08, 0.05, 0.05), INDM[sd > 0 ? 1 : 0], sd * rv.hw * 0.84, rv.yt - 0.12, rz - 0.02, b);
      const ex = add(new T.CylinderGeometry(0.05, 0.055, 0.2, 14), chrome, sd * 0.45, 0.38, rear + 0.02, b);
      ex.rotation.x = Math.PI / 2;
      add(new T.CircleGeometry(0.04, 12), dark, sd * 0.45, 0.38, rear - 0.081, b).rotation.y = Math.PI;
    });
    if (kind === 'coupe') add(new T.BoxGeometry(rv.hw * 1.1, 0.025, 0.05), TLM, 0, rv.yt - 0.08, rz - 0.035, b);
    /* grille, lower intake and number plates */
    const gr = new T.Group();
    gr.position.set(0, fv.yt - 0.2, front - 0.02);
    b.add(gr);
    const gw = kind === 'pickup' ? 1.2 : kind === 'van' ? 1 : 0.86;
    add(new T.BoxGeometry(gw, kind === 'pickup' ? 0.32 : 0.18, 0.06), dark, 0, 0, 0, gr);
    for (let k = 0; k < (kind === 'pickup' ? 7 : 4); k++)
      add(
        new T.BoxGeometry(kind === 'pickup' ? 0.05 : gw - 0.04, kind === 'pickup' ? 0.28 : 0.018, 0.065),
        kind === 'pickup' ? chrome : trim,
        kind === 'pickup' ? -gw / 2 + 0.12 + k * 0.16 : 0,
        kind === 'pickup' ? 0 : -0.06 + k * 0.04,
        0.005,
        gr,
      );
    add(new T.BoxGeometry(gw * 0.9, 0.1, 0.05), dark, 0, -0.24, -0.02, gr);
    const pt = plateTex();
    add(new T.PlaneGeometry(0.44, 0.12), std('#ffffff', { map: pt, roughness: 0.4 }), 0, 0.48, front + 0.03, b);
    const rp = add(new T.PlaneGeometry(0.44, 0.12), std('#ffffff', { map: pt, roughness: 0.4 }), 0, rv.yt - 0.32, rear - 0.03, b);
    rp.rotation.y = Math.PI;
    /* door lines, handles and dark sills along the bottom */
    const dz =
      kind === 'van'
        ? [1.12, 0.42]
        : kind === 'pickup'
          ? [0.58, -0.6]
          : SP.bp != null
            ? [SP.gh[SP.gh.length - 1][0] - 0.1, SP.bp + 0.02, -1.1]
            : [SP.gh[SP.gh.length - 1][0] - 0.1, -0.92];
    [-1, 1].forEach(sd => {
      dz.forEach(z => {
        const v = bodyAt(z);
        add(new T.BoxGeometry(0.006, v.yt - v.yb - 0.16, 0.008), dark, sd * (v.hw + 0.002), (v.yt + v.yb) / 2 + 0.02, z, b);
      });
      for (let i = 0; i < dz.length - 1; i++) {
        const z = dz[i] - 0.3,
          v = bodyAt(z);
        add(new T.BoxGeometry(0.03, 0.035, 0.16), chrome, sd * (v.hw * 0.97 + 0.01), v.yt - 0.13, z, b);
      }
      const sv = bodyAt(0);
      add(
        new T.BoxGeometry(0.05, 0.07, Math.abs(SP.wz[0] - SP.wz[1]) - SP.ar * 2),
        plastic,
        sd * (sv.hw - 0.03),
        sv.yb + 0.06,
        (SP.wz[0] + SP.wz[1]) / 2,
        b,
      );
    });
  }
  /* interior: seats, dashboard and the steering wheel */
  const seatG = new T.Group();
  seatG.position.set(SP.seat[0], SP.seat[1], SP.seat[2]);
  b.add(seatG);
  [kind === 'star' ? [0] : [-0.34, 0.34]][0].forEach(x => {
    add(new T.BoxGeometry(0.5, 0.1, 0.52), seatM, x, SP.seat[1] - 0.04, SP.seat[2], b);
    const bk = add(new T.BoxGeometry(0.5, 0.62, 0.12), seatM, x, SP.seat[1] + 0.28, SP.seat[2] - 0.3, b);
    bk.rotation.x = -0.16;
  });
  const dashZ = SP.seat[2] + 0.62,
    dashY = SP.seat[1] + 0.36;
  if (kind !== 'star') add(new T.BoxGeometry(1.16, 0.12, 0.3), trim, 0, dashY, dashZ + 0.1, b);
  const swg = new T.Group();
  swg.position.set(SP.seat[0], SP.seat[1] + (kind === 'star' ? 0.34 : 0.44), SP.seat[2] + 0.44);
  swg.rotation.x = -1.0;
  b.add(swg);
  const swr = new T.Group();
  swg.add(swr);
  add(new T.TorusGeometry(0.18, 0.03, 8, 22), dark, 0, 0, 0, swr);
  [0, 1, 2].forEach(k => {
    const a = (k * Math.PI * 2) / 3,
      s = add(new T.BoxGeometry(0.03, 0.18, 0.025), chrome, -Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0, swr);
    s.rotation.z = a;
  });
  add(new T.CylinderGeometry(0.03, 0.03, 0.3, 6), dark, 0, 0, -0.15, swg).rotation.x = Math.PI / 2;
  /* wheels: a fat tyre with tread, a brake disc and caliper, and a five-spoke rim */
  const wheels = [],
    steer = [],
    rimM = kind === 'pickup' ? trim : kind === 'star' ? std('#2b2f36', { roughness: 0.3, metalness: 0.6 }) : chrome;
  SP.wz.forEach((z, fi) =>
    [-1, 1].forEach(side => {
      const front = fi === 0,
        w = new T.Group();
      w.position.set(side * SP.tx, cy, z);
      g.add(w);
      const sp = new T.Group();
      w.add(sp);
      const k = SP.wr / 0.41,
        wide = kind === 'star' && !front ? 1.35 : kind === 'pickup' ? 1.3 : 1;
      sp.scale.set(k * wide, k, k);
      const ty = add(new T.TorusGeometry(0.29, 0.12, 14, 30), dark, 0, 0, 0, sp);
      ty.rotation.y = Math.PI / 2;
      ty.scale.set(1, 1, 1.5);
      const dk = add(
        new T.CylinderGeometry(0.2, 0.2, 0.03, 22),
        std('#8a9099', { roughness: 0.35, metalness: 0.7 }),
        -side * 0.04,
        0,
        0,
        sp,
      );
      dk.rotation.z = Math.PI / 2;
      add(
        new T.BoxGeometry(0.08, 0.12, 0.16),
        std(kind === 'star' ? '#ffd23f' : '#d93a3a', { roughness: 0.4 }),
        -side * 0.02,
        0.13 * k,
        -0.06,
        w,
      );
      if (kind === 'pickup') {
        for (let q = 0; q < 18; q++) {
          const a = (q / 18) * TAU,
            tr = add(new T.BoxGeometry(0.3, 0.045, 0.08), dark, 0, Math.cos(a) * 0.4, Math.sin(a) * 0.4, sp);
          tr.rotation.x = -a;
        }
      } else {
        [-0.09, 0, 0.09].forEach(x => {
          const gv = add(new T.TorusGeometry(0.405, 0.008, 4, 40), std('#3a3f45', { roughness: 0.9 }), x, 0, 0, sp);
          gv.rotation.y = Math.PI / 2;
        });
        const sw = add(new T.TorusGeometry(0.33, 0.012, 4, 36), std('#3a3f45', { roughness: 0.9 }), side * 0.165, 0, 0, sp);
        sw.rotation.y = Math.PI / 2;
      }
      const rm = add(new T.CylinderGeometry(0.25, 0.25, 0.2, 24), rimM, 0, 0, 0, sp);
      rm.rotation.z = Math.PI / 2;
      add(new T.TorusGeometry(0.25, 0.018, 6, 24), chrome, side * 0.1, 0, 0, sp).rotation.y = Math.PI / 2;
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * TAU,
          s = add(new T.BoxGeometry(0.04, 0.4, 0.07), kind === 'coupe' ? dark : rimM, side * 0.11, 0, 0, sp);
        s.rotation.x = a;
      }
      add(new T.CylinderGeometry(0.06, 0.06, 0.24, 10), chrome, 0, 0, 0, sp).rotation.z = Math.PI / 2;
      wheels.push(sp);
      if (front) steer.push(w);
    }),
  );
  /* model extras */
  if (kind === 'coupe') {
    const sz = rear + 0.26,
      v = bodyAt(sz);
    add(new T.BoxGeometry(1.5, 0.035, 0.28), M(col), 0, v.yt + 0.16, sz, b);
    [-0.52, 0.52].forEach(x => add(new T.BoxGeometry(0.04, 0.16, 0.12), plastic, x, v.yt + 0.07, sz, b));
    [-1, 1].forEach(sd => {
      const v2 = bodyAt(-0.75);
      const sc = add(new T.BoxGeometry(0.02, 0.12, 0.42), dark, sd * (v2.hw + 0.004), v2.yt - 0.28, -0.75, b);
    });
    add(new T.BoxGeometry(1.3, 0.035, 0.12), dark, 0, 0.4, front - 0.14, b);
  }
  if (kind === 'hatch') {
    const ry = b.userData.roofY + 0.05;
    [-0.42, 0.42].forEach(x => add(new T.BoxGeometry(0.05, 0.05, 1.2), trim, x, ry + 0.06, -0.62, b));
    [-0.9, -0.6, -0.3].forEach(z => add(new T.BoxGeometry(0.9, 0.03, 0.04), trim, 0, ry + 0.09, z, b));
    add(new T.BoxGeometry(1.1, 0.04, 0.18), M(col), 0, b.userData.roofY + 0.02, -1.72, b);
  }
  if (kind === 'pickup') {
    /* the bed behind the cab, black fender flares, a roll bar, a snorkel, a bull bar and a light bar */
    const bm = paint;
    [-1, 1].forEach(sd => add(new T.BoxGeometry(0.08, 0.56, 1.42), bm, sd * 0.88, 1.03, -1.38, b));
    add(new T.BoxGeometry(1.84, 0.56, 0.08), bm, 0, 1.03, -2.06, b);
    add(new T.BoxGeometry(1.72, 0.06, 1.42), trim, 0, 0.8, -1.38, b);
    add(new T.BoxGeometry(1.84, 0.3, 1.5), paint, 0, 0.72, -1.36, b);
    [-1, 1].forEach(sd => add(new T.BoxGeometry(0.1, 0.04, 1.46), dark, sd * 0.88, 1.32, -1.38, b));
    SP.wz.forEach(z =>
      [-1, 1].forEach(sd => {
        const f = add(new T.TorusGeometry(0.62, 0.07, 8, 22, Math.PI), plastic, sd * 0.95, cy, z, b);
        f.rotation.y = Math.PI / 2;
        f.scale.set(1, 1, 1.4);
      }),
    );
    const rb = new T.Group();
    rb.position.set(0, 1.3, -0.95);
    b.add(rb);
    [-0.72, 0.72].forEach(x => add(new T.CylinderGeometry(0.04, 0.04, 0.7, 8), dark, x, 0.35, 0, rb));
    add(new T.CylinderGeometry(0.04, 0.04, 1.44, 8), dark, 0, 0.7, 0, rb).rotation.z = Math.PI / 2;
    add(new T.CylinderGeometry(0.05, 0.05, 1.0, 8), dark, 0.98, 1.5, 1.0, b);
    add(new T.BoxGeometry(0.14, 0.08, 0.16), dark, 0.98, 2.02, 1.05, b);
    add(new T.BoxGeometry(1.3, 0.06, 0.06), dark, 0, 0.62, 2.16, b);
    [-0.5, 0.5].forEach(x => add(new T.CylinderGeometry(0.035, 0.035, 0.42, 8), dark, x, 0.8, 2.14, b));
    add(new T.BoxGeometry(1.24, 0.06, 0.06), dark, 0, 1.0, 2.14, b);
    add(new T.BoxGeometry(1.0, 0.08, 0.1), dark, 0, b.userData.roofY + 0.12, 0.12, b);
    [-0.36, -0.12, 0.12, 0.36].forEach(
      x =>
        (add(
          new T.CylinderGeometry(0.045, 0.045, 0.03, 12),
          std('#fff8d0', { emissive: 0xffeeaa, emissiveIntensity: 0.6 }),
          x,
          b.userData.roofY + 0.12,
          0.18,
          b,
        ).rotation.x = Math.PI / 2),
    );
    const spT = add(new T.TorusGeometry(0.3, 0.12, 10, 20), dark, 0, 1.05, -2.18, b);
    add(new T.CylinderGeometry(0.2, 0.2, 0.12, 14), chrome, 0, 1.05, -2.18, b).rotation.x = Math.PI / 2;
  }
  if (kind === 'van') {
    /* the ice-cream box: rounded, with a serving window, a striped awning and a big cone on top */
    const BX = [
      [-2.06, 1.12, 2.2, 0.86, 7, 0.02],
      [-2.0, 1.12, 2.34, 0.92, 7, 0.02],
      [0.3, 1.12, 2.38, 0.93, 7, 0.02],
      [0.5, 1.12, 2.32, 0.92, 7, 0.02],
      [0.56, 1.12, 2.2, 0.86, 7, 0.02],
    ];
    add(carLoft(BX, { steps: 30, seg: 36, cap: true }), M('#fff7fb'), 0, 0, 0, b);
    add(new T.BoxGeometry(1.88, 0.1, 2.5), M('#ff8fc8'), 0, 1.2, -0.74, b);
    const win = add(new T.PlaneGeometry(1.2, 0.56), glass, 0.935, 1.7, -0.8, b);
    win.rotation.y = Math.PI / 2;
    add(new T.BoxGeometry(0.04, 0.06, 1.26), chrome, 0.94, 1.4, -0.8, b);
    const aw = canvasTex(64, 16, x => {
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 ? '#ffffff' : '#ff6fb5';
        x.fillRect(i * 8, 0, 8, 16);
      }
    });
    const awn = add(new T.PlaneGeometry(1.36, 0.36), std(0xffffff, { map: aw, side: T.DoubleSide }), 1.04, 2.06, -0.8, b);
    awn.rotation.set(0, Math.PI / 2, 0);
    awn.rotateX(-0.6);
    const cn = add(new T.ConeGeometry(0.26, 0.62, 16), M('#e8b36a', { roughness: 0.7, metalness: 0 }), 0, 2.72, -0.9, b);
    cn.rotation.x = Math.PI;
    [
      ['#ff8fc8', 3.08],
      ['#fff3c4', 3.36],
    ].forEach(([c, y]) => add(new T.SphereGeometry(0.27, 16, 12), M(c, { roughness: 0.6, metalness: 0 }), 0, y, -0.9, b));
  }
  if (kind === 'star') {
    /* an open racer: side pods, a front and rear wing, a roll hoop and a star on the nose */
    [-1, 1].forEach(sd => {
      const pg = carLoft(
        [
          [-1.2, 0.24, 0.62, 0.22, 3, 0.1],
          [-0.6, 0.24, 0.66, 0.26, 3, 0.1],
          [0.2, 0.25, 0.6, 0.24, 3, 0.1],
          [0.5, 0.27, 0.5, 0.18, 3, 0.1],
        ],
        { steps: 20, seg: 20, cap: true },
      );
      add(pg, paint, sd * 0.55, 0, 0, b);
    });
    add(new T.BoxGeometry(2.1, 0.04, 0.36), M('#2b2f36'), 0, 0.3, 1.82, b);
    [-1.05, 1.05].forEach(x => add(new T.BoxGeometry(0.03, 0.18, 0.42), M('#2b2f36'), x, 0.36, 1.82, b));
    add(new T.BoxGeometry(1.6, 0.05, 0.4), M('#2b2f36'), 0, 1.18, -1.78, b);
    [-0.8, 0.8].forEach(x => add(new T.BoxGeometry(0.04, 0.5, 0.5), M('#2b2f36'), x, 1.0, -1.78, b));
    add(new T.BoxGeometry(0.08, 0.5, 0.08), M('#2b2f36'), 0, 0.9, -1.72, b);
    const ck = add(new T.CircleGeometry(0.32, 24), dark, 0, 0.87, -0.3, b);
    ck.rotation.x = -Math.PI / 2;
    ck.scale.set(1, 1.5, 1);
    const hoop = add(new T.TorusGeometry(0.22, 0.035, 8, 20, Math.PI), dark, 0, 0.92, -0.72, b);
    const s = add(STAR_GEO(), M('#ffffff', { emissive: 0x664400, emissiveIntensity: 0.3 }), 0, 0.56, 1.2, b);
    s.rotation.x = -1.25;
    s.scale.setScalar(0.3);
    [-1, 1].forEach(sd => {
      add(new T.BoxGeometry(0.04, 0.04, 1.8), M('#ffffff'), sd * 0.18, 0.86, -0.2, b);
      add(new T.CylinderGeometry(0.02, 0.02, 0.6, 6), dark, sd * 0.6, 0.32, 1.28, b).rotation.z = Math.PI / 2;
    });
  }
  const ao = new T.Mesh(
    new T.PlaneGeometry(2.4, 4.7),
    new T.MeshBasicMaterial({ color: 0x000000, map: blobTex(), transparent: true, opacity: 0.55, depthWrite: false }),
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.02;
  ao.renderOrder = -1;
  g.add(ao);
  g.userData = { b, wheels, steer, swr, seat: seatG, kind: 'car', lights: { TLM, RVM, INDM } };
  return shadowed(g, true, false);
}

export function init() {
  plateTex = (() => {
    let t = null;
    return () =>
      t ||
      (t = canvasTex(256, 72, x => {
        x.fillStyle = '#fdfdf6';
        x.fillRect(0, 0, 256, 72);
        x.strokeStyle = '#1d2a3a';
        x.lineWidth = 5;
        x.strokeRect(4, 4, 248, 64);
        x.fillStyle = '#1d2a3a';
        x.font = '800 44px Fredoka,system-ui,sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('LAH 2026', 128, 39);
      }));
  })();
}
