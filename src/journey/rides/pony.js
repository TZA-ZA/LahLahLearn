import { MODE } from '../core/play-styles.js';
import { AU } from '../sound/audio.js';
import { T, add, basic, shadowed, std } from '../three/core.js';

/* ponies, horses and unicorns: ridden like the car, with trotting legs, a nodding head and hoof sounds */
export function ponyMesh(it) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const st = it.style,
    camel = st === 'camel',
    sc = st === 'horse' || camel ? 1.12 : st === 'unicorn' ? 1.05 : 0.9,
    col = it.col,
    M = c => std(c, { roughness: 0.55 }),
    body = M(col),
    dark = M('#2b2b33');
  const RB = ['#ff6b6b', '#ffb84d', '#ffe066', '#7bd389', '#5aa8ff', '#b388ff'],
    mc = i => (it.mane === 'rainbow' ? RB[i % RB.length] : it.mane);
  b.scale.setScalar(sc);
  const tr = add(new T.SphereGeometry(1, 22, 16), body, 0, 1.25, 0, b);
  tr.scale.set(0.52, 0.56, 1.08);
  const neck = add(new T.CylinderGeometry(0.2, 0.32, 1.05, 14), body, 0, 1.78, 0.86, b);
  neck.rotation.x = 0.62;
  const hd = new T.Group();
  hd.position.set(0, 2.2, 1.2);
  b.add(hd);
  const sk = add(new T.SphereGeometry(1, 18, 14), body, 0, 0, 0, hd);
  sk.scale.set(0.25, 0.27, 0.42);
  sk.rotation.x = 0.45;
  add(new T.SphereGeometry(0.19, 14, 10), M(st === 'unicorn' ? '#ffe1ef' : '#e8c9a8'), 0, -0.14, 0.36, hd).scale.set(1, 0.85, 1.05);
  [-1, 1].forEach(s => {
    add(new T.SphereGeometry(0.055, 10, 8), dark, s * 0.17, 0.06, 0.2, hd);
    add(new T.SphereGeometry(0.02, 6, 5), basic('#fff'), s * 0.18, 0.08, 0.25, hd);
    const e = add(new T.ConeGeometry(0.07, 0.2, 8), body, s * 0.1, 0.3, -0.06, hd);
    e.rotation.z = -s * 0.25;
    add(new T.SphereGeometry(0.025, 6, 5), dark, s * 0.06, -0.2, 0.52, hd);
  });
  if (st === 'unicorn') {
    const h = add(
      new T.ConeGeometry(0.055, 0.46, 12),
      std('#ffd23f', { metalness: 0.5, roughness: 0.25, emissive: 0x553300, emissiveIntensity: 0.3 }),
      0,
      0.38,
      0.16,
      hd,
    );
    h.rotation.x = 0.5;
  }
  if (camel) {
    /* two humps with the seat between them, and a woolly top */
    [0.62, -0.72].forEach(z => add(new T.SphereGeometry(0.36, 18, 14), body, 0, 1.78, z, b).scale.set(0.85, 1.15, 0.9));
    [0.62, -0.72].forEach(z => add(new T.SphereGeometry(0.2, 14, 10), M(it.mane), 0, 2.08, z, b).scale.set(0.85, 0.8, 0.9));
    add(new T.SphereGeometry(0.16, 12, 8), M(it.mane), 0, 0.26, -0.04, hd);
  } else
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      add(new T.SphereGeometry(0.12 - 0.03 * t, 10, 8), M(mc(i)), 0, 2.4 - t * 0.75 + (i % 2) * 0.04, 1.06 - t * 0.62, b);
    }
  const tl = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.42, -1.02),
    new T.Vector3(0, 1.3, -1.32),
    new T.Vector3(0, 0.95, -1.42),
    new T.Vector3(0, 0.62, -1.3),
  ]);
  if (it.mane === 'rainbow') RB.forEach((c, i) => add(new T.TubeGeometry(tl, 12, 0.05, 6), M(c), (i - 2.5) * 0.04, 0, 0, b));
  else add(new T.TubeGeometry(tl, 12, 0.13, 8), M(it.mane), 0, 0, 0, b);
  add(new T.CylinderGeometry(0.5, 0.5, 0.12, 18, 1, false, 0, Math.PI), M('#c0392b'), 0, 1.76, -0.08, b).rotation.set(
    0,
    Math.PI / 2,
    Math.PI / 2,
  );
  add(new T.BoxGeometry(0.66, 0.05, 0.6), M('#7a2a20'), 0, 1.8, -0.08, b);
  [-1, 1].forEach(s => {
    add(new T.BoxGeometry(0.02, 0.4, 0.02), dark, s * 0.5, 1.5, -0.05, b);
    add(new T.TorusGeometry(0.07, 0.02, 6, 12), std('#c8ccd2', { metalness: 0.7, roughness: 0.3 }), s * 0.5, 1.28, -0.05, b);
  });
  const legs = [
    [-0.3, 0.68, 0],
    [0.3, 0.68, Math.PI],
    [-0.3, -0.66, Math.PI],
    [0.3, -0.66, 0],
  ].map(([x, z, ph]) => {
    const up = new T.Group();
    up.position.set(x, 1.05, z);
    b.add(up);
    add(new T.CylinderGeometry(0.12, 0.1, 0.5, 10), body, 0, -0.25, 0, up);
    const lo = new T.Group();
    lo.position.y = -0.5;
    up.add(lo);
    add(new T.CylinderGeometry(0.09, 0.08, 0.48, 10), body, 0, -0.24, 0, lo);
    add(new T.CylinderGeometry(0.11, 0.12, 0.1, 10), dark, 0, -0.5, 0, lo);
    return { up, lo, ph };
  });
  const seatG = new T.Group();
  seatG.position.set(0, 1.88, -0.1);
  b.add(seatG);
  g.userData = { b, wheels: [], steer: [], seat: seatG, kind: 'car', pony: true, legs, hd, sc };
  return shadowed(g, true, false);
}

export function hoof() {
  if (!AU.ctx || !MODE().snd) return;
  const c = AU.ctx,
    o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime;
  o.type = 'triangle';
  o.frequency.setValueAtTime(380, t);
  o.frequency.exponentialRampToValueAtTime(110, t + 0.06);
  g.gain.setValueAtTime(0.09 * MODE().snd, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  o.connect(g);
  g.connect(AU.sfx);
  o.start(t);
  o.stop(t + 0.09);
}
