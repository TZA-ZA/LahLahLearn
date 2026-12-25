import { emo } from '../art/pics';
import { SR, TAU, angDiff } from '../core/helpers.js';
import { T_ } from '../core/language.js';
import { S } from '../core/save.js';
import { DECOR_SLOT } from '../shop/items.js';
import { STAR_GEO, T, W, add, canvasTex, lam, rr, scene, shadowed, sprite, std } from '../three/core.js';
import { collider, freeSpot, nearestIdx, reserve } from '../three/paths.js';
import { START, ZONES } from '../world/zones.js';

/* ================= garden & home ================= */
export function decorMesh(id) {
  const g = new T.Group(),
    M = (c, o) => std(c, o);
  let anim = null;
  if (id === 'd-flowers') {
    add(new T.CylinderGeometry(1.1, 1.2, 0.35, 20), M('#b98a5a'), 0, 0.18, 0, g);
    add(new T.CylinderGeometry(1, 1, 0.05, 20), M('#6b4a2c'), 0, 0.37, 0, g);
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4,
        r = k ? 0.35 + (k % 3) * 0.25 : 0;
      add(
        new T.SphereGeometry(0.16, 10, 8),
        M(['#ff8fb8', '#ffd34d', '#ffffff', '#c9a7ff'][k % 4]),
        Math.cos(a) * r,
        0.62,
        Math.sin(a) * r,
        g,
      );
    }
  }
  if (id === 'd-balloons') {
    add(new T.CylinderGeometry(0.2, 0.26, 0.18, 12), M('#b9793f'), 0, 0.09, 0, g);
    const bs = ['#e0765c', '#f2c14e', '#7fb7e6'].map((c, i) => {
      const b = new T.Group();
      g.add(b);
      add(new T.CylinderGeometry(0.015, 0.015, 2, 4), M('#8a8f8a'), 0, 1, 0, b);
      const o = add(new T.SphereGeometry(0.44, 18, 14), M(c, { roughness: 0.3 }), 0, 2.4, 0, b);
      o.scale.y = 1.2;
      b.rotation.z = (i - 1) * 0.24;
      return b;
    });
    anim = (dt, t) =>
      bs.forEach((b, i) => {
        b.rotation.z = (i - 1) * 0.24 + Math.sin(t * 0.9 + i * 1.7) * 0.06;
      });
  }
  if (id === 'd-windmill') {
    add(new T.CylinderGeometry(0.5, 0.86, 2.6, 14), M('#f6e3c0'), 0, 1.3, 0, g);
    add(new T.ConeGeometry(0.7, 0.72, 14), M('#e0765c'), 0, 2.96, 0, g);
    const hub = new T.Group();
    hub.position.set(0, 2.35, 0.66);
    g.add(hub);
    add(new T.SphereGeometry(0.14, 10, 8), M('#f2c14e'), 0, 0, 0, hub);
    for (let i = 0; i < 4; i++) {
      const a = new T.Group();
      add(new T.BoxGeometry(0.36, 1.35, 0.05), M('#fff8e6'), 0, 0.78, 0, a);
      a.rotation.z = (i * Math.PI) / 2;
      hub.add(a);
    }
    anim = dt => {
      hub.rotation.z -= dt * 1.2;
    };
  }
  if (id === 'd-snowman') {
    add(new T.SphereGeometry(0.75, 18, 14), M('#ffffff'), 0, 0.7, 0, g);
    add(new T.SphereGeometry(0.52, 18, 14), M('#ffffff'), 0, 1.75, 0, g);
    add(new T.SphereGeometry(0.38, 16, 12), M('#ffffff'), 0, 2.5, 0, g);
    const n = add(new T.ConeGeometry(0.08, 0.4, 8), M('#ff8a3d'), 0, 2.5, 0.5, g);
    n.rotation.x = Math.PI / 2;
    [-0.13, 0.13].forEach(x => add(new T.SphereGeometry(0.05, 6, 6), M('#222'), x, 2.62, 0.33, g));
    add(new T.CylinderGeometry(0.3, 0.3, 0.4, 14), M('#333'), 0, 2.95, 0, g);
    add(new T.CylinderGeometry(0.45, 0.45, 0.05, 14), M('#333'), 0, 2.77, 0, g);
    const sc = add(new T.TorusGeometry(0.4, 0.09, 8, 20), M('#e53935'), 0, 2.15, 0, g);
    sc.rotation.x = Math.PI / 2;
  }
  if (id === 'd-fountain') {
    add(new T.CylinderGeometry(1.25, 1.35, 0.4, 24), M('#b9c4cc'), 0, 0.2, 0, g);
    add(new T.CylinderGeometry(1.1, 1.1, 0.1, 24), M('#7fc8ee', { roughness: 0.1 }), 0, 0.42, 0, g);
    add(new T.CylinderGeometry(0.18, 0.25, 1.1, 12), M('#a5b1ba'), 0, 0.9, 0, g);
    add(new T.CylinderGeometry(0.6, 0.35, 0.22, 20), M('#b9c4cc'), 0, 1.5, 0, g);
    const dr = [];
    for (let i = 0; i < 10; i++) {
      const d = add(new T.SphereGeometry(0.07, 6, 5), M('#cfeeff', { roughness: 0.1 }), 0, 1.7, 0, g);
      d.userData = { a: (i / 10) * TAU, ph: i / 10 };
      dr.push(d);
    }
    const pl = (d, u) => {
      const r = 0.08 + u * 0.7;
      d.position.set(Math.cos(d.userData.a) * r, 1.7 + Math.sin(u * Math.PI) * 0.5 - u * 0.9, Math.sin(d.userData.a) * r);
    };
    anim = (dt, t) => dr.forEach(d => pl(d, (t * 0.55 + d.userData.ph) % 1));
  }
  if (id === 'd-trophy') {
    add(new T.CylinderGeometry(0.7, 0.85, 0.36, 20), M('#9a5f2c'), 0, 0.18, 0, g);
    add(new T.CylinderGeometry(0.45, 0.55, 0.5, 20), M('#b9793f'), 0, 0.6, 0, g);
    const st = add(
      STAR_GEO(),
      M('#f2c14e', { metalness: 0.5, roughness: 0.25, emissive: 0x5a3d00, emissiveIntensity: 0.35 }),
      0,
      1.75,
      0,
      g,
    );
    st.scale.setScalar(1.5);
    anim = dt => {
      st.rotation.y += dt * 0.8;
    };
  }
  if (id === 'd-rainbow') {
    ['#e0765c', '#f2a04e', '#f2c14e', '#5cbf7f', '#7fb7e6', '#b79df0'].forEach((c, i) =>
      add(new T.TorusGeometry(2.1 - i * 0.17, 0.09, 8, 40, Math.PI), M(c), 0, 0, 0, g),
    );
    [-1, 1].forEach(s => add(new T.SphereGeometry(0.45, 14, 10), M('#ffffff', { roughness: 0.9 }), s * 1.65, 0.25, 0, g));
  }
  if (id === 'd-swing') {
    const fm = M('#ff8a65');
    [-1.1, 1.1].forEach(x => {
      [-0.5, 0.5].forEach(z => {
        const l = add(new T.CylinderGeometry(0.06, 0.06, 2.6, 6), fm, x, 1.25, z * 0.9, g);
        l.rotation.x = z > 0 ? -0.35 : 0.35;
      });
    });
    const bar = add(new T.CylinderGeometry(0.07, 0.07, 2.4, 6), fm, 0, 2.45, 0, g);
    bar.rotation.z = Math.PI / 2;
    const sw = new T.Group();
    sw.position.y = 2.45;
    g.add(sw);
    [-0.3, 0.3].forEach(x => add(new T.CylinderGeometry(0.015, 0.015, 1.7, 4), M('#888'), x, -0.85, 0, sw));
    add(new T.BoxGeometry(0.8, 0.08, 0.35), M('#7cc8ff'), 0, -1.7, 0, sw);
    anim = (dt, t) => {
      sw.rotation.x = Math.sin(t * 1.8) * 0.5;
    };
  }
  if (id === 'd-pool') {
    add(new T.CylinderGeometry(1.3, 1.3, 0.45, 28, 1, true), M('#7cc8ff', { side: T.DoubleSide }), 0, 0.22, 0, g);
    const ring = add(new T.TorusGeometry(1.3, 0.16, 10, 28), M('#ff9fc8'), 0, 0.45, 0, g);
    ring.rotation.x = Math.PI / 2;
    const w = add(new T.CircleGeometry(1.25, 28), M('#5fd4f0', { roughness: 0.05 }), 0, 0.36, 0, g);
    w.rotation.x = -Math.PI / 2;
    const duck = add(new T.SphereGeometry(0.18, 10, 8), M('#ffd23f'), 0.4, 0.45, 0.2, g);
    anim = (dt, t) => {
      duck.position.set(Math.cos(t * 0.6) * 0.6, 0.45 + Math.sin(t * 2) * 0.02, Math.sin(t * 0.6) * 0.6);
    };
  }
  g.userData.anim = anim;
  return shadowed(g, true, false);
}

function homeMesh(id) {
  const g = new T.Group(),
    M = (c, o) => std(c, Object.assign({ roughness: 0.7 }, o || {}));
  if (id === 'home-tent') {
    const t = add(new T.ConeGeometry(1.9, 2.4, 4), M('#ff9f5a'), 0, 1.2, 0, g);
    t.rotation.y = Math.PI / 4;
    add(new T.ConeGeometry(0.62, 1.4, 4, 1, true), M('#5a3d1f', { side: T.DoubleSide }), 0, 0.7, 1.02, g).rotation.y = Math.PI / 4;
    add(new T.CylinderGeometry(0.04, 0.04, 0.7, 5), M('#8d6e43'), 0, 2.6, 0, g);
    add(new T.PlaneGeometry(0.5, 0.32), M('#ffe066', { side: T.DoubleSide }), 0.25, 2.8, 0, g);
  }
  if (id === 'home-cottage') {
    add(new T.BoxGeometry(3.4, 2.2, 2.8), M('#fff1d6'), 0, 1.1, 0, g);
    const rf = add(new T.ConeGeometry(2.7, 1.6, 4), M('#e0765c'), 0, 3.0, 0, g);
    rf.rotation.y = Math.PI / 4;
    add(new T.BoxGeometry(0.8, 1.3, 0.08), M('#8d5a34'), 0, 0.65, 1.42, g);
    [-1, 1].forEach(x =>
      add(new T.BoxGeometry(0.6, 0.6, 0.08), M('#9fd8f0', { emissive: 0x335566, emissiveIntensity: 0.2 }), x * 1.05, 1.35, 1.42, g),
    );
    add(new T.BoxGeometry(0.4, 1, 0.4), M('#b0745a'), 1, 3.2, -0.4, g);
  }
  if (id === 'home-tree') {
    add(new T.CylinderGeometry(0.55, 0.8, 3.4, 12), M('#8d5a34'), 0, 1.7, 0, g);
    add(new T.SphereGeometry(2.6, 20, 14), M('#5fbd86'), 0, 5.4, 0, g);
    add(new T.CylinderGeometry(1.8, 1.8, 0.2, 16), M('#c48a52'), 0, 3.4, 0, g);
    add(new T.BoxGeometry(2.2, 1.5, 1.8), M('#ffe3b0'), 0, 4.2, 0.4, g);
    const rf = add(new T.ConeGeometry(1.8, 1, 4), M('#ff7d6b'), 0, 5.4, 0.4, g);
    rf.rotation.y = Math.PI / 4;
    add(new T.BoxGeometry(0.5, 0.7, 0.06), M('#8d5a34'), 0, 3.95, 1.32, g);
    for (let k = 0; k < 6; k++) {
      add(new T.BoxGeometry(0.7, 0.06, 0.14), M('#c48a52'), 0.8, 0.4 + k * 0.55, 0.75, g);
    }
    [-0.45, 0.45].forEach(x => add(new T.CylinderGeometry(0.04, 0.04, 3.4, 5), M('#c48a52'), 0.8 + x, 1.7, 0.75, g));
  }
  if (id === 'home-castle') {
    const wl = M('#f3ecff');
    add(new T.BoxGeometry(3.6, 2.6, 2.8), wl, 0, 1.3, 0, g);
    [
      [-1.9, -1.4],
      [1.9, -1.4],
      [-1.9, 1.4],
      [1.9, 1.4],
    ].forEach(([x, z], k) => {
      add(new T.CylinderGeometry(0.62, 0.68, 3.6, 14), wl, x, 1.8, z, g);
      add(new T.ConeGeometry(0.85, 1.5, 14), M(['#ff8fb8', '#7cc8ff', '#ffd95a', '#7bd389'][k]), x, 4.35, z, g);
    });
    add(new T.BoxGeometry(1, 1.5, 0.1), M('#7b5ac9'), 0, 0.75, 1.42, g);
    for (let k = 0; k < 5; k++) add(new T.BoxGeometry(0.4, 0.4, 0.4), wl, -1.4 + k * 0.7, 2.8, 1.25, g);
  }
  return shadowed(g, true, true);
}

export function buildGarden() {
  const Z = ZONES[0];
  let best = null,
    bd = 1e9;
  for (let g = 0; g < 500; g++) {
    const a = SR() * TAU,
      d = 8 + SR() * (Z.r - 15),
      x = Z.c[0] + Math.cos(a) * d,
      z = Z.c[1] + Math.sin(a) * d;
    if (!freeSpot(x, z, 6.2, 2.5)) continue;
    const dd = Math.hypot(x - START[0], z - START[1]);
    if (dd < bd && dd > 8) {
      bd = dd;
      best = [x, z];
    }
  }
  GARDEN.c = best || [-12, 8];
  const [cx, cz] = GARDEN.c,
    r = GARDEN.r;
  const toPath = W.path[nearestIdx(cx, cz)];
  GARDEN.open = Math.atan2(toPath[1] - cz, toPath[0] - cx);
  const wm = std('#fff4e0', { roughness: 0.7 }),
    posts = [];
  for (let a = 0; a < TAU; a += 0.16) {
    if (Math.abs(angDiff(a, GARDEN.open)) < 0.36) continue;
    posts.push(a);
  }
  const pg = new T.CylinderGeometry(0.09, 0.1, 1, 6);
  posts.forEach(a => {
    const x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    add(pg, wm, x, 0.5, z).castShadow = true;
    collider(x, z, 0.28);
  });
  for (let k = 0; k < posts.length - 1; k++) {
    const a = posts[k],
      b = posts[k + 1];
    if (b - a > 0.3) continue;
    const x1 = cx + Math.cos(a) * r,
      z1 = cz + Math.sin(a) * r,
      x2 = cx + Math.cos(b) * r,
      z2 = cz + Math.sin(b) * r;
    [0.45, 0.8].forEach(y => {
      const m = add(new T.BoxGeometry(0.06, 0.1, Math.hypot(x2 - x1, z2 - z1) + 0.05), wm, (x1 + x2) / 2, y, (z1 + z2) / 2);
      m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    });
  }
  const soil = add(new T.CircleGeometry(r - 0.3, 48), lam('#a8dd8c', { polygonOffset: true, polygonOffsetFactor: -1 }), cx, 0.012, cz);
  soil.rotation.x = -Math.PI / 2;
  soil.receiveShadow = true;
  const hs = canvasTex(512, 160, c => {
    const g = c.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#ffa6c9');
    g.addColorStop(1, '#f2789f');
    c.fillStyle = g;
    rr(c, 4, 4, 504, 152, 30);
    c.fill();
    c.fillStyle = '#fff';
    c.font = '700 60px Fredoka,system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    emo(c, '🏡', 78, 80, 92);
    c.fillText(T_('My Garden'), 300, 84, 300);
  });
  const a = GARDEN.open,
    sg = sprite(hs, 3.4);
  sg.scale.set(3.4, 1.06, 1);
  sg.position.set(cx + Math.cos(a) * (r + 0.2), 2.3, cz + Math.sin(a) * (r + 0.2));
  scene.add(sg);
  reserve(cx, cz, r + 1.8);
  const gift = new T.Group(),
    gm = std('#7cc8ff', { roughness: 0.4 }),
    rb = std('#ff5c8a', { roughness: 0.4 });
  add(new T.BoxGeometry(1, 0.9, 1), gm, 0, 0.45, 0, gift);
  add(new T.BoxGeometry(1.04, 0.92, 0.2), rb, 0, 0.45, 0, gift);
  add(new T.BoxGeometry(0.2, 0.92, 1.04), rb, 0, 0.45, 0, gift);
  [-1, 1].forEach(s => {
    const b = add(new T.TorusGeometry(0.2, 0.07, 8, 16), rb, s * 0.18, 1.0, 0, gift);
    b.rotation.y = Math.PI / 2;
    b.rotation.x = s * 0.5;
  });
  shadowed(gift);
  gift.position.set(cx + Math.cos(a) * 2, 0, cz + Math.sin(a) * 2);
  scene.add(gift);
  W.gift = gift;
  gift.visible = !S.daily.gift;
  W.homeCol = collider(cx - Math.cos(a) * 2.6, cz - Math.sin(a) * 2.6, 1.9);
  syncHome();
  syncDecor();
}

export function syncHome() {
  const id = S.owned[S.equip.home] ? S.equip.home : 'home-tent';
  if (W.homeM && W.homeM.userData.id === id) return;
  if (W.homeM && W.homeM.parent) W.homeM.parent.remove(W.homeM);
  const m = homeMesh(id),
    a = GARDEN.open;
  m.userData.id = id;
  m.position.set(GARDEN.c[0] - Math.cos(a) * 2.6, 0, GARDEN.c[1] - Math.sin(a) * 2.6);
  m.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
  const s = id === 'home-tree' ? 0.62 : id === 'home-castle' ? 0.75 : 0.85;
  m.scale.setScalar(s);
  scene.add(m);
  W.homeM = m;
}

export function syncDecor() {
  Object.keys(W.decor).forEach(id => {
    if (!S.owned[id]) {
      const o = W.decor[id];
      if (o.parent) o.parent.remove(o);
      delete W.decor[id];
    }
  });
  Object.keys(DECOR_SLOT)
    .concat(['d-rainbow'])
    .forEach(id => {
      if (!S.owned[id] || W.decor[id]) return;
      const m = decorMesh(id),
        a0 = GARDEN.open;
      if (id === 'd-rainbow') {
        const r = GARDEN.r;
        m.position.set(GARDEN.c[0] + Math.cos(a0) * r, 0, GARDEN.c[1] + Math.sin(a0) * r);
        m.rotation.y = Math.atan2(Math.cos(a0), Math.sin(a0));
        m.scale.setScalar(0.85);
      } else {
        const s = DECOR_SLOT[id],
          a = a0 + (s < 4 ? -1 : 1) * (0.9 + (s % 4) * 0.42),
          r = 3.6;
        m.position.set(GARDEN.c[0] + Math.cos(a) * r, 0, GARDEN.c[1] + Math.sin(a) * r);
        m.rotation.y = Math.atan2(GARDEN.c[0] - m.position.x, GARDEN.c[1] - m.position.z);
        m.scale.setScalar(0.6);
        collider(m.position.x, m.position.z, 0.75);
      }
      scene.add(m);
      W.decor[id] = m;
    });
}

export const GARDEN = { c: [0, 0], r: 5.4, open: 0 };
