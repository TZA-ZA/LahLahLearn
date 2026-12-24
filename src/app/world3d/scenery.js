import { calmMotion } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { x3CloudTex, x3GlowTex, x3GroundTex, x3MoonTex, x3SunTex } from './textures.js';

export function x3Sprite(T, txt, { w = 128, h = 128, size = 84, bg = '#f2c14e', fg = '#3a2a00' } = {}) {
  txt = tr(String(txt));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.beginPath();
  if (w > h && x.roundRect) x.roundRect(6, 6, w - 12, h - 12, (h - 12) / 2);
  else x.arc(w / 2, h / 2, Math.min(w, h) / 2 - 6, 0, 7);
  x.fill();
  x.lineWidth = 5;
  x.strokeStyle = 'rgba(255,255,255,.85)';
  x.stroke();
  x.fillStyle = fg;
  x.font = `600 ${size}px Fredoka, Nunito, sans-serif`;
  if (w > h)
    while (size > 12 && x.measureText(txt).width > w - h * 0.7) {
      size -= 2;
      x.font = `600 ${size}px Fredoka, Nunito, sans-serif`;
    }
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(txt, w / 2, h / 2 + 4);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
  return sp;
}

export function x3Blob(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(20,45,30,.5)');
  g.addColorStop(0.45, 'rgba(20,45,30,.28)');
  g.addColorStop(1, 'rgba(20,45,30,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

export function x3Sky(S) {
  const T = S.T,
    p = S.p,
    cam = S.camera,
    scene = S.scene;
  scene.add(cam);
  const near = new T.Group();
  near.position.z = -6;
  cam.add(near);
  const items = [];
  const tx = [x3CloudTex(T, p, 1), x3CloudTex(T, p, 2), x3CloudTex(T, p, 3)];
  [
    [-0.9, -1.02, 0.7, 0],
    [0.92, -1.04, 0.74, 1],
    [-1.14, -0.5, 0.56, 2],
    [1.16, -0.4, 0.58, 0],
    [-1.12, 0.18, 0.52, 1],
    [1.14, 0.3, 0.52, 2],
    [-1.02, 0.9, 0.46, 2],
    [1.04, 0.94, 0.46, 1],
    [0, -1.28, 0.58, 2],
    [-0.46, -1.2, 0.5, 1],
    [0.5, -1.22, 0.5, 0],
    [-1.2, -0.95, 0.5, 2],
    [1.2, -0.98, 0.5, 1],
  ].forEach(([sx, sy, sz, k]) => {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx[k], transparent: true, depthWrite: false, fog: false }));
    near.add(sp);
    items.push({ sp, sx, sy, size: sz, ph: Math.random() * 6 });
  });
  const TCH = (() => {
    try {
      return matchMedia('(pointer:coarse),(hover:none)').matches;
    } catch (e) {
      return false;
    }
  })();
  S.skyUpdate = t => {
    const H = 6 * Math.tan((cam.fov * Math.PI) / 360),
      W = H * cam.aspect,
      off = cam.aspect < 0.85 || TCH;
    items.forEach((o, i) => {
      o.sp.visible = !off;
      if (off) return;
      o.sp.material.opacity = 0.6;
      o.sp.position.set(o.sx * W, o.sy * H + (calmMotion() ? 0 : Math.sin(t * 0.5 + o.ph) * H * 0.012), 0);
      const sz = o.size * H;
      o.sp.scale.set(sz * 2, sz, 1);
    });
  };
  S.skyUpdate(0);
}

export function x3Heavens(S) {
  const T = S.T,
    p = S.p,
    scene = S.scene,
    D = 150;
  const sprite = (tex, x, y, z, sx, sy, o = {}) => {
    const m = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: tex, transparent: true, depthWrite: false, fog: false }, o)));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, 1);
    scene.add(m);
    return m;
  };
  if (p.dark) {
    sprite(x3MoonTex(T), -0.62 * D, 24, -0.78 * D, 70, 70);
    const n = 320,
      pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832,
        e = Math.random() * 0.95,
        r = 210;
      pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.6 + 4, Math.sin(a) * Math.cos(e) * r], i * 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({
      color: 0xfff1c0,
      size: 2.4,
      sizeAttenuation: false,
      map: x3GlowTex(T, '#ffffff'),
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const st = new T.Points(g, mat);
    st.frustumCulled = false;
    scene.add(st);
    S.rt.push((dt, t) => {
      mat.opacity = calmMotion() ? 0.9 : 0.75 + Math.sin(t * 1.7) * 0.2;
    });
  } else {
    sprite(x3SunTex(T), 0.58 * D, 24, -0.8 * D, 130, 130);
  }
  const ct = [x3CloudTex(T, p, 4), x3CloudTex(T, p, 5), x3CloudTex(T, p, 6)];
  const bodyA = Math.atan2(p.dark ? -0.78 : -0.8, p.dark ? -0.62 : 0.58);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.2832 + Math.random() * 0.2,
      r = 105 + Math.random() * 60,
      sz = 34 + Math.random() * 40;
    if (Math.abs(Math.atan2(Math.sin(a - bodyA), Math.cos(a - bodyA))) < 0.6) continue;
    sprite(ct[i % 3], Math.cos(a) * r, sz * 0.12 + Math.random() * 18, Math.sin(a) * r, sz * 2, sz, {
      opacity: p.dark ? 0.9 : 0.95,
      fog: true,
    });
  }
}

export function x3Shade(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material) return;
    if (o.userData.ns) {
      o.receiveShadow = !!o.userData.rs;
      return;
    }
    if (o.material.isMeshBasicMaterial || o.material.transparent) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
}

function x3Decor(S, R, y0, ok, reg) {
  const T = S.T,
    p = S.p,
    scene = S.scene,
    dark = p.dark,
    dm = new T.Object3D(),
    cc = new T.Color(),
    A = (R * R) / 324;
  const pick = (n, a, b) => {
    const o = [];
    let g = 0;
    while (o.length < n && g++ < n * 40) {
      const an = Math.random() * 6.2832,
        r = a + Math.sqrt(Math.random()) * (b - a),
        x = Math.cos(an) * r,
        z = Math.sin(an) * r;
      if (ok(x, z, r, 1)) o.push([x, z]);
    }
    return o;
  };
  /* a few soft round bushes */
  {
    const BC = dark ? ['#3a8a74', '#46997f', '#3d8f8f'] : ['#6cc58c', '#7fd29a', '#5fba8c'],
      bu = pick(Math.min(44, Math.round(5 * A)), 4, R - 2.5),
      m = new T.InstancedMesh(
        new T.SphereGeometry(0.6, 22, 16),
        new T.MeshLambertMaterial({ color: 0xffffff, emissive: p.tree2 }),
        Math.max(1, bu.length * 2),
      );
    bu.forEach(([x, z], i) => {
      const b0 = 0.85 + Math.random() * 0.4;
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * 6.2832,
          d = k ? 0.5 * b0 : 0,
          s0 = (k ? 0.7 : 1) * b0;
        dm.position.set(x + Math.cos(a) * d, y0 + 0.3 * s0, z + Math.sin(a) * d);
        dm.rotation.set(0, 0, 0);
        dm.scale.set(s0, s0 * 0.78, s0);
        dm.updateMatrix();
        m.setMatrixAt(i * 2 + k, dm.matrix);
        cc.set(BC[i % 3]);
        m.setColorAt(i * 2 + k, cc);
      }
    });
    scene.add(m);
  }
  /* butterflies (daytime, open island only so they don't distract in games) */
  if (!dark && R > 24) {
    const n = Math.min(12, Math.round(2 + 2 * A)),
      cols = ['#ff9fcb', '#ffd34d', '#9ad7ff', '#c9a7ff', '#ffffff'],
      bf = [];
    for (let i = 0; i < n; i++) {
      const g = new T.Group(),
        mat = new T.MeshBasicMaterial({ color: cols[i % 5], side: T.DoubleSide }),
        wings = [1, -1].map(sd => {
          const pv = new T.Group(),
            w = new T.Mesh(new T.CircleGeometry(0.17, 8), mat);
          w.scale.set(1, 0.8, 1);
          w.rotation.x = -Math.PI / 2;
          w.position.x = 0.15 * sd;
          pv.add(w);
          g.add(pv);
          return pv;
        });
      const body = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.2, 6), new T.MeshBasicMaterial({ color: 0x5a4a3a }));
      body.rotation.x = Math.PI / 2;
      g.add(body);
      g.userData.ns = 1;
      scene.add(g);
      const a0 = Math.random() * 6.2832,
        r0 = Math.random() * (R - 5) + 1;
      bf.push({
        g,
        wings,
        cx: Math.cos(a0) * r0,
        cz: Math.sin(a0) * r0,
        rad: 0.9 + Math.random() * 2.2,
        sp: 0.35 + Math.random() * 0.35,
        ph: Math.random() * 6,
        h: y0 + 1 + Math.random() * 1.1,
      });
    }
    reg((dt, t) => {
      if (calmMotion()) return;
      bf.forEach(b => {
        const a = t * b.sp + b.ph,
          x = b.cx + Math.cos(a) * b.rad,
          z = b.cz + Math.sin(a) * b.rad;
        b.g.position.set(x, b.h + Math.sin(t * 1.7 + b.ph) * 0.3, z);
        b.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        const f = Math.sin(t * 16 + b.ph) * 0.9;
        b.wings[0].rotation.z = f;
        b.wings[1].rotation.z = -f;
      });
    });
  }
}

function x3Tier(T, r, h) {
  const P = [
    [0.001, 0],
    [r * 0.72, 0],
    [r * 0.92, h * 0.03],
    [r, h * 0.12],
  ];
  for (let i = 1; i <= 11; i++) {
    const t = i / 11;
    P.push([Math.max(0.001, r * Math.pow(1 - t, 0.78) * (1 - 0.06 * t)), h * 0.12 + h * 0.88 * Math.pow(t, 0.92)]);
  }
  return new T.LatheGeometry(
    P.map(a => new T.Vector2(a[0], a[1])),
    28,
  );
}

export function x3Trees(S, list, y0) {
  const T = S.T,
    p = S.p,
    scene = S.scene,
    dm = new T.Object3D(),
    cc = new T.Color(),
    emi = p.tree2;
  S.tcol = (S.tcol || []).concat(list.map(([x, z]) => [x, z, 1.3]));
  const rd = list.filter((_, i) => i % 2 === 0),
    pn = list.filter((_, i) => i % 2 === 1);
  const lam = () => new T.MeshLambertMaterial({ color: 0xffffff, emissive: emi });
  const trunk = n =>
    new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.19, 1, 10), new T.MeshLambertMaterial({ color: p.trunk }), Math.max(1, n));
  if (rd.length) {
    const cr = new T.InstancedMesh(new T.SphereGeometry(1, 26, 20), lam(), rd.length),
      tk = trunk(rd.length);
    rd.forEach(([x, z], i) => {
      const s0 = 0.8 + Math.random() * 0.45;
      dm.rotation.set(0, Math.random() * 6, 0);
      dm.scale.set(((0.2 * s0) / s0) * 1, 0.95 * s0, ((0.2 * s0) / s0) * 1);
      dm.scale.set(1 * s0, 0.95 * s0, 1 * s0);
      dm.position.set(x, y0 + 0.475 * s0, z);
      dm.updateMatrix();
      tk.setMatrixAt(i, dm.matrix);
      dm.scale.set(1.08 * s0, 0.94 * s0, 1.08 * s0);
      dm.position.set(x, y0 + 1.65 * s0, z);
      dm.updateMatrix();
      cr.setMatrixAt(i, dm.matrix);
      cc.set(p.trees[i % p.trees.length]);
      cr.setColorAt(i, cc);
    });
    scene.add(tk, cr);
  }
  if (pn.length) {
    const tk = trunk(pn.length),
      tiers = [
        [1.05, 1.15, 0.4],
        [0.82, 1.0, 1.1],
        [0.58, 0.9, 1.75],
      ].map(([r, h, y]) => ({ m: new T.InstancedMesh(x3Tier(T, r, h), lam(), pn.length), y }));
    pn.forEach(([x, z], i) => {
      const s0 = 0.8 + Math.random() * 0.4,
        ry = Math.random() * 6;
      dm.rotation.set(0, ry, 0);
      dm.scale.set(s0, 0.7 * s0, s0);
      dm.position.set(x, y0 + 0.35 * s0, z);
      dm.updateMatrix();
      tk.setMatrixAt(i, dm.matrix);
      cc.set(p.trees[i % p.trees.length]);
      tiers.forEach(t => {
        dm.scale.set(s0, s0, s0);
        dm.position.set(x, y0 + t.y * s0, z);
        dm.updateMatrix();
        t.m.setMatrixAt(i, dm.matrix);
        t.m.setColorAt(i, cc);
      });
    });
    scene.add(tk);
    tiers.forEach(t => scene.add(t.m));
  }
}

function x3Flowers(S, R, y0, ok) {
  const T = S.T,
    p = S.p,
    scene = S.scene,
    dark = p.dark,
    dm = new T.Object3D(),
    cc = new T.Color(),
    fp = [];
  const seeds = Math.round(R * 1.25);
  let g = 0;
  while (fp.length < seeds * 4 && g++ < seeds * 60) {
    const a = Math.random() * 6.2832,
      r = 2 + Math.sqrt(Math.random()) * (R - 3),
      cx = Math.cos(a) * r,
      cz = Math.sin(a) * r;
    if (!ok(cx, cz, r, 1)) continue;
    const k = 2 + Math.floor(Math.random() * 3),
      col = p.flowers[Math.floor(Math.random() * p.flowers.length)];
    for (let q = 0; q < k; q++) {
      const b = Math.random() * 6.2832,
        d = Math.random() * 0.55;
      fp.push([cx + Math.cos(b) * d, cz + Math.sin(b) * d, col]);
    }
  }
  const n = fp.length;
  if (!n) return;
  const pm = dark ? new T.MeshBasicMaterial({ color: 0xffffff }) : new T.MeshLambertMaterial({ color: 0xffffff });
  const pet = new T.InstancedMesh(new T.SphereGeometry(0.1, 10, 8), pm, n * 5),
    cen = new T.InstancedMesh(new T.SphereGeometry(0.075, 10, 8), new T.MeshBasicMaterial({ color: dark ? 0xfff2b0 : 0xffcf3e }), n),
    stm = new T.InstancedMesh(
      new T.CylinderGeometry(0.011, 0.015, 1, 5),
      new T.MeshLambertMaterial({ color: dark ? 0x3f8f7a : 0x5fb85a }),
      n,
    );
  [pet, cen, stm].forEach(m => {
    m.userData.ns = 1;
    m.frustumCulled = false;
  });
  fp.forEach(([x, z, col], i) => {
    const s0 = 1.25 + Math.random() * 0.55,
      h = (0.2 + Math.random() * 0.4) * s0 * 0.85,
      ph = Math.random() * 6;
    dm.rotation.set(0, 0, 0);
    dm.scale.set(1, h, 1);
    dm.position.set(x, y0 + h / 2, z);
    dm.updateMatrix();
    stm.setMatrixAt(i, dm.matrix);
    cc.set(col);
    for (let k = 0; k < 5; k++) {
      const an = ph + k * 1.2566;
      dm.position.set(x + Math.cos(an) * 0.11 * s0, y0 + h, z + Math.sin(an) * 0.11 * s0);
      dm.rotation.set(0, -an, 0);
      dm.scale.set(1.25 * s0, 0.55 * s0, 0.95 * s0);
      dm.updateMatrix();
      pet.setMatrixAt(i * 5 + k, dm.matrix);
      pet.setColorAt(i * 5 + k, cc);
    }
    dm.rotation.set(0, 0, 0);
    dm.scale.set(s0, s0 * 0.9, s0);
    dm.position.set(x, y0 + h + 0.035 * s0, z);
    dm.updateMatrix();
    cen.setMatrixAt(i, dm.matrix);
  });
  scene.add(stm, pet, cen);
}

export function x3World(
  S,
  {
    R = 18,
    y0 = -0.36,
    ring = null,
    spokes = false,
    wedge = null,
    treeN = 26,
    treeMin = 8,
    treeMax = 16,
    ok = () => true,
    reg = null,
    tex = null,
  } = {},
) {
  const T = S.T,
    p = S.p,
    scene = S.scene,
    add = f => {
      if (reg) reg(f);
    };
  /* ground island */
  const gnd = new T.Mesh(
    new T.CircleGeometry(R, 72),
    new T.MeshLambertMaterial({ map: tex || x3GroundTex(T, p, { ring, spokes, wedge }) }),
  );
  gnd.rotation.x = -Math.PI / 2;
  gnd.position.y = y0;
  gnd.userData = { ns: 1, rs: 1 };
  scene.add(gnd);
  const base = new T.Mesh(
    new T.CylinderGeometry(R, R * 0.86, R * 0.12, 72, 1, true),
    new T.MeshLambertMaterial({ color: p.dark ? 0x3a3a63 : 0xe9c79a, side: T.DoubleSide }),
  );
  base.position.y = y0 - R * 0.06;
  base.userData = { ns: 1 };
  scene.add(base);
  const lip = new T.Mesh(
    new T.TorusGeometry(R, R * 0.012 + 0.08, 8, 100),
    new T.MeshBasicMaterial({ color: p.dark ? 0x8a7ad6 : 0xdff5c8 }),
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = y0 + 0.02;
  lip.userData = { ns: 1 };
  scene.add(lip);
  /* far hills */
  const hg = new T.SphereGeometry(1, 20, 14),
    hn = p.dark ? 22 : 24;
  for (let i = 0; i < hn; i++) {
    const a = (i / hn) * 6.2832 + Math.random() * 0.2,
      r = R + 4 + Math.random() * R * 0.5,
      h = 2 + Math.random() * R * 0.2,
      w = 4 + Math.random() * R * 0.18;
    const m = new T.Mesh(hg, new T.MeshLambertMaterial({ color: Math.random() < 0.5 ? p.hill : p.hill2 }));
    m.scale.set(w, h, w);
    m.position.set(Math.cos(a) * r, y0 - 0.5, Math.sin(a) * r);
    m.userData = { ns: 1 };
    scene.add(m);
  }
  /* dense cloud banks around the island */
  const cls = [x3CloudTex(T, p, 1), x3CloudTex(T, p, 2), x3CloudTex(T, p, 3)],
    cl = new T.Group();
  scene.add(cl);
  const mkc = (a, r, y, sz, k, op) => {
    const m = new T.Sprite(new T.SpriteMaterial({ map: cls[k % 3], transparent: true, depthWrite: false, opacity: op }));
    m.scale.set(sz * 2, sz, 1);
    m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    cl.add(m);
  };
  const cn = Math.min(48, Math.round(R * 1.15));
  for (let i = 0; i < cn; i++)
    mkc(
      (i / cn) * 6.2832 + Math.random() * 0.25,
      R * 1.08 + Math.random() * R * 0.4,
      y0 + R * 0.03 + Math.random() * R * 0.08,
      R * (0.34 + Math.random() * 0.3),
      i,
      p.dark ? 0.88 : 0.97,
    );
  for (let i = 0; i < cn * 0.55; i++)
    mkc(
      (i / (cn * 0.55)) * 6.2832 + Math.random() * 0.4,
      R * 1.4 + Math.random() * R * 0.6,
      y0 + R * 0.06 + Math.random() * R * 0.14,
      R * (0.34 + Math.random() * 0.3),
      i + 1,
      p.dark ? 0.8 : 0.9,
    );
  add(dt => {
    if (!calmMotion()) cl.rotation.y += dt * 0.005;
  });
  /* trees */
  const spots = [];
  let g = 0;
  while (spots.length < treeN && g++ < 3000) {
    const a = Math.random() * 6.2832,
      r = treeMin + Math.random() * (treeMax - treeMin),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (ok(x, z, r)) spots.push([x, z]);
  }
  x3Trees(S, spots, y0);
  x3Flowers(S, R, y0, ok);
  const col = new T.Color();
  x3Decor(S, R, y0, ok, add);
  /* floating sparkles / fireflies */
  const pn = p.dark ? 70 : 55,
    pos = new Float32Array(pn * 3),
    cols = new Float32Array(pn * 3),
    base0 = [];
  for (let i = 0; i < pn; i++) {
    const a = Math.random() * 6.2832,
      r = Math.random() * R * 0.95;
    const px = Math.cos(a) * r,
      pz = Math.sin(a) * r,
      py = y0 + 0.8 + Math.random() * 3.2;
    pos.set([px, py, pz], i * 3);
    base0.push([px, py, pz, Math.random() * 6, 0.3 + Math.random() * 0.6]);
    col.set(p.spark[i % p.spark.length]);
    cols.set([col.r, col.g, col.b], i * 3);
  }
  const pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  pg.setAttribute('color', new T.BufferAttribute(cols, 3));
  const pts = new T.Points(
    pg,
    new T.PointsMaterial({
      size: p.dark ? 0.34 : 0.3,
      map: x3GlowTex(T, '#ffffff'),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: p.dark ? T.AdditiveBlending : T.NormalBlending,
      opacity: p.dark ? 0.95 : 0.85,
    }),
  );
  pts.frustumCulled = false;
  scene.add(pts);
  add((dt, t) => {
    if (calmMotion()) return;
    const a = pg.attributes.position;
    for (let i = 0; i < pn; i++) {
      const b = base0[i];
      a.setXYZ(
        i,
        b[0] + Math.sin(t * b[4] + b[3]) * 0.6,
        b[1] + Math.sin(t * b[4] * 1.3 + b[3]) * 0.35,
        b[2] + Math.cos(t * b[4] + b[3]) * 0.6,
      );
    }
    a.needsUpdate = true;
  });
  return gnd;
}
