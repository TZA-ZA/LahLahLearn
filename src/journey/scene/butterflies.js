import { REDUCED, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { T, W, ambL, basic, hemiL, scene, sunL } from '../three/core.js';
import { ZONES, zoneNear } from '../world/zones.js';

export function buildButterflies(N) {
  const cols = ['#ff9fcb', '#ffd34d', '#9ad7ff', '#c9a7ff'],
    bf = [];
  N = Math.round((N || 10) * (MODE().minimal ? 0.5 : 1));
  for (let i = 0; i < N; i++) {
    const g = new T.Group(),
      mt = basic(cols[i % 4], { side: T.DoubleSide }),
      w = [1, -1].map(s => {
        const p = new T.Group(),
          m = new T.Mesh(new T.CircleGeometry(0.17, 8), mt);
        m.rotation.x = -Math.PI / 2;
        m.position.x = 0.15 * s;
        p.add(m);
        g.add(p);
        return p;
      });
    scene.add(g);
    const Z = ZONES[[0, 0, 0, 1, 7, 7, 6, 4, 0, 1, 2, 3, 5, 4, 8, 8, 9, 9][i % 18]];
    bf.push({
      g,
      w,
      cx: Z.c[0] + rand(-10, 10),
      cz: Z.c[1] + rand(-10, 10),
      r: rand(1, 2.5),
      sp: rand(0.35, 0.7),
      ph: rand(0, 6),
      h: rand(1, 2),
    });
  }
  W.anims.push((dt, t) => {
    if (REDUCED) return;
    const quiet = !MODE().life;
    bf.forEach((b, i) => {
      b.g.visible = !quiet || i % 2 === 0;
      if (!b.g.visible) return;
      const a = t * b.sp + b.ph;
      b.g.position.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(t * 1.7 + b.ph) * 0.3, b.cz + Math.sin(a) * b.r);
      b.g.rotation.y = -a;
      const f = Math.sin(t * 16 + b.ph) * 0.9;
      b.w[0].rotation.z = f;
      b.w[1].rotation.z = -f;
    });
  });
}

/* far-away islands hide their small things so iPads stay smooth (the island shapes and the sea always show) */
export function zoneGroups() {
  W.zg = ZONES.map(() => {
    const g = new T.Group();
    scene.add(g);
    return g;
  });
  const skip = new Set(
    [
      W.sky,
      W.water,
      W.water2,
      W.bed,
      W.beam,
      W.arrow,
      W.arena,
      W.moon,
      W.splashRing,
      sunL,
      sunL.target,
      hemiL,
      ambL,
      W.jumpFish && W.jumpFish.g,
    ].concat(
      W.clouds.map(c => c.sp),
      W.babies.map(b => b.m),
    ),
  );
  scene.children.slice().forEach(o => {
    /* plants that grow on one island only go with that island */
    if (o.userData.zone != null) {
      W.zg[o.userData.zone].add(o);
      return;
    }
    if (skip.has(o) || o.isLight || o.isInstancedMesh || W.zg.includes(o) || o.isPoints || o.isLineSegments) return;
    if (o.geometry) {
      if (o.geometry.type === 'LatheGeometry') return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius > 60) return;
    }
    const p = o.position;
    if (Math.abs(p.x) < 0.001 && Math.abs(p.z) < 0.001) return;
    const zi = zoneNear(p.x, p.z),
      Z = ZONES[zi];
    if (Math.hypot(p.x - Z.c[0], p.z - Z.c[1]) > Z.r + 75) return;
    W.zg[zi].add(o);
  });
  W.zgT = 0;
}
