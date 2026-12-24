import { CH } from '../challenges/pieces.js';
import { PL } from '../player/player.js';
import { T, basic, scene } from '../three/core.js';
import { Y_W, terrainH, zoneAt } from '../world/zones.js';

/* ================= player: walking, swimming, diving, driving, rowing ================= */
/* footprints in sand and snow, tyre tracks behind the car; they slowly fade */
const FP = { m: null, list: [], i: 0, acc: 0, side: 1, o: null, c: null };

export function buildPrints() {
  const g = new T.CircleGeometry(0.12, 10);
  g.rotateX(-Math.PI / 2);
  FP.m = new T.InstancedMesh(
    g,
    basic(0xffffff, { transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    120,
  );
  FP.m.frustumCulled = false;
  FP.m.castShadow = false;
  FP.m.receiveShadow = false;
  FP.m.renderOrder = 1;
  FP.o = new T.Object3D();
  FP.c = new T.Color();
  FP.o.scale.setScalar(0);
  FP.o.updateMatrix();
  for (let i = 0; i < 120; i++) {
    FP.m.setMatrixAt(i, FP.o.matrix);
    FP.m.setColorAt(i, FP.c.set('#c9ac74'));
  }
  scene.add(FP.m);
  FP.list = Array.from({ length: 120 }, () => ({ t: -1 }));
}

function addPrint(x, y, z, a, sx, sz, col) {
  if (!FP.m) return;
  const i = (FP.i = (FP.i + 1) % 120),
    p = FP.list[i];
  Object.assign(p, { t: 0, x, y, z, a, sx, sz });
  FP.m.setColorAt(i, FP.c.set(col));
  FP.m.instanceColor.needsUpdate = true;
}

function printSurface(x, z) {
  const zi = zoneAt(x, z, 0);
  if (zi === 5) return '#a9bfd6';
  if (zi === 2 || zi === 3) return '#c4a56d';
  const h = terrainH(x, z);
  return h < -0.03 && h > Y_W + 0.05 ? '#c4a56d' : null;
}

export function updPrints(dt) {
  if (!FP.m) return;
  const P = PL,
    o = FP.o;
  let ch = false;
  const sp = Math.hypot(P.vx, P.vz),
    onFoot = !P.vk && P.mode === 'ground' && sp > 0.8,
    car = P.vk === 'car' && P.mode === 'ground' && P.vs > 1;
  if ((onFoot || car) && !CH) {
    FP.acc += sp * dt;
    const gap = car ? 0.42 : 0.55;
    if (FP.acc > gap) {
      FP.acc = 0;
      const col = printSurface(P.x, P.z);
      if (col) {
        const a = car ? P.head : Math.atan2(P.vx, P.vz),
          c = Math.cos(a),
          s = Math.sin(a);
        if (car) [-0.88, 0.88].forEach(lx => addPrint(P.x + lx * c - 0.95 * s, P.y + 0.03, P.z - lx * s - 0.95 * c, a, 1.4, 3.4, col));
        else {
          FP.side = -FP.side;
          addPrint(P.x + FP.side * 0.16 * c, P.y + 0.03, P.z - FP.side * 0.16 * s, a, 1, 1.7, col);
        }
      }
    }
  }
  FP.list.forEach((p, i) => {
    if (p.t < 0) return;
    p.t += dt;
    const k = p.t > 8 ? 0 : p.t > 6 ? 1 - (p.t - 6) / 2 : 1;
    if (k <= 0) p.t = -1;
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(0, p.a, 0);
    o.scale.set(p.sx * k, 1, p.sz * k);
    o.updateMatrix();
    FP.m.setMatrixAt(i, o.matrix);
    ch = true;
  });
  if (ch) FP.m.instanceMatrix.needsUpdate = true;
}
