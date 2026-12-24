import { TAU } from '../core/helpers.js';
import { STAR_GEO, T, add, basic, glowTex, shadowed, sprite, std } from '../three/core.js';

export function hatMesh(id) {
  const g = new T.Group(),
    M = (c, o) => std(c, Object.assign({ roughness: 0.5 }, o || {}));
  let anim = null;
  if (id === 'h-party') {
    add(new T.ConeGeometry(0.27, 0.64, 24), M('#e583ad'), 0, 0.32, 0, g);
    [0.15, 0.37].forEach(y => {
      const b = add(new T.TorusGeometry(0.27 * (1 - y / 0.64) + 0.012, 0.03, 8, 24), M('#ffd978'), 0, y, 0, g);
      b.rotation.x = Math.PI / 2;
    });
    add(new T.SphereGeometry(0.09, 12, 8), M('#f2c14e'), 0, 0.67, 0, g);
  }
  if (id === 'h-flower') {
    const r = add(new T.TorusGeometry(0.34, 0.045, 8, 28), M('#5cbf7f'), 0, 0, 0, g);
    r.rotation.x = Math.PI / 2;
    const c = ['#e583ad', '#ffd978', '#ffffff', '#e0765c', '#b79df0'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      add(new T.SphereGeometry(0.09, 10, 8), M(c[i % 5]), Math.cos(a) * 0.34, 0.03, Math.sin(a) * 0.34, g);
    }
  }
  if (id === 'h-crown') {
    const gm = M('#f2c14e', { metalness: 0.5, roughness: 0.3, side: T.DoubleSide });
    add(new T.CylinderGeometry(0.31, 0.28, 0.2, 24, 1, true), gm, 0, 0.1, 0, g);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      add(new T.ConeGeometry(0.08, 0.2, 8), gm, Math.cos(a) * 0.295, 0.3, Math.sin(a) * 0.295, g);
      add(
        new T.SphereGeometry(0.042, 8, 6),
        M(['#e0765c', '#7fb7e6', '#5cbf7f'][i % 3], { roughness: 0.2 }),
        Math.cos(a + 0.52) * 0.3,
        0.1,
        Math.sin(a + 0.52) * 0.3,
        g,
      );
    }
  }
  if (id === 'h-straw') {
    const st = M('#e8c987', { roughness: 0.85 });
    add(new T.ConeGeometry(0.5, 0.3, 30), st, 0, 0.12, 0, g);
    [0.2, 0.33, 0.45].forEach(r => {
      const q = add(new T.TorusGeometry(r, 0.012, 6, 32), M('#c79f55'), 0, 0.27 - (r / 0.5) * 0.3 + 0.01, 0, g);
      q.rotation.x = Math.PI / 2;
    });
  }
  if (id === 'h-astro') {
    add(
      new T.SphereGeometry(0.6, 26, 18),
      std('#dff1ff', { transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false }),
      0,
      -0.24,
      0,
      g,
    );
    const r = add(new T.TorusGeometry(0.44, 0.07, 10, 30), M('#ffffff', { roughness: 0.35 }), 0, -0.62, 0, g);
    r.rotation.x = Math.PI / 2;
    [-1, 1].forEach(s =>
      add(new T.CylinderGeometry(0.11, 0.11, 0.1, 16), M('#ff7a4d'), s * 0.6, -0.2, 0, g).rotation.set(0, 0, Math.PI / 2),
    );
    add(new T.CylinderGeometry(0.015, 0.015, 0.3, 6), M('#8f8ab8'), 0.3, 0.42, 0, g);
    add(new T.SphereGeometry(0.05, 10, 8), std('#ff5a5a', { emissive: 0xff2222, emissiveIntensity: 0.5 }), 0.3, 0.59, 0, g);
  }
  if (id === 'h-cap') {
    add(new T.SphereGeometry(0.32, 20, 12, 0, TAU, 0, Math.PI / 2), M('#4f9bff'), 0, 0, 0, g);
    const br = add(new T.CylinderGeometry(0.2, 0.2, 0.03, 16, 1, false, 0, Math.PI), M('#ffd95a'), 0, 0.01, 0.3, g);
    br.rotation.y = -Math.PI / 2;
    const p = new T.Group();
    p.position.y = 0.36;
    g.add(p);
    add(new T.CylinderGeometry(0.02, 0.02, 0.1, 6), M('#888'), 0, 0.32, 0, g);
    [0, 1, 2].forEach(k => {
      const b = add(new T.BoxGeometry(0.5, 0.02, 0.1), M(['#ff6b6b', '#ffd95a', '#7bd389'][k]), 0, 0, 0, p);
      b.rotation.y = (k * TAU) / 3;
    });
    anim = (dt, mv) => {
      p.rotation.y += dt * (mv ? 18 : 5);
    };
  }
  if (id === 'h-pirate') {
    const b = add(new T.CylinderGeometry(0.42, 0.42, 0.06, 24), M('#222'), 0, 0.03, 0, g);
    b.scale.set(1.1, 1, 0.7);
    add(new T.SphereGeometry(0.3, 18, 10, 0, TAU, 0, Math.PI / 2), M('#222'), 0, 0.04, 0, g).scale.set(1, 1.1, 0.85);
    add(new T.SphereGeometry(0.07, 10, 8), M('#ffffff'), 0, 0.2, 0.27, g);
  }
  if (id === 'h-wizard') {
    add(new T.CylinderGeometry(0.44, 0.44, 0.04, 24), M('#5b4bc4'), 0, 0.02, 0, g);
    const c = add(new T.ConeGeometry(0.28, 0.85, 20), M('#5b4bc4'), 0, 0.44, -0.03, g);
    c.rotation.x = -0.12;
    for (let k = 0; k < 4; k++) {
      const s = add(
        STAR_GEO(),
        M('#ffd95a', { emissive: 0x553300, emissiveIntensity: 0.4 }),
        Math.cos(k * 1.7) * 0.2,
        0.2 + k * 0.15,
        Math.sin(k * 1.7) * 0.2 + 0.05,
        g,
      );
      s.scale.setScalar(0.12);
    }
  }
  if (id === 'h-top') {
    add(new T.CylinderGeometry(0.42, 0.42, 0.04, 24), M('#2b2b33'), 0, 0.02, 0, g);
    add(new T.CylinderGeometry(0.26, 0.28, 0.5, 24), M('#2b2b33'), 0, 0.27, 0, g);
    add(new T.CylinderGeometry(0.285, 0.285, 0.1, 24), M('#e53950'), 0, 0.1, 0, g);
  }
  if (id === 'h-beanie') {
    add(new T.SphereGeometry(0.33, 20, 12, 0, TAU, 0, Math.PI / 2), M('#4fc3f7'), 0, -0.02, 0, g).scale.y = 1.1;
    const r = add(new T.TorusGeometry(0.32, 0.07, 8, 24), M('#ffffff'), 0, 0, 0, g);
    r.rotation.x = Math.PI / 2;
    add(new T.SphereGeometry(0.12, 12, 10), M('#ffffff', { roughness: 0.95 }), 0, 0.4, 0, g);
  }
  if (id === 'h-cowboy') {
    const b = add(new T.CylinderGeometry(0.55, 0.55, 0.04, 28), M('#b0763c'), 0, 0.02, 0, g);
    b.scale.set(1, 1, 0.85);
    add(new T.CylinderGeometry(0.24, 0.3, 0.36, 20), M('#b0763c'), 0, 0.2, 0, g);
    add(new T.CylinderGeometry(0.305, 0.305, 0.07, 20), M('#5a3d1f'), 0, 0.06, 0, g);
  }
  if (id === 'h-horn') {
    const bd = add(new T.TorusGeometry(0.32, 0.04, 8, 24), M('#ff9fd8'), 0, 0, 0, g);
    bd.rotation.x = Math.PI / 2;
    add(
      new T.ConeGeometry(0.08, 0.5, 12),
      M('#ffd95a', { metalness: 0.4, roughness: 0.25, emissive: 0x664400, emissiveIntensity: 0.3 }),
      0,
      0.25,
      0.18,
      g,
    ).rotation.x = 0.25;
    [-1, 1].forEach(s => add(new T.SphereGeometry(0.08, 8, 6), M('#ffffff'), s * 0.3, 0.05, 0, g));
  }
  g.userData.anim = anim;
  return shadowed(g, true, false);
}

export function petMesh(id) {
  const g = new T.Group(),
    M = (c, o) => std(c, Object.assign({ roughness: 0.5 }, o || {})),
    wings = [];
  let glow = null;
  if (id === 'p-butterfly') {
    add(new T.SphereGeometry(0.05, 8, 6), M('#3a2f55'), 0, 0, 0, g).scale.set(1, 1, 3.5);
    [-1, 1].forEach(s => {
      const w = new T.Group();
      g.add(w);
      const u = add(new T.CircleGeometry(0.22, 16), basic('#b79df0', { side: T.DoubleSide }), s * 0.2, 0, -0.06, w);
      u.rotation.x = -Math.PI / 2;
      const l = add(new T.CircleGeometry(0.15, 14), basic('#e583ad', { side: T.DoubleSide }), s * 0.15, 0, 0.13, w);
      l.rotation.x = -Math.PI / 2;
      wings.push(w);
    });
  }
  if (id === 'p-bee') {
    const b = add(new T.SphereGeometry(0.2, 16, 12), M('#ffd23f'), 0, 0, 0, g);
    b.scale.set(1, 1, 1.3);
    [-0.08, 0.08].forEach(z => add(new T.TorusGeometry(0.19, 0.035, 6, 20), M('#2b2b2b'), 0, 0, z, g));
    [-1, 1].forEach(s => add(new T.SphereGeometry(0.03, 6, 6), basic('#111'), s * 0.08, 0.06, 0.24, g));
    [-1, 1].forEach(s => {
      const w = new T.Group();
      w.position.set(s * 0.08, 0.16, 0);
      g.add(w);
      const m = add(
        new T.CircleGeometry(0.16, 12),
        basic('#ffffff', { transparent: true, opacity: 0.75, side: T.DoubleSide }),
        s * 0.14,
        0,
        0,
        w,
      );
      m.rotation.x = -Math.PI / 2;
      wings.push(w);
    });
  }
  if (id === 'p-hornbill') {
    const bk = M('#23262e');
    add(new T.SphereGeometry(0.17, 16, 12), bk, 0, 0, 0, g).scale.set(0.9, 0.95, 1.45);
    add(new T.SphereGeometry(0.12, 14, 10), bk, 0, 0.13, 0.22, g);
    const bl = add(new T.ConeGeometry(0.055, 0.3, 10), M('#f7b733'), 0, 0.1, 0.42, g);
    bl.rotation.x = Math.PI / 2 + 0.22;
    add(new T.SphereGeometry(0.07, 12, 8), M('#f2603c'), 0, 0.22, 0.3, g).scale.set(0.6, 0.6, 1.5);
    add(new T.SphereGeometry(0.1, 12, 8), M('#ffffff'), 0, -0.08, 0.02, g).scale.set(0.9, 0.8, 1.3);
    const tl = add(new T.BoxGeometry(0.15, 0.02, 0.32), M('#ffffff'), 0, 0.02, -0.36, g);
    tl.rotation.x = 0.15;
    add(new T.BoxGeometry(0.155, 0.022, 0.07), bk, 0, 0.035, -0.4, g).rotation.x = 0.15;
    [-1, 1].forEach(s => {
      add(new T.SphereGeometry(0.022, 8, 6), basic('#ffffff'), s * 0.085, 0.17, 0.29, g);
      add(new T.SphereGeometry(0.012, 6, 6), basic('#111'), s * 0.1, 0.17, 0.3, g);
      const w = new T.Group();
      w.position.set(s * 0.12, 0.05, 0);
      g.add(w);
      add(new T.SphereGeometry(0.17, 12, 8), bk, s * 0.17, 0, 0, w).scale.set(1.1, 0.12, 0.75);
      wings.push(w);
    });
  }
  if (id === 'p-star') {
    const s = add(STAR_GEO(), M('#ffd95a', { emissive: 0x8a6200, emissiveIntensity: 0.6, roughness: 0.3 }), 0, 0, 0, g);
    s.scale.setScalar(0.55);
    [-1, 1].forEach(k => add(new T.SphereGeometry(0.035, 6, 6), basic('#3a2a00'), k * 0.08, 0.05, 0.1, g));
    glow = sprite(glowTex(255, 230, 140), 1.6, { blending: T.AdditiveBlending, opacity: 0.6 });
    g.add(glow);
  }
  if (id === 'p-jelly') {
    add(
      new T.SphereGeometry(0.26, 14, 10, 0, TAU, 0, Math.PI / 2),
      std('#ff9fe0', { transparent: true, opacity: 0.8, emissive: 0xaa3388, emissiveIntensity: 0.4, roughness: 0.2 }),
      0,
      0,
      0,
      g,
    );
    for (let q = 0; q < 5; q++) {
      const a = (q / 5) * TAU;
      add(new T.CylinderGeometry(0.015, 0.008, 0.5, 4), std('#ffc4ef'), Math.cos(a) * 0.14, -0.25, Math.sin(a) * 0.14, g);
    }
    [-1, 1].forEach(k => add(new T.SphereGeometry(0.03, 6, 6), basic('#5a1a4a'), k * 0.08, 0.1, 0.22, g));
    glow = sprite(glowTex(255, 140, 220), 1.3, { blending: T.AdditiveBlending, opacity: 0.5 });
    g.add(glow);
  }
  if (id === 'p-dragon') {
    const gm = M('#7bd389');
    add(new T.SphereGeometry(0.24, 16, 12), gm, 0, 0, 0, g).scale.set(1, 0.95, 1.2);
    add(new T.SphereGeometry(0.18, 14, 10), gm, 0, 0.2, 0.2, g);
    [-1, 1].forEach(s => {
      add(new T.ConeGeometry(0.04, 0.12, 6), M('#fff4c2'), s * 0.08, 0.38, 0.18, g);
      add(new T.SphereGeometry(0.03, 6, 6), basic('#111'), s * 0.07, 0.25, 0.36, g);
      const w = new T.Group();
      w.position.set(s * 0.18, 0.08, -0.05);
      g.add(w);
      const m = add(new T.ConeGeometry(0.16, 0.32, 3), M('#ffb3c7', { side: T.DoubleSide }), s * 0.16, 0, 0, w);
      m.rotation.z = (s * Math.PI) / 2;
      m.scale.z = 0.2;
      wings.push(w);
    });
    const t = add(new T.ConeGeometry(0.08, 0.3, 8), gm, 0, -0.05, -0.3, g);
    t.rotation.x = -Math.PI / 2;
  }
  g.userData = { wings, glow };
  return shadowed(g, true, false);
}
