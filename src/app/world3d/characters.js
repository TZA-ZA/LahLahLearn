import { buddy3D, pipMesh } from '../../shared/buddies.js';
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

export function buddyMesh(T, k) {
  if (k !== 'fox' && k !== 'cloud') return pipMesh(T);
  const B = buddy3D(T, k, false),
    g = B.root;
  g.userData = B;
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
  const sp = x3Sprite(S.T, L.n, { w: 560, h: 130, size: 58, bg: S.p.lbl, fg: S.p.lblFg });
  sp.scale.set(5.4, 1.25, 1);
  sp.position.y = top + 0.8;
  sp.material.depthTest = false;
  sp.renderOrder = 10;
  g.add(sp);
  return g;
}

export function set_ISLPOS(value) {
  return (ISLPOS = value);
}
