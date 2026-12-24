import { x3Shade } from './scenery.js';
import { x3Mat } from './stage.js';

/* ---- Treasures in My World: hats for the buddy, a butterfly friend, decorations the child places ---- */
const RW_HAT_Y = { pip: [1.4, 0, 1], cloud: [1.73, 0.02, 0.97], fox: [1.87, 0.02, 1.1] };

/* top of each buddy's head: [height, forward, size] */
export function rwHatMesh(T, id, k) {
  const g = new T.Group(),
    M = (c, o) => x3Mat(T, c, Object.assign({ roughness: 0.55 }, o || {}));
  let dy = 0;
  if (id === 'hat-party') {
    const c = new T.Mesh(new T.ConeGeometry(0.27, 0.64, 24), M('#e583ad'));
    c.position.y = 0.32;
    g.add(c);
    [0.15, 0.37].forEach(y => {
      const b = new T.Mesh(new T.TorusGeometry(0.27 * (1 - y / 0.64) + 0.012, 0.03, 8, 28), M('#ffd978'));
      b.rotation.x = Math.PI / 2;
      b.position.y = y;
      g.add(b);
    });
    const p = new T.Mesh(new T.SphereGeometry(0.09, 14, 10), M('#f2c14e'));
    p.position.y = 0.67;
    g.add(p);
    const br = new T.Mesh(new T.TorusGeometry(0.28, 0.04, 8, 28), M('#7fb7e6'));
    br.rotation.x = Math.PI / 2;
    br.position.y = 0.02;
    g.add(br);
  }
  if (id === 'hat-flower') {
    dy = -0.07;
    const r = new T.Mesh(new T.TorusGeometry(0.37, 0.045, 8, 32), M('#5cbf7f'));
    r.rotation.x = Math.PI / 2;
    g.add(r);
    const cols = ['#e583ad', '#ffd978', '#ffffff', '#e0765c', '#b79df0'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832,
        f = new T.Mesh(new T.SphereGeometry(0.09, 12, 10), M(cols[i % 5]));
      f.position.set(Math.cos(a) * 0.37, 0.03, Math.sin(a) * 0.37);
      g.add(f);
    }
  }
  if (id === 'hat-crown') {
    dy = -0.03;
    const gold = M('#f2c14e', { metalness: 0.5, roughness: 0.3 });
    gold.side = T.DoubleSide;
    const b = new T.Mesh(new T.CylinderGeometry(0.31, 0.28, 0.2, 28, 1, true), gold);
    b.position.y = 0.1;
    g.add(b);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832,
        s = new T.Mesh(new T.ConeGeometry(0.08, 0.2, 10), gold);
      s.position.set(Math.cos(a) * 0.295, 0.3, Math.sin(a) * 0.295);
      g.add(s);
      const j = new T.Mesh(new T.SphereGeometry(0.042, 10, 8), M(['#e0765c', '#7fb7e6', '#5cbf7f'][i % 3], { roughness: 0.2 }));
      j.position.set(Math.cos(a + 0.52) * 0.3, 0.1, Math.sin(a + 0.52) * 0.3);
      g.add(j);
    }
  }
  const H = RW_HAT_Y[k] || RW_HAT_Y.pip;
  g.position.set(0, H[0] + dy * H[2], H[1]);
  g.scale.setScalar(H[2]);
  x3Shade(g);
  return g;
}

export function rwPalMesh(T) {
  const g = new T.Group(),
    M = c => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
  const b = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), M('#3a2f55'));
  b.scale.set(1, 1, 3.6);
  g.add(b);
  const wings = [-1, 1].map(s => {
    const w = new T.Group(),
      up = new T.Mesh(new T.CircleGeometry(0.22, 18), M('#b79df0'));
    up.scale.set(1, 0.85, 1);
    up.rotation.x = -Math.PI / 2;
    up.position.set(s * 0.2, 0, -0.07);
    const lo = new T.Mesh(new T.CircleGeometry(0.15, 16), M('#e583ad'));
    lo.rotation.x = -Math.PI / 2;
    lo.position.set(s * 0.15, 0, 0.13);
    w.add(up, lo);
    g.add(w);
    return w;
  });
  g.userData.wings = wings;
  return g;
}

export function rwDecoMesh(T, id) {
  const g = new T.Group(),
    M = (c, o) => x3Mat(T, c, Object.assign({ roughness: 0.6 }, o || {})),
    add = (geo, col, x, y, z, o, par) => {
      const m = new T.Mesh(geo, M(col, o));
      m.position.set(x, y, z);
      (par || g).add(m);
      return m;
    };
  let anim = null;
  if (id === 'd-balloons') {
    add(new T.CylinderGeometry(0.2, 0.26, 0.18, 14), '#b9793f', 0, 0.09, 0);
    const bs = ['#e0765c', '#f2c14e', '#7fb7e6'].map((c, i) => {
      const b = new T.Group();
      add(new T.CylinderGeometry(0.015, 0.015, 2, 6), '#8a8f8a', 0, 1, 0, null, b);
      const o = add(new T.SphereGeometry(0.44, 20, 16), c, 0, 2.4, 0, { roughness: 0.3 }, b);
      o.scale.y = 1.2;
      b.rotation.z = (i - 1) * 0.24;
      b.rotation.x = i === 1 ? -0.14 : 0.1;
      g.add(b);
      return b;
    });
    anim = (dt, t) =>
      bs.forEach((b, i) => {
        b.rotation.z = (i - 1) * 0.24 + Math.sin(t * 0.9 + i * 1.7) * 0.05;
      });
  }
  if (id === 'd-rainbow') {
    ['#e0765c', '#f2a04e', '#f2c14e', '#5cbf7f', '#7fb7e6', '#b79df0'].forEach((c, i) => {
      const m = new T.Mesh(new T.TorusGeometry(2.7 - i * 0.21, 0.115, 10, 44, Math.PI), M(c, { roughness: 0.5 }));
      g.add(m);
    });
    [-1, 1].forEach(s =>
      [
        [0, 0.32, 0, 0.62],
        [0.45, 0.26, 0.22, 0.46],
        [-0.45, 0.26, -0.12, 0.46],
      ].forEach(([x, y, z, r]) => add(new T.SphereGeometry(r, 16, 12), '#ffffff', s * 2.2 + x, y, z, { roughness: 0.9 })),
    );
  }
  if (id === 'd-windmill') {
    add(new T.CylinderGeometry(0.5, 0.86, 2.6, 16), '#f6e3c0', 0, 1.3, 0);
    add(new T.ConeGeometry(0.7, 0.72, 16), '#e0765c', 0, 2.96, 0);
    add(new T.BoxGeometry(0.5, 0.85, 0.1), '#b9793f', 0, 0.42, 0.8);
    const hub = new T.Group();
    hub.position.set(0, 2.35, 0.66);
    g.add(hub);
    add(new T.SphereGeometry(0.14, 12, 10), '#f2c14e', 0, 0, 0, null, hub);
    for (let i = 0; i < 4; i++) {
      const a = new T.Group();
      add(new T.BoxGeometry(0.36, 1.35, 0.05), '#fff8e6', 0, 0.78, 0, null, a);
      a.rotation.z = (i * Math.PI) / 2;
      hub.add(a);
    }
    anim = dt => {
      hub.rotation.z -= dt * 0.7;
    };
  }
  if (id === 'd-fountain') {
    add(new T.CylinderGeometry(1.5, 1.6, 0.4, 32), '#b9c4cc', 0, 0.2, 0);
    add(new T.CylinderGeometry(1.32, 1.32, 0.1, 32), '#7fc8ee', 0, 0.42, 0, { roughness: 0.15, transparent: true, opacity: 0.85 });
    add(new T.CylinderGeometry(0.2, 0.28, 1.1, 14), '#a5b1ba', 0, 0.9, 0);
    add(new T.CylinderGeometry(0.76, 0.4, 0.25, 24), '#b9c4cc', 0, 1.5, 0);
    add(new T.CylinderGeometry(0.63, 0.63, 0.06, 24), '#7fc8ee', 0, 1.63, 0, { roughness: 0.15, transparent: true, opacity: 0.85 });
    const drops = [];
    for (let i = 0; i < 10; i++) {
      const d = add(new T.SphereGeometry(0.07, 8, 6), '#cfeeff', 0, 1.7, 0, { roughness: 0.1, transparent: true, opacity: 0.9 });
      d.userData = { a: (i / 10) * 6.2832, ph: i / 10 };
      drops.push(d);
    }
    const place = (d, u) => {
      const r = 0.08 + u * 0.8;
      d.position.set(Math.cos(d.userData.a) * r, 1.7 + Math.sin(u * Math.PI) * 0.6 - u * 0.95, Math.sin(d.userData.a) * r);
    };
    drops.forEach(d => place(d, d.userData.ph));
    anim = (dt, t) => drops.forEach(d => place(d, (t * 0.55 + d.userData.ph) % 1));
  }
  if (id === 'd-trophy') {
    add(new T.CylinderGeometry(0.76, 0.9, 0.36, 24), '#9a5f2c', 0, 0.18, 0);
    add(new T.CylinderGeometry(0.5, 0.6, 0.5, 24), '#b9793f', 0, 0.6, 0);
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 + Math.PI / 2,
        r = i % 2 ? 0.38 : 0.9;
      sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    geo.center();
    const st = new T.Mesh(geo, M('#f2c14e', { metalness: 0.45, roughness: 0.28, emissive: 0x5a3d00, emissiveIntensity: 0.3 }));
    st.position.y = 1.9;
    g.add(st);
    anim = dt => {
      st.rotation.y += dt * 0.6;
    };
  }
  g.userData.anim = anim;
  x3Shade(g);
  return g;
}
