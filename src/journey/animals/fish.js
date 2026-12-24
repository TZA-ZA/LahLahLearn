import { TAU, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { PL } from '../player/player.js';
import { giveSticker } from '../rewards/levels.js';
import { zoneSpot } from '../scene/platforms.js';
import { sfx } from '../sound/audio.js';
import { T, W, add, basic, dummy, scene, shadowed, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { Y_W, ZONES, terrainH } from '../world/zones.js';

/* ================= fish, dolphins, jellyfish ================= */
const FISH_KINDS = [
  ['f-orange', '#ff8a2e'],
  ['f-blue', '#3f8cff'],
  ['f-yellow', '#ffd23f'],
  ['f-pink', '#ff7fbf'],
];

export function buildFish() {
  W.schools = [];
  const body = new T.SphereGeometry(0.22, 10, 8);
  body.scale(0.55, 0.8, 1.3);
  const tail = new T.ConeGeometry(0.16, 0.3, 4);
  tail.rotateX(-Math.PI / 2);
  tail.translate(0, 0, -0.38);
  FISH_KINDS.forEach(([stk, col], k) => {
    const n = 8,
      bm = new T.InstancedMesh(body, std(col, { roughness: 0.35 }), n * 2),
      tm = new T.InstancedMesh(tail, std(col, { roughness: 0.35 }), n * 2);
    bm.renderOrder = -3;
    tm.renderOrder = -3;
    bm.frustumCulled = tm.frustumCulled = false;
    scene.add(bm, tm);
    for (let q = 0; q < 2; q++) {
      const zi = q ? 2 : 3,
        p = zoneSpot(zi, {
          water: 1,
          hmin: zi === 2 ? -4 : -2.7,
          hmax: -1.6,
          d0: ZONES[zi].r + 3,
          d1: ZONES[zi].r + (zi === 2 ? 14 : 24),
          clear: 0.5,
        }),
        h = terrainH(p[0], p[1]);
      W.schools.push({
        stk,
        bm,
        tm,
        o: q * n,
        n,
        cx: p[0],
        cz: p[1],
        y: Math.min(Y_W - 0.7, h + 0.9),
        r: rand(2.5, 4.5),
        sp: rand(0.35, 0.6) * (k % 2 ? 1 : -1),
        ph: rand(0, TAU),
      });
    }
  });
  const fishMesh = () => {
    const g = new T.Group(),
      m = std('#ff8a3d', { roughness: 0.4 });
    add(new T.SphereGeometry(0.35, 12, 8), m, 0, 0, 0, g).scale.set(0.6, 0.8, 1.3);
    const tl = add(new T.ConeGeometry(0.3, 0.45, 4), m, 0, 0, -0.55, g);
    tl.rotation.x = -Math.PI / 2;
    return g;
  };
  const jf = { g: fishMesh(), t: -3, x: 0, z: 0, dx: 0, dz: 0 };
  scene.add(jf.g);
  jf.g.visible = false;
  W.jumpFish = jf;
  W.splashRing = add(
    new T.RingGeometry(0.3, 0.6, 20),
    basic(0xffffff, { transparent: true, opacity: 0, depthWrite: false }),
    0,
    Y_W + 0.03,
    0,
  );
  W.splashRing.rotation.x = -Math.PI / 2;
}

export function dolphinMesh() {
  const g = new T.Group(),
    m = std('#7aa8c8', { roughness: 0.3 }),
    w = std('#e8f2fa');
  add(new T.SphereGeometry(0.6, 16, 10), m, 0, 0, 0, g).scale.set(0.7, 0.7, 2.2);
  add(new T.SphereGeometry(0.45, 12, 8), w, 0, -0.18, 0.2, g).scale.set(0.6, 0.4, 1.8);
  const sn = add(new T.ConeGeometry(0.2, 0.6, 10), m, 0, -0.05, 1.55, g);
  sn.rotation.x = Math.PI / 2;
  const fin = add(new T.ConeGeometry(0.22, 0.6, 4), m, 0, 0.55, -0.1, g);
  fin.rotation.x = -0.4;
  fin.scale.z = 0.3;
  const tl = add(new T.BoxGeometry(1, 0.08, 0.4), m, 0, 0, -1.45, g);
  [-1, 1].forEach(s => add(new T.SphereGeometry(0.05, 6, 5), basic('#111'), s * 0.28, 0.12, 1.05, g));
  return shadowed(g, true, false);
}

export function updFish(dt) {
  const o = dummy.o || (dummy.o = new T.Object3D());
  (W.schools || []).forEach(s => {
    for (let i = 0; i < s.n; i++) {
      const a = TIME * s.sp + s.ph + i * 0.42,
        r = s.r + Math.sin(i * 1.7) * 0.6,
        x = s.cx + Math.cos(a) * r,
        z = s.cz + Math.sin(a) * r,
        y = s.y + Math.sin(TIME * 1.3 + i) * 0.25;
      o.position.set(x, y, z);
      o.rotation.set(0, Math.atan2(-Math.sin(a) * s.sp, Math.cos(a) * s.sp), 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      s.bm.setMatrixAt(s.o + i, o.matrix);
      o.rotateY(Math.sin(TIME * 12 + i) * 0.4);
      o.updateMatrix();
      s.tm.setMatrixAt(s.o + i, o.matrix);
    }
    s.bm.instanceMatrix.needsUpdate = true;
    s.tm.instanceMatrix.needsUpdate = true;
    if (PL && PL.mode === 'dive' && Math.hypot(s.cx - PL.x, s.cz - PL.z) < s.r + 5) giveSticker(s.stk);
  });
  const F = W.jumpFish;
  if (F && PL) {
    F.t += dt;
    if (F.t > 1.1) {
      F.g.visible = false;
      if (F.t > rand(4, 8) && MODE().life) {
        const a = rand(0, TAU),
          r = rand(7, 13),
          x = PL.x + Math.cos(a) * r,
          z = PL.z + Math.sin(a) * r;
        if (terrainH(x, z) < Y_W - 1.2) {
          F.x = x;
          F.z = z;
          F.dx = Math.cos(a + 1.57);
          F.dz = Math.sin(a + 1.57);
          F.t = 0;
          W.splashRing.position.set(x, Y_W + 0.03, z);
          W.splashRing.material.opacity = 0.8;
          W.splashRing.scale.setScalar(1);
        } else F.t = 1.2;
      }
    } else if (F.t >= 0) {
      F.g.visible = true;
      const u = F.t / 1.1;
      F.g.position.set(F.x + F.dx * (u - 0.5) * 3, Y_W + Math.sin(u * Math.PI) * 2.2 - 0.1, F.z + F.dz * (u - 0.5) * 3);
      F.g.rotation.set(-Math.cos(u * Math.PI) * 1.1, Math.atan2(F.dx, F.dz), 0, 'YXZ');
    }
    W.splashRing.material.opacity = Math.max(0, W.splashRing.material.opacity - dt * 0.8);
    W.splashRing.scale.multiplyScalar(1 + dt * 1.5);
  }
  if (W.dolphins && PL) {
    W.dolphins.forEach((D, k) => {
      D.t += dt;
      if (D.t > 1.6) {
        D.g.visible = false;
        if (D.t > D.wait && MODE().life) {
          const a = rand(0, TAU),
            r = rand(9, 16),
            x = PL.x + Math.cos(a) * r,
            z = PL.z + Math.sin(a) * r;
          if (terrainH(x, z) < -3) {
            D.x = x;
            D.z = z;
            D.dx = Math.cos(a + 1.4);
            D.dz = Math.sin(a + 1.4);
            D.t = 0;
            D.wait = rand(5, 11);
            sfx('splash');
          } else D.t = 1.7;
        }
      } else if (D.t >= 0) {
        D.g.visible = true;
        const u = D.t / 1.6;
        D.g.position.set(D.x + D.dx * (u - 0.5) * 7, Y_W - 0.6 + Math.sin(u * Math.PI) * 3.2, D.z + D.dz * (u - 0.5) * 7);
        D.g.rotation.set(-Math.cos(u * Math.PI) * 0.9, Math.atan2(D.dx, D.dz), 0, 'YXZ');
        if (u > 0.3 && u < 0.7 && Math.hypot(D.x - PL.x, D.z - PL.z) < 20) giveSticker('f-dolphin');
      }
    });
  }
  if (W.jellies && PL)
    W.jellies.forEach(J => {
      J.g.position.y = J.y + Math.sin(TIME * 0.9 + J.ph) * 0.5;
      J.g.position.x = J.x + Math.sin(TIME * 0.2 + J.ph) * 1.5;
      J.bell.scale.set(
        1 + Math.sin(TIME * 2.4 + J.ph) * 0.08,
        0.7 - Math.sin(TIME * 2.4 + J.ph) * 0.06,
        1 + Math.sin(TIME * 2.4 + J.ph) * 0.08,
      );
      if (PL.mode === 'dive' && Math.hypot(J.x - PL.x, J.z - PL.z) < 6) giveSticker('f-jelly');
    });
}
