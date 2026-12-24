import { ENVMAP } from './car-parts.js';
import { GFX } from '../scene/magic.js';
import { T, add, basic, shadowed, std } from '../three/core.js';

/* a real hull: round-bilge sections from the stern to a sharp bow, waterline paint and a transom */
function hullGeo(L, B, keel, sheer, col, bot) {
  const N = 26,
    M = 16,
    pos = [],
    cl = [],
    idx = [],
    c1 = new T.Color(col),
    c2 = new T.Color(bot),
    c3 = new T.Color('#ffffff'),
    ring = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1,
      z = (t * L) / 2,
      w = t > 0 ? (B / 2) * Math.pow(Math.max(0, 1 - t * t), 0.6) : (B / 2) * (1 - 0.3 * t * t),
      ky = keel + (t > 0 ? 0.4 * Math.pow(t, 3) : 0.06 * t * t),
      sh = sheer + (t > 0 ? 0.24 * t * t : 0.08 * t * t);
    for (let j = 0; j <= M; j++) {
      const a = (((j / M) * 2 - 1) * Math.PI) / 2,
        y = ky + (sh - ky) * (1 - Math.cos(a));
      pos.push(w * Math.sin(a), y, z);
      const c = y < 0.1 ? c2 : sh - y < 0.07 ? c3 : c1;
      cl.push(c.r, c.g, c.b);
      if (i === 0) ring.push(pos.length / 3 - 1);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j,
        b = a + M + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const z0 = -L / 2,
    sh0 = sheer + 0.08;
  pos.push(0, sh0, z0);
  cl.push(c1.r, c1.g, c1.b);
  const ce = pos.length / 3 - 1;
  for (let j = 0; j < M; j++) idx.push(ce, ring[j + 1], ring[j]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const gun = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1,
      w = t > 0 ? (B / 2) * Math.pow(Math.max(0, 1 - t * t), 0.6) : (B / 2) * (1 - 0.3 * t * t);
    gun.push([w, sheer + (t > 0 ? 0.24 * t * t : 0.08 * t * t), (t * L) / 2]);
  }
  const fl = new T.Shape(),
    fy = 0.14,
    L2 = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1,
      w = t > 0 ? (B / 2) * Math.pow(Math.max(0, 1 - t * t), 0.6) : (B / 2) * (1 - 0.3 * t * t),
      ky = keel + (t > 0 ? 0.4 * Math.pow(t, 3) : 0.06 * t * t),
      sh = sheer + (t > 0 ? 0.24 * t * t : 0.08 * t * t);
    if (fy <= ky + 0.01) continue;
    const ca = 1 - (fy - ky) / (sh - ky);
    L2.push([w * Math.sqrt(Math.max(0, 1 - ca * ca)), (t * L) / 2]);
  }
  L2.forEach((q, i) => (i ? fl.lineTo(q[0], q[1]) : fl.moveTo(q[0], q[1])));
  L2.slice()
    .reverse()
    .forEach(q => fl.lineTo(-q[0], q[1]));
  const pts = gun
    .map(p => new T.Vector3(p[0], p[1], p[2]))
    .concat(
      gun
        .slice()
        .reverse()
        .slice(1, -1)
        .map(p => new T.Vector3(-p[0], p[1], p[2])),
    );
  return { g, rail: new T.CatmullRomCurve3(pts, true), floor: fl };
}

export function rideBoatMesh(it) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const col = it.col,
    st = it.style,
    L = 3.9,
    B = 1.72,
    KEEL = -0.3,
    SH = 0.5;
  const H = hullGeo(L, B, KEEL, SH, col, st === 'swan' ? '#e9eef5' : st === 'duck' ? '#ff9d2e' : '#c0392b');
  add(
    H.g,
    std('#ffffff', {
      vertexColors: true,
      roughness: 0.4,
      metalness: 0.05,
      side: T.DoubleSide,
      envMap: GFX() === 'low' ? null : ENVMAP(),
      envMapIntensity: 0.6,
    }),
    0,
    0,
    0,
    b,
  );
  add(new T.TubeGeometry(H.rail, 90, 0.055, 6, true), std(st ? '#ffffff' : '#8d5a34', { roughness: 0.5 }), 0, 0, 0, b);
  const deck = std('#d9b07a', { roughness: 0.8 });
  const fg = add(new T.ShapeGeometry(H.floor, 1), deck, 0, 0.14, 0, b);
  fg.rotation.x = Math.PI / 2;
  fg.material.side = T.DoubleSide;
  for (let k = -2; k <= 2; k++) add(new T.BoxGeometry(0.02, 0.012, 2.9), std('#a57b4c'), k * 0.25, 0.15, -0.15, b);
  [-0.75, 0.6].forEach(z => {
    add(new T.BoxGeometry(1.5, 0.07, 0.32), deck, 0, 0.4, z, b);
    [-1, 1].forEach(s => add(new T.BoxGeometry(0.06, 0.26, 0.06), std('#a57b4c'), s * 0.6, 0.27, z, b));
  });
  add(new T.BoxGeometry(0.06, 0.1, 0.4), std('#8d5a34'), 0, 0.66, 1.86, b);
  if (st === 'duck' || st === 'swan') {
    const c = st === 'duck' ? '#ffd23f' : '#ffffff',
      nk = new T.CatmullRomCurve3([
        new T.Vector3(0, 0.55, 1.55),
        new T.Vector3(0, 1.0, 1.8),
        new T.Vector3(0, 1.5, 1.7),
        new T.Vector3(0, 1.75, 1.95),
      ]);
    add(new T.TubeGeometry(nk, 12, st === 'swan' ? 0.12 : 0.2, 10), std(c), 0, 0, 0, b);
    add(new T.SphereGeometry(st === 'swan' ? 0.2 : 0.3, 14, 10), std(c), 0, 1.78, 2, b);
    const bk = add(new T.ConeGeometry(0.09, 0.3, 10), std('#ff8a2e'), 0, 1.74, 2.3, b);
    bk.rotation.x = Math.PI / 2;
    [-1, 1].forEach(s => add(new T.SphereGeometry(0.04, 6, 5), basic('#111'), s * 0.12, 1.86, 2.12, b));
  } else if (it.id === 'r-boat-blue') {
    const m = add(new T.CylinderGeometry(0.045, 0.05, 2.4, 8), std('#8d5a34'), 0, 1.4, 0.9, b);
    const sh = new T.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(0, 2);
    sh.quadraticCurveTo(0.7, 0.9, 1.1, 0);
    sh.lineTo(0, 0);
    const sl = add(new T.ShapeGeometry(sh, 12), std('#ffffff', { side: T.DoubleSide, roughness: 0.7 }), 0, 0.4, 0.84, b);
    sl.rotation.y = -Math.PI / 2;
    b.userData.sail = sl;
  }
  const oars = [-1, 1].map(s => {
    const p = new T.Group();
    p.position.set(s * 0.86, 0.58, 0.05);
    b.add(p);
    add(new T.TorusGeometry(0.07, 0.02, 6, 12), std('#9aa3ad', { metalness: 0.6, roughness: 0.3 }), 0, -0.02, 0, p);
    const sh = add(new T.CylinderGeometry(0.035, 0.04, 2.2, 8), std('#c48a52'), s * 0.9, 0, 0, p);
    sh.rotation.z = Math.PI / 2;
    const bl = add(new T.BoxGeometry(0.55, 0.04, 0.24), std('#c48a52'), s * 1.98, 0, 0, p);
    bl.rotation.x = 0.15;
    return p;
  });
  const seatG = new T.Group();
  seatG.position.set(0, 0.4, -0.05);
  b.add(seatG);
  g.userData = { b, oars, seat: seatG, kind: 'boat' };
  return shadowed(g, true, false);
}
