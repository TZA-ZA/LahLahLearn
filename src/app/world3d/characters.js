import { calmMotion } from '../core/theme.js';
import { x3Sprite } from './scenery.js';
import { x3Mat } from './stage.js';

export const ISL = [
  { id: 'num', n: 'Numbers and sizes', d: 'Count apples, bigger or smaller, number order', go: 'explore-sec-num', c: '#e9b949', k: 'hill' },
  { id: 'shapes', n: 'Shapes and colours', d: 'Find shapes, colour hunt, shadows', go: 'explore-sec-shapes', c: '#5f9c78', k: 'shapepark' },
  { id: 'read', n: 'Letters and words', d: 'Build words, letter sounds, opposites', go: 'explore-sec-read', c: '#e0765c', k: 'tower' },
  { id: 'look', n: 'Look and remember', d: 'Odd one out and memory match', go: 'explore-sec-look', c: '#7a8f4a', k: 'garden' },
  { id: 'adv', n: 'Adventures', d: 'Lantern Quest', go: 'explore-sec-adv', c: '#e583ad', k: 'seesaw' },
  { id: 'world', n: 'Our World', d: 'Climate, peace, goals', go: 'world', c: '#4f8a6a', k: 'globe' },
];

export let ISLPOS = null;

export const islNew = () => true;

function pipMeshWorld(T) {
  const walk = [];
  const g = new T.Group(),
    m = (c, r = 0.55) => x3Mat(T, c, { roughness: r, metalness: 0 });
  const body = new T.Mesh(new T.SphereGeometry(0.62, 28, 20), m('#5faa80'));
  body.scale.set(1, 1.1, 0.95);
  body.position.y = 0.8;
  g.add(body);
  const belly = new T.Mesh(new T.SphereGeometry(0.42, 20, 14), m('#ffd884'));
  belly.scale.set(1, 1.1, 0.55);
  belly.position.set(0, 0.7, 0.34);
  g.add(belly);
  const ears = [-1, 1].map(s => {
    const e = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), m('#5faa80'));
    e.scale.set(0.6, 1.6, 0.5);
    e.position.set(s * 0.34, 1.6, 0);
    e.rotation.z = -s * 0.28;
    g.add(e);
    return e;
  });
  [-1, 1].forEach(s => {
    const e = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), m('#14231a', 0.3));
    e.position.set(s * 0.2, 1.02, 0.54);
    g.add(e);
    const f = new T.Mesh(new T.SphereGeometry(0.17, 12, 8), m('#3a6a4c'));
    f.scale.set(1, 0.6, 1.3);
    f.position.set(s * 0.28, 0.1, 0.12);
    g.add(f);
    walk.push({ m: f, s, x: s * 0.28, y: 0.1, z: 0.12, k: 'foot' });
  });
  g.userData = { body, ears, walk };
  return g;
}

export function pipMesh(T) {
  /* Pip in 3D, matching the logo: mint bunny with long ears, big shiny eyes, pink cheeks, a small smile and a sunny belly */
  const walk = [];
  const g = new T.Group(),
    m = (c, r = 0.5) => x3Mat(T, c, { roughness: r, metalness: 0 }),
    basic = c => new T.MeshBasicMaterial({ color: c });
  const GREEN = '#6fcf97',
    DEEP = '#4fb07a',
    LIGHT = '#c9f3d8';
  const body = new T.Mesh(new T.SphereGeometry(0.62, 36, 26), m(GREEN, 0.45));
  body.scale.set(1, 1.04, 0.95);
  body.position.y = 0.8;
  g.add(body);
  const belly = new T.Mesh(new T.SphereGeometry(0.27, 24, 16), m('#ffe08a', 0.55));
  belly.scale.set(1.1, 0.9, 0.5);
  belly.position.set(0, 0.42, 0.45);
  g.add(belly);
  const ears = [-1, 1].map(s => {
    const e = new T.Group();
    e.position.set(s * 0.25, 1.3, -0.02);
    e.rotation.z = -s * 0.16;
    const outer = new T.Mesh(new T.SphereGeometry(0.2, 20, 14), m(GREEN, 0.45));
    outer.scale.set(0.62, 1.75, 0.5);
    outer.position.y = 0.32;
    e.add(outer);
    const inner = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), m(LIGHT, 0.6));
    inner.scale.set(0.32, 1.35, 0.2);
    inner.position.set(0, 0.3, 0.07);
    e.add(inner);
    g.add(e);
    return e;
  });
  [-1, 1].forEach(s => {
    const eye = new T.Mesh(new T.SphereGeometry(0.122, 20, 16), m('#1a2420', 0.2));
    eye.scale.set(0.95, 1.15, 0.55);
    eye.position.set(s * 0.2, 0.99, 0.535);
    g.add(eye);
    const hi = new T.Mesh(new T.SphereGeometry(0.036, 12, 10), basic(0xffffff));
    hi.position.set(s * 0.2 + 0.04, 1.05, 0.6);
    g.add(hi);
    const hi2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), basic(0xffffff));
    hi2.position.set(s * 0.2 - 0.035, 0.945, 0.595);
    g.add(hi2);
    const cheek = new T.Mesh(
      new T.SphereGeometry(0.085, 16, 12),
      new T.MeshBasicMaterial({ color: 0xff9fb2, transparent: true, opacity: 0.75 }),
    );
    cheek.scale.set(1, 0.62, 0.3);
    cheek.position.set(s * 0.34, 0.85, 0.5);
    g.add(cheek);
    const arm = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), m(GREEN, 0.45));
    arm.scale.set(0.75, 1.2, 0.75);
    arm.position.set(s * 0.6, 0.72, 0.08);
    arm.rotation.z = s * 0.55;
    g.add(arm);
    const f = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), m(DEEP));
    f.scale.set(1, 0.6, 1.3);
    f.position.set(s * 0.26, 0.1, 0.12);
    g.add(f);
    walk.push({ m: f, s, x: s * 0.26, y: 0.1, z: 0.12, k: 'foot' });
  });
  const smile = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 10, 24, Math.PI), m('#1a2420', 0.4));
  smile.rotation.z = Math.PI;
  smile.rotation.x = -0.25;
  smile.position.set(0, 0.86, 0.615);
  g.add(smile);
  const tuft = new T.Mesh(new T.SphereGeometry(0.07, 12, 10), m(DEEP));
  tuft.scale.set(1, 0.7, 0.8);
  tuft.position.set(0, 1.41, 0.08);
  g.add(tuft);
  g.userData = { body, ears, walk };
  return g;
}

function x3Lake(T, S, g, M, add) {
  const p = S.p,
    dark = p.dark;
  const wob = a => 1 + 0.05 * Math.sin(2 * a + 0.6) + 0.04 * Math.sin(3 * a + 1.7) + 0.025 * Math.sin(5 * a);
  const pts = (r, n = 72) => {
    const o = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        k = r * wob(a);
      o.push([Math.cos(a) * k, Math.sin(a) * k * 0.92]);
    }
    return o;
  };
  const sh = new T.Shape();
  pts(3.75).forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const hole = new T.Path();
  pts(2.95).forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  sh.holes.push(hole);
  const rg = new T.ExtrudeGeometry(sh, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.16,
    bevelSegments: 4,
    curveSegments: 1,
  });
  rg.rotateX(-Math.PI / 2);
  const rim = new T.Mesh(rg, M(dark ? '#7a6fc4' : '#fbf6e8', { roughness: 0.7, emissive: dark ? 0x1c1648 : 0x000000 }));
  rim.position.y = 0.1;
  g.add(rim);
  const base = new T.Mesh(new T.CylinderGeometry(3.9, 4.05, 0.16, 48), M(p.plat2, { roughness: 0.9 }));
  base.scale.z = 0.9;
  base.position.y = 0.06;
  g.add(base);
  const ws = new T.Shape();
  pts(3.0).forEach(([x, y], i) => (i ? ws.lineTo(x, y) : ws.moveTo(x, y)));
  const wg = new T.ShapeGeometry(ws, 1);
  wg.rotateX(-Math.PI / 2);
  const c1 = new T.Color(dark ? '#7f9bf5' : '#cdf3f8'),
    c2 = new T.Color(dark ? '#35449a' : '#82c9e8'),
    pa = wg.attributes.position,
    col = new Float32Array(pa.count * 3),
    tc = new T.Color();
  for (let i = 0; i < pa.count; i++) {
    const t = Math.min(1, Math.hypot(pa.getX(i), pa.getZ(i)) / 3.0);
    tc.copy(c1).lerp(c2, t * t);
    col.set([tc.r, tc.g, tc.b], i * 3);
  }
  wg.setAttribute('color', new T.BufferAttribute(col, 3));
  const water = new T.Mesh(
    wg,
    x3Mat(T, '#ffffff', {
      vertexColors: true,
      roughness: 0.25,
      metalness: 0,
      emissive: dark ? 0x2a3aa0 : 0x1f5f78,
      emissiveIntensity: dark ? 0.5 : 0.14,
    }),
  );
  water.position.y = 0.3;
  water.userData = { ns: 1, rs: 1 };
  g.add(water);
  const ripples = [1.1, 1.9].map((r, i) => {
    const m = new T.Mesh(
      new T.TorusGeometry(r, 0.03, 6, 48),
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = 0.32;
    m.userData = { ns: 1 };
    g.add(m);
    return m;
  });
  const st = new T.Shape(),
    N = 5;
  for (let i = 0; i < N * 2; i++) {
    const a = (i / (N * 2)) * 6.2832 - Math.PI / 2,
      r = i % 2 ? 0.3 : 0.66;
    i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const sg = new T.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.07, bevelSegments: 3 });
  sg.rotateX(-Math.PI / 2);
  const star = new T.Mesh(
    sg,
    x3Mat(T, dark ? '#ffe27a' : '#a8e3a2', { roughness: 0.5, emissive: dark ? 0xffc94a : 0x000000, emissiveIntensity: dark ? 0.9 : 0 }),
  );
  star.position.set(0.5, 0.31, -0.3);
  star.rotation.y = 0.3;
  g.add(star);
  const pad = (r, px, pz, sx, sz) => {
    const m = new T.Mesh(
      new T.CylinderGeometry(r, r, 0.05, 24),
      x3Mat(T, dark ? '#4fae92' : '#6fc08a', { roughness: 0.6, emissive: dark ? 0x0b3a30 : 0x000000 }),
    );
    m.scale.set(sx, 1, sz);
    m.position.set(px, 0.32, pz);
    g.add(m);
    return m;
  };
  const p1 = pad(0.5, -1.2, 0.7, 1.25, 0.9),
    p2 = pad(0.32, 1.35, 0.95, 1, 1);
  const fl = new T.Mesh(
    new T.SphereGeometry(0.14, 12, 10),
    x3Mat(T, '#ff9fcb', { roughness: 0.5, emissive: dark ? 0x802a55 : 0x000000, emissiveIntensity: 0.5 }),
  );
  fl.position.set(1.35, 0.45, 0.95);
  g.add(fl);
  S.rt.push((dt, t) => {
    if (calmMotion()) return;
    star.position.y = 0.31 + Math.sin(t * 1.2) * 0.02;
    p1.position.y = 0.32 + Math.sin(t * 1.1 + 1) * 0.015;
    p2.position.y = 0.32 + Math.sin(t * 1.4 + 2) * 0.015;
    fl.position.y = 0.45 + Math.sin(t * 1.4 + 2) * 0.015;
    ripples.forEach((m, i) => {
      const k = (t * 0.25 + i * 0.5) % 1;
      m.scale.setScalar(0.7 + k * 0.5);
      m.material.opacity = 0.5 * (1 - k);
    });
  });
}

function buddy3D(T, kind) {
  const sstep = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const C = c => new T.Color(c),
    mix = (a, b, t) => C(a).lerp(C(b), t);
  const sph = (r, w = 24, h = 16) => new T.SphereGeometry(r, w, h);
  const lam = o => new T.MeshLambertMaterial(Object.assign({ emissive: 0x1a1411 }, o));
  function paint(geo, fn) {
    const p = geo.attributes.position,
      n = geo.attributes.normal,
      col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const c = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    return geo;
  }
  function deform(geo, fn) {
    const p = geo.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      fn(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function vm(geo, fn, par, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(paint(geo, fn), lam({ vertexColors: true }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    par && par.add(m);
    return m;
  }
  function pm(geo, col, par, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, o) {
    const m = new T.Mesh(geo, lam(Object.assign({ color: col }, o || {})));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    par && par.add(m);
    return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  /* painted face wrapped on a patch of sphere (child of the head so it shares its squash) */
  function decal(head, tex, phiL, th0, thL) {
    const g = new T.SphereGeometry(1, 32, 22, Math.PI / 2 - phiL / 2, phiL, th0, thL);
    const m = new T.Mesh(
      g,
      lam({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    );
    m.scale.setScalar(1.014);
    m.userData.ns = true;
    head.add(m);
    return m;
  }
  /* rounded-tip cone along +y (r at base, h tall) */
  function lathe(r, h, pw = 2.2, segs = 22) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pts.push(new T.Vector2(r * Math.pow(Math.max(0, 1 - Math.pow(t, pw)), 0.72) + 0.004, t * h));
    }
    return new T.LatheGeometry(pts, segs);
  }
  function leafGeo(L, W) {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(W * 1.3, L * 0.25, W * 0.9, L * 0.8, 0, L);
    s.bezierCurveTo(-W * 0.9, L * 0.8, -W * 1.3, L * 0.25, 0, 0);
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.computeVertexNormals();
    return g;
  }
  function leaf(par, c1, c2, L, W, x, y, z, rz, rx = 0) {
    const g = leafGeo(L, W);
    g.computeBoundingBox();
    const m = vm(g, (px, py) => mix(c1, c2, sstep(0, L, py)), par, x, y, z);
    m.rotation.set(rx, 0, rz);
    return m;
  }
  function star(par, col, R, x, y, z) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? R * 0.52 : R;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.03);
    const m = new T.Mesh(g, lam({ color: col, emissive: col, emissiveIntensity: 0.45 }));
    m.position.set(x, y, z);
    par.add(m);
    return m;
  }

  const root = new T.Group(),
    body = new T.Group(),
    I = new T.Group();
  root.add(body);
  body.add(I);
  I.position.y = -0.8;
  let fx = () => {},
    ears = [];
  const walk = [];

  /* ===================== FOX ===================== */
  if (kind === 'fox') {
    const OR = '#ec8c3c',
      OR2 = '#f2a152',
      ORD = '#d9792f',
      CR = '#fff3e3',
      BR = '#5e3019',
      GR = '#58b06d';
    /* feet / legs */
    [-1, 1].forEach(s => {
      const l1 = pm(sph(0.2, 18, 12), OR, I, s * 0.3, 0.4, 0, 0.95, 1.3, 1),
        l2 = pm(sph(0.22, 18, 12), BR, I, s * 0.3, 0.11, 0.14, 1.1, 0.62, 1.35);
      walk.push({ m: l1, s, x: s * 0.3, y: 0.4, z: 0, k: 'leg' }, { m: l2, s, x: s * 0.3, y: 0.11, z: 0.14, k: 'foot' });
    });
    /* body: orange, cream belly */
    vm(
      sph(0.64, 26, 18),
      (x, y, z) => mix(OR, CR, sstep(0.06, 0.34, z / 0.64 + 0.0) * sstep(0.5, -0.1, y / 0.64) * sstep(0.1, 0.45, z / 0.64)),
      I,
      0,
      0.95,
      -0.03,
      1,
      1.1,
      0.9,
    );
    vm(sph(0.5, 22, 14), (x, y, z) => mix(OR, CR, sstep(0.15, 0.5, z / 0.5)), I, 0, 0.82, 0.18, 0.9, 1.0, 0.62);
    /* arms + brown paws */
    [-1, 1].forEach(s => {
      const a = pm(sph(0.17, 16, 12), OR, I, s * 0.5, 0.98, 0.24, 0.9, 1.5, 0.9);
      a.rotation.z = s * 0.28;
      const pw = pm(sph(0.14, 16, 12), BR, I, s * 0.35, 0.76, 0.42, 1, 0.9, 0.9);
      walk.push({ m: a, s, x: s * 0.5, y: 0.98, z: 0.24, k: 'arm' }, { m: pw, s, x: s * 0.35, y: 0.76, z: 0.42, k: 'arm' });
    });
    /* tail: orange -> cream wavy tip */
    const tailP = new T.Group();
    tailP.position.set(0.05, 0.62, -0.5);
    I.add(tailP);
    const tg = deform(sph(0.7, 24, 18), v => {
      v.y *= 1.35;
      v.x *= 0.85;
      v.z *= 0.85;
      v.x += v.y * v.y * 0.1;
    });
    const tail = vm(
      tg,
      (x, y, z) => mix(OR, CR, sstep(0.58, 0.74, y + 0.07 * Math.sin(Math.atan2(z, x) * 4))).lerp(C(ORD), sstep(-0.2, -0.9, y) * 0.25),
      tailP,
      0.5,
      0.55,
      -0.08,
    );
    tail.rotation.z = -0.55;
    /* head */
    const head = new T.Group();
    head.position.set(0, 1.88, 0.02);
    I.add(head);
    const hg = deform(sph(1, 36, 26), v => {
      const w = sstep(0.4, 0.92, Math.abs(v.x)) * sstep(0.3, -0.55, v.y);
      v.x *= 1 + 0.16 * w;
      if (v.y < -0.4) v.y = -0.4 - (-0.4 - v.y) * 0.8;
    });
    const hm = vm(
      hg,
      (x, y, z) => {
        const ax = Math.abs(x),
          b = -0.12 - 0.2 * sstep(0, 0.5, ax);
        let cm = sstep(0.07, -0.07, y - b) * sstep(-0.1, 0.3, z) * sstep(1.0, 0.78, ax * 1.0);
        const base = mix(OR2, OR, sstep(0.5, -0.5, y) * 0.7).lerp(C(ORD), sstep(0.1, -0.9, z) * 0.35);
        return base.lerp(C(CR), cm);
      },
      head,
      0,
      0,
      0,
      1.12,
      0.9,
      1,
    );
    /* ears */
    [-1, 1].forEach(s => {
      const piv = new T.Group();
      piv.position.set(s * 0.68, 0.62, -0.06);
      head.add(piv);
      ears.push(piv);
      const e = new T.Group();
      e.rotation.z = -s * 0.32;
      e.rotation.x = -0.1;
      piv.add(e);
      vm(lathe(0.5, 1.12, 3.0), (x, y) => mix(OR, BR, sstep(0.42, 0.72, y / 1.12)), e, 0, 0, 0, 1, 1, 0.5);
      vm(lathe(0.34, 0.82, 3.0), (x, y) => mix('#fff4ec', '#ffe6d6', sstep(0.0, 0.8, y)), e, 0, 0.02, 0.2, 1, 1, 0.4);
    });
    /* cheek fur tufts */
    [-1, 1].forEach(s => {
      [
        [-0.08, 0.14, 0.34, 0.5],
        [-0.3, 0.06, 0.3, 0.8],
      ].forEach(([y, z, L, rz]) => {
        const t = vm(lathe(0.17, L, 1.8, 14), (x, py) => mix(OR2, CR, 0.4 * sstep(0.45, 0.95, py / L)), head, s * 1.0, y, z, 1, 1, 0.8);
        t.rotation.z = -s * (Math.PI / 2 + rz * 0.5);
        t.rotation.y = s * 0.25;
      });
    });
    [
      [0, 1.0, 0.2],
      [0.15, 0.95, 0.17],
      [-0.15, 0.95, 0.17],
    ].forEach(([x, y, r]) => pm(sph(r, 14, 10), OR2, head, x, y, 0.2, 1, 0.9, 0.9));
    /* painted face */
    const face = canvasTex(760, 580, (g, W, H) => {
      const eye = (cx, cy) => {
        g.save();
        g.translate(cx, cy);
        let gr = g.createRadialGradient(0, 34, 6, 0, 0, 116);
        gr.addColorStop(0, '#b46a34');
        gr.addColorStop(0.45, '#6e3a1e');
        gr.addColorStop(1, '#2a140c');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(0, 0, 86, 108, 0, 0, 7);
        g.fill();
        g.fillStyle = '#120804';
        g.beginPath();
        g.ellipse(0, -8, 58, 72, 0, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,210,170,.35)';
        g.beginPath();
        g.ellipse(0, 66, 44, 14, 0, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(26, -44, 26, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(-25, 32, 12, 0, 7);
        g.fill();
        g.restore();
      };
      eye(W * 0.25, H * 0.45);
      eye(W * 0.75, H * 0.45);
      g.strokeStyle = '#8a4a22';
      g.lineWidth = 9;
      g.lineCap = 'round';
      [0.25, 0.75].forEach((u, i) => {
        g.beginPath();
        g.arc(W * u + (i ? -4 : 4), H * 0.17, 40, Math.PI * 1.18, Math.PI * 1.82);
        g.stroke();
      });
      [0.12, 0.88].forEach(u => {
        const gr = g.createRadialGradient(W * u, H * 0.7, 4, W * u, H * 0.7, 70);
        gr.addColorStop(0, 'rgba(255,128,142,.8)');
        gr.addColorStop(1, 'rgba(255,128,142,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(W * u, H * 0.7, 70, 46, 0, 0, 7);
        g.fill();
      });
      g.fillStyle = '#2a1510';
      g.beginPath();
      g.ellipse(W / 2, H * 0.585, 27, 18, 0, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.ellipse(W / 2 - 8, H * 0.57, 8, 4, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#2a1510';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(W / 2, H * 0.6);
      g.lineTo(W / 2, H * 0.64);
      g.stroke();
      g.fillStyle = '#7c1d2c';
      g.beginPath();
      g.moveTo(W / 2 - 62, H * 0.64);
      g.quadraticCurveTo(W / 2, H * 0.7, W / 2 + 62, H * 0.64);
      g.quadraticCurveTo(W / 2 + 46, H * 0.84, W / 2, H * 0.85);
      g.quadraticCurveTo(W / 2 - 46, H * 0.84, W / 2 - 62, H * 0.64);
      g.fill();
      g.fillStyle = '#ff8296';
      g.beginPath();
      g.ellipse(W / 2, H * 0.8, 30, 16, 0, 0, 7);
      g.fill();
    });
    decal(hm, face, 1.9, Math.PI / 2 - 0.62, 1.5);
    /* leaf bandana */
    const bt = canvasTex(256, 256, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#68c080');
      gr.addColorStop(1, '#4aa561');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff';
      g.save();
      g.translate(W / 2, H * 0.36);
      g.rotate(0.5);
      g.beginPath();
      g.moveTo(0, -62);
      g.bezierCurveTo(56, -26, 40, 40, 0, 66);
      g.bezierCurveTo(-40, 40, -56, -26, 0, -62);
      g.fill();
      g.strokeStyle = '#58b06d';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -40);
      g.lineTo(0, 56);
      g.stroke();
      g.restore();
    });
    const bs = new T.Shape();
    bs.moveTo(-0.56, 0);
    bs.lineTo(0.56, 0);
    bs.quadraticCurveTo(0.3, -0.42, 0, -0.7);
    bs.quadraticCurveTo(-0.3, -0.42, -0.56, 0);
    const bg = new T.ShapeGeometry(bs, 10);
    {
      const p = bg.attributes.position,
        uv = bg.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i);
        p.setZ(i, 0.12 - x * x * 0.5 + y * 0.05);
        uv.setXY(i, (x + 0.56) / 1.12, (y + 0.7) / 0.7);
      }
      bg.computeVertexNormals();
    }
    const band = new T.Mesh(bg, lam({ map: bt, side: T.DoubleSide }));
    band.position.set(0, 1.2, 0.6);
    band.rotation.x = -0.2;
    band.castShadow = true;
    I.add(band);
    const ring = pm(new T.TorusGeometry(0.5, 0.085, 8, 28), GR, I, 0, 1.17, 0.03, 1, 0.95, 0.85);
    ring.rotation.x = Math.PI / 2;
    [-1, 1].forEach(s => {
      const k = pm(sph(0.13, 12, 10), GR, I, s * 0.22, 1.15, -0.45, 1.3, 1, 1);
      k.rotation.z = s * 0.5;
    });
    pm(sph(0.1, 12, 10), GR, I, 0, 1.15, -0.5);
    body.userData.tail = tailP;
    fx = (t, mv, calm) => {
      if (calm) {
        return;
      }
      tailP.rotation.y = Math.sin(t * (mv ? 9 : 2.2)) * (mv ? 0.28 : 0.14);
      head.rotation.z = Math.sin(t * 1.4) * 0.025;
      head.rotation.x = mv ? Math.sin(t * 9) * 0.03 : Math.sin(t * 1.1) * 0.012;
    };
    root.scale.setScalar(0.68);
  }

  /* ===================== CLOUD BUNNY ===================== */
  if (kind === 'cloud') {
    const WH = '#fffefb',
      MINT = '#a8dba6',
      MINT2 = '#8ccf99',
      GR = '#58b06d',
      YE = '#ffd95a',
      BLU = '#c5e3e6';
    /* cloud seat: white on top, mint-blue underneath */
    [
      [0, 0.34, 0, 0.82, 0.55],
      [-0.7, 0.3, 0.06, 0.52, 0.46],
      [0.7, 0.3, 0.06, 0.52, 0.46],
      [-0.36, 0.22, 0.56, 0.48, 0.4],
      [0.4, 0.22, 0.56, 0.46, 0.4],
      [0, 0.2, -0.56, 0.5, 0.42],
      [-1.0, 0.24, -0.22, 0.36, 0.32],
      [1.0, 0.22, -0.22, 0.34, 0.3],
    ].forEach(([x, y, z, r, sy]) =>
      vm(sph(r, 20, 14), (px, py) => mix(BLU, WH, sstep(-r * 0.6, r * 0.5, py)), I, x, y, z, 1, sy / r + 0.1, 1),
    );
    const bun = new T.Group();
    bun.position.y = 0.3;
    I.add(bun);
    vm(sph(0.5, 22, 16), (x, y) => mix('#f3f8f7', WH, sstep(-0.3, 0.4, y)), bun, 0, 1.0, 0, 1, 1.05, 0.92);
    pm(sph(0.16, 14, 10), WH, bun, -0.44, 0.97, 0.26, 0.9, 1.2, 0.9);
    const arm = new T.Group();
    arm.position.set(0.5, 1.05, 0.2);
    bun.add(arm);
    pm(sph(0.17, 14, 10), WH, arm, 0.1, 0.2, 0, 0.9, 1.4, 0.9).rotation.z = -0.5;
    pm(sph(0.15, 14, 10), WH, arm, 0.2, 0.42, 0.02, 1, 0.9, 1);
    /* head */
    const head = new T.Group();
    head.position.set(0, 2.0, 0.02);
    bun.add(head);
    const hm = vm(
      deform(sph(1, 36, 26), v => {
        const w = sstep(0.5, 0.95, Math.abs(v.x)) * sstep(0.3, -0.5, v.y);
        v.x *= 1 + 0.1 * w;
      }),
      (x, y) => mix('#f1f7f6', WH, sstep(-0.7, 0.3, y)),
      head,
      0,
      0,
      0,
      1.1,
      0.92,
      1,
    );
    [-1, 1].forEach(s => {
      [
        [0.98, -0.06, 0, 0.36],
        [1.1, -0.4, 0.04, 0.3],
        [0.88, 0.22, -0.1, 0.28],
      ].forEach(([x, y, z, r]) =>
        vm(sph(r, 18, 12), (px, py) => mix(BLU, WH, sstep(-r * 0.7, r * 0.7, py)), head, s * x, y, z, 1, 0.9, 0.9),
      );
      /* big soft ears: mint outside, white inside, bent */
      const piv = new T.Group();
      piv.position.set(s * 0.46, 0.82, -0.12);
      head.add(piv);
      ears.push(piv);
      const bend = s > 0 ? 0.22 : 0.62,
        tilt = s > 0 ? -0.28 : 0.55;
      const mk = (r, hgt, col1, col2, zo, zs) => {
        const g = deform(sph(r, 22, 18), v => {
          v.y = (v.y / r + 1) * hgt;
          v.x *= 0.75;
          v.x += s * v.y * v.y * bend * 0.3;
        });
        const m = vm(g, (x, y, z) => mix(col1, col2, sstep(0.4, 1.8, y)), piv, 0, 0, zo, 1, 1, zs);
        m.rotation.z = tilt;
        return m;
      };
      mk(0.5, 1.0, WH, MINT, -0.01, 0.3);
      mk(0.4, 0.84, '#ffffff', '#e7f6e3', 0.075, 0.26);
    });
    /* painted face: happy closed eyes, open smile, blush */
    const face = canvasTex(760, 580, (g, W, H) => {
      g.strokeStyle = '#33243a';
      g.lineWidth = 19;
      g.lineCap = 'round';
      [0.27, 0.73].forEach(u => {
        g.beginPath();
        g.arc(W * u, H * 0.46, 50, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      });
      [0.12, 0.88].forEach(u => {
        const gr = g.createRadialGradient(W * u, H * 0.62, 4, W * u, H * 0.62, 76);
        gr.addColorStop(0, 'rgba(255,150,160,.8)');
        gr.addColorStop(1, 'rgba(255,150,160,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(W * u, H * 0.62, 76, 48, 0, 0, 7);
        g.fill();
      });
      g.fillStyle = '#f0959c';
      g.beginPath();
      g.ellipse(W / 2, H * 0.5, 13, 9, 0, 0, 7);
      g.fill();
      g.fillStyle = '#b9344b';
      g.beginPath();
      g.moveTo(W / 2 - 58, H * 0.58);
      g.quadraticCurveTo(W / 2, H * 0.64, W / 2 + 58, H * 0.58);
      g.quadraticCurveTo(W / 2 + 44, H * 0.82, W / 2, H * 0.83);
      g.quadraticCurveTo(W / 2 - 44, H * 0.82, W / 2 - 58, H * 0.58);
      g.fill();
      g.fillStyle = '#ff8296';
      g.beginPath();
      g.ellipse(W / 2, H * 0.77, 30, 16, 0, 0, 7);
      g.fill();
    });
    decal(hm, face, 1.9, Math.PI / 2 - 0.62, 1.5);
    /* crescent moon + sprout */
    const cs = new T.Shape();
    cs.absarc(0, 0, 0.19, Math.PI * 0.15, Math.PI * 1.85, false);
    cs.absarc(0.08, 0, 0.16, Math.PI * 1.85, Math.PI * 0.15, true);
    const cm = new T.Mesh(
      new T.ExtrudeGeometry(cs, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }),
      lam({ color: YE, emissive: YE, emissiveIntensity: 0.35 }),
    );
    cm.position.set(0, 0.4, 0.95);
    cm.rotation.z = 0.25;
    head.add(cm);
    leaf(head, MINT2, '#b6e3b3', 0.24, 0.1, 0, 0.88, 0.1, 0, 0.0);
    /* leaf scarf */
    const ring = pm(new T.TorusGeometry(0.5, 0.09, 8, 28), GR, bun, 0, 1.2, 0.06, 1, 1, 0.85);
    ring.rotation.x = Math.PI / 2;
    leaf(bun, GR, '#79c98a', 0.66, 0.24, 0.12, 1.16, 0.5, Math.PI + 0.7, 0.25);
    leaf(bun, '#4fa264', '#6cbe7c', 0.58, 0.22, -0.14, 1.14, 0.52, Math.PI - 0.55, 0.25);
    const stars = [star(bun, YE, 0.19, -1.5, 2.35, 0.1), star(bun, YE, 0.15, 1.65, 1.1, 0.2), star(bun, YE, 0.13, -1.5, 0.9, 0.2)];
    fx = (t, mv, calm) => {
      body.position.y = 0.8 + 0.34 + (calm ? 0 : Math.sin(t * (mv ? 2.4 : 1.6)) * (mv ? 0.085 : 0.06)); /* floating up and down only */
      if (calm) {
        return;
      }
      I.rotation.z = 0;
      bun.rotation.x = 0;
      bun.rotation.z = Math.sin(t * 1.3) * 0.012;
      bun.position.y = 0.3 + Math.sin(t * 1.9 + 1) * 0.03;
      ears.forEach((e, i) => {
        e.rotation.x = Math.sin(t * 1.6 + i * 1.7) * 0.03;
      });
      head.rotation.z = Math.sin(t * 1.3) * 0.02;
      arm.rotation.z = Math.sin(t * 2.6) * 0.16;
      stars.forEach((s, i) => {
        s.rotation.y = t * 1.4 + i;
        s.position.y = s.userData.y0 + Math.sin(t * 1.6 + i * 2) * 0.06;
      });
    };
    stars.forEach(s => {
      s.userData.y0 = s.position.y;
    });
    root.scale.setScalar(0.58);
  }
  return { root, body, ears, fx, walk };
}

export function buddyMesh(T, k) {
  if (k !== 'fox' && k !== 'cloud') return pipMeshWorld(T);
  const B = buddy3D(T, k),
    g = B.root;
  g.userData = { body: B.body, ears: B.ears, fx: B.fx, walk: B.walk };
  return g;
}

export function islLandmark(T, S, L, x, z) {
  const g = new T.Group(),
    M = (c, o) => x3Mat(T, c, o || { roughness: 0.6 });
  g.position.set(x, 0, z);
  S.scene.add(g);
  if (L.k !== 'lake') {
    const lo = new T.Mesh(new T.CylinderGeometry(3.9, 4.1, 0.22, 40), M(S.p.plat2, { roughness: 0.8 }));
    lo.position.y = 0.11;
    g.add(lo);
    const pad = new T.Mesh(
      new T.CylinderGeometry(3.5, 3.7, 0.3, 40),
      M(S.p.plat, { roughness: 0.8, emissive: S.p.dark ? 0x0c0924 : 0x000000 }),
    );
    pad.position.y = 0.28;
    g.add(pad);
    if (S.p.dark) {
      const gl = new T.Mesh(
        new T.TorusGeometry(3.55, 0.35, 8, 56),
        new T.MeshBasicMaterial({ color: S.p.glow, transparent: true, opacity: 0.06, depthWrite: false }),
      );
      gl.rotation.x = Math.PI / 2;
      gl.position.y = 0.45;
      g.add(gl);
    }
    const ring = new T.Mesh(new T.TorusGeometry(3.5, 0.1, 8, 56), new T.MeshBasicMaterial({ color: S.p.dark ? S.p.rim : L.c }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.45;
    g.add(ring);
  }
  const add = (geo, col, px, py, pz, o) => {
    const m = new T.Mesh(geo, M(col, o));
    m.position.set(px, py, pz);
    g.add(m);
    return m;
  };
  const cr = '#fbf5e6';
  let top = 3;
  if (L.k === 'hill') {
    [
      [2.2, 0.8],
      [1.6, 0.8],
      [1.0, 0.8],
    ].forEach(([r, h], i) => add(new T.CylinderGeometry(r, r + 0.2, h, 28), i % 2 ? '#f6d98a' : L.c, 0, 0.3 + h / 2 + i * 0.8, 0));
    add(new T.SphereGeometry(0.5, 18, 14), '#fff3c4', 0, 3.2, 0);
    top = 4.2;
  }
  if (L.k === 'tower') {
    add(new T.BoxGeometry(1.7, 4.6, 1.7), L.c, 0, 2.6, 0);
    [1.2, 2.6, 4].forEach(y => add(new T.BoxGeometry(1.95, 0.35, 1.95), cr, 0, y + 0.3, 0));
    const r = add(new T.ConeGeometry(1.5, 1.4, 4), '#3f9b78', 0, 5.6, 0);
    r.rotation.y = Math.PI / 4;
    [1.6, 3.2].forEach(y =>
      [-1, 1].forEach(sx =>
        add(
          new T.BoxGeometry(0.1, 0.55, 0.4),
          S.p.dark ? '#ffe9a8' : '#bfe3f5',
          sx * 0.86,
          y + 0.3,
          0,
          S.p.dark ? { roughness: 0.4, emissive: 0xffc857, emissiveIntensity: 0.9 } : null,
        ),
      ),
    );
    top = 6.8;
  }
  if (L.k === 'garden') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283,
        px = Math.cos(a) * 2.1,
        pz = Math.sin(a) * 2.1;
      add(i % 2 ? new T.SphereGeometry(0.5, 18, 14) : new T.BoxGeometry(0.8, 0.8, 0.8), i % 2 ? '#f2c14e' : L.c, px, 0.8, pz);
    }
    add(new T.CylinderGeometry(0.14, 0.18, 0.8, 8), '#7a5632', 0, 0.7, 0);
    add(new T.SphereGeometry(0.7, 18, 14), '#5f9c78', 0, 1.5, 0);
    top = 3;
  }
  if (L.k === 'lake') {
    x3Lake(T, S, g, M, add);
    top = 2.4;
  }
  if (L.k === 'globe') {
    add(new T.CylinderGeometry(0.6, 0.9, 0.9, 20), '#6b4f3a', 0, 0.75, 0);
    const s = add(new T.SphereGeometry(1.5, 32, 22), L.c, 0, 2.6, 0);
    const r = new T.Mesh(new T.TorusGeometry(1.95, 0.06, 8, 48), new T.MeshBasicMaterial({ color: '#f2c14e' }));
    r.position.y = 2.6;
    r.rotation.x = 1.2;
    g.add(r);
    S.rt.push((dt, t) => {
      if (!calmMotion()) s.rotation.y += dt * 0.3;
    });
    top = 4.8;
  }
  if (L.k === 'cabin') {
    add(new T.BoxGeometry(2.8, 1.8, 2.3), cr, 0, 1.2, 0);
    const r = add(new T.ConeGeometry(2.4, 1.4, 4), '#e0765c', 0, 2.8, 0);
    r.rotation.y = Math.PI / 4;
    add(new T.BoxGeometry(0.7, 1.1, 0.1), '#7a5632', 0, 0.85, 1.18);
    const wn = S.p.dark ? { roughness: 0.4, emissive: 0xffc857, emissiveIntensity: 0.9 } : null;
    add(new T.BoxGeometry(0.6, 0.6, 0.1), S.p.dark ? '#ffe9a8' : '#9fd3c4', -0.9, 1.4, 1.18, wn);
    add(new T.BoxGeometry(0.5, 0.5, 0.1), S.p.dark ? '#ffe9a8' : '#9fd3c4', 0.9, 1.4, 1.18, wn);
    add(new T.BoxGeometry(0.5, 0.9, 0.5), '#c9674f', 0.9, 3.3, -0.3);
    top = 4.4;
  }
  if (L.k === 'seesaw') {
    add(new T.ConeGeometry(0.7, 1, 3), '#7a5632', 0, 0.8, 0);
    const pl = add(new T.BoxGeometry(4.4, 0.2, 0.9), L.c, 0, 1.4, 0);
    pl.rotation.z = 0.16;
    [-1, 1].forEach(s => add(new T.SphereGeometry(0.35, 14, 10), '#f2c14e', s * 2, s > 0 ? 1.1 : 1.7, 0));
    add(new T.SphereGeometry(0.7, 18, 14), '#f6d98a', -2.4, 0.9, 1.8);
    top = 3;
  }
  if (L.k === 'orchard') {
    add(new T.CylinderGeometry(0.22, 0.3, 1.7, 12), '#7a5632', 0, 1.15, 0);
    add(new T.SphereGeometry(1.5, 24, 18), '#5fae72', 0, 2.9, 0);
    add(new T.SphereGeometry(1.0, 20, 14), '#6cc58c', -0.9, 2.5, 0.5);
    [
      [0.9, 3.3, 1.1],
      [-0.6, 3.7, 0.9],
      [1.3, 2.6, 0.6],
      [-1.3, 2.6, 0.2],
      [0.2, 2.3, 1.35],
      [0.3, 3.9, -0.4],
    ].forEach(([ax, ay, az]) => add(new T.SphereGeometry(0.28, 12, 10), '#d6513e', ax, ay, az));
    [
      [1.9, 0.5, 1.2],
      [2.3, 0.5, 0.4],
      [-2.1, 0.5, 1.3],
    ].forEach(([ax, ay, az]) => add(new T.SphereGeometry(0.24, 12, 10), '#e0765c', ax, ay, az));
    top = 4.8;
  }
  if (L.k === 'shapepark') {
    add(new T.BoxGeometry(1.3, 1.3, 1.3), L.c, -1.4, 1.0, 0.2).rotation.y = 0.4;
    add(new T.SphereGeometry(0.8, 22, 16), '#f2c14e', 1.2, 1.1, 0.4);
    add(new T.ConeGeometry(0.8, 1.6, 20), '#e0765c', 0, 1.1, -1.2);
    add(new T.CylinderGeometry(0.55, 0.55, 1.2, 20), '#7fb7e6', 0.2, 0.9, 1.5);
    top = 3;
  }
  if (L.k === 'blocks') {
    [
      ['W', -1.6, '#e9b949'],
      ['O', 0, '#e0765c'],
      ['W', 1.6, '#7fb7e6'],
    ].forEach(([ch, bx, col], i) => {
      const b = add(new T.BoxGeometry(1.3, 1.3, 1.3), col, bx, 1.0, 0);
      b.rotation.y = (i - 1) * 0.18;
      const lt = x3Sprite(S.T, ch, { w: 128, h: 128, size: 84, bg: '#fff8e6', fg: '#3a2a00' });
      lt.scale.set(0.95, 0.95, 1);
      lt.position.set(bx, 1.0, 0.95);
      lt.material.depthTest = false;
      lt.renderOrder = 5;
      g.add(lt);
    });
    add(new T.BoxGeometry(1.3, 1.3, 1.3), '#8fcf9a', 0, 2.35, 0).rotation.y = 0.3;
    top = 3.6;
  }
  if (L.k === 'stone') {
    add(new T.CylinderGeometry(1.1, 1.3, 0.5, 28), '#cfe6d4', 0, 0.55, 0);
    const s = add(new T.SphereGeometry(1.2, 28, 20), L.c, 0, 1.9, 0, { roughness: 0.35 });
    const rr = [1.9, 2.5].map(r => {
      const t = new T.Mesh(
        new T.TorusGeometry(r, 0.04, 8, 56),
        new T.MeshBasicMaterial({ color: '#b9e6c8', transparent: true, opacity: 0.6 }),
      );
      t.rotation.x = Math.PI / 2;
      t.position.y = 0.4;
      g.add(t);
      return t;
    });
    S.rt.push((dt, t) => {
      if (calmMotion()) {
        s.scale.setScalar(1);
        return;
      }
      const k = 1 + Math.sin(t * 0.6) * 0.06;
      s.scale.setScalar(k);
      rr.forEach((r, i) => {
        r.scale.setScalar(1 + Math.sin(t * 0.6 - i * 0.8) * 0.05);
      });
    });
    top = 3.6;
  }
  const sp = x3Sprite(S.T, L.n, { w: 420, h: 130, size: 40, bg: S.p.lbl, fg: S.p.lblFg });
  sp.scale.set(3.2, 0.99, 1);
  sp.position.y = top + 0.8;
  sp.material.depthTest = false;
  sp.renderOrder = 10;
  g.add(sp);
  return g;
}

export function set_ISLPOS(value) {
  return (ISLPOS = value);
}
