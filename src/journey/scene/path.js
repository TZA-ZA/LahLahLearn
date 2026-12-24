import { TAU, angDiff, clamp, lerp, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S } from '../core/save.js';
import { confetti } from '../effects/particles.js';
import { PL } from '../player/player.js';
import { refreshCoins } from './collectibles.js';
import { sfx } from '../sound/audio.js';
import { EMOJI_FONT, T, W, add, basic, canvasTex, inst, lam, rr, scene, shadowed, sprite, std } from '../three/core.js';
import { buildPathGrid, collider, nearestIdx, reserve } from '../three/paths.js';
import { STOPS } from '../world/stops-plan.js';
import { NZ, START, TRANS, Y_W, ZONES, terrainH, zoneNear } from '../world/zones.js';

/* ================= the journey path ================= */
export function buildPath() {
  const wp = [START];
  for (let k = 0; k < NZ; k++) {
    STOPS.filter(s => s.zone === k).forEach(s => wp.push(s.pos));
    if (k < NZ - 1) {
      const b = TRANS[k],
        dx = b.B[0] - b.A[0],
        dz = b.B[1] - b.A[1];
      wp.push(b.A, [b.A[0] + dx * 0.34, b.A[1] + dz * 0.34], [b.A[0] + dx * 0.66, b.A[1] + dz * 0.66], b.B);
    }
  }
  const curve = new T.CatmullRomCurve3(
    wp.map(p => new T.Vector3(p[0], 0, p[1])),
    false,
    'centripetal',
  );
  const n = Math.round(curve.getLength() / 0.3),
    pts = curve.getSpacedPoints(n);
  W.path = pts.map(p => [p.x, p.z]);
  buildPathGrid();
  let lo = 0;
  W.stopIdx = STOPS.map(s => {
    const k = nearestIdx(s.pos[0], s.pos[1], lo, lo + 700);
    lo = k;
    return k;
  });
  const P = W.path,
    nrm = i => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1;
      return [-dz / l, dx / l];
    };
  const land = P.map(p => terrainH(p[0], p[1]) > -0.03);
  const rib = (w, y, key) => {
    const pos = [],
      cols = [],
      c = new T.Color();
    for (let i = 0; i < P.length - 1; i++) {
      if (!land[i] || !land[i + 1]) continue;
      const a = P[i],
        b = P[i + 1],
        na = nrm(i),
        nb = nrm(i + 1);
      pos.push(
        a[0] + na[0] * w,
        y,
        a[1] + na[1] * w,
        b[0] + nb[0] * w,
        y,
        b[1] + nb[1] * w,
        a[0] - na[0] * w,
        y,
        a[1] - na[1] * w,
        a[0] - na[0] * w,
        y,
        a[1] - na[1] * w,
        b[0] + nb[0] * w,
        y,
        b[1] + nb[1] * w,
        b[0] - nb[0] * w,
        y,
        b[1] - nb[1] * w,
      );
      c.set(ZONES[zoneNear(a[0], a[1])][key]);
      for (let k = 0; k < 6; k++) cols.push(c.r, c.g, c.b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, lam(0xffffff, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 - y * 20 }));
    m.receiveShadow = true;
    scene.add(m);
  };
  rib(1.6, 0.025, 'pathB');
  rib(1.25, 0.045, 'path');
  const dl = [];
  for (let i = 4; i < P.length - 2; i += 5) if (land[i]) dl.push(i);
  const dm = inst(new T.CircleGeometry(0.16, 10), basic(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false }), dl, (o, i) => {
    o.position.set(P[i][0], 0.06, P[i][1]);
    o.rotation.x = -Math.PI / 2;
  });
  dm.castShadow = false;
}

export const woodMat = k => std(k ? '#c48a52' : '#b57a44', { roughness: 0.8 });

/* the builder beavers: hard hats, little hammers */
function beaverMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const fur = std('#9a6a43', { roughness: 0.85 }),
    lt = std('#e2c39a', { roughness: 0.8 }),
    hat = std('#ffd23f', { roughness: 0.4 });
  add(new T.SphereGeometry(0.34, 14, 10), fur, 0, 0.42, 0, b).scale.set(1, 1.15, 0.95);
  add(new T.SphereGeometry(0.22, 12, 10), lt, 0, 0.38, 0.2, b).scale.set(1, 1.2, 0.6);
  const hd = new T.Group();
  hd.position.set(0, 0.86, 0.04);
  b.add(hd);
  add(new T.SphereGeometry(0.24, 14, 10), fur, 0, 0, 0, hd);
  add(new T.SphereGeometry(0.12, 10, 8), lt, 0, -0.05, 0.18, hd).scale.set(1.3, 0.9, 1);
  add(new T.SphereGeometry(0.045, 8, 6), basic('#2a1d14'), 0, 0, 0.29, hd);
  [-1, 1].forEach(s => {
    add(new T.SphereGeometry(0.035, 6, 5), basic('#111'), s * 0.09, 0.07, 0.2, hd);
    add(new T.SphereGeometry(0.06, 8, 6), fur, s * 0.17, 0.17, 0, hd);
  });
  add(new T.BoxGeometry(0.09, 0.08, 0.02), basic('#fffbe8'), 0, -0.13, 0.25, hd);
  add(new T.SphereGeometry(0.26, 14, 8, 0, TAU, 0, Math.PI / 2), hat, 0, 0.08, 0, hd);
  add(new T.CylinderGeometry(0.31, 0.31, 0.03, 18), hat, 0, 0.09, 0.04, hd);
  const tail = add(new T.BoxGeometry(0.32, 0.06, 0.5), std('#6b4a2c', { roughness: 0.9 }), 0, 0.12, -0.42, b);
  tail.rotation.x = 0.3;
  const arm = new T.Group();
  arm.position.set(0.27, 0.56, 0.1);
  b.add(arm);
  add(new T.CylinderGeometry(0.05, 0.05, 0.28, 6), fur, 0, -0.12, 0, arm);
  const ham = new T.Group();
  ham.position.set(0, -0.26, 0);
  arm.add(ham);
  const hs = add(new T.CylinderGeometry(0.02, 0.02, 0.32, 5), std('#8d5a34'), 0, 0, 0.13, ham);
  hs.rotation.x = Math.PI / 2;
  add(new T.BoxGeometry(0.15, 0.08, 0.08), std('#8a8f96', { metalness: 0.5, roughness: 0.4 }), 0, 0, 0.28, ham);
  [-1, 1].forEach(s => add(new T.SphereGeometry(0.08, 8, 6), fur, s * 0.14, 0.05, 0.1, b));
  g.userData = { b, hd, arm, tail };
  return shadowed(g);
}

/* local bridge position to world: the bridge group looks along A->B */
const trW = (b, lx, lz) => [b.A[0] + lx * b.uz + lz * b.ux, b.A[1] - lx * b.ux + lz * b.uz];

const PILE = [2.9, 0.25, -2.3];

export function buildTransitions() {
  TRANS.forEach(b => {
    const L = Math.hypot(b.B[0] - b.A[0], b.B[1] - b.A[1]),
      g = new T.Group();
    g.position.set(b.A[0], 0, b.A[1]);
    g.rotation.y = Math.atan2(b.ux, b.uz);
    scene.add(g);
    const R = { k: b.k, type: b.type, g, planks: [], posts: [], rails: [], buoys: [], beav: [], L, anim: -1, dur: 2 };
    W.trans.push(R);
    const built = b.k < S.bridges;
    if (b.type === 'bridge') {
      const n = Math.floor(L / 0.62),
        pg = new T.BoxGeometry(3.6, 0.18, 0.52),
        wm = [woodMat(0), woodMat(1)];
      for (let k = 0; k < n; k++) {
        const p = add(pg, wm[k % 2], rand(-0.05, 0.05), -0.07, 0.31 + k * 0.62, g);
        p.rotation.y = rand(-0.03, 0.03);
        p.castShadow = true;
        p.receiveShadow = true;
        p.userData.home = p.position.clone();
        p.userData.ry = p.rotation.y;
        R.planks.push(p);
      }
      const post = new T.CylinderGeometry(0.13, 0.15, 3.4, 8),
        pm = woodMat(1);
      for (let z = 0; z <= L; z += L / Math.max(2, Math.round(L / 7)))
        [-1.9, 1.9].forEach(x => {
          const m = add(post, pm, x, -0.75, z, g);
          m.castShadow = true;
          m.userData.home = m.position.clone();
          R.posts.push(m);
        });
      [-1.9, 1.9].forEach(x => {
        const r = add(new T.CylinderGeometry(0.06, 0.06, L, 6), std('#e9d7a8'), x, 0.82, L / 2, g);
        r.rotation.x = Math.PI / 2;
        r.userData.len = L;
        R.rails.push(r);
      });
      /* bunting at each end, shown when the bridge is finished */
      const fl = new T.Group();
      g.add(fl);
      [0, L].forEach(z => {
        [-1.9, 1.9].forEach(x => add(new T.CylinderGeometry(0.05, 0.05, 1.6, 6), pm, x, 1.6, z, fl));
        const cols = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea'];
        for (let q = 0; q < 7; q++) {
          const x = -1.6 + q * 0.53,
            f = add(
              new T.ConeGeometry(0.16, 0.34, 3),
              std(cols[q % 5], { roughness: 0.6 }),
              x,
              2.12 - Math.sin((q / 6) * Math.PI) * 0.18,
              z,
              fl,
            );
          f.rotation.x = Math.PI;
          f.userData.ph = q;
        }
        const st = add(new T.CylinderGeometry(0.012, 0.012, 3.8, 4), std('#ffffff'), 0, 2.32, z, fl);
        st.rotation.z = Math.PI / 2;
      });
      R.flags = fl;
      /* waiting on the shore: a pile of planks and two builder beavers */
      const pile = new T.Group();
      pile.position.set(PILE[0], 0, PILE[2]);
      g.add(pile);
      for (let q = 0; q < 9; q++) {
        const pk = add(new T.BoxGeometry(2.2, 0.16, 0.46), wm[q % 2], 0, 0.08 + Math.floor(q / 3) * 0.17, ((q % 3) - 1) * 0.5, pile);
        pk.rotation.y = Math.floor(q / 3) % 2 ? Math.PI / 2 : 0;
        pk.castShadow = true;
      }
      R.pile = pile;
      R.beav = [0, 1].map(i => {
        const m = beaverMesh();
        m.position.set(i ? 1.6 : 4.1, 0, i ? -1.2 : -1.6);
        m.rotation.y = i ? 0.3 : -0.5;
        g.add(m);
        m.userData.home = m.position.clone();
        return m;
      });
      [
        [PILE[0], PILE[2], 1.8],
        [1.6, -1.2, 0.8],
      ].forEach(([lx, lz, r]) => {
        const w = trW(b, lx, lz);
        reserve(w[0], w[1], r);
      });
      {
        const w = trW(b, PILE[0], PILE[2]);
        R.pileCol = collider(w[0], w[1], built ? 0 : 1.05);
      }
      R.planks.forEach(p => (p.visible = built));
      R.posts.forEach(p => (p.visible = built));
      R.rails.forEach(r => (r.visible = built));
      fl.visible = built;
      pile.visible = !built;
      R.step = 0.045;
      R.fly = 0.42;
      R.dur = 0.5 + n * R.step + R.fly + 1.4;
    } else {
      for (let z = 2; z < L - 1; z += 3.6)
        [-2.6, 2.6].forEach((x, s) => {
          const bg = new T.Group();
          bg.position.set(x, Y_W, z);
          g.add(bg);
          add(new T.SphereGeometry(0.34, 14, 10), std((((z / 3.6) | 0) + s) % 2 ? '#ffffff' : '#ff5a5a', { roughness: 0.35 }), 0, 0, 0, bg);
          add(new T.CylinderGeometry(0.03, 0.03, 0.8, 5), std('#ffffff'), 0, 0.5, 0, bg);
          const f = add(new T.PlaneGeometry(0.36, 0.24), std('#ffd23f', { side: T.DoubleSide }), 0.18, 0.8, 0, bg);
          bg.userData = { ph: rand(0, 6), z };
          bg.scale.setScalar(built ? 1 : 0.001);
          R.buoys.push(bg);
        });
      R.dur = R.buoys.length * 0.06 + 1.4;
    }
    const sg = new T.Group();
    sg.position.set(-2.8, 0, -1.4);
    g.add(sg);
    add(new T.CylinderGeometry(0.1, 0.12, 2, 8), woodMat(1), 0, 1, 0, sg);
    const nz = ZONES[b.k + 1],
      tx = canvasTex(256, 170, x => {
        x.fillStyle = '#fff8e6';
        rr(x, 6, 6, 244, 158, 26);
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = '#b57a44';
        x.stroke();
        x.font = `58px ${EMOJI_FONT}`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(b.type === 'swim' ? '🏊' : '🦫', 128, 56);
        x.font = '700 27px Fredoka,OpenMojiColor,system-ui,sans-serif';
        x.fillStyle = '#5a3d1f';
        x.fillText(b.type === 'swim' ? 'Swim to ' + nz.name.split(' ')[1] + '!' : 'Bridge coming soon!', 128, 124);
      });
    const sgn = sprite(tx, 2.6);
    sgn.scale.set(2.6, 1.72, 1);
    sgn.position.y = 2.6;
    sg.add(sgn);
    R.sign = sg;
    sg.visible = b.type === 'swim' || !built;
    reserve(b.A[0], b.A[1], 3.4);
    reserve(b.B[0], b.B[1], 3.4);
    if (built && R.beav.length) {
      const m = R.beav[1];
      m.position.set(-1.1, 0, L + 0.6);
      m.rotation.y = Math.PI;
    }
  });
  W.anims.push((dt, t) => {
    W.trans.forEach(R => {
      R.buoys.forEach(b => {
        b.position.y = Y_W + Math.sin(t * 1.6 + b.userData.ph) * 0.07;
        b.rotation.z = Math.sin(t * 1.2 + b.userData.ph) * 0.12;
      });
      if (R.flags && R.flags.visible)
        R.flags.children.forEach(f => {
          if (f.userData.ph != null) f.rotation.z = Math.sin(t * 3 + f.userData.ph) * 0.18 * MODE().fx;
        });
      const near = PL && Math.hypot(PL.x - R.g.position.x, PL.z - R.g.position.z) < R.L + 40;
      if (R.anim < 0) {
        if (near)
          R.beav.forEach((m, i) => {
            const u = m.userData,
              still = MODE().k.motion === 0;
            /* waiting beavers tap their hammers; after the build they wave now and then */
            if (R.k >= S.bridges) {
              u.arm.rotation.x = still ? -0.6 : -1.3 + Math.abs(Math.sin(t * (3 + i) + i)) * 1.1;
              u.b.position.y = 0;
            } else {
              const w = (t + i * 3) % 7 < 1.6 && !still;
              u.arm.rotation.x = w ? -2.6 + Math.sin(t * 9) * 0.35 : -0.4;
              u.b.position.y = w ? Math.abs(Math.sin(t * 6)) * 0.05 : 0;
              if (PL && Math.hypot(PL.x - R.g.position.x, PL.z - R.g.position.z) < 12) {
                const wp = new T.Vector3();
                m.getWorldPosition(wp);
                const a = Math.atan2(PL.x - wp.x, PL.z - wp.z) - R.g.rotation.y;
                m.rotation.y += angDiff(a, m.rotation.y) * Math.min(1, dt * 3);
              }
            }
          });
        return;
      }
      R.anim += dt;
      const u0 = R.anim,
        still = MODE().k.motion === 0;
      let all = true;
      if (R.type === 'swim') {
        R.buoys.forEach((b, k) => {
          const u = clamp((u0 - k * 0.06) / 0.4, 0, 1);
          if (u < 1) all = false;
          const e = u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 9) : 1;
          b.scale.setScalar(Math.max(0.001, still ? u : e));
          if (u > 0 && u < 0.06 && k % 3 === 0) sfx('pop');
        });
        if (all) {
          R.anim = -1;
          refreshCoins();
        }
        return;
      }
      /* 1. posts come up out of the water */
      R.posts.forEach((m, k) => {
        const u = clamp((u0 - k * 0.03) / 0.5, 0, 1);
        if (u <= 0) {
          m.visible = false;
          return;
        }
        if (!m.visible) {
          m.visible = true;
          if (k % 4 === 0) sfx('swim');
        }
        const e = 1 - Math.pow(1 - u, 3);
        m.position.y = m.userData.home.y - (1 - e) * 3.4;
      });
      /* 2. the beavers send the planks over one by one */
      const n = R.planks.length,
        step = still ? 0.016 : R.step,
        fly = still ? 0.16 : R.fly,
        t0 = 0.5;
      let placed = 0;
      R.planks.forEach((p, k) => {
        const u = clamp((u0 - t0 - k * step) / fly, 0, 1),
          h = p.userData.home;
        if (u <= 0) {
          p.visible = false;
          all = false;
          return;
        }
        p.visible = true;
        if (u < 1) {
          all = false;
          const e = u * u * (3 - 2 * u),
            arc = still ? 0 : Math.sin(u * Math.PI) * (1.8 + Math.min(3, k * 0.04));
          p.position.set(lerp(PILE[0], h.x, e), lerp(PILE[1] + 0.4, h.y, e) + arc, lerp(PILE[2], h.z, e));
          p.rotation.set(0, p.userData.ry + (still ? 0 : (1 - e) * 2.4), still ? 0 : (1 - e) * 1.1);
        } else {
          p.position.copy(h);
          p.rotation.set(0, p.userData.ry, 0);
          placed++;
          if (!p.userData.landed) {
            p.userData.landed = 1;
            if (k % 3 === 0) sfx('plank');
          }
        }
      });
      if (R.pile) R.pile.children.forEach((c, i) => (c.visible = n - placed > ((i + 1) * n) / (R.pile.children.length + 1)));
      const [b0, b1] = R.beav;
      if (b0) {
        const a = b0.userData;
        a.arm.rotation.x = still ? -0.8 : Math.sin(R.anim * 10) * 1.1 - 0.6;
        b0.rotation.y = -0.9;
      }
      if (b1) {
        const u = b1.userData,
          z = clamp(0.31 + placed * 0.62 - 0.6, -1.2, R.L + 0.6);
        b1.position.set(-1.1, 0, z);
        b1.rotation.y = 0;
        u.arm.rotation.x = still ? -0.8 : -1.3 + Math.abs(Math.sin(R.anim * 12)) * 1.3;
        u.b.position.y = still ? 0 : Math.abs(Math.sin(R.anim * 12)) * 0.06;
      }
      /* 3. the ropes stretch across */
      const tr = t0 + n * step + fly;
      R.rails.forEach(r => {
        const u = clamp((u0 - tr) / 0.6, 0, 1);
        r.visible = u > 0;
        if (u > 0) {
          r.scale.y = Math.max(0.001, u);
          r.position.z = (r.userData.len * u) / 2;
        }
        if (u < 1) all = false;
        if (u > 0 && u < 0.05) sfx('whoosh');
      });
      /* 4. bunting up, the beavers cheer */
      if (all && u0 > tr + 0.8) {
        R.anim = -1;
        R.sign.visible = false;
        R.flags.visible = true;
        if (R.pile) R.pile.visible = false;
        if (R.pileCol) R.pileCol.r = 0;
        if (b1) {
          b1.position.set(-1.1, 0, R.L + 0.6);
          b1.rotation.y = Math.PI;
        }
        refreshCoins();
        if (!still)
          R.beav.forEach(m => {
            const w = new T.Vector3();
            m.getWorldPosition(w);
            confetti(w.x, 1.2, w.z, 10);
          });
      }
    });
  });
}

export function startTrans(k) {
  const R = W.trans[k];
  if (!R) return;
  R.anim = 0;
  R.planks.forEach(p => {
    p.visible = false;
    p.userData.landed = 0;
  });
  R.posts.forEach(p => (p.visible = false));
  R.rails.forEach(r => (r.visible = false));
  if (R.pile) R.pile.visible = true;
}

export const transDur = k => {
  const R = W.trans[k];
  if (!R) return 2;
  return MODE().k.motion === 0 ? 0.5 + R.planks.length * 0.016 + 0.16 + 1.4 : R.dur;
};
